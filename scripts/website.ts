/* Puts the page about the game for softcapgames.com into the build: npm run website, after npm run build.
   The website fetches dist/website/page.json and the pictures from the published game. "Pages of the games" in
   the README of softcapgames-website says what has to be in there. */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, type Locator, type Page } from '@playwright/test';
import { preview } from 'vite';
import { plot, startScene } from '../src/art.ts';
import { highlights, parseChangelog } from '../src/changelog.ts';
import { type Garden, PARTS } from '../src/garden.ts';
import { type LanguageId, LANGUAGES } from '../src/lang/index.ts';
import type { Claim, Day, PlayerView, Role, ServerMessage, View } from '../src/messages.ts';
import type { Skin } from '../src/skin.ts';
import { sure } from '../src/sure.ts';
import { WEBSITE } from './website-texts.ts';

const root = path.join(import.meta.dirname, '..');
const folder = path.join(root, 'dist/website');
/* Those that are always there first */
const ROLES: Role[] = ['mole', 'gardener', 'neighbour', 'warden', 'thief', 'beekeeper'];
const OPTIONAL: Role[] = ['neighbour', 'warden', 'thief', 'beekeeper'];
const SKINS: Skin[] = ['moonlight', 'noticeboard', 'underground'];
/* The meadow on the website, which goes on below the scene */
const MEADOW = '#335c4f';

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
const MORE_GARDENS: Garden[] = [
  { colour: 'brown', house: 'aFrame', fence: 'hedge', bed: 'carrots', extra: 'tree' },
  { colour: 'white', house: 'leanTo', fence: 'wall', bed: 'tulips', extra: 'pinwheel' },
];
/* One of every colour, in the order of the game */
const COLONY = [...GARDENS, ...MORE_GARDENS].sort(
  (a, b) => PARTS.colour.indexOf(a.colour) - PARTS.colour.indexOf(b.colour),
);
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
async function save(file: string, of: Page | Locator, omitBackground = false) {
  const png = (await of.screenshot({ omitBackground })).toString('base64');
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

/* Drawings from src/art.ts in the moonlight. All languages share them. */
async function drawings() {
  const page = await open('en', 1600, 420, 2);
  await page.goto(address);
  const draw = async (file: string, content: string, width: number) => {
    await page.evaluate(
      ([html, meadow, size]) => {
        document.body.dataset.phase = 'night';
        document.body.innerHTML = `<div style="width: ${size}px; --ground: ${meadow}">${html}</div>`;
      },
      [content, MEADOW, String(width)],
    );
    return save(file, page.locator('body > div'));
  };
  const scene = await draw('scene.webp', startScene, 1600);
  const gardens = [];
  for (const [i, garden] of COLONY.entries()) {
    const drawing = plot(garden, i ? 'fine' : 'ruined', { gnome: i % 2 === 1 });
    gardens.push({
      ...(await draw(`garden-${garden.colour}.webp`, drawing, 340)),
      colour: garden.colour,
    });
  }
  return { scene, gardens };
}

/* Without the sky behind it, which the website draws itself */
async function rolePicture(page: Page, file: string) {
  await page.addStyleTag({
    content:
      'html, body, .role, .role-art { background: none !important; box-shadow: none !important }',
  });
  return save(file, page.locator('.role-art svg'), true);
}

/* The part of the lobby where the own garden is designed */
async function designer(language: LanguageId) {
  const players = NAMES.map((_, id) => player(id));
  const page = await openRound(language, round('lobby', 'mole', { players }));
  await page.locator('[data-do=design]').click();
  await page.locator('.parts button').last().click();
  await page.setViewportSize({ width: 390, height: 900 });
  /* The website rounds the corners itself */
  await page.addStyleTag({ content: '.designer { border-radius: 0 !important }' });
  return save(`designer-${language}.webp`, page.locator('.designer'));
}

async function look(language: LanguageId, skin: Skin) {
  const page = await open(language, 390, 620, 2);
  await page.goto(address);
  await page.locator(`[data-use=${skin}]`).click();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => scrollTo(0, 0));
  return save(`look-${skin}-${language}.webp`, page);
}

async function about(
  language: LanguageId,
  changelogs: Record<LanguageId, string>,
  { scene, gardens }: Awaited<ReturnType<typeof drawings>>,
) {
  const texts = WEBSITE[language];
  const { roles, roleTexts, skins } = LANGUAGES[language];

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
      ...(await rolePicture(page, `role-${role}-${language}.webp`)),
      alt: roles[role],
      title: roles[role],
      text: roleTexts[role],
      tag: OPTIONAL.includes(role) ? texts.roles.optional : texts.roles.always,
      caption: `${roles[role]}: ${roleTexts[role]}`,
    });
  }
  const looks = [];
  for (const skin of SKINS)
    looks.push({
      ...(await look(language, skin)),
      alt: `${skins[skin]}: ${texts.looks[skin]}`,
      caption: `${skins[skin]}: ${texts.looks[skin]}`,
      title: skins[skin],
      text: texts.looks[skin],
    });
  const plots = gardens.map(({ colour, ...garden }) => ({
    colour,
    picture: { ...garden, alt: texts.garden.plot },
  }));
  return {
    text: texts.text,
    facts: texts.facts,
    features: texts.features.map((feature, i) => ({ ...feature, ...sure(plots[i]) })),
    titles: { features: texts.featuresTitle, screens: texts.roundTitle },
    picture,
    scene: { ...scene, alt: texts.scene },
    screens,
    gallery: { title: texts.roles.title, text: texts.roles.text, pictures },
    garden: {
      title: texts.garden.title,
      text: texts.garden.text,
      picture: { ...(await designer(language)), alt: texts.garden.designer },
      /* Without the wrecked one */
      pictures: plots.slice(1, 7).map(({ picture }) => picture),
    },
    looks: { title: texts.looks.title, text: texts.looks.text, pictures: looks },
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
  const drawn = await drawings();
  const [de, en] = await Promise.all([
    about('de', changelogs, drawn),
    about('en', changelogs, drawn),
  ]);
  const page = { format: 1, updated: newest!.time, languages: Object.keys(LANGUAGES), de, en };
  await writeFile(path.join(folder, 'page.json'), JSON.stringify(page, null, 2));
  console.log(`The page for the website is in ${path.relative(root, folder)}`);
} finally {
  await browser.close();
  await server.close();
}
