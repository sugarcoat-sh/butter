import { originDefaults } from "../defaults";
import type { OriginAction } from "../navigation";
import { coveredShare, passesCommitThreshold } from "../release";
import { OriginSceneError } from "../scene/graph";
import type { UseOrigin } from "../scene/origin";
import type { OriginContext, OriginOperationHandle } from "../scene/types";
import { clamp01, measureRect, warn, type OriginRect } from "../shared";
import {
  admitsScrollEdge,
  pointOf,
  resolveProgressDistance,
  scrollerElement,
  withinEdge,
} from "./geometry";
import { sharesScroll } from "./touch-action";
import { DirectionalTracker } from "./tracker";
import type {
  OriginGestureCompletionContext,
  OriginGestureDefinition,
  OriginGesturePoint,
  OriginGestureStart,
} from "./types";

/*
 * Running gestures: which pointer-downs may begin one, and the recognizer that
 * turns one host's pointer events into a scene operation.
 */

const FORM_CONTROLS =
  'input, textarea, select, option, [contenteditable="true"]';

/**
 * The nearest `data-origin-gesture` decides whether a gesture may start on
 * `target`: `"ignore"` or `"allow"`. Without one, only form controls refuse.
 */
export const isIgnoredTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof Element)) return true;
  const mark = target
    .closest("[data-origin-gesture]")
    ?.getAttribute("data-origin-gesture");
  if (mark === "allow") return false;
  return mark === "ignore" || target.closest(FORM_CONTROLS) !== null;
};

/** Whether a pointer-down satisfies a definition's start policy. */
export const matchesStart = (
  start: OriginGestureStart,
  event: PointerEvent,
  host: HTMLElement,
  origin: OriginContext,
  bounds: OriginRect,
): boolean => {
  if (start.kind === "anywhere") return true;
  const point = pointOf(event, bounds);
  if (start.kind === "when")
    return start.predicate({ event, origin, host, bounds, point });
  if (start.kind === "scroll-edge")
    return admitsScrollEdge(
      scrollerElement(start.scroller, host),
      start.edge,
      event.target as Node | null,
    );

  return withinEdge(start.edge, start.distance, host, bounds, point);
};

/** The origin capabilities a recognizer needs. */
export type RecognizerOrigin = Pick<UseOrigin, "context" | "begin">;

/** State of one admitted pointer sequence, from pointer-down to release. */
interface PointerSession {
  /** Definition current at pointer-down; later changes do not affect it. */
  readonly definition: OriginGestureDefinition;
  readonly pointerId: number;
  readonly host: HTMLElement;
  readonly bounds: OriginRect;
  /** Origin context captured at pointer-down. */
  readonly origin: OriginContext;
  readonly start: OriginGesturePoint;
  readonly startTime: number;
  readonly tracker: DirectionalTracker;
  /**
   * For a gesture sharing its axis with scrolling: whether it has claimed
   * this touch from native scrolling (`ours`) or not yet decided.
   */
  scroll: "pending" | "ours";
  /** Latest pointer event of the sequence. */
  last: PointerEvent;
  /** Movement passed the recognition threshold and the pointer is captured. */
  captured: boolean;
  /** Releasing now would commit; drives `.onArm()` and `.onDisarm()`. */
  armed: boolean;
  /** The scene operation, once navigation resolved and `begin()` was called. */
  operation: Promise<OriginOperationHandle | null> | null;
  /**
   * The operation's handle once `begin()` resolved, so pointer-up can finish
   * it synchronously, inside the event, without awaiting the promise.
   */
  handle: OriginOperationHandle | null;
}

/**
 * Turns one host's pointer events into a scene operation.
 *
 * Lifecycle of a session:
 *
 * 1. **down**: an eligible primary pointer opens a session.
 * 2. **move**: once directed movement passes the threshold, the pointer is
 *    captured and `.navigate()` is resolved; a non-null intent begins an
 *    operation, while a declined one closes the session. Every later move
 *    updates the operation's progress.
 * 3. **up**: the session closes and the operation finishes, using the
 *    definition's `.complete()` predicate when present. A move with no button
 *    held that ends the pointer capture is an up too.
 * 4. **cancel**: pointer-cancel, pointer capture lost any other way, a new
 *    primary pointer-down, or disposal closes the session and cancels its
 *    operation.
 *
 * Once an operation has begun, 3 and 4 both end by running either the commit
 * or the cancel hooks. No hook of that session runs after them.
 *
 * Navigation and `begin()` are asynchronous. Each continuation checks that
 * its session is still current, so a stale resolution never creates or
 * updates an orphan operation.
 */
export class GestureRecognizer {
  private session: PointerSession | null = null;

  constructor(
    /** Reads the current definition; it may change between sessions. */
    private readonly definitionOf: () => OriginGestureDefinition,
    private readonly origin: RecognizerOrigin,
  ) {}

  /**
   * Called for each `touchmove`: whether native scrolling must be cancelled.
   *
   * Only gestures that share an axis with scrolling take part. The browser
   * sends its first cancelable `touchmove` after roughly 15–20px of movement,
   * so the decision uses all of that movement: along this gesture's axis and
   * direction claims the touch; clearly elsewhere lets it go to the browser
   * (which then scrolls and sends `pointercancel`); unclear holds it for one
   * more move.
   */
  claimTouch(): boolean {
    const session = this.session;
    if (!session || !sharesScroll(session.definition)) return false;
    if (session.captured || session.scroll === "ours") return true;
    const { distance, crossDistance } = session.tracker.displacement(
      session.last,
    );
    const dominance =
      session.definition.recognition.axisDominance ??
      originDefaults.axisDominance;
    const along = Math.abs(distance);
    if (distance > 0 && along >= crossDistance * dominance) {
      session.scroll = "ours";
      return true;
    }
    if (
      along >= crossDistance * dominance ||
      crossDistance >= along * dominance
    ) {
      this.session = null;
      return false;
    }
    return true;
  }

  pointerDown(event: PointerEvent): void {
    if (!event.isPrimary) return;
    // Only one primary pointer exists at a time, so any session still open
    // lost its pointer-up (for example, released outside the window).
    void this.abandon();

    const host = event.currentTarget;
    if (
      event.button !== 0 ||
      !(host instanceof HTMLElement) ||
      isIgnoredTarget(event.target)
    )
      return;

    const definition = this.definitionOf();
    const bounds = measureRect(host);
    const origin = this.origin.context.value;
    if (!matchesStart(definition.start, event, host, origin, bounds)) return;

    // The component containing this declaration is the operation's origin.
    event.stopPropagation();
    this.session = {
      definition,
      pointerId: event.pointerId,
      host,
      bounds,
      origin,
      start: pointOf(event, bounds),
      startTime: event.timeStamp,
      tracker: new DirectionalTracker(
        definition.direction,
        event,
        resolveProgressDistance(
          definition.recognition.distance,
          definition.direction,
          host,
          bounds,
        ),
      ),
      scroll: "pending",
      last: event,
      captured: false,
      armed: false,
      operation: null,
      handle: null,
    };
  }

  async pointerMove(event: PointerEvent): Promise<void> {
    const session = this.sessionFor(event);
    if (!session) return;

    session.last = event;
    if (!session.captured) {
      /*
       * A mouse or pen released outside the host never delivers pointerup
       * here, because nothing is captured before recognition. A later hover
       * move with no buttons pressed means that sequence was abandoned.
       */
      if (event.buttons === 0) return this.abandon();
      if (!GestureRecognizer.recognizes(session, event)) return;
      session.captured = true;
      session.host.setPointerCapture?.(session.pointerId);
      event.preventDefault();
      // Start progress at zero here rather than jumping by the movement it
      // took to recognize, unless the definition asks for pointer-down.
      if (session.definition.recognition.progressFrom !== "pointerdown")
        session.tracker.anchorAt(event);
      session.tracker.sample(event);
      const action = await this.resolveAction(session.definition);
      // The pointer may have been released or cancelled meanwhile.
      if (this.session !== session) return;
      if (!action) {
        this.session = null;
        return;
      }
      session.operation = this.origin.begin(action).then(
        (handle) => (session.handle = handle),
        (error) => {
          // Another recognizer on this origin won the race; that is expected.
          if (!(
            error instanceof OriginSceneError && error.code === "origin-busy"
          ))
            warn("A gesture could not begin its operation.", error);
          return null;
        },
      );
    } else {
      event.preventDefault();
      session.tracker.sample(event);
    }

    // Moves made while the operation begins are buffered in the tracker; the
    // first update after it begins applies the latest one.
    const handle = session.handle ?? (await session.operation);
    if (!handle || this.session !== session) return;
    GestureRecognizer.follow(session, handle);
    GestureRecognizer.updateArming(session, handle);
  }

  async pointerUp(event: PointerEvent): Promise<void> {
    const session = this.sessionFor(event);
    if (!session) return;
    this.session = null;
    if (!session.captured) return;

    session.last = event;
    session.tracker.sample(event);
    // Usually the operation began long ago: finish it without awaiting, so
    // commit handlers run inside this pointer-up (iOS only allows haptics,
    // audio, and clipboard writes during the user's gesture).
    const handle = session.handle ?? (await session.operation);
    if (!handle) return;
    GestureRecognizer.follow(session, handle);
    const { completion } = session.definition;
    const context = GestureRecognizer.contextOf(session, handle);
    const settled = handle.finish(
      completion && { commit: completion(context) },
    );
    GestureRecognizer.notifyEnd(session, handle, context);
    await settled;
  }

  /**
   * The host lost pointer capture without a pointer-up.
   *
   * If a move with no button held took it, the pointer was let go: Chromium on
   * macOS labels a move with the buttons held when it handles the move, so a
   * mouse still moving as its button comes up ends its own capture, and the
   * pointer-up may never reach this host. Otherwise something else took the
   * pointer; cancel like pointer-cancel.
   *
   * The event bubbles, and taking capture makes the touched child lose its
   * implicit touch capture, so only the host's own loss counts.
   */
  pointerCaptureLost(event: PointerEvent): Promise<void> {
    const session = this.sessionFor(event);
    if (!session || event.target !== session.host) return Promise.resolve();
    // `button` is -1 on a move. WebKit leaves both fields 0 however it was lost.
    const letGo = event.button === -1 && event.buttons === 0;
    return letGo ? this.pointerUp(event) : this.abandon();
  }

  pointerCancel(): Promise<void> {
    return this.abandon();
  }

  /** Close the current session, cancelling its operation if captured. */
  async abandon(): Promise<void> {
    const session = this.session;
    this.session = null;
    if (!session?.captured) return;
    const handle = session.handle ?? (await session.operation);
    if (!handle) return;
    const context = GestureRecognizer.contextOf(session, handle);
    const settled = handle.cancel();
    GestureRecognizer.notifyEnd(session, handle, context);
    await settled;
  }

  /** Move the operation with the pointer, from where it began. */
  private static follow(
    { tracker }: PointerSession,
    handle: OriginOperationHandle,
  ) {
    handle.update(handle.startProgress + tracker.rawProgress, tracker.velocity);
  }

  /**
   * Fire `.onCommit()` or `.onCancel()`. Finishing an operation fixes its
   * outcome synchronously, so this runs at release, before the page settles
   * and before any later drag can begin.
   */
  private static notifyEnd(
    { definition }: PointerSession,
    handle: OriginOperationHandle,
    context: OriginGestureCompletionContext,
  ) {
    GestureRecognizer.notify(
      handle.intent === "commit"
        ? definition.commitHandlers
        : definition.cancelHandlers,
      context,
    );
  }

  /** Fire `.onArm()` / `.onDisarm()` when the release decision would flip. */
  private static updateArming(
    session: PointerSession,
    handle: OriginOperationHandle,
  ) {
    const { armHandlers, disarmHandlers, completion, choreography } =
      session.definition;
    if (!armHandlers.length && !disarmHandlers.length) return;
    const context = GestureRecognizer.contextOf(session, handle);
    // Distance decides arming unless the definition supplies .complete():
    // velocity changes too quickly to drive a cue without flickering.
    const armed = completion
      ? completion(context)
      : passesCommitThreshold(choreography, context.progress);
    if (armed === session.armed) return;
    session.armed = armed;
    GestureRecognizer.notify(armed ? armHandlers : disarmHandlers, context);
  }

  private static contextOf(
    session: PointerSession,
    { startProgress }: OriginOperationHandle,
  ): OriginGestureCompletionContext {
    const { tracker, last: event } = session;
    return {
      origin: session.origin,
      direction: session.definition.direction,
      progress: clamp01(
        coveredShare(startProgress + tracker.rawProgress, startProgress),
      ),
      velocity: tracker.velocity,
      distance: tracker.distance,
      crossDistance: tracker.crossDistance,
      duration: Math.max(0, event.timeStamp - session.startTime),
      event,
      host: session.host,
      bounds: session.bounds,
      start: session.start,
      current: pointOf(event, session.bounds),
    };
  }

  private sessionFor(event: PointerEvent) {
    const session = this.session;
    return session && session.pointerId === event.pointerId ? session : null;
  }

  /** Directed movement passed the threshold and dominates the cross axis. */
  private static recognizes(session: PointerSession, event: PointerEvent) {
    const { recognition } = session.definition;
    const { distance, crossDistance } = session.tracker.displacement(event);
    return (
      distance >= (recognition.threshold ?? originDefaults.threshold) &&
      distance >=
        crossDistance *
          (recognition.axisDominance ?? originDefaults.axisDominance)
    );
  }

  /**
   * Resolve the definition's navigation against the origin's current context
   * and pair it with its choreography. A declined navigation resolves to
   * `null`; a failing one also warns.
   */
  private resolveAction(
    definition: OriginGestureDefinition,
  ): Promise<OriginAction | null> {
    const fail = (error: unknown) => {
      warn("A gesture's navigate() factory failed.", error);
      return null;
    };
    try {
      return Promise.resolve(
        definition.navigation(this.origin.context.value),
      ).then(
        (navigation) =>
          navigation
            ? { ...navigation, choreography: definition.choreography }
            : null,
        fail,
      );
    } catch (error) {
      return Promise.resolve(fail(error));
    }
  }

  /** Run handlers in order; a failing handler never interrupts the others. */
  private static notify(
    handlers: readonly ((context: OriginGestureCompletionContext) => void)[],
    context: OriginGestureCompletionContext,
  ) {
    for (const handler of handlers) {
      try {
        handler(context);
      } catch (error) {
        queueMicrotask(() => {
          throw error;
        });
      }
    }
  }
}
