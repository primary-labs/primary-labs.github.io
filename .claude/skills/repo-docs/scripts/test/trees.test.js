// Run: node --test .claude/skills/repo-docs/scripts/test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { repoFromMap } = require('../lib/repo');
const { blocks } = require('../lib/markdown');
const { isTree, checkTree } = require('../lib/refs_trees');
const { check } = require('../check_refs');

const FILES = {
  'AGENTS.md': '',
  'CNAME': '',
  '.nojekyll': '',
  'DESIGN.md': '',
  'index.html': '',
  'labs/demo/README.md': '',
  'labs/demo/index.html': '',
  'labs/demo/js/app.js': '',
  'labs/demo/js/sound.js': '',
  'labs/demo/tools/build.js': '',
  'labs/demo/tools/copy.js': ''
};
const repo = repoFromMap(FILES);

// The block's first line is line 2, after the opening fence.
const block = (lines, lang = '') => blocks(['```' + lang, ...lines, '```'].join('\n'))[0];
const findings = (doc, lines) => checkTree(repo, doc, block(lines)).map((f) => `${f.line}: ${f.message}`);

test('an indented line carries on the description above it', () => {
  const lines = [
    'index.html    page',
    'js/app.js     the activity, the controls,',
    '              and the end screen',
    'js/sound.js   clips',
    'tools/        build.js,',
    '              copy.js'
  ];
  assert.ok(isTree(block(lines)));
  assert.deepEqual(findings('labs/demo/README.md', lines), [], 'the wrapped file names list tools/copy.js');
});

test('a bare name that is a file in the doc\'s folder is an entry', () => {
  const lines = ['index.html   home page', 'CNAME        the domain', '.nojekyll    serve files as they are', 'labs/demo/   the lab', 'DESIGN.md    the design language'];
  assert.ok(isTree(block(lines)));
  assert.deepEqual(findings('AGENTS.md', lines), []);
  assert.deepEqual(findings('labs/demo/README.md', ['index.html   page', 'CNAME   the domain', 'js/   code', 'tools/   tools']),
    ['3: not a `path   what it is` line'], 'the lab folder has no CNAME');
});

test('in a file list, a line that isn\'t an entry is reported', () => {
  const lines = ['index.html   page', 'js/   code', 'Each folder has its own README.', 'tools/   tools', '   wrapped with no entry above'];
  assert.ok(isTree(block(lines)));
  assert.deepEqual(findings('labs/demo/README.md', lines), ['4: not a `path   what it is` line']);
  assert.deepEqual(findings('labs/demo/README.md', ['   index.html   page', 'js/   code', 'tools/   tools']),
    ['2: not a `path   what it is` line', '1: `index.html` is missing from this list'], 'an indented first line has no entry to carry on');
});

test('commands, output and blocks that are mostly not paths are not file lists', () => {
  assert.ok(!isTree(block(['node tools/build.js --readme', 'cd labs/demo && node tools/copy.js'], 'sh')));
  assert.ok(!isTree(block(['node tools/build.js', 'python3 -m http.server 8000'])));
  assert.ok(!isTree(block(['labs/demo/README.md:4: `js/gone.js` not found', 'labs/demo/README.md:9: `js/old.js` not found', 'refs: 2 to fix'])));
  assert.ok(!isTree(block(['js/app.js   the app', 'node tools/build.js'])), 'one path in two rows');
});

test('a file dropped from a list is reported, with a wrapped line in the list', () => {
  const readme = ['# Demo', '', '```', 'index.html    page', 'js/sound.js   clips (a failed download', '              is retried)', 'tools/        build.js, copy.js', '```', ''].join('\n');
  const r = repoFromMap({ ...FILES, 'labs/demo/README.md': readme });
  assert.deepEqual(check(r, ['labs/demo/README.md']), [{ file: 'labs/demo/README.md', line: 3, message: '`js/app.js` is missing from this list' }]);
});
