/* The own garden: designing it in the lobby, colours that are taken, and keeping it for the next round. */
import { expect, type Page, test } from '@playwright/test';
import { confirmReady, expectToFit, KEY, watchErrors } from './helpers.ts';

const YELLOW = { colour: 'yellow', house: 'wagon', fence: 'hedge', bed: 'pumpkins', extra: 'tree' };

test('design a garden', async ({ browser, contextOptions, baseURL, isMobile }, info) => {
  let code = '';
  const enter = async (name: string) => {
    const context = await browser.newContext({ ...contextOptions, baseURL: baseURL! });
    await context.addInitScript(
      ([key, garden]) => {
        if (!localStorage.getItem(key!)) localStorage.setItem(key!, garden!);
      },
      [`${KEY}garden`, JSON.stringify(YELLOW)],
    );
    const page = await context.newPage();
    if (!isMobile) await page.setViewportSize({ width: 1366, height: 768 });
    watchErrors(page);
    await page.goto(code ? `./#${code}` : './');
    await page.getByLabel('Dein Name').fill(name);
    await page.getByRole('button', { name: code ? 'Mitspielen' : 'Neue Runde' }).click();
    return page;
  };
  const kept = (page: Page) =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key)!) as unknown, `${KEY}garden`);
  const host = await enter('Alma');
  code = (await host.locator('.big-code').textContent())!;
  const guest = await enter('Bert');
  const open = guest.getByRole('button', { name: 'Gestalten' });
  const designer = guest.getByRole('region', { name: 'Dein Garten' });
  const choose = (name: string) => designer.getByRole('button', { name, exact: true });

  await open.click();
  await expect(choose('Haus')).toBeFocused();
  await expect(choose('Bauwagen')).toHaveAttribute('aria-pressed', 'true');
  await expectToFit(guest);
  await expect(choose('Fertig')).toBeInViewport({ ratio: 1 });

  /* Both wished for yellow, and Alma was faster. The wish stays for the next round. */
  await choose('Farbe').click();
  await expect(designer.getByRole('button', { name: 'Gelb: Alma' })).toBeDisabled();
  await expect(choose('Rot')).toHaveAttribute('aria-pressed', 'true');
  await guest.screenshot({ path: info.outputPath('colours.png') });
  const done = await choose('Fertig').boundingBox();
  await choose('Haus').click();
  await choose('Spitzhütte').click();
  await expect(choose('Spitzhütte')).toHaveAttribute('aria-pressed', 'true');
  expect(await choose('Fertig').boundingBox()).toEqual(done);
  expect(await kept(guest)).toEqual({ ...YELLOW, house: 'aFrame' });
  await choose('Farbe').click();
  await choose('Lila').click();
  await expect(choose('Lila')).toHaveAttribute('aria-pressed', 'true');
  await choose('Extra').click();
  await choose('Wäscheleine').click();
  await expect(choose('Wäscheleine')).toHaveAttribute('aria-pressed', 'true');
  await guest.screenshot({ path: info.outputPath('extras.png') });
  const wish = { ...YELLOW, colour: 'purple', house: 'aFrame', extra: 'washing' };
  expect(await kept(guest)).toEqual(wish);

  /* Alma sees it at once */
  const drawing = (page: Page, name: string) =>
    page.locator('.people li', { hasText: name }).locator('.garden').innerHTML();
  await expect.poll(() => drawing(host, 'Bert')).toBe(await drawing(guest, 'Bert'));

  await guest.keyboard.press('Escape');
  await expect(designer).toHaveCount(0);
  await expect(open).toBeFocused();
  await open.click();
  await choose('Würfeln').click();
  await expect.poll(() => kept(guest)).not.toEqual(wish);
  await guest.reload();
  await expect(open).toBeVisible();
  await guest.screenshot({ path: info.outputPath('lobby.png') });

  /* Eight gardens in the round, the free places with computer players */
  await confirmReady([guest]);
  await host.getByRole('button', { name: 'Spiel beginnen' }).click();
  for (const page of [host, guest]) await page.getByRole('button', { name: 'Verstanden' }).click();
  await expect(host.locator('.colony .garden')).toHaveCount(8, { timeout: 40_000 });
  await host.screenshot({ path: info.outputPath('night.png'), fullPage: true });
});
