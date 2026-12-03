import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
export default defineConfig({
  site: process.env.SITE_URL || "http://localhost:4321",
  base: process.env.SITE_BASE || "/",
  ...(process.env.L77_PREVIEW === "1" && {
    cacheDir: "./.preview-cache/astro",
    vite: {cacheDir:"./.preview-cache/vite"}
  }),
  build: { inlineStylesheets: "always" },
  trailingSlash: "always",
  integrations: [mdx(), sitemap()],
  devToolbar: { enabled: false },
});
