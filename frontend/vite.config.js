import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev and preview, /api is proxied to the Express backend.
const proxy = {
  "/api": { target: process.env.VITE_PROXY_TARGET || "http://localhost:5000", changeOrigin: true },
};

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three")) return "three";
          if (id.includes("node_modules")) return "vendor";
        },
      },
    },
  },
});
