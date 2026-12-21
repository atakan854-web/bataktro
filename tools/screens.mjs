import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
});
try {
  for (const [w, h] of [
    [1366, 768],
    [390, 844],
    [320, 568],
    [820, 1180],
    [640, 360],
    [1536, 960],
    [1024, 768],
  ]) {
    const p = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    p.setDefaultTimeout(4000);
    await p.goto((process.env.BAT_URL || 'http://127.0.0.1:5173/') + '?seed=KOZ7');
    const shot = async (label) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(350);
      const size = await p.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]);
      console.log(label, w, h, ...size);
      await p.screenshot({ path: 'renders/review/' + label + w + '.png', fullPage: true });
      assert.ok(size[0] <= w);
    };
    const click = (id) =>
      p
        .locator('[data-go="' + id + '"]')
        .first()
        .click();
    await p.waitForSelector('nav');
    await shot('menu');
    await p.keyboard.press('ArrowDown');
    assert.equal(await p.locator('nav .lit').getAttribute('data-go'), 'solo');
    if ([1366, 390, 320, 820, 640, 1024].includes(w)) {
      await click('batak');
      await shot('batak');
      await click('bid:12');
      await shot('bury');
      const first = p.locator('.bury-card').first();
      const start = await first.boundingBox();
      for (const i of [0, 3, 5, 9]) {
        await p.locator('.bury-card').nth(i).click();
        assert.deepEqual(await first.boundingBox(), start);
      }
      await click('trump:D');
      await shot('swap');
      await click('pause');
      await click('home');
      await click('deck');
      await shot('deck');
      await click('home');
      await click('solo');
      await shot('bid');
      await click('bid:5');
      await click('trump:H');
      await click('bury');
      await p.keyboard.press('1');
      await p.keyboard.press('7');
      await p.keyboard.press('8');
      await shot('game');
    }
    await p.close();
  }
} finally {
  await browser.close();
}
