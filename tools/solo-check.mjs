import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { simulate } from './simulate.js';
import { sortCards } from '../src/core/cards.js';
import { restore } from '../src/core/destem.js';

const url = process.env.BAT_URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
const errors = [];
const p = await browser.newPage({
  viewport: { width: 375, height: 720 },
  reducedMotion: 'reduce',
  permissions: ['clipboard-read', 'clipboard-write'],
});
p.setDefaultTimeout(5500);
p.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e);
});
const el = (id) => p.locator('[data-go="' + id + '"]').first();
const click = (id) => el(id).click();
const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')));
const snap = (id) => p.screenshot({ path: 'renders/review/' + id + '.png', fullPage: true });
try {
  const trace = [];
  const run = simulate('KOZ2', [], trace);
  assert.equal(run.cleared, 18);
  await p.goto(url + '?seed=KOZ2');
  await click('solo');
  let count = 0,
    scanned = false;
  const sampled = new Set();
  for (const cmd of trace) {
    if (typeof cmd === 'string') {
      if (cmd === 'claim' && !count) await snap('claim');
      if (cmd === 'trait:tray') await snap('mastery');
      if (cmd === 'redeem') await snap('binding');
      if (cmd === 'next') {
        if (count === 1) await snap('keepsake');
        if (!count) await snap('shop');
        if (count === 2) {
          const { run: before } = await read();
          assert.match(await el('reroll').innerText(), /Free reroll/i);
          await snap('triple-score');
          await click('reroll');
          const { run: after } = await read();
          assert.equal(before.money, after.money);
          assert.equal(before.seals, after.seals);
          assert.equal(after.refresh, 1);
          assert.doesNotMatch(await el('reroll').innerText(), /Free reroll/i);
          // Spend the seals in an isolated copy so the main route can still use them at a binding bid.
          const fork = await browser.newPage({
            storageState: await p.context().storageState(),
            reducedMotion: 'reduce',
          });
          try {
            await fork.goto(url);
            await fork.locator('[data-go="solo"]').first().click();
            await fork.locator('[data-go="reroll"]').first().click();
            const paid = await fork.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')).run);
            assert.equal(paid.money, after.money);
            assert.equal(paid.seals, after.seals - 3);
            assert.equal(paid.refresh, 2);
            console.log('Second roll spent three seals, balance', paid.money, paid.seals);
          } finally {
            await fork.close();
          }
          console.log('Free reroll preserved', after.money, 'coins and', after.seals, 'seals');
        }
        await click('gate');
        assert.equal((await read()).run.phase, 'portal');
        if (count === 1) assert.match(await p.locator('.epilogue').innerText(), /map tears/);
        if (!count) {
          await snap('portal');
          await p.reload();
          await click('solo');
          await click('returnShop');
          await click('gate');
        }
        count++;
      }
      if (
        !scanned &&
        cmd.startsWith('bid:') &&
        (await el('scan')
          .isEnabled({ timeout: 100 })
          .catch(() => false))
      ) {
        const beforeScan = await read();
        await click('scan');
        const cards = await p
          .locator('dialog .first-hand .paper')
          .evaluateAll((items) => items.map((e) => e.getBoundingClientRect().top));
        assert.equal(cards.length, 8);
        assert.equal(new Set(cards).size, 1);
        await snap('scan');
        await click('close');
        assert.deepEqual(await read(), beforeScan);
        scanned = true;
      }
      if (cmd === 'retry' && count === 15)
        assert.match(await p.locator('body').innerText(), /Only 1 trick won/i);
      await click(cmd);
      if (cmd === 'next') {
        const { run } = await read();
        assert.equal(run.step, count);
        assert.equal(run.phase, 'bid');
        assert.equal(await p.locator('.company .critter').count(), 3);
        if ([1, 2, 4, 8, 9, 13, 17].includes(count)) await snap('gate-' + count);
      }
      if (cmd.startsWith('buy:')) await click(cmd.replace('buy:', 'purchase:'));
      continue;
    }
    const hand = sortCards((await read()).run.round.hand, 'suit');
    if (!count) await snap('hand');
    if (!(await p.locator('#keys .chosen').count()))
      for (const id of cmd.ids) await p.keyboard.press(String(hand.findIndex((c) => c.id === id) + 1));
    if (cmd.action === 'play' && [3, 8, 17].includes(count) && !sampled.has(count)) {
      sampled.add(count);
      for (const [width, height] of [
        [1280, 800],
        [1366, 768],
        [1280, 720],
        [1440, 900],
        [390, 844],
        [375, 720],
      ]) {
        await p.setViewportSize({ width, height });
        await p.evaluate(() => document.fonts.ready);
        const shape = await p.evaluate(() => {
          const pos = (q) => document.querySelector(q).getBoundingClientRect();
          return [
            pos('header').top,
            pos('#buttons').bottom,
            pos('#space').height,
            document.body.scrollHeight,
            window.scrollY,
          ];
        });
        console.log('HUD', count, width, height, shape);
        if ((width === 1280 && height === 800) || width === 390) await snap('hud-' + count + '-' + width);
        assert.ok(shape[0] >= 0 && shape[1] <= height + 0.5 && shape[4] === 0);
      }
    }
    await click(cmd.action);
    await p.waitForFunction(() => !document.querySelector('.playing:not([data-ready])'));
  }
  assert.ok(scanned);
  await snap('kasa');
  const before = await read();
  assert.equal(before.run.cleared, 18);
  assert.ok(before.run.highlight.score > 0);
  assert.equal(await p.locator('.best-trick .paper').count(), 5);
  assert.ok(await p.locator('.best-trick').evaluate((b) => b.getBoundingClientRect().bottom < innerHeight));
  await click('bank:0');
  await p.reload();
  await click('solo');
  assert.equal((await read()).run.picked.length, 1);
  await click('unbank:0');
  assert.equal((await read()).run.picked.length, 0);
  await click('bank:0');
  await click('finish');
  if (await el('confirm').count()) await click('confirm');
  await click('export');
  await p.locator('#toast.on').filter({ hasText: 'Copied' }).waitFor();
  const code = await p.evaluate(() => navigator.clipboard.readText());
  assert.equal((await restore(code)).stats.wins, 1);
  if (await p.locator('dialog[open]').count()) await click('close');
  await click('profile');
  await snap('profile');
  await p.fill('#code', code);
  await click('import');
  await click('restore');
  await click('home');
  await click('deck');
  await snap('deck');
  await click('hands');
  assert.ok((await p.locator('dialog .achieved').count()) >= 2);
  assert.equal(await p.locator('dialog .achieved').count(), Object.keys(before.profile.combos).length);
  await p.locator('dialog .recipe summary').last().click();
  assert.match(await p.locator('.recipe[open]').innerText(), /Multiplier ·/);
  await snap('best');
  assert.ok(await p.locator('dialog [data-go=close]').evaluate((b) => b.getBoundingClientRect().y >= 0));
  await click('close');
  await click('home');
  await click('solo');
  assert.equal((await read()).run.changes.length, 1);
  console.log('18/18, banked, refreshed, backup restored, new run uses changes', trace.length, errors);
  assert.deepEqual(errors, []);
} catch (e) {
  await snap('error');
  console.log(await p.locator('body').innerText());
  throw e;
} finally {
  await browser.close();
}
