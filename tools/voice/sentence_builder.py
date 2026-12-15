#!/usr/bin/env python3
"""Primary Labs · Sentence Builder — make the default-voice clips with Kokoro-82M.

    python sentence_builder.py [--out DIR] [--voice af_heart] [--speed 0.9] [--only ID,ID,...]
    python sentence_builder.py [--out DIR] --review [--only ID,ID,...]     check existing clips again

DIR defaults to ~/Documents/Primary Labs audio/runs/sentence-builder.

Every line comes from labs/sentence-builder/tools/list-phrases.js, the same list the page uses: the
five questions, the directions, "Let's tell the story of <title>.", every sentence at every level and
every word tile on its own. Sentence Builder has no letter sounds or made-up words, so lines go
through Kokoro's dictionary with Monster Math's pipeline and checks (monster_math.py), as in
story_puzzles.py: the same takes, edge cleaning, review, levels and MP3 settings, and the same
"and" said stressed ("Hen and Chick"). One-word tiles are cut from "The word is." as the counts are.

FORCE sets a few words to exact phonemes in every line (any capitalization):
  - short o is the "ah" of dot, as the labs teach it, so dog, frog, log and on are forced to /ɑ/
    (the dictionary gives them the "aw" vowel), exactly as story_puzzles.py forces them. The other
    short o words here (hot, hops, rock, pond, box) already come out with /ɑ/.
  - "read" is "reed": the dictionary reads "Now you read it." in the past tense ("red").

SAY_LINE says a tile another way when every take of the plain word failed the checks: "duck." was
heard as "Doc" on every seed and speed, and "duck!" is heard as "Duck".

Writes the same files as monster_math.py: DIR/<voice>/phrases/<id>.mp3 (copy these into
labs/sentence-builder/assets/audio/phrases/), wav/, manifest.json and listen.html.
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import monster_math as mm  # noqa: E402

mm.LAB = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'labs', 'sentence-builder')
mm.RUN_NAME = 'sentence-builder'
mm.__doc__ = __doc__

# misaki symbols: stress mark ˈ before the vowel, ɡ is U+0261 (see phonemes.py)
FORCE = {
    'on': 'ˌɑn',
    'dog': 'dˈɑɡ', 'log': 'lˈɑɡ', 'frog': 'fɹˈɑɡ',
    'read': 'ɹˈid',
}

SAY_LINE = {'duck': 'duck!'}

_spoken = mm.spoken


def spoken(text):
    t = _spoken(SAY_LINE.get(text, text))
    for word, ps in FORCE.items():
        t = re.sub(r'(?<![\[\w])(%s)\b' % re.escape(word), lambda m, p=ps: '[%s](/%s/)' % (m.group(1), p), t,
                   flags=re.IGNORECASE)
    return t


mm.spoken = spoken

_listen_page = mm.listen_page


def listen_page(manifest):
    return _listen_page(manifest).replace('Monster Math', 'Sentence Builder')


mm.listen_page = listen_page

if __name__ == '__main__':
    mm.main()
