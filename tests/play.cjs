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

test('landscape fills the phone and keeps touch controls available through rotation', async t => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 790, height: 332 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    // A browser may keep its toolbars, even after a user gesture.
    Object.defineProperty(document, 'fullscreenEnabled', { value: true });
    Element.prototype.requestFullscreen = async () => {
      window.requested = true;
      throw new Error('Fullscreen denied');
    };
  });
  await page.goto(url);
  const canvas = page.locator('canvas');
  const checkSize = async (width, height) => {
    assert.deepEqual(await canvas.boundingBox(), { x: 0, y: 0, width, height });
    assert.deepEqual(await page.evaluate(() => [
      document.documentElement.scrollWidth, document.documentElement.scrollHeight
    ]), [width, height]);
  };
  await checkSize(790, 332);
  await page.touchscreen.tap(473, 254); // Play
  await page.locator('#pause').waitFor();
  assert.equal(await page.evaluate(() => window.requested), true);
  await checkSize(790, 332);
  await page.locator('#pause').tap();
  await page.setViewportSize({ width: 390, height: 844 });
  const portrait = await canvas.boundingBox();
  assert.ok(Math.abs(portrait.width / portrait.height - 900 / 550) < 0.01);
  await page.setViewportSize({ width: 844, height: 390 });
  await checkSize(844, 390);
  await page.locator('#resume').tap();
  for (const control of await page.locator('#pad button, #pause').all()) {
    const { x, y, width, height } = await control.boundingBox();
    assert.ok(height >= 44 && x >= 0 && x + width <= 844 && y >= 0 && y + height <= 390);
  }
  await page.locator('#pause').tap();
  await page.locator('#menu').tap();
  await checkSize(844, 390);
  assert.deepEqual(errors, []);
});
