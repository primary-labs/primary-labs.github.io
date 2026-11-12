(function () {
  'use strict';
  var PL = window.PL;
  var Sound = PL.Sound;
  var Voice = PL.Voice;
  var ICONS = PL.UI.ICONS;
  var $ = PL.UI.$;
  var h = PL.UI.h;
  var icon = PL.UI.icon;
  var sizeCls = PL.UI.sizeCls;
  var tileEl = PL.UI.tileEl;
  var toast = PL.UI.toast;
  var positionName = PL.UI.positionName;
  var pictureEl = PL.UI.pictureEl;
  var timeLeft = PL.UI.timeLeft;
  var customChains = PL.Lesson.customChains;
  var tileSet = PL.Lesson.tileSet;
  var saveTileSet = PL.Lesson.saveTileSet;
  var isStartSet = PL.Lesson.isStartSet;
  var builtChains = PL.Lesson.builtChains;
  var builtEmpty = PL.Lesson.builtEmpty;
  var tilesOf = PL.Lesson.tilesOf;
  var findChain = PL.Lesson.findChain;
  var allWords = PL.Lesson.allWords;
  var UNLOCK_KEY = 'pl-teacher-open';

  PL.TeacherCorner = function (activities) {
    var recording = PL.RecordingAttempt(refreshRows, toast);
    var rows = {};      // id -> row api

    function isUnlocked() {
      try { return sessionStorage.getItem(UNLOCK_KEY) === '1'; } catch (e) { return false; }
    }
    function setUnlocked(v) {
      try { if (v) sessionStorage.setItem(UNLOCK_KEY, '1'); else sessionStorage.removeItem(UNLOCK_KEY); } catch (e) { /* ignore */ }
      $('gate').hidden = v;
      $('teacherPanel').hidden = !v;
      if (v) renderPanel();
    }

    var cancelGate;
    function wireGate() {
      cancelGate = PL.wireTeacherGate(function () { setUnlocked(true); }, function () {
        recording.discard();
        setUnlocked(false);
      });
    }

    function renderRetention() {
      var wrap = $('retention');
      wrap.innerHTML = '';
      var cur = Voice.getRetention();
      Object.keys(Voice.RETENTION).forEach(function (key) {
        var id = 'ret-' + key;
        var input = h('input', { type: 'radio', name: 'retention', id: id, value: key });
        input.checked = key === cur;
        input.addEventListener('change', function () {
          Voice.setRetention(key).then(function () {
            renderStorage();
            refreshRows();
            toast('New recordings will be kept: ' + Voice.RETENTION[key].label.toLowerCase() + '.');
          });
        });
        wrap.appendChild(h('label', { class: 'seg', for: id }, input, h('span', null, Voice.RETENTION[key].label)));
      });
    }

    function renderStorage() {
      var n = Voice.count();
      var line = n === 0
        ? 'No recordings saved yet.'
        : n + (n === 1 ? ' recording' : ' recordings') + ' saved on this computer.';
      if (Voice.getRetention() === 'session') line += ' New clips stay in this page until it closes or reloads.';
      if (!Voice.persistent) line += ' This web browser won’t keep them, so they will disappear when you close the page.';
      if (Voice.error) line += ' ' + Voice.error;
      $('storageLine').textContent = line;
      $('deleteAllBtn').disabled = n === 0;
      var reason = PL.Recorder.unsupportedReason();
      $('recUnsupported').hidden = !reason;
      $('recUnsupported').textContent = reason || '';
    }

    function statusText(id, fallback) {
      if (recording.current() && recording.current().id === id) return 'Recording… speak now.';
      var info = Voice.info(id);
      if (!info) return fallback;
      var exp = Voice.expiresAt(id);
      var len = info.duration ? ' (' + info.duration.toFixed(1) + ' seconds)' : '';
      if (exp === null) return 'Saved' + len + '. Clears when this page closes or reloads.';
      return (info.legacy ? 'Older saved clip' : 'Saved') + len + '. Deletes in ' + timeLeft(exp - Date.now()) + '.';
    }

    function recRow(id, opts) {
      var status = h('span', { class: 'rec-status' });
      var meter = h('span', { class: 'meter', 'aria-hidden': 'true' }, h('span', { class: 'meter-fill' }));
      var recBtn = h('button', { type: 'button', class: 'btn btn--rec' });
      var playBtn = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Play recording of ' + opts.spoken, html: ICONS.play });
      var delBtn = h('button', { type: 'button', class: 'icon-btn icon-btn--danger', 'aria-label': 'Delete recording of ' + opts.spoken, html: ICONS.trash });
      var row = h('div', { class: 'rec-row' + (opts.compact ? ' rec-row--compact' : '') },
        h('div', { class: 'rec-what' }, opts.visual,
          h('div', { class: 'rec-text' },
            h('span', { class: 'rec-title' }, opts.title),
            opts.tip ? h('span', { class: 'rec-tip' }, opts.tip) : null,
            status)),
        h('div', { class: 'rec-controls' }, meter, recBtn, playBtn, delBtn));

      recBtn.addEventListener('click', function () {
        if (recording.current() && recording.current().id === id) recording.stop();
        else recording.start(id, opts.maxMs, api);
      });
      playBtn.addEventListener('click', function () {
        Sound.clip(id).then(function (ok) { if (!ok && Sound.isMuted()) toast('Sound is off. Turn it on with the speaker button at the top.'); });
      });
      delBtn.addEventListener('click', function () {
        recording.discard();
        Voice.remove(id).then(function () { toast('Recording deleted.'); }).catch(function () { toast('The recording could not be deleted. Please try again.'); });
      });

      var api = {
        el: row,
        meter: meter.firstChild,
        refresh: function () {
          var has = Voice.has(id);
          var isRecording = recording.current() && recording.current().id === id;
          row.classList.toggle('is-recording', !!isRecording);
          row.classList.toggle('has-rec', has);
          status.textContent = isRecording ? (api.left != null ? 'Recording… ' + Math.ceil(api.left / 1000) + 's left' : 'Recording…') : statusText(id, opts.fallback);
          recBtn.innerHTML = '';
          recBtn.appendChild(icon(isRecording ? 'stop' : 'record'));
          recBtn.appendChild(document.createTextNode(isRecording ? 'Stop' : has ? 'Redo' : 'Record'));
          recBtn.setAttribute('aria-label', (isRecording ? 'Stop recording ' : has ? 'Record again: ' : 'Record ') + opts.spoken);
          recBtn.disabled = !!(recording.current() && !isRecording) || !!PL.Recorder.unsupportedReason();
          playBtn.disabled = !has || !!isRecording;
          delBtn.disabled = !has || !!isRecording;
          if (!isRecording) api.meter.style.setProperty('--level', '0');
        }
      };
      rows[id] = api;
      api.refresh();
      return row;
    }

    function refreshRows() { Object.keys(rows).forEach(function (k) { rows[k].refresh(); }); }

    /* "/k/ as in cup", "long a (ai) as in rain", "/sh/ as in ship" */
    var SLASH = { c: 'k', k: 'k', ck: 'k', x: 'ks', qu: 'kw', wh: 'w', y: 'y', j: 'j' };
    function recTitle(l) {
      if (l.group === 'short') return l.label + ' as in ' + l.keyword;
      if (l.kind === 'vowel') return (l.label === l.id ? '/' + l.id + '/' : l.label + ' (' + PL.tileText(l.id) + ')') + ' as in ' + l.keyword;
      return '/' + (SLASH[l.id] || l.id) + '/ as in ' + l.keyword;
    }

    function renderSoundRows() {
      var list = $('soundRecList');
      list.innerHTML = '';
      var ids = tileSet().tiles.slice();
      // Other tiles from teacher-made chains
      var extra = [];
      customChains().forEach(function (c) {
        c.words.forEach(function (w) {
          tilesOf(w, c).forEach(function (t) { if (ids.indexOf(t) === -1 && extra.indexOf(t) === -1) extra.push(t); });
        });
      });
      ids.concat(extra.filter(function (t) { return PL.tile(t); })).forEach(function (id) {
        var l = PL.tile(id);
        list.appendChild(recRow('sound:' + l.id, {
          visual: h('span', { class: 'rec-visual' }, tileEl(l.id), h('span', { class: 'rec-art', html: PL.keywordPicture(l.keyword) })),
          title: recTitle(l),
          spoken: (l.kind === 'vowel' ? l.label : l.id.replace('_', ' ')) + ' sound',
          tip: extra.indexOf(id) !== -1 ? 'From your chains. ' + l.tip : l.tip,
          fallback: 'Not recorded yet. Kids hear the page\'s voice.',
          maxMs: 4000
        }));
      });
      extra.filter(function (t) { return !PL.tile(t); }).sort().forEach(function (ch) {
        list.appendChild(recRow('sound:' + ch, {
          visual: h('span', { class: 'rec-visual' }, tileEl(ch)),
          title: '/' + ch + '/',
          spoken: ch + ' sound',
          tip: 'From your chains.',
          fallback: 'Not recorded yet. Kids hear a short pause for this sound.',
          maxMs: 4000
        }));
      });
    }

    /* ---------- letters for this class ---------- */

    function renderTiles() {
      var set = tileSet();
      var wrap = $('tilePicker');
      wrap.innerHTML = '';
      PL.GROUPS.forEach(function (g) {
        var list = PL.TILES.filter(function (t) { return t.group === g.id; });
        var on = list.filter(function (t) { return set.tiles.indexOf(t.id) !== -1; }).length;
        var all = h('button', { type: 'button', class: 'btn btn--ghost btn--sm pick-all' }, on === list.length ? 'Turn all off' : 'Turn all on');
        all.addEventListener('click', function () {
          var cur = tileSet();
          var ids = list.map(function (t) { return t.id; });
          cur.tiles = on === list.length ? cur.tiles.filter(function (id) { return ids.indexOf(id) === -1; }) : cur.tiles.concat(ids);
          changeTiles(cur, g.id);
        });
        var row = h('div', { class: 'pick-row', role: 'group', 'aria-label': g.name });
        list.forEach(function (t) {
          var pressed = set.tiles.indexOf(t.id) !== -1;
          var only = t.where ? (t.where === 'end' ? 'end' : 'beginning') + ' of words only' : '';
          var b = h('button', {
            type: 'button',
            class: 'pick-tile tile tile--' + t.kind + sizeCls(t.id) + (pressed ? ' is-on' : ''),
            'aria-pressed': pressed ? 'true' : 'false',
            'aria-label': PL.tileText(t.id).replace('_', ' ') + ', ' + recTitle(t) + (only ? ', ' + only : ''),
            title: recTitle(t) + (only ? ' (' + only + ')' : ''),
            'data-tile': t.id
          }, PL.tileText(t.id));
          b.addEventListener('click', function () {
            var cur = tileSet();
            var i = cur.tiles.indexOf(t.id);
            if (i === -1) cur.tiles.push(t.id); else cur.tiles.splice(i, 1);
            changeTiles(cur, null, t.id);
          });
          row.appendChild(b);
        });
        wrap.appendChild(h('section', { class: 'pick-group', 'data-group': g.id },
          h('div', { class: 'pick-head' }, h('h3', null, g.name), all), row));
      });
      $('madeUpToggle').checked = set.madeUp;
      renderTileSummary();
    }

    function renderTileSummary() {
      var set = tileSet();
      var words = PL.wordsFor(set.tiles, set.madeUp);
      var chains = builtEmpty() ? [] : builtChains();
      var start = isStartSet(set);
      var vowels = set.tiles.filter(PL.isVowel).length;
      var parts = [set.tiles.length + (set.tiles.length === 1 ? ' tile' : ' tiles') + ' on',
        words.real.length + ' real words'];
      if (set.madeUp) parts.push(words.madeUp.length + ' made-up words');
      parts.push(chains.length + (chains.length === 1 ? ' chain' : ' chains') + (start ? ' (the built-in chains)' : ''));
      var msg = parts.join(' · ');
      var warn = '';
      if (!vowels) warn = 'Turn on at least one vowel.';
      else if (vowels === set.tiles.length) warn = 'Turn on some consonants too.';
      else if (!start && !chains.length) warn = 'There aren\'t enough words for a chain yet. Turn on more tiles. Until then, kids get the built-in chains.';
      $('tileSummary').textContent = msg;
      $('tileWarn').textContent = warn;
      $('tileWarn').hidden = !warn;
    }

    /* Saves the tiles and refreshes everything that uses them. Keeps focus on the button pressed. */
    function changeTiles(set, groupId, tileId) {
      if (!set.tiles.length) { toast('Keep at least one tile on.'); return; }
      saveTileSet(set);
      activities.chains.reset();
      activities.spy.reset();
      renderTiles();
      renderSoundRows();
      renderWordRows();
      var focus = tileId ? document.querySelector('#tilePicker [data-tile="' + tileId + '"]')
        : groupId ? document.querySelector('#tilePicker [data-group="' + groupId + '"] .pick-all') : null;
      if (focus) focus.focus();
    }

    function wireTiles() {
      $('madeUpToggle').addEventListener('change', function () {
        var cur = tileSet();
        cur.madeUp = $('madeUpToggle').checked;
        changeTiles(cur);
      });
      $('newChainsBtn').addEventListener('click', function () {
        var cur = tileSet();
        cur.seed = (cur.seed || 0) + 1;
        changeTiles(cur);
        var n = builtChains().length;
        toast(!builtEmpty() ? 'Made ' + n + (n === 1 ? ' new chain.' : ' new chains.') : 'There aren\'t enough words for a chain yet. Turn on more tiles.');
      });
      $('resetTilesBtn').addEventListener('click', function () {
        PL.Lesson.resetTiles();
        changeTiles(tileSet());
        toast('Back to the start set: short a, i, o and t, d, c, g, n.');
      });
    }

    function renderWordRows() {
      var list = $('wordRecList');
      list.innerHTML = '';
      allWords().forEach(function (w) {
        var visual = h('span', { class: 'rec-visual rec-visual--word' }, pictureEl(w, 'rec-art'));
        list.appendChild(recRow('word:' + w, {
          visual: visual,
          title: w,
          spoken: 'the word ' + w,
          fallback: PL.isWord(w) ? 'Uses the page’s voice' : 'Uses the device’s voice',
          tip: PL.isWord(w) && !PL.isRealWord(w) && PL.split(w)[1] === 'o' ? 'Made-up word. Say o like the "ah" in dot.' : '',
          maxMs: 4000,
          compact: true
        }));
      });
    }

    function renderCustom() {
      var ul = $('customList');
      ul.innerHTML = '';
      customChains().forEach(function (c) {
        var words = h('span', { class: 'custom-words' });
        c.words.forEach(function (w, i) {
          if (i > 0) words.appendChild(h('span', { class: 'custom-arrow', 'aria-hidden': 'true' }, '→'));
          words.appendChild(h('span', { class: 'custom-word' }, w));
        });
        var play = h('button', { type: 'button', class: 'btn btn--ghost btn--sm' }, icon('play'), 'Use');
        play.disabled = !!c.needsReview;
        if (c.needsReview) words.appendChild(h('span', { class: 'fine' }, ' Check this older chain: each step needs a different sound. Save a corrected chain to use it.'));
        play.addEventListener('click', function () {
          location.hash = '#chains';
          setTimeout(function () {
            if (activities.isActive('chains')) activities.chains.start(findChain(c.id), true);
          }, 0);
        });
        var del = h('button', { type: 'button', class: 'icon-btn icon-btn--danger', 'aria-label': 'Delete chain ' + c.name, html: ICONS.trash });
        del.addEventListener('click', function () {
          var list = customChains().filter(function (x) { return x && x.id !== c.id; });
          PL.Lesson.saveCustomChains(list);
          renderCustom();
          renderSoundRows();
          renderWordRows();
          activities.chains.refresh();
        });
        ul.appendChild(h('li', { class: 'custom-item' },
          h('span', { class: 'custom-name' }, c.name), words, h('span', { class: 'custom-actions' }, play, del)));
      });
    }

    function wireForm() {
      $('chainForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var msg = $('chainFormMsg');
        var result = PL.validateChain($('chainWords').value);
        if (!result.ok) {
          msg.textContent = result.error;
          msg.className = 'form-msg form-msg--error';
          return;
        }
        var list = customChains();
        if (!Array.isArray(list)) list = [];
        if (list.length >= 20) {
          msg.textContent = 'You can save up to 20 chains. Delete one first.';
          msg.className = 'form-msg form-msg--error';
          return;
        }
        var name = $('chainName').value.trim().replace(/\s+/g, ' ').slice(0, 30) || 'My chain ' + (list.length + 1);
        list.push({ id: 'u' + Date.now().toString(36), name: name, words: result.words });
        if (!PL.Lesson.saveCustomChains(list)) {
          msg.textContent = 'This chain couldn’t be saved. Try again, or try another web browser.';
          msg.className = 'form-msg form-msg--error';
          return;
        }
        var steps = result.words.slice(1).map(function (w, i) {
          var tiles = PL.split(w);
          return positionName(PL.changedIndex(PL.split(result.words[i]), tiles), tiles.length);
        });
        msg.textContent = 'Saved "' + name + '". Changes: ' + steps.join(', ') + '.';
        msg.className = 'form-msg form-msg--ok';
        $('chainWords').value = '';
        $('chainName').value = '';
        renderCustom();
        renderSoundRows();
        renderWordRows();
        activities.chains.refresh();
      });
    }

    function renderPanel() {
      rows = {};
      renderTiles();
      renderRetention();
      renderStorage();
      renderSoundRows();
      renderWordRows();
      renderCustom();
    }

    function wire() {
      wireGate();
      wireForm();
      wireTiles();
      $('deleteAllBtn').addEventListener('click', function () {
        var n = Voice.count();
        if (!n) return;
        if (!window.confirm('Delete all ' + n + (n === 1 ? ' recording' : ' recordings') + ' from this computer? This can’t be undone.')) return;
        recording.discard();
        Voice.removeAll().then(function () { toast('All recordings deleted.'); }).catch(function () { toast('Recordings could not be deleted. Please try again.'); });
      });
      Voice.onChange(function () {
        if (!$('teacherPanel').hidden) { renderStorage(); refreshRows(); }
        if (activities.isActive('sounds')) activities.renderSounds();
      });
      // Keep "deletes in…" labels fresh while the panel is open
      setInterval(function () { if (activities.isActive('teacher') && !$('teacherPanel').hidden && !recording.current()) refreshRows(); }, 60000);
    }

    return {
      wire: wire,
      onShow: function () { setUnlocked(isUnlocked()); },
      onLeave: function () { cancelGate(); recording.discard(); }
    };
  };
})();
