'use strict';
// The tile animations, read from the CSS (there is no browser here).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body }));
const animated = rules.filter((r) => /(^|;)\s*animation\s*:/.test(r.body));

test('no animation keeps its end state, so it never hides a later fade, press or shake', () => {
  assert.ok(animated.length);
  for (const r of animated) assert.doesNotMatch(r.body, /\b(both|forwards)\b/, r.sel);
});

test('a faded tile is left out of the rise-in, so its shake runs', () => {
  for (const r of animated.filter((r) => /\.tile\b/.test(r.sel) && !/\.shake\b/.test(r.sel))) {
    assert.match(r.sel, /:not\(\.is-wrong\)/, r.sel);
  }
});
