import test from "node:test";
import assert from "node:assert/strict";
import site from "../content/site.json" with { type: "json" };
import {
  schemas,
  settingsSchema,
  slugSchema,
} from "../packages/content-schema/index.js";

test("中英文 About 各允许 1000 个字符，标题仍限 500 个字符", () => {
  const intro = "a".repeat(498) + "\n\n" + "b".repeat(500);
  for (const key of ["about", "aboutEn"]) {
    assert.equal(settingsSchema.parse({ ...site, [key]: intro })[key], intro);
    for (const value of ["  ", intro + "x"]) {
      assert.equal(settingsSchema.safeParse({ ...site, [key]: value }).success, false);
    }
  }
  assert.equal(settingsSchema.safeParse({ ...site, hero: "a".repeat(501) }).success, false);
});

test("项目字段及路径限制", () => {
  const project = {
    title: "测试",
    description: "说明",
    category: "工程",
    order: 0,
    status: "Building",
  };
  assert.equal(schemas.builds.parse(project).draft, true);
  assert.equal(
    schemas.builds.safeParse({ ...project, demo: "javascript:alert(1)" })
      .success,
    false,
  );
  assert.equal(slugSchema.safeParse("../bad").success, false);
});

test("文章仅允许一个固定分类，标签和关联项目可多选", () => {
  const article = {title:"标题", description:"摘要", date:"2026-12-01", tags:["AI","工程"]};
  for (const category of ["Thoughts","Engineering","Build Log","Life"]) {
    for (const related_projects of [undefined, ["cogdelta","other"]]) {
      const data = schemas.journal.parse({...article, category, related_projects});
      assert.equal(data.category, category);
      assert.deepEqual(data.tags, article.tags);
      assert.deepEqual(data.related_projects, related_projects);
    }
  }
  for (const category of [undefined, "", "Other", ["Life","Thoughts"]])
    assert.equal(schemas.journal.safeParse({...article, category}).success, false);
});

test("项目阶段与开源属性独立，源码地址支持不同托管平台", () => {
  const project = { title: "项目", description: "说明", category: "Web", order: 1, draft: false };
  for (const status of ["Building", "Active", "Archived"]) {
    const data = { ...project, status };
    assert.equal(schemas.builds.parse(data).openSource, undefined);
    for (const sourceUrl of ["https://codeberg.org/test/repo", "https://git.example.org/team/repo"]) {
      const parsed = schemas.builds.parse({ ...data, openSource: true, sourceUrl });
      assert.equal(parsed.status, status);
      assert.equal(parsed.sourceUrl, sourceUrl);
    }
  }
  assert.equal(schemas.builds.safeParse({ ...project, status: "Open Source" }).success, false);
  const github = "https://github.com/test/repo";
  const legacy = schemas.builds.parse({ ...project, status: "Active", github });
  assert.equal(legacy.github, github);
  assert.equal(legacy.openSource, undefined);
  assert.equal(schemas.builds.safeParse({ ...legacy, openSource: false }).success, false);
});

test("开源项目可暂存草稿，发布时必须提供有效的公开源码链接", () => {
  const project = {
    title: "项目", description: "说明", category: "Web", status: "Active", order: 1,
    openSource: true, draft: false,
  };
  assert.ok(schemas.builds.safeParse({ ...project, draft: true }).success);
  for (const sourceUrl of [undefined, "", "/repo", "git@example.org:project", "javascript:void(0)",
    "https://name:secret@example.org/repo", "https://example.org/not valid"]) {
    const result = schemas.builds.safeParse({ ...project, sourceUrl });
    assert.equal(result.success, false);
    assert.deepEqual(result.error.issues[0].path, ["sourceUrl"]);
  }
  for (const openSource of [false, undefined]) {
    assert.equal(schemas.builds.safeParse({
      ...project, openSource, sourceUrl: "https://example.org/private",
    }).success, false);
  }
});

test("正文图注保留站点前缀和转义，普通段落、链接和文末强调保持独立", async () => {
  const { renderMarkdown } = await import("../packages/content-schema/markdown.js");
  const { html, headings } = renderMarkdown([
    "## 配图",
    "[![示例](/media/image.png)](../../media/image.png)",
    "*示例 <script> 与 [原文](https://example.org/)*",
    "正文 ![行内配图](/media/inline.png)",
    "![独立配图](/media/other.png)",
    "*第一处* 和 *第二处*",
    "请看 [文档](https://example.org/)",
    "## 再读",
  ].join("\n\n"), "/repo/");
  assert.equal((html.match(/<figure>/g) || []).length, 2);
  assert.equal((html.match(/<figcaption>/g) || []).length, 1);
  assert.ok(html.includes('src="/repo/media/image.png"'));
  assert.ok(html.includes('<figcaption>示例 &lt;script&gt; 与 <a href="https://example.org/">原文</a></figcaption>'));
  assert.ok(html.includes('<p>正文 <img src="/repo/media/inline.png"'));
  assert.ok(html.includes("<p><em>第一处</em> 和 <em>第二处</em></p>"));
  assert.ok(html.includes('<p>请看 <a href="https://example.org/">文档</a></p>'));
  assert.deepEqual(headings.map(h => h.slug), ["配图", "再读"]);
});
