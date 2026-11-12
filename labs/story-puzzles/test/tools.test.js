'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const build = require('../tools/build-audio');
const { digest } = require('../../../tools/audio-provenance');
const { phrases } = require('../tools/list-phrases');

// A tiny valid WAV: 8-bit mono, 8 kHz, 4 samples of silence.
function wav() {
  const b = Buffer.alloc(48);
  b.write('RIFF', 0); b.writeUInt32LE(40, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34);
  b.write('data', 36); b.writeUInt32LE(4, 40); b.fill(128, 44);
  return b;
}

function run(file) {
  const got = { clips: {}, list: null };
  const sandbox = { window: { SP: { Sound: {
    addClip: (id, type, b64) => { got.clips[id] = { type, b64 }; },
    setClips: (ids) => { got.list = [...ids]; }
  } } } };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox);
  return got;
}

test('build-audio wraps clips and lists them', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-audio-'));
  const ph = path.join(dir, 'phrases');
  fs.mkdirSync(ph);
  fs.writeFileSync(path.join(ph, 'fat-cat-1.wav'), wav());
  fs.writeFileSync(path.join(ph, 'not-a-phrase.wav'), wav());
  fs.writeFileSync(path.join(ph, 'gone-9.js'), 'stale');

  assert.equal(build(dir), 1);
  const clip = run(path.join(ph, 'fat-cat-1.js'));
  assert.equal(clip.clips['fat-cat-1'].type, 'audio/wav');
  assert.deepEqual(Buffer.from(clip.clips['fat-cat-1'].b64, 'base64'), wav());
  assert.deepEqual(run(path.join(dir, 'index.js')).list, ['fat-cat-1']);
  assert.ok(!fs.existsSync(path.join(ph, 'not-a-phrase.js')), 'unknown ids are skipped');
  assert.ok(!fs.existsSync(path.join(ph, 'gone-9.js')), 'stale wrappers are removed');

  // --from records the text each clip was made from, for clips that exist.
  const manifest = path.join(dir, 'manifest.json');
  fs.writeFileSync(manifest, JSON.stringify({ clips: [{ id: 'fat-cat-1', text: 'Pam has a cat.', sha256_wav: digest(path.join(ph, 'fat-cat-1.wav')) }, { id: 'fat-cat-2', text: 'x' }] }));
  build(dir, manifest);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'made-from.json'), 'utf8')), { 'fat-cat-1': { text: 'Pam has a cat.', sha256: digest(path.join(ph, 'fat-cat-1.wav')), source: 'manifest' } });
  build(dir);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'made-from.json'), 'utf8')), { 'fat-cat-1': { text: 'Pam has a cat.', sha256: digest(path.join(ph, 'fat-cat-1.wav')), source: 'manifest' } }, 'kept without --from');
  fs.rmSync(dir, { recursive: true });
});

test('every shipped phrase retains its text and audio digest', () => {
  const audio = path.join(__dirname, '..', 'assets', 'audio');
  const made = JSON.parse(fs.readFileSync(path.join(audio, 'made-from.json'), 'utf8'));
  const text = Object.fromEntries(Array.from(phrases(), (p) => [p.id, p.text]));
  for (const id of run(path.join(audio, 'index.js')).list) {
    assert.equal(made[id].sha256, digest(path.join(audio, 'phrases', id + '.mp3')), id + ': MP3 changed without matching provenance');
    assert.ok(['manifest', 'legacy-text'].includes(made[id].source));
    assert.equal(made[id].text, text[id], `${id}: the clip was made from "${made[id].text}". Remake it (tools/voice/story_puzzles.py --only ${id}), then run node tools/build-audio.js --from <manifest.json>`);
  }
});

test('the shipped clip list matches the clips on disk', () => {
  const audio = path.join(__dirname, '..', 'assets', 'audio');
  const list = run(path.join(audio, 'index.js')).list;
  const onDisk = fs.readdirSync(path.join(audio, 'phrases')).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort();
  assert.deepEqual(list, onDisk, 'run node tools/build-audio.js');
});

test('every phrase has a clip', () => {
  const have = new Set(run(path.join(__dirname, '..', 'assets', 'audio', 'index.js')).list);
  const missing = Array.from(phrases(), (p) => p.id).filter((id) => !have.has(id)); // a plain array, not the sandbox's
  assert.deepEqual(missing, [], 'make clips with tools/voice/story_puzzles.py (see tools/voice/README.md)');
});

test('list-phrases gives every id with its text', () => {
  const list = phrases();
  assert.ok(list.length >= 70);
  assert.deepEqual(list.find((p) => p.id === 'fat-cat-1'), { id: 'fat-cat-1', text: 'Pam has a cat.' });
});

// Bitrate of the first MPEG audio frame, in kbps (MPEG-1, 2 and 2.5, Layer III).
function mp3Kbps(file) {
  const b = fs.readFileSync(file);
  let i = 0;
  if (b.toString('latin1', 0, 3) === 'ID3') i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
  for (; i < b.length - 3; i++) {
    if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) continue;
    const version = (b[i + 1] >> 3) & 3; // 3 = MPEG-1, 2 = MPEG-2, 0 = MPEG-2.5
    const layer = (b[i + 1] >> 1) & 3; // 1 = Layer III
    const index = b[i + 2] >> 4;
    if (version === 1 || layer !== 1 || index === 0 || index === 15) continue;
    const table = version === 3
      ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
      : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
    return table[index];
  }
  return null;
}

test('clips ship as MP3 at 96 kbps', () => {
  const dir = path.join(__dirname, '..', 'assets', 'audio', 'phrases');
  const mp3 = fs.readdirSync(dir).filter((f) => f.endsWith('.mp3'));
  assert.ok(mp3.length > 0, 'no MP3 clips');
  assert.deepEqual(fs.readdirSync(dir).filter((f) => f.endsWith('.wav')), [], 'phrases/ has WAV files');
  const off = mp3.filter((f) => mp3Kbps(path.join(dir, f)) !== 96);
  assert.deepEqual(off, [], 'clips not at 96 kbps (make them with tools/voice, which writes 96)');
});
