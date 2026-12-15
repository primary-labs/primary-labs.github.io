# Default voice (Kokoro)

Makes the default audio clips for every lab with Kokoro-82M, an open-source voice model (Apache-2.0
code and weights, no limits on the audio it makes). Every lab uses its "Heart" voice (`af_heart`).
It runs on a Mac at build time. Nothing here ships to the browser: the pages only play the finished
files, so no AI runs in the classroom.

Teacher recordings still win. These clips replace the device's built-in voice, which differs by
computer and can't say a letter sound on its own, and the macOS "Samantha" clips used during
development, which Apple's license does not allow on a public site.

```
engine.py              the Kokoro model, the trim, level and save helpers, run folders, model lookup
qa.py                  automatic checks: phoneme recognizers and acoustic measurements
letter_chains.py       Letter Chains synthesis and checks
letter_takes.py        take identities, cut options, faithful and exploratory selection
letter_listen.py       local comparison page
letter_review.py       review queue and owner selections
review_files.py        staged audio, atomic manifests and interrupted-update recovery
phrase_phones.py      approximate phone comparison and vowel measurements
phrase_sources.py     source identity for run and shipped phrase reviews
phonemes.py            Letter Chains' exact phonemes, and the takes picked by ear (PICKED)
monster_math.py        Monster Math: every spoken line
story_puzzles.py       Story Puzzles: every spoken line, through Monster Math's pipeline
sound_boxes.py         Sound Boxes: the spoken directions, through Monster Math's pipeline
sentence_builder.py    Sentence Builder: every spoken line, through Monster Math's pipeline
save_masters.py        zips the WAV masters of the clips a lab ships
spectrogram.py         spectrograms of clips as one PNG, to look at a sound (numpy and soundfile only)
test_*.py              tests: python -m unittest
requirements.txt       pinned versions
```

The steps for making, checking and shipping clips are in the `voice` skill
(`.claude/skills/voice/SKILL.md`). This README has the reasons behind them, and how to set the tool up.

## Where things go

- **Runs** go to `~/Documents/Primary Labs audio/runs/<lab>/` (`letter-chains`, `monster-math`,
  `story-puzzles`, `sound-boxes`, `sentence-builder`), the same folder every time, so `--only` finds
  the last full run and a run of a few clips adds them to its manifest. They live outside the repo, so
  `git clean` and worktrees can't lose them. `--out` overrides the folder.
- **Masters**: after clips ship, `python save_masters.py <lab>` zips the WAV master of every shipped clip
  and the run's manifest into `~/Documents/Primary Labs audio/masters/<lab>-<date>.zip`. It first checks
  the full shipped inventory and WAV/MP3 manifest hashes, and stops with missing or mismatched masters.
  Older Letter Chains manifests may lack MP3 hashes: the archive records that missing link separately
  in its archive-info.json, without claiming original MP3 provenance. Sound Boxes
  archives its directions; its copied words and sounds are covered by Letter Chains. Existing
  archives are preserved. Letter sounds can differ between runs, so retain their exact masters.
- **Models** come only from the local Hugging Face cache, and runs never go online. A missing model stops
  the run with the `hf download` command that fetches it.
- **Bitrate**: every lab ships MP3, letter sounds at 128 kbps and everything else at 96 (`engine.KBPS_SOUNDS`,
  `engine.KBPS`). At 64 kbps, which Monster Math and Story Puzzles used at first, stops picked up a smear
  just before their burst: the c, t and ch sounds, and the first sound of about 1 in 10 words like "keep".

## Set up

```sh
# Python 3.12 virtual environment (install through your package scanner if you use one)
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

python -m unittest     # tests
```

Fetch the models once (about 2.6 GB in all):

```sh
hf download hexgrad/Kokoro-82M --include config.json --include kokoro-v1_0.pth --include voices/af_heart.pt
hf download anyspeech/zipa-small-crctc-500k --include model.onnx --include tokens.txt      # CC BY 4.0
hf download facebook/wav2vec2-lv-60-espeak-cv-ft --include '*.json' --include pytorch_model.bin
hf download openai/whisper-small.en --include '*.json' --include '*.txt' --include model.safetensors
# (Whisper: Monster Math, Story Puzzles, Sound Boxes, Sentence Builder, letter_chains.py --review)
```

## Letter Chains

### Why phonemes, not spelling

Words, keywords and letter sounds are made from exact phoneme strings, never from spelling:

- A word is made of tiles, and each tile says one sound (`labs/letter-chaining/js/data.js`): a /æ/,
  o /ɑ/, c /k/, g /ɡ/, sh /ʃ/, th /θ/, x /ks/, qu /kw/, ai, ay and a_e /eɪ/, ee and ea /i/, igh and
  i_e /aɪ/, u_e /ju/, oo /u/, ow and ou /aʊ/, oi and oy /ɔɪ/, ar /ɑɹ/, or /ɔɹ/, er, ir and ur /ɝ/.
  So "cit" is always /kɪt/ (never "sit"), "gic" is /ɡɪk/ (never "jick"), and "dog" has the same
  vowel as "dot". A word's Kokoro string is its tiles' sounds with the stress mark before the vowel
  tile: "ship" is `ʃˈɪp`, "cake" `kˈAk`.
- A word Kokoro says wrong whatever the take can be written other ways in `WORD_MORE`, tried when no take
  passes. As `kˈAk`, "cake" was heard as "take" by both recognizers and the owner; written `kʰˈeɪk` (an
  aspirated k, long a as its two sounds), both hear /k/. A spelling the owner picks is used in the
  word's sentence too.
- Sentences go through Kokoro's dictionary, with the lesson word forced to the same phonemes as its
  word clip, and "on" forced to the "ah" of dot. A word the dictionary doesn't know stops the build
  instead of being guessed. "ton" is the made-up word "tahn" and has no sentence.
- Kokoro silently drops symbols it doesn't know (a keyboard `g` just vanishes), so the script
  refuses any string with one. Use `ɡ` (U+0261) and `ˈ` (U+02C8).
- Lone letter sounds can't be asked for directly: every voice says "tuh" for /t/.
  - Stops are cut from a word: the release of a word ending in the sound, or for /t k/ the burst and
    breath before voicing at the start of a word, and for /d g/ the burst up to the first voicing
    pulse. They are set 8 dB below the same voice's vowel sounds, so they aren't lost or harsh.
  - /g/ is the exception: a bare burst (about 40 ms) sounded like /b/ or /d/, and both recognizers
    missed it. It is cut from the start of "gut" with 65 ms of the vowel after voicing starts
    (`trace_ms` in `phonemes.py`), which carries the back-of-the-mouth cue. The owner picked 65 ms by
    ear from 50 to 80 ms; longer starts to sound like "guh."
  - Long and other vowels (ai, oo, ow, ...) are said whole, as words. /ow/ is pinned to one take the
    owner picked by ear (`PICKED` in `phonemes.py`): the first pick passed both recognizers but
    sounded wrong.
  - Vowels and /n/ come from the steadiest part of the sound inside a word, lengthened with Praat's
    PSOLA into a short version (380 ms for vowels, 320 ms for /n/, plus a little silence at each end)
    and a held 700 ms version (not used by the lab yet), with a gentle one-semitone pitch fall. The
    source words are said slower (down to 0.3x), at normal speed, or held by Kokoro, or the vowel is
    said on its own ("ah"). The owner heard an echo in the first short vowels, all from slowed words, so
    the listen page offers the best take of each way.
  - **Cut options** reuse a source word: `~N` keeps N ms more (of the vowel after a stop, of a glide), `=N`
    makes the sound N ms long, `^N` adds N dB of hiss (v, z). They come from `trace_options`,
    `length_options` and `boost_options` in a sound's spec, and appear in take names (`vˈæn+v8=200`).
    ng, v, z and r also come 200 and 250 ms long, since stretching to 320 ms may be what the owner heard
    as wrong; v and z also come with 6 and 12 dB more hiss (Kokoro's v has little). `=0` keeps a sound as
    long as Kokoro said it, not stretched. `option_sets` applies several at once (`sˈɪŋ~70=0`).
  - **ng.** At normal speed Kokoro's ng hum lasts only 70-115 ms, shorter than the smallest piece the
    vowels use (120 ms), so every normal-speed ng source used to give no take, and every ng came from a
    word slowed to 0.35-0.45x and stretched hard (up to 59% copied pitch periods). The owner heard three
    rounds of those as wrong. ng now uses pieces down to 60 ms, comes unstretched, and keeps 40-100 ms of
    the vowel before it (`~N` for a nasal): alone, a nasal hum barely says where the tongue is (ZIPA heard
    "el" or nothing); with the vowel's move into it, ZIPA hears ng.
  - **Held sounds.** A source like `vˈæn+v10` has Kokoro hold the v for 10 frames (25 ms each) while
    the rest of the word stays at normal speed (`engine.Kokoro.synth(hold=...)`). Held to about 200 ms,
    v, z and r stay voiced; vowels start to fade past about 150 ms; ng doesn't hold at all (its voicing
    dies out).
  - Praat's PSOLA gives slightly different audio each time, so letter sounds (and the stops, whose
    level follows the vowels) never come out byte for byte the same twice. Words, keywords and
    sentences do.

### Letter sounds for the full tile set

The first eight sounds (a i o t d c g n) are made as above; `--new-only` skips them, but any of them can
be remade with `--names` like every other sound. The rest of the tile set needs sounds Kokoro won't say
alone either. Two things shape how they're made:

- Kokoro's own timing runs late, and slow speeds mostly add silence: a final v, z or l is 80-150 ms
  at any speed. So sounds are found in the audio itself, from words said at 0.3-1.0x speed.
- On their own, hissing sounds (f, th, h, v, z) are heard as nothing by both recognizers, so for
  those the recognizers only rank takes and the acoustic checks decide.

| Sounds | How | Checked for |
| --- | --- | --- |
| e, u | as a, i, o (u from "tub", "cut" and "up": after h and p the formant tracker slips on this voice) | as a, i, o |
| m, ng | as n | as n |
| p, b | as t and d | as t and d |
| s, sh, f, th | the steady hiss of a word-final sound (unvoiced, strong high frequencies), 340 ms. If shorter, the real hiss continues into new noise with the same spectrum (`hiss_extend`): joining copies of the hiss repeated every 100 ms or so, which the owner heard as an echo. s and sh sit 5 dB below the vowel sounds, f and th 9 dB | voicing (a buzz or an "uh"), s too low or sh too high in pitch, length |
| h | the first 70 ms of the breath before the vowel (later in the breath Kokoro's voicing has started, heard as "hih"), continued to 280 ms with noise shaped like the whole breath, smoothed so it keeps the vowel's color without its pulses (a whispered "hhh"). Also 160 and 220 ms long. 12 dB below the vowels | voicing, length |
| v, z, l, r | the steady part, held to 320 ms. v, z and r also come from the start of a word held by Kokoro (`vˈæn+v8`, `zˈɪp+z8`, `ɹˈæt+ɹ10`): Kokoro devoices a final v or z (the old v was heard as f), and r from "er" is a vowel. v and z are lengthened in two bands: the buzz with PSOLA, the hiss with matching noise (PSOLA alone smears the hiss into a hum; joining copies left seams). l and r use PSOLA | voicing, dropouts, sounding mechanical, a stretch over 2.5x |
| ch, j | like a stop, with a longer release (ch up to 190 ms), 5 dB below the vowels. j keeps 50 ms of the vowel of "job" (`trace_ms`), as /g/ does: with the release alone, both recognizers heard /ch/. The owner asked for a longer j, so it is also cut from slower words with 70-110 ms of the vowel (`trace_options`) | as t and d |
| qu, x, nk | cut out of a word: qu from the k burst to where the vowel takes over ("quiz"), x from the k burst to the end of the s ("fox"), nk from the ng hum to the end of the k ("junk") | length, an "uh" after, both recognizers |
| w, y | from where voicing starts to where the vowel takes over (F2 halfway to the vowel's), not stretched, so there is very little vowel. w is also cut 30 and 60 ms later (`trace_options`): the owner heard the first w as wrong | voicing, length, both recognizers |
| ai ee oa igh u_e oo ow oi ar or er | said on their own like a word ("A", "E", "oh", "eye", "you", "ooh", "ow", "oy", "are", "or", "er") and checked like a word | as words |

### Checks

Each word is said seven ways: alone; with a full stop or "!"; with a full stop, a little slower and a
little faster; and, as fallbacks, cut out of "The word is ..." (said straight on, or after a full
stop for a real pause). Keywords are said the same ways. Every take is checked and the kept take is
the one with no hard problems, then the fewest phoneme problems, then the best score:

- hard problems: whispered or breathy (low voicing or harmonics-to-noise), clipping, a clip that
  ends mid-sound, leftover sound from the carrier phrase, or no real pause to cut at;
- phoneme problems: both recognizers (ZIPA and wav2vec2-espeak) hear a different consonant, or a
  different /ɪ/ or /ɑ/; the vowel is closer to another vowel of the same voice (F1/F2, only for
  vowel pairs that voice's own references keep apart); a first /t/ or /k/ isn't aspirated; a first
  /d/ or /g/ has a long gap before voicing (sounds like /t/ or /k/) or a loud hum before it; a first
  /n/ is faint; a final /t/ or /k/ release is faint, or a voiced "uh" follows it.

**Both recognizers must be happy** (`qa.happiness`, `add_happiness`). Each one must prefer exactly the
target over any one sound swapped or dropped, and both together must not hear an extra sound before or
after it (an "uh" after a stop, the "y" of "you" before oo, an "l" left from the word a sound was cut
from). ZIPA alone hears an extra sound around almost any lone sound, so an extra sound only counts when
both hear one. A few habits of each recognizer on this voice don't count (`qa.ACCEPT`): ZIPA writes
/ʌ/ and /ɑ/ as "a", both hear /ʌ/ as /ɑ/, wav2vec2 almost never writes /æ/, and an r after a vowel is
often folded into it. After hard problems, takes both recognizers are happy with rank first. When no take is clean,
words get a third round with other random seeds, long vowels are also said other ways
(`phonemes.WHOLE_MORE`: held with "ː", or started with a catch "ʔ" so oo can't start with a "y"),
and letter sounds have more source words, each with three seeds (`phonemes.MORE_SOURCES`). /d/ and /b/
may also keep the start of the vowel, as /g/ does, if that is what the recognizers hear as /d/ or /b/.

Recognizers have known biases on this audio, so their scores also rank takes. Of the phoneme problems
above, only a different sound comes from the recognizers, and it is raised only when both agree; the
rest are measured from the audio. Vowels are only compared where both are reliable: /ɪ/, /ɑ/, and the long
vowels, vowel pairs and r-vowels (/æ/, /ɛ/, /ʌ/, /i/ and /u/ are checked by their formants instead). Every
word and keyword is said alone three ways first; the slower, faster and carrier takes are tried
only when none of those three is clean. Sentences are checked only at their edges. Clips with any problem are
marked `check` in `manifest.json`, with the reasons. Each voice's manifest also lists which vowel
comparisons its references could not support. A person still listens to every letter sound before it
ships: the checks passed /g/, /ow/, /j/ and /w/ when the owner heard them as wrong.

### Picking by ear

Without `--all-takes`, a rebuild honors the earlier owner pick. With `--all-takes`, a remake explores
all eligible sources and spellings even when a pick exists. The previous selection remains in
`PICKED`; the page also copies the shipped clip for comparison. Before replacing a run choice,
an exploratory remake saves its WAV, MP3 and record under a path containing the WAV hash. The page
plays that previous choice beside the live clip when they differ, in addition to at most four new
takes. Earlier snapshots stay in the run's previous folder. Only the run folder changes.

Every run writes `listen.html` in the run folder: a plain local page (not part of the site) with every
clip still waiting for the owner's ear, kept across runs (`manifest.json`'s `to_hear`). For each clip
it plays the lab's live clip, then at most four takes (`LISTEN_TAKES`): the best take of each of the best
ways the clip was made (held by Kokoro, from a slowed word, said on its own, shorter, written another way).
A run can make hundreds of takes of a sound; the first pages showed them all, folded, and the owner
said no person would go through 500. The owner picks a take, keeps the live clip, or says none sound
right, and copies the box at the bottom back. Takes turned down are recorded (`rejected`) and never
shown again, so the next page offers four others.

Every checkpoint stores pending, rejected and shown choices with the audio it describes. New audio
stays in a temporary staging folder until that checkpoint. A failed replacement rolls back; opening
a run after interruption recovers its last complete checkpoint. Unfinished synthesis after that
checkpoint must be rerun. Applying picks preflights the whole batch, then encodes in staging before
replacing any choices. A failed later pick leaves earlier choices and the manifest intact. Each
selection token carries the exact WAV hash from its page, so an older box cannot select overwritten
audio even after the page is rebuilt. Keep-live and none-right responses carry a fingerprint of the shown takes and
live clip; changed comparisons cannot clear or reject unheard takes. Old boxes without hashes require
a new listen and selection.

`--pick "<the box>"` puts each picked take in the run folder as the exact file the owner heard (WAV and
MP3) and prints the lines to add to `PICKED` in `phonemes.py`, so later runs make the same take: a take
kind for words, keywords and whole vowels (`'words/pin': 'dot2'`), the source for a cut letter sound
(`'sounds/d': 'dˈʌt~50'`). Picked and kept clips leave the page; the rest stay. Smoothed sounds (vowels,
n, m, ng, v, z, l, r) come out slightly different on each run; the masters keep the exact audio. /g/ is
pinned in its spec instead, and /j/ in `PICKED`. The letter sounds the owner heard and didn't flag are
listed in `KEPT`, and stay as shipped until the owner says otherwise. A test checks that every letter
sound is in `PICKED` or `KEPT` (or is /g/), so a new sound needs the owner's ear before it ships.

`--review` checks the clips the lab ships now with the same checks, without making anything: what
both recognizers hear and every problem, printed and saved as `review.json`. For real words and
keywords, Whisper (as in Monster Math) also writes down the word it hears: it heard the old "cake" as
"Take.", which the phoneme checks only half caught. Words that sound the same ("son" for sun) are flagged
too, so read those flags with that in mind. A letter sound cut from a word is checked as the run that made it would
when that run's record is in the folder and its MP3 is the shipped one; otherwise where the burst is, is
measured from the clip.

### Runs and output

Both recognizers (ZIPA-CR small, CC BY 4.0, and wav2vec2-espeak, Apache-2.0) are required and come from
the local cache; `--zipa` and `--w2v2` take other model folders. `--voices af_heart,af_nicole` makes other
voices (their voice files must be downloaded first).

Content comes straight from the lab (`labs/letter-chaining/tools/content.js` reads `js/data.js` and
`js/words.js`), so new words and sentences are picked up automatically; how each letter sound is
made, and each keyword's phonemes, are in `phonemes.py`.

Output for each voice: `words/`, `keywords/`, `sentences/` (same names as the lab's `assets/audio/`),
`sounds/<letter>.wav` and `sounds/<letter>-long.wav`, and `manifest.json`. Every clip but the `-long`
ones is saved as a WAV master and the MP3 the lab ships. Every take that was tried is kept under
`takes/` for comparison.

## Monster Math

Every line comes from `labs/monster-math/tools/list-phrases.js`, the same list the page uses, so new
lines are picked up automatically: counts ("three"), problems ("three plus two"), answers ("Yes!
Three plus two is five!") and instructions.

### Why the dictionary is enough here

Monster Math has no letter sounds or made-up words, so ordinary pronunciation is right, and lines go
through Kokoro's dictionary. As in Letter Chains, a word the dictionary doesn't know stops the build
instead of being guessed. Words said another way are listed in `SAY_AS`:

- "X" is said as "ex". The dictionary reads "X." as an abbreviation and drops the pause after it,
  so "That one has an X. Skip it." ran together. "ex" is the same /ˈɛks/ and keeps the pause.
- "and" is stressed. Unstressed, "One and four make five!" was heard as "One in four".
- Lines without end punctuation ("three", "three plus two") are said with a full stop, so every
  count and problem ends the same way.
- Lines are said at speed 0.9, a little slower than Letter Chains, for kindergarten.

### Single words

Kokoro garbles a single short word: on its own, "two" came out as "ess-yoo" and "six" as "sex", whatever
the seed, speed or punctuation. So one-word lines (the counts) are said after a carrier sentence, "The
word is.", and cut out at the pause the full stop gives, as Letter Chains does. That way all eleven
counts came out clean, and they are all made the same way. Longer lines try the carrier when the
plain take fails.

### Extra sounds at the edges

Kokoro sometimes adds a short sound at the edge of a line, most often on short ones:

- a voiced "uh" before a first s, f or th ("uh-six", heard as "a seven");
- an "uh" after a last s ("six-uh");
- a hiss after a last voiced sound ("nine-ss", heard as "nines").

`clean_edges` finds these from the line's first and last sound and the audio around them (hiss is
high-pitched noise with no voicing; "uh" is voiced and low-pitched), and cuts them with a short fade.
A last v, z or th keeps 100 ms of hiss, because those end with a little hiss in normal speech (a
shorter cut lost the v of "five"). A last stop (t, d, k, g, p, b) or j is left alone, because its
release is a burst of noise, and a last ch is treated like s. The cuts are listed for each clip in
`manifest.json` and on `listen.html`.

### The review

Every clip receives automatic checks. These compare approximate recognizer output and acoustic
measurements; passing does not establish every phoneme. A person listens to unresolved cases:

- **Words.** Whisper (`openai/whisper-small.en`, MIT, about 1 GB) writes down the words it hears,
  and they must match the line. Digits, signs, punctuation, words that sound the same ("to"/"two",
  "ex"/"X") and two words written as one ("ChickSits") don't count as differences. Whisper guesses whole words, so it can hear "two" in a clip
  that sounds like "ess-yoo".
- **Sounds.** wav2vec2-espeak (`facebook/wav2vec2-lv-60-espeak-cv-ft`, Apache-2.0, about 1.3 GB)
  writes down the sounds it hears, with no dictionary to guess from, and they are lined up with the
  sounds Kokoro was asked for. It catches an extra sound before or after the line and a wrong sound
  in a number word. Ordinary variation is allowed: a swallowed unstressed vowel, a weak r after a
  vowel, a glottal catch, a sound shared by two words ("three equals").
- **Vowels.** On this voice the sound recognizer can't tell short i, e and a apart (it heard a real
  "tin" as "ten"), so in number words those vowels are measured (F1 and F2). The recognizer only finds
  where the vowel is. A count said on its own is compared with the same voice's own careful vowels in
  hid, head and had, made the same way. Inside a sentence vowels drift toward the middle, so there each
  number word is compared with the same word in the other lines instead: "seven" is in 67 of them, and
  a wrong vowel stands out from the rest. Its height (F1) must differ, since an odd F2 with a normal F1
  is the formant tracker slipping. Missing alignment, failed measurements, incomplete vowel references
  and too few comparable sentence measurements remain unresolved. Ordinary vocabulary with stressed
  short i, e or a has no number-word formant reference, so it is marked for listening even when the
  recognizer agrees.
- **Glitches.** A pause anywhere but right after a word followed by punctuation (the sound recognizer
  gives the word positions), or any pause over 500 ms (the lines pause up to 330 ms); the sound cutting
  out (digital silence it drops into within a few samples); a loud click; a pitch jump (creaky voice at
  the end of a sentence reads as half the pitch, so that is left out).
- **Basics.** Not clipped, not cut off at the end, not whispered or breathy (harmonics-to-noise below
  5 dB over the voiced part, so the hissing sounds of "six" don't count), and no extra sound left at
  either edge.
- **Counts.** "zero" to "ten" are compared with each other: length, pitch, and a falling end. A count
  may be creaky (vocal fry) for at most 40% of the word; the counts run 0 to 34%, and "five" is the
  creakiest however it's made, least at 5% faster, which is how it ships.

Uncertain vowel distinctions are recorded separately as listening review and do not trigger
repeated synthesis. A likely audio defect is made again, up to seven takes for a one-word line and six for a longer one (a new
seed, with or without the carrier, a 3% or 5.5% change in speed; a new seed alone barely changes
Kokoro's output). The best take is kept: the fewest problems, then the fewest sounds the recognizer
heard differently, then the clearest voice (`rank_take`). The middle step matters for two-sound words:
"up" heard as /ɑː p/ and as /b/ both fail, and only the first is close. A clip that still fails
is marked `check` in `manifest.json`, shown first on `listen.html`, and listed when the run ends. The
comparisons across lines (counts, vowels) run after every clip is made; remake a clip they flag with
`--only`, and it is checked against the others.

### How well the review works

The checks were tested on known-bad clips (made-up glitches added to good clips, real Kokoro defects
from earlier runs, and deliberately wrong vowels) and on the good clips:

| Test | Result |
| --- | --- |
| The 328 clips of the original shipped run, under its original checks | 0 flagged then |
| 30 good clips, nothing added (false alarms) | 30 passed |
| Real Kokoro defects from earlier runs: "uh-six-uh", "a seven", "one-d", "uh-five", "nines", "ess-yoo" for two, a "five" that lost its v, "One in four" | 8 of 8 caught |
| Deliberately wrong vowels in number words: "sex", "tin" (alone and in sentences), "sivven" | 7 of 7 caught ("sivven" only just) |
| A 300 ms gap added mid-line | 30 of 30 caught |
| A 60 ms dropout | 29 of 30 caught (the miss zeroed a stretch already 31 dB below the loudest part) |
| A loud click (±0.8) | 30 of 30 caught |
| A quiet click (±0.1) | 0 of 30: it jumps less than a natural "s" does |
| An 80 ms stutter (a stretch said three times) | 12 of 30 caught |

Whisper alone would have passed "ess-yoo" for "two" and "zix" for "six"; the sound and vowel checks
caught them.

What they can't judge: whether the voice sounds warm and natural. A model that predicts how people
would rate naturalness (torchaudio's SQUIM) was tried and couldn't tell the bad clips from the good
ones, so it isn't used.

### Runs and output

For Monster Math, Story Puzzles, Sound Boxes and Sentence Builder, `--review` checks run-folder WAVs. It prints the
source and whether manifest hashes link the WAV to a byte-identical shipped MP3. A mismatch is
visible in the output and listen page; it cannot establish what children hear. Use `--review --live`
to check the actual shipped MP3 against the current spoken line. After a review, the listen page
plays the source just reviewed; after synthesis, it plays run MP3s. Live review stores its target
text separately, preserving the run's synthesis text and audio hashes for shipping provenance.
Letter Chains' `--review` always checks shipped clips.

`--only` compares the new clips with the other lines of the last full run, and keeps its speed. A full run takes about 10 minutes, and the same settings make the same
clips: rerun at 96 kbps on 2026-11-04, all 328 came out as the same takes.

Output for the voice: `phrases/<id>.mp3` (what ships: 96 kbps mono), `wav/<id>.wav` (24 kHz masters),
`manifest.json` (what was heard, check results, every take tried) and `listen.html`, a plain local
page that plays every clip with the ones to check first.

## Story Puzzles

`story_puzzles.py` runs Monster Math's pipeline and review (above) on the lines from
`labs/story-puzzles/tools/list-phrases.js`: each story's six lines, "Let's read …" with its title,
and the directions. The
stories have no letter sounds or made-up words, so the dictionary is right for almost every word. A few
are forced to exact phonemes in every line (`FORCE`):

- short o is the "ah" of dot, as the lab teaches it: dog, dogs, log, frog, on and off. The dictionary
  gives them the "aw" vowel, which would make dog and dot sound different;
- names the dictionary doesn't know: Sid, Kim.

"and" is stressed, as in Monster Math, so "Sid digs and digs" is never heard as "digs in digs".

The original shipped run made 73 clips with none flagged under the checks used then. Later the ten bare titles were replaced by
"Let's read …" lines, made with `--only` in that run's folder: a title said on its own sounded abrupt,
and "This story is called …" sounded like an announcement rather than the start of a story. Check
that "read" comes out as "reed" (`ɹˈid` in the manifest). Two lines were rewritten rather than
shipped flagged: the title "Sid Digs" (both recognizers heard "said", on every take) became "Sid Can Dig", and
"Then Gus naps on a rug" (heard as "Gus snaps") became "Then the pup naps on a rug". As in Letter
Chains, the recognizers often hear this voice's short i as short e ("mitt" as "met"). The current
policy leaves ordinary short i, e and a unresolved for listening. A recognizer difference alone is
not evidence to remake a clip; listen before changing it.

## Sound Boxes

Sound Boxes plays letter sounds, words and a few spoken directions. Only the directions are made here.
The letter sounds and words are Letter Chains' clips, copied unchanged by
`labs/sound-boxes/tools/copy-clips.js`: the owner picked every letter sound by ear, and a remade one
can't ship without that pick, so Sound Boxes never makes its own. The lab's tests check that each copy
is byte-identical to its Letter Chains source.

`sound_boxes.py` runs Monster Math's pipeline and review (above) on the lines from
`labs/sound-boxes/tools/list-phrases.js`: "Which picture?", "Listen again.", "Tap a box for each
sound." and "Put the letters in the boxes." They are ordinary words, so the dictionary is used as is.
Its only short o word, "box"/"boxes", already comes out with the "ah" of dot (`bˈɑks`), so nothing is
forced; a new direction with a short o word needs the same check in `manifest.json`.

The first run (2026-11-05) made all four with none left to check, each on its first take.

## Sentence Builder

`sentence_builder.py` runs Monster Math's pipeline and review (above) on the lines from
`labs/sentence-builder/tools/list-phrases.js`: the five questions, the directions, "Let's tell the
story of …" with each title, every sentence at every level, and every word tile on its own. One-word
tiles are cut from "The word is." as the counts are; tiles of a few words ("to the pond") get a full
stop like any line without end punctuation. Ordinary words only, so the dictionary is used, with:

- `FORCE`: short o is the "ah" of dot. The dictionary gives dog, frog, log and on the "aw" vowel, so
  they are forced to /ɑ/ as in Story Puzzles; hot, hops, rock, pond and box already come out as /ɑ/.
  "read" is forced to `ɹˈid`: the dictionary reads "Now you read it." in the past tense ("red").
- `SAY_LINE`: the "duck" tile is said as "duck!". As "duck." it was heard as "Doc" on every seed and
  speed tried (14 takes); "duck!" at the lab's speed is heard as "Duck" and passes every check.
- "the" stays the weak /ðə/ the dictionary gives before a consonant.

The first full run (2026-12-01) made 114 clips. Four still fail a check, each heard by the recognizers
the way they hear this voice everywhere, and they ship as the best take for a person to listen to:
"chick" (Whisper "Check", but its vowel measures as the voice's own /ɪ/), "the-pig-sits" (Whisper
"sets"), "up" (heard /ɑː p/: /ʌ/ heard as /ɑ/, which fails a two-sound word on its own) and
"little" (its final l heard as a vowel). misaki writes every flap as `T` for this model, so "little"
can't be given an explicit ɾ through the dictionary. As in Story Puzzles, ordinary short i, e and a
are left for listening: 83 more lines are marked only for that, and 27 have nothing to check.

## Telling schools

Tell schools the default voice is computer-generated. Kokoro's model card notes that part of its
training audio was made by commercial text-to-speech systems.
