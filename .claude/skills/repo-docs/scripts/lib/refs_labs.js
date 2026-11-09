// AGENTS.md names every lab in three places. The Layout is a file list (refs_trees.js); this checks
// the other two: the lab's namespace (`window.SB`), and its test folder in the `node --test`
// command, since an agent running that command skips any lab it leaves out.
'use strict';
const md = require('./markdown');
const { labs } = require('./repo');
const { namespaces } = require('./refs_names');
const { isTree } = require('./refs_trees');

const NAMESPACE = /^window\.[A-Z][A-Z0-9]*$/;

// Each lab's namespaces, as its js/ scripts set them, and whether it has tests.
function labInfo(repo) {
  return labs(repo).map((slug) => {
    const js = repo.files.filter((f) => f.startsWith(`labs/${slug}/js/`) && f.endsWith('.js'));
    return { slug, spaces: new Set(js.flatMap((f) => namespaces(repo.read(f)))), tested: repo.isDir(`labs/${slug}/test`) };
  });
}

// The test command is the first `node --test` line in a code block that isn't a file list (a
// Layout description may mention the command); a folder may drop its last slash.
function checkTests(text, slugs) {
  const command = md.blocks(text).filter((b) => !isTree(b)).flatMap((b) => b.lines)
    .find((l) => !/^\s*#/.test(l.text) && /\bnode\s+--test\b/.test(l.text));
  if (!command) return slugs.length ? [{ line: 1, message: "no `node --test` command to run the labs' tests" }] : [];
  const named = new Set(command.text.split(/\s+/).map((w) => w.replace(/\/$/, '')));
  return slugs.filter((s) => !named.has(`labs/${s}/test`))
    .map((s) => ({ line: command.n, message: `\`labs/${s}/test/\` is missing from the test command` }));
}

// Missing namespaces are reported at the line that lists the others.
function checkSpaces(text, info) {
  const spans = [];
  for (const l of md.proseLines(text)) {
    for (const s of md.inlineCode(l.text)) if (NAMESPACE.test(s)) spans.push({ n: l.n, s });
  }
  const named = new Set(spans.map((x) => x.s));
  const line = spans.length ? spans[0].n : 1;
  const out = [];
  for (const { slug, spaces } of info) {
    for (const ns of spaces) {
      if (named.has(`window.${ns}`)) continue;
      out.push({ line, message: `\`window.${ns}\` (${slug}) is missing from the lab namespaces` });
    }
  }
  return out;
}

function checkLabs(repo, text) {
  const info = labInfo(repo);
  return [...checkTests(text, info.filter((l) => l.tested).map((l) => l.slug)), ...checkSpaces(text, info)];
}

module.exports = { checkLabs };
