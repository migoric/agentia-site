#!/usr/bin/env node
// 对账：dist/ 里那一页必须仍然说着三个仓的**当下事实**。
//
// 它独立重算一遍版本（不 import build.mjs 的函数），所以「改了 package.json 却没重建」
// 会在这里红，而不是在浏览器里悄悄显示旧版本。
//
// 刻意检查的四类事（每类都对应一种真实会发生的坏法）：
// ① 版本 / 包名对账 —— 各仓 bump 后页面停在旧版本，且没有任何信号；
// ② 私包不得被写成可安装 —— agentia-service 是 private，页面上出现 `npm i` / `npx` /
//    npmjs 链接，读者照着装会拿到 404（agentia 仓已经为同类文字建过守卫）；
// ③ 链接形态 —— 相对链接在子路径下会断；http 链接会触发混合内容；
// ④ 产物自证 —— sitemap / robots / llms 互相指对侧，且「检查确实跑了 3 个项目」有下限。

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYERS, SITE } from '../src/data.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SIBLINGS = resolve(ROOT, '..');
const DIST = join(ROOT, 'dist');

const failures = [];

/** @param {string} name 检查项名 @param {string} detail 失败时说清楚「差在哪」 */
function expect(name, ok, detail) {
  if (ok) {
    console.log(`  ✓ ${name}`);
    return;
  }
  failures.push(`${name} —— ${detail}`);
  console.log(`  ✖ ${name} —— ${detail}`);
}

function readDist(file) {
  const path = join(DIST, file);
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

function siblingVersion(layer) {
  const file = join(SIBLINGS, layer.id, 'package.json');
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8')).version ?? null;
  } catch {
    return null;
  }
}

function main() {
  console.log('检查 dist/ 与三个仓的当下事实：');

  const html = readDist('index.html');
  if (html === null) {
    console.error('✖ 没有 dist/index.html —— 先跑 `npm run build`');
    process.exit(1);
  }

  // ① 版本 / 包名对账
  let verified = 0;
  for (const layer of LAYERS) {
    const version = siblingVersion(layer);
    expect(
      `${layer.id} 的版本对账（页面 v${version ?? '?'}）`,
      version !== null && html.includes(`v<b>${version}</b>`),
      version === null
        ? `读不到 ${layer.id}/package.json`
        : `页面里没有 v<b>${version}</b> —— 多半是 ${layer.id} bump 之后没重建`,
    );
    expect(`${layer.id} 的包名在场`, html.includes(layer.name), `页面里找不到 ${layer.name}`);
    verified += 1;
  }
  expect(
    '版本对账确实跑了 3 个项目（防真空）',
    verified === 3,
    `只对账了 ${verified} 个项目 —— src/data.mjs 的 LAYERS 数量变了？`,
  );

  // ② 私包不得被写成可安装
  const privateLayers = LAYERS.filter((l) => l.visibility === 'private');
  for (const layer of privateLayers) {
    const escapedName = layer.name.replace(/[/.-]/g, (c) => `\\${c}`);
    const installForms = [
      new RegExp(`npm\\s+(?:i|install|add)[^\\n<]*${escapedName}`),
      new RegExp(`npx[^\\n<]*${escapedName}`),
      new RegExp(`npmjs\\.com/package/${escapedName}`),
    ];
    expect(
      `${layer.id} 没有被写成可安装（不发 npm）`,
      installForms.every((re) => !re.test(html)),
      `页面里出现了 ${layer.name} 的 npm 安装形态，但它是 private —— 读者会拿到 404`,
    );
  }
  expect(
    '私包写清了怎么拿到它',
    html.includes('不发 npm') && html.includes('git clone') && html.includes('docker compose'),
    '缺「不发 npm / git clone / docker compose」中的一项：读者知道装不了，但不知道该怎么取',
  );

  // ③ 链接形态
  const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  const badHrefs = hrefs.filter((h) => !h.startsWith('https://') && !h.startsWith('/'));
  expect(
    `${hrefs.length} 条链接全部是 https:// 或站内绝对路径`,
    hrefs.length > 0 && badHrefs.length === 0,
    badHrefs.length ? `这些不是绝对地址：${badHrefs.join(', ')}` : '页面里一条链接都没有',
  );
  expect(
    '链接数下限（防解析器退化成 0 命中）',
    hrefs.length >= 12,
    `只抽到 ${hrefs.length} 条——低于 12 说明链接被删或模板坏了`,
  );

  // ④ 产物自证
  const placeholders = ['undefined', 'NaN', 'TODO', '待填'].filter((t) => html.includes(t));
  expect('没有占位符 / 空值漏到页面上', placeholders.length === 0, placeholders.join(', '));

  const sitemap = readDist('sitemap.xml');
  const locs = sitemap ? [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]) : [];
  expect(
    'sitemap 只有一条 loc，且就是站根',
    locs.length === 1 && locs[0] === `${SITE.origin}/`,
    sitemap === null ? '没有 sitemap.xml' : `loc 实际是 ${JSON.stringify(locs)}`,
  );

  const robots = readDist('robots.txt');
  expect(
    'robots 允许抓取并指到 sitemap',
    robots !== null &&
      robots.includes('Allow: /') &&
      robots.includes(`Sitemap: ${SITE.origin}/sitemap.xml`),
    robots === null ? '没有 robots.txt' : '缺 Allow: / 或 Sitemap 行',
  );

  const llms = readDist('llms.txt');
  const missingRepos = LAYERS.filter((l) => !llms?.includes(l.repo)).map((l) => l.repo);
  expect(
    'llms.txt 登记了三个仓的仓库地址',
    llms !== null && missingRepos.length === 0,
    llms === null ? '没有 llms.txt' : `缺：${missingRepos.join(', ')}`,
  );

  const favicon = readDist('favicon.svg');
  expect('favicon.svg 在场且非空', Boolean(favicon && favicon.includes('<svg')));

  if (failures.length > 0) {
    console.error(`\n✖ ${failures.length} 项没通过：`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log(`\n✓ 全绿：3/3 版本对账 · ${hrefs.length} 条链接 · 5 个产物一致`);
}

main();
