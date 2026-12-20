import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";

// Use the published entry, not the playground's source alias. This catches
// lost purity annotations as well as accidental top-level side effects.
const entry = fileURLToPath(new URL("./fade.js", import.meta.url));
const result = await build({
  configFile: false,
  logLevel: "error",
  build: {
    write: false,
    rolldownOptions: { input: entry, external: ["vue"] },
  },
});

const library = await readFile(new URL("../../dist/index.js", import.meta.url));
const consumer = result.output
  .filter((file) => file.type === "chunk")
  .map((file) => file.code)
  .join("");
console.log(
  `Butter ESM: ${library.length} bytes (${gzipSync(library).length} gzip)`,
);
console.log(`Fade only: ${Buffer.byteLength(consumer)} bytes (Vue external)`);
assert.match(consumer, /opacity/);
// A single opacity preset fits comfortably below the gesture builder alone.
assert.ok(
  Buffer.byteLength(consumer) < 512,
  "Unused code retained by fade import",
);
