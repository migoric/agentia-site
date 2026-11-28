// 页面模板。所有插值都过 esc()：本仓的数据虽然是自己写的，但「自己写的」不是
// 不做转义的借口 —— 以后有人往定位句里贴 `<T>` 就会当场变成标签。

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function cardHtml(layer, index) {
  const no = String(index + 1).padStart(2, '0');
  const visibility = layer.visibility === 'private' ? '未发布' : '已发布';
  const badgeClass = layer.visibility === 'private' ? 'badge badge-private' : 'badge';
  const links = layer.links
    .map((l) => `<li><a href="${esc(l.href)}" rel="noopener">${esc(l.label)}</a></li>`)
    .join('\n            ');
  const install = layer.install.map((line) => esc(line)).join('\n');

  return `      <article class="card" id="${esc(layer.id)}">
        <div class="card-top">
          <span class="idx">${no}</span>
          <span class="role">${esc(layer.role)}</span>
          <span class="${badgeClass}">${visibility}</span>
        </div>
        <h2><a href="${esc(layer.repo)}" rel="noopener">${esc(layer.name)}</a></h2>
        <p class="zh">${esc(layer.zh)}</p>
        <p class="en" lang="en">${esc(layer.en)}</p>
        <p class="ver">v<b>${esc(layer.version)}</b></p>
        <pre><code>${install}</code></pre>
        <p class="note">${esc(layer.note)}</p>
        <ul class="links">
            ${links}
        </ul>
      </article>`;
}

export function render({ site, layers, css, build }) {
  const cards = layers.map((l, i) => cardHtml(l, i)).join('\n');
  const engine = layers.find((l) => l.id === 'agentia');
  const deps = layers
    .filter((l) => l !== engine)
    .map(
      (l) =>
        `<span class="dep"><b>${esc(l.name)}</b><span class="arrow" aria-hidden="true">→</span><i>${esc(engine.name)}</i></span>`,
    )
    .join('\n        ');
  const footerLinks = layers
    .map((l) => `<a href="${esc(l.repo)}" rel="noopener">${esc(l.id)}</a>`)
    .join(' · ');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(site.title)}</title>
<meta name="description" content="${esc(site.description)}">
<meta name="theme-color" content="#0a0a0b">
<link rel="canonical" href="${esc(site.origin)}/">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(site.title)}">
<meta property="og:description" content="${esc(site.description)}">
<meta property="og:url" content="${esc(site.origin)}/">
<!-- build: ${esc(build)} -->
<style>
${css}</style>
</head>
<body>
  <header class="top wrap">
    <a class="brand" href="/">Agentia<span>生态</span></a>
    <a class="top-link" href="${esc(site.repo)}" rel="noopener">源仓 ↗</a>
  </header>

  <main>
    <section class="hero wrap">
      <p class="kicker">三个仓 · 一套 agent 工程</p>
      <h1>从能跑的 agent<br>到<em>能上线、能评测</em>的服务</h1>
      <p class="lede">
        引擎负责跑，判据层负责证明它变好了，业务宿主负责接协议、上生产。
        三块各自发布、依赖单向：后两块都只依赖引擎，彼此不依赖。
        这一页只做路由 —— 正文永远在各仓真源，本仓不做第二份。
      </p>
      <p class="deps">
        ${deps}
      </p>
    </section>

    <section class="grid wrap" aria-label="三个仓">
${cards}
    </section>
  </main>

  <footer>
    <div class="wrap">
      <p>正文在三个仓里：${footerLinks}。</p>
      <p>版本号在构建时读自各仓 <code>package.json</code>，本仓不存副本；构建 <code>npm run build</code> · 对账 <code>npm run check</code>。</p>
    </div>
  </footer>
</body>
</html>
`;
}
