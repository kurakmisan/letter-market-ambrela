// A small seeded random source: the same seed always deals the same market,
// contracts and events, which makes a "daily market" fair and the game testable.

export function createSeededRandom(seed) {
  let state = scrambleSeed(seed);
  function next() {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    between: (low, high) => low + next() * (high - low),
    whole: (low, high) => low + Math.floor(next() * (high - low + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    shuffled(list) {
      const deck = [...list];
      for (let top = deck.length - 1; top > 0; top--) {
        const other = Math.floor(next() * (top + 1));
        [deck[top], deck[other]] = [deck[other], deck[top]];
      }
      return deck;
    },
  };
}

// Spread small seeds (1, 2, 3...) far apart and never return the all-zero state.
function scrambleSeed(seed) {
  let mixed = (Number(seed) >>> 0) ^ 0x9e3779b9;
  for (let round = 0; round < 4; round++) {
    mixed = Math.imul(mixed ^ (mixed >>> 15), 0x2c1b3c6d) >>> 0;
    mixed = (mixed + 0x7f4a7c15 + round) >>> 0;
  }
  return mixed === 0 ? 0x1234abcd : mixed;
}

// Today's shared market number, e.g. 20261203.
export function seedForDate(date = new Date()) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

// Reads ?seed=123 from the page address; returns null when it is absent or not a number.
export function seedFromQuery(search) {
  const raw = new URLSearchParams(search).get('seed');
  if (raw === null || !/^\d{1,9}$/.test(raw)) return null;
  return Number(raw);
}
