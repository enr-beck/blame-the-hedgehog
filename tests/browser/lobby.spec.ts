/* The lobby: on a wide screen everything is visible at once, and new players do not move the buttons. */
import { expect, test } from '@playwright/test';
import { expectToFit, watchErrors } from './helpers.ts';

test('a full lobby', async ({ page, isMobile }, info) => {
  if (!isMobile) await page.setViewportSize({ width: 1366, height: 650 });
  watchErrors(page);
  await page.goto('./');
  await expectToFit(page);
  await page.getByLabel('Dein Name').fill('Alma');
  await page.getByRole('button', { name: 'Neue Runde' }).click();

  const add = page.getByRole('button', { name: 'Computerspieler dazu' });
  const before = await add.boundingBox();
  for (let i = 2; i <= 8; i++) {
    await add.click();
    await expect(page.locator('.people li')).toHaveCount(i);
  }
  await expect(add).toBeDisabled();
  expect(await add.boundingBox()).toEqual(before);
  await expectToFit(page);

  const begin = page.getByRole('button', { name: 'Spiel beginnen' });
  if (isMobile) await expect(begin).not.toBeInViewport();
  else
    for (const element of [begin, page.locator('.people li').last(), page.locator('.difficulty')])
      await expect(element).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath('lobby.png'), fullPage: true });
});
