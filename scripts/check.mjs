#!/usr/bin/env node
// 对账：dist/ 里的双语站点 + 全部文档页必须仍然说着本仓 content/ 与三个仓的当下事实。
//
// 独立重算（不 import build.mjs / markdown.mjs）：文档正文重新从 content/ 读，版本、engines
// 重新从兄弟仓读，文档页的结构（代码块 / h2 / h3 / 表格）与源文件逐项对照，所以
// 「改了 Markdown 却没重建」会在这里红。
//
// 检查八类事：
// ① 页面集合（站点 14 + 全部文档 + 2 个 404）
// ② 版本 / Node / 文档标题对账
// ③ 文档页结构对账：围栏数、h2 / h3 数、表格数必须与源文件一致；页内锚点全部可解析
// ④ 中英键集镜像
// ⑤ 内部链接与 canonical/hreflang（文档页没有 hreflang —— 正文只有中文一份）
// ⑥ 私包不得被写成可安装
// ⑦ sitemap / robots / llms 互指
// ⑧ 防真空下限

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYERS, SITE } from '../src/data.mjs';
import { en } from '../src/content/en.mjs';
import { zh } from '../src/content/zh.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SIBLINGS = process.env.SIBLINGS_ROOT ? resolve(process.env.SIBLINGS_ROOT) : resolve(ROOT, '..');
const CONTENT = join(ROOT, 'content');
const DIST = join(ROOT, 'dist');

const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const failures = [];
const expect = (name, ok, detail) => {
  if (ok) {
    console.log(`  ✓ ${name}`);
    return;
  }
  failures.push(`${name} —— ${detail}`);
  console.log(`  ✖ ${name} —— ${detail}`);
};

const pathOf = (prefix, key) => `${prefix}/${key ? `${key}/` : ''}`;
const fileOf = (urlPath) =>
  urlPath.endsWith('.html') ? urlPath.slice(1) : `${urlPath.replace(/^\//, '')}index.html`;

function readDist(urlPath) {
  const file = join(DIST, fileOf(urlPath));
  return existsSync(file) ? readFileSync(file, 'utf8') : null;
}

function siblingPkg(layer) {
  const file = join(SIBLINGS, layer.id, 'package.json');
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function docSlug(relPath) {
  const parts = relPath.replace(/\.md$/, '').split('/');
  if (parts[0] === 'docs') parts.shift();
  if (parts[parts.length - 1].toLowerCase() === 'readme') parts.pop();
  return parts
    .map((part) => part.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
    .filter(Boolean)
    .join('/');
}

const docPathOf = (layerId, relPath) => {
  const slug = docSlug(relPath);
  return `/docs/${layerId}/${slug ? `${slug}/` : ''}`;
};

function docSource(layer, relPath) {
  const file = join(CONTENT, layer.id, relPath);
  return existsSync(file) ? readFileSync(file, 'utf8') : null;
}

function docHeading(source) {
  const heading = source.split('\n').find((line) => line.startsWith('# '));
  return heading ? heading.replace(/^#\s+/, '').replace(/[*`]/g, '').trim() : null;
}

/** 源文件的块级事实（围栏感知）：代码块数、h2/h3 数、表格数。 */
function sourceBlocks(source) {
  const lines = source.split('\n');
  const stats = { fences: 0, h2: 0, h3: 0, tables: 0 };
  let fenceOpen = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^ {0,3}(```|~~~)/.test(line)) {
      if (!fenceOpen) stats.fences += 1;
      fenceOpen = !fenceOpen;
      continue;
    }
    if (fenceOpen) continue;
    if (/^## /.test(line)) stats.h2 += 1;
    if (/^### /.test(line)) stats.h3 += 1;
    if (line.includes('|') && /^\s*\|?[\s:-]+\|[\s:|-]*$/.test(lines[i + 1] ?? '')) stats.tables += 1;
  }
  return stats;
}

const countOf = (html, re) => (html.match(re) ?? []).length;

/** 把对象/数组摊平成键路径集合：中英两版必须完全相等。 */
function keyPaths(value, prefix = '') {
  if (Array.isArray(value)) return value.flatMap((item, i) => keyPaths(item, `${prefix}[${i}]`));
  if (value !== null && typeof value === 'object') {
    return Object.keys(value).flatMap((key) => keyPaths(value[key], prefix ? `${prefix}.${key}` : key));
  }
  return [prefix];
}

function contentDigest() {
  const hash = createHash('sha256');
  for (const layer of LAYERS) {
    const pkg = siblingPkg(layer);
    const floor = /^>=\s*(\d+)/.exec(String(pkg?.engines?.node ?? ''))?.[1];
    hash.update(`${layer.id}\n${pkg?.version}\n≥${floor}\n${pkg?.private === true}\n`);
    for (const rel of layer.docs) {
      const source = docSource(layer, rel);
      hash.update(`${rel}\n${source ?? ''}\n`);
    }
  }
  return hash.digest('hex').slice(0, 16);
}

const LAYER_IDS = LAYERS.map((l) => l.id);
const DOC_PAIRS = LAYERS.flatMap((layer) => layer.docs.map((rel) => ({ layer, rel })));
const DOC_PATHS = DOC_PAIRS.map(({ layer, rel }) => docPathOf(layer.id, rel));

const CANONICAL = [
  ...['', 'ecosystem', 'start', 'docs', ...LAYER_IDS].map((key) => pathOf(zh.prefix, key)),
  ...['', 'ecosystem', 'start', 'docs', ...LAYER_IDS].map((key) => pathOf(en.prefix, key)),
];
const NOT_FOUND = [`${zh.prefix}/404.html`, `${en.prefix}/404.html`];
const ALL_PAGES = [...CANONICAL, ...DOC_PATHS, ...NOT_FOUND];
// 站内绝对路径里的静态资源（不是页面）：链接检查要认它们，否则 favicon 会被判成坏链。
const ASSETS = new Set(['/favicon.svg', '/assets/architecture.svg']);

const idCache = new Map();
function idSetOf(page) {
  if (!idCache.has(page)) {
    const doc = readDist(page) ?? '';
    idCache.set(page, new Set([...doc.matchAll(/id="([^"]+)"/g)].map((m) => m[1])));
  }
  return idCache.get(page);
}

function main() {
  console.log('检查 dist/ 与 content/、三个仓版本的当下事实：');

  const html = new Map();
  const missing = ALL_PAGES.filter((p) => readDist(p) === null);
  expect(
    `${ALL_PAGES.length} 个页面全部在场（站点 ${CANONICAL.length} + 文档 ${DOC_PATHS.length} + 2 个 404）`,
    missing.length === 0,
    `缺：${missing.join(', ')} —— 先在 dist 目录跑 npm run build`,
  );
  if (missing.length > 0) {
    console.error('\n✖ 页面不全，后续检查没有意义');
    process.exit(1);
  }
  for (const p of ALL_PAGES) html.set(p, readDist(p));

  // ① 每页唯一 h1 / 唯一导航高亮 / 唯一非空 title
  const titles = new Set();
  for (const p of CANONICAL) {
    const doc = html.get(p);
    const pageTitle = /<title>([^<]*)<\/title>/.exec(doc)?.[1] ?? '';
    expect(`${p} 有非空 title`, pageTitle.length > 0, 'title 是空的');
    expect(`${p} 的 title 不重复`, !titles.has(pageTitle), `与另一页撞了：${pageTitle}`);
    titles.add(pageTitle);
    expect(`${p} 恰好一个 h1`, countOf(doc, /<h1[ >]/g) === 1, 'h1 数量不是 1');
    expect(
      `${p} 导航高亮恰好一处`,
      countOf(doc, /aria-current="page"/g) === 1,
      'aria-current 不是恰好一处',
    );
  }

  for (const { layer, rel } of DOC_PAIRS) {
    const p = docPathOf(layer.id, rel);
    const page = html.get(p);
    const pageTitle = /<title>([^<]*)<\/title>/.exec(page)?.[1] ?? '';
    expect(`${p} 有非空 title`, pageTitle.length > 0, 'title 是空的');
    expect(`${p} 的 title 不重复`, !titles.has(pageTitle), `与另一页撞了：${pageTitle}`);
    titles.add(pageTitle);
    expect(`${p} 恰好一个 h1`, countOf(page, /<h1[ >]/g) === 1, 'h1 数量不是 1');
    expect(
      `${p} 导航高亮指向文档`,
      countOf(page, /aria-current="page"/g) === 1,
      'aria-current 不是恰好一处',
    );
    expect(`${p} 正文语言标为中文`, /<html lang="zh-CN">/.test(page), 'html lang 不是 zh-CN');
    // 注意查的是标签而不是字符串：内联样式表里也有 .nav-lang 规则
    expect(
      `${p} 不显示语言切换`,
      !page.includes('class="nav-lang"'),
      '文档页只有中文一份，不该出现语言切换器',
    );
  }

  // ② 版本 / engines / 文档标题对账
  let versionsChecked = 0;
  for (const layer of LAYERS) {
    const pkg = siblingPkg(layer);
    const version = pkg?.version;
    const floor = /^>=\s*(\d+)/.exec(String(pkg?.engines?.node ?? ''))?.[1];

    expect(
      `${layer.id} 的版本对账（v${version ?? '?'}）`,
      version && html.get(pathOf(zh.prefix, layer.id)).includes(`v${esc(version)}`),
      version ? `仓详情页里没有 v${version} —— bump 后没重建？` : `读不到 ${layer.id}/package.json`,
    );
    expect(
      `${layer.id} 的 Node 下限对账（≥${floor ?? '?'}）`,
      floor && html.get(pathOf(zh.prefix, 'ecosystem')).includes(`≥${floor}`),
      `生态页的 Node 列里没有 ≥${floor}`,
    );

    for (const rel of layer.docs) {
      const title = docHeading(docSource(layer, rel) ?? '');
      expect(
        `${layer.id}/${rel} 的标题对账`,
        title !== null && html.get(docPathOf(layer.id, rel)).includes(`<h1>${esc(title)}</h1>`),
        title === null ? '文件不在或没有 H1' : `文档页里没有「${title}」`,
      );
    }
    versionsChecked += 1;
  }

  // ③ 文档页结构对账
  for (const { layer, rel } of DOC_PAIRS) {
    const source = docSource(layer, rel);
    const p = docPathOf(layer.id, rel);
    const page = html.get(p);
    if (!source) {
      expect(`${layer.id}/${rel} 源文件在场`, false, '文件不在');
      continue;
    }

    const stats = sourceBlocks(source);
    expect(
      `${p} 的代码块对账（${stats.fences}）`,
      countOf(page, /<pre>/g) === stats.fences,
      `页面 ${countOf(page, /<pre>/g)} 个 <pre> ≠ 源文件 ${stats.fences} 个围栏`,
    );
    expect(
      `${p} 的 h2/h3 对账（${stats.h2}/${stats.h3}）`,
      countOf(page, /<h2 /g) === stats.h2 && countOf(page, /<h3 /g) === stats.h3,
      `页面 ${countOf(page, /<h2 /g)}/${countOf(page, /<h3 /g)} ≠ 源文件 ${stats.h2}/${stats.h3}`,
    );
    expect(
      `${p} 的表格对账（${stats.tables}）`,
      countOf(page, /<table/g) === stats.tables,
      `页面 ${countOf(page, /<table/g)} 个 <table> ≠ 源文件 ${stats.tables} 个`,
    );
    if (stats.h2 > 0) {
      expect(
        `${p} 有目录`,
        page.includes(`aria-label="${esc(zh.labels.toc)}"`),
        '源文件有 h2，页面却没有目录',
      );
    }

    const ids = new Set([...page.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
    const anchors = [...page.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    expect(
      `${p} 的 ${anchors.length} 个页内锚点全部可解析`,
      anchors.every((anchor) => ids.has(anchor)),
      `指空：${anchors.filter((a) => !ids.has(a)).slice(0, 3).join(', ')}`,
    );

    // 正文里不该残留 markdown 标记（代码块与行内代码里的 `](` 是合法内容，先剥掉）
    const prose = page.replace(/<pre>[\s\S]*?<\/pre>/g, '').replace(/<code>[\s\S]*?<\/code>/g, '');
    expect(
      `${p} 没有未渲染的 markdown`,
      !prose.includes('](') && !prose.includes('```') && !/\[[^\]]+\]\[/.test(prose),
      '正文里残留了 ]( / ``` / 引用式链接',
    );
  }

  // ④ 中英键集镜像
  const zhKeys = keyPaths(zh, 'zh').sort();
  const enKeys = keyPaths(en, 'en').sort();
  const onlyZh = zhKeys.filter((k) => !enKeys.includes(k.replace(/^zh/, 'en')));
  const onlyEn = enKeys.filter((k) => !zhKeys.includes(k.replace(/^en/, 'zh')));
  expect(
    `中英键集镜像（${zhKeys.length} 个键）`,
    onlyZh.length === 0 && onlyEn.length === 0,
    `只在中文：${onlyZh.join(', ') || '—'}；只在英文：${onlyEn.join(', ') || '—'}`,
  );

  // ⑤ 链接 / canonical / hreflang
  const DOC_SET = new Set(DOC_PATHS);
  let links = 0;
  const badLinks = [];
  for (const p of ALL_PAGES) {
    const doc = html.get(p);
    for (const match of doc.matchAll(/href="([^"]*)"/g)) {
      const href = match[1];
      links += 1;
      if (href.startsWith('https://')) continue;
      if (href.startsWith('#')) continue; // 同页锚点由文档页结构对账覆盖
      if (!href.startsWith('/')) {
        badLinks.push(`${p} → ${href}`);
        continue;
      }

      const [target, fragment] = href.split('#');
      if (!ALL_PAGES.includes(target) && !ASSETS.has(target)) {
        badLinks.push(`${p} → ${href}（对应页面不存在）`);
        continue;
      }
      if (fragment && !ASSETS.has(target) && !idSetOf(target).has(fragment)) {
        badLinks.push(`${p} → ${href}（锚点在目标页不存在）`);
      }
    }

    const canonical = /<link rel="canonical" href="([^"]*)">/.exec(doc)?.[1];
    expect(`${p} 的 canonical 指向自己`, canonical === `${SITE.origin}${p}`, `实际是 ${canonical}`);

    if (!NOT_FOUND.includes(p) && !DOC_SET.has(p)) {
      const alts = [...doc.matchAll(/hreflang="([^"]*)" href="([^"]*)"/g)].map((m) => m[2]);
      expect(
        `${p} 的三条 hreflang 都在页面集合里`,
        alts.length === 3 && alts.every((href) => ALL_PAGES.includes(href.replace(SITE.origin, ''))),
        `实际：${alts.join(', ') || '—'}`,
      );
    }
    if (DOC_SET.has(p)) {
      expect(`${p} 没有 hreflang（中文单份）`, !doc.includes('hreflang='), '文档页不该声明 hreflang');
    }
  }
  expect('所有站内链接都指向真实页面', badLinks.length === 0, badLinks.join('; '));
  expect(`链接总数下限（${links} 条）`, links >= 900, '低于 900 条说明链接被删或模板坏了');

  // 文档地图与项目页都要链到渲染后的文档页
  for (const prefix of [zh.prefix, en.prefix]) {
    const map = html.get(pathOf(prefix, 'docs'));
    const missingDocs = DOC_PATHS.filter((docPath) => !map.includes(`href="${docPath}"`));
    expect(
      `${pathOf(prefix, 'docs')} 链到全部 ${DOC_PATHS.length} 篇文档`,
      missingDocs.length === 0,
      `没链：${missingDocs.slice(0, 3).join(', ')}`,
    );
  }

  // ⑥ 私包不得被写成可安装
  for (const layer of LAYERS.filter((l) => siblingPkg(l)?.private === true)) {
    const forms = [
      new RegExp(`npm\\s+(?:i|install|add)[^\\n<]*${layer.name.replace(/[/.-]/g, (c) => `\\${c}`)}`),
      new RegExp(`npx[^\\n<]*${layer.name.replace(/[/.-]/g, (c) => `\\${c}`)}`),
      new RegExp(`npmjs\\.com/package/${layer.name.replace(/[/.-]/g, (c) => `\\${c}`)}`),
    ];
    const hits = [...html.entries()].filter(([, doc]) => forms.some((re) => re.test(doc)));
    expect(
      `${layer.id} 没有被写成可安装（不发 npm）`,
      hits.length === 0,
      `${hits.map(([p]) => p).join(', ')} 里出现了 npm 安装形态`,
    );
  }
  const serviceZh = html.get(pathOf(zh.prefix, 'agentia-service'));
  const serviceEn = html.get(pathOf(en.prefix, 'agentia-service'));
  expect(
    '私包写清了怎么拿到它（中文面）',
    serviceZh.includes('不发 npm') && serviceZh.includes('git clone') && serviceZh.includes('docker compose'),
    '缺「不发 npm / git clone / docker compose」中的一项',
  );
  expect(
    '私包写清了怎么拿到它（英文面）',
    serviceEn.includes('not published to npm') && serviceEn.includes('git clone'),
    '缺「not published to npm / git clone」中的一项',
  );

  // ⑦ sitemap / robots / llms
  const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  const expectedLocs = [...CANONICAL, ...DOC_PATHS].map((p) => `${SITE.origin}${p}`).sort();
  expect(
    `sitemap 恰好覆盖 ${expectedLocs.length} 个可索引页面`,
    locs.length === expectedLocs.length && [...locs].sort().join('|') === expectedLocs.join('|'),
    `多出/缺少：${locs.filter((l) => !expectedLocs.includes(l)).join(', ') || '—'}`,
  );
  expect('sitemap 不含 404', !locs.some((l) => l.endsWith('404.html')));

  const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
  expect(
    'robots 允许抓取并指到 sitemap',
    robots.includes('Allow: /') && robots.includes(`Sitemap: ${SITE.origin}/sitemap.xml`),
    '缺 Allow: / 或 Sitemap 行',
  );

  const llms = readFileSync(join(DIST, 'llms.txt'), 'utf8');
  const missingInLlms = [...expectedLocs, ...LAYERS.map((l) => l.repo)].filter((u) => !llms.includes(u));
  expect('llms.txt 覆盖全部页面与三个仓', missingInLlms.length === 0, `缺：${missingInLlms.join(', ')}`);

  // ⑨ 构建戳：产物必须自曝文档内容的指纹；改了 content/ 却没重建，指纹对不上
  const robotsText = readFileSync(join(DIST, 'robots.txt'), 'utf8');
  const stamp = /# build: (.+)$/m.exec(robotsText)?.[1]?.trim() ?? '';
  const stamped = /content=([0-9a-f]+)/.exec(stamp)?.[1] ?? '';
  const expected = contentDigest();
  expect('产物带构建戳（site / src / content）', /site=\S+ src=\S+ content=[0-9a-f]+/.test(stamp), `实际：${stamp || '（没有）'}`);
  expect(
    `内容指纹对账（${expected}）`,
    stamped === expected,
    `产物里是 ${stamped || '（没有）'} —— 三个仓的文档或版本改过但没重建`,
  );
  expect(
    '构建戳列出了三个仓的提交',
    (stamp.match(/src=(\S+)/)?.[1].split('/').filter(Boolean).length ?? 0) === 3,
    `src 段不是 3 个仓：${stamp}`,
  );
  expect(
    '页面里也带着同一枚构建戳',
    readDist('/').includes(`build: ${stamp}`),
    '首页 HTML 注释与 robots 的构建戳不一致',
  );

  // ⑧ 防真空
  expect(
    `对账条数下限（${versionsChecked} 个仓）`,
    versionsChecked === 3,
    `只对账了 ${versionsChecked} 个仓`,
  );
  // 只查站点页面：文档页正文里出现 undefined / NaN 是**真内容**（TS 代码、校验散文），不是占位符。
  expect(
    '占位符没有漏到站点页面上',
    !CANONICAL.some((p) => /undefined|NaN|TODO|待填/.test(html.get(p))),
    '站点页面里出现了 undefined / NaN / TODO',
  );
  // 文档页改查另一件事：渲染器的 token 占位符（NUL 包裹）不能漏进正文。
  expect(
    '文档页没有残留渲染 token',
    !DOC_PATHS.some((p) => html.get(p).includes('\u0000')),
    '文档页正文里残留了 \u0000 占位符 —— 行内渲染的还原漏了',
  );

  if (failures.length > 0) {
    console.error(`\n✖ ${failures.length} 项没通过：`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log(
    `\n✓ 全绿：${ALL_PAGES.length - NOT_FOUND.length} 页（文档 ${DOC_PATHS.length}）· ${links} 条链接 · ${zhKeys.length} 个键镜像 · 3 个仓版本/文档对账`,
  );
}

main();
