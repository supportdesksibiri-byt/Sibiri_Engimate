import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv, type Plugin } from "vite";
import { defineConfig } from "vitest/config";

/** sitemap.xml needs absolute URLs, so it is emitted only when VITE_SITE_URL is set. */
function sitemap(siteUrl: string | undefined): Plugin {
  const pages = ["/", "/about", "/colleges", "/pricing", "/contact", "/privacy"];
  return {
    name: "sitemap",
    apply: "build",
    generateBundle() {
      if (!siteUrl) return;
      const base = siteUrl.replace(/\/$/, "");
      const urls = pages.map((p) => `  <url><loc>${base}${p}</loc></url>`).join("\n");
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss(), sitemap(env.VITE_SITE_URL)],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    server: {
      port: 5173,
      proxy: {
        "/api": { target: env.VITE_DEV_API_TARGET || "http://localhost:5000", changeOrigin: true },
      },
    },
    build: {
      target: "es2022",
      sourcemap: true,
    },
    test: { environment: "jsdom", setupFiles: ["./src/test-setup.ts"], globals: true },
  };
});
