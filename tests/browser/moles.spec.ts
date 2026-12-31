/* Seven people: the two moles always see who the other one is, and nobody else does. */
import { expect, type Page, test } from '@playwright/test';
import { confirmReady } from './helpers.ts';

test('moles recognise each other', async ({ browser, contextOptions, baseURL }, info) => {
  const pages: Page[] = [];
  let code = '';
  for (let i = 0; i < 7; i++) {
    const context = await browser.newContext({ ...contextOptions, baseURL: baseURL! });
    const page = await context.newPage();
    pages.push(page);
    await page.goto(code ? `/#${code}` : '/');
    await page.getByLabel('Dein Name').fill(`P${i}`);
    await page.getByRole('button', { name: code ? 'Mitspielen' : 'Neue Runde' }).click();
    code = (await page.locator('.big-code').textContent())!;
  }
  await pages[0]!.getByRole('group', { name: 'Plätze' }).getByText('7').click();
  await confirmReady(pages.slice(1));
  await pages[0]!.getByRole('button', { name: 'Spiel beginnen' }).click();
  const roles: (string | null)[] = [];
  for (const page of pages) roles.push(await page.locator('.role h2').textContent());
  const moles = [0, 1, 2, 3, 4, 5, 6].filter((i) => roles[i] === 'Maulwurf');
  expect(moles).toHaveLength(2);
  for (const page of pages) await page.getByRole('button', { name: 'Verstanden' }).click();

  const check = async (phase: string) => {
    for (const [i, page] of pages.entries()) {
      await expect(page.locator('body')).toHaveAttribute('data-phase', phase);
      const marked = page.locator('.colony li', { hasText: 'auch Maulwurf' });
      if (moles.includes(i)) {
        await expect(marked).toHaveCount(1);
        await expect(marked).toContainText(`P${moles.find((m) => m !== i)}`);
      } else await expect(marked).toHaveCount(0);
    }
  };
  await check('night');
  for (const page of pages) {
    await page.locator('button.plot:enabled').first().click();
    if (page === pages[moles[1]!])
      await expect(page.getByText('Ziel des anderen Maulwurfs')).toBeVisible();
    if (page === pages[moles[1]!])
      await page.screenshot({ path: info.outputPath('night.png'), fullPage: true });
    await page.locator('button.go[data-do=ready]').click();
  }
  await check('claims');
  for (const page of pages) await page.getByRole('button', { name: 'Nichts sagen' }).click();
  await check('meeting');
});
