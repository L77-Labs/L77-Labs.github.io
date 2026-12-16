import { getCollection } from "astro:content";
import { hasPublicEnglish, settingsSchema } from "@l77/schema";
import raw from "../../../content/site.json";
export const site = settingsSchema.parse(raw);
export const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
export const url = (path = "") => base + path.replace(/^\//, "");
export async function entries(en: boolean) {
  const localized = (data: {cover: string; coverEn?: string; tags: string[]; tagsEn?: string[]}) => ({
    cover: en ? data.coverEn ?? data.cover : data.cover,
    tags: en ? data.tagsEn ?? data.tags : data.tags,
  });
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
    .map(p => ({...p, data: {...p.data, ...localized(p.data)}}))
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
  const allBuilds = await getCollection("builds");
  const articles = await getCollection("journal");
  const seen = new Set<string>();
  const journal = articles.flatMap(article => {
    const data = article.data;
    for (const project of [...data.related_projects ?? [], ...data.related_projects_en ?? []])
      if (!allBuilds.some(build => build.id === project)) throw Error("关联项目不存在："+article.id+" → "+project);
    const contentId = data.content_id ?? article.id;
    if (contentId !== article.id) throw Error("文章文件名须与 content_id 相同：" + article.id);
    if (en ? !hasPublicEnglish(data) : data.draft) return [];
    const id = (en ? data.slugEn : data.slugZh) ?? contentId;
    if (seen.has(id)) throw Error("文章网址重复：" + (en ? "en/" : "") + "journal/" + id);
    seen.add(id);
    return [{...article, id, data:{...data, ...localized(data), content_id:contentId, englishPublished:hasPublicEnglish(data),
      updated:en ? data.updatedEn : data.updated,
      related_projects:en ? data.related_projects_en ?? data.related_projects ?? [] : data.related_projects ?? [],
      date:en ? data.dateEn ?? data.date : data.date}}];
  }).sort((a,b) => (b.data.updated ?? b.data.date).localeCompare(a.data.updated ?? a.data.date));
  return { builds, journal };
}

export function questionNotes(journal: import('astro:content').CollectionEntry<'journal'>[], en:boolean) {
const lookup = new Map(journal.map(article => [article.data.content_id ?? article.id, article]))
const questions = [...journal].sort((a,b)=>b.data.date.localeCompare(a.data.date)).flatMap(source => {
  const rows = (en ? source.data.open_questions_en : source.data.open_questions) ?? []
  return rows.map(q => {
    const id = q.follow_up?.replace(/^\/journal\//,'').replace(/\/$/,'')
    const target = id ? lookup.get(id) : undefined
    if (id && (!target || target.id === source.id))
      throw new Error(source.id+' / '+q.id+' ('+(en?'en':'zh')+'): 无效 follow_up '+q.follow_up+'，请选择同语言的其他公开文章')
    return {q,source,target}
  })
})
return questions
}
