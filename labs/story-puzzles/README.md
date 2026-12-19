# Story Puzzles · Primary Labs

Grade 1 reading: read a short decodable story, then find the picture pieces that go with it. Based on
the classroom story-puzzle printables, where picture pieces fit under a story card.
It is aligned to NYS Next Generation English Language Arts Learning Standards, Grade 1:

- **1RF3c**: Decode regularly spelled one-syllable words.
- **1RF4**: Read beginning reader texts, appropriate to individual student ability, with sufficient accuracy and fluency to support comprehension.
- **1R7**: Use illustrations and details in literary and informational texts to discuss story elements and/or topics. (RI&RL)
- **1R1**: Develop and answer questions about key ideas and details in a text. (RI&RL)

Kindergarten students reading at this level practice **KRF3b** (Decode short vowel sounds with common
spellings.) and **KR7** (Describe the relationship between illustrations and the text.). The page's
"For teachers" notes say where each standard is practiced.

The wording is quoted from *NYS Next Generation English Language Arts Learning Standards (Revised 2017)*,
pp. 21–22 (K) and 29–31 (Grade 1):
https://www.nysed.gov/sites/default/files/programs/standards-instruction/nys-next-generation-ela-standards.pdf.
NYS lettering differs from Common Core's: decoding one-syllable words is 1RF3c (Common Core RF.1.3b),
and NYS 1RF4 has no "purpose and understanding" part. Check codes against that document, not a
Common Core correlation.

## How it plays

| Part | What kids do |
| --- | --- |
| **Story** | Ten stories of six lines, one sentence per row, grouped by short vowel (a, i, o, u, e) plus *At the Pond*, which mixes them. The words are short-vowel words and a few high-frequency words. |
| **Pieces** | Six picture pieces in a tray: four show details from the story, two don't. Each one that doesn't is one sound away from a story word (map for mat, pot for pit), to encourage careful reading. Audio, pictures and feedback support the task; finishing does not establish independent decoding. |
| **Find** | Tap a piece, or drag it onto the story. A piece in the story clicks into its spot under the story (the spots go in story order) and its sentence is read aloud; any other piece fades, and the voice says "That one is not in the story. Read it again." |
| **Finish** | When all four are in, the row of pictures tells the story in order. Kids retell it, then go to the next story or do it again. |
| **Hear the story** | Says "Let's read" and the title, pauses, then reads each line and lights it up. |

To assess decoding, listen to the student read aloud before playing the audio. Ask about the story to check understanding.

The line being read lights up yellow, and a placed piece's word gets a green underline. Tapping a
sentence reads it; every sentence is a button, so it can be heard from the keyboard too. Tapping a
placed piece reads its sentence again, a faded piece repeats "That one is not in the story. Read it
again.", and an empty spot says the directions. When a child opens a story (Next story, Do it again,
or the story list), the voice says "Let's read" and the title, with the title lit. The title is never
said on its own, so the voice doesn't start with a bare title out of nowhere.

Nothing in the tray moves around: a placed piece leaves an empty outline, and a faded one stays where
it was. On tablets and boards the whole activity fits on one screen: the story text, the spots and the
pieces are sized from the screen's height, so a child sees the story, every piece and what happened all
at once. Upright tablets show the six pieces in one row under the spots. Phones scroll; when a piece is
tapped there, its spot comes into view before the piece flies to it.

Dragging works on tablets and wider: a piece follows the finger, and letting go outside the tray (or
back on its own place) counts as a tap. Letting go elsewhere in the tray puts it back. On phones the
pieces are tapped, so a swipe still scrolls the page.

The story list opens from a "Stories" button at the top right, next to the bell, which turns the sound
effects off (speech stays on). The list opens over the page, so it never pushes the activity down, and
picking a story, tapping outside, Escape or the button again closes it. A story's id in the address
(`#fat-cat`) opens that story, so teachers can link to one. Below the activity, the teacher notes stay
closed behind one small grey "For teachers" line until a teacher opens them, so children don't land in
a page of text.

Stray and repeated taps don't skip, restart or lose anything:

- Taps wait about a second after the puzzle is finished or a new story opens, and "Next story" and "Do
  it again" appear only then, so a child still tapping where the last piece was can't skip ahead or
  start over.
- Tapping a sentence again while it plays lets it finish, and picking the story that's already open
  only closes the list.
- A held-down Enter or Space key counts once.
- A story left before it's finished keeps its pieces and their places for the rest of the visit. A
  finished story starts fresh, with the pieces shuffled.

## Running it

No build step and no dependencies. Serve the site root (`node tools/serve.js`) and visit
http://localhost:8000/labs/story-puzzles/.

## Editing stories

Stories live in `js/stories.js`. Each one has six lines, four `pieces` (picture, line, the word as
written in that line, and alt text) in story order, and two `others` with the word they stand for.
The tests check that:

- every piece's word is in its line, and the pieces go in story order;
- the `others` words don't appear anywhere in the story, and each is one sound from the story word in its `near`;
- every word in the title and lines is spelled like a short-vowel word (consonants, one vowel,
  consonants), or is listed in `SP.SIGHT`, the high-frequency words;
- every picture is drawn in `js/art.js`, and each clip matches its recorded text and byte digest.

After changing a line or title, remake its clip (see Voice).

## Pictures

`js/art.js` holds the drawings: one part per thing or animal, drawn in a 120 × 120 box with an ink
outline like Letter Chains' pictures (several parts come from there). A story picture is a scene: parts
layered in order with a position and size, so "cat on a mat" is the mat then the cat, and "cat in a bag"
is the cat then the bag over its lower half. `Art.piece()` puts a picture into the jigsaw shape.

## Voice

Every spoken line has an id in `js/phrases.js` (`fat-cat-3` → "The cat naps on a mat.",
`fat-cat-start` → "Let's read The Fat Cat.", `intro`, `not-in`, `done`), and every line
plays from a clip in `assets/audio/phrases/`. The device's built-in voice is used only if a clip can't
be downloaded.

The current story's clips load first. Then, 1.5 seconds after the page opens, every other clip
downloads in the background, one at a time, so a connection that drops after the clips have
downloaded (school Wi-Fi) doesn't switch to the device voice. A clip that can't be downloaded before
then is requested once more straight away; if that fails too, the line plays in the device voice that
time and the clip is tried again the next time it's needed.

The clip player is shared with the other labs (`../../assets/sound/`). This lab's `js/sound.js` keeps
only its clip folder, the 350 ms pause between lines, and its sound effects.

**The clips are computer-generated**, with the "Heart" voice of Kokoro-82M, the same open-source voice
model (Apache-2.0) as the other labs, made ahead of time by `../../tools/voice/story_puzzles.py`. It runs
Monster Math's word-recognition, approximate phoneme and glitch checks on every line. The phoneme
comparison tolerates some recognizer variation; passing does not guarantee exact pronunciation.
Unresolved short i/e/a distinctions need listening rather than an automatic remake. Short o is forced to the "ah" of dot everywhere
(dog, log, frog, on, off), so dog and dot share a vowel.

- After changing a line, make its clip with `../../tools/voice/story_puzzles.py --only <id>` (see its
  README, or the `voice` skill), copy the MP3 into `assets/audio/phrases/`, and run
  `node tools/build-audio.js --from "$HOME/Documents/Primary Labs audio/runs/story-puzzles/af_heart/manifest.json"`. That verifies the actual clip against the manifest digest and records its text, digest and source in
  `assets/audio/made-from.json`. The tests check that the recorded text and bytes still match. Existing
  `legacy-text` entries preserve an earlier text claim and a byte baseline; they do not prove the original
  synthesis source or what the clip says.
- `node tools/list-phrases.js` prints every id and its text as JSON. The voice tool reads this.
- `node tools/list-phrases.js --readme` rewrites `assets/audio/README.md`, the clip list.
- `node tools/build-audio.js` wraps each clip in a `.js` file (the security policy, `connect-src 'none'`,
  stops scripts from downloading files) and updates `assets/audio/index.js`.

## Tests

```sh
node --test labs/story-puzzles/test/
```

Interaction fixtures check story-list close paths, visible focus and preserving progress when the current story is selected. They also check the stories (structure, story order, short-vowel spellings, pieces that don't belong), the
clip player (a line plays its clip, a failed download is tried again, and once every clip has
downloaded a dropped connection doesn't switch to the device voice), that every line has a phrase and
a clip matching its recorded text and digest, the audio tools, and that every picture and control icon is drawn.
The site's security and design rules are checked for every page by `node --test test/` at the repo
root.

## Files

```
index.html             page shell and the teacher notes
css/styles.css         styles for this lab (shared look: ../../assets/primary-labs.css, see DESIGN.md)
js/stories.js          the stories, their pieces, and the sight words
js/phrases.js          every spoken line: id and text
js/sound.js            the lab's clip folder, pause between lines, and sound effects, over the shared player
js/art.js              pictures, the puzzle piece, control icons
js/picker.js           the story list and its focus handling
js/app.js              the activity
assets/audio/          clips (MP3, Heart voice), index.js, made-from.json, and the clip list
tools/                 build-audio.js, list-phrases.js
test/                  Node tests
```
