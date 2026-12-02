// Scoring: what a trader is worth during the game and which title they earn at the end.
import { LIQUIDATION_RATE, TRADER_RANKS } from './config.js';
import { priceOf } from './letter-market.js';

export function stockMarketValue(game) {
  return game.rack.holdings.reduce((sum, holding) => sum + priceOf(game.market, holding.letter), 0);
}

// Coins in hand plus stock at today's prices: the number on the top bar.
export function netWorth(game) {
  return game.coins + stockMarketValue(game);
}

// Unsold stock is dumped at a discount when the last day closes.
export function liquidationValue(game) {
  return Math.floor(stockMarketValue(game) * LIQUIDATION_RATE);
}

export function finalWealth(game) {
  return game.coins + liquidationValue(game);
}

export function rankForWealth(wealth) {
  let earned = TRADER_RANKS[0];
  for (const rank of TRADER_RANKS) {
    if (wealth >= rank.atLeast) earned = rank;
  }
  return earned.title;
}

// The next title up and how many coins away it is, or null at the top rank.
export function nextRankAbove(wealth) {
  const next = TRADER_RANKS.find((rank) => rank.atLeast > wealth);
  return next ? { title: next.title, coinsAway: next.atLeast - wealth } : null;
}

export function bestSale(sales) {
  return sales.reduce((best, sale) => (best === null || sale.total > best.total ? sale : best), null);
}
