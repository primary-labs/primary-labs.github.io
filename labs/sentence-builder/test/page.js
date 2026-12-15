// The activity on a fake page (Monster Math's test/dom.js), with a fake voice that records what it
// is asked to say and pictures that only name themselves.
'use strict';
const path = require('path');
const page = require('../../monster-math/test/dom');
const ROOT = path.join(__dirname, '..');

const IDS = ['prompt', 'promptBtn', 'hearBtn', 'scene', 'frame', 'tray', 'nextRow', 'nextBtn', 'done', 'doneTitle',
  'nextStoryBtn', 'againBtn', 'feedback', 'storyTitle', 'rows', 'sfx', 'growSeg', 'growExample',
  'growStatus'];

module.exports = function activity({ hash = '', stored = {} } = {}) {
  const p = page();
  const builder = p.add('section', 'builder');
  for (const id of IDS) p.add(/Btn$|^sfx$/.test(id) ? 'button' : 'div', id, builder);
  const menu = p.add('div', 'menu', undefined, 'stories-menu');
  p.add('button', 'storiesBtn', menu);
  const panel = p.add('div', 'storiesPanel', menu); panel.hidden = true;
  p.add('div', 'picker', panel);
  const local = new Map(Object.entries(stored));
  p.sandbox.localStorage = { getItem: (k) => (local.has(k) ? local.get(k) : null), setItem: (k, v) => local.set(k, String(v)) };
  p.sandbox.location.hash = hash;
  p.load(ROOT, 'js/stories.js', 'js/build.js', 'js/phrases.js');
  const SN = p.sandbox.SN;
  SN.Sound = p.Sound;
  SN.pictureSvg = (id) => `<svg data-pic="${id}"></svg>`;
  p.load(ROOT, 'js/icons.js', 'js/ui.js', 'js/speech.js', 'js/grow.js', 'js/frame.js', 'js/tray.js', 'js/rows.js',
    'js/picker.js', 'js/app.js', 'js/controls.js');
  const $ = (id) => p.document.getElementById(id);
  const tile = (word) => $('tray').querySelectorAll('button.tile').find((b) => b.dataset.word === word) || null;
  const tiles = () => $('tray').querySelectorAll('.tile').map((b) => b.dataset.word || b.textContent);
  const slots = () => $('frame').querySelectorAll('.slot').map((s) => s.dataset.step + (s.classList.contains('is-filled')
    ? '=' + s.querySelector('.slot-word').textContent : s.classList.contains('is-open') ? ' open' : ' waiting'));
  const picture = () => ($('scene').innerHTML.match(/data-pic="([^"]+)"/) || [])[1];
  const build = () => SN.App.story();
  const right = () => { const b = build(); return b.story.sentences[b.k][SN.Build.step(b).id].word; };
  return { ...p, SN, $, tile, tiles, slots, picture, build, right, local };
};
