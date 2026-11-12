(function () {
  'use strict';
  var PL = window.PL;
  PL.BundledClips = function (audio, decode) {
  var CLIP_ROOT = 'assets/audio/';
  var clipData = {};  // name → { type, b64 }, filled in by the clip scripts
  var clipLoads = {}; // name → Promise<boolean>
  var clipBuffers = {}; // name → Promise<AudioBuffer|null>

  function fetchClip(name) {
    return new Promise(function (resolve) {
      if (clipData[name]) return resolve(true);
      var s = document.createElement('script');
      s.src = CLIP_ROOT + name + '.js';
      s.async = true;
      s.onload = function () { resolve(!!clipData[name]); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }

  /* School Wi-Fi drops requests now and then. A failed download is tried once more straight away,
     and if that fails too, again the next time the clip is needed (not cached as missing). */
  function loadClip(name) {
    if (!clipLoads[name]) {
      clipLoads[name] = fetchClip(name)
        .then(function (ok) { return ok || fetchClip(name); })
        .then(function (ok) {
          if (!ok) delete clipLoads[name];
          return ok;
        });
    }
    return clipLoads[name];
  }

  function clipBuffer(name) {
    if (!clipBuffers[name]) {
      clipBuffers[name] = loadClip(name).then(function (ok) {
        if (!ok) { delete clipBuffers[name]; return null; }
        var c = audio();
        if (!c) return null;
        var bin = atob(clipData[name].b64);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return decode(c, bytes.buffer).then(function (buffer) {
          clipData[name].b64 = null;
          return buffer;
        });
      }).then(function (buffer) {
        if (!buffer) delete clipBuffers[name];
        return buffer;
      }).catch(function () { delete clipBuffers[name]; return null; });
    }
    return clipBuffers[name];
  }

    return {
      load: loadClip,
      buffer: clipBuffer,
      add: function (name, type, b64) {
        if (typeof name === 'string' && typeof b64 === 'string') clipData[name] = { type: type, b64: b64 };
      }
    };
  };
})();
