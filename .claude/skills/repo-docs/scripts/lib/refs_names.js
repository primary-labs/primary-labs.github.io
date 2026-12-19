// Token heuristics for code names in a doc: constants (`FORCE`), snake_case names (`trace_options`), namespaced names
// (`PL.CHAINS`, `engine.KBPS`, `window.SB`) and CSS classes (`.panel`) must still be in the code.
// Members are checked against namespace token bags, including comments, strings and tests.
// A lone flag needs its quoted name in tool source, or a double-dash name a
// stylesheet defines.
'use strict';
const posix = require('path').posix;
const { escapeRe } = require('./regex');
const { readsFlag } = require('./refs_paths');

const CODE = /\.(js|py|css|html)$/;
const TOOL = /^(?:labs\/[^/]+\/)?tools\/.+\.(js|py)$/;
const EXTENSION = /^\.(js|mjs|py|css|html|md|json|txt|svg|woff2?|mp3|wav|zip|png|sh|pth|pt|onnx)$/;
const words = (src) => src.match(/[A-Za-z_]\w*/g) || [];

const skillOf = (f) => (f.match(/^\.claude\/skills\/[^/]+\//) || [])[0];

// The namespaces a script sets: window.PL = ..., or root.LabSound = ... where root is the window.
// Only assignments count, so a browser name like window.URL isn't taken for a lab.
const namespaces = (src) => [...src.matchAll(/\b(?:window|root)\.([A-Z][A-Za-z0-9]*)\s*=(?!=)/g)].map((m) => m[1]);

// Code the names can point to. Audio .js files are wrapped clips. A skill's scripts count only for
// that skill's own docs, since this skill's scripts list names in their comments and rules.
function index(repo) {
  const code = repo.files.filter((f) => CODE.test(f) && !f.includes('/assets/audio/'));
  const files = code.filter((f) => !skillOf(f));
  const skills = new Map();
  for (const f of code.filter(skillOf)) {
    if (!skills.has(skillOf(f))) skills.set(skillOf(f), new Set());
    for (const w of words(repo.read(f))) skills.get(skillOf(f)).add(w);
  }
  const all = new Set();
  const spaces = new Map();
  const add = (ns, file) => {
    if (!spaces.has(ns)) spaces.set(ns, new Set());
    for (const w of words(repo.read(file))) spaces.get(ns).add(w);
  };
  for (const f of files) for (const w of words(repo.read(f))) all.add(w);
  // A lab's namespace covers the lab's scripts, the shared namespace (LabSound) the root assets/
  // scripts; a Python module covers its file.
  for (const f of files) {
    const lab = f.match(/^labs\/[^/]+\/|^assets\//);
    if (!lab || !f.endsWith('.js')) continue;
    for (const ns of namespaces(repo.read(f))) {
      if (spaces.has(ns)) continue;
      for (const g of files) if (g.startsWith(lab[0]) && g.endsWith('.js')) add(ns, g);
    }
  }
  for (const f of files) if (f.startsWith('tools/voice/') && f.endsWith('.py')) add(posix.basename(f, '.py'), f);
  const css = files.filter((f) => f.endsWith('.css')).map((f) => repo.read(f)).join('\n');
  // A lone flag passes when a tool script (in tools/ or a lab's tools/) contains its quoted name, by the rule
  // commands use, or when it is a stylesheet's double-dash name: a custom property it defines
  // (--bg: ...) or a class modifier (.btn--primary, which docs write as `.btn` + `--primary`).
  const tools = files.filter((f) => TOOL.test(f)).map((f) => repo.read(f));
  const defined = [...css.matchAll(/(?<![\w-])--([\w-]+)\s*:/g)].map((m) => m[1]);
  const modifiers = [...css.matchAll(/\.[A-Za-z][\w-]*?--([\w-]+)/g)].map((m) => m[1]);
  const cssDashed = new Set([...defined, ...modifiers]);
  const basenames = new Set(repo.files.map((f) => posix.basename(f)));
  return { all, spaces, css, cssDashed, tools, basenames, skills };
}

const notInCode = (span) => [`\`${span}\` is not in the code`];

function checkDotted(idx, span, [, win, ns, members]) {
  const space = idx.spaces.get(ns);
  if (!space) return win ? [`\`${span}\`: no lab sets window.${ns}`] : [];
  const missing = members.split('.').filter(Boolean).filter((m) => !space.has(m));
  return missing.length ? [`\`${span}\`: ${missing.join(', ')} not found in ${ns}`] : [];
}

function checkName(idx, span, doc = '') {
  const own = idx.skills.get(skillOf(doc)) || new Set();
  const known = (w) => idx.all.has(w) || own.has(w);
  if (/^[A-Z][A-Z0-9_]{2,}$/.test(span)) return known(span) || idx.basenames.has(span) ? [] : notInCode(span);
  if (/^[a-z][a-z0-9]*(_[a-z0-9]+)+$/.test(span)) return known(span) ? [] : notInCode(span);
  const flag = span.match(/^--([a-z][\w-]*)$/);
  if (flag) {
    if (idx.cssDashed.has(flag[1]) || idx.tools.some((src) => readsFlag(src, span))) return [];
    return [`\`${span}\`: no tool script contains this quoted flag name, and no stylesheet defines it`];
  }
  const dotted = span.match(/^(window\.)?([A-Za-z_]\w*)((?:\.[A-Za-z_]\w*)*)(\(.*\))?$/);
  if (dotted && (dotted[1] || dotted[3]) && !EXTENSION.test(posix.extname(span))) return checkDotted(idx, span, dotted);
  const cls = span.match(/^\.([a-z][\w-]*)$/);
  if (cls && !EXTENSION.test(span) && !idx.basenames.has(span)) {
    const re = new RegExp(`\\.${escapeRe(cls[1])}(?![\\w-])`);
    return re.test(idx.css) ? [] : [`\`${span}\` is not a class in any stylesheet`];
  }
  return [];
}

module.exports = { index, checkName, namespaces };
