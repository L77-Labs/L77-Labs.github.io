# L77-Labs

前台由 Astro 静态生成并部署到 GitHub Pages。中文后台与 Node.js API 在你的电脑上运行，编辑时启动，完成后可以关闭。项目独立于上一级的产品资料包。

## 在本机运行

使用 Node.js 24 和 pnpm 12.18.0。在工程根目录执行以下命令。

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

浏览器打开 http://127.0.0.1:4321/ 查看前台。在第二个终端启动后台。

```sh
corepack pnpm admin
```

浏览器打开 http://127.0.0.1:4177/ 。首次使用时，输入终端显示的随机登录密码。关闭终端里的服务即可结束本次会话。要使用固定密码，复制 `.env.example` 为 `.env.local` 并填写 `ADMIN_PASSWORD`，然后重新启动。两个开发服务分别支持单独运行。

## 日常编辑

1. 进入「内容管理」，选择文章或项目，填写网址标识、中文标题、摘要和正文。网址标识采用小写字母、数字和连字符，创建后固定。
2. 「内容编辑」支持 Markdown 图片、表格、引用和代码块。「预览」按当前草稿渲染正文，可以切换语言。「基本信息」支持选择或上传封面，图片限 PNG、JPEG、WebP，最大 5 MB。在正文里引用仓库图片使用 `![说明](/media/文件名.png)`。
3. 「保存草稿」保存在本机，草稿从站点构建中排除。「保存本地版本」允许在前台开发服务器查看公开版本。「发布」保存本机内容、提交该条目及其引用的本机图片，然后推送到已配置的 GitHub 分支。其他未选择的改动留在本地。
4. 在「概览 → 最近部署」查看与提交匹配的工作流结果。构建失败可从链接打开日志，修改后重新发布。每次覆盖、发布和删除前均有确认。发生编辑冲突时可复制表单中的修改，重新打开最新内容并合并。
5. 网站名称、Hero、个人介绍、联系方式、首页文章数、语言、精选项目与默认项目均在「网站设置」中维护。默认依项目的精选标志和顺序展示，也可以在首页配置中手动指定名单与顺序。设置需要单独发布。
6. 本机删除已跟踪的文件后，可以当场发布删除，也可以稍后从同一内容列表的「发布删除」提交。已经发布的文章保存为本机草稿后，线上原版本仍然可读，直到相应的移除或更新被推送并部署。

## 内容与语言

| 路径 | 用途 |
|---|---|
| `content/builds/<slug>.md` | 项目详情、状态、顺序、精选及项目链接 |
| `content/journal/<slug>.md` | 文章、日期、分类、标签及搜索摘要 |
| `content/site.json` | 中英文站点设置 |
| `apps/website/public/media/` | 封面和正文图片 |
| `apps/website` / `apps/admin` | 公开前台与本机管理界面 |
| `services/admin-api` / `packages/content-schema` | 本机认证、发布、统计与共享校验 |

同一条记录使用 YAML 元数据及中文 Markdown 正文。英文标题、摘要和正文分别保存在 `titleEn`、`descriptionEn` 和 `bodyEn`，三项完整时生成英文详情及列表项。中文位于根路径，英文位于 `/en/`。文章日期写成带引号的 ISO 日期，例如 `date: "2026-12-02"`。可以在代码编辑器维护可信的 `.mdx` 文件并通过 Git 发布；后台编辑器写入 Markdown。每个集合内使用唯一文件名，同一个标识只保留一份文件。

首批内容包括 L77-Labs 自身及本次本机架构选择的工程记录，可在后台编辑或删除。GitHub 与邮件入口在填写真实联系方式后显示。

## 首次部署到 GitHub Pages

1. 选择你拥有的**空仓库**作为项目目的地，确认账号、仓库可见性和分支。公开仓库中所有已提交的文件都可被读取，包括标记为草稿的文件。日常草稿可留在本机。
2. 本机配置 Git 用户身份与 SSH 或 HTTPS 凭证。将 `.env.example` 复制为 `.env.local`，设置 `GITHUB_REPO=拥有者/仓库名` 与 `GITHUB_BRANCH=main`。仓库使用其他分支时，同步修改工作流的 push 分支条件。Git 推送使用操作系统的 Git 凭证管理器或 SSH 密钥。
3. 在 GitHub 仓库 Settings → Pages 中选择 GitHub Actions。工程根目录应为该仓库的根。首次导入前先查看文件清单。手动连接已确认的空仓库，例如下面的命令中把 OWNER 和 REPO 替换为真实值。

```sh
git status --short
git remote add origin git@github.com:OWNER/REPO.git
git add .github .gitignore .env.example apps services packages content tests README.md package.json pnpm-workspace.yaml pnpm-lock.yaml
git diff --cached --stat
git commit -m "Initialize L77-Labs"
git push -u origin main
```

若本地已有初始提交，直接推送即可。有文件或已有历史的远程仓库需先核对并合并历史。后台要求工作目录位于目标仓库根、分支与配置相符、暂存区干净，并在推送前比对远程提交。发现分歧时，先通过 Git 同步再发布。部署配置使用 Pages 提供的域名和基础路径，仅上传 `apps/website/dist/`。

## Umami 和凭证

| 位置 | 配置项 | 用途 |
|---|---|---|
| GitHub Actions → Variables | `PUBLIC_UMAMI_SCRIPT`、`PUBLIC_UMAMI_WEBSITE_ID` | Umami Cloud 给出的公开脚本地址与站点标识，写入前台产物 |
| 本机 `.env.local` | `UMAMI_WEBSITE_ID`、`UMAMI_API_KEY` | 同一站点的统计查询，只由本机 API 读取 |
| 本机 `.env.local` | `GITHUB_TOKEN` | 私有仓库查询 Actions 状态，授予该仓库 Actions 只读权限 |
| 本机 `.env.local` | `ADMIN_PASSWORD`、`ADMIN_PORT` | 可选固定密码和监听端口，默认端口 4177 |

在 Umami Cloud 建立网站后填写上述参数，重建前台并重启后台。访问线上文章或项目，再到概览选择日期范围，核对浏览量与关键事件。统计未配置、无访问或 API 读取失败时，概览分别显示对应状态。只有统计读写已真实联通后才可确认线上统计验收。

管理接口绑定 IPv4 回环地址，并核对 Host、会话及写入来源。会话 Cookie 采用 HttpOnly 和 SameSite=Strict，有效期八小时。登录失败触发限流。服务只用于本机 HTTP，请使用上文的回环地址。Git 凭证和 Umami 管理密钥不会进入浏览器构建产物。

## 构建、验证与恢复

```sh
pnpm check
pnpm test
pnpm build
node tests/website-browser.mjs
```

浏览器检查需要本机安装 Chrome，测试会创建隔离内容目录并绑定临时回环端口。覆盖 Pages 仓库子路径、站内链接、缺译与草稿、键盘及触控操作、关键事件。API 和 Git 测试使用临时目录及本地裸仓库。

网站公开产物位于 `apps/website/dist/`。要复现仓库子路径构建，可运行 `SITE_URL=https://example.org SITE_BASE=/repo pnpm --filter website build`。本机默认生成的 canonical 地址用于预览，生产工作流从 Pages 获取实际地址。

发布失败时先区分本地保存、推送和线上构建。网络或认证失败后，检查 Git 凭证并重新发布；若已有待推送提交且随后继续修改了文件，检查 `git log -1 --stat`，先推送该提交，再发布后续修改。回滚已发布内容时，在工作区干净、与远程同步后运行以下命令，将 COMMIT 替换为待撤销的提交号。

```sh
git show --stat COMMIT
git revert COMMIT
git push origin main
```

回到 Actions 核对还原提交已成功部署。构建失败时，先前成功的 Pages 版本继续服务，失败提交保留在 Git 历史中。
