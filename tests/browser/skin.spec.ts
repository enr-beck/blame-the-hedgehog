/* The skins: choosing one, keeping it, and a round in each of them. */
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

test('play underground', async ({ page, isMobile }, info) => {
  watchErrors(page);
  await page.goto('./');
  const choose = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(page.locator('#deeper')).toBeHidden();
  await choose('Untergrund').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'underground');
  const shot = async (name: string) => {
    await expectToFit(page);
    await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });
  };
  await shot('start');
  await page.locator('#whats-new').click();
  await expect(page.getByText('Je tiefer, desto älter.')).toBeVisible();
  /* The deeper, the darker */
  const layers = await page
    .locator('.step')
    .evaluateAll((steps) => steps.map((x) => parseInt(x.style.getPropertyValue('--depth'))));
  expect(layers.length).toBeGreaterThan(1);
  expect(layers).toEqual([...new Set(layers)].sort((a, b) => a - b));
  await shot('whats-new');
  await page.keyboard.press('Escape');

  await page.getByLabel('Dein Name').fill('Alma');
  await choose('Neue Runde eröffnen').click();
  /* The gardens are cut open, so they are higher */
  await expect(page.locator('.people .garden').first()).toHaveAttribute('viewBox', '0 0 170 142');
  await page.getByRole('button', { name: 'Gestalten' }).click();
  await expect(choose('Fertig')).toBeInViewport({ ratio: 1 });
  if (isMobile) await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
  await choose('Fertig').click();
  await shot('lobby');
  await choose('Spiel beginnen').click();
  await shot('role');
  await choose('Verstanden').click();
  await expect(page.locator('.colony li')).toHaveCount(8, { timeout: 40_000 });
  await shot('night');
  /* It stays dark by day, only the sky is another one */
  const colours = () =>
    page.evaluate(() =>
      [document.body, document.querySelector('.bar')!].map(
        (x) => getComputedStyle(x).backgroundColor,
      ),
    );
  const [soil, sky] = await colours();
  await page.locator('button.plot:enabled').last().click();
  await choose('Fertig').click();
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'claims', { timeout: 60_000 });
  const [soilByDay, skyByDay] = await colours();
  expect(soilByDay).toBe(soil);
  expect(skyByDay).not.toBe(sky);
  await shot('day');
});

test('a skin that does not exist becomes the moonlight', async ({ page }) => {
  watchErrors(page);
  await page.addInitScript((key) => localStorage.setItem(key, '"gone"'), `${KEY}skin`);
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'moonlight');
});

test('opening "How to play" leaves the fields as they are', async ({ page }) => {
  watchErrors(page);
  await page.goto('./');
  const heights = () =>
    page
      .locator('#name, #create, #code, #join')
      .evaluateAll((fields) => fields.map((x) => x.getBoundingClientRect().height));
  const howTo = page.locator('#start summary').first();
  for (const name of ['Mondnacht', 'Schwarzes Brett', 'Untergrund']) {
    await page.getByRole('button', { name, exact: true }).click();
    const before = await heights();
    await howTo.click();
    await expect(page.locator('#rules')).toBeVisible();
    expect(await heights(), name).toEqual(before);
    await howTo.click();
  }
});
