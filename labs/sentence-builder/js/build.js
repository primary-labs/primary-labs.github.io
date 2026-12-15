/* Primary Labs · Sentence Builder: building a story's sentences, one tile at a time.
   A story is built picture by picture. Each sentence starts with who and does what, then grows one
   step at a time up to the level the teacher picked. Each step's three tiles are shuffled once,
   when the story starts, so nothing in the tray moves around after a wrong tap.
   No page code here: the tests run this file in Node. */
(function (root) {
  'use strict';
  var SN = (root.SN = root.SN || {});

  /* Where each step's word sits in the sentence: The (kind) (who) (does) (how) (where). */
  SN.WORD_ORDER = ['kind', 'who', 'does', 'how', 'where'];

  /* The steps a sentence is built with when it grows as far as `grow` (a level id). */
  function stepsTo(grow) {
    var last = SN.LEVELS.indexOf(grow);
    return SN.STEPS.filter(function (st) { return SN.LEVELS.indexOf(st.level) <= last; });
  }

  function shuffle(list, rand) {
    var a = list.slice();
    for (var n = a.length - 1; n > 0; n--) {
      var j = Math.floor(rand() * (n + 1));
      var t = a[n]; a[n] = a[j]; a[j] = t;
    }
    return a;
  }

  /* A new build of `story`. k is the sentence (picture) being built, n the step within it; n equal
     to the number of steps means that sentence is finished. */
  function start(story, grow, rand) {
    rand = rand || Math.random;
    var steps = stepsTo(grow);
    return {
      story: story, grow: grow, steps: steps, k: 0, n: 0,
      trays: story.sentences.map(function (s) {
        var t = {};
        steps.forEach(function (st) { t[st.id] = shuffle([s[st.id].word].concat(s[st.id].others), rand); });
        return t;
      }),
      wrong: story.sentences.map(function () { return {}; }) // wrong[k][word] = true once tapped
    };
  }

  function sentence(b) { return b.story.sentences[b.k]; }
  function step(b) { return b.steps[b.n] || null; }
  function sentenceDone(b) { return b.n === b.steps.length; }
  function storyDone(b) { return sentenceDone(b) && b.k === b.story.sentences.length - 1; }
  /* Nothing placed yet, so the story can start over at a new length without losing anything. */
  function untouched(b) { return b.k === 0 && b.n === 0; }

  /* The picture level on screen: the current step's, or the last one's once the sentence is done. */
  function level(b) { return (step(b) || b.steps[b.steps.length - 1]).level; }
  function picture(b) { return sentence(b).pics[level(b)]; }

  /* The current step's tiles in tray order: [{ word, wrong }]. Empty once the sentence is done. */
  function tiles(b) {
    var st = step(b);
    if (!st) return [];
    return b.trays[b.k][st.id].map(function (w) { return { word: w, wrong: !!b.wrong[b.k][w] }; });
  }

  /* The words placed in sentence k so far: { stepId: word }. */
  function placed(b, k) {
    var out = {}, s = b.story.sentences[k];
    var upTo = k < b.k ? b.steps.length : k === b.k ? b.n : 0;
    for (var i = 0; i < upTo; i++) out[b.steps[i].id] = s[b.steps[i].id].word;
    return out;
  }

  /* The last level whose sentence is complete in sentence k, or null (only "who" placed). */
  function readable(b, k) {
    var upTo = k < b.k ? b.steps.length : k === b.k ? b.n : 0;
    var done = null;
    for (var i = 0; i < upTo; i++) {
      var nextStep = b.steps[i + 1];
      if (!nextStep || nextStep.level !== b.steps[i].level) done = b.steps[i].level;
    }
    return done;
  }

  /* A tap on a tile. result is 'right', 'wrong' (first time), 'again' (a tile already found wrong)
     or 'none' (not a tile of this step). A right tile also says which level's sentence it
     completed (or null), and whether it finished the sentence and the story. */
  function tap(b, word) {
    var st = step(b);
    if (!st || b.trays[b.k][st.id].indexOf(word) === -1) return { result: 'none' };
    if (b.wrong[b.k][word]) return { result: 'again', step: st.id };
    if (word !== sentence(b)[st.id].word) {
      b.wrong[b.k][word] = true;
      return { result: 'wrong', step: st.id };
    }
    b.n++;
    var after = step(b);
    return {
      result: 'right', step: st.id,
      level: !after || after.level !== st.level ? st.level : null,
      sentence: sentenceDone(b), story: storyDone(b)
    };
  }

  /* On to the next picture once a sentence is done. Returns false at the end of the story. */
  function next(b) {
    if (!sentenceDone(b) || storyDone(b)) return false;
    b.k++;
    b.n = 0;
    return true;
  }

  SN.Build = {
    stepsTo: stepsTo, start: start, step: step, level: level, picture: picture, tiles: tiles,
    placed: placed, readable: readable, tap: tap, next: next,
    sentenceDone: sentenceDone, storyDone: storyDone, untouched: untouched
  };
})(typeof window !== 'undefined' ? window : this);
