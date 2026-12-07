// vite.config.ts
// ============================================================================
// base указывает на имя репозитория: сайт живёт по адресу
// https://ZeroMurder.github.io/CardGame/, а не в корне домена.
// Без base все ссылки на /assets/* уйдут в /assets/* → 404.
// ============================================================================

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/CardGame/",
  build: {
    outDir: "dist",
    sourcemap: false,
  },
  server: {
    port: 5173,
    open: true,
  },
});