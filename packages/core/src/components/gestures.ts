import type {
  NativeDirection,
  NativeNavigationOptions,
  NativeRouterRuntime,
  NativeSourceRect,
} from "../types";

export function shouldIgnoreGesture(target: EventTarget | null) {
  if (!(target instanceof Element)) return true;
  return Boolean(
    target.closest(
      '[data-native-gesture="ignore"], input, textarea, select, option, [contenteditable="true"]',
    ),
  );
}

export function sourceRect(element: HTMLElement): NativeSourceRect {
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
  };
}

export function createPointerGesture(
  element: () => HTMLElement | null,
  runtime: NativeRouterRuntime,
  begin: (direction: NativeDirection) => Promise<number | null>,
  directionForDelta: (deltaX: number) => NativeDirection | null,
) {
  let pointerId = -1;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastTime = 0;
  let captured = false;
  let beginPromise: Promise<number | null> | null = null;
  let ending = false;
  let bufferedProgress = 0;
  let bufferedVelocity = 0;
  let gestureSign = 0;

  const reset = () => {
    pointerId = -1;
    captured = false;
    beginPromise = null;
    ending = false;
    bufferedProgress = 0;
    bufferedVelocity = 0;
    gestureSign = 0;
  };
  const down = (event: PointerEvent) => {
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      shouldIgnoreGesture(event.target)
    )
      return;
    pointerId = event.pointerId;
    startX = lastX = event.clientX;
    startY = event.clientY;
    lastTime = event.timeStamp;
    captured = false;
    beginPromise = null;
    ending = false;
    bufferedProgress = 0;
    bufferedVelocity = 0;
    gestureSign = 0;
  };
  const move = async (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!captured) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
      const direction = directionForDelta(dx);
      if (!direction) return reset();
      captured = true;
      ending = false;
      gestureSign = Math.sign(dx);
      element()?.setPointerCapture(pointerId);
      beginPromise = begin(direction);
    }
    event.preventDefault();
    const elapsed = Math.max(8, event.timeStamp - lastTime);
    const width = Math.max(1, element()?.clientWidth ?? window.innerWidth);
    bufferedVelocity =
      ((event.clientX - lastX) * gestureSign * 1000) / (elapsed * width);
    bufferedProgress = Math.max(0, Math.min(1, (dx * gestureSign) / width));
    lastX = event.clientX;
    lastTime = event.timeStamp;
    const pending = beginPromise;
    if (pending) {
      const id = await pending;
      if (pending !== beginPromise || ending) return;
      if (id === null) return reset();
      runtime.updateInteractive(bufferedProgress, bufferedVelocity);
    }
  };
  const up = async (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    ending = true;
    const pending = beginPromise;
    const shouldFinish = captured;
    const progress = bufferedProgress;
    const velocity = bufferedVelocity;
    // Detach this pointer before awaiting preload/navigation/animation work. A
    // new gesture may now start without this release callback erasing it.
    reset();
    const id = pending ? await pending : null;
    if (shouldFinish && id !== null && runtime.transaction.value?.id === id) {
      runtime.updateInteractive(progress, velocity);
      await runtime.finishInteractive();
    }
  };
  const cancel = async () => {
    ending = true;
    const pending = beginPromise;
    const shouldCancel = captured;
    reset();
    const id = pending ? await pending : null;
    if (shouldCancel && id !== null && runtime.transaction.value?.id === id)
      await runtime.cancelInteractive();
  };
  return { down, move, up, cancel };
}

export function navigationOptionsFromElement(
  element: HTMLElement,
): NativeNavigationOptions {
  return { sourceRect: sourceRect(element) };
}
