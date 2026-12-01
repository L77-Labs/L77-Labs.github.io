import {
  mkdtemp,
  cp,
  mkdir,
  symlink,
  readFile,
  writeFile,
  rm,
  readdir,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { chromium } from "playwright-core";
const temp = await mkdtemp(path.join(os.tmpdir(), "l77-front-fixture-"));
const exec = promisify(execFile);
let server, browser;
try {
  const website = path.join(temp, "apps/website");
  await mkdir(website, { recursive: true });
  for (const file of [
    "src",
    "public",
    "astro.config.mjs",
    "package.json",
    "tsconfig.json",
  ])
    await cp("apps/website/" + file, path.join(website, file), {
      recursive: true,
    });
  await symlink(
    path.resolve("apps/website/node_modules"),
    path.join(website, "node_modules"),
  );
  await symlink(path.resolve("node_modules"), path.join(temp, "node_modules"));
  await cp("content", path.join(temp, "content"), { recursive: true });
  const project = await readFile("content/builds/l77-labs.md", "utf8");
  await writeFile(
    path.join(temp, "content/builds/fixture.md"),
    project
      .replace("title: L77-Labs", "title: 切换测试")
      .replace("titleEn: L77-Labs", 'titleEn: ""'),
  );
  await writeFile(
    path.join(temp, "content/builds/draft.md"),
    project.replace("draft: false", "draft: true"),
  );
  await exec(
    process.execPath,
    [path.resolve("apps/website/node_modules/astro/astro.js"), "build"],
    {
      cwd: website,
      env: {
        ...process.env,
        ASTRO_TELEMETRY_DISABLED: "1",
        SITE_BASE: "/repo",
        SITE_URL: "https://example.invalid",
        PUBLIC_UMAMI_SCRIPT: "/repo/test-tracker.js",
        PUBLIC_UMAMI_WEBSITE_ID: "fixture",
      },
    },
  );
  const out = path.join(website, "dist");
  async function checkLinks(dir) {
    for (const item of await readdir(dir, { withFileTypes: true })) {
      const file = path.join(dir, item.name);
      if (item.isDirectory()) {
        await checkLinks(file);
        continue;
      }
      if (!file.endsWith(".html")) continue;
      for (const [, href] of (await readFile(file, "utf8")).matchAll(
        /(?:href|src)="(\/[^"]+)"/g,
      )) {
        assert.ok(href.startsWith("/repo/"), href);
        if (href.endsWith("/test-tracker.js")) continue;
        await readFile(
          path.join(out, href.slice(6), href.endsWith("/") ? "index.html" : ""),
        );
      }
    }
  }
  await checkLinks(out);
  assert.ok(!(await readdir(path.join(out, "en/builds"))).includes("fixture"));
  assert.ok(!(await readdir(path.join(out, "builds"))).includes("draft"));
  server = createServer(async (req, res) => {
    try {
      if (req.url.endsWith("test-tracker.js")) {
        res.setHeader("Content-Type", "application/javascript");
        res.end(
          "window.events=[];window.umami={track:e=>window.events.push(e)}",
        );
        return;
      }
      let f = path.join(
        out,
        new URL(req.url, "http://localhost").pathname.slice(6),
      );
      if (req.url.endsWith("/")) f = path.join(f, "index.html");
      res.setHeader(
        "Content-Type",
        {
          ".css": "text/css",
          ".js": "application/javascript",
          ".svg": "image/svg+xml",
          ".html": "text/html",
        }[path.extname(f)] || "text/plain",
      );
      res.end(await readFile(f));
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    chromiumSandbox: true,
  });
  const ctx = await browser.newContext({ hasTouch: true }),
    page = await ctx.newPage();
  const base = "http://127.0.0.1:" + server.address().port + "/repo/";
  await page.goto(base);
  const box = page.locator(".showcase");
  await box.focus();
  await page.keyboard.press("ArrowRight");
  assert.match(await page.locator(".stage:visible h3").innerText(), /切换测试/);
  await page.locator('[data-step="-1"]').click();
  assert.equal(await page.locator(".stage:visible h3").innerText(), "L77-Labs");
  const stage = await page.locator(".stage:visible img").boundingBox();
  const x = stage.x + stage.width * 0.7,
    y = stage.y + stage.height * 0.5;
  const cdp = await ctx.newCDPSession(page);
  for (const [type, points] of [
    ["touchStart", [{ x, y }]],
    ["touchMove", [{ x: x - 100, y }]],
    ["touchEnd", []],
  ])
    await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  assert.match(await page.locator(".stage:visible h3").innerText(), /切换测试/);
  await page.locator(".stage:visible .copy a").click();
  await page.waitForURL("**/builds/fixture/");
  assert.deepEqual(await page.evaluate(() => window.events), ["project_view"]);
  await page.goto(base + "journal/local-first/");
  assert.deepEqual(await page.evaluate(() => window.events), ["article_view"]);
  console.log(
    "通过：Pages 子路径及站内链接、英文缺译、草稿排除、双项目键盘/按钮/触控切换、滑动后详情链接、详情事件单次上报",
  );
} finally {
  await browser?.close();
  server?.close();
  await rm(temp, { recursive: true, force: true });
}
