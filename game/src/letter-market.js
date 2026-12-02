// The letter market: a live price for each of the 26 letters and the three forces
// that move it (buying pressure, flooding after a sale, overnight scarcity).
import {
  ALPHABET, OPENING_PRICES, OPENING_JITTER, BUY_PRESSURE, FLOOD_DROP, SCARCITY_RISE,
  LOWEST_PRICE, HIGHEST_PRICE,
} from './config.js';

export function openLetterMarket(random) {
  const prices = {};
  for (const letter of ALPHABET) {
    const jitter = 1 + random.between(-OPENING_JITTER, OPENING_JITTER);
    prices[letter] = clampPrice(OPENING_PRICES[letter] * jitter);
  }
  return { prices, openedToday: { ...prices }, openedYesterday: { ...prices } };
}

export function priceOf(market, letter) {
  return market.prices[letter];
}

// Whole percent a letter has moved since yesterday's opening bell (shown on its tile),
// so yesterday's flood, last night's scarcity and today's trades all show up.
export function changeSinceYesterday(market, letter) {
  const before = market.openedYesterday[letter];
  return Math.round(((market.prices[letter] - before) / before) * 100);
}

// Buying a letter nudges its price up. Returns the price before, so the buy can be undone.
export function raisePriceAfterPurchase(market, letter) {
  const before = market.prices[letter];
  market.prices[letter] = clampPrice(Math.max(before + 1, before * (1 + BUY_PRESSURE)));
  return before;
}

export function restorePrice(market, letter, price) {
  market.prices[letter] = clampPrice(price);
}

// What a price becomes after one copy of the letter is sold into the market.
export function floodedPrice(price) {
  return clampPrice(price * (1 - FLOOD_DROP));
}

export function floodPriceAfterSale(market, letter) {
  market.prices[letter] = floodedPrice(market.prices[letter]);
}

// Overnight, every letter the player did not sell today becomes scarcer and dearer.
export function liftScarceLetters(market, lettersSoldToday) {
  for (const letter of ALPHABET) {
    if (lettersSoldToday.has(letter)) continue;
    const before = market.prices[letter];
    market.prices[letter] = clampPrice(Math.max(before + 1, before * (1 + SCARCITY_RISE)));
  }
}

// A market event multiplies the price of a group of letters at once.
export function shockPrices(market, letters, factor) {
  for (const letter of letters) {
    market.prices[letter] = clampPrice(market.prices[letter] * factor);
  }
}

// Rings the opening bell: today's opening prices become "yesterday" for the tiles,
// and the prices now on the board are recorded as the new day's opening.
export function ringOpeningBell(market) {
  market.openedYesterday = market.openedToday;
  market.openedToday = { ...market.prices };
}

function clampPrice(price) {
  return Math.min(HIGHEST_PRICE, Math.max(LOWEST_PRICE, Math.round(price)));
}
