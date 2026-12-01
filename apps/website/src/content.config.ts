import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { schemas } from "@l77/schema";
export const collections = {
  journal: defineCollection({
    loader: glob({ base: "../../content/journal", pattern: "**/*.{md,mdx}" }),
    schema: schemas.journal,
  }),
  builds: defineCollection({
    loader: glob({ base: "../../content/builds", pattern: "**/*.{md,mdx}" }),
    schema: schemas.builds,
  }),
};
