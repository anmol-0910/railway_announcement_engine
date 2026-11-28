import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/get_state": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/stream": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/translate": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/static": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
    },
  },
});