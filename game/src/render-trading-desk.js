// Draws the trader's desk: the top-bar numbers, the news ticker, today's contract,
// the word being spelled with its live sale quote, the stock shelf and the feedback line.
import { TRADING_DAYS, RACK_SLOTS, LENGTH_MULTIPLIER } from './config.js';
import { priceOf } from './letter-market.js';
import { lettersInWord, lettersInStock, latestPurchaseOn } from './rack.js';
import { contractIsMet } from './contracts.js';
import { quoteWordSale } from './word-sale.js';
import { todaysContract, todaysEvent, tomorrowsEvent, quoteSpelledWord, wordsSoldSoFar } from './day-cycle.js';
import { netWorth, dumpValue } from './scoring.js';
import { makeElement, fillWith, formatCoins } from './dom-helpers.js';

export function renderTradingDesk(view, game, feedback) {
  renderTopBarNumbers(view, game);
  renderNewsTicker(view.newsTicker, game);
  renderContractCard(view.contractCard, game);
  renderWordTray(view.wordTray, game);
  renderSaleQuote(view.saleQuote, game);
  renderStockShelf(view.stockShelf, game);
  renderDeskButtons(view, game);
  renderFeedback(view.feedback, feedback);
}

function renderTopBarNumbers(view, game) {
  view.statDay.textContent = `${game.day}/${TRADING_DAYS}`;
  view.statCoins.textContent = formatCoins(game.coins);
  view.statWorth.textContent = formatCoins(netWorth(game));
}

// Today's news, and tomorrow's so the player can buy ahead of a crash or a rally.
function renderNewsTicker(ticker, game) {
  const today = todaysEvent(game);
  const tomorrow = tomorrowsEvent(game);
  const parts = [makeElement('b', 'ticker-label', `DAY ${game.day} NEWS`)];
  parts.push(makeElement('span', today ? 'ticker-today hot' : 'ticker-today',
    today ? `TODAY: ${today.name} \u2014 ${today.effect}` : 'TODAY: calm trading'));
  if (game.day >= TRADING_DAYS) {
    parts.push(makeElement('span', 'ticker-tomorrow hot', 'LAST DAY: unsold stock is dumped at half price tonight'));
  } else {
    parts.push(makeElement('span', tomorrow ? 'ticker-tomorrow hot' : 'ticker-tomorrow',
      tomorrow ? `TOMORROW: ${tomorrow.name} \u2014 ${tomorrow.effect}` : 'TOMORROW: no news yet'));
  }
  // Refill only when the news changed, so the live region is announced once and not on every move.
  const headline = parts.map((part) => part.textContent).join(' | ');
  if (ticker.dataset.headline === headline) return;
  ticker.dataset.headline = headline;
  fillWith(ticker, parts);
}

function renderContractCard(card, game) {
  const contract = todaysContract(game);
  const word = lettersInWord(game.rack).map((holding) => holding.letter).join('');
  const met = game.saleToday ? game.saleToday.contractMet : contractIsMet(contract, word);
  card.classList.toggle('met', met);
  fillWith(card, [
    makeElement('span', 'contract-label', "TODAY'S BUYER WANTS"),
    makeElement('span', 'contract-wants', contract.wants),
    makeElement('span', 'contract-bonus', `${met ? '\u2713 ' : ''}BONUS +${contract.bonus}`),
  ]);
}

// Seven slots; a filled slot shows the letter and what that copy will sell for right now.
function renderWordTray(tray, game) {
  const placed = lettersInWord(game.rack);
  const word = placed.map((holding) => holding.letter).join('');
  const prices = quoteWordSale(game.market, word, null).lines.map((line) => line.price);
  const slots = [];
  for (let slot = 0; slot < RACK_SLOTS; slot++) {
    const holding = placed[slot];
    if (!holding) {
      slots.push(makeElement('span', 'tray-slot empty', ''));
      continue;
    }
    const button = makeElement('button', 'tray-slot filled');
    button.type = 'button';
    button.dataset.action = 'shelve';
    button.dataset.id = String(holding.id);
    button.setAttribute('aria-label', `${holding.letter}, sells for ${prices[slot]}. Click to move back to stock.`);
    button.append(makeElement('span', 'slot-letter', holding.letter), makeElement('span', 'slot-price', prices[slot]));
    slots.push(button);
  }
  fillWith(tray, slots);
}

// The running sum under the tray: letters, length bonus, contract, total - or what is missing.
function renderSaleQuote(line, game) {
  line.classList.remove('ready', 'waiting', 'done');
  if (game.saleToday) {
    line.classList.add('done');
    line.textContent = `Sold ${game.saleToday.word} for ${formatCoins(game.saleToday.total)} coins. Press Enter for the next day.`;
    return;
  }
  const { word, blocker, quote } = quoteSpelledWord(game);
  if (word.length === 0) {
    line.classList.add('waiting');
    line.textContent = 'Buy letters to spell a word of 3 to 7 letters.';
    return;
  }
  if (blocker !== null) {
    const sum = quoteWordSale(game.market, word, null).lettersTotal;
    const reason = wordsSoldSoFar(game).includes(word) ? 'already sold, spell a new word' : 'not a sellable word yet';
    line.classList.add('waiting');
    line.textContent = `${word} = ${sum} coins of letters \u00B7 ${reason}`;
    return;
  }
  line.classList.add('ready');
  const bonusText = quote.contractMet ? ` + ${quote.contractBonus} contract` : '';
  fillWith(line, [
    makeElement('span', 'quote-sum', `\u2713 ${word}: ${quote.lettersTotal} \u00D7 ${LENGTH_MULTIPLIER[word.length]}${bonusText} =`),
    makeElement('b', 'quote-total', `SELLS FOR ${formatCoins(quote.total)}`),
  ]);
}

function renderStockShelf(shelf, game) {
  const stock = lettersInStock(game.rack);
  const items = [makeElement('span', 'shelf-label', 'STOCK')];
  if (stock.length === 0) {
    items.push(makeElement('span', 'shelf-empty', 'empty \u2014 letters you keep wait here and move with the market'));
  }
  for (const holding of stock) {
    const price = priceOf(game.market, holding.letter);
    const button = makeElement('button', 'stock-letter');
    button.type = 'button';
    button.dataset.action = 'place';
    button.dataset.id = String(holding.id);
    button.setAttribute('aria-label', `${holding.letter} in stock, worth ${price}, bought for ${holding.paid}. Click to use it.`);
    button.append(makeElement('span', 'slot-letter', holding.letter), makeElement('span', 'slot-price', price));
    items.push(button);
  }
  if (stock.length > 0) items.push(dumpButton(game, stock));
  fillWith(shelf, items);
}

// The way out when stock letters spell nothing: sell them all for scrap at half price.
function dumpButton(game, stock) {
  const coins = dumpValue(game.market, stock);
  const button = makeElement('button', 'dump-button', `DUMP AT \u00BD PRICE +${formatCoins(coins)} `);
  button.type = 'button';
  button.dataset.action = 'dump';
  button.disabled = game.phase !== 'trading';
  button.setAttribute('aria-label', `Dump all ${stock.length} stock letters at half price for ${coins} coins`);
  button.append(makeElement('kbd', '', '-'));
  return button;
}

function renderDeskButtons(view, game) {
  const trading = game.phase === 'trading';
  const quote = trading ? quoteSpelledWord(game) : null;
  view.sellButton.disabled = !trading;
  view.sellButton.classList.toggle('ready', trading && quote.blocker === null);
  view.undoButton.disabled = !trading || latestPurchaseOn(game.rack, game.day) === null;
  view.clearButton.disabled = !trading || lettersInWord(game.rack).length === 0;
  const lastDay = game.day >= TRADING_DAYS;
  const label = game.phase === 'sold' ? (lastDay ? 'CLOSE THE MARKET' : 'NEXT DAY \u25B6') : (lastDay ? 'END GAME' : 'END DAY');
  view.endDayButton.firstChild.textContent = `${label} `;
  view.endDayButton.classList.toggle('ready', game.phase === 'sold');
}

function renderFeedback(line, feedback) {
  line.className = `feedback tone-${feedback.tone}`;
  if (line.textContent !== feedback.message) line.textContent = feedback.message;
}
