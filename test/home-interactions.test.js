'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const page = require('../labs/monster-math/test/dom');
const ROOT = path.join(__dirname, '..');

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
