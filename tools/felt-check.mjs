import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { roads } from '../src/core/flight.js';
import { dawnRun, bid, prepare, enterGate } from '../src/core/run.js';
import { makeCard, sortCards } from '../src/core/cards.js';
import { bury } from '../src/core/auction.js';
import { fresh } from '../src/core/destem.js';
import { glassOpening } from '../src/core/escape.js';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(String(e));
  });
  page.setDefaultTimeout(4000);
  await page.goto(process.env.BAT_URL || 'http://localhost:4173/');
  const shot = async (n) => page.screenshot({ path: 'renders/review/felt-' + n + '.png' });
  await page.evaluate(() => document.fonts.ready);
  await shot('turn');
  assert.ok(await page.locator('#turn-device').isVisible());
  assert.equal(
    await page.evaluate(() =>
      ['Tab', 'F5', 'r'].every((key) =>
        document.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true, metaKey: key === 'r' })),
      ),
    ),
    true,
  );
  const desktop = await browser.newPage({ viewport: { width: 866, height: 1269 } });
  await desktop.goto(page.url());
  await desktop.locator('[data-go=solo]').waitFor();
  assert.equal(await desktop.locator('#turn-device').isVisible(), false);
  assert.equal(await desktop.locator('#app').evaluate((n) => n.inert), false);
  await desktop.close();
  const profile = fresh();
  profile.stats.runs = 1;
  // Check the HTML hand from a cold start before any desktop resize occurs.
  const mobile = dawnRun('COAST', [], 1, 'star');
  mobile.changes = ['gok', 'nazar', 'kibrit', 'cay'].map((id) => ({ kind: 'joker', id }));
  bid(mobile, 6);
  bury(
    mobile,
    mobile.round.cache.map((c) => c.id),
    'H',
  );
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    window.webglStarts = 0;
    HTMLCanvasElement.prototype.getContext = function (...args) {
      if (this.id === 'scene' && String(args[0]).startsWith('webgl')) window.webglStarts++;
      return get.apply(this, args);
    };
  });
  await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
    profile,
    run: mobile,
  });
  await page.reload();
  await page.locator('[data-go=solo]').tap();
  await page.locator('.playing[data-ready]').waitFor();
  assert.equal(await page.evaluate(() => window.webglStarts), 0);
  await page.keyboard.press('1');
  await page.locator('.power-row [data-pips]').first().waitFor();
  assert.equal(await page.locator('.power-row [data-pips]').count(), 2);
  assert.equal(
    await page
      .locator('.power-row [data-pips]')
      .first()
      .evaluate((n) => getComputedStyle(n, '::after').fontSize),
    '11px',
  );
  await shot('pips');
  // Take a Sidecard, reload, then swap it back without farming Fuse.
  const mobileRun = () => page.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')).run);
  const previous = (await mobileRun()).round;
  await page.locator('[data-go=discard]').tap();
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('bataktro.v1')).run.round.discardsUsed === 1,
  );
  await page.reload();
  await page.locator('[data-go=solo]').tap();
  await page.locator('.playing[data-ready]').waitFor();
  const cards = sortCards((await mobileRun()).round.hand, 'suit');
  await page.keyboard.press(String(1 + cards.findIndex((c) => c.id === previous.side.id)));
  assert.match(await page.locator('[data-go=discard]').innerText(), /Undo/);
  await page.locator('[data-go=discard]').tap();
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('bataktro.v1')).run.round.discardsUsed === 0,
  );
  const restored = (await mobileRun()).round;
  assert.equal(restored.side.id, previous.side.id);
  assert.equal(restored.discardsLeft, previous.discardsLeft);
  for (const stop of [8, 0, 5, 17, 11, 14, 2, 7]) {
    const run = dawnRun('KOZ129', [], 1, 'fox');
    const key = Object.keys(roads).find((id) => roads[id].boss === stop);
    if (key) {
      run.step = run.cleared = ['honey', 'reef', 'frost'].includes(key) ? 3 : 7;
      run.order[Math.floor(run.step / 3)] = roads[key].id;
      run.flight.place = stop;
      run.flight.roads = run.step === 3 ? [key] : ['reef', key];
      run.changes = ['cay', 'simit', 'nazar', 'aga'].map((id) => ({ kind: 'joker', id }));
      prepare(run);
      await page.setViewportSize({ width: 844, height: 390 });
      await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
        profile,
        run,
      });
      await page.reload();
      await page.locator('[data-go=solo]').tap();
      await page.waitForTimeout(1440);
      const bounds = await page.evaluate(() => {
        const rect = (q) => document.querySelector(q).getBoundingClientRect();
        return [
          document.body.scrollHeight,
          rect('.pass-bid').bottom,
          rect('.hand-label button').right,
          rect('header strong').left,
        ];
      });
      console.log('bid', stop, bounds);
      assert.ok(bounds[0] <= 390 && bounds[1] <= 390 && bounds[2] < bounds[3]);
      if (stop === 8) {
        assert.match(await page.locator('#bid-risk').innerText(), /lose the gate/);
        await page.locator('[data-go="bid:6"]').focus();
        assert.match(await page.locator('#bid-risk').innerText(), /Win 6\+/);
        await page.locator('[data-go="bid:4"]').focus();
      }
      await shot('bid-' + stop);
      await page.setViewportSize({ width: 1366, height: 800 });
      await page.waitForTimeout(180);
      await shot('bid-' + stop + '-desktop');
      if (stop === 11) assert.equal(await page.locator('.deal-eight .paper.frozen').count(), 1);
    }
    if (stop === 7) glassOpening(run, profile);
    else {
      bid(run, Math.max(4, run.round.rival.bid + 1));
      bury(
        run,
        run.round.cache.map((c) => c.id),
        'D',
      );
    }
    run.round.stop = run.flight.place = stop;
    await page.setViewportSize({ width: 1366, height: 800 });
    await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
      profile,
      run,
    });
    await page.reload();
    await page.locator('[data-go=solo]').tap();
    await page.locator('.playing[data-ready]').waitFor();
    await page.waitForTimeout(520);
    for (const [width, height] of [
      [1366, 800],
      [844, 390],
      [568, 320],
      [1024, 768],
      [720, 375],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(125);
      const geo = await page.evaluate(() => {
        const b = (q) => document.querySelector(q).getBoundingClientRect(),
          h = b('.hub');
        const overlaps = [...document.querySelectorAll('.seat>div')]
          .filter((card) => {
            const c = card.getBoundingClientRect();
            return c.x < h.right && c.right > h.x && c.y < h.bottom && c.bottom > h.y;
          })
          .map((card) => card.id);
        return [
          document.body.scrollWidth,
          document.body.scrollHeight,
          Math.round(b('#buttons').bottom),
          Math.round(h.height),
          overlaps,
        ];
      });
      console.log(stop, width, geo);
      assert.deepEqual(geo[4], []);
      assert.equal(geo[0], width);
      assert.ok(geo[2] <= height);
      if (key) assert.equal(await page.locator('.north .warden').count(), 1);
      if (stop === 8 || stop === 7 || width === 1366 || width === 844) await shot(stop + '-' + width);
    }
    if (stop === 8) {
      await page.setViewportSize({ width: 1366, height: 800 });
      await page.waitForTimeout(450);
      const centers = () =>
        page.locator('.seat:not(.side)').evaluateAll((seats) =>
          seats
            .map((n) => {
              const b = n.getBoundingClientRect();
              return [n.querySelector('div').id, Math.round(b.x), Math.round(b.y)];
            })
            .sort(),
        );
      const before = await centers();
      await page.keyboard.press('1');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.impact');
      await page.evaluate(() =>
        document
          .querySelector('.impact')
          .getAnimations({ subtree: true })
          .forEach((a) => {
            a.pause();
            a.currentTime = 350;
          }),
      );
      await page.waitForTimeout(260);
      await shot('splash');
      await page.evaluate(() =>
        document
          .querySelector('.impact')
          ?.getAnimations({ subtree: true })
          .forEach((a) => a.play()),
      );
      await page.waitForTimeout(785);
      await shot('cards');
      await page.locator('.playing[data-ready]').waitFor({ timeout: 14000 });
      await shot('next');
      assert.deepEqual(await centers(), before);
      const read = () => page.evaluate(() => localStorage.getItem('bataktro.v1'));
      const saved = await read();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('#turn-device').waitFor();
      await page.keyboard.press('Enter');
      await page.setViewportSize({ width: 1366, height: 800 });
      await page.locator('#turn-device').waitFor({ state: 'hidden' });
      assert.equal(await read(), saved);
    }
    if (process.env.QUICK) break;
  }
  // Isolated regression fixture. One winning trick, payment, chapter bet and save.
  const game = dawnRun('FERRY0', [], 1, 'thief');
  for (const id of ['reef', 'steady', 'face']) {
    game.phase = 'portal';
    game.cleared = game.step + 1;
    enterGate(game, id);
  }
  game.money = 40;
  bid(game, 5);
  bury(
    game,
    game.round.cache.map((c) => c.id),
    'S',
  );
  assert.equal(game.boss, 'tide');
  game.changes = ['cay', 'kibrit', 'simit', 'aga'].map((id) => ({ kind: 'joker', id }));
  Object.assign(game.round, {
    hand: [makeCard(14, 'S')],
    others: [[makeCard(2, 'S')], [makeCard(3, 'S')], [makeCard(4, 'S')]],
    score: 6000,
    handsLeft: 1,
    handsPlayed: 7,
    taken: [4, 3, 0, 0],
    history: [],
    table: [],
  });
  const restore = async () => {
    await page.reload();
    await page.locator('[data-go=solo]').tap();
  };
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
    profile,
    run: game,
  });
  await restore();
  await page.locator('.playing[data-ready]').waitFor();
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await page.locator('.reckoning').waitFor({ timeout: 12000 });
  await page.waitForTimeout(450);
  await shot('count');
  await page.locator('.reckoning.cleared').waitFor({ timeout: 6000 });
  assert.match(await page.locator('.reckoning.cleared').innerText(), /5–3/);
  await page.waitForTimeout(370);
  await shot('win');
  const seal = await page.locator('.seal-flight').boundingBox();
  assert.ok(Math.abs(seal.x + seal.width / 2 - 683) < 8);
  await page.locator('[data-go="trait:skiff"]').tap({ timeout: 12000 });
  const tap = (key) => page.locator('[data-go="' + key + '"]').tap();
  const money = () => page.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')).run.money);
  const start = await money();
  await shot('shop');
  await tap('finalCall:plain');
  assert.equal(await money(), start - 18);
  await page.setViewportSize({ width: 844, height: 390 });
  await restore();
  await page.locator('[data-go="finalCall:cancel"]').waitFor();
  await shot('shop-844');
  console.log(
    'shop CTA bottom',
    await page.locator('[data-go=gate]').evaluate((n) => n.getBoundingClientRect().bottom),
  );
  await tap('finalCall:cancel');
  assert.equal(await money(), start);
  await tap('finalCall:trump');
  await tap('gate');
  await page.locator('.dawn-roads').waitFor();
  await shot('roads-844');
  const clearance = await page.evaluate(
    () =>
      Math.min(...Array.from(document.querySelectorAll('.waymark'), (n) => n.getBoundingClientRect().top)) -
      document.querySelector('.dawn-map>p').getBoundingClientRect().bottom,
  );
  console.log('story clearance', clearance);
  assert.ok(clearance >= 0);
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.waitForTimeout(250);
  await shot('roads-desktop');
  await page.locator('.path').first().tap();
  await page.locator('.playing[data-ready]').waitFor({ timeout: 12000 });
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')).run.flight.call),
    'trump',
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
