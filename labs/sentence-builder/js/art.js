/* Primary Labs · Sentence Builder: the pictures.
   Static, trusted strings, drawn like Story Puzzles' pictures (js/art.js there): flat colours with an
   ink outline. The art files load after js/stories.js, in this order:
     js/art-looks.js    faces, wet, hot and mud marks, and the pose builder
     js/art-motion.js   speed lines, dust, wake, shadow and the hop arc
     js/art-places.js   grass, water, pond, log, rock, mud, tub, bed and sun
     js/art-dog.js      the dog's poses
     js/art-pig.js      the pig's poses
     js/art-frog.js     the frog's poses
     js/art-birds.js    the hen's and the chick's poses
     js/art-scenes.js   one scene per picture
     js/art.js          this file
   A scene is a list of layers drawn in order, later ones on top: [part, x, y, scale, 'flip'], or a
   string already drawn (a hop arc). An animal part takes its look from tags: "dog-sit:wet:sad". */
(function (root) {
  'use strict';
  var SN = root.SN;
  var ART = SN.ART;

  /* Small things keep a visible outline: their stroke widths grow gently as they shrink. */
  function thicken(art, k) {
    return '<g stroke-width="' + ART.num(2.6 * k) + '">' +
      art.replace(/stroke-width="([\d.]+)"/g, function (m, w) { return 'stroke-width="' + ART.num(w * k) + '"'; }) +
      '</g>';
  }

  function layer(l) {
    if (typeof l === 'string') return l;
    var tags = l[0].split(':');
    var name = tags.shift();
    var art = ART.animals[name] ? ART.animals[name](ART.look(tags)) : !tags.length && ART.parts[name];
    if (typeof art !== 'string') throw new Error('No part ' + l[0]);
    var x = l[1] || 0, y = l[2] || 0, s = l[3] || 1;
    if (s < 0.65) art = thicken(art, Math.min(1.25, 0.65 / s));
    if (l[4] === 'flip') return '<g transform="translate(' + ART.num(x + 120 * s) + ' ' + y + ') scale(-' + s + ' ' + s + ')">' + art + '</g>';
    if (!x && !y && s === 1) return art;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + art + '</g>';
  }

  // Every shape gets the ink outline unless it says otherwise.
  var OUTLINE = '<g stroke="' + ART.colors.ink + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">';

  /* The picture for a pic id from SN.STORIES. Decorative markup: the page gives it its alt text. */
  SN.pictureSvg = function (id) {
    var scene = ART.scenes[id];
    if (!scene) throw new Error('No picture ' + id);
    return '<svg viewBox="0 0 160 120" aria-hidden="true" focusable="false">' + OUTLINE + scene.map(layer).join('') + '</g></svg>';
  };
})(typeof window !== 'undefined' ? window : this);
