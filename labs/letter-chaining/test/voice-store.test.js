'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const SOURCE = fs.readFileSync(path.join(__dirname, '../js/voice-store.js'), 'utf8');
const DAY = 86400000;

function database() {
  const records = new Map();
  const fail = {};
  const completions = [];
  const openings = [];
  const db = {
    objectStoreNames: { contains: () => true },
    transaction() {
      let pending = 0, aborted = false, committed = false;
      const staged = [];
      const tx = { error: null, abort() { if (committed) throw Object.assign(new Error('already committed'), { name: 'InvalidStateError' }); aborted = true; queueMicrotask(() => tx.onabort && tx.onabort()); } };
      function request(kind, key, value) {
        const result = {};
        pending++;
        queueMicrotask(() => {
          if (aborted) return;
          if (fail[kind]) {
            fail[kind]--; aborted = true; tx.error = new Error('injected ' + kind);
            if (tx.onabort) tx.onabort();
            return;
          }
          if (kind === 'getAll') result.result = structuredClone([...records.values()]);
          if (kind === 'get') result.result = structuredClone(records.get(key));
          if (kind === 'put') { result.result = value.id; staged.push(() => records.set(value.id, structuredClone(value))); }
          if (kind === 'delete') staged.push(() => records.delete(key));
          if (kind === 'clear') staged.push(() => records.clear());
          if (result.onsuccess) result.onsuccess();
          pending--;
          queueMicrotask(() => {
            if (pending || aborted || committed) return;
            staged.splice(0).forEach((fn) => fn());
            committed = true;
            if (fail.holdComplete) completions.push(() => tx.oncomplete());
            else if (tx.oncomplete) tx.oncomplete();
          });
        });
        return result;
      }
      tx.objectStore = () => ({
        getAll: () => request('getAll'), get: (id) => request('get', id),
        put: (rec) => request('put', null, rec), delete: (id) => request('delete', id), clear: () => request('clear')
      });
      return tx;
    }
  };
  return { records, fail, completions, openings, indexedDB: { open() {
    const r = {};
    const finish = () => { r.result = db; r.onsuccess(); };
    if (fail.holdOpen) openings.push(finish);
    else queueMicrotask(finish);
    return r;
  } } };
}

async function page(database, retention = 'week', initialize = true) {
  const local = new Map([['pl-voice-retention', retention]]);
  let now = 50 * DAY;
  const sandbox = {
    console, Map, Promise, Blob, FileReader: undefined, indexedDB: database.indexedDB,
    localStorage: { getItem: (key) => local.get(key), setItem: (key, val) => local.set(key, val) },
    document: { addEventListener() {} }, setInterval() {},
    Date: class extends Date { static now() { return now; } }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(SOURCE, sandbox);
  if (initialize) await sandbox.PL.Voice.init();
  return { Voice: sandbox.PL.Voice, advance: (ms) => { now += ms; } };
}
const clip = () => new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/wav' });

test('page-only clips stay off disk and do not disappear when another tab opens', async () => {
  const db = database();
  const first = await page(db, 'session');
  await first.Voice.save('sound:a', clip(), 1);
  assert.equal(db.records.size, 0);
  const second = await page(db, 'session');
  assert.equal(second.Voice.count(), 0);
  assert.equal(first.Voice.has('sound:a'), true);
  assert.equal(await first.Voice.getBlob('sound:a') instanceof Blob, true);
  const reopened = await page(db, 'session');
  assert.equal(reopened.Voice.count(), 0);
});

test('legacy clips survive migration and retain a fixed disclosed expiry across tabs', async () => {
  const db = database();
  db.records.set('word:cat', { id: 'word:cat', createdAt: 0, data: new ArrayBuffer(3), type: 'audio/wav', size: 3, sessionId: 'old-tab' });
  const first = await page(db, 'session');
  assert.equal(first.Voice.has('word:cat'), true);
  assert.equal(first.Voice.info('word:cat').legacy, true);
  const expiry = first.Voice.expiresAt('word:cat');
  const second = await page(db, 'day');
  assert.equal(second.Voice.expiresAt('word:cat'), expiry);
  assert.equal(db.records.get('word:cat').data instanceof ArrayBuffer, true);
});

test('single and bulk deletion failures keep their index and retry honestly', async () => {
  const db = database();
  const { Voice } = await page(db);
  await Voice.save('word:cat', clip(), 1);
  db.fail.delete = 1;
  await assert.rejects(Voice.remove('word:cat'), /injected delete/);
  assert.equal(Voice.has('word:cat'), true);
  assert.equal(db.records.has('word:cat'), true);
  assert.match(Voice.error, /could not be deleted/);
  await Voice.remove('word:cat');
  assert.equal(Voice.count(), 0);
  await Voice.save('word:dog', clip(), 1);
  db.fail.clear = 1;
  await assert.rejects(Voice.removeAll(), /injected clear/);
  assert.equal(Voice.count(), 1);
  await Voice.removeAll();
  assert.equal(Voice.count(), 0);
  assert.equal(db.records.size, 0);
});

test('failed expiry deletion stays eligible for retry without playing expired audio', async () => {
  const db = database();
  const p = await page(db, 'day');
  await p.Voice.save('word:cat', clip(), 1);
  p.advance(2 * DAY);
  db.fail.delete = 1;
  await assert.rejects(p.Voice.purgeExpired(), /injected delete/);
  assert.equal(p.Voice.count(), 1);
  assert.equal(p.Voice.has('word:cat'), false);
  await p.Voice.purgeExpired();
  assert.equal(p.Voice.count(), 0);
});

test('a stale tab cannot expire a newer replacement from another tab', async () => {
  const db = database();
  const old = await page(db, 'day');
  await old.Voice.save('word:cat', clip(), 1);
  old.advance(2 * DAY);
  const newer = await page(db, 'week');
  newer.advance(2 * DAY);
  await newer.Voice.save('word:cat', clip(), 2);
  await old.Voice.purgeExpired();
  assert.equal(db.records.get('word:cat').duration, 2);
  assert.equal(old.Voice.info('word:cat').duration, 2);
  assert.equal(old.Voice.has('word:cat'), true);
});

test('canceling during buffer preparation never stores a recording', async () => {
  const db = database();
  const { Voice } = await page(db);
  let release;
  const blob = { type: 'audio/wav', size: 3, arrayBuffer: () => new Promise((resolve) => { release = resolve; }) };
  const attempt = { canceled: false };
  const save = Voice.save('word:cat', blob, 1, attempt);
  attempt.canceled = true;
  release(new ArrayBuffer(3));
  assert.equal(await save, false);
  assert.equal(Voice.count(), 0);
  assert.equal(db.records.size, 0);
});


test('a cancellation after commit does not throw or hide already saved bytes', async () => {
  const db = database();
  const { Voice } = await page(db);
  db.fail.holdComplete = true;
  const attempt = { canceled: false };
  const save = Voice.save('word:cat', clip(), 1, attempt);
  for (let i = 0; i < 12; i++) await Promise.resolve();
  assert.equal(db.records.has('word:cat'), true);
  attempt.canceled = true;
  assert.doesNotThrow(() => attempt.cancelSave());
  db.completions.shift()();
  assert.equal(await save, true);
  assert.equal(Voice.has('word:cat'), true);
});

test('redo retains a timed clip lifetime when the new-clip setting changes', async () => {
  const db = database();
  const { Voice } = await page(db, 'day');
  await Voice.save('word:cat', clip(), 1);
  await Voice.setRetention('session');
  await Voice.save('word:cat', clip(), 2);
  assert.equal(db.records.get('word:cat').retention, 'day');
  assert.equal(Voice.info('word:cat').duration, 2);
  await Voice.save('word:dog', clip(), 1);
  assert.equal(db.records.has('word:dog'), false);
});


test('canceling while the database opens skips the write without indexing a nonexistent clip', async () => {
  const db = database();
  db.fail.holdOpen = true;
  const { Voice } = await page(db, 'week', false);
  const attempt = { canceled: false };
  const blob = { type: 'audio/wav', size: 3, arrayBuffer: () => Promise.resolve(new ArrayBuffer(3)) };
  const save = Voice.save('word:cat', blob, 1, attempt);
  for (let i = 0; i < 8; i++) await Promise.resolve();
  assert.equal(db.openings.length, 1);
  attempt.canceled = true;
  db.openings.shift()();
  assert.equal(await save, false);
  assert.equal(db.records.size, 0);
  assert.equal(Voice.count(), 0);
  assert.equal(Voice.has('word:cat'), false);
});
