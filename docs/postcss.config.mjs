import { postcssIsolateStyles } from "vitepress";

// Keeps the docs' own typography out of `.vp-raw`, where the demos run.
export default { plugins: [postcssIsolateStyles()] };
