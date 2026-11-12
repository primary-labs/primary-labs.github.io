'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const page = require('../../monster-math/test/dom');
const ROOT = path.join(__dirname, '..');

function activity() {
  const p = page();
  const game = p.add('section', 'game');
  for (const id of ['tray', 'boxes', 'card', 'hearLabel', 'prompt', 'feedback', 'soundNotice', 'nextRow', 'nextLabel', 'nextBtn', 'hearBtn', 'promptBtn', 'sfx']) p.add(id.endsWith('Btn') ? 'button' : 'div', id, game);
  for (const value of ['blend', 'segment']) { const b = p.add('button', value, game); b.dataset.mode = value; }
  p.load(ROOT, 'js/words.js', 'js/rounds.js', 'js/phrases.js');
  const SB = p.sandbox.SB;
  SB.Sound = p.Sound; SB.Art = { picture: () => '', icons: {} };
  let drop;
  SB.Drag = { justDragged: () => false, attach(tray, selector, handlers) { drop = handlers.drop; } };
  SB.Levels = { init() {}, setCurrent() {} };
  p.load(ROOT, 'js/ui.js', 'js/boxes.js', 'js/segment-tray.js', 'js/segment.js', 'js/blend.js', 'js/app.js');
  return { ...p, SB, $: (id) => p.document.getElementById(id), drop: (...args) => drop(...args) };
}

test('directions retain their meaning before and after solving Blend and Segment', async () => {
  const p = activity(), { $, SB } = p;
  $('#promptBtn').emit('click');
  assert.equal(p.calls.at(-1), 'phrases/which');
  $('#tray').querySelector('.choice[data-word="cat"]').emit('click');
  $('#promptBtn').emit('click');
  assert.equal(p.calls.at(-1), 'phrases/which');
  await p.tick(1300);
  $('#segment').emit('click'); await p.tick(700);
  $('#promptBtn').emit('click'); assert.equal(p.calls.at(-1), 'phrases/boxes');
  for (let i = 0; i < 3; i++) SB.Boxes.box(i).emit('click');
  await p.tick(1500);
  $('#promptBtn').emit('click'); assert.equal(p.calls.at(-1), 'phrases/letters');
  for (const l of 'cat') $('#tray').querySelector('.tile[data-letter="' + l + '"]').emit('click');
  $('#promptBtn').emit('click'); assert.equal(p.calls.at(-1), 'phrases/letters');
  assert.ok($('#boxes').classList.contains('is-done'));
});

test('tapping, keyboard activation and dragging all place counters at the chosen box', async () => {
  const p = activity(), { $, SB } = p;
  $('#segment').emit('click'); await p.tick(700);
  SB.Boxes.box(2).emit('click', { detail: 1 });
  assert.equal(SB.Boxes.filled(2), true); assert.equal(SB.Boxes.filled(0), false);
  SB.Boxes.box(1).focus(); SB.Boxes.box(1).emit('click');
  assert.equal(SB.Boxes.filled(1), true); assert.equal(SB.Boxes.filled(0), false);
  const remaining = $('#tray').querySelector('.counter');
  assert.equal(p.drop(remaining, 330, 50), false, 'dropping on a filled box leaves the counter in the tray');
  assert.equal($('#tray').querySelector('.counter'), remaining);
  assert.equal(p.drop(remaining, 40, 50), true);
  assert.equal(SB.Boxes.filled(0), true);
  await p.tick(1500);
  assert.equal($('#tray').classList.contains('tray--tiles'), true);
});

test('a canceled move to letters cannot change the new activity', async () => {
  const p = activity(), { $, SB } = p;
  $('#segment').emit('click'); await p.tick(700);
  for (let i = 0; i < 3; i++) SB.Boxes.box(i).emit('click');
  $('#blend').emit('click');
  await p.tick(2000);
  assert.equal($('#tray').classList.contains('tray--choices'), true);
  assert.equal($('#game').getAttribute('aria-pressed'), null, 'the activity surface is not a mode button');
});

test('missing sound status stays visible until that sound plays on retry', () => {
  const p = activity(), { $ } = p;
  p.Sound.availability('sounds/c', false);
  assert.equal($('#soundNotice').hidden, false);
  assert.match($('#soundNotice').textContent, /could not play.*try again/);
  p.Sound.availability('sounds/a', false);
  p.Sound.availability('sounds/c', true);
  assert.equal($('#soundNotice').hidden, false);
  p.Sound.availability('sounds/a', true);
  assert.equal($('#soundNotice').hidden, true);
});

test('a missing phoneme clears its highlight and the last counter waits for a successful retry', async () => {
  const p = activity(), { $, SB } = p;
  let missing = true;
  const say = p.Sound.say;
  p.Sound.say = (id) => id.startsWith('sounds/') && missing ? Promise.resolve(false) : say(id);
  assert.equal(await SB.Boxes.sayOne(0), false);
  assert.equal($('#boxes').querySelector('.is-lit'), null);
  $('#segment').emit('click'); await p.tick(700);
  for (let i = 0; i < 3; i++) SB.Boxes.box(i).emit('click');
  await p.tick(1600);
  assert.equal($('#tray').classList.contains('tray--counters'), true);
  assert.equal($('#boxes').classList.contains('is-done'), false);
  missing = false;
  SB.Boxes.box(2).emit('click');
  await p.tick(1);
  assert.equal($('#tray').classList.contains('tray--tiles'), true);
});
