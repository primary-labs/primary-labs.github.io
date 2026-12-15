/* Primary Labs · Sentence Builder: the tray of word tiles.
   Three tiles for the step being built, in an order that stays put. A wrong tile stays in its
   place, faded. A placed tile leaves an outline of its size, so nothing around it moves. */
(function () {
  'use strict';
  var SN = window.SN;
  var ui = SN.ui;

  SN.Tray = function (box, onTap) {
    /* An outline the size of the tile it replaces. */
    function gap(word) {
      var g = ui.el('span', 'tile tile-gap');
      g.setAttribute('aria-hidden', 'true');
      g.appendChild(ui.el('span', 'tile-gap-text', word));
      return g;
    }

    /* A wrong tile stays in place, faded. Tapping it again says the try-again line. The keyboard
       skips it, like a disabled button. */
    function markWrong(b) {
      b.classList.add('is-wrong');
      b.setAttribute('aria-disabled', 'true');
      b.tabIndex = -1;
      b.setAttribute('aria-label', b.dataset.word + ', not this one');
    }

    /* tiles: [{ word, wrong }] in tray order, for step stepId. fresh: the tiles have just come in. */
    function render(tiles, stepId, fresh) {
      box.textContent = '';
      box.classList.toggle('is-fresh', !!fresh);
      tiles.forEach(function (t, i) {
        var b = ui.button('tile tile--' + stepId);
        b.textContent = t.word;
        b.dataset.word = t.word;
        b.dataset.i = String(i);
        if (t.wrong) markWrong(b);
        b.addEventListener('click', function () { onTap(t.word, b); });
        box.appendChild(b);
      });
    }

    /* Every tile becomes an outline, while the sentence is read and before the next step comes in. */
    function clear() {
      box.classList.remove('is-fresh');
      Array.prototype.slice.call(box.querySelectorAll('.tile')).forEach(function (b) {
        if (!b.classList.contains('tile-gap')) b.replaceWith(gap(b.dataset.word));
      });
    }

    function live() { return Array.prototype.slice.call(box.querySelectorAll('button.tile:not(.is-wrong)')); }

    /* Keeps the keyboard in the tray after a tile fades: the next tile that can still be tapped. */
    function focusNext(b) {
      var tiles = live();
      if (!tiles.length) return;
      ui.focusOn(tiles.filter(function (t) { return +t.dataset.i > +b.dataset.i; })[0] || tiles[0]);
    }

    return {
      render: render, clear: clear, markWrong: markWrong, focusNext: focusNext,
      first: function () { return live()[0] || null; }
    };
  };
})();
