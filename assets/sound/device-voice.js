/* Primary Labs · shared sound: the device voice, a last resort for a line with no clip. */
(function (root) {
  'use strict';
  var LS = (root.LabSound = root.LabSound || {});

  var preferred = ['Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Samantha', 'Ava', 'Allison', 'Karen'];
  var voice = null;

  function synth() { return 'speechSynthesis' in root ? root.speechSynthesis : null; }

  function pickVoice() {
    var s = synth();
    if (!s) return null;
    var voices = s.getVoices() || [];
    for (var p = 0; p < preferred.length; p++) {
      for (var i = 0; i < voices.length; i++) {
        if (voices[i].name.indexOf(preferred[p]) !== -1 && /^en/i.test(voices[i].lang)) return voices[i];
      }
    }
    for (i = 0; i < voices.length; i++) if (/^en[-_]US/i.test(voices[i].lang)) return voices[i];
    for (i = 0; i < voices.length; i++) if (/^en/i.test(voices[i].lang)) return voices[i];
    return null;
  }
  if (synth()) {
    voice = pickVoice();
    if ('onvoiceschanged' in synth()) synth().onvoiceschanged = function () { voice = pickVoice(); };
  }

  /* Resolves true once the text was spoken (or gave up), false if there is no voice or no text.
     opts.rate defaults to 0.85; opts.pitch is set only when given. */
  function speak(text, opts) {
    var s = synth();
    if (!s || !text) return Promise.resolve(false);
    opts = opts || {};
    return new Promise(function (resolve) {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      if (voice) u.voice = voice;
      u.rate = opts.rate || 0.85;
      if (opts.pitch) u.pitch = opts.pitch;
      var settled = false;
      var end = function () { if (!settled) { settled = true; resolve(true); } };
      u.onend = end;
      u.onerror = end;
      s.speak(u);
      // Some browsers never fire onend; don't hang the lesson.
      setTimeout(end, Math.max(1600, text.length * 140));
    });
  }

  LS.voice = {
    /* Replaces the preferred voice names, best first, and picks again. */
    prefer: function (names) { preferred = names.slice(); voice = pickVoice(); },
    speak: speak,
    cancel: function () {
      // Only cancel speech that is actually playing. Cancelling cuts a word mid-sound.
      var s = synth();
      if (s && (s.speaking || s.pending)) s.cancel();
    }
  };
})(window);
