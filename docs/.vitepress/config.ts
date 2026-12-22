import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";

const repo = "https://github.com/sugarcoat-sh/butter";
const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const source = (path: string) => local(`../../packages/core/src/${path}`);

export default defineConfig({
  title: "Butter",
  description: "Scene transitions and gestures for Vue 3, without a router.",
  // Published beside the landing page, at butter.sugarcoat.sh/docs/.
  base: "/docs/",
  outDir: "../demo/dist/docs",
  cleanUrls: true,
  appearance: "dark",
  head: [["link", { rel: "icon", href: "/docs/favicon.svg" }]],
  vite: {
    publicDir: local("../../demo/public"),
    resolve: {
      // Demos run the library source, so edits to it hot-reload here too.
      alias: [
        {
          find: /^@sugarcoat\.sh\/butter\/style\.css$/,
          replacement: source("style.css"),
        },
        { find: /^@sugarcoat\.sh\/butter$/, replacement: source("index.ts") },
      ],
    },
  },
  themeConfig: {
    logo: "/favicon.svg",
    search: { provider: "local" },
    outline: [2, 3],
    nav: [
      { text: "Guide", link: "/guide/getting-started", activeMatch: "/guide/" },
      { text: "API", link: "/api/", activeMatch: "/api/" },
      {
        text: "Playground",
        link: "https://butter.sugarcoat.sh/playground/",
      },
    ],
    socialLinks: [
      {
        icon: "npm",
        link: "https://www.npmjs.com/package/@sugarcoat.sh/butter",
      },
      { icon: "github", link: repo },
    ],
    editLink: { pattern: `${repo}/edit/main/docs/:path` },
    sidebar: [
      {
        text: "Guide",
        items: [
          { text: "What is Butter?", link: "/" },
          { text: "Getting started", link: "/guide/getting-started" },
          { text: "Gestures", link: "/guide/gestures" },
          { text: "On real phones", link: "/guide/phones" },
        ],
      },
      {
        text: "API reference",
        items: [
          { text: "Overview", link: "/api/" },
          { text: "Scenes", link: "/api/scenes" },
          { text: "Navigation", link: "/api/navigation" },
          { text: "Gestures", link: "/api/gestures" },
          { text: "Animations", link: "/api/animations" },
          { text: "Manual control", link: "/api/manual" },
          { text: "Types", link: "/api/types" },
        ],
      },
      {
        text: "More",
        items: [
          { text: "Architecture", link: "/architecture" },
          { text: "Migrate to 0.0.3", link: "/migrations/0.0.2-to-0.0.3" },
        ],
      },
    ],
  },
});
