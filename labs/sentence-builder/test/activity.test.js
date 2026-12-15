'use strict';
// The activity on a fake page: building and growing sentences, wrong tiles, stray taps, the end,
// the teacher's setting, and moving between stories.
const test = require('node:test');
const assert = require('node:assert/strict');
const activity = require('./page');

// Taps the right tile and waits for its reading and the next step.
async function placeRight(p) {
  p.tile(p.right()).emit('click');
  await p.tick(1500);
}
async function buildSentence(p) {
  while (p.SN.Build.step(p.build())) await placeRight(p);
}

test('a sentence starts with Noun and Verb, then grows a slot at a time against a new picture', async () => {
  const p = activity();
  assert.equal(p.$('storyTitle').textContent, 'The Wet Dog');
  assert.equal(p.picture(), 'wet-dog-1-base');
  assert.deepEqual(p.slots(), ['who open', 'does waiting']);
  assert.deepEqual([...p.tiles()].sort(), ['cat', 'dog', 'pig']);
  assert.equal(p.$('prompt').textContent, 'Who is in the picture?');

  p.tile('dog').emit('click');
  assert.deepEqual(p.slots(), ['who=dog', 'does waiting'], 'the next slot waits while the word is said');
  assert.ok(p.tiles().every((w) => ['cat', 'dog', 'pig'].includes(w)), 'the tray holds outlines, not new tiles yet');
  await p.tick(1500);
  assert.deepEqual(p.calls.slice(-2), ['dog', 'ask-does']);
  assert.deepEqual(p.slots(), ['who=dog', 'does open']);
  assert.equal(p.picture(), 'wet-dog-1-base', 'who and does share the base picture');
  assert.equal(p.$('scene').classList.contains('is-new'), false);

  p.tile('runs').emit('click');
  await p.tick(1500);
  assert.deepEqual(p.calls.slice(-3), ['runs', 'the-dog-runs', 'ask-kind'], 'word, the sentence, then the new question');
  assert.equal(p.picture(), 'wet-dog-1-kind');
  assert.equal(p.$('scene').classList.contains('is-new'), true, 'the changed picture is marked');
  assert.ok(p.$('feedback').textContent.endsWith('Picture: ' + p.build().story.sentences[0].pics.kind.alt + '.'),
    'screen readers hear what the picture shows now');
  assert.deepEqual(p.slots(), ['kind open', 'who=dog', 'does=runs'], 'Adjective opens before the noun');
  assert.ok(p.$('frame').querySelector('.slot--kind').classList.contains('is-new'));

  await placeRight(p);
  assert.equal(p.$('scene').classList.contains('is-new'), true, 'the how picture is marked in turn');
  await placeRight(p);
  assert.deepEqual(p.slots(), ['kind=big', 'who=dog', 'does=runs', 'how=fast', 'where open']);
  p.tile('to the pond').emit('click');
  await p.tick(1500);
  assert.deepEqual(p.calls.slice(-3), ['to-the-pond', 'the-big-dog-runs-fast-to-the-pond', 'read-it']);
  assert.equal(p.$('tray').hidden, true);
  assert.equal(p.$('nextRow').hidden, false);
  assert.equal(p.$('prompt').textContent, 'Now you read it.');
  assert.equal(p.$('rows').querySelector('.row[data-k="0"]').querySelector('.sent').textContent, 'The big dog runs fast to the pond.');

  await p.tick(800);
  p.$('nextBtn').emit('click');
  assert.equal(p.picture(), 'wet-dog-2-base');
  assert.equal(p.$('scene').classList.contains('is-new'), false, 'a new picture after Next has no ring');
});

test('a wrong tile fades in place, says its word and the try-again line, and nothing moves', async () => {
  const p = activity();
  const order = p.tiles();
  const wrong = order.find((w) => w !== 'dog');
  p.tile(wrong).emit('click');
  await p.tick(1000);
  assert.deepEqual(p.calls.slice(-2), [wrong, 'try-again']);
  assert.equal(p.$('feedback').textContent, 'Look at the picture. Try again.');
  assert.ok(p.tile(wrong).classList.contains('is-wrong'));
  assert.deepEqual(p.tiles(), order, 'the tray keeps its order');
  p.calls.length = 0;
  p.tile(wrong).emit('click');
  await p.tick(1000);
  assert.deepEqual(p.calls, [wrong, 'try-again'], 'a faded tile says the same again');
  assert.deepEqual(p.slots(), ['who open', 'does waiting'], 'and the sentence has not moved on');
});

test('stray and repeated taps do not skip or lose anything', async () => {
  const p = activity();
  const b = p.build();
  p.tile('dog').emit('click');
  for (let i = 0; i < 5; i++) { p.$('tray').querySelectorAll('button.tile').forEach((t) => t.emit('click')); await p.tick(200); }
  assert.equal(b.n, 1, 'taps on the outlines and on the new tiles as they came in did nothing');
  await p.tick(500);

  // The Next button waits too, and pressing it twice moves on once.
  while (b.n < b.steps.length - 1) await placeRight(p);
  p.tile(p.right()).emit('click');
  await p.tick(300);
  assert.equal(p.$('nextRow').hidden, false);
  p.$('nextBtn').emit('click');
  assert.equal(b.k, 0, 'Next is still waiting');
  await p.tick(800);
  p.$('nextBtn').emit('click');
  p.$('nextBtn').emit('click');
  assert.equal(b.k, 1);
  assert.equal(b.n, 0);
});

test('tapping something else during the reading brings the next step in at once, quietly', async () => {
  const p = activity();
  p.tile('dog').emit('click');
  await p.tick(100);
  p.$('promptBtn').emit('click');
  assert.deepEqual(p.slots(), ['who=dog', 'does open']);
  assert.equal(p.calls.at(-1), 'ask-does', 'the directions are the new step\'s');
  p.calls.length = 0;
  await p.tick(2000);
  assert.deepEqual(p.calls, [], 'the reading that was cut off does not resume');
});

test('the finished story shows four sentences, says the end, and offers the next story', async () => {
  const p = activity();
  for (let k = 0; k < 3; k++) {
    await buildSentence(p);
    await p.tick(800); p.$('nextBtn').emit('click'); await p.tick(1000);
  }
  const b = p.build();
  while (b.n < b.steps.length - 1) await placeRight(p);
  p.tile(p.right()).emit('click');
  await p.tick(300);
  assert.equal(p.$('done').hidden, false);
  assert.ok(p.$('done').classList.contains('is-waiting'), 'the end buttons wait before they show');
  p.$('nextStoryBtn').emit('click');
  assert.equal(p.$('storyTitle').textContent, 'The Wet Dog', 'and before they count');
  await p.tick(1500);
  assert.equal(p.$('nextRow').hidden, true);
  assert.equal(p.calls.at(-1), 'done');
  const sentences = p.$('rows').querySelectorAll('.sent').map((s) => s.textContent);
  assert.deepEqual(sentences, ['The big dog runs fast to the pond.', 'The big dog swims gladly in the pond.',
    'The wet dog sits sadly in the tub.', 'The wet dog jumps up on the bed.']);
  assert.ok(p.$('picker').querySelectorAll('.pill')[0].querySelector('.pill-check'), 'the story is ticked in the list');

  p.calls.length = 0;
  p.$('hearBtn').emit('click');
  await p.tick(10);
  assert.deepEqual(p.calls, ['wet-dog-start', 'the-big-dog-runs-fast-to-the-pond', 'the-big-dog-swims-gladly-in-the-pond',
    'the-wet-dog-sits-sadly-in-the-tub', 'the-wet-dog-jumps-up-on-the-bed']);

  p.$('nextStoryBtn').emit('click');
  assert.equal(p.$('storyTitle').textContent, 'The Hot Pig');
  await p.tick(300);
  assert.deepEqual(p.calls.slice(-2), ['hot-pig-start', 'ask-who']);
});

test('the story title is lit only while it is read', async () => {
  const p = activity();
  p.$('hearBtn').emit('click');
  await p.tick(10);
  assert.deepEqual(p.calls, ['wet-dog-start'], 'no sentence is finished yet');
  assert.equal(p.$('storyTitle').classList.contains('is-lit'), false);

  // The opener fails, so the question after it never plays.
  p.Sound.sayAll = (ids, each) => { p.calls.push(ids[0]); if (each) each(ids[0], 0); return Promise.resolve(false); };
  p.SN.App.again();
  await p.tick(300);
  assert.equal(p.calls.at(-1), 'wet-dog-start');
  assert.equal(p.$('storyTitle').classList.contains('is-lit'), false);
});

test('a story left while its last sentence is read is finished', async () => {
  const p = activity();
  for (let k = 0; k < 3; k++) {
    await buildSentence(p);
    await p.tick(800); p.$('nextBtn').emit('click'); await p.tick(1000);
  }
  const b = p.build();
  while (b.n < b.steps.length - 1) await placeRight(p);
  p.tile(p.right()).emit('click');
  await p.tick(100);
  p.SN.App.load(1, true);
  assert.ok(p.$('picker').querySelectorAll('.pill')[0].querySelector('.pill-check'), 'the story is ticked in the list');
  p.SN.App.load(0, true);
  assert.notEqual(p.build(), b, 'and starts fresh');
  assert.equal(p.build().k, 0);
  assert.equal(p.build().n, 0);
});

test('the teacher setting stops new sentences at its level, says so, and is saved', async () => {
  const p = activity();
  const short = p.$('growSeg').querySelectorAll('button')[0];
  assert.equal(short.textContent, 'Noun + Verb');
  assert.equal(p.$('growSeg').querySelectorAll('button')[3].getAttribute('aria-pressed'), 'true', 'all steps by default');
  assert.equal(p.$('growStatus').textContent, '', 'nothing to confirm yet');
  short.emit('click');
  assert.equal(p.$('growSeg').querySelectorAll('button')[0].getAttribute('aria-pressed'), 'true');
  assert.equal(p.$('growExample').textContent, 'Like this: The dog runs.');
  assert.equal(p.$('growStatus').textContent, 'Saved. New stories stop at Noun + Verb.');
  assert.equal(p.local.get('pl-sentence-builder-grow'), '"base"');
  assert.equal(p.build().grow, 'base', 'the open story had nothing built, so it switches');
  assert.deepEqual(p.slots(), ['who open', 'does waiting']);
  await placeRight(p);
  await placeRight(p);
  assert.equal(p.$('nextRow').hidden, false, 'two steps finish the sentence');
  assert.equal(p.$('rows').querySelector('.sent').textContent, 'The dog runs.');

  const again = activity({ stored: { 'pl-sentence-builder-grow': '"how"' } });
  assert.equal(again.build().grow, 'how');
  assert.equal(activity({ stored: { 'pl-sentence-builder-grow': 'nonsense' } }).build().grow, 'where');
});

test('changing the setting never loses a started story', async () => {
  const p = activity();
  await placeRight(p);
  const started = p.build();
  p.$('growSeg').querySelectorAll('button')[0].emit('click');
  assert.equal(p.build(), started, 'the open story keeps what was built');
  assert.equal(p.build().grow, 'where', 'and its own length');
  assert.deepEqual(p.slots().slice(0, 2), ['who=dog', 'does open']);
  p.SN.App.load(1, true);
  assert.equal(p.build().grow, 'base', 'another story starts at the new length');
  p.SN.App.load(0, true);
  assert.equal(p.build(), started, 'and the started one is still there');
});

test('a story left half built keeps its words; a finished one starts fresh', async () => {
  const p = activity({ hash: '#little-frog' });
  assert.equal(p.$('storyTitle').textContent, 'The Little Frog', 'the address opens a story');
  await placeRight(p);
  const left = p.build();
  p.SN.App.load(0, true);
  assert.equal(p.$('storyTitle').textContent, 'The Wet Dog');
  p.SN.App.load(2, true);
  assert.equal(p.build(), left);
  assert.deepEqual(p.slots(), ['who=frog', 'does open']);
});

test('keyboard: the focus follows to the next tiles and the Next button', async () => {
  const p = activity();
  const keyTap = async () => { const t = p.tile(p.right()); t.focus(); t.emit('click'); await p.tick(1500); };
  await keyTap();
  assert.ok(p.document.activeElement.classList.contains('tile--does'), 'on a tile of the next step');
  while (p.SN.Build.step(p.build())) await keyTap();
  assert.equal(p.document.activeElement.id, 'nextBtn');
});
