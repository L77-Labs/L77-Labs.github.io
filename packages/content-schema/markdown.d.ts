export function markdown(text: string, base?: string, title?: string): string;
export function renderMarkdown(
  text: string,
  base?: string,
  title?: string,
): { html: string; headings: { text: string; slug: string; depth: number }[] };
