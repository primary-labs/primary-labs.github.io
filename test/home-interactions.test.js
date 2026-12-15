'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const page = require('../labs/monster-math/test/dom');
const ROOT = path.join(__dirname, '..');

function filters(search = '') {
  const p = page();
  p.sandbox.URLSearchParams = URLSearchParams;
  p.sandbox.location = { search, pathname: '/', hash: '#labs' };
  let address;
  p.sandbox.history.replaceState = (_, unused, value) => { address = value; };
  const controls = p.add('div', 'labFilters');
  const groups = {};
  for (const [name, values] of [['grade', ['', 'k', '1']], ['subject', ['', 'reading', 'math']]]) {
    const group = p.add('div', name, controls);
    group.setAttribute('data-filter', name); groups[name] = group;
    for (const value of values) p.add('button', name + value, group).value = value;
  }
  const count = p.add('p', 'labCount'); p.add('div', 'labStatus');
  const reset = p.add('button', 'labReset');
  const list = p.add('ul', 'labList');
  for (const [name, grades, subject] of [['mm', 'k 1', 'math'], ['sb', 'k 1', 'reading'],
    ['lc', '1', 'reading'], ['sp', '1', 'reading']]) {
    const item = p.add('li', name, list, 'lab-item');
    item.setAttribute('data-grade', grades); item.setAttribute('data-subject', subject);
  }
  p.load(ROOT, 'assets/lab-filter.js');
  return { ...p, groups, count, reset, list, address: () => address,
    choose(name, value) { controls.emit('click', { target: groups[name].children.find((b) => b.value === value) }); },
    shown() { return list.children.filter((i) => !i.hidden).map((i) => i.id); } };
}

test('home filtering combines grade and subject and preserves bookmark fields', () => {
  const p = filters('?grade=k&subject=reading&extra=keep');
  assert.deepEqual(p.shown(), ['sb']);
  p.choose('subject', 'math'); assert.deepEqual(p.shown(), ['mm']);
  p.choose('grade', '1'); assert.deepEqual(p.shown(), ['mm']);
  p.choose('subject', 'reading'); assert.deepEqual(p.shown(), ['sb', 'lc', 'sp']);
  assert.match(p.address(), /extra=keep/);
  assert.match(p.address(), /#labs$/);
});

test('empty old Grade 2 bookmarks reset into visible filters with focus', () => {
  const p = filters('?grade=2&subject=math');
  assert.deepEqual(p.shown(), []);
  assert.equal(p.count.textContent, 'No Grade 2 math labs yet.');
  assert.equal(p.reset.hidden, false);
  p.reset.focus(); p.reset.emit('click');
  assert.equal(p.shown().length, 4);
  assert.equal(p.document.activeElement, p.groups.grade.children[0]);
  assert.equal(p.address(), '/#labs');
  assert.equal(p.reset.hidden, true);
  const invalid = filters('?grade=unknown&subject=unknown');
  assert.equal(invalid.shown().length, 4);
});

test('home demo changes one tile through the chain, lights its position, and restarts', () => {
  const p = page();
  const word = p.add('p', 'demoWord'), status = p.add('p', 'demoStatus');
  const light = p.add('span', 'demoLight', undefined, 'demo-light is-blank');
  for (let k = 0; k < 3; k++) p.add('span', 'lamp' + k, light, 'demo-lamp');
  const trail = p.add('ol', 'demoTrail'), button = p.add('button', 'demoBtn');
  p.load(ROOT, 'assets/home.js');
  const lit = () => light.children.map((l) => l.className.replace('demo-lamp', '').trim());
  for (const [expected, lamps] of [['cot', ['', 'demo-lamp--slow', '']], ['dot', ['demo-lamp--go', '', '']],
    ['dog', ['', '', 'demo-lamp--stop']], ['dig', ['', 'demo-lamp--slow', '']], ['did', ['', '', 'demo-lamp--stop']],
    ['dad', ['', 'demo-lamp--slow', '']]]) {
    button.emit('click'); assert.equal(word.textContent, expected);
    assert.equal(trail.children.at(-1).textContent, expected);
    assert.equal(word.children.filter((c) => c.classList.contains('is-changed')).length, 1);
    assert.ok(word.children.every((c) => /^demo-tile demo-tile--[vc]/.test(c.className)));
    assert.deepEqual(lit(), lamps, expected);
    assert.equal(light.classList.contains('is-blank'), false);
    assert.match(status.innerHTML, /sound changed/);
  }
  assert.equal(button.textContent, 'Start again');
  button.emit('click');
  assert.equal(word.textContent, 'cat'); assert.equal(trail.children.length, 1);
  assert.equal(light.classList.contains('is-blank'), true, 'nothing has changed on the first word');
  assert.deepEqual(lit(), ['', '', '']);
  assert.equal(button.textContent, 'Change one sound');
});
