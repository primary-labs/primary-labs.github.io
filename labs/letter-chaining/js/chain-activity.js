(function () {
  'use strict';
  var PL = window.PL;
  var Sound = PL.Sound;
  var $ = PL.UI.$;
  var reduceMotion = PL.UI.reduceMotion;
  var restartAnim = PL.UI.restartAnim;
  var confetti = PL.UI.confetti;
  var storeGet = PL.UI.storeGet;
  var storeSet = PL.UI.storeSet;
  var positionName = PL.UI.positionName;
  var customChains = PL.Lesson.customChains;
  var allChains = PL.Lesson.allChains;
  var tilesOf = PL.Lesson.tilesOf;
  var findChain = PL.Lesson.findChain;
  var LAST_CHAIN_KEY = 'pl-last-chain';

  PL.ChainActivity = function (isActive) {
    var s = {
      chain: null,
      step: 0,           // index of the word being built
      tiles: [],
      selected: -1,
      solved: false,
      busy: false,       // ignore taps during check animations
      tries: 0,
      hintLevel: 0,
      done: []           // finished words
    };
    var revertTimer = 0;
    var revision = 0;
    var timers = [];

    function leave() {
      revision++;
      timers.forEach(clearTimeout);
      timers = [];
      s.busy = false;
      s.blendId = 0;
    }

    function later(fn, ms) {
      var mine = revision;
      var timer = setTimeout(function () {
        timers = timers.filter(function (id) { return id !== timer; });
        if (mine === revision && isActive()) fn();
      }, ms);
      timers.push(timer);
      return timer;
    }

    function target() { return s.chain.words[s.step]; }
    function prev() { return s.step > 0 ? s.chain.words[s.step - 1] : null; }
    function tgt() { return tilesOf(target(), s.chain); }
    function was() { return s.step > 0 ? tilesOf(prev(), s.chain) : null; }
    function isSplit(id) { return /^[aeiou]_e$/.test(id || ''); }
    function mode() { return s.step === 0 ? 'build' : 'change'; }

    function setFeedback(msg, tone) {
      var f = $('chainFeedback');
      f.textContent = msg || '';
      f.className = 'feedback' + (tone ? ' feedback--' + tone : '');
    }

    var view = PL.ChainView(s, { target: target, prev: prev, tgt: tgt, was: was, mode: mode, isSplit: isSplit, onSlot: onSlot, onLetter: onLetter, start: start });
    var render = view.render;
    var renderPicker = view.renderPicker;
    var renderBoard = view.renderBoard;
    var renderBank = view.renderBank;
    var renderTools = view.renderTools;
    var bankTiles = view.bankTiles;

    function start(chain, userAction) {
      leave();
      Sound.stop();
      Sound.preloadWords(chain.words);
      s.chain = chain;
      s.step = 0;
      s.tiles = tgt().map(function () { return ''; });
      s.selected = 0;
      s.solved = false;
      s.busy = false;
      s.blendId = 0;
      s.tries = 0;
      s.hintLevel = 0;
      s.done = [];
      $('celebrate').hidden = true;
      storeSet(LAST_CHAIN_KEY, chain.id);
      setFeedback('');
      render();
      if (userAction) later(function () { Sound.word(target()); }, 250);
    }

    function nextStep() {
      if (s.step >= s.chain.words.length - 1) return;
      leave();
      s.step++;
      s.tiles = was().slice();
      s.selected = -1;
      s.solved = false;
      s.busy = false;   // a blend still winding down must not swallow taps
      s.blendId = 0;
      $('board').classList.remove('is-blending');
      s.tries = 0;
      s.hintLevel = 0;
      setFeedback('');
      render();
      Sound.word(target());
      var first = document.querySelector('#board .slot');
      if (first) first.focus();
    }

    function onSlot(i) {
      if (s.solved || s.busy) return;
      if (mode() === 'build' && s.tiles[i]) {
        s.tiles[i] = '';
        s.selected = i;
      } else {
        s.selected = s.selected === i && mode() === 'change' ? -1 : i;
      }
      if (s.selected === i && s.tiles[i]) Sound.letterSound(s.tiles[i]);
      setFeedback(s.selected === -1 ? '' : mode() === 'change' ? 'Now tap the new letter for the ' + positionName(i, s.tiles.length) + ' sound.' : '');
      renderBoard();
      renderBank();
      renderTools();
      focusSlot(i);
    }

    function focusSlot(i) {
      var el = document.querySelector('#board .slot[data-i="' + i + '"]');
      if (el) el.focus();
    }

    /* True when placing `ch` at `idx` would spell a word we never show kids. */
    function wouldBlock(idx, ch) {
      var t = s.tiles.slice();
      t[idx] = ch;
      return t.every(Boolean) && PL.isBlocked(t);
    }

    function refuse(idx) {
      Sound.chime('oops');
      setFeedback('Try a different letter.', 'oops');
      var el = document.querySelector('#board .slot[data-i="' + idx + '"]');
      if (el) restartAnim(el, 'is-shake');
    }

    function onLetter(ch) {
      if (s.solved || s.busy) return;
      if (mode() === 'build') {
        var idx = s.selected >= 0 ? s.selected : s.tiles.indexOf('');
        if (idx === -1) { setFeedback('Tap a tile to change it.', 'info'); return; }
        if (wouldBlock(idx, ch)) return refuse(idx);
        s.tiles[idx] = ch;
        s.selected = s.tiles.indexOf('');
        // The last tile skips its sound: the chime and the blend that follow would play over it
        if (!s.tiles.every(Boolean)) Sound.letterSound(ch);
        renderBoard();
        renderBank();
        renderTools();
        popSlot(idx);
        if (s.tiles.every(Boolean)) check(idx);
        return;
      }
      if (s.selected === -1) {
        setFeedback('First tap the sound that changes: ' + (s.tiles.length === 2 ? 'beginning or end.' : 'beginning, middle, or end.'), 'info');
        restartAnim($('board'), 'is-nudge');
        return;
      }
      var at = s.selected;
      if (wouldBlock(at, ch)) return refuse(at);
      if (s.tiles[at] === ch) {
        setFeedback('That letter is already there. Listen again. Which sound is new?', 'info');
        Sound.word(target());
        return;
      }
      s.tiles[at] = ch;
      s.selected = -1;
      renderBoard();
      renderBank();
      renderTools();
      popSlot(at);
      check(at);
    }

    function popSlot(i) {
      var el = document.querySelector('#board .slot[data-i="' + i + '"]');
      if (el) restartAnim(el, 'is-pop');
    }

    function check(changedAt) {
      var word = PL.spell(s.tiles);
      var t = tgt();
      if (s.tiles.join(' ') === t.join(' ')) return success();
      if (PL.phones(s.tiles).join(' ') === PL.phones(t).join(' ')) return otherSpelling();

      s.tries++;
      Sound.chime('oops');
      var wrong = [];
      for (var i = 0; i < t.length; i++) if (s.tiles[i] !== t[i]) wrong.push(i);

      if (mode() === 'build') {
        setFeedback('Almost! Listen again and check each sound.', 'oops');
        wrong.forEach(function (i) {
          var el = document.querySelector('#board .slot[data-i="' + i + '"]');
          if (el) restartAnim(el, 'is-shake');
        });
        s.busy = true;
        revertTimer = later(function () {
          wrong.forEach(function (i) { s.tiles[i] = ''; });
          s.selected = wrong[0];
          s.busy = false;
          renderBoard(); renderBank(); renderTools();
          if (s.tries >= 2) showHint();
          Sound.word(target());
        }, 1300);
        return;
      }

      var targetAt = PL.changedIndex(was(), t);
      var msg;
      if (changedAt !== targetAt) {
        msg = 'That makes "' + word + '". You changed the ' + positionName(changedAt, t.length) +
          ' sound. Listen again. Which sound is different?';
      } else {
        msg = 'Yes, the ' + positionName(changedAt, t.length) + ' sound changes! Listen again for the new sound.';
      }
      setFeedback(msg, 'oops');
      var el = document.querySelector('#board .slot[data-i="' + changedAt + '"]');
      if (el) restartAnim(el, 'is-shake');
      s.busy = true;
      revertTimer = later(function () {
        s.tiles = was().slice();
        s.selected = changedAt === targetAt ? targetAt : -1;
        s.busy = false;
        renderBoard(); renderBank(); renderTools();
        if (s.tries >= 2) showHint();
        Sound.word(target());
      }, 1500);
    }

    /* The right sound with another spelling (ee for ea, k for c). The child heard it right, so this
       isn't a wrong try: show which tile this word uses and let them swap it in. */
    function otherSpelling() {
      var t = tgt();
      var at = s.tiles.findIndex(function (x, i) { return x !== t[i]; });
      setFeedback('Right sound! "' + target() + '" spells it ' + PL.tileText(t[at]).replace('_', '…') + '. Tap the glowing tile.', 'info');
      s.busy = true;
      revertTimer = later(function () {
        s.tiles[at] = mode() === 'build' ? '' : was()[at];
        s.selected = at;
        s.busy = false;
        renderBoard(); renderBank(); renderTools();
        glowLetter(t[at]);
      }, 1200);
    }

    function success() {
      s.solved = true;
      s.selected = -1;
      s.done.push(target());
      Sound.chime('yay');
      setFeedback('');
      render();
      var board = $('board');
      restartAnim(board, 'is-win');
      var last = s.step === s.chain.words.length - 1;
      var chainAt = s.chain, stepAt = s.step;
      var mine = revision;
      function stillHere() { return isActive() && mine === revision && s.chain === chainAt && s.step === stepAt && s.solved; }
      later(function () {
        if (!stillHere()) return;
        blend(tgt(), true).then(function () {
          if (!stillHere()) return;
          if (last) celebrate();
          else $('nextBtn').focus({ preventScroll: true });
        });
      }, 450);
    }

    function celebrate() {
      Sound.chime('done');
      $('celebrateTitle').textContent = 'You made a chain of ' + s.chain.words.length + ' words!';
      $('celebrate').hidden = false;
      confetti($('confetti'));
      var list = allChains();
      var idx = list.indexOf(list.filter(function (c) { return c.id === s.chain.id; })[0]);
      $('nextChainBtn').hidden = idx === -1 || idx >= list.length - 1;
      $('readChainBtn').focus({ preventScroll: true });
    }

    /* Light each sound in order (kids say it), then sweep while kids say the word fast. */
    function blend(tiles, knownWord) {
      var mine = revision;
      var my = Sound.begin();
      var slots = Array.prototype.slice.call(document.querySelectorAll('#board .slot'));
      var board = $('board');
      var word = PL.spell(tiles);
      var real = knownWord || PL.isRealWord(word) ||
        customChains().some(function (c) { return c.words.indexOf(word) !== -1; });
      s.blendId = my;
      s.busy = true;
      $('blendBtn').disabled = true;
      board.classList.add('is-blending');
      setFeedback('Say each sound as it lights up…', 'info');
      var i = 0;
      function nextSound() {
        if (!isActive() || mine !== revision || !Sound.alive(my)) return Promise.resolve(false);
        if (i >= slots.length) return Promise.resolve(true);
        var el = slots[i];
        var ch = tiles[i];
        slots.forEach(function (x) { x.classList.remove('is-lit'); });
        el.classList.add('is-lit');
        litTail(isSplit(ch));
        i++;
        return Sound.letterSound(ch, my).then(function (played) {
          return Sound.wait(played ? 220 : 650, my);
        }).then(nextSound);
      }
      return nextSound().then(function (ok) {
        if (!isActive() || mine !== revision) return;
        slots.forEach(function (x) { x.classList.remove('is-lit'); });
        litTail(false);
        if (!ok) return finish();
        setFeedback(real ? 'Now say it fast!' : 'Now say it fast! (Is it a real word?)', 'info');
        restartAnim(board, 'is-sweep');
        slots.forEach(function (x) { x.classList.add('is-lit'); });
        litTail(tiles.some(isSplit));
        // Kids say the word themselves, so the page stays quiet and gives them a moment.
        return Sound.wait((reduceMotion() ? 200 : 700) + 1500, my).then(finish);
      });

      function finish() {
        if (!isActive() || mine !== revision) return;
        slots.forEach(function (x) { x.classList.remove('is-lit'); });
        litTail(false);
        if (s.blendId !== my) return; // the lesson already moved on
        s.blendId = 0;
        s.busy = false;
        board.classList.remove('is-blending');
        if (s.solved) setFeedback('');
        else if ($('chainFeedback').textContent.indexOf('fast') !== -1 || $('chainFeedback').textContent.indexOf('lights up') !== -1) setFeedback('');
        renderTools();
      }
    }

    /* The quiet e lights with its vowel. */
    function litTail(on) {
      var e = document.querySelector('#board .slot-tail');
      if (e) e.classList.toggle('is-lit', !!on);
    }

    function showHint() {
      if (s.solved) return;
      var t = tgt();
      if (mode() === 'build') {
        var at = s.tiles.findIndex(function (ch, i) { return ch !== t[i]; });
        if (at === -1) return;
        s.selected = at;
        renderBoard(); renderBank();
        glowLetter(t[at]);
        setFeedback('Hint: listen for the ' + positionName(at, t.length) + ' sound. The glowing letter makes it.', 'info');
        Sound.word(target());
        return;
      }
      var pos = PL.changedIndex(was(), t);
      s.hintLevel++;
      s.selected = pos;
      renderBoard(); renderBank();
      var slot = document.querySelector('#board .slot[data-i="' + pos + '"]');
      if (slot) restartAnim(slot, 'is-hint');
      if (s.hintLevel >= 2) {
        glowLetter(t[pos]);
        setFeedback('Hint: the ' + positionName(pos, t.length) + ' sound changes. Try the glowing letter.', 'info');
      } else {
        setFeedback('Hint: listen to the ' + positionName(pos, t.length) + ' sound. That is the one that changes.', 'info');
      }
      Sound.word(target());
    }

    function glowLetter(ch) {
      var b = document.querySelector('#bank .bank-tile[data-letter="' + ch + '"]');
      if (b) b.classList.add('is-glow');
    }

    function readWholeChain() {
      var my = Sound.begin();
      var cards = document.querySelectorAll('#strip .strip-card');
      var i = 0;
      function step() {
        cards.forEach(function (c) { c.classList.remove('is-reading'); });
        if (!Sound.alive(my) || i >= s.chain.words.length) return;
        var card = document.querySelector('#strip .strip-card[data-i="' + i + '"]');
        if (card) {
          card.classList.add('is-reading');
          if (card.scrollIntoView && !reduceMotion()) card.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        }
        var w = s.chain.words[i++];
        Sound.word(w, my).then(function () { return Sound.wait(350, my); }).then(function (alive) { if (alive) step(); else cards.forEach(function (c) { c.classList.remove('is-reading'); }); });
      }
      step();
    }

    function onKey(e) {
      if (!isActive() || !s.chain) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var k = e.key.toLowerCase();
      if (k.length === 1 && bankTiles().indexOf(k) !== -1) {
        e.preventDefault();
        onLetter(k);
      } else if ((k === 'arrowleft' || k === 'arrowright') && !s.solved && document.activeElement && document.activeElement.classList.contains('slot')) {
        e.preventDefault();
        var cur = Number(document.activeElement.getAttribute('data-i'));
        var to = Math.max(0, Math.min(s.tiles.length - 1, cur + (k === 'arrowleft' ? -1 : 1)));
        focusSlot(to);
      }
    }

    function wire() {
      $('listenBtn').addEventListener('click', function () { Sound.word(target()); });
      $('blendBtn').addEventListener('click', function () {
        if (s.tiles.every(Boolean)) blend(s.tiles.slice(), false);
      });
      $('hintBtn').addEventListener('click', showHint);
      $('nextBtn').addEventListener('click', nextStep);
      $('sentenceBtn').addEventListener('click', function () {
        Sound.sentence(target());
      });
      $('readChainBtn').addEventListener('click', readWholeChain);
      $('againBtn').addEventListener('click', function () { start(s.chain, true); });
      $('nextChainBtn').addEventListener('click', function () {
        var list = allChains();
        var idx = list.map(function (c) { return c.id; }).indexOf(s.chain.id);
        start(list[Math.min(list.length - 1, idx + 1)], true);
      });
      document.addEventListener('keydown', onKey);
    }

    return {
      wire: wire,
      start: start,
      onShow: function () {
        if (!s.chain || !findChain(s.chain.id)) {
          var last = findChain(storeGet(LAST_CHAIN_KEY, ''));
          start(last || allChains()[0] || PL.CHAINS[0], false);
        } else {
          render();
        }
      },
      refresh: function () { if (s.chain) renderPicker(); },
      /* The class's tiles changed: the next visit starts fresh. */
      onLeave: leave,
      reset: function () { leave(); s.chain = null; }
    };
  };
})();
