import { z } from "zod";

const line = z.string().trim().min(1).max(500);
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
export const statuses = ["Building", "Active", "Open Source", "Archived"];
const common = z
  .object({
    title: line,
    description: line,
    titleEn: extra,
    descriptionEn: extra,
    bodyEn: z.string().max(500000).default(""),
    category: line,
    tags: z.array(line).max(30).default([]),
    draft: z.boolean().default(true),
    cover: z
      .string()
      .regex(/^(?:media\/[a-zA-Z0-9_-]+\.(?:png|webp|jpg|svg))?$/)
      .default(""),
    featured: z.boolean().default(false),
    seoTitle: extra,
    seoDescription: extra,
  })
  .strict();
export const schemas = {
  journal: common.extend({ date: z.string().date() }),
  builds: common.extend({
    status: z.enum(["Building", "Active", "Open Source", "Archived"]),
    order: z.number().int().nonnegative(),
    github: link.default(""),
    demo: link.default(""),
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
    about: line,
    aboutEn: line,
    cooperation: line,
    cooperationEn: line,
    github: link,
    email: z.union([z.string().email(), z.literal("")]),
    english: z.boolean(),
    defaultLanguage: z.enum(["zh", "en"]),
    categories: z.array(line).min(1),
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
