'use strict';
// A fake page for the shared sound files (assets/sound/), no richer than the labs' own sound test
// fakes: gains have only setValueAtTime, linearRampToValueAtTime and cancelScheduledValues; there is
// no createOscillator, console, localStorage, navigator, Audio, URL, setInterval or queueMicrotask;
// listeners get no event; createElement returns {}. Clip scripts "download" from an in-memory map.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('node:assert/strict');

const ROOT = path.join(__dirname, '..');
const FILES = ['output.js', 'device-voice.js', 'playback.js', 'clips.js', 'lines.js'];

// opts: voices, voicesChanged (synth has onvoiceschanged), silent (onend never fires), noSynth,
// noAudio, attach (appended scripts get a parentNode), startThrows, oscillator (adds tone's needs).
function page(opts = {}) {
  const net = { drop: 0, offline: false, decodeDrop: 0, files: {}, requests: [], removed: [], inflight: 0, maxInflight: 0 };
  const log = { contexts: [], gains: [], sources: [], decodes: 0, resumes: 0, suspends: 0, events: [] };
  const voice = { spoken: [], cancels: 0 };
  const listeners = {};

  function gain() {
    const calls = [];
    const g = { calls, value: 1 };
    for (const name of ['setValueAtTime', 'linearRampToValueAtTime', 'cancelScheduledValues']) {
      g[name] = (...args) => { calls.push([name, ...args]); };
    }
    if (opts.oscillator) g.exponentialRampToValueAtTime = (...args) => { calls.push(['exponentialRampToValueAtTime', ...args]); };
    return g;
  }

  class FakeContext {
    constructor(options) {
      this.options = options;
      this.state = 'running';
      this.currentTime = 0;
      this.sampleRate = 48000;
      this.destination = {};
      log.contexts.push(this);
    }
    createGain() { const node = { gain: gain(), connect(to) { node.to = to; } }; log.gains.push(node); return node; }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() {
      const src = {
        connect(to) { src.to = to; },
        start(t) {
          if (opts.startThrows && src.buffer && src.buffer.duration) throw new Error('cannot start');
          src.started = t;
          log.events.push('start');
          if (!src.loop) setTimeout(() => src.onended && src.onended(), 5);
        },
        stop(t) { src.stopped = t; }
      };
      log.sources.push(src);
      return src;
    }
    decodeAudioData(buf, ok, reject) {
      log.decodes++;
      if (net.decodeDrop-- > 0) { const e = new Error('temporary decode failure'); if (reject) reject(e); return Promise.reject(e); }
      const b = { duration: 0.01 };
      if (ok) ok(b);
      return Promise.resolve(b);
    }
    resume() { log.resumes++; this.state = 'running'; return Promise.resolve(); }
    suspend() { log.suspends++; this.state = 'suspended'; return Promise.resolve(); }
  }
  if (opts.oscillator) {
    FakeContext.prototype.createOscillator = function () {
      const o = { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect(to) { o.to = to; }, start(t) { o.started = t; }, stop() {} };
      log.oscillators = (log.oscillators || []).concat([o]);
      return o;
    };
  }

  const head = {
    appendChild(s) {
      net.requests.push(s.src);
      if (opts.attach) s.parentNode = head;
      net.maxInflight = Math.max(net.maxInflight, ++net.inflight);
      setTimeout(() => {
        net.inflight--;
        const code = net.files[s.src];
        if (net.offline || net.drop-- > 0 || !code) return s.onerror && s.onerror();
        vm.runInContext(code, ctx);
        if (s.onload) s.onload();
      }, 1);
    },
    removeChild(s) { net.removed.push(s.src); s.parentNode = null; }
  };
  const document = {
    visibilityState: 'visible',
    addEventListener(type, fn, options) { (listeners[type] = listeners[type] || []).push({ fn, options }); },
    createElement() { return {}; },
    head
  };
  const synth = {
    speak(u) {
      voice.last = u;
      voice.spoken.push({ text: u.text, rate: u.rate, pitch: 'pitch' in u ? u.pitch : 'unset', lang: u.lang, voice: u.voice && u.voice.name });
      if (!opts.silent) setTimeout(() => u.onend && u.onend(), 1);
    },
    getVoices: () => voice.list,
    cancel() { voice.cancels++; },
    speaking: false,
    pending: false
  };
  voice.list = opts.voices || [];
  if (opts.voicesChanged) synth.onvoiceschanged = null;
  voice.synth = synth;

  const sandbox = {
    document, setTimeout, clearTimeout, Promise, Uint8Array, Float32Array,
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    SpeechSynthesisUtterance: function (text) { this.text = text; }
  };
  if (!opts.noAudio) sandbox.AudioContext = FakeContext;
  if (!opts.noSynth) sandbox.speechSynthesis = synth;
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const f of FILES) {
    const file = path.join(ROOT, 'assets/sound', f);
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  }
  vm.runInContext("window.Clips = LabSound.clips('clips/');", ctx);

  return {
    w: sandbox,
    S: sandbox.LabSound,
    Clips: sandbox.Clips,
    net, log, voice, listeners, document,
    // Fires one kind of tap listener, with no event, as the labs' fakes do.
    fire(type) { (listeners[type] || []).forEach((l) => l.fn()); },
    // Serves a clip script for each id, as tools/build-audio.js would write it.
    serve(...ids) {
      for (const id of ids) net.files['clips/' + id + '.js'] = `Clips.add(${JSON.stringify(id)}, 'audio/mpeg', 'AAAA');`;
    }
  };
}

// A tapped page whose listed clips are all served.
function ready(opts, ...ids) {
  const p = page(opts);
  p.fire('pointerdown');
  p.Clips.setClips(ids);
  p.serve(...ids);
  return p;
}

// A lines player over the page's clips: a, b and c are lines, quiet has no device text.
function lines(p, opts = {}) {
  const text = { a: 'apple', b: 'bat', c: 'cup', quiet: '' };
  return p.S.lines(Object.assign({ clips: p.Clips, gap: 10, deviceText: (id) => (id in text ? text[id] : null) }, opts));
}

const near = (a, b) => Math.abs(a - b) < 1e-9;

// Compares recorded gain calls, allowing for floating point in the times.
function assertCalls(actual, expected) {
  assert.equal(actual.length, expected.length, JSON.stringify(actual));
  actual.forEach((call, i) => {
    assert.equal(call[0], expected[i][0]);
    call.slice(1).forEach((v, j) => assert.ok(near(v, expected[i][j + 1]), `${call[0]} ${v} != ${expected[i][j + 1]}`));
  });
}

// How many sources have started, the keep-alive loop included.
const starts = (p) => p.log.events.filter((e) => e === 'start').length;

module.exports = { page, ready, lines, near, assertCalls, starts, wait: (ms) => new Promise((r) => setTimeout(r, ms)) };
