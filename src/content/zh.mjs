// 中文文案（默认语言，挂在 /）。与 en.mjs 必须键集完全相同 —— scripts/check.mjs 逐键比对。
// 写法约定：每处只说一件事，一句能说完就不写第二句。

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
    docs: '文档',
    points: '能力面',
    notDo: '不做什么',
    repo: '仓库',
    npm: 'npm',
    site: '官网',
    next: '下一步',
    enter: '打开',
    backHome: '回首页',
    home: '首页',
    toc: '本页目录',
    source: '在 GitHub 查看原文',
    chinese: '中文',
  },

  home: {
    kicker: '三个仓 · 一套 agent 工程',
    title: ['把 agent 做成', '能上线的服务'],
    lede: '引擎负责跑，判据层证明它变好了，业务宿主接协议上生产。',
    chips: ['依赖单向', '各自发布', '成本分层'],
    primaryCta: '快速开始',
    secondaryCta: '看三个仓',
    archHeading: '一张图看完',
    archLede: '请求从宿主进来，引擎干活，证据回 trace；判据层只读 trace，改的是资产。',
    arch: {
      caller: { role: '调用方', items: ['应用', '其他 agent', 'OpenAI SDK'] },
      host: {
        role: '业务宿主',
        pkg: '@migor/agentia-service',
        items: ['租户 · 鉴权', 'A2A · OpenAI 兼容', '意图路由'],
      },
      engine: {
        role: '引擎',
        pkg: '@migor/agentia',
        items: ['run 循环 · 四类能力', '挂起 / 审批 / 恢复', '存储：memory / file / Redis / PG', 'trace · 成本 · 指标'],
      },
      externals: {
        role: '外部',
        items: ['模型 API', 'MCP 服务', 'PG · Redis · SQLite', 'OTel / 指标出口'],
      },
      harness: {
        role: '判据层',
        pkg: '@migor/agentia-harness',
        items: ['资产：Markdown + 锁', '评测：断言，不用 LLM 裁判', 'RSI：归因 → 提案 → 验证 → 采纳'],
      },
      sideNote: '旁挂 · 只读 trace',
      linkCall: 'HTTP · A2A',
      linkRun: '调 run',
      linkIo: '调用 / 落库',
      caption: '依赖单向：后两块都只依赖引擎，彼此不依赖。',
    },
    layersHeading: '三块各是什么',
    layersLede: '各管一段。点名字进去看细节。',
    quickHeading: '从你能跑通的那一步开始',
    quickLede: '顺序通常就是：写一个 agent → 证明它变好了 → 上生产。',
    quick: [
      { title: '写一个 agent', text: '脚手架起一个能跑的服务', href: '/start/' },
      { title: '证明它变好了', text: '资产锁、评测、RSI 闭环', href: '/start/' },
      { title: '上生产', text: '租户、协议、PG 持久化', href: '/start/' },
    ],
  },

  ecosystem: {
    kicker: '生态',
    title: '三个仓，一套工程',
    lede: '边界与选型，一句话一条。',
    boundaryHeading: '谁干什么，成本记在哪',
    boundaryLede: '',
    boundaryHead: ['仓', '做什么', '成本记在哪'],
    boundaryRows: {
      agentia: ['跑：循环、工具、审批、trace', '零运行时依赖'],
      'agentia-harness': ['证明：资产锁、评测、RSI', '可复现、可回滚'],
      'agentia-service': ['上线：租户、鉴权、A2A、OpenAI 兼容', 'PG、进程、协议'],
    },
    chooseHeading: '你在做什么 → 用哪个',
    chooseHead: ['你在做什么', '用哪个'],
    chooseRows: [
      ['跑通一次模型调用', 'agentia CLI'],
      ['让 prompt 与技能可回滚', 'agentia-harness'],
      ['断言这次改动没变坏', 'agentia-harness eval'],
      ['对外提供 HTTP / A2A / OpenAI 接口', 'agentia-service'],
      ['按意图分派给不同 agent', 'agentia-service'],
    ],
    stateHeading: '发布状态',
    stateLede: '',
    stateHead: ['仓', '版本', 'npm', 'Node'],
    privateNote: 'agentia-service 不发 npm：拉仓库，起 compose。',
  },

  projects: {
    agentia: {
      role: '引擎',
      tagline: '声明式 agent 服务框架：装饰器 + DI 四类能力，主 agent 编排。',
      paragraph: '一次 run 就是一次可观测、可恢复、可计费的执行。',
      points: [
        '四类能力：工具、子 agent、技能、MCP',
        '耐久 run：挂起、审批、跨进程接管',
        'trace、成本、指标，一次 run 一棵树',
        '零运行时依赖',
      ],
      notDo: '不做评测、不做多租户 —— 在上层两个仓。',
      installNote: '首次创建必须带 scope：npm 上另有别人的 agentia 包。',
    },
    'agentia-harness': {
      role: '判据层',
      tagline: '把「能跑的 agent」变成「能被评测、被改进、被回滚」的工程。',
      paragraph: '运行时一行没实现，只补围着运行时的工程设施。',
      points: [
        '资产是 Markdown，带一把锁',
        '断言只来自 trace 与最终文本，不用 LLM 当裁判',
        'RSI：归因 → 提案 → 验证 → 采纳',
        'L2 代码补丁：沙箱、审批、回滚',
      ],
      notDo: '不做循环、工具、trace、持久化 —— 那些是引擎的。',
      installNote: 'CLI 的 bin 叫 harness：项目内用 npx harness。',
    },
    'agentia-service': {
      role: '业务宿主',
      tagline: '多 agent 业务宿主：租户、鉴权、A2A、OpenAI 兼容、意图路由。',
      paragraph: '把引擎装进一个能对外的服务。',
      points: [
        'A2A、OpenAI 兼容、引擎原生端点',
        '租户、鉴权、任务级授权、可信审批人',
        '意图路由：服务自己选 agent',
        'PG 持久化：任务、会话、意图绑定',
      ],
      notDo: '不做引擎语义 —— 它跑在引擎之上。',
      installNote: 'private，不发 npm：拉仓库起 compose；store 必须是 PG。',
    },
  },

  start: {
    kicker: '快速开始',
    title: '三条路，从最短的开始',
    lede: '先跑通，再加判据，最后上生产。三条路不互斥。',
    note: '命令里的 ... 是占位符。',
    tracks: [
      {
        id: 'a',
        title: '写一个 agent',
        for: '看到模型 + 工具跑通',
        steps: [
          { text: '起一个工程', cmd: 'npx @migor/cli create my-app' },
          { text: '填 key', cmd: '$EDITOR .env   # ANTHROPIC_API_KEY=...' },
          { text: '跑一次', cmd: 'cd my-app && npm install && npm run dev -- "你的问题"' },
        ],
        next: [
          {
            label: '使用说明',
            href: 'https://github.com/migoric/agentia/blob/main/docs/usage-guide.md',
          },
          { label: 'playground', href: 'https://agentia-web.pages.dev/playground' },
        ],
      },
      {
        id: 'b',
        title: '证明它变好了',
        for: '回答「它变好了吗、能回滚吗」',
        steps: [
          { text: '生成带资产锁的工程', cmd: 'npx @migor/agentia-harness init my-agent' },
          { text: '跑评测，失败退出码 1', cmd: 'npx harness eval --save .workspace/base.json' },
          { text: '先看它想改什么', cmd: 'npx harness rsi --dry-run' },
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
        title: '上生产',
        for: '接协议、接多租户、跑在容器里',
        steps: [
          {
            text: '起 PG + 服务',
            cmd: 'POSTGRES_PASSWORD=... AGENTIA_API_KEY=... ANTHROPIC_API_KEY=... \\\n  docker compose -f deploy/docker-compose.yml up -d --build',
          },
          { text: '确认能接单', cmd: 'curl -s localhost:8080/healthz' },
          {
            text: '发一条 A2A',
            cmd: 'curl -s localhost:8080/a2a -H \'content-type: application/json\' \\\n  -d \'{"jsonrpc":"2.0","id":"1","method":"message/send","params":{"message":{"role":"user","parts":[{"kind":"text","text":"帮我退款 INV-1001"}],"messageId":"m-1","contextId":"c-1"}}}\'',
          },
        ],
        next: [
          {
            label: 'A2A',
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
    title: '文档',
    lede: '19 篇，构建时从各仓 Markdown 渲染。',
    note: '正文为中文；每页都能跳 GitHub 原文。',
    docCountLabel: (n) => `${n} 篇`,
  },

  notFound: {
    title: '这一页不存在',
    lede: '链接可能过期了。',
  },

  footer: {
    about: '文档与版本在构建时从三个仓现读；本站只做路由。',
    pagesLabel: '页面',
    reposLabel: '仓库',
    buildLabel: '本仓',
    buildNote: '零依赖 · 无 JS · 字节稳定',
    license: 'MIT',
  },
};
