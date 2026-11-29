// English copy (mounted at /en). Key set must match zh.mjs exactly — scripts/check.mjs
// compares every key path. One fact per line; if one sentence says it, stop.

export const en = {
  htmlLang: 'en',
  prefix: '/en',
  brand: { name: 'Agentia', suffix: 'ecosystem' },
  nav: { ecosystem: 'Ecosystem', start: 'Get started', docs: 'Docs' },
  github: 'GitHub',
  langShort: 'EN',
  langName: 'English',

  meta: {
    home: 'Agentia ecosystem — engine, judgment layer, business host',
    ecosystem: 'Ecosystem',
    start: 'Get started',
    docs: 'Docs',
    notFound: '404',
  },

  kickers: {
    arch: 'Architecture',
    layers: 'The three repos',
    quick: 'Paths',
    boundary: 'Boundary',
    choose: 'Choosing',
    state: 'Releases',
    docs: 'Docs',
  },

  labels: {
    version: 'Version',
    node: 'Node',
    published: 'Published',
    private: 'Not published',
    install: 'Install',
    acquire: 'Get it',
    docs: 'Docs',
    points: 'What it covers',
    notDo: 'What it leaves out',
    repo: 'Repo',
    npm: 'npm',
    site: 'Site',
    next: 'Next',
    enter: 'Open',
    backHome: 'Back home',
    home: 'Home',
    toc: 'On this page',
    source: 'View source on GitHub',
    chinese: 'Chinese',
  },

  home: {
    kicker: 'Three repos · one agent stack',
    title: ['Make an agent', 'that ships'],
    lede: 'The engine runs it. The harness proves it got better. The host adds protocols and tenancy.',
    chips: ['one-way deps', 'own releases', 'costs stay put'],
    primaryCta: 'Get started',
    secondaryCta: 'See the three repos',
    archHeading: 'One picture',
    archLede: 'Requests enter at the host, the engine does the work, evidence lands in trace; the harness only reads trace and edits assets.',
    arch: {
      caller: { role: 'Callers', items: ['apps', 'other agents', 'OpenAI SDK'] },
      host: {
        role: 'Business host',
        pkg: '@migor/agentia-service',
        items: ['tenancy · auth', 'A2A · OpenAI-compatible', 'intent routing'],
      },
      engine: {
        role: 'Engine',
        pkg: '@migor/agentia',
        items: ['run loop · four kinds', 'suspend / approvals / resume', 'storage: memory / file / Redis / PG', 'trace · cost · metrics'],
      },
      externals: {
        role: 'External',
        items: ['model APIs', 'MCP servers', 'PG · Redis · SQLite', 'OTel / metrics sinks'],
      },
      harness: {
        role: 'Judgment layer',
        pkg: '@migor/agentia-harness',
        items: ['assets: Markdown + lock', 'evals: assertions, no LLM judge', 'RSI: attribute → propose → verify → accept'],
      },
      sideNote: 'side rail · reads trace',
      linkCall: 'HTTP · A2A',
      linkRun: 'calls run',
      linkIo: 'calls / persists',
      caption: 'One-way dependencies: both upper layers depend only on the engine, never on each other.',
    },
    layersHeading: 'Three pieces',
    layersLede: 'One job each. Open a name for details.',
    quickHeading: 'Start where you are',
    quickLede: 'The usual order: build one → prove it → ship it.',
    quick: [
      { title: 'Build one agent', text: 'Scaffold something that runs', href: '/en/start/' },
      { title: 'Prove it got better', text: 'Asset lock, evals, RSI loop', href: '/en/start/' },
      { title: 'Ship it', text: 'Tenancy, protocols, PG', href: '/en/start/' },
    ],
  },

  ecosystem: {
    kicker: 'Ecosystem',
    title: 'Three repos, one project',
    lede: 'Boundaries and choices, one line each.',
    boundaryHeading: 'Who does what, and who pays',
    boundaryLede: '',
    boundaryHead: ['Repo', 'What it does', 'Who pays the cost'],
    boundaryRows: {
      agentia: ['Runs: loop, tools, approvals, trace', 'Zero runtime deps'],
      'agentia-harness': ['Proves: asset lock, evals, RSI', 'Reproducible, rollback-able'],
      'agentia-service': ['Ships: tenancy, auth, A2A, OpenAI', 'PG, processes, protocols'],
    },
    chooseHeading: 'What you are doing → which one',
    chooseHead: ['You are doing', 'Use'],
    chooseRows: [
      ['Getting one model call to work', 'the agentia CLI'],
      ['Making prompts and skills rollback-able', 'agentia-harness'],
      ['Asserting a change did not make things worse', 'agentia-harness eval'],
      ['Serving HTTP / A2A / OpenAI-compatible endpoints', 'agentia-service'],
      ['Routing by intent to different agents', 'agentia-service'],
    ],
    stateHeading: 'Release status',
    stateLede: '',
    stateHead: ['Repo', 'Version', 'npm', 'Node'],
    privateNote: 'agentia-service is not on npm: clone it and start compose.',
  },

  projects: {
    agentia: {
      role: 'Engine',
      tagline: 'Declarative agent-service framework: four capability kinds declared with decorators + DI.',
      paragraph: 'One run is one observable, resumable, billable execution.',
      points: [
        'Four capability kinds: tools, sub-agents, skills, MCP',
        'Durable runs: suspend, approvals, cross-process takeover',
        'Trace, cost, metrics — one tree per run',
        'Zero runtime dependencies',
      ],
      notDo: 'No evals, no tenancy — those live in the two layers above.',
      installNote: 'The scope is required on first create: another agentia package exists on npm.',
    },
    'agentia-harness': {
      role: 'Judgment layer',
      tagline: 'Turns “an agent that runs” into an agent project that can be evaluated, improved and rolled back.',
      paragraph: 'No runtime code — only the engineering around it.',
      points: [
        'Assets are Markdown, behind a lock',
        'Assertions come from trace and final text only, never an LLM judge',
        'RSI: attribute → propose → verify → accept',
        'L2 code patches: sandbox, approval, rollback',
      ],
      notDo: 'No loop, tools, trace or persistence — those belong to the engine.',
      installNote: 'The CLI bin is harness: inside a project use npx harness.',
    },
    'agentia-service': {
      role: 'Business host',
      tagline: 'Multi-agent business host: tenancy, auth, A2A, OpenAI-compatible endpoints, intent routing.',
      paragraph: 'Puts the engine inside a service that can face the outside.',
      points: [
        'A2A, OpenAI-compatible, native engine endpoints',
        'Tenants, auth, per-task authorization, trusted approvers',
        'Intent routing: the service picks the agent',
        'PG persistence: tasks, sessions, intent bindings',
      ],
      notDo: 'No engine semantics — it runs on top of the engine.',
      installNote: 'private, not published to npm — clone it and start compose; the store must be PG.',
    },
  },

  start: {
    kicker: 'Get started',
    title: 'Three paths, start with the shortest',
    lede: 'Get one running, prove it, then ship it. The paths are not exclusive.',
    note: 'The ... in commands are placeholders.',
    tracks: [
      {
        id: 'a',
        title: 'Build one agent',
        for: 'See the model + a tool work',
        steps: [
          { text: 'Scaffold a project', cmd: 'npx @migor/cli create my-app' },
          { text: 'Add the key', cmd: '$EDITOR .env   # ANTHROPIC_API_KEY=...' },
          { text: 'Run it once', cmd: 'cd my-app && npm install && npm run dev -- "your question"' },
        ],
        next: [
          {
            label: 'Usage guide',
            href: 'https://github.com/migoric/agentia/blob/main/docs/usage-guide.md',
          },
          { label: 'Playground', href: 'https://agentia-web.pages.dev/playground' },
        ],
      },
      {
        id: 'b',
        title: 'Prove it got better',
        for: 'Answer “did it improve, and can I roll back?”',
        steps: [
          { text: 'Generate a project with an asset lock', cmd: 'npx @migor/agentia-harness init my-agent' },
          { text: 'Run evals; failures exit 1', cmd: 'npx harness eval --save .workspace/base.json' },
          { text: 'See what it wants to change', cmd: 'npx harness rsi --dry-run' },
        ],
        next: [
          {
            label: 'Evals',
            href: 'https://github.com/migoric/agentia-harness/blob/main/docs/evals.md',
          },
          { label: 'RSI', href: 'https://github.com/migoric/agentia-harness/blob/main/docs/rsi.md' },
        ],
      },
      {
        id: 'c',
        title: 'Ship it',
        for: 'Protocols, tenancy, containers',
        steps: [
          {
            text: 'Start PG + the service',
            cmd: 'POSTGRES_PASSWORD=... AGENTIA_API_KEY=... ANTHROPIC_API_KEY=... \\\n  docker compose -f deploy/docker-compose.yml up -d --build',
          },
          { text: 'Check it takes work', cmd: 'curl -s localhost:8080/healthz' },
          {
            text: 'Send an A2A message',
            cmd: 'curl -s localhost:8080/a2a -H \'content-type: application/json\' \\\n  -d \'{"jsonrpc":"2.0","id":"1","method":"message/send","params":{"message":{"role":"user","parts":[{"kind":"text","text":"refund INV-1001"}],"messageId":"m-1","contextId":"c-1"}}}\'',
          },
        ],
        next: [
          {
            label: 'A2A',
            href: 'https://github.com/migoric/agentia-service/blob/main/docs/a2a.md',
          },
          {
            label: 'Deployment',
            href: 'https://github.com/migoric/agentia-service/blob/main/deploy/README.md',
          },
        ],
      },
    ],
  },

  docs: {
    kicker: 'Docs',
    title: 'Docs',
    lede: '19 pages, rendered from the repo Markdown at build time.',
    note: 'Written in Chinese; every page links to the original on GitHub.',
    docCountLabel: (n) => `${n} pages`,
  },

  notFound: {
    title: 'Page not found',
    lede: 'The link may be stale.',
  },

  footer: {
    about: 'Docs and versions are read from the three repos at build time; this site only routes.',
    pagesLabel: 'Pages',
    reposLabel: 'Repos',
    buildLabel: 'This site',
    buildNote: 'Zero deps · no JS · stable bytes',
    license: 'MIT',
  },
};
