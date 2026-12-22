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
