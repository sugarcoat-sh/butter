# Getting started

Build a small app with two pages. You will be able to tap or swipe between
them, and whatever you type on the first page will still be there when you
return.

<Demo hint="Type a name, then swipe left or tap the button."><App /></Demo>

<script setup>
import App from "../examples/getting-started/App.vue";
</script>

## Install

Butter needs Vue 3.5 or newer and has no other dependencies.

```sh
npm install @sugarcoat.sh/butter
```

## Create a scene

A **scene** holds the pages that are open. Create one with the page to start
on, and render it:

<<< @/examples/getting-started/App.vue

`originView()` describes a page: which component to show and, optionally, its
props. The scene creates the component when it is needed.

The scene fills its parent, so the parent needs a height. For a full-screen app:

```css
html,
body,
#app {
  height: 100%;
  margin: 0;
}
```

::: tip
Import the stylesheet once, anywhere in your app. Without it, pages are not
positioned and transitions do not work.
:::

## Open a page

The first page offers two ways to open the second: a button and a swipe.

<<< @/examples/getting-started/HomeView.vue

Both say the same two things:

- **What happens:** `forward()` opens a page on top of this one.
- **How it looks:** `slideLeft` brings it in from the right.

For the button, `useOrigin()` is this page's handle on the scene, and
`tryPerform()` runs the whole transition. A second tap while it is still running
does nothing.

For the swipe, `gesture` describes the movement and `<OriginGesture>` is the
element it works on. The transition now follows the finger, and finishes or
springs back when the finger lifts.

## Go back

The second page mirrors the first:

<<< @/examples/getting-started/ProfileView.vue

`back()` takes no page, because the one to return to is still there. That is why
the name you typed survives: the first page was hidden, not destroyed. The
second page is removed once you have left it.

Use `slideRight` to undo `slideLeft`. The two mirror each other, so a page that
is caught halfway can turn around without a jump.

## Next steps

- [Gestures](/guide/gestures): where a swipe may start, when it counts, and how
  to combine it with scrolling.
- [Playground](https://butter.sugarcoat.sh/playground/){target="_self"}: tune a
  transition on a simulated phone and copy the code.
- [API reference](https://github.com/sugarcoat-sh/butter/blob/main/packages/core/API.md):
  every function, component, and option.
