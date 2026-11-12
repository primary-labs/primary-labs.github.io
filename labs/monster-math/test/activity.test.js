'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const page = require('./dom');
const ROOT = path.join(__dirname, '..');

function activity() {
  const p = page();
  for (const id of ['problem', 'instr', 'stage', 'cheerRow', 'nextRow', 'answers', 'hint', 'stars', 'cheer', 'next', 'sfx']) p.add(id === 'next' ? 'button' : 'div', id);
  for (const [id, key, values] of [['opSeg', 'op', ['+', '-']], ['kindSeg', 'kind', ['monster', 'robot']], ['maxSeg', 'max', ['5', '10']]]) {
    const group = p.add('div', id);
    values.forEach((value, i) => { const b = p.add('button', id + i, group); b.dataset[key] = value; b.setAttribute('aria-pressed', String(i === 0)); });
  }
  p.load(ROOT, 'js/problems.js', 'js/phrases.js');
  const problems = [];
  p.sandbox.MM.Problems.make = (op) => { const n = { a: 3, b: 1, ans: op === '+' ? 4 : 2, choices: [1, op === '+' ? 4 : 2, 5], key: String(problems.length) }; problems.push(n); return n; };
  p.sandbox.MM.Sound = p.Sound;
  p.sandbox.MM.Art = { friend: () => '', icons: {}, X: '<span class="x"></span>' };
  p.load(ROOT, 'js/app.js');
  return { ...p, problems, $: (id) => p.document.getElementById(id) };
}

test('changing friends preserves counting and solved navigation, including repeat taps', () => {
  const p = activity(), { $ } = p;
  $('#stage').querySelector('.char').emit('click');
  $('#kindSeg1').emit('click');
  assert.equal($('#stage').querySelector('.badge').textContent, '1');
  assert.equal($('#nextRow').hidden, true);
  $('#answers').children[1].emit('click');
  for (const id of ['kindSeg0', 'kindSeg0', 'kindSeg1']) {
    $(id).emit('click');
    assert.equal($('#nextRow').hidden, false);
    assert.ok($('#answers').children.every((b) => b.disabled));
    assert.equal(p.problems.length, 1);
  }
});

test('keyboard wrong answer, solve and Next leave focus on a visible usable control', () => {
  const p = activity(), { $ } = p;
  for (let i = 0; i < 3; i++) {
    const wrong = $('#answers').children[0]; wrong.focus(); wrong.emit('click');
    assert.ok($('#answers').contains(p.document.activeElement));
    assert.equal(p.document.activeElement.disabled, false);
    $('#answers').children[1].emit('click');
    assert.equal(p.document.activeElement, $('#next'));
    $('#next').emit('click');
    assert.ok($('#answers').contains(p.document.activeElement));
    assert.equal(p.document.activeElement.disabled, false);
  }
});

test('reselecting operation or range keeps the current work; changing them resets once', () => {
  const p = activity(), { $ } = p;
  $('#stage').querySelector('.char').emit('click');
  $('#opSeg0').emit('click'); $('#maxSeg0').emit('click');
  assert.equal(p.problems.length, 1);
  assert.ok($('#stage').querySelector('.badge'));
  $('#maxSeg1').emit('click');
  assert.equal(p.problems.length, 2);
  assert.equal($('#stage').querySelector('.badge'), null);
});

test('the final subtraction crossing can be undone and locks answers until crossed again', () => {
  const p = activity(), { $ } = p;
  $('#opSeg1').emit('click');
  let chars = $('#stage').querySelectorAll('.char');
  assert.ok($('#answers').children.every((b) => b.disabled));
  chars[0].emit('click');
  assert.ok($('#answers').children.every((b) => !b.disabled));
  chars[1].emit('click');
  assert.ok(chars[1].querySelector('.badge'));
  chars[0].emit('click');
  assert.ok($('#answers').children.every((b) => b.disabled));
  assert.equal($('#stage').querySelector('.badge'), null);
  chars[2].emit('click');
  assert.ok($('#answers').children.every((b) => !b.disabled));
  $('#answers').children[1].emit('click');
  assert.equal($('#nextRow').hidden, false);
});
