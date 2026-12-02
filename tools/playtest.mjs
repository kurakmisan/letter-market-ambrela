// Playtest: drives the real game in headless Chromium and checks what the entry
// promises. Prints one line per check with measured numbers; exits 1 on any failure.
// Usage: NODE_PATH=<dir with playwright> node tools/playtest.mjs
import { serveGame, launchChromium } from './static-server.mjs';

const results = [];
function check(name, passed, detail) {
  results.push(passed);
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}: ${detail}`);
}

const { origin, close } = await serveGame();
const browser = await launchChromium();
const consoleErrors = [];
const pageErrors = [];
const foreignRequests = [];
let requestCount = 0;

async function openGame(query = '?seed=1', viewport = { width: 1280, height: 800 }) {
  const page = await browser.newPage({ viewport });
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('request', (request) => {
    requestCount += 1;
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('data:')) foreignRequests.push(url);
  });
  await page.goto(`${origin}/index.html${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('.market-tile').length === 26);
  return page;
}

const text = (page, selector) => page.locator(selector).innerText();
const coins = async (page) => Number((await text(page, '#stat-coins')).replace(/,/g, ''));
const day = async (page) => Number((await text(page, '#stat-day')).split('/')[0]);
const priceOnTile = async (page, letter) => Number(await text(page, `.market-tile[data-letter="${letter}"] .tile-price`));

// Ten everyday words, one per day; none repeats and each is short enough to afford.
const CLICK_WORDS = ['STONE', 'CHAIR', 'PLUMB', 'DWARF', 'GIVEN', 'MOUTH', 'JOKED', 'WAXY', 'SPICE', 'BLANK'];
const KEY_WORDS = ['bread', 'night', 'clump', 'fjord', 'vowel', 'spiky', 'haze', 'quart', 'mixed', 'bugle'];

try {
  // --- A full ten-day game played with the mouse only -------------------------------------
  const mouse = await openGame();
  await mouse.click('[data-action="play-daily"]');
  for (let turn = 0; turn < 10; turn++) {
    for (const letter of CLICK_WORDS[turn]) await mouse.click(`.market-tile[data-letter="${letter}"]`);
    await mouse.click('#sell-button');
    await mouse.waitForSelector('#sale-receipt:not([hidden])');
    await mouse.click('#sale-receipt [data-action="end-day"]');
  }
  const mouseSummary = await mouse.locator('#closing-summary').isVisible();
  const mouseWealth = await text(mouse, '.summary-wealth');
  const mouseRank = await text(mouse, '.summary-rank');
  const mouseLedger = await mouse.locator('.ledger-row:not(.held)').count();
  check('full game with mouse', mouseSummary && mouseLedger === 10, `10 days, ${mouseLedger} sales, final ${mouseWealth}, rank ${mouseRank}`);
  await mouse.click('[data-action="play-again"]');
  check('play again resets', (await day(mouse)) === 1 && (await coins(mouse)) === 200, `day ${await day(mouse)}, coins ${await coins(mouse)}`);
  await mouse.close();

  // --- A full ten-day game played with the keyboard only ----------------------------------
  const keys = await openGame();
  await keys.keyboard.press('Enter');
  for (let turn = 0; turn < 10; turn++) {
    await keys.keyboard.type(KEY_WORDS[turn]);
    await keys.keyboard.press('Enter');
    await keys.waitForSelector('#sale-receipt:not([hidden])');
    await keys.keyboard.press(turn % 2 === 0 ? 'Enter' : 'Space');
  }
  const keySummary = await keys.locator('#closing-summary').isVisible();
  const keyWealth = await text(keys, '.summary-wealth');
  const keyLedger = await keys.locator('.ledger-row:not(.held)').count();
  check('full game with keyboard', keySummary && keyLedger === 10, `10 days, ${keyLedger} sales, final ${keyWealth}`);
  await keys.keyboard.press('Enter');
  check('Enter on summary plays again', (await day(keys)) === 1 && !(await keys.locator('#closing-summary').isVisible()), `day ${await day(keys)}`);
  await keys.close();

  // --- Refusals and single moves -----------------------------------------------------------
  const page = await openGame();
  await page.keyboard.press('Enter');

  await page.keyboard.type('xqz');
  const coinsBeforeBadSale = await coins(page);
  await page.keyboard.press('Enter');
  const badWordMessage = await text(page, '#feedback');
  check('invalid word refused', /not in the dictionary/.test(badWordMessage) && (await coins(page)) === coinsBeforeBadSale && (await day(page)) === 1, `"${badWordMessage}"`);

  await page.keyboard.press('Escape');
  await page.keyboard.type('zzz');
  const coinsWhenBroke = await coins(page);
  await page.keyboard.type('j');
  const brokeMessage = await text(page, '#feedback');
  check('too-expensive letter refused', /Not enough coins/.test(brokeMessage) && (await coins(page)) === coinsWhenBroke, `"${brokeMessage}" with ${coinsWhenBroke} coins`);

  for (let undo = 0; undo < 6; undo++) await page.keyboard.press('Delete');
  check('undo buy refunds everything', (await coins(page)) === 200, `coins back to ${await coins(page)} after undoing 6 buys`);
  await page.keyboard.press('Delete');
  check('undo with nothing bought refused', /Nothing to undo/.test(await text(page, '#feedback')), `"${await text(page, '#feedback')}"`);

  await page.keyboard.type('at');
  await page.keyboard.press('Enter');
  check('two-letter word refused', /Too short/.test(await text(page, '#feedback')), `"${await text(page, '#feedback')}"`);
  await page.keyboard.press('Escape');
  for (let undo = 0; undo < 2; undo++) await page.keyboard.press('Delete');

  await page.keyboard.type('eeeeeee');
  await page.keyboard.type('e');
  check('eighth letter refused', /Rack full/.test(await text(page, '#feedback')), `"${await text(page, '#feedback')}"`);
  for (let undo = 0; undo < 7; undo++) await page.keyboard.press('Delete');

  const sBefore = await priceOnTile(page, 'S');
  const zBefore = await priceOnTile(page, 'Z');
  await page.keyboard.type('toss');
  const quoteLine = await text(page, '#sale-quote');
  await page.keyboard.press('Enter');
  const receipt = await text(page, '#sale-receipt');
  const sAfterSale = await priceOnTile(page, 'S');
  check('sale shows itemised receipt', /TOTAL SALE/.test(receipt) && /MARKET REACTION/.test(receipt) && /SELLS FOR/.test(quoteLine), `quote "${quoteLine.replace(/\s+/g, ' ')}"`);
  check('sold letter floods (two S sold)', sAfterSale <= sBefore * 0.7, `S ${sBefore} -> ${sAfterSale}`);
  await page.keyboard.type('a');
  check('second sale in a day refused', /already sold today/.test(await text(page, '#feedback')), `"${await text(page, '#feedback')}"`);
  await page.keyboard.press('Enter');
  const zNextDay = await priceOnTile(page, 'Z');
  check('untouched letter rises overnight', (await day(page)) === 2 && zNextDay > zBefore, `Z ${zBefore} -> ${zNextDay} on day 2`);
  await page.keyboard.type('toss');
  await page.keyboard.press('Enter');
  check('same word twice refused', /already sold TOSS/.test(await text(page, '#feedback')), `"${await text(page, '#feedback')}"`);

  await page.keyboard.type('?');
  const helpOpen = await page.locator('#how-to-play-screen').isVisible();
  await page.keyboard.press('Escape');
  check('? opens help, Esc closes', helpOpen && !(await page.locator('#how-to-play-screen').isVisible()), `open ${helpOpen}`);

  await page.keyboard.press('Escape');
  await page.keyboard.press('Space');
  check('Space ends the day without a sale', (await day(page)) === 3 && /You held/.test(await text(page, '#feedback')), `day ${await day(page)}, "${await text(page, '#feedback')}"`);
  const stockCount = await page.locator('.stock-letter').count();
  check('unsold letters stay in stock', stockCount === 4, `${stockCount} letters in stock on day ${await day(page)}`);
  // --- Dump: the way out of a rack full of letters that spell nothing ------------------------
  await page.keyboard.type('iii');
  await page.keyboard.press('Space');
  const stockBeforeDump = await page.locator('.stock-letter').count();
  const coinsBeforeDump = await coins(page);
  await page.keyboard.type('a');
  const fullRackMessage = await text(page, '#feedback');
  await page.keyboard.press('-');
  const dumpMessage = await text(page, '#feedback');
  const dumpGain = (await coins(page)) - coinsBeforeDump;
  check('dump clears a clogged rack', stockBeforeDump === 7 && /Rack full/.test(fullRackMessage) && /Dumped/.test(dumpMessage) && dumpGain > 0 && (await page.locator('.stock-letter').count()) === 0,
    `${stockBeforeDump} stock letters, buy refused, then "${dumpMessage}" (+${dumpGain})`);
  await page.keyboard.press('-');
  check('dump with no stock refused', /No stock to dump/.test(await text(page, '#feedback')) && (await coins(page)) === coinsBeforeDump + dumpGain, `"${await text(page, '#feedback')}"`);
  await page.close();

  // --- Focus: Tab never reaches a control hidden under an overlay --------------------------
  const focus = await openGame();
  const tabStops = async (count) => {
    const seen = [];
    for (let press = 0; press < count; press++) {
      await focus.keyboard.press('Tab');
      seen.push(await focus.evaluate(() => {
        const at = document.activeElement;
        return at === document.body ? 'page' : `${at.closest('.overlay:not([hidden])') ? '' : 'COVERED:'}${at.dataset.action || at.tagName}`;
      }));
    }
    return seen;
  };
  const titleStops = await tabStops(5);
  await focus.keyboard.press('?');
  const helpStops = await tabStops(4);
  await focus.keyboard.press('Escape');
  await focus.keyboard.press('Enter');
  await focus.keyboard.type('cat');
  await focus.keyboard.press('?');
  const helpOverGameStops = await tabStops(4);
  await focus.keyboard.press('Escape');
  await focus.keyboard.press('Enter');
  const soldAfterHelp = await text(focus, '#feedback');
  const allStops = [...titleStops, ...helpStops, ...helpOverGameStops];
  check('Tab stays inside the open overlay', !allStops.some((stop) => stop.startsWith('COVERED:')) && /Sold CAT/.test(soldAfterHelp),
    `title: ${titleStops.join(' > ')}; help: ${helpStops.join(' > ')}; after help Enter gives "${soldAfterHelp}"`);
  await focus.close();

  // --- Determinism: the same seed deals the same market ------------------------------------
  const snapshot = async (query) => {
    const p = await openGame(query);
    await p.keyboard.press('Enter');
    await p.keyboard.type('stone');
    await p.keyboard.press('Enter');
    await p.keyboard.press('Enter');
    const state = await p.evaluate(() => [...document.querySelectorAll('.market-tile')].map((tile) => tile.innerText.replace(/\s+/g, ' ')).join('|')
      + document.getElementById('contract-card').innerText + document.getElementById('news-ticker').innerText + document.getElementById('stat-coins').innerText);
    await p.close();
    return state;
  };
  const first = await snapshot('?seed=7');
  const second = await snapshot('?seed=7');
  const other = await snapshot('?seed=8');
  check('same seed, same game', first === second && first !== other, `seed 7 twice identical: ${first === second}; seed 8 differs: ${first !== other}`);

  // --- Layout: no sideways overflow from 1280 down to 900 wide -----------------------------
  const overflow = [];
  for (const width of [1280, 1100, 900]) {
    const p = await openGame('?shot=trading&seed=1', { width, height: 800 });
    const sideways = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    overflow.push(`${width}px: ${sideways}px`);
    if (sideways > 0) results.push(false);
    await p.close();
  }
  check('no horizontal overflow', !overflow.some((entry) => !entry.endsWith(': 0px')), overflow.join(', '));

  // --- Every pose loads -------------------------------------------------------------------
  for (const pose of ['trading', 'howto', 'receipt', 'summary']) {
    const p = await openGame(`?shot=${pose}&seed=1`);
    await p.close();
  }

  check('no console errors', consoleErrors.length === 0, `${consoleErrors.length} console errors ${consoleErrors.slice(0, 2).join(' / ')}`);
  check('no page errors', pageErrors.length === 0, `${pageErrors.length} uncaught errors ${pageErrors.slice(0, 2).join(' / ')}`);
  check('no network beyond the local server', foreignRequests.length === 0, `${requestCount} requests, ${foreignRequests.length} not local ${foreignRequests.slice(0, 2).join(' ')}`);
} finally {
  await browser.close();
  await close();
}

const failed = results.filter((passed) => !passed).length;
console.log(`${results.length - failed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
