/* Primary Labs · Sentence Builder: the story list.
   The "Stories" button at the top opens the list over the page, so it never pushes the activity
   down. Picking a story, tapping outside, Escape or the button again closes it. */
(function () {
  'use strict';
  var SN = window.SN;

  SN.Picker = function (choose) {
    var panel = document.getElementById('storiesPanel');
    var button = document.getElementById('storiesBtn');
    var list = document.getElementById('picker');
    var current = 0;

    function el(tag, cls, text) {
      var node = document.createElement(tag);
      node.className = cls;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function show(open) {
      var returnFocus = !open && panel.contains(document.activeElement);
      panel.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (returnFocus) button.focus({ preventScroll: true });
    }

    function render(index, done) {
      current = index;
      list.textContent = '';
      SN.STORIES.forEach(function (s, n) {
        var b = el('button', 'pill', s.title);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(n === current));
        if (done[s.id]) {
          var check = el('span', 'pill-check');
          check.innerHTML = SN.icons.check;
          b.appendChild(check);
          b.appendChild(el('span', 'sr-only', ', done'));
        }
        b.addEventListener('click', function () {
          show(false);
          // Picking the open story keeps what has been built.
          if (n !== current) choose(n);
        });
        list.appendChild(b);
      });
    }

    button.addEventListener('click', function () {
      var open = panel.hidden;
      SN.Sound.sfx.click();
      show(open);
      if (open) list.querySelector('.pill[aria-pressed="true"]').focus({ preventScroll: true });
    });
    document.addEventListener('pointerdown', function (e) {
      if (!panel.hidden && !e.target.closest('.stories-menu')) show(false);
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || panel.hidden) return;
      show(false);
      button.focus({ preventScroll: true });
    });
    return { render: render };
  };
})();
