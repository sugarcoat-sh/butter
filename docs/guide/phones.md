# On real phones

A phone's browser and operating system want some of the same touches as your
gestures do. This is how Butter shares them, and what is left to you.

## Scrolling

Scrolling stays with the browser, so it is as smooth as on any other page. For
that, every gesture element gets a CSS `touch-action` that leaves the browser
whatever its gestures do not use:

| Gestures                                          | The browser keeps              |
| ------------------------------------------------- | ------------------------------ |
| Left or right                                     | Scrolling up and down          |
| Up or down                                        | Scrolling sideways             |
| Both                                              | Nothing                        |
| `.from.scrollEdge(list, "top")` with `.to.down()` | Everything except pulling down |
| The same, inside `list` once it is scrolled       | Everything                     |

This also reaches lists inside the element, which is one reason to import the
stylesheet. If something in there scrolls the same way as a gesture moves, such as
a row of chips on a page you swipe sideways,
[leave it alone](/guide/gestures#leave-an-element-alone).

Safari cannot reserve a single direction. There, a `.from.scrollEdge()` gesture
decides in JavaScript instead, once the finger has moved 15 to 20 pixels.

## Swipes from the edge of the screen

These belong to the phone. On iOS, a swipe from the left edge goes back in
Safari's history, also in an app on the home screen. On Android, a swipe from
either side is the system's back gesture. A page cannot turn them off, so:

- Start your own gesture further in, or from a wide zone such as
  `.from.left("20%")`.
- Give every gesture a button that does the same.

In an installed Android app, you can answer the system's back gesture instead of
letting it close the app. Chrome tells you about it through a `CloseWatcher`:

<<< @/examples/api/close-watcher.ts

TypeScript needs the package `@types/dom-close-watcher` for this.

Call it after each navigation, from `.onCommit()` or a click: Chrome only
allows a new watcher after the user has done something. In browsers without
`CloseWatcher`, call `history.pushState()` when you open a page, and go back when
`popstate` fires.

On a computer, swiping sideways with two fingers may also go back in the
browser's history. `overscroll-behavior-x: none` on the element that scrolls
prevents it.

## Vibration

Browsers only allow vibration during a touch. The
[hooks](/guide/gestures#give-feedback) run inside it, so call it there, and not
after an `await`.

| Where                | How                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Android              | `navigator.vibrate(10)`                                                                                                                     |
| iOS, in Safari       | No official way. Toggling a hidden `<input type="checkbox" switch>` gives a tick on iOS 18 and later, but Apple may change that at any time |
| Apps using Capacitor | `Haptics.impact()` from `@capacitor/haptics`                                                                                                |

## Test on a phone

These gestures are not part of any web standard and change between versions. An
emulator in a desktop browser has none of them, so try your app on a real iPhone
and a real Android phone.
