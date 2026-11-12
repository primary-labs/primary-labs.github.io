(function () {
  'use strict';
  var PL = window.PL;
  var Sound = PL.Sound;
  var ICONS = PL.UI.ICONS;
  var $ = PL.UI.$;
  var h = PL.UI.h;
  var kindOf = PL.UI.kindOf;
  var sizeCls = PL.UI.sizeCls;
  var miniWord = PL.UI.miniWord;
  var lightEl = PL.UI.lightEl;
  var positionName = PL.UI.positionName;
  var pictureEl = PL.UI.pictureEl;
  var tileSet = PL.Lesson.tileSet;
  var allChains = PL.Lesson.allChains;
  var tilesOf = PL.Lesson.tilesOf;
  PL.ChainView = function (s, actions) {
    var target = actions.target;
    var prev = actions.prev;
    var tgt = actions.tgt;
    var was = actions.was;
    var mode = actions.mode;
    var isSplit = actions.isSplit;
    function renderPicker() {
      var p = $('chainPicker');
      p.innerHTML = '';
      allChains().forEach(function (c, i) {
        var b = h('button', {
          type: 'button',
          class: 'pill' + (c.custom ? ' pill--custom' : ''),
          'aria-pressed': s.chain && s.chain.id === c.id ? 'true' : 'false',
          title: c.words.join(' → ')
        },
          h('span', { class: 'pill-num' }, c.custom ? '★' : String(i + 1)),
          h('span', { class: 'pill-text' }, c.name));
        b.addEventListener('click', function () { actions.start(c, true); });
        p.appendChild(b);
      });
    }

    function renderProgress() {
      var el = $('chainProgress');
      el.innerHTML = '';
      el.appendChild(h('span', { class: 'progress-text' }, 'Word ' + (s.step + 1) + ' of ' + s.chain.words.length));
      var dots = h('span', { class: 'progress-dots', 'aria-hidden': 'true' });
      s.chain.words.forEach(function (_, i) {
        var state = i < s.step || (i === s.step && s.solved) ? 'is-done' : i === s.step ? 'is-now' : '';
        dots.appendChild(h('span', { class: 'progress-dot ' + state }));
      });
      el.appendChild(dots);
    }

    function renderPrompt() {
      var p = $('chainPrompt');
      p.innerHTML = '';
      if (s.solved) {
        p.appendChild(document.createTextNode('You made '));
        p.appendChild(h('strong', { class: 'prompt-made' }, target()));
        p.appendChild(document.createTextNode('!'));
      } else if (mode() === 'build') {
        p.appendChild(document.createTextNode('Listen, then build the first word.'));
      } else {
        p.appendChild(document.createTextNode('Change one sound in '));
        p.appendChild(h('strong', { class: 'prompt-word' }, prev()));
        p.appendChild(document.createTextNode(' to make the new word.'));
      }
    }

    function renderBoard() {
      var b = $('board');
      b.classList.remove('is-win', 'is-sweep', 'is-nudge');
      b.innerHTML = '';
      // Once solved, keep the tile that changed marked, with the old tile crossed out beside it.
      var old = s.solved && s.step > 0 ? was() : null;
      var changedAt = old ? PL.changedIndex(old, tgt()) : -1;
      var len = s.tiles.length;
      var tail = false;
      s.tiles.forEach(function (ch, i) {
        var pos = PL.POSITIONS[PL.positionAt(i, len)];
        var isChanged = i === changedAt;
        if (isSplit(ch)) tail = true;
        var label = pos.key + ' sound' + (ch ? ', ' + spoken(ch) : ', empty') + (s.selected === i ? ', selected' : '') +
          (isChanged ? ', changed from ' + spoken(old[i]) : '');
        var slot = h('button', {
          type: 'button',
          class: 'slot' + (ch ? ' slot--filled tile--' + kindOf(ch) + sizeCls(isSplit(ch) ? 'a' : ch) : '') + (isSplit(ch) ? ' is-split' : '') +
            (s.selected === i ? ' is-selected' : '') + (isChanged ? ' is-changed' : ''),
          'data-i': i,
          'aria-label': label,
          'aria-pressed': s.selected === i ? 'true' : 'false',
          disabled: s.solved ? true : null
        },
          ch ? h('span', { class: 'slot-letter' }, isSplit(ch) ? ch[0] : ch) : h('span', { class: 'slot-empty', 'aria-hidden': 'true' }, '?'));
        slot.addEventListener('click', function () { actions.onSlot(i); });
        var col = h('div', { class: 'slot-col' },
          slot,
          h('span', { class: 'slot-label' }, lightEl(PL.positionAt(i, len)), pos.key),
          isChanged ? h('span', { class: 'slot-swap', 'aria-hidden': 'true' },
            h('span', { class: 'mini-letter mini-letter--' + kindOf(old[i]) + ' is-was' }, PL.tileText(old[i])),
            h('span', { class: 'slot-swap-arrow', html: ICONS.next }),
            h('span', { class: 'mini-letter mini-letter--' + kindOf(ch) + ' is-changed' }, PL.tileText(ch))) : null);
        b.appendChild(col);
      });
      // A silent-e tile shows its vowel in the middle and its quiet e after the last tile.
      if (tail) {
        b.appendChild(h('div', { class: 'slot-col slot-col--tail', 'aria-hidden': 'true' },
          h('span', { class: 'slot-tail is-split' }, 'e'),
          h('span', { class: 'slot-label slot-label--tail' }, 'quiet e')));
      }
      b.appendChild(h('span', { class: 'sweep', 'aria-hidden': 'true', html: ICONS.next }));
    }

    /* How a tile is read out by a screen reader: "a", "s h", "a, silent e". */
    function spoken(id) {
      if (!id) return '';
      if (isSplit(id)) return id[0] + ', silent e';
      return id.split('').join(' ');
    }

    /* The class's tiles (vowels first), plus any other tiles this chain uses. */
    function bankTiles() {
      var set = tileSet().tiles.slice();
      s.chain.words.forEach(function (w) {
        tilesOf(w, s.chain).forEach(function (t) { if (set.indexOf(t) === -1) set.push(t); });
      });
      // Vowels first. The start set keeps its old order (a i o, t d c g n), so the tiles kids know stay put.
      var order = function (t) {
        var st = PL.START_SET.indexOf(t), i = PL.TILE_IDS.indexOf(t);
        return (PL.isVowel(t) ? 0 : 1000) + (st !== -1 ? st : 100 + (i === -1 ? 999 : i));
      };
      return set.sort(function (a, b) { return order(a) - order(b); });
    }

    function renderBank() {
      var bank = $('bank');
      var letters = bankTiles();
      if (bank.getAttribute('data-letters') !== letters.join(' ')) {
        bank.innerHTML = '';
        bank.setAttribute('data-letters', letters.join(' '));
        bank.classList.toggle('bank--many', letters.length > 16 && letters.length <= 30);
        bank.classList.toggle('bank--lots', letters.length > 30);
        letters.forEach(function (ch) {
          var btn = h('button', {
            type: 'button',
            class: 'tile tile--' + kindOf(ch) + sizeCls(ch) + ' bank-tile',
            'data-letter': ch,
            'aria-label': (ch.length > 1 ? 'Tile ' : 'Letter ') + spoken(ch)
          }, PL.tileText(ch));
          btn.addEventListener('click', function () { actions.onLetter(ch); });
          bank.appendChild(btn);
        });
      }
      bank.querySelectorAll('.bank-tile').forEach(function (btn) {
        btn.disabled = s.solved;
        btn.classList.remove('is-glow');
      });
      bank.classList.toggle('is-waiting', !s.solved && mode() === 'change' && s.selected === -1);
    }

    function renderStrip() {
      var strip = $('strip');
      strip.innerHTML = '';
      s.chain.words.forEach(function (w, i) {
        var finished = i < s.done.length;
        if (i > 0) strip.appendChild(h('li', { class: 'strip-join' + (finished ? ' is-on' : ''), 'aria-hidden': 'true', html: PL.art('chainLink') }));
        if (!finished) {
          strip.appendChild(h('li', { class: 'strip-card strip-card--empty' + (i === s.step ? ' is-now' : '') },
            h('span', { class: 'sr-only' }, 'Word ' + (i + 1) + ', not made yet'),
            h('span', { class: 'strip-q', 'aria-hidden': 'true' }, '?')));
          return;
        }
        var tw = tilesOf(w, s.chain);
        var changed = i > 0 ? PL.changedIndex(tilesOf(s.chain.words[i - 1], s.chain), tw) : -1;
        var letters = miniWord(tw, changed);
        var card = h('li', { class: 'strip-card', 'data-i': i },
          h('button', { type: 'button', class: 'strip-btn', 'aria-label': w + (changed >= 0 ? ', changed the ' + positionName(changed, tw.length) + ' sound' : '') + '. Hear it.' },
            pictureEl(w, 'strip-art'),
            letters));
        card.querySelector('button').addEventListener('click', function () { Sound.word(w); });
        strip.appendChild(card);
      });
    }

    function renderReveal() {
      var r = $('reveal');
      r.hidden = !s.solved;
      if (!s.solved) return;
      var w = target();
      var info = PL.WORDS[w] || {};
      $('revealArt').innerHTML = PL.picture(w);
      $('revealSentence').textContent = info.sentence || (PL.wordKind(w) === 'made-up' ? 'A made-up word! Meet the ' + w + '.' : '');
      $('sentenceBtn').hidden = !info.sentence;
      var last = s.step === s.chain.words.length - 1;
      $('nextBtn').hidden = last;
    }

    function renderTools() {
      var full = s.tiles.every(Boolean);
      $('blendBtn').disabled = !full;
      $('hintBtn').disabled = s.solved;
    }

    function render() {
      renderPicker();
      renderProgress();
      renderPrompt();
      renderBoard();
      renderBank();
      renderTools();
      renderReveal();
      renderStrip();
    }

    return { render: render, renderPicker: renderPicker, renderBoard: renderBoard, renderBank: renderBank, renderTools: renderTools, bankTiles: bankTiles };
  };
})();
