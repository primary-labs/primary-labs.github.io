// The repo as the doc checks see it: the files git would ship (tracked, or new and not ignored),
// which of them are docs and pages, and how a path written in a doc resolves.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../../../../..');
const posix = path.posix;

function gitFiles(root) {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard', '-z'];
  const out = execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  return out.split('\0').filter((f) => f && fs.existsSync(path.join(root, f)));
}

// A repo from a list of files and a reader, so tests can build one in memory.
function makeRepo(files, read, root = ROOT) {
  const fileSet = new Set(files);
  const dirSet = new Set(['']);
  for (const f of files) {
    for (let d = posix.dirname(f); d !== '.'; d = posix.dirname(d)) dirSet.add(d);
  }
  const cache = new Map();
  return {
    root,
    files: [...files].sort(),
    isFile: (p) => fileSet.has(p),
    isDir: (p) => dirSet.has(p),
    exists: (p) => fileSet.has(p) || dirSet.has(p.replace(/\/$/, '')),
    read: (p) => {
      if (!cache.has(p)) cache.set(p, read(p));
      return cache.get(p);
    }
  };
}

function loadRepo(root = ROOT) {
  return makeRepo(gitFiles(root), (p) => fs.readFileSync(path.join(root, p), 'utf8'), root);
}

function repoFromMap(map) {
  return makeRepo(Object.keys(map), (p) => map[p], '/repo');
}

const isDoc = (f) => f.endsWith('.md');
const isPage = (f) => f === 'index.html' || /^labs\/[^/]+\/index\.html$/.test(f);
const docs = (repo) => repo.files.filter(isDoc);
const pages = (repo) => repo.files.filter(isPage);

// Labs are the folders under labs/ with a page.
const labs = (repo) => repo.files.map((f) => f.match(/^labs\/([^/]+)\/index\.html$/)).filter(Boolean).map((m) => m[1]);

// Lab names as the home page shows them.
function labNames(repo) {
  return [...repo.read('index.html').matchAll(/class="lab-link"[^>]*>([^<]+)</g)].map((m) => m[1].trim());
}

// Directories from the doc's own folder up to the repo root ('').
function ancestors(file) {
  const dirs = [];
  for (let d = posix.dirname(file); ; d = posix.dirname(d)) {
    dirs.push(d === '.' ? '' : d);
    if (d === '.') return dirs;
  }
}

function join(dir, ref) {
  const p = posix.normalize(posix.join(dir, ref));
  if (p === '..' || p.startsWith('../')) return null;
  return p === '.' ? '' : p;
}

// Where a path written in a doc points. Docs write paths from their own folder, from a folder
// above it (a lab README names `tools/voice/README.md` from the root), or as the tail of a
// path elsewhere (the voice skill names `letter_chains.py`). Returns every match, nearest first.
// A lab's docs use the tail only for a bare file name: the labs share paths like `js/phrases.js`,
// so a tail match there would be another lab's file.
function resolve(repo, doc, ref) {
  const isDirRef = ref.endsWith('/');
  let clean = ref.replace(/\/$/, '');
  const has = (p) => p !== null && (isDirRef ? repo.isDir(p) : repo.exists(p));
  if (/^\.\.?(\/|$)/.test(clean)) {
    const p = join(posix.dirname(doc), clean);
    if (p !== null) return has(p) ? [p] : [];
    // A path that climbs out of the repo is written from another file's place (DESIGN.md
    // gives a lab page's `../../assets/`), so only its tail can be checked.
    clean = clean.replace(/^(\.\.?\/)+/, '');
  }
  for (const dir of ancestors(doc)) {
    const p = join(dir, clean);
    if (has(p)) return [p];
  }
  if (/^labs\/[^/]+\//.test(doc) && clean.includes('/')) return [];
  const tail = '/' + clean;
  const found = new Set();
  for (const f of repo.files) {
    if (!isDirRef && f.endsWith(tail)) found.add(f);
    const at = f.indexOf(tail + '/');
    if (at !== -1) found.add(f.slice(0, at) + tail);
  }
  return [...found];
}

module.exports = { loadRepo, repoFromMap, docs, pages, labs, labNames, isDoc, isPage, ancestors, join, resolve };
