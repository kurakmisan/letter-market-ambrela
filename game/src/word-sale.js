// Selling a word: prices it letter by letter (each sold letter floods the market
// before the next one sells), applies the length bonus and the buyer's contract.
import { LENGTH_MULTIPLIER, SHORTEST_WORD, LONGEST_WORD } from './config.js';
import { isRealWord } from './dictionary.js';
import { priceOf, floodedPrice, floodPriceAfterSale } from './letter-market.js';
import { contractIsMet } from './contracts.js';

// Returns null when the word can be sold, or a short reason the player can read.
export function whyWordCannotSell(word, wordsAlreadySold = []) {
  if (word.length === 0) return 'Spell a word first: buy letters from the market.';
  if (word.length < SHORTEST_WORD) return `Too short: a word needs at least ${SHORTEST_WORD} letters.`;
  if (word.length > LONGEST_WORD) return `Too long: a word has at most ${LONGEST_WORD} letters.`;
  if (!isRealWord(word)) return `${word} is not in the dictionary. No sale.`;
  if (wordsAlreadySold.includes(word)) return `You already sold ${word}. Buyers want a new word.`;
  return null;
}

// What the word would fetch right now, itemised. Does not change the market.
export function quoteWordSale(market, word, contract) {
  const runningPrice = {};
  const lines = [];
  for (const letter of word) {
    const price = letter in runningPrice ? runningPrice[letter] : priceOf(market, letter);
    lines.push({ letter, price });
    runningPrice[letter] = floodedPrice(price);
  }
  const lettersTotal = lines.reduce((sum, line) => sum + line.price, 0);
  const multiplier = LENGTH_MULTIPLIER[word.length] || 0;
  const wordValue = Math.round(lettersTotal * multiplier);
  const contractMet = contract !== null && contractIsMet(contract, word);
  const contractBonus = contractMet ? contract.bonus : 0;
  return { word, lines, lettersTotal, multiplier, wordValue, contractMet, contractBonus, total: wordValue + contractBonus };
}

// Carries the sale out on the market: every letter sold drops in price, once per copy.
export function floodMarketWithWord(market, word) {
  for (const letter of word) floodPriceAfterSale(market, letter);
}
