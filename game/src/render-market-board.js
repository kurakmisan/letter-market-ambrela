// Draws the market board: 26 letter tiles, each with its live price and how far
// it has moved since yesterday's close. A tile flashes when its price changes.
import { ALPHABET } from './config.js';
import { priceOf, changeSinceYesterday } from './letter-market.js';
import { spelledWord } from './rack.js';
import { makeElement, formatMove, moveClass, replayAnimation } from './dom-helpers.js';

export function renderMarketBoard(board, game) {
  if (board.children.length === 0) buildLetterTiles(board);
  const lettersInUse = new Set(spelledWord(game.rack));
  for (const tile of board.children) {
    const letter = tile.dataset.letter;
    const price = priceOf(game.market, letter);
    const move = changeSinceYesterday(game.market, letter);
    const shownBefore = Number(tile.dataset.price);
    tile.querySelector('.tile-price').textContent = price;
    tile.querySelector('.tile-move').textContent = formatMove(move);
    tile.classList.remove('is-up', 'is-down', 'is-flat');
    tile.classList.add(moveClass(move));
    tile.classList.toggle('in-word', lettersInUse.has(letter));
    tile.classList.toggle('too-dear', game.phase === 'trading' && price > game.coins);
    tile.setAttribute('aria-label', describeTile(letter, price, move));
    tile.dataset.price = String(price);
    if (shownBefore && shownBefore !== price) {
      replayAnimation(tile, price > shownBefore ? 'ticked-up' : 'ticked-down');
    }
  }
}

function buildLetterTiles(board) {
  for (const letter of ALPHABET) {
    const tile = makeElement('button', 'market-tile');
    tile.type = 'button';
    tile.dataset.action = 'buy';
    tile.dataset.letter = letter;
    tile.append(
      makeElement('span', 'tile-letter', letter),
      makeElement('span', 'tile-price', ''),
      makeElement('span', 'tile-move', ''),
    );
    board.append(tile);
  }
}

function describeTile(letter, price, move) {
  const direction = move > 0 ? `up ${move} percent` : move < 0 ? `down ${Math.abs(move)} percent` : 'unchanged';
  return `Buy ${letter} for ${price} coins, ${direction} since yesterday`;
}
