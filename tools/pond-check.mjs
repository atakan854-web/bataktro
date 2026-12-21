import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  for (const [width, height] of [
    [390, 844],
    [1366, 768],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    page.setDefaultTimeout(6000);
    await page.goto((process.env.BAT_URL || 'http://localhost:4173/') + '?seed=KOZ13');
    const go = (id) =>
      page
        .locator('[data-go="' + id + '"]')
        .first()
        .click();
    await page.locator('.house').click();
    await page.waitForTimeout(200);
    assert.equal(await page.locator('.catching').count(), 1);
    const shot = async (name) => {
      if (process.env.SHOTS) await page.screenshot({ path: 'renders/review/' + name + '-' + width + '.png' });
    };
    await shot('frog');
    await page.locator('.catching').waitFor({ state: 'detached' });
    await go('batak');
    await go('bid:12');
    await go('trump:D');
    await go('bury');
    await page.locator('[data-ready]').waitFor();
    await page.keyboard.press('2');
    if (!(await page.locator('#keys .chosen').count())) await page.keyboard.press('3');
    await go('play');
    await page.locator('.champion').waitFor({ state: 'attached' });
    await page.waitForTimeout(72);
    const sameSeat = await page.locator('.scooped').evaluate((seat) => {
      const slot = seat.getBoundingClientRect(),
        stamp = seat.querySelector('.champion').getBoundingClientRect();
      const center = stamp.x + stamp.width / 2;
      return center > slot.left && center < slot.right;
    });
    assert.ok(sameSeat, 'The winner badge must stay with the winning card');
    await shot('scoop');
    await page.locator('.resurface').waitFor();
    await page.waitForTimeout(415);
    await shot('splash');
    const centered = await page.locator('.champion').evaluate((c) => {
      const seat = c.closest('.seat').getBoundingClientRect(),
        box = c.getBoundingClientRect();
      return (
        Math.abs(box.x + box.width / 2 - seat.x - seat.width / 2) < 2 &&
        box.y > seat.y + 15 &&
        box.bottom < seat.bottom
      );
    });
    assert.ok(centered);
    console.log(width, 'Firefly, badge and winner placement OK');
    await page.locator('[data-ready]').waitFor();
    await page.close();
  }
} finally {
  await browser.close();
}
