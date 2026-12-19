'use strict';
// The shared sound files (assets/sound/) on a fake page (test/sound-page.js). The labs' own sound
// tests cover each lab's facade; these cover the core they share.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page, ready, lines, wait, near, assertCalls, starts } = require('./sound-page');

// ---------------------------------------------------------------- output

test('the first tap opens one output and keeps it open with a silent loop', () => {
  const p = page();
  for (const ev of ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown']) {
    assert.deepEqual({ ...p.listeners[ev][0].options }, { capture: true, passive: true }, ev);
  }
  assert.equal(p.log.contexts.length, 0, 'nothing opens before a tap');
  p.fire('pointerdown');
  p.fire('click');
  const [c, keep] = [p.log.contexts[0], p.log.sources[0]];
  assert.deepEqual([p.log.contexts.length, c.options.latencyHint, keep.loop], [1, 'interactive', true]);
  assert.ok(keep.to === p.S.output.master() && p.S.output.master().to === c.destination);
});

test('the gate keeps the output closed; showing the tab resumes only when the gate allows', () => {
  const p = page();
  let open = false;
  p.S.output.setGate(() => open);
  p.fire('visibilitychange'); // no output yet: nothing to do
  p.fire('touchend');
  assert.equal(p.log.contexts.length, 0);
  open = true;
  p.fire('touchend');
  const seen = [];
  // Each step changes the tab and the gate: the state after the change, then after a sound asks.
  for (const [visibility, gate] of [['hidden', true], ['visible', false], ['visible', true]]) {
    p.document.visibilityState = visibility;
    open = gate;
    p.fire('visibilitychange');
    seen.push(p.log.contexts[0].state);
    p.S.output.audio();
    seen.push(p.log.contexts[0].state);
  }
  assert.deepEqual(seen, ['suspended', 'suspended', 'suspended', 'suspended', 'running', 'running']);
});

test('with no audio support nothing plays; tone plays through the shared output', async () => {
  const p = ready({ noAudio: true }, 'a');
  assert.equal(p.S.output.audio(), null);
  assert.equal(await p.Clips.buffer('a'), null);
  assert.equal(await p.S.playback.playBuffer({ duration: 0.01 }, p.S.playback.stop()), false);
  const q = page({ oscillator: true });
  q.fire('pointerdown');
  q.S.output.tone(440, 0.1, 'triangle', 0.05, 0.3);
  assert.ok(near(q.log.oscillators[0].started, 0.08));
  assert.equal(q.log.oscillators[0].to.to, q.S.output.master());
});

// ---------------------------------------------------------------- clips

test('a dropped download is tried once more straight away', async () => {
  const p = ready({}, 'a', 'b');
  p.net.drop = 1;
  assert.equal(await p.Clips.load('a'), true);
  assert.deepEqual([...p.net.requests], ['clips/a.js', 'clips/a.js']);
  p.net.drop = 2; // both tries fail: forgotten, so the next play asks again, then it is kept
  assert.deepEqual([await p.Clips.load('b'), await p.Clips.load('b'), await p.Clips.load('b')], [false, true, true]);
  assert.equal(p.net.requests.filter((r) => r === 'clips/b.js').length, 3);
});

test('a failed script is taken off the page when it is on one; add keeps only strings', async () => {
  const p = page({ attach: true });
  assert.equal(await p.Clips.load('gone'), false);
  assert.deepEqual([...p.net.removed], ['clips/gone.js', 'clips/gone.js']);
  const bare = page(); // createElement gives {}: no parentNode, nothing to remove
  bare.Clips.add('a', 'audio/mpeg', 42);
  bare.Clips.add('b', 'audio/mpeg', 'AAAA');
  assert.equal(await bare.Clips.load('a'), false);
  assert.equal(await bare.Clips.load('b'), true, 'already here: no download');
  assert.deepEqual([...bare.net.requests], ['clips/a.js', 'clips/a.js']);
});

test('a one-time decode failure is forgotten: the next play decodes again', async () => {
  const p = ready({}, 'a');
  p.net.decodeDrop = 1;
  assert.equal(await p.Clips.buffer('a'), null);
  const buf = await p.Clips.buffer('a');
  assert.equal(await p.Clips.buffer('a'), buf, 'decoded once, then kept');
  assert.deepEqual([buf.duration, p.log.decodes, p.net.requests.length], [0.01, 2, 1], 'the downloaded data is kept');
});

test('preloadAll goes strictly one at a time; preload loads only listed ids', async () => {
  const p = ready({}, 'a', 'b', 'c');
  delete p.net.files['clips/b.js'];
  const done = p.Clips.preloadAll();
  await wait(0);
  assert.equal(p.net.requests.length, 1, 'starts with one request');
  assert.deepEqual([await done, p.net.maxInflight], [undefined, 1]);
  assert.deepEqual([...p.net.requests], ['clips/a.js', 'clips/b.js', 'clips/b.js', 'clips/c.js']);
  const q = ready({}, 'a');
  q.serve('x');
  assert.deepEqual([q.Clips.has('a'), q.Clips.has('x')], [true, false]);
  q.Clips.preload(['a', 'x']);
  await wait(10);
  assert.deepEqual([...q.net.requests], ['clips/a.js']);
});

// ---------------------------------------------------------------- playback

test('a clip fades in and out, and stop() fades it out and resolves false', async () => {
  const p = ready({});
  const { output, playback } = p.S;
  const c = p.log.contexts[0];
  c.currentTime = 1;
  const played = playback.playBuffer({ duration: 2 }, playback.stop());
  const g = p.log.gains[p.log.gains.length - 1];
  const src = p.log.sources[p.log.sources.length - 1];
  const t = 1 + output.LOOKAHEAD, F = output.FADE;
  assert.ok(near(src.started, t));
  assert.equal(g.to, output.master());
  assertCalls(g.gain.calls, [['setValueAtTime', 0, t], ['linearRampToValueAtTime', 1, t + F],
    ['setValueAtTime', 1, t + 2 - F], ['linearRampToValueAtTime', 0, t + 2]]);
  g.gain.calls.length = 0;
  c.currentTime = 1.5;
  assert.equal(playback.stop(), playback.token());
  assert.equal(await played, false);
  assertCalls(g.gain.calls, [['cancelScheduledValues', 1.5], ['setValueAtTime', 1, 1.5], ['linearRampToValueAtTime', 0, 1.5 + F]]);
  assert.ok(near(src.stopped, 1.5 + F + 0.01));
});

test('a clip that plays to the end resolves true; a stale token or a throw resolves false', async () => {
  const p = ready({});
  const { playback } = p.S;
  assert.equal(await playback.playBuffer({ duration: 0.01 }, playback.begin()), true);
  const old = playback.stop();
  assert.deepEqual([playback.alive(old), playback.alive(playback.stop()), playback.alive(old)], [true, true, false]);
  const before = p.log.sources.length;
  assert.equal(await playback.playBuffer({ duration: 0.01 }, old), false);
  assert.equal(p.log.sources.length, before, 'nothing made for a stale token');
  const q = ready({ startThrows: true });
  assert.equal(await q.S.playback.playBuffer({ duration: 0.01 }, q.S.playback.stop()), false);
});

test('hold, releaseIf and release let an outside player be cut by stop()', () => {
  const { playback } = page().S;
  const stops = [];
  const a = { stop: () => stops.push('a') };
  const b = { stop: () => stops.push('b') };
  playback.hold(a);
  playback.stop(); // cuts a
  playback.hold(a);
  playback.releaseIf(b); // not b's slot: a stays
  playback.hold(b); // cuts a first
  playback.releaseIf(b);
  playback.stop(); // nothing held
  playback.hold(a);
  playback.release(); // cuts a
  playback.stop();
  assert.deepEqual(stops, ['a', 'a', 'a']);
});

// ---------------------------------------------------------------- lines

test('say plays the clip, firing played(id) first; with no clip it uses the device voice', async () => {
  const p = ready({}, 'a');
  const L = lines(p, { played: (id) => p.log.events.push('played:' + id) });
  assert.equal(await L.say('a'), true);
  assert.deepEqual(p.log.events.slice(-2), ['played:a', 'start']);
  assert.deepEqual(p.voice.spoken, []);
  p.net.offline = true;
  assert.equal(await L.say('b'), true);
  assert.deepEqual(p.voice.spoken.map((u) => [u.text, u.rate, u.pitch]), [['bat', 0.85, 'unset']]);
});

test('a line that is not a line plays nothing; an empty device text calls missing(id)', async () => {
  const p = ready({});
  const missing = [];
  const L = lines(p, { missing: (id) => missing.push(id) });
  assert.equal(await L.say('nope'), false);
  assert.equal(await L.say('quiet'), false);
  assert.deepEqual(missing, ['quiet'], 'only quiet, which is a line');
  assert.deepEqual([p.voice.spoken.length, p.net.requests.length], [0, 0]);
});

test('say resolves false when something newer cuts it off', async () => {
  const p = ready({}, 'a', 'b');
  const played = [];
  const L = lines(p, { played: (id) => played.push(id) });
  const first = L.say('a');
  assert.equal(await L.say('b'), true);
  assert.equal(await first, false);
  assert.equal(starts(p), 2, 'the keep-alive and b only');
  assert.deepEqual(played, ['b']);
});

test('a device line cut off by stop() resolves false, even when the voice reports it ended', async () => {
  const p = ready({ silent: true });
  const L = lines(p);
  for (const play of [() => L.say('a'), () => L.sayAll(['a'])]) {
    const said = play();
    await wait(0);
    p.S.playback.stop();
    p.voice.last.onend();
    assert.equal(await said, false);
  }
});

test('sayAll plays lines in order with the gap between, and onEach as each starts', async () => {
  const p = ready({}, 'a', 'b', 'c');
  const waits = [];
  const realWait = p.S.playback.wait;
  p.S.playback.wait = (ms) => { waits.push(ms); return realWait(ms); };
  const L = lines(p, { gap: 30 });
  const started = [];
  assert.equal(await L.sayAll(['a', 'b', 'c'], (id, i) => started.push([id, i])), true);
  assert.deepEqual(started, [['a', 0], ['b', 1], ['c', 2]]);
  assert.equal(await L.sayAll(['a', 'b'], null, 0), true);
  assert.deepEqual(waits, [30, 30, 0], 'the gap argument wins, even 0');
});

test('sayAll stops at the first line that fails, and stop() ends it quietly', async () => {
  const p = ready({}, 'a', 'b');
  const started = [];
  assert.equal(await lines(p).sayAll(['a', 'nope', 'b'], (id) => started.push(id)), false);
  assert.deepEqual(started, ['a', 'nope']);
  assert.deepEqual([...p.net.requests], ['clips/a.js']);
  started.length = 0;
  const before = starts(p);
  const all = lines(p).sayAll(['b', 'a'], (id) => { started.push(id); if (id === 'b') p.S.playback.stop(); });
  assert.equal(await all, false);
  assert.deepEqual(started, ['b']);
  assert.deepEqual([starts(p) - before, p.voice.spoken.length], [0, 0], 'nothing more played');
});

test('with keepGoing, sayAll goes on past a line that fails and still resolves false', async () => {
  const p = ready({}, 'a', 'b');
  const started = [];
  assert.equal(await lines(p, { keepGoing: true }).sayAll(['a', 'nope', 'b'], (id) => started.push(id)), false);
  assert.deepEqual(started, ['a', 'nope', 'b']);
  assert.deepEqual([...p.net.requests], ['clips/a.js', 'clips/b.js']);
});

// ---------------------------------------------------------------- device voice

test('the device voice picks a preferred voice, and prefer() changes the pick', async () => {
  const p = page({ voices: [{ name: 'Samantha', lang: 'en-US' }, { name: 'Google US English', lang: 'en-US' }] });
  await p.S.voice.speak('one');
  p.S.voice.prefer(['Samantha', 'Google US English']);
  await p.S.voice.speak('two');
  assert.deepEqual(p.voice.spoken.map((u) => [u.voice, u.lang]), [['Google US English', 'en-US'], ['Samantha', 'en-US']]);
  const q = page({ voices: [{ name: 'Other', lang: 'en-GB' }, { name: 'Local', lang: 'en_US' }] });
  const r = page({ voices: [{ name: 'Ana', lang: 'es-ES' }, { name: 'Other', lang: 'en-GB' }] });
  const s = page({ voicesChanged: true });
  s.voice.list = [{ name: 'Ava', lang: 'en-US' }];
  s.voice.synth.onvoiceschanged();
  for (const x of [q, r, s]) await x.S.voice.speak('one');
  assert.deepEqual([q, r, s].map((x) => x.voice.spoken[0].voice), ['Local', 'Other', 'Ava']);
});

test('rate and pitch come from the options; no voice or no text resolves false', async () => {
  const p = page();
  await p.S.voice.speak('cat', { rate: 0.75, pitch: 1.05 });
  await p.S.voice.speak('dog');
  assert.deepEqual(p.voice.spoken.map((u) => [u.text, u.rate, u.pitch]), [['cat', 0.75, 1.05], ['dog', 0.85, 'unset']]);
  assert.equal(await p.S.voice.speak(''), false);
  const none = page({ noSynth: true });
  assert.equal(await none.S.voice.speak('cat'), false);
  none.S.playback.stop(); // nothing to cancel
  const old = p.S.playback.stop();
  p.S.playback.stop();
  assert.equal(await p.S.playback.speak('hello', old), false, 'a stale token says nothing');
  assert.equal(await p.S.playback.speak('hello', p.S.playback.token(), { rate: 0.7 }), true);
  assert.deepEqual(p.voice.spoken.slice(2).map((u) => [u.text, u.rate]), [['hello', 0.7]]);
});

test('the device voice settles on a timer when onend never fires', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const p = page({ silent: true });
  const done = {};
  p.S.voice.speak('hi').then((ok) => { done.short = ok; });
  p.S.voice.speak('x'.repeat(20)).then((ok) => { done.long = ok; }); // 20 * 140 = 2800 ms
  t.mock.timers.tick(1599);
  await Promise.resolve();
  assert.deepEqual(done, {});
  t.mock.timers.tick(1);
  await Promise.resolve();
  assert.deepEqual(done, { short: true });
  t.mock.timers.tick(1200);
  await Promise.resolve();
  assert.deepEqual(done, { short: true, long: true });
});

test('stop() cancels the device voice only while it is speaking or pending', () => {
  const p = page();
  const counts = [];
  for (const [speaking, pending] of [[false, false], [true, false], [false, true]]) {
    Object.assign(p.voice.synth, { speaking, pending });
    p.S.playback.stop();
    counts.push(p.voice.cancels);
  }
  assert.deepEqual(counts, [0, 1, 2]);
});
