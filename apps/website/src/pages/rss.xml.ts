import { entries, site, url } from "../lib";
import type { APIRoute } from "astro";
const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const GET: APIRoute = async (ctx) => {
  const absolute = (path: string) => esc(new URL(url(path), ctx.site).href);
  const articles = (await entries(false)).journal;
  const items = articles.map(
    (p) =>
      "<item><title>" +
      esc(p.data.title) +
      "</title><link>" +
      absolute("journal/" + p.id + "/") +
      "</link><guid>" +
      absolute("journal/" + p.id + "/") +
      "</guid><description>" +
      esc(p.data.description) +
      "</description><pubDate>" +
      new Date(p.data.date).toUTCString() +
      "</pubDate></item>",
  );
  return new Response(
    '<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>' +
      esc(site.name) +
      "</title><link>" +
      absolute("") +
      "</link><description>" +
      esc(site.description) +
      "</description>" +
      items.join("") +
      "</channel></rss>",
  );
};
