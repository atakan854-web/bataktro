import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { swapsForDiscard } from '../src/core/swap.js';
import { planHand } from '../src/core/auction.js';
import { sortCards } from '../src/core/cards.js';
import { legalCards, resolveCard, leader } from '../src/core/trick.js';
const url = process.env.BAT_URL || 'http://localhost:4173/';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
const errors = [];
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  p.on('pageerror', (e) => {
    console.error(e);
    errors.push(e.message);
  });
  p.setDefaultTimeout(5500);
  const el = (id) => p.locator('[data-go="' + id + '"]').first();
  const click = (id) => el(id).click();
  const snap = async (name) => {
    const shape = await p.evaluate(() => [
      innerWidth,
      innerHeight,
      document.body.scrollWidth,
      document.body.scrollHeight,
    ]);
    console.log(name, shape);
    await p.screenshot({ path: 'renders/review/' + name + '.png', fullPage: true });
    assert.ok(shape[2] <= shape[0]);
  };
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('bataktro.table.v1')));
  const run = () => p.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')));
  await p.goto(url + '?seed=KOZ6');
  await p.waitForSelector('nav');
  await p.evaluate(() => document.fonts.ready);
  await snap('batak-menu');
  await click('solo');
  await click('home');
  const original = await run();
  await click('batak');
  assert.equal(await p.locator('.cache-back').count(), 4);
  assert.equal(await p.locator('.mirror').count(), 0);
  await snap('batak-bid');
  for (let i = 0; i < 4; i++) {
    if (i) await click('deal');
    if (i % 2 === 0) {
      await click('bid:10');
      while ((await read()).phase === 'bid') await click('bid:12');
      let s = (await read()).round;
      assert.equal(s.cache.length, 4);
      if (!i) {
        assert.equal(await p.locator('.cache-pool.fresh .mirror').count(), 1);
        await snap('batak-reveal');
        await click('trump:H');
        const confirm = el('bury');
        assert.match(await confirm.innerText(), /Keep hand/i);
        for (let n = 0; n < 4; n++) {
          await click('buryCard:' + s.hand[n].id);
          assert.equal(await confirm.isDisabled(), true);
          await click('buryCard:' + s.cache[n].id);
          assert.match(await confirm.innerText(), new RegExp('Swap ' + (n + 1), 'i'));
          assert.equal(await confirm.isEnabled(), true);
        }
        for (const c of [...s.hand.slice(0, 4), ...s.cache]) await click('buryCard:' + c.id);
        assert.match(await confirm.innerText(), /Keep hand/i);
      }
      const { ids, koz } = planHand([...s.hand, ...s.cache]);
      const swaps = swapsForDiscard(s, ids);
      for (const id of swaps) await click('buryCard:' + id);
      await click('trump:' + koz);
      if (!i) {
        await p.reload();
        await click('batak');
        assert.deepEqual((await read()).round.swapIds, swaps);
        await snap('batak-bury');
      }
      await click('bury');
      assert.deepEqual((await read()).round.hand.map((c) => c.id), [...s.hand, ...s.cache].filter((c) => !ids.includes(c.id)).map((c) => c.id));
    } else await click('bid:0');
    await p.waitForSelector('[data-ready]');
    if (!i) await snap('batak-table');
    for (let j = 0; j < 12; j++) {
      const s = (await read()).round;
      assert.equal(s.handsPlayed, j);
      assert.equal(s.hand.length, 12 - j);
      const cards = legalCards(s.hand, s.table, s.koz, !s.trumpBroken);
      const hand = sortCards(s.hand, 'suit');
      const card =
        cards.find((c) => c.mirror && s.table.length) ||
        cards.find(
          (c) => leader([...s.table, { seat: 0, card: resolveCard(c, s.table, s.koz) }], s.koz).seat === 0,
        ) ||
        cards[0];
      if (!(await p.locator('#keys .chosen').count())) await p.keyboard.press('1234567890-='[hand.indexOf(card)]);
      await click('play');
      await p.waitForFunction(() => !document.querySelector('.playing:not([data-ready])'));
      const t = (await read()).round.history[j];
      assert.equal(t.table.length, 4);
      assert.equal(t.table[0].seat, j ? s.history[j - 1].winner : s.contract);
      if (!i && j === 1) await snap('batak-second');
    }
    assert.equal((await read()).phase, 'result');
    await click('history');
    assert.equal(await p.locator('.trick-log').count(), 12);
    await click('close');
    if (!i) await snap('batak-result');
  }
  console.log('48 tricks', (await read()).points);
  await click('home');
  assert.deepEqual(await run(), original);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
