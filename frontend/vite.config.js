import { defineConfig } from "vite";

const backend = process.env.BACKEND_URL || "http://127.0.0.1:8000";

export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/admin": { target: backend, changeOrigin: false },
      "/static": { target: backend, changeOrigin: false },
      "/api": { target: backend, changeOrigin: false },
      "/media": { target: backend, changeOrigin: false }
    }
  }
});
