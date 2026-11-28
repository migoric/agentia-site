#!/usr/bin/env node
// 本地预览：把 dist/ 用 node:http 发出去，不引任何依赖。
// 目录 → index.html；没有扩展名的路径先试目录，再试同名文件；都不中回 404.html（状态码 404）。
// 本仓没有 dev server：改完源码要重跑 `npm run build`。

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = Number(process.env.PORT ?? 4321);
const HOST = process.env.HOST ?? '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

async function tryFile(path) {
  try {
    return await readFile(path);
  } catch {
    return null;
  }
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' }).end('method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('bad request');
    return;
  }

  const safe = resolve(ROOT, `.${normalize(pathname)}`);
  if (safe !== ROOT && !safe.startsWith(ROOT + sep)) {
    res.writeHead(403).end('forbidden');
    return;
  }

  const candidates = pathname.endsWith('/')
    ? [join(safe, 'index.html')]
    : extname(pathname)
      ? [safe]
      : [join(safe, 'index.html'), safe];

  for (const target of candidates) {
    const body = await tryFile(target);
    if (body !== null) {
      res.writeHead(200, {
        'content-type': MIME[extname(target)] ?? 'application/octet-stream',
        'cache-control': 'no-store',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }
  }

  const notFound = await tryFile(join(ROOT, '404.html'));
  res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
  res.end(req.method === 'HEAD' ? undefined : (notFound ?? '404'));
});

server.listen(PORT, HOST, () => {
  console.log(`→ http://${HOST}:${PORT}（dist/；改源码后重跑 npm run build）`);
});
