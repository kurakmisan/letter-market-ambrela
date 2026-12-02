// Packs a plain word list (one word per line) into game/vendor/words.min.js.
// Usage: node tools/build-word-list.mjs <path-to-enable1.txt>
// Keeps only lowercase a-z words of 3 to 7 letters. Words of one length are joined with no
// separator, so the game can slice them back apart by length.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SHORTEST = 3;
const LONGEST = 7;

const sourcePath = process.argv[2];
if (!sourcePath) {
  console.error('usage: node tools/build-word-list.mjs <word-list.txt>');
  process.exit(1);
}

const byLength = {};
for (let length = SHORTEST; length <= LONGEST; length++) byLength[length] = new Set();

for (const line of readFileSync(sourcePath, 'utf8').split('\n')) {
  const word = line.trim();
  if (!/^[a-z]+$/.test(word)) continue;
  if (word.length < SHORTEST || word.length > LONGEST) continue;
  byLength[word.length].add(word);
}

const packed = {};
let total = 0;
for (let length = SHORTEST; length <= LONGEST; length++) {
  const words = [...byLength[length]].sort();
  total += words.length;
  packed[length] = words.join('');
}

const banner = '/* ENABLE word list (public domain), a-z only, 3 to 7 letters, packed by length. */';
const body = `export const PACKED_WORDS_BY_LENGTH=${JSON.stringify(packed)};`;
const target = fileURLToPath(new URL('../game/vendor/words.min.js', import.meta.url));
writeFileSync(target, `${banner}${body}\n`);
console.log(`packed ${total} words into game/vendor/words.min.js`);
