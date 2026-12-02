// The day cycle: one game of ten trading days. Every move a player can make
// (buy, spell, undo, sell, end the day) is a function here that changes the game
// and returns a readable result { ok, tone, message } for the feedback line.
import { ALPHABET, STARTING_COINS, TRADING_DAYS, RACK_SLOTS } from './config.js';
import { createSeededRandom } from './seeded-random.js';
import {
  openLetterMarket, priceOf, raisePriceAfterPurchase, restorePrice, liftScarceLetters, ringOpeningBell,
} from './letter-market.js';
import {
  createRack, rackIsFull, addBoughtLetter, findInStock, moveToWord, moveToStock, moveLastWordLetterToStock,
  clearWord, spelledWord, lettersInWord, lettersInStock, latestPurchaseOn, discardHoldings,
} from './rack.js';
import { rollContractSchedule } from './contracts.js';
import { scheduleMarketEvents, eventOnDay, applyMarketEvent } from './market-events.js';
import { whyWordCannotSell, quoteWordSale, floodMarketWithWord } from './word-sale.js';
import { netWorth, finalWealth, dumpValue } from './scoring.js';

export function openNewGame(seed) {
  const random = createSeededRandom(seed);
  const market = openLetterMarket(random);
  return {
    seed,
    day: 1,
    coins: STARTING_COINS,
    market,
    rack: createRack(),
    contracts: rollContractSchedule(random),
    events: scheduleMarketEvents(random),
    phase: 'trading', // 'trading' -> 'sold' (word sold today) -> next day ... -> 'closed'
    saleToday: null,
    sales: [],
    wealthByDay: [STARTING_COINS],
  };
}

export function todaysContract(game) {
  return game.contracts[game.day - 1];
}

export function todaysEvent(game) {
  return eventOnDay(game.events, game.day);
}

export function tomorrowsEvent(game) {
  return eventOnDay(game.events, game.day + 1);
}

// A word sells once per game: buyers do not pay twice for the same word.
export function wordsSoldSoFar(game) {
  return game.sales.map((sale) => sale.word);
}

// The live quote for the word on the tray, or the reason it cannot be sold yet.
export function quoteSpelledWord(game) {
  const word = spelledWord(game.rack);
  const blocker = whyWordCannotSell(word, wordsSoldSoFar(game));
  if (blocker !== null) return { word, blocker, quote: null };
  return { word, blocker: null, quote: quoteWordSale(game.market, word, todaysContract(game)) };
}

export function buyLetter(game, letter) {
  if (!ALPHABET.includes(letter)) return refuse('That is not a letter the market trades.');
  if (game.phase !== 'trading') return refuse(tradingIsOverMessage(game));
  if (rackIsFull(game.rack)) return refuse(`Rack full: you can hold ${RACK_SLOTS} letters. Sell a word, undo a buy or dump your stock.`);
  const price = priceOf(game.market, letter);
  if (price > game.coins) return refuse(`Not enough coins: ${letter} costs ${price}, you have ${game.coins}.`);
  game.coins -= price;
  const priceBeforeBuy = raisePriceAfterPurchase(game.market, letter);
  addBoughtLetter(game.rack, letter, price, game.day, priceBeforeBuy);
  return accept('info', `Bought ${letter} for ${price}. Demand lifts its price to ${priceOf(game.market, letter)}.`);
}

// Typing a letter spends one from stock when you own it, and buys one when you do not.
export function useLetter(game, letter) {
  if (game.phase !== 'trading') return refuse(tradingIsOverMessage(game));
  const owned = findInStock(game.rack, letter);
  if (owned === null) return buyLetter(game, letter);
  moveToWord(game.rack, owned.id);
  return accept('info', `Placed ${letter} from your stock.`);
}

export function placeStockLetter(game, id) {
  if (game.phase !== 'trading') return refuse(tradingIsOverMessage(game));
  return moveToWord(game.rack, id) ? accept('info', 'Placed a stock letter in the word.') : refuse('That letter is not in your stock.');
}

export function shelveWordLetter(game, id) {
  if (game.phase !== 'trading') return refuse(tradingIsOverMessage(game));
  return moveToStock(game.rack, id) ? accept('info', 'Moved the letter back to stock. You still own it.') : refuse('That letter is not in the word.');
}

export function shelveLastWordLetter(game) {
  if (game.phase !== 'trading') return refuse(tradingIsOverMessage(game));
  return moveLastWordLetterToStock(game.rack)
    ? accept('info', 'Last letter moved back to stock. You still own it.')
    : refuse('The word is already empty.');
}

export function clearSpelledWord(game) {
  if (game.phase !== 'trading') return refuse(tradingIsOverMessage(game));
  clearWord(game.rack);
  return accept('info', 'Word cleared. Your letters wait in stock.');
}

// Sells the latest letter bought today back at the price paid, and restores its market price.
export function undoLastPurchase(game) {
  if (game.phase !== 'trading') return refuse(tradingIsOverMessage(game));
  const purchase = latestPurchaseOn(game.rack, game.day);
  if (purchase === null) return refuse('Nothing to undo: you have not bought a letter today.');
  game.coins += purchase.paid;
  restorePrice(game.market, purchase.letter, purchase.priceBeforeBuy);
  discardHoldings(game.rack, [purchase.id]);
  return accept('info', `Undid the buy: ${purchase.letter} returned for ${purchase.paid} coins.`);
}

// The way out of a rack clogged with letters that spell nothing: a scrap dealer takes
// every letter waiting in stock (not the ones in the word) at half its market price.
export function dumpStock(game) {
  if (game.phase !== 'trading') return refuse(tradingIsOverMessage(game));
  const stock = lettersInStock(game.rack);
  if (stock.length === 0) return refuse('No stock to dump: only letters waiting outside your word can be dumped.');
  const paid = dumpValue(game.market, stock);
  game.coins += paid;
  discardHoldings(game.rack, stock.map((holding) => holding.id));
  return accept('info', `Dumped ${stock.map((holding) => holding.letter).join(' ')} at half price for ${paid} coins.`);
}

export function sellSpelledWord(game) {
  if (game.phase === 'sold') return refuse('One sale a day: you already sold a word. End the day.');
  if (game.phase !== 'trading') return refuse(tradingIsOverMessage(game));
  const word = spelledWord(game.rack);
  const blocker = whyWordCannotSell(word, wordsSoldSoFar(game));
  if (blocker !== null) return refuse(blocker);
  const soldLetters = lettersInWord(game.rack);
  const quote = quoteWordSale(game.market, word, todaysContract(game));
  const paidForLetters = soldLetters.reduce((sum, holding) => sum + holding.paid, 0);
  floodMarketWithWord(game.market, word);
  game.coins += quote.total;
  discardHoldings(game.rack, soldLetters.map((holding) => holding.id));
  const sale = { ...quote, day: game.day, paidForLetters, profit: quote.total - paidForLetters, contract: todaysContract(game) };
  game.saleToday = sale;
  game.sales.push(sale);
  game.phase = 'sold';
  return accept('good', `Sold ${word} for ${quote.total} coins. Its letters flood the market.`);
}

// Closes today. Letters not sold today grow scarce overnight, then tomorrow's event (if any) hits.
export function endTradingDay(game) {
  if (game.phase === 'closed') return refuse('The market has closed for good. Start a new game.');
  const lettersSoldToday = new Set(game.saleToday ? game.saleToday.word : '');
  const heldToday = game.saleToday === null;
  clearWord(game.rack);
  if (game.day >= TRADING_DAYS) {
    game.phase = 'closed';
    game.wealthByDay.push(finalWealth(game));
    return accept('good', 'The closing bell rings. Your unsold stock is liquidated at half price.');
  }
  game.wealthByDay.push(netWorth(game));
  liftScarceLetters(game.market, lettersSoldToday);
  game.day += 1;
  game.saleToday = null;
  game.phase = 'trading';
  const event = todaysEvent(game);
  if (event !== null) applyMarketEvent(game.market, event);
  ringOpeningBell(game.market);
  const opening = heldToday ? `You held. Day ${game.day} opens` : `Day ${game.day} opens`;
  const news = event !== null ? `${event.name}! ${event.effect}.` : 'Untouched letters rose 8% overnight.';
  return accept(event !== null ? 'alert' : 'info', `${opening}. ${news}`);
}

function tradingIsOverMessage(game) {
  return game.phase === 'sold' ? 'You already sold today. End the day to trade again.' : 'The market has closed for good. Start a new game.';
}

function accept(tone, message) {
  return { ok: true, tone, message };
}

function refuse(message) {
  return { ok: false, tone: 'bad', message };
}
