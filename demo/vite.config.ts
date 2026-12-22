import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

const source = (path: string) =>
  fileURLToPath(new URL(`../packages/core/src/${path}`, import.meta.url));
const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Public hostname of the hosted site (see docker-compose.yml).
const allowedHosts = ["butter.harvmaster.com"];

export default defineConfig({
  base: "./",
  plugins: [vue()],
  build: {
    // The landing site at the root, the playground under /playground/.
    rolldownOptions: {
      input: {
        site: page("index.html"),
        playground: page("playground/index.html"),
      },
    },
  },
  resolve: {
    // Develop against the library source so edits hot-reload in the playground.
    alias: [
      {
        find: /^@sugarcoat\.sh\/butter\/style\.css$/,
        replacement: source("style.css"),
      },
      { find: /^@sugarcoat\.sh\/butter$/, replacement: source("index.ts") },
    ],
  },
  server: { host: true, allowedHosts },
  preview: { host: true, port: 5173, allowedHosts },
});
