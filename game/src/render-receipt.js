// Draws the itemised sale receipt shown after a word is sold, and the running
// trade log of every sale so far.
import { FLOOD_DROP, TRADING_DAYS } from './config.js';
import { makeElement, fillWith, formatCoins } from './dom-helpers.js';

// The receipt takes the place of the rules card until the day ends.
export function renderSaleReceipt(receipt, rulesCard, game) {
  const sale = game.phase === 'sold' ? game.saleToday : null;
  receipt.hidden = sale === null;
  rulesCard.hidden = sale !== null;
  if (sale === null) return;

  const letters = makeElement('div', 'receipt-letters');
  const firstPrice = {};
  for (const line of sale.lines) {
    const flooded = line.letter in firstPrice && line.price < firstPrice[line.letter];
    if (!(line.letter in firstPrice)) firstPrice[line.letter] = line.price;
    const chip = makeElement('span', flooded ? 'receipt-chip flooded' : 'receipt-chip');
    chip.append(makeElement('b', '', line.letter), makeElement('span', '', line.price));
    letters.append(chip);
  }

  const contractLine = sale.contractMet
    ? receiptRow(`\u2713 Contract: ${sale.contract.wants}`, `+${sale.contractBonus}`, 'good')
    : receiptRow(`\u2717 Contract missed: ${sale.contract.wants}`, '+0', 'muted');
  const lastDay = sale.day >= TRADING_DAYS;
  const nextButton = makeElement('button', 'action-button sell ready', lastDay ? 'CLOSE THE MARKET ' : 'NEXT DAY \u25B6 ');
  nextButton.type = 'button';
  nextButton.dataset.action = 'end-day';
  nextButton.append(makeElement('kbd', '', 'Enter'));

  fillWith(receipt, [
    makeElement('h2', '', `SOLD! \u00B7 DAY ${sale.day} RECEIPT`),
    makeElement('p', 'receipt-word', sale.word),
    letters,
    receiptRow('Letters at market price', formatCoins(sale.lettersTotal)),
    receiptRow(`${sale.word.length}-letter bonus \u00D7${sale.multiplier}`, formatCoins(sale.wordValue)),
    contractLine,
    receiptRow('TOTAL SALE', `+${formatCoins(sale.total)}`, 'total'),
    receiptRow(`You paid ${formatCoins(sale.paidForLetters)} for the letters`, `profit ${signed(sale.profit)}`, sale.profit >= 0 ? 'good' : 'bad'),
    makeElement('p', 'receipt-reaction', `\u25BC MARKET REACTION: ${uniqueLetters(sale.word)} flooded, \u2212${Math.round(FLOOD_DROP * 100)}% per letter sold. Everything else rises overnight.`),
    nextButton,
  ]);
}

export function renderTradeLog(log, game) {
  const rows = [makeElement('h2', '', 'TRADE LOG')];
  if (game.sales.length === 0) {
    rows.push(makeElement('p', 'log-empty', 'No sales yet. Your receipts will stack up here.'));
  }
  for (const sale of game.sales.slice(-4).reverse()) {
    const row = makeElement('p', 'log-row');
    row.append(
      makeElement('span', 'log-day', `D${sale.day}`),
      makeElement('b', 'log-word', sale.word),
      makeElement('span', 'log-total', `+${formatCoins(sale.total)}${sale.contractMet ? ' \u2605' : ''}`),
    );
    rows.push(row);
  }
  fillWith(log, rows);
}

function receiptRow(label, amount, tone = '') {
  const row = makeElement('p', `receipt-row ${tone}`.trim());
  row.append(makeElement('span', '', label), makeElement('b', '', amount));
  return row;
}

function signed(amount) {
  return amount >= 0 ? `+${formatCoins(amount)}` : `\u2212${formatCoins(Math.abs(amount))}`;
}

function uniqueLetters(word) {
  return [...new Set(word)].join(' ');
}
