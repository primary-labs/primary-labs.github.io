(function () {
  'use strict';
  var PL = window.PL;

  PL.RecordingAttempt = function (changed, report) {
    var active = null;

    function current(attempt) { return active === attempt && !attempt.canceled; }

    function discard() {
      if (!active) return;
      var old = active;
      active = null;
      old.canceled = true;
      if (old.cancelSave) old.cancelSave();
      if (old.session) old.session.cancel();
      changed();
    }

    function start(id, maxMs, row) {
      discard();
      PL.Sound.stop();
      var attempt = { id: id, session: null, canceled: false };
      active = attempt;
      row.left = maxMs;
      changed();
      return PL.Recorder.start({
        maxMs: maxMs,
        onLevel: function (level) {
          if (current(attempt)) row.meter.style.setProperty('--level', level.toFixed(2));
        },
        onTick: function (left) {
          if (!current(attempt)) return;
          row.left = left;
          row.refresh();
        }
      }).then(function (session) {
        if (!current(attempt)) {
          session.cancel();
          session.finished.catch(function () { /* canceled work has no owner */ });
          return;
        }
        attempt.session = session;
        if (attempt.stopRequested) session.stop();
        return session.finished.then(function (result) {
          if (!current(attempt)) return;
          if (!result) { active = null; changed(); return; }
          return PL.Voice.save(id, result.blob, result.duration, attempt).then(function (saved) {
            if (!current(attempt)) return;
            active = null;
            changed();
            if (saved) report('Saved on this computer only.');
          });
        });
      }).catch(function (err) {
        if (!current(attempt)) return;
        active = null;
        changed();
        report(err.message || 'Recording did not work. Please try again.');
      });
    }

    return {
      start: start,
      discard: discard,
      current: function () { return active; },
      stop: function () {
        if (!active) return;
        active.stopRequested = true;
        if (active.session) active.session.stop();
      }
    };
  };
})();
