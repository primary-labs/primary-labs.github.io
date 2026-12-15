// The preview server: nothing is cached, folders serve their index.html, and nothing outside the
// site or hidden is served.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { start, resolve } = require('../tools/serve');

const ROOT = path.join(__dirname, '..');

test('resolve keeps paths inside the site and away from hidden files', () => {
  assert.equal(resolve('/index.html?x=1'), path.join(ROOT, 'index.html'));
  assert.equal(resolve('/labs/sound-boxes/'), path.join(ROOT, 'labs', 'sound-boxes') + path.sep);
  assert.equal(resolve('/../../etc/passwd'), null, 'nothing above the site');
  assert.equal(resolve('/%2e%2e/%2e%2e/etc/passwd'), null);
  assert.equal(resolve('/.git/config'), null);
  assert.equal(resolve('/labs/.hidden/x.js'), null);
  assert.equal(resolve('/%E0%A4%A'), null, 'bad escapes');
});

test('serves pages with caching off, redirects bare folders and refuses the rest', async (t) => {
  const server = await start(0, '127.0.0.1');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const get = (p, opts) => fetch(base + p, Object.assign({ redirect: 'manual' }, opts));

  const home = await get('/');
  assert.equal(home.status, 200);
  assert.equal(home.headers.get('cache-control'), 'no-store');
  assert.match(home.headers.get('content-type'), /^text\/html/);
  assert.match(await home.text(), /Primary Labs/);

  const css = await get('/assets/primary-labs.css');
  assert.match(css.headers.get('content-type'), /^text\/css/);
  assert.equal(css.headers.get('cache-control'), 'no-store');

  const bare = await get('/labs/sound-boxes?x=1');
  assert.equal(bare.status, 301);
  assert.equal(bare.headers.get('location'), '/labs/sound-boxes/?x=1');

  assert.equal((await get('/labs/sound-boxes/')).status, 200);
  assert.equal((await get('/no-such-file.js')).status, 404);
  assert.equal((await get('/.git/HEAD')).status, 404);
  assert.equal((await get('/', { method: 'POST' })).status, 405);
  const head = await get('/', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
});
