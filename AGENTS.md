# AGENTS.md

Primary Labs is a free set of K–2 reading and math activities ("labs") that run in a web browser.
It is a static site served by GitHub Pages at primary-labs.org (`CNAME`, `.nojekyll`). There is no
build step, no package manager, and no framework.

Consider students with disabilities and neurodivergent (ASD) learners. Clear, predictable
screens and clean, consistent sounds matter more here than visual flair.

Read `DESIGN.md` before changing how any page looks.

## Layout

```
index.html                 home page
assets/                    shared: primary-labs.css (design system), fonts, favicon; home's site.css, home.js, lab-filter.js;
                           sound/, the clip player every lab loads (window.LabSound)
labs/letter-chaining/      Letter Chains: grade 1 phonics (window.PL)
labs/monster-math/         Monster Math: K–1 add/subtract within 10 (window.MM)
labs/story-puzzles/        Story Puzzles: grade 1 decodable stories with picture pieces (window.SP)
labs/sound-boxes/          Sound Boxes: K–1 blending and segmenting with sound boxes (window.SB)
labs/sentence-builder/     Sentence Builder: grade 1 picture stories, building and growing sentences (window.SN)
tools/audio-provenance.js  verifies phrase text and audio digests before wrapping
tools/serve.js             preview server with caching off
tools/browser/             headless Chromium and Firefox checks of every page (Playwright, dev only)
tools/voice/               makes every lab's default voice clips with Kokoro (Python, build time only)
test/                      site-wide checks for every page, the home page's lab list, and the shared clip player
DESIGN.md                  the design language
```

Each lab has its own `index.html`, `css/`, `js/`, `assets/`, `tools/`, `test/`, and a `README.md`,
and loads the shared stylesheet, fonts, and favicon from the root `assets/`. Read the lab's README
before changing it, and keep it up to date when behavior, files, or commands change. The `repo-docs`
skill (`.claude/skills/repo-docs/SKILL.md`) finds the docs a change touches and checks them.

## Hard rules

These protect student and teacher privacy. Don't loosen them.

- **Strict Content-Security-Policy on every page** (a `<meta http-equiv>` tag): `connect-src 'none'`,
  `script-src 'self'`, `style-src 'self'`, no `unsafe-*`, no outside hosts.
- **No inline code.** No `<script>` bodies, `<style>` tags, `style=` attributes, or `on*=` handlers in
  HTML, and no JS that writes them into markup. No `eval` or `new Function`.
- **Nothing loads from another site.** Fonts, images, and audio are hosted in the repo (fonts only
  in `assets/fonts/`). No `fetch`, analytics, CDNs, or Google Fonts.
- **Audio ships as `.js` files.** Because `connect-src 'none'` blocks downloads, each clip is wrapped
  in a script by the lab's `tools/build-audio.js`. After adding or replacing a `.wav`/`.mp3`, run
  `node tools/build-audio.js` from that lab's folder.
- **Teacher recordings stay on the device** (memory for this page, or IndexedDB with expiry).
  Never add upload or sync.
  Don't rename storage keys or database names (e.g. `primary-labs-letter-chains`); that would orphan
  saved recordings.

## Code style

- Plain browser JavaScript: one IIFE per file with `'use strict'`, attached to the lab's global
  namespace (`window.PL`, `window.MM`, `window.SP`, `window.SB`, `window.SN`), or `window.LabSound` for
  the shared clip player in `assets/sound/`. Scripts load in order through `<script src>` tags. No ES
  modules, bundlers, or dependencies.
- Each lab's `js/sound.js` is a thin layer over `assets/sound/` that keeps only what is the lab's own
  (where its clips are, the pause between lines, its sound effects). A fix to loading or playing clips
  goes in `assets/sound/`, so every lab gets it.
- Node is used only for tools and tests (`node:test`, no npm packages). The one exception is
  Playwright in `tools/browser/`, installed in that folder and ignored by git; the site and the
  `node --test` suite never load it.
- Match the existing file's style. Keep comments short and plain.

## Content and copy

- Always write the name as **Primary Labs** in user-facing text.
- Copy is short and plain, written for teachers and young kids. It never names tools or tech
  (Kokoro, AI, open-source, file formats): the default voice is "a computer voice". Those details
  belong in the READMEs.
- Each lab names the NYS Next Generation standards it covers in four places: its README, the page's
  `<meta name="description">`, its home page entry, and the Standards section of its teacher notes.

## Voice and phonemes

The labs teach phonics, so audio must carry exactly the right sounds:

- Letter sounds have no added "uh" (/t/, not "tuh"). C and g are always hard. Short o is the "ah" of
  dot, so dog and dot share a vowel. Nonsense words follow the same rules ("cit" is /kɪt/).
- Playback order: teacher recording (Letter Chains only), then bundled clip, then the device voice as
  a last resort.
- Default clips for every lab are made with Kokoro-82M ("Heart" voice, `af_heart`);
  `tools/voice/README.md` says how they are made and checked. Sound Boxes makes only its directions
  and copies its letter sounds and words from Letter Chains.
- A person listens only to the clips the checks can't clear, and the owner hears every letter sound.
  A sound they haven't flagged is assumed right, and a remade one ships only with their pick.
- To make, remake, check or ship clips, use the `voice` skill (`.claude/skills/voice/SKILL.md`).
  Every lab ships MP3: letter sounds at 128 kbps, everything else at 96.
- Don't use macOS voices (Samantha etc.) for shipped audio: Apple allows them for personal use only.

Python tooling lives in `tools/voice/` (Python 3.12 venv in `.venv/`, ignored by git). On this
machine `pip`/`uv` are wrapped by a malware scanner: activate the venv and call the bare command
names (`pip install ...`, `uv pip install ...`), not `.venv/bin/pip`.

## Running and testing

```sh
node tools/serve.js                # preview with caching off, then open http://localhost:8000
node --test test/ labs/monster-math/test/ labs/story-puzzles/test/ labs/letter-chaining/test/ labs/sound-boxes/test/ labs/sentence-builder/test/
cd tools/voice && .venv/bin/python -m unittest   # voice tool tests (needs its venv)
node .claude/skills/repo-docs/scripts/check_all.js   # doc checks (repo-docs skill)
node tools/browser/check-pages.js  # every page in Chromium and Firefox at 390px and desktop
```

`check-pages.js` needs Playwright once: `cd tools/browser && npm install && npx playwright install
chromium firefox`. It lists script errors, console errors and warnings, and blocked or failed loads,
and saves full-page screenshots (where, it prints). Name pages to check only those
(`node tools/browser/check-pages.js home sentence-builder`).

- Microphone recording needs https or localhost.
- Check changes in Safari on iPhone/iPad when touching audio: audio must start during a tap
  (`touchend`/`click`), and recordings are stored as ArrayBuffers, not Blobs, because iOS Safari
  can't reliably read Blobs back from IndexedDB. Swapping clips for new MP3s at the same bitrate
  doesn't need this check.
- `test/site.test.js` compares every page's CSP directives and checks inline code, literal outside
  URLs, linked files, common network APIs and dynamic loading patterns. It checks that page CSS
  leaves shared tokens and classes alone, every lab has the shared teacher notes, and page text names
  no tools (Kokoro, AI, open-source, MP3...). Static checks do not trace arbitrary resource data flow or check motion, actual tap
  targets, colors or layout. Each lab's README says what its own tests cover; test the activities
  by hand in the browser.
- After a visual change, run `check-pages.js`, look at its screenshots, and Tab through each page.

## Adding a lab

1. Create `labs/<slug>/` with its own `index.html` (copy an existing lab's CSP), `css/`, `js/`,
   `test/` and `README.md`. The `repo-docs` skill says what the README covers and how to write it.
2. Style it with the "Styling a new lab" checklist in `DESIGN.md`.
3. Add it to the `lab-list` in the root `index.html` (grade · subject · standards, one-line
   description), with `data-grade` (`k`, `1`, `2`) and `data-subject` (`reading`, `math`) for the
   home page filter. A new subject also needs a button in the filter.
4. Name its standards in the four places under "Content and copy", written the way the `repo-docs`
   skill shows.
5. In this file, add the lab's line to the Layout list, its `window.<NS>` under Code style, and its
   `labs/<slug>/test/` folder to the `node --test` command.
6. If it has audio, follow "A new lab with audio" in the `voice` skill. Its `index.html` loads
   `../../assets/sound/output.js`, `device-voice.js`, `playback.js`, `clips.js` and `lines.js`, then
   `js/sound.js`, then `assets/audio/index.js`; copy Story Puzzles' `js/sound.js` and its
   `test/sound.test.js`.
7. Add it to every other list of the labs, mostly in the voice docs. Search the docs and skills for
   an existing lab's name, folder and voice script (Story Puzzles, `story-puzzles`, `story_puzzles`).
8. Run `node --test test/ labs/<slug>/test/` (the site-wide checks find the new page on their own)
   and `node .claude/skills/repo-docs/scripts/check_all.js`, and fix what they find.

## Git

Commit messages are short and simple (e.g. "Add Monster Math lab"), with no body unless needed and
no co-author or AI attribution lines. Commit or push only when asked.
