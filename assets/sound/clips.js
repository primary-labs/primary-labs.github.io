/* Primary Labs · shared sound: loading a lab's clips.
   Each clip ships as a .js file (tools/build-audio.js) because the page's security policy stops
   scripts from downloading files. The clip's script hands its data to add(). */
(function (root) {
  'use strict';
  var LS = (root.LabSound = root.LabSound || {});

  /* One loader per lab. dir is where the clip scripts are, relative to the lab's page. */
  LS.clips = function (dir) {
    var have = {};     // id → true, from the lab's assets/audio/index.js
    var data = {};     // id → { type, b64 }, filled in by the clip scripts
    var loads = {};    // id → Promise<boolean>
    var buffers = {};  // id → Promise<AudioBuffer|null>

    function request(id) {
      return new Promise(function (resolve) {
        if (data[id]) return resolve(true);
        var s = document.createElement('script');
        s.src = dir + id + '.js';
        s.async = true;
        s.onload = function () { resolve(!!data[id]); };
        s.onerror = function () {
          if (s.parentNode) s.parentNode.removeChild(s);
          resolve(false);
        };
        document.head.appendChild(s);
      });
    }

    /* School Wi-Fi drops requests now and then. A failed download is tried once more straight away,
       and if that fails too, again the next time the clip is needed (not cached as missing). */
    function load(id) {
      if (!loads[id]) {
        loads[id] = request(id)
          .then(function (ok) { return ok || request(id); })
          .then(function (ok) {
            if (!ok) delete loads[id];
            return ok;
          });
      }
      return loads[id];
    }

    /* The decoded clip, or null. Any failure (no download, no output, a bad decode) is forgotten,
       so the next play tries again. */
    function buffer(id) {
      if (!buffers[id]) {
        buffers[id] = load(id).then(function (ok) {
          var c = ok && LS.output.audio();
          if (!c) return null;
          var bin = atob(data[id].b64);
          var bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          return LS.output.decode(c, bytes.buffer).then(function (buf) {
            data[id].b64 = null; // keep the decoded audio instead
            return buf;
          });
        }).catch(function () { return null; }).then(function (buf) {
          if (!buf) delete buffers[id];
          return buf;
        });
      }
      return buffers[id];
    }

    return {
      setClips: function (ids) { (ids || []).forEach(function (id) { have[id] = true; }); },
      has: function (id) { return !!have[id]; },
      add: function (id, type, b64) {
        if (typeof id === 'string' && typeof b64 === 'string') data[id] = { type: type, b64: b64 };
      },
      load: load,
      buffer: buffer,
      /* Starts loading clips before they're needed, so the first play has no delay. */
      preload: function (ids) { ids.forEach(function (id) { if (have[id]) load(id); }); },
      /* Downloads every listed clip, one at a time, so a lab keeps its voice if the connection
         drops later (school Wi-Fi). Resolves once each has been tried. */
      preloadAll: function () {
        return Object.keys(have).reduce(function (p, id) {
          return p.then(function () { return load(id); });
        }, Promise.resolve()).then(function () {});
      }
    };
  };
})(window);
