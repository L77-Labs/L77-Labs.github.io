import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, cp, rm, readFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createApp } from "../services/admin-api/server.mjs";
import { analytics } from "../services/admin-api/analytics.mjs";
test("本机会话、来源校验、内容往返、并发、设置、发布失败及删除", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "l77-api-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const dir of ["content", "apps/website/public/media"])
    await cp(dir, path.join(root, dir), { recursive: true });
  const { app } = createApp({
    root,
    password: "test-fixture",
    env: {},
    port: 0,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const host = "127.0.0.1:" + server.address().port;
  const base = "http://" + host + "/api/";
  let cookie = "";
  const call = (route, data, overrides = {}) =>
    fetch(base + route, {
      method: data ? "POST" : "GET",
      headers: {
        Host: host,
        origin: "http://" + host,
        "Content-Type": "application/json",
        cookie,
        ...overrides,
      },
      body: data ? JSON.stringify(data) : undefined,
    });
  assert.equal((await call("state")).status, 401);
  assert.equal(
    (
      await call(
        "login",
        { password: "test-fixture" },
        { origin: "https://external.invalid" },
      )
    ).status,
    403,
  );
  const login = await call("login", { password: "test-fixture" });
  cookie = login.headers.get("set-cookie").split(";")[0];
  const state = await (await call("state")).json();
  assert.ok(state.records.length);
  const create = {
    kind: "journal",
    slug: "new-note",
    body: "## 标题",
    version: null,
    data: {
      date: "2026-01-02",
      title: "测试",
      description: "说明",
      category: "Life",
      bodyEn: "English note",
      draft: false,
    },
  };
  const saved = await (await call("content", create)).json();
  assert.ok(saved.version);
  assert.equal((await call("content", create)).status, 409);
  assert.equal(
    (await call("publish", { ...create, version: saved.version })).status,
    400,
  );
  assert.match(
    await readFile(path.join(root, "content/journal/new-note.md"), "utf8"),
    /English note/,
  );
  assert.match(
    (await (await call("preview", { body: "**摘要**" })).json()).html,
    /<strong>摘要/,
  );
  assert.equal(
    (
      await call("settings", {
        data: { ...state.settings, hero: "新的标题" },
        version: state.settingsVersion,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await call("settings", {
        data: state.settings,
        version: state.settingsVersion,
      })
    ).status,
    409,
  );
  assert.equal(
    (await call("delete", { ...create, version: saved.version })).status,
    200,
  );
  assert.equal(
    (await (await call("analytics?days=7")).json()).status,
    "待配置",
  );
  assert.equal((await call("logout", {})).status, 200);
  assert.equal((await call("state")).status, 401);
});
test("统计代理使用测试响应验证日期、指标和错误分支", async () => {
  const env = { UMAMI_API_KEY: "test-only", UMAMI_WEBSITE_ID: "site" };
  const result = await analytics(env, 7, async (address, options) => {
    const u = new URL(address);
    assert.equal(options.headers.Authorization, "Bearer test-only");
    assert.equal(
      +u.searchParams.get("endAt") - Number(u.searchParams.get("startAt")),
      7 * 86400000,
    );
    const value = u.pathname.endsWith("/stats")
      ? { pageviews: 2, visitors: 1 }
      : u.pathname.endsWith("/pageviews")
        ? { pageviews: [{ x: "day", y: 2 }] }
        : [{ x: "/journal/example/", y: 1 }];
    return Response.json(value);
  });
  assert.equal(result.visits, 2);
  assert.equal(result.articles.length, 1);
  await assert.rejects(
    analytics(env, 7, async () => new Response(null, { status: 503 })),
    /503/,
  );
});
