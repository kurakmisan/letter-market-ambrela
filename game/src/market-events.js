// Scheduled market events: three price shocks per game, dealt from the seed and
// announced on the news ticker one day ahead so the player can speculate on them.
import { shockPrices } from './letter-market.js';

export const MARKET_EVENTS = [
  { id: 'vowel-crash', name: 'VOWEL CRASH', letters: 'AEIOU', factor: 0.6, effect: 'A E I O U fall 40%' },
  { id: 'rare-rally', name: 'RARE RALLY', letters: 'JQXZ', factor: 2, effect: 'J Q X Z double in price' },
  { id: 'vowel-drought', name: 'VOWEL DROUGHT', letters: 'AEIOU', factor: 1.6, effect: 'A E I O U jump 60%' },
  { id: 'consonant-squeeze', name: 'CONSONANT SQUEEZE', letters: 'LNRST', factor: 1.5, effect: 'L N R S T jump 50%' },
  { id: 'heavy-letter-slump', name: 'HEAVY LETTER SLUMP', letters: 'FKVWY', factor: 0.6, effect: 'F K V W Y fall 40%' },
];

// Three different events, one early, one mid-game and one late.
export function scheduleMarketEvents(random) {
  const chosen = random.shuffled(MARKET_EVENTS).slice(0, 3);
  const days = [random.whole(3, 4), random.whole(6, 7), random.whole(9, 10)];
  const schedule = {};
  days.forEach((day, slot) => { schedule[day] = chosen[slot]; });
  return schedule;
}

export function eventOnDay(schedule, day) {
  return schedule[day] || null;
}

export function applyMarketEvent(market, event) {
  shockPrices(market, event.letters, event.factor);
}
