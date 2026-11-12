(function () {
  'use strict';
  var PL = window.PL;

  function phoneDistance(a, b) {
    var row = b.map(function (_, i) { return i + 1; });
    row.unshift(0);
    a.forEach(function (p, i) {
      var next = [i + 1];
      b.forEach(function (q, j) {
        next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + (p === q ? 0 : 1)));
      });
      row = next;
    });
    return row[b.length];
  }

  /* Validates a teacher-made chain. Returns { ok, words, error }.
     Words are 2 or 3 tiles (ship is sh · i · p), using any letters. Each step changes exactly one tile.
     Pass saved for a chain read back from storage: chains saved before tiles could hold more than one
     letter may fit only letter by letter, and a teacher shouldn't lose them. New chains must fit the tiles. */
  PL.validateChain = function (raw, saved) {
    var words = String(raw || '')
      .toLowerCase()
      .split(/[\s,>→\-–—]+/)
      .filter(Boolean);
    if (words.length < 2) return { ok: false, error: 'Type at least two words, like: cat, cot, dot' };
    if (words.length > 12) return { ok: false, error: 'Keep chains to 12 words or fewer.' };
    var first = check(words, PL.split, false);
    if (first.ok || !saved) return first;
    var prior = check(words, PL.split, true);
    if (prior.ok) { prior.needsReview = true; return prior; }
    var letters = check(words, PL.splitLetters, true);
    return letters.ok ? letters : first;
  };

  function check(words, split, legacy) {
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!/^[a-z]+$/.test(w)) return { ok: false, error: '"' + w + '" should use only the letters a to z.' };
      if (w.length > 6) return { ok: false, error: '"' + w + '" is too long. Use words with 2 or 3 sounds.' };
      var tiles = split(w);
      if (tiles.length < 2 || tiles.length > 3) {
        return { ok: false, error: '"' + w + '" needs 2 or 3 sounds, like "at", "cat", or "ship" (sh · i · p).' };
      }
      if (!legacy && PL.phones(tiles).indexOf('?') !== -1) {
        return { ok: false, error: '"' + w + '" uses a sound the page does not know. Use the class tiles.' };
      }
      if (PL.isBlocked(tiles)) return { ok: false, error: '"' + w + '" is not a good fit for kids. Try another word.' };
      if (i > 0) {
        var before = split(words[i - 1]);
        if (before.length !== tiles.length) {
          return { ok: false, error: 'Keep every word in a chain the same number of sounds. "' + words[i - 1] + '" and "' + w + '" are not.' };
        }
        if (PL.changedIndex(before, tiles) === -1 || (!legacy && phoneDistance(PL.phones(before), PL.phones(tiles)) !== 1)) {
          return { ok: false, error: '"' + words[i - 1] + '" → "' + w + '" should change exactly one sound.' };
        }
      }
    }
    return { ok: true, words: words, split: split === PL.splitLetters ? 'letters' : 'tiles' };
  }
})();
