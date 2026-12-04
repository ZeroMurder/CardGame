import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite — сервер разработки и сборщик клиентского приложения.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Все запросы /api Vite перенаправляет на Node.js сервер.
      "/api": "http://localhost:3001"
    }
  }
});
