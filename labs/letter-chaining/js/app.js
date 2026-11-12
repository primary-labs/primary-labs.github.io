(function () {
  'use strict';
  var PL = window.PL;
  var Sound = PL.Sound;
  var Voice = PL.Voice;
  var ICONS = PL.UI.ICONS;
  var $ = PL.UI.$;
  var h = PL.UI.h;
  var icon = PL.UI.icon;
  var fillStaticArt = PL.UI.fillStaticArt;
  var kindOf = PL.UI.kindOf;
  var tileEl = PL.UI.tileEl;
  var lightEl = PL.UI.lightEl;
  var toast = PL.UI.toast;
  var tileSet = PL.Lesson.tileSet;
  var VIEWS = ['home', 'sounds', 'chains', 'spy', 'teacher'];
  var currentView = null;
  var firstRoute = true;

  function route() {
    var v = (location.hash || '#home').slice(1);
    if (VIEWS.indexOf(v) === -1) v = 'home';
    if (v === currentView) return;
    Sound.stop();
    if (currentView === 'teacher') Teacher.onLeave();
    if (currentView === 'chains') Chains.onLeave();
    if (currentView === 'spy') Spy.onLeave();
    currentView = v;
    document.querySelectorAll('.view').forEach(function (el) { el.hidden = el.getAttribute('data-view') !== v; });
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === v) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    var titles = { home: 'Letter Chains', sounds: 'Meet the Sounds', chains: 'Letter Chains', spy: 'Sound Spy', teacher: 'Teacher Corner' };
    document.title = titles[v] + ' | Primary Labs';
    if (v === 'sounds') Sounds.render();
    if (v === 'chains') Chains.onShow();
    if (v === 'spy') Spy.onShow();
    if (v === 'teacher') Teacher.onShow();
    if (!firstRoute) {
      window.scrollTo(0, 0);
      var heading = document.querySelector('#view-' + v + ' h1');
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
    }
    firstRoute = false;
  }

  function renderHome() {
    var demo = ['cat', 'cot', 'dot', 'dog'];
    var wrap = $('heroChain');
    wrap.innerHTML = '';
    demo.forEach(function (w, i) {
      if (i > 0) wrap.appendChild(h('span', { class: 'hero-link' + (i === 2 ? ' hero-link--wrap' : ''), 'aria-hidden': 'true', html: PL.art('chainLink') }));
      var before = i > 0 ? demo[i - 1] : null;
      var changed = before ? PL.changedIndex(before, w) : -1;
      var word = h('span', { class: 'hero-word' });
      var was = before ? PL.split(before) : [];
      PL.split(w).forEach(function (ch, j) {
        if (j !== changed) { word.appendChild(tileEl(ch, 'hero-tile')); return; }
        var t = h('span', { class: 'tile tile--' + kindOf(ch) + ' hero-tile is-changed', 'aria-hidden': 'true' },
          h('span', { class: 'swap-old' }, was[j]),
          h('span', { class: 'swap-new' }, ch));
        t.style.setProperty('--d', (0.5 + (i - 1) * 0.8) + 's');
        word.appendChild(t);
      });
      var light = changed >= 0 ? lightEl(changed) : lightEl(-1);
      if (changed < 0) light.classList.add('is-blank');
      wrap.appendChild(h('span', { class: 'hero-card', 'aria-hidden': 'true' },
        h('span', { class: 'hero-card-art', html: PL.art(PL.WORDS[w].art) }),
        word,
        light));
    });
  }

  /* ------------------------------------------------------------------ sounds */

  /* The name on a tile's card: "short a", "long a", "the b sound", "the sh sound". */
  function tileName(l) {
    return l.kind === 'vowel' ? (l.group === 'short' || l.group === 'team' || l.group === 'silent' ? l.label : 'the ' + l.label + ' sound')
      : 'the ' + l.label + ' sound';
  }

  var Sounds = {
    render: function () {
      var wrap = $('soundGroups');
      wrap.innerHTML = '';
      var ids = tileSet().tiles;
      Sound.preloadKeywords(ids);
      var missing = 0;
      PL.GROUPS.forEach(function (g) {
        var list = PL.TILES.filter(function (l) { return l.group === g.id && ids.indexOf(l.id) !== -1; });
        if (!list.length) return;
        var kind = list[0].kind;
        var grid = h('div', { class: 'sound-grid' });
        wrap.appendChild(h('h2', { class: 'group-title' }, h('span', { class: 'swatch swatch--' + kind }), g.name));
        wrap.appendChild(grid);
        list.forEach(function (l) { grid.appendChild(card(l)); });
      });
      function card(l) {
        var hasVoice = Voice.has('sound:' + l.id);
        if (!hasVoice) missing++;
        var card = h('button', {
          type: 'button',
          class: 'sound-card sound-card--' + l.kind,
          'aria-label': tileName(l) + ', ' + l.id.replace('_', ' ') + ' as in ' + l.keyword + '. Play the sound.'
        },
          h('span', { class: 'sound-card-art', html: PL.keywordPicture(l.keyword) }),
          tileEl(l.id, 'tile--lg'),
          h('span', { class: 'sound-card-label' }, tileName(l)),
          h('span', { class: 'sound-card-key' }, PL.tileText(l.id), h('span', { class: 'key-rest' }, ' as in '), h('strong', null, l.keyword)),
          hasVoice ? h('span', { class: 'badge' }, h('span', { class: 'badge-icon', html: PL.art('mic') }), 'Teacher voice') : null
        );
        card.addEventListener('click', function () {
          document.querySelectorAll('.sound-card.is-playing').forEach(function (c) { c.classList.remove('is-playing'); });
          card.classList.add('is-playing');
          Sound.letter(l.id).then(function (src) {
            card.classList.remove('is-playing');
            if (src === 'none') toast('This sound could not play. Reload the page, or record it in Teacher Corner.');
          });
        });
        return card;
      }
      var note = $('soundsNote');
      note.hidden = missing === 0;
      note.textContent = missing === ids.length
        ? 'The sounds use the page\'s computer voice. Teachers can record their own in Teacher Corner.'
        : 'Cards without "Teacher voice" use the page\'s computer voice. Teachers can record them in Teacher Corner.';
    }
  };

  var Chains = PL.ChainActivity(function () { return currentView === 'chains'; });
  var Spy = PL.SpyActivity(function () { return currentView === 'spy'; });
  var Teacher = PL.TeacherCorner({ chains: Chains, spy: Spy,
    isActive: function (view) { return currentView === view; },
    renderSounds: function () { Sounds.render(); }
  });

  function renderMute() {
    var b = $('muteBtn');
    var m = Sound.isMuted();
    b.innerHTML = m ? ICONS.muted : ICONS.speaker;
    b.setAttribute('aria-pressed', m ? 'true' : 'false');
    b.setAttribute('aria-label', m ? 'Sound is off. Turn sound on.' : 'Sound is on. Turn sound off.');
    b.classList.toggle('is-muted', m);
  }

  /* ------------------------------------------------------------------ boot */

  function boot() {
    fillStaticArt();
    renderHome();
    renderMute();
    $('muteBtn').addEventListener('click', function () { Sound.setMuted(!Sound.isMuted()); renderMute(); });
    Chains.wire();
    Spy.wire();
    Teacher.wire();
    window.addEventListener('hashchange', route);
    route();
    // Show the page right away; voice badges and rows update once storage is ready.
    Voice.init().then(function () {
      if (currentView === 'sounds') Sounds.render();
      if (currentView === 'teacher') Teacher.onShow();
      if (currentView === 'spy') Spy.onShow();
    });
    // Leave nothing playing or recording if the tab is hidden
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { Sound.stop(); Teacher.onLeave(); Chains.onLeave(); Spy.onLeave(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
