import { defineConfig } from "vite";

// base: './' so the built game works from a GitHub Pages sub-path.
export default defineConfig({
  base: "./",
  server: { port: 5173 },
  build: { outDir: "dist", chunkSizeWarningLimit: 2000 },
});
