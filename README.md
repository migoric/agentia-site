# agentia-site

三个仓，一套 agent 工程。**这一页只做路由** —— 每块一句话定位、当前版本、安装/取用方式、指向真源的链接；正文永远在三个仓里，本仓不存第二份。

| 仓 | 在这一页上的角色 |
|---|---|
| [`agentia`](../agentia) | 引擎（`@migor/agentia`，npm 已发布，有自己的官网） |
| [`agentia-harness`](../agentia-harness) | 判据层（`@migor/agentia-harness`，npm 已发布） |
| [`agentia-service`](../agentia-service) | 业务宿主（`@migor/agentia-service`，`private`，不发 npm） |

## 为什么单独一个仓

`agentia` 的官网只讲 `agentia`：它的 `README`、官网 `src/`、`nav`、`llms.txt` 对另两个仓**零提及**，从 `agentia-web.pages.dev` 进站的人不知道还有评测台和业务宿主。而三仓关系唯一成文的地方，是 `agentia-service` 的 `README`（三者里最不公开的那个）。

所以这一层需要独立存在，但它**不该长成第二个内容站**：`agentia` 仓有一整套守卫在防「同一事实两份」（`llms-full.txt` 与 `docs/usage-guide.md` 逐字节相等、`/api` 页对导出面反向全覆盖、每页 `.md` 变体与 sitemap 互为真值）。总站一旦搬正文，必然漂移。**路由页不是妥协，是唯一能长期不腐烂的形态。**

## 三条硬约束

1. **版本不写死** —— 构建时读兄弟仓的 `package.json`（`../<id>/package.json`）。本仓必须与三个仓同级；读不到就构建失败，绝不退化成 `unknown`。
2. **标注必须与事实对得上** —— `src/data.mjs` 里的包名、`visibility` 必须与各仓 `package.json` 的 `name` / `private` 一致，构建期核对，对不上直接报错。写「未发布」却真能 `npm i`，是这类页面最贵的错。
3. **改了不重建会红** —— `npm run check` 独立重算一遍版本再对账，各仓 bump 之后页面停在旧版本，会在这一步失败而不是在浏览器里悄悄显示。

## 命令

```bash
npm run build     # 生成 dist/（纯静态，无框架、无客户端 JS、零依赖）
npm run check     # 对账成产物：版本 / 私包可安装性 / 链接形态 / sitemap·robots·llms 互指
npm run verify    # build + check（部署前必过）
npm run preview   # node:http 起 dist/，默认 127.0.0.1:4321
npm run deploy    # verify + wrangler pages deploy（Cloudflare Pages 项目 agentia-site）
```

`check` 的六类判据 —— 版本与包名对账、私包不得被写成 `npm i`/`npx`/npmjs 链接、链接必须是 `https://` 或站内绝对路径、无 `undefined`/`NaN`/`TODO` 漏到页面、sitemap 只有一条 loc、robots/llms 互相指对侧 —— 每条都配一条「防真空」下限（比如链接数 < 12 直接失败），避免解析器退化成 0 命中还全绿。

## 结构

```
src/data.mjs      # 唯一数据源：三块的定位、安装/取用、链接（版本不在这里）
src/template.mjs  # 单页模板，所有插值都转义
src/styles.css    # 设计 token 与 agentia 官网同源；字体只用系统栈，不引 webfont CDN
scripts/build.mjs # 读兄弟仓版本 → 渲染 → 写 dist（index / favicon / llms / sitemap / robots）
scripts/check.mjs # 对账（独立实现，不复用 build 的函数）
scripts/serve.mjs # 零依赖静态预览
```

## 部署

```bash
npm run deploy
```

与 `agentia` 官网用同一个 Cloudflare Pages 账号、同一个 wrangler 版本（`4.131.0`，两边刻意钉死同一条部署链）。首次需要先建项目：

```bash
npx wrangler pages project create agentia-site
```

部署后访问 `https://agentia-site.pages.dev`。若换域名，改 `src/data.mjs` 的 `SITE.origin` 一处即可（`sitemap` / `robots` / `canonical` 都从它派生）。

## 刻意不做

- **不复制三个仓的正文** —— 本页只给「是什么 / 版本 / 怎么装 / 去哪」，任何一段正文写第二遍就会漂移。
- **不做双语** —— 三块定位各带一行英文副标题；真正的英文面在各仓（`agentia` 有 `README.en.md` 与 `/en`）。
- **不引框架、不加分析脚本、不做客户端 JS** —— 一页路由，构建一次、字节稳定、无运行时。
- **不自动发布** —— 本仓没有 CI workflow；`npm run deploy` 手动跑，且先过 `verify`。

## 加第四个仓

在 `src/data.mjs` 的 `LAYERS` 里加一项，并把新仓目录放到同一级（构建会读它的 `package.json`）。`check` 会自动把它纳入版本对账与链接计数，无需改脚本。
