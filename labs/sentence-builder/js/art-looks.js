/* Primary Labs · Sentence Builder: faces and body marks, and the pose builder the animals use.
   An animal pose (js/art-dog.js and the other animal files) is a body and a head in a 120 × 120 box,
   drawn with a look: a mood ('calm', 'sad' or 'glad'), the marks wet, hot or muddy, and an optional
   nopuddle flag when sitting in a tub or on a log. Each pose says where its head sits and where
   drips and heat lines go, so a look is drawn the same way in every picture. Faces stay calm unless
   the sentence says sadly or gladly, so a calm face never passes for a glad one. */
(function (root) {
  'use strict';
  var SN = (root.SN = root.SN || {});
  var ART = (SN.ART = SN.ART || {});
  ART.parts = ART.parts || {};
  ART.animals = ART.animals || {};

  var INK = '#1F2A44';
  var C = (ART.colors = {
    ink: INK,
    sky: '#EEF6FD',
    hill: '#D7EBD8',
    grass: '#A4CFAF',
    grassDeep: '#5E9C76',
    indoorWall: '#FFF7EB',
    indoorFloor: '#E8D5B7',
    indoorTrim: '#D6BE9B',
    water: '#5AA9FF',
    waterLight: '#8EC5FF',
    waterPale: '#CBE5FF',
    waterDeep: '#2B6CB0',
    mud: '#7A4A26',
    mudMid: '#945D33',
    mudLight: '#B07748',
    mudDark: '#5B3A24',
    heat: '#E4572E',
    cheek: '#F28B82',
    tongue: '#E86A7A',
    mouth: '#5B2333'
  });

  function num(v) { return Math.round(v * 100) / 100; }
  ART.num = num;

  /* A plump drop, point up, centred on (x, y), with a tiny white specular highlight. */
  function drop(x, y, s, fill) {
    var k = s || 1;
    return '<path d="M' + num(x) + ' ' + num(y - 6 * k) +
      ' Q' + num(x + 4.4 * k) + ' ' + num(y - 0.5 * k) + ' ' + num(x + 4.4 * k) + ' ' + num(y + 2.2 * k) +
      ' A' + num(4.4 * k) + ' ' + num(4.4 * k) + ' 0 0 1 ' + num(x - 4.4 * k) + ' ' + num(y + 2.2 * k) +
      ' Q' + num(x - 4.4 * k) + ' ' + num(y - 0.5 * k) + ' ' + num(x) + ' ' + num(y - 6 * k) +
      ' Z" fill="' + fill + '" stroke-width="1.8"/>' +
      '<circle cx="' + num(x - 1.4 * k) + '" cy="' + num(y + 1.4 * k) + '" r="' + num(1.1 * k) + '" fill="#FFFFFF" stroke="none" opacity="0.85"/>';
  }

  /* Face pieces, in a head's own coordinates. */
  ART.face = {
    eye: function (x, y, r) {
      return '<circle cx="' + num(x) + '" cy="' + num(y) + '" r="' + num(r) + '" fill="' + INK + '" stroke="none"/>' +
        '<circle cx="' + num(x + r * 0.32) + '" cy="' + num(y - r * 0.32) + '" r="' + num(r * 0.34) + '" fill="#FFFFFF" stroke="none"/>';
    },
    // Closed, happy: a warm smooth upward arc.
    happyEye: function (x, y, w) {
      return '<path d="M' + num(x - w) + ' ' + num(y + w * 0.35) +
        ' Q' + num(x) + ' ' + num(y - w * 0.95) + ' ' + num(x + w) + ' ' + num(y + w * 0.35) +
        '" fill="none" stroke-width="2.6"/>';
    },
    // Sad: round catchlight eye with a soft drooping upper lid.
    sadEye: function (x, y, r) {
      var hr = r * 0.92;
      return '<circle cx="' + num(x) + '" cy="' + num(y + 0.5) + '" r="' + num(hr) + '" fill="' + INK + '" stroke="none"/>' +
        '<circle cx="' + num(x + hr * 0.3) + '" cy="' + num(y + 0.5 - hr * 0.28) + '" r="' + num(hr * 0.32) + '" fill="#FFFFFF" stroke="none"/>' +
        '<path d="M' + num(x - hr * 1.15) + ' ' + num(y - hr * 0.3) +
        ' Q' + num(x) + ' ' + num(y - hr * 1.15) + ' ' + num(x + hr * 1.15) + ' ' + num(y - hr * 0.15) +
        '" fill="none" stroke-width="2.4"/>';
    },
    brow: function (x1, y1, x2, y2) {
      var mx = (x1 + x2) / 2;
      var my = (y1 + y2) / 2 - 1.5;
      return '<path d="M' + num(x1) + ' ' + num(y1) + ' Q' + num(mx) + ' ' + num(my) + ' ' + num(x2) + ' ' + num(y2) +
        '" fill="none" stroke-width="2.4"/>';
    },
    // Calm: a small gentle closed smile.
    mouth: function (x, y, w) {
      return '<path d="M' + num(x - w) + ' ' + num(y) + ' Q' + num(x) + ' ' + num(y + w * 0.38) + ' ' + num(x + w) + ' ' + num(y) +
        '" fill="none" stroke-width="2.4"/>';
    },
    frown: function (x, y, w) {
      return '<path d="M' + num(x - w) + ' ' + num(y + w * 0.45) + ' Q' + num(x) + ' ' + num(y - w * 0.45) + ' ' +
        num(x + w) + ' ' + num(y + w * 0.45) + '" fill="none" stroke-width="2.4"/>';
    },
    // Glad: open dark mouth interior with a cute pink tongue peek inside.
    smile: function (x, y, w) {
      return '<path d="M' + num(x - w) + ' ' + num(y) +
        ' Q' + num(x) + ' ' + num(y + w * 1.55) + ' ' + num(x + w) + ' ' + num(y) +
        ' Z" fill="' + C.mouth + '" stroke-width="2.2"/>' +
        '<path d="M' + num(x - w * 0.56) + ' ' + num(y + w * 0.42) +
        ' Q' + num(x) + ' ' + num(y + w * 0.16) + ' ' + num(x + w * 0.56) + ' ' + num(y + w * 0.42) +
        ' Q' + num(x) + ' ' + num(y + w * 1.15) + ' ' + num(x - w * 0.56) + ' ' + num(y + w * 0.42) +
        ' Z" fill="' + C.tongue + '" stroke="none"/>';
    },
    tear: function (x, y, s) { return drop(x, y, s || 1, C.water); },
    cheek: function (x, y, r) {
      return '<ellipse cx="' + num(x) + '" cy="' + num(y) + '" rx="' + num(r) + '" ry="' + num(r * 0.72) +
        '" fill="' + C.cheek + '" stroke="none" opacity="0.7"/>';
    },
    // Three delicate rounded sparkle ticks fanning out from (x, y); dir 1 fans up and right, -1 up and left.
    joy: function (x, y, dir) {
      var d = dir || 1;
      return '<path d="M' + num(x) + ' ' + num(y - 5) + ' L' + num(x) + ' ' + num(y - 12) +
        ' M' + num(x + 5 * d) + ' ' + num(y - 2) + ' L' + num(x + 11 * d) + ' ' + num(y - 8) +
        ' M' + num(x + 8 * d) + ' ' + num(y + 4) + ' L' + num(x + 15 * d) + ' ' + num(y + 3) +
        '" fill="none" stroke="' + C.heat + '" stroke-width="2.6"/>';
    }
  };

  /* Body marks, in the pose's own coordinates. */
  function drips(points, fill) {
    return points.map(function (p) { return drop(p[0], p[1], p[2] || 1, fill); }).join('');
  }

  function puddle(p) {
    var rx = p[2];
    var ry = num(rx * 0.16 + 2);
    return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + rx + '" ry="' + ry + '" fill="' +
      C.waterLight + '" stroke-width="2.2"/>' +
      '<ellipse cx="' + num(p[0] - rx * 0.2) + '" cy="' + num(p[1] - ry * 0.15) + '" rx="' + num(rx * 0.45) +
      '" ry="' + num(ry * 0.32) + '" fill="' + C.waterPale + '" stroke="none"/>';
  }

  // Soft wavy heat lines rising from each point.
  function heat(points) {
    return '<path d="' + points.map(function (p) {
      return 'M' + p[0] + ' ' + p[1] + ' q-3.5 -4.5 0 -9 t0 -9 t0 -8';
    }).join(' ') + '" fill="none" stroke="' + C.heat + '" stroke-width="2.6"/>';
  }

  /* A look from a layer name's tags: "dog-sit:wet:sad" → { mood: 'sad', wet: true }. */
  ART.look = function (tags) {
    var look = { mood: 'calm' };
    tags.forEach(function (t) {
      if (t === 'sad' || t === 'glad') look.mood = t;
      else if (t === 'wet' || t === 'hot' || t === 'muddy' || t === 'nopuddle') look[t] = true;
      else throw new Error('No look ' + t);
    });
    return look;
  };

  /* A pose from its parts:
     back   the body, drawn first (legs, tail, body), string or function (look) → string
     head   function (look) → the head in its own coordinates, placed by headAt (a transform); optional
     front  drawn over the head (a swimmer's water line, front paws), string or function (look) → string
     drips  [x, y, size] points for wet or muddy drips; puddle [cx, cy, rx] under a wet animal
     heat   [x, y] points where heat lines start
     mud    mud patches on the body, for the muddy look */
  ART.pose = function (spec) {
    return function (look) {
      var marks = spec.drips || [];
      var back = typeof spec.back === 'function' ? spec.back(look) : spec.back;
      var front = typeof spec.front === 'function' ? spec.front(look) : (spec.front || '');
      return (look.wet && !look.nopuddle && spec.puddle ? puddle(spec.puddle) : '') +
        back +
        (spec.head ? '<g transform="' + spec.headAt + '">' + spec.head(look) + '</g>' : '') +
        front +
        (look.muddy ? spec.mud + drips(marks, C.mudLight) : '') +
        (look.wet ? drips(marks, C.water) : '') +
        (look.hot ? heat(spec.heat) : '');
    };
  };

  /* The water's surface over a swimmer's lower half, from x0 to x0 + 14 * waves, at height y.
     Translucent fill lets the submerged body read softly underneath, topped with foam and a wave crest. */
  ART.waterLine = function (x0, y, waves) {
    var wave = 'M' + x0 + ' ' + y + ' q7 -4 14 0' + new Array(waves).join(' t14 0');
    var foam = 'M' + (x0 + 3) + ' ' + (y + 3.2) + ' q7 -3.2 14 0' + new Array(Math.max(1, waves - 1)).join(' t14 0');
    return '<path d="' + wave + ' V' + (y + 20) + ' H' + x0 + ' Z" fill="' + C.waterLight + '" stroke="none" fill-opacity="0.82"/>' +
      '<path d="' + foam + '" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.65"/>' +
      '<path d="' + wave + '" fill="none" stroke="' + C.waterDeep + '" stroke-width="2.6"/>';
  };

  /* A limb or tail: kept as a fallback helper for any simple stroke. */
  ART.limb = function (d, fill, w) {
    var width = w || 10;
    return '<path d="' + d + '" fill="none" stroke-width="' + width + '"/>' +
      '<path d="' + d + '" fill="none" stroke="' + fill + '" stroke-width="' + (width - 5) + '"/>';
  };
})(typeof window !== 'undefined' ? window : this);
