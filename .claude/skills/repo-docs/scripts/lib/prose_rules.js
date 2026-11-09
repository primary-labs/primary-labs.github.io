// What check_prose looks for. The docs are written plainly for teachers and the owner, so
// these are the words and marks that make text read like marketing or a chatbot.
'use strict';

// Wordy forms, and the advice printed for each.
const PLAINER = [
  [/\butili[sz](e|es|ed|ing|ation)\b/i, 'write "use"'],
  [/\bleverag(e|es|ed|ing)\b/i, 'write "use"'],
  [/\bin order to\b/i, 'write "to"'],
  [/\bprior to\b/i, 'write "before"'],
  [/\bnumerous\b/i, 'write "many"'],
  [/\bapproximately\b/i, 'write "about"'],
  [/\bfacilitat(e|es|ed|ing)\b/i, 'write "help" or "let"'],
  [/\bcommenc(e|es|ed|ing)\b/i, 'write "start"'],
  [/\bdue to the fact that\b/i, 'write "because"'],
  [/\bat this point in time\b/i, 'write "now"'],
  [/\b(additionally|furthermore|moreover)\b/i, 'write "also", or nothing'],
  [/\bensur(e|es|ed|ing)\b/i, 'write "make sure"'],
  [/\ba (wide )?(range|variety) of\b/i, 'name the things']
];

// Puffery: say what the thing does instead.
const PUFFERY = [
  /\brobust(ly|ness)?\b/i, /\bseamless(ly)?\b/i, /\bcomprehensive(ly)?\b/i, /\bcutting[- ]edge\b/i,
  /\bstate[- ]of[- ]the[- ]art\b/i, /\bdelv(e|es|ing)\b/i, /\bstreamlin(e|es|ed|ing)\b/i,
  /\bempower(s|ed|ing)?\b/i, /\belevat(e|es|ed|ing)\b/i, /\beffortless(ly)?\b/i, /\bcrucial(ly)?\b/i,
  /\bpivotal\b/i, /\bgame[- ]chang(er|ing)\b/i, /\brevolutioni[sz](e|es|ed|ing)\b/i,
  /\bsupercharg(e|es|ed|ing)\b/i, /\bunleash(es|ed|ing)?\b/i, /\bharness(es|ed|ing)?\b/i,
  /\bplethora\b/i, /\bmyriad\b/i, /\btapestry\b/i, /\bintuitive(ly)?\b/i, /\buser-friendly\b/i,
  /\bworld-class\b/i, /\bbest-in-class\b/i, /\bfast-paced\b/i, /\bpowerful\b/i,
  /\bbeautiful(ly)?\b/i, /\bstunning\b/i, /\bdelightful\b/i
];

// Phrases that talk about the text instead of saying the thing.
const FILLER_PHRASES = [
  /\bit('s| is) worth (noting|mentioning)\b/i, /\bneedless to say\b/i, /\bit goes without saying\b/i,
  /\bplease note\b/i, /\bat the end of the day\b/i, /\bdive into\b/i, /\bdeep dive\b/i, /\bin today's\b/i
];

// Intensifiers that add nothing.
const FILLER_WORDS = /\b(actually|really|truly|genuinely|honestly|basically|essentially|literally|simply)\b/i;

// Names as they must be written. The folder is letter-chaining but the lab is Letter Chains.
const NAMES = [
  { pattern: /\bprimary\s*labs?\b/gi, right: 'Primary Labs' },
  { pattern: /\bLetter Chaining\b/g, right: 'Letter Chains' }
];

// Capitalized words a sentence-case heading may still contain. Lab names come from the home page.
const PROPER = ['Primary', 'Labs', 'NYS', 'Next', 'Generation', 'Kokoro', 'Heart', 'Andika', 'Teacher', 'Corner',
  'Common', 'Core', 'Safari', 'Firefox', 'Chrome', 'Mac', 'Apple', 'Python', 'Node', 'GitHub', 'Pages', 'Praat'];

const EM_DASH = /—/;
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️/u;

module.exports = { PLAINER, PUFFERY, FILLER_PHRASES, FILLER_WORDS, NAMES, PROPER, EM_DASH, EMOJI };
