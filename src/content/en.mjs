// English copy (mounted at /en). Key set must match zh.mjs exactly — scripts/check.mjs
// compares every key path, and a missing or extra one fails the build.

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
    invariants: 'Invariants',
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
    backHome: 'Back to home',
    home: 'Home',
    toc: 'On this page',
    source: 'View source on GitHub',
    chinese: 'Chinese',
  },

  home: {
    kicker: 'Three repos · one agent stack',
    title: ['Take an agent from “it runs”', 'to “it ships”'],
    lede: 'The engine runs it, the harness proves it got better, the business host speaks protocol and puts it in production. Each ships on its own, and dependencies flow one way — both upper layers depend only on the engine, never on each other.',
    primaryCta: 'Get started',
    secondaryCta: 'See the three repos',
    archHeading: 'Dependencies flow one way',
    archLede:
      'The harness and the business host both depend on the engine; the engine depends on neither. Upgrading the engine needs no follow-up from the other two, and upgrading either upper layer does not require the other to be present.',
    archArrow: 'depends on',
    layersHeading: 'What each one is',
    layersLede: 'One job per repo. Open a name to see its surface, how to install it and where its docs live.',
    invariantsHeading: 'Three things that do not move',
    invariants: [
      {
        title: 'One-way dependencies',
        text: 'Both upper layers depend only on the engine; the engine never depends back on them.',
      },
      {
        title: 'Independent releases',
        text: 'Three separate versions; the engine’s stability promise is not coupled to the layers above.',
      },
      {
        title: 'Who pays the cost',
        text: 'Platform cost sits in the business host, reproducibility and audit sit in the harness, and the engine stays at zero runtime dependencies.',
      },
    ],
    quickHeading: 'Three paths, pick by where you are',
    quickLede: 'The paths are not exclusive; the usual order is “build an agent → give it a judge → ship it”.',
    quick: [
      { title: 'Just build an agent', text: 'Scaffold something that runs', href: '/en/start/' },
      { title: 'Add evals and a gate', text: 'Asset lock, assertions, RSI loop', href: '/en/start/' },
      { title: 'Ship it', text: 'Tenancy, protocols, PG persistence', href: '/en/start/' },
    ],
  },

  ecosystem: {
    kicker: 'Ecosystem',
    title: 'Three repos, one project',
    lede: 'The boundary and selection rules for the three repos. Every line points back to the source in its own repo — this page does not summarise positions on their behalf.',
    boundaryHeading: 'Boundary',
    boundaryLede: '“What it is” splits by responsibility; “who pays the cost” splits by who runs the thing in production.',
    boundaryHead: ['Repo', 'What it is', 'Who pays the cost'],
    boundaryRows: {
      agentia: ['Engine: run, tools, sub-agents, approvals, sessions, trace', 'Zero runtime dependencies, stable semantics'],
      'agentia-harness': ['Judgment layer: asset lock, eval bench, RSI loop', 'Reproducible, auditable, rollback-able'],
      'agentia-service': [
        'Business host: tenancy, auth, A2A, OpenAI-compatible, intent routing',
        'PG, processes, protocol compatibility',
      ],
    },
    chooseHeading: 'Choosing: what you are doing → which repo',
    chooseRows: [
      ['You just want one model call to work', 'the agentia CLI scaffold'],
      ['You want prompts and skills to become rollback-able assets', 'agentia-harness'],
      ['You need to assert “this change did not make things worse”', 'the agentia-harness eval bench'],
      ['You need HTTP / A2A / OpenAI-compatible endpoints', 'agentia-service'],
      ['You need to route requests to different agents by intent', 'the agentia-service intent layer'],
    ],
    stateHeading: 'Release status',
    stateLede: 'Versions and Node floors are read from each package.json at build time; nothing here is copied by hand.',
    stateHead: ['Repo', 'Version', 'npm', 'Node'],
    privateNote: 'This repo is not on npm: get it by cloning it, see its README.',
  },

  projects: {
    agentia: {
      role: 'Engine',
      tagline: 'Declarative agent-service framework: four capability kinds declared with decorators + DI, orchestrated by a main agent.',
      paragraph:
        'Makes a single run a first-class, observable, resumable and billable thing: tools, sub-agents, skills and MCP connectors are all declarations in one capability catalogue, and trace / cost / metrics are the default output of every run.',
      points: [
        'Four capability kinds: tools, sub-agents, skills, MCP connectors — declared with decorators + DI',
        'Durable runs: suspend/resume, human approvals, cross-process takeover',
        'Observability: trace, cost, metrics — one call tree per run',
        'Zero runtime dependencies: designed for Node, measured to run on Bun / Deno',
      ],
      notDo: 'No eval bench, no multi-tenancy, no protocol host — those live in the other two repos.',
      installNote:
        'The scope is required on first create — there is another agentia package on npm, and the short name installs the wrong thing.',
    },
    'agentia-harness': {
      role: 'Judgment layer',
      tagline: 'Turns “an agent that runs” into “an agent project that can be evaluated, improved and rolled back”.',
      paragraph:
        'It implements no runtime code — only the engineering around it: versioned assets, assertable evals and a self-improving loop. The premise is that changes must be textual: only textual changes can be generated by a machine, reviewed as a diff, and rolled back character by character.',
      points: [
        'Versioned assets: agents, skills and cases are Markdown behind a lock',
        'Assertable evals: assertions come from trace and final text only, never from an LLM judge',
        'RSI loop: attribution (rules) → proposal (model) → verification (no side effects) → accept (the only writer)',
        'L2 code patches: worktree sandbox verification, approval, audit trail, rollback',
      ],
      notDo: 'No loop, tools, trace, approvals or persistence — those belong to the engine.',
      installNote:
        'The CLI bin is named harness: inside a project use npx harness, install globally for a bare harness.',
    },
    'agentia-service': {
      role: 'Business host',
      tagline: 'Multi-agent business host: tenancy, auth, A2A, OpenAI-compatible endpoints, intent routing.',
      paragraph:
        'Puts the engine inside a service that can face the outside: who is calling, which agent they may reach, how a request becomes a run, and how failures are reported. Platform cost (DB, processes, protocol compatibility) is booked here, not pushed down into the engine.',
      points: [
        'Protocols: A2A (intent entry + direct), OpenAI-compatible, native engine endpoints',
        'Tenancy: tenants, auth, per-task authorization, trusted approval actors',
        'Intent routing: the service dispatches to different agents by intent',
        'PG persistence: tables for tasks, sessions and intent bindings, created by the service',
      ],
      notDo: 'No engine semantics (loop, tools, trace) — it runs on top of the engine.',
      installNote:
        'private: true, not published to npm — clone the repo and start compose; the store must be PG (memory is for local runs only).',
    },
  },

  start: {
    kicker: 'Get started',
    title: 'Three paths, start with the shortest',
    lede: 'The paths are not exclusive: get one agent running, give it a judge, then take on protocols and tenancy. Each path links to the page you should read next.',
    note: 'The ... in commands are placeholders, not copy-pasteable values.',
    tracks: [
      {
        id: 'a',
        title: 'Just build an agent',
        for: 'You only want to see the model + a tool work',
        steps: [
          { text: 'Scaffold a minimal project', cmd: 'npx @migor/cli create my-app' },
          { text: 'Add the key (or a compatible endpoint)', cmd: '$EDITOR .env   # ANTHROPIC_API_KEY=...' },
          {
            text: 'Install and run it once',
            cmd: 'cd my-app && npm install && npm run dev -- "your question"',
          },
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
        title: 'Give it a judge',
        for: 'You need to answer “did it get better, and can I roll back?”',
        steps: [
          { text: 'Generate a project with an asset lock', cmd: 'npx @migor/agentia-harness init my-agent' },
          { text: 'Run the eval set; failures exit 1', cmd: 'npx harness eval --save .workspace/base.json' },
          { text: 'See what it wants to change, write nothing', cmd: 'npx harness rsi --dry-run' },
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
        for: 'You need protocols, tenancy and containers',
        steps: [
          {
            text: 'Start PG + the service (single-host compose)',
            cmd: 'POSTGRES_PASSWORD=... AGENTIA_API_KEY=... ANTHROPIC_API_KEY=... \\\n  docker compose -f deploy/docker-compose.yml up -d --build',
          },
          { text: 'Check that it is alive and ready for work', cmd: 'curl -s localhost:8080/healthz' },
          {
            text: 'Send an A2A message and let the service choose the agent',
            cmd: 'curl -s localhost:8080/a2a -H \'content-type: application/json\' \\\n  -d \'{"jsonrpc":"2.0","id":"1","method":"message/send","params":{"message":{"role":"user","parts":[{"kind":"text","text":"refund INV-1001"}],"messageId":"m-1","contextId":"c-1"}}}\'',
          },
        ],
        next: [
          {
            label: 'A2A protocol',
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
    title: 'Doc map',
    lede: 'Each repo keeps exactly one copy of its docs. This page lists them by repo, and every link opens the page rendered on this site — read from the repo Markdown at build time, with titles and tables of contents computed, never copied.',
    note: 'Every page is rendered from the repos’ Markdown at build time — titles and tables of contents are computed, never copied. The docs themselves are written in Chinese; each page links to the original on GitHub.',
    docCountLabel: (n) => `${n} files`,
  },

  notFound: {
    title: 'This page does not exist',
    lede: 'The link may be stale, or the page has not been built yet.',
  },

  footer: {
    about: 'This site only routes: the content lives in the three repos, versions are read from each package.json at build time.',
    pagesLabel: 'Pages',
    reposLabel: 'Repos',
    buildLabel: 'This site',
    buildNote: 'Zero dependencies · no client JS · byte-stable builds',
    license: 'MIT',
  },
};
