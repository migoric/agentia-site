// 中文文案（默认语言，挂在 /）。与 en.mjs 必须键集完全相同 —— scripts/check.mjs 逐键比对，
// 少一条或多一条都红。

export const zh = {
  htmlLang: 'zh-CN',
  prefix: '',
  brand: { name: 'Agentia', suffix: '生态' },
  nav: { ecosystem: '生态', start: '快速开始', docs: '文档' },
  github: 'GitHub',
  langShort: '中',
  langName: '中文',

  meta: {
    home: 'Agentia 生态 — 引擎 · 判据层 · 业务宿主',
    ecosystem: '生态',
    start: '快速开始',
    docs: '文档',
    notFound: '404',
  },

  kickers: {
    arch: '架构',
    layers: '三个仓',
    invariants: '不变量',
    quick: '路径',
    boundary: '边界',
    choose: '选型',
    state: '发布',
    docs: '文档',
  },

  labels: {
    version: '版本',
    node: 'Node',
    published: '已发布',
    private: '未发布',
    install: '安装',
    acquire: '取用',
    docs: '文档入口',
    points: '能力面',
    notDo: '不做什么',
    repo: '仓库',
    npm: 'npm',
    site: '官网',
    next: '下一步',
    enter: '进入',
    backHome: '回首页',
    home: '首页',
    toc: '本页目录',
    source: '在 GitHub 查看原文',
    chinese: '中文',
  },

  home: {
    kicker: '三个仓 · 一套 agent 工程',
    title: ['把 agent 从「能跑」', '做成「能上线」'],
    lede: '引擎负责跑，判据层负责证明它变好了，业务宿主负责接协议、上生产。三块各自发布、依赖单向 —— 后两块都只依赖引擎，彼此不依赖。',
    primaryCta: '快速开始',
    secondaryCta: '看三个仓',
    archHeading: '依赖只有一个方向',
    archLede:
      '判据层与业务宿主都依赖引擎，引擎不依赖任何一块。所以引擎升级不需要另两块跟进，另两块升级也不需要对方在场。',
    archArrow: '依赖',
    layersHeading: '三块各是什么',
    layersLede: '每块只有一个职责。点名字进去看能力面、安装方式与文档入口。',
    invariantsHeading: '三条不变的东西',
    invariants: [
      {
        title: '依赖单向',
        text: '后两块只依赖引擎；引擎不反向依赖任何上层，也不要求上层为它改。',
      },
      {
        title: '各自发布',
        text: '三个版本号独立演进；引擎的语义稳定承诺不与上层绑在一起。',
      },
      {
        title: '成本归谁',
        text: '平台成本记在业务宿主，可复现与审计记在判据层，引擎保持零运行时依赖。',
      },
    ],
    quickHeading: '三条路，按你现在的位置选',
    quickLede: '三条路不互斥，顺序通常是「写一个 agent → 给它加判据 → 推上生产」。',
    quick: [
      { title: '只写一个 agent', text: '从脚手架起一个能跑的服务', href: '/start/' },
      { title: '要评测与回归门', text: '加上资产锁、断言与 RSI 闭环', href: '/start/' },
      { title: '要上生产', text: '租户、协议、PG 持久化', href: '/start/' },
    ],
  },

  ecosystem: {
    kicker: '生态',
    title: '三个仓，一套工程',
    lede: '这里是三仓的边界与选型口径。每一条都指回仓内真源 —— 页面不替它们总结立场。',
    boundaryHeading: '边界',
    boundaryLede: '「是什么」按职责切，「成本记在哪」按谁承担线上的东西切。',
    boundaryHead: ['仓', '是什么', '成本记在哪'],
    boundaryRows: {
      agentia: ['引擎：run、工具、子 agent、审批、会话、trace', '零运行时依赖，语义稳定'],
      'agentia-harness': ['判据层：资产锁、评测台、RSI 闭环', '可复现、可审计、可回滚'],
      'agentia-service': [
        '业务宿主：租户、鉴权、A2A、OpenAI 兼容、意图路由',
        'PG、进程、协议兼容',
      ],
    },
    chooseHeading: '选型：你在干什么 → 用哪个',
    chooseRows: [
      ['只想跑通一次模型调用', 'agentia 的 CLI 脚手架'],
      ['要把提示词与技能沉淀成能回滚的资产', 'agentia-harness'],
      ['要断言「这次改动没让事情变坏」', 'agentia-harness 的评测台'],
      ['要对内对外提供 HTTP / A2A / OpenAI 兼容接口', 'agentia-service'],
      ['要按意图把请求派给不同 agent', 'agentia-service 的意图层'],
    ],
    stateHeading: '发布状态',
    stateLede: '版本与 Node 下限在构建时读自各仓 package.json，本页不手抄。',
    stateHead: ['仓', '版本', 'npm', 'Node'],
    privateNote: '这个仓不发 npm：取用方式是拉仓库，见它自己的 README。',
  },

  projects: {
    agentia: {
      role: '引擎',
      tagline: '声明式 agent 服务框架：装饰器 + DI 声明四类能力，主 agent 编排。',
      paragraph:
        '把「一次 run」做成可观测、可恢复、可计费的一等公民：工具、子 agent、技能、MCP 连接器都是同一套能力目录里的声明，trace / 成本 / 指标是每次 run 的默认产出。',
      points: [
        '四类能力：工具、子 agent、技能、MCP 连接器，装饰器 + DI 声明',
        '耐久 run：挂起/恢复、人工审批、跨进程接管',
        '可观测：trace、成本、指标 —— 一次 run 一棵调用树',
        '零运行时依赖：按 Node 设计，Bun / Deno 已实测可跑',
      ],
      notDo: '不做评测台、不做多租户与协议宿主 —— 那两块在另两个仓。',
      installNote: '首次创建必须带 scope —— npm 上另有别人的 agentia 包，短名会装错东西。',
    },
    'agentia-harness': {
      role: '判据层',
      tagline: '把「一个能跑的 agent」变成「一套能被评测、被改进、被回滚的 agent 工程」。',
      paragraph:
        '运行时一行没实现，只补围着运行时的工程设施：资产版本化、可断言的评测、能自我改进的闭环。前提是改动必须是文本级的 —— 只有文本改动才能被机器生成、被 diff 审阅、被逐字回滚。',
      points: [
        '资产版本化：agent、技能、用例都是 Markdown，加一把锁',
        '可断言的评测：断言只来自 trace 与最终文本，不用 LLM 当裁判',
        'RSI 闭环：归因（规则）→ 提案（模型）→ 验证（零副作用）→ 采纳（唯一写盘）',
        'L2 代码补丁：worktree 沙箱验证、审批、留痕、回滚',
      ],
      notDo: '不实现循环、工具、trace、审批、持久化 —— 那些是引擎的。',
      installNote: 'CLI 的 bin 叫 harness：装进项目时用 npx harness，全局装之后才是裸 harness。',
    },
    'agentia-service': {
      role: '业务宿主',
      tagline: '多 agent 业务宿主：租户、鉴权、A2A、OpenAI 兼容、意图路由。',
      paragraph:
        '把引擎装进一个能对外的服务：谁在调用、能调哪个 agent、请求怎么变成一次 run、失败怎么报。平台成本（DB、进程、协议兼容）明确记在这一层，不往上甩给引擎。',
      points: [
        '协议面：A2A（意图入口 + 直连）、OpenAI 兼容、引擎原生端点',
        '多租户：租户 / 鉴权 / 任务对象级授权 / 可信审批人',
        '意图路由：服务自己按意图把请求派给不同 agent',
        'PG 持久化：任务、会话、意图绑定的表由服务自建',
      ],
      notDo: '不实现引擎语义（循环、工具、trace）—— 它跑在引擎之上。',
      installNote:
        'private: true，不发 npm —— 取用方式是拉仓库 + 起 compose；store 必须是 PG（memory 只用于本地跑通）。',
    },
  },

  start: {
    kicker: '快速开始',
    title: '三条路，从最短的那条开始',
    lede: '三条路不互斥：先跑通一个 agent，再给它加判据，最后才轮到协议与多租户。每条路下面都指向该读的那一页。',
    note: '命令里的 ... 是占位符，不是可复制的值。',
    tracks: [
      {
        id: 'a',
        title: '只写一个 agent',
        for: '你现在只想看到模型 + 工具跑通',
        steps: [
          { text: '起一个最小工程', cmd: 'npx @migor/cli create my-app' },
          { text: '填 key（也可以是兼容端点）', cmd: '$EDITOR .env   # ANTHROPIC_API_KEY=...' },
          {
            text: '装依赖并跑一次',
            cmd: 'cd my-app && npm install && npm run dev -- "你的问题"',
          },
        ],
        next: [
          {
            label: '使用说明',
            href: 'https://github.com/migoric/agentia/blob/main/docs/usage-guide.md',
          },
          { label: '官网 playground', href: 'https://agentia-web.pages.dev/playground' },
        ],
      },
      {
        id: 'b',
        title: '给它加上判据',
        for: '你要回答「它变好了吗、能回滚吗」',
        steps: [
          { text: '生成一个带资产锁的工程', cmd: 'npx @migor/agentia-harness init my-agent' },
          { text: '跑评测集，有失败就退出码 1', cmd: 'npx harness eval --save .workspace/base.json' },
          { text: '先看它想改什么，不落盘', cmd: 'npx harness rsi --dry-run' },
        ],
        next: [
          {
            label: '评测',
            href: 'https://github.com/migoric/agentia-harness/blob/main/docs/evals.md',
          },
          { label: 'RSI', href: 'https://github.com/migoric/agentia-harness/blob/main/docs/rsi.md' },
        ],
      },
      {
        id: 'c',
        title: '推上生产',
        for: '你要接协议、接多租户、跑在容器里',
        steps: [
          {
            text: '起 PG + 服务（单机 compose）',
            cmd: 'POSTGRES_PASSWORD=... AGENTIA_API_KEY=... ANTHROPIC_API_KEY=... \\\n  docker compose -f deploy/docker-compose.yml up -d --build',
          },
          { text: '看它是否活着、是否能接单', cmd: 'curl -s localhost:8080/healthz' },
          {
            text: '发一条 A2A，让服务自己决定派给谁',
            cmd: 'curl -s localhost:8080/a2a -H \'content-type: application/json\' \\\n  -d \'{"jsonrpc":"2.0","id":"1","method":"message/send","params":{"message":{"role":"user","parts":[{"kind":"text","text":"帮我退款 INV-1001"}],"messageId":"m-1","contextId":"c-1"}}}\'',
          },
        ],
        next: [
          {
            label: 'A2A 协议',
            href: 'https://github.com/migoric/agentia-service/blob/main/docs/a2a.md',
          },
          {
            label: '部署',
            href: 'https://github.com/migoric/agentia-service/blob/main/deploy/README.md',
          },
        ],
      },
    ],
  },

  docs: {
    kicker: '文档',
    title: '文档地图',
    lede: '每个仓的文档只有一份，在它自己仓里。这里按仓列出，点开是站内渲染的正文 —— 构建时从各仓 Markdown 现读，标题与目录现算，不手抄。',
    note: '正文在构建时从各仓 Markdown 渲染，标题与目录都是现算的；每页另带一个「在 GitHub 查看原文」的出口。',
    docCountLabel: (n) => `${n} 篇`,
  },

  notFound: {
    title: '这一页不存在',
    lede: '链接可能过期，或者这个页面还没建。',
  },

  footer: {
    about: '这个站只做路由：正文在三个仓里，版本在构建时读自各仓 package.json。',
    pagesLabel: '页面',
    reposLabel: '仓库',
    buildLabel: '本仓',
    buildNote: '零依赖 · 无客户端 JS · 构建产物字节稳定',
    license: 'MIT',
  },
};
