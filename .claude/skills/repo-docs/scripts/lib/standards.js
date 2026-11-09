// The NYS standards a lab claims, read from each place that names them. A README claims a
// standard with a "- **CODE**: wording" bullet; prose such as "Not claimed: **1RF2a**" is not one.
'use strict';

// NYS codes: 1RF3c, KR7, NY-K.OA.2a. Common Core's RF.1.3b doesn't match.
const CODE = /\b(?:NY-)?(?:K|[1-8])\.?[A-Z]{1,3}\.?\d+[a-z]?\b/g;
// A claim: a bullet whose bold part is one code and nothing else.
const CLAIM = new RegExp(String.raw`^\s*[-*]\s+\*\*(${CODE.source})\*\*:`);
const codesIn = (text) => text.match(CODE) || [];
const lineAt = (text, index) => text.slice(0, index).split('\n').length;

function fromReadme(md) {
  const out = [];
  md.split('\n').forEach((l, i) => {
    const m = l.match(CLAIM);
    if (m) out.push({ code: m[1], n: i + 1 });
  });
  return out;
}

// The page's description: "... Aligned to NYS Next Generation ELA 1RF3c, 1RF4, 1R1 and 1R7."
function fromDescription(html) {
  const m = html.match(/<meta name="description" content="([^"]*)"/);
  if (!m) return null;
  const at = m[1].indexOf('Aligned to');
  return { codes: at === -1 ? [] : codesIn(m[1].slice(at)), n: lineAt(html, m.index) };
}

// The teacher notes' Standards section, when the page has one.
function fromNotes(html) {
  const m = html.match(/<h([23])\b[^>]*>\s*Standards\s*<\/h\1>([\s\S]*?)(?=<h[23]\b|$)/);
  return m ? { codes: codesIn(m[2].replace(/<[^>]*>/g, ' ')), n: lineAt(html, m.index) } : null;
}

// The home page entry: "Grade 1 · Reading · NYS 1RF3c, 1RF4, 1R1, 1R7".
function fromHome(html, slug) {
  for (const m of html.matchAll(/<li\b[^>]*class="lab-item"[^>]*>([\s\S]*?)<\/li>/g)) {
    if (!m[1].includes(`href="labs/${slug}/"`)) continue;
    const meta = m[1].match(/<p class="lab-meta">([^<]*)<\/p>/);
    if (!meta) return null;
    const parts = meta[1].split('·');
    return { codes: codesIn(parts[parts.length - 1]), n: lineAt(html, m.index + m[0].indexOf(meta[0])) };
  }
  return null;
}

module.exports = { fromReadme, fromDescription, fromNotes, fromHome, codesIn };
