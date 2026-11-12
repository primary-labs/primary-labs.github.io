// Paths and commands in a doc: every path names a file or folder in the repo, every script a
// command runs exists, and flags have quoted names in that script or its local imports.
'use strict';
const path = require('path');
const { resolve, join } = require('./repo');
const { escapeRe } = require('./regex');

// Things docs name on purpose that aren't in the repo: files the voice tool writes to its run
// folders, the git-ignored notes folder, the voice tool's local Python setup, and Hugging Face
// model names (owner/model).
const OUTSIDE = new Set(['manifest.json', 'listen.html', 'review.json', 'takes/', 'notes/']);
const OUTSIDE_PREFIXES = ['.venv/', 'hexgrad/', 'anyspeech/', 'facebook/', 'openai/'];

const EXT = /\.(js|py|css|html|md|json|txt|svg|woff2|mp3|wav|zip|png|sh)$/;
const PROGRAM = /^(node|python[\d.]*|\.venv\/bin\/python[\d.]*)$/;
const SCRIPT = /\.(js|py)$/;

// A single token that reads as a repo path: not a placeholder (<id>), glob, variable, home path,
// URL, flag, colour, CSS class or bare extension.
function isPathLike(t) {
  if (/\s/.test(t) || /[<>*$~{}()=…]|\.\.\.|:\/\/|^[-#@^+/]|^\.[\w-]+$/.test(t)) return false;
  return t.includes('/') || EXT.test(t);
}

const trim = (t) => t.replace(/^["'(]+/, '').replace(/["'),.;:]+$/, '');
const tokens = (cmd) => cmd.match(/"[^"]*"|'[^']*'|\S+/g) || [];

function isOutside(ref) {
  if (OUTSIDE.has(ref) || OUTSIDE.has(path.posix.basename(ref))) return true;
  return OUTSIDE_PREFIXES.some((p) => ref.startsWith(p));
}

function checkPath(repo, doc, ref, cwd = null) {
  if (isOutside(ref)) return [];
  const found = cwd === null ? resolve(repo, doc, ref).length : repo.exists(join(cwd, ref) || '');
  return found ? [] : [`\`${ref}\` not found`];
}

// Flag heuristic only: quoted names can also occur in comments or unrelated strings.
// The --flags a script reads appear in its source as '--name' (argparse, argv.includes) or as
// 'name' (a helper that adds the dashes).
function readsFlag(src, flag) {
  const name = escapeRe(flag.slice(2));
  return new RegExp(`['"]--${name}['"=]|['"]${name}['"]`).test(src);
}

// A script and the local modules it loads, since flags can be parsed in a shared module
// (story_puzzles.py runs monster_math.py's command line).
function sources(repo, file, seen = new Set()) {
  if (seen.has(file) || !repo.isFile(file)) return [];
  seen.add(file);
  const src = repo.read(file);
  const dir = path.posix.dirname(file);
  const local = file.endsWith('.py')
    ? [...src.matchAll(/^\s*(?:import|from)\s+(\w+)/gm)].map((m) => join(dir, m[1] + '.py'))
    : [...src.matchAll(/require\(['"](\.[^'"]+)['"]\)/g)].map((m) => join(dir, m[1].endsWith('.js') ? m[1] : m[1] + '.js'));
  return [src, ...local.filter(Boolean).flatMap((f) => sources(repo, f, seen))];
}

// The scripts a command's script path names: the one in the `cd` folder, or with no `cd`, every
// file the path resolves to.
function scriptsAt(repo, doc, script, cwd) {
  if (cwd === null) return resolve(repo, doc, script).filter(repo.isFile);
  const p = join(cwd, script);
  return p && repo.isFile(p) ? [p] : [];
}

function isCommand(t) {
  return PROGRAM.test(t[0]) || t[0] === 'cd' || (SCRIPT.test(t[0]) && t.length > 1);
}

function checkCommand(repo, doc, cmd) {
  const out = [];
  let cwd = null;
  for (const part of cmd.replace(/\s#.*$/, '').split(/&&|;|\|/)) {
    const t = tokens(part.trim().replace(/^\$\s+/, ''));
    if (!t.length || !isCommand(t)) continue;
    if (t[0] === 'cd') {
      cwd = null;
      if (!t[1] || /[$~<]/.test(t[1])) continue;
      const dir = resolve(repo, doc, t[1].replace(/\/?$/, '/'));
      if (!dir.length) { out.push(`\`cd ${t[1]}\`: no such folder`); break; }
      cwd = dir[0];
      continue;
    }
    if (t.includes('-m')) continue;
    const at = PROGRAM.test(t[0]) ? t.findIndex((x, i) => i > 0 && SCRIPT.test(x)) : 0;
    if (at === -1) {
      // node --test <paths>: the flags are node's own, so only the paths are checked.
      for (const a of t.slice(1).map(trim)) if (isPathLike(a)) out.push(...checkPath(repo, doc, a, cwd));
      continue;
    }
    const script = t[at];
    if (/[<$~]/.test(script)) continue;
    const found = scriptsAt(repo, doc, script, cwd);
    if (!found.length) { out.push(`\`${script}\`: no such script${cwd === null ? '' : ` in ${cwd}/`}`); continue; }
    // With no `cd`, a script path can match one in each lab, and the doc could mean any of them.
    const many = found.length > 1 ? ` (with no \`cd\`, the command matches ${found.length} scripts)` : '';
    const args = t.slice(at + 1);
    for (const flag of args.filter((a) => /^--[a-z][\w-]*/.test(a)).map((a) => a.split('=')[0])) {
      const missing = found.filter((f) => !sources(repo, f).some((src) => readsFlag(src, flag)));
      if (missing.length) out.push(`\`${flag}\` is not an option of ${missing.join(', ')}${many}`);
    }
  }
  return out;
}

// One inline code span: a path, a command, or neither.
function checkSpan(repo, doc, span) {
  const t = tokens(span);
  if (t.length === 1 && isPathLike(span)) return checkPath(repo, doc, span);
  if (t.length && isCommand(t)) return checkCommand(repo, doc, span);
  return [];
}

module.exports = { isPathLike, readsFlag, checkCommand, checkSpan };
