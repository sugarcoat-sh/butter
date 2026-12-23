<img src="demo/public/logo.svg" alt="" width="96" height="96" />

# Butter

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
} from "@sugarcoat.sh/butter";
import "@sugarcoat.sh/butter/style.css";
```

**[Read the documentation](https://butter.sugarcoat.sh/docs/)**, or go straight to
[getting started](https://butter.sugarcoat.sh/docs/guide/getting-started), the
[API reference](https://butter.sugarcoat.sh/docs/api/), or the
[playground](https://butter.sugarcoat.sh/playground/). When upgrading, follow the
[migration guides](docs/migrations).

## Repository

| Path                             | What                                                        |
| -------------------------------- | ----------------------------------------------------------- |
| [`packages/core`](packages/core) | The `@sugarcoat.sh/butter` library                          |
| [`demo`](demo)                   | Website: landing page, and the playground at `/playground/` |
| [`docs`](docs)                   | Documentation, published at `/docs/`                        |
| [`skills/butter`](skills/butter) | Agent skill for building with the library                   |

The repository is an npm workspace; one install at the root covers everything.

```sh
npm install
npm run dev          # website and playground, hot reloading the library source
npm run dev:docs     # documentation, likewise
npm test             # library and website tests
npm run typecheck    # all workspaces
npm run build        # library, then website and docs
npm run format       # prettier
```

The library also has
[real-browser feel tests](packages/core/tests/browser/README.md) and
[benchmarks](packages/core/bench/README.md).

## Website

`demo/` is the project website, built with Butter itself. Every phone on the
landing page (`index.html`, source in `demo/src/site`) is a live
`OriginScene`: a hero driven by a scripted "ghost finger" through the public
operation API until you grab it, a side-by-side with a CSS router transition,
an annotated gesture builder, sheet, drawer, card-zoom and slide-to-pay
patterns, and an X-ray of the retained view stack.

## Documentation

`docs/` is a [VitePress](https://vitepress.dev) site, built into the website's
`/docs/` folder. The guides show and run the files in `docs/examples`, which are
type-checked with everything else. The API reference is written by hand in
`docs/api`, and the build fails when it no longer matches the library: when an
export is missing, or a table marked `<!-- fields: SomeType -->` lists other
fields than that type has.

## Playground

The playground (`/playground/`, source in `demo/src/playground`) edits one reactive transition config. The simulated phone runs a
real `OriginScene` whose choreography and gestures read that config, so every
change applies live, even to a transition you are halfway through. You can:

- start from a preset (push, sheet, fade, zoom, reveal, drop) and tune where the
  incoming screen starts and where the outgoing screen ends;
- choose stacking, release threshold, and where each gesture may begin;
- drag on the phone, or scrub a push or back frame by frame with the slider;
- copy the generated code, which a test keeps identical to what you see.

## Publishing

GitHub Actions publishes the public package after formatting, typechecks,
unit tests, builds, and browser tests pass.

### One-time setup

1. In GitHub repository settings, create the `npm` environment. Restrict
   deployments to the `main` branch and release tags matching `v*.*.*`.
2. Before merging the workflow, create a short-lived [granular npm token](https://docs.npmjs.com/creating-and-viewing-access-tokens/)
   with **Read and write (stage only)** for the
   `@sugarcoat.sh` scope only. Store it as the `NPM_BOOTSTRAP_TOKEN` secret
   in that GitHub environment. The first push to `main` stages the package.
   On npmjs.com, open **Staged Packages**, review the version and approve it
   with 2FA. npm displays a public `0.0.0-stage` placeholder until approval.
3. In the new package's npm settings, add a [trusted publisher](https://docs.npmjs.com/trusted-publishers/)
   for GitHub Actions. Enter owner `sugarcoat-sh`, repository `butter`,
   workflow filename `ci.yml`, and environment `npm`. Allow `npm publish`.
4. Delete the GitHub secret and revoke the token on npm. Push another
   commit to `main` within two days to validate the trusted publisher.

### Release channels

- **Each untagged push to `main`** is published as a development build, such as
  `0.1.1-development.20261217121949`, on the `development` dist-tag:
  `npm install @sugarcoat.sh/butter@development`.
- **A release** is a tag matching the package version, on a commit on `main`:

  ```sh
  npm version 0.2.0 -w @sugarcoat.sh/butter --no-git-tag-version
  git commit -am "Release 0.2.0"
  git tag v0.2.0
  git push origin main v0.2.0
  ```

  It is published on the `latest` dist-tag. A tag that doesn't match the
  package version, or isn't on `main`, fails the run.
