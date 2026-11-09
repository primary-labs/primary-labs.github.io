// Prose findings for one doc or page. Code, paths and URLs are skipped: only words a reader sees.
'use strict';
const R = require('./prose_rules');
const md = require('./markdown');

// Every match, whether or not the rule's pattern has the g flag.
function each(re, text) {
  const all = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  return [...text.matchAll(all)].map((m) => m[0]);
}

function lintLine(text, { emoji }) {
  const out = [];
  for (const [re, advice] of R.PLAINER) for (const m of each(re, text)) out.push(`"${m}": ${advice}`);
  for (const re of R.PUFFERY) for (const m of each(re, text)) out.push(`"${m}": say what it does instead`);
  for (const re of R.FILLER_PHRASES) for (const m of each(re, text)) out.push(`"${m}": cut it and say the thing`);
  for (const m of each(R.FILLER_WORDS, text)) out.push(`"${m}": cut it`);
  for (const { pattern, right } of R.NAMES) {
    for (const m of each(pattern, text)) if (m !== right) out.push(`"${m}": write ${right}`);
  }
  if (R.EM_DASH.test(text)) out.push('em dash: use a colon, comma or period');
  if (emoji && R.EMOJI.test(text)) out.push('emoji: use words (emoji belong only in a lab, as pictures)');
  // One space only: on a page, removed tags leave wide gaps between words from different elements.
  for (const m of each(/\b([A-Za-z]+) \1\b/i, text)) out.push(`"${m}": doubled word`);
  return out;
}

// "How It Plays" reads like a headline; the docs use sentence case.
function lintHeading(text, proper) {
  const words = text.replace(/[`*_]/g, '').split(/\s+/).slice(1).map((w) => w.replace(/[^\w']+$/, ''));
  const caps = words.filter((w) => /^[A-Z][a-z']+$/.test(w) && !proper.has(w));
  return caps.length >= 2 ? [`heading "${text}": use sentence case (capitals for the first word and names only)`] : [];
}

function lint(lines, headings, opts) {
  const proper = new Set([...R.PROPER, ...opts.labNames.flatMap((n) => n.split(/\s+/))]);
  const out = [];
  for (const l of lines) for (const message of lintLine(md.maskCode(l.text), opts)) out.push({ line: l.n, message });
  for (const h of headings) for (const message of lintHeading(h.text, proper)) out.push({ line: h.n, message });
  return out;
}

const lintMarkdown = (text, opts) => lint(md.proseLines(text), md.headings(text), { ...opts, emoji: true });
// Pages may show emoji as pictures (Monster Math's monsters), so only docs are checked for them.
const lintHtml = (html, opts) => lint(md.htmlText(html), md.htmlHeadings(html), { ...opts, emoji: false });

module.exports = { lintMarkdown, lintHtml, lintLine, lintHeading };
