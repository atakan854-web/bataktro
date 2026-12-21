import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { newRun, play, bid, claim, openPortal, targetAt } from '../src/core/run.js';
import { bury } from '../src/core/auction.js';
import { fresh } from '../src/core/destem.js';
const run = newRun('KOZ129', []);
run.round.target = 1;
bid(run, 4);
bury(
  run,
  run.round.cache.map((c) => c.id),
  'D',
);
for (const id of ['D14', 'D13', 'D11', 'D10']) play(run, [id]);
claim(run);
openPortal(run);

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  for (const [width, height] of [
    [1366, 768],
    [844, 390],
  ]) {
    const p = await browser.newPage({ viewport: { width, height } });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const click = (id) =>
      p
        .locator('dialog[open] [data-go="' + id + '"],body:not(:has(dialog[open])) [data-go="' + id + '"]')
        .first()
        .click();
    const snap = async (id) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(480);
      const shape = await p.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]);
      await p.screenshot({ path: 'renders/review/' + id + '-' + width + '.png', fullPage: true });
      console.log(id, shape);
      assert.deepEqual(shape, [width, height]);
    };
    await p.goto(process.env.BAT_URL || 'http://localhost:4173/');
    await p.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
      run,
      profile: fresh(),
    });
    await p.reload();
    await click('solo');
    await snap('portal');
    assert.match(await p.locator('.epilogue').innerText(), /You win the map/);
    assert.ok(
      await p
        .locator('.company .critter')
        .first()
        .evaluate((el) => el.getBoundingClientRect().height > 50),
    );
    await click('meet:2');
    assert.match(await p.locator('.meet-keeper').innerText(), /pollen/);
    await click('close');
    await click('home');
    await click('solo');
    await click('atlas');
    assert.equal(await p.locator('.atlas .scout').count(), 3);
    await click('close');
    await click('flare');
    await p.waitForSelector('.passing');
    await p.waitForSelector('.expedition');
    const save = await p.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')).run);
    assert.equal(save.flareAt, 1);
    assert.equal(save.round.target, targetAt(run, 1, true));
    await snap('fire-bid');
    await click('bid:8');
    await click('trump:D');
    await click('bury');
    await p.waitForSelector('[data-ready]');
    await snap('fire-hud');
    await click('journal');
    await click('atlas');
    await snap('fire-map');
    await click('close');
    const firstLoss = structuredClone(run);
    firstLoss.duels[0] = { rival: 3, you: 1, them: 4, broken: 1 };
    await p.evaluate((data) => localStorage.setItem('bataktro.v1', JSON.stringify(data)), {
      run: firstLoss,
      profile: fresh(),
    });
    await p.reload();
    await click('solo');
    const line = await p.locator('.epilogue').innerText();
    assert.match(line, /Kai wins 4–1.+map slips out/);
    assert.doesNotMatch(line, /You win the map/);
    await snap('lost-map');
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
