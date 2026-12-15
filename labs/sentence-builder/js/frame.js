/* Primary Labs · Sentence Builder: the sentence frame.
   "The", then a slot for each step, in sentence order, each labelled with its part of speech and
   drawn in its job's color. Both first slots (Noun and Verb) show from the start; each later slot
   opens when its step comes. A placed word is a button (tap it to hear the sentence so far). An
   empty slot isn't a button, so the keyboard doesn't stop on it; tapping it says the directions. */
(function () {
  'use strict';
  var SN = window.SN;
  var ui = SN.ui, Build = SN.Build;

  var LABEL = {};
  SN.STEPS.forEach(function (st) { LABEL[st.id] = st.label; });

  SN.Frame = function (box, on) {
    /* hold: the step just placed is being read, so the next slot doesn't open yet. */
    function visible(b, i, hold) { return (hold ? i < b.n : i <= b.n) || b.steps[i].level === SN.LEVELS[0]; }

    function slot(id, word, state) {
      var s = word ? ui.button('slot') : ui.el('span', 'slot');
      s.classList.add('slot--' + id, word ? 'is-filled' : state);
      s.dataset.step = id;
      s.appendChild(ui.el('span', 'slot-label', LABEL[id]));
      var w = s.appendChild(ui.el('span', 'slot-word', word || ''));
      if (word) {
        s.addEventListener('click', function () { on.filled(id); });
      } else {
        w.appendChild(ui.el('span', 'sr-only', 'empty'));
        s.addEventListener('click', on.empty);
      }
      return s;
    }

    /* Draws the sentence being built. opts.hold: see visible(). opts.grown: the id of a slot that
       has just opened, so it rises in. */
    function render(b, opts) {
      opts = opts || {};
      var placed = Build.placed(b, b.k), cur = opts.hold ? null : Build.step(b);
      var order = b.steps.map(function (st) { return st.id; });
      var cells = [ui.el('span', 'frame-the', 'The')];
      SN.WORD_ORDER.forEach(function (id) {
        var i = order.indexOf(id);
        if (i === -1 || !visible(b, i, opts.hold)) return;
        var state = cur && cur.id === id ? 'is-open' : 'is-waiting';
        var s = slot(id, placed[id], state);
        if (id === opts.grown) s.classList.add('is-new');
        cells.push(s);
      });
      box.textContent = '';
      box.classList.remove('is-lit');
      cells.forEach(function (c, n) {
        var cell = box.appendChild(ui.el('span', 'frame-cell'));
        cell.appendChild(c);
        // The period stays with the last word, so it never wraps onto a line by itself.
        if (n === cells.length - 1) cell.appendChild(ui.el('span', 'frame-end', '.'));
      });
    }

    return {
      render: render,
      word: function (id) { var s = box.querySelector('.slot[data-step="' + id + '"]'); return s && s.querySelector('.slot-word'); },
      light: function (lit) { box.classList.toggle('is-lit', lit); }
    };
  };
})();
