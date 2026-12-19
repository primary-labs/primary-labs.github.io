# Sentence Builder · Primary Labs

Grade 1 reading: a story is four pictures, and for each one the child builds the sentence that tells
about it from word tiles. The sentence starts with who and does what (*The dog runs.*), then grows one
step at a time with what kind, how and where (*The big dog runs fast to the pond.*), and the picture
gains the new detail at each step. It is aligned to NYS Next Generation English Language Arts Learning
Standards, Grade 1:

- **1RF3c**: Decode regularly spelled one-syllable words.
- **1R7**: Use illustrations and details in literary and informational texts to discuss story elements and/or topics. (RI&RL)

Kindergarten students working at this level practice **KRF3b** (Decode short vowel sounds with common
spellings.) and **KR7** (Describe the relationship between illustrations and the text. (RI&RL)).

The lab also practices the Language conventions of Anchor Standard L1, "Demonstrate command of the
conventions of academic English grammar and usage when writing or speaking." NYS gives these skills no
grade code: the Grade 1 Language page (p. 34) points to Appendix A, which lists them under "Core
Conventions Skills for Prekindergarten → Grade 2" (p. 118), to be mastered by the end of grade 2. The
ones practiced here:

- "Use frequently occurring nouns and verbs." (Noun and Verb)
- "Understand and use interrogatives", the question words (the guiding questions: who, what, how, where)
- "Use frequently occurring prepositions (e.g., to, from, in, out, on, off, for, of, by, with)." (Prepositional phrase: in, on, to)
- "Produce and expand complete sentences in shared language activities." (each step grows the sentence)
- "Use frequently occurring adjectives." → "Use adjectives or adverbs appropriately." (Adjective and Adverb; adverbs are in reach for grade 1 but not expected there)

The page description names these as "NYS Language conventions (Anchor Standard L1)", and the home page
entry as "Language (Anchor Standard L1)".
The page's "For teachers" notes say where each standard is practiced.

The wording is quoted from *NYS Next Generation English Language Arts Learning Standards (Revised 2017)*,
pp. 21–22 (K), 29–30 and 34 (Grade 1) and Appendix A, p. 118:
<https://www.nysed.gov/sites/default/files/programs/standards-instruction/nys-next-generation-ela-standards.pdf>.

## How it plays

| Part | What kids do |
| --- | --- |
| **Picture** | One large picture at a time. Four stories of four pictures: *The Wet Dog*, *The Hot Pig*, *The Little Frog* and *Hen and Chick*. |
| **Sentence frame** | A fixed "The", then a slot for each step, labelled with its part of speech (Noun, Verb, Adjective, Adverb, Prepositional phrase) and drawn in its own color. Noun and Verb show from the start; each later slot opens in its place in the sentence when its step comes. |
| **Tiles** | Three tiles for the open slot: the right one and two others. The others make sentences that read fine but don't match the picture, so only the picture tells which is right. Every tile is read aloud when tapped, so finishing a story does not establish independent decoding. |
| **Build** | A right tile flies into its slot and is said. When it completes a sentence, the sentence is read too ("dog", then "runs", "The dog runs."). Then the next slot opens with its three tiles and its question is said ("What does it do?"). |
| **Grow** | From Adjective on, the picture changes to show the new detail (the dog gets big, speed lines appear, a pond appears) when the slot opens. The changed picture fades in and keeps a yellow ring (look here: this changed) until the right tile is in, and the status line tells screen readers what it shows now. |
| **Wrong tile** | It fades and shakes where it is, says its word, and the voice says "Look at the picture. Try again." Nothing in the tray moves. Tapping a faded tile says the same again. |
| **Next picture** | When the sentence is as long as the teacher's setting, it joins the story beside the picture with a small copy of its picture, the voice says "Now you read it.", and a "Next picture" button shows where the tray was. |
| **Finish** | After the fourth picture, the four sentences with their pictures are the story. The voice says "You did it! Now read your story.", and "Next story" and "Do it again" show. |
| **Hear the story** | Says "Let's tell the story of" and the title, then reads each finished sentence and lights it up. |

The spoken questions are fixed, one per step: "Who is in the picture?", "What does it do?", "What kind
is it?", "How does it do that?" and "Where does it do that?". The question for the open slot is also
the text at the top, and the speaker button next to it says it. Tapping the picture or an empty slot
says it too. Tapping a placed word reads the sentence so far (or the first word alone, before the
sentence is complete), and tapping a finished sentence reads it. When a child opens a story (Next
story, Do it again, or the story list), the voice says "Let's tell the story of" and the title, then
the first question.

### How far sentences grow

A teacher setting in the "For teachers" notes stops every sentence at one of four lengths: *Noun +
Verb* (*The dog runs.*), *+ Adjective*, *+ Adverb*, or *+ Prepositional phrase* (the whole sentence). The stories are
written so the four sentences read as a story at every length. The default is the whole sentence:
growing the sentence is what the lab practices, each step still offers only three tiles, and a class
that never opens the notes still sees every step. Teachers of children who need less can shorten it.

The setting is saved in this browser only (`pl-sentence-builder-grow` in localStorage), like Letter
Chains' choice of tiles, so a class's device keeps it. Changing it never throws away a student's work:
a story with words already placed keeps its length to the end, so it never mixes sentences of different
lengths, and every other story, including the open one if nothing is built yet, starts at the new
length. A green line under the setting confirms the change ("Saved. New stories stop at the
adjective."), and screen readers announce it.

### Slot colors

Each job has its own color, kept in `css/styles.css` as lab-local custom properties: `--job-who`
(violet), `--job-does` (rose), `--job-kind` (teal), `--job-how` (brown) and `--job-where` (orchid),
each with a `-soft` shade. They stay clear of the shared meanings in `../../DESIGN.md`: yellow (look
here), green (correct), and red and blue (vowel and consonant). Each dark shade is at least 4.5:1 on
white and on its soft shade, for the bold slot labels. Color is never the only cue: every slot has
its part-of-speech label written above it, and a tile's color matches the slot it goes in.

### Layout and stray taps

On tablets and boards the whole activity fits one screen: the word size comes from the width, so the
longest sentence ("The little chick runs fast to the pond.") fits on one line, and the picture gets the
height that is left. Wide screens show the story rows beside the picture; upright tablets show them two
across under the tray. Phones scroll, and the sentence wraps between slots, never inside one.

Stray and repeated taps don't skip, restart or lose anything:

- After a right tile, the tray shows empty outlines while the word and sentence are read. The next
  tiles come in when the reading ends, or at once if the child taps something else (without saying the
  next question over what they tapped).
- New tiles and the Next button wait a moment before taps count, and the end buttons a little over a
  second, so a child still tapping where the last tile was can't skip ahead or start over.
- A faded tile, a sentence or a question tapped again while it plays lets it finish.
- A held-down Enter or Space key counts once.
- A story left before it's finished keeps what was built for the rest of the visit. A finished story
  starts fresh, with new tile orders. A story left while its last sentence is being read counts as
  finished.

The story list opens from a "Stories" button at the top right, next to the bell, which turns the sound
effects off (speech stays on). A story's id in the address (`#wet-dog`) opens that story, so teachers
can link to one. The teacher notes stay closed behind one small grey "For teachers" line.

## Running it

No build step and no dependencies. Serve the site root (`node tools/serve.js`) and visit
<http://localhost:8000/labs/sentence-builder/>.

## Editing stories

Stories live in `js/stories.js`: four sentences each, with a word and two `others` for every step, and a
picture id and alt text for every level. The tests check that:

- every story has four sentences with all five steps, and every step three different tiles;
- every tile fits its slot, so a wrong tile still makes a sentence, and each kind and how word is one
  the pictures can show;
- every word is spelled like a short-vowel word, or is listed in `SN.SIGHT` (the, to, little) or
  `SN.LY_WORDS` (sadly, gladly), which the teacher notes name;
- every level reads as four different sentences.

After changing a word or a title, remake its clips (see Voice), and check the picture still shows it.

## Pictures

The pictures are drawn in the `js/art*.js` files, each a static SVG in a 160 × 120 box drawn like Story
Puzzles' pictures. `js/art.js` lists the files in load order and builds each picture from a scene of
layered parts. `js/icons.js` holds the control icons.

## Voice

Every spoken line has an id in `js/phrases.js`: the five questions (`ask-who` … `ask-where`),
`try-again`, `read-it`, `done`, each story's opener (`wet-dog-start` → "Let's tell the story of The
Wet Dog."), every sentence at every level (`the-big-dog-runs-fast` → "The big dog runs fast."), and
every tile on its own (`to-the-pond` → "to the pond"). A sentence or tile used in more than one place
has one id. Playback is the bundled clip, then the device's built-in voice as a last resort; there are
no teacher recordings in this lab.

The clip player is shared with the other labs (`../../assets/sound/`). This lab's `js/sound.js` keeps
only its clip folder, the 350 ms pause between lines, and its sound effects. The open story's clips
load first, then every other clip downloads in the background, one at a time, so a connection that
drops later (school Wi-Fi) doesn't switch to the device voice. A clip that can't be downloaded is
requested once more straight away; if that fails too, the line plays in the device voice that time and
the clip is tried again the next time.

All 114 lines have a clip, made with the "Heart" voice of Kokoro-82M by the site's
`../../tools/voice/sentence_builder.py` and shipped as MP3 at 96 kbps (`../../tools/voice/README.md`
explains the method and the checks). A line added later plays in the device voice until it has a clip.
Short o words (dog, frog, log, on) are forced to the "ah" of dot, as in Story Puzzles.

- `node tools/list-phrases.js` prints every id and its text as JSON, once each. The voice tool reads this.
- `node tools/list-phrases.js --readme` rewrites `assets/audio/README.md`, the clip list.
- `node tools/build-audio.js` wraps each clip in a `.js` file (the security policy, `connect-src 'none'`,
  stops scripts from downloading files) and updates `assets/audio/index.js`. With `--from <manifest.json>`
  it checks each clip against the voice tool's manifest and records its text and digest in
  `assets/audio/made-from.json`.

## Tests

```sh
node --test labs/sentence-builder/test/
```

They check the stories (structure, tiles that fit their slots, decodable words, sentences at every
level), the build of a story without the page (steps, levels, tray orders that stay put, wrong tiles),
the spoken lines (every line the page asks for exists, each text once, every line used), the activity on
a fake page (growing a sentence, wrong tiles, stray and repeated taps, interrupting a reading, the end,
the teacher setting and its storage, a setting change that leaves a started story alone, keeping a
half-built story, keyboard focus), the story list, the
teacher notes against the content, the audio tools (every line has a clip, made from its current text,
at 96 kbps), the clip player, that every picture is drawn, and that the CSS lets a faded tile fade and
shake.

The site's security and design rules are checked for every page by `node --test test/` at the repo root.

## Files

```text
index.html             page shell and the teacher notes
css/styles.css         the activity: picture, frame, tiles, job colors (shared look: ../../assets/primary-labs.css, see DESIGN.md)
css/story.css          the story rows beside or under the picture
css/teachers.css       the length setting and the slot key in the teacher notes
js/stories.js          the stories, their tiles and pictures, and the sight and -ly words
js/art-looks.js        pictures: faces, wet, hot and mud marks, and the pose builder
js/art-motion.js       pictures: speed lines, dust, wake and the hop arc
js/art-places.js       pictures: grass, water, pond, log, rock, mud, tub, bed and sun
js/art-dog.js          pictures: the dog's poses
js/art-pig.js          pictures: the pig's poses
js/art-frog.js         pictures: the frog's poses
js/art-birds.js        pictures: the hen's and the chick's poses
js/art-scenes.js       pictures: one scene per picture
js/art.js              pictures: draws a scene as SVG
js/build.js            building a story's sentences step by step (no page code)
js/phrases.js          every spoken line: id and text
js/sound.js            the lab's clip folder, pause between lines, and sound effects, over the shared player
js/icons.js            control icons
js/ui.js               small page helpers
js/speech.js           what is being said, and stopping it
js/grow.js             the teacher's setting for how far sentences grow
js/frame.js            the sentence frame and its slots
js/tray.js             the word tiles
js/rows.js             the story so far
js/picker.js           the story list
js/app.js              the activity
js/controls.js         the buttons, the address and the first story
assets/audio/          clips, index.js, made-from.json, and the clip list
tools/                 build-audio.js, list-phrases.js
test/                  Node tests
```
