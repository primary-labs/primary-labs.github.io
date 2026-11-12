'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function recorder() {
  const starts = [], saves = [], reports = [], levels = [];
  const PL = {
    Sound: { stop() {} },
    Recorder: { start(options) { const start = deferred(); starts.push({ ...start, options }); return start.promise; } },
    Voice: { save(id, blob, duration, attempt) {
      if (!attempt.canceled) saves.push(id);
      return Promise.resolve(!attempt.canceled);
    } }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/recording-attempt.js'), 'utf8'), { window: { PL } });
  const changed = [];
  const controller = PL.RecordingAttempt(() => changed.push(controller.current()), (message) => reports.push(message));
  const row = { meter: { style: { setProperty: (key, value) => levels.push(value) } }, refresh() {} };
  function session() {
    const done = deferred();
    return { ...done, finished: done.promise, canceled: 0, stopped: 0,
      cancel() { this.canceled++; }, stop() { this.stopped++; } };
  }
  return { PL, controller, starts, saves, reports, levels, row, session };
}
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const result = { blob: {}, duration: 1 };

test('discarding permission work cancels its late session and never saves', async () => {
  const p = recorder();
  const work = p.controller.start('sound:a', 4000, p.row);
  p.controller.discard();
  const session = p.session();
  p.starts[0].resolve(session);
  await work;
  session.resolve(result);
  await flush();
  assert.equal(session.canceled, 1);
  assert.deepEqual(p.saves, []);
  assert.deepEqual(p.reports, []);
});

test('discarding during recording or cleanup ignores the eventual processed result', async () => {
  for (const stopped of [false, true]) {
    const p = recorder();
    const work = p.controller.start('sound:a', 4000, p.row);
    const session = p.session();
    p.starts[0].resolve(session);
    await flush();
    if (stopped) p.controller.stop();
    p.controller.discard();
    session.resolve(result);
    await work;
    assert.deepEqual(p.saves, []);
    assert.equal(session.canceled, 1);
  }
});

test('old completion, meter, tick, and error callbacks cannot disturb a newer attempt', async () => {
  const p = recorder();
  const first = p.controller.start('sound:a', 4000, p.row);
  const old = p.session();
  p.starts[0].resolve(old);
  await flush();
  const second = p.controller.start('sound:a', 4000, p.row);
  const active = p.controller.current();
  p.starts[0].options.onLevel(1);
  p.starts[0].options.onTick(0);
  old.reject(new Error('old cleanup failed'));
  await first;
  assert.equal(p.controller.current(), active);
  assert.deepEqual(p.levels, []);
  assert.deepEqual(p.reports, []);
  const newer = p.session();
  p.starts[1].resolve(newer);
  await flush();
  newer.resolve(result);
  await second;
  assert.deepEqual(p.saves, ['sound:a']);
  assert.equal(p.controller.current(), null);
});

test('a queued stop applies only to its own late permission result', async () => {
  const p = recorder();
  const work = p.controller.start('sound:a', 4000, p.row);
  p.controller.stop();
  const session = p.session();
  p.starts[0].resolve(session);
  await flush();
  assert.equal(session.stopped, 1);
  session.resolve(result);
  await work;
  assert.deepEqual(p.saves, ['sound:a']);
});

test('discarding a pending save invokes its transaction cancellation without false success', async () => {
  const p = recorder();
  const pending = deferred();
  let cancelCount = 0;
  p.PL.Voice.save = (id, blob, duration, attempt) => {
    attempt.cancelSave = () => { cancelCount++; pending.resolve(false); };
    return pending.promise;
  };
  const work = p.controller.start('sound:a', 4000, p.row);
  const session = p.session(); p.starts[0].resolve(session);
  await flush(); session.resolve(result); await flush();
  p.controller.discard();
  await work;
  assert.equal(cancelCount, 1);
  assert.deepEqual(p.reports, []);
});
