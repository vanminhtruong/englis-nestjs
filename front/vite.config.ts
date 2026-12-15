import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vueJsx from "@vitejs/plugin-vue-jsx";
import vueDevTools from "vite-plugin-vue-devtools";
import { halloweenSceneAsset } from "./scripts/halloweenSceneAsset";

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => ({
  // GitHub Pages serves this project from /<repo>/; local Vite stays at /.
  base: process.env.GITHUB_PAGES_BASE || "/",
  plugins: [halloweenSceneAsset(), vue(), vueJsx(), vueDevTools()],
  ...(mode === 'android' ? {
    define: {
      'import.meta.env.VITE_BACKEND_CONFIG_URL': JSON.stringify(
        'https://raw.githubusercontent.com/vanminhtruong/englis-nestjs/backend-runtime/backend.json'
      ),
    },
  } : {}),
  resolve: {
    alias: {
      ...(command === "serve" ? {
        "./seasonalArtworkUrls": fileURLToPath(new URL("./src/utils/seasonalArtworkUrls.dev.ts", import.meta.url)),
      } : {}),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
}));
