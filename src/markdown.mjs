// 极简 Markdown 渲染器：只覆盖三个仓文档里**实际出现**的构造（先数过再写）：
// ATX 标题、围栏代码块、GFM 表格、有序/无序列表（含 2 空格嵌套）、引用块、分隔线、
// 段落，以及行内：代码、粗体/斜体、行内图片、行内链接、引用式链接、锚点链接。
//
// 刻意不支持：HTML 块、setext 标题、脚注、删除线、任务列表交互（文档里都没有）。
// 遇到不认识的构造就按段落输出 —— 宁可显示得朴素，也不静默吞内容。
//
// 所有文本先转义再加标记：文档里 `Promise<T>`、`<script>` 这类内容必须原样显示。

const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const HR = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const QUOTE = /^ {0,3}>/;

/** GitHub 风格 slug：小写、去标点、空格转 -、重名加 -1。中文原样保留。 */
export function makeSlugger() {
  const seen = new Map();
  return (raw) => {
    const text = plainText(raw)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, '')
      .replace(/\s+/g, '-');
    const base = text || 'section';
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };
}

function plainText(md) {
  return md
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*|__/g, '')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1$2')
    .replace(/<[^>]+>/g, '');
}

function indentOf(line) {
  return line.match(/^\s*/)[0].length;
}

/**
 * @param {string} source 原始 markdown
 * @param {{ resolveHref: (href: string, kind: 'link' | 'image') => string }} options
 * @returns {{ html: string, headings: { level: number, text: string, id: string }[] }}
 */
export function renderMarkdown(source, { resolveHref }) {
  const refs = new Map();
  for (const line of source.split('\n')) {
    const m = /^ {0,3}\[([^\]]+)\]:\s*(\S+)/.exec(line);
    if (m) refs.set(m[1].toLowerCase(), m[2]);
  }

  const slug = makeSlugger();
  const headings = [];

  const inline = (text) => renderInline(text, refs, resolveHref);

  const blocks = (lines) => {
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (!line.trim()) {
        i += 1;
        continue;
      }

      const fence = FENCE.exec(line);
      if (fence) {
        const marker = fence[1];
        const lang = fence[2].trim().split(/\s+/)[0];
        const body = [];
        i += 1;
        while (i < lines.length && !new RegExp(`^ {0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}\\s*$`).test(lines[i])) {
          body.push(lines[i]);
          i += 1;
        }
        i += 1; // 跨过收尾围栏
        const cls = lang ? ` class="language-${esc(lang)}"` : '';
        out.push(`<pre><code${cls}>${esc(body.join('\n'))}</code></pre>`);
        continue;
      }

      const heading = HEADING.exec(line);
      if (heading) {
        const level = heading[1].length;
        const id = slug(heading[2]);
        headings.push({ level, text: plainText(heading[2]), id });
        out.push(`<h${level} id="${esc(id)}">${inline(heading[2])}</h${level}>`);
        i += 1;
        continue;
      }

      if (/^ {0,3}\[[^\]]+\]:\s*\S+/.test(line)) {
        i += 1;
        continue;
      }

      if (HR.test(line)) {
        out.push('<hr>');
        i += 1;
        continue;
      }

      if (QUOTE.test(line)) {
        const body = [];
        while (i < lines.length) {
          if (QUOTE.test(lines[i])) {
            body.push(lines[i].replace(/^ {0,3}> ?/, ''));
            i += 1;
            continue;
          }
          if (!lines[i].trim() && i + 1 < lines.length && QUOTE.test(lines[i + 1])) {
            body.push('');
            i += 1;
            continue;
          }
          break;
        }
        out.push(`<blockquote>${blocks(body).join('\n')}</blockquote>`);
        continue;
      }

      const table = tryTable(lines, i, inline);
      if (table) {
        out.push(table.html);
        i = table.next;
        continue;
      }

      if (LIST_ITEM.test(line)) {
        const list = parseList(lines, i, blocks, inline);
        out.push(list.html);
        i = list.next;
        continue;
      }

      // 段落：吃到空行或另一个块开始
      const para = [];
      while (i < lines.length) {
        const l = lines[i];
        if (!l.trim()) break;
        if (para.length > 0) {
          if (FENCE.test(l) || HEADING.test(l) || HR.test(l) || QUOTE.test(l) || LIST_ITEM.test(l)) break;
          if (tryTable(lines, i, inline)) break;
        }
        para.push(l.trim());
        i += 1;
      }
      out.push(`<p>${inline(para.join(' '))}</p>`);
    }

    return out;
  };

  return { html: blocks(source.split('\n')).join('\n'), headings };
}

/* ---------- 列表 ---------- */

function parseList(lines, start, blocks, inline) {
  const first = LIST_ITEM.exec(lines[start]);
  const baseIndent = first[1].length;
  const ordered = /^\d/.test(first[2]);
  const items = [];
  let i = start;

  while (i < lines.length) {
    const m = LIST_ITEM.exec(lines[i]);
    if (!m) break;
    const indent = m[1].length;
    if (indent < baseIndent) break;
    if (indent > baseIndent) break; // 嵌套项由所属 item 的内容递归处理
    if (/^\d/.test(m[2]) !== ordered) break; // 同层换列表类型 = 另一个列表

    const content = [m[3]];
    i += 1;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) {
        // 空行后如果还是这个列表的项/缩进内容，就继续；否则列表结束
        let k = i;
        while (k < lines.length && !lines[k].trim()) k += 1;
        if (k < lines.length) {
          const next = lines[k];
          const nextItem = LIST_ITEM.exec(next);
          const nextIndent = indentOf(next);
          if ((nextItem && nextIndent >= baseIndent) || nextIndent > baseIndent) {
            content.push('');
            i = k;
            continue;
          }
        }
        break;
      }
      const nested = LIST_ITEM.exec(line);
      if (nested && nested[1].length <= baseIndent) break;
      if (!nested && indentOf(line) <= baseIndent) break;
      content.push(line);
      i += 1;
    }

    items.push(content);
  }

  const tag = ordered ? 'ol' : 'ul';
  const inner = items
    .map((content) => {
      const body = blocks(content.map((line) => line.replace(new RegExp(`^\\s{0,${baseIndent + 2}}`), '')));
      // 纯文本项不要再套一层 <p>
      const flat = body.length === 1 && body[0].startsWith('<p>') ? body[0].slice(3, -4) : body.join('\n');
      return `<li>${flat}</li>`;
    })
    .join('\n');

  return { html: `<${tag}>\n${inner}\n</${tag}>`, next: i };
}

/* ---------- 表格 ---------- */

function splitRow(line) {
  const cells = [];
  let current = '';
  let escaped = false;
  let raw = line.trim();
  if (raw.startsWith('|')) raw = raw.slice(1);
  if (raw.endsWith('|')) raw = raw.slice(0, -1);
  for (const ch of raw) {
    if (escaped) {
      current += ch === '|' ? '|' : `\\${ch}`;
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '|') {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (escaped) current += '\\';
  cells.push(current.trim());
  return cells;
}

function tryTable(lines, i, inline) {
  const header = lines[i];
  const next = lines[i + 1] ?? '';
  if (!header.includes('|') || !/^\s*\|?[\s:-]+\|[\s:|-]*$/.test(next)) return null;

  const head = splitRow(header);
  const align = splitRow(next).map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    if (left) return 'left';
    return '';
  });

  const rows = [];
  let j = i + 2;
  while (j < lines.length && lines[j].includes('|') && lines[j].trim()) {
    rows.push(splitRow(lines[j]));
    j += 1;
  }

  const renderRow = (cells, tag, inline) =>
    `<tr>${cells
      .map((cell, index) => {
        const style = align[index] ? ` style="text-align:${align[index]}"` : '';
        return `<${tag}${style}>${inline(cell)}</${tag}>`;
      })
      .join('')}</tr>`;

  const html = `<div class="table-wrap"><table class="doc-table">
<thead>${renderRow(head, 'th', inline)}</thead>
<tbody>
${rows.map((row) => renderRow(row, 'td', inline)).join('\n')}
</tbody>
</table></div>`;

  return { html, next: j };
}

/* ---------- 行内 ---------- */

function renderInline(text, refs, resolveHref) {
  // token 表由最外层持有：链接标签里的图片/代码会把占位符嵌进更内层，
  // 若每层各自还原，内层会拿到 undefined（README 的 badge 链接就是这么炸的）。
  const tokens = [];
  let body = inlineCore(text, refs, resolveHref, tokens);
  // 还原要反复做到没有占位符为止：token 里可以再嵌 token（badge 链接 = 图片塞进链接标签），
  // String.replace 不会重扫替换结果，只做一遍会在正文里留下 NUL 占位符。
  for (let pass = 0; pass < 10 && body.includes('\u0000'); pass += 1) {
    body = body.replace(/\u0000(\d+)\u0000/g, (match, index) => tokens[Number(index)] ?? match);
  }
  return body;
}

function inlineCore(text, refs, resolveHref, tokens) {
  const token = (html) => {
    tokens.push(html);
    return `\u0000${tokens.length - 1}\u0000`;
  };

  let out = esc(text);

  // 行内代码
  out = out.replace(/(`+)([^`]*?)\1/g, (match, ticks, code) => token(`<code>${code}</code>`));

  // 转义字符（\* \_ \| \[ 等）
  out = out.replace(/\\([\\`*_{}[\]()#+\-.!|>])/g, (match, ch) => token(esc(ch)));

  // 行内图片
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (match, alt, src) =>
    token(
      `<img src="${esc(resolveHref(src, 'image'))}" alt="${esc(alt)}" loading="lazy" decoding="async">`,
    ),
  );

  // 行内链接
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (match, label, href) =>
    token(`<a href="${esc(resolveHref(href, 'link'))}">${inlineCore(label, refs, resolveHref, tokens)}</a>`),
  );

  // 引用式链接：[text][ref] / [text][] / [ref]
  out = out.replace(/\[([^\]]+)\]\[([^\]]*)\]/g, (match, label, ref) => {
    const target = refs.get((ref || label).toLowerCase());
    return target
      ? token(`<a href="${esc(resolveHref(target, 'link'))}">${inlineCore(label, refs, resolveHref, tokens)}</a>`)
      : match;
  });

  // 粗体 / 斜体（只处理行内，不跨行）
  out = out.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*\n]+?)\*/g, '$1<em>$2</em>');

  return out;
}
