// Run: node --test .claude/skills/repo-docs/scripts/test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { lintLine, lintHeading, lintMarkdown, lintHtml } = require('../lib/prose');

const opts = { labNames: ['Letter Chains', 'Sound Boxes'] };
const messages = (findings) => findings.map((f) => `${f.line}: ${f.message}`);

test('flags wordy, puffed-up and filler words, with what to write instead', () => {
  assert.deepEqual(lintLine('We utilize a robust loader in order to play clips.', { emoji: true }),
    ['"utilize": write "use"', '"in order to": write "to"', '"robust": say what it does instead']);
  assert.deepEqual(lintLine('It facilitates a wide range of games.', { emoji: true }),
    ['"facilitates": write "help" or "let"', '"a wide range of": name the things']);
  assert.deepEqual(lintLine("It's worth noting that it simply works.", { emoji: true }),
    ['"It\'s worth noting": cut it and say the thing', '"simply": cut it']);
});

test('flags names written wrong, and leaves paths alone', () => {
  assert.deepEqual(lintLine('primary labs and PrimaryLabs and Primary Lab', { emoji: true }),
    ['"primary labs": write Primary Labs', '"PrimaryLabs": write Primary Labs', '"Primary Lab": write Primary Labs']);
  assert.deepEqual(lintLine('Primary Labs at primary-labs.org, the Letter Chaining lab', { emoji: true }),
    ['"Letter Chaining": write Letter Chains']);
  assert.deepEqual(lintLine('A letter-chaining page. Letter chaining for grade 1.', { emoji: true }), []);
});

test('flags em dashes, emoji in docs, and doubled words', () => {
  assert.deepEqual(lintLine('Tap it — then the the box ⭐', { emoji: true }),
    ['em dash: use a colon, comma or period', 'emoji: use words (emoji belong only in a lab, as pictures)', '"the the": doubled word']);
  assert.deepEqual(lintLine('Count the monsters \u{1F47E}', { emoji: false }), []);
  assert.deepEqual(lintLine('cat → cot, pp. 21–22', { emoji: true }), [], 'arrows and en dashes are fine');
});

test('headings use sentence case; names may be capitalized', () => {
  assert.equal(lintHeading('How It Plays Here', new Set()).length, 1);
  assert.deepEqual(lintHeading('How it plays', new Set()), []);
  assert.deepEqual(lintHeading('Letter Chains · Primary Labs', new Set(['Letter', 'Chains', 'Primary', 'Labs'])), []);
  assert.deepEqual(lintHeading('Meet the Sounds', new Set()), [], 'one capital may be a name');
});

test('Markdown: code, link targets, URLs and comments are skipped', () => {
  const md = [
    '# Running It Fast', '', 'Run `node tools/leverage.js` from https://example.org/robust.', '',
    '```', 'utilize this', '```', '<!-- seamless', 'robust -->', 'See [the guide](robust.md).', 'This is seamless.'
  ].join('\n');
  assert.deepEqual(messages(lintMarkdown(md, opts)), [
    '11: "seamless": say what it does instead',
    '1: heading "Running It Fast": use sentence case (capitals for the first word and names only)'
  ]);
});

test('HTML: only the text is checked, and emoji are allowed as pictures', () => {
  const html = [
    '<h2>For Teachers Only</h2>',
    '<p class="robust">A seamless start. <span>⭐</span></p>',
    '<svg><title>robust</title></svg>',
    '<a><span>Letter Chains</span><span>Chains</span></a>'
  ].join('\n');
  assert.deepEqual(messages(lintHtml(html, opts)), [
    '2: "seamless": say what it does instead',
    '1: heading "For Teachers Only": use sentence case (capitals for the first word and names only)'
  ]);
});
