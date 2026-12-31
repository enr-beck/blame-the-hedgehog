/* Browser tests: npm run test:browser builds the game and checks exactly this build. */
import { defineConfig, devices } from '@playwright/test';

/* Not the one of "npm run dev", which may be running */
const ROOM_PORT = '18481';

export default defineConfig({
  testDir: 'tests/browser',
  /* A whole round takes about a minute */
  timeout: 240_000,
  fullyParallel: true,
  /* On GitHub one per core, instead of only half of them. */
  workers: process.env.CI ? '100%' : undefined,
  forbidOnly: !!process.env.CI,
  /* On GitHub, the results are also on the page of the run. */
  reporter: process.env.CI ? [['list'], ['./tests/browser/summary.ts']] : 'list',
  use: {
    baseURL: 'http://localhost:4173/',
    locale: 'de-DE',
    screenshot: 'only-on-failure',
    /* Nobody waits for animations. */
    contextOptions: { reducedMotion: 'reduce' },
    /* Where the installed Chromium does not match this Playwright version. */
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: [
    {
      command: 'npm run preview -- --port 4173 --strictPort',
      url: 'http://localhost:4173/',
      env: { ROOM_PORT },
      reuseExistingServer: !process.env.CI,
    },
    /* The game server from the same build */
    {
      command: 'node dist-server/rooms.mjs',
      url: `http://127.0.0.1:${ROOM_PORT}/room`,
      env: { ROOM_PORT },
      reuseExistingServer: !process.env.CI,
    },
  ],
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } } },
  ],
});
