/* Primary Labs · Sentence Builder: the teacher's setting for how far sentences grow.
   It sits in the teacher notes, and is saved in this browser only, like Letter Chains' choice of
   tiles, so a class's device keeps it from day to day. */
(function () {
  'use strict';
  var SN = window.SN;
  var $ = function (id) { return document.getElementById(id); };

  var KEY = 'pl-sentence-builder-grow';
  // The whole sentence: growing it is what the lab practices, and each step still offers only three tiles.
  var DEFAULT = 'where';
  var LABELS = { base: 'Noun + Verb', kind: '+ Adjective', how: '+ Adverb', where: '+ Prepositional phrase' };
  // Names each level in a sentence, so the status line changes, and is read out, on every pick.
  var STOPS = { base: 'Noun + Verb', kind: 'the adjective', how: 'the adverb', where: 'the whole sentence' };

  function stored() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      return SN.LEVELS.indexOf(v) === -1 ? DEFAULT : v;
    } catch (e) { return DEFAULT; } // storage blocked
  }

  var current = stored(), onChange = null;

  function render() {
    var box = $('growSeg');
    box.textContent = '';
    SN.LEVELS.forEach(function (level) {
      var b = SN.ui.button('');
      b.textContent = LABELS[level];
      b.setAttribute('aria-pressed', String(level === current));
      b.addEventListener('click', function () { pick(level); });
      box.appendChild(b);
    });
    $('growExample').textContent = 'Like this: ' + SN.sentenceText(SN.STORIES[0].sentences[0], current);
  }

  function pick(level) {
    if (level === current) return;
    current = level;
    try { localStorage.setItem(KEY, JSON.stringify(level)); } catch (e) { /* storage blocked */ }
    var keep = document.activeElement && $('growSeg').contains(document.activeElement);
    render();
    if (keep) $('growSeg').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    $('growStatus').textContent = 'Saved. New stories stop at ' + STOPS[level] + '.';
    onChange(level);
  }

  SN.Grow = {
    get: function () { return current; },
    /* change(level) runs when the teacher picks a different level. */
    init: function (change) { onChange = change; render(); }
  };
})();
