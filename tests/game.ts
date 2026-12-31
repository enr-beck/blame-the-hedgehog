/* Checks the rules and that nobody learns a secret. Part of npm test */
import assert from 'node:assert/strict';
import { type Garden, PLAIN } from '../src/garden.ts';
import { botClaim, botPick, botVote } from '../server/bots.ts';
import { Game, limitFor, molesFor, placesFor } from '../server/game.ts';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  NIGHTS,
  OPTIONAL_ROLES,
  type OptionalRole,
  readClientMessage,
  type Role,
} from '../src/messages.ts';

let now = 0;
/* A game in its first night with these roles, the ids start at 1 */
function begin(...roles: Role[]) {
  const game = new Game(() => now);
  roles.forEach((_, i) => game.add(`P${i + 1}`));
  game.start();
  roles.forEach((role, i) => (game.players[i]!.role = role));
  allReady(game);
  assert.equal(game.phase, 'night');
  return game;
}
function allReady(game: Game) {
  const { phase } = game;
  for (const { id } of game.players) if (game.phase === phase) game.ready(id);
}
function night(game: Game, picks: Record<number, number | null>) {
  assert.equal(game.phase, 'night');
  for (const [id, plot] of Object.entries(picks)) game.pick(Number(id), plot);
  allReady(game);
}
/* Everyone except the accused votes for them */
function accuse(game: Game, id: number | null) {
  if (game.phase === 'claims') allReady(game);
  assert.equal(game.phase, 'meeting');
  for (const p of game.players) game.vote(p.id, id);
  allReady(game);
}
const news = (game: Game) => game.nights.at(-1)!.news;
const report = (game: Game, id: number) => game.view(id, 'TEST').days.at(-1)!.report;
const FIVE: Role[] = ['mole', 'neighbour', 'warden', 'gardener', 'gardener'];
const SEVEN: Role[] = ['mole', 'mole', 'neighbour', 'warden', 'gardener', 'gardener', 'gardener'];

/* ---------- Start ---------- */
for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
  const game = new Game();
  for (let i = 0; i < n; i++) game.add(`P${i}`);
  assert.equal(n === MAX_PLAYERS && game.add('too many'), n === MAX_PLAYERS ? undefined : false);
  game.start();
  const count = (role: Role) => game.players.filter((p) => p.role === role).length;
  assert.equal(count('mole'), molesFor(n));
  assert.ok([1, 2].includes(count('neighbour')));
  assert.ok([0, 1].includes(count('warden')));
}
{
  const game = new Game();
  for (let i = 1; i < MIN_PLAYERS; i++) game.add(`P${i}`);
  game.start();
  assert.equal(game.phase, 'lobby');
}

/* ---------- Night ---------- */
{
  /* The hedgehog is at the plot of 5 */
  const game = begin(...FIVE);
  night(game, { 1: 4, 2: 4, 3: 3, 4: 5, 5: 4 });
  assert.deepEqual(news(game), { type: 'dug', plot: 4 });
  const seen = report(game, 2);
  assert.ok(seen?.type === 'watched' && seen.plot === 4 && [1, 5].includes(seen.who!));
  assert.deepEqual(report(game, 5), { type: 'watered', plot: 4, heard: true });
  assert.deepEqual(report(game, 4), {
    type: 'watered',
    plot: 5,
    heard: game.nights[0]!.hedgehog === 5,
  });
  /* The mole smells the gardener, but never the neighbour */
  assert.deepEqual(report(game, 1), { type: 'watched', plot: 4, who: 5 });
  assert.deepEqual(report(game, 3), { type: 'guarded', plot: 3 });
}

/* ---------- Statements ---------- */
{
  const game = begin(...FIVE);
  night(game, { 1: 4, 2: 4, 4: 3 });
  assert.equal(game.phase, 'claims');
  const lie = { type: 'watered', plot: 3, heard: false } as const;
  game.claim(1, { type: 'watered', plot: 99, heard: true });
  game.claim(1, { type: 'watched', plot: 2, who: 1 });
  assert.equal(game.find(1)!.ready, false, 'impossible statements do not count');
  game.claim(1, lie);
  game.claim(1, { type: 'home' });
  assert.deepEqual(game.find(1)!.claim, lie, 'what is said stays');
  assert.equal(game.view(2, 'TEST').days[0]!.claims, null, 'nobody sees it too early');
  assert.ok(!JSON.stringify(game.view(2, 'TEST')).includes('"watered"'));
  game.claim(2, report(game, 2));
  game.claim(3, { type: 'home' });
  game.claim(4, null);
  game.ready(5);
  assert.equal(game.phase, 'meeting');
  const day = game.view(2, 'TEST').days[0]!;
  assert.deepEqual(day.claims![0], { player: 1, claim: lie });
  assert.equal(day.liars, null);
  accuse(game, 1);
  allReady(game);
  allReady(game);
  assert.equal(game.phase, 'claims');
  assert.equal(game.view(1, 'TEST').players[0]!.ready, true, 'nobody asks who was banned');
  accuse(game, 1);
  assert.equal(game.phase, 'over');
  assert.deepEqual(game.view(2, 'TEST').days[0]!.liars, [1]);
}
{
  const game = begin(...FIVE);
  night(game, { 1: 4, 3: 4 });
  assert.deepEqual(news(game), { type: 'chased', plot: 4 });
  assert.equal(game.ruined, 0);
  accuse(game, null);
  allReady(game);
  /* Not the same plot twice in a row */
  game.pick(3, 4);
  assert.equal(game.find(3)!.pick, undefined);
  night(game, { 1: 4, 3: 5 });
  assert.deepEqual(news(game), { type: 'dug', plot: 4 });
}

/* ---------- Meeting ---------- */
{
  /* Banned, a quiet night, then dismissed: the colony wins */
  const game = begin(...FIVE);
  night(game, { 1: 4 });
  accuse(game, 1);
  assert.equal(game.phase, 'verdict');
  assert.equal(game.view(2, 'TEST').players[0]!.role, null, 'a ban does not reveal the role');
  allReady(game);
  game.pick(1, 5);
  assert.equal(game.find(1)!.pick, undefined);
  allReady(game);
  assert.deepEqual(news(game), { type: 'quiet' });
  accuse(game, 1);
  assert.equal(game.phase, 'over');
  assert.equal(game.winner, 'colony');
}
{
  /* An innocent is dismissed, and that costs a garden */
  const game = begin(...FIVE);
  night(game, {});
  accuse(game, 4);
  allReady(game);
  night(game, {});
  accuse(game, 4);
  assert.equal(game.ruined, 1);
  assert.equal(game.view(2, 'TEST').players[3]!.role, 'gardener');
  allReady(game);
  night(game, {});
  allReady(game);
  game.vote(2, 4);
  assert.equal(game.find(2)!.vote, undefined, 'nobody is dismissed twice');
  game.vote(4, 1);
  assert.equal(game.find(4)!.vote, 1, 'innocents keep their vote');
}
{
  /* A tie, or as many who want nobody: no ban */
  const game = begin(...FIVE);
  night(game, {});
  allReady(game);
  game.vote(1, 2);
  game.vote(2, 1);
  allReady(game);
  assert.equal(game.nights[0]!.verdict!.player, null);
  allReady(game);
  night(game, {});
  allReady(game);
  game.vote(1, 2);
  game.vote(3, 2);
  allReady(game);
  assert.equal(game.nights[1]!.verdict!.player, null);
}

/* ---------- Special roles ---------- */
for (const roles of [
  [],
  ['neighbour'],
  ['warden'],
  ['neighbour', 'thief'],
  ['neighbour', 'warden', 'thief'],
  ['beekeeper'],
  ['neighbour', 'warden', 'thief', 'beekeeper'],
] as OptionalRole[][])
  for (let i = 0; i < 100; i++) {
    const game = new Game();
    const size = MIN_PLAYERS + (i % 5);
    for (let p = 0; p < size; p++) game.add(`P${p}`);
    for (const role of OPTIONAL_ROLES) game.choose(role, roles.includes(role));
    game.start();
    const count = (role: Role) => game.players.filter((p) => p.role === role).length;
    assert.equal(game.players.length, size);
    assert.equal(count('mole'), molesFor(size));
    const special = OPTIONAL_ROLES.reduce((sum, role) => sum + count(role), 0);
    assert.ok(special <= placesFor(size));
    /* Whoever would be noticed is only missing if there is no room */
    for (const role of ['thief', 'beekeeper'] as const)
      if (!roles.includes(role)) assert.equal(count(role), 0);
      else if (roles.length <= placesFor(size)) assert.equal(count(role), 1);
    assert.ok(count('warden') < 2);
    assert.equal(count('neighbour') > 0, roles.includes('neighbour'));
    if (!roles.includes('warden')) assert.equal(count('warden'), 0);
    game.choose('warden', !roles.includes('warden'));
    assert.deepEqual(game.view(1, 'TEST').roles, roles, 'nothing changes during the round');
  }
{
  /* The thief needs the neighbour */
  const game = new Game();
  game.choose('thief', true);
  assert.ok(game.roles.has('thief'));
  game.choose('neighbour', false);
  assert.ok(!game.roles.has('thief'));
  game.choose('thief', true);
  assert.ok(!game.roles.has('thief'));
}

/* ---------- Thief ---------- */
const THIEF: Role[] = ['mole', 'neighbour', 'warden', 'thief', 'gardener'];
const gone = (game: Game) => game.nights.at(-1)!.gnome;
{
  const game = begin(...THIEF);
  game.pick(4, 4);
  assert.equal(game.find(4)!.pick, undefined, 'not the own gnome');
  night(game, { 2: 5, 3: 1, 4: 5 });
  assert.equal(gone(game), 5);
  assert.deepEqual(report(game, 2), { type: 'watched', plot: 5, who: 4 });
  assert.deepEqual(report(game, 4), { type: 'stole', plot: 5 });
  assert.equal(game.view(1, 'TEST').days[0]!.gnome, 5, 'everyone sees where it is missing');
  accuse(game, null);
  allReady(game);
  night(game, { 4: 5 });
  assert.equal(gone(game), null, 'only one gnome in every garden');
  accuse(game, null);
  allReady(game);
  night(game, { 1: 2, 3: 1, 4: 1 });
  assert.equal(gone(game), null, 'the warden is there');
  accuse(game, null);
  allReady(game);
  /* The mole and the thief at the same plot */
  night(game, { 1: 3, 4: 3 });
  assert.deepEqual(news(game), { type: 'dug', plot: 3 });
  assert.equal(gone(game), 3);
  game.claim(4, { type: 'stole', plot: 3 });
  accuse(game, 1);
  allReady(game);
  night(game, {});
  assert.equal(game.view(4, 'TEST').thiefWon, null);
  accuse(game, 1);
  assert.equal(game.winner, 'colony');
  assert.equal(game.view(1, 'TEST').thiefWon, true);
  assert.ok(!game.view(1, 'TEST').days[3]!.liars!.includes(4), 'owning up is no lie');
}
for (const [picks, banned] of [
  [[5, 1], true],
  [[5], false],
] as const) {
  /* Banned once, or not enough gnomes: no extra win */
  const game = begin(...THIEF);
  for (const plot of picks) {
    night(game, { 4: plot });
    accuse(game, null);
    allReady(game);
  }
  for (const id of [...(banned ? [4] : []), 1, 1]) {
    night(game, {});
    accuse(game, id);
    if (game.phase !== 'over') allReady(game);
  }
  assert.equal(game.winner, 'colony');
  assert.equal(game.view(4, 'TEST').thiefWon, false);
}

/* ---------- Beekeeper ---------- */
{
  const game = begin('mole', 'neighbour', 'warden', 'beekeeper', 'gardener');
  const bees = () => game.nights.at(-1)!.bees;
  /* Neither the neighbour nor the beekeeper counts */
  night(game, { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5 });
  assert.deepEqual(bees(), [{ plot: 5, count: 3 }]);
  assert.deepEqual(report(game, 4), { type: 'bees', plot: 5 });
  assert.deepEqual(game.view(1, 'TEST').days[0]!.bees, bees(), 'everyone learns it');
  accuse(game, 4);
  allReady(game);
  /* The hive stays, also without the beekeeper */
  night(game, { 1: 3, 5: 5 });
  assert.deepEqual(bees(), [{ plot: 5, count: 1 }]);
  accuse(game, null);
  allReady(game);
  game.pick(4, 5);
  assert.equal(game.find(4)!.pick, undefined, 'one hive is enough');
  night(game, { 4: 2, 5: 1 });
  assert.deepEqual(bees(), [
    { plot: 5, count: 0 },
    { plot: 2, count: 0 },
  ]);
}

/* ---------- Two moles ---------- */
{
  const game = begin(...SEVEN);
  night(game, { 1: 5, 2: 5 });
  accuse(game, 1);
  allReady(game);
  night(game, { 2: 6 });
  assert.deepEqual(news(game), { type: 'quiet' }, 'one mole waits for the other');
  accuse(game, 1);
  assert.equal(game.phase, 'verdict', 'there is still another one');
  allReady(game);
  night(game, { 1: 7, 2: 6 });
  assert.deepEqual(news(game), { type: 'dug', plot: 6 }, 'then the last one digs alone');
  allReady(game);
  game.vote(1, 3);
  assert.equal(game.find(1)!.vote, undefined);
}

/* ---------- End ---------- */
{
  const game = begin(...FIVE);
  for (let i = 0; i < limitFor(5); i++) {
    night(game, { 1: i + 2 });
    if (game.phase === 'over') break;
    accuse(game, null);
    allReady(game);
  }
  assert.equal(game.winner, 'moles');
  assert.equal(game.nights.length, limitFor(5));
  game.find(5)!.online = false;
  game.again();
  assert.equal(game.phase, 'lobby');
  assert.equal(game.players.length, 4);
}
{
  const game = begin(...FIVE);
  for (let i = 0; i < NIGHTS; i++) {
    night(game, {});
    if (game.phase === 'over') break;
    accuse(game, null);
    allReady(game);
  }
  assert.equal(game.winner, 'colony');
}

/* ---------- Time ---------- */
{
  const game = begin(...FIVE);
  now += 44_000;
  assert.equal(game.tick(), false);
  now += 2_000;
  for (const p of game.players) p.online = false;
  assert.equal(game.tick(), false, 'the game waits while nobody is there');
  game.find(1)!.online = true;
  assert.equal(game.tick(), true);
  assert.equal(game.phase, 'claims');
}

/* ---------- Secrets, in many random games ---------- */
for (let i = 0; i < 300; i++) {
  const game = new Game();
  const count = MIN_PLAYERS + (i % (MAX_PLAYERS - MIN_PLAYERS + 1));
  for (let p = 0; p < count; p++) game.add(`P${p}`);
  if (i % 2) game.choose('thief', true);
  if (i % 3) game.choose('beekeeper', true);
  game.start();
  while (game.phase !== 'over') {
    const { phase } = game;
    for (const { id } of game.players) {
      if (phase === 'night') game.pick(id, botPick(game.view(id, 'TEST')));
      if (phase === 'claims' && Math.random() < 0.5)
        game.claim(id, botClaim(game.view(id, 'TEST')));
      if (phase === 'meeting') game.vote(id, botVote(game.view(id, 'TEST')));
    }
    if ((game.phase as string) === 'over') break;
    for (const me of game.players) {
      const view = game.view(me.id, 'TEST');
      for (const other of view.players) {
        const real = game.find(other.id)!;
        const known = real === me || real.dismissed || (me.role === 'mole' && real.role === 'mole');
        assert.equal(other.role, known ? real.role : null);
      }
      if (me.role !== 'mole') assert.equal(view.matePick, undefined);
      if (me.role !== 'warden') assert.equal(view.blocked, null);
      const hidden = game.phase === 'claims' ? view.days.at(-1) : undefined;
      assert.ok(view.days.every((day) => (day.claims === null) === (day === hidden)));
      assert.ok(view.days.every((day) => day.liars === null && day.hedgehog === null));
      assert.ok(
        view.days.every((day) =>
          Object.keys(day).every((key) =>
            'news gnome bees report claims liars banned verdict moves hedgehog'
              .split(' ')
              .includes(key),
          ),
        ),
      );
      assert.ok(view.days.every((day) => day.moves === null));
      assert.equal(view.thiefWon, null);
      assert.equal(
        view.pick,
        game.phase === 'night' ? (me.pick ?? (me.pick === null ? null : undefined)) : undefined,
      );
      /* Nothing may slip in unnoticed when somebody extends the view */
      const allowed =
        'code phase me host minutes players night left ruined limit moles size pick matePick blocked days winner roles places loot thiefWon'.split(
          ' ',
        );
      assert.ok(Object.keys(view).every((key) => allowed.includes(key)));
    }
    allReady(game);
  }
}

/* ---------- Gardens: whatever people choose, no two have the same colour ---------- */
{
  const game = new Game();
  const wagon: Garden = { ...PLAIN, colour: 'blue', house: 'wagon', extra: 'tree' };
  const garden = (id: number) => game.view(1, 'TEST').players[id - 1]!.garden;
  for (let i = 0; i < 3; i++) game.add(`P${i}`, false, wagon);
  assert.deepEqual(garden(1), wagon);
  assert.deepEqual(garden(2), { ...wagon, colour: 'red' }, 'the first one keeps the colour');
  assert.equal(garden(3).colour, 'yellow');
  game.design(2, { ...wagon, bed: 'tulips' });
  assert.deepEqual(garden(2), { ...wagon, colour: 'red', bed: 'tulips' });
  game.design(1, { ...wagon, colour: 'white' });
  game.design(2, wagon);
  assert.deepEqual(garden(2), wagon, 'the colour is free again');
  while (game.players.length < MAX_PLAYERS) game.add('P', false, wagon);
  assert.equal(new Set(game.players.map((p) => p.garden.colour)).size, MAX_PLAYERS);
  game.start();
  game.design(1, PLAIN);
  assert.equal(garden(1).house, 'wagon', 'nobody rebuilds during the round');
}

/* ---------- Messages ---------- */
{
  const key = 'a'.repeat(32);
  const read = (x: unknown) => readClientMessage(JSON.stringify(x));
  assert.deepEqual(read({ type: 'create', key, name: '  A\n B  ', more: 1 }), {
    type: 'create',
    key,
    name: 'A B',
  });
  assert.deepEqual(read({ type: 'garden', garden: { ...PLAIN, more: 1 } }), {
    type: 'garden',
    garden: PLAIN,
  });
  /* A garden from another version must not keep anybody out */
  assert.deepEqual(read({ type: 'create', key, name: 'A', garden: { colour: 'red' } }), {
    type: 'create',
    key,
    name: 'A',
  });
  for (const bad of [
    null,
    [],
    { type: 'create', key, name: ' ' },
    { type: 'create', key: 'short', name: 'A' },
    { type: 'join', key, name: 'A', code: 'abcd' },
    { type: 'pick', id: '1' },
    { type: 'pick' },
    { type: 'minutes', minutes: 3 },
    { type: 'size', size: 3 },
    { type: 'size', size: 9 },
    { type: 'size', size: 4.5 },
    { type: 'role', role: 'mole', on: false },
    { type: 'role', role: 'thief' },
    { type: 'win' },
    { type: 'garden' },
    { type: 'garden', garden: { ...PLAIN, extra: '<svg>' } },
    { type: 'claim' },
    { type: 'claim', claim: { type: 'mole' } },
    { type: 'claim', claim: { type: 'watered', plot: 1 } },
    { type: 'claim', claim: { type: 'watched', plot: 1 } },
  ])
    assert.equal(read(bad), undefined, JSON.stringify(bad));
  assert.equal(readClientMessage('{'), undefined);
}
console.log('Rules: all fine');
