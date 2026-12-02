// Small helpers for building the page: every renderer creates elements through
// these, so game text is always inserted as text and never as markup.

export function makeElement(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

export function fillWith(parent, children) {
  parent.replaceChildren(...children.filter((child) => child !== null));
}

// 12345 -> "12,345"
export function formatCoins(amount) {
  return Math.round(amount).toLocaleString('en-US');
}

// +8 -> "▲8%", -30 -> "▼30%", 0 -> "•0%"
export function formatMove(percent) {
  if (percent > 0) return `\u25B2${percent}%`;
  if (percent < 0) return `\u25BC${Math.abs(percent)}%`;
  return '\u20220%';
}

export function moveClass(percent) {
  if (percent > 0) return 'is-up';
  if (percent < 0) return 'is-down';
  return 'is-flat';
}

// Restarts a CSS animation on a node by removing and re-adding its class.
export function replayAnimation(node, className) {
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
}
