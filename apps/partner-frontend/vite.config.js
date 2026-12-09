import { defineConfig } from "vite";
export default defineConfig({
  envDir: false,
  server: {
    host: "0.0.0.0",
    port: 5175,
    strictPort: true,
    watch: { usePolling: true },
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3001",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
