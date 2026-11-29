#!/usr/bin/env node
// 构建：双语站点 + 站内渲染的文档页。文档正文住本仓 content/，版本类事实从三个兄弟仓现读。
//
// 三条刻意的约束：
// ① 版本与 engines 不写死：读兄弟仓 package.json；读不到、包名对不上、engines 不是 >=N 形态，一律失败。
// ② 文档页正文住本仓 content/<layer>/<relPath>，与仓内相对路径一一对应；渲染时不做任何改写。
//    文件不在、没有 H1、围栏没闭合，一律失败。
// ③ 产物确定性：构建戳只取 GITHUB_SHA 或字面量 local，同一输入两次构建字节相同。

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYERS, SITE } from '../src/data.mjs';
import { en } from '../src/content/en.mjs';
import { zh } from '../src/content/zh.mjs';
import { renderMarkdown } from '../src/markdown.mjs';
import { pagePath, renderPage } from '../src/render.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
// 本地是「三个仓与本仓同级」；CI 里四个仓都 checkout 到同一个 workspace，用 SIBLINGS_ROOT 指过去。
const SIBLINGS = process.env.SIBLINGS_ROOT ? resolve(process.env.SIBLINGS_ROOT) : resolve(ROOT, '..');
// 文档正文的真源：本仓 content/<layer>/<relPath>，与各仓内相对路径一一对应。
const CONTENT = join(ROOT, 'content');
const DIST = join(ROOT, 'dist');
const BRANCH = 'main';

function gitShort(dir) {
  try {
    const out = execFileSync('git', ['-C', dir, 'rev-parse', '--short=7', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out || null;
  } catch {
    return null;
  }
}

const SITE_SHA = process.env.GITHUB_SHA?.slice(0, 7) ?? gitShort(ROOT) ?? 'local';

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

  const spec = pkg.engines?.node;
  const match = spec ? /^>=\s*(\d+)/.exec(String(spec)) : null;
  if (!match) {
    fail(
      `${layer.id}/package.json 的 engines.node 不是 >=N 形态（读到 ${JSON.stringify(spec)}）—— 页面上的 Node 下限没法现算`,
    );
  }

  return { version: pkg.version, private: pkg.private === true, node: `≥${match[1]}` };
}

/* ---------- 文档：路径、slug、链接改写 ---------- */

/** docs/usage-guide.md → usage-guide；README.md → ''（挂在 /docs/<repo>/）；deploy/README.md → deploy */
function docSlug(relPath) {
  const parts = relPath.replace(/\.md$/, '').split('/');
  if (parts[0] === 'docs') parts.shift();
  if (parts[parts.length - 1].toLowerCase() === 'readme') parts.pop();
  return parts
    .map((part) => part.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
    .filter(Boolean)
    .join('/');
}

const docPath = (layerId, relPath) => {
  const slug = docSlug(relPath);
  return `/docs/${layerId}/${slug ? `${slug}/` : ''}`;
};

/** 相对链接解析成仓内路径：docs/a.md + ../README.md → README.md */
function resolveRelative(fromRelPath, href) {
  const segments = fromRelPath.split('/').slice(0, -1);
  for (const part of href.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') segments.pop();
    else segments.push(part);
  }
  return segments.join('/');
}

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="4" fill="#0a0a0b"/>
  <path d="M9 23 16 9l7 14" fill="none" stroke="#34cbe0" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M12.2 18.4h7.6" stroke="#34cbe0" stroke-width="2.2" stroke-linecap="round"/>
</svg>
`;

function main() {
  const layers = LAYERS.map((layer) => ({ ...layer, ...readFacts(layer) }));

  // ① 先建文档索引（渲染期改写链接需要知道「哪些目标我们自己有页面」）
  const docIndex = new Map();
  for (const layer of layers) {
    for (const relPath of layer.docs) {
      docIndex.set(`${layer.id}:${relPath}`, docPath(layer.id, relPath));
    }
  }
  const pathOwners = new Map();
  for (const [key, path] of docIndex) {
    if (pathOwners.has(path)) {
      fail(`文档 slug 撞车：${pathOwners.get(path)} 与 ${key} 都落到 ${path} —— 换文件名或加目录层级`);
    }
    pathOwners.set(path, key);
  }

  // ② 渲染每篇文档
  const makeResolver = (layer, relPath) => (href, kind) => {
    if (/^(https?:|mailto:|#|\/\/)/.test(href)) return href;

    const hashIndex = href.indexOf('#');
    const pathPart = hashIndex === -1 ? href : href.slice(0, hashIndex);
    const fragment = hashIndex === -1 ? '' : href.slice(hashIndex);
    const target = resolveRelative(relPath, pathPart);

    if (kind === 'image') {
      // 图片随文档一起住本仓 content/，不再回源仓取
      return `https://raw.githubusercontent.com/migoric/agentia-site/${BRANCH}/content/${layer.id}/${target}`;
    }

    const own = docIndex.get(`${layer.id}:${target}`);
    if (own) return `${own}${fragment}`;

    // 不在我们的文档集里：指回源仓。文件还是目录按磁盘事实判，不靠扩展名猜。
    // 先看本仓 content（文档集之外的本地副本），再看源仓，两边都没有就当文件。
    const localCopy = join(CONTENT, layer.id, target);
    const abs = existsSync(localCopy) ? localCopy : join(SIBLINGS, layer.id, target);
    const isDir = existsSync(abs) && statSync(abs).isDirectory();
    return `${layer.repo}/${isDir ? 'tree' : 'blob'}/${BRANCH}/${target}${fragment}`;
  };

  for (const layer of layers) {
    layer.docsFiles = layer.docs.map((relPath) => {
      const file = join(CONTENT, layer.id, relPath);
      if (!existsSync(file)) {
        fail(`文档清单里的 content/${layer.id}/${relPath} 不存在 —— src/data.mjs 写了一个不存在的文件`);
      }

      const source = readFileSync(file, 'utf8');
      const heading = source.split('\n').find((line) => line.startsWith('# '));
      if (!heading) {
        fail(`content/${layer.id}/${relPath} 没有 H1 标题 —— 文档地图没法给它一行字，也不该退化成文件名`);
      }

      const rendered = renderMarkdown(source, { resolveHref: makeResolver(layer, relPath) });
      // 文档自己的 H1 变成页面标题，正文里去掉，避免同一页两个 h1
      const body = rendered.html.replace(/^<h1[^>]*>[\s\S]*?<\/h1>\n?/, '');

      return {
        rel: relPath,
        source,
        title: heading.replace(/^#\s+/, '').replace(/[*`]/g, '').trim(),
        path: docPath(layer.id, relPath),
        // 「原文」现在就在本仓：链接指向 content/ 下的那一份，而不是源仓
        sourceUrl: `${SITE.repo}/blob/${BRANCH}/content/${layer.id}/${relPath}`,
        body,
        headings: rendered.headings.filter((h) => h.level === 2 || h.level === 3),
      };
    });
  }

  const docPages = layers.flatMap((layer) =>
    layer.docsFiles.map((doc) => ({ layer, doc })),
  );

  const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8');
  const locales = [
    { t: zh, other: en },
    { t: en, other: zh },
  ];
  const written = [];
  const canonicalPaths = [];

  // 内容指纹：站点的可索引产物全由这些输入决定。改文档、改版本、改 engines 都会变，
  // 于是「改了仓里的文档却没重建」可以被 check 与 CI 当场发现。
  const digest = createHash('sha256');
  for (const layer of layers) {
    digest.update(`${layer.id}\n${layer.version}\n${layer.node}\n${layer.private}\n`);
    for (const doc of layer.docsFiles) {
      digest.update(`${doc.rel}\n${doc.source}\n`);
    }
  }
  const content = digest.digest('hex').slice(0, 16);
  const sources = layers.map((l) => gitShort(join(SIBLINGS, l.id)) ?? 'nogit').join('/');
  const stamp = `site=${SITE_SHA} src=${sources} content=${content}`;

  const pageListFor = (t) => [
    { pageId: 'home', key: '', title: t.meta.home, description: t.home.lede },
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
    { pageId: 'start', key: 'start', title: `${t.meta.start} · Agentia`, description: t.start.lede },
    { pageId: 'docs', key: 'docs', title: `${t.meta.docs} · Agentia`, description: t.docs.lede },
    { pageId: '404', key: '404', title: t.meta.notFound, description: t.notFound.lede },
  ];

  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });

  const mergedZh = {
    ...zh,
    otherPrefix: en.prefix,
    otherHtmlLang: en.htmlLang,
    otherLangLabel: en.langShort,
    otherLangHint: en.langName,
  };

  // ③ 双语站点页面
  for (const { t, other } of locales) {
    const merged = {
      ...t,
      // 切换器显示的是「目标语言」的名字：中文页显示 EN，英文页显示 中
      otherPrefix: other.prefix,
      otherHtmlLang: other.htmlLang,
      otherLangLabel: other.langShort,
      otherLangHint: other.langName,
    };

    for (const page of pageListFor(t)) {
      const localPath =
        page.pageId === '404' ? `${t.prefix}/404.html` : pagePath(t.prefix, page.key);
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
        build: stamp,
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

  // ④ 文档页（中文正文，只生成一次；英文站的文档地图链到这里）
  for (const { layer, doc } of docPages) {
    const html = renderPage({
      pageId: 'doc',
      navKey: 'docs',
      langHref: '',
      hideLangSwitch: true,
      t: mergedZh,
      layers,
      css,
      build: stamp,
      layer,
      doc,
      title: `${doc.title} · ${layer.id}`,
      description: `${layer.name} 文档：${doc.title}`,
      canonical: `${SITE.origin}${doc.path}`,
      alternates: [],
    });

    const target = join(DIST, doc.path, 'index.html');
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
    written.push(join(doc.path, 'index.html'));
    canonicalPaths.push(doc.path);
  }

  canonicalPaths.sort();

  const pageTitles = [];
  for (const { t } of locales) {
    for (const page of pageListFor(t)) {
      if (page.pageId === '404') continue;
      pageTitles.push({ title: page.title, url: `${SITE.origin}${pagePath(t.prefix, page.key)}` });
    }
  }
  const docTitles = docPages.map(({ layer, doc }) => ({
    title: `${layer.id} · ${doc.title}`,
    url: `${SITE.origin}${doc.path}`,
  }));

  const llms = `# Agentia 生态 / Agentia ecosystem

> 三个仓，一套 agent 工程：引擎、判据层、业务宿主。本站是这套工程的文档真源：
> 产品文档正文住本仓 content/，页面在构建时渲染；版本与 Node 下限仍从三个仓的
> package.json 现读，不手抄。
> Three repos, one agent stack. This site is the documentation source of truth: doc
> bodies live in content/ and are rendered at build time; versions are read from each
> repo's package.json.

## 页面 / Pages

${pageTitles.map((p) => `- [${p.title}](${p.url})`).join('\n')}

## 文档 / Docs

${docTitles.map((p) => `- [${p.title}](${p.url})`).join('\n')}

## 仓库 / Repos

${layers.map((l) => `- [${l.name}](${l.repo}) — v${l.version}${l.private ? ' (not published)' : ''}`).join('\n')}
`;
  writeFileSync(join(DIST, 'llms.txt'), llms);
  written.push('llms.txt');

  writeFileSync(join(DIST, 'favicon.svg'), FAVICON);
  written.push('favicon.svg');

  // 手写/生成的静态资源（架构图 SVG 由 archify 导出后入库）
  const assetsDir = join(ROOT, 'src/assets');
  for (const file of readdirSync(assetsDir)) {
    mkdirSync(join(DIST, 'assets'), { recursive: true });
    writeFileSync(join(DIST, 'assets', file), readFileSync(join(assetsDir, file)));
    written.push(join('assets', file));
  }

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

# build: ${stamp}
`,
  );
  written.push('robots.txt');

  const versions = layers.map((l) => `${l.id} ${l.version}`).join(' · ');
  console.log(
    `✓ dist/ · ${written.length} 个文件 · ${canonicalPaths.length} 个可索引页面（站点 ${canonicalPaths.length - docPages.length} + 文档 ${docPages.length}）+ 2 个 404 · ${versions}`,
  );
  console.log(`  ${stamp}`);
}

main();
