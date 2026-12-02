// Daily buyer contracts: each trading day one buyer pays a bonus for a word of a
// particular shape. The whole ten-day schedule is dealt from the seed.
import { TRADING_DAYS, VOWELS } from './config.js';

export function rollContractSchedule(random) {
  const makers = [
    () => endsWithContract(random.pick(['ED', 'ER', 'LY', 'ING'])),
    () => endsWithContract(random.pick(['Y', 'T', 'ED', 'ER'])),
    () => startsWithContract(random.pick('BCDFGHLMPRSTW'.split(''))),
    () => containsLetterContract(random.pick('BFGHKPVWY'.split(''))),
    () => adjacentVowelsContract(),
    () => doubledLetterContract(),
    () => longWordContract(),
  ];
  const schedule = [];
  let deck = [];
  for (let day = 1; day <= TRADING_DAYS; day++) {
    if (deck.length === 0) deck = random.shuffled(makers);
    schedule.push(deck.pop()());
  }
  return schedule;
}

export function contractIsMet(contract, word) {
  const text = word.toUpperCase();
  switch (contract.kind) {
    case 'endsWith': return text.length > contract.text.length && text.endsWith(contract.text);
    case 'startsWith': return text.startsWith(contract.text);
    case 'containsLetter': return text.includes(contract.text);
    case 'adjacentVowels': return hasTwoVowelsSideBySide(text);
    case 'doubledLetter': return hasDoubledLetter(text);
    case 'longWord': return text.length >= contract.length;
    default: return false;
  }
}

function endsWithContract(ending) {
  const bonus = { ED: 60, ER: 50, LY: 80, ING: 90, Y: 40, T: 35 }[ending];
  return { kind: 'endsWith', text: ending, bonus, wants: `a word ending in -${ending}` };
}

function startsWithContract(letter) {
  return { kind: 'startsWith', text: letter, bonus: 45, wants: `a word starting with ${letter}` };
}

function containsLetterContract(letter) {
  return { kind: 'containsLetter', text: letter, bonus: 40, wants: `a word with the letter ${letter} in it` };
}

function adjacentVowelsContract() {
  return { kind: 'adjacentVowels', bonus: 55, wants: 'two vowels side by side (like RAIN)' };
}

function doubledLetterContract() {
  return { kind: 'doubledLetter', bonus: 60, wants: 'a doubled letter (like BELL)' };
}

function longWordContract() {
  return { kind: 'longWord', length: 6, bonus: 70, wants: 'a word of 6 or 7 letters' };
}

function hasTwoVowelsSideBySide(text) {
  for (let at = 1; at < text.length; at++) {
    if (VOWELS.includes(text[at]) && VOWELS.includes(text[at - 1])) return true;
  }
  return false;
}

function hasDoubledLetter(text) {
  for (let at = 1; at < text.length; at++) {
    if (text[at] === text[at - 1]) return true;
  }
  return false;
}
