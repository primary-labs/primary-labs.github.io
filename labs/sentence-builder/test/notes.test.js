'use strict';
// The page's teacher notes and script list stay in step with the lab's content and files.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const load = require('./load');

const SN = load('js/stories.js');
const html = fs.readFileSync(path.join(load.ROOT, 'index.html'), 'utf8');
const notes = html.slice(html.indexOf('<details class="teachers">'));

test('the teacher notes name every sight word and -ly word the stories use', () => {
  const tip = notes.match(/<li>The sentences use these words[\s\S]*?<\/li>/)[0];
  const named = [...tip.matchAll(/<em>([a-z]+)<\/em>/g)].map((m) => m[1]);
  assert.deepEqual(named.sort(), [...SN.SIGHT, ...SN.LY_WORDS].sort());
});

test('the slot key uses the part-of-speech labels and names each guiding question', () => {
  for (const st of SN.STEPS) {
    const row = notes.match(new RegExp(`key-chip--${st.id}">([^<]+)</span> <span>([^<]*)`));
    assert.ok(row, st.id);
    assert.equal(row[1], st.label);
    assert.match(row[2], /answers "[A-Z][^"]*\?"/, st.id);
  }
});

test('the page loads every script in js/, stories first and controls last', () => {
  const scripts = [...html.matchAll(/<script src="js\/([^"]+)"/g)].map((m) => m[1]);
  const files = fs.readdirSync(path.join(load.ROOT, 'js'));
  assert.deepEqual([...scripts].sort(), files.sort());
  assert.equal(scripts[0], 'stories.js');
  assert.equal(scripts.at(-1), 'controls.js');
  assert.ok(scripts.indexOf('art.js') > scripts.indexOf('art-scenes.js'), 'art.js loads after the other art files');
  assert.ok(scripts.indexOf('art.js') < scripts.indexOf('app.js'));
});
