import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const url = process.env.BAT_URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
const errors = [];
async function open(width, height, seed = 'KOZ7') {
  const p = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(5000);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') console.log('console', m.text().slice(0, 140));
  });
  await p.goto(url + '?seed=' + seed);
  await p.waitForSelector('nav');
  await p.evaluate(() => document.fonts.ready);
  return p;
}
const el = (p, id) => p.locator('[data-go="' + id + '"]').first();
const click = (p, id) => el(p, id).click();
async function snap(p, id) {
  await p.waitForTimeout(420);
  await p.screenshot({ path: 'renders/review/' + id + '.png', fullPage: true });
  console.log(
    id,
    await p.evaluate(() => [innerWidth, innerHeight, document.body.scrollWidth, document.body.scrollHeight]),
  );
}
async function buryCache(p, koz) {
  await click(p, 'trump:' + koz);
  await click(p, 'bury');
}
try {
  for (const [seed, cards, reason, file] of [
    ['KOZ2554', ['H5', 'H4', 'D5', 'C5'], /Last 5 wins the tie/, 'last-five'],
    ['KOZ470', ['H5', 'C5', 'H9', 'S3'], /Highest trump wins/, 'trump-over-raise'],
  ]) {
    const p = await open(390, 844, seed);
    await click(p, 'solo');
    await click(p, 'bid:6');
    await buryCache(p, 'S');
    const five = await p.locator('#keys [aria-label="5 Hearts"]').getAttribute('data-go');
    await p.keyboard.press(String(Number(five.split(':')[1]) + 1));
    await click(p, 'play');
    await p.waitForSelector('[data-ready]');
    const trick = await p.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')).run.round.history[0]);
    assert.deepEqual(
      trick.table.map((t) => t.card.id),
      cards,
    );
    assert.equal(trick.winner, 3);
    await click(p, 'history');
    assert.match(await p.locator('.trick-log').innerText(), reason);
    await snap(p, file);
    await p.close();
  }
  const d = await open(390, 844, 'KOZ786');
  const read = () => d.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')).run);
  const ready = () => d.waitForFunction(() => !document.querySelector('.playing:not([data-ready])'));
  await click(d, 'solo');
  await d.emulateMedia({ reducedMotion: 'no-preference' });
  await click(d, 'bid:0');
  assert.equal(await d.locator('#keys .chosen').count(), 0);
  assert.equal(await d.locator('#keys button:disabled').count(), 0);
  await ready();
  const first = (await read()).round;
  assert.equal(first.table[0].seat, first.contract);
  assert.equal(first.koz, 'S');
  await d.emulateMedia({ reducedMotion: 'reduce' });
  const pickCard = async (locator) =>
    d.keyboard.press(String(1 + Number((await locator.getAttribute('data-go')).split(':')[1])));
  await pickCard(d.locator('#keys [aria-label="7 Hearts"]'));
  assert.match(await d.locator('#hint').innerText(), /Play \+0 · Swap \+104/);
  await snap(d, 'counter');
  await click(d, 'counter');
  assert.match(await el(d, 'play').textContent(), /A♦/);
  await click(d, 'undoCounter');
  assert.equal((await read()).round.discardsLeft, first.discardsLeft);
  assert.match(await el(d, 'play').textContent(), /7♥/);
  await click(d, 'counter');
  await d.reload();
  await click(d, 'solo');
  assert.match(await el(d, 'play').textContent(), /A♦/);
  await click(d, 'play');
  await ready();
  assert.equal((await read()).round.taken[0], 1);
  await d.reload();
  await click(d, 'solo');
  for (let turn = 1; turn < 8; turn++) {
    await d.waitForSelector('[data-ready]');
    if (!(await d.locator('#keys .chosen').count())) await pickCard(d.locator('#keys button:enabled').first());
    await click(d, 'play');
    await ready();
  }
  const { round, reward } = await read();
  assert.equal(round.handsPlayed, 8);
  assert.equal(
    round.taken.reduce((a, b) => a + b),
    8,
  );
  assert.equal(
    reward?.wager ?? round.contractPay,
    round.taken[0] + (round.taken[round.contract] < round.promise ? 3 : 0),
  );
  console.log('Defense complete', round.taken);
  await d.close();
  const a = await open(1280, 800),
    b = await open(390, 844);
  await snap(a, 'desktop');
  await snap(b, 'phone');
  await b.emulateMedia({ reducedMotion: 'no-preference' });
  await click(b, 'solo');
  await snap(b, 'bid');
  assert.equal(await b.locator('.cache-back').count(), 4);
  await click(b, 'hands');
  assert.equal(await b.locator('dialog .sample').count(), 9);
  await click(b, 'close');
  await click(b, 'bid:5');
  await buryCache(b, 'H');
  await b.waitForTimeout(750);
  await snap(b, 'play');
  const space = await b.locator('#space').boundingBox();
  await b.mouse.click(space.x + space.width * 0.095, space.y + space.height - 68);
  await b.waitForFunction(() => !document.querySelector('[data-go="play"]').disabled);
  await b.keyboard.press('8');
  assert.equal(await b.locator('#keys .chosen').count(), 1);
  await snap(b, 'selected');
  await b.keyboard.press('Escape');
  assert.ok(await el(b, 'play').isDisabled());
  await b.keyboard.press('1');
  await click(b, 'discard');
  await b.waitForFunction(() => document.querySelector('[data-go="discard"]').textContent.includes('1'));
  await b.reload();
  await click(b, 'solo');
  assert.match(await el(b, 'discard').textContent(), /1/);
  await b.keyboard.press('1');
  await click(b, 'play');
  await b.waitForTimeout(760);
  await b.screenshot({ path: 'renders/review/replay.png' });
  await b.waitForSelector('[data-ready]');
  await click(b, 'history');
  assert.equal(await b.locator('.trick-log .paper').count(), 5);
  await click(b, 'close');
  await b.emulateMedia({ reducedMotion: 'reduce' });
  if (await b.locator('#keys .chosen').count()) await b.keyboard.press('Escape');
  await b.keyboard.press('Escape');
  await click(b, 'quit');
  await click(b, 'retire');
  await click(b, 'finish');
  await click(a, 'masa');
  await a.fill('#player', 'Ata');
  await click(a, 'host');
  const code = await a.locator('.code').innerText();
  console.log('created', code);
  const net = await (await a.request.get(url + 'bataktro-lan')).json();
  const invite = (net.origin || new URL(url).origin) + '/?masa=' + code;
  console.log('invite URL', invite);
  await b.goto(invite);
  await b.fill('#player', 'Ece');
  assert.equal(await b.locator('#room').inputValue(), code);
  await click(b, 'join');
  await click(a, 'bot');
  await a.getByText('Players · 3/6').waitFor();
  await snap(b, 'lobby');
  await click(a, 'move:start');
  for (let deal = 1; deal <= 3; deal++) {
    await el(b, 'move:bid:0').waitFor();
    assert.match(await el(b, 'move:bid:5').textContent(), /[+]100 \/ −100/);
    assert.equal(await b.locator('.hidden-stack .cache-back').count(), 4);
    await click(a, 'move:bid:5');
    if (deal === 1) {
      await snap(b, 'secret');
      await b.reload();
      await click(b, 'masa');
      assert.equal(await b.locator('#room').inputValue(), code);
      assert.equal(await el(b, 'join').innerText(), 'Rejoin game');
      await click(b, 'join');
      await el(b, 'move:bid:1').waitFor();
      console.log('seat recovered');
    }
    await click(b, deal === 1 ? 'move:bid:0' : 'move:bid:1');
    await b.getByText(/Stop Ata from winning 5 tricks/).waitFor();
    await el(a, 'bury').waitFor();
    const choices = a.locator('.bury-card');
    assert.equal(await choices.count(), 9);
    assert.equal(await a.locator('.bury-card[aria-pressed=true]').count(), 0);
    assert.equal(await el(a, 'bury').isEnabled(), true);
    assert.equal(await b.locator('.bury-card').count(), 0);
    await choices.nth(1).click();
    assert.equal(await el(a, 'bury').isDisabled(), true);
    for (const i of [3, 5, 7]) await choices.nth(i).click();
    assert.equal(await el(a, 'bury').isEnabled(), true);
    assert.equal(await a.locator('.bury-card[aria-pressed=true]').count(), 4);
    if (deal === 1) {
      await snap(a, 'bury-private');
      await snap(b, 'bury-wait');
    }
    await click(a, 'bury');
    await el(a, 'move:koz:H').waitFor();
    assert.equal(await a.locator('.bid-cards .paper').count(), 5);
    await click(a, 'move:koz:H');
    await a.getByText('Win 5 tricks to meet your bid').waitFor();
    for (let t = 1; t <= 5; t++) {
      const playable = (p) => p.locator('[data-go^="move:play:"]:enabled').first();
      const first = await Promise.race(
        [a, b].map(async (p) => {
          await playable(p).waitFor();
          return p;
        }),
      );
      const second = first === a ? b : a;
      assert.equal(await playable(second).count(), 0);
      await playable(first).click();
      await playable(second).waitFor();
      assert.ok(await second.locator('.trick-order .paper').count());
      if (deal === 1 && t === 1) await snap(second, 'masa-turn');
      await playable(second).click();
      await el(a, 'move:next').waitFor();
      await b.locator('.trick-order .paper').nth(2).waitFor();
      assert.equal(await a.locator('.trick-order .paper').count(), 3);
      assert.deepEqual(await a.locator('.seat-number').allTextContents(), ['1', '2', '3']);
      if (t === 5) {
        await snap(b, 'result' + deal);
        assert.doesNotMatch(await b.locator('.rule').nth(1).innerText(), /Missed bid|−\d+|-[1-9]/);
      }
      await click(a, 'move:next');
    }
  }
  await el(b, 'share').waitFor();
  await snap(b, 'final');
  console.log('end', await b.locator('section').innerText());
  await click(a, 'again');
  await click(b, 'again');
  await el(a, 'move:bid:1').waitFor();
  await el(b, 'move:bid:1').waitFor();
  console.log('rematch ready');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
