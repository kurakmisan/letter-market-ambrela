// The dictionary: answers "is this a real English word?" from the packed word list.
import { PACKED_WORDS_BY_LENGTH } from '../vendor/words.min.js';
import { SHORTEST_WORD, LONGEST_WORD } from './config.js';

let knownWords = null;

export function isRealWord(word) {
  if (typeof word !== 'string') return false;
  const candidate = word.toLowerCase();
  if (candidate.length < SHORTEST_WORD || candidate.length > LONGEST_WORD) return false;
  return loadKnownWords().has(candidate);
}

export function countKnownWords() {
  return loadKnownWords().size;
}

// Every word in the list, for tools that search for anagrams (the playtest bot).
export function everyKnownWord() {
  return [...loadKnownWords()];
}

// The list ships as one long string per word length; cut it into words once, on first use.
function loadKnownWords() {
  if (knownWords !== null) return knownWords;
  knownWords = new Set();
  for (let length = SHORTEST_WORD; length <= LONGEST_WORD; length++) {
    const packed = PACKED_WORDS_BY_LENGTH[length] || '';
    for (let start = 0; start + length <= packed.length; start += length) {
      knownWords.add(packed.slice(start, start + length));
    }
  }
  return knownWords;
}
