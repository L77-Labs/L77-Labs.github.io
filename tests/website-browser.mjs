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
import { readDocument, writeDocument } from "../packages/content-schema/storage.js";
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
  const journal = path.join(temp, "content/journal");
  await mkdir(journal,{recursive:true});
  const original = writeDocument({title:"原文章",description:"中文摘要",date:"2026-01-02",
    category:"Engineering",draft:false,titleEn:"Original article",descriptionEn:"English summary",bodyEn:"Original body"},"中文正文");
  await writeFile(path.join(journal,"local-first.md"),original);
  const {data, body} = readDocument(original);
  const source = path.join(journal, "source.md");
  data.open_questions = [
    {id:"first", question:"尚待观察？", status:"open"},
    {id:"next", question:"后来如何？", status:"evolved", follow_up:"/journal/local-first"},
    {id:"last", question:"判断是什么？", status:"closed"}
  ];
  data.open_questions_en = [{id:"first", question:"What changed?", status:"open"}];
  Object.assign(data, {seoTitle:"中文测试 | L77-Labs",seoTitleEn:"English test",
    seoDescriptionEn:"English </script> description"});
  Object.assign(data,{tags:["工程","产品"],tagsEn:["Engineering","Product"],cover:"media/folds.svg",coverEn:"media/surface.svg",content_id:"source",slugZh:"source",slugEn:"later-thoughts",englishPublished:true,dateEn:"2026-02-02",updated:"2026-04-02",related_projects:["l77-labs","fixture","draft"],related_projects_en:["fixture","draft"]});
  await writeFile(source, writeDocument(data, body));
  await writeFile(path.join(journal, "neutral.md"), writeDocument({...readDocument(original).data,content_id:"neutral",englishPublished:false},"中文正文"));
  const build = () => exec(
    process.execPath,
    [path.resolve("apps/website/node_modules/astro/astro.js"), "build"],
    {
      cwd: website,
      env: {
        ...process.env,
        ASTRO_TELEMETRY_DISABLED: "1",
        SITE_BASE: "/repo",
        SITE_URL: "https://example.invalid",
      },
    },
  );
  await build();
  const out = path.join(website, "dist");
  for (const [route, image] of [["journal/source", "folds.svg"], ["en/journal/later-thoughts", "surface.svg"]]) {
    const html = await readFile(path.join(out,route,"index.html"),"utf8");
    assert.ok(html.includes('class="cover" src="/repo/media/'+image+'"'));
    assert.ok(html.includes('property="og:image" content="https://example.invalid/repo/media/'+image+'"'));
  }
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
          path.join(out, href.split("#")[0].slice(6), href.split("#")[0].endsWith("/") ? "index.html" : ""),
        );
      }
    }
  }
  await checkLinks(out);
  const html = route => readFile(path.join(out, route, "index.html"), "utf8");
  const zh = await html("journal/source"), en = await html("en/journal/later-thoughts");
  assert.ok(zh.includes('hreflang="en" href="https://example.invalid/repo/en/journal/later-thoughts/"'));
  assert.ok(en.includes('hreflang="zh-CN" href="https://example.invalid/repo/journal/source/"'));
  const metadata = text => JSON.parse(text.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.ok(zh.includes("<title>中文测试 · L77-Labs</title>"));
  assert.ok(en.includes("<title>English test · L77-Labs</title>"));
  assert.equal(metadata(en).description,data.seoDescriptionEn);
  assert.equal(metadata(zh).description,data.description);
  assert.equal(metadata(zh)['@type'],'BlogPosting');
  assert.equal(metadata(zh).hasPart.length,3);
  assert.equal(metadata(en).hasPart.length,1);
  assert.ok(metadata(zh).hasPart.some(q=>q.subjectOf?.url.endsWith('/journal/local-first/')));
  assert.ok(metadata(await html('journal/local-first')).mentions.some(q=>q.isPartOf?.url===metadata(zh).url));
  assert.ok(metadata(await html('builds/l77-labs')).mentions.some(w=>w.url===metadata(zh).url));
  assert.ok(metadata(zh).mentions.some(w=>w.url.endsWith('/builds/l77-labs/')));
  assert.doesNotMatch(JSON.stringify(metadata(en)),/builds\/(draft|l77-labs)\//);
  assert.equal(metadata(zh).dateModified,data.updated);
  assert.equal(metadata(en).datePublished,data.dateEn);
  assert.equal(metadata(en).image,"https://example.invalid/repo/media/surface.svg");
  assert.equal(metadata(await html("")).author['@type'],"Person");
  assert.equal(metadata(await html("builds/l77-labs"))['@type'],"CreativeWork");
  const list = metadata(await html("en/journal"));
  assert.equal(list['@type'],"ItemList");
  assert.ok(list.itemListElement.some(i=>i.url.endsWith('/repo/en/journal/later-thoughts/')));
  assert.ok(!list.itemListElement.some(i=>i.url.endsWith('/neutral/')));
  assert.ok(en.includes(data.dateEn));
  assert.ok(zh.includes("工程 / 产品") && !zh.includes("Engineering / Product"));
  assert.ok(en.includes("Engineering / Product") && !en.includes("工程 / 产品"));
  assert.ok((await html("journal/neutral")).includes("English version not available yet"));
  assert.ok(!(await readdir(path.join(out,"en/journal"))).includes("neutral"));
  assert.ok((await html("en/questions")).includes('href="/repo/en/journal/later-thoughts/"'));
  assert.match(await html("builds/l77-labs"), /相关文章/);
  assert.ok((await html("journal/source")).includes('href="/repo/builds/l77-labs/"'));
  assert.doesNotMatch(await html("en/builds/l77-labs"), /Related Writing/);
  const sourceHtml=await html("journal/source");
  assert.ok(sourceHtml.includes('href="/repo/builds/fixture/"'));
  assert.ok(!sourceHtml.includes('href="/repo/builds/draft/"'));
  const englishSource=await html("en/journal/later-thoughts");
  assert.ok(englishSource.includes("切换测试"));
  assert.ok(!englishSource.includes('href="/repo/en/builds/fixture/"'));
  assert.ok(!englishSource.includes('href="/repo/en/builds/draft/"'));
  assert.match(await html("journal"), /2026-04-02/);
  const aggregate = await html("questions");
  for (const value of ["尚待观察？","后来如何？","判断是什么？","思考中","有后续","暂时想清楚了",
    'href="/repo/journal/source/"','href="/repo/journal/local-first/"',data.date])
    assert.ok(aggregate.includes(value), value);
  assert.doesNotMatch(aggregate, /What changed/);
  assert.match(await html("en/questions"), /What changed/);
  assert.doesNotMatch(await html("en/questions"), /尚待观察/);
  assert.match(await html("journal/source"), /我还没有想清楚的问题/);
  assert.match(await html("journal/local-first"), /这篇文章回应了此前的问题/);
  assert.doesNotMatch(await html("journal/neutral"), /我还没有想清楚的问题/);
  assert.doesNotMatch(await html("en/journal/local-first"), /Earlier questions this article revisits/);

  assert.ok(!(await readdir(path.join(out, "en/builds"))).includes("fixture"));
  assert.ok(!(await readdir(path.join(out, "builds"))).includes("draft"));
  server = createServer(async (req, res) => {
    try {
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

  await page.goto(base + "journal/local-first/");

  data.open_questions[1].follow_up = "/journal/missing";
  await writeFile(source, writeDocument(data, body));
  await assert.rejects(build(), error => String(error.stderr).includes("/journal/missing"));
  console.log("通过：多个项目关联、草稿隐藏、英文项目缺译显示名称及反向聚合");
  console.log("通过：双语问题、三种状态、来源及回应链接、空文章和无效关联构建检查");
  console.log(
    "通过：Pages 子路径及站内链接、英文缺译、草稿排除、双项目键盘/按钮/触控切换、滑动后详情链接",
  );
} finally {
  await browser?.close();
  server?.close();
  await rm(temp, { recursive: true, force: true });
}
