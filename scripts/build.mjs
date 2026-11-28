#!/usr/bin/env node
// 构建：把 src/ 与三个兄弟仓的 package.json 拼成纯静态 dist/。
//
// 三条刻意的约束：
// ① 版本号**不写死**、也不从 npm 拉 —— 只读兄弟仓的 package.json（构建机必须与三仓同级）。
//    读不到就报错退出，绝不退化成「unknown」：一个写着 unknown 的页面比没页面更坏。
// ② data.mjs 里的包名 / 是否 private，必须与 package.json 对得上 —— 对不上说明
//    「页面上说未发布、npm 上却能装」这类漂移已经发生，构建期就掐掉。
// ③ 产物是确定性的（构建戳只取 GITHUB_SHA 或字面量 local），同一输入两次构建字节相同。

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYERS, SITE } from '../src/data.mjs';
import { render } from '../src/template.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SIBLINGS = resolve(ROOT, '..');
const DIST = join(ROOT, 'dist');
const BUILD = process.env.GITHUB_SHA ? process.env.GITHUB_SHA.slice(0, 7) : 'local';

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

/** 读一个兄弟仓的版本，并当场核对 data.mjs 里写的那几件事。 */
function readSibling(layer) {
  const file = join(SIBLINGS, layer.id, 'package.json');
  if (!existsSync(file)) {
    fail(
      `找不到 ${layer.id}/package.json —— 本仓必须与 agentia / agentia-harness / agentia-service 同级（当前找的是 ${file}）`,
    );
  }

  let pkg;
  try {
    pkg = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`${layer.id}/package.json 不是合法 JSON：${error.message}`);
  }

  if (pkg.name !== layer.name) {
    fail(
      `包名对不上：${layer.id}/package.json 里是 ${pkg.name}，src/data.mjs 写的是 ${layer.name}`,
    );
  }

  if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    fail(`${layer.id}/package.json 的 version 不是 x.y.z 形态：${JSON.stringify(pkg.version)}`);
  }

  const isPrivate = pkg.private === true;
  if (isPrivate !== (layer.visibility === 'private')) {
    fail(
      `${layer.id} 的可见性与事实不符：package.json private=${isPrivate}，src/data.mjs 标的是 ${layer.visibility}`,
    );
  }

  return { version: pkg.version, private: isPrivate };
}

function favicon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="4" fill="#0a0a0b"/>
  <path d="M9 23 16 9l7 14" fill="none" stroke="#34cbe0" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M12.2 18.4h7.6" stroke="#34cbe0" stroke-width="2.2" stroke-linecap="round"/>
</svg>
`;
}

function llmsTxt(layers) {
  const lines = layers.map(
    (l) => `- [${l.name}](${l.repo}) — ${l.role} · v${l.version}：${l.zh}`,
  );
  return `# Agentia 生态

> 三个仓，一套 agent 工程。本页只做路由，正文在各仓真源。

${lines.join('\n')}
`;
}

function main() {
  const layers = LAYERS.map((layer) => {
    const { version } = readSibling(layer);
    return { ...layer, version };
  });

  const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8');
  const site = { ...SITE };
  const html = render({ site, layers, css, build: BUILD });

  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });

  const files = new Map([
    ['index.html', html],
    ['favicon.svg', favicon()],
    ['llms.txt', llmsTxt(layers)],
    [
      'sitemap.xml',
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${site.origin}/</loc>
  </url>
</urlset>
`,
    ],
    [
      'robots.txt',
      `User-agent: *
Allow: /

Sitemap: ${site.origin}/sitemap.xml
`,
    ],
  ]);

  for (const [name, content] of files) writeFileSync(join(DIST, name), content);

  const versions = layers.map((l) => `${l.id} ${l.version}`).join(' · ');
  console.log(`✓ dist/ · ${files.size} 个文件 · 3 个项目（${versions}）· build ${BUILD}`);
}

main();
