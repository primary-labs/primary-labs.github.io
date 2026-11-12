'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const activityPage = require('./activity-page');
const ROOT = path.join(__dirname, '..');
const flush = async () => { for (let i = 0; i < 15; i++) await Promise.resolve(); };

function teacher() {
  const p = activityPage();
  let resolveStart, resolveResult;
  const saves = [], changes = [];
  const finished = new Promise((resolve) => { resolveResult = resolve; });
  const session = { finished, cancel() {}, stop() {} };
  const PL = p.PL;
  PL.Recorder = {
    unsupportedReason: () => '',
    start: () => new Promise((resolve) => { resolveStart = resolve; })
  };
  PL.Voice = {
    persistent: true, count: () => 1, has: () => false, info: () => null,
    getRetention: () => 'week', RETENTION: { week: { label: '7 days' } },
    onChange(fn) { changes.push(fn); },
    removeAll: () => Promise.resolve(), save(id) { saves.push(id); return Promise.resolve(true); }
  };
  const store = new Map([['pl-teacher-open', '1']]);
  p.sandbox.sessionStorage = { getItem: (key) => store.get(key), setItem: (key, val) => store.set(key, val), removeItem: (key) => store.delete(key) };
  p.sandbox.confirm = () => true;
  p.load(ROOT, 'js/recording-attempt.js', 'js/teacher-corner.js');
  const corner = PL.TeacherCorner({ chains: { refresh() {} }, spy: {}, isActive: () => true });
  corner.wire(); corner.onShow();
  return { ...p, corner, saves,
    start: () => p.$('soundRecList').querySelector('.btn--rec').emit('click'),
    grant: () => resolveStart(session), finish: () => resolveResult({ blob: {}, duration: 1 }) };
}

test('locking, leaving, and deleting all invalidate recording cleanup before it can save', async () => {
  for (const exit of ['lock', 'leave', 'delete all']) {
    const p = teacher();
    p.start(); p.grant(); await flush();
    if (exit === 'lock') p.$('lockBtn').emit('click');
    if (exit === 'leave') p.corner.onLeave();
    if (exit === 'delete all') p.$('deleteAllBtn').emit('click');
    p.finish(); await flush();
    assert.deepEqual(p.saves, [], exit);
  }
});

test('delete-all failure stays visible and never produces a deletion success message', async () => {
  const p = teacher();
  p.PL.Voice.removeAll = () => Promise.reject(new Error('storage failed'));
  p.$('deleteAllBtn').emit('click');
  await flush();
  assert.match(p.$('toast').textContent, /could not be deleted/);
  assert.doesNotMatch(p.$('toast').textContent, /All recordings deleted/);
});
