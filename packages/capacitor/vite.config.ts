import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      formats: ["es"],
      fileName: "index",
    },
    rollupOptions: {
      external: [
        "@capacitor/app",
        "@capacitor/core",
        "@capacitor/haptics",
        "@native-vue-router/core",
      ],
    },
  },
});
