'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');

const SN = load('js/stories.js', 'js/build.js', 'js/phrases.js');
const ids = SN.Phrases.ids;
const all = () => [...SN.Phrases.all()];
const story = (id) => SN.STORIES.find((s) => s.id === id);

test('ids are unique, safe file names', () => {
  assert.equal(new Set(all().map((p) => p.id)).size, all().length);
  for (const p of all()) assert.match(p.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, p.id);
});

test('each text is said by one clip', () => {
  const texts = all().map((p) => p.say);
  assert.equal(new Set(texts).size, texts.length);
});

test('every line the app can ask for exists', () => {
  for (const id of [ids.tryAgain(), ids.readIt(), ids.done()]) assert.ok(SN.Phrases.get(id), id);
  for (const st of SN.STEPS) assert.match(SN.Phrases.get(ids.ask(st.id)).say, /\?$/, st.id);
  for (const s of SN.STORIES) {
    assert.equal(SN.Phrases.get(ids.start(s)).say, `Let's tell the story of ${s.title}.`);
    for (const sentence of s.sentences) {
      for (const level of SN.LEVELS) assert.equal(SN.Phrases.get(ids.sentence(sentence, level)).say, SN.sentenceText(sentence, level));
      for (const st of SN.STEPS) {
        for (const w of [sentence[st.id].word, ...sentence[st.id].others]) assert.equal(SN.Phrases.get(ids.word(w)).say, w);
      }
    }
  }
});

test('every phrase is used: no clip is made for nothing', () => {
  const used = new Set([ids.tryAgain(), ids.readIt(), ids.done()]);
  for (const s of SN.STORIES) {
    const b = SN.Build.start(s, 'where');
    for (const id of SN.Phrases.forBuild(b)) used.add(id);
  }
  assert.deepEqual(all().map((p) => p.id).filter((id) => !used.has(id)), []);
});

test('forBuild lists only the lines a shorter build can say, once each', () => {
  const b = SN.Build.start(story('wet-dog'), 'base');
  const list = [...SN.Phrases.forBuild(b)];
  assert.equal(new Set(list).size, list.length);
  assert.ok(list.includes('the-dog-runs'));
  assert.ok(!list.includes('the-big-dog-runs'), 'no kind-level sentence');
  assert.ok(!list.includes('ask-kind'));
  for (const id of list) assert.ok(SN.Phrases.get(id), id);
});

test('spoken text has no digits', () => {
  for (const p of all()) assert.doesNotMatch(p.say, /\d/, `${p.id}: ${p.say}`);
});

test('sample ids', () => {
  const s = story('wet-dog').sentences[0];
  assert.equal(ids.sentence(s, 'where'), 'the-big-dog-runs-fast-to-the-pond');
  assert.equal(ids.word('to the pond'), 'to-the-pond');
  assert.equal(ids.start(story('hen-chick')), 'hen-chick-start');
  assert.equal(SN.Phrases.get('hen-chick-start').say, "Let's tell the story of Hen and Chick.");
  assert.equal(SN.Phrases.get('ask-who').say, 'Who is in the picture?');
});
