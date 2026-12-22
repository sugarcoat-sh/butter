# Gestures

For an introduction with live examples, read the [gestures guide](/guide/gestures).

## gesture

Describes a gesture, one step at a time:

<<< @/examples/api/gestures.ts#chain

| Step                                                              |                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------ |
| [`.from`](#from)                                                  | Where it may start                               |
| [`.to`](#to)                                                      | Which way it moves. Required                     |
| [`.complete()`](#complete)                                        | When letting go counts                           |
| [`.navigate()`](#navigate)                                        | What it does. Required                           |
| [`.onArm()`, `.onDisarm()`, `.onCommit()`, `.onCancel()`](#hooks) | Your own code, during and after                  |
| [`.animate()`](#animate)                                          | How it looks. Required, and always the last step |

Every step returns a new object and changes nothing before it, so the beginning
of a gesture can be shared.

### .from {#from}

| Start                                                                        | A touch counts                                                                                                 |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `.left(distance)`, `.right(distance)`, `.top(distance)`, `.bottom(distance)` | Within `distance` of that side of the element                                                                  |
| `.scrollEdge(scroller, edge)`                                                | Inside `scroller` while it is scrolled to `edge`, or anywhere outside it                                       |
| `.when(test)`                                                                | When `test` returns `true`. It receives an [`OriginGestureStartContext`](/api/types#origingesturestartcontext) |
| `.anywhere()`                                                                | Always. The same as leaving `.from` out                                                                        |

- `distance` is a number of pixels or any CSS length, percentages and `clamp()`
  included.
- `scroller` is an element, a ref or function returning one, or a CSS selector
  looked up inside the gesture's element.
- `edge` is `"top"`, `"bottom"`, `"left"`, or `"right"`.

### .to {#to}

`.left()`, `.right()`, `.up()`, or `.down()`, each with these options:

<!-- fields: OriginGestureDirectionOptions -->

| Option          | Default         |                                                                                                      |
| --------------- | --------------- | ---------------------------------------------------------------------------------------------------- |
| `distance`      | The element     | Movement that makes up the whole transition: pixels, a CSS length, or `({ host, bounds }) => pixels` |
| `threshold`     | `8`             | Pixels to move before the gesture begins                                                             |
| `axisDominance` | `1.15`          | How much more it must move along the direction than across it                                        |
| `progressFrom`  | `"recognition"` | `"pointerdown"` counts the movement before the gesture began too, so the page jumps to the finger    |

### .complete() {#complete}

Replaces the [default rule](/api/animations#when-letting-go-counts) for when
letting go finishes the transition. It takes a function that receives an
[`OriginGestureCompletionContext`](/api/types#origingesturecompletioncontext) and
returns `true` to finish. It cannot be `async`.

### .navigate() {#navigate}

Takes a function that returns `forward(view)`, `back()`, or `replace(view)`, or
`null` to do nothing. It receives an [`OriginContext`](/api/types#origincontext),
and may be `async`. If the finger lifts before it resolves, the gesture is
dropped.

### Hooks

| Hook          | Runs                                                       |
| ------------- | ---------------------------------------------------------- |
| `.onArm()`    | While dragging, when letting go would now finish           |
| `.onDisarm()` | While dragging, when letting go would no longer finish     |
| `.onCommit()` | Once at the end, when the transition finishes              |
| `.onCancel()` | Once at the end, when it does not, including interruptions |

Add them anywhere after `.to`, as often as you like. They receive the same object
as `.complete()`, and run inside the touch event, before the page settles.

Every drag that moved the page ends with exactly one `.onCommit()` or
`.onCancel()`. A quick flick can finish without `.onArm()`.

`.onArm()` and `.onDisarm()` follow distance only, or your `.complete()` rule if
there is one, because speed changes too quickly to show.

### .animate() {#animate}

Takes an [animation](/api/animations) and returns the finished gesture, an
`OriginGestureDefinition`.

## \<OriginGesture> {#origingesture}

An element with one gesture.

```vue-html
<OriginGesture as="main" class="profile" :gesture="open">…</OriginGesture>
```

<!-- fields: OriginGestureProps -->

| Prop      | Type                      | Default  |                        |
| --------- | ------------------------- | -------- | ---------------------- |
| `gesture` | `OriginGestureDefinition` | Required | The finished gesture   |
| `as`      | `string`                  | `"div"`  | The HTML tag to render |

Classes, attributes, and listeners go to the element. `gesture` may change at any
time: a drag in progress keeps the one it started with.

## \<OriginGestureSurface> {#origingesturesurface}

An element with several gestures.

```vue-html
<OriginGestureSurface :gestures="[open, goBack]">…</OriginGestureSurface>
```

<!-- fields: OriginGestureSurfaceProps -->

| Prop       | Type                                 | Default  |                        |
| ---------- | ------------------------------------ | -------- | ---------------------- |
| `gestures` | `readonly OriginGestureDefinition[]` | Required | The finished gestures  |
| `as`       | `string`                             | `"div"`  | The HTML tag to render |

## useOriginGesture()

Adds gestures to an element of your own component. It takes one gesture or a
list, or a ref or function returning either, and returns the props to bind:

<<< @/examples/api/gestures.ts#use

```vue-html
<article class="card" v-bind="open">…</article>
```

Bind the whole object. It sets the element's width and height to `100%` and its
[`touch-action`](/guide/phones#scrolling), and only includes the listeners the
gestures need. In a render function, spread `open.value`.

## Ready-made tests

### Start tests

For `.from.when()`:

| Test                           | A touch counts                              |
| ------------------------------ | ------------------------------------------- |
| `startedIn(selector)`          | On or inside an element matching `selector` |
| `nearEdge(edge, distance)`     | Within `distance` of one side               |
| `atScrollEdge(scroller, edge)` | While `scroller` is scrolled to `edge`      |

::: warning Scrolling in the same direction
A gesture with `.from.when()` stops the browser from scrolling along its own
direction. When there is something to scroll that way, use `.from.scrollEdge()`.
:::

### Release tests

For `.complete()`:

| Test                         | Finishes                                                                    |
| ---------------------------- | --------------------------------------------------------------------------- |
| `progress(percent)`          | After at least `percent` of the way that was left to go, `0` to `100`       |
| `velocity(percentPerSecond)` | When moving forwards at least that fast, in percent of the element a second |

### Combining tests

`anyOf()` passes when any of its tests does, and `allOf()` when all of them do.
Both work for either kind, and mix with functions of your own:

<<< @/examples/api/gestures.ts#combine

Keep a `progress()` in a `.complete()` rule, or slow drags will never finish.

## Which elements can start one

Form controls (`input`, `textarea`, `select`, and `contenteditable="true"`) never
start a gesture. Change that for any element, and everything inside it, with an
attribute:

| Attribute                      |                                                 |
| ------------------------------ | ----------------------------------------------- |
| `data-origin-gesture="allow"`  | Gestures may start here, even on a form control |
| `data-origin-gesture="ignore"` | Gestures never start here                       |

The nearest one around the touch decides.

## How a drag is measured

- One finger and one direction. With a mouse, the left button.
- The gesture begins once the pointer has moved `threshold` pixels along the
  direction, and `axisDominance` times as far as across it. Until then it keeps
  watching, so a wobbly start only delays it.
- Speed is the trend over the last 100 milliseconds. A finger that rests before
  letting go is not a flick.
- An interrupted drag springs back: when the browser takes the touch, another
  element captures the pointer, or the component is removed.
- If `.navigate()` or the scene fails, the gesture does nothing and logs a
  warning.
