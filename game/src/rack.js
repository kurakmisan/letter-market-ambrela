// The rack: the letters a trader owns. Each owned letter is either spelled into
// today's word or waiting in stock.
import { RACK_SLOTS } from './config.js';

export function createRack() {
  return { holdings: [], wordIds: [], nextId: 1 };
}

export function rackIsFull(rack) {
  return rack.holdings.length >= RACK_SLOTS;
}

// A newly bought letter goes straight onto the end of the word being spelled.
export function addBoughtLetter(rack, letter, paid, day, priceBeforeBuy) {
  const holding = { id: rack.nextId++, letter, paid, boughtOnDay: day, priceBeforeBuy };
  rack.holdings.push(holding);
  rack.wordIds.push(holding.id);
  return holding;
}

export function lettersInWord(rack) {
  return rack.wordIds.map((id) => rack.holdings.find((holding) => holding.id === id));
}

export function lettersInStock(rack) {
  return rack.holdings.filter((holding) => !rack.wordIds.includes(holding.id));
}

export function spelledWord(rack) {
  return lettersInWord(rack).map((holding) => holding.letter).join('');
}

export function findInStock(rack, letter) {
  return lettersInStock(rack).find((holding) => holding.letter === letter) || null;
}

export function moveToWord(rack, id) {
  const owned = rack.holdings.some((holding) => holding.id === id);
  if (!owned || rack.wordIds.includes(id)) return false;
  rack.wordIds.push(id);
  return true;
}

export function moveToStock(rack, id) {
  const at = rack.wordIds.indexOf(id);
  if (at === -1) return false;
  rack.wordIds.splice(at, 1);
  return true;
}

export function moveLastWordLetterToStock(rack) {
  if (rack.wordIds.length === 0) return false;
  rack.wordIds.pop();
  return true;
}

export function clearWord(rack) {
  rack.wordIds = [];
}

// The most recent letter bought on the given day, or null: the one "undo buy" refunds.
export function latestPurchaseOn(rack, day) {
  for (let at = rack.holdings.length - 1; at >= 0; at--) {
    if (rack.holdings[at].boughtOnDay === day) return rack.holdings[at];
  }
  return null;
}

export function discardHoldings(rack, ids) {
  rack.holdings = rack.holdings.filter((holding) => !ids.includes(holding.id));
  rack.wordIds = rack.wordIds.filter((id) => !ids.includes(id));
}
