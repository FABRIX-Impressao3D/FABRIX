import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // O chunk do visualizador 3D (three.js, ~610 KB) é carregado sob demanda.
    chunkSizeWarningLimit: 650,
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: process.env.API_PROXY_TARGET ?? "http://localhost:3333",
        changeOrigin: true,
      },
      // Tempo real (mensagens): o Socket.IO usa WebSocket no mesmo host.
      "/socket.io": {
        target: process.env.API_PROXY_TARGET ?? "http://localhost:3333",
        changeOrigin: true,
        ws: true,
      },
    },
    watch: {
      usePolling: process.env.USE_POLLING === "true",
    },
  },
});
