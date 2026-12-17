# Benchmarks

Compares the library's performance against an earlier implementation (by default
`main`).

From `packages/core`:

```sh
bench/setup-baseline.sh main   # extract into bench/.baseline/
ONLY=baseline npm run bench
ONLY=current npm run bench
```

`scene.bench.ts` measures compositing, push/back cycles, and rendered frames.
Run each implementation in its own process with `ONLY=`; running both in one
process biases whichever runs second.

Behavioural verification lives with the unit tests: `tests/property.test.ts`
drives random operation sequences and pointer streams and checks the scene's
structural invariants after every step. Set `PROPERTY_SEEDS` to run more.
