(function () {
  'use strict';
  var SB = window.SB;
  var guide = document.getElementById('pictureWords');
  ['zip', 'tap', 'peg', 'sub', 'lip'].forEach(function (word) {
    var figure = SB.ui.el('figure', 'picture-word');
    figure.innerHTML = SB.Art.picture(word);
    figure.appendChild(SB.ui.el('figcaption', '', word));
    guide.appendChild(figure);
  });
})();
