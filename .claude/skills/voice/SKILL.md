---
name: voice
description: Make, remake, check and ship the Primary Labs voice clips (Kokoro "Heart" voice, tools/voice/). Use when spoken content changes (Letter Chains words, tiles, keywords or sentences; a line in Monster Math's, Story Puzzles', Sound Boxes' or Sentence Builder's js/phrases.js; a new story), when someone says a clip or letter sound sounds wrong, when a lab with audio is added, or when tools/voice/ changes. Not for playback or recording code (sound.js, recorder.js).
---

# Voice clips

Every lab plays clips made ahead of time by `tools/voice/` with Kokoro-82M's "Heart" voice
(`af_heart`). This page is the steps. The reasons and measurements behind them are in
`tools/voice/README.md`: read the lab's section there before changing how clips are made.

## Rules

- **The owner's ear decides.** The checks catch a lot, but they passed /g/, /ow/, /j/ and /w/ when the
  owner heard them as wrong. When the owner says a clip is wrong, it is wrong, whatever the checks say.
- **Show the owner a handful of takes, never hundreds.** The machine can make hundreds; the owner hears
  at most four per clip (the listen page's limit), each made a different way. Narrowing them is your job:
  the checks rank takes, `spectrogram.py` shows echoes and seams, and the owner's earlier picks show what
  works (held sounds for v, z, r; some of the vowel for g, j, ng). Never ask the owner to dig through takes.
- **Make only what changed.** Use `--only` and `--names` (Letter Chains) or `--only ID,...` (Monster
  Math, Story Puzzles, Sound Boxes, Sentence Builder). **Ask the owner before a full Letter Chains run**:
  it takes hours and remakes every letter sound slightly differently. Full Monster Math (about 10
  minutes), Story Puzzles, Sound Boxes and Sentence Builder runs are fine.
- **A remade letter sound never ships without the owner's pick** on the listen page, even when every
  check passes.
- **When a clip sounds wrong, check the live clip first** (Letter Chains: `--review`; phrase tools:
  `--review --live`) before remaking anything.
- Never let the dictionary guess a word, and never use macOS voices (Apple allows them for personal use only).
- **One voice job at a time, and keep the Mac awake.** Runs use several CPU cores and heat the laptop, so
  check `pgrep -fl 'letter_chains|monster_math|story_puzzles|sound_boxes|sentence_builder'` before starting one. Run long
  jobs in the background with a log, under `caffeinate -i` (a Mac asleep on battery once stopped a run for
  8 hours), and tell the owner about how long it will take. Wait for the task notification or the run's last line
  (`== ...`), not a `pgrep` loop: two loops once matched each other's command line and never ended.
- Commit or push only when asked.

## Setup

```sh
cd tools/voice && source .venv/bin/activate     # then plain `python`; or call .venv/bin/python
```

- Runs go to `~/Documents/Primary Labs audio/runs/<lab>/af_heart/` (`letter-chains`, `monster-math`,
  `story-puzzles`, `sound-boxes`, `sentence-builder`). The folder is reused, so `--only` finds the last full run. `--out`
  overrides it.
- Runs never go online. If a model is missing, the run stops and prints the `hf download` command.
  Tell the owner before running it (the models total about 2.6 GB).
- If `pip` is needed, use the bare command inside the venv (a malware scanner wraps it; see AGENTS.md).

## Before making clips: phoneme traps

- **Letter Chains words** are written as tiles in `labs/letter-chaining/js/words.js` (`sh.i.p`,
  `c.a_e.k`). Their sounds come from the tiles, never from spelling: c and g are hard, short o is the
  "ah" of dot, and made-up words follow the same rules ("cit" is /kɪt/). A new tile needs a sound in
  `phonemes.SOUNDS` (or `WHOLE_VOWELS`) and a keyword in `phonemes.KEYWORDS`.
- **Story Puzzles, Sound Boxes and Sentence Builder: short o.** Check each short-o word's `kokoro` in the
  manifest. The dictionary gives most of them /ɑ/ (hot, box, pot), but some "aw" (dog, log, frog, on,
  off), which would make dog and dot sound different. Add those to `FORCE` in `story_puzzles.py` or
  `sentence_builder.py` with /ɑ/. `sound_boxes.py` has no `FORCE` yet: if a direction needs one, add it
  the way `story_puzzles.py` does.
- **Unknown words stop the build.** Add names to `FORCE` (Story Puzzles, Sentence Builder; Sound Boxes
  needs one first) or `SAY_AS` (Monster Math). Never work around the stop.
- **Kokoro strings:** `ɡ` is U+0261 and the stress mark `ˈ` is U+02C8. A keyboard `g` is silently dropped,
  so the scripts refuse it.
- **A k before long a can come out as t** ("cake" was heard as "take"). Add spellings with an aspirated
  `kʰ` to `phonemes.WORD_MORE` (cake has `kʰˈeɪk` and `kʰˈAːk`), so the recognizers hear /k/, and let the
  owner pick.
- **"read".** In Story Puzzles' "Let's read ..." lines and Sentence Builder's "Now you read it.", check
  that the manifest's `kokoro` has `ɹˈid`. The dictionary reads "you read it" as the past tense, so
  `sentence_builder.py` forces it.
- The recognizers often hear Heart's short i as short e even on good clips, and hear a lone f, th or h as
  nothing. Treat uncertain recognizer flags as a reason to listen, not a reason to remake automatically.
  The phrase tools leave ordinary stressed short i, e and a for listening because number-word formant
  references do not cover story vocabulary. Missing required measurements also remain unresolved.
  Passing approximate checks is not proof of every phoneme.

## A clip sounds wrong (Letter Chains)

1. Check the live clip: `python letter_chains.py --review --only sounds --names d`
   (groups: `words`, `keywords`, `sentences`, `sounds`; `--names` matches across groups, so narrow with
   `--only`). It prints what both recognizers hear and every problem, and writes `review.json`. For real
   words and keywords, Whisper also writes down the word it hears ("Take." for the old cake; "son" for sun
   is just a word that sounds the same). Use it
   to decide what to try (heard /t/ for /d/: keep more of the vowel), not whether to act: if the owner
   hears it wrong, remake it even when the review passes.
2. Remake it with every take: `python letter_chains.py --only sounds --names d --all-takes` (one sound
   takes a few minutes; run it in the background). `--all-takes` bypasses earlier picks and explores
   cut sources, word takes and whole-vowel spellings. Without it, a rebuild honors the owner pick;
   unpicked words and whole vowels stop after a take passes. The previous pick stays in the phoneme
   configuration. Its run audio and record are saved before replacement, even if unshipped; the page
   plays that previous choice beside the live clip when different, plus at most four new takes.
   A remake writes to the run folder:
   nothing ships until you copy a clip into the lab.
3. Open `~/Documents/Primary Labs audio/runs/letter-chains/af_heart/listen.html` in Firefox for the owner
   (`open -a Firefox <path>`). For each clip it plays the live clip, then up to four takes: the best take of
   each of the four best ways it was made (held by Kokoro, from a slowed word, said on its own, shorter...).
   The page keeps every clip still waiting for an answer, across runs (`--listen` rebuilds it). Before
   opening it, look at what it shows: if the four takes are near-duplicates or all have the same flaw,
   fix the way they're made first.
4. The owner copies back the box at the bottom. Pass all of it, as is:
   `python letter_chains.py --pick "<the box>"`. Each selected take includes its WAV digest; preserve it.
   Keep-live and none-right answers also identify the exact comparison shown. An old box without
   digests or with changed audio/comparisons requires `--listen` and a new selection. Picked
   takes are put in the run folder as the exact file the owner heard (WAV and MP3), and it prints the lines to add to `PICKED` in `phonemes.py` so later
   runs make the same take. Add them, each with a short comment saying why, and take a picked sound
   out of `KEPT` (the sounds the owner heard and didn't flag).
5. **"None sound right"**: those four takes are recorded as turned down and never shown again, so
   `--listen` (or the next run) offers the next four. Do that once at most. If the owner turns down a
   second round, or the page says no takes are left, the way the sound is made is wrong. Look at it with
   `python spectrogram.py out.png <clips>` (repeating blotches = an echo; a buzz that turns into hiss = a
   v heard as f), then add another way in `phonemes.py`, chosen from what is wrong (Which way to try,
   below). Before adding ways, check that the ones you have make takes: a source that gives no take is
   skipped without a message (ng's normal-speed words all were); the manifest marks it `no usable cut`.
   Remake and go back to step 3.
6. Ship it (below): only the picked clips. "Keep the live clip" means copy nothing. A word picked
   written another way also needs its sentence remade: `--only sentences --names <word>`.

Monster Math, Story Puzzles, Sound Boxes and Sentence Builder: `python monster_math.py --review --live --only ID`
(or `story_puzzles.py`, `sound_boxes.py`, `sentence_builder.py`) checks the shipped MP3. Omit `--live` to check the run WAV:
the output names the source and reports whether manifest hashes link it to the shipped MP3.
A mismatch does not establish what children hear. Remake with `--only ID` and listen on that run's
`listen.html`: after synthesis it plays candidate MP3s, and after a review it plays the reviewed source.

## Which way to try

Pick the next way to make a letter sound from what is wrong with it. What each way does, and why, is in
`tools/voice/README.md`, Letter Chains: "Why phonemes, not spelling" and the table under "Letter sounds
for the full tile set".

- **An echo, or it sounds robotic or stretched:** a source word at normal speed or held by Kokoro
  instead of one slowed below about 0.5x, or the vowel said on its own; and a shorter sound
  (`length_options`, `=N`) or, for a vowel or nasal, an unstretched one (`=0`).
- **A voiced sound heard as voiceless** (v as f, z as s): hold it at the start of a word (`'vˈæn+v10'`),
  never take it from the end. v, z and r hold; ng doesn't.
- **v or z with too little hiss:** `boost_options` (`^N`).
- **A stop or j heard as another sound** (/t/ for /d/, /b/ or /d/ for /g/, /ch/ for /j/), **or ng heard
  as another sound or nothing:** keep some of the vowel next to it (`trace_options`, `~N`): after a stop
  that starts the word, before ng.
- **A w or y that sounds wrong:** `~N` cuts it later, with more of the move into the vowel.
- **A word or whole vowel heard as another** (cake as "take", oo starting with a "y"): another spelling
  in `WORD_MORE` or `WHOLE_MORE`.

Several cut options at once go in `option_sets` (`~70=0`).

## Content changed

- **Letter Chains:** new or changed words: `--only words --names a,b`. A new tile: `--only sounds,keywords
  --names <sound>,<keyword>` and its words. Changed sentences: `--only sentences --names <word>`.
  `--new-only` makes just the clips the lab doesn't ship yet. Letter sounds then need the owner's pick.
- **Monster Math / Story Puzzles / Sound Boxes / Sentence Builder:** `python monster_math.py --only ID,ID`
  (or `story_puzzles.py`, `sound_boxes.py`, `sentence_builder.py`). The new clips are compared with the other lines in the same run
  folder. In Story Puzzles, inserting a line in the middle renumbers every later id (`fat-cat-4` becomes
  `fat-cat-5`): remake each of them too (`cd labs/story-puzzles && node tools/list-phrases.js` lists ids
  and text). Sound Boxes' words and letter sounds are never made for it (Shipping, step 3). Sentence
  Builder's ids come from the text (`the-big-dog-runs`), so a changed sentence or tile gets a new id:
  make it, and delete the old clip's MP3.
- Read the run's last lines: anything marked `check` needs a listen or a fix (a rewritten line, a `FORCE`
  entry) before it ships.
- Check each new clip's phonemes in the run's `manifest.json` (`kokoro`): short-o words show `ɑ` (`dˈɑɡ`,
  `ˌɑn`), names come out as forced, and nothing was guessed.

## Shipping

Every lab ships MP3 only: letter sounds at 128 kbps, everything else at 96. The tests check it.
`R=~/Documents/Primary\ Labs\ audio/runs`.

**Letter Chains**
1. Copy the new MP3s from `$R/letter-chains/af_heart/{words,keywords,sentences,sounds}/` into
   `labs/letter-chaining/assets/audio/<same folder>/`. Only the clips meant to ship: letter sounds the owner
   picked (passing the checks is not enough), and words, keywords and sentences that were picked or pass
   their checks. Never copy WAVs or `-long` files.
2. Delete the MP3s of words no longer in the list (`build-audio.js` never deletes audio).
3. `cd labs/letter-chaining && node tools/build-audio.js`
4. Update the clip list in `labs/letter-chaining/assets/audio/README.md` by hand if clips were added or removed.

**Monster Math**
1. Copy the MP3s you made (`$R/monster-math/af_heart/phrases/<id>.mp3`) into
   `labs/monster-math/assets/audio/phrases/`, and delete MP3s whose line is gone (`build-audio.js` warns
   about them).
2. `cd labs/monster-math && node tools/build-audio.js`; if lines changed, also `node tools/list-phrases.js --readme`.

**Story Puzzles**
1. Copy the MP3s you made (`$R/story-puzzles/af_heart/phrases/<id>.mp3`) into
   `labs/story-puzzles/assets/audio/phrases/`, and delete MP3s whose line is gone (`build-audio.js` warns
   about them).
2. `cd labs/story-puzzles && node tools/build-audio.js --from "$HOME/Documents/Primary Labs audio/runs/story-puzzles/af_heart/manifest.json"`
   (an absolute path). The builder verifies the actual MP3 against its manifest digest before
   recording the text and hash. Legacy text-only metadata is labeled separately; its baseline hash
   does not prove original synthesis text. The tests require matching current bytes and text.
   If lines changed, also `node tools/list-phrases.js --readme`.

**Sound Boxes**
1. Directions only: copy `$R/sound-boxes/af_heart/phrases/<id>.mp3` into
   `labs/sound-boxes/assets/audio/phrases/`.
2. `cd labs/sound-boxes && node tools/build-audio.js --from "$HOME/Documents/Primary Labs audio/runs/sound-boxes/af_heart/manifest.json"`;
   if directions changed, also `node tools/list-phrases.js --readme`.
3. Its letter sounds and words are Letter Chains' clips. After shipping new ones in Letter Chains,
   return to the repo root, then run `cd labs/sound-boxes && node tools/copy-clips.js && node tools/build-audio.js`
   (its tests fail until the copies match). Never make letter sounds for Sound Boxes.

**Sentence Builder**
1. Copy the MP3s you made (`$R/sentence-builder/af_heart/phrases/<id>.mp3`) into
   `labs/sentence-builder/assets/audio/phrases/`, and delete MP3s whose line is gone (`build-audio.js`
   warns about them).
2. `cd labs/sentence-builder && node tools/build-audio.js --from "$HOME/Documents/Primary Labs audio/runs/sentence-builder/af_heart/manifest.json"`;
   if lines changed, also `node tools/list-phrases.js --readme`.

**Then, for every lab**
- `cd tools/voice && python save_masters.py <lab>` zips the shipped WAV masters and the run record into
  `~/Documents/Primary Labs audio/masters/`. It stops and lists gaps if any owned shipped clip lacks
  a matching run MP3 or a WAV with its recorded manifest hash. Keep existing archives; do not regenerate or overwrite masters to hide gaps.
  Sound Boxes archives directions only; Letter Chains holds its copied word and sound masters.
- Run the tests: `node --test test/ labs/<lab folder>/test/` from the repo root, and play the new clips in the lab
  (`python3 -m http.server 8000` from the repo root, unless the owner's is already running).
- Swapping clips for new MP3s at the same bitrate doesn't need the iPhone check in AGENTS.md; changing
  how audio is stored, loaded or played does.
- When committing (only when asked), stage just this change's clips and code. If other work is
  uncommitted in the same files, ask the owner how to split it.

## A new lab with audio

- **Ordinary words only** (no letter sounds or made-up words): copy `story_puzzles.py`. It runs Monster
  Math's pipeline and checks on the lab's own `tools/list-phrases.js`, with a `FORCE` table and its own
  `RUN_NAME`. Add the lab to `LABS` in `save_masters.py`.
- **Letter sounds or made-up words:** these need exact phonemes, as Letter Chains does (`phonemes.py`).
  The dictionary would guess wrong. Talk to the owner first. If Letter Chains already has the clips, copy
  them as Sound Boxes does (`labs/sound-boxes/tools/copy-clips.js`) and make only the lab's own lines.
- Add a section to `tools/voice/README.md`, and give the lab a `tools/build-audio.js` and an MP3 bitrate test.
