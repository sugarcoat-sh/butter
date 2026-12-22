import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type DefaultTheme } from "vitepress";

const repo = "https://github.com/sugarcoat-sh/butter";
const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const source = (path: string) => local(`../../packages/core/src/${path}`);

/** Every type TypeDoc found (`npm run reference`), as one alphabetical list. */
function generatedTypes(): DefaultTheme.SidebarItem[] {
  const file = local("../reference/typedoc-sidebar.json");
  if (!existsSync(file)) return [];
  const groups: DefaultTheme.SidebarItem[] = JSON.parse(
    readFileSync(file, "utf8"),
  );
  return groups
    .filter((group) => !["Functions", "Variables"].includes(group.text ?? ""))
    .flatMap((group) => group.items ?? [])
    .sort((a, b) => a.text!.localeCompare(b.text!));
}

export default defineConfig({
  title: "Butter",
  description: "Scene transitions and gestures for Vue 3, without a router.",
  // Published beside the landing page, at butter.sugarcoat.sh/docs/.
  base: "/docs/",
  outDir: "../demo/dist/docs",
  cleanUrls: true,
  appearance: "dark",
  // Generated pages have no source file on GitHub to edit.
  transformPageData: (page) => {
    if (page.relativePath.startsWith("reference/"))
      page.frontmatter.editLink = false;
  },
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
      { text: "API", link: `${repo}/blob/main/packages/core/API.md` },
      {
        text: "Playground",
        link: "https://butter.sugarcoat.sh/playground/",
      },
    ],
    socialLinks: [{ icon: "github", link: repo }],
    editLink: { pattern: `${repo}/edit/main/docs/:path` },
    sidebar: [
      {
        text: "Guide",
        items: [
          { text: "What is Butter?", link: "/" },
          { text: "Getting started", link: "/guide/getting-started" },
          { text: "Gestures", link: "/guide/gestures" },
        ],
      },
      {
        text: "Reference",
        items: [
          {
            text: "API reference",
            link: `${repo}/blob/main/packages/core/API.md`,
          },
          { text: "Types", collapsed: true, items: generatedTypes() },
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
