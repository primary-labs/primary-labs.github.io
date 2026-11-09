#!/usr/bin/env node
// Checks that each lab claims the same NYS standards in the four places that name them: the
// README's bullets, the page's description, the home page entry, and the page's Standards notes
// for teachers (when it has them; they may also name standards the lab doesn't claim).
//
//   node .claude/skills/repo-docs/scripts/check_standards.js [lab folder ...]
'use strict';
const repoLib = require('./lib/repo');
const S = require('./lib/standards');
const report = require('./lib/report');

// Every claimed code must be named in this place, and, unless allowMore, no other code.
function compare(claimed, place, { file, n, codes }, { allowMore = false } = {}) {
  const out = [];
  const add = (message) => out.push({ file, line: n, message: `${place}: ${message}` });
  for (const c of claimed) if (!codes.includes(c)) add(`${c} is missing (the README claims it)`);
  if (!allowMore) for (const c of codes) if (!claimed.includes(c)) add(`${c} is not claimed in the README`);
  return out;
}

function checkLab(repo, slug) {
  const readme = `labs/${slug}/README.md`;
  const page = `labs/${slug}/index.html`;
  if (!repo.isFile(readme)) return [{ file: page, line: 1, message: 'lab has no README.md' }];
  const claimed = S.fromReadme(repo.read(readme)).map((b) => b.code);
  if (!claimed.length) {
    return [{ file: readme, line: 1, message: 'no standards claimed: list them as "- **CODE**: wording" bullets' }];
  }
  const html = repo.read(page);
  const desc = S.fromDescription(html);
  const home = S.fromHome(repo.read('index.html'), slug);
  const notes = S.fromNotes(html);
  const out = [];
  if (desc) out.push(...compare(claimed, 'page description', { file: page, ...desc }));
  else out.push({ file: page, line: 1, message: 'no <meta name="description">' });
  if (home) out.push(...compare(claimed, 'home page entry', { file: 'index.html', ...home }));
  else out.push({ file: 'index.html', line: 1, message: `no lab-meta line for labs/${slug}/` });
  if (notes) out.push(...compare(claimed, 'Standards notes', { file: page, ...notes }, { allowMore: true }));
  return out;
}

function check(repo, slugs = repoLib.labs(repo)) {
  return slugs.flatMap((slug) => checkLab(repo, slug));
}

if (require.main === module) {
  const repo = repoLib.loadRepo();
  const asked = report.pickLabs(process.argv.slice(2), repoLib.labs(repo), repo.root);
  process.exitCode = report.print(check(repo, asked), 'standards') ? 1 : 0;
}

module.exports = { check };
