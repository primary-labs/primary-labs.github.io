'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { digest } = require('../tools/audio-provenance');

// later: a second phrase of the same lab, for a batch that fails part way.
for (const [lab, id, text, later] of [['story-puzzles', 'fat-cat-1', 'Pam has a cat.', 'fat-cat-2'],
  ['sound-boxes', 'which', 'Which picture?', 'again'],
  ['sentence-builder', 'the-dog-runs', 'The dog runs.', 'the-dog-swims']]) {
  const build = require('../labs/' + lab + '/tools/build-audio');
  test(lab + ': provenance validates bytes before any output changes', (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'provenance-'));
    t.after(() => fs.rmSync(dir, { recursive: true }));
    fs.mkdirSync(path.join(dir, 'phrases'));
    const mp3 = path.join(dir, 'phrases', id + '.mp3');
    const wrapper = path.join(dir, 'phrases', id + '.js');
    const metadata = path.join(dir, 'made-from.json');
    const manifest = path.join(dir, 'manifest.json');
    fs.writeFileSync(mp3, 'reviewed take');
    const valid = { id, text, sha256_mp3: digest(mp3) };
    const supply = (clips) => fs.writeFileSync(manifest, JSON.stringify({ clips }));
    supply([valid]);
    build(dir, manifest);
    const before = [wrapper, metadata, path.join(dir, 'index.js')].map((f) => fs.readFileSync(f, 'utf8'));
    for (const clip of [{ ...valid, sha256_mp3: 'wrong' }, { id, text },
      { ...valid, text: 'Outdated line' }, { ...valid, id: 'wrong-id' }]) {
      supply([clip]);
      fs.writeFileSync(mp3, 'replaced audio');
      assert.throws(() => build(dir, manifest), /digest|text|provenance|manifest/);
      assert.deepEqual([wrapper, metadata, path.join(dir, 'index.js')].map((f) => fs.readFileSync(f, 'utf8')), before);
      fs.writeFileSync(mp3, 'reviewed take');
    }
    supply([valid, { ...valid, id: later }]);
    fs.writeFileSync(path.join(dir, 'phrases', later + '.mp3'), 'different later take');
    assert.throws(() => build(dir, manifest), /digest/);
    assert.equal(fs.readFileSync(metadata, 'utf8'), before[1], 'later failure does not partially update metadata');
    fs.unlinkSync(path.join(dir, 'phrases', later + '.mp3'));
    fs.writeFileSync(metadata, JSON.stringify({ [id]: text }));
    assert.throws(() => build(dir), /unresolved/, 'text-only metadata cannot certify any bytes');
    fs.writeFileSync(metadata, JSON.stringify({ [id]: { text, sha256: digest(mp3), source: 'legacy-text' } }));
    build(dir);
    fs.writeFileSync(mp3, 'replaced audio');
    assert.throws(() => build(dir), /unresolved/, 'a legacy baseline cannot certify replacement bytes');
  });
}
