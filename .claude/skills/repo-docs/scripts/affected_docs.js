#!/usr/bin/env node
// Lists the docs to read after a change: for each changed file, the nearest README or SKILL.md
// above it (AGENTS.md at the root) and every doc that names it.
//
//   node .claude/skills/repo-docs/scripts/affected_docs.js                changes not yet committed
//   node .claude/skills/repo-docs/scripts/affected_docs.js --since <rev>  changes since a commit
//   node .claude/skills/repo-docs/scripts/affected_docs.js <file> ...     these files
'use strict';
const path = require('path');
const posix = path.posix;
const { execFileSync } = require('child_process');
const repoLib = require('./lib/repo');
const { escapeRe } = require('./lib/regex');

const SHOWN = 8;

function git(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
}

// Files that differ from a commit, and new files git doesn't ignore.
function changedSince(root, rev) {
  const changed = git(root, ['diff', '--name-only', '--no-renames', rev]);
  return [...changed, ...git(root, ['ls-files', '--others', '--exclude-standard'])];
}

function changedFiles(root, args) {
  const at = args.indexOf('--since');
  if (at !== -1) {
    if (!args[at + 1]) throw new Error('--since needs a commit, e.g. --since HEAD~3');
    return changedSince(root, args[at + 1]);
  }
  const named = args.filter((a) => !a.startsWith('--'));
  if (named.length) return named.map((a) => path.relative(root, path.resolve(a)));
  return changedSince(root, 'HEAD');
}

function nearestDoc(repo, file) {
  for (const dir of repoLib.ancestors(file)) {
    const found = (dir ? [`${dir}/README.md`, `${dir}/SKILL.md`] : ['AGENTS.md']).find(repo.isFile);
    if (found) return found;
  }
  return null;
}

const names = (text, ref) => new RegExp(`(?<![\\w/.-])${escapeRe(ref)}(?![\\w-])`).test(text);

// The ways a doc can name a file: its path from the doc, its repo path (unless it sits at the
// root, where `index.html` would match every lab's own), or its file name when no other file
// has that name.
function namesFile(repo, doc, file) {
  const text = repo.read(doc);
  if (names(text, posix.relative(posix.dirname(doc), file))) return true;
  if (file.includes('/') && names(text, file)) return true;
  const base = posix.basename(file);
  const unique = repo.files.filter((f) => posix.basename(f) === base).length <= 1;
  return unique && names(text, base);
}

function affected(repo, changed) {
  const byDoc = new Map();
  const note = (doc, file, why) => {
    if (!byDoc.has(doc)) byDoc.set(doc, new Map());
    const files = byDoc.get(doc);
    if (!files.has(file)) files.set(file, new Set());
    files.get(file).add(why);
  };
  const docs = repoLib.docs(repo);
  for (const file of changed.filter((f) => !repoLib.isDoc(f))) {
    const near = nearestDoc(repo, file);
    if (near) note(near, file, 'nearest doc');
    for (const doc of docs) if (namesFile(repo, doc, file)) note(doc, file, 'names it');
  }
  return byDoc;
}

function print(byDoc) {
  for (const [doc, files] of [...byDoc].sort(([a], [b]) => a.localeCompare(b))) {
    console.log(doc);
    const rows = [...files].sort(([a], [b]) => a.localeCompare(b));
    for (const [file, why] of rows.slice(0, SHOWN)) console.log(`  ${file}  (${[...why].join(', ')})`);
    if (rows.length > SHOWN) console.log(`  and ${rows.length - SHOWN} more`);
  }
}

const repo = repoLib.loadRepo();
const changed = [...new Set(changedFiles(repo.root, process.argv.slice(2)))].sort();
const docsChanged = changed.filter(repoLib.isDoc);
if (!changed.length) {
  console.log('No changes.');
} else if (docsChanged.length === changed.length) {
  console.log(`Only docs changed: ${docsChanged.join(', ')}`);
} else {
  print(affected(repo, changed));
  if (docsChanged.length) console.log(`\nDocs already changed: ${docsChanged.join(', ')}`);
}
