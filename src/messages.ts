/* What the devices and the game server (server/) tell each other. The server knows everything, a device
   only gets its own view: whatever is secret must never be in a View (tests/game.ts checks this). */

import { type Garden, readGarden } from './garden.ts';

/* Below the page, so that the game also works in a subfolder */
export const ROOM_PATH = 'room';
/* The server says something at least this often. After a longer silence the connection is dead. */
export const HEARTBEAT_SECONDS = 20;

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 8;
export const NAME_LENGTH = 14;
/* How long a meeting takes at most */
export const MINUTES = [2, 4, 6] as const;
export type Minutes = (typeof MINUTES)[number];
/* After this many nights the garden show begins, and the colony has made it */
export const NIGHTS = 8;

export type Role = 'mole' | 'neighbour' | 'warden' | 'gardener' | 'thief' | 'beekeeper';
/* The host chooses which of them may be in the game. Moles and gardeners always are. */
export const OPTIONAL_ROLES = ['neighbour', 'warden', 'thief', 'beekeeper'] as const;
export type OptionalRole = (typeof OPTIONAL_ROLES)[number];
export type Phase = 'lobby' | 'roles' | 'night' | 'claims' | 'meeting' | 'verdict' | 'over';
export type Side = 'colony' | 'moles';

/* What everyone learns in the morning */
export type News = { type: 'dug' | 'chased'; plot: number } | { type: 'quiet' };
/* What somebody did at night and noticed there. What really happened as well as what they say about it. */
export type Claim =
  | { type: 'home' }
  | { type: 'watered'; plot: number; heard: boolean }
  /* In the dark, only one person can be recognised. null: nobody there */
  | { type: 'watched'; plot: number; who: number | null }
  | { type: 'guarded'; plot: number }
  /* Whether there was anything to steal is in "gnome" of that day */
  | { type: 'stole'; plot: number }
  /* How many came to the hives is in "bees" of that day */
  | { type: 'bees'; plot: number };
export interface Verdict {
  /* null: the meeting could not agree */
  player: number | null;
  /* ban: first time, not allowed in for a night. dismissed: second time, the role is revealed */
  result: 'none' | 'ban' | 'dismissed';
  votes: { voter: number; for: number | null }[];
}
/* One night and the day after it */
export interface Day {
  news: News;
  /* The plot whose garden gnome is gone since that night */
  gnome: number | null;
  /* How many people came to each plot with a hive. The neighbour and the beekeeper do not count. */
  bees: { plot: number; count: number }[];
  /* The truth about myself. For a mole "watched" means who else was at the same plot. */
  report: Claim | null;
  /* What everyone said about it. null: says nothing. Not there until everyone has decided. */
  claims: { player: number; claim: Claim | null }[] | null;
  /* Who did not tell the truth. Only once the game is over */
  liars: number[] | null;
  /* Who had to stay out that night */
  banned: number | null;
  verdict: Verdict | null;
  /* Who was where. Only once the game is over */
  moves: { player: number; plot: number | null }[] | null;
  /* Where the hedgehog was, which sounds like a person. Also only at the end */
  hedgehog: number | null;
}

export interface PlayerView {
  id: number;
  name: string;
  /* How the garden looks. The colour is only there once per round. */
  garden: Garden;
  bot: boolean;
  online: boolean;
  /* A computer player decides until the person is back */
  standIn: boolean;
  /* In the lobby: wants to start. Later: has decided, or does not have to. */
  ready: boolean;
  plot: 'fine' | 'ruined' | 'vacated';
  /* Was banned once. The next time is the last one. */
  warned: boolean;
  banned: boolean;
  dismissed: boolean;
  /* Only during the meeting. undefined: has not voted yet, null: for nobody */
  vote?: number | null;
  /* Only if it is mine, my fellow mole's, or known to everyone */
  role: Role | null;
}
export interface View {
  code: string;
  phase: Phase;
  me: number;
  host: number;
  minutes: Minutes;
  /* How many play. Computer players take the places that are still free at the start. */
  size: number;
  players: PlayerView[];
  /* The current night, counted from 1 */
  night: number;
  /* Milliseconds instead of a time of day, because the clocks of the devices may differ */
  left: number | null;
  ruined: number;
  /* This many ruined plots, and the moles win */
  limit: number;
  moles: number;
  /* Which optional roles the host has chosen. Not which of them are really there. */
  roles: OptionalRole[];
  /* At most this many special roles are in the game. If more are chosen, they are drawn. */
  places: number;
  /* This many gnomes, and the thief wins as well, if the colony wins and never banned them */
  loot: number;
  /* Whether the thief did it. Only once the game is over, and only if there was one */
  thiefWon: boolean | null;
  /* Where I go tonight. undefined: not decided, null: nowhere */
  pick?: number | null;
  /* Where my fellow mole goes tonight */
  matePick?: number | null;
  /* The warden may not guard this plot again right away */
  blocked: number | null;
  days: Day[];
  winner: Side | null;
}

export type ClientMessage =
  | { type: 'create'; key: string; name: string; garden?: Garden }
  /* Whoever is known by the key comes back, everyone else is new */
  | { type: 'join'; code: string; key: string; name: string; garden?: Garden }
  | { type: 'garden'; garden: Garden }
  | { type: 'remove'; id: number }
  | { type: 'minutes'; minutes: Minutes }
  | { type: 'size'; size: number }
  | { type: 'role'; role: OptionalRole; on: boolean }
  | { type: 'pick'; id: number | null }
  | { type: 'vote'; id: number | null }
  | { type: 'claim'; claim: Claim | null }
  /* In the lobby, false takes it back */
  | { type: 'ready'; on?: boolean }
  | { type: 'start' | 'again' | 'leave' };
export const PROBLEMS = [
  'unknown',
  'full',
  'running',
  'name',
  'busy',
  'removed',
  'replaced',
] as const;
export type Problem = (typeof PROBLEMS)[number];
export type ServerMessage = { type: 'view'; view: View } | { type: 'problem'; problem: Problem };

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;

export function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return;
  }
}

export const cleanName = (name: string) =>
  name
    .replace(/[\p{C}\s]+/gu, ' ')
    .trim()
    .slice(0, NAME_LENGTH)
    .trim();

const isId = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
function readClaim(x: unknown): Claim | null | undefined {
  if (x === null) return null;
  if (!isRecord(x)) return;
  const { type, plot, heard, who } = x;
  if (type === 'home') return { type };
  if (!isId(plot)) return;
  if (type === 'guarded' || type === 'stole' || type === 'bees') return { type, plot };
  if (type === 'watered' && typeof heard === 'boolean') return { type, plot, heard };
  if (type === 'watched' && (who === null || isId(who))) return { type, plot, who };
  return;
}

export function readClientMessage(text: string): ClientMessage | undefined {
  const x = parse(text);
  if (!isRecord(x)) return;
  const { type, code, key, id, minutes, size } = x;
  switch (type) {
    case 'create':
    case 'join': {
      if (typeof key !== 'string' || !/^[0-9a-f]{32}$/.test(key)) return;
      const name = typeof x.name === 'string' ? cleanName(x.name) : '';
      if (!name) return;
      const garden = readGarden(x.garden);
      const who = { key, name, ...(garden && { garden }) };
      if (type === 'create') return { type, ...who };
      return typeof code === 'string' && /^[A-Z]{4}$/.test(code)
        ? { type, code, ...who }
        : undefined;
    }
    case 'garden': {
      const garden = readGarden(x.garden);
      return garden && { type, garden };
    }
    case 'remove':
      return typeof id === 'number' ? { type, id } : undefined;
    case 'pick':
    case 'vote':
      return typeof id === 'number' || id === null ? { type, id } : undefined;
    case 'claim': {
      const claim = readClaim(x.claim);
      return claim === undefined ? undefined : { type, claim };
    }
    case 'minutes': {
      const known = MINUTES.find((m) => m === minutes);
      return known && { type, minutes: known };
    }
    case 'size':
      return isId(size) && size >= MIN_PLAYERS && size <= MAX_PLAYERS ? { type, size } : undefined;
    case 'role': {
      const role = OPTIONAL_ROLES.find((r) => r === x.role);
      return role && typeof x.on === 'boolean' ? { type, role, on: x.on } : undefined;
    }
    case 'ready':
      return { type, on: x.on !== false };
    case 'start':
    case 'again':
    case 'leave':
      return { type };
    default:
      return;
  }
}
