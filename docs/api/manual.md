# Manual control

Buttons use [`tryPerform()`](/api/navigation#useorigin) and fingers use
[gestures](/api/gestures). Reach for this page to drive a transition from
anything else, such as a slider or a recorded movement, or to look inside a
scene.

## begin()

Starts a transition and hands you control of it:

<<< @/examples/api/manual.ts#begin

It resolves with an `OriginOperationHandle` once the new page has mounted:

<!-- fields: OriginOperationHandle -->

| Member                        |                                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------ |
| `update(progress, velocity?)` | Moves the transition. `velocity` is in progress per second                                 |
| `finish(options?)`            | Lets go. Resolves with `true` if it finished, and `false` if it sprang back                |
| `cancel(options?)`            | Lets go and springs back                                                                   |
| `startProgress`               | Where it began: `0`, unless it caught a page that was still moving                         |
| `intent`                      | `"undecided"`, `"commit"`, or `"cancel"`. Set as soon as you call `finish()` or `cancel()` |
| `id`                          | Number of this transition in its scene                                                     |
| `originKey`, `targetKey`      | The `nodeKey` of each page                                                                 |

Add your own movement to `startProgress`, so that a page caught halfway carries
on from where it is.

Calling `update()` while it settles catches it again. Call `finish()` once more to
let go.

`finish()` uses the [default rule](/api/animations#when-letting-go-counts) unless
you decide yourself:

<!-- fields: OriginFinishOptions -->

| Option    | Default          |                                          |
| --------- | ---------------- | ---------------------------------------- |
| `commit`  | The default rule | `true` to finish, `false` to spring back |
| `animate` | `true`           | `false` to jump straight to the end      |

`cancel()` takes `animate` as well.

## From outside a page

A scene has the same methods for code that is not on one of its pages. Pass the
key of the page to act on:

<<< @/examples/api/manual.ts#scene

<!-- fields: OriginScene -->

| Member                     |                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------ |
| `nodes`                    | Every mounted page, as an [`OriginSceneNode`](/api/types#originscenenode)            |
| `operations`               | Every transition still moving, as an [`OriginOperation`](/api/types#originoperation) |
| `roots`                    | Keys of the pages that no transition leads to                                        |
| `lastTransition`           | [Timings](#debugging) of the last transition, with `debug`                           |
| `contextFor(nodeKey)`      | The [`OriginContext`](/api/types#origincontext) of a page                            |
| `perform(nodeKey, action)` | Runs a transition from that page                                                     |
| `begin(nodeKey, action)`   | Starts one that you drive                                                            |

The first four are refs, for reading only.

## Errors

`perform()`, `begin()`, and `useOrigin()` fail with an `OriginSceneError`. Its
`code` says why:

| Code                | Why                                                        |
| ------------------- | ---------------------------------------------------------- |
| `origin-busy`       | This page is already opening or closing something          |
| `target-busy`       | The page to go back to is still moving                     |
| `no-previous-entry` | There is nothing to go back to                             |
| `inert-origin`      | The page is underneath another one                         |
| `undecided-forward` | Going back from a page that is still being dragged in      |
| `invalid-action`    | The action cannot work, such as `forward()` without a page |
| `missing-origin`    | The page to act on has gone                                |
| `missing-node`      | No page has that key                                       |
| `outside-scene`     | `useOrigin()` was called outside an `<OriginScene>`        |

`tryPerform()` handles the first two for you.

## Debugging

With `createOriginScene({ debug: true })`, a scene does two more things.

**It warns about jumps.** If a transition moves a page that was at rest on its very
first frame, the animation does not start where the last one ended. That usually
means a sheet or drawer that opens and closes with animations that do not mirror
each other.

**It times each transition.** `scene.lastTransition` holds the last one:

<!-- fields: OriginTransitionTiming -->

| Field           |                                               |
| --------------- | --------------------------------------------- |
| `preparationMs` | Time to mount and measure the new page        |
| `durationMs`    | Everything, including the time spent dragging |
| `springFrames`  | Frames drawn while settling                   |
| `maxFrameMs`    | The longest of those frames                   |
| `committed`     | Whether it finished                           |
| `operationId`   | Which transition it was                       |

Debugging adds a little work to every transition, so leave it off for your users.
