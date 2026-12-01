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
