/* What helps a real round: a signal when it goes on, and a stand-in for whoever is gone. */
import { expect, type Page, test } from '@playwright/test';
import { confirmReady, expectToFit, watchErrors } from './helpers.ts';

const signals = (page: Page) =>
  page.evaluate(() => (window as unknown as { signals: string[] }).signals);

test('signals and stand-ins', async ({ page, browser, contextOptions, baseURL }, info) => {
  watchErrors(page);
  await page.addInitScript(() => {
    const list: string[] = [];
    Object.assign(window, { signals: list });
    navigator.vibrate = () => !!list.push('vibration');
    const start: (this: OscillatorNode, when?: number) => void = Reflect.get(
      OscillatorNode.prototype,
      'start',
    );
    OscillatorNode.prototype.start = function (when) {
      list.push('tone');
      start.call(this, when);
    };
  });
  await page.goto('./');
  await page.getByLabel('Dein Name').fill('Alma');
  await page.getByRole('button', { name: 'Neue Runde' }).click();
  const code = (await page.locator('.big-code').textContent())!;

  /* The choice survives a reload, and switching it on gives an example */
  await page.getByRole('button', { name: 'Ton und Vibration: an' }).click();
  await page.reload();
  expect(await signals(page)).toEqual([]);
  await page.getByRole('button', { name: 'Ton und Vibration: aus' }).click();
  await expect(page.getByRole('button', { name: 'Ton und Vibration: an' })).toBeVisible();
  expect(await signals(page)).toContain('vibration');

  const context = await browser.newContext({ ...contextOptions, baseURL: baseURL! });
  const other = await context.newPage();
  await other.goto(`./#${code}`);
  await other.getByLabel('Dein Name').fill('Maximiliane-Lu');
  await other.getByRole('button', { name: 'Mitspielen' }).click();
  await expect(page.locator('.people li')).toHaveCount(2);
  await page.getByRole('group', { name: 'Plätze' }).getByText('4').click();
  await expect(page.locator('.lobby')).toContainText('2/4');
  const before = (await signals(page)).length;
  await confirmReady([other]);
  await page.getByRole('button', { name: 'Spiel beginnen' }).click();
  await expect(page.getByRole('heading', { name: 'Deine Rolle' })).toBeVisible();
  const added = (await signals(page)).slice(before);
  expect(added.filter((x) => x === 'vibration')).toHaveLength(1);
  expect(added).toContain('tone');

  await other.getByRole('button', { name: 'Verstanden' }).click();
  await context.close();
  await page.getByRole('button', { name: 'Verstanden' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'night');
  await expect(page.locator('.colony li', { hasText: 'Computer vertritt' })).toContainText(
    'Maximiliane-Lu',
    { timeout: 30_000 },
  );
  await expectToFit(page);
  await page.screenshot({ path: info.outputPath('stand-in.png'), fullPage: true });
});
