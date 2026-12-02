// Letter Market: boots the page, owns the current game and exposes the trader's
// moves that the keyboard, the mouse and the screenshot poses all share.
import {
  openNewGame, buyLetter, useLetter, placeStockLetter, shelveWordLetter, shelveLastWordLetter,
  clearSpelledWord, undoLastPurchase, dumpStock, sellSpelledWord, endTradingDay,
} from './day-cycle.js';
import { seedForDate, seedFromQuery } from './seeded-random.js';
import { renderMarketBoard } from './render-market-board.js';
import { renderTradingDesk } from './render-trading-desk.js';
import { renderSaleReceipt, renderTradeLog } from './render-receipt.js';
import { renderClosingSummary } from './render-closing-summary.js';
import { openHowToPlay, closeHowToPlay, howToPlayIsOpen } from './how-to-play.js';
import { listenToKeyboard } from './input-keyboard.js';
import { listenToMouse } from './input-mouse.js';
import { poseFromQuery, stageScreenshotPose } from './screenshot-poses.js';
import { replayAnimation } from './dom-helpers.js';

const WELCOME = { ok: true, tone: 'info', message: 'Day 1 opens. Buy letters, spell a word, press Enter to sell it.' };

const byId = (id) => document.getElementById(id);
const view = {
  app: byId('app'),
  statDay: byId('stat-day'),
  statCoins: byId('stat-coins'),
  statWorth: byId('stat-worth'),
  newsTicker: byId('news-ticker'),
  marketBoard: byId('market-board'),
  contractCard: byId('contract-card'),
  wordTray: byId('word-tray'),
  saleQuote: byId('sale-quote'),
  stockShelf: byId('stock-shelf'),
  feedback: byId('feedback'),
  sellButton: byId('sell-button'),
  undoButton: byId('undo-button'),
  clearButton: byId('clear-button'),
  endDayButton: byId('end-day-button'),
  rulesCard: byId('rules-card'),
  saleReceipt: byId('sale-receipt'),
  tradeLog: byId('trade-log'),
  titleScreen: byId('title-screen'),
  marketNumber: byId('market-number'),
  closingSummary: byId('closing-summary'),
  behindOverlays: [...document.querySelectorAll('.top-bar, .news-ticker, .trading-floor')],
};

const dailySeed = seedFromQuery(window.location.search) ?? seedForDate();
const session = { seed: dailySeed, game: openNewGame(dailySeed), screen: 'title', feedback: WELCOME };

function startGame(seed) {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  session.seed = seed;
  session.game = openNewGame(seed);
  session.feedback = WELCOME;
  showScreen('trading');
  redraw();
}

function showScreen(screen) {
  session.screen = screen;
  view.app.dataset.screen = screen;
  view.titleScreen.hidden = screen !== 'title';
  view.closingSummary.hidden = screen !== 'summary';
  fenceOffCoveredScreens(howToPlayIsOpen());
}

// Whatever sits under an open overlay is made inert, so Tab and Enter can never reach
// a button the player cannot see (the board under the title, the title under the help).
function fenceOffCoveredScreens(helpOpen) {
  const boardCovered = helpOpen || session.screen !== 'trading';
  for (const part of view.behindOverlays) part.inert = boardCovered;
  view.titleScreen.inert = helpOpen;
  view.closingSummary.inert = helpOpen;
}

function openHelp() {
  openHowToPlay();
  fenceOffCoveredScreens(true);
}

// The fence comes down first, so focus can return to the button that opened the help.
function closeHelp() {
  fenceOffCoveredScreens(false);
  closeHowToPlay();
}

function redraw() {
  renderMarketBoard(view.marketBoard, session.game);
  renderTradingDesk(view, session.game, session.feedback);
  renderSaleReceipt(view.saleReceipt, view.rulesCard, session.game);
  renderTradeLog(view.tradeLog, session.game);
}

// Shows the result of a move on the feedback line; a refused move shakes it.
function report(result) {
  session.feedback = result;
  redraw();
  if (!result.ok) replayAnimation(view.feedback, 'refused');
}

function whenTrading(move) {
  if (session.screen === 'trading') report(move(session.game));
}

const trader = {
  screen: () => session.screen,
  game: () => session.game,
  hasSoldToday: () => session.game.phase === 'sold',
  helpIsOpen: howToPlayIsOpen,
  openHelp,
  closeHelp,
  playDaily: () => startGame(dailySeed),
  playRandom: () => startGame(1 + Math.floor(Math.random() * 999999)),
  playAgain: () => startGame(session.seed),
  typeLetter: (letter) => whenTrading((game) => useLetter(game, letter)),
  buyFromMarket: (letter) => whenTrading((game) => buyLetter(game, letter)),
  placeFromStock: (id) => whenTrading((game) => placeStockLetter(game, id)),
  shelveFromWord: (id) => whenTrading((game) => shelveWordLetter(game, id)),
  unplaceLastLetter: () => whenTrading(shelveLastWordLetter),
  clearWord: () => whenTrading(clearSpelledWord),
  undoBuy: () => whenTrading(undoLastPurchase),
  dumpStock: () => whenTrading(dumpStock),
  sellWord: () => whenTrading(sellSpelledWord),
  endDay() {
    if (session.screen !== 'trading') return;
    const result = endTradingDay(session.game);
    if (session.game.phase === 'closed') {
      renderClosingSummary(view.closingSummary, session.game);
      showScreen('summary');
    }
    report(result);
  },
};

view.marketNumber.textContent = `MARKET #${dailySeed} \u00B7 the same prices, contracts and news for everyone who plays it`;
listenToKeyboard(trader);
listenToMouse(view.app, trader);
showScreen('title');
redraw();

const pose = poseFromQuery(window.location.search);
if (pose !== null) stageScreenshotPose(trader, pose);
