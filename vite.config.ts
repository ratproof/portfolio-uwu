import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // A missing file used to be answered with index.html and cached for hours, which left some
  // browsers holding a page where the stylesheet should be. vercel.json now sends a real 404;
  // the new folder name gives every file a fresh address, so those bad copies are never used again.
  build: { assetsDir: "static" },
  server: {
    proxy: {
      // Browser can't hit Discord / t.me directly (CORS); proxy in dev.
      "/api/discord": {
        target: "https://discord.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/discord/, "/api/v10"),
      },
      "/api/telegram": {
        target: "https://t.me",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/telegram/, ""),
      },
    },
  },
});
