// 总站唯一的数据源。
//
// 三块内容的「版本」不写在这里 —— 构建时从兄弟仓的 package.json 现场读
// （`../<id>/package.json`），见 scripts/build.mjs 的 readVersion()。
// 这里只写会随编辑决策变、且不该在页面上复制的东西：定位一句话、安装/取用方式、链接。
//
// 改这里的任何一条，都要能被 `npm run check` 对账到三个仓的真名与真版本。

export const SITE = {
  origin: 'https://agentia-site.pages.dev',
  title: 'Agentia 生态 — 引擎 · 判据层 · 业务宿主',
  description:
    '三个仓，一套 agent 工程：@migor/agentia 是引擎，agentia-harness 是判据层，agentia-service 是业务宿主。本页只做路由，正文在各仓真源。',
  repo: 'https://github.com/migoric/agentia-site',
};

// 依赖方向是单向的（两个上层都指向引擎），页面上按这个顺序讲：
// 引擎在最下面、被另外两块依赖；判据层与业务宿主互不依赖。
export const LAYERS = [
  {
    id: 'agentia',
    role: '引擎',
    name: '@migor/agentia',
    repo: 'https://github.com/migoric/agentia',
    zh: '用装饰器 + DI 声明四类能力，主 agent 编排；每次 run 都留下结构化结果与可观测调用树。',
    en: 'A declarative framework for building production agent services in TypeScript.',
    install: ['npx @migor/cli create my-app'],
    note: '首次创建必须带 scope —— npm 上另有别人的 agentia 包，短名会装错东西。',
    visibility: 'published',
    links: [
      { label: '官网', href: 'https://agentia-web.pages.dev' },
      { label: '文档', href: 'https://agentia-web.pages.dev/docs' },
      { label: 'npm', href: 'https://www.npmjs.com/package/@migor/agentia' },
      { label: 'GitHub', href: 'https://github.com/migoric/agentia' },
    ],
  },
  {
    id: 'agentia-harness',
    role: '判据层',
    name: '@migor/agentia-harness',
    repo: 'https://github.com/migoric/agentia-harness',
    zh: '把「一个能跑的 agent」变成「一套能被评测、被改进、被回滚的 agent 工程」：资产锁、评测台、RSI 闭环。',
    en: 'Versioned assets, assertable evals and an RSI loop around the engine.',
    install: ['npx @migor/agentia-harness init my-agent'],
    note: 'CLI 的 bin 叫 harness：装进项目时用 npx harness，全局装之后才是裸 harness。',
    visibility: 'published',
    links: [
      { label: '文档', href: 'https://github.com/migoric/agentia-harness#readme' },
      { label: 'npm', href: 'https://www.npmjs.com/package/@migor/agentia-harness' },
      { label: 'GitHub', href: 'https://github.com/migoric/agentia-harness' },
    ],
  },
  {
    id: 'agentia-service',
    role: '业务宿主',
    name: '@migor/agentia-service',
    repo: 'https://github.com/migoric/agentia-service',
    zh: '多 agent 业务宿主：租户、鉴权、A2A、OpenAI 兼容、意图路由，跑在引擎之上。',
    en: 'Multi-tenant business host: A2A, OpenAI-compatible, intent routing.',
    install: [
      'git clone git@github.com:migoric/agentia-service.git',
      'docker compose -f deploy/docker-compose.yml up -d --build',
    ],
    note: 'private: true，不发 npm —— 取用方式是拉仓库 + 起 compose；store 必须是 PG（memory 只用于本地跑通）。',
    visibility: 'private',
    links: [
      { label: '仓库', href: 'https://github.com/migoric/agentia-service' },
      {
        label: '部署说明',
        href: 'https://github.com/migoric/agentia-service/blob/main/deploy/README.md',
      },
    ],
  },
];
