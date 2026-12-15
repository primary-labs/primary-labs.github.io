#!/usr/bin/env node
/* Primary Labs · opens every page in headless Chromium and Firefox at 390px and desktop width,
   lists anything that went wrong (script errors, console errors and warnings, blocked or failed
   loads) and saves a full-page screenshot of each.

     node tools/browser/check-pages.js [page ...] [--out DIR]

   A page is home or a lab's folder name (sentence-builder); with none, every page is checked.
   Screenshots go to DIR, by default primary-labs-pages in the system's temp folder, named
   <browser>-<page>-<width>.png. It serves the site itself on a free port, and exits 1 if any page
   had a problem. Setup is in AGENTS.md, under Running and testing. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium, firefox } = require('playwright');
const { start } = require('../serve');

const ROOT = path.join(__dirname, '..', '..');
const WIDTHS = [390, 1280];
const SETTLE = 800; // ms after load, for the first render and opening animations

/* Every page as [name, path from the site root]. */
function allPages() {
  const labs = fs.readdirSync(path.join(ROOT, 'labs'))
    .filter((d) => fs.existsSync(path.join(ROOT, 'labs', d, 'index.html')))
    .sort()
    .map((d) => [d, 'labs/' + d + '/']);
  return [['home', ''], ...labs];
}

function parseArgs(argv) {
  const out = { names: [], dir: path.join(os.tmpdir(), 'primary-labs-pages') };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') out.dir = path.resolve(argv[++i]);
    else out.names.push(argv[i].replace(/^labs\//, '').replace(/\/$/, ''));
  }
  return out;
}

/* Loads url at width in a fresh page and resolves with what went wrong and a screenshot. */
async function visit(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const problems = [];
  page.on('pageerror', (err) => problems.push('script error: ' + err.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push('console ' + m.type() + ': ' + m.text());
  });
  page.on('requestfailed', (r) => problems.push('could not load ' + r.url() + ': ' + r.failure().errorText));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(r.status() + ' for ' + r.url()); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(SETTLE);
  const png = await page.screenshot({ fullPage: true });
  await page.close();
  return { problems, png };
}

async function checkIn(type, base, pages, dir) {
  const browser = await type.launch();
  const results = [];
  try {
    for (const [name, page] of pages) {
      for (const width of WIDTHS) {
        const { problems, png } = await visit(browser, base + page, width);
        fs.writeFileSync(path.join(dir, type.name() + '-' + name + '-' + width + '.png'), png);
        results.push({ browser: type.name(), name, width, problems });
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const known = allPages();
  const unknown = args.names.filter((n) => !known.some(([name]) => name === n));
  if (unknown.length) {
    console.error('No such page: ' + unknown.join(', ') + '. Pages: ' + known.map(([n]) => n).join(', '));
    process.exit(2);
  }
  const pages = args.names.length ? known.filter(([n]) => args.names.includes(n)) : known;
  fs.mkdirSync(args.dir, { recursive: true });

  const server = await start(0, '127.0.0.1');
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  let results;
  try {
    results = (await Promise.all([chromium, firefox].map((type) => checkIn(type, base, pages, args.dir)))).flat();
  } finally {
    server.closeAllConnections();
    server.close();
  }

  let bad = 0;
  for (const r of results) {
    const label = r.browser.padEnd(9) + r.name + ' at ' + r.width + 'px';
    if (!r.problems.length) { console.log('ok   ' + label); continue; }
    bad++;
    console.log('FAIL ' + label);
    for (const p of new Set(r.problems)) console.log('       ' + p);
  }
  console.log('\nScreenshots in ' + args.dir);
  process.exitCode = bad ? 1 : 0;
}

main().catch((err) => { console.error(err.message); process.exit(1); });
