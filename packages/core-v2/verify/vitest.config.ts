import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

/*
 * Differential verification against a previous core-v2 implementation.
 * Run `setup-baseline.sh <git-ref>` first; see README.md.
 */
export default defineConfig({
  plugins: [vue() as never],
  test: {
    root: __dirname,
    environment: "happy-dom",
    include: ["*.diff.ts"],
    testTimeout: 120_000,
    benchmark: { include: ["*.bench.ts"] },
  },
});
