/* Primary Labs · Sentence Builder: the page's buttons, the address, and the first story.
   Loads last, after js/app.js. */
(function () {
  'use strict';
  var SN = window.SN;
  var App = SN.App, Sound = SN.Sound;
  var $ = function (id) { return document.getElementById(id); };

  document.querySelectorAll('[data-icon]').forEach(function (e) { e.innerHTML = SN.icons[e.dataset.icon] || ''; });
  $('promptBtn').innerHTML = SN.icons.speaker;

  $('hearBtn').addEventListener('click', function () { Sound.sfx.click(); App.readStory(); });
  $('promptBtn').addEventListener('click', App.hearDirections);
  // The big picture isn't a button (the speaker button next to the directions does the same), but
  // a tap on it says the directions, so it isn't met with silence.
  $('scene').addEventListener('click', App.hearDirections);
  $('nextBtn').addEventListener('click', App.nextPicture);
  $('nextStoryBtn').addEventListener('click', App.nextStory);
  $('againBtn').addEventListener('click', App.again);

  // A held-down Enter or Space would press one button after another, because focus moves on to the
  // next tile each time. Only the first press of a key counts.
  document.addEventListener('keydown', function (e) {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  }, true);

  // Sound effects toggle: a solid bell when on, an outline bell with a slash when off. Speech stays on.
  function showSfx(on) {
    var b = $('sfx');
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('is-muted', !on);
    b.innerHTML = on ? SN.icons.bell : SN.icons.bellOff;
  }
  $('sfx').addEventListener('click', function () {
    var on = !Sound.sfxOn();
    Sound.setSfx(on);
    showSfx(on);
    if (on) Sound.sfx.click();
  });
  showSfx(Sound.sfxOn());

  SN.Grow.init(function (level) { Sound.sfx.click(); App.setGrow(level); });

  // A story's id in the address (#wet-dog) opens that story, so teachers can link to one. Other
  // addresses, like the skip link's #builder, leave the story alone and are put back to the story's
  // id, so a reload still opens the same story.
  function fromHash() {
    var id;
    try { id = decodeURIComponent((location.hash || '').slice(1)); } catch (e) { return -1; }
    for (var n = 0; n < SN.STORIES.length; n++) if (SN.STORIES[n].id === id) return n;
    return -1;
  }
  window.addEventListener('hashchange', function () {
    var n = fromHash(), b = App.story();
    if (n >= 0 && SN.STORIES[n] !== b.story) App.load(n, false);
    else if (n < 0 && window.history && history.replaceState) history.replaceState(null, '', '#' + b.story.id);
  });
  App.load(Math.max(0, fromHash()), false);
  // Then every clip, one at a time in the background, so once they have downloaded a dropped
  // connection (school Wi-Fi) doesn't switch the lab to the device voice.
  setTimeout(function () { Sound.preloadAll(); }, 1500);
})();
