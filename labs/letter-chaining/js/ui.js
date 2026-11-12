(function () {
  'use strict';
  var PL = window.PL;
  var ICONS = {
    speaker: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3.5 9h4l5-4.5v15l-5-4.5h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.8a9 9 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    muted: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3.5 9h4l5-4.5v15l-5-4.5h-4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
    record: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="7" fill="currentColor"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    blend: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 15c3-6 9-8 16-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M15 7.5l4.5 3.5-4 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="4" cy="19.5" r="1.6" fill="currentColor"/><circle cx="9" cy="19.5" r="1.6" fill="currentColor"/><circle cx="14" cy="19.5" r="1.6" fill="currentColor"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="15.5" r="1.6" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>'
  };

  function $(id) { return document.getElementById(id); }

  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v; // only ever trusted, static markup
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
      else el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  }

  function icon(name) { return h('span', { class: 'btn-icon', html: ICONS[name] || '' }); }

  function fillStaticArt() {
    document.querySelectorAll('[data-art]').forEach(function (el) { el.innerHTML = PL.art(el.getAttribute('data-art')); });
    document.querySelectorAll('[data-icon]').forEach(function (el) { el.innerHTML = ICONS[el.getAttribute('data-icon')] || ''; });
  }

  function kindOf(id) { return PL.isVowel(id) ? 'vowel' : 'consonant'; }

  /* Class for tiles with more than one letter, so they fit: tile--n2, tile--n3. */
  function sizeCls(id) { var n = String(id).replace('_', '').length; return n > 1 ? ' tile--n' + Math.min(n, 3) : ''; }

  function tileEl(id, extra) {
    return h('span', { class: 'tile tile--' + kindOf(id) + sizeCls(id) + (extra ? ' ' + extra : ''), 'aria-hidden': 'true' }, PL.tileText(id));
  }

  /* A word's letters as small tiles. A silent-e tile shows its vowel in place and its e at the end,
     both marked, so kids see "cake" and see that a and e work together. `mark` is a tile index. */
  function miniWord(tiles, mark) {
    var el = h('span', { class: 'mini-word' });
    var tail = null;
    tiles.forEach(function (t, j) {
      var cls = 'mini-letter mini-letter--' + kindOf(t) + (j === mark ? ' is-changed' : '');
      if (/^[aeiou]_e$/.test(t)) {
        el.appendChild(h('span', { class: cls + ' is-split' }, t[0]));
        tail = h('span', { class: cls + ' is-split' }, 'e');
      } else {
        el.appendChild(h('span', { class: cls }, t));
      }
    });
    if (tail) el.appendChild(tail);
    return el;
  }

  /* A tiny sideways traffic light: three lamps, with only the lamp for this position lit.
     The lit lamp sits where the sound sits, so position reads by place as well as by color. */
  function lightEl(posIndex) {
    var el = h('span', { class: 'light', 'aria-hidden': 'true' });
    PL.POSITIONS.forEach(function (p, j) {
      el.appendChild(h('span', { class: 'lamp' + (j === posIndex ? ' lamp--' + p.light : '') }));
    });
    return el;
  }

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function reduceMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function restartAnim(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // reflow so the animation can replay
    el.classList.add(cls);
  }

  var toastTimer = 0;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3800);
  }

  function confetti(container) {
    container.innerHTML = '';
    if (reduceMotion()) return;
    var colors = ['#E4572E', '#2160B0', '#FFC93C', '#2BA84A', '#9B5DE5'];
    for (var i = 0; i < 40; i++) {
      var p = h('span', { class: 'confetti-bit' });
      p.style.setProperty('--x', Math.round(Math.random() * 100) + '%');
      p.style.setProperty('--d', (Math.random() * 0.6).toFixed(2) + 's');
      p.style.setProperty('--r', Math.round(Math.random() * 720 - 360) + 'deg');
      p.style.setProperty('--c', colors[i % colors.length]);
      container.appendChild(p);
    }
  }

  function storeGet(key, fallback) {
    try { var v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  }
  function storeSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }

  /* Name of the position of tile i in a word of length len (two-letter words: beginning, end). */
  function positionName(i, len) {
    var p = PL.POSITIONS[PL.positionAt(i, len || 3)];
    return p ? p.key : '';
  }

  /* A picture for any word (see js/pictures.js). */
  function pictureEl(w, cls) { return h('span', { class: cls, html: PL.picture(w) }); }

  function timeLeft(ms) {
    if (ms <= 0) return 'soon';
    var hrs = ms / 3600000;
    if (hrs < 1) return Math.max(1, Math.round(ms / 60000)) + ' min';
    if (hrs < 36) return Math.round(hrs) + (Math.round(hrs) === 1 ? ' hour' : ' hours');
    var d = Math.round(hrs / 24);
    return d + (d === 1 ? ' day' : ' days');
  }

  PL.UI = { ICONS: ICONS, $: $, h: h, icon: icon, fillStaticArt: fillStaticArt, kindOf: kindOf, sizeCls: sizeCls, tileEl: tileEl, miniWord: miniWord, lightEl: lightEl, shuffle: shuffle, reduceMotion: reduceMotion, restartAnim: restartAnim, toast: toast, confetti: confetti, storeGet: storeGet, storeSet: storeSet, positionName: positionName, pictureEl: pictureEl, timeLeft: timeLeft };
})();
