/* The round on the page. Shows whatever the server says: every view is drawn anew, and all clicks arrive
   in "act". The rules are in server/game.ts. */
import { closeUp, dice, hutIcon, newsArt, pencil, plot, roleArt, score } from './art.ts';
import { difficulty, LEVELS } from './difficulty.ts';
import { Connection } from './connection.ts';
import {
  type Garden,
  type Part,
  PART_NAMES,
  PARTS,
  PLAIN,
  randomGarden,
  readGarden,
} from './garden.ts';
import { texts as t } from './i18n.ts';
import {
  type Claim,
  type Day,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MINUTES,
  NIGHTS,
  OPTIONAL_ROLES,
  type PlayerView,
  type Problem,
  type View,
} from './messages.ts';
import { howToPlay } from './rules.ts';
import { load, loadTab, save, saveTab } from './store.ts';
import { $, show } from './view.ts';
import { sure } from './sure.ts';
import { signal, soundOn, toggleSound } from './sounds.ts';

const app = $('game');
const spoken = $('spoken');

/* ---------- What this device remembers ---------- */

export interface Seat {
  code: string;
  key: string;
  name: string;
}
function readSeat(x: unknown): Seat | undefined {
  if (typeof x !== 'object' || x === null) return;
  const { code, key, name } = x as Record<string, unknown>;
  if (typeof code === 'string' && typeof key === 'string' && typeof name === 'string')
    return { code, key, name };
  return;
}
/* The one in this tab comes back by itself. The other one helps after closing the tab. */
export const tabSeat = () => readSeat(loadTab('seat'));
export const lastSeat = () => readSeat(load('seat'));
function keepSeat(seat: Seat | null) {
  saveTab('seat', seat);
  save('seat', seat);
}

/* The garden as it was wished for. In a round it may have another colour, if somebody else was faster. */
function ownGarden(): Garden {
  const known = readGarden(load('garden'));
  if (known) return known;
  const garden = randomGarden();
  save('garden', garden);
  return garden;
}

/* ---------- State ---------- */

let connection: Connection | undefined;
let view: View | undefined;
let viewAt = 0;
let lost = false;
/* What the start screen does when the round is over for this device */
let goHome: (notice: string) => void = () => {};
let lastPhase = '';
/* The part of the own garden that is being chosen in the lobby */
let designing: Part | undefined;
/* The statement that is being put together. undefined: not started */
let draft: { type?: Claim['type']; plot?: number; answer?: number | null } | undefined;

export function enter(seat: { code?: string; key: string; name: string }) {
  connection = new Connection({
    ...seat,
    garden: ownGarden(),
    onView(next) {
      view = next;
      viewAt = Date.now();
      lost = false;
      keepSeat({ code: next.code, key: seat.key, name: seat.name });
      history.replaceState(null, '', `#${next.code}`);
      draw();
    },
    onProblem(problem: Problem) {
      const ended = problem === 'unknown' && view;
      connection = view = undefined;
      /* The other window still needs what is kept for all of them */
      if (problem === 'replaced') saveTab('seat', null);
      else if (problem === 'unknown' || problem === 'removed') keepSeat(null);
      draw();
      goHome(t.problems[ended ? 'ended' : problem]);
    },
    onLost() {
      lost = true;
      draw();
    },
  });
  draw();
}

/* ---------- Pieces ---------- */

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/* In the colour of the house, so that everyone is easy to find in a text */
const who = (p: Pick<PlayerView, 'name' | 'garden'>) =>
  `<b class="who" data-colour="${p.garden.colour}">${escape(p.name)}</b>`;
const nameOf = (v: View, id: number) => {
  const player = v.players.find((p) => p.id === id);
  return player ? who(player) : '?';
};
/* Plots have numbers, which only some skins show */
const numberOf = (v: View, id: number) => v.players.findIndex((p) => p.id === id) + 1;
const gardenOf = (v: View, id: number) => v.players.find((p) => p.id === id)?.garden ?? PLAIN;
const mine = (v: View) => sure(v.players.find((p) => p.id === v.me));
const button = (action: string, label: string, more = '') =>
  `<button data-do="${action}" ${more}>${label}</button>`;

const hasThief = (v: View) => v.roles.includes('thief');
const gnomeGone = (v: View, id: number) => v.days.some((day) => day.gnome === id);

const hasHive = (v: View, id: number) => !!v.days.at(-1)?.bees.some((x) => x.plot === id);

/* The moon or the sun. It is there without a time as well. */
const clock = (v: View) =>
  v.left === null
    ? '<span class="clock" aria-hidden="true"></span>'
    : '<span class="clock" role="timer" data-clock></span>';
function updateClock() {
  const element = app.querySelector<HTMLElement>('[data-clock]');
  if (!element || view?.left == null) return;
  const seconds = Math.ceil(Math.max(0, view.left - (Date.now() - viewAt)) / 1000);
  element.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  element.classList.toggle('short', seconds <= 10);
}

const head = (v: View, title: string) =>
  `<header class="bar"><div><h1>${title}</h1>${score(v.ruined, v.limit)}<p class="state">` +
  `${t.ruined(v.ruined, v.limit)} · ${t.moles(v.moles)}</p></div>${clock(v)}</header>`;

/* The colony. With an action, the plots are buttons. */
function colony(
  v: View,
  options: {
    action?: 'pick' | 'vote';
    chosen?: number | null | undefined;
    allowed?: (p: PlayerView) => boolean;
    marks?: (p: PlayerView) => string[];
  } = {},
) {
  const { action, chosen, allowed = () => true, marks = () => [] } = options;
  const plots = v.players.map((p) => {
    const all = [
      p.plot === 'ruined' ? t.plotRuined : p.plot === 'vacated' ? t.plotVacated : '',
      gnomeGone(v, p.id) ? t.gnomeGone : '',
      hasHive(v, p.id) ? t.hive : '',
      p.dismissed ? t.dismissed : p.banned ? t.banned : p.warned ? t.warned : '',
      p.bot ? t.bot : '',
      p.online ? '' : p.standIn ? t.standIn : t.offline,
      /* Only moles see this, so that they do not forget each other */
      mine(v).role === 'mole' && p.role === 'mole' && p.id !== v.me ? t.isMate : '',
      ...marks(p),
    ].filter(Boolean);
    const isChosen = chosen === p.id;
    const content =
      plot(p.garden, p.plot, {
        gnome: hasThief(v) && !gnomeGone(v, p.id),
        mole: isChosen && action === 'pick' && mine(v).role === 'mole',
      }) +
      `<span class="name">${who(p)}${p.id === v.me ? ` <small>(${t.you})</small>` : ''}</span>` +
      `<span class="marks">${all.map((x, i) => `<small ${i === 0 && p.plot !== 'fine' ? 'class="stamp"' : ''}>${x}</small>`).join('')}</span>`;
    return `<li data-number="${numberOf(v, p.id)}">${
      action
        ? `<button class="plot" data-do="${action}" data-id="${p.id}" aria-pressed="${isChosen}" ${allowed(p) ? '' : 'disabled'}>${content}</button>`
        : `<div class="plot">${content}</div>`
    }</li>`;
  });
  return `<ul class="colony">${plots.join('')}</ul>`;
}

function waiting(v: View) {
  /* In the lobby, the host is ready by starting the game */
  const missing = v.players.filter(
    (p) => !p.ready && p.id !== v.me && !(v.phase === 'lobby' && p.id === v.host),
  );
  if (!missing.length) return '';
  return `<p class="waiting">${
    missing.length > 3 ? t.waitingForMany(missing.length) : t.waitingFor(missing.map(who))
  }</p>`;
}

const roleCard = (v: View) => {
  const { role } = mine(v);
  if (!role) return '';
  const mate = role === 'mole' && v.players.find((p) => p.role === 'mole' && p.id !== v.me);
  return (
    `<div class="role-art">${roleArt[role]}</div><h2>${t.roles[role]}</h2><p>${t.roleTexts[role]}</p>` +
    (mate ? `<p>${t.mate(who(mate))}</p>` : '')
  );
};

function newsText(v: View, { news, gnome, banned }: Day) {
  return [
    news.type === 'quiet' ? t.news.quiet : t.news[news.type](nameOf(v, news.plot)),
    gnome === null ? '' : t.stolen(nameOf(v, gnome)),
    banned === null ? '' : t.bannedThen(nameOf(v, banned)),
  ]
    .filter(Boolean)
    .join(' ');
}
const beesText = (v: View, { bees }: Day) =>
  bees.length
    ? `<p class="bees">${t.beesCounted(bees.map((x) => `${nameOf(v, x.plot)}:&nbsp;${x.count}`).join(' · '))}</p>`
    : '';
function reportText(v: View, { report, gnome }: Day) {
  if (!report) return '';
  if (report.type === 'home') return t.report.home;
  const place = nameOf(v, report.plot);
  if (report.type === 'watered') return t.report.watered(place, report.heard);
  if (report.type === 'guarded') return t.report.guarded(place);
  if (report.type === 'bees') return t.report.bees(place);
  if (report.type === 'stole') return t.report.stole(place, gnome === report.plot);
  const who = report.who === null ? null : nameOf(v, report.who);
  return mine(v).role === 'mole' ? t.report.mole(place, who) : t.report.watched(place, who);
}
function statementText(v: View, claim: Claim | null) {
  if (!claim) return t.statement.silent;
  if (claim.type === 'home') return t.statement.home;
  if (claim.type === 'guarded') return t.statement.guarded;
  if (claim.type === 'bees') return t.statement.bees;
  if (claim.type === 'stole') return t.statement.stole;
  if (claim.type === 'watered') return t.statement.watered(claim.heard);
  return t.statement.watched(claim.who === null ? null : nameOf(v, claim.who));
}
/* The news at the top of the claims and of the meeting */
const newsPicture = (v: View, { news }: Day) =>
  newsArt(news.type, news.type === 'quiet' ? undefined : gardenOf(v, news.plot));
/* Sorted by plot, the wrecked one first, because contradictions show up where two were at the same one */
function statements(v: View, { claims, news, gnome, bees, liars }: Day) {
  if (!claims?.length) return '';
  const plotOf = (claim: Claim | null) => (claim && 'plot' in claim ? claim.plot : null);
  const loud = news.type === 'quiet' ? null : news.plot;
  const places = [...new Set(claims.map((x) => plotOf(x.claim)))].sort(
    (a, b) => Number(b === loud) - Number(a === loud) || (a ?? 99) - (b ?? 99),
  );
  return `<div class="statements">${places
    .map((place) => {
      const people = claims
        .filter((x) => plotOf(x.claim) === place)
        .map(
          (x) =>
            `<li>${nameOf(v, x.player)} ${statementText(v, x.claim)}${liars?.includes(x.player) ? ` <em>${t.lied}</em>` : ''}</li>`,
        );
      const counted = bees.find((x) => x.plot === place);
      const loudly = place !== null && place === loud;
      return `<div class="${loudly ? 'loud' : ''}">${place === null ? '' : hutIcon(gardenOf(v, place))}<h4 ${place === null ? '' : `data-number="${numberOf(v, place)}"`}>${place === null ? t.elsewhere : t.at(nameOf(v, place))}${loudly && news.type === 'dug' ? ` <small>${t.plotRuined}</small>` : ''}${place !== null && place === gnome ? ` <small>${t.gnomeGone}</small>` : ''}${counted ? ` <small class="counted">${t.beesAt(counted.count)}</small>` : ''}</h4><ul>${people.join('')}</ul></div>`;
    })
    .join('')}</div>`;
}
function verdictText(v: View, { verdict }: Day) {
  if (!verdict) return '';
  if (verdict.player === null) return t.verdictNone;
  const name = nameOf(v, verdict.player);
  if (verdict.result === 'ban') return t.verdictBan(name);
  const role = v.players.find((p) => p.id === verdict.player)?.role ?? 'gardener';
  return t.verdictDismissed(name, t.roles[role], role === 'mole');
}
const votesList = (v: View, { verdict }: Day) =>
  verdict
    ? `<ul class="votes">${verdict.votes
        .map(
          (x) => `<li>${nameOf(v, x.voter)} → ${x.for === null ? t.nobody : nameOf(v, x.for)}</li>`,
        )
        .join('')}</ul>`
    : '';

/* Everything this device has learned so far, because nobody can remember that */
function protocol(v: View, open = false) {
  if (!v.days.length) return '';
  const days = v.days.map((day, i) => {
    const moves = day.moves
      ?.map((m) =>
        t.moved(
          nameOf(v, m.player),
          m.plot === null ? null : m.plot === m.player ? t.own : nameOf(v, m.plot),
        ),
      )
      .map((x) => `<li>${x}</li>`)
      .join('');
    const report = reportText(v, day);
    return (
      `<li><h3>${t.night(i + 1)}</h3><p>${newsText(v, day)}</p>${beesText(v, day)}` +
      (moves
        ? `<ul class="votes">${moves}</ul>`
        : report && `<p class="private">${t.onlyYou} ${report}</p>`) +
      (day.hedgehog === null ? '' : `<p>${t.hedgehog(nameOf(v, day.hedgehog))}</p>`) +
      statements(v, day) +
      (day.verdict
        ? `<p>${verdictText(v, day)}</p>${votesList(v, day).replace('<li>', `<li><b>${t.votes}:</b></li><li>`)}`
        : '') +
      '</li>'
    );
  });
  const title = v.phase === 'over' ? t.whatHappened : t.protocol;
  return `<details class="sheet protocol" data-keep="protocol" ${open ? 'open' : ''}><summary>${title}</summary><ol>${days.join('')}</ol></details>`;
}

/* ---------- Screens ---------- */

function lobby(v: View) {
  const isHost = v.host === v.me;
  const people = v.players.map((p) => {
    const ready = p.ready && p.id !== v.host ? ` <small class="ready">✓ ${t.isReady}</small>` : '';
    const content = (mark: string) =>
      `${plot(p.garden, 'fine')}<span class="name">${who(p)} <small>${mark}</small>${ready}</span>`;
    if (p.id === v.me)
      return `<li class="own">${button('design', `${content(t.you)}${pencil}${t.garden.design}`)}</li>`;
    return (
      `<li>${content(p.online ? '' : t.offline)}` +
      (isHost
        ? button(
            'remove',
            '×',
            `class="small" data-id="${p.id}" aria-label="${t.remove(escape(p.name))}"`,
          )
        : '') +
      '</li>'
    );
  });
  const lengths = MINUTES.map((m) =>
    button(
      'minutes',
      t.minutes(m),
      `class="small" data-id="${m}" aria-pressed="${m === v.minutes}"`,
    ),
  );
  /* On top, so that they do not move down with every new player */
  const sizes = Array.from(
    { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
    (_, i) => MIN_PLAYERS + i,
  ).map((n) =>
    button(
      'size',
      String(n),
      `class="small" data-id="${n}" aria-pressed="${n === v.size}" ${n < v.players.length ? 'disabled' : ''}`,
    ),
  );
  const free = v.size - v.players.length;
  const missing = waiting(v);
  const { ready } = mine(v);
  /* Two columns on wide screens, one below the other on phones */
  return (
    `<div class="lobby"><div class="column"><p class="big-code" aria-label="${t.code}">${v.code}</p>${button('invite', t.invite)}` +
    `<section class="sheet"><h2>${t.lobby} <small>${v.players.length}/${v.size}</small></h2>` +
    (isHost
      ? `<div class="lengths" role="group" aria-label="${t.size}"><span>${t.size}</span>${sizes.join('')}</div>`
      : '') +
    `<ul class="people">${people.join('')}</ul>` +
    (free > 0 ? `<p class="hint">${t.freePlaces(free)} ${t.botNote}</p>` : '') +
    '</section>' +
    /* Above the rules, because on phones nobody would find it below them */
    (isHost
      ? ''
      : button('ready', t.imReady, `class="${ready ? '' : 'go'}" aria-pressed="${ready}"`) +
        (missing || (ready ? `<p class="waiting">${t.waitForHost(nameOf(v, v.host))}</p>` : ''))) +
    /* Whoever was invited has time to read while waiting */
    howToPlay(!isHost) +
    '</div><div class="column">' +
    designer(v) +
    chooseRoles(v) +
    (isHost
      ? `<div class="lengths" role="group" aria-label="${t.meetingLength}"><span>${t.meetingLength}</span>${lengths.join('')}</div>` +
        button('start', t.begin, `class="go" ${missing ? 'disabled' : ''}`) +
        missing
      : '') +
    button('leave', t.leave, 'class="plain"') +
    '</div></div>'
  );
}

const othersColours = (v: View) =>
  v.players.filter((p) => p.id !== v.me).map((p) => p.garden.colour);
/* On phones it comes from below, on wide screens it is there instead of the right column */
function designer(v: View) {
  if (!designing) return '';
  const part = designing;
  const { garden } = mine(v);
  const parts = PART_NAMES.map((x) =>
    button('part', t.garden.parts[x], `class="small" data-id="${x}" aria-pressed="${x === part}"`),
  );
  const names: Record<string, string> = t.garden[part];
  const options = PARTS[part].map((x) => {
    const owner =
      part === 'colour' && v.players.find((p) => p.id !== v.me && p.garden.colour === x);
    const label = owner
      ? `<span class="unseen">${names[x]}: </span>${escape(owner.name)}`
      : names[x];
    return button(
      'option',
      `${closeUp({ ...garden, [part]: x }, part)}<span>${label}</span>`,
      `data-id="${x}" aria-pressed="${x === garden[part]}" ${owner ? 'disabled' : ''}`,
    );
  });
  return (
    `<div class="behind" data-do="designed"></div><section class="sheet designer" aria-label="${t.garden.title}"><h2>${t.garden.title}</h2>${plot(garden, 'fine')}` +
    `<div class="parts" role="group" aria-label="${t.garden.title}">${parts.join('')}</div>` +
    `<div class="choices of-${part}" role="group" aria-label="${t.garden.parts[part]}">${options.join('')}</div>` +
    `<div class="actions">${button('roll', `${dice}${t.garden.roll}`)}${button('designed', t.done, 'class="go"')}</div></section>`
  );
}

/* The host switches them one by one, the others see what is chosen */
function chooseRoles(v: View) {
  const isHost = v.host === v.me;
  const level = difficulty(v.roles, v.size);
  const items = OPTIONAL_ROLES.filter((r) => isHost || v.roles.includes(r)).map((r) => {
    const on = v.roles.includes(r);
    const content = `<b>${t.roles[r]}</b> <small>${t.optional[r]}</small>`;
    const possible = r !== 'thief' || v.roles.includes('neighbour');
    return `<li>${isHost ? button('role', content, `data-id="${r}" aria-pressed="${on}" ${possible ? '' : 'disabled'}`) : content}</li>`;
  });
  return (
    `<section class="sheet"><h2>${t.specialRoles}</h2>` +
    `<ul class="options">${items.join('') || `<li>${t.noSpecialRoles}</li>`}</ul>` +
    (v.roles.length > v.places
      ? `<p class="too-many">${t.tooManyRoles(v.roles.length, v.places, v.size)} ${v.roles.includes('neighbour') ? t.neighbourStays : ''}</p>`
      : `<p class="hint">${t.rolesHint(v.places)}</p>`) +
    `<div class="difficulty"><p>${t.difficulty(v.size)} <b>${t.levels[level]}</b></p>` +
    `<span class="meter" aria-hidden="true">${LEVELS.map((_, i) => `<i class="${i <= LEVELS.indexOf(level) ? 'on' : ''}"></i>`).join('')}</span>` +
    `<p class="hint">${t.difficultyHint}</p></div></section>`
  );
}

const rolesScreen = (v: View) =>
  `${head(v, t.yourRole)}<section class="sheet role">${roleCard(v)}` +
  `<p class="goal">${mine(v).role === 'mole' ? t.moleGoal(v.limit) : t.colonyGoal(NIGHTS)}</p>` +
  (mine(v).role === 'thief' ? `<p class="goal">${t.thiefGoal(v.loot)}</p>` : '') +
  `<p class="hint">${t.secret}</p>` +
  (v.roles.length ? `<p class="hint">${t.possibleRoles(v.roles.map((r) => t.roles[r]))}</p>` : '') +
  (mine(v).ready ? '' : button('ready', t.understood, 'class="go"')) +
  `</section>${waiting(v)}`;

function nightScreen(v: View) {
  const me = mine(v);
  const role = sure(me.role);
  if (me.banned)
    return `${head(v, t.night(v.night))}<section class="sheet"><p>${t.bannedNight}</p></section>${colony(v)}${waiting(v)}${protocol(v)}`;
  const mate = role === 'mole' && v.players.find((p) => p.role === 'mole' && p.id !== v.me);
  const retired = role === 'mole' && me.dismissed;
  const hint = retired
    ? t.dismissedMole
    : mate && mate.banned
      ? t.mateBanned
      : v.matePick === null
        ? t.mateStays
        : v.matePick !== undefined
          ? t.mateGoes(nameOf(v, v.matePick))
          : role === 'thief'
            ? `${t.roleTexts[role]} ${t.thiefGoal(v.loot)}`
            : t.roleTexts[role];
  return (
    head(v, t.night(v.night)) +
    `<section class="sheet task"><p class="badge">${t.roles[role]}</p><h2>${t.nightTasks[role]}</h2><p>${hint}</p>${roleArt[role]}</section>` +
    colony(v, {
      action: 'pick',
      chosen: v.pick,
      allowed: (p) =>
        p.id !== v.blocked &&
        !(role === 'thief' && p.id === v.me) &&
        !(role === 'beekeeper' && hasHive(v, p.id)),
      marks: (p) => [
        p.id === v.blocked ? t.blocked : '',
        p.id === v.pick ? t.chosen : '',
        p.id === v.matePick ? t.mateMark : '',
      ],
    }) +
    `<div class="actions">${button('pick', t.stayHome, `data-id="null" aria-pressed="${v.pick === null}"`)}` +
    (me.ready
      ? `<p class="waiting">${t.isDone}</p>`
      : button('ready', t.done, `class="go" ${v.pick === undefined ? 'disabled' : ''}`)) +
    `</div>${waiting(v)}${protocol(v)}`
  );
}

/* The draft as a statement, once nothing is missing any more. As an answer, 0 is somebody and null nobody. */
function finished(): Claim | undefined {
  const { type, plot, answer } = draft ?? {};
  if (type === 'home') return { type };
  if (!type || plot === undefined) return;
  if (type === 'guarded' || type === 'stole' || type === 'bees') return { type, plot };
  if (answer === undefined) return;
  return type === 'watered' ? { type, plot, heard: answer !== null } : { type, plot, who: answer };
}
function claimForm(v: View) {
  const { type, plot, answer } = draft ?? {};
  const chips = (title: string, items: string[]) =>
    `<div class="chips" role="group" aria-label="${title}"><h3>${title}</h3>${items.join('')}</div>`;
  const chip = (action: string, id: string | number | null, label: string, on: boolean) =>
    button(action, label, `class="small" data-id="${id}" aria-pressed="${on}"`);
  /* Nobody claims a role that cannot be in the game */
  const needs = {
    watered: null,
    watched: 'neighbour',
    guarded: 'warden',
    stole: 'thief',
    bees: 'beekeeper',
    home: null,
  } as const;
  const acts = (['watered', 'watched', 'guarded', 'stole', 'bees', 'home'] as const)
    .filter((x) => needs[x] === null || v.roles.includes(needs[x]))
    .map((x) => chip('draftType', x, t.acts[x], x === type));
  const plots = v.players.map((p) => chip('draftPlot', p.id, who(p), p.id === plot));
  const answers =
    type === 'watered'
      ? [chip('draftAnswer', 0, t.heardSomebody, answer === 0)]
      : v.players
          .filter((p) => p.id !== v.me)
          .map((p) => chip('draftAnswer', p.id, who(p), p.id === answer));
  return (
    chips(t.iDid, acts) +
    (type && type !== 'home' ? chips(t.where, plots) : '') +
    (type === 'watered' || type === 'watched'
      ? chips(type === 'watered' ? t.heardWhat : t.sawWhom, [
          chip('draftAnswer', null, t.heardNobody, answer === null),
          ...answers,
        ])
      : '') +
    button('sayDraft', t.saySomething, `class="go" ${finished() ? '' : 'disabled'}`)
  );
}

function claimsScreen(v: View) {
  const me = mine(v);
  const day = sure(v.days.at(-1));
  const isMole = me.role === 'mole';
  /* A thief has as much reason to lie, but may also own up */
  const lies = isMole || me.role === 'thief';
  const form = me.ready
    ? `<p class="waiting">${day.banned === v.me || (isMole && me.dismissed) ? t.noClaim : t.said}</p>`
    : `<section class="sheet"><p class="hint">${isMole ? t.moleHint : lies ? t.thiefHint : t.claimsHint}</p>` +
      (lies ? '' : button('sayTruth', t.sayTruth, draft ? '' : 'class="go"')) +
      (lies || draft ? claimForm(v) : button('sayOther', t.sayOther)) +
      button('sayNothing', t.sayNothing) +
      '</section>';
  return (
    head(v, t.claims) +
    `<section class="sheet news">${newsPicture(v, day)}<h2>${newsText(v, day)}</h2>${beesText(v, day)}<p class="private"><b>${t.onlyYou}</b> ${reportText(v, day)}</p></section>` +
    form +
    waiting(v) +
    colony(v) +
    protocol(v)
  );
}

/* Otherwise true statements look like a contradiction. Who is never noticed is decided in "seenAt" in
   server/game.ts. */
const reminder = (v: View) => {
  const unnoticed = v.roles.filter((r) => r === 'neighbour' || r === 'beekeeper');
  return `${unnoticed.length ? `${t.unnoticed(unnoticed.map((r) => t.roles[r]))} ` : ''}${t.maybeHedgehog}`;
};

function meetingScreen(v: View) {
  const me = mine(v);
  const day = sure(v.days.at(-1));
  const mayVote = !(me.role === 'mole' && me.dismissed);
  const votesFor = (id: number | null) => v.players.filter((p) => p.vote === id);
  const voters = (id: number | null) => {
    const list = votesFor(id);
    return list.length ? `${t.votesFor(list.length)}: ${list.map(who).join(', ')}` : '';
  };
  const nobody = voters(null);
  return (
    head(v, t.meeting(v.night)) +
    `<section class="sheet news ${day.news.type}">${newsPicture(v, day)}<h2>${newsText(v, day)}</h2>${beesText(v, day)}` +
    `<p class="private"><b>${t.onlyYou}</b> ${reportText(v, day)}</p>` +
    `<p class="badge">${t.roles[sure(me.role)]}</p></section>` +
    `<section class="sheet testimony"><h2>${t.statements}</h2>${statements(v, day)}<p class="hint">${reminder(v)}</p></section>` +
    `<section><h2 class="question">${mayVote ? t.vote : t.noVote}</h2>${mayVote ? `<p class="hint">${t.voteHint}</p>` : ''}` +
    colony(v, {
      ...(mayVote && { action: 'vote' as const }),
      chosen: me.vote,
      allowed: (p) => p.id !== v.me && !p.dismissed,
      marks: (p) => [voters(p.id)],
    }) +
    '</section>' +
    (mayVote
      ? `<div class="actions">${button('vote', `${t.nobody}${nobody ? ` <small>${nobody}</small>` : ''}`, `data-id="null" aria-pressed="${me.vote === null}"`)}` +
        (me.ready
          ? `<p class="waiting">${t.isDone}</p>`
          : button('ready', t.done, `class="go" ${me.vote === undefined ? 'disabled' : ''}`)) +
        '</div>'
      : '') +
    waiting(v) +
    protocol(v)
  );
}

const verdictScreen = (v: View) => {
  const day = sure(v.days.at(-1));
  return (
    `${head(v, t.verdict)}<section class="sheet news"><h2>${verdictText(v, day)}</h2><h3>${t.votes}</h3>${votesList(v, day)}` +
    (mine(v).ready ? '' : button('ready', t.toNight, 'class="go"')) +
    `</section>${waiting(v)}${colony(v)}`
  );
};

function overScreen(v: View) {
  const winner = sure(v.winner);
  const thief = v.players.find((p) => p.role === 'thief');
  const people = v.players.map(
    (p) =>
      `<li class="${p.role === 'mole' ? 'is-mole' : ''}">${plot(p.garden, p.plot)}<span class="name">${who(p)} <small>${t.roles[sure(p.role)]}</small></span></li>`,
  );
  return (
    `<div class="over"><div class="result"><div class="hero">${winner === 'moles' ? roleArt.mole : roleArt.gardener}</div><h1>${t.won[winner]}</h1><p class="lead">${t.wonText[winner]}</p>` +
    (v.thiefWon === null || !thief
      ? ''
      : `<p class="lead">${t.thiefEnd(who(thief), v.thiefWon)}</p>`) +
    `</div><section class="sheet"><h2>${t.whoWasWho}</h2><ul class="people">${people.join('')}</ul></section>` +
    (v.host === v.me
      ? button('again', t.again, 'class="go"')
      : `<p class="waiting">${t.waitForHost(nameOf(v, v.host))}</p>`) +
    protocol(v, true) +
    button('leave', t.leave, 'class="plain"') +
    '</div>'
  );
}

const SCREENS: Record<View['phase'], (v: View) => string> = {
  lobby,
  roles: rolesScreen,
  night: nightScreen,
  claims: claimsScreen,
  meeting: meetingScreen,
  verdict: verdictScreen,
  over: overScreen,
};

function draw() {
  const phase = view ? `${view.phase} ${view.night}` : 'start';
  const changed = phase !== lastPhase;
  /* Drawing anew must not take away the focus or close what was open */
  const focused = document.activeElement as HTMLElement | null;
  const focus = focused?.dataset.do && [focused.dataset.do, focused.dataset.id];
  const folded = () => app.querySelectorAll<HTMLDetailsElement>('details[data-keep]');
  const open = new Map(changed ? [] : [...folded()].map((x) => [x.dataset.keep, x.open]));

  if (changed) designing = undefined;
  /* Everything is drawn anew, and on a small phone the designer may be scrolled */
  const scrolled = app.querySelector('.designer')?.scrollTop ?? 0;
  document.body.dataset.phase = view?.phase ?? 'start';
  app.innerHTML = view
    ? (lost ? `<p class="lost" role="status">${t.lost}</p>` : '') +
      SCREENS[view.phase](view) +
      (view.phase === 'lobby' ? '' : howToPlay()) +
      button('sound', soundOn() ? t.soundOn : t.soundOff, 'class="plain"')
    : connection
      ? `<p class="lost" role="status">${lost ? t.lost : t.connecting}</p>${button('cancel', t.leave, 'class="plain"')}`
      : '';

  app.querySelector('.designer')?.scrollTo(0, scrolled);
  for (const x of folded()) x.open = open.get(x.dataset.keep) ?? x.open;
  if (focus && !changed) {
    const [action, id] = focus;
    app
      .querySelector<HTMLElement>(
        `[data-do="${action}"]${id === undefined ? '' : `[data-id="${id}"]`}`,
      )
      ?.focus({ preventScroll: true });
  }
  if (changed) {
    /* Not when entering a round or reloading the page */
    if (view && lastPhase !== 'start') signal(view.phase);
    lastPhase = phase;
    draft = undefined;
    if (connection) show('game');
    scrollTo(0, 0);
    if (view)
      spoken.textContent = [...app.querySelectorAll('h1, .news h2, .bees, .task h2')]
        .map((x) => x.textContent)
        .join('. ');
  }
  updateClock();
}

/* ---------- Input ---------- */

async function invite(element: HTMLElement) {
  const text = t.inviteText(location.href);
  try {
    await navigator.clipboard.writeText(text);
    element.textContent = t.copied;
  } catch {
    /* Without https there is no clipboard, for example in the own network */
    prompt(t.invite, text);
  }
}

function changeGarden(garden: Garden, wish: Garden) {
  save('garden', wish);
  connection?.send({ type: 'garden', garden });
}
function design(part: Part | undefined) {
  const opened = part && !designing;
  const closed = designing && !part;
  designing = part;
  draw();
  if (opened) app.querySelector<HTMLElement>('[data-do=part][aria-pressed=true]')?.focus();
  if (closed) app.querySelector<HTMLElement>('[data-do=design]')?.focus();
}

function act(element: HTMLElement) {
  const { do: action, id: value } = element.dataset;
  const id = value === undefined || value === 'null' ? null : Number(value);
  switch (action) {
    case 'invite':
      return void invite(element);
    case 'leave':
    case 'cancel':
      connection?.leave();
      connection = view = undefined;
      lost = false;
      keepSeat(null);
      history.replaceState(null, '', location.pathname);
      draw();
      goHome('');
      return;
    case 'sound':
      toggleSound();
      draw();
      return;
    case 'design':
      design('house');
      return;
    case 'designed':
      design(undefined);
      return;
    case 'part':
      design(PART_NAMES.find((x) => x === value));
      return;
    case 'option': {
      if (!view || !designing) return;
      /* The colour that was wished for stays wished for until another one is chosen */
      const garden = readGarden({ ...mine(view).garden, [designing]: value });
      const wish = readGarden({ ...ownGarden(), [designing]: value });
      if (garden && wish) changeGarden(garden, wish);
      return;
    }
    case 'roll': {
      if (!view) return;
      const garden = randomGarden(othersColours(view));
      changeGarden(garden, garden);
      return;
    }
    case 'pick':
    case 'vote':
      return connection?.send({ type: action, id });
    case 'draftType':
      draft = { ...draft, type: value as Claim['type'] };
      delete draft.answer;
      {
        draw();
        return;
      }
    case 'draftPlot':
      draft = { ...draft, plot: sure(id) };
      {
        draw();
        return;
      }
    case 'draftAnswer':
      draft = { ...draft, answer: id };
      {
        draw();
        return;
      }
    case 'sayOther':
      draft = {};
      {
        draw();
        return;
      }
    case 'sayTruth':
      return connection?.send({ type: 'claim', claim: view?.days.at(-1)?.report ?? null });
    case 'sayDraft':
      return connection?.send({ type: 'claim', claim: finished() ?? null });
    case 'sayNothing':
      return connection?.send({ type: 'claim', claim: null });
    case 'remove':
      return connection?.send({ type: 'remove', id: sure(id) });
    case 'role': {
      const role = OPTIONAL_ROLES.find((r) => r === value);
      if (role) connection?.send({ type: 'role', role, on: !view?.roles.includes(role) });
      return;
    }
    case 'size':
      return connection?.send({ type: 'size', size: sure(id) });
    case 'minutes':
      return connection?.send({ type: 'minutes', minutes: sure(MINUTES.find((m) => m === id)) });
    case 'ready':
      return connection?.send({ type: 'ready', on: !(view && mine(view).ready) });
    case 'start':
    case 'again':
      return connection?.send({ type: action });
  }
}

export function prepareGame(onHome: (notice: string) => void) {
  goHome = onHome;
  app.onclick = (e) => {
    const element = (e.target as Element).closest<HTMLElement>('[data-do]');
    if (element) act(element);
  };
  app.onkeydown = (e) => {
    if (e.key === 'Escape' && designing) design(undefined);
  };
  setInterval(updateClock, 250);
}
