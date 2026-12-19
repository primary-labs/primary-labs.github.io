/* Primary Labs · shared sound: saying a lab's lines by id, the clip first and the device voice
   as a last resort. */
(function (root) {
  'use strict';
  var LS = (root.LabSound = root.LabSound || {});

  /* opts: clips (a LabSound.clips loader), gap (ms between lines in sayAll),
     deviceText(id) (the device voice's text: null or undefined if id is not a line, '' for no
     device voice), optional played(id) and missing(id) (no clip and no device text), and
     keepGoing (sayAll goes on to the next line when one can't play). */
  LS.lines = function (opts) {
    var playback = LS.playback, clips = opts.clips;

    function sayNow(id, my) {
      var text = opts.deviceText(id);
      if (text == null) return Promise.resolve(false);
      var clip = clips.has(id) ? clips.buffer(id) : Promise.resolve(null);
      return clip.then(function (buf) {
        if (!playback.alive(my)) return false;
        if (buf) {
          if (opts.played) opts.played(id);
          return playback.playBuffer(buf, my);
        }
        if (text) return playback.speak(text, my);
        if (opts.missing) opts.missing(id);
        return false;
      });
    }

    return {
      /* Says one line, cutting off anything already playing. Resolves true if it played to the end. */
      say: function (id) {
        var my = playback.stop();
        return sayNow(id, my).then(function (ok) { return !!ok && playback.alive(my); });
      },
      /* Says lines one after another with a pause between (opts.gap, or gap ms). onEach(id, i) runs
         as each one starts. Resolves true if every line played, false if one failed (which ends the
         list unless keepGoing) or something else cut it off. */
      sayAll: function (list, onEach, gap) {
        var my = playback.stop();
        var pause = gap === undefined ? opts.gap : gap;
        var all = true;
        return list.reduce(function (p, id, i) {
          return p.then(function (ok) {
            if (!ok) all = false;
            if (!playback.alive(my) || (!ok && !opts.keepGoing)) return false;
            return (i ? playback.wait(pause) : Promise.resolve()).then(function () {
              if (!playback.alive(my)) return false;
              if (onEach) onEach(id, i);
              return sayNow(id, my);
            });
          });
        }, Promise.resolve(true)).then(function (ok) { return !!ok && all && playback.alive(my); });
      }
    };
  };
})(window);
