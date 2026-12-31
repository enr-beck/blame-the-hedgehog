/* Puts the page about the game for softcapgames.com into the build: npm run website, after npm run build.
   The website fetches dist/website/page.json and the pictures from the published game. "Pages of the games" in
   the README of softcapgames-website says what has to be in there. */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, type Locator, type Page } from '@playwright/test';
import { preview } from 'vite';
import { highlights, parseChangelog } from '../src/changelog.ts';
import type { Garden } from '../src/garden.ts';
import { type LanguageId, LANGUAGES } from '../src/lang/index.ts';
import type { Claim, Day, PlayerView, Role, ServerMessage, View } from '../src/messages.ts';
import { WEBSITE } from './website-texts.ts';

const root = path.join(import.meta.dirname, '..');
const folder = path.join(root, 'dist/website');
const ROLES: Role[] = ['mole', 'neighbour', 'warden', 'gardener', 'thief', 'beekeeper'];

/* ---------- An invented round, so that the pictures are the same every time ---------- */

const NAMES = ['Alma', 'Hannelore', 'Günther', 'Uschi', 'Detlef', 'Renate'];
const GARDENS: Garden[] = [
  { colour: 'yellow', house: 'wagon', fence: 'hedge', bed: 'pumpkins', extra: 'tree' },
  { colour: 'pink', house: 'cabin', fence: 'pickets', bed: 'tulips', extra: 'washing' },
  { colour: 'red', house: 'cabin', fence: 'lattice', bed: 'carrots', extra: 'none' },
  { colour: 'blue', house: 'leanTo', fence: 'lattice', bed: 'sunflowers', extra: 'parasol' },
  { colour: 'purple', house: 'aFrame', fence: 'wall', bed: 'cabbages', extra: 'scarecrow' },
  { colour: 'green', house: 'wagon', fence: 'pickets', bed: 'tomatoes', extra: 'pinwheel' },
];
const RUINED = 2;
const player = (id: number, more: Partial<PlayerView> = {}): PlayerView => ({
  id,
  name: NAMES[id]!,
  garden: GARDENS[id]!,
  bot: false,
  online: true,
  standIn: false,
  ready: id > 1,
  plot: 'fine',
  warned: false,
  banned: false,
  dismissed: false,
  role: null,
  ...more,
});
const round = (phase: View['phase'], role: Role, more: Partial<View> = {}): View => ({
  code: 'BEET',
  phase,
  me: 0,
  host: 0,
  minutes: 4,
  size: NAMES.length,
  players: NAMES.map((_, id) => player(id, id ? {} : { role })),
  night: 1,
  left: 45_000,
  ruined: 0,
  limit: 3,
  moles: 1,
  roles: ['neighbour', 'warden'],
  places: 3,
  loot: 2,
  thiefWon: null,
  blocked: null,
  days: [],
  winner: null,
  ...more,
});
const claims: { player: number; claim: Claim | null }[] = [
  { player: 0, claim: { type: 'watered', plot: 3, heard: false } },
  { player: 1, claim: null },
  { player: 2, claim: { type: 'watched', plot: 2, who: 4 } },
  { player: 3, claim: { type: 'watered', plot: 2, heard: true } },
  { player: 4, claim: { type: 'watered', plot: 1, heard: false } },
  { player: 5, claim: { type: 'watered', plot: 3, heard: true } },
];
const morning = (phase: 'claims' | 'meeting', left: number) => {
  const day: Day = {
    news: { type: 'dug', plot: RUINED },
    gnome: null,
    bees: [],
    report: { type: 'watched', plot: RUINED, who: 3 },
    claims: phase === 'meeting' ? claims : null,
    liars: null,
    banned: null,
    verdict: null,
    moves: null,
    hedgehog: null,
  };
  const players = NAMES.map((_, id) =>
    player(id, {
      ...(id === 0 && { role: 'mole' as const }),
      ...(id === RUINED && { plot: 'ruined' as const }),
    }),
  );
  return round(phase, 'mole', { players, ruined: 1, left, days: [day] });
};

/* ---------- Pictures ---------- */

const server = await preview({
  configFile: path.join(root, 'vite.config.ts'),
  preview: { port: 4176, strictPort: true },
});
const address = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const converter = await browser.newPage();

/* The browser only takes pictures as PNG, but it can turn them into WebP */
async function save(file: string, of: Page | Locator) {
  const png = (await of.screenshot()).toString('base64');
  const { data, width, height } = await converter.evaluate(async (source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext('2d')!.drawImage(image, 0, 0);
    return {
      data: canvas.toDataURL('image/webp', 0.88),
      width: image.width,
      height: image.height,
    };
  }, png);
  if (!data.startsWith('data:image/webp')) throw new Error('This browser cannot write WebP');
  await writeFile(path.join(folder, file), Buffer.from(data.split(',')[1]!, 'base64'));
  return { file, width, height };
}

async function open(language: LanguageId, width: number, height: number, scale: number) {
  const context = await browser.newContext({
    locale: language,
    viewport: { width, height },
    deviceScaleFactor: scale,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  return page;
}
/* Shows one moment of a round, without a game server */
async function openRound(language: LanguageId, view: View) {
  const page = await open(language, 390, 780, 2);
  await page.routeWebSocket(/\/room$/, (socket) => {
    const message: ServerMessage = { type: 'view', view };
    socket.onMessage(() => socket.send(JSON.stringify(message)));
  });
  await page.goto(address);
  await page.locator('#name').fill(NAMES[0]!);
  await page.locator('#create').click();
  await page.locator(`body[data-phase=${view.phase}]`).waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function about(language: LanguageId, changelogs: Record<LanguageId, string>) {
  const texts = WEBSITE[language];
  const { roles, roleTexts } = LANGUAGES[language];

  const start = await open(language, 1000, 625, 1.6);
  await start.goto(address);
  await start.evaluate(() => document.fonts.ready);
  const picture = { ...(await save(`main-${language}.webp`, start)), alt: texts.main };

  const night = await openRound(language, round('night', 'mole', { pick: RUINED }));
  const statement = await openRound(language, morning('claims', 60_000));
  await statement.locator('[data-do=draftType]').first().click();
  const meeting = await openRound(language, morning('meeting', 240_000));
  const screens = [];
  for (const [name, page] of Object.entries({ night, claims: statement, meeting }))
    screens.push({
      ...(await save(`${name}-${language}.webp`, page)),
      ...texts[name as 'night' | 'claims' | 'meeting'],
    });

  const pictures = [];
  for (const role of ROLES) {
    const page = await openRound(language, round('roles', role));
    pictures.push({
      ...(await save(`role-${role}-${language}.webp`, page.locator('.role-art'))),
      alt: roles[role],
      caption: `${roles[role]}: ${roleTexts[role]}`,
    });
  }
  return {
    text: texts.text,
    facts: texts.facts,
    features: texts.features,
    picture,
    screens,
    gallery: { ...texts.roles, pictures },
    highlights: highlights(changelogs.en, changelogs[language]),
  };
}

await rm(folder, { recursive: true, force: true });
await mkdir(folder, { recursive: true });
try {
  const changelogs = {
    en: await readFile(path.join(root, 'CHANGELOG.md'), 'utf8'),
    de: await readFile(path.join(root, 'CHANGELOG.de.md'), 'utf8'),
  };
  const [newest] = parseChangelog(changelogs.en);
  const [de, en] = await Promise.all([about('de', changelogs), about('en', changelogs)]);
  const page = { format: 1, updated: newest!.time, languages: Object.keys(LANGUAGES), de, en };
  await writeFile(path.join(folder, 'page.json'), JSON.stringify(page, null, 2));
  console.log(`The page for the website is in ${path.relative(root, folder)}`);
} finally {
  await browser.close();
  await server.close();
}
