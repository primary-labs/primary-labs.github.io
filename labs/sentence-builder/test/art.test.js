'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const load = require('./load');

// The art files in the load order js/art.js lists in its top comment.
const ART_JS = fs.readFileSync(path.join(load.ROOT, 'js/art.js'), 'utf8');
const ORDER = [...ART_JS.matchAll(/^ +(js\/art[\w-]*\.js)/gm)].map((m) => m[1]);
const SN = load('js/stories.js', ...ORDER);

const pics = SN.STORIES.flatMap((story) => story.sentences.flatMap((s) => SN.LEVELS.map((lv) => s.pics[lv].id)));

test('js/art.js lists every art file, itself last', () => {
  const onDisk = fs.readdirSync(path.join(load.ROOT, 'js')).filter((f) => /^art[\w-]*\.js$/.test(f)).map((f) => 'js/' + f);
  assert.deepEqual([...ORDER].sort(), onDisk.sort());
  assert.equal(ORDER[ORDER.length - 1], 'js/art.js');
});

test('every picture a story uses is drawn, and every scene is used', () => {
  for (const id of pics) assert.match(SN.pictureSvg(id), /<path|<ellipse|<circle|<rect/, id);
  for (const id of Object.keys(SN.ART.scenes)) assert.ok(pics.includes(id), `${id} is not in a story`);
});

test('pictures are plain, decorative SVG: no text, ids, styles, scripts, handlers or links', () => {
  for (const id of pics) {
    const svg = SN.pictureSvg(id);
    assert.match(svg, /^<svg viewBox="0 0 160 120" aria-hidden="true" focusable="false">/, id);
    assert.doesNotMatch(svg, /style=|<style|<script|<text|\sid=|href|<use|<image|<foreignObject|url\(/i, id);
    assert.doesNotMatch(svg, /\son[a-z]+=/i, `${id} has no event attributes`);
    assert.doesNotMatch(svg, /undefined|NaN|Infinity|null/, id);
    assert.doesNotMatch(svg, /[^\x00-\x7F]/, `${id} is plain ASCII`);
  }
});

// Tags open and close in order, and every attribute is name="value".
function checkMarkup(svg, id) {
  const stack = [];
  const tags = svg.match(/<[^>]*>/g);
  assert.equal(tags.join(''), svg, `${id}: nothing outside tags`);
  for (const tag of tags) {
    const m = tag.match(/^<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z-]+="[^"<>]*")*)\s*(\/?)>$/);
    assert.ok(m, `${id}: bad tag ${tag}`);
    const [, close, name, , self] = m;
    if (close) assert.equal(stack.pop(), name, `${id}: </${name}> closes the wrong tag`);
    else if (!self) stack.push(name);
  }
  assert.equal(stack.length, 0, `${id}: unclosed ${stack.join(', ')}`);
}

const NUMBER = '-?(?:\\d+\\.?\\d*|\\.\\d+)';
const NUMERIC = new Set(['x', 'y', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'stroke-width', 'opacity', 'fill-opacity']);
const TRANSFORM = new RegExp(`^(?:\\s*(?:translate|scale|rotate)\\(${NUMBER}(?:[ ,]+${NUMBER})*\\))+$`);

function checkValues(svg, id) {
  for (const [, name, value] of svg.matchAll(/\s([a-zA-Z-]+)="([^"]*)"/g)) {
    if (NUMERIC.has(name)) assert.match(value, new RegExp(`^${NUMBER}$`), `${id}: ${name}="${value}"`);
    if (name === 'd') {
      assert.match(value, /^[MmLlHhVvCcSsQqTtAaZz\d\s.,-]+$/, `${id}: d="${value}"`);
      assert.match(value, /^M/, `${id}: a path starts with M`);
    }
    if (name === 'transform') assert.match(value, TRANSFORM, `${id}: transform="${value}"`);
    if (name === 'stroke-dasharray') assert.match(value, new RegExp(`^${NUMBER}( ${NUMBER})*$`), `${id}: ${value}`);
    if (name === 'viewBox') assert.equal(value, '0 0 160 120', id);
    if (name === 'fill' || name === 'stroke') assert.match(value, /^(#[0-9A-F]{6}|none)$/, `${id}: ${name}="${value}"`);
  }
}

test('markup is well formed, with valid numbers, colours and transforms', () => {
  for (const id of pics) {
    const svg = SN.pictureSvg(id);
    checkMarkup(svg, id);
    checkValues(svg, id);
  }
});

test('each level of a sentence changes the picture', () => {
  for (const story of SN.STORIES) {
    story.sentences.forEach((s, i) => {
      const svgs = SN.LEVELS.map((lv) => SN.pictureSvg(s.pics[lv].id));
      assert.equal(new Set(svgs).size, 4, `${story.id} ${i + 1}: four different pictures`);
    });
  }
});

test('the sun is drawn only where "in the sun" is the answer', () => {
  const sunny = SN.STORIES.flatMap((story) => story.sentences)
    .filter((s) => s.where.word === 'in the sun').map((s) => s.pics.where.id);
  for (const id of pics) {
    const hasSun = SN.ART.scenes[id].some((l) => Array.isArray(l) && l[0] === 'sun');
    assert.equal(hasSun, sunny.includes(id), id);
  }
});
