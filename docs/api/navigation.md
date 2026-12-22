# Navigation

## useOrigin()

Gives a component control over the page it is on. Call it in `setup` of any
component inside an `<OriginScene>`; anywhere else it throws.

<<< @/examples/api/navigation.ts#use

<!-- fields: UseOrigin -->

| Name                 | Type                             |                                                                             |
| -------------------- | -------------------------------- | --------------------------------------------------------------------------- |
| `tryPerform(action)` | `Promise<boolean>`               | Runs a transition. Does nothing if one is still running. Use it for buttons |
| `perform(action)`    | `Promise<boolean>`               | The same, but rejects if one is still running                               |
| `begin(action)`      | `Promise<OriginOperationHandle>` | Starts a transition that [you drive yourself](/api/manual)                  |
| `canGoBack`          | `ComputedRef<boolean>`           | Whether there is a page underneath                                          |
| `view`               | `ComputedRef<OriginView>`        | This page, as described with `originView()`                                 |
| `previous`           | `ComputedRef<OriginView>`        | The page underneath, or `undefined`                                         |
| `context`            | `ComputedRef<OriginContext>`     | All of this as [one object](/api/types#origincontext)                       |
| `nodeKey`            | `string`                         | Unique key of this page in its scene                                        |
| `scene`              | `OriginScene`                    | The scene the page is in                                                    |

`tryPerform()` and `perform()` resolve once the page has settled: `true` if it
got there, `false` if it was turned around on the way. `tryPerform()` also
resolves with `false` when it did nothing. Mistakes, such as going back from the
first page, [reject](/api/manual#errors).

## forward()

Opens a page and keeps this one underneath.

<<< @/examples/api/navigation.ts#forward

## back()

Returns to the page underneath, and removes this one once it has left.

<<< @/examples/api/navigation.ts#back

It takes no page, because the one to return to is still there.

## replace()

Opens a page in place of this one. Going back from it skips this page, which is
removed once the new one has arrived.

<<< @/examples/api/navigation.ts#replace

## With and without an animation

| Call                                          | Use it for                                                 |
| --------------------------------------------- | ---------------------------------------------------------- |
| `forward(view, animation)`, `back(animation)` | `perform()` and `tryPerform()`                             |
| `forward(view)`, `back()`                     | A gesture's `.navigate()`, which gets it from `.animate()` |

## Which page is on top

`forward()` and `replace()` bring the new page in on top. `back()` reveals the
old one underneath. Turn that around with `placement`, as the last argument:

<<< @/examples/api/navigation.ts#placement

<!-- fields: OriginNavigationActionOptions -->

| Option      | Type                   | Default                              |
| ----------- | ---------------------- | ------------------------------------ |
| `placement` | `"above"` or `"under"` | `"above"`, or `"under"` for `back()` |
