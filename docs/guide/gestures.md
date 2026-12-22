# Gestures

A gesture reads as one sentence: where it may start, which way it moves, what it
does, and how that looks.

<<< @/examples/gestures/snippets.ts#sentence

Only `.to`, `.navigate()`, and `.animate()` are required. Each step returns a new
gesture and never changes an earlier one, so you can share the beginning of one
between several.

## Attach it to an element

| Use                      | When                                             |
| ------------------------ | ------------------------------------------------ |
| `<OriginGesture>`        | One gesture                                      |
| `<OriginGestureSurface>` | Several gestures on the same element             |
| `useOriginGesture()`     | An element you already have, or your own wrapper |

The components render a `<div>`; choose another tag with `as`. The composable
returns props to bind to one element:

<<< @/examples/gestures/snippets.ts#binding

```vue-html
<article v-bind="swipe">…</article>
```

Bind the whole object. Which listeners it contains depends on the gestures.

All three only work inside a page of a scene.

## Where it may start

Without `.from`, a gesture may start anywhere on its element. `.from` narrows
that down:

<Demo :view="StartZone" hint="Swipe left from the shaded strip, then from outside it." />

<<< @/examples/gestures/StartZone.vue

| Start                                                | The finger must land                          |
| ---------------------------------------------------- | --------------------------------------------- |
| `.from.left()`, `.right()`, `.top()`, or `.bottom()` | Within a distance of that side of the element |
| `.from.scrollEdge(list, "top")`                      | In `list` at that end, or outside `list`      |
| `.from.when(test)`                                   | Wherever your function returns `true`         |
| `.from.anywhere()`                                   | Anywhere, the same as leaving `.from` out     |

A distance is a number of pixels or any CSS length, such as `"25%"` or
`"clamp(24px, 8%, 64px)"`. It is measured from the element, not the screen.

For `.when()`, combine the [ready-made tests](/api/gestures#ready-made-tests) with
`anyOf()` and `allOf()`, or write your own:

<<< @/examples/gestures/snippets.ts#when

::: warning Screen edges belong to the phone
iOS and Android use swipes from the edge of the screen for their own back
gesture, and a page cannot take those over. Start a little further in or use a
wider zone, and always offer a button as well.
[More about phones](/guide/phones#swipes-from-the-edge-of-the-screen)
:::

## Which way it moves

`.to.left()`, `.right()`, `.up()`, or `.down()` sets the direction. The gesture
begins once the finger has clearly moved that way, so taps, scrolling, and wobbly
starts are left alone.

| Option          | Default         | Meaning                                                                 |
| --------------- | --------------- | ----------------------------------------------------------------------- |
| `distance`      | The element     | How far to drag for the whole transition                                |
| `threshold`     | `8`             | Pixels to move before the gesture begins                                |
| `axisDominance` | `1.15`          | How much more it must move along the direction than across it           |
| `progressFrom`  | `"recognition"` | Follow the finger from where the gesture began, or from `"pointerdown"` |

Set `distance` when what moves is smaller than the element, such as a drawer, so
that it stays under the finger:

<<< @/examples/gestures/snippets.ts#distance

## What it does

`.navigate()` returns one of three moves:

| Move            | Result                                                    |
| --------------- | --------------------------------------------------------- |
| `forward(view)` | Opens a page and keeps this one underneath                |
| `back()`        | Returns to the page underneath and removes this one       |
| `replace(view)` | Opens a page in place of this one, so going back skips it |

Return `null` to do nothing. The function may also be `async`, for example to
load the page first:

<<< @/examples/gestures/snippets.ts#navigate

If the finger lifts before the page has loaded, the swipe is dropped.

## When letting go counts

By default, speed decides first and distance second:

1. **A flick** goes the way it was moving. Forwards finishes the transition, and
   backwards cancels it.
2. **A slow release** finishes once it has covered a quarter of the way.

Change those limits for every use of an animation with its `commitThreshold` and
`commitVelocity`. To give one gesture a rule of its own, use `.complete()`:

<<< @/examples/gestures/snippets.ts#complete

This finishes after 40% of the way, or when moving at half the element's width
per second. Your rule replaces the default completely, so keep a `progress()` in
it, or slow drags will never finish.

### Catching a moving page

You can swipe back while a page is still sliding in. It stays under the finger
from wherever it was caught.

The distance rule then applies to **what is left to go**. If the page was 60% of
the way in, a quarter of that is 15% of the width. A page caught near the edge
of the screen can therefore still be sent back.

This is only smooth when the two animations mirror each other. `slideLeft` and
`slideRight` do; for your own, use `reverseChoreography()`.

## Give feedback

Four hooks follow a drag, so that you can show a label or make the phone vibrate:

| Hook          | Runs                                          |
| ------------- | --------------------------------------------- |
| `.onArm()`    | While dragging, when letting go would finish  |
| `.onDisarm()` | While dragging, when letting go would not     |
| `.onCommit()` | Once at the end, when the transition finishes |
| `.onCancel()` | Once at the end, when the page springs back   |

<Demo :view="ReleaseCue" hint="Pull left slowly, and change your mind before letting go." />

<<< @/examples/gestures/ReleaseCue.vue

Every drag ends with exactly one `.onCommit()` or `.onCancel()`, and no other
hook runs after it. Clear anything you showed in **both**, not in `.onDisarm()`,
which stays silent when the finger lifts.

A quick flick can finish without `.onArm()` ever running. A drag for which
`.navigate()` returned `null` runs no hooks at all.

The hooks run inside the touch itself, which is when browsers allow vibration.
On Android:

<<< @/examples/gestures/snippets.ts#haptics

iOS Safari has [no vibration API](/guide/phones#vibration).

## Alongside scrolling

A sideways gesture on a page that scrolls up and down needs nothing extra. The
browser keeps scrolling, and Butter takes only the sideways swipes.

When both share a direction, use `.from.scrollEdge()`. You can always pull this
sheet down by its header. In its list, pulling down scrolls until the list is at
the top, and closes the sheet from there:

<Demo :view="SheetHome" hint="Open the menu, scroll it, then pull the header down." />

::: code-group

<<< @/examples/gestures/SheetView.vue
<<< @/examples/gestures/SheetHome.vue
<<< @/examples/gestures/sheet.ts

:::

### Leave an element alone

Mark anything that needs its own drags, such as a slider or a row that scrolls
sideways:

```html
<div class="chips" data-origin-gesture="ignore">…</div>
```

### Swipe from a text field

Text fields, selects, and other form controls never start a gesture, so that they
work as usual. To let one start a gesture anyway, mark it, or an element around
several of them:

```html
<input data-origin-gesture="allow" />
```

This is made for touch, where a tap still opens the field and a swipe moves the
page. With a mouse, the same drag also selects text or opens the select.

## Limits

- A gesture follows one finger and one direction. There is no pinch or rotate.
- A page can only do one thing at a time. While it is opening another page, a
  second gesture on it is ignored.

<script setup>
import ReleaseCue from "../examples/gestures/ReleaseCue.vue";
import SheetHome from "../examples/gestures/SheetHome.vue";
import StartZone from "../examples/gestures/StartZone.vue";
</script>
