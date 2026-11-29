import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// The gallery as one self-contained page; scripts/gallery-html.ts adds its data.
export default defineConfig({
  root: "viewer",
  publicDir: false,
  plugins: [viteSingleFile()],
  build: {
    outDir: "../build/gallery",
    emptyOutDir: true,
    target: "es2022",
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    rollupOptions: { input: "viewer/gallery.html" },
  },
});
