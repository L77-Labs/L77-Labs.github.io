import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { readFile, writeFile } from "node:fs/promises";

const base = (process.env.SITE_BASE || "/").replace(/\/?$/, "/");

// Read the localized date after rendering so drafts and alternate slugs follow
// exactly the same publication rules as the HTML.
let output;
const journalMap = sitemap({
  async serialize(item) {
    const route = new URL(item.url).pathname.slice(base.length);
    if (!/^(?:en\/)?journal\/[a-z0-9-]+\/$/.test(route)) return item;
    const html = await readFile(new URL(route + "index.html", output), "utf8");
    const lastmod = html.match(/"dateModified":"(\d{4}-\d\d-\d\d)"/)?.[1];
    return lastmod ? { ...item, lastmod } : item;
  },
});
const sitemapIndex = {
  name: "l77:sitemap-index",
  hooks: {
    "astro:config:done": ({ config }) => { output = config.outDir; },
    async "astro:build:done"({ dir }) {
      // The plugin uses the latest article date for the whole sitemap, even
      // when newer undated pages (projects, privacy, etc.) have been added.
      const file = new URL("sitemap-index.xml", dir);
      const index = await readFile(file, "utf8");
      const undated = index.replace(/<lastmod>[^<]*<\/lastmod>/g, "");
      if (undated !== index) await writeFile(file, undated);
    },
  },
};

export default defineConfig({
  site: process.env.SITE_URL || "http://localhost:4321",
  base,
  ...(process.env.L77_PREVIEW === "1" && {
    cacheDir: "./.preview-cache/astro",
    vite: {cacheDir:"./.preview-cache/vite"}
  }),
  build: { inlineStylesheets: "always" },
  redirects: {
    "/about/": base + "#about",
    "/en/about/": base + "en/#about"
  },
  trailingSlash: "always",
  integrations: [mdx(), journalMap, sitemapIndex],
  devToolbar: { enabled: false },
});
