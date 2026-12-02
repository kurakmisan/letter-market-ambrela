// Scoring: what a trader is worth during the game and which title they earn at the end.
import { LIQUIDATION_RATE, TRADER_RANKS } from './config.js';
import { priceOf } from './letter-market.js';

export function stockMarketValue(game) {
  return marketValueOf(game.market, game.rack.holdings);
}

// What a scrap dealer pays for the given holdings: the liquidation rate, rounded down.
export function dumpValue(market, holdings) {
  return Math.floor(marketValueOf(market, holdings) * LIQUIDATION_RATE);
}

// Coins in hand plus stock at today's prices: the number on the top bar.
export function netWorth(game) {
  return game.coins + stockMarketValue(game);
}

// Unsold stock is dumped at a discount when the last day closes.
export function liquidationValue(game) {
  return dumpValue(game.market, game.rack.holdings);
}

export function finalWealth(game) {
  return game.coins + liquidationValue(game);
}

function marketValueOf(market, holdings) {
  return holdings.reduce((sum, holding) => sum + priceOf(market, holding.letter), 0);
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
