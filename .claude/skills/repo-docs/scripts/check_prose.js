#!/usr/bin/env node
// Checks the wording of every doc and the text of every page: filler and puffed-up words,
// em dashes, emoji, how Primary Labs and lab names are written, and sentence-case headings.
//
//   node .claude/skills/repo-docs/scripts/check_prose.js [file or folder ...]
'use strict';
const repoLib = require('./lib/repo');
const { lintMarkdown, lintHtml } = require('./lib/prose');
const report = require('./lib/report');

const targets = (repo) => [...repoLib.docs(repo), ...repoLib.pages(repo)];

function check(repo, files = targets(repo)) {
  const opts = { labNames: repoLib.labNames(repo) };
  return files.flatMap((file) => {
    const lint = repoLib.isPage(file) ? lintHtml : lintMarkdown;
    return lint(repo.read(file), opts).map((f) => ({ file, ...f }));
  });
}

if (require.main === module) {
  const repo = repoLib.loadRepo();
  const files = report.pick(process.argv.slice(2), targets(repo), repo.root);
  process.exitCode = report.print(check(repo, files), 'prose') ? 1 : 0;
}

module.exports = { check };
