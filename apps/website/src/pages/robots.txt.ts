import type { APIRoute } from "astro";
import { url } from "../lib";
export const GET: APIRoute = (ctx) =>
  new Response(
    "User-agent: *\nAllow: /\nSitemap: " +
      new URL(url("sitemap-index.xml"), ctx.site) +
      "\n",
  );
