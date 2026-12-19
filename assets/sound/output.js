/* Primary Labs · shared sound: the one audio output every sound on the page plays through. */
(function (root) {
  'use strict';
  var LS = (root.LabSound = root.LabSound || {});

  var LOOKAHEAD = 0.03; // seconds; schedule a little ahead so sounds never start late and click
  var FADE = 0.015;     // seconds; every clip fades in and out, including when it's cut short

  var gate = function () { return true; };

  /* ---------- one shared audio output that stays open ----------
     Browsers shut the speaker output down after a stretch of silence and restart it for the
     next sound. Many speakers, monitors and headphones pop on every restart, so the page keeps
     one output open and plays a signal far too quiet to hear (about -120 dB) between sounds. */
  var ctx = null, master = null;
  function audio() {
    var Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return null;
    if (!ctx) {
      try { ctx = new Ctx({ latencyHint: 'interactive' }); } catch (e) { ctx = new Ctx(); }
      master = ctx.createGain();
      master.connect(ctx.destination);
      var hold = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var data = hold.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = 1e-6;
      var keep = ctx.createBufferSource();
      keep.buffer = hold;
      keep.loop = true;
      keep.connect(master);
      keep.start();
    }
    if (ctx.state === 'suspended' && document.visibilityState !== 'hidden' && gate()) ctx.resume();
    return ctx;
  }

  // Audio can only start during a tap or key press, so open the output on the first one and
  // it is already running when the first sound plays. iPhone and iPad Safari only count
  // touchend and click as a tap (touchstart might be the start of a scroll). Some sounds load
  // before they play (a teacher recording from storage), which ends the tap, so the output has
  // to be opened here, during the tap itself.
  function warm() { if (gate()) audio(); }
  ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, warm, { capture: true, passive: true });
  });
  // Let the output rest while the tab is in the background.
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.visibilityState === 'hidden') ctx.suspend();
    else if (gate()) ctx.resume();
  });

  function decode(c, buf) {
    return new Promise(function (resolve, reject) {
      var p = c.decodeAudioData(buf, resolve, reject); // callback form for older Safari
      if (p && p.then) p.then(resolve, reject);
    });
  }

  /* A short synthesized note for sound effects. */
  function tone(freq, dur, type, when, vol, slideTo) {
    var c = audio();
    if (!c) return;
    var t = c.currentTime + LOOKAHEAD + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  LS.output = {
    LOOKAHEAD: LOOKAHEAD,
    FADE: FADE,
    audio: audio,
    /* fn() returns false to keep the output closed (a lab's mute setting). */
    setGate: function (fn) { gate = fn; },
    master: function () { return master; },
    decode: decode,
    tone: tone
  };
})(window);
