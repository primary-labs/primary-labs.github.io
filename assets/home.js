/* Primary Labs home page: the "change one sound" sample under the hero.
   Uses the "Cat to Dad" chain from Letter Chains, with its tiles, ring and position light. */
(function () {
  'use strict';

  var CHAIN = ['cat', 'cot', 'dot', 'dog', 'dig', 'did', 'dad'];
  var VOWELS = 'aeiou';
  var POSITION = ['beginning', 'middle', 'end'];
  var LAMP = ['go', 'slow', 'stop'];

  var wordEl = document.getElementById('demoWord');
  var lightEl = document.getElementById('demoLight');
  var statusEl = document.getElementById('demoStatus');
  var trailEl = document.getElementById('demoTrail');
  var btn = document.getElementById('demoBtn');
  if (!wordEl || !lightEl || !statusEl || !trailEl || !btn) return;

  var i = 0;

  function changedIndex(a, b) {
    for (var k = 0; k < a.length; k++) if (a[k] !== b[k]) return k;
    return -1;
  }

  function renderWord(word, changed) {
    wordEl.textContent = '';
    for (var k = 0; k < word.length; k++) {
      var s = document.createElement('span');
      s.className = 'demo-tile ' + (VOWELS.indexOf(word[k]) > -1 ? 'demo-tile--v' : 'demo-tile--c') + (k === changed ? ' is-changed' : '');
      s.textContent = word[k];
      wordEl.appendChild(s);
    }
  }

  // Only the lamp for the changed position is lit; on the first word nothing has changed yet.
  function renderLight(changed) {
    lightEl.classList.toggle('is-blank', changed < 0);
    for (var k = 0; k < lightEl.children.length; k++) {
      lightEl.children[k].className = 'demo-lamp' + (k === changed ? ' demo-lamp--' + LAMP[k] : '');
    }
  }

  function renderTrail() {
    trailEl.textContent = '';
    for (var k = 0; k <= i; k++) {
      var li = document.createElement('li');
      li.textContent = CHAIN[k];
      if (k === i) li.setAttribute('aria-current', 'step');
      trailEl.appendChild(li);
    }
  }

  function setStatus(html) { statusEl.innerHTML = html; }

  btn.addEventListener('click', function () {
    if (i === CHAIN.length - 1) {
      i = 0;
      renderWord(CHAIN[0], -1);
      renderLight(-1);
      renderTrail();
      setStatus('Change one sound to make a new word. This word is <strong>cat</strong>.');
      btn.textContent = 'Change one sound';
      return;
    }
    var prev = CHAIN[i];
    i += 1;
    var next = CHAIN[i];
    var k = changedIndex(prev, next);
    renderWord(next, k);
    renderLight(k);
    renderTrail();
    setStatus('The ' + POSITION[k] + ' sound changed. <strong>' + prev + '</strong> became <strong>' + next + '</strong>.');
    if (i === CHAIN.length - 1) btn.textContent = 'Start again';
  });

  btn.hidden = false;
})();
