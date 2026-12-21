import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
const base = process.env.BAT_URL || 'http://localhost:4173/';
try {
  for (const [width, height] of [
    [1366, 768],
    [844, 390],
    [568, 320],
    [667, 375],
    [1180, 820],
    [1024, 768],
    [640, 360],
    [1440, 900],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: height <= 490,
      hasTouch: height <= 490,
      reducedMotion: 'no-preference',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(7500);
    const go = (id) =>
      page
        .locator('[data-go="' + id + '"]')
        .first()
        .click();
    const capture = async (name) => {
      const stats = await page.evaluate(() => ({
        size: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
        clipped: [...document.querySelectorAll('button')]
          .filter((b) => b.scrollWidth > b.clientWidth + 2)
          .map((b) => b.textContent),
        controls: [...document.querySelectorAll('#keys:not(.assist) button')]
          .map((b) => b.getBoundingClientRect().width)
          .slice(0, 1),
      }));
      console.log(width, name, JSON.stringify(stats));
      assert.deepEqual(stats.size, [width, height]);
      assert.deepEqual(stats.clipped, []);
      if (process.env.SHOTS) await page.screenshot({ path: 'renders/review/' + name + '-' + width + '.png' });
    };
    await page.goto(base + '?seed=KOZ13');
    await go('batak');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(480);
    await capture('opening');
    await go('bid:12');
    await page.waitForTimeout(650);
    await capture('turnover');
    await go('trump:D');
    await go('bury');
    await page.waitForTimeout(750);
    await capture('ready');
    if (width === 1366 || width === 844) {
      await page.keyboard.press('2');
      if (!(await page.locator('#keys .chosen').count())) await page.keyboard.press('3');
      if (!(await page.locator('#keys .chosen').count())) {
        const i = await page.locator('#keys button').evaluateAll((bs) => bs.findIndex((b) => !b.disabled));
        await page.keyboard.press('1234567890-='[i]);
      }
      await page.waitForTimeout(400);
      await capture('picked');
      await page.evaluate(() => {
        window.events = [];
        const root = document.querySelector('#app');
        const seen = new Set();
        new MutationObserver(() => {
          for (const sel of [
            '.arriving',
            '.orbit-wave',
            '.scooped',
            '.orbit-flake',
            '.seat.leading',
            '.signal.failure',
            '.signal.success',
            '[data-ready]',
          ]) {
            if (!seen.has(sel) && document.querySelector(sel)) {
              seen.add(sel);
              window.events.push([sel, Math.round(performance.now())]);
            }
          }
        }).observe(root.parentNode, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class', 'data-ready'],
        });
      });
      await go('play');
      if (process.env.SHOTS) {
        await page.waitForTimeout(140);
        await capture('arc');
        await page.locator('.scooped').waitFor();
        await page.waitForTimeout(120);
        await capture('impact');
      }
      await page.locator('[data-ready]').waitFor();
      const events = await page.evaluate(() => window.events);
      console.log(events);
      for (const key of ['.arriving', '.scooped', '.orbit-flake', '[data-ready]'])
        assert.ok(events.find((e) => e[0] === key));
      assert.equal(await page.locator('#floaters > *').count(), 0);
      assert.ok(events.some((e) => e[0] === '.signal.failure'));
      assert.ok(!events.some((e) => e[0] === '.signal.success'));
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
