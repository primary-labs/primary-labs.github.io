// Run: node --test .claude/skills/repo-docs/scripts/test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { repoFromMap } = require('../lib/repo');
const { checkLabs } = require('../lib/refs_labs');
const { check } = require('../check_refs');

// Two labs: alpha has tests, beta doesn't. Only js/ scripts name a lab's namespace.
const files = {
  'test/site.test.js': '',
  'labs/alpha/index.html': '',
  'labs/alpha/js/data.js': 'var AL = (root.AL = root.AL || {});',
  'labs/alpha/js/app.js': 'var AL = window.AL;',
  'labs/alpha/test/data.test.js': '',
  'labs/beta/index.html': '',
  'labs/beta/js/app.js': 'var BE = (window.BE = window.BE || {});'
};

const agents = (spaces, command) => [
  '# Agents',
  '',
  `- Each lab's namespace (${spaces}).`,
  '',
  '```sh',
  'python3 -m http.server 8000',
  command,
  '```',
  ''
].join('\n');

const good = agents('`window.AL`, `window.BE`', 'node --test test/ labs/alpha/test/');
const repo = repoFromMap({ ...files, 'AGENTS.md': good });

test('a correct AGENTS.md gives no findings, and a lab with no test/ needs no test folder', () => {
  assert.deepEqual(checkLabs(repo, good), []);
  assert.deepEqual(check(repo), []);
});

test('a lab missing from the test command is reported at that line', () => {
  const text = agents('`window.AL`, `window.BE`', 'node --test test/');
  assert.deepEqual(checkLabs(repo, text), [{ line: 7, message: '`labs/alpha/test/` is missing from the test command' }]);
  assert.deepEqual(checkLabs(repo, agents('`window.AL`, `window.BE`', 'node --test test/ labs/alpha/test')), [], 'no last slash');
});

test('no test command is reported at line 1', () => {
  const text = agents('`window.AL`, `window.BE`', 'node tools/build.js');
  assert.deepEqual(checkLabs(repo, text), [{ line: 1, message: "no `node --test` command to run the labs' tests" }]);
});

test('a missing namespace is reported at the namespace list, or line 1 without one', () => {
  assert.deepEqual(checkLabs(repo, agents('`window.AL`', 'node --test labs/alpha/test/')),
    [{ line: 3, message: '`window.BE` (beta) is missing from the lab namespaces' }]);
  assert.deepEqual(checkLabs(repo, agents('none yet', 'node --test labs/alpha/test/')), [
    { line: 1, message: '`window.AL` (alpha) is missing from the lab namespaces' },
    { line: 1, message: '`window.BE` (beta) is missing from the lab namespaces' }
  ]);
});

test('check_refs runs the lab check on AGENTS.md only', () => {
  const r = repoFromMap({ ...files, 'AGENTS.md': agents('`window.AL`', 'node --test test/'), 'README.md': '' });
  assert.deepEqual(check(r), [
    { file: 'AGENTS.md', line: 7, message: '`labs/alpha/test/` is missing from the test command' },
    { file: 'AGENTS.md', line: 3, message: '`window.BE` (beta) is missing from the lab namespaces' }
  ]);
  assert.deepEqual(check(r, ['README.md']), []);
});

test('only a namespace a lab sets counts, and a Layout line naming node --test is not the command', () => {
  const withUrl = repoFromMap({ ...files, 'labs/beta/js/link.js': 'var u = new window.URL(location.href);', 'AGENTS.md': good });
  assert.deepEqual(checkLabs(withUrl, good), []);
  const layout = ['```', 'test/       site checks, run with node --test test/', 'labs/       the labs', '```', ''].join('\n');
  assert.deepEqual(checkLabs(repo, layout + good), []);
});
