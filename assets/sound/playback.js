/* Primary Labs · shared sound: the play token and the one thing playing now.
   stop() bumps the token so stale playback ends quietly, and cuts whatever is current. */
(function (root) {
  'use strict';
  var LS = (root.LabSound = root.LabSound || {});
  var output = LS.output;

  var token = 0;
  var current = null; // what is playing now: { stop() }

  function release() { if (current) { var c = current; current = null; c.stop(); } }

  function stop() {
    token++;
    release();
    LS.voice.cancel();
    return token;
  }

  function alive(my) { return my === token; }

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* Makes me ({ stop() }) the thing playing now, so stop() cuts it. Anything else is stopped first. */
  function hold(me) {
    if (current !== me) release();
    current = me;
  }
  function releaseIf(me) { if (current === me) current = null; }

  /* Plays a decoded clip through the shared output with short fades in and out.
     Resolves true at the end, false if it was stopped or could not play. */
  function playBuffer(clip, my) {
    release();
    if (my !== token) return Promise.resolve(false);
    var c = output.audio();
    if (!c) return Promise.resolve(false);
    var FADE = output.FADE;
    return new Promise(function (resolve) {
      var src = c.createBufferSource();
      var g = c.createGain();
      src.buffer = clip;
      var t = c.currentTime + output.LOOKAHEAD;
      var end = t + clip.duration;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + FADE);
      g.gain.setValueAtTime(1, Math.max(t + FADE, end - FADE));
      g.gain.linearRampToValueAtTime(0, end);
      src.connect(g);
      g.connect(output.master());
      var settled = false;
      var me = {
        stop: function () {
          // Fade out over a few milliseconds instead of cutting mid-sound
          var now = c.currentTime;
          try {
            g.gain.cancelScheduledValues(now);
            g.gain.setValueAtTime(g.gain.value, now);
            g.gain.linearRampToValueAtTime(0, now + FADE);
            src.stop(now + FADE + 0.01);
          } catch (e) { /* already stopped */ }
          finish(false);
        }
      };
      function finish(ok) {
        if (settled) return;
        settled = true;
        releaseIf(me);
        resolve(ok);
      }
      src.onended = function () { finish(true); };
      src.start(t);
      current = me;
      // Safety net in case "ended" never fires
      setTimeout(function () { finish(true); }, (output.LOOKAHEAD + clip.duration) * 1000 + 1500);
    }).catch(function () { return false; });
  }

  /* The device voice, unless something newer has started. */
  function speak(text, my, opts) {
    if (my !== token) return Promise.resolve(false);
    return LS.voice.speak(text, opts);
  }

  LS.playback = {
    stop: stop,
    begin: stop,
    token: function () { return token; },
    alive: alive,
    wait: wait,
    hold: hold,
    releaseIf: releaseIf,
    release: release,
    playBuffer: playBuffer,
    speak: speak
  };
})(window);
