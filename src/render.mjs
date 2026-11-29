// 页面渲染：布局 + 六类页面模板（home / ecosystem / project / start / docs / 404）。
// 所有插值都过 esc()。本文件只产出 HTML 字符串，不碰文件系统 —— 读写全在 build.mjs。

const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const pagePath = (prefix, key) => `${prefix}/${key ? `${key}/` : ''}`;

const isExternal = (href) => /^https?:\/\//.test(href);

const anchor = (href, label, cls = '') => {
  const classAttr = cls ? ` class="${cls}"` : '';
  const rel = isExternal(href) ? ' rel="noopener"' : '';
  return `<a${classAttr} href="${esc(href)}"${rel}>${esc(label)}</a>`;
};

const badge = (content, isPrivate) =>
  `<span class="badge${isPrivate ? ' badge-private' : ''}">${esc(content)}</span>`;

const codeBlock = (lines) => `<pre><code>${esc(lines.join('\n'))}</code></pre>`;

const sectionHead = (kicker, heading, lede) => `      <div class="section-head">
        ${kicker ? `<p class="kicker">${esc(kicker)}</p>` : ''}
        <h2>${esc(heading)}</h2>
        ${lede ? `<p class="lede">${esc(lede)}</p>` : ''}
      </div>`;

function layout({ t, css, pageId, navKey, langHref, hideLangSwitch, title, description, body, canonical, alternates, build, layers }) {
  const nav = [
    { id: '', label: t.labels.home, href: pagePath(t.prefix, '') },
    { id: 'ecosystem', label: t.nav.ecosystem, href: pagePath(t.prefix, 'ecosystem') },
    { id: 'start', label: t.nav.start, href: pagePath(t.prefix, 'start') },
    { id: 'docs', label: t.nav.docs, href: pagePath(t.prefix, 'docs') },
  ];

  const navHtml = nav
    .map(
      (item) =>
        `<a${item.id === navKey ? ' class="active" aria-current="page"' : ''} href="${esc(item.href)}">${esc(item.label)}</a>`,
    )
    .join('\n        ');

  return `<!doctype html>
<html lang="${esc(t.htmlLang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0a0a0b">
<link rel="canonical" href="${esc(canonical)}">
${alternates.map((alt) => `<link rel="alternate" hreflang="${esc(alt.hreflang)}" href="${esc(alt.href)}">`).join('\n')}
${pageId === '404' ? '<meta name="robots" content="noindex">\n' : ''}<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<!-- build: ${esc(build)} -->
<style>
${css}</style>
</head>
<body>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${esc(pagePath(t.prefix, ''))}">${esc(t.brand.name)}<span>${esc(t.brand.suffix)}</span></a>
      <nav class="nav" aria-label="primary">
        ${navHtml}
        <a class="nav-ext" href="https://github.com/migoric/agentia-site" rel="noopener">${esc(t.github)}<span aria-hidden="true"> ↗</span></a>
        ${hideLangSwitch ? '' : `<a class="nav-lang" href="${esc(langHref)}" hreflang="${esc(t.otherHtmlLang)}" lang="${esc(t.otherHtmlLang)}" title="${esc(t.otherLangHint)}">${esc(t.otherLangLabel)}</a>`}
      </nav>
    </div>
  </header>

  <main>
${body}
  </main>

  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <p class="footer-label">${esc(t.footer.pagesLabel)}</p>
        <p>${nav.map((item) => anchor(item.href, item.label)).join(' · ')}</p>
      </div>
      <div>
        <p class="footer-label">${esc(t.footer.reposLabel)}</p>
        <p>${layers.map((l) => anchor(l.repo, l.id)).join(' · ')}</p>
      </div>
      <div>
        <p class="footer-label">${esc(t.footer.buildLabel)}</p>
        <p>${esc(t.footer.buildNote)} · ${esc(t.footer.license)}</p>
      </div>
    </div>
    <div class="wrap footer-about">
      <p>${esc(t.footer.about)}</p>
    </div>
  </footer>
</body>
</html>
`;
}

/* ---------- 页面 ---------- */

function layerCard(layer, t) {
  const copy = t.projects[layer.id];
  const links = [
    layer.site ? { label: t.labels.site, href: layer.site } : null,
    { label: t.labels.repo, href: layer.repo },
    { label: t.labels.enter, href: pagePath(t.prefix, layer.id) },
  ].filter(Boolean);

  return `        <article class="layer-card">
          <p class="layer-role">${esc(copy.role)}</p>
          <h3><a href="${esc(pagePath(t.prefix, layer.id))}">${esc(layer.name)}</a></h3>
          <p class="layer-tagline">${esc(copy.tagline)}</p>
          <p class="layer-ver"><span class="mono">v${esc(layer.version)}</span> <span class="dim">${esc(t.labels.node)} ${esc(layer.node)}</span> ${badge(
            layer.private ? t.labels.private : t.labels.published,
            layer.private,
          )}</p>
          <p class="layer-links">${links.map((l) => anchor(l.href, l.label)).join(' · ')}</p>
        </article>`;
}

function archCard(node, cls, chips) {
  const body = chips
    ? `<p class="arch2-chips">${node.items.map((item) => `<span class="arch2-chip">${esc(item)}</span>`).join('')}</p>`
    : `<ul class="arch2-list">${node.items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
  const pkg = node.pkg ? ` <code>${esc(node.pkg)}</code>` : '';
  return `        <div class="arch2-card ${cls}">
          <p class="arch2-role">${esc(node.role)}${pkg}</p>
          ${body}
        </div>`;
}

function homePage({ t, layers }) {
  const upper = layers.filter((l) => l.id !== 'agentia');
  const engine = layers.find((l) => l.id === 'agentia');

  return `    <section class="hero wrap">
      <p class="kicker">${esc(t.home.kicker)}</p>
      <h1>${esc(t.home.title[0])}<br><em>${esc(t.home.title[1])}</em></h1>
      <p class="lede hero-lede">${esc(t.home.lede)}</p>
      <p class="chips">${t.home.chips.map((chip) => `<span class="chip">${esc(chip)}</span>`).join('')}</p>
      <p class="cta-row">
        <a class="btn btn-primary" href="${esc(pagePath(t.prefix, 'start'))}">${esc(t.home.primaryCta)}</a>
        <a class="btn btn-ghost" href="${esc(pagePath(t.prefix, 'ecosystem'))}">${esc(t.home.secondaryCta)}</a>
      </p>
    </section>

    <section class="wrap section">
${sectionHead(t.kickers.arch, t.home.archHeading, t.home.archLede)}
      <figure class="arch2">
${archCard(t.home.arch.caller, 'arch2-caller', true)}
        <p class="arch2-arrow"><span>${esc(t.home.arch.linkCall)}</span><i aria-hidden="true">↓</i></p>
${archCard(t.home.arch.host, 'arch2-host', false)}
        <p class="arch2-arrow"><span>${esc(t.home.arch.linkRun)}</span><i aria-hidden="true">↓</i></p>
${archCard(t.home.arch.engine, 'arch2-engine', false)}
        <p class="arch2-arrow"><span>${esc(t.home.arch.linkIo)}</span><i aria-hidden="true">↓</i></p>
${archCard(t.home.arch.externals, 'arch2-externals', true)}
        <aside class="arch2-side">
          <p class="arch2-note">${esc(t.home.arch.sideNote)}</p>
${archCard(t.home.arch.harness, 'arch2-harness', false)}
        </aside>
        <figcaption class="arch2-caption">${esc(t.home.arch.caption)}</figcaption>
      </figure>
    </section>

    <section class="wrap section">
${sectionHead(t.kickers.layers, t.home.layersHeading, t.home.layersLede)}
      <div class="layer-grid">
${layers.map((l) => layerCard(l, t)).join('\n')}
      </div>
    </section>

    <section class="wrap section">
${sectionHead(t.kickers.quick, t.home.quickHeading, t.home.quickLede)}
      <ul class="quick-list">
${t.home.quick
  .map(
    (item) => `        <li><a href="${esc(item.href)}"><b>${esc(item.title)}</b><span>${esc(item.text)}</span><i aria-hidden="true">→</i></a></li>`,
  )
  .join('\n')}
      </ul>
    </section>`;
}

function ecosystemPage({ t, layers }) {
  const boundaryRows = layers
    .map((l, i) => {
      const row = t.ecosystem.boundaryRows[l.id];
      return `          <tr>
            <td data-label="${esc(t.ecosystem.boundaryHead[0])}">${anchor(pagePath(t.prefix, l.id), l.id)}</td>
            <td data-label="${esc(t.ecosystem.boundaryHead[1])}">${esc(row[0])}</td>
            <td data-label="${esc(t.ecosystem.boundaryHead[2])}">${esc(row[1])}</td>
          </tr>`;
    })
    .join('\n');

  const stateRows = layers
    .map(
      (l) => `          <tr>
            <td data-label="${esc(t.ecosystem.stateHead[0])}">${anchor(pagePath(t.prefix, l.id), l.id)}</td>
            <td class="mono" data-label="${esc(t.ecosystem.stateHead[1])}">v${esc(l.version)}</td>
            <td data-label="${esc(t.ecosystem.stateHead[2])}">${l.private ? badge(t.labels.private, true) : anchor(l.npm, t.labels.npm)}</td>
            <td class="mono" data-label="${esc(t.ecosystem.stateHead[3])}">${esc(l.node)}</td>
          </tr>`,
    )
    .join('\n');

  const chooseRows = t.ecosystem.chooseRows
    .map(
      ([what, which]) => `          <tr>
            <td>${esc(what)}</td>
            <td class="mono">${esc(which)}</td>
          </tr>`,
    )
    .join('\n');

  return `    <section class="wrap page-head">
      <p class="kicker">${esc(t.ecosystem.kicker)}</p>
      <h1>${esc(t.ecosystem.title)}</h1>
      <p class="lede">${esc(t.ecosystem.lede)}</p>
    </section>

    <section class="wrap section">
${sectionHead(t.kickers.boundary, t.ecosystem.boundaryHeading, t.ecosystem.boundaryLede)}
      <div class="table-wrap">
        <table class="table">
          <thead><tr>${t.ecosystem.boundaryHead.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>
${boundaryRows}
          </tbody>
        </table>
      </div>
    </section>

    <section class="wrap section">
${sectionHead(t.kickers.choose, t.ecosystem.chooseHeading, '')}
      <div class="table-wrap">
        <table class="table">
          <thead><tr>${t.ecosystem.chooseHead.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>
${chooseRows}
          </tbody>
        </table>
      </div>
    </section>

    <section class="wrap section">
${sectionHead(t.kickers.state, t.ecosystem.stateHeading, t.ecosystem.stateLede)}
      <div class="table-wrap">
        <table class="table">
          <thead><tr>${t.ecosystem.stateHead.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>
${stateRows}
          </tbody>
        </table>
      </div>
      <p class="note">${esc(t.ecosystem.privateNote)}</p>
    </section>`;
}

function projectPage({ t, layer }) {
  const copy = t.projects[layer.id];
  const installLabel = layer.private ? t.labels.acquire : t.labels.install;

  const docs = layer.docsFiles
    .map((doc) => `            <li><a href="${esc(doc.path)}">${esc(doc.title)}</a></li>`)
    .join('\n');

  const ext = [
    layer.site ? { label: t.labels.site, href: layer.site } : null,
    layer.npm ? { label: t.labels.npm, href: layer.npm } : null,
    { label: t.labels.repo, href: layer.repo },
  ]
    .filter(Boolean)
    .map((l) => anchor(l.href, l.label))
    .join(' · ');

  return `    <section class="wrap page-head">
      <p class="kicker">${esc(copy.role)} · <code>${esc(layer.name)}</code></p>
      <h1>${esc(copy.tagline)}</h1>
      <p class="counters">
        <span><b>v${esc(layer.version)}</b>${esc(t.labels.version)}</span>
        <span><b>${esc(layer.node)}</b>${esc(t.labels.node)}</span>
        <span>${badge(layer.private ? t.labels.private : t.labels.published, layer.private)}</span>
      </p>
    </section>

    <section class="wrap section project-body">
      <div class="project-cols">
        <div>
          <p class="kicker">${esc(t.labels.points)}</p>
          <p class="project-paragraph">${esc(copy.paragraph)}</p>
          <ul class="points">
${copy.points.map((p) => `            <li>${esc(p)}</li>`).join('\n')}
          </ul>
          <div class="not-do">
            <p class="label">${esc(t.labels.notDo)}</p>
            <p>${esc(copy.notDo)}</p>
          </div>
        </div>
        <aside class="install-panel">
          <p class="label">${esc(installLabel)}</p>
${codeBlock(layer.install)}
          <p class="note">${esc(copy.installNote)}</p>
          <p class="panel-links">${ext}</p>
        </aside>
      </div>
    </section>

    <section class="wrap section">
${sectionHead('', t.labels.docs, '')}
      <ul class="doc-links">
${docs}
      </ul>
    </section>`;
}

function startPage({ t }) {
  const tracks = t.start.tracks
    .map(
      (track) => `      <section class="track" id="${esc(track.id)}">
        <div class="track-head">
          <p class="kicker">${esc(track.id.toUpperCase())}</p>
          <h2>${esc(track.title)}</h2>
          <p class="track-for">${esc(track.for)}</p>
        </div>
        <ol class="steps">
${track.steps
  .map(
    (step) => `          <li>
            <p>${esc(step.text)}</p>
${codeBlock([step.cmd])}
          </li>`,
  )
  .join('\n')}
        </ol>
        <p class="track-next">${esc(t.labels.next)}：${track.next
        .map((l) => anchor(l.href, l.label))
        .join(' · ')}</p>
      </section>`,
    )
    .join('\n');

  return `    <section class="wrap page-head">
      <p class="kicker">${esc(t.start.kicker)}</p>
      <h1>${esc(t.start.title)}</h1>
      <p class="lede">${esc(t.start.lede)}</p>
    </section>

    <div class="wrap">
${tracks}
      <p class="note">${esc(t.start.note)}</p>
    </div>`;
}

function docsPage({ t, layers }) {
  const groups = layers
    .map((layer) => {
      const rows = layer.docsFiles
        .map(
          (doc) => `              <tr>
                <td><a href="${esc(doc.path)}">${esc(doc.title)}</a></td>
              </tr>`,
        )
        .join('\n');

      return `      <section class="docs-group">
        <div class="docs-group-head">
          <h2>${anchor(pagePath(t.prefix, layer.id), layer.name)}</h2>
          <span class="docs-count">${esc(t.docs.docCountLabel(layer.docsFiles.length))}</span>
        </div>
        <div class="table-wrap">
          <table class="table">
            <tbody>
${rows}
            </tbody>
          </table>
        </div>
      </section>`;
    })
    .join('\n');

  return `    <section class="wrap page-head">
      <p class="kicker">${esc(t.docs.kicker)}</p>
      <h1>${esc(t.docs.title)}</h1>
      <p class="lede">${esc(t.docs.lede)}</p>
    </section>

    <div class="wrap">
${groups}
      <p class="note">${esc(t.docs.note)}</p>
    </div>`;
}

function notFoundPage({ t }) {
  return `    <section class="wrap page-head">
      <p class="kicker">404</p>
      <h1>${esc(t.notFound.title)}</h1>
      <p class="lede">${esc(t.notFound.lede)}</p>
      <p class="cta-row">
        <a class="btn btn-primary" href="${esc(pagePath(t.prefix, ''))}">${esc(t.labels.backHome)}</a>
        <a class="btn btn-ghost" href="${esc(pagePath(t.prefix, 'docs'))}">${esc(t.nav.docs)}</a>
      </p>
    </section>`;
}

function docPage({ t, layer, doc }) {
  const tocItems = doc.headings
    .map(
      (heading) =>
        `<li class="toc-h${heading.level}"><a href="#${esc(heading.id)}">${esc(heading.text)}</a></li>`,
    )
    .join('\n');

  const toc = doc.headings.length
    ? `<nav class="doc-toc" aria-label="${esc(t.labels.toc)}">
        <p class="label">${esc(t.labels.toc)}</p>
        <ol>
${tocItems}
        </ol>
      </nav>`
    : '';

  return `    <section class="wrap doc-head">
      <p class="kicker"><a href="${esc(pagePath(t.prefix, 'docs'))}">${esc(t.labels.docs)}</a> / ${esc(layer.id)}</p>
      <h1>${esc(doc.title)}</h1>
      <p class="doc-meta">
        <span class="badge">${esc(t.labels.chinese)}</span>
        <a href="${esc(doc.sourceUrl)}" rel="noopener">${esc(t.labels.source)}<span aria-hidden="true"> ↗</span></a>
      </p>
    </section>

    <div class="wrap doc-layout">
      ${toc}
      <article class="doc-body">
${doc.body}
      </article>
    </div>

    <p class="wrap doc-back"><a href="${esc(pagePath(t.prefix, 'docs'))}">← ${esc(t.nav.docs)}</a></p>`;
}

const BODIES = {
  home: homePage,
  ecosystem: ecosystemPage,
  project: projectPage,
  start: startPage,
  docs: docsPage,
  doc: docPage,
  '404': notFoundPage,
};

export function renderPage(ctx) {
  const body = BODIES[ctx.pageId](ctx);
  return layout({ ...ctx, body });
}
