(function () {
  'use strict';
  var PL = window.PL;

  PL.wireTeacherGate = function (open, lock) {
    var btn = document.getElementById('gateBtn');
    var timer = 0;
    var held = false;
    function cancel() {
      clearTimeout(timer);
      btn.classList.remove('is-holding');
    }
    function reset() {
      cancel();
      held = false;
    }
    function enter() {
      cancel();
      open();
      var first = document.querySelector('#teacherPanel h2');
      first.setAttribute('tabindex', '-1');
      first.focus();
    }
    btn.addEventListener('pointerdown', function () {
      held = false;
      cancel();
      btn.classList.add('is-holding');
      document.getElementById('gateFill').style.setProperty('--hold', '1200ms');
      timer = setTimeout(function () { held = true; enter(); }, 1200);
    });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (name) {
      btn.addEventListener(name, cancel);
    });
    btn.addEventListener('click', function () {
      if (held) { held = false; return; }
      if (window.confirm('Open Teacher Corner? This part is for grown-ups.')) enter();
    });
    document.getElementById('lockBtn').addEventListener('click', function () {
      reset();
      lock();
      btn.focus();
    });
    return reset;
  };
})();
