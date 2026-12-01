import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import path from "node:path";
const exec = promisify(execFile);
export function repository(env) {
  const repo = env.GITHUB_REPO || "",
    branch = env.GITHUB_BRANCH || "main";
  if (
    !/^[\w.-]+\/[\w.-]+$/.test(repo) ||
    !/^\w[\w./-]*$/.test(branch) ||
    branch.includes("..")
  )
    return null;
  return { repo, branch };
}
export async function publish(root, env, files) {
  const target = repository(env);
  if (!target)
    throw Error("GitHub 待配置，请先设置 GITHUB_REPO 和 GITHUB_BRANCH。");
  const git = async (...args) =>
    (
      await exec("git", args, {
        cwd: root,
        timeout: 60000,
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
      })
    ).stdout.trim();
  const { repo, branch } = target;
  if ((await git("rev-parse", "--show-toplevel")) !== root)
    throw Error("请将工程目录初始化为独立仓库。");
  const origin = await git("remote", "get-url", "--push", "origin");
  if (
    !["https://github.com/" + repo, "git@github.com:" + repo].some(
      (s) => origin === s || origin === s + ".git",
    )
  )
    throw Error("origin 推送地址与已配置的目标仓库不一致。");
  if ((await git("branch", "--show-current")) !== branch)
    throw Error("当前分支与发布分支不一致。");
  if (await git("diff", "--cached", "--name-only"))
    throw Error("暂存区有其他改动，请先处理后发布。");
  return commitAndPush({ root, repo, branch, origin, git, files });
}
export async function commitAndPush({
  root,
  repo,
  branch,
  origin,
  git,
  files,
}) {
  await git("fetch", "--quiet", origin, "refs/heads/" + branch);
  const remote = await git("rev-parse", "FETCH_HEAD");
  let head = await git("rev-parse", "HEAD");
  const state = path.join(root, ".local", "release.json");
  let previous = {};
  try {
    previous = JSON.parse(await readFile(state, "utf8"));
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  if (
    head !== remote &&
    !(
      previous.sha === head &&
      previous.parent === remote &&
      previous.repo === repo &&
      previous.branch === branch
    )
  )
    throw Error("本地与远程版本不同，请先同步后重试。");
  if (head === remote) {
    // Git add -N makes a newly created path eligible for a path-limited commit.
    const changed = await git("status", "--porcelain", "--", ...files);
    if (changed) {
      const untracked = await git(
        "ls-files",
        "--others",
        "--exclude-standard",
        "--",
        ...files,
      );
      if (untracked) await git("add", "-N", "--", ...untracked.split("\n"));
      await git("commit", "--only", "-m", "更新网站内容", "--", ...files);
      head = await git("rev-parse", "HEAD");
    }
    await mkdir(path.dirname(state), { recursive: true });
    await atomicRelease(state, {
      sha: head,
      parent: remote,
      repo,
      branch,
      pushed: false,
    });
  } else if (await git("status", "--porcelain", "--", ...files)) {
    throw Error("上次提交尚未推送，请先从当前仓库推送该提交，再发布新修改。");
  }
  await git("push", origin, head + ":refs/heads/" + branch);
  await atomicRelease(state, {
    sha: head,
    parent: remote,
    repo,
    branch,
    pushed: true,
  });
  return { sha: head, url: "https://github.com/" + repo + "/actions" };
}
async function atomicRelease(file, data) {
  await writeFile(file + ".tmp", JSON.stringify(data));
  await rename(file + ".tmp", file);
}
export async function deployment(root, env) {
  const target = repository(env);
  if (!target) return { status: "待配置" };
  let last;
  try {
    last = JSON.parse(
      await readFile(path.join(root, ".local/release.json"), "utf8"),
    );
  } catch {}
  const url = "https://github.com/" + target.repo + "/actions";
  if (!last || last.repo !== target.repo || last.branch !== target.branch)
    return { status: "尚无本机发布记录", url };
  if (!last.pushed)
    return { status: "已在本机提交，等待推送", sha: last.sha, url };
  const query = new URLSearchParams({
    head_sha: last.sha,
    branch: target.branch,
    per_page: "1",
  });
  const response = await fetch(
    "https://api.github.com/repos/" +
      target.repo +
      "/actions/workflows/pages.yml/runs?" +
      query,
    {
      headers: env.GITHUB_TOKEN
        ? { Authorization: "Bearer " + env.GITHUB_TOKEN }
        : {},
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!response.ok) return { status: "部署状态读取失败", sha: last.sha, url };
  const run = (await response.json()).workflow_runs[0];
  const status = !run
    ? "已提交，等待工作流"
    : run.status !== "completed"
      ? "构建或部署中"
      : run.conclusion === "success"
        ? "已上线"
        : "部署未成功";
  return { sha: last.sha, status, url: run?.html_url || url };
}

export async function pendingDeletes(root) {
  try {
    const { stdout } = await exec(
      "git",
      [
        "diff",
        "--name-only",
        "--diff-filter=D",
        "HEAD",
        "--",
        "content/builds",
        "content/journal",
      ],
      { cwd: root },
    );
    return stdout
      .trim()
      .split("\n")
      .flatMap((file) => {
        const match =
          /^content\/(journal|builds)\/([a-z0-9]+(?:-[a-z0-9]+)*)\.(mdx?)$/.exec(
            file,
          );
        return match
          ? [{ kind: match[1], slug: match[2], mdx: match[3] === "mdx" }]
          : [];
      });
  } catch {
    return [];
  }
}
