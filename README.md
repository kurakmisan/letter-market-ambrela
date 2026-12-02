# Letter Market

A stock exchange for the alphabet: a small, complete word game for desktop Chrome.
Buy letters at live prices, spell a real word, sell it. Every letter you sell floods
the market and crashes its own price, so the word you leaned on yesterday is worth
less today.

Static files only, no build step, no network. Open `game/index.html` from any static
server.

## Rules

- You start with 200 coins and trade for 10 days.
- Each day: buy letters (your rack holds 7), spell one real English word of 3 to 7
  letters, and sell it. One sale a day; no word can be sold twice in a game.
- A sale pays the sum of the letters' prices at the moment of sale, times a length
  bonus: 3 letters x1, 4 x1.5, 5 x2, 6 x3, 7 x4.
- Unsold letters stay in your stock. After day 10 they are sold at half price.
- A rack clogged with letters that spell nothing is never a dead end: DUMP sells the
  letters in stock (not the ones in your word) at half price, any trading day.
- Final wealth sets your rank, from Street Peddler to Alphabet Tycoon.

## The twist: your words move the market

- **Flood.** Each letter you sell drops 30%, one copy at a time, so inside one word
  the second copy of a letter already sells cheaper (the receipt shows it).
- **Scarcity.** Every letter you did not sell today rises 8% overnight.
- **Demand.** Buying a letter nudges its price up 6%.
- **Contract.** Each day one buyer pays bonus coins for a word of a given shape
  (ends in -ED, has a doubled letter, has 6 or 7 letters, ...).
- **News.** Three price shocks per game (for example VOWEL CRASH, RARE RALLY) are
  announced on the ticker one day ahead, so you can stock up or stay away.

The best word is not the longest one: it is the one built from letters that are
dear today and that you have not flooded yet.

## Controls

| Mouse | Keyboard |
| --- | --- |
| Click a market tile to buy the letter | `A`-`Z` use the letter from stock, or buy it |
| Click a letter in the word to move it to stock | `Backspace` move the last letter to stock |
| Click a stock letter to put it in the word | `Delete` undo the latest buy of today (full refund) |
| SELL WORD / UNDO BUY / CLEAR / END DAY buttons | `Enter` sell, `Space` end day, `Esc` clear, `?` help |
| DUMP AT ½ PRICE button on the stock shelf | `-` dump every stock letter at half price |

The game shows its rules on the board (the HOW TO PLAY card) and on a full help
screen. Every move answers on the feedback line; a sale opens an itemised receipt.

## Run it

    node tools/static-server.mjs      # prints a local address to open in Chrome

`?seed=<number>` picks the market; without it the seed is today's date, so everyone
gets the same daily market. `?shot=trading|howto|receipt|summary&seed=1` plays the
real game to a fixed moment (used for the screenshots).

Hand-in (what the grader runs):

    MAKEFUN_OUTPUT_DIR=out node main.ts

## Layout

- `game/index.html`, `game/styles/*.css`: the page and its look.
- `game/src/`: one job per file. Rules: `config.js`, `letter-market.js`, `rack.js`,
  `word-sale.js`, `contracts.js`, `market-events.js`, `day-cycle.js`, `scoring.js`,
  `dictionary.js`, `seeded-random.js`. Screen: `render-*.js`, `how-to-play.js`,
  `dom-helpers.js`. Input: `input-keyboard.js`, `input-mouse.js`. Boot: `main.js`.
  Screenshot poses: `screenshot-poses.js`.
- `game/vendor/words.min.js`: the word list (data, not code).
- `main.ts`, `vendor/makefun-game.ts`: the hand-in program and the unchanged
  make.fun dossier library.
- `tools/`: development tools, not loaded by the game (static server, screenshots,
  playtest, balance bot, word-list packer).

## Word list

`game/vendor/words.min.js` holds 51,852 words of 3 to 7 letters from the ENABLE word
list (public domain), lowercase a-z only, packed by `tools/build-word-list.mjs`.
Source file: `enable1.txt` from the `dolph/dictionary` repository on GitHub
(https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt),
SHA-256 `3f16130220645692ed49c7134e24a18504c2ca55b3c012f7290e3e77c63b1a89`.

## Tests

The tools need Playwright with Chromium available through `NODE_PATH`; nothing is
installed by this repository.

    node tools/balance-bot.mjs 10          # plays whole games with the real rules, no browser
    node tools/playtest.mjs                # 26 checks in headless Chromium
    node tools/take-screenshots.mjs        # rewrites screenshots/

Measured on 3 December 2026 (headless Chromium, 1280x800):

- `playtest.mjs`: 26 of 26 checks pass. A full 10-day game by mouse only and one by
  keyboard only both reach the closing summary; invalid words, short words, a full
  rack, too-dear letters, a second sale in a day and a repeated word are refused with
  a message; a clogged rack can be dumped; Tab never reaches a control under an open
  overlay; the same seed gives the same game; 0 console errors, 0 page errors,
  0 requests outside the local server; no sideways overflow at 1280, 1100 and 900 px.
- `balance-bot.mjs`, seeds 1 to 10: best-possible play ends between 5,185 and 6,606
  coins, 4-5 letter words only around 2,105, 3-letter words only around 642. All are
  above the 200 starting coins.
- `main.ts`: two runs give byte-identical output in about 0.2 to 0.3 s;
  `dossier.json` is 1.1 MB.

Not tested: real human play sessions, browsers other than Chromium, screen readers.

## License

MIT, see `LICENSE`.
