import test from "node:test";
import assert from "node:assert/strict";
import {
  schemas,
  settingsSchema,
  slugSchema,
} from "../packages/content-schema/index.js";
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
