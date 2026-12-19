# Monster Math · Primary Labs

Adding and subtracting within 10 by counting monsters or robots, for kindergarten and grade 1.
It is aligned to NYS Next Generation Mathematics standards:

- **NY-K.OA.2a**: Add and subtract within 10.
- **NY-K.CC.4**: Understand the relationship between numbers and quantities up to 20; connect counting to cardinality.
- **NY-1.OA.5**: Relate counting to addition and subtraction.

## How it plays

| Setting | What kids do |
| --- | --- |
| **Add** | Two groups of friends. Tap each one to count it (it gets a number badge), then pick the total from three answers. |
| **Minus** | One group. Tap friends to cross them out. The answers unlock once the right number is crossed out. Tap a crossed friend to undo, even after the answers unlock. Undo clears counting badges and locks answers again. Then count the ones left and pick the answer. |
| **Friends** | Monsters or robots. Same problems, different pictures and sound effects. |
| **Numbers** | Up to 5, or up to 10. |

A wrong answer is greyed out and the count resets, with a prompt to count again. A right answer earns a star and the friends dance. The speaker button repeats the problem and the instruction. The bell button turns the sound effects on and off (speech stays on).

The page's "For teachers" notes, closed under the activity, say how to use it and where each standard is practiced.

Reading is left to Letter Chains.

## Running it

No build step and no dependencies. Serve the site root (`node tools/serve.js`) and visit http://localhost:8000/labs/monster-math/, or open `index.html` directly.

## Editing content

- **Spoken lines**: `js/phrases.js` builds every line from a few patterns, most of them in loops. Each line has an id (its clip's file name), `say` (what is spoken, in number words, never digits) and `show` (the same line for the screen, with digits where the pattern gives them). One pattern can make many lines: "Yes! Five minus two is three!" is one line per problem, 90 in all. Every line a change touches needs a new clip (see Voice).
- **Problems**: `MM.Problems.all` in `js/problems.js` lists the problems for each setting. Add: both numbers at least 1, and a sum up to the Numbers setting (5 or 10, from the buttons in `index.html`). Minus: start at 2 or more, up to the Numbers setting, and take away at least 1, so at least 1 is left. `MM.Problems.choices` picks the answer and two close numbers from 0 to 10, smallest first. If you change which problems can come up, change the loops in `js/phrases.js` to match; the tests check that every problem up to 10 has its `problem-`, `yes-` and `solved-` lines.
- **Cheers**: `CHEERS` in `js/app.js` lists the words shown after a right answer, one at random. They are on screen only, so they need no clips.
- **Pictures**: `js/art.js` draws each monster and robot with three faces, and the X. Their colors are `--monA`, `--monB`, `--robA`, `--robB` and `--cross` in `css/styles.css`.
- **Sound effects** are tones the page makes as it plays (`sfx` in `js/sound.js`), so there are no files to replace.

## Voice

Every spoken line has an id in `js/phrases.js` (for example `problem-add-3-2` → "three plus two"), and every line plays from a clip in `assets/audio/phrases/`. The page doesn't rely on the device's built-in voice, so it sounds the same on every computer. That voice is used only if a clip fails to load, or for a new line that has no clip yet.

The clip player is shared by every lab (`../../assets/sound/`): it loads and plays the clips, retries a failed download once straight away, and falls back to the device voice. `js/sound.js` keeps what is Monster Math's own: where the clips are, the 150 ms pause between lines, going on to the next line when one can't play, the sound effects and their on/off setting. It does not download every clip in the background, as some labs do: about 9 MB is too much for school Wi-Fi, so each problem's lines are loaded when it comes up.

**The clips are computer-generated**, with the "Heart" voice of Kokoro-82M, the same open-source voice model (Apache-2.0) as Letter Chains. They were made ahead of time and checked with word recognition, approximate phoneme comparisons and checks for pauses or clipped endings. The phoneme comparison tolerates some recognizer variation; passing does not guarantee exact pronunciation. Unresolved short i/e/a distinctions need listening rather than an automatic remake. `../../tools/voice/README.md` explains how. Don't use macOS voices: Apple allows them for personal use only.

- After adding or changing a line in `js/phrases.js`, make its clip with `../../tools/voice/monster_math.py --only <id>` (see its README, or the `voice` skill), copy the MP3 into `assets/audio/phrases/`, and run `node tools/build-audio.js`. The tests fail until every line has a clip, and every clip is a 96 kbps MP3.
- `node tools/list-phrases.js` prints every id and its text as JSON. The voice tool reads this.
- `node tools/list-phrases.js --readme` rewrites `assets/audio/README.md`, the clip list.
- `node tools/build-audio.js` wraps each clip in a `.js` file (the security policy, `connect-src 'none'`, stops scripts from downloading files) and updates `assets/audio/index.js`, the list of clips that exist.

## Tests

```sh
node --test labs/monster-math/test/
```

Interaction fixtures cover changing friends, repeated settings, subtraction undo and keyboard recovery after a wrong answer or Next. They also check problem generation (ranges, answer choices, no problem twice in a row), that every line has a phrase and every phrase has a clip, the clip player (a clip that fails to download plays once the connection is back, so the device voice is only a stopgap), the audio tools, and the control icons. The site's security and design rules are checked for every page by `node --test test/` at the repo root.

## Files

```
index.html             page shell and the teacher notes
css/styles.css         styles for this lab (shared look: ../../assets/primary-labs.css, see DESIGN.md)
js/phrases.js          every spoken line: id, spoken text, on-screen text
js/problems.js         problems and answer choices
js/sound.js            the lab's lines and sound effects, over the shared clip player (../../assets/sound/)
js/art.js              monster and robot drawings, the red X, control icons
js/app.js              the activity
assets/audio/          clips (MP3, Heart voice), index.js, and the clip list
tools/                 build-audio.js, list-phrases.js
test/                  Node tests
```
