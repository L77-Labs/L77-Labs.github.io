import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { writeDocument } from "../packages/content-schema/storage.js";

// Exercise the actual build with a subpath, asymmetric slugs and a draft.
// Never use local manuscripts or require a previous build in dist/.
test("双语 SEO、站点地图与草稿隔离", async t => {
  const root = await mkdtemp(join(tmpdir(), "l77-seo-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const app = join(root, "apps/website");
  await mkdir(app, { recursive: true });
  for (const path of ["src", "astro.config.mjs", "package.json", "tsconfig.json", "public/art"])
    await cp("apps/website/" + path, join(app, path), { recursive: true });
  await mkdir(join(app, "public/media"));
  await cp(join(app, "public/art/lmx-mark-v1.png"), join(app, "public/media/cover.png"));
  await symlink(resolve("apps/website/node_modules"), join(app, "node_modules"));
  await symlink(resolve("node_modules"), join(root, "node_modules"));
  const content = join(root, "content");
  for (const kind of ["builds", "journal"]) await mkdir(join(content, kind), { recursive: true });
  const site = JSON.parse(await readFile("content/site.json", "utf8"));
  Object.assign(site, { name: "Test.Labs", english: true, defaultLanguage: "zh",
    description: "站点介绍", descriptionEn: "Site intro", featuredSelection: null });
  await writeFile(join(content, "site.json"), JSON.stringify(site));
  await writeFile(join(content, "builds/test.md"), writeDocument({
    title: site.name, titleEn: site.name, draft: false, category: "Web", order: 1, status: "Active",
    description: "项目简介", descriptionEn: "Project intro", bodyEn: "Project notes",
  }, "项目记录"));
  const article = {
    title: "文章标题", description: "文章摘要", date: "2026-01-11", updated: "2026-03-04",
    draft: false, category: "Engineering", slugZh: "zh-post", content_id: "post",
    seoTitle: "文章搜索标题 | Test.Labs", seoDescription: "文章搜索摘要", cover: "media/cover.png",
    englishPublished: true, titleEn: "Article title", descriptionEn: "Article description",
    bodyEn: "English body", dateEn: "2026-02-13", slugEn: "en-post",
  };
  await writeFile(join(content, "journal/post.md"), writeDocument(article, "正文\n\n![配图](/media/cover.png)"));
  await writeFile(join(content, "journal/single.md"), writeDocument({
    ...article, content_id: "single", slugZh: "zh-only", slugEn: "private-en", englishPublished: false,
    seoTitle: "单语文章", seoDescription: "仅发布中文",
  }, "单语正文"));
  await writeFile(join(content, "journal/hidden.md"), writeDocument({
    ...article, draft: true, englishPublished: false, content_id: "hidden", slugZh: "private",
    slugEn: "private-en",
  }, "未发布"));
  const origin = "https://example.invalid";
  const base = origin + "/repo/";
  await promisify(execFile)(process.execPath, [resolve("apps/website/node_modules/astro/astro.js"), "build"], {
    cwd: app, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", SITE_URL: origin, SITE_BASE: "/repo" },
  });

  const read = path => readFile(join(app, "dist", path), "utf8");
  assert.ok((await read("robots.txt")).includes("Sitemap: " + base + "sitemap-index.xml"));
  const index = await read("sitemap-index.xml");
  assert.ok(index.includes("<loc>" + base + "sitemap-0.xml</loc>"));
  assert.doesNotMatch(index, /<lastmod>/);
  const xml = await read("sitemap-0.xml");
  const routes = ["", "builds/", "journal/", "questions/", "privacy/", "builds/test/"];
  const pages = [...routes, ...routes.map(p => "en/" + p), "journal/zh-post/", "en/journal/en-post/", "journal/zh-only/"];
  assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]).sort(),
    pages.map(p => base + p).sort());
  const titles = new Set(), summaries = new Set();
  for (const path of pages) {
    const html = await read(path + "index.html");
    const url = base + path;
    assert.ok(html.includes('rel="canonical" href="' + url + '"'), path);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1];
    const summary = html.match(/name="description" content="([^"]+)"/)?.[1];
    assert.ok(title && !titles.has(title), path + " " + title);
    assert.ok(summary && !summaries.has(summary), path + " " + summary);
    titles.add(title);
    summaries.add(summary);
    const zh = path.replace(/^en\//, "").replace("en-post/", "zh-post/");
    const en = "en/" + zh.replace("zh-post/", "en-post/");
    if (path === "journal/zh-only/") {
      assert.doesNotMatch(html, /hreflang="(?:en|x-default)"|private-en/);
    } else {
      for (const [lang, href] of [["zh-CN", zh], ["en", en], ["x-default", zh]])
        assert.ok(html.includes('hreflang="' + lang + '" href="' + base + href + '"'), path);
    }
    if (path === "") assert.equal(summary, site.description);
    if (path === "en/") assert.equal(summary, site.descriptionEn);
    if (path === "journal/zh-post/") {
      assert.equal(title, "文章搜索标题 · Test.Labs");
      assert.equal(summary, "文章搜索摘要");
      assert.ok(html.includes(">文章标题</h1>"));
      assert.ok(html.includes('property="og:image" content="' + base + 'media/cover.png"'));
      assert.match(html, /<img src="\/repo\/media\/cover\.png"[^>]*loading="lazy"/);
      const variants = [...html.matchAll(/srcset="([^"]+)"/g)];
      assert.equal(variants.length, 2);
      for (const [, set] of variants) {
        for (const candidate of set.split(",")) {
          const src = candidate.trim().split(" ")[0];
          assert.match(src, /^\/repo\/media\/[\w-]+\.webp$/);
          assert.ok((await readFile(join(app, "dist", src.slice(6)))).length);
        }
      }
    }
    if (path === "en/journal/en-post/") assert.equal(summary, article.descriptionEn);
    const entity = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    if (entity["@type"] === "BlogPosting" || entity["@type"] === "CreativeWork") {
      const prefix = path.startsWith("en/") ? base + "en/" : base;
      const list = entity.mainEntityOfPage.breadcrumb.itemListElement;
      assert.deepEqual(list.map(row => row.item), [prefix, prefix + (path.includes("journal/") ? "journal/" : "builds/"), url]);
    }
  }
  assert.ok(xml.includes("<loc>" + base + "journal/zh-post/</loc><lastmod>" + article.updated));
  assert.ok(xml.includes("<loc>" + base + "en/journal/en-post/</loc><lastmod>" + article.dateEn));
  assert.equal(xml.match(/<lastmod>/g)?.length, 3);
});
