/* Primary Labs · Monster Math: the lab's lines and sound effects over the shared clip player
   (../../assets/sound/). Sound effects are made on the fly, with no files. */
(function (root) {
  'use strict';
  var MM = (root.MM = root.MM || {});
  var LS = root.LabSound;

  var clips = LS.clips('assets/audio/phrases/');
  var lines = LS.lines({
    clips: clips,
    gap: 150,
    keepGoing: true, // the instruction after a problem still plays if the problem line can't
    deviceText: function (id) { var p = MM.Phrases.get(id); return p ? p.say : null; }
  });

  /* ---------- sound effects ---------- */
  var sfxOn = true;
  function tone(freq, dur, type, when, vol, slideTo) {
    if (sfxOn) LS.output.tone(freq, dur, type, when, vol, slideTo);
  }
  var sfx = {
    boing: function () { tone(180, 0.18, 'triangle', 0, 0.3, 520); tone(520, 0.25, 'triangle', 0.16, 0.22, 240); },
    beep: function () { tone(880, 0.07, 'square', 0, 0.07); tone(1320, 0.07, 'square', 0.08, 0.07); tone(990, 0.1, 'square', 0.16, 0.07); },
    zap: function () { tone(1400, 0.28, 'sawtooth', 0, 0.1, 110); },
    chomp: function () { tone(260, 0.12, 'square', 0, 0.12, 90); tone(220, 0.12, 'square', 0.13, 0.12, 80); },
    count: function (n) { tone(392 * Math.pow(2, n / 12), 0.16, 'triangle', 0, 0.25); },
    yay: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.28, 'triangle', i * 0.1, 0.22); }); },
    oops: function () { tone(392, 0.16, 'sine', 0, 0.18); tone(311, 0.3, 'sine', 0.17, 0.18); },
    click: function () { tone(700, 0.05, 'sine', 0, 0.12); }
  };

  MM.Sound = {
    /* Stops whatever is speaking and returns a fresh token for a new sequence. */
    stop: LS.playback.stop,
    /* Says one phrase by id, cutting off anything already speaking. */
    say: lines.say,
    /* Says phrases one after another, with a short pause between. Stops early if anything else speaks;
       a line that can't play is skipped. */
    sayAll: lines.sayAll,
    /* Starts loading clips before they're needed, so the first play has no delay. There is no
       preloadAll: about 9 MB of clip scripts is too much to download in the background on school Wi-Fi. */
    preload: clips.preload,
    sfx: sfx,
    sfxOn: function () { return sfxOn; },
    setSfx: function (on) { sfxOn = !!on; },
    /* Called by assets/audio/index.js and each clip's .js file. */
    setClips: clips.setClips,
    addClip: clips.add
  };
})(window);
