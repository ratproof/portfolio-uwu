import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

declare const process: { env: Record<string, string | undefined> };

// Puts the script and styles inside index.html, so the site always arrives in one piece.
// As separate files, someone loading the page while a new version went live could get the new page
// but not its stylesheet, and Cloudflare then had their browser remember that for 4 hours.
function inlineAssets(): Plugin {
  return {
    name: "inline-assets",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const html = bundle["index.html"];
      if (html?.type !== "asset") throw new Error("inline-assets: index.html is missing");
      let page = String(html.source);

      const swap = (tag: RegExp, replacement: string) => {
        if (!tag.test(page)) throw new Error(`inline-assets: ${tag} not found in index.html`);
        page = page.replace(tag, () => replacement);
      };

      for (const [file, item] of Object.entries(bundle)) {
        if (item.type === "chunk") {
          // these would end the script tag early if they appeared inside a string
          const code = item.code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "\\x3C!--");
          swap(new RegExp(`<script[^>]*src="/${file}"[^>]*></script>`), `<script type="module">${code}</script>`);
          delete bundle[file];
        } else if (file.endsWith(".css")) {
          swap(new RegExp(`<link[^>]*href="/${file}"[^>]*>`), `<style>${String(item.source)}</style>`);
          delete bundle[file];
        }
      }
      html.source = page;
    },
  };
}

export default defineConfig({
  plugins: [react(), inlineAssets()],
  // "listen along" needs a YouTube key on the server (api/youtube.ts), so hide its button without one
  define: { __LISTEN__: JSON.stringify(Boolean(process.env.YOUTUBE_API_KEY)) },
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
