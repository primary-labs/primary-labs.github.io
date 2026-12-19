/* Sound Boxes' sound, over the shared player (../../assets/sound/): which text the device voice may
   say, letter-sound availability, and the lab's sound effects. Letter sounds never fall back to
   spoken letter names. */
(function (root) {
  'use strict';
  var SB = (root.SB = root.SB || {});
  var LS = root.LabSound;

  var GAP = 450;        // ms between sounds when they play one after another
  var sfxOn = true;
  var availability = null;

  /* What the device voice says for a clip id: the word, or the direction's text. '' for a letter
     sound, so a missing sound clip stops the sequence instead of saying a letter name. */
  function deviceText(id) {
    var at = id.indexOf('/'), group = id.slice(0, at), name = id.slice(at + 1);
    if (group === 'words') return name;
    if (group === 'phrases') { var p = SB.Phrases.get(name); return p ? p.say : ''; }
    return '';
  }

  /* Clips are in assets/audio/<group>/<name>.js; assets/audio/index.js lists which exist. */
  var clips = LS.clips('assets/audio/');
  var lines = LS.lines({
    clips: clips,
    gap: GAP,
    deviceText: deviceText,
    played: function (id) { if (availability && id.indexOf('sounds/') === 0) availability(id, true); },
    missing: function (id) { if (availability) availability(id, false); }
  });

  /* ---------- sound effects ----------
     Soft and short, the same every time. A wrong answer gets a low, quiet tone, never a buzzer. */
  function tone(freq, dur, type, when, vol) { if (sfxOn) LS.output.tone(freq, dur, type, when, vol); }
  var sfx = {
    /* a counter or letter lands in its box */
    snap: function () { tone(660, 0.07, 'triangle', 0, 0.2); tone(990, 0.12, 'triangle', 0.07, 0.18); },
    soft: function () { tone(330, 0.3, 'sine', 0, 0.14); },
    click: function () { tone(700, 0.05, 'sine', 0, 0.12); }
  };

  SB.Sound = {
    /* Stops whatever is speaking and returns a fresh token for a new sequence. */
    stop: LS.playback.stop,
    /* Plays one clip by id ('sounds/c', 'words/cat', 'phrases/which'), cutting off anything
       already playing. Resolves true if it played to the end. */
    say: lines.say,
    /* Plays clips one after another with a pause between (GAP, or gap ms). onEach(id, i) runs as
       each one starts. Resolves true if every clip played, false if something else cut it off. */
    sayAll: lines.sayAll,
    preload: clips.preload,
    /* The page calls this 1.5 s after it opens, so the lab keeps its voice if the connection drops
       after the clips have downloaded (school Wi-Fi). */
    preloadAll: clips.preloadAll,
    setAvailabilityHandler: function (fn) { availability = fn; },
    sfx: sfx,
    sfxOn: function () { return sfxOn; },
    setSfx: function (on) { sfxOn = !!on; },
    /* Called by assets/audio/index.js and each clip's .js file. */
    setClips: clips.setClips,
    addClip: clips.add
  };
})(window);
