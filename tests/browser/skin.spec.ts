/* The skins: choosing one, keeping it, and a round on the notice board. */
import { expect, test } from '@playwright/test';
import { expectToFit, KEY, watchErrors } from './helpers.ts';

test('play on the notice board', async ({ page, isMobile }, info) => {
  watchErrors(page);
  await page.goto('./');
  const skin = page.locator('html');
  const choose = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(skin).toHaveAttribute('data-skin', 'moonlight');
  await expect(choose('Mondnacht')).toHaveAttribute('aria-pressed', 'true');
  await choose('Schwarzes Brett').click();
  await expect(choose('Mondnacht')).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(skin).toHaveAttribute('data-skin', 'noticeboard');
  await expect(choose('Schwarzes Brett')).toHaveAttribute('aria-pressed', 'true');
  const shot = async (name: string) => {
    await expectToFit(page);
    await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });
  };
  await shot('start');
  await page.locator('#whats-new').click();
  await shot('whats-new');
  await page.keyboard.press('Escape');

  await page.getByLabel('Dein Name').fill('Alma');
  await choose('Neue Runde eröffnen').click();
  await page.getByRole('button', { name: 'Gestalten' }).click();
  await expect(choose('Fertig')).toBeInViewport({ ratio: 1 });
  if (isMobile) await expect(page.locator('.designer')).toHaveCSS('position', 'fixed');
  await choose('Fertig').click();
  await shot('lobby');
  await choose('Spiel beginnen').click();
  await shot('role');
  await choose('Verstanden').click();

  /* The plots are numbered in the order of the round */
  await expect(page.locator('.colony li')).toHaveCount(8, { timeout: 40_000 });
  const numbers = await page
    .locator('.colony li')
    .evaluateAll((plots) => plots.map((x) => getComputedStyle(x, '::after').content));
  expect(numbers).toEqual(['1', '2', '3', '4', '5', '6', '7', '8'].map((n) => `"${n}"`));
  await shot('night');
});

test('a skin that does not exist becomes the moonlight', async ({ page }) => {
  watchErrors(page);
  await page.addInitScript((key) => localStorage.setItem(key, '"gone"'), `${KEY}skin`);
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'moonlight');
});
