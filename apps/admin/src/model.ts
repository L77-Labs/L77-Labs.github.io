import type { Journal, Build, Settings } from "@l77/schema/types";
export type Kind = "journal" | "builds";
export type Data = Omit<Journal, "date" | "open_questions" | "open_questions_en"> & Partial<Pick<Journal, "date" | "open_questions" | "open_questions_en">> & Partial<Build>;
export interface Entry {
  kind: Kind;
  slug: string;
  version: string | null;
  data: Data;
  body: string;
  updated?: string;
  mdx?: boolean;
}
export type { Settings };
export interface State {
  records: Entry[];
  deletions: Pick<Entry, "kind" | "slug" | "mdx">[];
  settings: Settings;
  settingsVersion: string;
  media: string[];
  github: string;
  umami: string;
}
export interface Metric {
  x: string;
  y: number;
}
export interface Stats {
  status: string;
  visits?: number;
  visitors?: number;
  trend?: Metric[];
  sources?: Metric[];
  articles?: Metric[];
  projects?: Metric[];
  events?: Metric[];
}
export interface Deployment {
  status: string;
  url?: string;
  sha?: string;
}
export async function api<T>(route: string, payload?: unknown): Promise<T> {
  const res = await fetch(
    "/api/" + route,
    payload === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
  );
  const result = await res.json().catch(() => ({ error: "请求失败" }));
  if (!res.ok) throw Error(result.error || "请求失败");
  return result;
}
export const statusNames: Record<string, string> = {
  Building: "建设中",
  Active: "活跃",
  Archived: "已归档",
  "Open Source": "开源",
};
