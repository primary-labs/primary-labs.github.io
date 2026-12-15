'use strict';
// The build of a story (js/build.js), without the page: steps, tiles, right and wrong taps,
// levels, and moving on.
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');

const SN = load('js/stories.js', 'js/build.js');
const Build = SN.Build;
const story = SN.STORIES.find((s) => s.id === 'wet-dog');
const ids = (list) => [...list].map((st) => st.id);
const words = (b) => [...Build.tiles(b)].map((t) => t.word);
// A fixed "random" source, so tray orders are the same every run.
function seeded(seed = 1) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

// Taps the right tile of every step of the current sentence and returns the results.
function buildSentence(b) {
  const out = [];
  while (Build.step(b)) out.push(Build.tap(b, b.story.sentences[b.k][Build.step(b).id].word));
  return out;
}

test('the words go in sentence order', () => {
  assert.deepEqual([...SN.WORD_ORDER].sort(), ids(SN.STEPS).sort());
  const s = story.sentences[0];
  assert.equal('The ' + SN.WORD_ORDER.map((id) => s[id].word).join(' ') + '.', SN.sentenceText(s, 'where'));
});

test('the steps stop at the level the teacher picked', () => {
  assert.deepEqual(ids(Build.stepsTo('base')), ['who', 'does']);
  assert.deepEqual(ids(Build.stepsTo('kind')), ['who', 'does', 'kind']);
  assert.deepEqual(ids(Build.stepsTo('how')), ['who', 'does', 'kind', 'how']);
  assert.deepEqual(ids(Build.stepsTo('where')), ['who', 'does', 'kind', 'how', 'where']);
});

test('each step shows its right word and its two others, in an order that stays put', () => {
  const b = Build.start(story, 'where', seeded());
  const first = words(b);
  assert.deepEqual([...first].sort(), ['cat', 'dog', 'pig']);
  const wrong = first.find((w) => w !== 'dog');
  assert.equal(Build.tap(b, wrong).result, 'wrong');
  assert.deepEqual(words(b), first, 'a wrong tap does not reshuffle');
  assert.deepEqual([...Build.tiles(b)].filter((t) => t.wrong).map((t) => t.word), [wrong]);
  assert.equal(Build.tap(b, wrong).result, 'again');
  assert.equal(Build.tap(b, 'frog').result, 'none', 'not a tile of this step');
  assert.equal(b.n, 0, 'wrong taps do not move on');
});

test('tray orders are shuffled, not always the right word first', () => {
  const firsts = new Set();
  for (let i = 0; i < 80; i++) {
    const b = Build.start(story, 'where');
    firsts.add(Build.tiles(b)[0].word === 'dog');
  }
  assert.deepEqual([...firsts].sort(), [false, true]);
});

test('a right tap says which level it completed, and the picture follows the step', () => {
  const b = Build.start(story, 'where', seeded());
  assert.equal(Build.picture(b).id, 'wet-dog-1-base');
  let r = Build.tap(b, 'dog');
  assert.deepEqual({ ...r }, { result: 'right', step: 'who', level: null, sentence: false, story: false });
  assert.equal(Build.readable(b, 0), null, 'only "dog": no sentence yet');
  r = Build.tap(b, 'runs');
  assert.equal(r.level, 'base');
  assert.equal(Build.readable(b, 0), 'base');
  assert.equal(Build.picture(b).id, 'wet-dog-1-kind', 'the next step is built against the kind picture');
  assert.equal(Build.tap(b, 'big').level, 'kind');
  assert.equal(Build.tap(b, 'fast').level, 'how');
  r = Build.tap(b, 'to the pond');
  assert.deepEqual({ ...r }, { result: 'right', step: 'where', level: 'where', sentence: true, story: false });
  assert.equal(Build.picture(b).id, 'wet-dog-1-where', 'a finished sentence keeps its last picture');
  assert.deepEqual([...Build.tiles(b)], []);
  assert.equal(Build.tap(b, 'dog').result, 'none');
});

test('placed words: everything in finished sentences, the steps done in the current one', () => {
  const b = Build.start(story, 'how', seeded());
  Build.tap(b, 'dog');
  assert.deepEqual({ ...Build.placed(b, 0) }, { who: 'dog' });
  assert.deepEqual({ ...Build.placed(b, 1) }, {});
  buildSentence(b);
  assert.deepEqual({ ...Build.placed(b, 0) }, { who: 'dog', does: 'runs', kind: 'big', how: 'fast' });
  assert.equal(Build.next(b), true);
  assert.deepEqual({ ...Build.placed(b, 0) }, { who: 'dog', does: 'runs', kind: 'big', how: 'fast' });
  assert.equal(Build.readable(b, 0), 'how');
  assert.deepEqual({ ...Build.placed(b, 1) }, {});
});

test('a whole story at each length, then no more', () => {
  for (const grow of SN.LEVELS) {
    const b = Build.start(story, grow, seeded());
    const steps = Build.stepsTo(grow).length;
    for (let k = 0; k < 4; k++) {
      assert.equal(Build.next(b), false, 'no next before the sentence is done');
      const results = buildSentence(b);
      assert.equal(results.length, steps);
      assert.ok(results.every((r) => r.result === 'right'));
      assert.deepEqual(results.filter((r) => r.level).map((r) => r.level), [...SN.LEVELS.slice(0, SN.LEVELS.indexOf(grow) + 1)]);
      assert.equal(Build.sentenceDone(b), true);
      assert.equal(results.at(-1).story, k === 3);
      assert.equal(Build.storyDone(b), k === 3);
      if (k < 3) assert.equal(Build.next(b), true);
    }
    assert.equal(Build.next(b), false, 'the story is done');
    assert.equal(Build.picture(b).id, `wet-dog-4-${grow}`);
  }
});

test('wrong taps are remembered per sentence', () => {
  const b = Build.start(story, 'base', seeded());
  Build.tap(b, 'cat');
  buildSentence(b);
  Build.next(b);
  buildSentence(b);
  Build.next(b);
  assert.equal(Build.tap(b, 'cat').result, 'wrong', 'cat is offered again in sentence 3, fresh');
});
