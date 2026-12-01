import { getCollection } from "astro:content";
import { settingsSchema } from "@l77/schema";
import raw from "../../../content/site.json";
export const site = settingsSchema.parse(raw);
export const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
export const url = (path = "") => base + path.replace(/^\//, "");
export async function entries(en: boolean) {
  const visible = (p: {
    data: {
      draft: boolean;
      titleEn: string;
      descriptionEn: string;
      bodyEn: string;
    };
  }) =>
    !p.data.draft &&
    (!en ||
      Boolean(
        p.data.titleEn.trim() &&
        p.data.descriptionEn.trim() &&
        p.data.bodyEn.trim(),
      ));
  const builds = (await getCollection("builds"))
    .filter(visible)
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
  const journal = (await getCollection("journal"))
    .filter(visible)
    .sort((a, b) => b.data.date.localeCompare(a.data.date));
  return { builds, journal };
}
