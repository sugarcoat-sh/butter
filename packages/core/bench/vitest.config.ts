import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

/*
 * Benchmarks against a previous implementation of the library.
 * Run `setup-baseline.sh <git-ref>` first; see README.md.
 */
export default defineConfig({
  plugins: [vue() as never],
  test: {
    root: import.meta.dirname,
    environment: "happy-dom",
    testTimeout: 120_000,
    // The default reporter hides benchmark tables outside a TTY.
    reporters: ["verbose"],
    benchmark: { include: ["*.bench.ts"] },
  },
});
