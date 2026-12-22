# Real-browser feel tests

This folder drives a production build with scene debugging enabled in Chromium with emulated touch input,
which happy-dom cannot model: implicit touch pointer capture, native
scrolling, `pointercancel`, frame timing, and rendered styles. It checks:

- **recognition** on human-like traces: wobbly and diagonal starts, a small
  wind-up the wrong way, a twitch at lift-off, slow and short drags, flicks,
  and vertical scrolls that must not trigger gestures;
- **a mouse let go while still moving**, including the order Chromium on macOS
  can report it in: a move with no button held, then the release;
- **frame pacing** while a finger drags (p95 ≤ 20ms, ≤ 5% of frames over
  20ms) for a horizontal swipe and a scroll-edge dismiss;
- **behaviour**: swipes over nested scrollers, native scrolling beside
  gestures, scroll-edge dismissal, catching a page mid-push, `onCommit` inside
  `pointerup`, and the opt-in continuity warning.

From `packages/core`:

```sh
npm run test:feel
```

Set `CHROMIUM_PATH` to use a Chromium other than Playwright's own.
