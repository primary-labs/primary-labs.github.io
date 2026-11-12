(function () {
  'use strict';
  var SB = window.SB;
  var ui = SB.ui;

  SB.SegmentTray = function (tray, useCounter, useTile) {
    function counters(word) {
      tray.textContent = '';
      tray.className = 'tray tray--counters';
      tray.setAttribute('aria-label', 'Counters');
      for (var i = 0; i < word.length; i++) {
        var b = ui.button('counter', 'Counter');
        b.appendChild(ui.el('span', 'counter-dot'));
        b.addEventListener('click', function (e) {
          if (!SB.Drag.justDragged()) useCounter(e.currentTarget, -1);
        });
        tray.appendChild(b);
      }
    }

    function letters(word) {
      tray.textContent = '';
      tray.className = 'tray tray--tiles';
      tray.setAttribute('aria-label', 'Letters');
      SB.tiles(word).forEach(function (l) {
        var b = ui.button('tile ' + (SB.isVowel(l) ? 'tile--vowel' : 'tile--consonant'), 'letter ' + l);
        b.dataset.letter = l;
        b.appendChild(ui.el('span', 'tile-letter', l));
        b.addEventListener('click', function (e) {
          if (!SB.Drag.justDragged()) useTile(e.currentTarget, -1);
        });
        tray.appendChild(b);
      });
    }

    function take(item, i) {
      var had = document.activeElement === item;
      var keys = ui.byKeys(document.activeElement);
      // Keep each used item's outline so the remaining targets stay in place.
      item.replaceWith(ui.el('span', 'tray-gap ' + (item.classList.contains('counter') ? 'tray-gap--counter' : 'tray-gap--tile')));
      if (had) ui.focusOn(tray.querySelector('button') || SB.Boxes.box(i));
      return keys;
    }

    return { counters: counters, letters: letters, take: take };
  };
})();
