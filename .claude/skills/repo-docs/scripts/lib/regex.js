// Text to match as it is inside a RegExp: a path, a flag name, a class name.
'use strict';

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { escapeRe };
