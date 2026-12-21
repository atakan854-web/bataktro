import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  for (const file of [true, false]) {
    const ctx = await browser.newContext({
      viewport: { width: 844, height: 390 },
      reducedMotion: 'reduce',
      offline: file,
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('requestfailed', (r) => console.log('requestfailed', r.url().slice(0, 120), r.failure()));
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 120));
    });
    page.on('pageerror', (e) => {
      console.log(e);
      errors.push(e.message);
    });
    page.on('request', (req) => {
      if (file && req.url().startsWith('http')) errors.push(req.url());
    });
    const base = file
      ? pathToFileURL(resolve('renders/final/Bataktro.html')).href
      : process.env.BAT_URL || 'http://localhost:4173/';
    await page.goto(base);
    const go = (a) =>
      page
        .locator('[data-go="' + a + '"]')
        .first()
        .click();
    if (!file) {
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await ctx.setOffline(true);
      await page.goto(base + '?offline=1');
      console.log(
        await page.evaluate(() => [
          document.body.innerText.slice(0, 100),
          navigator.serviceWorker.controller?.state,
          document.querySelector('script')?.src,
        ]),
      );
    }
    const snap = (name) =>
      page.screenshot({ path: 'renders/review/offline-' + name + '.png', fullPage: true });
    const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')));
    await go('help');
    assert.match(await page.locator('dialog').innerText(), /highest bidder sees/);
    await go('lesson:0');
    const lesson = page.locator('dialog .lesson');
    const pick = (name) => lesson.getByRole('button', { name, exact: true }).click();
    const winner = lesson.locator('.demo-card.best small');
    assert.equal(await winner.innerText(), 'Max');
    await pick('K of Clubs');
    assert.match(await lesson.innerText(), /another 5 or a higher Heart/);
    assert.equal(await winner.innerText(), 'Max');
    await pick('5 of Clubs');
    assert.equal(await winner.innerText(), 'You');
    assert.match(await lesson.innerText(), /last card wins a tie/);
    assert.match(await lesson.innerText(), /second 5, so you win the tie/);
    await go('guide:solo');
    await go('lesson:0');
    await pick('8 of Hearts');
    assert.equal(await winner.innerText(), 'You');
    assert.match(await lesson.innerText(), /8 beats the 5/);
    await go('lesson:1');
    assert.match(await lesson.innerText(), /highest bidder chose Spades/);
    await pick('9 of Clubs');
    assert.match(await lesson.innerText(), /Ace leads/);
    assert.equal(await winner.innerText(), 'Max');
    await pick('2 of Spades');
    assert.equal(await winner.innerText(), 'You');
    assert.match(await lesson.innerText(), /only a trump/);
    await go('lesson:2');
    await go('lesson:2:0');
    assert.match(await lesson.innerText(), /9 makes a Pair with the Sidecard/);
    await go('lesson:2:1');
    assert.equal(await winner.innerText(), 'You');
    assert.match(await page.locator('dialog').innerText(), /Pair · 57 × 2 = 114 points/);
    await snap('lesson');
    await go('guide:solo');
    await go('guide:hands');
    assert.equal(await page.locator('dialog .sample').count(), 9);
    await go('close');
    assert.equal(await read(), null);
    await go('deck');
    await snap('album');
    await go('home');
    await go('solo');
    await snap('setup');
    await go('daily');
    // Wait for both printed layers before bidding can replace the card backs.
    for (const selector of ['.cache-back', 'body']) {
      const decoded = await page
        .locator(selector)
        .first()
        .evaluate(async (el) => {
          const background = getComputedStyle(el, el === document.body ? '::after' : null).backgroundImage;
          const asset = new Image();
          asset.src = background.slice(5, -2);
          await asset.decode();
          return asset.naturalWidth > 0;
        });
      assert.ok(decoded, 'Offline art failed to decode for ' + selector);
    }
    await page.locator('.offer-row button').first().click();
    await go('trump:H');
    await go('bury');
    await page.keyboard.press('1');
    await go('play');
    await page.waitForSelector('[data-ready]');
    await snap('day');
    const before = await read();
    assert.equal(before.run.round.handsPlayed, 1);
    await page.reload();
    await go('solo');
    assert.deepEqual(before, await read());
    await go('pause');
    await go('quit');
    await go('retire');
    await go('finish');
    await go('solo');
    await go('voyage');
    await go('style:pair');
    await go('start');
    assert.equal((await read()).run.levels.PAIR, 3);
    const legacy = await read();
    legacy.run.phase = 'play';
    delete legacy.run.format;
    delete legacy.run.round.others;
    const wire = JSON.stringify(legacy);
    await page.evaluate((value) => localStorage.setItem('bataktro.v1', value), wire);
    await page.reload();
    await go('solo');
    assert.equal(await page.evaluate(() => localStorage.getItem('bataktro.preTricks')), wire);
    const upgraded = await read();
    assert.equal(upgraded.run.phase, 'bid');
    assert.equal(upgraded.run.round.others.length, 3);
    assert.deepEqual(upgraded.profile, legacy.profile);
    // Keep the original Daily and legacy checks above. Now use a real Dawn deck offline.
    await page.evaluate(() => localStorage.removeItem('bataktro.v1'));
    await page.reload();
    await go('solo');
    await go('crew:twin');
    await go('launch');
    const first = (await read()).run;
    assert.equal(first.flight.deck, 'twin');
    assert.equal(first.levels.PAIR, 2);
    await go('bid:8');
    await page.reload();
    await go('solo');
    assert.deepEqual((await read()).run.round.hand, first.round.hand);
    assert.equal((await read()).run.phase, 'cache');
    assert.equal((await read()).run.flight.focus, 3);
    console.log(file ? 'file' : 'cached', 'Dawn deck and private four resumed');
    assert.deepEqual(errors, []);
    console.log(
      file ? 'file' : 'cached',
      before.run.seed,
      before.run.style,
      'played, resumed, daily recorded, second style opened',
    );
    await ctx.close();
  }
} finally {
  await browser.close();
}
