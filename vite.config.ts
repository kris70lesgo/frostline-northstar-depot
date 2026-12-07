import { defineConfig } from "vite";

export default defineConfig({
  server: { host: "0.0.0.0", port: 5174, strictPort: true },
  build: {
    target: "es2022",
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three-engine";
        },
      },
    },
  },
});
