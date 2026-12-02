// Balance check, run with plain Node (no browser): plays whole games with the real
// game logic and prints the final wealth, so prices and rank thresholds can be tuned.
// Usage: node tools/balance-bot.mjs [number-of-seeds]
import { everyKnownWord } from '../game/src/dictionary.js';
import { openNewGame, useLetter, sellSpelledWord, endTradingDay, todaysContract, wordsSoldSoFar } from '../game/src/day-cycle.js';
import { quoteWordSale } from '../game/src/word-sale.js';
import { priceOf } from '../game/src/letter-market.js';
import { finalWealth, rankForWealth } from '../game/src/scoring.js';
import { BUY_PRESSURE, TRADING_DAYS } from '../game/src/config.js';

const WORDS = everyKnownWord().map((word) => word.toUpperCase());

// Coins needed to buy the letters of `word` that are not already in stock.
function costToSpell(game, word) {
  const stock = game.rack.holdings.map((holding) => holding.letter);
  const running = {};
  let cost = 0;
  for (const letter of word) {
    const owned = stock.indexOf(letter);
    if (owned !== -1) { stock.splice(owned, 1); continue; }
    const price = letter in running ? running[letter] : priceOf(game.market, letter);
    cost += price;
    running[letter] = Math.round(Math.max(price + 1, price * (1 + BUY_PRESSURE)));
  }
  return { cost, spareStock: stock.length };
}

// The affordable word with the best profit today, limited to words the strategy allows.
function pickWord(game, allows) {
  let best = null;
  const alreadySold = wordsSoldSoFar(game);
  for (const word of WORDS) {
    if (!allows(word) || alreadySold.includes(word)) continue;
    const { cost, spareStock } = costToSpell(game, word);
    if (cost > game.coins || spareStock + word.length > 7) continue;
    const profit = quoteWordSale(game.market, word, todaysContract(game)).total - cost;
    if (best === null || profit > best.profit) best = { word, profit };
  }
  return best;
}

export function playWholeGame(seed, allows) {
  const game = openNewGame(seed);
  const log = [];
  for (let day = 1; day <= TRADING_DAYS; day++) {
    const choice = pickWord(game, allows);
    if (choice !== null && choice.profit > 0) {
      for (const letter of choice.word) {
        const step = useLetter(game, letter);
        if (!step.ok) throw new Error(`seed ${seed} day ${day}: ${step.message}`);
      }
      const sale = sellSpelledWord(game);
      if (!sale.ok) throw new Error(`seed ${seed} day ${day}: ${sale.message}`);
      log.push(`${choice.word}+${game.saleToday.total}`);
    } else {
      log.push('hold');
    }
    endTradingDay(game);
  }
  return { wealth: finalWealth(game), log };
}

const STRATEGIES = {
  greedy: () => true,
  casual: (word) => word.length === 4 || word.length === 5,
  tiny: (word) => word.length === 3,
};

if (process.argv[1] && process.argv[1].endsWith('balance-bot.mjs')) {
  const seeds = Number(process.argv[2]) || 10;
  for (const [name, allows] of Object.entries(STRATEGIES)) {
    const results = [];
    for (let seed = 1; seed <= seeds; seed++) results.push(playWholeGame(seed, allows));
    const wealths = results.map((result) => result.wealth).sort((a, b) => a - b);
    const mean = Math.round(wealths.reduce((sum, wealth) => sum + wealth, 0) / wealths.length);
    console.log(`${name}: min ${wealths[0]} mean ${mean} max ${wealths[wealths.length - 1]} (${rankForWealth(mean)})`);
    console.log(`  seed 1: ${results[0].log.join(' ')}`);
  }
}
