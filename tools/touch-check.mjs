// Interact through the rendered surface, not through the hidden button list.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { newRun, bid } from '../src/core/run.js';
import { bury } from '../src/core/auction.js';
import { glassOpening } from '../src/core/escape.js';
import { fresh } from '../src/core/destem.js';

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  for (const [width, height] of [
    [390, 844],
    [375, 720],
    [320, 568],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(process.env.BAT_URL || 'http://localhost:4173/');
    const profile = fresh();
    profile.stats.runs = 1;
    for (const size of [8, 5]) {
      const run = newRun('GO3', []);
      if (size === 5) glassOpening(run, profile);
      else {
        bid(run, 8);
        bury(
          run,
          run.round.cache.map((c) => c.id),
          'D',
        );
      }
      await page.evaluate((v) => localStorage.setItem('bataktro.v1', JSON.stringify(v)), { profile, run });
      await page.reload();
      await page.locator('[data-go=solo]').tap();
      await page.locator('.playing[data-ready]').waitFor();
      const fan = page.locator('#keys');
      const webgl = await fan.evaluate((el) => el.classList.contains('assist'));
      await page.screenshot({ path: 'renders/review/touch-' + width + '-' + size + '.png' });
      const pos = await page.locator('#space').boundingBox();
      const cardWidth = Math.min(128, (pos.width - 24) / 4.4, (pos.height - 38) / 1.84);
      const gap = Math.min(cardWidth * 1.04, (pos.width - 24 - cardWidth) / (size - 1));
      for (const i of [size - 1, ...Array.from({ length: size - 1 }, (_, i) => i)]) {
        if (webgl) {
          const x = pos.x + pos.width / 2 + (i - (size - 1) / 2) * gap - cardWidth / 2 + gap * 0.48;
          const y = pos.y + pos.height - 32 - cardWidth * 0.78;
          await page.touchscreen.tap(x, y);
        } else await fan.locator('button').nth(i).tap();
        const index = await fan.evaluate((el) =>
          [...el.children].findIndex((x) => x.classList.contains('chosen')),
        );
        assert.equal(index, i, 'selection on ' + width + 'px, size ' + size);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(360);
      }
      console.log({ width, size, webgl, selected: size });
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
