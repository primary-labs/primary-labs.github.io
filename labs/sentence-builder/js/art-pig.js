/* Primary Labs · Sentence Builder: the pig, sitting, running and digging.
   Rosy pink with darker far legs and cloven brown hooves on every pose. Sitting faces us so its
   face shows sad or still; running and digging are side views facing right. Each pose is a
   120 × 120 box with the ground at y = 108, built with SN.ART.pose (js/art-looks.js). */
(function (root) {
  'use strict';
  var ART = root.SN.ART;
  var F = ART.face;

  var PINK = '#F9B4C6';
  var FAR = '#E593A8';
  var HI = '#FFD6E0';
  var SNOUT = '#F28DA8';
  var HOOF = '#5B3A24';
  var MUD = ART.colors.mud;
  var DIRT = ART.colors.mudLight;

  /* Facing us, centred on the head. Sad softly folds the ears down and tilts them outward. */
  function front(look) {
    var sad = look.mood === 'sad';
    var glad = look.mood === 'glad';
    var ears = sad ?
      '<path d="M-23 -12 C-34 -13 -39 -3 -35 3 C-28 5 -22 -1 -17 -10 Z" fill="' + PINK + '"/>' +
      '<path d="M23 -12 C34 -13 39 -3 35 3 C28 5 22 -1 17 -10 Z" fill="' + PINK + '"/>' :
      '<path d="M-23 -14 C-26 -24 -27 -33 -20 -33 C-14 -32 -9 -24 -7 -19 Z" fill="' + PINK + '"/>' +
      '<path d="M23 -14 C26 -24 27 -33 20 -33 C14 -32 9 -24 7 -19 Z" fill="' + PINK + '"/>' +
      '<path d="M-21 -18 C-23 -24 -22 -28 -19 -28 C-16 -27 -13 -23 -11 -20 Z" fill="' + SNOUT + '" stroke="none"/>' +
      '<path d="M21 -18 C23 -24 22 -28 19 -28 C16 -27 13 -23 11 -20 Z" fill="' + SNOUT + '" stroke="none"/>';
    var eyes = glad ? F.happyEye(-11, -2, 4.8) + F.happyEye(11, -2, 4.8) :
      sad ? F.sadEye(-11, -2, 4.1) + F.sadEye(11, -2, 4.1) + F.brow(-17, -10, -6, -13) + F.brow(17, -10, 6, -13) :
        F.eye(-11, -2, 4) + F.eye(11, -2, 4);
    var mouth = glad ? F.smile(0, 20, 7) + F.joy(25, -24, 1) + F.joy(-25, -24, -1) :
      sad ? F.frown(0, 23, 5.5) + F.tear(-15, 9, 0.9) : F.mouth(0, 22, 4.5);
    return '<g transform="translate(0 ' + (sad ? 4 : 0) + ')">' + ears +
      '<circle cx="0" cy="0" r="27" fill="' + PINK + '"/>' +
      '<ellipse cx="-7" cy="-15" rx="9" ry="4" fill="' + HI + '" stroke="none" opacity="0.65"/>' +
      (look.hot ? F.cheek(-18, 9, 5.2) + F.cheek(18, 9, 5.2) : '') +
      eyes +
      '<ellipse cx="0" cy="10" rx="12" ry="8.5" fill="' + SNOUT + '"/>' +
      '<ellipse cx="-3" cy="6.5" rx="4.5" ry="2" fill="' + HI + '" stroke="none" opacity="0.5"/>' +
      '<ellipse cx="-4" cy="10.5" rx="2" ry="3" fill="' + ART.colors.ink + '" stroke="none"/>' +
      '<ellipse cx="4" cy="10.5" rx="2" ry="3" fill="' + ART.colors.ink + '" stroke="none"/>' +
      mouth + '</g>';
  }

  /* Smooth organic side-view head flowing into an upturned snout, facing right. */
  function side(look) {
    var glad = look.mood === 'glad';
    return '<path d="M-1 -15 Q4 -30 11 -17 Z" fill="' + FAR + '"/>' +
      '<path d="M-17 -5 C-15 -18 3 -20 13 -10 C17 -5 22 -3 24 2 C25 8 21 13 14 14 C6 16 -7 16 -14 10 C-19 6 -19 0 -17 -5 Z" fill="' + PINK + '"/>' +
      '<path d="M-11 -12 Q-9 -30 3 -18 Z" fill="' + PINK + '"/>' +
      '<path d="M-8 -15 Q-7 -24 0 -17 Z" fill="' + SNOUT + '" stroke="none"/>' +
      (look.hot ? F.cheek(0, 5, 5) : '') +
      '<ellipse cx="22.5" cy="3" rx="4.2" ry="6.2" fill="' + SNOUT + '"/>' +
      '<ellipse cx="23.2" cy="0.8" rx="1.4" ry="2" fill="' + ART.colors.ink + '" stroke="none"/>' +
      '<ellipse cx="23.2" cy="5.2" rx="1.4" ry="2" fill="' + ART.colors.ink + '" stroke="none"/>' +
      (glad ? F.happyEye(6, -5, 4.2) + F.smile(8, 8.5, 4.8) + F.joy(14, -22, 1) : F.eye(6, -5, 3.5) + F.mouth(10, 11, 3.8));
  }

  var TAIL = 'q-9 -7 -11 1 q-2 7 -7 2';

  function hoofLeg(d, fill, hx, hy, rot) {
    return '<path d="' + d + '" fill="' + fill + '"/>' +
      '<ellipse cx="' + hx + '" cy="' + hy + '" rx="4.6" ry="3.2" fill="' + HOOF + '"' +
      (rot ? ' transform="rotate(' + rot + ' ' + hx + ' ' + hy + ')"' : '') + '/>';
  }

  /* Seamless near pig leg: blends cleanly into the belly without a top cutoff stroke. */
  function nearHoofLeg(fillD, strokeD, hx, hy, rot) {
    return '<path d="' + fillD + '" fill="' + PINK + '" stroke="none"/>' +
      '<path d="' + strokeD + '" fill="none"/>' +
      '<ellipse cx="' + hx + '" cy="' + hy + '" rx="4.6" ry="3.2" fill="' + HOOF + '"' +
      (rot ? ' transform="rotate(' + rot + ' ' + hx + ' ' + hy + ')"' : '') + '/>';
  }

  ART.animals['pig-sit'] = ART.pose({
    back:
      '<path d="M89 88 q11 -6 10 2 q-1 7 7 3" fill="none"/>' +
      '<ellipse cx="33" cy="99" rx="13" ry="9" fill="' + PINK + '"/>' +
      '<ellipse cx="87" cy="99" rx="13" ry="9" fill="' + PINK + '"/>' +
      '<ellipse cx="25" cy="103" rx="5.5" ry="3.6" fill="' + HOOF + '"/>' +
      '<ellipse cx="95" cy="103" rx="5.5" ry="3.6" fill="' + HOOF + '"/>' +
      '<ellipse cx="60" cy="85" rx="29" ry="22.5" fill="' + PINK + '"/>' +
      '<ellipse cx="60" cy="88" rx="17" ry="13" fill="' + HI + '" stroke="none" opacity="0.6"/>' +
      '<path d="M46 87 L56 87 L57 107 L45 107 Z" fill="' + PINK + '"/>' +
      '<path d="M64 87 L74 87 L75 107 L63 107 Z" fill="' + PINK + '"/>' +
      '<path d="M45 101 H57 V106 Q57 108 51 108 Q45 108 45 106 Z" fill="' + HOOF + '"/>' +
      '<path d="M63 101 H75 V106 Q75 108 69 108 Q63 108 63 106 Z" fill="' + HOOF + '"/>',
    head: front,
    headAt: 'translate(60 46)',
    mud:
      '<path d="M35 74 Q43 68 47 76 Q45 84 37 82 Q31 80 35 74 Z" fill="' + MUD + '" stroke-width="2"/>' +
      '<path d="M71 92 Q79 86 85 92 Q83 99 75 99 Q69 97 71 92 Z" fill="' + MUD + '" stroke-width="2"/>' +
      '<path d="M22 95 Q29 90 34 95 Q33 101 26 101 Q20 99 22 95 Z" fill="' + MUD + '" stroke-width="2"/>' +
      '<path d="M67 27 Q75 21 80 27 Q79 35 72 35 Q65 33 67 27 Z" fill="' + MUD + '" stroke-width="2"/>',
    drips: [[20, 102, 0.8], [100, 99, 0.8], [41, 65, 0.7], [94, 83, 0.75], [31, 113, 0.7], [89, 112, 0.7]]
  });

  // Trotting pig: plump barrel torso, seamless tapered short legs with cloven hooves, curly tail.
  ART.animals['pig-run'] = ART.pose({
    back:
      hoofLeg('M35 83 L40 96 L43 105 L50 105 L48 94 L43 82 Z', FAR, 47, 105, 0) +
      hoofLeg('M71 83 L78 96 L83 105 L90 105 L86 94 L79 82 Z', FAR, 87, 105, 0) +
      '<path d="M22 65 ' + TAIL + '" fill="none"/>' +
      '<ellipse cx="55" cy="72" rx="34" ry="21" fill="' + PINK + '"/>' +
      '<ellipse cx="55" cy="83" rx="22" ry="7" fill="' + HI + '" stroke="none" opacity="0.6"/>' +
      nearHoofLeg('M29 79 L18 93 L10 96 L13 102 L24 98 L37 83 Z', 'M27 83 L17 93 L11 96 M14 101 L25 97 L36 85', 11, 99, -20) +
      nearHoofLeg('M75 78 L90 91 L101 94 L99 100 L86 96 L70 84 Z', 'M78 81 L91 91 L100 94 M98 99 L85 95 L72 86', 101, 97, 14),
    head: side,
    headAt: 'translate(88 55)',
    heat: [[38, 44], [54, 40], [70, 42]]
  });

  // Digging pig: rump tilted up, hooves planted, snout and front hooves scooping soil inside the 120 × 120 box.
  ART.animals['pig-dig'] = ART.pose({
    back:
      '<path d="M74 106 Q80 99 95 99 Q110 99 115 106 Q108 111 95 111 Q80 111 74 106 Z" fill="' + HOOF + '"/>' +
      hoofLeg('M38 82 L39 105 L46 105 L46 82 Z', FAR, 43, 105, 0) +
      '<path d="M22 55 ' + TAIL + '" fill="none"/>' +
      '<ellipse cx="53" cy="69" rx="33" ry="21" fill="' + PINK + '" transform="rotate(14 53 69)"/>' +
      nearHoofLeg('M27 76 L26 105 L33 105 L37 78 Z', 'M28 80 L26 104 M33 104 L36 81', 29.5, 105, 0) +
      nearHoofLeg('M71 79 L84 95 L89 104 L95 102 L90 91 L78 76 Z', 'M73 83 L84 95 L88 103 M94 101 L90 91 L79 79', 92, 103, 25),
    head: side,
    headAt: 'translate(87 80) rotate(32)',
    front:
      '<path d="M72 108 q5 -6 10 -2 q5 -6 10 -1 q5 -5 10 0 q5 -6 10 -1 q4 -3 6 2 q-2 5 -12 5 H82 q-10 0 -10 -3 Z" fill="' + DIRT + '"/>' +
      '<circle cx="109" cy="83" r="3.6" fill="' + DIRT + '" stroke-width="2"/>' +
      '<circle cx="114" cy="92" r="3.2" fill="' + DIRT + '" stroke-width="2"/>' +
      '<circle cx="103" cy="72" r="2.8" fill="' + DIRT + '" stroke-width="2"/>',
    heat: [[32, 41], [48, 37], [64, 43]]
  });
})(typeof window !== 'undefined' ? window : this);
