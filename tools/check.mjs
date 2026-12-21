import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const url = process.env.BAT_URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
const errors = [];
async function open(width, height) {
  const p = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(5000);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') console.log('console', m.text().slice(0, 140));
  });
  await p.goto(url + '?seed=KOZ7');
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
try {
  const a = await open(1280, 800),
    b = await open(390, 844);
  await snap(a, 'desktop');
  await snap(b, 'phone');
  await b.emulateMedia({ reducedMotion: 'no-preference' });
  await click(b, 'solo');
  await snap(b, 'bid');
  assert.equal(await b.locator('.first-hand .trump').count(), 3);
  await click(b, 'hands');
  assert.equal(await b.locator('dialog .sample').count(), 9);
  await click(b, 'close');
  await click(b, 'bid:0');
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
    await click(b, 'move:bid:1');
    await click(a, 'move:koz:H');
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
      if (t === 5) await snap(b, 'result' + deal);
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
