'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const activityPage = require('./activity-page');

function solveFirst(p) {
  for (const ch of ['c', 'a', 't']) p.$('bank').querySelector('[data-letter="' + ch + '"]').emit('click');
}

test('chain start and automatic blend never speak or focus after leaving', async () => {
  const p = activityPage();
  let active = true;
  const chain = p.PL.ChainActivity(() => active);
  chain.wire();
  chain.start(p.PL.CHAINS[0], true);
  active = false; chain.onLeave(); p.Sound.stop();
  await p.tick(300);
  assert.deepEqual(p.calls, []);
  active = true;
  chain.onShow(); solveFirst(p);
  active = false; chain.onLeave(); p.Sound.stop();
  await p.tick(3000);
  assert.equal(p.document.activeElement, p.document.body);
  assert.deepEqual(p.calls, []);
});

test('a pending blend continuation cannot focus a hidden next button', async () => {
  const p = activityPage();
  let active = true, release;
  p.Sound.letterSound = () => new Promise((resolve) => { release = resolve; });
  const chain = p.PL.ChainActivity(() => active);
  chain.wire(); chain.start(p.PL.CHAINS[0], false); solveFirst(p);
  await p.tick(450);
  active = false; chain.onLeave(); p.Sound.stop();
  release(true);
  for (let i = 0; i < 12; i++) await Promise.resolve();
  assert.equal(p.document.activeElement, p.document.body);
  assert.equal(p.$('celebrate').hidden, true);
});

test('Sound Spy has an empty state instead of using disabled tiles', () => {
  for (const tiles of [['t'], ['a'], ['t', 'd']]) {
    const p = activityPage(tiles);
    const spy = p.PL.SpyActivity(() => true);
    spy.onShow();
    assert.equal(p.$('spyEmpty').hidden, false);
    assert.equal(p.$('spyStage').hidden, true);
    assert.equal(p.$('spyBoxes').children.length, 0);
  }
});

test('Sound Spy keyboard rounds, finish, and restart keep a visible focus target', async () => {
  const p = activityPage();
  const spy = p.PL.SpyActivity(() => true);
  spy.wire(); spy.onShow();
  assert.equal(p.$('spyEmpty').hidden, true);
  for (let round = 0; round < 9; round++) {
    const buttons = [...p.$('spyBoxes').children];
    for (const button of buttons) {
      button.emit('click');
      if (!p.$('spyNext').hidden) break;
    }
    assert.equal(p.document.activeElement, p.$('spyNext'));
    p.$('spyNext').emit('click');
    if (round < 8) assert.equal(p.document.activeElement, p.$('spyBoxes').firstChild);
  }
  assert.equal(p.document.activeElement, p.$('spyAgain'));
  p.$('spyAgain').emit('click');
  assert.equal(p.document.activeElement, p.$('spyBoxes').firstChild);
  spy.onLeave(); p.Sound.stop();
  const before = p.calls.length;
  await p.tick(1000);
  assert.equal(p.calls.length, before);
});

test('teacher gate accepts normal assistive clicks, pointer holds, and restores focus on lock', async () => {
  const p = activityPage();
  let opens = 0, locks = 0;
  p.sandbox.confirm = () => true;
  p.PL.wireTeacherGate(() => opens++, () => locks++);
  p.$('gateBtn').emit('click');
  assert.equal(opens, 1);
  assert.equal(p.document.activeElement.tagName, 'H2');
  p.$('lockBtn').emit('click');
  assert.equal(locks, 1);
  assert.equal(p.document.activeElement, p.$('gateBtn'));
  p.$('gateBtn').emit('pointerdown');
  await p.tick(1200);
  p.$('gateBtn').emit('pointerup'); p.$('gateBtn').emit('click');
  assert.equal(opens, 2);
});


test('a hold released outside cannot swallow later activation after lock or navigation', async () => {
  const p = activityPage();
  let opens = 0, confirms = 0;
  p.sandbox.confirm = () => { confirms++; return true; };
  const leave = p.PL.wireTeacherGate(() => opens++, () => {});
  p.$('gateBtn').emit('pointerdown');
  await p.tick(1200);
  p.$('gateBtn').emit('pointerleave');
  p.$('lockBtn').emit('click');
  p.$('gateBtn').emit('click');
  assert.equal(opens, 2);
  assert.equal(confirms, 1);
  p.$('gateBtn').emit('pointerdown');
  await p.tick(1200);
  p.$('gateBtn').emit('pointerleave');
  leave();
  p.$('gateBtn').emit('click');
  assert.equal(opens, 4);
  assert.equal(confirms, 2);
});
