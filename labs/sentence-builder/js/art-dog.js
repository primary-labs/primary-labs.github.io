/* Primary Labs · Sentence Builder: the dog, running, swimming, sitting and jumping.
   Warm golden-tan coat with cream muzzle, chest and paw tips, chestnut floppy ear and back spot,
   and a red collar with a gold tag. Facing right. Each pose is a 120 × 120 box with the ground at
   y = 108, built with SN.ART.pose (js/art-looks.js). */
(function (root) {
  'use strict';
  var ART = root.SN.ART;
  var F = ART.face;

  var COAT = '#E2A45E';
  var FAR = '#D2924C';
  var CREAM = '#FFF3DB';
  var FAR_CREAM = '#EFE0C4';
  var EAR = '#9C5A2B';
  var COLLAR = '#E4572E';
  var TAG = '#FFC93C';

  /* Tapered far leg with matching cream paw tip in a slightly deeper depth shade. */
  function farLeg(fillD, creamD) {
    return '<path d="' + fillD + '" fill="' + FAR + '" stroke="none"/>' +
      '<path d="' + creamD + '" fill="' + FAR_CREAM + '" stroke="none"/>' +
      '<path d="' + fillD + '" fill="none"/>';
  }

  /* Seamless near leg: unified leg+paw silhouette, cream sock/toe tip inside, open-top outline. */
  function nearLeg(fillD, creamD, strokeD) {
    return '<path d="' + fillD + '" fill="' + COAT + '" stroke="none"/>' +
      '<path d="' + creamD + '" fill="' + CREAM + '" stroke="none"/>' +
      '<path d="' + strokeD + '" fill="none"/>';
  }

  /* The head, centred on its skull, nose to the right. Sad tilts the head gently and droops the ear.
     When wind is true (running), the floppy ear streams backward. */
  function head(look, wind) {
    var sad = look.mood === 'sad';
    var glad = look.mood === 'glad';
    var ear = sad ?
      '<path d="M-5 -8 C-14 -7 -19 9 -14 22 C-9 25 -3 17 -2 4 C-1 -2 -2 -7 -5 -8 Z" fill="' + EAR + '"/>' :
      wind ?
        '<path d="M-5 -10 C-17 -13 -28 -6 -25 2 C-20 7 -11 4 -3 0 C-1 -3 -1 -8 -5 -10 Z" fill="' + EAR + '"/>' :
        '<path d="M-5 -10 C-15 -10 -20 4 -15 16 C-10 20 -3 14 -2 2 C-1 -4 -2 -9 -5 -10 Z" fill="' + EAR + '"/>';
    var mouth = glad ?
      F.smile(17, 6.5, 5) + F.joy(17, -20, 1) :
      sad ? F.brow(-1, -11, 9.5, -14) + '<path d="M16 11 Q20.5 8.5 24.5 11" fill="none" stroke-width="2.2"/>' + F.tear(7, 10, 0.9) :
        '<path d="M23.5 5.5 L23.5 8.5 M16.5 9.2 Q20.5 11.6 24.5 9.2" fill="none" stroke-width="2.2"/>';
    var eye = glad ? F.happyEye(5, -3, 4.4) : sad ? F.sadEye(5, -3, 3.7) : F.eye(5, -3, 3.8);
    var art =
      '<path d="M-12 13 Q2 20 14 14 L12 19 Q0 24 -13 18 Z" fill="' + COLLAR + '"/>' +
      '<circle cx="9.5" cy="21" r="3.4" fill="' + TAG + '" stroke-width="2"/>' +
      '<path d="M-14 -10 C-6 -18 10 -16 15 -4 C19 -3 28 -2 29 3 C30 8 27 14 19 14.5 C12 15 4 16 -6 15 C-15 14 -19 2 -14 -10 Z" fill="' + COAT + '"/>' +
      '<path d="M12 1 C19 -1 27.5 0 28 3.5 C28.5 8 25.5 13 18.5 13.5 C12.5 14 7.5 13.5 7 8.5 C6.5 4 9 2 12 1 Z" fill="' + CREAM + '" stroke="none"/>' +
      '<ellipse cx="26.5" cy="1" rx="4.2" ry="3.2" fill="' + ART.colors.ink + '" stroke="none"/>' +
      '<circle cx="27.6" cy="-0.2" r="1.1" fill="#FFFFFF" stroke="none"/>' +
      eye + mouth + ear;
    return sad ? '<g transform="rotate(13 -4 14)">' + art + '</g>' : art;
  }

  function runningHead(look) { return head(look, true); }

  var RUN_BODY =
    '<path d="M24 54 C36 47 64 47 80 51 C91 54 93 68 83 76 C73 82 54 81 36 79 C22 77 17 64 24 54 Z" fill="' + COAT + '"/>' +
    '<path d="M40 77 C52 79 68 79 79 75 C84 71 86 64 84 57 C78 68 62 74 40 77 Z" fill="' + CREAM + '" stroke="none"/>' +
    '<path d="M38 50 Q50 47 61 50 Q62 59 50 61 Q39 61 38 50 Z" fill="' + EAR + '" stroke="none"/>';

  var RUN_TAIL =
    '<path d="M24 58 Q11 52 7 40 Q15 40 25 51 Z" fill="' + COAT + '"/>' +
    '<path d="M9 46 Q7 41 7 40 Q11 40 14 44 Z" fill="' + CREAM + '" stroke="none"/>';

  // Full gallop: forward-leaning torso, wind-swept ear and tail, wide-open running stride.
  ART.animals['dog-run'] = ART.pose({
    back:
      farLeg(
        'M29 73 C25 83 19 94 14 100 C11 104 13 108 19 107 C24 106 27 101 28 96 L39 75 Z',
        'M18 96 C14 99 12 103 13 105 C14 107 18 107 22 105 C24 103 23 99 18 96 Z'
      ) +
      farLeg(
        'M73 74 Q84 87 93 99 C95 104 105 106 106 101 C106 97 100 94 96 92 Q89 81 81 71 Z',
        'M93 97 C95 102 99 105 103 104 C106 103 105 99 101 97 C98 95 95 95 93 97 Z'
      ) +
      '<path d="M23 62 Q10 59 4 50 Q12 49 24 55 Z" fill="' + COAT + '"/>' +
      '<path d="M8 55 Q5 52 4 50 Q9 49 12 52 Z" fill="' + CREAM + '" stroke="none"/>' +
      '<path d="M23 58 C36 53 62 53 79 56 C90 58 93 70 84 77 C74 83 54 83 36 80 C22 78 18 67 23 58 Z" fill="' + COAT + '"/>' +
      '<path d="M41 79 C53 81 69 81 80 76 C85 72 87 65 85 60 C79 70 63 76 41 79 Z" fill="' + CREAM + '" stroke="none"/>' +
      '<path d="M37 56 Q50 53 61 56 Q61 65 49 66 Q38 66 37 56 Z" fill="' + EAR + '" stroke="none"/>' +
      nearLeg(
        'M24 70 C19 78 12 84 5 88 C1 90 2 95 7 95 C14 95 22 89 34 73 Z',
        'M11 85 C7 87 3 89 3 92 C3 94 6 95 9 94 C12 93 13 89 11 85 Z',
        'M23 73 Q15 82 5 88 C1 90 2 95 7 95 C14 95 23 88 33 75'
      ) +
      nearLeg(
        'M73 67 C84 74 96 78 109 79 C114 80 115 85 110 87 C101 89 87 83 70 73 Z',
        'M103 79 C108 79 113 81 113 83 C113 86 109 87 104 86 C101 85 101 82 103 79 Z',
        'M78 69 Q92 77 109 79 C114 80 115 85 110 87 C100 89 86 83 72 75'
      ),
    head: runningHead,
    headAt: 'translate(87 43)'
  });

  // Swimming: head and paddling front paw above the wave crest, chestnut spot and wagging tail behind.
  ART.animals['dog-swim'] = ART.pose({
    back:
      '<path d="M23 76 Q10 69 9 57 Q17 57 26 69 Z" fill="' + COAT + '"/>' +
      '<ellipse cx="42" cy="79" rx="25" ry="11" fill="' + COAT + '"/>' +
      '<path d="M30 72 Q40 69 50 71 Q49 78 40 79 Q31 78 30 72 Z" fill="' + EAR + '" stroke="none"/>' +
      '<ellipse cx="67" cy="74" rx="17" ry="13" fill="' + COAT + '"/>',
    head: head,
    headAt: 'translate(74 47)',
    front:
      ART.waterLine(6, 78, 8) +
      '<path d="M79 79 Q92 77 103 79 C108 80 108 85 102 86 C94 87 86 85 78 85 Z" fill="' + COAT + '"/>' +
      '<path d="M97 79 C103 79 107 80 107 83 C106 85 102 86 96 85 Z" fill="' + CREAM + '" stroke="none"/>' +
      '<path d="M79 79 Q92 77 103 79 C108 80 108 85 102 86 C94 87 86 85 78 85" fill="none"/>' +
      '<path d="M108 71 l4 -5 M112 77 l6 -2 M109 84 l4 2" fill="none" stroke="' + ART.colors.waterDeep + '" stroke-width="2.4"/>'
  });

  // Sitting upright: sloped back into tucked haunch, cream chest, seamless front leg, tail lowered when sad.
  ART.animals['dog-sit'] = ART.pose({
    back: function (look) {
      var sad = look.mood === 'sad';
      var tail = sad ?
        '<path d="M30 101 Q16 107 9 102 Q13 96 29 96 Z" fill="' + COAT + '"/>' :
        '<path d="M29 98 Q12 95 9 80 Q17 81 31 92 Z" fill="' + COAT + '"/>';
      return tail +
        farLeg(
          'M77 65 L86 65 L88 101 C93 102 94 108 87 108 L79 108 Z',
          'M79 100 H88 C93 101 94 108 87 108 L79 108 Z'
        ) +
        '<path d="M67 39 C47 46 25 65 24 91 C24 104 33 108 46 108 L79 108 L83 64 C83 51 77 43 67 39 Z" fill="' + COAT + '"/>' +
        '<path d="M72 47 C79 52 82 62 80 74 C76 80 70 76 68 65 C67 56 68 50 72 47 Z" fill="' + CREAM + '" stroke="none"/>' +
        '<path d="M40 59 Q50 51 60 52 Q61 61 52 66 Q42 67 40 59 Z" fill="' + EAR + '" stroke="none"/>' +
        '<path d="M29 106 C24 91 31 77 44 77 C56 77 61 90 59 106" fill="none"/>' +
        '<ellipse cx="56" cy="104.5" rx="9" ry="4.2" fill="' + CREAM + '"/>' +
        nearLeg(
          'M67 63 L76 63 L78 101 C83 102 84 108 77 108 L69 108 Z',
          'M69 100 H78 C83 101 84 108 77 108 L69 108 Z',
          'M68 67 L69 108 H77 C84 108 83 102 78 101 L77 67'
        );
    },
    head: head,
    headAt: 'translate(76 33)',
    drips: [[21, 76, 0.85], [40, 62, 0.8], [93, 66, 0.85], [61, 92, 0.75]],
    puddle: [58, 109, 44]
  });

  // In the air: arched mid-air leap, front paws tucked joyfully, back legs stretched behind.
  ART.animals['dog-jump'] = ART.pose({
    back:
      '<g transform="rotate(-18 60 66)">' +
      farLeg(
        'M33 70 C27 79 19 86 11 89 C6 90 7 96 13 96 C21 96 31 87 41 73 Z',
        'M16 88 C12 89 8 90 8 93 C8 95 11 96 15 95 C18 94 18 90 16 88 Z'
      ) +
      farLeg(
        'M74 68 C80 74 86 78 94 72 C97 69 102 72 99 77 C92 85 81 83 70 74 Z',
        'M92 73 C95 70 100 71 99 75 C98 78 94 81 90 80 Z'
      ) +
      RUN_TAIL +
      RUN_BODY +
      nearLeg(
        'M26 67 C22 74 14 79 5 81 C1 82 2 88 8 88 C16 88 26 82 36 70 Z',
        'M11 80 C7 81 3 82 3 85 C3 87 6 88 10 87 C13 86 13 82 11 80 Z',
        'M22 72 Q13 78 5 81 C1 82 2 88 8 88 C17 88 26 81 34 73'
      ) +
      nearLeg(
        'M73 66 C80 73 87 77 96 71 C99 68 104 71 101 76 C94 84 82 82 70 72 Z',
        'M94 72 C97 69 102 70 101 74 C100 77 96 80 92 79 Z',
        'M77 68 Q87 75 96 71 C99 68 104 71 101 76 C92 84 81 82 73 75'
      ) +
      '</g>',
    head: head,
    headAt: 'rotate(-18 60 66) translate(85 37)',
    drips: [[32, 100, 0.85], [56, 98, 0.8], [78, 92, 0.75], [44, 111, 0.75]]
  });
})(typeof window !== 'undefined' ? window : this);
