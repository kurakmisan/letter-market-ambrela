// Screenshot poses: ?shot=<pose>&seed=1 plays the real game, through the same
// moves the keyboard makes, until it reaches the moment to photograph.
// Poses: trading (a round in progress), howto, receipt (just sold), summary (day ten closed).
import { TRADING_DAYS, RACK_SLOTS } from './config.js';
import { isRealWord } from './dictionary.js';
import { priceOf } from './letter-market.js';
import { quoteWordSale } from './word-sale.js';
import { todaysContract, tomorrowsEvent, wordsSoldSoFar } from './day-cycle.js';

// Everyday words the house trader likes to sell; it picks the most profitable one it can afford.
const HOUSE_WORDS = [
  'JUKEBOX', 'QUICKLY', 'JACKPOT', 'EXACTLY', 'SWIFTLY', 'MIXTURE', 'WHISKEY', 'VILLAGE', 'MAJESTY', 'MYSTERY',
  'BALLOON', 'THRIFTY', 'KITCHEN', 'TRAFFIC', 'MARKET', 'PROFIT', 'WEALTH', 'TRADER', 'FROZEN', 'JUMBLE',
  'PUZZLE', 'WIZARD', 'VOYAGE', 'FLUFFY', 'BUBBLY', 'COFFEE', 'BROKER', 'BANKER', 'TWELVE', 'TYCOON', 'MIDWAY',
  'MAGIC', 'MONEY', 'HAPPY', 'LUCKY', 'JELLY', 'TOPAZ', 'ZEBRA', 'QUEEN', 'QUOTE', 'QUEST', 'VIXEN', 'WALTZ',
  'JOKER', 'KAYAK', 'HOBBY', 'CHEAP', 'GRAIN', 'STOCK', 'VALUE', 'PRICE', 'THINK', 'MOVIE', 'TOKEN',
  'BOOK', 'MILK', 'TAXI', 'JAZZ', 'WAVE', 'TEAM',
].filter((word) => isRealWord(word));

export function poseFromQuery(search) {
  const pose = new URLSearchParams(search).get('shot');
  return ['trading', 'howto', 'receipt', 'summary'].includes(pose) ? pose : null;
}

export function stageScreenshotPose(trader, pose) {
  document.documentElement.classList.add('still');
  if (pose === 'howto') {
    trader.openHelp();
    return;
  }
  trader.playDaily();
  if (pose === 'trading') {
    sellOneWordPerDayUntil(trader, 3);
    spellWord(trader, chooseHouseWord(trader.game(), RACK_SLOTS - 1));
    stockUpForTomorrow(trader);
  } else if (pose === 'receipt') {
    sellOneWordPerDayUntil(trader, 5);
    spellWord(trader, chooseHouseWord(trader.game(), RACK_SLOTS));
    trader.sellWord();
  } else {
    sellOneWordPerDayUntil(trader, TRADING_DAYS + 1);
  }
}

// Plays full days (spell, sell, end day) until the given day opens or the market closes.
function sellOneWordPerDayUntil(trader, day) {
  while (trader.screen() === 'trading' && trader.game().day < day) {
    const word = chooseHouseWord(trader.game(), RACK_SLOTS);
    if (word !== null) {
      spellWord(trader, word);
      trader.sellWord();
    }
    trader.endDay();
  }
}

function spellWord(trader, word) {
  if (word === null) return;
  for (const letter of word) trader.typeLetter(letter);
}

// The affordable house word with the best profit today (stock letters cost nothing more).
function chooseHouseWord(game, longest) {
  let best = null;
  const alreadySold = wordsSoldSoFar(game);
  for (const word of HOUSE_WORDS) {
    if (word.length > longest || alreadySold.includes(word)) continue;
    const stock = game.rack.holdings.map((holding) => holding.letter);
    let cost = 0;
    for (const letter of word) {
      const owned = stock.indexOf(letter);
      if (owned !== -1) stock.splice(owned, 1);
      else cost += Math.ceil(priceOf(game.market, letter) * 1.1);
    }
    if (cost > game.coins || stock.length + word.length > RACK_SLOTS) continue;
    const profit = quoteWordSale(game.market, word, todaysContract(game)).total - cost;
    if (best === null || profit > best.profit) best = { word, profit };
  }
  return best ? best.word : null;
}

// Buys one letter that tomorrow's news will lift and parks it in stock, as a speculator would.
function stockUpForTomorrow(trader) {
  const event = tomorrowsEvent(trader.game());
  if (event === null || event.factor <= 1) return;
  const before = trader.game().rack.holdings.length;
  trader.typeLetter(event.letters[0]);
  if (trader.game().rack.holdings.length > before) trader.unplaceLastLetter();
}
