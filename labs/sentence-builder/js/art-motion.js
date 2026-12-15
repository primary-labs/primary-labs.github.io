/* Primary Labs · Sentence Builder: how something moves (or stays still).
   Aerodynamic speed lines and warm dust puffs for fast, a wake for a fast swimmer, the dashed
   takeoff arc for up, an aerial shadow under something in the air, and a calm resting shadow for
   still. Every scene uses the same marks so a child learns what they mean. */
(function (root) {
  'use strict';
  var ART = root.SN.ART;
  var P = ART.parts;
  var C = ART.colors;

  // Sleek varied-length aerodynamic streaks trailing behind, ending near (0, 0) on the right.
  P.speed = '<path d="M-28 0 H0 M-38 10 H-6 M-24 20 H-2" fill="none" stroke="#5B7699" stroke-width="2.4"/>';

  // Two soft warm dust puffs kicked up behind the feet.
  function puff(x, y, s) {
    return '<path d="M' + x + ' ' + y + ' a' + 5 * s + ' ' + 5 * s + ' 0 0 1 ' + 3 * s + ' ' + (-8 * s) +
      ' a' + 6 * s + ' ' + 6 * s + ' 0 0 1 ' + 11 * s + ' ' + (-1 * s) +
      ' a' + 5 * s + ' ' + 5 * s + ' 0 0 1 ' + 4 * s + ' ' + 9 * s + ' Z" fill="#EFE9DC" stroke-width="2"/>';
  }
  P.dust = puff(-18, 0, 1) + puff(-35, -2.5, 0.72);

  // V lines spreading behind a swimmer, from its tail at (0, 0).
  P.wake = '<path d="M0 -2 Q-12 -5 -26 -5 M0 3 Q-12 7 -26 9" fill="none" stroke="#FFFFFF" stroke-width="3"/>';

  // Soft shadow under something jumping or hopping in the air.
  P.shadow = '<ellipse cx="0" cy="0" rx="22" ry="3.5" fill="' + C.ink + '" stroke="none" opacity="0.22"/>';

  // Grounded resting shadow with calm flanking ground ticks for "still".
  P.still =
    '<ellipse cx="0" cy="0" rx="26" ry="4.4" fill="' + C.ink + '" stroke="none" opacity="0.24"/>' +
    '<path d="M-36 0 H-28 M28 0 H36" fill="none" stroke="#4A5672" stroke-width="2.2"/>';

  /* The path of a hop or jump: a dashed curve from a takeoff dot at (x0, y0), bending through
     (cx, cy), to (x1, y1). Drawn behind the animal. */
  ART.arc = function (x0, y0, cx, cy, x1, y1) {
    return '<circle cx="' + x0 + '" cy="' + y0 + '" r="2.6" fill="#4A5672" stroke="none"/>' +
      '<path d="M' + x0 + ' ' + y0 + ' Q' + cx + ' ' + cy + ' ' + x1 + ' ' + y1 +
      '" fill="none" stroke="#4A5672" stroke-width="2.5" stroke-dasharray="5 6"/>';
  };
})(typeof window !== 'undefined' ? window : this);
