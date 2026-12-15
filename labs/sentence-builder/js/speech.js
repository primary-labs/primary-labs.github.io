/* Primary Labs · Sentence Builder: what the page is saying, and stopping it.
   One line or sequence plays at a time. Every new action starts with quiet(), which stops it,
   including speech that was waiting to start, and tells the activity (onQuiet) so it can clear
   what was lit for it. */
(function () {
  'use strict';
  var SN = window.SN;
  var Sound = SN.Sound;

  SN.Speech = function (onQuiet) {
    var timer = null;   // speech waiting for a sound effect or a pause
    var now = null;     // { key } of what is playing, so a repeat tap lets it finish
    var seq = 0;        // bumps on every quiet(), so a finished reading knows it is still current

    function quiet() {
      clearTimeout(timer);
      seq++;
      now = null;
      Sound.stop();
      onQuiet();
    }
    function after(ms, fn) { clearTimeout(timer); timer = setTimeout(fn, ms); }
    /* Says ids one after another and remembers them, under key, while they play. Resolves true if
       every line played. */
    function speak(key, list, onEach) {
      var mine = now = { key: key };
      return Sound.sayAll(list, onEach).then(function (ok) { if (now === mine) now = null; return ok; });
    }
    function saying(key) { return !!now && now.key === key; }
    /* One line. A repeat tap while it plays lets it finish instead of starting over. */
    function hear(id) {
      if (saying(id)) return;
      quiet();
      speak(id, [id]);
    }

    return { quiet: quiet, after: after, speak: speak, saying: saying, hear: hear, seq: function () { return seq; } };
  };
})();
