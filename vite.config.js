import { defineConfig } from "vite";

// base "./" because the built page is loaded from file:// inside the Android WebView, where absolute
// "/assets/..." paths resolve to the device root and 404.
export default defineConfig({
  base: "./",
  build: { outDir: "dist", emptyOutDir: true, assetsInlineLimit: 0 },
});
