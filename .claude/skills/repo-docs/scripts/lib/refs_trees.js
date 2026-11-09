// File lists: the fenced blocks of "path   what it is" lines (a lab's Files section, the Layout
// in AGENTS.md). Every entry must exist, and a folder whose files are listed one by one must list
// all its code files and subfolders, so a new file can't be added without its line.
'use strict';
const posix = require('path').posix;
const { join } = require('./repo');
const { isPathLike } = require('./refs_paths');
const { escapeRe } = require('./regex');

const LINE = /^(\S+)(?:\s+(.*))?$/;
const CODE = /\.(js|mjs|py|css|html|sh)$/;
// A folder line whose description is just its files: "tools/   build-audio.js, list-phrases.js".
const FILE_LIST = /^[\w.-]+\.\w+(?:, [\w.-]+\.\w+)*$/;
// A file in the doc's folder with no folder part or known extension: CNAME, .nojekyll.
const BARE = /^[\w.-]+$/;
const NOT_ENTRY = 'not a `path   what it is` line';

// A path or glob. A "file:line:" token is a place in a file, as in pasted output, not an entry.
const pathEntry = (t) => !t.includes(':') && isPathLike(t.replace(/\*/g, 'x'));

// One row per unindented line. An indented line carries on the description of the row above.
function rows(block) {
  const out = [];
  for (const l of block.lines) {
    if (!l.text.trim()) continue;
    const last = out[out.length - 1];
    if (/^\s/.test(l.text) && last) { last.what = `${last.what} ${l.text.trim()}`.trim(); continue; }
    const m = l.text.match(LINE);
    out.push({ n: l.n, ref: m ? m[1] : '', what: m && m[2] ? m[2].trim() : '' });
  }
  return out;
}

// A block is a file list when most of its rows start with a path; the rest are then reported, not
// skipped. Bare names like CNAME need the repo to tell them from words, so they don't count here.
function isTree(block) {
  if (block.lang && block.lang !== 'text') return false;
  const list = rows(block);
  const paths = list.filter((r) => pathEntry(r.ref)).length;
  return paths >= 2 && paths * 2 > list.length;
}

const globRe = (p) => new RegExp('^' + p.split('*').map(escapeRe).join('[^/]*') + '$');
const parent = (p) => (posix.dirname(p) === '.' ? '' : posix.dirname(p));

// The entries one row stands for, or null when it isn't a "path   what it is" row.
function entries(repo, base, r) {
  if (!pathEntry(r.ref)) {
    const p = BARE.test(r.ref) ? join(base, r.ref) : null;
    return p !== null && repo.isFile(p) ? [{ n: r.n, ref: r.ref, path: p, isDir: false }] : null;
  }
  const p = join(base, r.ref);
  if (p === null) return [];
  if (r.ref.includes('*')) return [{ n: r.n, ref: r.ref, glob: globRe(p), dir: parent(p) }];
  const isDir = r.ref.endsWith('/');
  const out = [{ n: r.n, ref: r.ref, path: p.replace(/\/$/, ''), isDir }];
  if (isDir && FILE_LIST.test(r.what)) {
    for (const name of r.what.split(', ')) out.push({ n: r.n, ref: r.ref + name, path: join(p, name), isDir: false });
  }
  return out;
}

function children(repo, dir) {
  const prefix = dir ? dir + '/' : '';
  const files = [];
  const dirs = new Set();
  for (const f of repo.files) {
    if (!f.startsWith(prefix)) continue;
    const rest = f.slice(prefix.length);
    const slash = rest.indexOf('/');
    if (slash === -1) files.push(f);
    else if (!rest.startsWith('.')) dirs.add(prefix + rest.slice(0, slash));
  }
  return { files, dirs: [...dirs] };
}

function checkTree(repo, doc, block) {
  const base = parent(doc);
  const out = [];
  const list = [];
  for (const r of rows(block)) {
    const e = entries(repo, base, r);
    if (e) list.push(...e);
    else out.push({ line: r.n, message: NOT_ENTRY });
  }
  for (const e of list) {
    const ok = e.glob ? repo.files.some((f) => e.glob.test(f)) : e.isDir ? repo.isDir(e.path) : repo.isFile(e.path);
    if (!ok) out.push({ line: e.n, message: `\`${e.ref}\` not found` });
  }
  const listed = list.filter((e) => e.path).map((e) => e.path);
  const globs = list.filter((e) => e.glob).map((e) => e.glob);
  const covered = (p) => p === doc || listed.some((l) => l === p || l.startsWith(p + '/')) || globs.some((g) => g.test(p));
  const enumerated = new Set(list.map((e) => e.dir ?? parent(e.path)));
  const rel = (p) => posix.relative(base, p) || p;
  const missing = (ref) => out.push({ line: block.start, message: `\`${ref}\` is missing from this list` });
  for (const dir of enumerated) {
    const { files, dirs } = children(repo, dir);
    for (const f of files) if (CODE.test(f) && !covered(f)) missing(rel(f));
    for (const d of dirs) if (!covered(d)) missing(`${rel(d)}/`);
  }
  return out;
}

module.exports = { isTree, checkTree };
