(function () {
  'use strict';
  var PL = (window.PL = window.PL || {});
  var DB_NAME = 'primary-labs-letter-chains';
  var STORE = 'recordings';
  var RETENTION_KEY = 'pl-voice-retention';
  var DAY = 24 * 60 * 60 * 1000;
  var RETENTION = {
    session: { label: 'This page only', ms: null },
    day: { label: '1 day', ms: DAY },
    week: { label: '7 days', ms: 7 * DAY }
  };
  var dbPromise;
  var fallback = null;
  var pageClips = new Map();
  var index = new Map();
  var listeners = [];

  function getRetention() {
    var key;
    try { key = localStorage.getItem(RETENTION_KEY); } catch (e) { /* storage blocked */ }
    return RETENTION[key] ? key : 'week';
  }

  function notify() { listeners.forEach(function (fn) { fn(); }); }
  function failed(err) {
    Voice.error = 'Some recordings could not be deleted. Please try again.';
    notify();
    throw err;
  }

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error('Recordings cannot be saved in this browser.'));
      var request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
      request.onblocked = function () { reject(new Error('Close other Letter Chains tabs and try again.')); };
    });
    return dbPromise;
  }

  // Wait for commit: a successful request can still belong to an aborted transaction.
  function transact(mode, operation, attempt) {
    return openDB().then(function (db) {
      if (attempt && attempt.canceled) return null;
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode);
        var request = operation(tx.objectStore(STORE));
        if (attempt) attempt.cancelSave = function () {
          try { tx.abort(); } catch (err) {
            // Commit can finish before its completion event reaches this page.
            if (err.name !== 'InvalidStateError') throw err;
          }
        };
        tx.oncomplete = function () {
          if (attempt) attempt.cancelSave = null;
          resolve(request.result);
        };
        tx.onabort = tx.onerror = function () {
          if (attempt) attempt.cancelSave = null;
          reject(tx.error || new Error('Recording storage did not finish.'));
        };
      });
    });
  }
  function all() {
    return fallback ? Promise.resolve(Array.from(fallback.values()))
      : transact('readonly', function (s) { return s.getAll(); });
  }
  function get(id) {
    if (pageClips.has(id)) return Promise.resolve(pageClips.get(id));
    return fallback ? Promise.resolve(fallback.get(id)) : transact('readonly', function (s) { return s.get(id); });
  }
  function removeDisk(id, attempt) {
    if (fallback) { fallback.delete(id); return Promise.resolve(); }
    return transact('readwrite', function (s) { return s.delete(id); }, attempt);
  }
  function clearDisk() {
    if (fallback) { fallback.clear(); return Promise.resolve(); }
    return transact('readwrite', function (s) { return s.clear(); });
  }
  function put(rec, attempt) {
    if (attempt && attempt.canceled) return Promise.resolve(false);
    if (fallback) { fallback.set(rec.id, rec); return Promise.resolve(true); }
    return transact('readwrite', function (s) { return s.put(rec); }, attempt).then(function (key) {
      return key === rec.id;
    });
  }
  function meta(rec, key) {
    return { id: rec.id, createdAt: rec.createdAt, type: rec.type, size: rec.size,
      duration: rec.duration, retention: rec.retention || key, legacy: !!rec.legacy,
      expiresAt: rec.expiresAt || rec.createdAt + RETENTION[rec.retention || key].ms };
  }
  function expired(m) {
    return m.retention !== 'session' && Date.now() >= m.expiresAt;
  }
  function deleteExpired(id) {
    if (fallback) {
      var rec = fallback.get(id);
      if (!rec || expired(meta(rec, 'week'))) { fallback.delete(id); index.delete(id); }
      else index.set(id, meta(rec, 'week'));
      return Promise.resolve();
    }
    var latest;
    return transact('readwrite', function (store) {
      var request = store.get(id);
      request.onsuccess = function () {
        latest = request.result;
        if (latest && expired(meta(latest, 'week'))) {
          store.delete(id);
          latest = null;
        }
      };
      return request;
    }).then(function () {
      if (latest) index.set(id, meta(latest, 'week'));
      else index.delete(id);
    });
  }

  function migrateLegacy() {
    if (fallback) return Promise.resolve();
    return transact('readwrite', function (store) {
      var request = store.getAll();
      request.onsuccess = function () {
        request.result.forEach(function (rec) {
          if (rec.retention) return;
          // Legacy session clips were on disk. Give the teacher time to review or delete them.
          rec.retention = 'week';
          rec.expiresAt = Date.now() + 7 * DAY;
          rec.legacy = true;
          store.put(rec);
        });
      };
      return request;
    });
  }

  function purgeExpired() {
    var ids = [];
    index.forEach(function (m) { if (expired(m)) ids.push(m.id); });
    if (!ids.length) return Promise.resolve(0);
    var error = null;
    return Promise.all(ids.map(function (id) {
      return deleteExpired(id).catch(function (err) { error = err; });
    })).then(function () {
      if (error) return failed(error);
      Voice.error = '';
      notify();
      return ids.length;
    });
  }
  function periodicPurge() { purgeExpired().catch(function () { /* error is shown in Teacher Corner */ }); }
  function readBuffer(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer();
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(reader.error); };
      reader.readAsArrayBuffer(blob);
    });
  }

  var Voice = {
    RETENTION: RETENTION,
    persistent: true,
    error: '',
    init: function () {
      return openDB().catch(function () { fallback = new Map(); Voice.persistent = false; })
        .then(migrateLegacy).then(all).then(function (records) {
          records.forEach(function (rec) { index.set(rec.id, meta(rec, 'week')); });
          return purgeExpired().catch(function () { /* keep failed deletions indexed for retry */ });
        }).then(function () {
          setInterval(periodicPurge, 60000);
          document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') periodicPurge();
          });
        });
    },
    onChange: function (fn) { listeners.push(fn); },
    has: function (id) { return index.has(id) && !expired(index.get(id)); },
    info: function (id) { return index.get(id) || null; },
    count: function () { return index.size; },
    totalBytes: function () {
      var total = 0;
      index.forEach(function (m) { total += m.size || 0; });
      return total;
    },
    getRetention: getRetention,
    setRetention: function (key) {
      if (!RETENTION[key]) return Promise.resolve();
      try { localStorage.setItem(RETENTION_KEY, key); } catch (e) { /* storage blocked */ }
      notify();
      return Promise.resolve();
    },
    expiresAt: function (id) {
      var m = index.get(id);
      return !m || m.retention === 'session' ? null : m.expiresAt;
    },
    save: function (id, blob, duration, attempt) {
      if (!blob || !/^audio\//.test(blob.type || '')) return Promise.reject(new Error('Not an audio recording.'));
      if (blob.size > 3 * 1024 * 1024) return Promise.reject(new Error('Recording is too large. Keep it under a few seconds.'));
      var previous = index.get(id);
      var key = previous ? previous.retention : getRetention();
      return readBuffer(blob).then(function (data) {
        if (attempt && attempt.canceled) return false;
        // Safari cannot reliably read Blobs back from IndexedDB; store their bytes instead.
        var rec = { id: id, data: data, type: blob.type, size: blob.size,
          duration: duration || 0, createdAt: Date.now(), retention: key };
        var saved;
        if (key === 'session') {
          pageClips.set(id, rec);
          saved = Promise.resolve(true);
        } else saved = put(rec, attempt);
        return saved.then(function (ok) {
          if (!ok) return false;
          if (key !== 'session') pageClips.delete(id);
          index.set(id, meta(rec, key));
          notify();
          return true;
        });
      });
    },
    getBlob: function (id) {
      if (!Voice.has(id)) { periodicPurge(); return Promise.resolve(null); }
      return get(id).then(function (rec) {
        if (!rec) return null;
        return rec.data ? new Blob([rec.data], { type: rec.type }) : rec.blob || null;
      }).catch(function () { return null; });
    },
    remove: function (id) {
      var done = pageClips.has(id) ? Promise.resolve() : removeDisk(id);
      return done.then(function () {
        pageClips.delete(id);
        index.delete(id);
        Voice.error = '';
        notify();
      }).catch(failed);
    },
    removeAll: function () {
      return clearDisk().then(function () {
        pageClips.clear();
        index.clear();
        Voice.error = '';
        notify();
      }).catch(failed);
    },
    purgeExpired: purgeExpired
  };
  PL.Voice = Voice;
})();
