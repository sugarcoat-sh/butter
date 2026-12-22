# Types

You rarely need to name a type: the functions and components infer them. These
are the ones that come up when you write a function, prop, or variable of your
own.

## Describing things

| Type                      | Use it for                                                           |
| ------------------------- | -------------------------------------------------------------------- |
| `OriginView`              | A page, from `originView()`                                          |
| `OriginAction`            | A move with its animation, such as `forward(view, slideLeft)`        |
| `OriginNavigationIntent`  | A move without one, such as `forward(view)`                          |
| `OriginChoreography`      | An [animation](/api/animations#defineoriginchoreography)             |
| `OriginGestureDefinition` | A finished gesture, for example to pass one as a prop                |
| `OriginScene`             | A scene, from [`createOriginScene()`](/api/scenes#createoriginscene) |
| `UseOrigin`               | What [`useOrigin()`](/api/navigation#useorigin) returns              |
| `OriginOperationHandle`   | A transition you drive, from [`begin()`](/api/manual#begin)          |

<<< @/examples/api/types.ts

## OriginContext

Where a page is in its scene. Passed to `.navigate()`, and available as
`useOrigin().context`.

<!-- fields: OriginContext -->

| Field       | Type                    |                                      |
| ----------- | ----------------------- | ------------------------------------ |
| `canGoBack` | `boolean`               | Whether there is a page underneath   |
| `view`      | `OriginView`            | This page                            |
| `previous`  | `OriginView`            | The page underneath, or `undefined`  |
| `history`   | `readonly OriginView[]` | Every page underneath                |
| `nodeKey`   | `string`                | Unique key of this page in its scene |

## OriginGestureStartContext

Passed to your `.from.when()` function.

<!-- fields: OriginGestureStartContext -->

| Field    | Type                                        |                            |
| -------- | ------------------------------------------- | -------------------------- |
| `point`  | [`OriginGesturePoint`](#origingesturepoint) | Where the touch is         |
| `bounds` | [`OriginRect`](#originrect)                 | The gesture element's box  |
| `host`   | `HTMLElement`                               | The gesture's element      |
| `event`  | `PointerEvent`                              | The browser's event        |
| `origin` | [`OriginContext`](#origincontext)           | The page the gesture is on |

## OriginGestureCompletionContext

Passed to `.complete()` and to the hooks.

<!-- fields: OriginGestureCompletionContext -->

| Field           | Type                                        |                                                            |
| --------------- | ------------------------------------------- | ---------------------------------------------------------- |
| `progress`      | `number`                                    | How much of the way left to go is covered, from `0` to `1` |
| `velocity`      | `number`                                    | Speed, in progress per second. Negative when moving back   |
| `distance`      | `number`                                    | Pixels moved along the direction                           |
| `crossDistance` | `number`                                    | Pixels moved across it                                     |
| `duration`      | `number`                                    | Milliseconds since the touch began                         |
| `direction`     | `"left"`, `"right"`, `"up"`, or `"down"`    | The gesture's direction                                    |
| `start`         | [`OriginGesturePoint`](#origingesturepoint) | Where the touch began                                      |
| `current`       | [`OriginGesturePoint`](#origingesturepoint) | Where it is now                                            |
| `bounds`        | [`OriginRect`](#originrect)                 | The gesture element's box                                  |
| `host`          | `HTMLElement`                               | The gesture's element                                      |
| `event`         | `PointerEvent`                              | The browser's latest event                                 |
| `origin`        | [`OriginContext`](#origincontext)           | The page the gesture is on                                 |

## OriginGesturePoint

<!-- fields: OriginGesturePoint -->

| Field                | Type     |                                           |
| -------------------- | -------- | ----------------------------------------- |
| `localX`, `localY`   | `number` | Pixels from the element's top left corner |
| `clientX`, `clientY` | `number` | Pixels from the browser window's          |

## OriginRect

<!-- fields: OriginRect -->

| Field             | Type     |                                           |
| ----------------- | -------- | ----------------------------------------- |
| `top`, `left`     | `number` | Pixels from the browser window's top left |
| `width`, `height` | `number` | Size in pixels                            |

## OriginSceneNode

A mounted page, from `scene.nodes`.

<!-- fields: OriginSceneNode -->

| Field                 | Type                                                      |                                                        |
| --------------------- | --------------------------------------------------------- | ------------------------------------------------------ |
| `key`                 | `string`                                                  | Its `nodeKey`                                          |
| `view`                | `OriginView`                                              | How it was described                                   |
| `state`               | `"active"`, `"transitioning"`, `"exposed"`, or `"parked"` | In use, moving, visible behind another page, or hidden |
| `history`             | `readonly OriginView[]`                                   | Every page underneath                                  |
| `previousNodeKey`     | `string`                                                  | Key of the page underneath, or `undefined`             |
| `incomingOperationId` | `number`                                                  | The transition that leads to it, or `undefined`        |
| `sequence`            | `number`                                                  | The order pages were created in                        |

## OriginOperation

A transition that is still moving, from `scene.operations`.

<!-- fields: OriginOperation -->

| Field                    | Type                                                         |                                                            |
| ------------------------ | ------------------------------------------------------------ | ---------------------------------------------------------- |
| `id`                     | `number`                                                     | Its number in the scene                                    |
| `originKey`, `targetKey` | `string`                                                     | The `nodeKey` of the page it started from and leads to     |
| `progress`               | `number`                                                     | From `0` to `1`                                            |
| `startProgress`          | `number`                                                     | Where it began: `0`, unless it caught a moving page        |
| `overshoot`              | `number`                                                     | How far a drag went beyond either end                      |
| `velocity`               | `number`                                                     | Progress per second                                        |
| `phase`                  | `"preparing"`, `"interactive"`, `"settling"`, or `"resting"` | Whether it is starting, being dragged, or settling         |
| `intent`                 | `"undecided"`, `"commit"`, or `"cancel"`                     | How it will end, once that is known                        |
| `history`                | `"push"`, `"replace"`, or `"back"`                           | Whether it came from `forward()`, `replace()`, or `back()` |
| `placement`              | `"above"` or `"under"`                                       | Which side of the first page the second is on              |
| `choreography`           | `OriginChoreography`                                         | Its animation                                              |
| `entryTargetKey`         | `string`                                                     | `targetKey` as it was when the transition began            |
