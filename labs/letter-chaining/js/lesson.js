(function () {
  'use strict';
  var PL = window.PL;
  var storeGet = PL.UI.storeGet;
  var storeSet = PL.UI.storeSet;
  var CUSTOM_KEY = 'pl-custom-chains';
  function customChains() {
    var list = storeGet(CUSTOM_KEY, []);
    if (!Array.isArray(list)) return [];
    // Re-validate anything read back from storage
    var out = [];
    list.forEach(function (c) {
      if (!c || typeof c.id !== 'string') return;
      var v = PL.validateChain((c.words || []).join(' '), true);
      if (v.ok) out.push({ id: c.id, name: String(c.name || 'My chain').slice(0, 30), words: v.words, split: v.split, needsReview: !!v.needsReview, custom: true });
    });
    return out;
  }
  /* ------------------------------------------------------------------ the class's tiles */

  /* What a teacher picked: { tiles, madeUp, seed }. seed 0 means "never asked for new chains". With the
     start set and seed 0, kids get the built-in chains, the same as before tiles could be picked. */
  var SET_KEY = 'pl-tile-set';
  function tileSet() {
    var v = storeGet(SET_KEY, null) || {};
    var tiles = Array.isArray(v.tiles) ? PL.TILE_IDS.filter(function (id) { return v.tiles.indexOf(id) !== -1; }) : [];
    if (!tiles.length) tiles = PL.START_SET.slice();
    return { tiles: tiles, madeUp: !!v.madeUp, seed: Math.max(0, Math.floor(Number(v.seed) || 0)) };
  }
  function saveTileSet(set) {
    storeSet(SET_KEY, { tiles: set.tiles, madeUp: !!set.madeUp, seed: set.seed || 0 });
    builtCache = null;
  }
  function isStartSet(set) {
    var a = set.tiles.slice().sort().join(' '), b = PL.START_SET.slice().sort().join(' ');
    return a === b && !set.madeUp && !set.seed;
  }

  var builtCache = null;
  function builtChains() {
    var set = tileSet();
    if (isStartSet(set)) return PL.CHAINS;
    var key = set.tiles.join(' ') + '|' + set.madeUp + '|' + set.seed;
    if (!builtCache || builtCache.key !== key) {
      var list = PL.buildChains(set.tiles, { madeUp: set.madeUp, seed: set.seed || 1 });
      // Too few words for a chain: kids keep the built-in chains until the teacher turns on more tiles.
      builtCache = { key: key, list: list.length ? list : PL.CHAINS, empty: !list.length };
    }
    return builtCache.list;
  }
  function builtEmpty() { builtChains(); return !!(builtCache && builtCache.empty); }

  function allChains() { return builtChains().concat(customChains().filter(function (c) { return !c.needsReview; })); }

  /* A word's tiles in the chain it belongs to. Teacher chains saved before tiles could hold more than
     one letter keep reading letter by letter. */
  function tilesOf(w, chain) {
    return chain && chain.split === 'letters' ? PL.splitLetters(w) : PL.split(w);
  }
  function findChain(id) {
    var list = allChains();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* Words to record: the chains' words, and words with a sentence that use only the class's tiles. */
  function allWords() {
    var set = {};
    var tiles = tileSet().tiles;
    Object.keys(PL.WORDS).forEach(function (w) {
      if (PL.split(w).every(function (t) { return tiles.indexOf(t) !== -1; })) set[w] = true;
    });
    allChains().forEach(function (c) { c.words.forEach(function (w) { set[w] = true; }); });
    return Object.keys(set).sort();
  }

  function saveCustomChains(list) { return storeSet(CUSTOM_KEY, list); }
  function resetTiles() {
    try { localStorage.removeItem(SET_KEY); } catch (e) { /* storage blocked */ }
    builtCache = null;
  }
  PL.Lesson = { saveCustomChains: saveCustomChains, resetTiles: resetTiles, customChains: customChains, tileSet: tileSet, saveTileSet: saveTileSet, isStartSet: isStartSet, builtChains: builtChains, builtEmpty: builtEmpty, allChains: allChains, tilesOf: tilesOf, findChain: findChain, allWords: allWords };
})();
