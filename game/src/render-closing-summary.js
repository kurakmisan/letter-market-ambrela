// Draws the closing summary after day ten: final wealth, the trader's rank, the
// best word, a bar chart of wealth by day and the full ledger of sales.
import { STARTING_COINS, TRADING_DAYS } from './config.js';
import { finalWealth, liquidationValue, rankForWealth, nextRankAbove, bestSale } from './scoring.js';
import { makeElement, fillWith, formatCoins } from './dom-helpers.js';

export function renderClosingSummary(section, game) {
  const wealth = finalWealth(game);
  const best = bestSale(game.sales);
  const next = nextRankAbove(wealth);
  const growth = Math.round((wealth / STARTING_COINS) * 10) / 10;

  const verdict = makeElement('div', 'summary-verdict');
  verdict.append(
    makeElement('p', 'eyebrow', `CLOSING BELL \u00B7 DAY ${TRADING_DAYS} \u00B7 MARKET #${game.seed}`),
    makeElement('h2', 'summary-title', 'FINAL WEALTH'),
    makeElement('p', 'summary-wealth', `${formatCoins(wealth)} coins`),
    makeElement('p', 'summary-rank', rankForWealth(wealth).toUpperCase()),
    makeElement('p', 'summary-line', `${growth}\u00D7 your ${STARTING_COINS} starting coins`),
    makeElement('p', 'summary-line', `Coins ${formatCoins(game.coins)} + stock sold at half price ${formatCoins(liquidationValue(game))}`),
    makeElement('p', 'summary-line best', best ? `Best word: ${best.word} +${formatCoins(best.total)} on day ${best.day}` : 'You never sold a word.'),
    makeElement('p', 'summary-line next', next ? `${formatCoins(next.coinsAway)} more coins for ${next.title}` : 'Top rank reached. The alphabet is yours.'),
    summaryButtons(),
  );

  const records = makeElement('div', 'summary-records');
  records.append(
    makeElement('h3', '', 'WEALTH BY DAY'),
    wealthChart(game.wealthByDay),
    makeElement('h3', '', 'YOUR SALES'),
    salesLedger(game),
  );

  const card = makeElement('div', 'overlay-card wide summary-card');
  card.append(verdict, records);
  fillWith(section, [card]);
}

function summaryButtons() {
  const buttons = makeElement('div', 'overlay-buttons');
  const again = makeElement('button', 'action-button sell', 'PLAY AGAIN ');
  again.type = 'button';
  again.dataset.action = 'play-again';
  again.append(makeElement('kbd', '', 'Enter'));
  const fresh = makeElement('button', 'action-button', 'NEW MARKET ');
  fresh.type = 'button';
  fresh.dataset.action = 'play-random';
  fresh.append(makeElement('kbd', '', 'N'));
  buttons.append(again, fresh);
  return buttons;
}

// One bar per day close, the tallest bar filling the chart height.
function wealthChart(wealthByDay) {
  const chart = makeElement('div', 'wealth-chart');
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', `Wealth by day: ${wealthByDay.join(', ')}`);
  const peak = Math.max(...wealthByDay, 1);
  wealthByDay.forEach((wealth, day) => {
    const column = makeElement('div', 'chart-column');
    const track = makeElement('div', 'chart-track');
    const bar = makeElement('span', day > 0 && wealth < wealthByDay[day - 1] ? 'chart-bar fell' : 'chart-bar');
    bar.style.height = `${Math.max(3, Math.round((wealth / peak) * 100))}%`;
    track.append(bar);
    column.append(makeElement('span', 'chart-value', compactCoins(wealth)), track, makeElement('span', 'chart-day', day === 0 ? 'start' : `D${day}`));
    chart.append(column);
  });
  return chart;
}

function salesLedger(game) {
  const ledger = makeElement('div', 'sales-ledger');
  for (let day = 1; day <= TRADING_DAYS; day++) {
    const sale = game.sales.find((entry) => entry.day === day);
    const row = makeElement('p', sale ? 'ledger-row' : 'ledger-row held');
    row.append(
      makeElement('span', 'ledger-day', `D${day}`),
      makeElement('b', 'ledger-word', sale ? sale.word : 'held'),
      makeElement('span', 'ledger-total', sale ? `+${formatCoins(sale.total)}${sale.contractMet ? ' \u2605' : ''}` : '\u2014'),
    );
    ledger.append(row);
  }
  return ledger;
}

// 950 -> "950", 1840 -> "1.8k", 12400 -> "12k"
function compactCoins(amount) {
  if (amount < 1000) return String(amount);
  if (amount < 10000) return `${Math.round(amount / 100) / 10}k`;
  return `${Math.round(amount / 1000)}k`;
}
