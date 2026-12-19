# Letter Chains · Primary Labs

A 1st-grade letter-chaining page. It starts with **short a, short i, short o, t, d, c, g, n**, and teachers
can turn on any of these tiles for their class:

| Group | Tiles |
| --- | --- |
| Short vowels | a e i o u |
| Consonants | b c d f g h j k l m n p qu r s t v w x y z |
| Digraphs | sh ch th wh ck ng nk |
| Long vowels: vowel teams | ai ay ee ea oa igh |
| Long vowels: silent e | a_e i_e o_e u_e |
| Other vowel sounds | oo ow ou oi oy |
| R-controlled vowels | ar or er ir ur |

It is aligned to NYS Next Generation ELA standards:

- **1RF2b**: Create new words by manipulating individual sounds (phonemes) in spoken one-syllable words.
- **1RF2c**: Manipulate individual sounds (phonemes) in single-syllable spoken words.
- **1RF3a**: Know the letter-sound correspondences for common blends and consonant digraphs (e.g., sh, ch, th).
- **1RF3b**: Decode long vowel sounds in regularly spelled one-syllable words (e.g., final –e conventions and common vowel teams).
- **1RF3c**: Decode regularly spelled one-syllable words.

## What's inside

| Area | What kids and teachers do |
| --- | --- |
| **For teachers** | Closed notes on the home screen, under the activities: a 5-minute chaining routine, where each standard is practiced, and tips. They link to Teacher Corner. |
| **Meet the Sounds** | Picture cards for each of the class's tiles (a as in apple, sh as in ship, ai as in rain). Tap a card to hear the sound (the teacher's recording if there is one), then its picture word ("/ă/ … apple"). |
| **Letter Chains** | With the start set, five built-in chains (for example cat → cot → dot → dog → dig → did → dad). With other tiles, up to five chains built from them (for example chip → ship → shop). Kids hear the new word, tap the tile that changes (beginning, middle, or end), then tap the new tile. "Blend it" lights and says each sound, then sweeps so kids say the word fast on their own. |
| **Sound Spy** | Nine quick rounds: "Where do you hear /t/?" Kids tap beginning, middle, or end. Words and tiles come from the class's tiles. With no eligible picture words, the page asks the teacher to enable more tiles. |
| **Teacher Corner** | Press and hold, or activate the button and confirm, to open. Pick the class's tiles, turn made-up words on or off, make new chains, record your voice for every sound and word, choose how long recordings are kept, and make custom chains. |

### Tiles

A word is 2 or 3 tiles, and each tile is said as one unit: ship is sh · i · p, rain is r · ai · n. A few
tiles are two sounds, such as qu (/kw/), x (/ks/) and nk (/ngk/). A silent-e tile like a_e puts its vowel in
the middle and its quiet e after the last tile: cake is c · a_e · k, shown as c a k e with a and e underlined
together. Each tile always sounds the same (short o is the "ah" of dot, c and g are hard, th is the th of
thumb, oo is the oo of moon), so the word list leaves out words where it doesn't ("was", "book", "head",
"page", "this").

### Chains from the teacher's tiles

The page builds up to five chains of 4 to 7 words from the words that use only the chosen tiles. Each step changes
one tile and its sound (meet → meat is not a step). Chains lean on tiles past the basics, so a class that turns
on ar and or mostly practices those. With made-up words on, a chain has at most two, and starts and ends on a
real word. The same tiles always give the same chains, so a class sees the same chains every day until the
teacher presses "Make new chains." With too few tiles for any chain, kids keep the built-in chains.

The choice is saved in this browser only (`pl-tile-set` in localStorage). "Reset to start set" brings back the
first eight tiles and the built-in chains.

On laptops, tablets held sideways and class boards, the word and the letter tiles fit on one screen: the start
set from 1024×768 up, and all 53 tiles on a 1920×1080 board. Tiles get smaller as a class turns on more of them
(over 16, then over 30). On smaller screens with many tiles, the tiles sit below the word and the page scrolls.

## Running it

No build step and no dependencies. Serve the site root (`node tools/serve.js`) and visit
http://localhost:8000/labs/letter-chaining/, or open `index.html` directly.

Recording needs a secure page: **https://** or **localhost**. The page loads shared files from the site's
root `assets/`, so deploy the whole site, not just this folder.

## Teacher voice recordings: privacy

- New recordings use the chosen lifetime. "This page only" holds audio in memory until the page closes or reloads; it never writes new audio to disk. One-day and seven-day recordings use IndexedDB on that device. Nothing is uploaded.
- The page's Content-Security-Policy sets `connect-src 'none'`, which blocks scripts from sending data with fetch, XHR, WebSockets or beacons. Fonts are hosted with the site, so the page makes no third-party requests.
- The choice applies to new clips. Redo keeps a clip's lifetime; delete it first to change that lifetime. Timed clips keep their own expiry date. Expired clips cannot play and are deleted on load, every minute, and when the tab comes back into view; a failed deletion stays visible for retry. A second tab cannot delete a valid recording just because its session differs.
- Older clips without a recorded lifetime are kept for seven days after migration, including clips previously saved under the session setting. Their rows say "Older saved clip". Review or delete them in Teacher Corner. The database and storage keys stay the same.
- The microphone is requested only when Record is pressed, and it is released as soon as recording stops. Each recording stops on its own after 4 seconds.
- Clips are trimmed of silence and leveled, so blended sounds line up.
- "Delete all recordings" clears everything. On shared computers, choose "This page only" for new clips and delete any older saved clips.

## Files

```
index.html            page shell and static content
css/styles.css        styles for this lab (shared look: ../../assets/primary-labs.css, see DESIGN.md)
js/data.js            tiles, sentences, built-in chains, blocked words, splitting words into tiles
js/chain-validation.js validates new and saved custom chains
js/words.js           every word a chain can use (real and made-up), written as tiles
js/chains.js          builds chains from the teacher's tiles
js/art.js             hand-drawn SVG pictures
js/pictures.js        a picture for any word: drawing, emoji, word card, or made-up creature
js/voice-store.js     page-only memory and IndexedDB storage with expiry
js/recording-attempt.js owns recording cancellation and pending saves
js/teacher-gate.js    pointer hold and ordinary activation for Teacher Corner
js/recorder.js        microphone recording, trimming, and WAV encoding
js/sound.js           playback: mute, teacher voice first, then the bundled clips, and the chimes
js/ui.js              shared DOM and display helpers
js/lesson.js          saved tile choices and custom chains
js/chain-view.js      chain board, word bank, and progress rendering
js/chain-activity.js  chain interaction and pending activity work
js/spy-activity.js    Sound Spy questions, answers, and focus
js/teacher-corner.js  tile choices, recording rows, and custom-chain form
js/app.js             routing, home, Meet the Sounds, and startup
assets/audio/         clips for every letter sound, word, keyword, and sentence (see its README)
tools/build-audio.js  wraps each clip in the .js file the page loads
tools/content.js      prints the tiles, words and sentences as JSON for the voice tool
tools/made-up-words.js lists made-up word candidates for js/words.js
test/                 content, storage, recording, activity, and clip tests: node --test test/
```

The clip player is shared with the other labs from `../../assets/sound/`: the audio output, loading and
decoding clips (a failed download is tried once more straight away), the play token, and the device
voice. `js/sound.js` adds what is only Letter Chains': mute, teacher recordings before bundled clips,
which clips exist (from the tiles and the word list), the Samantha-first device voice order, and the
chimes.

The clips are made by the site's voice tool in `../../tools/voice/` (see its README).

## Editing content

- **Built-in chains**: edit `PL.CHAINS` in `js/data.js`. They are for the start set. Each step must change exactly one tile and its sound. Default chains contain only real words.
- **Word list**: edit `js/words.js`. Write each word as its tiles (`sh.i.p`, `c.a_e.k`). Real words are picked by hand; made-up words come from `node tools/made-up-words.js --prons <misaki us_gold.json>`, read by a person first. Then remake the clips and run `node --test test/`.
- **Tiles**: edit `PL.TILES` in `js/data.js` (sounds as IPA, clip name, keyword, tip). A new sound needs a clip and a keyword clip (see the voice tool).
- **Sentences**: edit `PL.WORDS` in `js/data.js`. The `art` field is optional. After changing a sentence, update its clip in `assets/audio/sentences/`.
- **Custom words** can have 2 or 3 tiles using the known sounds (ship, cake). Each step changes one sound, and every word in a chain has the same number of sounds, counted by tiles: "ash, ask" is turned down because ash is a · sh. Chains saved before tiles could hold more than one letter still load and read letter by letter. Older equal-sound steps remain listed in Teacher Corner for correction and are excluded from the child picker. Words outside the word list have no clip, so they use the teacher's recording, or the device's built-in voice if there isn't one. Older chains may have letters that are not a tile (like a lone q); without a recording, Blend pauses for them. New chains must use known tile sounds.
- **Pictures**: every word gets one from `js/pictures.js`. Words listed in `HAND` use their drawing from `js/art.js`, common words use an emoji (edit `EMOJI`), real words with no clear picture show a word card (edit `REAL`), and known made-up words get a creature built from their letters. Unlisted teacher words use a neutral word card without being called made-up. The same word always gets the same creature.
- `PL.BLOCKED` lists spellings and `PL.BLOCKED_SOUNDS` lists sounds the page never shows to kids, from teachers or from tiles kids tap. Sounds count because Blend plays each tile, so "f · u · k" is stopped like "f · u · ck".

## Audio

Every tile's sound, word, keyword picture (apple, igloo…), and sentence plays from a clip in `assets/audio/`. Tiles that say the same sound share a clip (c, k and ck; ai, ay and a_e). The page doesn't rely on the computer's built-in voice, so it sounds the same in Chrome, Edge, Firefox, and Safari on any system. Built-in voices also differ by computer, can't say a letter sound on its own, and on some Macs they pop loudly each time they start. The built-in voice is used only if a clip fails to load, and for teacher-made words that have no clip.

**The clips are computer-generated**, with the "Heart" voice of Kokoro-82M, an open-source voice model (Apache-2.0, no limits on the audio it makes). Letter sounds, words and keywords were made ahead of time from exact phonemes, so "cit" is always /kĭt/ and every short o is the "ah" in dot. Sentences use Kokoro's dictionary, with the lesson word forced to match its word clip. When a teacher records a letter sound or word, their recording plays instead. `../../tools/voice/README.md` explains how the clips were made and checked, and `assets/audio/README.md` lists every clip.

- Clips are MP3: letter sounds at 128 kbps, everything else at 96. Letter sounds get more bits because their bursts and hisses smear at lower bitrates.
- Remake the clips with the `voice` skill (`.claude/skills/voice/SKILL.md` at the repo root): the owner picks every letter sound by ear on the run's listen page, then the MP3s are copied in and `node tools/build-audio.js` is run.
- Replace one clip: save an `.mp3` at the same bitrate with the same name, then run `node tools/build-audio.js`.
- Each clip ships as a small `.js` file next to the audio, because the security policy (`connect-src 'none'`) stops scripts from downloading files.

## Tests

```sh
node --test labs/letter-chaining/test/
```

They check the tiles (each has a group, sounds, a clip name and a keyword, and tiles that share a clip say
the same sound), the word list (every word is built from tiles in the right shape, none is blocked, and
made-up words use short vowels and don't sound like a real word), the built-in chains, splitting typed words
into tiles, blocking by spelling and by sound, checking a teacher's chain, which tiles Sound Spy can ask
about, and the chain builder (each step changes one tile and its sound, only the chosen tiles are used, the
same tiles give the same chains until "Make new chains", and no chain comes up twice). They also check
that every clip the page uses is there as an MP3 at its bitrate with its `.js` wrapper, and nothing else,
and the clip player (a word plays its clip, not the device voice, and a clip that fails to download is
tried again, including a failed decode). Behavioral fixtures cover leaving before delayed audio or blend completion, successive Sound Spy keyboard rounds, its empty state, and ordinary teacher-gate activation. Storage fixtures cover page-only lifetime, two tabs, legacy migration, deletion failures, and expiry retries. Deferred recorder fixtures cover cancellation during permission, recording, cleanup, and saving, plus stale callbacks during a new attempt. These fixtures do not establish iPhone/iPad or assistive-device behavior. The site's security and design rules are checked for every page by `node --test test/`
at the repo root.
