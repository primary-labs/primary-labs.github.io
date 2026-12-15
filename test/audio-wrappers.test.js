'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function payload(source, namespace, id) {
  const clips = [];
  vm.runInNewContext(source, { window: { [namespace]: { Sound: {
    addClip: (name, mime, b64) => clips.push({ name, mime, bytes: Buffer.from(b64, 'base64') })
  } } } }, { timeout: 1000 });
  assert.equal(clips.length, 1, id + ': one registration');
  assert.equal(clips[0].name, id);
  assert.equal(clips[0].mime, 'audio/mpeg');
  return clips[0].bytes;
}

for (const [lab, ns] of [['letter-chaining', 'PL'], ['monster-math', 'MM'],
  ['story-puzzles', 'SP'], ['sound-boxes', 'SB'], ['sentence-builder', 'SN']]) {
  test(lab + ': every wrapper contains its sibling MP3 bytes', () => {
    const audio = path.join(__dirname, '..', 'labs', lab, 'assets', 'audio');
    for (const group of fs.readdirSync(audio).filter((name) => fs.statSync(path.join(audio, name)).isDirectory())) {
      for (const file of fs.readdirSync(path.join(audio, group)).filter((f) => f.endsWith('.mp3'))) {
        const name = path.basename(file, '.mp3');
        const id = ns === 'PL' || ns === 'SB' ? group + '/' + name : name;
        const source = fs.readFileSync(path.join(audio, group, name + '.js'), 'utf8');
        assert.deepEqual(payload(source, ns, id), fs.readFileSync(path.join(audio, group, file)), group + '/' + file);
      }
    }
  });
}

test('wrapper comparison rejects stale embedded audio', () => {
  const source = 'window.SP.Sound.addClip("word", "audio/mpeg", "b2xk");';
  assert.throws(() => assert.deepEqual(payload(source, 'SP', 'word'), Buffer.from('new')));
  assert.throws(() => payload(source, 'SP', 'different-id'));
});
