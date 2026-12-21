// UI regression fixtures, separate from the unseeded player sessions.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { newRun, play, bid, claim, openPortal, buy, enterGate } from '../src/core/run.js';
import { glassOpening } from '../src/core/escape.js';
import { bury } from '../src/core/auction.js';
import { fresh } from '../src/core/destem.js';
import { collectCombo } from '../src/core/career.js';

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const sizes = process.env.NARROW
    ? [
        [667, 375],
        [568, 320],
      ]
    : [
        [1366, 800],
        [844, 390],
        [720, 375],
      ];
  for (const [width, height] of sizes) {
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
      if (['glass', 'escape'].includes(name)) {
        const gap = await page.evaluate(
          () =>
            document.querySelector('.trail,.glass-hands').getBoundingClientRect().top -
            document.querySelector('.tally').getBoundingClientRect().bottom,
        );
        assert.ok(gap >= 0, name + ' overlaps tally by ' + -gap + 'px');
      }
      await page.screenshot({ path: 'renders/review/' + name + '-' + width + '.png', fullPage: true });
    };
    await page.emulateMedia({ reducedMotion: 'reduce' });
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
    const resume = async (fixture = run) => {
      await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
        profile,
        run: fixture,
      });
      await page.reload();
      await click('solo');
    };

    run.seals = 1;
    run.offers[3] = { kind: 'copy', price: 6 };
    await resume();
    await shot('seal-lab');
    await click('buy:3');
    await click('service:3:S14');
    await click('craft:3:S14:');
    assert.equal((await read()).run.money, -1);
    assert.equal((await read()).run.seals, 0);
    buy(run, 0);
    openPortal(run);
    await resume();
    await shot('trails');
    await click('escape');
    await page.locator('.trail').waitFor();
    await shot('escape');
    assert.equal((await read()).run.round.escape.pattern, 'WLW');
    await click('shift');
    assert.equal((await read()).run.round.escape.pattern, 'LWW');
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem('bataktro.v1')).run.round.handsPlayed === 1,
    );
    await page.locator('.playing[data-ready]').waitFor();
    assert.ok((await read()).run.round.history[0].call === 'L');
    const pearl = Object.assign(newRun('PEARL', []), { phase: 'portal', step: 5, cleared: 6 });
    enterGate(pearl, 'escape');
    const c = (id) => ({ id, rank: Number(id.slice(1)), suit: id[0], enhancement: null });
    const s = pearl.round;
    s.hand = ['S9', 'H6', 'D13', 'D12', 'C3'].map(c);
    s.table = ['S8', 'H2', 'H8'].map((id, i) => ({ seat: i + 1, card: c(id) }));
    s.handsLeft = 1;
    s.handsPlayed = 3;
    s.koz = 'D';
    Object.assign(s.escape, { pattern: 'WLWL', hits: 2, changed: true });
    await resume(pearl);
    await page.locator('.playing[data-ready]').waitFor();
    await shot('pearl');
    assert.match(await page.locator('#hint').innerText(), /to lose/i);
    await click('shadow');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('bataktro.v1')).run.phase === 'portal');
    assert.equal((await read()).run.lastHand.winner, 3);
    const single = newRun('ET4', []);
    bid(single, 0);
    await resume(single);
    await shot('shadow');
    await click('shadow');
    await page.locator('.playing[data-ready]').waitFor();
    const after = (await read()).run.round;
    assert.ok(after.shadowUsed);
    assert.equal(after.history[0].winner, 0);
    assert.equal(after.history[0].shadow.id, 'D11');
    const last = Object.assign(newRun('LAST12', []), { phase: 'portal', step: 1, seals: 1 });
    enterGate(last, 'next');
    bid(last, 0);
    last.round.discardsLeft = 0;
    for (const id of ['S6', 'S12', 'C13', 'C12', 'S14', 'C4', 'C5']) play(last, [id], false, id === 'C12');
    await resume(last);
    await page.locator('.playing[data-ready]').waitFor();
    await shot('grit-shadow');
    assert.match(await page.locator('[data-go=shadow]').innerText(), /3 Grit/i);
    assert.match(await page.locator('#hint').innerText(), /770/);
    await click('shadow');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('bataktro.v1')).run.phase === 'trait');
    assert.equal((await read()).run.seals, 1);
    last.round.misses = 2;
    await resume(last);
    await page.locator('.playing[data-ready]').waitFor();
    await shot('seal-shadow');
    assert.match(await page.locator('[data-go=shadow]').innerText(), /1 seal/i);
    await click('shadow');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('bataktro.v1')).run.phase === 'trait');
    assert.equal((await read()).run.seals, 0);
    const safe = newRun('JET3', []);
    bid(safe, 0);
    play(safe, ['MIRROR']);
    await resume(safe);
    await shot('walk');
    await click('exitOffer');
    await click('walkAway');
    assert.equal((await read()).run.round.yielded, 7);
    assert.equal((await read()).run.phase, 'shop');
    Object.assign(run, newRun('GLASS', []), { phase: 'portal', step: 3, cleared: 4 });
    await resume();
    await shot('glass-portal');
    await click('escape');
    await page.locator('.glass-hands').waitFor();
    await shot('glass');
    await click('chooseTrump');
    await click('glassTrump:H');
    assert.equal((await read()).run.round.koz, 'H');
    assert.equal(await page.locator('.glass-hands b').count(), 9);
    for (let i = 1; i <= 3; i++) {
      const picks = await page
        .locator('#keys button')
        .evaluateAll((list) => list.findIndex((x) => !x.disabled) + 1);
      await page.keyboard.press(String(picks));
      await page.keyboard.press('Enter');
      await page.waitForFunction(
        (n) => JSON.parse(localStorage.getItem('bataktro.v1')).run.round.handsPlayed === n,
        i,
      );
      if (i < 3) await page.locator('.playing[data-ready]').waitFor();
    }
    await page.locator('.crossing,.vault').waitFor();
    const alt = newRun('GO3', []);
    glassOpening(alt, { stats: { runs: 1 } });
    for (const id of ['S14', 'D14', 'S2']) play(alt, [id]);
    buy(alt, 0);
    openPortal(alt);
    await resume(alt);
    await shot('theft-portal');
    assert.match(await page.locator('[data-go=escape]').innerText(), /One quiet theft/);
    await click('escape');
    await page.locator('.glass-hands').waitFor();
    await shot('theft');
    await click('chooseTrump');
    assert.match(await page.locator('dialog[open]').innerText(), /exactly one trick/i);
    await click('glassTrump:H');
    assert.equal((await read()).run.round.koz, 'H');
    assert.equal((await read()).run.round.escape.exact, 1);
    if (width === 844) {
      enterGate(alt, 'escape');
      for (const id of ['H4', 'C6', 'D2']) play(alt, [id]);
      await resume(alt);
      await shot('retry-choice');
      await page.locator('.vault-path > summary').click();
      await click('again:pair:glass');
      await click('againConfirm:pair:glass');
      await page.locator('.glass-hands').waitFor();
      const game = await read();
      assert.ok(game.run.round.escape.glass);
      assert.equal(game.profile.stats.runs, 1);
      assert.equal(game.run.step, 0);
      await page.reload();
      await click('solo');
      await page.locator('.glass-hands').waitFor();
      assert.deepEqual((await read()).run, game.run);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
