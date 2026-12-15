'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');

const SN = load('js/stories.js');
const STORIES = SN.STORIES;
const STEP_IDS = [...SN.STEPS.map((s) => s.id)];
const words = (text) => text.match(/[A-Za-z']+/g) || [];
const lower = (w) => w.toLowerCase();

// Every step of every sentence, with a name for messages.
const steps = STORIES.flatMap((story) => story.sentences.flatMap((s, i) =>
  STEP_IDS.map((id) => ({ story, n: i + 1, id, step: s[id], name: `${story.id} ${i + 1} ${id}` }))));

// A word a first grader can sound out with short vowels, as in Story Puzzles' test: consonants (or
// sh, ch, th, wh, qu), one short vowel, then at least one consonant (or ck, ng, nk).
const C = '(?:sh|ch|th|wh|qu|[bcdfghjklmnpqrstvwxyz])';
const DECODABLE = new RegExp(`^${C}*[aeiou](?:ck|ng|nk|${C})+$`);

// The What kind? and How? words the pictures know how to show (see the art brief): size against
// the scene, drips, heat lines; speed lines, an upward hop, no motion, a sad or a glad face.
const SHOWN = {
  kind: ['big', 'little', 'wet', 'hot'],
  how: ['fast', 'up', 'still', 'sadly', 'gladly']
};

test('story ids are unique, safe names, and every story has a title', () => {
  assert.equal(new Set(STORIES.map((s) => s.id)).size, STORIES.length);
  for (const s of STORIES) {
    assert.match(s.id, /^[a-z]+(-[a-z]+)*$/, s.id);
    assert.match(s.title, /^[A-Z][a-z]*( [A-Za-z][a-z]*)*$/, `${s.id}: "${s.title}"`);
  }
});

test('the steps grow the sentence in a fixed order, each against a picture level', () => {
  assert.deepEqual(STEP_IDS, ['who', 'does', 'kind', 'how', 'where']);
  for (const step of SN.STEPS) {
    assert.match(step.label, /^[A-Z][a-z ]*$/, `${step.id}: slot label is a part of speech`);
    assert.equal(step.label.toLowerCase(), step.term === 'preposition' ? 'prepositional phrase' : step.term,
      `${step.id}: label matches teacher term`);
    assert.ok(step.term, `${step.id}: has a teacher term`);
    assert.ok(SN.LEVELS.includes(step.level), `${step.id}: level ${step.level}`);
  }
  for (const level of SN.LEVELS) assert.ok(SN.STEPS.some((s) => s.level === level), `${level} has a step`);
});

test('every story has four sentences, each with all five steps', () => {
  for (const story of STORIES) {
    assert.equal(story.sentences.length, 4, story.id);
    for (const s of story.sentences) for (const id of STEP_IDS) assert.ok(s[id], `${story.id}: ${id}`);
  }
});

test('each step offers the right word and two different wrong ones', () => {
  for (const { step, name } of steps) {
    assert.equal(typeof step.word, 'string', name);
    assert.equal(step.others.length, 2, name);
    const tiles = [step.word, ...step.others];
    assert.equal(new Set(tiles).size, 3, `${name}: ${tiles.join(', ')}`);
  }
});

test('every tile fits its slot, so a wrong tile still makes a sentence', () => {
  for (const { id, step, name } of steps) {
    for (const t of [step.word, ...step.others]) {
      if (id === 'who') assert.match(t, /^[a-z]+$/, `${name}: "${t}"`);
      if (id === 'does') assert.match(t, /^[a-z]+s$/, `${name}: "${t}" is a present tense -s verb`);
      if (id === 'kind' || id === 'how') assert.ok(SHOWN[id].includes(t), `${name}: "${t}" can be drawn`);
      if (id === 'where') assert.match(t, /^(in|on|to) the [a-z]+$/, `${name}: "${t}"`);
    }
  }
});

test('each sentence has a picture for every level, with a well-formed id and alt text', () => {
  const ids = [];
  for (const story of STORIES) {
    story.sentences.forEach((s, i) => {
      assert.deepEqual(Object.keys(s.pics), [...SN.LEVELS], `${story.id} ${i + 1}`);
      for (const level of SN.LEVELS) {
        const pic = s.pics[level];
        assert.equal(pic.id, `${story.id}-${i + 1}-${level}`);
        assert.match(pic.alt, /^an? [a-z].*[a-z]$/, `${pic.id}: "${pic.alt}"`);
        ids.push(pic.id);
      }
    });
  }
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, STORIES.length * 4 * SN.LEVELS.length);
});

test('the alt text names the who word, and the kind word from the kind level on', () => {
  for (const story of STORIES) {
    story.sentences.forEach((s, i) => {
      for (const level of SN.LEVELS) {
        const alt = s.pics[level].alt;
        assert.ok(words(alt).includes(s.who.word), `${story.id} ${i + 1} ${level}: "${alt}"`);
        if (level !== 'base') assert.ok(words(alt).includes(s.kind.word), `${story.id} ${i + 1} ${level}: "${alt}"`);
      }
    });
  }
});

test('the words are decodable: short-vowel words, the listed sight words and -ly words', () => {
  const sight = new Set(SN.SIGHT), ly = new Set(SN.LY_WORDS);
  const texts = STORIES.flatMap((story) => [story.title, ...steps.filter((x) => x.story === story)
    .flatMap(({ step }) => [step.word, ...step.others])]);
  for (const text of texts) {
    for (const w of words(text).map(lower)) {
      assert.ok(sight.has(w) || ly.has(w) || DECODABLE.test(w), `"${w}" in "${text}"`);
    }
  }
});

test('every listed sight and -ly word is used, and needs listing', () => {
  const used = new Set(steps.flatMap(({ step }) => [step.word, ...step.others].flatMap(words)).map(lower));
  for (const w of [...SN.SIGHT, ...SN.LY_WORDS]) assert.ok(used.has(w), `"${w}" is used`);
  for (const w of SN.SIGHT) assert.ok(!DECODABLE.test(w), `"${w}" is decodable, so it isn't a sight word`);
  for (const w of SN.LY_WORDS) assert.match(w, /ly$/, w);
  for (const w of SN.LY_WORDS) assert.ok(DECODABLE.test(w.slice(0, -2)), `"${w}" is a short-vowel word + ly`);
});

test('sentenceText builds the sentence up to a level', () => {
  const s = STORIES.find((st) => st.id === 'wet-dog').sentences[0];
  assert.equal(SN.sentenceText(s, 'base'), 'The dog runs.');
  assert.equal(SN.sentenceText(s, 'kind'), 'The big dog runs.');
  assert.equal(SN.sentenceText(s, 'how'), 'The big dog runs fast.');
  assert.equal(SN.sentenceText(s, 'where'), 'The big dog runs fast to the pond.');
});

test('every level reads as four different sentences', () => {
  for (const story of STORIES) {
    for (const level of SN.LEVELS) {
      const lines = story.sentences.map((s) => SN.sentenceText(s, level));
      for (const line of lines) assert.match(line, /^The [a-z ]+\.$/, `${story.id}: "${line}"`);
      if (level !== 'base') assert.equal(new Set(lines).size, 4, `${story.id} ${level}: ${lines.join(' ')}`);
    }
  }
});
