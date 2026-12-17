# Benchmarks

Compares the library's performance against an earlier implementation (by default
`main`).

From `packages/core`:

```sh
verify/setup-baseline.sh main   # extract into verify/.baseline/
ONLY=baseline npm run bench
ONLY=rewrite npm run bench
```

`scene.bench.ts` measures compositing, push/back cycles, and rendered frames.
Run each implementation in its own process with `ONLY=`; running both in one
process biases whichever runs second.

Behavioural verification lives with the unit tests: `tests/property.test.ts`
drives random operation sequences and pointer streams and checks the scene's
structural invariants after every step. Set `PROPERTY_SEEDS` to run more.

## Real-browser feel tests

`browser/` drives a development build in Chromium with emulated touch input,
which happy-dom cannot model: implicit touch pointer capture, native
scrolling, `pointercancel`, frame timing, and rendered styles. It checks:

- **recognition** on human-like traces: wobbly and diagonal starts, a small
  wind-up the wrong way, a twitch at lift-off, slow and short drags, flicks,
  and vertical scrolls that must not trigger gestures;
- **frame pacing** while a finger drags (p95 ≤ 20ms, ≤ 5% of frames over
  20ms) for a horizontal swipe and a scroll-edge dismiss;
- **behaviour**: swipes over nested scrollers, native scrolling beside
  gestures, scroll-edge dismissal, `onCommit` inside `pointerup`, and the
  development continuity warning.

```sh
npm run test:feel
```

Set `CHROMIUM_PATH` to use a Chromium other than Playwright's own.
