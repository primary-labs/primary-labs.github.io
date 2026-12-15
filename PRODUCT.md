# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

K–1 classroom teachers, growing to K–2. Students with disabilities and neurodivergent (ASD)
learners are a key group the labs are designed around, not the only audience. The teacher picks a
lab and sets it up (letters, chains, recordings); children use it on a classroom screen or tap
through it on a tablet, whole class, small group or one-on-one. Keyboard use is supported.

The owner builds and reviews the site alone; there is no teacher panel or team.

## Product Purpose

Free reading and math practice for the primary grades that runs in a web browser with nothing to
install or sign up for. Each lab practices a few related skills. No measure of success has been
set.

## Positioning

- **Free, private, no login.** No accounts, ads, analytics or uploads. Custom chains and teacher
  recordings stay in the browser and expire. Each page's CSP and the site tests enforce this.
- **Calm and predictable.** Low-clutter screens, consistent sounds and gentle feedback, so the
  labs work for autistic and special-ed learners as well as typical readers.

## Operating Context

- Projected on a classroom screen at a distance, or used on iPads and other tablets by small hands.
- Audio carries the teaching: letter sounds, words and directions play from bundled clips, a
  teacher's own recordings (Letter Chains), or the device voice as a last resort.
- Labs today: Letter Chains (grade 1 phonics), Sound Boxes (K–1 blending and segmenting), Story
  Puzzles (grade 1 decodable stories), Sentence Builder (grade 1 picture stories, building and
  growing sentences), Monster Math (K–1 add/subtract within 10).

## Capabilities and Constraints

- Static site on GitHub Pages at primary-labs.org. Plain HTML, CSS and browser JavaScript; no build
  step, framework or package manager.
- Strict Content-Security-Policy on every page: no inline code, no outside hosts, `connect-src
  'none'`. Fonts, images and audio are hosted in the repo; audio ships wrapped in `.js` files.
- Phonics audio must carry exactly the right sounds: no added "uh", hard c and g, one consistent
  default voice across labs. The default voice is Kokoro "Heart"; macOS voices are not allowed for
  shipped audio.
- Each lab names the NYS Next Generation standards it covers.
- Recording storage keys and database names must not change.
- Scope is growing to grade 2 (reading and math). No grade 2 lab exists yet.

## Brand Commitments

- The name is always written **Primary Labs**.
- Copy is short and plain, for teachers and young kids. It never names tools or tech (AI, Kokoro,
  open-source, file formats); the default voice is "a computer voice".
- Existing assets: the flask brand mark (inline SVG in `index.html`), `assets/favicon.svg`, and the
  Andika typeface in `assets/fonts/`.

## Evidence on Hand

- Five working labs and a live Letter Chains demo on the home page.
- No testimonials, usage numbers, school partners or research claims exist. Don't invent them.

## Product Principles

1. Privacy is structural: if a feature needs a server, an account or an upload, it doesn't ship.
2. The activity is the screen. Everything around it stays quiet and predictable.
3. A correct, consistent sound matters more than a clever interaction.
4. Teachers can start in seconds: no setup they didn't ask for, no sign-up.
5. Every new lab looks and behaves like the others.

## Accessibility & Inclusion

- Designed with students with disabilities and neurodivergent (ASD) learners in mind: predictable
  layouts, no sudden or harsh sounds, motion only as feedback and off under reduced motion.
- Large tap targets, an obvious focus ring, full keyboard use, and a typeface with single-story a
  and g for early readers.
- Audio must start inside a tap so it works in Safari on iPhone and iPad.
