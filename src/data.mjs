// 事实层：只放「从三个仓里读得到或必须与之一致」的东西 —— 目录、包名、链接、
// 安装/取用命令、文档清单、engines。
//
// 版本、是否 private、engines 一律**不写在这里**：构建时从 ../<id>/package.json 现读
// （见 scripts/build.mjs 的 readFacts），读不到就构建失败。
//
// 文案不在这里：定位句、能力要点、页面标题全在 src/content/{zh,en}.mjs，
// 两版必须键集相同（scripts/check.mjs 守）。

export const SITE = {
  origin: 'https://agentia-hub.pages.dev',
  repo: 'https://github.com/migoric/agentia-site',
  githubOrg: 'https://github.com/migoric',
};

// 依赖单向：判据层与业务宿主都依赖引擎，彼此不依赖。顺序即页面上的讲解顺序。
export const LAYERS = [
  {
    id: 'agentia',
    name: '@migor/agentia',
    repo: 'https://github.com/migoric/agentia',
    site: 'https://agentia-web.pages.dev',
    npm: 'https://www.npmjs.com/package/@migor/agentia',
    install: ['npx @migor/cli create my-app'],
    // 顺序即文档地图上的顺序：先入门，再能力面，最后运维与来由。
    // 不在清单里的 docs/plans/ 与 docs/reviews/ 是内部工程记录，不进官网。
    docs: [
      'README.md',
      'docs/usage-guide.md',
      'docs/deployment.md',
      'docs/frameworks.md',
      'docs/guards.md',
      'docs/observability.md',
      'docs/eval-gate.md',
      'docs/database.md',
      'docs/multi-replica.md',
      'docs/articles/trace-first.md',
      'docs/roadmap.md',
    ],
  },
  {
    id: 'agentia-harness',
    name: '@migor/agentia-harness',
    repo: 'https://github.com/migoric/agentia-harness',
    npm: 'https://www.npmjs.com/package/@migor/agentia-harness',
    install: ['npx @migor/agentia-harness init my-agent'],
    docs: [
      'README.md',
      'docs/cli.md',
      'docs/assets.md',
      'docs/evals.md',
      'docs/rsi.md',
      'docs/operations.md',
      'docs/invariants.md',
      'docs/storage.md',
    ],
  },
  {
    id: 'agentia-service',
    name: '@migor/agentia-service',
    repo: 'https://github.com/migoric/agentia-service',
    install: [
      'git clone git@github.com:migoric/agentia-service.git',
      'docker compose -f deploy/docker-compose.yml up -d --build',
    ],
    docs: ['README.md', 'docs/a2a.md', 'docs/decisions.md', 'deploy/README.md'],
  },
];
