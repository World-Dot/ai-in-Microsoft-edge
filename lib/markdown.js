/**
 * A small, dependency-free Markdown renderer.
 *
 * Model output is untrusted. Everything is HTML-escaped first, then a fixed
 * subset of Markdown is re-introduced. Links are restricted to http(s), which
 * keeps javascript: / data: URLs out of the side panel.
 */

const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const FENCE_RE = /^\s*(```+|~~~+)\s*([\w#+./-]*)\s*$/;
const HEADING_RE = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const HR_RE = /^\s{0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/;
const QUOTE_RE = /^\s{0,3}>\s?/;
const TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/;

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ESCAPE_MAP[character]);
}

function unescapeEntities(value) {
  return String(value)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function sanitizeHref(raw) {
  const value = unescapeEntities(String(raw || '').trim()).replace(/^<|>$/g, '');
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.href;
  } catch {
    return null;
  }
}

function renderEmphasis(text) {
  return text
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\n]+)__/g, '<strong>$1</strong>')
    .replace(/~~([^~\n]+)~~/g, '<del>$1</del>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/(^|[^_])_([^_\n]+)_(?!_)/g, '$1<em>$2</em>');
}

function renderInline(escaped) {
  const tokens = [];
  const stash = (html) => {
    const key = `\u0000${tokens.length}\u0000`;
    tokens.push(html);
    return key;
  };

  let text = escaped;

  // Inline code first so its contents are never treated as Markdown.
  text = text.replace(/`([^`\n]+)`/g, (_match, code) => stash(`<code>${code}</code>`));

  // [label](url) links.
  text = text.replace(
    /\[([^\]\n]+)\]\(\s*([^)\s]+)(?:\s+[^)]*)?\s*\)/g,
    (match, label, url) => {
      const href = sanitizeHref(url);
      if (!href) return match;
      const safeLabel = renderEmphasis(label);
      return stash(
        `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`,
      );
    },
  );

  // Bare URLs.
  text = text.replace(
    /(^|[\s(（])(https?:\/\/[^\s<）)，。；：！？、"']+)/g,
    (match, prefix, rawUrl) => {
      const trimmed = rawUrl.replace(/[.,;:!?，。；：！？、]+$/, '');
      const trailing = rawUrl.slice(trimmed.length);
      const href = sanitizeHref(trimmed);
      if (!href) return match;
      return (
        prefix +
        stash(
          `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${trimmed}</a>`,
        ) +
        trailing
      );
    },
  );

  text = renderEmphasis(text);
  return text.replace(/\u0000(\d+)\u0000/g, (_match, index) => tokens[Number(index)] ?? '');
}

function splitTableRow(line) {
  let row = line.trim();
  if (row.startsWith('|')) row = row.slice(1);
  if (row.endsWith('|')) row = row.slice(0, -1);
  return row.split('|').map((cell) => cell.trim());
}

function tableAlignment(cell) {
  const left = cell.startsWith(':');
  const right = cell.endsWith(':');
  if (left && right) return 'center';
  if (right) return 'right';
  if (left) return 'left';
  return '';
}

function startsBlock(line, nextLine) {
  return (
    FENCE_RE.test(line) ||
    HEADING_RE.test(line) ||
    HR_RE.test(line) ||
    QUOTE_RE.test(line) ||
    LIST_RE.test(line) ||
    (line.includes('|') && nextLine != null && TABLE_SEP_RE.test(nextLine))
  );
}

function collectList(lines, start) {
  const items = [];
  let index = start;
  let current = null;

  while (index < lines.length) {
    const line = lines[index];

    if (/^\s*$/.test(line)) {
      let lookahead = index + 1;
      while (lookahead < lines.length && /^\s*$/.test(lines[lookahead])) lookahead += 1;
      if (lookahead < lines.length && LIST_RE.test(lines[lookahead])) {
        index = lookahead;
        continue;
      }
      break;
    }

    const match = line.match(LIST_RE);
    if (match) {
      const indent = match[1].replace(/\t/g, '    ').length;
      current = {
        indent,
        ordered: /^\d/.test(match[2]),
        text: match[3],
      };
      items.push(current);
      index += 1;
      continue;
    }

    // Indented continuation of the previous list item.
    if (current && /^\s+/.test(line) && !startsBlock(line.trim(), lines[index + 1])) {
      current.text += `\n${line.trim()}`;
      index += 1;
      continue;
    }

    break;
  }

  return { items, next: index };
}

function buildList(items, start, indent) {
  const ordered = items[start].ordered;
  const list = { type: ordered ? 'ol' : 'ul', items: [] };
  let index = start;

  while (
    index < items.length &&
    items[index].indent === indent &&
    items[index].ordered === ordered
  ) {
    const node = { text: items[index].text, children: [] };
    list.items.push(node);
    index += 1;

    while (index < items.length && items[index].indent > indent) {
      const child = buildList(items, index, items[index].indent);
      node.children.push(child.list);
      index = child.next;
    }
  }

  return { list, next: index };
}

function renderListHtml(list) {
  let html = `<${list.type}>`;

  for (const node of list.items) {
    let text = node.text;
    let task = '';
    const taskMatch = text.match(/^\[([ xX])\]\s+/);
    if (taskMatch) {
      const checked = taskMatch[1].toLowerCase() === 'x';
      task = `<span class="md-task${checked ? ' is-checked' : ''}" aria-hidden="true">${
        checked ? '✓' : ''
      }</span> `;
      text = text.slice(taskMatch[0].length);
    }

    const inner = renderInline(escapeHtml(text).replace(/\n/g, '<br>'));
    const children = node.children.map(renderListHtml).join('');
    html += `<li${taskMatch ? ' class="md-task-item"' : ''}>${task}${inner}${children}</li>`;
  }

  return `${html}</${list.type}>`;
}

function renderList(items) {
  let html = '';
  let index = 0;
  while (index < items.length) {
    const built = buildList(items, index, items[index].indent);
    html += renderListHtml(built.list);
    index = built.next;
  }
  return html;
}

function renderTable(lines, start) {
  const header = splitTableRow(lines[start]);
  const alignments = splitTableRow(lines[start + 1]).map(tableAlignment);
  const rows = [];
  let index = start + 2;

  while (
    index < lines.length &&
    !/^\s*$/.test(lines[index]) &&
    lines[index].includes('|')
  ) {
    rows.push(splitTableRow(lines[index]));
    index += 1;
  }

  const alignAttr = (column) => {
    const align = alignments[column];
    return align ? ` style="text-align:${align}"` : '';
  };

  let html = '<div class="md-table-wrap"><table><thead><tr>';
  header.forEach((cell, column) => {
    html += `<th${alignAttr(column)}>${renderInline(escapeHtml(cell))}</th>`;
  });
  html += '</tr></thead><tbody>';

  for (const row of rows) {
    html += '<tr>';
    header.forEach((_headerCell, column) => {
      const cell = row[column] ?? '';
      html += `<td${alignAttr(column)}>${renderInline(escapeHtml(cell))}</td>`;
    });
    html += '</tr>';
  }

  html += '</tbody></table></div>';
  return { html, next: index };
}

function renderCodeBlock(lines, start, options = {}) {
  const match = lines[start].match(FENCE_RE);
  const fence = match[1];
  const language = (match[2] || '').trim();
  const content = [];
  let index = start + 1;
  let closed = false;

  while (index < lines.length) {
    const closing = lines[index].match(/^\s*(`{3,}|~{3,})\s*$/);
    if (closing && closing[1][0] === fence[0] && closing[1].length >= fence.length) {
      closed = true;
      index += 1;
      break;
    }
    content.push(lines[index]);
    index += 1;
  }

  const label = language || 'text';
  const copyLabel = options.copyLabel || '复制';
  const copyTitle = options.copyTitle || '复制代码';
  const html =
    `<div class="md-code" data-lang="${escapeHtml(language)}">` +
    `<div class="md-code-head"><span>${escapeHtml(label)}</span>` +
    `<button type="button" class="md-code-copy" data-copy-code title="${escapeHtml(copyTitle)}">${escapeHtml(copyLabel)}</button></div>` +
    `<pre><code>${escapeHtml(content.join('\n'))}</code></pre>` +
    `</div>`;

  return { html, next: index, closed };
}

/**
 * Render Markdown to safe HTML.
 * @param {string} source
 * @returns {string}
 */
export function renderMarkdown(source, options = {}) {
  if (!source) return '';

  const lines = String(source).replace(/\r\n?/g, '\n').split('\n');
  const output = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (/^\s*$/.test(line)) {
      index += 1;
      continue;
    }

    if (FENCE_RE.test(line)) {
      const block = renderCodeBlock(lines, index, options);
      output.push(block.html);
      index = block.next;
      continue;
    }

    const heading = line.match(HEADING_RE);
    if (heading) {
      const level = heading[1].length;
      output.push(`<h${level}>${renderInline(escapeHtml(heading[2]))}</h${level}>`);
      index += 1;
      continue;
    }

    if (HR_RE.test(line)) {
      output.push('<hr>');
      index += 1;
      continue;
    }

    if (QUOTE_RE.test(line)) {
      const inner = [];
      while (index < lines.length && QUOTE_RE.test(lines[index])) {
        inner.push(lines[index].replace(QUOTE_RE, ''));
        index += 1;
      }
      output.push(`<blockquote>${renderMarkdown(inner.join('\n'))}</blockquote>`);
      continue;
    }

    if (line.includes('|') && index + 1 < lines.length && TABLE_SEP_RE.test(lines[index + 1])) {
      const table = renderTable(lines, index);
      output.push(table.html);
      index = table.next;
      continue;
    }

    if (LIST_RE.test(line)) {
      const list = collectList(lines, index);
      output.push(renderList(list.items));
      index = list.next;
      continue;
    }

    // Paragraph: collect until a blank line or the start of another block.
    const paragraph = [];
    while (index < lines.length) {
      const current = lines[index];
      if (/^\s*$/.test(current)) break;
      if (paragraph.length > 0 && startsBlock(current, lines[index + 1])) break;
      paragraph.push(current);
      index += 1;
    }

    if (paragraph.length === 0) {
      index += 1;
      continue;
    }

    const escaped = escapeHtml(paragraph.join('\n')).replace(/\n/g, '<br>');
    output.push(`<p>${renderInline(escaped)}</p>`);
  }

  return output.join('\n');
}
