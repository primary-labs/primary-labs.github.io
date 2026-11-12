(function () {
  'use strict';
  var PL = window.PL;
  var Sound = PL.Sound;
  var ICONS = PL.UI.ICONS;
  var $ = PL.UI.$;
  var h = PL.UI.h;
  var icon = PL.UI.icon;
  var tileEl = PL.UI.tileEl;
  var lightEl = PL.UI.lightEl;
  var shuffle = PL.UI.shuffle;
  var restartAnim = PL.UI.restartAnim;
  var confetti = PL.UI.confetti;
  var tileSet = PL.Lesson.tileSet;
  PL.SpyActivity = function (isActive) {
    var ROUNDS = 9;
    var s = { questions: [], round: 0, score: 0, tries: 0, answered: false };

    /* Real 3-tile words with a picture, using only the class's tiles. Each round asks about one tile
       whose sound is in the word only once. Tiles past the basics come first, and each position gets
       a third of the rounds when there are enough words. */
    function makeQuestions() {
      var set = tileSet().tiles;
      var focus = set.filter(function (t) { var x = PL.tile(t); return x.group !== 'short' && x.group !== 'consonant'; });
      var byPos = [[], [], []];
      PL.wordsFor(set, false).real.forEach(function (w) {
        var tiles = PL.split(w);
        if (tiles.length !== 3) return;
        var kind = PL.pictureInfo(w).kind;
        if (kind !== 'art' && kind !== 'emoji') return;
        tiles.forEach(function (t, i) {
          if (PL.soundOnce(tiles, i)) byPos[i].push({ word: w, tiles: tiles, at: i, letter: t, focus: focus.indexOf(t) !== -1 });
        });
      });
      var picks = [], left = [], used = {};
      byPos.forEach(function (list) {
        var f = shuffle(list.filter(function (x) { return x.focus; }));
        var rest = shuffle(list.filter(function (x) { return !x.focus; }));
        // Each word once when there are enough words
        var mine = f.concat(rest).filter(function (x) { return !used[x.word]; }).slice(0, ROUNDS / 3);
        mine.forEach(function (x) { used[x.word] = true; });
        picks = picks.concat(mine);
        left = left.concat(f.concat(rest).filter(function (x) { return mine.indexOf(x) === -1; }));
      });
      // Too few for a third at each position: use more of the class's words, then ask some again.
      picks = picks.concat(shuffle(left).slice(0, ROUNDS - picks.length));
      var some = picks.slice();
      while (some.length && picks.length < ROUNDS) picks.push(some[picks.length % some.length]);
      // Avoid the same word twice in a row
      var q = shuffle(picks);
      for (var k = 1; k < q.length; k++) {
        if (q[k].word === q[k - 1].word) {
          var swap = (k + 1) % q.length;
          var tmp = q[k]; q[k] = q[swap]; q[swap] = tmp;
        }
      }
      return q;
    }

    var answerTimer = 0;
    var revision = 0;
    function leave() { clearTimeout(answerTimer); revision++; }

    function q() { return s.questions[s.round]; }

    function renderStars() {
      var el = $('spyStars');
      el.innerHTML = '';
      el.setAttribute('aria-label', 'Score: ' + s.score + ' of ' + ROUNDS);
      for (var i = 0; i < ROUNDS; i++) {
        el.appendChild(h('span', { class: 'star' + (i < s.score ? ' is-on' : ''), html: ICONS.star, 'aria-hidden': 'true' }));
      }
    }

    function renderQuestion() {
      var cur = q();
      $('spyPicture').innerHTML = PL.picture(cur.word);
      $('spyPicture').setAttribute('aria-label', 'Picture. Hear the word.');
      var p = $('spyPrompt');
      p.innerHTML = '';
      p.appendChild(document.createTextNode('Where do you hear '));
      p.appendChild(tileEl(cur.letter, 'tile--md tile--inline'));
      p.appendChild(document.createTextNode('?'));
      p.appendChild(h('span', { class: 'sr-only' }, (cur.letter.length > 1 ? ' The tile ' : ' The letter ') + cur.letter.replace('_', ' ') + '.'));
      $('spySound').hidden = !Sound.hasLetterSound(cur.letter);

      var boxes = $('spyBoxes');
      boxes.innerHTML = '';
      PL.POSITIONS.forEach(function (pos, i) {
        var b = h('button', { type: 'button', class: 'box', 'data-i': i, 'aria-label': pos.key },
          h('span', { class: 'box-face' }, s.answered ? tileEl(cur.tiles[i], i === cur.at ? 'is-target' : 'is-dim') : null),
          h('span', { class: 'slot-label' }, lightEl(i), pos.key));
        b.disabled = s.answered;
        b.addEventListener('click', function () { answer(i, b); });
        boxes.appendChild(b);
      });
      $('spyNext').hidden = !s.answered;
      $('spyFeedback').textContent = '';
      $('spyFeedback').className = 'feedback';
    }

    function answer(i, btn) {
      if (s.answered) return;
      var cur = q();
      if (i === cur.at) {
        s.answered = true;
        s.score++;
        Sound.chime('yay');
        renderStars();
        renderQuestion();
        var box = document.querySelector('#spyBoxes .box[data-i="' + i + '"]');
        if (box) { box.classList.add('is-right'); restartAnim(box, 'is-pop'); }
        $('spyFeedback').textContent = 'Yes! ' + PL.tileText(cur.letter) + ' is at the ' + PL.POSITIONS[i].key + ' of ' + cur.word + '.';
        $('spyFeedback').className = 'feedback feedback--yay';
        var mine = revision;
        answerTimer = setTimeout(function () {
          if (isActive() && mine === revision && q() === cur) Sound.word(cur.word);
        }, 400);
        $('spyNext').hidden = false;
        $('spyNext').textContent = '';
        $('spyNext').appendChild(document.createTextNode(s.round === ROUNDS - 1 ? 'Finish ' : 'Next '));
        $('spyNext').appendChild(icon('next'));
        $('spyNext').focus({ preventScroll: true });
      } else {
        s.tries++;
        Sound.chime('oops');
        restartAnim(btn, 'is-shake');
        $('spyFeedback').textContent = 'Not at the ' + PL.POSITIONS[i].key + '. Listen again!';
        $('spyFeedback').className = 'feedback feedback--oops';
        Sound.word(cur.word);
        if (s.tries >= 2) {
          var right = document.querySelector('#spyBoxes .box[data-i="' + cur.at + '"]');
          if (right) restartAnim(right, 'is-hint');
        }
      }
    }

    function next(e) {
      leave();
      if (s.round >= ROUNDS - 1) return finish(e && e.detail === 0);
      s.round++;
      s.tries = 0;
      s.answered = false;
      renderQuestion();
      Sound.word(q().word);
      if (e && e.detail === 0) $('spyBoxes').querySelector('button').focus({ preventScroll: true });
    }

    function finish(keyboard) {
      $('spyDoneTitle').textContent = 'You spied ' + ROUNDS + ' sounds!';
      $('spyDone').hidden = false;
      Sound.chime('done');
      confetti($('spyConfetti'));
      if (keyboard) $('spyAgain').focus({ preventScroll: true });
    }

    function reset(userAction, keyboard) {
      leave();
      s.questions = makeQuestions();
      Sound.preloadWords(s.questions.map(function (x) { return x.word; }));
      s.round = 0; s.score = 0; s.tries = 0; s.answered = false;
      $('spyDone').hidden = true;
      $('spyEmpty').hidden = !!s.questions.length;
      $('spyStage').hidden = !s.questions.length;
      if (!s.questions.length) return;
      renderStars();
      renderQuestion();
      if (userAction) Sound.word(q().word);
      if (keyboard) $('spyBoxes').querySelector('button').focus({ preventScroll: true });
    }

    function wire() {
      $('spyListen').addEventListener('click', function () { Sound.word(q().word); });
      $('spyPicture').addEventListener('click', function () { Sound.word(q().word); });
      $('spySound').addEventListener('click', function () { Sound.letterSound(q().letter); });
      $('spyNext').addEventListener('click', next);
      $('spyAgain').addEventListener('click', function (e) { reset(true, e.detail === 0); });
    }

    return {
      wire: wire,
      onShow: function () { if (!s.questions.length) reset(false); else renderQuestion(); },
      onLeave: leave,
      reset: function () { leave(); s.questions = []; }
    };
  };
})();
