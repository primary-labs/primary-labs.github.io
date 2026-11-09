// Run: node --test .claude/skills/repo-docs/scripts/test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { repoFromMap } = require('../lib/repo');
const S = require('../lib/standards');
const { check } = require('../check_standards');

const README = [
  '# Demo', '', '- **KRF2d**: Blend sounds.', '- **1RF3c**: Decode words.', '',
  'Not claimed: **1RF2a**. Kindergarten students practice **KR7**.', '- **Bold**: not a code'
].join('\n');
const page = (desc, notes = '') => `<head>\n<meta name="description" content="${desc}">\n</head>\n${notes}`;
const home = (meta) => `<ul>\n<li class="lab-item" data-grade="k">\n<h3><a class="lab-link" href="labs/demo/">Demo</a></h3>\n<p class="lab-meta">${meta}</p>\n</li>\n</ul>`;

test('a README claims standards only with bullets', () => {
  assert.deepEqual(S.fromReadme(README), [{ code: 'KRF2d', n: 3 }, { code: '1RF3c', n: 4 }]);
});

test('codes are read from the description, home entry and notes', () => {
  assert.deepEqual(S.fromDescription(page('Blend. Aligned to NYS Next Generation Math NY-K.OA.2a and NY-1.OA.5.')).codes, ['NY-K.OA.2a', 'NY-1.OA.5']);
  assert.deepEqual(S.fromHome(home('Grade 1 · Reading · NYS KRF2d, 1RF3c'), 'demo'), { codes: ['KRF2d', '1RF3c'], n: 4 });
  assert.deepEqual(S.fromNotes('<h3>Standards</h3><p><strong>KRF2d</strong> and 1RF2a</p><h3>Tips</h3><p>1RF4</p>').codes, ['KRF2d', '1RF2a']);
  assert.deepEqual(S.codesIn('RF.1.3b and K–2 and 1024'), [], 'Common Core codes and other numbers are not NYS codes');
});

test('every place must name the claimed standards; notes may name more', () => {
  const ok = repoFromMap({
    'labs/demo/README.md': README,
    'labs/demo/index.html': page('Aligned to NYS Next Generation ELA KRF2d and 1RF3c.', '<h3>Standards</h3><p>KRF2d 1RF3c 1RF2a</p>'),
    'index.html': home('K · Reading · NYS KRF2d, 1RF3c')
  });
  assert.deepEqual(check(ok), []);
  const off = repoFromMap({
    'labs/demo/README.md': README,
    'labs/demo/index.html': page('Aligned to NYS Next Generation ELA KRF2d, 1RF3c and 1RF4.', '<h3>Standards</h3><p>KRF2d</p>'),
    'index.html': home('K · Reading · NYS KRF2d')
  });
  assert.deepEqual(check(off).map((f) => `${f.file}:${f.line}: ${f.message}`), [
    'labs/demo/index.html:2: page description: 1RF4 is not claimed in the README',
    'index.html:4: home page entry: 1RF3c is missing (the README claims it)',
    'labs/demo/index.html:4: Standards notes: 1RF3c is missing (the README claims it)'
  ]);
});
