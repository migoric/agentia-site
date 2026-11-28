# agentia-site

三个仓，一套 agent 工程的**官网**。中英双语、14 个可索引页面 + 2 个 404，纯静态、零客户端 JS、零依赖。

| 页面 | 作用 |
|---|---|
| `/` `/en/` | 首页：三段式定位、依赖方向图、三仓卡、三条不变量、三条路 |
| `/ecosystem/` `/en/ecosystem/` | 三仓边界、选型对照、发布状态（版本现读） |
| `/agentia/` `/en/agentia/` | 引擎：能力面、安装、文档入口 |
| `/agentia-harness/` `/en/agentia-harness/` | 判据层：能力面、安装、文档入口 |
| `/agentia-service/` `/en/agentia-service/` | 业务宿主：能力面、取用方式（不发 npm）、文档入口 |
| `/start/` `/en/start/` | 快速开始：三条路，命令 + 下一步 |
| `/docs/` `/en/docs/` | 文档地图：三个仓的文档清单，标题**构建时现读** |
| `/404.html` `/en/404.html` | 404 |

外加 `sitemap.xml`、`robots.txt`、`llms.txt`、`favicon.svg`。

## 为什么单独一个仓

`agentia` 的官网只讲 `agentia`：它的 `README`、官网 `src/`、`nav`、`llms.txt` 对另两个仓**零提及**，从 `agentia-web.pages.dev` 进站的人不知道还有评测台和业务宿主。而三仓关系唯一成文的地方，是 `agentia-service` 的 `README`（三者里最不公开的那个）。

所以这一层需要独立存在，但它**不该长成第二个内容站**：`agentia` 仓有一整套守卫在防「同一事实两份」（`llms-full.txt` 与 `docs/usage-guide.md` 逐字节相等、`/api` 页对导出面反向全覆盖、每页 `.md` 变体与 sitemap 互为真值）。总站一旦搬正文，必然漂移。**这里只写路由与定位，正文永远在各仓真源。**

## 事实从哪来

页面上的所有数字都在构建时从三个兄弟仓读出来，本仓不存副本：

| 页面上的东西 | 来源 | 读不到时 |
|---|---|---|
| 版本号 | `../<id>/package.json` 的 `version` | 构建失败 |
| Node 下限 | 同上 `engines.node`（必须是 `>=N`） | 构建失败 |
| 是否已发布 | 同上 `private` 字段 | 构建失败 |
| 文档地图的每一行 | 各仓文档的首个 `# ` 标题 | 构建失败（不退化成文件名） |
| 包名 | 同 `name`，与 `src/data.mjs` 核对 | 构建失败 |

因此**本仓必须与 `agentia` / `agentia-harness` / `agentia-service` 同级**（`../<id>/package.json`）。单独 clone 出来跑不起来 —— 这是刻意的：一个写着 `unknown` 的页面比没有页面更坏。

## 命令

```bash
npm run build     # 生成 dist/（16 个页面 + 4 个静态文件）
npm run check     # 对账（页面集合 / 版本 / 键集镜像 / 链接 / canonical / sitemap / 私包）
npm run verify    # build + check（部署前必过）
npm run preview   # node:http 起 dist/，默认 127.0.0.1:4321
npm run deploy    # verify + wrangler pages deploy（Cloudflare Pages 项目 agentia-site）
```

## 七类对账（每类都有反向验证）

`npm run check` 独立重算一遍事实（不 import `build.mjs` 的函数），所以「改了 `package.json` 或文档标题却没重建」会在这里红，而不是在浏览器里悄悄显示旧内容：

1. **页面集合** —— 16 个页面全在；每页恰好一个 `h1`、一个导航高亮、一个不重复的 `title`。
2. **版本 / Node / 文档标题对账** —— 各仓 bump 或改 H1 后没重建，逐条点名。
3. **中英键集镜像** —— `src/content/{zh,en}.mjs` 的键路径集合逐个比对（183 个键）；漏译一条就红。
4. **内部链接与 canonical/hreflang** —— 站内绝对链接必须指向真实页面；canonical 指向自己；每页三条 `hreflang` 都在页面集合里。
5. **私包不得被写成可安装** —— `agentia-service` 是 `private`，页面上出现 `npm i` / `npx` / npmjs 链接就红；同时要求写清取用方式（`git clone` + `docker compose`）。
6. **sitemap / robots / llms 互指** —— `sitemap` 的 `<loc>` 集合与可索引页面集合**双向相等**，且不含 404；`llms.txt` 覆盖全部页面与三个仓。
7. **防真空下限** —— 页面数、链接数（≥80）、对账仓数（=3）低于下限直接失败，避免检查器退化成 0 命中还全绿。

## 结构

```
src/data.mjs        # 事实层：目录、包名、链接、安装/取用命令、文档清单（版本不在这里）
src/content/zh.mjs  # 中文文案（键集必须与 en.mjs 相同）
src/content/en.mjs  # 英文文案
src/render.mjs      # 布局 + 六类页面模板，所有插值转义
src/styles.css      # 设计 token 与 agentia 官网同源；字体只用系统栈，不引 webfont CDN
scripts/build.mjs   # 读兄弟仓事实 → 渲染 16 页 → 写 dist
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

- **不复制三个仓的正文** —— 本页只给「是什么 / 版本 / 怎么装 / 去哪」；正文写第二遍就会漂移。
- **不做 Markdown 变体与内容协商** —— `agentia` 官网已有每页 `.md`；本仓用 `llms.txt` 给 agent 一张地图就够，不做第二套发布管线。
- **不引框架、不加分析脚本、不做客户端 JS** —— 16 个页面构建一次、字节稳定、无运行时。
- **不自动发布** —— 本仓没有 CI workflow；`npm run deploy` 手动跑，且先过 `verify`。

## 加一页 / 加一个仓

- **加一个仓**：`src/data.mjs` 的 `LAYERS` 加一项 + `src/content/{zh,en}.mjs` 的 `projects` 加同名键；`check` 会自动把它纳入版本对账、文档地图与语言镜像。
- **加一个页面**：`src/render.mjs` 加模板 → `BODIES` 注册 → `scripts/build.mjs` 的 `pagesFor` 加一项 → `scripts/check.mjs` 的 `CANONICAL` 加一行（两处清单必须同步，`check` 会告诉你漏了哪边）。
