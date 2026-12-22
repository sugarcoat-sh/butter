# What is Butter?

Butter gives Vue 3 apps the kind of navigation people expect from a phone:
pages that follow your finger, spring into place, and are still exactly as you
left them when you come back.

<Demo hint="Type a name, then swipe left or tap the button."><GettingStarted /></Demo>

<script setup>
import GettingStarted from "./examples/getting-started/App.vue";
</script>

There is no router. A component opens another component, and Butter animates
between the two and remembers how to get back.

- **The previous page stays mounted.** Its text fields, scroll position, and
  state are untouched, because it was never destroyed.
- **Gestures drive the transition itself.** A swipe can be reversed, caught
  halfway, or flicked, and the page is always where the finger put it.
- **Each page declares its own gestures.** There is no global list of routes or
  transitions to keep in sync.

Butter does not handle URLs. Use it for a mobile web app, an installed app, or
one part of a larger page, and keep your router for anything that needs a link.

[Get started](/guide/getting-started)
