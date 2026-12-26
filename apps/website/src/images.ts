import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { getImage } from "astro:assets";
import { imageMetadata } from "astro/assets/utils";
import { base, url } from "./lib";

// Only read images referenced by the rendered page. Originals under public/
// remain available to Open Graph, the editor and the full-size viewer.
async function source(path: string) {
  const bytes = await readFile("public/" + path);
  return {
    src: url(path),
    ...await imageMetadata(bytes, path),
    // Public filenames can stay the same when the underlying image changes.
    digest: createHash("sha256").update(bytes).digest("hex"),
  };
}

const logo = "art/lmx-mark-v1.png";
export const brandIcon = import.meta.env.DEV ? url(logo) :
  (await getImage({src: await source(logo), width: 96, format: "png"})).src;

async function variants(path: string, thumbnail: boolean) {
  if (import.meta.env.DEV || !/^media\/[\w-]+\.(?:png|jpe?g|webp)$/i.test(path)) return;
  // Incomplete drafts may still reference missing or unreadable uploads.
  const src = await source(path).catch(() => undefined);
  if (!src) return;
  const image = await getImage({
    src,
    width: Math.min(src.width, thumbnail ? 240 : 800),
    widths: thumbnail ? [120, 240, 480, 720] : [480, 800, 1200, 1600],
    format: "webp",
    quality: thumbnail ? 80 : 86,
  });
  return {
    src: image.src, srcset: image.srcSet.attribute,
    sizes: thumbnail ? "(max-width: 720px) 96px, 240px" : "(max-width: 890px) 90vw, 800px",
    width: src.width, height: src.height,
  };
}

export async function coverImage(path: string, thumbnail = false) {
  return await variants(path, thumbnail) ?? {
    src: url(path), ...(thumbnail && {width: 320, height: 200}),
  };
}

// MarkdownIt escapes user HTML. Preserve its alt text, title, links and
// original src. The browser uses srcset while the viewer uses the original.
export async function readingImages(html: string) {
  const images = new Map<string, string>();
  const pattern = /<img src="([^"]+)"/g;
  for (const [tag, src] of html.matchAll(pattern)) {
    if (!src.startsWith(base) || images.has(tag)) continue;
    const image = await variants(src.slice(base.length), false);
    if (!image) continue;
    const { width, height, srcset, sizes } = image;
    images.set(tag, tag + ` width="${width}" height="${height}" srcset="${srcset}" sizes="${sizes}" loading="lazy" decoding="async"`);
  }
  return html.replace(pattern, tag => images.get(tag) ?? tag);
}
