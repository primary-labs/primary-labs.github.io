/* Primary Labs · Letter Chains — over the shared clip player (assets/sound/): mute, teacher
   recordings before bundled clips, which clips exist (from the tiles and word list), and the chime. */
(function () {
  'use strict';
  var PL = (window.PL = window.PL || {});
  var LS = window.LabSound;
  var output = LS.output, playback = LS.playback;

  var MUTE_KEY = 'pl-muted';
  var muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { /* ignore */ }

  // While muted, the output stays closed: no warm-up on a tap and no resume when the tab returns.
  output.setGate(function () { return !muted; });
  LS.voice.prefer(['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Ava', 'Allison', 'Karen']);

  // No index.js here: which clips exist comes from the tiles and the word list.
  var clips = LS.clips('assets/audio/');
  var alive = playback.alive;

  function readBuffer(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer();
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(fr.error); };
      fr.readAsArrayBuffer(blob);
    });
  }

  /* Teacher recordings (blobs from this browser's storage). */
  function playBlob(blob, my) {
    playback.release();
    if (!alive(my)) return Promise.resolve(false);
    var c = output.audio();
    if (!c) return playBlobElement(blob, my);
    return readBuffer(blob)
      .then(function (buf) { return output.decode(c, buf); })
      .then(function (clip) { return playback.playBuffer(clip, my); })
      .catch(function () { return alive(my) ? playBlobElement(blob, my) : false; });
  }

  /* Fallback for browsers without Web Audio. Held in the shared slot so stop() cuts it. */
  function playBlobElement(blob, my) {
    return new Promise(function (resolve) {
      playback.release();
      if (!alive(my)) return resolve(false);
      var url = URL.createObjectURL(blob);
      var a = new Audio();
      var settled = false;
      var me = {
        stop: function () { a.pause(); finish(false); }
      };
      function finish(ok) {
        if (settled) return;
        settled = true;
        a.onended = a.onerror = null;
        URL.revokeObjectURL(url);
        playback.releaseIf(me);
        resolve(ok);
      }
      a.onended = function () { finish(true); };
      a.onerror = function () { finish(false); };
      a.src = url;
      playback.hold(me);
      var p = a.play();
      if (p && p.catch) p.catch(function () { finish(false); });
      setTimeout(function () { finish(true); }, 8000);
    });
  }

  function playBundled(name, my) {
    if (!alive(my)) return Promise.resolve(false);
    return clips.buffer(name).then(function (buf) {
      if (!buf || !alive(my)) return false;
      return playback.playBuffer(buf, my);
    });
  }

  function speakNow(text, rate, my) {
    return playback.speak(text, my, { rate: rate, pitch: 1.05 });
  }

  function hasWordClip(w) { return !!(PL.isWord && PL.isWord(w)); }
  /* A tile's bundled sound clip name (tiles that say the same sound share one: c, k and ck). */
  function soundName(id) { var t = PL.tile && PL.tile(id); return t ? t.sound : null; }
  function hasSoundClip(id) { return !!soundName(id); }
  function hasSentenceClip(w) { return !!(PL.WORDS && PL.WORDS[w] && PL.WORDS[w].sentence); }

  function hasClip(id) { return !!(PL.Voice && PL.Voice.has(id)); }

  function teacherClip(id, my) {
    if (!hasClip(id)) return Promise.resolve(false);
    return PL.Voice.getBlob(id).then(function (blob) {
      if (!blob || !alive(my)) return false;
      return playBlob(blob, my);
    });
  }

  var Sound = {
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (muted) Sound.stop();
      else output.audio();
    },

    stop: playback.stop,

    /* Begins a fresh playback sequence and returns its token (never 0). */
    begin: playback.begin,
    alive: alive,
    wait: function (ms, my) { return playback.wait(ms).then(function () { return alive(my); }); },

    /* Teacher clip by id, or false when there isn't one.
       With no clip to play, it leaves whatever is already playing alone. */
    clip: function (id, my) {
      if (muted || !hasClip(id)) return Promise.resolve(false);
      return teacherClip(id, my === undefined ? Sound.begin() : my);
    },

    /* A whole word: teacher recording, else the bundled clip, else (only if that fails) the device voice. */
    word: function (w, my) {
      if (muted) return Promise.resolve('muted');
      if (my === undefined) my = Sound.begin();
      return teacherClip('word:' + w, my).then(function (ok) {
        if (ok) return 'teacher';
        return (hasWordClip(w) ? playBundled('words/' + w, my) : Promise.resolve(false)).then(function (played) {
          if (played) return 'clip';
          if (!alive(my)) return 'none';
          return speakNow(w, 0.75, my).then(function (spoke) { return spoke ? 'device' : 'none'; });
        });
      });
    },

    /* Just the letter sound, for tiles, Blend, and Sound Spy: teacher recording, else the
       bundled clip. Resolves true if a sound played. Letters with neither (from teacher-made
       chains) play nothing and leave whatever is already playing alone. */
    letterSound: function (id, my) {
      if (muted || (!hasClip('sound:' + id) && !hasSoundClip(id))) return Promise.resolve(false);
      if (my === undefined) my = Sound.begin();
      return teacherClip('sound:' + id, my).then(function (ok) {
        if (ok) return true;
        return hasSoundClip(id) ? playBundled('sounds/' + soundName(id), my) : false;
      });
    },

    hasLetterSound: function (id) { return hasClip('sound:' + id) || hasSoundClip(id); },

    /* A Sounds-page card: the sound (teacher recording, else the bundled clip), then its
       keyword ("/ă/ … apple"). If no sound plays, the keyword plays alone. */
    letter: function (id, my) {
      if (muted) return Promise.resolve('muted');
      if (my === undefined) my = Sound.begin();
      return teacherClip('sound:' + id, my).then(function (teacher) {
        var l = PL.tile(id);
        var keyword = l ? l.keyword : id;
        function sayKeyword(after) {
          if (!alive(my)) return Promise.resolve('stopped'); // cut off by a newer sound, not a failure
          return (l ? playBundled('keywords/' + keyword, my) : Promise.resolve(false)).then(function (played) {
            if (played) return after || 'keyword';
            if (!alive(my)) return 'stopped';
            return speakNow(keyword, 0.8, my).then(function (spoke) { return spoke ? after || 'keyword' : after || 'none'; });
          });
        }
        var sound = teacher ? Promise.resolve(true)
          : hasSoundClip(id) ? playBundled('sounds/' + soundName(id), my) : Promise.resolve(false);
        return sound.then(function (played) {
          if (!played) return !alive(my) ? 'stopped' : sayKeyword();
          return playback.wait(450).then(function () { return sayKeyword(teacher ? 'teacher' : 'clip'); });
        });
      });
    },

    /* The example sentence for a word. */
    sentence: function (w, my) {
      if (muted) return Promise.resolve('muted');
      if (!hasSentenceClip(w)) return Promise.resolve('none');
      if (my === undefined) my = Sound.begin();
      return playBundled('sentences/' + w, my).then(function (played) {
        if (played) return 'clip';
        if (!alive(my)) return 'none';
        return speakNow(PL.WORDS[w].sentence, 0.85, my).then(function (spoke) { return spoke ? 'device' : 'none'; });
      });
    },

    /* Start loading clips before they're needed, so the first play has no delay.
       Takes word lists; loads each word's clip, its sentence, and its letter sounds. */
    preloadWords: function (words) {
      (words || []).forEach(function (w) {
        if (hasWordClip(w)) clips.load('words/' + w);
        if (hasSentenceClip(w)) clips.load('sentences/' + w);
        PL.split(w).forEach(function (t) { if (hasSoundClip(t)) clips.load('sounds/' + soundName(t)); });
      });
    },
    preloadKeywords: function (ids) {
      (ids || []).forEach(function (id) {
        var t = PL.tile(id);
        if (!t) return;
        clips.load('sounds/' + t.sound);
        clips.load('keywords/' + t.keyword);
      });
    },

    /* Called by each clip's .js file (assets/audio/). */
    addClip: clips.add,

    /* Little synthesized cues — no audio files needed.
       Soft on purpose: pure sine tones that swell in over 30 ms and fade out smoothly.
       A fast attack (the old cues hit full volume in about 7 ms) sounds like a pop. */
    chime: function (kind) {
      if (muted) return;
      var notes = kind === 'yay' ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'done' ? [523.25, 659.25, 783.99, 659.25, 1046.5]
        : kind === 'oops' ? [330, 262]
        : null;
      if (!notes) return;
      try {
        var c = output.audio();
        if (!c) return;
        var t = c.currentTime + output.LOOKAHEAD;
        var step = kind === 'oops' ? 0.18 : 0.12;
        var peak = kind === 'oops' ? 0.07 : 0.08;
        notes.forEach(function (f, i) {
          var o = c.createOscillator();
          var g = c.createGain();
          g.gain.value = 0; // silent until its start time, even if scheduling runs late
          o.type = 'sine';
          o.frequency.value = f;
          var start = t + i * step;
          g.gain.setValueAtTime(0, start);
          g.gain.linearRampToValueAtTime(peak, start + 0.03);
          g.gain.setTargetAtTime(0, start + 0.03, 0.09); // smooth fade, gone by the time it stops
          o.connect(g);
          g.connect(output.master());
          o.start(start);
          o.stop(start + 0.7);
        });
      } catch (e) { /* cues are optional */ }
    }
  };

  PL.Sound = Sound;
})();
