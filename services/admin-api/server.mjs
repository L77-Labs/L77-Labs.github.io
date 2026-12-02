import express from "express";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import {
  readFile,
  writeFile,
  rename,
  readdir,
  mkdir,
  unlink,
  stat,
} from "node:fs/promises";
import { schemas, settingsSchema, slugSchema } from "@l77/schema";
import { readDocument, writeDocument } from "@l77/schema/storage";
import { markdown } from "@l77/schema/markdown";
import { analytics } from "./analytics.mjs";
import { publish, deployment, repository, pendingDeletes } from "./publish.mjs";
const defaultRoot = fileURLToPath(new URL("../../", import.meta.url)).replace(
  /\/$/,
  "",
);
const hash = (value) => createHash("sha256").update(value).digest("hex");
function fail(message, status = 400) {
  throw Object.assign(Error(message), { status });
}
async function read(file) {
  try {
    return await readFile(file, "utf8");
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
}
async function atomic(file, data) {
  const temp = file + "." + randomBytes(8).toString("hex") + ".tmp";
  await writeFile(temp, data);
  await rename(temp, file);
}
export function createApp({
  root = defaultRoot,
  env = process.env,
  port = Number(env.ADMIN_PORT || 4177),
  password = env.ADMIN_PASSWORD || randomBytes(16).toString("base64url"),
} = {}) {
  const app = express();
  const sessions = new Map(),
    attempts = [];
  let busy = false;
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    const host = "127.0.0.1:" + (port || req.socket.localPort),
      origin = "http://" + host;
    if (req.headers.host !== host) return res.sendStatus(403);
    res.set({
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    });
    if (req.path.startsWith("/api/")) {
      res.set("Cache-Control", "no-store");
      if (
        !["GET", "HEAD"].includes(req.method) &&
        (req.headers.origin !== origin || !req.is("application/json"))
      )
        return res.sendStatus(403);
    }
    next();
  });
  app.use("/api", express.json({ limit: "8mb" }));
  app.post("/api/login", (req, res) => {
    while (attempts.length && attempts[0] < Date.now() - 60000)
      attempts.shift();
    if (attempts.length >= 8)
      return res.status(429).json({ error: "尝试过多，请一分钟后重试" });
    if (
      !timingSafeEqual(
        Buffer.from(hash(String(req.body.password))),
        Buffer.from(hash(password)),
      )
    ) {
      attempts.push(Date.now());
      return res.status(401).json({ error: "密码错误" });
    }
    const token = randomBytes(32).toString("hex");
    for (const [key, until] of sessions)
      if (until < Date.now()) sessions.delete(key);
    sessions.set(token, Date.now() + 8 * 3600000);
    res
      .cookie("session", token, {
        httpOnly: true,
        sameSite: "strict",
        maxAge: 8 * 3600000,
      })
      .json({ ok: true });
  });
  app.use("/api", (req, res, next) => {
    const token = /(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/.exec(
      req.headers.cookie || "",
    )?.[1];
    if (!(sessions.get(token) > Date.now()))
      return res.status(401).json({ error: "请登录本机管理后台" });
    if (req.path === "/logout" && req.method === "POST") {
      sessions.delete(token);
      return res.clearCookie("session").json({ ok: true });
    }
    next();
  });
  const content = path.join(root, "content"),
    media = path.join(root, "apps/website/public/media");
  async function load(kind, slug) {
    if (!Object.hasOwn(schemas, kind)) fail("未知内容类型");
    slugSchema.parse(slug);
    const file = path.join(content, kind, slug + ".md"),
      raw = await read(file);
    const mdx = raw === null ? await read(file + "x") : null;
    const source = raw ?? mdx;
    return {
      file: mdx === null ? file : file + "x",
      record:
        source === null
          ? null
          : {
              ...readDocument(source),
              slug,
              kind,
              version: hash(source),
              mdx: mdx !== null,
            },
    };
  }
  async function state() {
    const records = [];
    for (const kind of Object.keys(schemas)) {
      for (const name of await readdir(path.join(content, kind))) {
        if (!/\.mdx?$/.test(name)) continue;
        const { file, record } = await load(kind, name.replace(/\.mdx?$/, ""));
        if (record) {
          record.data = schemas[kind].parse(record.data);
          records.push({
            ...record,
            updated: (await stat(file)).mtime.toISOString(),
          });
        }
      }
    }
    const raw = await readFile(path.join(content, "site.json"), "utf8");
    return {
      records,
      deletions: await pendingDeletes(root),
      settings: settingsSchema.parse(JSON.parse(raw)),
      settingsVersion: hash(raw),
      media: await readdir(media),
      github: repository(env) ? "已配置" : "待配置",
      umami: env.UMAMI_API_KEY && env.UMAMI_WEBSITE_ID ? "已配置" : "待配置",
    };
  }
  app.get("/api/state", async (req, res) => res.json(await state()));
  app.get("/api/analytics", async (req, res) =>
    res.json(await analytics(env, Number(req.query.days || 7))),
  );
  app.get("/api/deployment", async (req, res) =>
    res.json(await deployment(root, env)),
  );
  app.post("/api/preview", (req, res) =>
    res.json({ html: markdown(String(req.body.body || ""), "/") }),
  );
  function mutate(action) {
    return async (req, res, next) => {
      if (busy)
        return res
          .status(409)
          .json({ error: "另一项写入正在进行，请稍后重试" });
      busy = true;
      try {
        res.json(await action(req.body));
      } catch (e) {
        next(e);
      } finally {
        busy = false;
      }
    };
  }
  app.post(
    "/api/media",
    mutate(async ({ data }) => {
      const bytes = Buffer.from(String(data), "base64");
      const type = bytes
        .subarray(0, 8)
        .equals(Buffer.from("89504e470d0a1a0a", "hex"))
        ? "png"
        : bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
          ? "jpg"
          : bytes.toString("ascii", 0, 4) === "RIFF" &&
              bytes.toString("ascii", 8, 12) === "WEBP"
            ? "webp"
            : null;
      if (!type || bytes.length > 5 * 1024 * 1024)
        fail("请选择 5 MB 以内的 PNG、JPEG 或 WebP 图片");
      const name = hash(bytes) + "." + type;
      await atomic(path.join(media, name), bytes);
      return { name: "media/" + name };
    }),
  );
  app.post(
    "/api/content",
    mutate(async ({ kind, slug, data, body, version }) => {
      const { file, record } = await load(kind, slug);
      if ((record?.version ?? null) !== version)
        fail("文件已变更，请保留编辑内容并重新载入", 409);
      if (record?.mdx) fail("MDX 由本地代码编辑器维护");
      if (typeof body !== "string" || body.length > 500000)
        fail("正文长度无效");
      const valid = schemas[kind].parse(data);
      if (!valid.draft && !body.trim()) fail("发布前请填写中文正文");
      const source = writeDocument(valid, body);
      await atomic(file, source);
      return { version: hash(source) };
    }),
  );
  app.post(
    "/api/delete",
    mutate(async ({ kind, slug, version }) => {
      const { file, record } = await load(kind, slug);
      if (!record || record.version !== version) fail("文件已变更", 409);
      await unlink(file);
      return { ok: true };
    }),
  );
  app.post(
    "/api/settings",
    mutate(async ({ data, version }) => {
      const file = path.join(content, "site.json");
      if (hash(await readFile(file)) !== version)
        fail("设置已变更，请重新载入", 409);
      const source = JSON.stringify(settingsSchema.parse(data), null, 2) + "\n";
      await atomic(file, source);
      return { version: hash(source) };
    }),
  );
  app.post(
    "/api/publish",
    mutate(async ({ kind, slug, version, deleted, mdx }) => {
      const files = [];
      if (kind === "settings") {
        if (hash(await readFile(path.join(content, "site.json"))) !== version)
          fail("设置已变更", 409);
        files.push("content/site.json");
      } else {
        const { record, file } = await load(kind, slug);
        if (deleted) {
          if (record) fail("内容仍存在", 409);
          files.push("content/" + kind + "/" + slug + (mdx ? ".mdx" : ".md"));
        } else {
          if (!record || record.version !== version)
            fail("内容版本已变更", 409);
          const data = schemas[kind].parse(record.data);
          if (data.draft) fail("请先保存为公开版本");
          files.push(path.relative(root, file));
          const assets = new Set(
            [
              data.cover,
              ...[record.body, data.bodyEn].flatMap((text) =>
                Array.from(
                  text.matchAll(
                    /!?\[[^\]]*\]\(\/?(media\/[\w-]+\.(?:jpg|png|webp|svg))\)/g,
                  ),
                  (m) => m[1],
                ),
              ),
            ].filter(Boolean),
          );
          for (const asset of assets) {
            await stat(path.join(media, path.basename(asset)));
            files.push("apps/website/public/" + asset);
          }
        }
      }
      return publish(root, env, files);
    }),
  );
  app.use("/media", express.static(media));
  app.use(express.static(path.join(root, "apps/admin/dist")));
  app.use((err, req, res, next) => {
    // Child process errors may include credential-helper diagnostics. Keep those on the machine.
    const message = err.cmd
      ? "Git 操作失败，请检查本机 Git 凭证、分支与工作区状态。"
      : err.issues
        ? "字段校验失败：" + err.issues.map((i) => i.path.join(".")).join("、")
        : err.message;
    res.status(err.status || 400).json({ error: message });
  });
  return { app, port, password };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { app, port, password } = createApp();
  app.listen(port, "127.0.0.1", (error) => {
    if (error) {
      console.error("本机后台启动失败", error.message);
      process.exitCode = 1;
      return;
    }
    console.log("本机后台 http://127.0.0.1:" + port);
    if (!process.env.ADMIN_PASSWORD)
      console.log("本次启动的登录密码", password);
  });
}
