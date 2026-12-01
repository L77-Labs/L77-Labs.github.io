export function markdown(text: string, base?: string): string;
export function renderMarkdown(
  text: string,
  base?: string,
): { html: string; headings: { text: string; slug: string; depth: number }[] };
