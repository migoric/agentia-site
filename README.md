# agentia-site

三个仓，一套 agent 工程的**官网**。中英双语站点 + 站内渲染的文档页，纯静态、零客户端 JS、零依赖。

| 页面 | 作用 |
|---|---|
| `/` `/en/` | 首页：一句定位 + 三个标签 + 依赖方向图 + 三仓卡 + 三条路 |
| `/ecosystem/` `/en/ecosystem/` | 三仓边界、选型对照、发布状态（版本现读） |
| `/agentia/` `/en/agentia/` | 引擎：能力面、安装、文档入口 |
| `/agentia-harness/` `/en/agentia-harness/` | 判据层：能力面、安装、文档入口 |
| `/agentia-service/` `/en/agentia-service/` | 业务宿主：能力面、取用方式（不发 npm）、文档入口 |
| `/start/` `/en/start/` | 快速开始：三条路，命令 + 下一步 |
| `/docs/` `/en/docs/` | 文档地图：三个仓 23 篇文档，按仓列出 |
| `/docs/<repo>/…` | **文档正文**：正文住本仓 `content/`，构建时渲染，带目录、锚点、代码块、表格 |
| `/404.html` `/en/404.html` | 404 |

外加 `sitemap.xml`（37 个可索引页面）、`robots.txt`、`llms.txt`、`favicon.svg`。产物约 2.2 MB（其中文档正文 852 KB）。

## 文案原则

每处只说一件事，一句能说完就不写第二句：首页定位压成一句 + 三个标签（依赖单向 / 各自发布 / 成本分层），不再单开一节讲「不变量」；仓详情页是一句摘要 + 3–4 条短句；快速开始只留动作名和命令。文档页除外 —— 那里是产品文档原文，不该被本站改写。

## 为什么单独一个仓

`agentia` 的官网只讲 `agentia`：它的 `README`、官网 `src/`、`nav`、`llms.txt` 对另两个仓**零提及**，从 `agentia-web.pages.dev` 进站的人不知道还有评测台和业务宿主。而三仓关系唯一成文的地方，是 `agentia-service` 的 `README`（三者里最不公开的那个）。

所以这一层需要独立存在。站点内容只有两类 —— ①**路由与定位**（本仓手写），②**产品文档正文**（本仓 `content/` 持有，构建时渲染）。版本、engines、是否发布这三类事实仍从三个仓的 `package.json` 现读，不手抄。

文档为什么放在这里而不是各仓的 `docs/`：产品文档是**面向使用者的一份连续叙事**，而它在源仓里必然被工程文档（`plans/` 39 篇、`reviews/` 14 篇、`spec.md`）挤在同一个目录里；站点要的是「按学习顺序读下去」，源仓要的是「按提交时间堆上去」，两个组织方式无法同时满足。代价是文档与代码分开演进 —— 同一个改动里改不到文档，所以 `content/` 与源仓副本的一致性由 `npm run docs:check` 盯着（见[文档同步](#文档同步)）。

## 事实从哪来

版本类事实在构建时从三个兄弟仓读，文档正文读本仓 `content/`：

| 页面上的东西 | 来源 | 读不到时 |
|---|---|---|
| 版本号 | `../<id>/package.json` 的 `version` | 构建失败 |
| Node 下限 | 同上 `engines.node`（必须是 `>=N`） | 构建失败 |
| 是否已发布 | 同上 `private` 字段 | 构建失败 |
| 包名 | 同 `name`，与 `src/data.mjs` 核对 | 构建失败 |
| 文档页正文 | 本仓 `content/<layer>/<relPath>`，构建时渲染 | 文件不在 / 没 H1 / 围栏没闭合 → 构建失败 |
| 文档页目录 | 渲染时收集的 h2 / h3 | 同上 |

因此构建时**三个源仓仍必须同级**：本地就是四个目录并排；CI 里四个仓都 checkout 到同一个 workspace，用 `SIBLINGS_ROOT` 指过去（见[文档同步](#文档同步)）。文档已不依赖它们，但版本还在 —— 一个写着 `unknown` 的页面比没有页面更坏。

## 命令

```bash
SIBLINGS_ROOT=/path/to/workspace  # 可选：三个源仓不在 ../ 时指过去（CI 用）

npm run docs:import  # 从三个源仓把 docs 清单里的 Markdown 拉进 content/（幂等）
npm run docs:check   # 对账：content/ 那份与源仓那份是否还逐字一致
npm run build        # 生成 dist/（39 个页面 + 5 个静态文件）
npm run check        # 对账（页面集合 / 版本 / 文档结构 / 键集镜像 / 链接 / sitemap / 私包）
npm run verify       # docs:check + build + check（部署前必过）
npm run preview      # node:http 起 dist/，默认 127.0.0.1:4321
npm run deploy       # verify + wrangler pages deploy（Cloudflare Pages 项目 agentia-hub）
```

## 八类对账（每类都有反向验证）

`npm run check` 独立重算一遍事实（不 import `build.mjs` 与 `markdown.mjs`），所以「改了 `package.json`、文档标题或文档里的一段」却没重建，会在这里红：

1. **页面集合** —— 39 个页面全在；每页恰好一个 `h1`、一个导航高亮、一个不重复的 `title`。
2. **版本 / Node / 文档标题对账** —— 各仓 bump 或改 H1 后没重建，逐条点名。
3. **文档页结构对账** —— 每篇文档的围栏数、h2/h3 数、表格数必须与 `content/` 里的源文件**逐项相等**；页内锚点全部可解析；正文不残留 `](` / ` ``` `/ 引用式链接 / 渲染占位符。
4. **中英键集镜像** —— `src/content/{zh,en}.mjs` 的键路径集合逐个比对（186 个键）；漏译一条就红。
5. **内部链接与 canonical/hreflang** —— 站内绝对链接必须指向真实页面，带锚点的还要锚点在场；canonical 指向自己；站点页三条 `hreflang`、文档页**没有** hreflang（正文只有中文一份）。
6. **私包不得被写成可安装** —— `agentia-service` 是 `private`，页面上出现 `npm i` / `npx` / npmjs 链接就红；同时要求写清取用方式（`git clone` + `docker compose`）。
7. **sitemap / robots / llms 互指** —— `sitemap` 的 `<loc>` 集合与可索引页面集合**双向相等**，且不含 404；`llms.txt` 覆盖全部页面与三个仓。
8. **防真空下限** —— 页面数、链接数（≥900）、对账仓数（=3）低于下限直接失败，避免检查器退化成 0 命中还全绿。

## 文档渲染的边界

`src/markdown.mjs` 是一个**只为这批文档写的**极简渲染器，先数过构造再实现：

- 支持：ATX 标题、围栏代码块（带语言）、GFM 表格（含对齐与 `\|` 转义）、有序/无序列表（含 2 空格嵌套）、引用块、分隔线、段落；行内代码、粗体/斜体、行内图片、行内链接、引用式链接、锚点链接。
- 不支持（这批文档里都没有）：HTML 块、setext 标题、脚注、删除线、任务列表交互。
- 链接会被改写：指向**站内已渲染文档**的链接改成本站页面（带锚点），其余相对链接指回 GitHub 的 blob/tree（按磁盘事实判断文件还是目录），图片指回 raw。
- 刻意不用第三方解析器：本仓零依赖，且渲染结果由第 ③ 类对账盯着，比"引一个 parser 就完事"更可控。

## 架构图

首页那张图不是手画的 SVG，是 [archify](https://github.com/tt-a1i/archify) 生成的：

- 输入：`src/archify/architecture.candidate.json`（节点、连线、边界、图例的唯一真源）
- 产物：`src/assets/architecture.svg`（dark 主题，入库；`check` 会核对它在场且 >50KB）
- 重生成（archify 3.3.x）：

  ```bash
  node <archify>/bin/archify.mjs export-svg architecture     src/archify/architecture.candidate.json src/assets/architecture.svg --theme dark
  ```

改图只改 candidate，别手改 SVG —— 手改的图下次重生成就丢了。移动端不缩放整张图（会缩成 2px 字），改成横向滑动 + 「看原图」链接。

## 结构

```
src/data.mjs        # 事实层：目录、包名、链接、安装/取用命令、文档清单（版本不在这里）
src/content/zh.mjs  # 中文文案（键集必须与 en.mjs 相同）
src/content/en.mjs  # 英文文案
content/<layer>/    # 产品文档正文（与源仓相对路径一一对应，见 src/data.mjs 的 docs 清单）
src/markdown.mjs    # 文档渲染器（只为这批文档的构造）
src/render.mjs      # 布局 + 七类页面模板，所有插值转义
src/styles.css      # 设计 token 与 agentia 官网同源；字体只用系统栈，不引 webfont CDN
scripts/build.mjs   # 读 content/ 与兄弟仓版本 → 渲染 39 页（含 23 篇文档）→ 写 dist
scripts/check.mjs   # 对账（独立实现）
scripts/docs.mjs    # 文档导入 / 与源仓副本对账
scripts/serve.mjs   # 零依赖静态预览（目录 → index.html，未命中回 404.html）
```

## 部署

```bash
npm run deploy
```

与 `agentia` 官网用同一个 Cloudflare Pages 账号、同一个 wrangler 版本（`4.131.0`，两边刻意钉死同一条部署链）。首次需要先建项目：

```bash
npx wrangler pages project create agentia-hub
```

部署后是 `https://agentia-hub.pages.dev`（`agentia-site.pages.dev` 与 `agentia.pages.dev` 都已被别人占用；Pages 主机名全局唯一，项目名只在账号内唯一）。换自定义域名时改 `src/data.mjs` 的 `SITE.origin` 与 `.github/workflows/deploy.yml` 的两处探测地址（`canonical` / `hreflang` / `sitemap` / `robots` 都从它派生）。

## 文档同步

文档正文住本仓 `content/`，所以**改文档就是改本仓** —— push 即触发部署，不再依赖源仓的 dispatch。仍有三处需要跟源仓对齐：

```
本仓 push 改 content/ 或模板  ──────────────────────────→ deploy.yml
三个源仓 push（只影响版本号）  ──notify-site.yml──→ repository_dispatch ──┘
                                                          │
                                             ① checkout 四个仓到同一 workspace
                                             ② npm run verify（docs:check + build + check）
                                             ③ 比 content= 指纹，没变化就不发
                                             ④ wrangler pages deploy → 等线上指纹变成这一次的
                                                          ▼
                                              https://agentia-hub.pages.dev
```

`deploy.yml` 的四个触发面：本仓 push、`repository_dispatch`、`workflow_dispatch`、**每小时**定时（兜底：源仓没配 dispatch token 也不会漏版本更新）。

### 过渡期的副本对账

源仓里那 23 篇**暂时还留着**（README 与文档地图在 GitHub 上仍链得到它们），于是同一份内容存在两个位置。`npm run docs:check` 逐字比对两边，不一致就红，`verify` 已把它放在第一步：

- 想以源仓为准 → `npm run docs:import` 覆盖 `content/`；
- 想以本仓为准 → 改完 `content/`，再把源仓那份同步过去（或直接删掉源仓的 `docs/`，见下）。

两边都改过、谁也不认谁的中间状态，就是这套对账要逼你表态的时刻。

### 源仓 `docs/` 什么时候可以删

删除动作与本次改造分开做，因为它会打断 README、`AGENTS.md`、`notify-site.yml` 路径过滤以及 RSI 资产里对 `docs/**` 的引用。删干净之后 `docs:check` 会退化成「没有可比对象」，届时可以把这个脚本连同 `docs:check` 一起移除。

**构建戳**把「这一版来自哪三个提交、哪份内容」写进 `robots.txt` 与首页注释：

```
# build: site=6a2c525 src=2d3566c/44e32b4/e9e4d16 content=ff0eb0f990371f85
```

- `src=` 是三个仓的短提交；`content=` 是**文档正文 + 版本 + engines 的哈希**（`check` 独立重算，改文档没重建会红，未提交的本地改动也算）。
- 线上是否已更新，只看 `curl -s https://agentia-hub.pages.dev/robots.txt | grep content=`。部署 workflow 自己也等这一行变成新的才收工。

### 要配的 secret

| 配在哪 | 名字 | 用途 |
|---|---|---|
| `agentia-site` | `CLOUDFLARE_API_TOKEN` | 发布到 Pages（与 agentia 官网同一个账号） |
| `agentia-site` | `CLOUDFLARE_ACCOUNT_ID` | 同上（`0e8bde303a6a049518fa8bfc308a237a`） |
| 三个源仓各一份（可选） | `SITE_DISPATCH_TOKEN` | 让源仓 push 后**立刻**触发官网重建；不配就靠每小时定时 |

没配 `SITE_DISPATCH_TOKEN` 的仓，`notify-site` 只打一条 notice 就跳过，不会把 CI 弄红；官网靠 6 小时定时兜底。

### 首次上线顺序

```bash
# 1. 配 Cloudflare 的 secret（PAT 在 dash.cloudflare.com → My Profile → API Tokens 建，
#    template 选「Edit Cloudflare Workers」或自建带 Pages:Edit 权限）
gh secret set CLOUDFLARE_API_TOKEN --repo migoric/agentia-site
gh secret set CLOUDFLARE_ACCOUNT_ID --repo migoric/agentia-site --body 0e8bde303a6a049518fa8bfc308a237a

# 2. 跑一次部署（Pages 项目由 workflow 自己建，不用预先创建）
gh workflow run deploy --repo migoric/agentia-site
```

之后：改三个源仓的文档 → 有 token 则 `notify-site` 立刻触发，没有则最多 1 小时后自动重建；改本仓模板/文案 → push 即发。

## 刻意不做

- **不做内容协商与 `.md` 变体** —— `agentia` 官网已有每页 `.md`；本仓用 `llms.txt` 给 agent 一张地图就够，不做第二套发布管线。
- **不翻译文档** —— 三个仓的文档只有中文一份，文档页标 `lang="zh-CN"` 并显式说明"正文为中文"；英文站只翻译站点自身的定位文案。
- **不引框架、不加分析脚本、不做客户端 JS** —— 39 个页面构建一次、字节稳定、无运行时。
- **不把文档正文写成模板** —— 文档页是 `content/` 里 Markdown 的渲染产物，模板只管壳（目录、面包屑、编辑入口）；要改正文就改 Markdown，不在模板里拼。

## 加一页 / 加一个仓 / 加一篇文档

- **加一个仓**：`src/data.mjs` 的 `LAYERS` 加一项 + `src/content/{zh,en}.mjs` 的 `projects` 加同名键；`check` 会自动把它纳入版本对账、文档地图与语言镜像。
- **加一篇文档**：把正文放进 `content/<layer>/<relPath>`（源仓还有那份时先 `npm run docs:import`），再把路径加进 `src/data.mjs` 对应仓的 `docs` 数组。文档页、目录、文档地图、sitemap、llms 全部自动生成；文件不在或没有 H1 会构建失败。
- **加一个页面**：`src/render.mjs` 加模板 → `BODIES` 注册 → `scripts/build.mjs` 的 `pageListFor` 加一项 → `scripts/check.mjs` 的 `CANONICAL` 加一行（两处清单必须同步，`check` 会告诉你漏了哪边）。
