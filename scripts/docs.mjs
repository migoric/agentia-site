#!/usr/bin/env node
// 文档同步：从三个兄弟仓把 docs 清单里的 Markdown 拉进本仓 content/，并做漂移对账。
//
// 背景：本站的文档正文原先在构建时从 ../<id>/ 现读，正文真源在三个仓里。现在改成
// 本仓持有正文（content/<layer>/<relPath>，与仓内相对路径一一对应），于是构建不再依赖
// 兄弟仓的 Markdown —— 只有版本 / engines / private 这三类事实还从 package.json 现读。
//
// 两个动作：
//   node scripts/docs.mjs --import   从兄弟仓拉一遍（幂等，内容相同就跳过）
//   node scripts/docs.mjs --check    对账：本仓副本与兄弟仓那份是否一致
//
// --check 是过渡期的守卫：兄弟仓还留着同样的文件，两边都能改，不比对就会悄悄分叉
// （这正是本站 README 原先担心的「改了这里忘了那里」）。等兄弟仓删掉 docs/ 之后，
// 这个动作自然退化成「没有可比对象」，届时可以移除。

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYERS } from '../src/data.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SIBLINGS = process.env.SIBLINGS_ROOT ? resolve(process.env.SIBLINGS_ROOT) : resolve(ROOT, '..');
const CONTENT = join(ROOT, 'content');

const MODE = process.argv.includes('--import') ? 'import' : 'check';

const sha = (text) => createHash('sha256').update(text).digest('hex').slice(0, 12);

/** content/<layer>/<relPath> —— relPath 与仓内路径一一对应，链接改写逻辑才不用改。 */
const localPath = (layerId, relPath) => join(CONTENT, layerId, relPath);
const repoPath = (layerId, relPath) => join(SIBLINGS, layerId, relPath);

function main() {
  const rows = [];
  let imported = 0;
  let skipped = 0;
  const missingLocal = [];
  const drifted = [];
  const missingRepo = [];

  for (const layer of LAYERS) {
    for (const rel of layer.docs) {
      const local = localPath(layer.id, rel);
      const repo = repoPath(layer.id, rel);
      const key = `${layer.id}/${rel}`;

      if (MODE === 'import') {
        if (!existsSync(repo)) {
          missingRepo.push(key);
          continue;
        }
        const source = readFileSync(repo);
        if (existsSync(local) && readFileSync(local).equals(source)) {
          skipped += 1;
          continue;
        }
        mkdirSync(dirname(local), { recursive: true });
        writeFileSync(local, source);
        imported += 1;
        rows.push(`  + ${key}`);
        continue;
      }

      // --check：本仓副本必须存在；兄弟仓那份若在，必须逐字相同
      if (!existsSync(local)) {
        missingLocal.push(key);
        continue;
      }
      if (!existsSync(repo)) {
        missingRepo.push(key);
        continue;
      }
      const a = readFileSync(local, 'utf8');
      const b = readFileSync(repo, 'utf8');
      if (a !== b) drifted.push(`${key}（本仓 ${sha(a)} / 仓内 ${sha(b)}）`);
    }
  }

  if (MODE === 'import') {
    for (const row of rows) console.log(row);
    console.log(
      `✓ 导入完成：新增/更新 ${imported} 篇，已一致跳过 ${skipped} 篇` +
        (missingRepo.length ? `；源仓缺 ${missingRepo.length} 篇：${missingRepo.join(', ')}` : ''),
    );
    if (missingRepo.length) process.exit(1);
    return;
  }

  const total = LAYERS.reduce((n, l) => n + l.docs.length, 0);
  let bad = 0;
  if (missingLocal.length) {
    bad += 1;
    console.error(`✖ 本仓缺 ${missingLocal.length} 篇：${missingLocal.join(', ')}`);
  }
  if (drifted.length) {
    bad += 1;
    console.error(`✖ ${drifted.length} 篇与兄弟仓那份不一致：`);
    for (const d of drifted) console.error(`  - ${d}`);
    console.error('  两边都能改就会分叉。要么 npm run docs:import 以仓内为准覆盖本仓，');
    console.error('  要么先决定正文该住哪一边 —— 不要让它停在「两边都改过」的状态。');
  }
  if (bad) process.exit(1);

  console.log(
    `✓ 文档对账通过：${total} 篇本仓都有，` +
      (missingRepo.length
        ? `${total - missingRepo.length} 篇与仓内逐字相同（${missingRepo.length} 篇无源仓可比）`
        : '且与仓内逐字相同'),
  );
}

main();
