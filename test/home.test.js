// Home page lab list: every lab is listed on index.html.
// Run: node --test test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const items = [...html.matchAll(/<li\b[^>]*\bclass="lab-item"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => ({
  href: (m[1].match(/class="lab-link" href="([^"]+)"/) || [])[1]
}));

test('home: every lab is listed', () => {
  const labs = fs.readdirSync(path.join(ROOT, 'labs')).filter((d) => fs.existsSync(path.join(ROOT, 'labs', d, 'index.html')));
  const listed = items.map((i) => i.href);
  for (const d of labs) assert.ok(listed.includes(`labs/${d}/`), `labs/${d}/ is on the home page`);
});
