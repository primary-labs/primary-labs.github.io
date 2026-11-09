// Findings are { file, line, message }. They print as file:line: message, so terminals link them.
'use strict';
const path = require('path');

function print(findings, title) {
  const sorted = [...findings].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  for (const f of sorted) console.log(`${f.file}:${f.line}: ${f.message}`);
  if (title) console.log(findings.length ? `${title}: ${findings.length} to fix` : `${title}: ok`);
  return findings.length;
}

// The files named on the command line (a file or a folder), or all of them when none are named.
// A name that matches nothing stops the check with exit 2, so a typo can't pass as clean.
function pick(args, all, root) {
  const asked = args.filter((a) => !a.startsWith('--')).map((a) => path.relative(root, path.resolve(a)));
  if (!asked.length) return all;
  const under = (f, a) => a === '' || f === a || f.startsWith(a + '/');
  const unknown = asked.filter((a) => !all.some((f) => under(f, a)));
  if (unknown.length) {
    for (const a of unknown) console.error(`${a}: matches nothing this check covers`);
    process.exit(2);
  }
  return all.filter((f) => asked.some((a) => under(f, a)));
}

// The labs named on the command line as folders (labs/sound-boxes), or all of them.
function pickLabs(args, slugs, root) {
  return pick(args, slugs.map((s) => `labs/${s}`), root).map((p) => path.posix.basename(p));
}

module.exports = { print, pick, pickLabs };
