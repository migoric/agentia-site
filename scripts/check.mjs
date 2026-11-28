#!/usr/bin/env node
// 对账：dist/ 里那 16 个页面必须仍然说着三个仓的当下事实，且中英两版结构镜像。
//
// 独立重算（不 import build.mjs 的函数）：版本、engines、文档标题都重新从兄弟仓读一遍，
// 所以「改了 package.json / 文档 H1 却没重建」会在这里红。
//
// 检查七类事，每类都对应一种真实会发生的坏法：
// ① 页面集合 —— 少一页（或路径拼错）在站点上没有任何信号；
// ② 版本 / engines / 文档标题对账 —— bump 或改标题后没重建；
// ③ 中英键集镜像 —— 漏译一条会静默留白；
// ④ 内部链接与 canonical/hreflang —— 相对链接在子路径下必断，hreflang 指错会让搜索引擎收错页；
// ⑤ 私包不得被写成可安装 —— 读者照着装会拿到 404；
// ⑥ sitemap / robots / llms 互指 —— 产物集合与声明集合分叉；
// ⑦ 防真空下限 —— 页面数、链接数、对账条数低于下限说明检查器本身退化了。

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYERS, SITE } from '../src/data.mjs';
import { en } from '../src/content/en.mjs';
import { zh } from '../src/content/zh.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SIBLINGS = resolve(ROOT, '..');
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

function docTitle(layer, relPath) {
  const file = join(SIBLINGS, layer.id, relPath);
  if (!existsSync(file)) return null;
  const heading = readFileSync(file, 'utf8')
    .split('\n')
    .find((line) => line.startsWith('# '));
  return heading ? heading.replace(/^#\s+/, '').replace(/[*`]/g, '').trim() : null;
}

/** 把对象/数组摊平成键路径集合：中英两版必须完全相等。 */
function keyPaths(value, prefix = '') {
  if (Array.isArray(value)) return value.flatMap((item, i) => keyPaths(item, `${prefix}[${i}]`));
  if (value !== null && typeof value === 'object') {
    return Object.keys(value).flatMap((key) => keyPaths(value[key], prefix ? `${prefix}.${key}` : key));
  }
  return [prefix];
}

const LAYER_IDS = LAYERS.map((l) => l.id);
const CANONICAL = [
  ...['', 'ecosystem', 'start', 'docs', ...LAYER_IDS].map((key) => pathOf(zh.prefix, key)),
  ...['', 'ecosystem', 'start', 'docs', ...LAYER_IDS].map((key) => pathOf(en.prefix, key)),
];
const NOT_FOUND = [`${zh.prefix}/404.html`, `${en.prefix}/404.html`];
const ALL_PAGES = [...CANONICAL, ...NOT_FOUND];
// 站内绝对路径里的静态资源（不是页面）：链接检查要认它们，否则 favicon 会被判成坏链。
const ASSETS = new Set(['/favicon.svg']);

function main() {
  console.log('检查 dist/ 与三个仓的当下事实：');

  const html = new Map();
  const missing = ALL_PAGES.filter((p) => readDist(p) === null);
  expect(
    `${ALL_PAGES.length} 个页面全部在场（中英各 ${CANONICAL.length / 2} 页 + 2 个 404）`,
    missing.length === 0,
    `缺：${missing.join(', ')} —— 先在 dist 目录跑 npm run build`,
  );
  if (missing.length > 0) {
    console.error('\n✖ 页面不全，后续检查没有意义');
    process.exit(1);
  }
  for (const p of ALL_PAGES) html.set(p, readDist(p));

  // ① 每页唯一 h1、唯一 aria-current、唯一非空 title
  const titles = new Set();
  let canonicalChecked = 0;
  for (const p of CANONICAL) {
    const doc = html.get(p);
    const pageTitle = /<title>([^<]*)<\/title>/.exec(doc)?.[1] ?? '';
    expect(`${p} 有非空 title`, pageTitle.length > 0, 'title 是空的');
    expect(
      `${p} 的 title 不重复`,
      !titles.has(pageTitle),
      `与另一页撞了：${pageTitle}`,
    );
    titles.add(pageTitle);
    expect(`${p} 恰好一个 h1`, (doc.match(/<h1[ >]/g) ?? []).length === 1, 'h1 数量不是 1');
    expect(
      `${p} 导航高亮恰好一处`,
      (doc.match(/aria-current="page"/g) ?? []).length === 1,
      'aria-current 不是恰好一处',
    );
    canonicalChecked += 1;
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

    const docsHtml = html.get(pathOf(zh.prefix, 'docs'));
    for (const relPath of layer.docs) {
      const title = docTitle(layer, relPath);
      expect(
        `${layer.id}/${relPath} 的标题对账`,
        title !== null && docsHtml.includes(esc(title)),
        title === null ? '文件不在或没有 H1' : `文档地图里没有「${title}」`,
      );
    }
    versionsChecked += 1;
  }

  // ③ 中英键集镜像
  const zhKeys = keyPaths(zh, 'zh').sort();
  const enKeys = keyPaths(en, 'en').sort();
  const onlyZh = zhKeys.filter((k) => !enKeys.includes(k.replace(/^zh/, 'en')));
  const onlyEn = enKeys.filter((k) => !zhKeys.includes(k.replace(/^en/, 'zh')));
  expect(
    `中英键集镜像（${zhKeys.length} 个键）`,
    onlyZh.length === 0 && onlyEn.length === 0,
    `只在中文：${onlyZh.join(', ') || '—'}；只在英文：${onlyEn.join(', ') || '—'}`,
  );

  // ④ 链接 / canonical / hreflang
  let links = 0;
  const badLinks = [];
  for (const p of ALL_PAGES) {
    const doc = html.get(p);
    for (const match of doc.matchAll(/href="([^"]*)"/g)) {
      const href = match[1];
      links += 1;
      if (href.startsWith('https://')) continue;
      if (!href.startsWith('/')) {
        badLinks.push(`${p} → ${href}`);
        continue;
      }
      if (!ALL_PAGES.includes(href) && !ASSETS.has(href)) {
        badLinks.push(`${p} → ${href}（对应页面不存在）`);
      }
    }

    const canonical = /<link rel="canonical" href="([^"]*)">/.exec(doc)?.[1];
    expect(`${p} 的 canonical 指向自己`, canonical === `${SITE.origin}${p}`, `实际是 ${canonical}`);

    if (!NOT_FOUND.includes(p)) {
      const alts = [...doc.matchAll(/hreflang="([^"]*)" href="([^"]*)"/g)].map((m) => m[2]);
      expect(
        `${p} 的三条 hreflang 都在页面集合里`,
        alts.length === 3 && alts.every((href) => ALL_PAGES.includes(href.replace(SITE.origin, ''))),
        `实际：${alts.join(', ') || '—'}`,
      );
    }
  }
  expect('所有站内链接都指向真实页面', badLinks.length === 0, badLinks.join('; '));
  expect(`链接总数下限（${links} 条）`, links >= 80, '低于 80 条说明链接被删或模板坏了');

  // ⑤ 私包不得被写成可安装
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

  // ⑥ sitemap / robots / llms
  const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  const expectedLocs = CANONICAL.map((p) => `${SITE.origin}${p}`).sort();
  expect(
    `sitemap 恰好覆盖 ${CANONICAL.length} 个可索引页面`,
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

  // ⑦ 防真空
  expect(
    `对账条数下限（${versionsChecked} 个仓）`,
    versionsChecked === 3,
    `只对账了 ${versionsChecked} 个仓`,
  );
  expect(
    '占位符没有漏到页面上',
    ![...html.values()].some((doc) => /undefined|NaN|TODO|待填/.test(doc)),
    '页面里出现了 undefined / NaN / TODO',
  );

  if (failures.length > 0) {
    console.error(`\n✖ ${failures.length} 项没通过：`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log(
    `\n✓ 全绿：${canonicalChecked} 页 · ${links} 条链接 · ${zhKeys.length} 个键镜像 · 3 个仓版本/文档对账`,
  );
}

main();
