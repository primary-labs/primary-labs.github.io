'use strict';

const POLICY = {
  'default-src': ["'self'"], 'script-src': ["'self'"], 'style-src': ["'self'"],
  'img-src': ["'self'", 'data:'], 'font-src': ["'self'"], 'connect-src': ["'none'"],
  'object-src': ["'none'"], 'base-uri': ["'none'"], 'form-action': ["'none'"], 'frame-src': ["'none'"]
};

function policyProblems(csp, page = 'home') {
  const expected = { ...POLICY };
  if (page !== 'home') {
    expected['media-src'] = page === 'letter-chaining' ? ["'self'", 'blob:'] : ["'self'"];
    expected['worker-src'] = ["'none'"];
    expected['manifest-src'] = ["'none'"];
  }
  if (page === 'letter-chaining') expected['img-src'] = ["'self'", 'data:', 'blob:'];
  const directives = new Map();
  const errors = [];
  for (const part of csp.split(';').map((p) => p.trim()).filter(Boolean)) {
    const [name, ...values] = part.split(/\s+/);
    if (directives.has(name)) errors.push('Duplicate directive: ' + name);
    directives.set(name, values);
  }
  for (const [name, values] of Object.entries(expected)) {
    const actual = directives.get(name);
    if (!actual || actual.slice().sort().join(' ') !== values.slice().sort().join(' ')) errors.push('Unexpected sources: ' + name);
  }
  for (const name of directives.keys()) if (!expected[name]) errors.push('Unexpected directive: ' + name);
  return errors;
}

// These source checks cover the loading patterns used here, not arbitrary JavaScript data flow.
function resourceProblems(src) {
  const errors = [];
  if (/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|importScripts)\s*\(|\b(?:sendBeacon|serviceWorker)\b/.test(src)) {
    errors.push('Network API');
  }
  if (/(?:\.\s*(?:src|href)\s*=|\bsetAttribute\s*\(\s*['"](?:src|href)['"]\s*,|\bnew\s+(?:Audio|Worker|SharedWorker)\s*\()\s*['"](?:https?:|\/\/)/i.test(src)) {
    errors.push('External resource assignment');
  }
  if (/@import\b|\bimport\s*\(/.test(src)) errors.push('Dynamic import');
  return errors;
}

module.exports = { policyProblems, resourceProblems };
