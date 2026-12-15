/* Primary Labs · Sentence Builder: everything the page says out loud.
   Each phrase has an id (also its clip's file name, assets/audio/phrases/<id>.mp3) and the text to
   say: the directions, "Let's tell the story of …" with each story's title, every sentence at every
   level, and every tile on its own. A sentence or tile used more than once has one clip.
   No page code here: tools/list-phrases.js and the tests read this file in Node. */
(function (root) {
  'use strict';
  var SN = (root.SN = root.SN || {});

  var table = {}, order = [];
  /* The same id with the same text is one phrase; the same id with different text is a mistake. */
  function add(id, say) {
    if (table[id]) {
      if (table[id].say !== say) throw new Error('Phrase id ' + id + ' has two texts: ' + table[id].say + ' / ' + say);
      return id;
    }
    table[id] = { id: id, say: say };
    order.push(id);
    return id;
  }

  /* "to the pond" → "to-the-pond", "The dog runs." → "the-dog-runs". */
  function slug(text) { return text.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''); }

  /* Ids for each kind of line. The app only ever asks for these. */
  var ids = {
    // The title is always said in a sentence, so it never comes out of nowhere.
    start: function (story) { return story.id + '-start'; },
    ask: function (stepId) { return 'ask-' + stepId; },
    word: function (text) { return slug(text); },
    sentence: function (s, level) { return slug(SN.sentenceText(s, level)); },
    tryAgain: function () { return 'try-again'; },
    readIt: function () { return 'read-it'; },
    done: function () { return 'done'; }
  };

  /* The question for each step, said when its slot opens. */
  var ASK = {
    who: 'Who is in the picture?',
    does: 'What does it do?',
    kind: 'What kind is it?',
    how: 'How does it do that?',
    where: 'Where does it do that?'
  };
  (SN.STEPS || []).forEach(function (st) { add(ids.ask(st.id), ASK[st.id]); });
  add(ids.tryAgain(), 'Look at the picture. Try again.');
  add(ids.readIt(), 'Now you read it.');
  add(ids.done(), 'You did it! Now read your story.');

  (SN.STORIES || []).forEach(function (story) {
    add(ids.start(story), 'Let\'s tell the story of ' + story.title + '.');
    story.sentences.forEach(function (s) {
      SN.LEVELS.forEach(function (level) { add(ids.sentence(s, level), SN.sentenceText(s, level)); });
    });
  });
  (SN.STORIES || []).forEach(function (story) {
    story.sentences.forEach(function (s) {
      SN.STEPS.forEach(function (st) {
        [s[st.id].word].concat(s[st.id].others).forEach(function (w) { add(ids.word(w), w); });
      });
    });
  });

  /* Every line a build of a story (js/build.js) can say, so the page can load those clips first. */
  function forBuild(b) {
    var list = [ids.start(b.story), ids.tryAgain(), ids.readIt(), ids.done()];
    b.steps.forEach(function (st) { list.push(ids.ask(st.id)); });
    b.story.sentences.forEach(function (s, k) {
      b.steps.forEach(function (st) {
        list.push(ids.sentence(s, st.level));
        b.trays[k][st.id].forEach(function (w) { list.push(ids.word(w)); });
      });
    });
    return list.filter(function (id, i) { return list.indexOf(id) === i; });
  }

  SN.Phrases = {
    ids: ids,
    forBuild: forBuild,
    get: function (id) { return table[id] || null; },
    all: function () { return order.map(function (id) { return table[id]; }); }
  };
})(typeof window !== 'undefined' ? window : this);
