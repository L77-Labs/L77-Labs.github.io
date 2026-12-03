import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { schemas } from "@l77/schema";
const journalFiles = glob({base:"../../content/journal",pattern:"**/*.{md,mdx}"});
export const collections = {
  journal: defineCollection({
    loader: {
      name:"journal-files",
      async load(context) {
        // Rebuild the index even when the last article has been removed.
        context.store.clear();
        await journalFiles.load(context);
      }
    },
    schema: schemas.journal,
  }),
  builds: defineCollection({
    loader: glob({ base: "../../content/builds", pattern: "**/*.{md,mdx}" }),
    schema: schemas.builds,
  }),
};
