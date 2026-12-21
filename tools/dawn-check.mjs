// UI regression fixtures, separate from the unseeded player sessions.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { newRun, play, bid, claim, enterGate } from '../src/core/run.js';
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
    await click('crew:fox');
    await shot('dawn');
    await click('launch');
    await shot('dawn-bid');
    const run = newRun('KOZ129', [], false, 'classic', 1, 'fox'),
      profile = fresh();
    const resume = async () => {
      await page.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
        profile,
        run,
      });
      await page.reload();
      await click('solo');
    };
    bid(run, 4);
    bury(
      run,
      run.round.cache.map((c) => c.id),
      'D',
    );
    await resume();
    await click('ploy');
    await click('aim:bluff:1');
    await shot('dawn-play');
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem('bataktro.v1')).run.round.handsPlayed === 1,
    );
    assert.equal((await read()).run.flight.focus, 4);
    for (const id of ['D14', 'D13', 'D11', 'D10']) collectCombo(profile, run, play(run, [id]));
    claim(run);
    await resume();
    await shot('dawn-shop');
    await click('focus');
    assert.equal((await read()).run.flight.focus, 6);
    await click('gate');
    await shot('dawn-route');
    await click('path:reef');
    await page.locator('.glass-hands').waitFor();
    await shot('dawn-glass');
    assert.equal((await read()).run.round.stop, 7);
    // Final gate fixture with a full loadout. Play the deciding trick through Chrome.
    for (const id of ['reef', 'reef', 'moon', 'mirror', 'fire']) {
      run.phase = 'portal';
      run.cleared = run.step + 1;
      enterGate(run, id);
    }
    run.changes = ['cay', 'kibrit', 'simit', 'aga'].map((id) => ({ kind: 'joker', id }));
    run.traits = ['skiff'];
    run.flight.roads = ['reef', 'moon'];
    run.flight.focus = 2;
    bid(run, 5);
    bury(
      run,
      run.round.cache.map((c) => c.id),
      'S',
    );
    const c = (id) => ({ id, rank: Number(id.slice(1)), suit: id[0], enhancement: null });
    const s = run.round;
    Object.assign(s, {
      hand: [c('S14')],
      others: [[c('S2')], [c('S3')], [c('S4')]],
      score: 6000,
      handsLeft: 1,
      handsPlayed: 7,
      taken: [4, 3, 0, 0],
      history: [],
    });
    await resume();
    await shot('dawn-final');
    await click('ally');
    await click('favor:0');
    assert.equal((await read()).run.round.koz, 'H');
    await click('ally');
    await click('unfavor');
    assert.equal((await read()).run.round.koz, 'S');
    const bottom = await page.locator('#buttons').evaluate((b) => b.getBoundingClientRect().bottom);
    assert.ok(bottom <= height + 1, 'buttons fell below the table');
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    await page.locator('.vault').waitFor();
    await shot('dawn-won');
    assert.equal((await read()).run.cleared, 6);
    if (width === 844 || width === 568) {
      await click('chase:star');
      await click('chase:star:yes');
    } else {
      await click('nextCrew');
      if (await page.locator('[data-go="nextCrew:yes"]').count()) await click('nextCrew:yes');
      await page.locator('.outfit').waitFor();
      assert.equal((await read()).profile.stamps.flightfox, 1);
      assert.equal((await read()).profile.stats.wins, 1);
      await click('crew:star');
      await click('launch:letter');
    }
    await shot('dawn-letter');
    await page.reload();
    await click('solo');
    const second = (await read()).run;
    assert.equal(second.flight.letter.place, 17);
    assert.equal(second.round.escape.foe, 1);
    await click('ploy');
    await click('aim:predict:1');
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem('bataktro.v1')).run.round.handsPlayed === 1,
    );
    assert.equal((await read()).run.round.history[0].ploy.kind, 'predict');
    assert.equal((await read()).run.flight.deck, 'star');
    assert.equal((await read()).run.round.escape.glass, true);
    // Open a new, independent Showdown fixture with the Sun Dial cast.
    const raid = newRun('SUN-DIAL', [], false, 'classic', 1, 'thief');
    for (const id of ['honey', 'honey', 'moon', 'raid']) {
      raid.phase = 'portal';
      raid.cleared = raid.step + 1;
      enterGate(raid, id);
    }
    raid.traits = ['bram'];
    bid(raid, 0);
    Object.assign(run, raid);
    await resume();
    const rival = ['You', 'Sol', 'Noon', 'Dusk'][raid.round.rival.seat];
    assert.ok((await page.locator('.duel-caption').textContent()).includes('Beat ' + rival));
    assert.ok(!(await page.locator('#app').textContent()).includes('Sola'));
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
