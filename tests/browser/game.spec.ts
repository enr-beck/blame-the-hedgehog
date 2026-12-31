/* Four people in four browsers and one bot play a whole game. */
import { expect, type Page, test } from '@playwright/test';
import { confirmReady } from './helpers.ts';

test('a whole game', async ({ browser, contextOptions, baseURL }, info) => {
  const errors: string[] = [];
  const pages: Page[] = [];
  for (let i = 0; i < 4; i++) {
    const context = await browser.newContext({ ...contextOptions, baseURL: baseURL! });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    pages.push(page);
  }
  const [host, second] = pages as [Page, Page, Page, Page];
  const shot = async (page: Page, name: string) => {
    /* Nothing may stick out at the side */
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(width, name).toBe(0);
    await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });
  };

  await host.goto('./');
  await shot(host, '1-start');
  await expect(host.getByRole('link', { name: 'Impressum' })).toHaveAttribute(
    'href',
    /softcapgames/,
  );
  await host.getByRole('button', { name: 'Neue Runde' }).click();
  await expect(host.getByRole('alert')).toHaveText('Gib zuerst deinen Namen ein.');
  await host.getByLabel('Dein Name').fill('Alma <b>');
  await host.getByRole('button', { name: 'Neue Runde' }).click();
  const code = (await host.locator('.big-code').textContent())!;
  for (const [i, name] of ['Bo', 'Cem', 'Dörte'].entries()) {
    const page = pages[i + 1]!;
    await page.goto(`./#${code}`);
    await page.getByLabel('Dein Name').fill(name);
    await page.getByRole('button', { name: 'Mitspielen' }).click();
    await expect(page.locator('.people li')).toHaveCount(i + 2);
  }
  await host.getByRole('group', { name: 'Plätze' }).getByText('5').click();
  await expect(host.locator('.lobby')).toContainText('Noch 1 Platz frei.');
  await shot(host, '2-lobby');
  await confirmReady(pages.slice(1));
  await host.getByRole('button', { name: 'Spiel beginnen' }).click();

  await expect(second.getByRole('heading', { name: 'Deine Rolle' })).toBeVisible();
  const role = await second.locator('.role h2').textContent();
  await shot(second, '3-role');
  await second.reload();
  await expect(second.locator('.role h2')).toHaveText(role!);
  for (const page of pages) await page.getByRole('button', { name: 'Verstanden' }).click();

  const phase = () => host.locator('body').getAttribute('data-phase');
  const seen = new Set<string>();
  for (let step = 0; step < 60 && (await phase()) !== 'over'; step++) {
    const current = (await phase())!;
    const heading = await host.locator('h1').first().textContent();
    for (const [i, page] of pages.entries()) {
      await expect(page.locator('body')).toHaveAttribute('data-phase', current);
      if (current === 'night' || current === 'meeting') {
        const plots = page.locator('button.plot:enabled');
        const count = await plots.count();
        if (count) await plots.nth((step + i) % count).click();
        else if (await page.locator('.actions').count())
          await page.locator('.actions button').first().click();
        if (count) await expect(page.locator('.plot[aria-pressed=true]')).toHaveCount(1);
      }
      if (current === 'claims' && (await page.locator('.news + .sheet').count())) {
        /* Every second time a lie, moles always */
        const truth = page.getByRole('button', { name: 'Genau so aussagen' });
        if ((step + i) % 2 && (await truth.count())) {
          if (i === 0) await shot(page, '4-claims-truth');
          await truth.click();
        } else {
          const other = page.getByRole('button', { name: 'Etwas anderes sagen' });
          if (await other.count()) await other.click();
          await page.getByRole('button', { name: 'gegossen', exact: true }).click();
          await page.getByRole('group', { name: 'Wo?' }).getByText('Cem').click();
          await page.getByRole('button', { name: 'Niemand', exact: true }).click();
          if (i < 2) await shot(page, '4-claims-lie');
          await page.getByRole('button', { name: 'So aussagen', exact: true }).click();
        }
      }
      if (i === 0 && !seen.has(current)) {
        seen.add(current);
        await shot(page, `4-${current}`);
      }
      const done = page.locator('button.go[data-do=ready]');
      if (await done.count()) await done.click();
    }
    await expect
      .poll(async () => `${await phase()} ${await host.locator('h1').first().textContent()}`, {
        timeout: 40_000,
      })
      .not.toBe(`${current} ${heading}`);
  }
  await expect(host.getByRole('heading', { name: 'Wer war wer?' })).toBeVisible();
  await shot(host, '5-over');
  expect([...seen].sort()).toEqual(
    expect.arrayContaining(['claims', 'meeting', 'night', 'verdict']),
  );

  await host.getByRole('button', { name: 'Noch eine Runde' }).click();
  await expect(second.locator('.big-code')).toHaveText(code);
  expect(errors).toEqual([]);
});
