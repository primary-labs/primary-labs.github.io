/* Primary Labs · Sentence Builder: the stories.
   A story is four pictures. For each one the child builds a sentence from word tiles: who and
   does what ("The dog runs."), then what kind, how and where, one step at a time ("The big dog runs
   fast to the pond."). The picture gains the new detail at each level, and every level of the four
   sentences reads as a story on its own, because a teacher setting stops the growth at any level.
   Each step offers the right word and two others. The others are wrong only because of the picture:
   each one makes a sentence that reads fine but doesn't match what is drawn.
   Words are short-vowel words a child can sound out, plus SIGHT and LY_WORDS.
   No page code here: the tests read this file in Node. */
(function (root) {
  'use strict';
  var SN = (root.SN = root.SN || {});

  /* High-frequency words the sentences use that a child can't sound out with short vowels yet. */
  SN.SIGHT = ['the', 'to', 'little'];

  /* Adverbs made of a short-vowel word and -ly. Every tile is spoken when tapped, so these are fair
     to use; the teacher notes name them. */
  SN.LY_WORDS = ['sadly', 'gladly'];

  /* The picture levels, in the order the sentence grows. */
  SN.LEVELS = ['base', 'kind', 'how', 'where'];

  /* The steps in building order. label is what the child sees on the slot (part of speech); term is
     the grammar name for teacher checks; level is the picture the step is built against (who and does
     share the base picture). */
  SN.STEPS = [
    { id: 'who', label: 'Noun', term: 'noun', level: 'base' },
    { id: 'does', label: 'Verb', term: 'verb', level: 'base' },
    { id: 'kind', label: 'Adjective', term: 'adjective', level: 'kind' },
    { id: 'how', label: 'Adverb', term: 'adverb', level: 'how' },
    { id: 'where', label: 'Prepositional phrase', term: 'preposition', level: 'where' }
  ];

  /* sentences: per step { word, others: [two wrong words] }, and one picture per level:
     pics.<level> = { id, alt }. Picture ids are "<story id>-<sentence number>-<level>". */
  SN.STORIES = [
    {
      id: 'wet-dog', title: 'The Wet Dog',
      sentences: [
        {
          who: { word: 'dog', others: ['cat', 'pig'] },
          does: { word: 'runs', others: ['sits', 'swims'] },
          kind: { word: 'big', others: ['little', 'wet'] },
          how: { word: 'fast', others: ['sadly', 'up'] },
          where: { word: 'to the pond', others: ['in the pond', 'to the tub'] },
          pics: {
            base: { id: 'wet-dog-1-base', alt: 'a dog running' },
            kind: { id: 'wet-dog-1-kind', alt: 'a big dog running' },
            how: { id: 'wet-dog-1-how', alt: 'a big dog running fast' },
            where: { id: 'wet-dog-1-where', alt: 'a big dog running fast to a pond' }
          }
        },
        {
          who: { word: 'dog', others: ['duck', 'frog'] },
          does: { word: 'swims', others: ['runs', 'sits'] },
          kind: { word: 'big', others: ['little', 'hot'] },
          how: { word: 'gladly', others: ['sadly', 'fast'] },
          where: { word: 'in the pond', others: ['in the tub', 'in the mud'] },
          pics: {
            base: { id: 'wet-dog-2-base', alt: 'a dog swimming' },
            kind: { id: 'wet-dog-2-kind', alt: 'a big dog swimming' },
            how: { id: 'wet-dog-2-how', alt: 'a big dog swimming, looking glad' },
            where: { id: 'wet-dog-2-where', alt: 'a big dog swimming in a pond, looking glad' }
          }
        },
        {
          who: { word: 'dog', others: ['cat', 'hen'] },
          does: { word: 'sits', others: ['runs', 'jumps'] },
          kind: { word: 'wet', others: ['little', 'hot'] },
          how: { word: 'sadly', others: ['gladly', 'up'] },
          where: { word: 'in the tub', others: ['on the tub', 'in the pond'] },
          pics: {
            base: { id: 'wet-dog-3-base', alt: 'a dog sitting' },
            kind: { id: 'wet-dog-3-kind', alt: 'a wet dog sitting' },
            how: { id: 'wet-dog-3-how', alt: 'a wet dog sitting, looking sad' },
            where: { id: 'wet-dog-3-where', alt: 'a wet dog sitting in a tub, looking sad' }
          }
        },
        {
          who: { word: 'dog', others: ['pig', 'cat'] },
          does: { word: 'jumps', others: ['sits', 'swims'] },
          kind: { word: 'wet', others: ['little', 'hot'] },
          how: { word: 'up', others: ['sadly', 'fast'] },
          where: { word: 'on the bed', others: ['on the box', 'in the tub'] },
          pics: {
            base: { id: 'wet-dog-4-base', alt: 'a dog jumping' },
            kind: { id: 'wet-dog-4-kind', alt: 'a wet dog jumping' },
            how: { id: 'wet-dog-4-how', alt: 'a wet dog jumping up' },
            where: { id: 'wet-dog-4-where', alt: 'a wet dog jumping up onto a bed' }
          }
        }
      ]
    },
    {
      id: 'hot-pig', title: 'The Hot Pig',
      sentences: [
        {
          who: { word: 'pig', others: ['cat', 'hen'] },
          does: { word: 'sits', others: ['runs', 'digs'] },
          kind: { word: 'big', others: ['little', 'wet'] },
          how: { word: 'sadly', others: ['gladly', 'up'] },
          where: { word: 'in the sun', others: ['in the mud', 'on the log'] },
          pics: {
            base: { id: 'hot-pig-1-base', alt: 'a pig sitting' },
            kind: { id: 'hot-pig-1-kind', alt: 'a big pig sitting' },
            how: { id: 'hot-pig-1-how', alt: 'a big pig sitting, looking sad' },
            where: { id: 'hot-pig-1-where', alt: 'a big pig sitting in the sun, looking sad' }
          }
        },
        {
          who: { word: 'pig', others: ['dog', 'duck'] },
          does: { word: 'runs', others: ['sits', 'digs'] },
          kind: { word: 'hot', others: ['little', 'wet'] },
          how: { word: 'fast', others: ['sadly', 'up'] },
          where: { word: 'to the mud', others: ['in the mud', 'to the pond'] },
          pics: {
            base: { id: 'hot-pig-2-base', alt: 'a pig running' },
            kind: { id: 'hot-pig-2-kind', alt: 'a hot pig running' },
            how: { id: 'hot-pig-2-how', alt: 'a hot pig running fast' },
            where: { id: 'hot-pig-2-where', alt: 'a hot pig running fast to some mud' }
          }
        },
        {
          who: { word: 'pig', others: ['cat', 'dog'] },
          does: { word: 'digs', others: ['runs', 'naps'] },
          kind: { word: 'hot', others: ['little', 'wet'] },
          how: { word: 'gladly', others: ['sadly', 'fast'] },
          where: { word: 'in the mud', others: ['in the pond', 'in the tub'] },
          pics: {
            base: { id: 'hot-pig-3-base', alt: 'a pig digging' },
            kind: { id: 'hot-pig-3-kind', alt: 'a hot pig digging' },
            how: { id: 'hot-pig-3-how', alt: 'a hot pig digging, looking glad' },
            where: { id: 'hot-pig-3-where', alt: 'a hot pig digging in mud, looking glad' }
          }
        },
        {
          who: { word: 'pig', others: ['hen', 'frog'] },
          does: { word: 'sits', others: ['digs', 'runs'] },
          kind: { word: 'wet', others: ['little', 'hot'] },
          how: { word: 'still', others: ['sadly', 'up'] },
          where: { word: 'in the mud', others: ['on the log', 'in the pond'] },
          pics: {
            base: { id: 'hot-pig-4-base', alt: 'a pig sitting' },
            kind: { id: 'hot-pig-4-kind', alt: 'a wet pig sitting' },
            how: { id: 'hot-pig-4-how', alt: 'a wet pig sitting still' },
            where: { id: 'hot-pig-4-where', alt: 'a wet pig sitting still in mud' }
          }
        }
      ]
    },
    {
      id: 'little-frog', title: 'The Little Frog',
      sentences: [
        {
          who: { word: 'frog', others: ['bug', 'duck'] },
          does: { word: 'sits', others: ['hops', 'swims'] },
          kind: { word: 'little', others: ['big', 'wet'] },
          how: { word: 'still', others: ['sadly', 'up'] },
          where: { word: 'on the rock', others: ['on the log', 'in the mud'] },
          pics: {
            base: { id: 'little-frog-1-base', alt: 'a frog sitting' },
            kind: { id: 'little-frog-1-kind', alt: 'a little frog sitting' },
            how: { id: 'little-frog-1-how', alt: 'a little frog sitting still' },
            where: { id: 'little-frog-1-where', alt: 'a little frog sitting still on a rock' }
          }
        },
        {
          who: { word: 'frog', others: ['pig', 'bug'] },
          does: { word: 'hops', others: ['sits', 'digs'] },
          kind: { word: 'little', others: ['big', 'wet'] },
          how: { word: 'up', others: ['sadly', 'fast'] },
          where: { word: 'on the log', others: ['on the rock', 'on the box'] },
          pics: {
            base: { id: 'little-frog-2-base', alt: 'a frog hopping' },
            kind: { id: 'little-frog-2-kind', alt: 'a little frog hopping' },
            how: { id: 'little-frog-2-how', alt: 'a little frog hopping up' },
            where: { id: 'little-frog-2-where', alt: 'a little frog hopping up onto a log' }
          }
        },
        {
          who: { word: 'frog', others: ['duck', 'fish'] },
          does: { word: 'swims', others: ['hops', 'sits'] },
          kind: { word: 'little', others: ['big', 'hot'] },
          how: { word: 'fast', others: ['sadly', 'up'] },
          where: { word: 'in the pond', others: ['in the tub', 'in the mud'] },
          pics: {
            base: { id: 'little-frog-3-base', alt: 'a frog swimming' },
            kind: { id: 'little-frog-3-kind', alt: 'a little frog swimming' },
            how: { id: 'little-frog-3-how', alt: 'a little frog swimming fast' },
            where: { id: 'little-frog-3-where', alt: 'a little frog swimming fast in a pond' }
          }
        },
        {
          who: { word: 'frog', others: ['bug', 'hen'] },
          does: { word: 'sits', others: ['swims', 'hops'] },
          kind: { word: 'wet', others: ['big', 'hot'] },
          how: { word: 'gladly', others: ['sadly', 'up'] },
          where: { word: 'on the log', others: ['on the rock', 'in the pond'] },
          pics: {
            base: { id: 'little-frog-4-base', alt: 'a frog sitting' },
            kind: { id: 'little-frog-4-kind', alt: 'a wet frog sitting' },
            how: { id: 'little-frog-4-how', alt: 'a wet frog sitting, looking glad' },
            where: { id: 'little-frog-4-where', alt: 'a wet frog sitting on a log, looking glad' }
          }
        }
      ]
    },
    {
      id: 'hen-chick', title: 'Hen and Chick',
      sentences: [
        {
          who: { word: 'chick', others: ['hen', 'bug'] },
          does: { word: 'runs', others: ['sits', 'naps'] },
          kind: { word: 'little', others: ['big', 'wet'] },
          how: { word: 'fast', others: ['sadly', 'up'] },
          where: { word: 'to the pond', others: ['in the pond', 'to the log'] },
          pics: {
            base: { id: 'hen-chick-1-base', alt: 'a chick running' },
            kind: { id: 'hen-chick-1-kind', alt: 'a little chick running' },
            how: { id: 'hen-chick-1-how', alt: 'a little chick running fast' },
            where: { id: 'hen-chick-1-where', alt: 'a little chick running fast to a pond' }
          }
        },
        {
          who: { word: 'chick', others: ['hen', 'pig'] },
          does: { word: 'sits', others: ['runs', 'digs'] },
          kind: { word: 'little', others: ['big', 'wet'] },
          how: { word: 'sadly', others: ['gladly', 'up'] },
          where: { word: 'on the log', others: ['on the rock', 'in the pond'] },
          pics: {
            base: { id: 'hen-chick-2-base', alt: 'a chick sitting' },
            kind: { id: 'hen-chick-2-kind', alt: 'a little chick sitting' },
            how: { id: 'hen-chick-2-how', alt: 'a little chick sitting, looking sad' },
            where: { id: 'hen-chick-2-where', alt: 'a little chick sitting on a log, looking sad' }
          }
        },
        {
          who: { word: 'hen', others: ['chick', 'duck'] },
          does: { word: 'runs', others: ['sits', 'naps'] },
          kind: { word: 'big', others: ['little', 'wet'] },
          how: { word: 'fast', others: ['sadly', 'up'] },
          where: { word: 'to the log', others: ['on the log', 'to the rock'] },
          pics: {
            base: { id: 'hen-chick-3-base', alt: 'a hen running' },
            kind: { id: 'hen-chick-3-kind', alt: 'a big hen running' },
            how: { id: 'hen-chick-3-how', alt: 'a big hen running fast' },
            where: { id: 'hen-chick-3-where', alt: 'a big hen running fast to the chick on a log' }
          }
        },
        {
          who: { word: 'chick', others: ['hen', 'bug'] },
          does: { word: 'hops', others: ['sits', 'swims'] },
          kind: { word: 'little', others: ['big', 'wet'] },
          how: { word: 'up', others: ['sadly', 'fast'] },
          where: { word: 'on the hen', others: ['on the log', 'on the rock'] },
          pics: {
            base: { id: 'hen-chick-4-base', alt: 'a chick hopping' },
            kind: { id: 'hen-chick-4-kind', alt: 'a little chick hopping' },
            how: { id: 'hen-chick-4-how', alt: 'a little chick hopping up' },
            where: { id: 'hen-chick-4-where', alt: "a little chick hopping up onto the hen's back" }
          }
        }
      ]
    }
  ];

  /* The sentence as built up to a level: sentenceText(s, 'how') → "The big dog runs fast." */
  SN.sentenceText = function (s, level) {
    var n = SN.LEVELS.indexOf(level);
    var words = ['The'];
    if (n >= 1) words.push(s.kind.word);
    words.push(s.who.word, s.does.word);
    if (n >= 2) words.push(s.how.word);
    if (n >= 3) words.push(s.where.word);
    return words.join(' ') + '.';
  };
})(typeof window !== 'undefined' ? window : this);
