#!/usr/bin/env node
// Checks that each generated clip list (assets/audio/README.md, written by a lab's
// `node tools/list-phrases.js --readme`) matches the lab's current lines. The tool runs on a
// copy of the lab's js/ and tools/ in a temporary folder, so the repo isn't touched.
//
//   node .claude/skills/repo-docs/scripts/check_generated.js [lab folder ...]
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const repoLib = require('./lib/repo');
const report = require('./lib/report');

const TOOL = 'tools/list-phrases.js';
const LIST = 'assets/audio/README.md';

const generatedLabs = (repo) => repoLib.labs(repo).filter((s) => repo.isFile(`labs/${s}/${TOOL}`));

function freshList(root, slug) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `repo-docs-${slug}-`));
  try {
    for (const dir of ['js', 'tools']) fs.cpSync(path.join(root, 'labs', slug, dir), path.join(tmp, dir), { recursive: true });
    execFileSync(process.execPath, [TOOL, '--readme'], { cwd: tmp, stdio: 'pipe' });
    return fs.readFileSync(path.join(tmp, LIST), 'utf8');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function firstDifference(a, b) {
  const x = a.split('\n');
  const y = b.split('\n');
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return i + 1;
  return 1;
}

function check(repo, slugs = generatedLabs(repo)) {
  const out = [];
  for (const slug of slugs) {
    const file = `labs/${slug}/${LIST}`;
    const now = repo.isFile(file) ? repo.read(file) : '';
    const fresh = freshList(repo.root, slug);
    if (now === fresh) continue;
    const message = `out of date: run \`node ${TOOL} --readme\` in labs/${slug}/`;
    out.push({ file, line: firstDifference(now, fresh), message });
  }
  return out;
}

if (require.main === module) {
  const repo = repoLib.loadRepo();
  const asked = report.pickLabs(process.argv.slice(2), generatedLabs(repo), repo.root);
  process.exitCode = report.print(check(repo, asked), 'generated') ? 1 : 0;
}

module.exports = { check };
