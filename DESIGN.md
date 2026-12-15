# Primary Labs design language

Every page looks and behaves like Letter Chains. The shared tokens and classes below are in
`assets/primary-labs.css`. `test/site.test.js` checks some of these rules (`AGENTS.md` says which);
check the rest by hand.

## Principles

1. **Color carries information.** There are few colors, and each has one meaning (see the table
   below). No lab uses yellow or green to mean anything else, with one exception named under Colors.
2. **Warm, calm surroundings.** A cream page, white cards with a soft shadow, and beige lines. The
   space around the activity stays quiet so the activity stands out.
3. **Big and tappable.** Tap targets are at least 44px. Standard `.btn` buttons and segmented
   buttons are at least 48px; radio labels, icon buttons and pills can be 44px. The teacher-only `.btn--sm`
   exception is 40px. Primary and listen buttons have a darker bottom edge that presses down on
   tap. Secondary buttons use a border without that edge.
4. **One typeface.** Andika, which has single-story a and g for early readers. Bold (700) for
   anything a child taps or reads. 18px body text, and very large letters and numbers in the activity.
5. **An obvious focus ring.** A white-and-ink double ring on everything focusable. It always wins
   over a button's own shadow.
6. **Motion only as feedback.** Things move because a child just did something, or to point at the
   next step. A movement lasts 0.6 seconds or less and plays once, and all motion is off when the
   device asks for reduced motion. A moving hint then stays on screen as a still ring, so the child
   still sees where to tap. Only these run longer or repeat:
   - Letter Chains' hints: the yellow ring around the right spot (1.4 s), and the glowing letter,
     which pulses until the child's next tap
   - celebrations: Letter Chains' confetti at the end of a chain or Sound Spy (up to 3 s), and
     Monster Math's dance after a right answer (about 2 s)
   - the arrow that sweeps under a word in Letter Chains while kids say it fast (0.7 s)
   - Letter Chains' Teacher Corner: the "Hold to open" fill (1.2 s) and the pulse on the record
     button while recording

   Letter Chains' start page also plays its cat-to-dog demo once, without a tap.
7. **Drawn icons for controls.** Buttons use simple SVG icons drawn in `currentColor` (speaker,
   bell, play). Emoji are fine as pictures inside content (Letter Chains' word pictures), not as
   control icons. Emoji keep their own colors and can vanish on a selected button.

Light theme only. Every page sets `<meta name="theme-color" content="#FFF8EC">`.

## Colors

| Token | Value | Used for |
| --- | --- | --- |
| `--bg` | `#FFF8EC` | page background |
| `--bg-deep` | `#FBEFD9` | hover, wells, page bands |
| `--surface` | `#FFFFFF` | cards and panels |
| `--line` | `#EADFC9` | borders and dividers |
| `--ink` | `#1F2A44` | text, main button, the chosen option in a control |
| `--ink-soft` | `#4A5672` | secondary text |
| `--yellow` / `-dark` / `-soft` | `#FFC93C` / `#C99208` / `#FFF1C7` | look here: what's playing, what to change, what changed |
| `--green` / `-soft` | `#1F8A3B` / `#DDF3E3` | correct, done, saved |
| `--danger` | `#B42318` | destructive teacher actions only (delete) |
| `--vowel` / `-dark` / `-soft` | `#C93C20` / `#8F2914` / `#FDE4DD` | vowel (reading labs only) |
| `--consonant` / `-dark` / `-soft` | `#2160B0` / `#153F76` / `#DDEBFB` | consonant (reading labs only) |

A lab may add colors for its content and keeps them in its own CSS: Monster Math's monster and
robot groups and its red X (`--cross`), Letter Chains' traffic-light lamps (`--go`, `--slow`,
`--stop`, copied in the home page's sample), and Sentence Builder's slot colors (`--job-who` and the rest), which stay clear of yellow,
green, red and blue. The lamps are the one exception to the yellow and green rule: green, yellow and red mark
the beginning, middle and end sound.

## Typography

- `--font`: Andika, then Trebuchet MS and the system font. Body 18px (17px under 420px wide), line
  height 1.5.

## Shape and depth

- Corners: `--radius-sm` 14px (wells, inputs), `--radius` 22px (cards), `--radius-lg` 32px (the
  activity panel). Buttons, pills and nav links use 999px, and icon buttons and pill numbers 50%. Small parts
  of shared controls use their own sizes: 10px for the skip link, 12px for segmented options and the
  focus ring, 16px for the toast, 18px for the segmented frame. Lab parts such as tiles set their own.
- `--shadow` for cards and panels. Pressable buttons get a key edge: `0 4px 0` of a darker shade,
  `0 2px 0` while pressed.
- `--focus`: the double ring. `--page`: content width, 1120px, with 16px side padding.

## Page frame

- **Header** on every page: the Primary Labs mark and name (links to the site home), then on lab
  pages a `· Lab Name` title, then the lab's nav and tools on the right. The title links to the lab's
  start when the lab has more than one view; otherwise it is plain text. Under 1040px wide, a header
  with a lab title shows the mark without the brand name, so the lab's tabs fit on tablets. Under
  720px the nav gets its own row and the header stops being sticky. Check the header at 768px too.
- **Footer**: light, with a top border, "Primary Labs" in bold and one short line.

## Shared components

| Class | Use it for |
| --- | --- |
| `.site-header`, `.header-inner`, `.brand`, `.brand-mark`, `.brand-name`, `.lab-title`, `.site-nav` | the page header |
| `.btn` + `--primary` | the one main action on screen (dark ink) |
| `.btn--listen` | "Hear it" actions (yellow: look here) |
| `.btn--ghost`, `.btn--tool` | secondary actions |
| `.btn--danger` | delete, in teacher areas only |
| `.btn--big`, `.btn--sm` | size modifiers; `.btn-icon` holds an SVG inside a button |
| `.icon-btn` | round icon button (sound, mute); `.is-muted` for its off state |
| `.icon-btn--danger` | a red `.icon-btn` for delete, in teacher areas only (Letter Chains' trash buttons) |
| `.panel` | the main activity surface (radius 32) |
| `.card` | teacher and info blocks (radius 22) |
| `.segmented` | one choice out of a few: radio labels (`.seg`) or buttons with `aria-pressed` |
| `.pill`, `.pill-num` | a row of choices, like chain pickers |
| `.note` | a yellow callout |
| `.fine` | small print |
| `.site-footer`, `.footer-brand` | the footer |
| `.toast` | a short status message at the bottom |
| `.sr-only`, `.skip-link` | accessibility helpers |
| `.teachers` and its `teachers-` parts | every lab's "For teachers" notes: a closed `<details>` under the activity with How to use it, Standards and Tips, in that order. Mostly text; links in it are ink, since blue means consonant. A setting may sit here only if changing it never throws away a student's work (Sentence Builder's length setting); other settings go on the activity or behind a teacher gate |

Shared animations: `pop`, `shake`, `bounce`, `rise`. `toast-in` belongs to `.toast`.

```html
<button type="button" class="btn btn--primary btn--big">Next one</button>
<button type="button" class="icon-btn" aria-label="Sound effects"><svg viewBox="0 0 24 24">…</svg></button>
<div class="segmented" role="group" aria-label="Numbers">
  <button type="button" aria-pressed="true">up to 5</button>
  <button type="button" aria-pressed="false">up to 10</button>
</div>
```

The teacher notes, closed by default. Lab-only sections (Sound Boxes' picture words) go between them.

```html
<details class="teachers">
  <summary class="teachers-toggle">
    <svg class="teachers-chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false">…</svg>
    <h2 class="teachers-title">For teachers</h2>
    <span class="teachers-hint">How to use it, standards and tips</span>
  </summary>
  <div class="card teachers-body">
    <p class="teachers-lede">What the lab practices, in two or three sentences.</p>
    <h3>How to use it</h3>
    <ol class="teachers-steps"><li><strong>Read.</strong> …</li></ol>
    <h3>Standards</h3>
    <div class="teachers-standards">
      <div class="teachers-standard">
        <p class="teachers-standard-code">1RF3c</p>
        <blockquote>Decode regularly spelled one-syllable words.</blockquote>
        <p><strong>Where:</strong> …</p>
      </div>
    </div>
    <h3>Tips</h3>
    <ul class="teachers-list"><li>…</li></ul>
  </div>
</details>
```

## Rules for page CSS

Each page loads `primary-labs.css` first, then its own stylesheet. The page stylesheet:

- doesn't define shared tokens, `@font-face`, or `prefers-color-scheme` styles;
- doesn't restyle shared classes. Give lab parts their own class names. Adjusting a shared class
  inside the lab's own component is fine (`.btn--rec .btn-icon`); `.btn { … }` is not;
- may add its own tokens (`--tile`, `--monA`) and its own modifiers (`.btn--rec`).

## Styling a new lab

1. Link `../../assets/primary-labs.css` before the lab's own stylesheet. Point the favicon and font preload
   at `../../assets/`.
2. Set `theme-color` to `#FFF8EC`.
3. Use the shared header with a `.lab-title`.
4. Put the activity on a `.panel`. Use `.btn--primary` for the one main action.
5. Use yellow only for "look here" and green only for "correct". Red and blue mean vowel and
   consonant, and only in reading labs.
6. Use drawn SVG icons for controls, not emoji.
7. Put the teacher notes under the activity (see Shared components). `test/site.test.js` checks that
   every lab has them.
8. Run `node --test test/`, then look at the page at 390px and desktop widths, and Tab through it.
