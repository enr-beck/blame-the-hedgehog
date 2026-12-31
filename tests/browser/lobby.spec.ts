/* The lobby: on a wide screen everything is visible at once, and computer players take the free places. */
import { expect, type Page, test } from '@playwright/test';
import { confirmReady, expectToFit, watchErrors } from './helpers.ts';

test('a full lobby', async ({ browser, contextOptions, baseURL, isMobile }, info) => {
  const pages: Page[] = [];
  let code = '';
  const enter = async (name: string) => {
    const context = await browser.newContext({ ...contextOptions, baseURL: baseURL! });
    const page = await context.newPage();
    if (!isMobile) await page.setViewportSize({ width: 1366, height: 650 });
    watchErrors(page);
    await page.goto(code ? `./#${code}` : './');
    await expectToFit(page);
    await page.getByLabel('Dein Name').fill(name);
    await page.getByRole('button', { name: code ? 'Mitspielen' : 'Neue Runde' }).click();
    pages.push(page);
    return page;
  };
  const host = await enter('Alma');
  code = (await host.locator('.big-code').textContent())!;
  const size = (n: number) => host.getByRole('group', { name: 'Plätze' }).getByText(String(n));
  await expect(size(8)).toHaveAttribute('aria-pressed', 'true');
  await size(7).click();
  await expect(host.locator('.lobby')).toContainText('1/7');
  await expect(host.locator('.lobby')).toContainText('Noch 6 Plätze frei.');
  const before = await size(8).boundingBox();
  for (let i = 2; i <= 7; i++) await enter(`Maximiliane-${i}`);
  await expect(host.locator('.people li')).toHaveCount(7);
  await expect(host.locator('.lobby')).not.toContainText('frei.');
  expect(await size(8).boundingBox()).toEqual(before);
  await expect(size(6)).toBeDisabled();
  await expect(pages[1]!.getByRole('group', { name: 'Plätze' })).toHaveCount(0);

  const late = await enter('Zu spät');
  await expect(late.getByRole('alert')).toHaveText('Diese Runde ist schon voll.');
  await size(8).click();
  await expect(host.locator('.lobby')).toContainText('7/8');
  await expectToFit(host);
  const begin = host.getByRole('button', { name: 'Spiel beginnen' });
  if (!isMobile)
    for (const element of [begin, host.locator('.people li').last(), host.locator('.difficulty')])
      await expect(element).toBeInViewport({ ratio: 1 });
  await host.screenshot({ path: info.outputPath('lobby.png'), fullPage: true });

  /* The game only starts once everyone has confirmed, and it can be taken back */
  const guests = pages.slice(1, 7);
  const last = guests.at(-1)!;
  await expect(begin).toBeDisabled();
  await expect(host.locator('.waiting')).toHaveText('Warten auf 6 Leute');
  await confirmReady(guests);
  await expect(host.locator('.people .ready')).toHaveCount(6);
  await expect(begin).toBeEnabled();
  await last.getByRole('button', { name: 'Ich bin bereit' }).click();
  await expect(begin).toBeDisabled();
  await expect(host.locator('.waiting')).toContainText('Maximiliane-7');
  await expect(guests[0]!.locator('.waiting')).toContainText('Maximiliane-7');
  await expectToFit(host);
  await host.screenshot({ path: info.outputPath('waiting.png'), fullPage: true });
  await expectToFit(last);
  await last.screenshot({ path: info.outputPath('guest.png'), fullPage: true });
  await confirmReady([last]);
  await expect(guests[0]!.locator('.waiting')).toHaveText('Alma beginnt das Spiel.');
  await guests[0]!.screenshot({ path: info.outputPath('guest-ready.png'), fullPage: true });

  await begin.click();
  for (const page of pages.slice(0, 7))
    await page.getByRole('button', { name: 'Verstanden' }).click();
  await expect(host.locator('.colony li')).toHaveCount(8, { timeout: 40_000 });
  await expect(host.locator('.colony li', { hasText: 'Computer' })).toHaveCount(1);
});
