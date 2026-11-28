#!/usr/bin/env node
// 构建：双语静态站。事实（版本 / engines / private / 文档标题）全部从三个兄弟仓现读。
//
// 三条刻意的约束：
// ① 版本与 engines 不写死：读兄弟仓 package.json；读不到、包名对不上、engines 不是 >=N 形态，
//    一律构建失败。一个写着 unknown 的页面比没有页面更坏。
// ② 文档地图的标题不手抄：构建时读各仓文档的首个 H1；文件不在或没有 H1 就失败。
// ③ 产物确定性：构建戳只取 GITHUB_SHA 或字面量 local，同一输入两次构建字节相同。

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYERS, SITE } from '../src/data.mjs';
import { en } from '../src/content/en.mjs';
import { zh } from '../src/content/zh.mjs';
import { pagePath, renderPage } from '../src/render.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SIBLINGS = resolve(ROOT, '..');
const DIST = join(ROOT, 'dist');
const BUILD = process.env.GITHUB_SHA ? process.env.GITHUB_SHA.slice(0, 7) : 'local';
const BRANCH = 'main';

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

/* ---------- 从兄弟仓读事实 ---------- */

function readFacts(layer) {
  const file = join(SIBLINGS, layer.id, 'package.json');
  if (!existsSync(file)) {
    fail(
      `找不到 ${layer.id}/package.json —— 本仓必须与 agentia / agentia-harness / agentia-service 同级（找的是 ${file}）`,
    );
  }

  let pkg;
  try {
    pkg = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`${layer.id}/package.json 不是合法 JSON：${error.message}`);
  }

  if (pkg.name !== layer.name) {
    fail(`包名对不上：${layer.id}/package.json 里是 ${pkg.name}，src/data.mjs 写的是 ${layer.name}`);
  }

  if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    fail(`${layer.id}/package.json 的 version 不是 x.y.z 形态：${JSON.stringify(pkg.version)}`);
  }

  const isPrivate = pkg.private === true;
  const spec = pkg.engines?.node;
  const match = spec ? /^>=\s*(\d+)/.exec(String(spec)) : null;
  if (!match) {
    fail(
      `${layer.id}/package.json 的 engines.node 不是 >=N 形态（读到 ${JSON.stringify(spec)}）—— 页面上的 Node 下限没法现算`,
    );
  }

  return { version: pkg.version, private: isPrivate, node: `≥${match[1]}` };
}

function docsOf(layer) {
  return layer.docs.map((relPath) => {
    const file = join(SIBLINGS, layer.id, relPath);
    if (!existsSync(file)) {
      fail(`文档清单里的 ${layer.id}/${relPath} 不存在 —— src/data.mjs 写了一个不存在的文件`);
    }

    const heading = readFileSync(file, 'utf8')
      .split('\n')
      .find((line) => line.startsWith('# '));
    if (!heading) {
      fail(`${layer.id}/${relPath} 没有 H1 标题 —— 文档地图没法给它一行字，也不该退化成文件名`);
    }

    return {
      path: relPath,
      title: heading.replace(/^#\s+/, '').replace(/[*`]/g, '').trim(),
      url: `${layer.repo}/blob/${BRANCH}/${relPath}`,
    };
  });
}

/* ---------- 页面清单 ---------- */

function pagesFor(t, layers) {
  const list = [
    {
      pageId: 'home',
      key: '',
      title: t.meta.home,
      description: t.home.lede,
    },
    {
      pageId: 'ecosystem',
      key: 'ecosystem',
      title: `${t.meta.ecosystem} · Agentia`,
      description: t.ecosystem.lede,
    },
    ...layers.map((layer) => ({
      pageId: 'project',
      key: layer.id,
      layer,
      title: `${layer.name} — ${t.projects[layer.id].role} · Agentia`,
      description: t.projects[layer.id].tagline,
    })),
    {
      pageId: 'start',
      key: 'start',
      title: `${t.meta.start} · Agentia`,
      description: t.start.lede,
    },
    {
      pageId: 'docs',
      key: 'docs',
      title: `${t.meta.docs} · Agentia`,
      description: t.docs.lede,
    },
    {
      pageId: '404',
      key: '404',
      title: t.meta.notFound,
      description: t.notFound.lede,
    },
  ];

  return list;
}

/* ---------- 静态文件 ---------- */

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="4" fill="#0a0a0b"/>
  <path d="M9 23 16 9l7 14" fill="none" stroke="#34cbe0" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M12.2 18.4h7.6" stroke="#34cbe0" stroke-width="2.2" stroke-linecap="round"/>
</svg>
`;

function main() {
  const layers = LAYERS.map((layer) => {
    return { ...layer, ...readFacts(layer), docsFiles: docsOf(layer) };
  });

  const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8');
  const locales = [
    { t: zh, other: en },
    { t: en, other: zh },
  ];

  const written = [];
  const canonicalPaths = [];

  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });

  for (const { t, other } of locales) {
    const merged = {
      ...t,
      otherPrefix: other.prefix,
      otherHtmlLang: other.htmlLang,
      // 切换器显示的是「目标语言」的名字：中文页显示 EN，英文页显示 中
      otherLangLabel: other.langShort,
      otherLangHint: other.langName,
    };

    for (const page of pagesFor(t, layers)) {
      const localPath =
        page.pageId === '404' ? `${t.prefix}/404.html` : pagePath(t.prefix, page.key);
      const otherPath =
        page.pageId === '404'
          ? `${other.prefix}/404.html`
          : pagePath(other.prefix, page.key);

      const alternates = [
        { hreflang: 'zh-CN', href: `${SITE.origin}${page.pageId === '404' ? '/404.html' : pagePath(zh.prefix, page.key)}` },
        { hreflang: 'en', href: `${SITE.origin}${page.pageId === '404' ? '/en/404.html' : pagePath(en.prefix, page.key)}` },
        { hreflang: 'x-default', href: `${SITE.origin}${page.pageId === '404' ? '/404.html' : pagePath(zh.prefix, page.key)}` },
      ];

      const html = renderPage({
        pageId: page.pageId,
        navKey: page.pageId === 'project' ? 'ecosystem' : page.key,
        langHref:
          page.pageId === '404' ? `${other.prefix}/404.html` : pagePath(other.prefix, page.key),
        layer: page.layer,
        t: merged,
        layers,
        css,
        build: BUILD,
        title: page.title,
        description: page.description,
        canonical: `${SITE.origin}${localPath}`,
        alternates,
      });

      const file =
        page.pageId === '404'
          ? `${t.prefix.replace(/^\//, '')}${t.prefix ? '/' : ''}404.html`
          : join(localPath, 'index.html');
      const target = join(DIST, file);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, html);
      written.push(file);
      if (page.pageId !== '404') canonicalPaths.push(localPath);
    }
  }

  canonicalPaths.sort();

  const pageTitles = [];
  for (const { t } of locales) {
    for (const page of pagesFor(t, layers)) {
      if (page.pageId === '404') continue;
      pageTitles.push({ title: page.title, url: `${SITE.origin}${pagePath(t.prefix, page.key)}` });
    }
  }

  const llms = `# Agentia 生态 / Agentia ecosystem

> 三个仓，一套 agent 工程：引擎、判据层、业务宿主。本页只做路由，正文在各仓真源。
> Three repos, one agent stack: engine, judgment layer, business host. This site only routes.

## 页面 / Pages

${pageTitles.map((p) => `- [${p.title}](${p.url})`).join('\n')}

## 仓库 / Repos

${layers.map((l) => `- [${l.name}](${l.repo}) — v${l.version}${l.private ? ' (not published)' : ''}`).join('\n')}
`;
  writeFileSync(join(DIST, 'llms.txt'), llms);
  written.push('llms.txt');

  writeFileSync(join(DIST, 'favicon.svg'), FAVICON);
  written.push('favicon.svg');

  writeFileSync(
    join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${canonicalPaths.map((p) => `  <url>\n    <loc>${SITE.origin}${p}</loc>\n  </url>`).join('\n')}
</urlset>
`,
  );
  written.push('sitemap.xml');

  writeFileSync(
    join(DIST, 'robots.txt'),
    `User-agent: *
Allow: /

Sitemap: ${SITE.origin}/sitemap.xml
`,
  );
  written.push('robots.txt');

  const versions = layers.map((l) => `${l.id} ${l.version}`).join(' · ');
  console.log(
    `✓ dist/ · ${written.length} 个文件 · ${canonicalPaths.length} 个可索引页面（中英各 ${canonicalPaths.length / 2}）+ 2 个 404 · ${versions} · build ${BUILD}`,
  );
}

main();
