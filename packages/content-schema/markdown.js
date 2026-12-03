import MarkdownIt from "markdown-it";

const parser = new MarkdownIt({ html: false });
export function renderMarkdown(text, base = "/", title = "") {
  const tokens = parser.parse(text, {}),
    headings = [],
    seen = new Map();
  if (title && tokens[0]?.type === "heading_open" && tokens[1]?.content.trim() === title.trim())
    tokens.splice(0, 3);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === "heading_open") {
      const title = tokens[i + 1]?.content || "";
      const key =
        title
          .toLowerCase()
          .trim()
          .replace(/[^\p{L}\p{N}]+/gu, "-")
          .replace(/^-|-$/g, "") || "section";
      const count = seen.get(key) || 0,
        slug = count ? key + "-" + count : key;
      seen.set(key, count + 1);
      token.attrSet("id", slug);
      headings.push({ text: title, slug, depth: Number(token.tag.slice(1)) });
    }
    for (const child of token.children || []) {
      if (
        child.type === "image" &&
        /^\/?media\//.test(child.attrGet("src") || "")
      )
        child.attrSet("src", base + child.attrGet("src").replace(/^\//, ""));
    }
  }
  return { html: parser.renderer.render(tokens, parser.options, {}), headings };
}
export function markdown(text, base = "/", title = "") {
  return renderMarkdown(text, base, title).html;
}
