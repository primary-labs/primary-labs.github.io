// Reading Markdown and page HTML line by line, keeping line numbers for the reports.
'use strict';

// Every line with its number and, inside a fenced block, the block it belongs to.
function lines(text) {
  const out = [];
  let block = null;
  text.split('\n').forEach((raw, i) => {
    const fence = raw.match(/^\s*(```|~~~)\s*([\w-]*)/);
    if (fence && (!block || fence[1] === block.fence)) {
      if (block) block = null;
      else block = { fence: fence[1], lang: fence[2].toLowerCase(), start: i + 1, lines: [] };
      out.push({ n: i + 1, text: raw, fence: true, block: null });
      return;
    }
    if (block) block.lines.push({ n: i + 1, text: raw });
    out.push({ n: i + 1, text: raw, fence: false, block });
  });
  return out;
}

function blocks(text) {
  const seen = new Set();
  for (const l of lines(text)) if (l.block) seen.add(l.block);
  return [...seen];
}

// Lines outside fenced blocks and HTML comments.
function proseLines(text) {
  let comment = false;
  const out = [];
  for (const l of lines(text)) {
    if (l.fence || l.block) continue;
    let t = l.text;
    if (comment) {
      const end = t.indexOf('-->');
      if (end === -1) continue;
      t = ' '.repeat(end + 3) + t.slice(end + 3);
      comment = false;
    }
    t = t.replace(/<!--.*?-->/g, blank);
    const open = t.indexOf('<!--');
    if (open !== -1) { t = t.slice(0, open); comment = true; }
    out.push({ n: l.n, text: t });
  }
  return out;
}

function inlineCode(line) {
  return [...line.matchAll(/(`+)(.+?)\1/g)].map((m) => m[2].trim());
}

const blank = (s) => s.replace(/[^\n]/g, ' ');

// The words a reader sees: inline code, link targets and bare URLs blanked out, columns kept.
function maskCode(line) {
  return line
    .replace(/(`+)(.+?)\1/g, blank)
    .replace(/\]\([^)]*\)/g, (m) => ']' + blank(m.slice(1)))
    .replace(/https?:\/\/\S+/g, blank);
}

function headings(text) {
  return proseLines(text).filter((l) => /^#{1,6}\s/.test(l.text)).map((l) => ({ n: l.n, text: l.text.replace(/^#+\s*/, '') }));
}

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…', middot: '·'
};
function decode(s) {
  return s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => {
    if (/^#x/i.test(e)) return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e[0] === '#') return String.fromCodePoint(parseInt(e.slice(1), 10));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

// The text of a page, one entry per source line: tags, drawings and comments removed.
function htmlText(html) {
  const text = html
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/<(svg|script|style|template)\b[\s\S]*?<\/\1>/gi, blank)
    .replace(/<[^>]*>/g, blank);
  return text.split('\n').map((t, i) => ({ n: i + 1, text: decode(t) }));
}

function htmlHeadings(html) {
  const out = [];
  for (const m of html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)) {
    const text = decode(m[1].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (text) out.push({ n: html.slice(0, m.index).split('\n').length, text });
  }
  return out;
}

module.exports = { blocks, proseLines, inlineCode, maskCode, headings, htmlText, htmlHeadings };
