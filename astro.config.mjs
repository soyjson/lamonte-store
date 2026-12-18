// @ts-check
import { defineConfig } from "astro/config";

import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "server",
  adapter: vercel({
    maxDuration: 30,
  }),
  devToolbar: {
    enabled: false,
  },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    server: {
      proxy: {
        // Hanya WebSocket di dev lokal. /api sengaja TIDAK diproksi: ditangani endpoint Astro (BFF).
        "/ws": {
          target: process.env.API_URL ?? "http://localhost:3001",
          ws: true,
          changeOrigin: true,
        },
      },
    },
  },
});
