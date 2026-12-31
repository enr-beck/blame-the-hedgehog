/* The choice of roles in the lobby, and a night with the thief. */
import { expect, type Page, test } from '@playwright/test';
import { expectToFit } from './helpers.ts';

test('the thief steals a gnome', async ({ browser, contextOptions, baseURL }, info) => {
  const pages: Page[] = [];
  let code = '';
  for (let i = 0; i < 4; i++) {
    const context = await browser.newContext({ ...contextOptions, baseURL: baseURL! });
    const page = await context.newPage();
    pages.push(page);
    await page.goto(code ? `/#${code}` : '/');
    await page.getByLabel('Dein Name').fill(`P${i}`);
    await page.getByRole('button', { name: code ? 'Mitspielen' : 'Neue Runde' }).click();
    code = (await page.locator('.big-code').textContent())!;
  }
  const [host, second] = pages as [Page, Page, Page, Page];
  const option = (name: string) => host.locator('.options button', { hasText: name });

  /* Only the host chooses. Without the neighbour there is no thief. */
  await expect(second.locator('.options button')).toHaveCount(0);
  await option('Dieb').click();
  await expect(second.locator('.options li')).toHaveCount(3);
  await option('Nachbarin am Fenster').click();
  await expect(option('Dieb')).toBeDisabled();
  await expect(second.locator('.options li')).toHaveCount(1);
  await option('Nachbarin am Fenster').click();
  await option('Dieb').click();
  await expect(option('Dieb')).toHaveAttribute('aria-pressed', 'true');
  await expectToFit(host);
  await host.screenshot({ path: info.outputPath('lobby.png'), fullPage: true });
  await host.getByRole('button', { name: 'Spiel beginnen' }).click();

  const roles: (string | null)[] = [];
  for (const page of pages) roles.push(await page.locator('.role h2').textContent());
  const thief = pages[roles.indexOf('Gartenzwerg-Dieb')]!;
  const victim = pages.findIndex((page) => page !== thief);
  await thief.screenshot({ path: info.outputPath('role.png'), fullPage: true });
  for (const page of pages) await page.getByRole('button', { name: 'Verstanden' }).click();

  await expect(thief.locator('button.plot:enabled')).toHaveCount(3);
  await thief.locator('button.plot', { hasText: `P${victim}` }).click();
  await thief.screenshot({ path: info.outputPath('night.png'), fullPage: true });
  for (const page of pages) {
    if (page !== thief) await page.getByRole('button', { name: 'Heute nirgendwohin' }).click();
    await page.locator('button.go[data-do=ready]').click();
  }

  const news = `Ein Gartenzwerg fehlt. Parzelle: P${victim}.`;
  for (const page of pages) await expect(page.locator('.news h2')).toContainText(news);
  await expect(thief.locator('.news .private')).toContainText('Du hast den Gartenzwerg geklaut');
  await expect(thief.getByRole('button', { name: 'Genau so aussagen' })).toHaveCount(0);
  await thief.getByRole('button', { name: 'einen Zwerg geklaut' }).click();
  await thief.getByRole('group', { name: 'Wo?' }).getByText(`P${victim}`).click();
  await expectToFit(thief);
  await thief.screenshot({ path: info.outputPath('claims.png'), fullPage: true });
  await thief.getByRole('button', { name: 'So aussagen', exact: true }).click();
  for (const page of pages)
    if (page !== thief) await page.getByRole('button', { name: 'Nichts sagen' }).click();
  await expect(host.locator('.statements').first()).toContainText(
    'will nur einen Zwerg geklaut haben',
  );
  await expectToFit(host);
  await host.screenshot({ path: info.outputPath('meeting.png'), fullPage: true });
});
