# Butter API reference

`@sugarcoat.sh/butter` is a routeless Vue scene compositor. A mounted
component can create another component, animate both through a local operation
frame, and retain either side when the operation resolves.

This document describes the experimental `0.1.1-experimental.0` API.

## Contents

- [Gesture start recognition](#gesture-start-recognition)
- [Minimum setup](#minimum-setup)
- [Components](#components)
- [Nested scenes](#nested-scenes)
- [Scene and view functions](#scene-and-view-functions)
- [Actions and history](#actions-and-history)
- [Gestures](#gestures)
- [Choreographies and effects](#choreographies-and-effects)
- [Node-scoped controls](#node-scoped-controls)
- [Scene diagnostics and manual operations](#scene-diagnostics-and-manual-operations)
- [Type reference](#type-reference)
- [Errors and constraints](#errors-and-constraints)
- [Gestures in real apps](#gestures-in-real-apps)

## Gesture start recognition

The builder separates where a gesture begins from the direction it moves:

```ts
const edgeBack = gesture.from
  .left("clamp(24px, 7vw, 48px)")
  .to.right()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(slideRight);
```

Edges are measured from the **gesture host element**, not unconditionally from
the browser viewport. Supported start rules are:

```ts
gesture.from.left(distance);
gesture.from.right(distance);
gesture.from.top(distance);
gesture.from.bottom(distance);
gesture.from.anywhere();
gesture.from.when(predicate);
gesture.from.scrollEdge(scroller, edge);
```

`distance` accepts a number in CSS pixels or a CSS length string, including
percentages, `calc()`, and `clamp()`. It is resolved against the current host
size at pointer-down.

`.from` is optional. A chain beginning at `.to` admits pointer-down anywhere:

```ts
gesture.to.right();
```

This is semantically equivalent to:

```ts
gesture.from.anywhere().to.right();
```

It does not capture on the first positive pixel. The recognizer waits until
directed movement crosses the intent threshold and dominates the cross-axis.

Custom shapes, safe-area rules, and exclusion zones belong in `.from.when()`:

```ts
const dropDialog = gesture.from
  .when(({ point, bounds, event }) => {
    const rail = Math.max(36, bounds.width * 0.08);
    const outsideExcludedBand =
      event.clientY < bounds.top + bounds.height * 0.35 ||
      event.clientY > bounds.top + bounds.height * 0.65;
    return point.localX <= rail && outsideExcludedBand;
  })
  .to.down()
  .navigate(() => forward(originView(DialogView)))
  .animate(dropAnimation);
```

`.from.scrollEdge(scroller, edge)` admits pointer-down only while a scroll
container is scrolled all the way to `edge`. It is the drag-down-to-dismiss
rule for sheets and pushed pages: at the top, dragging down dismisses and
dragging up still scrolls; anywhere else the list just scrolls. `scroller` is
an element, a ref or getter returning one, or a CSS selector resolved inside
the gesture host. A scroller that is not mounted counts as at the edge.

```ts
const list = ref<HTMLElement | null>(null);
const dismiss = gesture.from
  .scrollEdge(list, "top")
  .to.down()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(sheetDown);
```

Start rules also come as composable predicates for `.from.when()`:

| Helper                         | Admits pointer-down                         |
| ------------------------------ | ------------------------------------------- |
| `startedIn(selector)`          | On or inside an element matching `selector` |
| `nearEdge(edge, distance)`     | Within `distance` of one side of the host   |
| `atScrollEdge(scroller, edge)` | While `scroller` is scrolled to `edge`      |
| `anyOf(...predicates)`         | When any predicate does                     |
| `allOf(...predicates)`         | When every predicate does                   |

`anyOf()` and `allOf()` are generic: they combine `.complete()` release
predicates the same way (see [`progress()` and `velocity()`](#progresspercent-and-velocitypercentpersecond)).

```ts
gesture.from
  .when(anyOf(startedIn(".sheet-handle"), atScrollEdge(list, "top")))
  .to.down();
```

Interactive form controls (`input`, `textarea`, `select`, `option`, and
`[contenteditable="true"]`) are ignored automatically. Add
`data-origin-gesture="ignore"` to any other element or ancestor that should not
begin a gesture, such as a horizontally scrolling chip row inside a host with a
horizontal gesture.

## Minimum setup

Import the required compositor stylesheet once:

```ts
import "@sugarcoat.sh/butter/style.css";
```

Create a scene:

```ts
import { createOriginScene, originView } from "@sugarcoat.sh/butter";
import HomeView from "./HomeView.vue";

export const scene = createOriginScene({
  initial: originView(HomeView, undefined, {
    key: "home",
    name: "Home",
  }),
});
```

Render it:

```vue
<script setup lang="ts">
import { OriginScene } from "@sugarcoat.sh/butter";
import { scene } from "./scene";
</script>

<template>
  <OriginScene :scene="scene" />
</template>
```

`OriginScene` must have a non-zero width and height through its parent layout.

## Components

### `OriginScene`

Renders every currently mounted scene node as a stable, absolutely positioned
sibling.

| Prop    | Type          | Default  | Description                            |
| ------- | ------------- | -------- | -------------------------------------- |
| `scene` | `OriginScene` | required | Scene created by `createOriginScene()` |
| `as`    | `string`      | `"div"`  | HTML tag used for the scene container  |

A document has one `<main>`. If the scene holds the page's main content and
nothing around it is one already, render it with `as="main"`; a nested scene
keeps the default.

`OriginScene` is also exported as the type of a scene created by
`createOriginScene()`, so one import serves both the component and the type.

The component provides node ownership to descendants, registers host elements
for measurement, and applies the scene's composited styles. Application views
must be rendered through this component before calling `useOrigin()` or
`useOriginGesture()`.

### `OriginGesture`

Convenience component that renders one HTML element and binds one gesture
recognizer to it.

| Prop      | Type                      | Default | Description                        |
| --------- | ------------------------- | ------- | ---------------------------------- |
| `as`      | `string`                  | `"div"` | HTML tag used for the gesture host |
| `gesture` | `OriginGestureDefinition` | —       | Builder definition                 |

Attributes, classes, and listeners not consumed as props are forwarded to the
rendered host.

```vue
<OriginGesture as="main" class="profile" :gesture="openDetailsGesture">
  ...
</OriginGesture>
```

The `gesture` prop is reactive. A new definition applies from the next
pointer-down; a gesture already in progress keeps the definition it started
with, so a parent re-render never interrupts a drag.

Use `useOriginGesture()` instead when an extra wrapper is undesirable.

### `OriginGestureSurface`

Policy-neutral host for multiple completed builder definitions:

```vue
<script setup lang="ts">
const gestures = [forwardGesture, backGesture] as const;
</script>

<template>
  <OriginGestureSurface as="main" :gestures="gestures">
    ...
  </OriginGestureSurface>
</template>
```

| Prop       | Type                                 | Default  | Description                    |
| ---------- | ------------------------------------ | -------- | ------------------------------ |
| `as`       | `string`                             | `"div"`  | Shared native gesture host     |
| `gestures` | `readonly OriginGestureDefinition[]` | required | Fully defined page-owned rules |

The component adds no recognition or navigation policy. It installs each
definition, forwards every pointer event to every recognizer, and derives one
`touch-action` that leaves native scrolling on every pan no gesture needs. A
horizontal drawer and a scroll-edge pull-down can share a host with vertical
scrolling. See [Scrolling](#scrolling).

The `gestures` list is reactive, including its length. Recognizers are kept per
list position, so a re-render with new
definition objects never interrupts a gesture in progress; each change applies
from the next pointer-down. The owning page remains the visible declaration
point for every `.from`, `.to`, `.complete`, `.navigate`, and `.animate` choice.

## Nested scenes

`OriginScene` is a reusable compositor, not an application-only singleton. A
component may render another scene inside its own layout:

```vue
<section class="carousel">
  <OriginScene :scene="carouselScene" />
</section>
```

The child scene gets independent mounted nodes, retained history, measurements,
operations, and clipping. `useOrigin()` and `useOriginGesture()` resolve the
nearest scene-node provider, so declarations inside a carousel slide operate
on carousel components rather than the outer page.

Parent/child gesture arbitration is currently pointer-down based. An eligible
child recognizer stops propagation immediately. If its later `.navigate()`
factory returns `null`, that same pointer sequence is not offered to the
parent. Cooperative nested components should reserve a start region with
`.from.when()` or `.from.left()` that allows the parent handler to receive
pointer-down.

The nested-scenes demo contains both this cooperative policy and an intentional
greedy-child conflict. A future gesture arena could delay ownership until
direction and navigation availability are known.

## Scene and view functions

### `originView(component, props?, options?)`

Creates a lightweight recipe for mounting a Vue component.

```ts
const profile = originView(
  ProfileView,
  { userId: "42" },
  { key: "profile-42", name: "Profile" },
);
```

The recipe is not itself a mounted instance. A forward action creates an
instance from it, then retains that exact instance while its entry remains in
history. Back does not call the recipe again. Component definitions are marked
raw so Vue does not proxy them inside reactive scene structures.

`OriginViewOptions`:

| Field  | Type     | Description                                   |
| ------ | -------- | --------------------------------------------- |
| `key`  | `string` | Recipe identity and generated node-key prefix |
| `name` | `string` | Human-readable diagnostic label               |

The recipe key defaults to the supplied name, the component name, or `"view"`.
Supply a key to distinguish recipes with the same name. Each scene adds its
own sequence number when mounting a node, so repeated mounts remain distinct.

### `createOriginScene(options)`

Creates one independent scene graph, history context, and compositor.

```ts
const scene = createOriginScene({
  initial: originView(HomeView),
});
```

`options.initial` accepts one `OriginView` or an array of independent root
views. Scenes do not share nodes, history, operation IDs, or measurements.

Set `debug: true` to enable [transition timings](#transition-timings) and
[continuity warnings](#continuity-between-choreographies) for this scene.
It defaults to `false` in every build.

## Actions and history

### `forward(target, choreography?, options?)`

With choreography, creates a complete retained-history push action:

```ts
const openProfile = () =>
  forward(originView(ProfileView, { userId: "42" }), slideLeft);
```

Without choreography, it creates an `OriginNavigationIntent` for a gesture
builder:

```ts
.navigate(() => forward(originView(ProfileView, { userId: "42" })))
```

When forward commits, the origin remains mounted but becomes parked. Its DOM,
component-local state, and nested scroll positions remain intact.

`OriginNavigationActionOptions.placement` defaults to `"above"`.

### `back(choreography?, options?)`

Creates a retained-history pop action:

```ts
const goBack = (context: OriginContext) =>
  context.canGoBack ? back(slideRight) : null;
```

Back has no target recipe. When it begins, the scene resolves the origin's
`previousNodeKey` and reveals that exact mounted instance. A committed back
unmounts only the current entry. A cancelled back hides the previous entry
again and leaves the current entry active.

`back()` without choreography returns an animation-free navigation intent for
`.navigate()`. `back(slideRight)` returns a complete programmatic action.

`OriginNavigationActionOptions.placement` defaults to `"under"`.

### `replace(target, choreography?, options?)`

Creates a new target while removing the current history entry:

```ts
const confirmOrder = () =>
  replace(
    originView(OrderConfirmationView, { orderId: "NVO-2048" }),
    slideLeft,
  );
```

The target inherits the origin's `previousNodeKey`, so a later back skips the
replaced entry. The origin remains mounted while the operation is interactive
or settling and is unmounted only after commit. Cancelling removes the proposed
target and restores the origin without changing history.

Without choreography, `replace(target)` creates an intent suitable for a
gesture builder:

```ts
.navigate(() => replace(originView(OrderConfirmationView)))
.animate(slideLeft)
```

`OriginNavigationActionOptions.placement` defaults to `"above"`.

### Stacking

Every helper takes `placement` in its last argument: `"above"` stacks the
target over the origin, `"under"` beneath it. The defaults (`forward` and
`replace` above, `back` under) suit a page that arrives on top and leaves from
the top. Placement controls stacking only; it does not imply a direction or a
history mode.

```ts
const reveal = () =>
  forward(originView(BackdropView), curtain, { placement: "under" });
```

An action is a plain object, `{ target, choreography, placement, history }`, so
code that computes one can also build it directly.

### History modes

History is a linked chain of mounted scene nodes.

| Mode        | Commit behavior                                                |
| ----------- | -------------------------------------------------------------- |
| `"push"`    | Park and retain the origin; activate the new target            |
| `"replace"` | Create a new target, inherit prior history, unmount the origin |
| `"back"`    | Reuse the retained previous target; pop and unmount the origin |

Parked entries are `inert`, `aria-hidden`, invisible, and excluded from pointer
input. They remain mounted until back pops them or the scene is destroyed.

## Gestures

### `gesture`

Immutable fluent builder for component-owned gesture policy:

```ts
const swipeBack = gesture.from
  .left(32)
  .to.right({ threshold: 10 })
  .complete(({ progress, velocity }) => progress >= 0.4 || velocity >= 0.9)
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(slideRight);
```

The stages have distinct responsibilities:

| Stage                  | Responsibility                                             |
| ---------------------- | ---------------------------------------------------------- |
| `.from.*`              | Optional pointer-down eligibility                          |
| `.to.*`                | Required movement direction and intent-recognition options |
| `.complete(predicate)` | Optional release commit/cancel decision                    |
| `.navigate(factory)`   | Required target and retained-history intent                |
| `.onArm(handler)` etc. | Optional side effects of the drag and of how it ended      |
| `.animate(routine)`    | Required source/target/frame choreography                  |

The builder is persistent and immutable. Reusing an earlier stage cannot
change a definition already produced from it.

`.to.left()`, `.to.right()`, `.to.up()`, and `.to.down()` accept optional
`OriginGestureDirectionOptions`:

| Field           | Default         | Description                                                 |
| --------------- | --------------- | ----------------------------------------------------------- |
| `threshold`     | `8`             | Directed CSS pixels required before capture                 |
| `axisDominance` | `1.15`          | Directed/cross-axis ratio required before capture           |
| `distance`      | host            | Movement that counts as full progress                       |
| `progressFrom`  | `"recognition"` | Measure progress from the capture point or the pointer-down |

`distance` is resolved at pointer-down: a number in pixels, a CSS length
(percentages are of the host), or a function `({ host, bounds }) => pixels`.
Set it when the moving element is smaller than the host, such as a drawer 84%
of the screen wide, so the drawer stays under the finger:

```ts
gesture.to.right({ distance: () => drawer.value?.offsetWidth ?? 300 });
```

With `progressFrom: "recognition"` the animation starts at zero once the
gesture is recognized and follows the pointer from there, with no jump. With
`"pointerdown"` it jumps forward by the movement needed to recognize, so the
content stays exactly under the finger.

If `.complete()` is omitted, the choreography's `commitThreshold` and
`commitVelocity` decide release normally (see
[Commit thresholds](#commit-thresholds)). When present, `.complete()` replaces
that rule entirely for this gesture, including its backward-flick cancel.

### `progress(percent)` and `velocity(percentPerSecond)`

Release predicates for `.complete()`:

| Helper                       | Commits when                                                       |
| ---------------------------- | ------------------------------------------------------------------ |
| `progress(percent)`          | The gesture covered at least `percent` of the way to go (0–100)    |
| `velocity(percentPerSecond)` | The pointer moves towards completion at least that fast at release |

Both are measured along the gesture's direction relative to the host's size,
so `velocity(50)` means half the host per second and `progress(40)` 40% of the
host, or of what was left when the gesture
[caught a moving page](#catching-a-moving-page). Moving back towards the
start never satisfies `velocity()`. Combine them with `anyOf()`/`allOf()`, and
include `progress()` so slow, long drags still commit:

```ts
gesture.to.right().complete(anyOf(progress(40), velocity(50)));
```

Custom `(context) => boolean` predicates mix in freely, for example
`({ duration }) => duration < 150`.

The completion context contains the origin, direction, normalized progress and
velocity, directed pixel distance, cross-axis distance, duration, pointer-up
event, host, bounds, and start/current points. Completion predicates are
synchronous because they select operation intent at release.

Four hooks run side effects, such as haptic feedback or a "release now" label:

| Hook                 | Runs                                                   |
| -------------------- | ------------------------------------------------------ |
| `.onArm(handler)`    | During the drag, when releasing would start to commit  |
| `.onDisarm(handler)` | During the drag, when releasing would no longer commit |
| `.onCommit(handler)` | Once, when the drag ends and commits                   |
| `.onCancel(handler)` | Once, when the drag ends any other way                 |

Their order is fixed. `onArm` and `onDisarm` alternate while dragging, starting
with `onArm`. Then the drag ends with exactly one `onCommit` or `onCancel`, and
none of its hooks run after that:

- `onDisarm` does not run at release. Undo in `onCommit` and `onCancel` whatever
  you showed during the drag.
- A quick flick commits without `onArm` having run.
- `onCancel` covers releasing too early, flicking back, and interruptions: the
  browser taking the touch, lost pointer capture, or unmounting.
- A drag that begins no operation, because `.navigate()` returned `null`, failed,
  or lost a race on the same origin, runs none of them.

```ts
const cue = ref<string | null>(null);
const clear = () => (cue.value = null);

const openProfile = gesture.to
  .left()
  .navigate(() => forward(originView(ProfileView)))
  .onArm(() => (cue.value = "Let go to open"))
  .onDisarm(() => (cue.value = "Keep pulling"))
  .onCommit(clear)
  .onCancel(clear)
  .animate(slideLeft);
```

Hooks are available at every stage after `.to.*`, return the same stage, and may
be called more than once; handlers run in order. They receive the same context
as `.complete()`. `onCommit` and `onCancel` run synchronously at release, before
the settling animation. A throwing handler is reported as an uncaught error
without stopping later handlers or the operation.

Handlers run inside the `pointerup` event whenever the operation has already
begun, which is the usual case, so APIs that need the user's gesture (iOS
haptics, audio, clipboard writes) work there. See [Haptics](#haptics).

The method is named `onCommit` rather than `then` so builder stages never
become promise-like "thenables" when awaited or returned from an async
function.

Arming follows distance (`commitThreshold`) because velocity changes too quickly
to drive a cue without flickering; when the definition has a `.complete()`
predicate, that predicate decides arming instead. For haptics:

```ts
gesture.to
  .left()
  .navigate(() => forward(originView(Archive)))
  .onArm(() => haptic("light"))
  .onDisarm(() => haptic("soft"))
  .onCommit(() => haptic("medium"))
  .animate(slideLeft);
```

### `useOriginGesture(gestures)`

Recognizes gestures on an element the calling component already has. It returns
the props that element needs; `v-bind` them:

```vue
<script setup lang="ts">
const open = useOriginGesture(
  gesture.to
    .left({ threshold: 10 })
    .navigate(() => forward(originView(DetailsView)))
    .animate(slideLeft),
);
</script>

<template>
  <article class="card" v-bind="open">…</article>
</template>
```

`gestures` is one definition or a list of them, or a ref or getter returning
either. A change applies from the next pointer-down and never interrupts a
gesture in progress.

The result is a computed ref, so a render function reads it itself:
`h("article", { class: "card", ...open.value })`.

The props are a full size and a `touch-action` in `style` (see
[Scrolling](#scrolling)), and the listeners the gestures need. Scroll-edge
gestures add one that tracks their scroller, and where the browser lacks
directional `touch-action` a `touchmove` handler, so bind the whole object
rather than picking listeners from it. `ref`, `class`, and any further styles
and listeners remain yours to set.

`OriginGesture` and `OriginGestureSurface` are this composable on an element of
their own.

Recognition requires:

1. A primary, left-button pointer satisfies the optional start policy.
2. The target is not an ignored interactive element.
3. Directed movement from the pointer-down point reaches `threshold`.
4. Directed movement exceeds cross-axis movement by `axisDominance`.
5. The navigation factory returns an intent.

Recognition is measured from where the pointer went down and keeps watching
until the pointer lifts, so a slightly wobbly or backward start only delays
it.

Progress is directed distance, measured from the `progressFrom` anchor,
divided by the gesture's `distance` (by default the host's width or height).
Past either end, the excess reaches choreographies as `overshoot`. Release
velocity is normalized by the same distance and measured as the trend of the
last 100ms of samples, so uneven touch timing does not distort it and a
pointer held still before release has no flick. A flick that follows a pause
counts like any other.

An asynchronous navigation factory is supported. If it resolves after the
pointer was released or cancelled, the stale result is discarded.

A captured gesture is cancelled, never left mid-transition, when its pointer
ends without a pointer-up: on `pointercancel`, on `lostpointercapture`, when a
new primary pointer goes down, or when the component unmounts. The exception is
a mouse let go while still moving: Chromium on macOS can end its capture with a
move that has no button held, before the pointer-up. That counts as the release.

Before recognition nothing is captured, so a mouse or pen released outside the
host never delivers `pointerup` to it. A later move with no buttons pressed
ends that abandoned sequence instead of resuming it as a drag.

Failures are reported with `console.warn` and the gesture is abandoned: a
`navigate()` factory that throws or rejects, or a scene that rejects the
operation (see `OriginSceneError`). Returning `null` declines silently, as
does losing a race to another gesture on the same origin.

## Choreographies and effects

### `defineOriginChoreography(choreography)`

Type-safe identity helper for declaring custom visual routines.

```ts
const scaleIn = defineOriginChoreography({
  name: "scale-in",
  commitThreshold: 0.4,
  commitVelocity: 0.8,
  effects: ({ progress, viewport }) => ({
    source: {
      transform: `scale(${1 - progress * 0.08})`,
      opacity: 1 - progress * 0.3,
    },
    target: {
      transform: `translateY(${(1 - progress) * viewport.height}px)`,
    },
  }),
});
```

The function returns the same object. Its value is type checking and a clear
construction point.

Set `persistAtRest: true` when progress `1` should remain as a connected visual
relationship after a committed push:

```ts
const openPartialDrawer = defineOriginChoreography({
  name: "partial-drawer-open",
  persistAtRest: true,
  effects: ({ progress }) => ({
    source: {
      transform: `translateX(${progress * 66.6667}%)`,
    },
    target: {
      transform: `translateX(${(progress - 1) * 66.6667}%)`,
    },
  }),
});
```

This leaves the retained source mounted, visible, and inert instead of parking
it. The target remains the active history entry. Beginning back suspends the
resting relationship so a reciprocal close choreography can take over;
cancelling back restores it exactly.

Connected resting effects are supported only by retained-history push actions.

They are designed for partial drawers, inspectors, and other presentations
where both mounted views remain visible after commit. They do not appear in
`scene.operations`, which reports live interactive/settling edges only.

Set `measure: false` when `effects` never reads `originRect` or `targetRect`.
The scene then skips measuring the origin and target hosts as an operation
begins. Measuring the target forces the newly mounted view's style and layout
synchronously, inside the operation's first frame, which is costly for a large
view. Both rects are `undefined` for such a choreography. The `slideLeft`,
`slideRight`, and `fade` presets set it.

```ts
const openDrawer = defineOriginChoreography({
  name: "drawer-open",
  persistAtRest: true,
  measure: false,
  effects: ({ progress }) => ({
    target: { transform: `translateX(${(progress - 1) * 80}%)` },
  }),
});
```

`effects()` may return:

| Effect   | Applied to                                                 |
| -------- | ---------------------------------------------------------- |
| `frame`  | Source, target, and descendants on both sides of this edge |
| `source` | Component that originated this operation                   |
| `target` | Component created by this operation and its descendants    |

Transforms are concatenated from inherited frames to local frames. Opacity is
multiplied. Properties inside `style` use local-last precedence, except
`transform` and numeric `opacity`, which are also composed.

Choreography callbacks should be deterministic and free of side effects. They
can run repeatedly during rendering and animation.

### Commit thresholds

When `finish()` does not explicitly override the decision, the release velocity
decides first, then distance:

- a flick at least `commitVelocity` fast (default `0.2` progress units per
  second, about 80px/s across a 390px phone) decides by its direction: forward
  commits, backward cancels, regardless of progress;
- a slower release commits once it has covered `commitThreshold` of the way
  still to go, default `0.25`.

The included presets use these defaults.

Velocity is normalized by the gesture host's size, so `1` is one full width (or
height) per second.

The operation's intent becomes final before its spring settles.

### `originDefaults`

The library's own values for the options you leave out: `threshold`,
`axisDominance`, and `progressFrom` for recognition, `commitThreshold` and
`commitVelocity` for release, `stiffness` and `damping` for the spring. It is
read-only, for showing the defaults or comparing against them; set the option
to use another value.

### Catching a moving page

A back may begin while the push that opened the page is still settling. It then
starts where the push had got to instead of at zero: `startProgress` is `0.3`
when the page was 70% of the way in. Three things follow:

- **Nothing jumps**, as long as the back choreography mirrors the push
  (`slideLeft` and `slideRight`, or `reverseChoreography()`). Unrelated
  choreographies have no shared pose to hand over at.
- **The page moves exactly as far as the finger**, from wherever it was caught.
  Dragging the other way takes progress below `startProgress`, down to `0`,
  which finishes the push by hand.
- **The threshold applies to what is left.** "The way still to go" runs from
  `startProgress` to `1`. Caught with 60% left, the default threshold needs a
  drag of 15% of the width; caught with 10% left, 2.5%. A page caught near the
  edge of the screen can therefore always be sent back with the room there is.

An operation that starts at rest has `startProgress` `0`, so "the way still to
go" is the whole way and the rule reads `progress >= commitThreshold`. The same
measure is the `progress` that `.complete()`, `.onArm()`, and `progress(40)`
see. `commitVelocity` is not scaled: a flick decides by its direction wherever
the page is.

### Included presets

| Export       | Behavior                                                      |
| ------------ | ------------------------------------------------------------- |
| `slideLeft`  | Target enters from the right above a slightly receding source |
| `slideRight` | Source exits right and reveals a target underneath            |
| `fade`       | Source fades out as target fades in                           |

These are ordinary `OriginChoreography` objects and can be replaced entirely.

### `reverseChoreography(choreography, options?)`

Derives the mirror image of a choreography: progress runs from 1 to 0 and the
source and target exchange roles. Pass the result to `back()` to retrace a
forward transition exactly; `reverseChoreography(slideLeft)` is equivalent to
`slideRight`.

```ts
const sheetDown = reverseChoreography(sheetUp);
await origin.perform(back(sheetDown));
```

| Option | Type     | Default                      | Description     |
| ------ | -------- | ---------------------------- | --------------- |
| `name` | `string` | original name + `"-reverse"` | Diagnostic name |

`overshoot`, `velocity`, and the measured rects are mirrored too.
`commitThreshold`, `commitVelocity`, `measure`, and `spring` are read from the
original on every access, so a choreography with reactive getters stays
reactive when reversed. `persistAtRest` is not carried over, because only a
push can rest connected.

### `normalizedEffect(effect, fallbackLayer?)`

Internal compositor helper exposed for custom diagnostics or compositors. It
returns a defined effect and adds `fallbackLayer` to the effect's own layer.
Applications normally return plain effects and let the scene normalize them.

## Node-scoped controls

### `useOrigin()`

Returns controls scoped to the scene node containing the calling component.

```ts
const origin = useOrigin();

await origin.perform(forward(originView(SettingsView), fade));
```

Return value:

| Field                | Description                                           |
| -------------------- | ----------------------------------------------------- |
| `nodeKey`            | Unique key of this mounted node                       |
| `scene`              | Containing `OriginScene`                              |
| `context`            | Reactive node-local `OriginContext`                   |
| `view`               | Reactive shorthand for the current recipe             |
| `previous`           | Recipe belonging to the retained previous instance    |
| `canGoBack`          | Whether a retained previous instance exists           |
| `begin(action)`      | Create a target and return manual operation control   |
| `perform(action)`    | Create and programmatically commit a target           |
| `tryPerform(action)` | `perform()` that ignores taps while the scene is busy |

The composable throws when called outside a view mounted by `OriginScene`.
There is no global `activeView`; the injected node containing the event is the
origin.

A page runs one operation at a time, so `perform()` rejects while an earlier
one from the same page is still moving. Use `tryPerform()` for buttons: a
second tap then resolves with `false` and does nothing. It is `false` only for
the codes `origin-busy` and `target-busy`, and for a navigation that was
cancelled; anything else, such as going back from the first page, still
rejects.

```vue
<button @click="origin.tryPerform(back(slideRight))">Back</button>
```

## Scene diagnostics and manual operations

### `OriginScene` fields

| Field            | Type                                                       | Description                                      |
| ---------------- | ---------------------------------------------------------- | ------------------------------------------------ |
| `nodes`          | `ComputedRef<readonly OriginSceneNode[]>`                  | Currently mounted Vue component nodes            |
| `operations`     | `ComputedRef<readonly OriginOperation[]>`                  | Live operation edges                             |
| `roots`          | `ShallowRef<readonly string[]>`                            | Visible operation-graph roots                    |
| `lastTransition` | `Readonly<ShallowRef<OriginTransitionTiming &#124; null>>` | Most recently completed operation when debugging |

These fields are suitable for inspectors and diagnostics. Do not mutate their
contents.

### `scene.contextFor(nodeKey)`

Returns the `OriginContext` for a mounted node. Throws if the key no longer
exists.

### `scene.begin(originKey, action)`

For forward or replace, mounts a new target and waits one Vue tick for
measurement. For back, reveals and measures the retained previous node. It
then returns an `OriginOperationHandle`.

```ts
const handle = await scene.begin(nodeKey, action);
handle.update(0.25, 0.4);
const committed = await handle.finish();
```

Only one outgoing operation may exist for a given origin. Its created target
can immediately begin its own outgoing operation, enabling X → Y → Z chains.

### `OriginOperationHandle`

`intent` changes synchronously when `finish()` or `cancel()` is called, before
the settling spring runs.

Calling `update()` while an operation settles catches it: the spring stops and
progress is under control again, for example to grab a transition that is
still animating. A later `finish()` decides the outcome. An operation has one
final outcome, and every `finish()` call resolves with it, whether it was
interrupted, decided by another operation, or made after the operation ended.

`update()` sets where the page is, not how far a finger moved. When driving an
operation by hand, add the drag to where it began (see
[Catching a moving page](#catching-a-moving-page)):

```ts
handle.update(handle.startProgress + draggedPx / width);
```

| Member                        | Description                                         |
| ----------------------------- | --------------------------------------------------- |
| `id`                          | Unique operation ID                                 |
| `originKey`                   | Source node key                                     |
| `targetKey`                   | Created or retained target node key                 |
| `startProgress`               | Where it began: `0` unless it caught a moving page  |
| `update(progress, velocity?)` | Update normalized interactive state                 |
| `finish(options?)`            | Decide, settle, and return whether target committed |
| `intent`                      | Selected outcome: `undecided`, `commit`, `cancel`   |
| `cancel(options?)`            | Force cancellation and remove the target branch     |

`OriginFinishOptions`:

| Field     | Default            | Description                  |
| --------- | ------------------ | ---------------------------- |
| `commit`  | threshold decision | Force commit or cancellation |
| `animate` | `true`             | Run the settling spring      |

### `scene.perform(originKey, action)`

Equivalent to beginning an operation and immediately finishing it with
`commit: true`. The target still uses the settling spring unless reduced motion
is active.

### Renderer integration methods

`registerElement()`, `registerContainer()`, `styleForNode()`, and
`isNodeInteractive()` are public at the TypeScript boundary because the Vue
renderer components consume them. They are internal integration APIs and may
change during the experimental series.

## Type reference

### `OriginView<Props>`

A component recipe containing `component`, optional `props`, optional `key`,
and optional diagnostic `name`.

### `OriginAction`

A choreography, placement, history mode, and—except for back—target recipe.

### `OriginNavigationIntent`

An animation-free target, placement, and history mutation returned by
`forward()`, `replace()`, or `back()` when choreography is omitted. Gesture `.animate()` combines it with choreography to create the
internal action.

### Gesture definition types

- `OriginGestureDefinition`: immutable executable result passed to
  `useOriginGesture()` or the `OriginGesture` component.
- `OriginGestureStart`: anywhere, edge, or predicate start policy.
- `OriginGestureDistance`: numeric CSS pixels or a CSS length string.
- `OriginGestureStartContext`: pointer-down event, origin, host, bounds, and
  local/client point.
- `OriginGestureCompletionContext`: release metrics and origin/DOM context.
- `OriginGestureDirectionOptions`: `threshold`, `axisDominance`, `distance`,
  and `progressFrom`.
- `OriginGestureProgressAnchor`: `"recognition"` or `"pointerdown"`.
- `OriginGestureBinding`: the props `useOriginGesture()` returns.
- `OriginGestureHooks`: `.onArm()`, `.onDisarm()`, `.onCommit()`, and
  `.onCancel()`, shared by
  every builder stage after the direction.
- `OriginGestureSurfaceProps`: shared host tag and completed definition list.
- `MaybeOriginNavigationIntent`: synchronous or asynchronous nullable
  navigation-factory result.

### `OriginContext`

Node-local action context:

- `nodeKey`: mounted origin identity.
- `view`: origin recipe.
- `canGoBack`: whether a retained previous instance exists.
- `previous`: recipe belonging to the mounted previous entry.
- `history`: recipes belonging to all retained previous entries.

### `OriginEffect`

| Field       | Description                                     |
| ----------- | ----------------------------------------------- |
| `transform` | Composable CSS transform contribution           |
| `opacity`   | Multiplicative opacity contribution             |
| `layer`     | Relative stacking contribution                  |
| `style`     | Other CSS properties with local-last precedence |

A target placed `"above"` its origin adds a default layer of `+1`, `"under"`
adds `-1`.

### `OriginChoreographyContext`

| Field        | Description                                            |
| ------------ | ------------------------------------------------------ |
| `progress`   | Normalized `0..1` progress                             |
| `velocity`   | Normalized progress units per second                   |
| `phase`      | `preparing`, `interactive`, `settling`, or `resting`   |
| `intent`     | `undecided`, `commit`, or `cancel`                     |
| `originRect` | Origin bounds captured before target mounting\*        |
| `targetRect` | Target bounds measured after mounting\*                |
| `viewport`   | Scene-container bounds, with browser viewport fallback |
| `overshoot`  | Drag distance past either end of `progress`, else `0`  |

`overshoot` is negative when a drag is pulled back beyond the start and
positive beyond full progress. Use it for rubber-banding:

```ts
effects: ({ progress, overshoot }) => ({
  target: {
    transform: `translateX(${(1 - progress) * 100 - overshoot * 20}%)`,
  },
});
```

The settling spring starts from the overshot position, so a rubber-banded drag
springs back continuously.

Rect values are viewport CSS pixels. \*Both rects are `undefined` when the
choreography sets `measure: false`.

### Diagnostic types

- `OriginSceneNode`: mounted identity, retained previous key, state, recipe,
  history, and incoming edge.
- `OriginSceneNodeState`: `active`, `transitioning`, `exposed`, or `parked`.
- `OriginOperation`: read-only live edge state.
- `OriginOperationPhase`: operation lifecycle phase: `preparing`,
  `interactive`, `settling`, then `finished`, or `resting` for a committed
  `persistAtRest` push whose effects stay connected.
- `OriginOperationIntent`: selected operation outcome.
- `OriginRect`: top, left, width, and height.

### Internal types

`OriginNodeScope` and `MutableOriginOperation` are renderer/runtime
implementation types. They are exported by the current barrel but marked
`@internal` and should not be application dependencies.

## Errors and constraints

Scene operations reject with `OriginSceneError`, whose `code` identifies the
cause:

| Code                | Cause                                               |
| ------------------- | --------------------------------------------------- |
| `missing-node`      | The node no longer exists                           |
| `missing-origin`    | The origin node does not exist                      |
| `inert-origin`      | The origin is parked or exposed                     |
| `origin-busy`       | The origin already has a live outgoing operation    |
| `invalid-action`    | The action cannot be executed as written            |
| `no-previous-entry` | Back was requested without a retained entry         |
| `undecided-forward` | Back was requested through an unreleased forward    |
| `target-busy`       | The back target is transitioning or still presented |
| `outside-scene`     | `useOrigin()` was called outside an `<OriginScene>` |

- `useOrigin()` and `useOriginGesture()` must run inside a component mounted by
  `OriginScene`.
- An origin can own only one outgoing operation at a time.
- Parked or exposed retained entries are inert and cannot originate operations.
  The active connected target owns interactions until back reveals its source.
- A target can originate its own operation as soon as its incoming operation's
  intent becomes commit.
- The included recognizer follows one primary pointer and one axis.
- Builder edges accept CSS lengths; arbitrary start policy belongs in
  `.from.when()`.
- Every pushed history entry retains its Vue instance and DOM until a committed
  back operation pops it. There is no eviction policy yet.
- Parked instances remain mounted, so their ordinary Vue effects and timers
  continue running.
- A choreography creates one target. Chaining supports any number of
  simultaneously mounted targets.
- Reduced-motion preference resolves settling immediately.

## Gestures in real apps

### Scrolling

Native scrolling stays in the browser's hands: gesture hosts never make it
wait for JavaScript. Each host gets a `touch-action` that keeps every pan no
gesture needs:

| Gestures on the host                                            | `touch-action`   |
| --------------------------------------------------------------- | ---------------- |
| Horizontal only                                                 | `pan-y`          |
| Vertical only                                                   | `pan-x`          |
| Both axes                                                       | `none`           |
| `.from.scrollEdge(list, "top")` + `.to.down()`, list at the top | `pan-x pan-down` |
| The same, list scrolled                                         | `manipulation`   |

The browser therefore scrolls the free axis natively from the first frame,
and touches on a gesture's axis reach the recognizer untouched.

A gesture that shares its axis with a scroller, such as drag-down-to-dismiss
above a list, uses `.from.scrollEdge()`. While the list is at that edge, the
host reserves only the one pan the gesture needs: at the top, dragging down is
the gesture's and dragging up still scrolls the list natively. This is the
pull-to-refresh pattern from the Pointer Events specification, and it relies
on direction-specific `touch-action` values (`pan-down` and its siblings). The
host follows the list's scroll position through a passive scroll listener, so
the right value is in place before each touch starts.

Browsers without direction-specific values (Safari) fall back to deciding in
JavaScript: the host keeps the axis pannable and cancels native scrolling
from a `touchmove` handler for touches the gesture claims, at the browser's
first cancelable `touchmove` (after roughly 15–20px of movement). Blocking
touch handlers make the browser wait for JavaScript on every move, so this
fallback is used only for scroll-edge gestures and only where it is needed.

Nested scroll containers: browsers apply `touch-action` only up to the nearest
scroll container, so a list scrolling inside a horizontal gesture host would
otherwise let the browser take horizontal drags and cancel the gesture. Each
host publishes its value as the inherited `--butter-touch-action` custom property,
and the package stylesheet applies it to descendants, so nested lists keep
`pan-y` too. This requires `@sugarcoat.sh/butter/style.css`.

### Ignored elements

Pointer-down on `input`, `textarea`, `select`, `option`, or
`[contenteditable="true"]` never starts a gesture, so text selection and
form controls keep working. Mark anything else that must keep its own drags
with `data-origin-gesture="ignore"`, for example a horizontally scrolling chip
row or a slider inside a host that has a horizontal gesture. Ignored subtrees
also get `touch-action: auto` back from the package stylesheet, so a chip row
scrolls horizontally inside a horizontal gesture host.

### Animation performance

Animate `transform` and `opacity` only. Browsers composite them without
layout or paint. Animating `filter`, `clip-path`, `box-shadow`, or
`border-radius` through `effect.style` repaints every frame and is the usual
cause of janky transitions; if you need one of them, set it once at rest
rather than per frame.

### Transition timings

```ts
const scene = createOriginScene({ initial: originView(HomeView), debug: true });
await scene.perform(
  scene.roots.value[0]!,
  forward(originView(ProfileView), slideLeft),
);
console.log(scene.lastTransition.value);
```

The ref starts at `null` and stays there when debugging is off. Each completed
operation replaces the previous result with its `operationId`, `committed`
outcome, and four measurements.

- `preparationMs` measures setup through Vue mounting and measurement.
- `durationMs` includes preparation, time spent dragging or holding, and settling.
- `springFrames` counts spring updates across releases of the operation.
- `maxFrameMs` records the longest spring frame interval, including the wait
  for the first update. Both spring metrics are zero for an immediate finish.

Frame intervals measure animation callbacks, not GPU rendering time. Debug
checks read computed styles and can add time to preparation.

### Continuity between choreographies

With `debug: true`, the scene warns when an operation's first frame moves a
node that was visibly at rest. This catches the one-frame "pop" when a close
choreography's progress-0 effects do not match the pose the previous
choreography left behind, typically a `persistAtRest` drawer or sheet whose
open (at 1) and close (at 0) effects disagree. The check reads rendered styles in the
browser and warns once per choreography object per scene.

### Haptics

`onArm`, `onDisarm`, `onCommit`, and `onCancel` run inside the pointer event, which is
where platforms allow feedback:

- **Android, Chrome**: `navigator.vibrate(10)`.
- **iOS Safari**: there is no Vibration API. Haptics are only reachable
  through a native wrapper, or through an undocumented technique: toggling a
  hidden `<input type="checkbox" switch>`, which iOS 18+ Safari renders as a
  switch with a system haptic. It only produces a haptic during a user gesture,
  so call it from these handlers, never after an `await`, and expect it to
  change between iOS releases.
- **Capacitor**: `Haptics.impact()` from `@capacitor/haptics`.

### Operating-system edge gestures

The screen edges belong to the operating system first. On iOS, a swipe from the
left edge goes back in Safari's history, including in apps installed to the
home screen (`display: standalone`), which have no back button. On Android
with gesture navigation, a swipe from either side edge is the system back
gesture. Pages cannot claim those touches, so `.from.left()` or `.from.right()`
with a narrow zone competes with them. Prefer a zone that starts a little
inside the edge, or a wider one (`.from.when(nearEdge("left", 56))`), and give
every back gesture an on-screen alternative.

Web apps cannot disable the operating system's gesture, but an installed
progressive web app can make it do the right thing, so it backs out of the
scene instead of leaving the app:

- **Android (Chrome 120+)**: listen for close requests with `CloseWatcher`.
  The system back gesture and back button send one; route it to the scene's
  back operation. A watcher must be created during a user activation (a tap
  or a gesture), and after it fires it cannot fire again until the user
  interacts again, so recreate it after each navigation:

  ```ts
  let watcher: CloseWatcher | undefined;
  function watchSystemBack(origin: UseOrigin) {
    watcher?.destroy();
    if (!("CloseWatcher" in window) || !origin.canGoBack.value) return;
    watcher = new CloseWatcher();
    watcher.onclose = () => origin.perform(back(slideRight));
  }
  // Call from a gesture's .onCommit() or a click handler, after navigating.
  ```

  Without `CloseWatcher`, push a history entry when the scene navigates
  forward (`history.pushState({ scene: true }, "")`) and handle `popstate` by
  performing the scene's back. The system gesture then pops that entry instead
  of leaving the app.

- **iOS (standalone)**: the edge swipe navigates browser history. Scenes never
  add history entries, so in an installed app with no history to go back to
  the swipe should have nothing to do. If the app also uses the History API,
  map `popstate` to the scene's back as above.
- **Browser history swipes** (two-finger trackpad swipes, and horizontal
  overscroll navigation in Chromium): `overscroll-behavior-x: none` on the page's
  scroll container stops horizontal overscroll from triggering navigation.

Verify the behaviour on real devices: these platform gestures are not part of
any web standard and change between releases.
