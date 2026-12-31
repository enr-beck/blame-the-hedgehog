/* How hard it is for the colony with these roles and this many people, estimated from games between bots. */
import { CHANCES } from './chances.ts';
import { MAX_PLAYERS, MIN_PLAYERS, OPTIONAL_ROLES, type OptionalRole } from './messages.ts';
import { sure } from './sure.ts';

export const LEVELS = ['easy', 'medium', 'hard', 'veryHard'] as const;
export type Level = (typeof LEVELS)[number];

export const chanceKey = (roles: readonly OptionalRole[]) =>
  OPTIONAL_ROLES.filter((r) => roles.includes(r)).join('+') || 'none';

export function difficulty(roles: readonly OptionalRole[], players: number): Level {
  /* Before enough people are there, it is about the smallest round */
  const count = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, players));
  const chance = sure(CHANCES[chanceKey(roles)]?.[count - MIN_PLAYERS]);
  return chance >= 65 ? 'easy' : chance >= 45 ? 'medium' : chance >= 30 ? 'hard' : 'veryHard';
}
