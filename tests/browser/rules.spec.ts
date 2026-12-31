/* "How to play" is at hand everywhere, and stays open when the round is drawn anew. */
import { expect, test } from '@playwright/test';
import { confirmReady, expectToFit, watchErrors } from './helpers.ts';

test('the rules are at hand during the round', async ({
  browser,
  contextOptions,
  baseURL,
}, info) => {
  const open = async () => {
    const page = await (
      await browser.newContext({ ...contextOptions, baseURL: baseURL! })
    ).newPage();
    watchErrors(page);
    return page;
  };
  const host = await open();
  await host.goto('/');
  await host.getByText('So wird gespielt').click();
  await expect(host.locator('#rules > .rules li')).toHaveCount(4);
  await host.getByText('Alle Rollen').click();
  await expect(host.locator('#rules .more[open] li')).toHaveCount(6);
  await expectToFit(host);
  await host.screenshot({ path: info.outputPath('start.png'), fullPage: true });
  await host.getByLabel('Dein Name').fill('Alma');
  await host.getByRole('button', { name: 'Neue Runde' }).click();
  const code = (await host.locator('.big-code').textContent())!;

  /* Open for whoever was invited, folded up for the host */
  const guest = await open();
  await guest.goto(`/#${code}`);
  await guest.getByLabel('Dein Name').fill('Bo');
  await guest.getByRole('button', { name: 'Mitspielen' }).click();
  const rules = guest.locator('#game [data-keep=rules]');
  await expect(rules).toHaveAttribute('open');
  await expect(host.locator('#game [data-keep=rules]')).not.toHaveAttribute('open');

  /* Every change draws the lobby anew */
  await guest.locator('#game').getByText('Wer lügt?').click();
  await host.getByRole('group', { name: 'Plätze' }).getByText('5').click();
  await expect(guest.locator('.lobby')).toContainText('2/5');
  await expect(guest.locator('#game .more[open]')).toHaveCount(1);
  await expectToFit(guest);
  await guest.screenshot({ path: info.outputPath('lobby.png'), fullPage: true });
  await host.locator('.options button', { hasText: 'Imkerin' }).click();
  await confirmReady([guest]);
  await host.getByRole('button', { name: 'Spiel beginnen' }).click();

  await expect(guest.locator('.goal').first()).toContainText(/Maulwürfe gewinnen|Kolonie gewinnt/);
  await guest.screenshot({ path: info.outputPath('role.png'), fullPage: true });
  for (const page of [host, guest]) await page.getByRole('button', { name: 'Verstanden' }).click();
  /* The computer players take their time */
  await expect(guest.locator('body')).toHaveAttribute('data-phase', 'night', { timeout: 40_000 });
  await expect(rules).not.toHaveAttribute('open');
  await guest.locator('#game').getByText('So wird gespielt').click();
  await guest.getByRole('button', { name: 'Heute nirgendwohin' }).click();
  await expect(guest.locator('.actions [aria-pressed=true]')).toHaveCount(1);
  await expect(rules).toHaveAttribute('open');

  await host.getByRole('button', { name: 'Heute nirgendwohin' }).click();
  for (const page of [host, guest]) await page.locator('button.go[data-do=ready]').click();
  for (const page of [host, guest])
    await page.getByRole('button', { name: 'Nichts sagen' }).click();
  await expect(guest.locator('.statements + .hint')).toContainText(
    'Diese Rollen werden nie bemerkt: Nachbarin am Fenster und Imkerin.',
    { timeout: 40_000 },
  );
  await expectToFit(guest);
  await guest.screenshot({ path: info.outputPath('meeting.png'), fullPage: true });
});
