(function () {
  'use strict';
  var SP = window.SP;

  SP.Picker = function (choose) {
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
      SP.GROUPS.forEach(function (g) {
        var group = el('div', 'picker-group');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', g.name);
        group.appendChild(el('span', 'picker-label', g.name));
        var row = el('div', 'picker-pills');
        group.appendChild(row);
        SP.STORIES.forEach(function (s, n) {
          if (s.group !== g.id) return;
          var b = el('button', 'pill', s.title);
          b.type = 'button';
          b.setAttribute('aria-pressed', String(n === current));
          if (done[s.id]) {
            var check = el('span', 'pill-check');
            check.innerHTML = SP.Art.icons.check;
            b.appendChild(check);
            b.appendChild(el('span', 'sr-only', ', done'));
          }
          b.addEventListener('click', function () {
            show(false);
            // Selecting the open story must keep its placed pieces.
            if (n !== current) choose(n);
          });
          row.appendChild(b);
        });
        if (row.firstChild) list.appendChild(group);
      });
    }

    button.addEventListener('click', function () {
      var open = panel.hidden;
      SP.Sound.sfx.click();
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
