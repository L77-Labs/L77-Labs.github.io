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
  const sitePath = path.join(temp, "content/site.json");
  const site = JSON.parse(await readFile(sitePath, "utf8"));
  await writeFile(sitePath, JSON.stringify({
    ...site, about: "第一段\n换行\n\n第二段", aboutEn: "About this site.",
    cooperation: "联系我", cooperationEn: "Contact me", github: "https://github.com/example",
  }));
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
  // Exercise the grid without adding projects to the homepage showcase.
  const openProject = {
    title: "项目名称".repeat(10),
    titleEn: "LongProjectName".repeat(5),
    description: "用于测试两行摘要的中文项目介绍。".repeat(10),
    descriptionEn: "A long project description for the two-line summary. ".repeat(6).trim(),
    cover: "media/folds.svg", coverEn: "media/surface.svg",
    tags: ["知识", "工具"], tagsEn: ["Knowledge", "LongTag".repeat(10)],
    bodyEn: "Project details", category: "Web", draft: false, featured: false,
    status: "Active", order: 2, openSource: true,
    sourceUrl: "https://codeberg.org/example/project", demo: "https://demo.example.org/",
  };
  const buildsDir = path.join(temp, "content/builds");
  await writeFile(path.join(buildsDir, "open-project.md"), writeDocument(openProject, "项目详情"));
  await writeFile(path.join(buildsDir, "archive.md"), writeDocument({
    title: "归档项目", titleEn: "Archived project", category: "Web",
    description: "项目介绍", descriptionEn: "Summary", bodyEn: "Project details",
    draft: false, status: "Archived", order: 3, openSource: false,
  }, "项目详情"));
  const journal = path.join(temp, "content/journal");
  await mkdir(journal,{recursive:true});
  // Keep the English list single-category even when the real content changes.
  for (const file of await readdir(journal)) {
    if (!file.endsWith(".md")) continue;
    const filename = path.join(journal, file);
    const {data,body} = readDocument(await readFile(filename, "utf8"));
    await writeFile(filename, writeDocument({...data, category:"Engineering"}, body));
  }
  const original = writeDocument({title:"原文章",description:"中文摘要",date:"2026-01-02",
    category:"Engineering",draft:false,titleEn:"Original article",descriptionEn:"English summary",bodyEn:"Original body"},"中文正文");
  await writeFile(path.join(journal,"local-first.md"),original);
  const {data} = readDocument(original);
  const body = `## 项目记录

中文正文

## 本周统计

| 时间 | 新增项目 | 更新项目 |
| --- | --- | --- |
| 周一 | 10 | 5 |

## 项目截图

[![折页示意图](/media/folds.svg)](../../media/folds.svg)

*项目界面使用演示数据。*

## 相关资料

[![查看另一张图](/media/folds.svg)](../../media/surface.svg)`;
  const source = path.join(journal, "source.md");
  data.open_questions = [
    {id:"first", question:"尚待观察？", status:"open"},
    {id:"next", question:"后来如何？", status:"evolved", follow_up:"/journal/local-first"},
    {id:"last", question:"判断是什么？", status:"closed"}
  ];
  await writeFile(path.join(journal, "response.md"), writeDocument({
    ...readDocument(original).data, content_id:"response", draft:true, englishPublished:true,
    slugEn:"new-answer", dateEn:"2026-02-03", titleEn:"A new answer",
  }, ""));
  data.open_questions_en = [{id:"first", question:"What changed?", status:"evolved", follow_up:"/journal/response"}];
  Object.assign(data, {seoTitle:"中文测试 | L77-Labs",seoTitleEn:"English test",
    seoDescriptionEn:"English </script> description"});
  Object.assign(data,{tags:["工程","产品"],tagsEn:["Engineering","Product"],cover:"media/folds.svg",coverEn:"media/surface.svg",content_id:"source",slugZh:"source",slugEn:"later-thoughts",englishPublished:true,dateEn:"2026-02-02",updated:"2026-04-02",related_projects:["l77-labs","fixture","draft"],related_projects_en:["fixture","draft"]});
  await writeFile(source, writeDocument(data, body));
  await writeFile(path.join(journal, "neutral.md"), writeDocument({...readDocument(original).data,content_id:"neutral",englishPublished:false},"中文正文"));
  for (let i = 0; i < 11; i++) {
    const id = "life-" + i;
    await writeFile(path.join(journal, id + ".md"), writeDocument({
      ...readDocument(original).data, content_id:id, category:"Life", englishPublished:false,
    }, "中文正文"));
  }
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
        const pathname = href.split(/[?#]/, 1)[0];
        await readFile(path.join(out, pathname.slice(6), pathname.endsWith("/") ? "index.html" : ""));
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
  assert.ok((await html("en/questions")).includes('href="/repo/en/journal/later-thoughts/?from=questions"'));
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
    'href="/repo/journal/source/?from=questions"','href="/repo/journal/local-first/?from=questions"',data.date])
    assert.ok(aggregate.includes(value), value);
  assert.doesNotMatch(aggregate, /What changed/);
  assert.match(await html("en/questions"), /What changed/);
  assert.doesNotMatch(await html("en/questions"), /尚待观察/);
  assert.match(await html("journal/source"), /我还没有想清楚的问题/);
  assert.ok(zh.includes('href="/repo/journal/local-first/"'));
  assert.doesNotMatch(zh, /\?from=questions/);
  assert.match(await html("journal/local-first"), /这篇文章回应了此前的问题/);
  assert.doesNotMatch(await html("journal/neutral"), /我还没有想清楚的问题/);
  assert.doesNotMatch(await html("en/journal/local-first"), /Earlier questions this article revisits/);

  assert.ok(!(await readdir(path.join(out, "en/builds"))).includes("fixture"));
  assert.ok(!(await readdir(path.join(out, "builds"))).includes("draft"));
  server = createServer(async (req, res) => {
    try {
      const pathname = new URL(req.url, "http://localhost").pathname;
      if (pathname.endsWith("/questions/")) res.setHeader("Referrer-Policy", "no-referrer");
      const f = path.join(out, pathname.slice(6), pathname.endsWith("/") ? "index.html" : "");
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
  await ctx.route("**/*", route =>
    new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort(),
  );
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

  for (const en of [false, true]) {
    const pathPrefix = (en ? "en/" : "") + "builds/";
    await page.goto(base + pathPrefix);
    const cards = page.locator(".project-grid > a.project");
    const card = id => cards.and(page.locator(`a[href="/repo/${pathPrefix}${id}/"]`));
    assert.equal(await card("draft").count(), 0);
    assert.equal(await card("fixture").count(), en ? 0 : 1);
    assert.equal((await card("archive").locator(".project-status").innerText()).trim(), "Archived");
    const active = card("open-project");
    assert.equal(await active.getAttribute("data-event"), "project_click");
    assert.match(await active.locator(".project-status").innerText(), /^Active\s*·\s*Open Source$/);
    assert.equal(await active.locator("h2").textContent(), en ? openProject.titleEn : openProject.title);
    assert.equal(await active.locator("p").textContent(), en ? openProject.descriptionEn : openProject.description);
    assert.match(await active.locator(".project-tags").innerText(), en ? /Knowledge/ : /知识/);
    assert.equal(await active.locator("img").getAttribute("src"), "/repo/" + (en ? openProject.coverEn : openProject.cover));
    await page.evaluate(() => document.fonts.ready);
    for (const [width, expected] of [[1440, 3], [1024, 3], [1023, 2], [640, 2], [639, 1], [375, 1]]) {
      await page.setViewportSize({ width, height: 900 });
      const label = pathPrefix + " " + width;
      const columns = await cards.evaluateAll(nodes =>
        new Set(nodes.map(node => Math.round(node.getBoundingClientRect().left))).size,
      );
      assert.equal(columns, expected, label);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label + " overflow");
      assert.ok(await active.evaluate(node => node.scrollWidth <= node.clientWidth + 1), label + " card overflow");
      assert.ok(await active.locator(".project-cover").evaluate(node => {
        const cover = node.getBoundingClientRect();
        const label = node.querySelector(".project-status").getBoundingClientRect();
        return Math.abs(cover.width * 9 / 16 - cover.height) < 1 &&
          label.left > cover.left && label.right < cover.right && label.right > cover.right - 24 &&
          label.top > cover.top && label.top < cover.top + 24 && label.bottom < cover.bottom;
      }), label + " cover and status");
      assert.ok(await active.locator("p").evaluate(node => {
        const height = node.getBoundingClientRect().height;
        const lineHeight = parseFloat(getComputedStyle(node).lineHeight);
        return height > lineHeight && height <= 2 * lineHeight + 1 && node.scrollHeight > height;
      }), label + " summary");
    }
    if (en) await active.click();
    else {
      await active.focus();
      await page.keyboard.press("Enter");
    }
    await page.waitForURL(base + pathPrefix + "open-project/");
    const sourceLink = page.locator('a[data-event="source_click"]');
    assert.equal(await sourceLink.getAttribute("href"), openProject.sourceUrl);
    assert.match(await sourceLink.innerText(), en ? /Source code/ : /查看源码/);
    assert.equal(await page.getByRole("link", { name: /Demo/ }).getAttribute("href"), openProject.demo);
    await page.goto(base + pathPrefix + "archive/");
    assert.equal(await sourceLink.count(), 0);
  }
  console.log("通过：双语项目卡片、响应式列数、长文本、两行摘要、开源标识及独立源码与演示链接");

  await page.goto(base + "en/");
  assert.equal(await page.locator(".stage").count(), 1);
  assert.equal(await box.getAttribute("tabindex"), null);
  assert.ok(await page.locator(".stage a").first().evaluate(a => a.dispatchEvent(
    new KeyboardEvent("keydown", { key:"ArrowRight", bubbles:true, cancelable:true }),
  )));
  assert.equal(await page.locator("#about + p").innerText(), "About this site.");
  assert.equal(await page.locator(".contact-links > span").innerText(), "Contact me");
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({width, height:900});
    let journalLink;
    for (const route of ["", "journal/", "journal/source/", "questions/", "en/journal/later-thoughts/"]) {
      await page.goto(base + route);
      const label = width + " " + route;
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + " overflow");
      const rect = await page.locator(".mast nav > a").nth(1).boundingBox();
      assert.ok(rect.height >= 44 && rect.width >= 44, label + " hit area");
      journalLink ??= rect;
      assert.ok(Math.abs(journalLink.x - rect.x) < 1 && Math.abs(journalLink.y - rect.y) < 1,
        label + " nav shifted " + JSON.stringify([journalLink,rect]));
      if (route.endsWith("source/") || route.endsWith("later-thoughts/")) {
        assert.equal(await page.locator("article > img.cover").evaluate(img => getComputedStyle(img).objectFit), "contain");
      }
      if (route === "journal/source/") {
        const prose = page.locator(".reading-body");
        assert.deepEqual(await prose.locator("table thead th").allInnerTexts(), ["时间", "新增项目", "更新项目"]);
        assert.deepEqual(await prose.locator("table tbody tr > *").allInnerTexts(), ["周一", "10", "5"]);
        const toc = page.locator("article details");
        if (!await toc.evaluate(el => el.open)) await toc.locator("summary").click();
        assert.equal(await toc.getByRole("link").count(), 4);
        await toc.getByRole("link", { name: "项目截图" }).click();
        assert.equal(await prose.locator("h2:target").innerText(), "项目截图");

        const figure = prose.locator("figure").filter({ has: page.getByAltText("折页示意图") });
        assert.deepEqual(await figure.locator("figcaption").allInnerTexts(), ["项目界面使用演示数据。"]);
        const trigger = figure.locator("a");
        assert.equal(await trigger.evaluate(link => link.href), base + "media/folds.svg");
        await trigger.locator("img").click();
        const dialog = page.getByRole("dialog");
        assert.ok(await dialog.isVisible(), label + " image preview");
        assert.equal(await dialog.locator("img").evaluate(img => img.src), base + "media/folds.svg");
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
        assert.ok(await trigger.evaluate(link => document.activeElement === link), label + " focus restored");
        await prose.getByAltText("查看另一张图").click();
        assert.equal(page.url(), base + "media/surface.svg");
      }
    }
  }
  console.log("通过：文章表格、目录定位、图注、配图放大、Esc 关闭和焦点恢复、不同目标图片链接");
  await page.goto(base);
  assert.deepEqual(await page.locator("#about ~ p").allInnerTexts(), ["第一段\n换行", "第二段"]);
  assert.equal(await page.locator(".contact-links > span").innerText(), "联系我");
  await page.locator('.mast a[href$="#about"]').click();
  assert.equal(await page.evaluate(() => document.activeElement.id), "about");
  assert.equal(await page.locator("#about:target").evaluate(el => getComputedStyle(el, "::before").borderLeftWidth), "2px");
  console.log("通过：首页设置文案、关于定位反馈、单项目键盘、跨页导航稳定、双语文章封面完整显示");

  for (const prefix of ["", "en/"]) {
    await page.goto(base + prefix + "journal/");
    assert.equal(await page.locator("#category").count(), prefix ? 0 : 1);
    await page.locator(".questions-link").click();
    await page.waitForURL(base + prefix + "questions/");
    assert.equal(await page.locator('.mast a[aria-current="location"]').innerText(), "Journal");
    for (const slug of (prefix ? ["later-thoughts", "new-answer"] : ["source", "local-first"])) {
      const article = prefix + "journal/" + slug + "/";
      await page.locator('.notes a[href$="/' + article + '?from=questions"]').first().click();
      await page.waitForURL(base + article + "?from=questions");
      assert.equal(await page.evaluate(() => document.referrer), "");
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://example.invalid/repo/" + article);
      assert.match(await page.locator(".back-link").innerText(), prefix ? /Back to Open Questions/ : /返回问题列表/);
      await page.locator(".back-link").click();
      await page.waitForURL(base + prefix + "questions/");
    }
    await page.locator(".questions-link").click();
    await page.waitForURL(base + prefix + "journal/");
  }
  await page.goto(base + "journal/source/?from=https://example.invalid/");
  assert.equal(await page.locator(".back-link").getAttribute("href"), "/repo/journal/");
  await page.goto(base + "journal/");
  await page.selectOption("#category", "Life");
  assert.equal(await page.locator(".journal-entry:visible").count(), 10);
  await page.locator("#forward").click();
  assert.equal(await page.locator(".journal-entry:visible").count(), 1);
  const filteredUrl = page.url();
  await page.locator(".journal-entry:visible").click();
  await page.locator(".back-link").click();
  await page.waitForURL(filteredUrl);
  assert.equal(await page.locator("#category").inputValue(), "Life");
  assert.equal(await page.locator(".pager output").innerText(), "2 / 2");
  console.log("通过：问题列表双语导航和原路返回、单一分类隐藏、分类和页码记忆");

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
