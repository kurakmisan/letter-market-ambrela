// The full how-to-play screen: opens over the game, takes keyboard focus (main.js makes
// everything under it inert while it is open) and hands focus back when it closes.
// Its text lives in index.html.

let focusBeforeOpening = null;

export function openHowToPlay() {
  const screen = document.getElementById('how-to-play-screen');
  if (!screen.hidden) return;
  focusBeforeOpening = document.activeElement;
  screen.hidden = false;
  // In a short window the card scrolls; keep it at the top so the rules are read first.
  screen.querySelector('[data-action="close-help"]').focus({ preventScroll: true });
  screen.scrollTop = 0;
}

export function closeHowToPlay() {
  const screen = document.getElementById('how-to-play-screen');
  if (screen.hidden) return;
  // Let go of the focused button first: a hidden button that still holds focus would swallow
  // the next Enter or Space meant for the game.
  if (screen.contains(document.activeElement)) document.activeElement.blur();
  screen.hidden = true;
  if (focusBeforeOpening && document.contains(focusBeforeOpening) && focusBeforeOpening !== document.body) {
    focusBeforeOpening.focus();
  }
  focusBeforeOpening = null;
}

export function howToPlayIsOpen() {
  return !document.getElementById('how-to-play-screen').hidden;
}
