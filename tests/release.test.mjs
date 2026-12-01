import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { commitAndPush } from "../services/admin-api/publish.mjs";
const run = promisify(execFile);
test("隔离 Git 仓库验证选择性发布、删除、回滚和远端分歧", async (t) => {
  const temp = await mkdtemp(path.join(os.tmpdir(), "l77-git-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const origin = path.join(temp, "remote.git"),
    root = path.join(temp, "work");
  await mkdir(root);
  const git = async (...args) =>
    (await run("git", args, { cwd: root })).stdout.trim();
  await git("init", "--bare", "-b", "main", origin);
  await git("init", "-b", "main");
  await git("config", "user.email", "fixture@example.invalid");
  await git("config", "user.name", "Fixture");
  await writeFile(path.join(root, "seed"), "fixture");
  await git("add", "seed");
  await git("commit", "-m", "baseline");
  await git("push", origin, "main");
  await writeFile(path.join(root, "note.md"), "new");
  await writeFile(path.join(root, "private.txt"), "local only");
  const args = {
    root,
    repo: "test/fixture",
    origin,
    branch: "main",
    git,
    files: ["note.md"],
  };
  const first = await commitAndPush(args);
  assert.match(await git("ls-remote", origin, "main"), new RegExp(first.sha));
  assert.equal(await git("ls-tree", "--name-only", "HEAD"), "note.md\nseed");
  await rm(path.join(root, "note.md"));
  await commitAndPush(args);
  assert.equal(await git("ls-tree", "--name-only", "HEAD"), "seed");
  await git("revert", "--no-edit", "HEAD");
  await assert.rejects(commitAndPush(args), /版本不同/);
});
