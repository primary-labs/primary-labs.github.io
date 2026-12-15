/* Primary Labs · Sentence Builder: the story so far.
   One numbered row per picture, in story order. A finished sentence stays here with a small copy
   of its picture, so at the end the four rows are the story. Each finished sentence is a button:
   tap it to hear it. */
(function () {
  'use strict';
  var SN = window.SN;
  var ui = SN.ui, Build = SN.Build;

  SN.Rows = function (list, onRead) {
    function finished(b, k) { return k < b.k || (k === b.k && Build.sentenceDone(b)); }

    function row(b, k) {
      var s = b.story.sentences[k], li = ui.el('li', 'row');
      li.dataset.k = String(k);
      li.appendChild(ui.el('span', 'row-num', String(k + 1)));
      if (finished(b, k)) {
        var pic = li.appendChild(ui.el('span', 'row-pic'));
        pic.setAttribute('aria-hidden', 'true');
        pic.innerHTML = SN.pictureSvg(s.pics[b.grow].id);
        var sent = li.appendChild(ui.button('sent'));
        sent.textContent = SN.sentenceText(s, b.grow);
        sent.addEventListener('click', function () { onRead(k); });
      } else {
        li.classList.add(k === b.k ? 'is-now' : 'is-later');
        li.appendChild(ui.el('span', 'sr-only', k === b.k ? 'This picture' : 'Not built yet'));
      }
      return li;
    }

    function clearLit() {
      Array.prototype.slice.call(list.querySelectorAll('.is-lit')).forEach(function (e) { e.classList.remove('is-lit'); });
    }

    return {
      render: function (b) {
        list.textContent = '';
        b.story.sentences.forEach(function (s, k) { list.appendChild(row(b, k)); });
      },
      finished: finished,
      light: function (k) {
        clearLit();
        var r = list.querySelector('.row[data-k="' + k + '"]');
        if (r) r.classList.add('is-lit');
      },
      clearLit: clearLit
    };
  };
})();
