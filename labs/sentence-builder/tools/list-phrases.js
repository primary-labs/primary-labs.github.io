#!/usr/bin/env node
/* Lists every line Sentence Builder says, for whoever makes the clips (a voice tool or a person).
 *
 *   node tools/list-phrases.js              JSON: [{ "id": "the-dog-runs", "text": "The dog runs." }, ...]
 *   node tools/list-phrases.js --readme     rewrites assets/audio/README.md (the clip list)
 *
 * Each id is listed once, even when a sentence or tile is used in more than one place. The site's
 * tools/voice/sentence_builder.py reads the JSON. Each clip is saved as
 * assets/audio/phrases/<id>.mp3, then wrapped with node tools/build-audio.js.
 */
'use strict';

var fs = require('fs');
var path = require('path');
var vm = require('vm');

/* Loads the stories and phrases the way the page does, and returns window.SN. */
function load() {
  var sandbox = { window: {} };
  vm.createContext(sandbox);
  ['stories.js', 'phrases.js'].forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), sandbox, { filename: f });
  });
  return sandbox.window.SN;
}

function phrases() {
  return load().Phrases.all().map(function (p) { return { id: p.id, text: p.say }; });
}

function table(list) {
  return ['| File | Say |', '| --- | --- |'].concat(list.map(function (p) { return '| `' + p.id + '` | ' + p.text + ' |'; }));
}

/* The ids of the word tiles, so the clip list can show them apart from the sentences. */
function tileIds() {
  var SN = load(), out = {};
  SN.STORIES.forEach(function (story) {
    story.sentences.forEach(function (s) {
      SN.STEPS.forEach(function (st) {
        [s[st.id].word].concat(s[st.id].others).forEach(function (w) { out[SN.Phrases.ids.word(w)] = true; });
      });
    });
  });
  return out;
}

function readme(list) {
  var isTile = tileIds();
  var lines = list.filter(function (p) { return !isTile[p.id]; });
  var tiles = list.filter(function (p) { return isTile[p.id]; });
  return [
    '# Audio clips',
    '',
    'Every line Sentence Builder says plays from a clip in `phrases/`: the directions, "Let\'s tell the story',
    'of …" with each title, every sentence at every level, and every word tile on its own. A sentence or tile',
    "used in more than one place has one clip. A line without a clip falls back to the device's built-in",
    'voice, which sounds different on every computer, so every line should have one.',
    '',
    '**These clips are computer-generated** with the "Heart" voice of Kokoro-82M, an open-source voice',
    "model, by the site's `tools/voice/sentence_builder.py`. The automatic checks compare recognized",
    'words and approximate phonemes, tolerate some recognizer variation and look for glitches.',
    'Passing does not guarantee exact pronunciation; unresolved short i/e/a distinctions need listening.',
    '`tools/voice/README.md` explains the method. Do not use macOS voices (Samantha, Daniel and the rest):',
    'Apple allows them for personal use only.',
    '',
    '## Replacing a clip',
    '',
    '1. Save it as a mono MP3 at 96 kbps, `phrases/<file>.mp3`, using the names below.',
    '2. Run `node tools/build-audio.js --from <manifest.json>`. It checks the actual clip digest against',
    '   the manifest, records text and byte identity, wraps each clip and updates `index.js`.',
    '3. Only the `.js` files need to be deployed.',
    '',
    'Trim silence at the start and end, and keep levels even with the other clips.',
    '',
    'Regenerate this list with `node tools/list-phrases.js --readme`.',
    '',
    '## Directions and sentences (' + lines.length + ')',
    ''
  ].concat(table(lines), ['', '## Word tiles (' + tiles.length + ')', ''], table(tiles)).join('\n') + '\n';
}

if (require.main === module) {
  var list = phrases();
  if (process.argv.includes('--readme')) {
    var out = path.join(__dirname, '..', 'assets', 'audio', 'README.md');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, readme(list));
    console.log('Wrote ' + list.length + ' clips to ' + path.relative(process.cwd(), out));
  } else {
    process.stdout.write(JSON.stringify(list, null, 2) + '\n');
  }
}

module.exports = { phrases: phrases, load: load };
