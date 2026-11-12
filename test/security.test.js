'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { policyProblems, resourceProblems } = require('./security');

const strict = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'";

test('policy parser rejects additional and duplicate directive sources', () => {
  assert.deepEqual(policyProblems(strict), []);
  for (const extra of ['*', 'https:', 'data:', "'unsafe-inline'", 'https://example.org']) {
    assert.ok(policyProblems(strict.replace("script-src 'self'", "script-src 'self' " + extra)).length, extra);
    assert.ok(policyProblems(strict.replace("style-src 'self'", "style-src 'self' " + extra)).length, extra);
  }
  assert.ok(policyProblems(strict + '; script-src *').length);
  assert.ok(policyProblems(strict + '; script-src-elem *').length);
  assert.ok(policyProblems(strict.replace("connect-src 'none'", "connect-src 'self'")).length);
});

test('resource checks cover network APIs and literal dynamic external sources', () => {
  for (const src of ['fetch(url)', 'new XMLHttpRequest()', 'new WebSocket(url)', 'new EventSource(url)',
    'navigator.sendBeacon(url)', 'navigator.serviceWorker.register(url)', 'importScripts(url)',
    's.src = "https://outside.test/file.js"', 'img.setAttribute("src", "//outside.test/img")',
    'new Audio("https://outside.test/sound")', '@import "other.css"', 'import("module.js")']) {
    assert.ok(resourceProblems(src).length, src);
  }
  assert.deepEqual(resourceProblems("s.src = CLIP_ROOT + id + '.js';"), []);
  assert.deepEqual(resourceProblems('a.src = localObjectURL;'), []);
});
