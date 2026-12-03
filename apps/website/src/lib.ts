import { getCollection } from "astro:content";
import { hasPublicEnglish, settingsSchema } from "@l77/schema";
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
  const articles = await getCollection("journal");
  const seen = new Set<string>();
  const journal = articles.flatMap(article => {
    const data = article.data;
    const contentId = data.content_id ?? article.id;
    if (contentId !== article.id) throw Error("文章文件名须与 content_id 相同：" + article.id);
    if (en ? !hasPublicEnglish(data) : data.draft) return [];
    const id = (en ? data.slugEn : data.slugZh) ?? contentId;
    if (seen.has(id)) throw Error("文章网址重复：" + (en ? "en/" : "") + "journal/" + id);
    seen.add(id);
    return [{...article, id, data:{...data, content_id:contentId, englishPublished:hasPublicEnglish(data),
      date:en ? data.dateEn ?? data.date : data.date}}];
  }).sort((a,b) => b.data.date.localeCompare(a.data.date));
  return { builds, journal };
}
