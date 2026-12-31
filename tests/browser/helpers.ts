import { expect, type Page } from '@playwright/test';

export const KEY = 'blame-the-hedgehog.';

/* Fails the test on any error in the page */
export function watchErrors(page: Page) {
  page.on('pageerror', (e) => {
    throw e;
  });
}

/* Everyone except the host has to confirm before the game can start */
export async function confirmReady(guests: Page[]) {
  for (const page of guests) {
    const button = page.getByRole('button', { name: 'Ich bin bereit' });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  }
}

/* Nothing may stick out at the side, on the phone texts stop fitting first */
export async function expectToFit(page: Page) {
  const [content, screen] = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return [scrollWidth, clientWidth] as const;
  });
  expect(content).toBeLessThanOrEqual(screen);
}
