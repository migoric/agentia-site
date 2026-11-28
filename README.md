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
| `/docs/` `/en/docs/` | 文档地图：三个仓 19 篇文档，按仓列出 |
| `/docs/<repo>/…` | **文档正文**：构建时从各仓 Markdown 渲染，带目录、锚点、代码块、表格 |
| `/404.html` `/en/404.html` | 404 |

外加 `sitemap.xml`（33 个可索引页面）、`robots.txt`、`llms.txt`、`favicon.svg`。产物约 1.5 MB。

## 文案原则

每处只说一件事，一句能说完就不写第二句：首页定位压成一句 + 三个标签（依赖单向 / 各自发布 / 成本分层），不再单开一节讲「不变量」；仓详情页是一句摘要 + 3–4 条短句；快速开始只留动作名和命令。文档页除外 —— 那里是各仓原文，不该被本站改写。

## 为什么单独一个仓

`agentia` 的官网只讲 `agentia`：它的 `README`、官网 `src/`、`nav`、`llms.txt` 对另两个仓**零提及**，从 `agentia-web.pages.dev` 进站的人不知道还有评测台和业务宿主。而三仓关系唯一成文的地方，是 `agentia-service` 的 `README`（三者里最不公开的那个）。

所以这一层需要独立存在，但它**不该长成第二个内容站**：站点内容只有两类 —— ①**路由与定位**（本仓手写），②**从三个仓现读的产物**（版本、文档正文）。正文永远只有仓里那一份，这里是构建时渲染出来的副本，不存在"改了这里忘了那里"。

## 事实从哪来

页面上的所有数字与文档正文都在构建时从三个兄弟仓读出来，本仓不存副本：

| 页面上的东西 | 来源 | 读不到时 |
|---|---|---|
| 版本号 | `../<id>/package.json` 的 `version` | 构建失败 |
| Node 下限 | 同上 `engines.node`（必须是 `>=N`） | 构建失败 |
| 是否已发布 | 同上 `private` 字段 | 构建失败 |
| 包名 | 同 `name`，与 `src/data.mjs` 核对 | 构建失败 |
| 文档页正文 | 各仓 Markdown 文件，构建时渲染 | 文件不在 / 没 H1 / 围栏没闭合 → 构建失败 |
| 文档页目录 | 渲染时收集的 h2 / h3 | 同上 |

因此**本仓必须与 `agentia` / `agentia-harness` / `agentia-service` 同级**（`../<id>/package.json`）。单独 clone 出来跑不起来 —— 这是刻意的：一个写着 `unknown` 的页面比没有页面更坏。

## 命令

```bash
npm run build     # 生成 dist/（35 个页面 + 4 个静态文件）
npm run check     # 对账（页面集合 / 版本 / 文档结构 / 键集镜像 / 链接 / sitemap / 私包）
npm run verify    # build + check（部署前必过）
npm run preview   # node:http 起 dist/，默认 127.0.0.1:4321
npm run deploy    # verify + wrangler pages deploy（Cloudflare Pages 项目 agentia-site）
```

## 八类对账（每类都有反向验证）

`npm run check` 独立重算一遍事实（不 import `build.mjs` 与 `markdown.mjs`），所以「改了 `package.json`、文档标题或文档里的一段」却没重建，会在这里红：

1. **页面集合** —— 35 个页面全在；每页恰好一个 `h1`、一个导航高亮、一个不重复的 `title`。
2. **版本 / Node / 文档标题对账** —— 各仓 bump 或改 H1 后没重建，逐条点名。
3. **文档页结构对账** —— 每篇文档的围栏数、h2/h3 数、表格数必须与源文件**逐项相等**；页内锚点全部可解析；正文不残留 `](` / ` ``` `/ 引用式链接 / 渲染占位符。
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

## 结构

```
src/data.mjs        # 事实层：目录、包名、链接、安装/取用命令、文档清单（版本不在这里）
src/content/zh.mjs  # 中文文案（键集必须与 en.mjs 相同）
src/content/en.mjs  # 英文文案
src/markdown.mjs    # 文档渲染器（只为这批文档的构造）
src/render.mjs      # 布局 + 七类页面模板，所有插值转义
src/styles.css      # 设计 token 与 agentia 官网同源；字体只用系统栈，不引 webfont CDN
scripts/build.mjs   # 读兄弟仓事实 → 渲染 35 页（含 19 篇文档）→ 写 dist
scripts/check.mjs   # 对账（独立实现）
scripts/serve.mjs   # 零依赖静态预览（目录 → index.html，未命中回 404.html）
```

## 部署

```bash
npm run deploy
```

与 `agentia` 官网用同一个 Cloudflare Pages 账号、同一个 wrangler 版本（`4.131.0`，两边刻意钉死同一条部署链）。首次需要先建项目：

```bash
npx wrangler pages project create agentia-site
```

部署后是 `https://agentia-site.pages.dev`。换域名改 `src/data.mjs` 的 `SITE.origin` 一处即可（`canonical` / `hreflang` / `sitemap` / `robots` 都从它派生）。

## 刻意不做

- **不做内容协商与 `.md` 变体** —— `agentia` 官网已有每页 `.md`；本仓用 `llms.txt` 给 agent 一张地图就够，不做第二套发布管线。
- **不翻译文档** —— 三个仓的文档只有中文一份，文档页标 `lang="zh-CN"` 并显式说明"正文为中文"；英文站只翻译站点自身的定位文案。
- **不引框架、不加分析脚本、不做客户端 JS** —— 35 个页面构建一次、字节稳定、无运行时。
- **不自动发布** —— 本仓没有 CI workflow；`npm run deploy` 手动跑，且先过 `verify`。

## 加一页 / 加一个仓 / 加一篇文档

- **加一个仓**：`src/data.mjs` 的 `LAYERS` 加一项 + `src/content/{zh,en}.mjs` 的 `projects` 加同名键；`check` 会自动把它纳入版本对账、文档地图与语言镜像。
- **加一篇文档**：把路径加进 `src/data.mjs` 对应仓的 `docs` 数组。文档页、目录、文档地图、sitemap、llms 全部自动生成；文件不在或没有 H1 会构建失败。
- **加一个页面**：`src/render.mjs` 加模板 → `BODIES` 注册 → `scripts/build.mjs` 的 `pageListFor` 加一项 → `scripts/check.mjs` 的 `CANONICAL` 加一行（两处清单必须同步，`check` 会告诉你漏了哪边）。
