/* Primary Labs · Sentence Builder: the hen and the chick.
   Both face right. Warm russet-red hen with scalloped cinnamon tail and wing, and fluffy
   buttercup-yellow chick with a filled downy head tuft, pointed beak and ink-outlined bird feet.
   Each pose is a 120 × 120 box with the ground at y = 108, built with SN.ART.pose (js/art-looks.js). */
(function (root) {
  'use strict';
  var ART = root.SN.ART;
  var F = ART.face;

  var LEGS = '#F2B705';
  var LEGS_FAR = '#D99A04';
  var HEN_BODY = '#DF542E';
  var HEN_WING = '#B85D19';
  var HEN_COMB = '#D63A26';
  var FLUFF = '#FFE066';
  var FLUFF_HI = '#FFF3B0';
  var WING = '#F7C631';
  var BEAK = '#F29938';
  var CHICK_FAR = '#D47E22';

  /* Ink-outlined three-toed bird foot at (x, y), pointing in direction d (1 right, -1 left). */
  function toes(x, y, d, fill) {
    var col = fill || LEGS;
    var path = 'M' + x + ' ' + y + ' l' + (8 * d) + ' -1 M' + x + ' ' + y + ' l' + (6.5 * d) + ' 3.5 M' +
      x + ' ' + y + ' l' + (-4.5 * d) + ' 1.2';
    return '<path d="' + path + '" fill="none" stroke-width="5.2"/>' +
      '<path d="' + path + '" fill="none" stroke="' + col + '" stroke-width="2.4"/>';
  }

  /* Tapered bird leg ending at (fx, fy) plus its ink-outlined toes. */
  function birdLeg(d, fx, fy, dir, fill) {
    var col = fill || LEGS;
    return toes(fx, fy, dir, col) + '<path d="' + d + '" fill="' + col + '" stroke-width="2.2"/>';
  }

  function henBody(wingLift) {
    var wing = wingLift ?
      '<path d="M38 80 Q58 63 80 74 Q64 90 38 80 Z" fill="' + HEN_WING + '" stroke-width="2.4"/>' :
      '<path d="M39 83 Q58 70 80 84 Q60 98 39 83 Z" fill="' + HEN_WING + '" stroke-width="2.4"/>';
    return '<path d="M46 66 L37 26 Q21 24 24 40 Q8 41 13 56 Q5 64 19 74 Z" fill="' + HEN_WING + '"/>' +
      '<path d="M22 84 C22 66 36 60 52 62 C62 63 68 60 74 58 C90 56 98 70 98 84 C98 100 82 108 60 108 C38 108 22 100 22 84 Z" fill="' + HEN_BODY + '"/>' +
      wing +
      '<path d="M72 38 Q70 28 77 30 Q79 22 85 28 Q91 24 92 34 Z" fill="' + HEN_COMB + '"/>' +
      '<path d="M96 56 Q100 65 94 65 Q90 61 94 56 Z" fill="' + HEN_COMB + '" stroke-width="2.2"/>' +
      '<path d="M96 45 L109 50 L96 55 Z" fill="' + LEGS + '"/>' +
      '<circle cx="82" cy="48" r="16" fill="' + HEN_BODY + '"/>' +
      F.eye(85.5, 45, 3.8);
  }

  ART.animals['hen-sit'] = ART.pose({ back: henBody(false) });

  // Running hen: leaning forward mid-stride, lifted wing and ink-outlined toes.
  ART.animals['hen-run'] = ART.pose({
    back:
      birdLeg('M47 85 L34 99 L30 103 L35 105 L44 98 L53 86 Z', 31, 104, -1, LEGS_FAR) +
      birdLeg('M61 86 L77 98 L84 104 L88 101 L80 94 L67 84 Z', 86, 103, 1, LEGS) +
      '<g transform="translate(2 -18) rotate(8 60 84)">' + henBody(true) + '</g>'
  });

  /* The chick's head, centred, beak to the right. Filled feather tuft; sad tilts gently without jabbing. */
  function chickHead(look) {
    var sad = look.mood === 'sad';
    var art =
      '<path d="M-2 -14 Q-7 -22 -1 -24 Q2 -20 1 -15 Q4 -22 10 -20 Q8 -14 3 -14 Z" fill="' + FLUFF + '" stroke-width="2.2"/>' +
      '<circle cx="0" cy="0" r="15" fill="' + FLUFF + '"/>' +
      '<path d="M12.5 -3 L22 0.5 L12.5 4 Z" fill="' + BEAK + '" stroke-width="2.2"' +
      (sad ? ' transform="rotate(14 13 0.5)"' : '') + '/>' +
      (sad ? F.sadEye(5, -3, 3.3) + F.brow(-1, -8.5, 8.5, -11) + F.tear(5.5, 7.5, 0.85) : F.eye(5, -3, 3.2));
    return sad ? '<g transform="rotate(15 -4 10)">' + art + '</g>' : art;
  }

  var TAILFLUFF = '<path d="M33 70 Q19 64 17 72 Q9 76 17 82 Q13 90 31 88 Z" fill="' + FLUFF + '"/>';

  ART.animals['chick-sit'] = ART.pose({
    back:
      toes(50, 106, 1, CHICK_FAR) +
      toes(64, 106, 1, BEAK) +
      '<path d="M31 84 Q17 78 15 86 Q7 90 15 96 Q11 104 29 102 Z" fill="' + FLUFF + '"/>' +
      '<ellipse cx="54" cy="88" rx="29" ry="20" fill="' + FLUFF + '"/>' +
      '<ellipse cx="64" cy="91" rx="11" ry="8" fill="' + FLUFF_HI + '" stroke="none" opacity="0.65"/>' +
      '<path d="M36 86 Q50 76 62 86 Q52 97 36 86 Z" fill="' + WING + '" stroke-width="2.4"/>',
    head: chickHead,
    headAt: 'translate(76 56) scale(1.18)'
  });

  // Mid-stride, leaning forward, tapered ink-outlined legs and raised tail fluff.
  ART.animals['chick-run'] = ART.pose({
    back:
      birdLeg('M45 86 L34 99 L30 103 L35 105 L43 98 L51 87 Z', 31, 104, -1, CHICK_FAR) +
      birdLeg('M59 86 L72 98 L79 103 L83 100 L75 93 L65 85 Z', 81, 102, 1, BEAK) +
      TAILFLUFF +
      '<ellipse cx="56" cy="74" rx="28" ry="20" fill="' + FLUFF + '" transform="rotate(-6 56 74)"/>' +
      '<path d="M36 72 Q50 62 62 72 Q50 83 36 72 Z" fill="' + WING + '" stroke-width="2.4" transform="rotate(-14 50 72)"/>',
    head: chickHead,
    headAt: 'translate(81 46) scale(1.18)'
  });

  // In the air: joyful hop with stubby wings lifted and tucked legs.
  ART.animals['chick-hop'] = ART.pose({
    back:
      birdLeg('M46 86 L43 98 L40 101 L45 103 L49 97 L51 87 Z', 41, 102, 1, CHICK_FAR) +
      birdLeg('M57 86 L61 97 L65 101 L69 99 L65 93 L62 86 Z', 67, 101, 1, BEAK) +
      TAILFLUFF +
      '<ellipse cx="56" cy="74" rx="28" ry="20" fill="' + FLUFF + '"/>' +
      '<path d="M40 70 Q35 51 53 49 Q60 61 52 72 Z" fill="' + WING + '" stroke-width="2.4"/>',
    head: chickHead,
    headAt: 'translate(79 44) scale(1.18)'
  });
})(typeof window !== 'undefined' ? window : this);
