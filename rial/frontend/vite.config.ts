// vite.config.ts
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ""); // reads .env[.*]
  const apiBase = env.VITE_API_BASE || "http://localhost:8000";

  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    server: {
      host: true,
      port: 5173,
      // Optionally proxy /api to backend during dev
      // (your client already uses full baseURL, so this is optional)
      proxy: {
        "/api": {
          target: apiBase,
          changeOrigin: true
        }
      }
    }
  };
});
