/* Primary Labs · Sentence Builder: speech and sound effects.
   The shared player (../../assets/sound/) plays each line's clip, or the device voice when there is
   none. This file adds the lab's clip folder, the pause between lines, and its sound effects. */
(function (root) {
  'use strict';
  var SN = (root.SN = root.SN || {});
  var LS = root.LabSound;

  var GAP = 350; // ms between lines when reading several lines

  var clips = LS.clips('assets/audio/phrases/');
  var lines = LS.lines({
    clips: clips,
    gap: GAP,
    // An id with no phrase is not a line, so nothing plays.
    deviceText: function (id) { var p = SN.Phrases.get(id); return p ? p.say : null; }
  });

  /* ---------- sound effects ----------
     Soft and short, the same every time. Made on the fly, with no files. */
  var sfxOn = true;
  function tone(freq, dur, type, when, vol) {
    if (sfxOn) LS.output.tone(freq, dur, type, when, vol);
  }
  var sfx = {
    /* a piece clicks into place */
    snap: function () { tone(660, 0.07, 'triangle', 0, 0.22); tone(990, 0.12, 'triangle', 0.07, 0.2); },
    oops: function () { tone(392, 0.16, 'sine', 0, 0.16); tone(311, 0.28, 'sine', 0.17, 0.16); },
    yay: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.28, 'triangle', i * 0.11, 0.2); }); },
    click: function () { tone(700, 0.05, 'sine', 0, 0.12); }
  };

  SN.Sound = {
    /* Stops whatever is speaking and returns a fresh token for a new sequence. */
    stop: LS.playback.stop,
    /* Says one phrase by id, cutting off anything already speaking. Resolves true if it played to the end. */
    say: lines.say,
    /* Says phrases one after another, GAP ms apart. onEach(id, i) runs as each one starts.
       Resolves true if every line played, false if something else cut it off. */
    sayAll: function (list, onEach) { return lines.sayAll(list, onEach); },
    preload: clips.preload,
    /* Downloads every clip, one at a time, so every story keeps its voice if the connection drops
       after the clips have downloaded (school Wi-Fi). */
    preloadAll: clips.preloadAll,
    sfx: sfx,
    sfxOn: function () { return sfxOn; },
    setSfx: function (on) { sfxOn = !!on; },
    /* Called by assets/audio/index.js and each clip's .js file. */
    setClips: clips.setClips,
    addClip: clips.add
  };
})(window);
