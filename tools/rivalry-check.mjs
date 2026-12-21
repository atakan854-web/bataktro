// UI regression fixtures, separate from the unseeded player sessions.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { newRun, play, bid, claim, openPortal, challengeOffer, buy, pickTrait } from '../src/core/run.js';
import { bury } from '../src/core/auction.js';
import { fresh } from '../src/core/destem.js';
import { collectCombo } from '../src/core/career.js';

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  for (const [width, height] of [
    [1366, 800],
    [844, 390],
    [720, 375],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.setDefaultTimeout(5000);
    const click = async (id) =>
      page
        .locator('dialog[open] [data-go="' + id + '"],body:not(:has(dialog[open])) [data-go="' + id + '"]')
        .first()
        .click();
    const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')));
    const shot = async (name) => {
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const shape = await page.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]);
      console.log(name, width, shape);
      assert.ok(shape[0] <= width);
      await page.screenshot({ path: 'renders/review/' + name + '-' + width + '.png', fullPage: true });
    };
    await page.goto(process.env.BAT_URL || 'http://localhost:4173/');
    await click('solo');
    await click('voyage');
    await click('start');
    await click('atlas');
    await click('close');
    const run = newRun('KOZ129', []),
      profile = fresh();
    bid(run, 4);
    bury(
      run,
      run.round.cache.map((c) => c.id),
      'D',
    );
    for (const id of ['D14', 'D13', 'D11', 'D10']) collectCombo(profile, run, play(run, [id]));
    claim(run);
    run.money = -1;
    const resume = async () => {
      await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
        profile,
        run,
      });
      await page.reload();
      await click('solo');
    };
    if (width === 844) {
      // The main KOZ2 path no longer triples Gravity after its trump penalty.
      const triple = newRun('KOZ129', []);
      triple.step = 2;
      triple.boss = 'agir';
      triple.seals = 2;
      triple.round.target = 1;
      bid(triple, 4);
      bury(
        triple,
        triple.round.cache.map((c) => c.id),
        'D',
      );
      for (const id of ['D14', 'D13', 'D11', 'D10']) play(triple, [id]);
      claim(triple);
      pickTrait(triple, 'tray');
      await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
        profile,
        run: triple,
      });
      await page.reload();
      await click('solo');
      const roll = page.locator('[data-go=reroll]');
      assert.match(await roll.innerText(), /Free reroll/i);
      await shot('triple-score');
      await click('reroll');
      let after = (await read()).run;
      assert.equal(after.money, triple.money);
      assert.equal(after.seals, triple.seals);
      assert.equal(after.refresh, 1);
      assert.equal(await roll.count(), 0);
      await click('order');
      assert.match(await page.locator('[data-go="orderAsk:son"]').innerText(), /last scheduled trick/);
      await shot('joker-order');
      await click('orderAsk:son');
      await click('reroll:son');
      assert.equal((await read()).run.offers[0].id, 'son');
      after = (await read()).run;
      assert.equal(after.money, triple.money);
      assert.equal(after.seals, triple.seals - 3);
      assert.equal(after.refresh, 2);
    }
    await resume();
    await shot('first-pick');
    await click('buy:0');
    await click('purchase:0');
    assert.equal((await read()).run.money, -1);
    assert.equal(await page.locator('.starter-gift').count(), 0);
    buy(run, 0);
    const checkpoint = structuredClone(run);
    Object.assign(checkpoint, { money: 28, step: 3, cleared: 4, trophies: 1, lastCup: 1 });
    checkpoint.duels[3] = { you: 4, them: 0, rival: 1 };
    checkpoint.reward.trophy = true;
    checkpoint.press = { won: false, id: 'PAIR', level: 2 };
    checkpoint.changes = ['lale', 'yildiz', 'nazar', 'simit'].map((id) => ({ kind: 'joker', id }));
    await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
      profile,
      run: checkpoint,
    });
    await page.reload();
    await click('solo');
    await shot('checkpoint');
    const bounds = await page.evaluate(() => [
      document.querySelector('.shop .row.wrap').getBoundingClientRect().bottom,
      document.querySelector('.shop-foot').getBoundingClientRect().top,
    ]);
    assert.ok(bounds[0] <= bounds[1]);
    await click('trophy');
    await click('bank:0');
    assert.equal((await read()).profile.changes.length, 1);
    assert.equal((await read()).run.phase, 'shop');
    await click('gate');
    await click('quit');
    await click('trophy');
    await click('unbank:0');
    assert.equal((await read()).profile.changes.length, 0);
    assert.equal((await read()).run.phase, 'portal');
    run.step = 2;
    run.cleared = 3;
    run.boss = 'zor';
    run.money = 4;
    openPortal(run);
    await resume();
    await shot('showdown');
    await click('quit');
    await click('close');
    assert.equal((await read()).run.phase, 'portal');
    if (width === 844) {
      const hunt = newRun('H12', []);
      Object.assign(hunt, { phase: 'portal', step: 3, money: 25, cleared: 4, lastCup: 1, trophies: 1 });
      await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
        profile,
        run: hunt,
      });
      await page.reload();
      await click('solo');
      await shot('hunt-offer');
      await click('hunt');
      await page.waitForSelector('.expedition');
      assert.equal((await read()).run.money, 13);
      await click('bid:0');
      await page.waitForSelector('[data-ready]');
      await shot('hunt');
      await click('journal');
      await shot('hunt-list');
      assert.equal((await read()).run.round.marks.length, 3);
      await resume();
    }
    await click('showdown');
    await page.waitForSelector('.expedition');
    assert.equal((await read()).run.round.target, challengeOffer(run).target);
    await shot('showdown-bid');
    await click('bid:0');
    await page.waitForSelector('[data-ready]');
    await shot('marked');
    assert.ok((await read()).run.round.mark);
    if (width === 844) {
      const following = newRun('KOZ129', []);
      bid(following, 4);
      bury(
        following,
        following.round.cache.map((c) => c.id),
        'D',
      );
      play(following, ['H2']);
      await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
        profile,
        run: following,
      });
      await page.reload();
      await click('solo');
      await page.waitForSelector('[data-ready]');
      await page.keyboard.press('d');
      assert.match(await page.locator('#toast').innerText(), /Trade only when you lead/);
      assert.equal((await read()).run.round.discardsLeft, 2);
      await shot('redraw-only');
      await click('sideInfo');
      assert.match(await page.locator('dialog[open]').innerText(), /You took the bid/);
      await click('close');
      const rescue = newRun('RES4', []);
      bid(rescue, 0);
      play(rescue, ['H6']);
      play(rescue, ['D11']);
      await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
        profile,
        run: rescue,
      });
      await page.reload();
      await click('solo');
      await page.waitForSelector('[data-ready]');
      await shot('rescue');
      await click('sideInfo');
      await page.locator('dialog [data-go="turnSide"]').waitFor();
      await click('close');
      const stuck = (await read()).run.round;
      const index = await page
        .locator('#keys button')
        .evaluateAll((bs) => bs.findIndex((b) => b.classList.contains('chosen')));
      assert.ok(index >= 0);
      await page.keyboard.press(String(index + 1));
      assert.deepEqual((await read()).run.round, stuck);
      assert.equal(await page.locator('[data-ready] #keys .chosen').count(), 1);
      await page.keyboard.press('d');
      assert.deepEqual((await read()).run.round, stuck);
      await page.keyboard.press('r');
      await page.waitForSelector('[data-go="counter"]');
      assert.equal((await read()).run.round.side.id, 'D14');
      await page.keyboard.press('d');
      await page.waitForSelector('[data-ready] [data-go="undoCounter"]');
      assert.equal((await read()).run.round.discardsLeft, 1);
      await page.keyboard.press('d');
      await page.waitForSelector('[data-ready] [data-go="counter"]');
      assert.equal((await read()).run.round.discardsLeft, 2);
      assert.equal((await read()).run.round.side.id, 'D14');
      await page.keyboard.press('Enter');
      await page.waitForSelector('[data-ready]');
      assert.equal((await read()).run.round.handsPlayed, stuck.handsPlayed + 1);
    }
    if (width === 720) run.changes.push({ kind: 'copy', id: 'S14#1' });
    run.phase = 'bank';
    run.round.status = 'lost';
    run.retry = 0;
    await resume();
    await shot('echo');
    await click(width === 720 ? 'bank:1' : 'bank:0');
    await click('pins');
    await page.locator('dialog [data-go^="wear:"]').first().click();
    await click('again:pair');
    const next = await read();
    assert.equal(next.profile.stats.runs, 1);
    assert.equal(next.run.style, 'pair');
    assert.equal(next.run.step, 0);
    assert.equal(next.run.pin, next.profile.wearing);
    assert.ok(next.profile.pins.length);
    assert.equal(next.run.echo, run.highlight.handType);
    assert.notEqual(next.run.seed, run.seed);
    if (width === 720) {
      assert.ok(next.run.round.hand.some((c) => c.id === 'S14#1'));
      assert.match(await page.locator('.hand-label').innerText(), /Vault/);
    }
    if (width === 844) {
      await click('help');
      await shot('solo-help');
      await click('close');
    }
    await shot('next-run');
    await page.reload();
    await click('solo');
    assert.deepEqual((await read()).run.levels, next.run.levels);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
