# Vitrine

Routeless, component-owned scene transitions and gesture recognition for Vue 3.

A mounted component originates a transition that creates another component,
animates both relative to its own coordinate frame, and keeps the previous
instance mounted until a committed back operation pops it. There is no router,
route table, or globally active view.

```ts
import {
  OriginScene,
  createOriginScene,
  forward,
  gesture,
  originView,
  slideLeft,
} from "@patisserie/vitrine";
import "@patisserie/vitrine/style.css";
```

Start with the [package README](packages/core/README.md), then the
[API reference](packages/core/API.md).

## Repository

| Path                               | What                                               |
| ---------------------------------- | -------------------------------------------------- |
| [`packages/core`](packages/core)   | The `@patisserie/vitrine` library                  |
| [`demo`](demo)                     | Playground: tune a transition on a simulated phone |
| [`docs`](docs)                     | Architecture notes                                 |
| [`skills/vitrine`](skills/vitrine) | Agent skill for building with the library          |
| [`external/bugs`](external/bugs)   | Standalone browser bug reproductions               |

The repository is an npm workspace; one install at the root covers everything.

```sh
npm install
npm run dev          # playground with hot reload against the library source
npm test             # library and playground tests
npm run typecheck    # all workspaces
npm run build        # library, then playground
npm run format       # prettier
```

The library also has
[real-browser feel tests](packages/core/tests/browser/README.md) and
[benchmarks](packages/core/bench/README.md).

## Playground

The playground edits one reactive transition config. The simulated phone runs a
real `OriginScene` whose choreography and gestures read that config, so every
change applies live, even to a transition you are halfway through. You can:

- start from a preset (push, sheet, fade, zoom, reveal, drop) and tune where the
  incoming screen starts and where the outgoing screen ends;
- choose stacking, release threshold, and where each gesture may begin;
- drag on the phone, or scrub a push or back frame by frame with the slider;
- copy the generated code, which a test keeps identical to what you see.

## Publishing

```sh
npm publish -w @patisserie/vitrine
```

`prepublishOnly` typechecks, tests, and builds the package first.
