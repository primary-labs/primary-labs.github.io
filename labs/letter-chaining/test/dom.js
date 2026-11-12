'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function page() {
  const listeners = {};
  let document;
  class Element {
    constructor(tag) {
      this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null;
      this.attributes = {}; this.dataset = {}; this.className = ''; this.hidden = false;
      this.disabled = false; this.listeners = {}; this.style = { setProperty() {} }; this.text = '';
      this.classList = {
        contains: (c) => this.className.split(/\s+/).includes(c),
        add: (...cs) => { this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean), ...cs])].join(' '); },
        remove: (...cs) => { this.className = this.className.split(/\s+/).filter((c) => !cs.includes(c)).join(' '); },
        toggle: (c, force) => { const on = force === undefined ? !this.classList.contains(c) : force; this.classList[on ? 'add' : 'remove'](c); return on; }
      };
    }
    set textContent(text) { this.children.forEach((c) => c.parentNode = null); this.children = []; this.text = String(text); }
    get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); }
    set innerHTML(html) { this.textContent = ''; this.html = html; }
    get innerHTML() { return this.html || ''; }
    get firstChild() { return this.children[0] || null; }
    get isConnected() { return document.body.contains(this); }
    appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
    setAttribute(key, value) {
      this.attributes[key] = String(value);
      if (key === 'id') this.id = String(value);
      if (key === 'class') this.className = String(value);
      if (key.startsWith('data-')) this.dataset[key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = String(value);
    }
    getAttribute(key) {
      if (key === 'class') return this.className;
      if (key.startsWith('data-')) return this.dataset[key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] ?? null;
      return this.attributes[key] ?? null;
    }
    matches(selector) {
      const parts = selector.trim().split(/\s+(?=(?:[^"]*"[^"]*")*[^"]*$)/);
      if (parts.length > 1) {
        if (!this.matches(parts.pop())) return false;
        let parent = this.parentNode;
        while (parts.length) {
          const part = parts.pop();
          while (parent && !parent.matches(part)) parent = parent.parentNode;
          if (!parent) return false;
          parent = parent.parentNode;
        }
        return true;
      }
      let no = false;
      selector = selector.replace(/:not\(([^)]+)\)/g, (_, s) => { no ||= this.matches(s); return ''; });
      if (no) return false;
      if (selector.includes(':disabled') && !this.disabled) return false;
      selector = selector.replace(':disabled', '');
      if (selector.includes(':focus-visible')) return document.activeElement === this;
      const tag = selector.match(/^[a-z][\w-]*/i);
      if (tag && this.tagName !== tag[0].toUpperCase()) return false;
      const id = selector.match(/#([\w-]+)/);
      if (id && this.id !== id[1]) return false;
      for (const [, c] of selector.matchAll(/\.([\w-]+)/g)) if (!this.classList.contains(c)) return false;
      for (const [, key, value] of selector.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) {
        const actual = this.getAttribute(key);
        if (actual === null || (value !== undefined && actual !== value)) return false;
      }
      return true;
    }
    querySelectorAll(selector) {
      const selectors = selector.split(',').map((s) => s.trim());
      const result = [];
      const visit = (node) => node.children.forEach((child) => {
        if (selectors.some((s) => child.matches(s))) result.push(child);
        visit(child);
      });
      visit(this); return result;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    closest(selector) { for (let e = this; e; e = e.parentNode) if (e.matches(selector)) return e; return null; }
    contains(node) { return node === this || this.children.some((c) => c.contains(node)); }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    emit(type, extra = {}) {
      const event = { type, target: this, currentTarget: this, detail: 0, preventDefault() {}, ...extra };
      if (this['on' + type]) this['on' + type](event);
      (this.listeners[type] || []).forEach((fn) => fn(event));
    }
    focus() { document.activeElement = this; }
    scrollIntoView() {}
    getBoundingClientRect() { const left = +(this.dataset.i || 0) * 160; return { left, right: left + 120, top: 0, bottom: 120, width: 120, height: 120 }; }
    remove() {
      if (!this.parentNode) return;
      if (this.contains(document.activeElement)) document.activeElement = document.body;
      this.parentNode.children = this.parentNode.children.filter((c) => c !== this); this.parentNode = null;
    }
    replaceWith(node) {
      const parent = this.parentNode, i = parent.children.indexOf(this);
      this.remove(); parent.children.splice(i, 0, node); node.parentNode = parent;
    }
    insertAdjacentHTML(position, html) {
      const el = new Element('span');
      el.className = (html.match(/class="([^"]+)"/) || [0, ''])[1]; this.appendChild(el);
    }
  }
  document = {
    body: new Element('body'), activeElement: null,
    createElement: (tag) => new Element(tag), createTextNode: (text) => { const e = new Element('text'); e.textContent = text; return e; },
    getElementById: (id) => document.body.querySelector('#' + id),
    querySelector: (s) => document.body.querySelector(s), querySelectorAll: (s) => document.body.querySelectorAll(s),
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    emit(type, event) { (listeners[type] || []).forEach((fn) => fn(event)); }
  };
  document.activeElement = document.body;
  function add(tag, id, parent = document.body, cls = '') {
    const el = document.createElement(tag); el.setAttribute('id', id); el.className = cls; parent.appendChild(el); return el;
  }
  let now = 0, serial = 0;
  const timers = new Map();
  const calls = [];
  const Sound = {
    say: (id) => { calls.push(id); return Promise.resolve(true); },
    sayAll: (ids, each) => { calls.push(...ids); if (each) ids.forEach(each); return Promise.resolve(true); },
    stop() {}, preload() {}, preloadAll() {}, sfxOn: () => true, setSfx() {}, setAvailabilityHandler(fn) { this.availability = fn; },
    sfx: Object.fromEntries(['click', 'boing', 'beep', 'chomp', 'zap', 'oops', 'count', 'yay', 'snap', 'soft'].map((k) => [k, () => {}]))
  };
  const sandbox = { document, console, Promise, Set, Map, location: { hash: '' }, history: { replaceState() {} },
    Date: class extends Date { static now() { return now; } },
    setTimeout(fn, ms) { const id = ++serial; timers.set(id, { fn, at: now + ms }); return id; }, clearTimeout(id) { timers.delete(id); },
    matchMedia: () => ({ matches: false }), addEventListener() {}, getComputedStyle: () => ({ position: 'static', transform: 'none' }) };
  sandbox.window = sandbox;
  const context = vm.createContext(sandbox);
  function load(root, ...files) { for (const file of files) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file }); }
  async function tick(ms) {
    const end = now + ms;
    for (;;) {
      const next = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      now = next[1].at; timers.delete(next[0]); next[1].fn();
      for (let i = 0; i < 10; i++) await Promise.resolve();
    }
    now = end;
  }
  return { document, add, sandbox, Sound, calls, load, tick };
}
module.exports = page;
