import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

const source = (path: string) =>
  fileURLToPath(new URL(`../packages/core/src/${path}`, import.meta.url));

// Public hostname of the hosted playground (see docker-compose.yml).
const allowedHosts = ["v2.demo.native-router.harvmaster.com"];

export default defineConfig({
  base: "./",
  plugins: [vue()],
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
