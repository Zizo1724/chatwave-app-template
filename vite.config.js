import { defineConfig } from "vite";

// Relative paths: the built page is opened from file:// inside the Android WebView.
export default defineConfig({
  base: "./",
  build: { outDir: "dist", emptyOutDir: true, assetsInlineLimit: 0 },
});
