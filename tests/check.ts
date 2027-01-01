/* Checks texts and names without a browser: npm test. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { ADDRESS } from '../src/address.ts';
import {
  entryHtml,
  HEADING,
  HIGHLIGHT,
  highlights,
  KINDS,
  newer,
  parseChangelog,
} from '../src/changelog.ts';
import { Game } from '../server/game.ts';
import { difficulty, LEVELS } from '../src/difficulty.ts';
import { PARTS } from '../src/garden.ts';
import { MAX_PLAYERS, OPTIONAL_ROLES } from '../src/messages.ts';
import { preferredLanguage } from '../src/i18n.ts';
import { LANGUAGES } from '../src/lang/index.ts';
import { hasReason, newEntries, reminder, TEXTS } from '../scripts/website-reminder.ts';

const root = new URL('../', import.meta.url);
const read = (file: string) => readFileSync(new URL(file, root), 'utf8');

/* ---------- Languages ---------- */
{
  assert.equal(preferredLanguage(['fr-FR', 'de-AT', 'en']), 'de');
  assert.equal(preferredLanguage(['fr']), 'en');
  assert.equal(preferredLanguage([]), 'en');
  for (const [k, texts] of Object.entries(LANGUAGES)) {
    const manifest = JSON.parse(read(`public/manifest.${k}.webmanifest`)) as Record<
      string,
      unknown
    >;
    assert.equal(manifest.lang, k);
    assert.equal(manifest.name, texts.title, `${k}: the app is called like the game`);
    /* Browsers resolve it against the domain, so all games on GitHub Pages would be the same app */
    assert.ok(!('id' in manifest), `${k}: the manifest must not have an id`);
  }
  const files = readdirSync(new URL('public', root)).filter((f) => f.endsWith('.webmanifest'));
  assert.equal(files.length, Object.keys(LANGUAGES).length, 'one manifest per language');
}

/* ---------- Difficulty: every choice of roles that the lobby allows has a level ---------- */
{
  const game = new Game();
  for (let bits = 0; bits < 2 ** OPTIONAL_ROLES.length; bits++) {
    for (const [i, role] of OPTIONAL_ROLES.entries()) game.choose(role, !!(bits & (1 << i)));
    const roles = [...game.roles];
    for (let players = 1; players <= MAX_PLAYERS; players++)
      assert.ok(LEVELS.includes(difficulty(roles, players)), `${roles.join()}, ${players}`);
  }
  assert.equal(difficulty(['neighbour', 'warden'], 4), 'easy');
  assert.equal(difficulty([], 8), 'veryHard');
}

/* ---------- Names in the colour of the house can be read wherever they are ---------- */
{
  const css = read('src/style.css');
  const brightness = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)) as [
      number,
      number,
      number,
    ];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [dark, light] = [brightness(a), brightness(b)].sort((x, y) => x - y) as [number, number];
    return (light + 0.05) / (dark + 0.05);
  };
  /* The first one is the night, everything that is different by day comes later */
  const variable = (name: string) => {
    const value = new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(css)?.[1];
    assert.ok(value, `src/style.css: --${name} is missing`);
    return value;
  };
  const [, chip] = /\.sheet \{\s*--button: (#[0-9a-f]{6});/.exec(css)!;
  const paper = [variable('sheet'), variable('private'), chip!];
  const dark = ['plot', 'sky', 'haze', 'ground'].map(variable);
  for (const colour of PARTS.colour) {
    const rule = new RegExp(
      `\\[data-colour='${colour}'\\] \\{\\s*--on-paper: (#\\w{6});\\s*--in-the-dark: (#\\w{6});`,
    ).exec(css);
    assert.ok(rule, `src/style.css: no colour for names of ${colour} houses`);
    for (const [text, grounds] of [
      [rule[1]!, paper],
      [rule[2]!, dark],
    ] as const)
      for (const ground of grounds)
        assert.ok(contrast(text, ground) >= 4.5, `${colour}: ${text} on ${ground} is hard to read`);
  }

  /* On the notice board, all names are on paper, also at night */
  const board = read('src/noticeboard.css');
  const grounds = ['sheet', 'private', 'loud'].map((name) => {
    const value = new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(board)?.[1];
    assert.ok(value, `src/noticeboard.css: --${name} is missing`);
    return value;
  });
  const [, boardChip] = /\.sheet \{\s*--button: (#[0-9a-f]{6});/.exec(board)!;
  const [, disabled] = /button\.plot:disabled \{[^}]*background: (#[0-9a-f]{6});/.exec(board)!;
  for (const [, colour, text] of css.matchAll(
    /\[data-colour='(\w+)'\] \{\s*--on-paper: (#\w{6});/g,
  ))
    for (const ground of [...grounds, boardChip!, disabled!])
      assert.ok(
        contrast(text!, ground) >= 4.5,
        `Notice board, ${colour}: ${text} on ${ground} is hard to read`,
      );

  /* Underground, names are on light paper, or directly on the soil and in burrows */
  const underground = read('src/underground.css');
  const find = (what: RegExp) => {
    const value = what.exec(underground)?.[1];
    assert.ok(value, `src/underground.css: ${what.source} is missing`);
    return value;
  };
  const light = ['sheet', 'private'].map((name) => find(new RegExp(`--${name}: (#[0-9a-f]{6});`)));
  const soil = ['burrow', 'ground', 'plot'].map((name) =>
    find(new RegExp(`--${name}: (#[0-9a-f]{6});`)),
  );
  soil.push(find(/button\.plot:disabled \{[^}]*background: (#[0-9a-f]{6});/));
  for (const [, colour, onPaper, inTheDark] of css.matchAll(
    /\[data-colour='(\w+)'\] \{\s*--on-paper: (#\w{6});\s*--in-the-dark: (#\w{6});/g,
  ))
    for (const [text, places] of [
      /* The buttons on paper have the colour from src/style.css */
      [onPaper!, [...light, chip!]],
      [inTheDark!, soil],
    ] as const)
      for (const ground of places)
        assert.ok(
          contrast(text, ground) >= 4.5,
          `Underground, ${colour}: ${text} on ${ground} is hard to read`,
        );
}

/* ---------- Names that have to match in several files ---------- */
{
  const name = (JSON.parse(read('package.json')) as { name: string }).name;
  const { host } = new URL(ADDRESS);
  const [, port] = /ROOM_PORT:-(\d+)/.exec(read('deploy/setup.sh'))!;
  const expected = {
    'src/store.ts': `'${name}.'`,
    'src/pwa.ts': `'${name}-files-'`,
    'src/service-worker.ts': `'${name}-files-'`,
    'deploy/setup.sh': `DOMAIN=${host}\n`,
    'server/main.ts': `ROOM_PORT ?? ${port}`,
    'vite.config.ts': `ROOM_PORT ?? '${port}'`,
    'deploy/deploy.sh': `/var/www/${name}}`,
    '.github/workflows/ci.yml': `https://${host}/version.txt`,
  };
  for (const [file, text] of Object.entries(expected))
    assert.ok(read(file).includes(text), `${file}: "${text.trim()}" is missing`);
}

/* ---------- Changelog: "What's new?" shows both files, so they have to match ---------- */
{
  const FILES = {
    'CHANGELOG.md': ['Added', 'Changed', 'Fixed'],
    'CHANGELOG.de.md': ['Neu', 'Geändert', 'Behoben'],
  };
  const outlines = Object.entries(FILES).map(([file, names]) => {
    const text = read(file);
    const lines = text.split('\n');
    /* Whatever the game would silently leave out is an error */
    for (const [i, line] of lines.entries()) {
      if (i < lines.findIndex((x) => x.startsWith('## '))) continue;
      /* Only in the English file, below a heading */
      if (line === HIGHLIGHT && names.includes('Added') && lines[i - 2]?.startsWith('## '))
        continue;
      if (line.startsWith('## '))
        assert.match(
          line,
          HEADING,
          `${file}: has to be "## [0.1.2] - 2026-12-28 14:05 UTC - Title"`,
        );
      else if (line.startsWith('### '))
        assert.ok(names.includes(line.slice(4)), `${file}: unknown group "${line}"`);
      else assert.match(line, /^(- \S.*)?$/, `${file}: neither a heading nor an entry`);
    }

    const versions = parseChangelog(text);
    assert.equal(versions.at(-1)!.version, '0.1.0', `${file}: the first version`);
    /* A little later than now is fine, because clocks differ */
    let before = Date.now() + 10 * 60 * 1000;
    versions.forEach(({ version, time, groups }, i) => {
      const at = Date.parse(time);
      assert.equal(new Date(at).toISOString().slice(0, 16) + 'Z', time, `${file}: no such time`);
      assert.ok(
        at <= before,
        `${file}: ${version} is later than the version above it, or than now`,
      );
      before = at;
      if (i) {
        const [major, minor, patch] = version.split('.').map(Number) as [number, number, number];
        const next = [`${major}.${minor}.${patch + 1}`, `${major}.${minor + 1}.0`];
        const above = versions[i - 1]!.version;
        assert.ok(next.includes(above), `${file}: ${above} does not follow ${version}`);
      }
      const order = groups.map((g) => names.indexOf(g.name));
      assert.ok(order.length, `${file}: ${version} is empty`);
      assert.deepEqual(order, [...new Set(order)].sort(), `${file}: order of groups in ${version}`);
      for (const { name, entries } of groups)
        assert.ok(entries.length, `${file}: ${name} in ${version} is empty`);
    });
    return versions.map(
      ({ version, time, groups }) =>
        `${version} ${time} ${groups.map((g) => `${g.kind}: ${g.entries.length}`).join(', ')}`,
    );
  });
  assert.deepEqual(outlines[1], outlines[0], 'CHANGELOG.de.md does not match CHANGELOG.md');
  assert.deepEqual(Object.keys(KINDS), Object.values(FILES).flat());

  const [example] = parseChangelog(
    '# Title\n- Not an entry\n## [0.1.2] - 2026-12-25 18:00 UTC - A & B\n\n### Added\n\n' +
      '- **New** <img src=x onerror="x()"> & `code`. ([#1](https://example.org/1), [#2](https://example.org/2))\n',
  );
  assert.deepEqual(example, {
    version: '0.1.2',
    time: '2026-12-25T18:00Z',
    title: 'A & B',
    groups: [
      {
        kind: 'added',
        name: 'Added',
        entries: ['**New** <img src=x onerror="x()"> & `code`.'],
      },
    ],
  });
  assert.equal(
    entryHtml(example.groups[0]!.entries[0]!),
    '<b>New</b> &lt;img src=x onerror=&quot;x()&quot;&gt; &amp; code.',
  );
  assert.equal(entryHtml('See [this](javascript:x) <b>'), 'See this &lt;b&gt;');

  assert.ok(newer('0.1.10', '0.1.9') && newer('0.2.0', '0.1.99'));
  assert.ok(!newer('0.1.9', '0.1.10') && !newer('0.1.9', '0.1.9'));
}

/* What softcapgames.com shows: the marked versions, in both languages */
{
  const [en, de] = [read('CHANGELOG.md'), read('CHANGELOG.de.md')];
  const shown = highlights(en, de);
  assert.ok(shown.length > 0 && shown.length <= 3);
  assert.deepEqual(
    shown.map(({ time }) => time),
    highlights(en, en).map(({ time }) => time),
  );
  const release = (n: number, mark = '') =>
    `## [0.1.${n}] - 2026-12-24 09:3${n} UTC - V${n}\n${mark}\n### Added\n\n- **A** [b](c) ${n}\n\n`;
  const marked = `# Changelog\n\n${release(3)}${release(2, `\n${HIGHLIGHT}\n`)}${release(1)}`;
  assert.deepEqual(highlights(marked, marked), [
    { time: '2026-12-24T09:32Z', title: 'V2', text: 'A b 2' },
  ]);
}

/* The reminder about these texts in pull requests */
{
  const release = (version: string, ...entries: string[]) =>
    `## [${version}] - 2026-12-24 09:30 UTC - V\n\n${entries.join('\n')}\n\n`;
  const old = release('0.1.1', '### Added', '- Stars', '- Sounds', '### Fixed', '- Door');
  const link = '([#9](https://example.org/9))';
  const added = release('0.1.2', '### Added', `- A pendulum ${link}`) + old;
  const line = 'Website texts: not affected, because';
  const check = (after: string, description = '', textsChanged = false) =>
    reminder({ before: old, after, textsChanged, description });

  /* Nothing new under "Added" */
  assert.equal(check(old), null);
  assert.equal(check(release('0.1.2', '### Changed', '- Lamp', '### Fixed', '- Silk') + old), null);
  assert.equal(check(old.replace('Stars', 'Golden stars')), null, 'better words are not new');
  assert.equal(check(old.replace('- Sounds\n', '')), null);

  /* New, with changed texts or with a reason */
  assert.equal(check(added, '', true), null);
  assert.equal(check(added, `Adds it.\r\n\r\n${line} the texts name no things.\r\nBye`), null);

  /* New, and nobody has thought of the texts */
  const message = check(added) ?? '';
  assert.ok(message.includes('0.1.2: A pendulum\n'), 'names the entry');
  assert.ok(message.includes(TEXTS) && message.includes(`\n${line} <reason>\n`));
  assert.ok(check(added, message), 'copying the message is not enough');
  assert.deepEqual(newEntries(old, old.replace('- Sounds', '- Sounds\n- Music')), ['0.1.1: Music']);
  for (const reason of ['', ' ', ' <reason>', ' <your reason here>', ' ...', ' n/a', ' TODO'])
    assert.ok(!hasReason(line + reason), `no real reason: "${reason}"`);
  assert.ok(!hasReason(`We could write "${line} nothing has changed"`), 'a line of its own');
  assert.ok(!hasReason(`<!--\n${line} nothing has changed\n-->`), 'hidden');

  assert.ok(read(TEXTS).includes('export const WEBSITE'), `${TEXTS} is where the texts are`);
}

console.log('Texts and names: all fine');
