# Audio clips

Every line Sentence Builder says plays from a clip in `phrases/`: the directions, "Let's tell the story
of …" with each title, every sentence at every level, and every word tile on its own. A sentence or tile
used in more than one place has one clip. A line without a clip falls back to the device's built-in
voice, which sounds different on every computer, so every line should have one.

**These clips are computer-generated** with the "Heart" voice of Kokoro-82M, an open-source voice
model, by the site's `tools/voice/sentence_builder.py`. The automatic checks compare recognized
words and approximate phonemes, tolerate some recognizer variation and look for glitches.
Passing does not guarantee exact pronunciation; unresolved short i/e/a distinctions need listening.
`tools/voice/README.md` explains the method. Do not use macOS voices (Samantha, Daniel and the rest):
Apple allows them for personal use only.

## Replacing a clip

1. Save it as a mono MP3 at 96 kbps, `phrases/<file>.mp3`, using the names below.
2. Run `node tools/build-audio.js --from <manifest.json>`. It checks the actual clip digest against
   the manifest, records text and byte identity, wraps each clip and updates `index.js`.
3. Only the `.js` files need to be deployed.

Trim silence at the start and end, and keep levels even with the other clips.

Regenerate this list with `node tools/list-phrases.js --readme`.

## Directions and sentences (74)

| File | Say |
| --- | --- |
| `ask-who` | Who is in the picture? |
| `ask-does` | What does it do? |
| `ask-kind` | What kind is it? |
| `ask-how` | How does it do that? |
| `ask-where` | Where does it do that? |
| `try-again` | Look at the picture. Try again. |
| `read-it` | Now you read it. |
| `done` | You did it! Now read your story. |
| `wet-dog-start` | Let's tell the story of The Wet Dog. |
| `the-dog-runs` | The dog runs. |
| `the-big-dog-runs` | The big dog runs. |
| `the-big-dog-runs-fast` | The big dog runs fast. |
| `the-big-dog-runs-fast-to-the-pond` | The big dog runs fast to the pond. |
| `the-dog-swims` | The dog swims. |
| `the-big-dog-swims` | The big dog swims. |
| `the-big-dog-swims-gladly` | The big dog swims gladly. |
| `the-big-dog-swims-gladly-in-the-pond` | The big dog swims gladly in the pond. |
| `the-dog-sits` | The dog sits. |
| `the-wet-dog-sits` | The wet dog sits. |
| `the-wet-dog-sits-sadly` | The wet dog sits sadly. |
| `the-wet-dog-sits-sadly-in-the-tub` | The wet dog sits sadly in the tub. |
| `the-dog-jumps` | The dog jumps. |
| `the-wet-dog-jumps` | The wet dog jumps. |
| `the-wet-dog-jumps-up` | The wet dog jumps up. |
| `the-wet-dog-jumps-up-on-the-bed` | The wet dog jumps up on the bed. |
| `hot-pig-start` | Let's tell the story of The Hot Pig. |
| `the-pig-sits` | The pig sits. |
| `the-big-pig-sits` | The big pig sits. |
| `the-big-pig-sits-sadly` | The big pig sits sadly. |
| `the-big-pig-sits-sadly-in-the-sun` | The big pig sits sadly in the sun. |
| `the-pig-runs` | The pig runs. |
| `the-hot-pig-runs` | The hot pig runs. |
| `the-hot-pig-runs-fast` | The hot pig runs fast. |
| `the-hot-pig-runs-fast-to-the-mud` | The hot pig runs fast to the mud. |
| `the-pig-digs` | The pig digs. |
| `the-hot-pig-digs` | The hot pig digs. |
| `the-hot-pig-digs-gladly` | The hot pig digs gladly. |
| `the-hot-pig-digs-gladly-in-the-mud` | The hot pig digs gladly in the mud. |
| `the-wet-pig-sits` | The wet pig sits. |
| `the-wet-pig-sits-still` | The wet pig sits still. |
| `the-wet-pig-sits-still-in-the-mud` | The wet pig sits still in the mud. |
| `little-frog-start` | Let's tell the story of The Little Frog. |
| `the-frog-sits` | The frog sits. |
| `the-little-frog-sits` | The little frog sits. |
| `the-little-frog-sits-still` | The little frog sits still. |
| `the-little-frog-sits-still-on-the-rock` | The little frog sits still on the rock. |
| `the-frog-hops` | The frog hops. |
| `the-little-frog-hops` | The little frog hops. |
| `the-little-frog-hops-up` | The little frog hops up. |
| `the-little-frog-hops-up-on-the-log` | The little frog hops up on the log. |
| `the-frog-swims` | The frog swims. |
| `the-little-frog-swims` | The little frog swims. |
| `the-little-frog-swims-fast` | The little frog swims fast. |
| `the-little-frog-swims-fast-in-the-pond` | The little frog swims fast in the pond. |
| `the-wet-frog-sits` | The wet frog sits. |
| `the-wet-frog-sits-gladly` | The wet frog sits gladly. |
| `the-wet-frog-sits-gladly-on-the-log` | The wet frog sits gladly on the log. |
| `hen-chick-start` | Let's tell the story of Hen and Chick. |
| `the-chick-runs` | The chick runs. |
| `the-little-chick-runs` | The little chick runs. |
| `the-little-chick-runs-fast` | The little chick runs fast. |
| `the-little-chick-runs-fast-to-the-pond` | The little chick runs fast to the pond. |
| `the-chick-sits` | The chick sits. |
| `the-little-chick-sits` | The little chick sits. |
| `the-little-chick-sits-sadly` | The little chick sits sadly. |
| `the-little-chick-sits-sadly-on-the-log` | The little chick sits sadly on the log. |
| `the-hen-runs` | The hen runs. |
| `the-big-hen-runs` | The big hen runs. |
| `the-big-hen-runs-fast` | The big hen runs fast. |
| `the-big-hen-runs-fast-to-the-log` | The big hen runs fast to the log. |
| `the-chick-hops` | The chick hops. |
| `the-little-chick-hops` | The little chick hops. |
| `the-little-chick-hops-up` | The little chick hops up. |
| `the-little-chick-hops-up-on-the-hen` | The little chick hops up on the hen. |

## Word tiles (40)

| File | Say |
| --- | --- |
| `dog` | dog |
| `cat` | cat |
| `pig` | pig |
| `runs` | runs |
| `sits` | sits |
| `swims` | swims |
| `big` | big |
| `little` | little |
| `wet` | wet |
| `fast` | fast |
| `sadly` | sadly |
| `up` | up |
| `to-the-pond` | to the pond |
| `in-the-pond` | in the pond |
| `to-the-tub` | to the tub |
| `duck` | duck |
| `frog` | frog |
| `hot` | hot |
| `gladly` | gladly |
| `in-the-tub` | in the tub |
| `in-the-mud` | in the mud |
| `hen` | hen |
| `jumps` | jumps |
| `on-the-tub` | on the tub |
| `on-the-bed` | on the bed |
| `on-the-box` | on the box |
| `digs` | digs |
| `in-the-sun` | in the sun |
| `on-the-log` | on the log |
| `to-the-mud` | to the mud |
| `naps` | naps |
| `still` | still |
| `bug` | bug |
| `hops` | hops |
| `on-the-rock` | on the rock |
| `fish` | fish |
| `chick` | chick |
| `to-the-log` | to the log |
| `to-the-rock` | to the rock |
| `on-the-hen` | on the hen |
