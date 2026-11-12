(function () {
  'use strict';
  var SB = window.SB;
  var ui = SB.ui, Boxes = SB.Boxes, Sound = SB.Sound;

  var STEP_PAUSE = 900; // ms after the last counter's sound before the word is said again

  SB.Segment = function (r) {
    var word = '', step = 0;
    var my = 0;      // bumps on every start and stop, so a late move to the letters is dropped
    var kbd = false; // the child is using the keyboard

    function wordNow() { r.quiet(); return Sound.say(SB.wordClip(word)); }

    var tray = SB.SegmentTray(r.tray, useCounter, useTile);

    function useCounter(item, i) {
      if (r.locked() || step !== 1) return false;
      if (i < 0) i = Boxes.firstEmpty();
      if (i < 0 || Boxes.filled(i)) return false;
      var from = item.getBoundingClientRect();
      r.quiet();
      ui.fly(Boxes.putCounter(i), from);
      kbd = tray.take(item, i);
      Sound.sfx.snap();
      Boxes.setNext(Boxes.firstEmpty());
      if (Boxes.firstEmpty() >= 0) {
        r.after(120, function () { Boxes.sayOne(i); });
        return true;
      }
      // The last counter. The move to the letters uses its own timers, so a tap on a box while
      // it waits can't cancel it and leave the child stuck with three counters.
      var mine = my;
      setTimeout(function () {
        if (mine !== my) return;
        Boxes.sayOne(i).then(function (ok) {
          if (!ok) return;
          setTimeout(function () { if (mine === my) toLetters(); }, STEP_PAUSE);
        });
      }, 120);
      return true;
    }

    function toLetters() {
      var mine = my;
      Boxes.clearLit();
      wordNow().then(function () {
        if (mine !== my || step !== 1) return;
        step = 2;
        for (var i = 0; i < word.length; i++) Boxes.empty(i);
        Boxes.setNext(0);
        tray.letters(word);
        if (kbd) ui.focusOn(r.tray.querySelector('button'));
        r.prompt('letters');
        r.feedback('');
        r.after(300, function () { Sound.say('phrases/letters'); });
      });
    }

    function useTile(item, i) {
      if (r.locked() || step !== 2) return false;
      if (i < 0) i = Boxes.firstEmpty();
      if (i < 0 || Boxes.filled(i)) return false;
      var l = item.dataset.letter;
      r.quiet();
      if (l !== word[i]) { miss(item, i); return false; }
      var from = item.getBoundingClientRect();
      ui.fly(Boxes.putLetter(i, l), from);
      kbd = tray.take(item, i);
      Sound.sfx.snap();
      var next = Boxes.firstEmpty();
      Boxes.setNext(next);
      if (next < 0) { spelled(); return true; }
      r.feedback('');
      r.after(120, function () { Boxes.sayOne(i); });
      return true;
    }

    function miss(item, i) {
      ui.replay(item, 'shake');
      Sound.sfx.soft();
      r.feedback(SB.Phrases.get('again').say);
      r.after(250, function () {
        Sound.say(SB.soundClip(item.dataset.letter)).then(function (ok) {
          if (ok) r.after(500, function () { Boxes.sayOne(i); });
        });
      });
    }

    function spelled() {
      step = 3;
      Boxes.done();
      r.feedback('Yes! ' + word + '.', 'yay');
      r.finish(kbd);
      r.after(250, function () {
        Boxes.sayAll().then(function (ok) { if (ok) r.after(300, function () { Sound.say(SB.wordClip(word)); }); });
      });
    }

    function tapBox(i) {
      if (r.locked()) return;
      if (step === 1 && !Boxes.filled(i)) {
        var c = r.tray.querySelector('.counter');
        if (c) useCounter(c, i);
        return;
      }
      r.quiet();
      var mine = my;
      Boxes.sayOne(i).then(function (ok) {
        if (ok && mine === my && step === 1 && Boxes.firstEmpty() < 0) toLetters();
      });
    }

    function drop(item, x, y) {
      var i = Boxes.at(x, y);
      if (i < 0) return false;
      return item.classList.contains('counter') ? useCounter(item, i) : useTile(item, i);
    }
    SB.Drag.attach(r.tray, '.counter, .tile', {
      can: function () { return !r.locked() && (step === 1 || step === 2); },
      drop: drop
    });

    function start(w, n, opts) {
      word = w;
      step = 1;
      my++;
      Boxes.render(w, tapBox);
      Boxes.setNext(0);
      r.showPicture(w);
      r.setHear('Hear the word');
      r.prompt('boxes');
      tray.counters(word);
      Sound.preload(SB.tiles(w).map(SB.soundClip).concat([SB.wordClip(w), 'phrases/boxes', 'phrases/letters']));
      if (!opts.speak) return;
      r.after(300, function () {
        if (!opts.intro) return wordNow();
        Sound.say('phrases/boxes').then(function (ok) { if (ok) r.after(400, wordNow); });
      });
    }

    return {
      start: start,
      /* Drops a move to the letters still waiting, e.g. when the child switches to Blend. */
      stop: function () { my++; },
      hear: wordNow,
      directions: function () { return step === 1 ? 'boxes' : 'letters'; },
      card: wordNow
    };
  };
})();
