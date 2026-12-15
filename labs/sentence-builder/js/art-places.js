/* Primary Labs · Sentence Builder: the backdrops, ground and places.
   Grass, indoor, water, pond, pond-side, log, rock, mud, tub, bed and sun. Backdrops span the
   160 × 120 picture; places are 120 × 120 boxes that a scene moves and scales. There is only one
   sun in the lab, in the picture where "in the sun" is the answer. */
(function (root) {
  'use strict';
  var ART = root.SN.ART;
  var P = ART.parts;
  var C = ART.colors;

  var GRASS = C.grass;
  var BLADE = C.grassDeep;
  var LEAF = '#2FB350';

  /* ---------------------------------------------------------------- backdrops, 160 × 120 */

  P.grass =
    '<path d="M-4 -4 H164 V106 H-4 Z" fill="' + C.sky + '" stroke="none"/>' +
    '<path d="M-4 92 Q42 82 88 89 Q128 95 164 86 V106 H-4 Z" fill="' + C.hill + '" stroke="none"/>' +
    '<path d="M-4 102 Q80 99 164 102 V124 H-4 Z" fill="' + GRASS + '"/>' +
    '<path d="M20 112 l-2 -4 M24 112 l1 -5 M86 115 l-2 -4 M90 115 l1 -5 M134 112 l-2 -4 M138 112 l1 -5" fill="none" stroke="' + BLADE + '" stroke-width="2.2"/>';

  P.indoor =
    '<path d="M-4 -4 H164 V98 H-4 Z" fill="' + C.indoorWall + '" stroke="none"/>' +
    '<path d="M-4 92 H164 V98 H-4 Z" fill="' + C.indoorTrim + '" stroke="none"/>' +
    '<path d="M-4 98 H164 V124 H-4 Z" fill="' + C.indoorFloor + '" stroke-width="2.4"/>';

  // A fuller 5-blade grass tuft, the same size in every scene, so big and little are easy to judge.
  P.tuft =
    '<path d="M-10 0 L-13 -9 L-6 -4 L-4 -14 L0 -6 L2 -17 L5 -6 L11 -12 L9 0 Z" fill="' + BLADE + '" stroke-width="2.2"/>';

  // Open water for a swimmer, before the pond is named. Soft sky and calm water shimmer.
  P.water =
    '<path d="M-4 -4 H164 V70 H-4 Z" fill="' + C.sky + '" stroke="none"/>' +
    '<path d="M-4 68 H164 V124 H-4 Z" fill="' + C.waterLight + '" stroke="' + C.waterDeep + '" stroke-width="2.4"/>' +
    '<path d="M16 77 H44 M104 108 H142" fill="none" stroke="#B6DCFF" stroke-width="2.4"/>';

  // A notched lily pad with a delicate vein: the swimmers' tuft.
  P.pad =
    '<path d="M0 0 A11 3.8 0 1 1 7 -3.2 L0 0 Z" fill="' + LEAF + '" stroke-width="2.2"/>' +
    '<path d="M-2 0 L-7 -1" fill="none" stroke="' + BLADE + '" stroke-width="1.6"/>';

  function cattail(x, y, h) {
    return '<path d="M' + x + ' ' + y + ' V' + (y - h) + '" fill="none" stroke-width="5.2"/>' +
      '<path d="M' + x + ' ' + y + ' V' + (y - h) + '" fill="none" stroke="' + BLADE + '" stroke-width="2"/>' +
      '<path d="M' + x + ' ' + (y - 2) + ' Q' + (x - 7) + ' ' + (y - 9) + ' ' + (x - 5) + ' ' + (y - 14) + '" fill="none" stroke="' + BLADE + '" stroke-width="2.2"/>' +
      '<rect x="' + (x - 3.2) + '" y="' + (y - h - 4) + '" width="6.4" height="14" rx="3.2" fill="' + C.mud + '" stroke-width="2.2"/>';
  }

  // A pond: sky, grassy far bank with cattails, water, and curved foreground banks.
  P.pond =
    '<path d="M-4 -4 H164 V58 H-4 Z" fill="' + C.sky + '" stroke="none"/>' +
    '<path d="M-4 54 Q40 47 82 51 Q122 55 164 49 V74 H-4 Z" fill="' + GRASS + '"/>' +
    '<path d="M-4 68 Q80 62 164 68 V124 H-4 Z" fill="' + C.waterLight + '"/>' +
    '<path d="M36 78 Q62 75 86 78" fill="none" stroke="#B6DCFF" stroke-width="2.4"/>' +
    cattail(12, 66, 20) + cattail(22, 68, 14) + cattail(146, 66, 18);

  P['pond-front'] =
    '<path d="M-4 84 Q15 86 21 100 Q25 114 19 124 H-4 Z" fill="' + GRASS + '"/>' +
    '<path d="M164 88 Q145 90 141 104 Q139 116 143 124 H164 Z" fill="' + GRASS + '"/>';

  // A curving pond shoreline entering from the right, for "to the pond".
  P['pond-side'] =
    cattail(148, 102, 22) + cattail(138, 103, 15) +
    '<path d="M108 108 Q122 99 164 99 V124 H116 Q104 116 108 108 Z" fill="' + C.waterLight + '"/>' +
    '<path d="M122 108 Q138 105 154 107" fill="none" stroke="#B6DCFF" stroke-width="2.2"/>';

  /* ---------------------------------------------------------------- places, 120 × 120 */

  P.log =
    '<ellipse cx="64" cy="87" rx="44" ry="4.5" fill="' + C.ink + '" stroke="none" opacity="0.18"/>' +
    '<path d="M78 46 Q82 32 92 28" fill="none" stroke="' + C.mudDark + '" stroke-width="2.6"/>' +
    '<ellipse cx="96" cy="26" rx="8" ry="4.5" fill="' + LEAF + '" stroke-width="2.2" transform="rotate(-25 96 26)"/>' +
    '<path d="M28 46 H96 Q106 46 106 66 Q106 86 96 86 H28 Z" fill="' + C.mudLight + '"/>' +
    '<path d="M46 56 H72 M60 76 H90 M82 60 H96" fill="none" stroke="' + C.mud + '" stroke-width="2.6"/>' +
    '<ellipse cx="28" cy="66" rx="13" ry="20" fill="#E8C08A"/>' +
    '<ellipse cx="28" cy="66" rx="7" ry="12" fill="none" stroke="' + C.mudLight + '" stroke-width="2.2"/>' +
    '<ellipse cx="28" cy="66" rx="2.5" ry="4" fill="' + C.mudLight + '" stroke="none"/>';

  P.rock =
    '<ellipse cx="60" cy="105" rx="52" ry="4.5" fill="' + C.ink + '" stroke="none" opacity="0.18"/>' +
    '<path d="M8 104 Q4 90 11 80 Q16 66 32 60 Q40 48 58 47 Q76 45 88 52 Q100 54 106 66 Q116 80 112 104 Z" fill="#9AA5B1"/>' +
    '<path d="M38 60 Q46 51 60 51 Q76 50 86 56 L66 63 Z" fill="#CBD2D9" stroke="none"/>' +
    '<path d="M13 82 Q18 68 32 63 L38 74 Z" fill="#CBD2D9" stroke="none"/>' +
    '<path d="M32 62 L38 74 L66 63 L87 55 M66 63 L72 76" fill="none" stroke="#4A5568" stroke-width="2.2"/>' +
    '<path d="M16 105 l-3 -5 M20 105 l1 -6 M98 105 l-2 -5 M102 105 l2 -6" fill="none" stroke="' + BLADE + '" stroke-width="2.2"/>';

  // Rich organic mud puddle with glossy swirls and grounded rim splats.
  P.mud =
    '<path d="M113 96 C114 98 113 101 108 102 C102 103 95 107 87 109 C78 111 68 110 59 110 C48 110 38 110 29 109 C20 108 15 103 11 100 C6 97 5 94 9 91 C14 88 22 86 28 84 C36 81 47 81 59 82 C71 82 82 82 91 84 C100 86 103 90 108 92 C111 93 113 95 113 96 Z" fill="' + C.mud + '"/>' +
    '<path d="M71 93 C71.7 93.8 71.2 94.9 69.2 95.5 C67.1 96.1 62 96.5 58.5 96.7 C55 97 51.7 96.9 48 97 C44.3 97.1 40 97.3 36.5 97.1 C33 96.8 28.4 96.2 26.8 95.5 C25.3 94.8 26.3 93.8 27 93 C27.7 92.3 29.5 91.7 31.1 91 C32.6 90.3 33.7 89.4 36.5 88.9 C39.3 88.4 44.3 87.9 48 88 C51.7 88.1 55.7 88.8 58.5 89.3 C61.3 89.8 62.9 90.4 64.9 91 C67 91.6 70.3 92.3 71 93 Z" fill="' + C.mudLight + '" stroke="none"/>' +
    '<path d="M78 94 Q86 92 94 95" fill="none" stroke="' + C.mudLight + '" stroke-width="2.6"/>' +
    '<ellipse cx="14" cy="105" rx="4.5" ry="2.2" fill="' + C.mud + '" stroke-width="1.8"/>' +
    '<ellipse cx="105" cy="104" rx="4" ry="2" fill="' + C.mud + '" stroke-width="1.8"/>';

  P['mud-front'] =
    '<path d="M10 99 Q60 110 112 98 Q112 104 96 106 Q60 114 22 106 Q8 104 10 99 Z" fill="' + C.mud + '"/>';

  // Porcelain-blue clawfoot tub with white rolled rim, water, golden feet and playful bubbles.
  P['tub-back'] =
    '<ellipse cx="60" cy="108" rx="44" ry="4.5" fill="' + C.ink + '" stroke="none" opacity="0.18"/>' +
    '<ellipse cx="60" cy="58" rx="50" ry="10" fill="#FFFFFF"/>' +
    '<ellipse cx="60" cy="58" rx="44" ry="6.5" fill="' + C.waterLight + '"/>';

  P['tub-front'] =
    '<path d="M30 100 L25 109 M90 100 L95 109" fill="none" stroke-width="8.5"/>' +
    '<path d="M30 100 L25 109 M90 100 L95 109" fill="none" stroke="#F2B705" stroke-width="4"/>' +
    '<path d="M10 58 L16 86 Q22 102 42 102 H78 Q98 102 104 86 L110 58 A50 10 0 0 1 10 58 Z" fill="#D6ECFA"/>' +
    '<path d="M10 58 A50 10 0 0 0 110 58" fill="none" stroke="#FFFFFF" stroke-width="5"/>' +
    '<path d="M10 58 A50 10 0 0 0 110 58" fill="none" stroke-width="2.4"/>' +
    '<path d="M21 89 Q28 97 44 97 H76 Q92 97 99 89" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.75"/>' +
    '<circle cx="17" cy="56" r="6" fill="#FFFFFF" stroke-width="2"/>' +
    '<circle cx="27" cy="51" r="4.8" fill="#E3F2FD" stroke-width="2"/>' +
    '<circle cx="103" cy="56" r="4.5" fill="#FFFFFF" stroke-width="2"/>';

  P.bed =
    '<ellipse cx="60" cy="108" rx="48" ry="4.5" fill="' + C.ink + '" stroke="none" opacity="0.18"/>' +
    '<path d="M18 94 V108 M102 94 V108" fill="none" stroke-width="8.5"/>' +
    '<path d="M18 94 V108 M102 94 V108" fill="none" stroke="' + C.mud + '" stroke-width="4"/>' +
    '<rect x="8" y="28" width="16" height="74" rx="6" fill="' + C.mudLight + '"/>' +
    '<rect x="18" y="80" width="86" height="14" rx="3" fill="#C98A4B"/>' +
    '<rect x="22" y="64" width="78" height="18" rx="4" fill="#FFFFFF"/>' +
    '<rect x="25" y="47" width="28" height="18" rx="8" fill="#FFFFFF"/>' +
    '<path d="M46 62 H100 V97 H52 Q46 97 46 91 Z" fill="' + C.water + '"/>' +
    '<path d="M46 62 H57 V97 H52 Q46 97 46 91 Z" fill="#BEE3F8"/>' +
    '<path d="M64 76 H92 M64 86 H88" fill="none" stroke="' + C.waterDeep + '" stroke-width="2.4"/>' +
    '<rect x="98" y="50" width="14" height="52" rx="5" fill="' + C.mudLight + '"/>';

  // The one sun in the lab, drawn only in hot-pig-1-where.
  P.sun =
    '<path d="M103.5 27.2 L114 31 L103.5 34.8 Z" fill="#F2B705" stroke-width="2.2"/>' +
    '<path d="M101.7 39.3 L106.4 49.4 L96.3 44.7 Z" fill="#F2B705" stroke-width="2.2"/>' +
    '<path d="M91.8 46.5 L88 57 L84.2 46.5 Z" fill="#F2B705" stroke-width="2.2"/>' +
    '<path d="M79.7 44.7 L69.6 49.4 L74.3 39.3 Z" fill="#F2B705" stroke-width="2.2"/>' +
    '<path d="M72.5 34.8 L62 31 L72.5 27.2 Z" fill="#F2B705" stroke-width="2.2"/>' +
    '<path d="M74.3 22.7 L69.6 12.6 L79.7 17.3 Z" fill="#F2B705" stroke-width="2.2"/>' +
    '<path d="M84.2 15.5 L88 5 L91.8 15.5 Z" fill="#F2B705" stroke-width="2.2"/>' +
    '<path d="M96.3 17.3 L106.4 12.6 L101.7 22.7 Z" fill="#F2B705" stroke-width="2.2"/>' +
    '<circle cx="88" cy="31" r="15" fill="#FFD43B"/>' +
    '<path d="M79 29 Q80 22 86 21" fill="none" stroke="#FFFFFF" stroke-width="3"/>';
})(typeof window !== 'undefined' ? window : this);
