import MarkdownIt from "markdown-it";

const parser = new MarkdownIt({ html: false });
// Keep tables semantic. A wide comparison can scroll without moving the article.
parser.renderer.rules.table_open = (tokens, i, options, env, renderer) =>
  '<div class="reading-table">' + renderer.renderToken(tokens, i, options);
parser.renderer.rules.table_close = () => "</table></div>\n";

// A standalone image may be followed by a single italic caption paragraph.
// Transform block tags, keeping MarkdownIt's escaping and link handling intact.
function prepareBlocks(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    const open = tokens[i];
    if (open.type !== "paragraph_open" || open.level !== 0) continue;
    const parts = tokens[i + 1].children;
    const types = parts.map(t => t.type).join(" ");
    if (types === "link_open text link_close") open.attrSet("class", "reading-link");
    if (types === "em_open text em_close" && i === tokens.length - 3)
      open.attrSet("class", "reading-note");
    if (types !== "image" && types !== "link_open image link_close") continue;
    open.tag = tokens[i + 2].tag = "figure";
    const caption = tokens[i + 4]?.children;
    if (tokens[i + 3]?.type !== "paragraph_open" ||
        caption?.[0]?.type !== "em_open" || caption.at(-1)?.type !== "em_close" ||
        caption.slice(1, -1).some(t => ["em_close", "image"].includes(t.type))) continue;
    tokens[i + 3].tag = tokens[i + 5].tag = "figcaption";
    tokens[i + 4].children = caption.slice(1, -1);
    const [close] = tokens.splice(i + 2, 1);
    tokens.splice(i + 5, 0, close);
    i += 5;
  }
}

export function renderMarkdown(text, base = "/", title = "") {
  const tokens = parser.parse(text, {}),
    headings = [],
    seen = new Map();
  if (title && tokens[0]?.type === "heading_open" && tokens[1]?.content.trim() === title.trim())
    tokens.splice(0, 3);
  prepareBlocks(tokens);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === "th_open") token.attrSet("scope", "col");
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
