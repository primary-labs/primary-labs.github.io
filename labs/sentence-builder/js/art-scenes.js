/* Primary Labs · Sentence Builder: one scene per picture, in a 160 × 120 picture.
   A sentence's four pictures share one composition, and each level adds its detail to the one
   before: base is the animal alone at a middle size; kind makes it big or little (next to the same
   grass tuft or lily pad every time) or wet or hot; how adds speed lines, the hop arc, a face,
   or the still shadow; where adds the place. Layers are [part, x, y, scale, 'flip'] (see js/art.js). */
(function (root) {
  'use strict';
  var ART = root.SN.ART;
  var arc = ART.arc;

  var FEET = 110;   // where the animals stand on the grass

  // An animal standing on the grass at x, or lifted above it.
  function on(part, x, s, lift) { return [part, x, ART.num(FEET - 108 * s - (lift || 0)), s]; }

  var GRASS = ['grass'];
  var INDOOR = ['indoor'];
  var WATER = ['water'];
  var POND = ['pond'];
  var TUFT = ['tuft', 148, 108];
  var TUFT_LITTLE = ['tuft', 124, 108];
  var PAD = ['pad', 146, 112];

  var S = {};

  /* ---------------------------------------------------------------- The Wet Dog */

  var dogRunBig = on('dog-run', 27, 1.05);
  S['wet-dog-1-base'] = [GRASS, on('dog-run', 34, 0.75)];
  S['wet-dog-1-kind'] = [GRASS, TUFT, dogRunBig];
  S['wet-dog-1-how'] = [GRASS, TUFT, ['speed', 30, 56], ['dust', 42, 108], dogRunBig];
  S['wet-dog-1-where'] = [GRASS, ['pond-side'], ['speed', 16, 62, 0.8], ['dust', 28, 108, 0.8], on('dog-run', 10, 0.86)];

  var dogSwimBig = ['dog-swim', 4, -15, 1.22];
  var dogSwimGlad = ['dog-swim:glad', 4, -15, 1.22];
  S['wet-dog-2-base'] = [WATER, ['dog-swim', 27, 24, 0.85]];
  S['wet-dog-2-kind'] = [WATER, dogSwimBig, PAD];
  S['wet-dog-2-how'] = [WATER, dogSwimGlad, PAD];
  S['wet-dog-2-where'] = [POND, ['dog-swim:glad', 10, -4, 1.12], ['pond-front']];

  S['wet-dog-3-base'] = [GRASS, on('dog-sit', 38, 0.75)];
  S['wet-dog-3-kind'] = [GRASS, TUFT, on('dog-sit:wet', 18, 1.1)];
  S['wet-dog-3-how'] = [GRASS, TUFT, on('dog-sit:wet:sad', 18, 1.1)];
  S['wet-dog-3-where'] = [INDOOR, ['tub-back', 14, -3.8, 1.1], ['dog-sit:wet:sad:nopuddle', 32, 8, 0.9], ['tub-front', 14, -3.8, 1.1]];

  var dogJumpBig = on('dog-jump:wet', 29, 0.85, 18);
  S['wet-dog-4-base'] = [GRASS, ['shadow', 80, 110], on('dog-jump', 35, 0.75, 22)];
  S['wet-dog-4-kind'] = [GRASS, TUFT, ['shadow', 80, 110], dogJumpBig];
  S['wet-dog-4-how'] = [GRASS, TUFT, ['shadow', 80, 110], arc(12, 108, 22, 78, 42, 68), dogJumpBig];
  S['wet-dog-4-where'] = [INDOOR, ['bed', 66, 26, 0.78, 'flip'], arc(12, 106, 36, 4, 106, 68), on('dog-jump:wet', 58, 0.7, 36)];

  /* ---------------------------------------------------------------- The Hot Pig */

  var pigSitBig = on('pig-sit', 10, 1.12);
  var pigSitSad = on('pig-sit:sad', 10, 1.12);
  S['hot-pig-1-base'] = [GRASS, on('pig-sit', 33, 0.75)];
  S['hot-pig-1-kind'] = [GRASS, TUFT, pigSitBig];
  S['hot-pig-1-how'] = [GRASS, TUFT, pigSitSad];
  S['hot-pig-1-where'] = [GRASS, ['sun', 43, 0], TUFT, on('pig-sit:sad', 2, 1.1)];

  var pigRunHot = on('pig-run:hot', 32, 1.05);
  S['hot-pig-2-base'] = [GRASS, on('pig-run', 34, 0.75)];
  S['hot-pig-2-kind'] = [GRASS, TUFT, pigRunHot];
  S['hot-pig-2-how'] = [GRASS, TUFT, ['speed', 30, 58], ['dust', 40, 108], pigRunHot];
  S['hot-pig-2-where'] = [GRASS, ['mud', 104, 57.2, 0.55], ['speed', 20, 64, 0.8], ['dust', 28, 108, 0.8], on('pig-run:hot', 18, 0.8)];

  S['hot-pig-3-base'] = [GRASS, on('pig-dig', 24.5, 0.75)];
  S['hot-pig-3-kind'] = [GRASS, ['tuft', 12, 108], on('pig-dig:hot', 12, 1)];
  S['hot-pig-3-how'] = [GRASS, ['tuft', 12, 108], on('pig-dig:hot:glad', 12, 1)];
  S['hot-pig-3-where'] = [GRASS, ['mud', 18, -4, 1.2], on('pig-dig:hot:glad', 12, 1)];

  var pigMuddy = on('pig-sit:muddy', 10, 1.12);
  S['hot-pig-4-base'] = [GRASS, on('pig-sit', 33, 0.75)];
  S['hot-pig-4-kind'] = [GRASS, TUFT, pigMuddy];
  S['hot-pig-4-how'] = [GRASS, TUFT, ['still', 77, 111, 1.85], pigMuddy];
  S['hot-pig-4-where'] = [GRASS, ['mud', 2, -16.8, 1.3], pigMuddy, ['mud-front', 2, -16.8, 1.3]];

  /* ---------------------------------------------------------------- The Little Frog */

  var frogLittle = on('frog-sit', 50, 0.5);
  S['little-frog-1-base'] = [GRASS, on('frog-sit', 30.8, 0.82)];
  S['little-frog-1-kind'] = [GRASS, TUFT_LITTLE, frogLittle];
  S['little-frog-1-how'] = [GRASS, TUFT_LITTLE, ['still', 80, 110, 1.05], frogLittle];
  S['little-frog-1-where'] = [GRASS, ['rock', 26, 18.4, 0.9], ['still', 80, 62, 0.9], ['frog-sit', 50, 8.5, 0.5]];

  var frogHopLittle = on('frog-hop', 51, 0.5, 22);
  S['little-frog-2-base'] = [GRASS, ['shadow', 80, 110], on('frog-hop', 35, 0.82, 22)];
  S['little-frog-2-kind'] = [GRASS, TUFT_LITTLE, ['shadow', 80, 110, 0.7], frogHopLittle];
  S['little-frog-2-how'] = [GRASS, TUFT_LITTLE, ['shadow', 80, 110, 0.7], arc(36, 108, 44, 92, 62, 80), frogHopLittle];
  S['little-frog-2-where'] = [GRASS, ['log', 72, 43, 0.8], arc(20, 108, 58, 12, 114, 74), ['frog-hop', 78, 16, 0.5]];

  var frogSwimLittle = ['frog-swim', 50, 49, 0.5];
  S['little-frog-3-base'] = [WATER, ['frog-swim', 33, 24.8, 0.82]];
  S['little-frog-3-kind'] = [WATER, frogSwimLittle, PAD];
  S['little-frog-3-how'] = [WATER, ['wake', 60, 91, 0.8], ['speed', 56, 74, 0.7], frogSwimLittle, PAD];
  S['little-frog-3-where'] = [POND, ['wake', 60, 91, 0.8], ['speed', 56, 74, 0.7], frogSwimLittle, ['pond-front']];

  S['little-frog-4-base'] = [GRASS, on('frog-sit', 30.8, 0.82)];
  S['little-frog-4-kind'] = [GRASS, TUFT_LITTLE, on('frog-sit:wet', 50, 0.5)];
  S['little-frog-4-how'] = [GRASS, TUFT_LITTLE, on('frog-sit:wet:glad', 50, 0.5)];
  S['little-frog-4-where'] = [GRASS, ['log', 20, 24], ['frog-sit:wet:glad:nopuddle', 50, 18, 0.5]];

  /* ---------------------------------------------------------------- Hen and Chick */

  var chickRunLittle = on('chick-run', 49, 0.52);
  S['hen-chick-1-base'] = [GRASS, on('chick-run', 27, 0.9)];
  S['hen-chick-1-kind'] = [GRASS, TUFT_LITTLE, chickRunLittle];
  S['hen-chick-1-how'] = [GRASS, TUFT_LITTLE, ['speed', 52, 80, 0.65], ['dust', 62, 109, 0.65], chickRunLittle];
  S['hen-chick-1-where'] = [GRASS, ['pond-side'], ['speed', 46, 80, 0.65], ['dust', 56, 109, 0.65], on('chick-run', 43, 0.52)];

  S['hen-chick-2-base'] = [GRASS, on('chick-sit', 31.4, 0.9)];
  S['hen-chick-2-kind'] = [GRASS, TUFT_LITTLE, on('chick-sit', 51, 0.52)];
  S['hen-chick-2-how'] = [GRASS, TUFT_LITTLE, on('chick-sit:sad', 51, 0.52)];
  S['hen-chick-2-where'] = [GRASS, ['log', 20, 24], ['chick-sit:sad', 51, 15.8, 0.52]];

  var henRunBig = on('hen-run', 20, 1.05);
  S['hen-chick-3-base'] = [GRASS, on('hen-run', 40, 0.7)];
  S['hen-chick-3-kind'] = [GRASS, TUFT, henRunBig];
  S['hen-chick-3-how'] = [GRASS, TUFT, ['speed', 24, 60], ['dust', 34, 108], henRunBig];
  S['hen-chick-3-where'] = [GRASS, ['log', 92, 58, 0.64], ['chick-sit', 102, 38, 0.46], ['speed', 20, 66, 0.7],
    ['dust', 28, 108, 0.7], on('hen-run', 12, 0.75)];

  var chickHopLittle = on('chick-hop', 50, 0.52, 22);
  S['hen-chick-4-base'] = [GRASS, ['shadow', 80, 110], on('chick-hop', 28, 0.9, 22)];
  S['hen-chick-4-kind'] = [GRASS, TUFT_LITTLE, ['shadow', 80, 110, 0.65], chickHopLittle];
  S['hen-chick-4-how'] = [GRASS, TUFT_LITTLE, ['shadow', 80, 110, 0.65], arc(34, 108, 44, 92, 62, 82), chickHopLittle];
  S['hen-chick-4-where'] = [GRASS, on('hen-sit', 56, 0.9), arc(12, 108, 42, -2, 88, 60), ['chick-hop', 64, 14, 0.5]];

  ART.scenes = S;
})(typeof window !== 'undefined' ? window : this);
