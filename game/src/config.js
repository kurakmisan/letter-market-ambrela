// Every number a player reads on screen comes from this file, so the rules card,
// the receipts and the market itself can never disagree.

export const TRADING_DAYS = 10;
export const STARTING_COINS = 200;
export const RACK_SLOTS = 7;
export const SHORTEST_WORD = 3;
export const LONGEST_WORD = 7;

// A sold word pays the sum of its letter prices times this bonus for its length.
export const LENGTH_MULTIPLIER = { 3: 1, 4: 1.5, 5: 2, 6: 3, 7: 4 };

// The twist: selling a letter floods the market, leaving one alone makes it scarce.
export const FLOOD_DROP = 0.3;
export const SCARCITY_RISE = 0.08;
export const BUY_PRESSURE = 0.06;
export const LOWEST_PRICE = 3;
export const HIGHEST_PRICE = 160;

// Unsold stock is dumped at this share of its market price when day ten closes.
export const LIQUIDATION_RATE = 0.5;

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const VOWELS = 'AEIOU';

// Opening prices follow how rare a letter is in English words; each game jitters them.
export const OPENING_PRICES = {
  A: 10, B: 20, C: 18, D: 14, E: 10, F: 22, G: 18, H: 18, I: 10, J: 44, K: 26, L: 14, M: 18,
  N: 12, O: 10, P: 18, Q: 48, R: 12, S: 12, T: 12, U: 14, V: 26, W: 22, X: 40, Y: 20, Z: 44,
};
export const OPENING_JITTER = 0.2;

// Final wealth decides the trader's title, lowest first.
export const TRADER_RANKS = [
  { atLeast: 0, title: 'Street Peddler' },
  { atLeast: 500, title: 'Stall Keeper' },
  { atLeast: 1000, title: 'Word Broker' },
  { atLeast: 2000, title: 'Letter Baron' },
  { atLeast: 3500, title: 'Alphabet Tycoon' },
];
