/* Primary Labs · Sentence Builder: the frog, sitting, hopping and swimming.
   Meadow green with darker far legs, soft lime-cream belly and subtle back spots. All three poses
   share the same chubby rounded proportions and big catchlight eyes. Each pose is a 120 × 120 box
   with the ground at y = 108, built with SN.ART.pose (js/art-looks.js). */
(function (root) {
  'use strict';
  var ART = root.SN.ART;
  var F = ART.face;

  var GREEN = '#2FB350';
  var FAR = '#218A3B';
  var SPOT = '#23913F';
  var BELLY = '#C6E8B5';

  /* Big frog eye: white sclera with catchlight pupil, or closed happy arc. */
  function frogEye(x, y, r, glad) {
    if (glad) return F.happyEye(x, y + 1, r * 0.68);
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#FFFFFF" stroke="none"/>' +
      F.eye(x + (x > 0 ? -0.8 : 0.8), y + 0.5, r * 0.52);
  }

  /* Facing us, centred on the head. */
  function front(look) {
    var glad = look.mood === 'glad';
    return '<circle cx="-20" cy="-24" r="14" fill="' + GREEN + '"/>' +
      '<circle cx="20" cy="-24" r="14" fill="' + GREEN + '"/>' +
      '<ellipse cx="0" cy="0" rx="35" ry="23" fill="' + GREEN + '"/>' +
      frogEye(-20, -24, 8.8, glad) + frogEye(20, -24, 8.8, glad) +
      (glad ? F.smile(0, 2, 15) + F.joy(33, -34, 1) + F.joy(-33, -34, -1) : F.mouth(0, 6.5, 10));
  }

  /* A rounded 3-lobed webbed frog foot centred near (x, y), rotated by ang degrees. */
  function webbedFoot(x, y, fill, ang) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + ang + ')">' +
      '<path d="M2 0 C-2 -6 -10 -7 -12 -3 C-10 -1 -8 0 -13 2 C-11 5 -8 4 -10 7 C-5 8 1 5 2 0 Z" fill="' + fill + '" stroke-width="2.2"/>' +
      '</g>';
  }

  /* Tapered muscular frog hind leg. */
  function hindLeg(d, fill) {
    return '<path d="' + d + '" fill="' + fill + '"/>';
  }

  ART.animals['frog-sit'] = ART.pose({
    back:
      '<ellipse cx="26" cy="96" rx="15" ry="11" fill="' + GREEN + '"/>' +
      '<ellipse cx="94" cy="96" rx="15" ry="11" fill="' + GREEN + '"/>' +
      '<ellipse cx="60" cy="84" rx="31" ry="24" fill="' + GREEN + '"/>' +
      '<ellipse cx="60" cy="91" rx="18" ry="14" fill="' + BELLY + '" stroke="none"/>',
    head: front,
    headAt: 'translate(60 58)',
    front:
      '<ellipse cx="45" cy="104" rx="10" ry="4.5" fill="' + GREEN + '"/>' +
      '<ellipse cx="75" cy="104" rx="10" ry="4.5" fill="' + GREEN + '"/>',
    drips: [[16, 78, 0.85], [104, 78, 0.85], [8, 96, 0.75], [112, 96, 0.75], [37, 36, 0.7]],
    puddle: [60, 108, 50]
  });

  // In the air: chubby 3/4-side leap with both big eyes, tucked belly and webbed hind feet.
  ART.animals['frog-hop'] = ART.pose({
    back:
      '<g transform="rotate(-20 60 62)">' +
      hindLeg('M44 64 C32 62 21 67 13 73 L17 79 C27 75 38 72 48 72 Z', FAR) +
      webbedFoot(14, 76, FAR, -10) +
      '<circle cx="71" cy="41" r="9.5" fill="' + FAR + '"/>' +
      frogEye(71.5, 41, 5.8, false) +
      '<path d="M84 62 Q96 63 102 68 Q99 73 86 71 Z" fill="' + FAR + '"/>' +
      '<path d="M40 60 C44 45 64 42 78 46 C91 49 95 62 85 71 C75 78 52 78 42 70 C38 66 38 63 40 60 Z" fill="' + GREEN + '"/>' +
      '<path d="M48 70 Q68 78 86 68 Q81 76 66 77 Q53 77 48 70 Z" fill="' + BELLY + '" stroke="none"/>' +
      '<circle cx="53" cy="54" r="3.6" fill="' + SPOT + '" stroke="none"/>' +
      '<circle cx="62" cy="51" r="2.6" fill="' + SPOT + '" stroke="none"/>' +
      '<circle cx="81" cy="44" r="10.5" fill="' + GREEN + '"/>' +
      frogEye(82, 44, 6.4, false) +
      '<path d="M77 61 Q84 65 90 61" fill="none" stroke-width="2.2"/>' +
      hindLeg('M43 66 C30 68 18 77 11 84 L16 90 C26 84 37 78 50 74 Z', GREEN) +
      webbedFoot(12, 87, GREEN, -18) +
      '<path d="M79 67 Q91 71 98 76 Q95 81 82 76 Z" fill="' + GREEN + '"/>' +
      '</g>'
  });

  // At the surface: both big eyes peeking over the waves, chubby back and distinct kicking webbed feet.
  ART.animals['frog-swim'] = ART.pose({
    back:
      hindLeg('M44 79 Q31 80 21 73 L23 68 Q33 73 46 73 Z', FAR) +
      webbedFoot(20, 72, FAR, 24) +
      '<circle cx="74" cy="59" r="9.5" fill="' + FAR + '"/>' +
      frogEye(74.5, 59, 5.8, false) +
      '<ellipse cx="64" cy="77" rx="25" ry="13" fill="' + GREEN + '"/>' +
      '<circle cx="52" cy="70" r="3.4" fill="' + SPOT + '" stroke="none"/>' +
      '<circle cx="60" cy="68" r="2.5" fill="' + SPOT + '" stroke="none"/>' +
      '<circle cx="83" cy="62" r="10.5" fill="' + GREEN + '"/>' +
      frogEye(84, 62, 6.4, false) +
      '<path d="M84 79 Q96 81 103 84 Q100 89 87 86 Z" fill="' + GREEN + '"/>',
    front:
      ART.waterLine(4, 82, 9) +
      hindLeg('M42 80 Q28 80 15 84 L17 90 Q29 86 44 85 Z', GREEN) +
      webbedFoot(13, 86, GREEN, -12) +
      '<path d="M5 68 l-4 -5 M11 65 l0 -6 M18 67 l4 -5" fill="none" stroke="' + ART.colors.waterDeep + '" stroke-width="2.4"/>'
  });
})(typeof window !== 'undefined' ? window : this);
