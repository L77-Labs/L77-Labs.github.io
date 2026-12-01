import type { z } from "zod";
import type { schemas, settingsSchema } from "./index.js";
export type Journal = z.infer<typeof schemas.journal>;
export type Build = z.infer<typeof schemas.builds>;
export type Settings = z.infer<typeof settingsSchema>;
