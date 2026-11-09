#!/usr/bin/env node
// Runs every doc check: prose, refs, standards, and the generated clip lists.
//
//   node .claude/skills/repo-docs/scripts/check_all.js
'use strict';
const repoLib = require('./lib/repo');
const report = require('./lib/report');

const CHECKS = {
  prose: require('./check_prose'),
  refs: require('./check_refs'),
  standards: require('./check_standards'),
  generated: require('./check_generated')
};

const repo = repoLib.loadRepo();
let total = 0;
for (const [title, mod] of Object.entries(CHECKS)) total += report.print(mod.check(repo), title);
process.exitCode = total ? 1 : 0;
