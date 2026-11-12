#!/usr/bin/env node
// Checks what every doc points at: paths, file lists (each entry exists, and none is missing),
// script paths and quoted flag tokens, and code-name tokens (constants, namespaced names, CSS classes). AGENTS.md
// must also name every lab's namespace and test folder.
//
//   node .claude/skills/repo-docs/scripts/check_refs.js [file or folder ...]
'use strict';
const repoLib = require('./lib/repo');
const md = require('./lib/markdown');
const { checkSpan, checkCommand } = require('./lib/refs_paths');
const { isTree, checkTree } = require('./lib/refs_trees');
const { index, checkName } = require('./lib/refs_names');
const { checkLabs } = require('./lib/refs_labs');
const report = require('./lib/report');

const SHELL = new Set(['', 'sh', 'bash', 'shell', 'zsh', 'console']);

function checkDoc(repo, idx, doc) {
  const text = repo.read(doc);
  const out = [];
  const add = (line, messages) => { for (const message of messages) out.push({ file: doc, line, message }); };
  for (const l of md.proseLines(text)) {
    for (const span of md.inlineCode(l.text)) add(l.n, [...checkSpan(repo, doc, span), ...checkName(idx, span, doc)]);
  }
  for (const block of md.blocks(text)) {
    if (isTree(block)) { for (const f of checkTree(repo, doc, block)) add(f.line, [f.message]); continue; }
    if (!SHELL.has(block.lang)) continue;
    for (const l of block.lines) if (!/^\s*#/.test(l.text)) add(l.n, checkCommand(repo, doc, l.text));
  }
  if (doc === 'AGENTS.md') for (const f of checkLabs(repo, text)) add(f.line, [f.message]);
  return out;
}

function check(repo, docs = repoLib.docs(repo)) {
  const idx = index(repo);
  return docs.flatMap((doc) => checkDoc(repo, idx, doc));
}

if (require.main === module) {
  const repo = repoLib.loadRepo();
  const docs = report.pick(process.argv.slice(2), repoLib.docs(repo), repo.root);
  process.exitCode = report.print(check(repo, docs), 'refs') ? 1 : 0;
}

module.exports = { check };
