/* Primary Labs · Sentence Builder: the activity.
   One story at a time, one picture at a time. The child taps the word tile that tells about the
   picture. A right tile goes into its slot and is said; when it completes a sentence, the sentence
   is read. Then the next step comes in: a new slot opens, the tray shows its three tiles, and from
   What kind? on, the picture changes to show the new detail. A wrong tile fades where it is, says
   its word and sends the child back to the picture. Finished sentences stay in the story rows. */
(function () {
  'use strict';
  var SN = window.SN;
  var Sound = SN.Sound, Build = SN.Build, ui = SN.ui, ids = SN.Phrases.ids;
  var $ = function (id) { return document.getElementById(id); };
  var say = function (id) { return SN.Phrases.get(id).say; };

  /* New things appear where a child was just tapping, so taps wait a moment: a little over a
     second after a story opens or ends (as in Story Puzzles), and a shorter while after new tiles
     or the Next button come in, which already follows the sentence being read. */
  var SETTLE = 1200, REVEAL = 700;

  var S = {
    i: 0,             // story index
    b: null,          // the build of the open story (js/build.js)
    grow: SN.Grow.get(),
    done: {},         // story id → true once finished in this visit
    kept: {},         // story id → build of a story left before it was finished
    shown: '',        // the picture on screen, "k:level"
    pending: false,   // a tile was placed and is being read; the next step comes in after
    keys: false,      // that tile was picked from the keyboard
    lockUntil: 0,
    reveal: null      // shows the Next button or the end buttons once taps count again
  };

  function story() { return SN.STORIES[S.i]; }
  function sentence() { return S.b.story.sentences[S.b.k]; }
  function lock(ms) { S.lockUntil = Date.now() + ms; }
  function locked() { return Date.now() < S.lockUntil; }

  var frame = SN.Frame($('frame'), {
    filled: function () { hearBuilt(); },
    empty: function () { Sound.sfx.click(); hear(directions()); }
  });
  var tray = SN.Tray($('tray'), tapTile);
  var rows = SN.Rows($('rows'), readRow);
  var picker = SN.Picker(function (n) { Sound.sfx.click(); load(n, true); });

  /* Every new action stops what is lit and, if the next step was waiting for a reading to end,
     brings it in. */
  var speech = SN.Speech(function () {
    frame.light(false);
    rows.clearLit();
    $('storyTitle').classList.remove('is-lit');
    if (S.pending) advance(false);
  });
  var quiet = speech.quiet, after = speech.after, speak = speech.speak, saying = speech.saying, hear = speech.hear;

  function directions() {
    if (Build.storyDone(S.b)) return ids.done();
    if (Build.sentenceDone(S.b)) return ids.readIt();
    return ids.ask(Build.step(S.b).id);
  }

  /* The status line. extra is read by screen readers only. */
  function setFeedback(text, kind, extra) {
    var f = $('feedback');
    f.className = 'feedback' + (kind ? ' feedback--' + kind : '');
    f.textContent = text;
    if (extra) addUnseen(extra);
  }
  function addUnseen(text) { $('feedback').appendChild(ui.el('span', 'sr-only', ' ' + text)); }

  /* ---------- drawing ---------- */

  /* The big picture. A changed picture fades in unless the device asks for less motion. When it
     changed for a grow step, it keeps a yellow ring (look here: this changed) until the next right
     tile. Returns whether it changed. */
  function showScene(grow) {
    var pic = Build.picture(S.b), key = S.b.k + ':' + Build.level(S.b), scene = $('scene');
    var changed = !!S.shown && key !== S.shown;
    S.shown = key;
    scene.innerHTML = SN.pictureSvg(pic.id);
    scene.setAttribute('aria-label', pic.alt);
    scene.classList.toggle('is-new', changed && !!grow);
    if (changed) ui.replay(scene, 'is-changing');
    return changed;
  }

  /* The tray, the Next button or the end, whichever the build is at. */
  function showStep(fresh) {
    var b = S.b, sentenceDone = Build.sentenceDone(b);
    $('prompt').textContent = say(directions());
    $('tray').hidden = sentenceDone;
    $('nextRow').hidden = !sentenceDone || Build.storyDone(b);
    $('done').hidden = !Build.storyDone(b);
    if (!sentenceDone) tray.render(Build.tiles(b), Build.step(b).id, fresh);
  }

  function renderAll() {
    S.shown = '';
    showScene();
    frame.render(S.b);
    rows.render(S.b);
    showStep(false);
  }

  /* Moves the keyboard on when the last tile was picked from the keyboard and nothing else has
     taken the focus since. */
  function keysTo(target) {
    var at = document.activeElement;
    if (S.keys && target && (at === $('tray') || at === $('nextRow') || at === document.body || !at)) ui.focusOn(target);
  }

  /* ---------- play ---------- */

  function tapTile(word, btn) {
    if (locked() || S.pending) return;
    var r = Build.tap(S.b, word);
    if (r.result === 'right') place(r, word, btn);
    else if (r.result === 'wrong') miss(word, btn);
    else if (r.result === 'again') again(word);
  }

  function miss(word, btn) {
    quiet();
    Sound.sfx.oops();
    tray.markWrong(btn);
    ui.replay(btn, 'shake');
    setFeedback(say(ids.tryAgain()), 'oops');
    tray.focusNext(btn);
    var key = 'wrong:' + word;
    after(350, function () { speak(key, [ids.word(word), ids.tryAgain()]); });
  }

  /* A faded tile tapped again: a soft click and the same words, without the shake. */
  function again(word) {
    var key = 'wrong:' + word;
    if (saying(key)) return;
    Sound.sfx.click();
    quiet();
    setFeedback(say(ids.tryAgain()), 'oops');
    speak(key, [ids.word(word), ids.tryAgain()]);
  }

  /* A right tile flies to its slot and is said, then the sentence if it is complete. The next
     step comes in when that reading ends, or as soon as the child taps something else. */
  function place(r, word, btn) {
    var from = btn.getBoundingClientRect(), keys = ui.byKeys(btn), s = sentence();
    quiet();
    S.keys = keys;
    S.pending = true;
    $('scene').classList.remove('is-new');
    frame.render(S.b, { hold: true });
    tray.clear();
    if (keys) $('tray').focus({ preventScroll: true });
    ui.fly(frame.word(r.step), from);
    Sound.sfx.snap();
    setFeedback('', null, r.level ? SN.sentenceText(s, r.level) : word);
    var lines = [ids.word(word)];
    if (r.level) lines.push(ids.sentence(s, r.level));
    var mine = speech.seq();
    after(220, function () {
      speak('placed', lines, function (id, i) { frame.light(i === 1); })
        .then(function () { if (mine === speech.seq()) advance(true); });
    });
  }

  /* spoken: the reading ended on its own, so the next directions may be said. */
  function advance(spoken) {
    if (!S.pending) return;
    S.pending = false;
    frame.light(false);
    var b = S.b;
    if (Build.storyDone(b)) return finish(spoken);
    if (Build.sentenceDone(b)) return sentenceDone(spoken);
    var st = Build.step(b);
    lock(REVEAL);
    var grew = showScene(true);
    // The ring is only seen, so screen readers hear what the picture shows now.
    if (grew) addUnseen('Picture: ' + Build.picture(b).alt + '.');
    frame.render(b, { grown: grew ? st.id : null });
    showStep(true);
    keysTo(tray.first());
    if (spoken) after(grew ? 450 : 200, function () { hear(ids.ask(st.id)); });
  }

  /* The picture's sentence is done: it joins the story rows, and Next shows where the tray was
     once taps count again. */
  function sentenceDone(spoken) {
    lock(REVEAL);
    frame.render(S.b);
    rows.render(S.b);
    showStep(false);
    $('nextRow').classList.add('is-waiting');
    if (S.keys) $('nextRow').focus({ preventScroll: true });
    clearTimeout(S.reveal);
    S.reveal = setTimeout(function () {
      $('nextRow').classList.remove('is-waiting');
      keysTo($('nextBtn'));
    }, REVEAL);
    if (spoken) after(250, function () { hear(ids.readIt()); });
  }

  /* The story is done. "Next story" and "Do it again" show once taps count again, so a child
     still tapping can't skip the story or start it over. */
  function finish(spoken) {
    lock(SETTLE);
    S.done[story().id] = true;
    Sound.sfx.yay();
    frame.render(S.b);
    rows.render(S.b);
    showStep(false);
    setFeedback('', null, $('doneTitle').textContent + ' ' + say(ids.done()));
    $('done').classList.add('is-waiting');
    picker.render(S.i, S.done);
    // Keyboard users wait on the end panel, so focus isn't lost with the tray.
    var at = document.activeElement;
    if (!at || at === document.body || $('tray').contains(at)) $('done').focus({ preventScroll: true });
    clearTimeout(S.reveal);
    S.reveal = setTimeout(function () {
      $('done').classList.remove('is-waiting');
      if (document.activeElement === $('done')) ui.focusOn($('nextStoryBtn'));
    }, SETTLE);
    if (spoken) after(700, function () { hear(ids.done()); });
  }

  function nextPicture() {
    if (locked() || $('nextRow').classList.contains('is-waiting')) return;
    Sound.sfx.click();
    S.keys = ui.byKeys($('nextBtn'));
    quiet();
    Build.next(S.b);
    lock(REVEAL);
    showScene();
    frame.render(S.b);
    rows.render(S.b);
    showStep(true);
    ui.showTop($('builder'));
    // The Next button has gone, so a keyboard user goes on to the new tiles.
    if (S.keys) ui.focusOn(tray.first());
    after(450, function () { hear(ids.ask(Build.step(S.b).id)); });
  }

  /* ---------- hearing what is built ---------- */

  /* A placed word: the sentence so far once it is complete, or the first word on its own. */
  function hearBuilt() {
    var b = S.b, s = sentence(), level = Build.readable(b, b.k);
    var id = level ? ids.sentence(s, level) : ids.word(s.who.word);
    if (saying(id)) return;
    Sound.sfx.click();
    quiet();
    frame.light(!!level);
    speak(id, [id]).then(function (ok) { if (ok) frame.light(false); });
  }

  function readRow(k) {
    if (locked()) return;
    var id = ids.sentence(S.b.story.sentences[k], S.b.grow);
    if (saying(id)) return rows.light(k);
    quiet();
    rows.light(k);
    speak(id, [id]).then(function (ok) { if (ok) rows.clearLit(); });
  }

  /* "Let's tell the story of …", then each finished sentence, lit as it is read. */
  function readStory() {
    quiet();
    var b = S.b, title = $('storyTitle'), list = [ids.start(b.story)], ks = [];
    b.story.sentences.forEach(function (s, k) {
      if (rows.finished(b, k)) { list.push(ids.sentence(s, b.grow)); ks.push(k); }
    });
    var mine = speech.seq();
    speak('story', list, function (id, i) {
      title.classList.toggle('is-lit', i === 0);
      if (i) rows.light(ks[i - 1]);
    }).then(function () {
      if (mine !== speech.seq()) return; // something else has started
      title.classList.remove('is-lit');
      rows.clearLit();
    });
  }

  /* ---------- load a story ---------- */

  /* A story left before it's finished keeps what was built for the rest of the visit, so a stray
     tap on another story loses nothing. A finished story, or one with nothing built, starts fresh,
     with new tile orders and the teacher's current length. */
  function keep() {
    if (!S.b) return;
    if (Build.storyDone(S.b) || Build.untouched(S.b)) delete S.kept[S.b.story.id];
    else S.kept[S.b.story.id] = S.b;
  }

  function load(n, fromTap) {
    var at = document.activeElement && document.activeElement.closest ? document.activeElement : null;
    var fromDone = !!(at && at.closest('#done'));
    // Left while the last sentence was being read: the story is finished all the same.
    if (S.pending && Build.storyDone(S.b)) S.done[story().id] = true;
    S.pending = false;
    quiet();
    clearTimeout(S.reveal);
    if (fromTap) lock(SETTLE);
    keep();
    S.i = (n + SN.STORIES.length) % SN.STORIES.length;
    var s = story();
    S.b = S.kept[s.id] || Build.start(s, S.grow);
    $('storyTitle').textContent = s.title;
    $('done').classList.remove('is-waiting');
    $('nextRow').classList.remove('is-waiting');
    setFeedback('');
    picker.render(S.i, S.done);
    renderAll();
    if (window.history && history.replaceState) history.replaceState(null, '', '#' + s.id);
    Sound.preload(SN.Phrases.forBuild(S.b));
    if (fromDone) ui.focusOn(tray.first());
    if (fromTap) { ui.showTop($('builder')); readTitle(); }
  }

  /* A story opened by a tap says "Let's tell the story of …" with the title lit, then the first
     question, so the voice never starts with a bare title. */
  function readTitle() {
    var title = $('storyTitle');
    after(250, function () { // after the click
      var mine = speech.seq();
      title.classList.add('is-lit');
      speak('start', [ids.start(S.b.story), directions()], function (id, i) { if (i) title.classList.remove('is-lit'); })
        .then(function () { if (mine === speech.seq()) title.classList.remove('is-lit'); });
    });
  }

  SN.App = {
    load: load, nextPicture: nextPicture, readStory: readStory, story: function () { return S.b; },
    /* The teacher picked a new length. A story a student has started keeps its own, so no one loses
       work; the open story switches if nothing is built yet, and every other story starts at the new one. */
    setGrow: function (level) {
      S.grow = level;
      if (Build.untouched(S.b)) { S.b = null; load(S.i, false); }
    },
    hearDirections: function () { Sound.sfx.click(); hear(directions()); },
    again: function () { if (locked()) return; Sound.sfx.click(); load(S.i, true); },
    nextStory: function () { if (locked()) return; Sound.sfx.click(); load(S.i + 1, true); }
  };
})();
