'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const page = require('../../monster-math/test/dom');
const ROOT = path.join(__dirname, '..');

function picker() {
  const p = page();
  const menu = p.add('div', 'menu', undefined, 'stories-menu');
  const button = p.add('button', 'storiesBtn', menu);
  const panel = p.add('div', 'storiesPanel', menu); panel.hidden = true;
  const list = p.add('div', 'picker', panel);
  p.load(ROOT, 'js/stories.js');
  p.sandbox.SN.icons = {}; p.sandbox.SN.Sound = p.Sound;
  p.load(ROOT, 'js/picker.js');
  const selected = [], placed = [true, false, true, false]; // stands for what has been built
  const widget = p.sandbox.SN.Picker((n) => { selected.push(n); placed.fill(false); widget.render(n, {}); });
  widget.render(0, {});
  return { ...p, button, panel, list, selected, placed };
}

test('choosing the open story keeps what has been built and returns focus to Stories', () => {
  const p = picker();
  p.button.emit('click');
  const current = p.list.querySelector('.pill[aria-pressed="true"]');
  assert.equal(p.document.activeElement, current);
  current.emit('click');
  assert.equal(p.panel.hidden, true);
  assert.equal(p.document.activeElement, p.button);
  assert.deepEqual(p.placed, [true, false, true, false]);
  assert.deepEqual(p.selected, []);
});

test('selecting another story, Escape, outside taps and toggling all close with visible focus', () => {
  const p = picker();
  p.button.emit('click');
  const other = p.list.querySelectorAll('.pill')[1]; other.focus(); other.emit('click');
  assert.deepEqual(p.selected, [1]);
  assert.equal(p.document.activeElement, p.button);
  p.button.emit('click');
  p.document.emit('keydown', { key: 'Escape' });
  assert.equal(p.document.activeElement, p.button);
  p.button.emit('click');
  p.document.emit('pointerdown', { target: p.document.body });
  assert.equal(p.document.activeElement, p.button);
  p.button.emit('click'); p.button.emit('click');
  assert.equal(p.panel.hidden, true);
  assert.equal(p.document.activeElement, p.button);
});
