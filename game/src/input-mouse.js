// Mouse play: every clickable thing carries a data-action, and one listener on
// the app turns clicks into the trader's moves.

export function listenToMouse(app, trader) {
  app.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (target === null || target.disabled) return;
    // A real pointer click should not leave the button focused, or Enter would press it again
    // instead of selling the word. Keyboard activation (detail 0) keeps its focus.
    if (event.detail > 0 && target instanceof HTMLElement) target.blur();
    performAction(trader, target.dataset.action, target.dataset);
  });
}

function performAction(trader, action, data) {
  switch (action) {
    case 'buy': trader.buyFromMarket(data.letter); break;
    case 'place': trader.placeFromStock(Number(data.id)); break;
    case 'shelve': trader.shelveFromWord(Number(data.id)); break;
    case 'sell': trader.sellWord(); break;
    case 'undo': trader.undoBuy(); break;
    case 'clear': trader.clearWord(); break;
    case 'dump': trader.dumpStock(); break;
    case 'end-day': trader.endDay(); break;
    case 'open-help': trader.openHelp(); break;
    case 'close-help': trader.closeHelp(); break;
    case 'restart': trader.playAgain(); break;
    case 'play-daily': trader.playDaily(); break;
    case 'play-random': trader.playRandom(); break;
    case 'play-again': trader.playAgain(); break;
    default: break;
  }
}
