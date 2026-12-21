import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { simulate } from './simulate.js';
import { sortCards } from '../src/core/cards.js';
import { restore } from '../src/core/destem.js';

const url = process.env.BAT_URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
const errors = [];
const p = await browser.newPage({
  viewport: { width: 375, height: 720 },
  reducedMotion: 'reduce',
  permissions: ['clipboard-read', 'clipboard-write'],
});
p.setDefaultTimeout(5500);
p.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e);
});
const el = (id) => p.locator('[data-go="' + id + '"]').first();
const click = (id) => el(id).click();
const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('bataktro.v1')));
const snap = (id) => p.screenshot({ path: 'renders/review/' + id + '.png', fullPage: true });
try {
  const trace = [];
  const run = simulate('KOZ7', [], trace);
  assert.equal(run.cleared, 18);
  await p.goto(url + '?seed=KOZ7');
  await click('solo');
  let count = 0;
  for (const cmd of trace) {
    if (typeof cmd === 'string') {
      if (cmd === 'next') {
        if (!count) await snap('shop');
        count++;
      }
      await click(cmd);
      continue;
    }
    const hand = sortCards((await read()).run.round.hand);
    if (!count) await snap('hand');
    for (const id of cmd.ids) await p.keyboard.press(String(hand.findIndex((c) => c.id === id) + 1));
    await click(cmd.action);
    await p.waitForFunction(() => !document.querySelector('#keys button[disabled]'));
  }
  await snap('kasa');
  const before = await read();
  assert.equal(before.run.cleared, 18);
  await click('bank:0');
  await p.reload();
  await click('solo');
  assert.equal((await read()).run.picked.length, 1);
  await click('unbank:0');
  assert.equal((await read()).run.picked.length, 0);
  await click('bank:0');
  await click('finish');
  if (await el('confirm').count()) await click('confirm');
  await click('export');
  await p.locator('#toast.on').filter({ hasText: 'Kopyalandı' }).waitFor();
  const code = await p.evaluate(() => navigator.clipboard.readText());
  assert.equal((await restore(code)).stats.wins, 1);
  if (await p.locator('dialog[open]').count()) await click('close');
  await click('profile');
  await snap('profile');
  await p.fill('#code', code);
  await click('import');
  await click('restore');
  await click('home');
  await click('deck');
  await snap('deck');
  await click('home');
  await click('solo');
  assert.equal((await read()).run.changes.length, 1);
  console.log('18/18, banked, refreshed, backup restored, new run uses changes', trace.length, errors);
  assert.deepEqual(errors, []);
} catch (e) {
  await snap('error');
  console.log(await p.locator('body').innerText());
  throw e;
} finally {
  await browser.close();
}
