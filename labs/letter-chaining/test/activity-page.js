'use strict';
const fs = require('fs');
const path = require('path');
const dom = require('./dom');
const ROOT = path.join(__dirname, '..');

function activityPage(tiles) {
  const p = dom();
  const stack = [p.document.body];
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const match of html.matchAll(/<(\/)?([a-z][\w-]*)([^>]*)>/gi)) {
    const [, closing, tag, attrs] = match;
    if (closing) { if (stack.length > 1) stack.pop(); continue; }
    const el = p.document.createElement(tag);
    for (const a of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) {
      el.setAttribute(a[1], a[2] || '');
      if (a[1] === 'hidden') el.hidden = true;
    }
    stack[stack.length - 1].appendChild(el);
    if (!['meta', 'link', 'input', 'br', 'hr', 'img', 'path', 'circle', 'rect'].includes(tag) && !attrs.endsWith('/')) stack.push(el);
  }
  const local = new Map();
  if (tiles) local.set('pl-tile-set', JSON.stringify({ tiles }));
  p.sandbox.localStorage = { getItem: (key) => local.get(key) || null, setItem: (key, val) => local.set(key, val) };
  p.sandbox.setInterval = () => 0;
  p.document.visibilityState = 'visible';
  p.load(ROOT, 'js/data.js', 'js/chain-validation.js', 'js/words.js', 'js/chains.js', 'js/art.js', 'js/pictures.js');
  let token = 0;
  const calls = [];
  const Sound = {
    stop: () => { token++; }, begin: () => ++token, alive: (id) => id === token,
    wait: () => Promise.resolve(true), word: (word) => { calls.push(word); return Promise.resolve('clip'); },
    letterSound: () => Promise.resolve(true), hasLetterSound: () => true,
    preloadWords() {}, chime() {},
  };
  p.sandbox.PL.Sound = Sound;
  p.load(ROOT, 'js/ui.js', 'js/lesson.js', 'js/chain-view.js', 'js/chain-activity.js', 'js/spy-activity.js', 'js/teacher-gate.js');
  const $ = (id) => p.document.getElementById(id);
  return { ...p, PL: p.sandbox.PL, $, calls, Sound };
}

module.exports = activityPage;
