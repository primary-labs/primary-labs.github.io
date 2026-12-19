// Run: node --test .claude/skills/repo-docs/scripts/test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { repoFromMap, resolve } = require('../lib/repo');
const { blocks } = require('../lib/markdown');
const { checkSpan, checkCommand } = require('../lib/refs_paths');
const { isTree, checkTree } = require('../lib/refs_trees');
const { index, checkName } = require('../lib/refs_names');
const { check } = require('../check_refs');

const repo = repoFromMap({
  'AGENTS.md': '',
  'assets/site.css': '.panel { color: var(--ink); } .btn--primary { } :root { --bg: #fff; }',
  'labs/demo/README.md': '',
  'labs/demo/index.html': '',
  'labs/demo/js/data.js': "var DM = (root.DM = root.DM || {}); DM.CHAINS = []; var FORCE = 1;",
  'labs/demo/js/app.js': "var DM = window.DM; el.classList.add('hidden'); show('panel');",
  'assets/sound/clips.js': "var LS = (root.LabSound = root.LabSound || {}); LS.clips = function () {};",
  'labs/demo/tools/build.js': "if (process.argv.includes('--readme')) {} arg('prons');",
  'labs/demo/assets/audio/README.md': '',
  'labs/demo/assets/audio/a.mp3': '',
  'tools/voice/engine.py': 'KBPS = 96\nclass Kokoro:\n    def synth(self, hold=None): pass\n',
  'tools/voice/main.py': "import engine\nap.add_argument('--only')\ntrace_options = 1\n",
  'tools/voice/story.py': 'import main as mm\n'
});

test('paths resolve from the doc, a folder above it, or as the tail of a path', () => {
  assert.deepEqual(resolve(repo, 'labs/demo/README.md', 'js/data.js'), ['labs/demo/js/data.js']);
  assert.deepEqual(resolve(repo, 'labs/demo/assets/audio/README.md', 'tools/build.js'), ['labs/demo/tools/build.js']);
  assert.deepEqual(resolve(repo, 'labs/demo/README.md', '../../tools/voice/'), ['tools/voice']);
  assert.deepEqual(resolve(repo, 'AGENTS.md', 'main.py'), ['tools/voice/main.py']);
  assert.deepEqual(resolve(repo, 'labs/demo/README.md', 'main.py'), ['tools/voice/main.py'], 'a bare name from a lab doc');
  assert.deepEqual(resolve(repo, 'AGENTS.md', 'voice/main.py'), ['tools/voice/main.py']);
  assert.deepEqual(resolve(repo, 'labs/demo/README.md', './js/nope.js'), []);
});

// Labs that share file names, as the real ones do.
const labsRepo = repoFromMap({
  'DESIGN.md': '',
  'assets/primary-labs.css': '',
  'labs/monster-math/README.md': '',
  'labs/monster-math/js/lines.js': '',
  'labs/monster-math/tools/build-audio.js': '',
  'labs/story-puzzles/js/phrases.js': '',
  'labs/story-puzzles/tools/build-audio.js': "var at = process.argv.indexOf('--from');",
  'labs/sound-boxes/tools/build-audio.js': "var at = process.argv.indexOf('--from');",
  'labs/sound-boxes/tools/copy-clips.js': '',
  'tools/voice/README.md': ''
});

test('a lab doc names its own lab files; another lab\'s file of the same name does not count', () => {
  const doc = 'labs/monster-math/README.md';
  assert.deepEqual(resolve(labsRepo, doc, 'js/phrases.js'), []);
  assert.deepEqual(checkSpan(labsRepo, doc, 'js/phrases.js'), ['`js/phrases.js` not found']);
  assert.deepEqual(checkCommand(labsRepo, doc, 'node tools/copy-clips.js'), ['`tools/copy-clips.js`: no such script']);
  assert.deepEqual(resolve(labsRepo, doc, 'copy-clips.js'), ['labs/sound-boxes/tools/copy-clips.js'], 'a bare name still matches by tail');
  assert.deepEqual(resolve(labsRepo, 'tools/voice/README.md', 'tools/copy-clips.js'), ['labs/sound-boxes/tools/copy-clips.js'], 'docs outside the labs too');
});

test('DESIGN.md gives paths from a lab page, climbing out of the repo', () => {
  assert.deepEqual(resolve(labsRepo, 'DESIGN.md', '../../assets/primary-labs.css'), ['assets/primary-labs.css']);
  assert.deepEqual(resolve(labsRepo, 'DESIGN.md', '../../assets/'), ['assets']);
});

test('commands with no cd: every script the path matches must read the flag', () => {
  const doc = 'tools/voice/README.md';
  assert.deepEqual(checkCommand(labsRepo, doc, 'node tools/build-audio.js --from x.json'),
    ['`--from` is not an option of labs/monster-math/tools/build-audio.js (with no `cd`, the command matches 3 scripts)']);
  assert.deepEqual(checkCommand(labsRepo, doc, 'node tools/build-audio.js --gone'),
    ['`--gone` is not an option of labs/monster-math/tools/build-audio.js, labs/sound-boxes/tools/build-audio.js, labs/story-puzzles/tools/build-audio.js (with no `cd`, the command matches 3 scripts)']);
  assert.deepEqual(checkCommand(labsRepo, doc, 'cd ../../labs/sound-boxes && node tools/build-audio.js --from x.json'), []);
  assert.deepEqual(checkCommand(labsRepo, 'labs/monster-math/README.md', 'node tools/build-audio.js --from x.json'),
    ['`--from` is not an option of labs/monster-math/tools/build-audio.js'], 'a lab doc runs its own lab\'s script');
});

test('inline paths must exist; placeholders and outside files are skipped', () => {
  const doc = 'labs/demo/README.md';
  assert.deepEqual(checkSpan(repo, doc, 'js/data.js'), []);
  assert.deepEqual(checkSpan(repo, doc, 'js/gone.js'), ['`js/gone.js` not found']);
  for (const span of ['phrases/<id>.mp3', '~/Documents/x.zip', '$R/a.mp3', 'manifest.json', '.venv/bin/pip', 'openai/whisper-small.en', '.mp3', 'sh.i.p', '#FFF8EC']) {
    assert.deepEqual(checkSpan(repo, doc, span), [], span);
  }
});

test('commands: the script exists and reads each flag, here or in a module it imports', () => {
  const doc = 'labs/demo/README.md';
  assert.deepEqual(checkCommand(repo, doc, 'node tools/build.js --readme'), []);
  assert.deepEqual(checkCommand(repo, doc, 'node tools/build.js --prons <x>'), [], 'a helper that adds the dashes');
  assert.deepEqual(checkCommand(repo, doc, 'node tools/build.js --write'), ['`--write` is not an option of labs/demo/tools/build.js']);
  assert.deepEqual(checkCommand(repo, doc, 'node tools/gone.js'), ['`tools/gone.js`: no such script']);
  assert.deepEqual(checkCommand(repo, 'AGENTS.md', 'python story.py --only a'), [], 'flag parsed in main.py');
  assert.deepEqual(checkCommand(repo, 'AGENTS.md', 'cd labs/demo && node tools/build.js --readme'), []);
  assert.deepEqual(checkCommand(repo, 'AGENTS.md', 'cd labs/nope && node x.js'), ['`cd labs/nope`: no such folder']);
  assert.deepEqual(checkCommand(repo, 'AGENTS.md', 'node --test labs/demo/test/'), ['`labs/demo/test/` not found']);
  assert.deepEqual(checkCommand(repo, 'AGENTS.md', 'python -m unittest'), []);
});

const tree = (lines) => blocks(['```', ...lines, '```'].join('\n'))[0];

test('file lists: every entry exists, and a folder listed file by file lists all its code', () => {
  const doc = 'labs/demo/README.md';
  const full = tree(['index.html   page', 'js/data.js   data', 'js/app.js   app', 'tools/   build.js', 'assets/audio/   clips']);
  assert.ok(isTree(full));
  assert.deepEqual(checkTree(repo, doc, full), []);
  const short = tree(['index.html   page', 'js/data.js   data', 'js/gone.js   gone', 'tools/   build.js, gone.js']);
  assert.deepEqual(checkTree(repo, doc, short).map((f) => f.message), [
    '`js/gone.js` not found', '`tools/gone.js` not found', '`assets/` is missing from this list', '`js/app.js` is missing from this list'
  ]);
  assert.ok(!isTree(blocks('```sh\nnode x.js\n```')[0]), 'a shell block is not a list');
});

test('file lists: globs cover files, and non-code files are optional', () => {
  const r = repoFromMap({ 'tools/voice/README.md': '', 'tools/voice/a.py': '', 'tools/voice/test_a.py': '', 'tools/voice/requirements.txt': '' });
  assert.deepEqual(checkTree(r, 'tools/voice/README.md', tree(['a.py   main', 'test_*.py   tests'])), []);
  assert.deepEqual(checkTree(r, 'tools/voice/README.md', tree(['a.py   main', 'b.py   other'])).map((f) => f.message),
    ['`b.py` not found', '`test_a.py` is missing from this list']);
});

test('code names must still be in the code', () => {
  const idx = index(repo);
  const ok = ['FORCE', 'DM.CHAINS', 'window.DM', 'engine.KBPS', 'engine.Kokoro.synth(hold=...)', 'trace_options',
    '.panel', '.btn--primary', 'engine.py', '.mp3', 'Art.piece()', 'sh.i.p'];
  for (const span of ok) assert.deepEqual(checkName(idx, span), [], span);
  assert.deepEqual(checkName(idx, 'PICKED'), ['`PICKED` is not in the code']);
  assert.deepEqual(checkName(idx, 'DM.TILES'), ['`DM.TILES`: TILES not found in DM']);
  assert.deepEqual(checkName(idx, 'window.XX'), ['`window.XX`: no lab sets window.XX']);
  assert.deepEqual(checkName(idx, 'window.LabSound'), [], 'the shared namespace set in assets/');
  assert.deepEqual(checkName(idx, 'LabSound.tracks'), ['`LabSound.tracks`: tracks not found in LabSound']);
  assert.deepEqual(checkName(idx, 'engine.KBPS_SOUNDS'), ['`engine.KBPS_SOUNDS`: KBPS_SOUNDS not found in engine']);
  assert.deepEqual(checkName(idx, '.card'), ['`.card` is not a class in any stylesheet']);
});

test('a lone flag is one a tool script reads, or a double-dash name a stylesheet defines', () => {
  const idx = index(repo);
  const ok = ['--only', '--readme', '--prons', '--bg', '--primary'];
  for (const span of ok) assert.deepEqual(checkName(idx, span), [], span);
  const no = (span) => [`\`${span}\`: no tool script contains this quoted flag name, and no stylesheet defines it`];
  assert.deepEqual(checkName(idx, '--new-only'), no('--new-only'));
  assert.deepEqual(checkName(idx, '--hidden'), no('--hidden'), 'quoted in a page script, not a tool');
  assert.deepEqual(checkName(idx, '--panel'), no('--panel'), 'a class, not a modifier');
  assert.deepEqual(checkName(idx, '--ink'), no('--ink'), 'used in a stylesheet but not defined');
});

test('check_refs reports file and line for each doc', () => {
  const r = repoFromMap({ 'AGENTS.md': 'Edit `labs/x.js`.\n\n```sh\nnode tools/y.js\n```\n', 'tools/z.js': '' });
  assert.deepEqual(check(r), [
    { file: 'AGENTS.md', line: 1, message: '`labs/x.js` not found' },
    { file: 'AGENTS.md', line: 4, message: '`tools/y.js`: no such script' }
  ]);
});
