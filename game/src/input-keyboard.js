// Keyboard play: the whole game can be played without a mouse.
// A-Z use or buy a letter, Backspace unplace, Delete undo buy, Enter sell,
// Space end day, Escape clear, - dump stock at half price, ? help.

export function listenToKeyboard(trader) {
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (routeKey(trader, event)) event.preventDefault();
  });
}

// Returns true when the key was a game command (so the browser should not also act on it).
function routeKey(trader, event) {
  const key = event.key;
  const pressesFocusedButton = event.target instanceof HTMLButtonElement && (key === 'Enter' || key === ' ');

  if (trader.helpIsOpen()) {
    if (pressesFocusedButton) return false;
    if (key === 'Escape' || key === 'Enter' || key === ' ' || key === '?') {
      trader.closeHelp();
      return true;
    }
    return false;
  }
  if (key === '?') {
    trader.openHelp();
    return true;
  }
  if (pressesFocusedButton) return false;

  switch (trader.screen()) {
    case 'title': return routeTitleKey(trader, key);
    case 'summary': return routeSummaryKey(trader, key);
    default: return routeTradingKey(trader, key);
  }
}

function routeTitleKey(trader, key) {
  if (key === 'Enter') { trader.playDaily(); return true; }
  if (key === 'n' || key === 'N') { trader.playRandom(); return true; }
  return false;
}

function routeSummaryKey(trader, key) {
  if (key === 'Enter' || key === 'r' || key === 'R') { trader.playAgain(); return true; }
  if (key === 'n' || key === 'N') { trader.playRandom(); return true; }
  return false;
}

function routeTradingKey(trader, key) {
  if (/^[a-zA-Z]$/.test(key)) {
    // Typing means the player is spelling, so a button left focused must not swallow Enter later.
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    trader.typeLetter(key.toUpperCase());
    return true;
  }
  switch (key) {
    case 'Backspace': trader.unplaceLastLetter(); return true;
    case 'Delete': trader.undoBuy(); return true;
    case 'Escape': trader.clearWord(); return true;
    case '-': trader.dumpStock(); return true;
    case 'Enter': if (trader.hasSoldToday()) trader.endDay(); else trader.sellWord(); return true;
    case ' ': trader.endDay(); return true;
    default: return false;
  }
}
