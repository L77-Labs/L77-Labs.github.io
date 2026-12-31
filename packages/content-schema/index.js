import { z } from "zod";

const line = z.string().trim().min(1).max(500);
const aboutText = z.string().trim().min(1).max(1000);
const link = z
  .string()
  .max(2000)
  .refine(
    (value) => !value || (/^https?:\/\//i.test(value) && URL.canParse(value)),
  );
const extra = z.string().max(500).default("");
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(100);
export const journalCategories = /** @type {const} */ (["Thoughts", "Engineering", "Build Log", "Life"]);
export const statuses = /** @type {const} */ (["Building", "Active", "Archived"]);
const sourceLink = link.refine(value => {
  if (!value || !URL.canParse(value)) return true;
  const url = new URL(value);
  return !url.username && !url.password && !/\s/.test(value);
}, "源码地址不能包含登录凭据或空白字符");
const coverPath = z
      .string()
      .regex(/^(?:media\/[a-zA-Z0-9_-]+\.(?:png|webp|jpg|svg))?$/);
const common = z
  .object({
    title: line,
    description: line,
    titleEn: extra,
    descriptionEn: extra,
    bodyEn: z.string().max(500000).default(""),
    category: line,
    tags: z.array(line).max(30).default([]),
    tagsEn: z.array(line).max(30).optional(),
    draft: z.boolean().default(true),
    cover: coverPath.default(""),
    coverEn: coverPath.optional(),
    featured: z.boolean().default(false),
    seoTitle: extra,
    seoDescription: extra,
    seoTitleEn: z.string().trim().max(500).optional(),
    seoDescriptionEn: z.string().trim().max(500).optional(),
  })
  .strict();
const question = z.object({
  id: slugSchema,
  question: z.string().trim().min(1),
  status: z.enum(["open", "evolved", "closed"]),
  follow_up: z.union([slugSchema, z.string().regex(/^\/journal\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/, "后续文章路径无效")]).nullish()
}).strict().superRefine((value, ctx) => {
  if (value.status === "open" && value.follow_up)
    ctx.addIssue({code: "custom", path: ["follow_up"], message: "思考中的问题不能关联后续文章"});
  if (value.status === "evolved" && !value.follow_up)
    ctx.addIssue({code: "custom", path: ["follow_up"], message: "有后续的问题必须选择关联文章"});
});
const questions = z.array(question).refine(
  rows => new Set(rows.map(row => row.id)).size === rows.length,
  "同一语言内的问题标识必须唯一"
).default([]);
export const schemas = {
  journal: common.extend({
    category: z.enum(journalCategories),
    content_id: slugSchema.optional(),
    slugZh: slugSchema.optional(),
    slugEn: slugSchema.optional(),
    dateEn: z.string().date().optional(),
    updated: z.string().date().optional(),
    updatedEn: z.string().date().optional(),
    related_projects: z.array(slugSchema).optional(),
    related_projects_en: z.array(slugSchema).optional(),
    englishPublished: z.boolean().optional(),
    date: z.string().date(),
    open_questions: questions,
    open_questions_en: questions
  }).superRefine((article, ctx) => {
    for (const [field, start] of [["updated",article.date],["updatedEn",article.dateEn]]) {
      if (article[field] && (!start || article[field] < start))
        ctx.addIssue({code:"custom",path:[field],message:"更新日期不能早于首次发布日期，英文更新须先填写英文发布日期"});
    }
    if (article.englishPublished && !(article.slugEn && article.dateEn && article.titleEn && article.descriptionEn && article.bodyEn.trim()))
      ctx.addIssue({code:"custom", path:["englishPublished"], message:"公开英文版需要英文网址、日期、标题、摘要和正文"});
  }),
  builds: common.extend({
    status: z.enum(statuses),
    order: z.number().int().nonnegative(),
    openSource: z.boolean().optional(),
    sourceUrl: sourceLink.optional(),
    github: sourceLink.optional(), // Older entries may have a repository without an explicit license choice.
    demo: link.default(""),
  }).superRefine((project, ctx) => {
    if (project.openSource && !project.draft && !project.sourceUrl)
      ctx.addIssue({code:"custom", path:["sourceUrl"], message:"发布开源项目需要填写源码地址"});
    if (!project.openSource && project.sourceUrl)
      ctx.addIssue({code:"custom", path:["sourceUrl"], message:"请先勾选开源或清空源码地址"});
    if (project.openSource !== undefined && project.github)
      ctx.addIssue({code:"custom", path:["github"], message:"请使用源码地址替代原项目 GitHub 地址"});
  }),
};
export const settingsSchema = z
  .object({
    name: line,
    description: line,
    descriptionEn: line,
    hero: line,
    heroEn: line,
    subtitle: line,
    subtitleEn: line,
    about: aboutText,
    aboutEn: aboutText,
    cooperation: line,
    cooperationEn: line,
    github: link,
    email: z.union([z.string().email(), z.literal("")]),
    english: z.boolean(),
    defaultLanguage: z.enum(["zh", "en"]),
    categories: z.array(line).min(1).refine(
      values => values.length === journalCategories.length && values.every((v,i) => v === journalCategories[i]),
      "文章分类为固定选项"
    ),
    journalCount: z.number().int().min(3).max(5),
    featuredCount: z.number().int().min(1).max(20),
    featuredSelection: z.array(slugSchema).max(100).nullable().default(null),
    defaultBuild: z.union([slugSchema, z.literal("")]),
  })
  .strict()
  .refine(
    (s) => s.english || s.defaultLanguage === "zh",
    "英文关闭时默认语言须为中文",
  );

// Older bilingual articles were public as soon as all English fields existed.
export function hasPublicEnglish(data) {
  return data.englishPublished ?? (!data.content_id && !data.draft &&
    Boolean(data.titleEn.trim() && data.descriptionEn.trim() && data.bodyEn.trim()));
}
