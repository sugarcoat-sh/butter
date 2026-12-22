# Animations

An animation says where both pages are at any moment between `0`, where the
transition starts, and `1`, where it ends. A gesture moves it back and forth, and
a spring finishes it.

The library calls one a _choreography_, because it moves two pages together.

## Included animations

| Name         | What you see                                          |
| ------------ | ----------------------------------------------------- |
| `slideLeft`  | The new page slides in from the right                 |
| `slideRight` | This page slides out to the right. Undoes `slideLeft` |
| `fade`       | One page fades into the other                         |

## defineOriginChoreography()

Defines your own. It returns what you give it, checked by TypeScript.

<<< @/examples/api/animations.ts#define

<!-- fields: OriginChoreography -->

| Option            | Default                           |                                                                                                         |
| ----------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `effects`         | Required                          | Returns the [effects](#effects) for one moment                                                          |
| `spring`          | `{ stiffness: 280, damping: 30 }` | How it settles. More stiffness is faster, less damping bounces                                          |
| `commitThreshold` | `0.25`                            | How much of the way left to go a slow release must have covered                                         |
| `commitVelocity`  | `0.2`                             | The speed that makes a release a flick. `1` is the element's whole size in a second                     |
| `persistAtRest`   | `false`                           | Keeps the page underneath visible once open, as behind a drawer or a sheet. `forward()` only            |
| `measure`         | `true`                            | Set to `false` if `effects` uses neither `originRect` nor `targetRect`, so that large pages open faster |
| `name`            |                                   | Shown in warnings                                                                                       |

## Effects

`effects` receives the current moment, and returns what each page should look
like. It runs on every frame, so keep it free of side effects.

<!-- fields: OriginEffectSet -->

| Returns  | Moves                                |
| -------- | ------------------------------------ |
| `source` | The page the transition started from |
| `target` | The page it leads to                 |
| `frame`  | Both of them together                |

Each of these is an `OriginEffect`:

<!-- fields: OriginEffect -->

| Field       |                                                                        |
| ----------- | ---------------------------------------------------------------------- |
| `transform` | A CSS transform                                                        |
| `opacity`   | From `0` to `1`                                                        |
| `layer`     | Moves it above or below other pages. The page on top is already at `1` |
| `style`     | Any other CSS properties                                               |

If a page is part of two transitions at once, their transforms add up and their
opacities multiply.

`effects` receives an `OriginChoreographyContext`:

<!-- fields: OriginChoreographyContext -->

| Field        | Type                                                         |                                                                          |
| ------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| `progress`   | `number`                                                     | From `0` to `1`                                                          |
| `overshoot`  | `number`                                                     | How far a drag went beyond either end, for rubber-banding. Otherwise `0` |
| `velocity`   | `number`                                                     | Progress per second. Negative when going back                            |
| `viewport`   | [`OriginRect`](/api/types#originrect)                        | The scene's size and position                                            |
| `originRect` | [`OriginRect`](/api/types#originrect)                        | The first page's, or `undefined` with `measure: false`                   |
| `targetRect` | [`OriginRect`](/api/types#originrect)                        | The second page's, or `undefined` with `measure: false`                  |
| `phase`      | `"preparing"`, `"interactive"`, `"settling"`, or `"resting"` | Whether it is being dragged, settling, or done                           |
| `intent`     | `"undecided"`, `"commit"`, or `"cancel"`                     | How it will end, once that is known                                      |

::: tip Keep it smooth
Animate `transform` and `opacity` only. Animating `filter`, `clip-path`,
`box-shadow`, or `border-radius` makes the browser repaint on every frame.
:::

## reverseChoreography()

Turns an animation around: what opened a page now closes it.

<<< @/examples/gestures/sheet.ts

Use it whenever you go back with an animation of your own. The two then agree on
where the pages are at every moment, so a page caught halfway does not jump.

The reversed animation keeps the original's spring and limits. Its second
argument takes a `name`; by default it is the original's with `-reverse` added.

## When letting go counts

Unless a gesture has its own [`.complete()`](/api/gestures#complete) rule:

1. At `commitVelocity` or faster, the direction decides. Forwards finishes, and
   backwards cancels.
2. Slower than that, it finishes once `commitThreshold` of the way left to go is
   covered.

"The way left to go" is the whole way, unless the drag caught a page that was
still moving. A page caught when it was 60% in has 60% left to go back, so the
default needs 15% of the width.

## originDefaults

The values used for options you leave out, for example to show them in a settings
panel. It is read-only: to use another value, set the option.

<!-- fields: originDefaults -->

| Key               | Value           | Used by                                 |
| ----------------- | --------------- | --------------------------------------- |
| `threshold`       | `8`             | [`.to`](/api/gestures#to)               |
| `axisDominance`   | `1.15`          | [`.to`](/api/gestures#to)               |
| `progressFrom`    | `"recognition"` | [`.to`](/api/gestures#to)               |
| `commitThreshold` | `0.25`          | [Animations](#defineoriginchoreography) |
| `commitVelocity`  | `0.2`           | [Animations](#defineoriginchoreography) |
| `stiffness`       | `280`           | An animation's `spring`                 |
| `damping`         | `30`            | An animation's `spring`                 |

People who ask their device for reduced motion see the result at once, without
the spring.
