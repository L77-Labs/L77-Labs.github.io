export const slugSchema: z.ZodString;
export const statuses: string[];
export namespace schemas {
  let journal: z.ZodObject<
    {
      title: z.ZodString;
      description: z.ZodString;
      titleEn: z.ZodDefault<z.ZodString>;
      descriptionEn: z.ZodDefault<z.ZodString>;
      bodyEn: z.ZodDefault<z.ZodString>;
      category: z.ZodString;
      tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
      draft: z.ZodDefault<z.ZodBoolean>;
      cover: z.ZodDefault<z.ZodString>;
      featured: z.ZodDefault<z.ZodBoolean>;
      seoTitle: z.ZodDefault<z.ZodString>;
      seoDescription: z.ZodDefault<z.ZodString>;
    } & {
      date: z.ZodString;
    },
    "strict",
    z.ZodTypeAny,
    {
      title: string;
      description: string;
      titleEn: string;
      descriptionEn: string;
      bodyEn: string;
      category: string;
      tags: string[];
      draft: boolean;
      cover: string;
      featured: boolean;
      seoTitle: string;
      seoDescription: string;
      date: string;
    },
    {
      title: string;
      description: string;
      category: string;
      date: string;
      titleEn?: string | undefined;
      descriptionEn?: string | undefined;
      bodyEn?: string | undefined;
      tags?: string[] | undefined;
      draft?: boolean | undefined;
      cover?: string | undefined;
      featured?: boolean | undefined;
      seoTitle?: string | undefined;
      seoDescription?: string | undefined;
    }
  >;
  let builds: z.ZodObject<
    {
      title: z.ZodString;
      description: z.ZodString;
      titleEn: z.ZodDefault<z.ZodString>;
      descriptionEn: z.ZodDefault<z.ZodString>;
      bodyEn: z.ZodDefault<z.ZodString>;
      category: z.ZodString;
      tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
      draft: z.ZodDefault<z.ZodBoolean>;
      cover: z.ZodDefault<z.ZodString>;
      featured: z.ZodDefault<z.ZodBoolean>;
      seoTitle: z.ZodDefault<z.ZodString>;
      seoDescription: z.ZodDefault<z.ZodString>;
    } & {
      status: z.ZodEnum<["Building", "Active", "Open Source", "Archived"]>;
      order: z.ZodNumber;
      github: z.ZodDefault<z.ZodEffects<z.ZodString, string, string>>;
      demo: z.ZodDefault<z.ZodEffects<z.ZodString, string, string>>;
    },
    "strict",
    z.ZodTypeAny,
    {
      title: string;
      description: string;
      titleEn: string;
      descriptionEn: string;
      bodyEn: string;
      category: string;
      status: "Building" | "Active" | "Open Source" | "Archived";
      tags: string[];
      draft: boolean;
      cover: string;
      featured: boolean;
      seoTitle: string;
      seoDescription: string;
      order: number;
      github: string;
      demo: string;
    },
    {
      title: string;
      description: string;
      category: string;
      status: "Building" | "Active" | "Open Source" | "Archived";
      order: number;
      titleEn?: string | undefined;
      descriptionEn?: string | undefined;
      bodyEn?: string | undefined;
      tags?: string[] | undefined;
      draft?: boolean | undefined;
      cover?: string | undefined;
      featured?: boolean | undefined;
      seoTitle?: string | undefined;
      seoDescription?: string | undefined;
      github?: string | undefined;
      demo?: string | undefined;
    }
  >;
}
export const settingsSchema: z.ZodEffects<
  z.ZodObject<
    {
      name: z.ZodString;
      description: z.ZodString;
      descriptionEn: z.ZodString;
      hero: z.ZodString;
      heroEn: z.ZodString;
      subtitle: z.ZodString;
      subtitleEn: z.ZodString;
      about: z.ZodString;
      aboutEn: z.ZodString;
      cooperation: z.ZodString;
      cooperationEn: z.ZodString;
      github: z.ZodEffects<z.ZodString, string, string>;
      email: z.ZodUnion<[z.ZodString, z.ZodLiteral<"">]>;
      english: z.ZodBoolean;
      defaultLanguage: z.ZodEnum<["zh", "en"]>;
      categories: z.ZodArray<z.ZodString, "many">;
      journalCount: z.ZodNumber;
      featuredCount: z.ZodNumber;
      featuredSelection: z.ZodDefault<
        z.ZodNullable<z.ZodArray<z.ZodString, "many">>
      >;
      defaultBuild: z.ZodUnion<[z.ZodString, z.ZodLiteral<"">]>;
    },
    "strict",
    z.ZodTypeAny,
    {
      description: string;
      descriptionEn: string;
      github: string;
      name: string;
      hero: string;
      heroEn: string;
      subtitle: string;
      subtitleEn: string;
      about: string;
      aboutEn: string;
      cooperation: string;
      cooperationEn: string;
      email: string;
      english: boolean;
      defaultLanguage: "zh" | "en";
      categories: string[];
      journalCount: number;
      featuredCount: number;
      featuredSelection: string[] | null;
      defaultBuild: string;
    },
    {
      description: string;
      descriptionEn: string;
      github: string;
      name: string;
      hero: string;
      heroEn: string;
      subtitle: string;
      subtitleEn: string;
      about: string;
      aboutEn: string;
      cooperation: string;
      cooperationEn: string;
      email: string;
      english: boolean;
      defaultLanguage: "zh" | "en";
      categories: string[];
      journalCount: number;
      featuredCount: number;
      defaultBuild: string;
      featuredSelection?: string[] | null | undefined;
    }
  >,
  {
    description: string;
    descriptionEn: string;
    github: string;
    name: string;
    hero: string;
    heroEn: string;
    subtitle: string;
    subtitleEn: string;
    about: string;
    aboutEn: string;
    cooperation: string;
    cooperationEn: string;
    email: string;
    english: boolean;
    defaultLanguage: "zh" | "en";
    categories: string[];
    journalCount: number;
    featuredCount: number;
    featuredSelection: string[] | null;
    defaultBuild: string;
  },
  {
    description: string;
    descriptionEn: string;
    github: string;
    name: string;
    hero: string;
    heroEn: string;
    subtitle: string;
    subtitleEn: string;
    about: string;
    aboutEn: string;
    cooperation: string;
    cooperationEn: string;
    email: string;
    english: boolean;
    defaultLanguage: "zh" | "en";
    categories: string[];
    journalCount: number;
    featuredCount: number;
    defaultBuild: string;
    featuredSelection?: string[] | null | undefined;
  }
>;
import { z } from "zod";
