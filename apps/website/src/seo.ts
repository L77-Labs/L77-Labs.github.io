import type { CollectionEntry } from "astro:content";
import { site } from "./lib";

type Section = "" | "builds" | "journal" | "questions" | "privacy";
type Entry = CollectionEntry<"builds"> | CollectionEntry<"journal">;

export function pageMetadata(en: boolean, section: Section, item?: Entry) {
  const local = (zh: string, english: string) => en ? english : zh;
  const brand = site.name;

  if (item) {
    const { data } = item;
    const name = local(data.title, data.titleEn);
    const customTitle = (en ? data.seoTitleEn : data.seoTitle)?.trim();
    const title = customTitle || name;
    const summary = (en ? data.seoDescriptionEn : data.seoDescription)?.trim()
      || local(data.description, data.descriptionEn);
    // Editors may supply a title with its own brand suffix.
    const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const clean = title.replace(new RegExp("(?:\\s*[|｜·—–-]\\s*" + escaped + ")+$", "i"), "").trim() || name;
    const sameName = clean.toLowerCase() === brand.toLowerCase();
    // The project about this site shares its name with the homepage.
    const subject = !customTitle && sameName && item.collection === "builds"
      ? local("基于 Astro 的双语个人网站", "A bilingual website built with Astro")
      : clean;
    return {
      title: subject.toLowerCase() === brand.toLowerCase() ? brand : subject + " · " + brand,
      description: summary.replace(/\s+/g, " ").trim(),
    };
  }

  switch (section) {
    case "":
      return {
        title: brand + local("｜AI 产品、工程实践与个人思考", " | AI Products, Engineering & Personal Notes"),
        description: local(site.description, site.descriptionEn),
      };
    case "builds":
      return {
        title: local("项目与产品实践", "Projects and Product Development") + " · " + brand,
        description: local(
          "浏览 " + brand + " 的 AI 产品与网站项目，了解每个项目解决的问题、功能设计和实现过程。",
          "Explore the projects at " + brand + ", from AI tools to websites. See what prompted each project, how it works and the decisions behind it.",
        ),
      };
    case "journal":
      return {
        title: local("AI 编程、产品与生活随笔", "Journal on AI, Engineering and Everyday Life") + " · " + brand,
        description: local(
          "阅读关于 AI 辅助编程、产品设计与日常生活的文章。从一次开发经历、一个具体问题出发，记录想法如何形成和改变。",
          "Read personal essays on coding with AI, designing products and everyday life. Follow the questions behind the work and how ideas change with experience.",
        ),
      };
    case "questions":
      return {
        title: local("尚未想清楚的问题", "Open Questions") + " | " + brand,
        description: local(
          "从文章中留下的问题出发，回到最初的思考，追踪后续文章带来的新线索和观点变化。",
          "Explore open questions from the journal, revisit the original essays and follow how later writing changes the answers.",
        ),
      };
    case "privacy":
      return {
        title: local("隐私政策", "Privacy Policy") + " · " + brand,
        description: local(
          "了解本站如何统计访问、使用 Google 搜索数据，以及如何撤销授权和申请删除数据。",
          "How this site uses visitor statistics and Google Search Console data, and how to revoke access or request deletion.",
        ),
      };
  }
}
