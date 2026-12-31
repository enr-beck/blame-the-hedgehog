/* The choice of roles in the lobby, and a night with the thief and the beekeeper. */
import { expect, type Page, test } from '@playwright/test';
import { confirmReady, expectToFit } from './helpers.ts';

test('the thief steals a gnome and the bees count', async ({
  browser,
  contextOptions,
  baseURL,
}, info) => {
  const pages: Page[] = [];
  let code = '';
  for (let i = 0; i < 5; i++) {
    const context = await browser.newContext({ ...contextOptions, baseURL: baseURL! });
    const page = await context.newPage();
    pages.push(page);
    await page.goto(code ? `/#${code}` : '/');
    await page.getByLabel('Dein Name').fill(`P${i}`);
    await page.getByRole('button', { name: code ? 'Mitspielen' : 'Neue Runde' }).click();
    code = (await page.locator('.big-code').textContent())!;
  }
  const [host, second] = pages as [Page, Page, Page, Page, Page];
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
  await host.getByRole('group', { name: 'Plätze' }).getByText('5').click();
  /* Exactly as many as there is room for, so all of them are there */
  await option('Imkerin').click();
  await expect(host.locator('.too-many')).toHaveText(
    '4 Rollen gewählt, aber bei 5 Leuten spielen nur 3 davon mit. Das Los entscheidet. Die Nachbarin ist sicher dabei.',
  );
  await expect(second.locator('.too-many')).toBeVisible();
  await expect(second.locator('.difficulty')).toContainText('Für die Kolonie zu fünft:');
  await expectToFit(host);
  await host.screenshot({ path: info.outputPath('too-many.png'), fullPage: true });
  await option('Platzwart').click();
  await expect(host.locator('.too-many')).toHaveCount(0);
  await expect(option('Dieb')).toHaveAttribute('aria-pressed', 'true');
  await expectToFit(host);
  await host.screenshot({ path: info.outputPath('lobby.png'), fullPage: true });
  await confirmReady(pages.slice(1));
  await host.getByRole('button', { name: 'Spiel beginnen' }).click();

  const roles: (string | null)[] = [];
  for (const page of pages) roles.push(await page.locator('.role h2').textContent());
  const thief = pages[roles.indexOf('Gartenzwerg-Dieb')]!;
  const beekeeper = pages[roles.indexOf('Imkerin')]!;
  const victim = pages.findIndex((page) => page !== thief);
  await beekeeper.screenshot({ path: info.outputPath('beekeeper.png'), fullPage: true });
  await thief.screenshot({ path: info.outputPath('role.png'), fullPage: true });
  for (const page of pages) await page.getByRole('button', { name: 'Verstanden' }).click();

  await expect(thief.locator('button.plot:enabled')).toHaveCount(4);
  await beekeeper.locator('button.plot', { hasText: `P${victim}` }).click();
  await thief.locator('button.plot', { hasText: `P${victim}` }).click();
  await thief.screenshot({ path: info.outputPath('night.png'), fullPage: true });
  for (const page of pages) {
    if (page !== thief && page !== beekeeper)
      await page.getByRole('button', { name: 'Heute nirgendwohin' }).click();
    await page.locator('button.go[data-do=ready]').click();
  }

  const news = `Ein Gartenzwerg fehlt. Parzelle: P${victim}.`;
  for (const page of pages) await expect(page.locator('.news h2')).toContainText(news);
  for (const page of pages)
    await expect(page.locator('.bees').first()).toHaveText(
      `So viele Leute kamen zu den Bienen. P${victim}: 1`,
    );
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
  await expect(host.locator('.counted').first()).toHaveText('Bienen: 1');
  await expectToFit(host);
  await host.screenshot({ path: info.outputPath('meeting.png'), fullPage: true });
});
