const assert = require('node:assert/strict');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { chromium } = require('playwright');

const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;

test('score, pause and replay on a phone-sized court', async t => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  // Drive the real game at a predictable speed, independent of the test machine.
  await page.addInitScript(() => {
    let next, now = 0;
    window.requestAnimationFrame = callback => { next = callback; };
    window.advance = count => {
      for (let i = 0; i < count; i++) next(now += 16.667);
    };
  });
  await page.goto(url);
  const box = await page.locator('canvas').boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 390);
  const step = frames => page.evaluate(n => advance(n), frames);

  await page.keyboard.press('Enter');
  await step(205);
  assert.equal(await page.evaluate(() => gameState), 'playing');
  await page.keyboard.down('Space');
  await step(28);
  assert.equal(await page.evaluate(() => player.power), 70);
  await page.keyboard.up('Space');
  await step(10);
  await page.keyboard.press('Escape');
  const height = await page.evaluate(() => ball.y);
  await step(80);
  assert.equal(await page.evaluate(() => ball.y), height);
  await page.keyboard.press('Escape');
  await step(70);
  assert.equal(await page.evaluate(() => player.score), 3);
  assert.equal(await page.evaluate(() => save.stats.gamesPlayed), 0);

  await page.reload();
  assert.equal(await page.evaluate(() => save.stats.totalPoints), 3);
  assert.equal(await page.evaluate(() => save.stats.gamesPlayed), 0);
  // Both down and up arrive before the next frame.
  await page.keyboard.press('Enter');
  await step(205);
  await page.getByRole('button', { name: 'Jump' }).tap();
  await step(8);
  assert.equal(await page.evaluate(() => player.onGround), false);
  await page.keyboard.press('Space');
  await step(2);
  assert.equal(await page.evaluate(() => ball.lastShooter), 'player');
  assert.equal(await page.evaluate(() => ball.inAir && !player.hasBall), true);
  assert.deepEqual(errors, []);
});
