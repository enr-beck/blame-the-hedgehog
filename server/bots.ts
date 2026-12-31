/* Players without a person, so that the game can be tried alone. They only know their own View, just like a
   device, and they cannot talk. So they follow what they have seen and how the others vote. */
import type { Claim, View } from '../src/messages.ts';
import { sure } from '../src/sure.ts';

/* Enough for a full round, even if a person has the name of one of them */
export const BOT_NAMES = [
  'Hannelore',
  'Günther',
  'Uschi',
  'Detlef',
  'Renate',
  'Manni',
  'Gisela',
  'Horst',
] as const;

const choose = <T>(list: readonly T[], random: () => number) =>
  list[Math.floor(random() * list.length)];

export function botPick(view: View, random = Math.random): number | null {
  const me = sure(view.players.find((p) => p.id === view.me));
  const intact = view.players.filter((p) => p.plot === 'fine');
  let plots = intact.filter((p) => p.id !== view.blocked);
  if (me.role === 'beekeeper') {
    const hives = view.days.at(-1)?.bees ?? [];
    const left = view.players.filter((p) => !hives.some((x) => x.plot === p.id));
    return choose(left, random)?.id ?? null;
  }
  if (me.role === 'thief') {
    const left = view.players.filter(
      (p) => p.id !== me.id && !view.days.some((day) => day.gnome === p.id),
    );
    return choose(left, random)?.id ?? null;
  }
  if (me.role === 'mole') {
    if (view.matePick != null) return view.matePick;
    /* Not the own plots, and sometimes a quiet night to frame whoever is banned */
    if (view.players.some((p) => p.banned) && random() < 0.15) return null;
    const strangers = plots.filter((p) => p.role !== 'mole');
    if (strangers.length) plots = strangers;
  }
  return choose(plots, random)?.id ?? null;
}

/* How likely everyone is a mole. Goes through all possible moles and asks: if it were them and all others told
   the truth, would everything fit? */
export function suspicions(view: View): Map<number, number> {
  const me = sure(view.players.find((p) => p.id === view.me));
  const found = view.players.filter((p) => p.dismissed && p.role === 'mole').map((p) => p.id);
  const open = view.players
    .filter((p) => !p.dismissed && (me.role === 'mole' || p !== me))
    .map((p) => p.id);
  const teams =
    view.moles - found.length === 2
      ? open.flatMap((a, i) => open.slice(i + 1).map((b) => [a, b]))
      : open.map((a) => [...found, a]);
  const weights = teams.map((team) => likelihood(view, team));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  return new Map(
    view.players.map((p) => [
      p.id,
      teams.reduce((all, team, i) => all + (team.includes(p.id) ? sure(weights[i]) : 0), 0) / sum,
    ]),
  );
}

/* Innocents may also be wrong or lie, so a contradiction is no proof */
const CONTRADICTION = 0.08;
/* Moles rarely stay quiet of their own accord */
const QUIET = 0.15;
/* Innocents rarely stay at home */
const IDLE = 0.3;

function likelihood(view: View, team: number[]) {
  let weight = 1;
  const jobs = new Map<number, string>();
  let digging = team;
  for (const { news, gnome, bees, report, claims, banned, verdict } of view.days) {
    const loud = news.type === 'quiet' ? null : news.plot;
    /* Two moles only dig together */
    const stopped = !digging.length || digging.some((id) => id === banned);
    if (loud !== null && stopped) return 0;
    if (loud === null && !stopped) weight *= QUIET;

    const said = new Map<number, Claim>();
    for (const { player, claim } of claims ?? [])
      if (claim && !team.includes(player)) said.set(player, claim);
    if (report && sure(view.players.find((p) => p.id === view.me)).role !== 'mole')
      said.set(view.me, report);
    /* Where somebody was. Everyone else may have been anywhere. */
    const places = new Map<number, number>();
    const unknown = new Set(view.players.map((p) => p.id).filter((id) => id !== banned));
    for (const [id, claim] of said) {
      unknown.delete(id);
      if (claim.type !== 'home' && claim.type !== 'watched' && claim.type !== 'bees')
        places.set(id, claim.plot);
      if (claim.type === 'home') {
        if (id !== view.me && id !== banned) weight *= IDLE;
        continue;
      }
      if ((jobs.get(id) ?? claim.type) !== claim.type) weight *= CONTRADICTION;
      jobs.set(id, claim.type);
    }
    if (loud !== null && digging.length === 1) {
      places.set(sure(digging[0]), loud);
      unknown.delete(sure(digging[0]));
    }
    for (const { plot: hive, count } of bees) {
      /* Of two moles, at least one is where they dug */
      const known =
        [...places.values()].filter((plot) => plot === hive).length +
        (digging.length > 1 && hive === loud ? 1 : 0);
      if (known > count || known + unknown.size < count) weight *= CONTRADICTION;
    }
    for (const [id, claim] of said) {
      if (claim.type === 'home') continue;
      const { plot } = claim;
      const there = [...places].filter(([other, at]) => at === plot && other !== id);
      /* Whoever took the gnome will hardly admit it */
      const occupied = there.length > 0 || plot === loud || plot === gnome;
      if (claim.type === 'watered') {
        if (!claim.heard && occupied) weight *= CONTRADICTION;
        /* Only the hedgehog can explain this one */
        if (claim.heard && !occupied && !unknown.size) weight /= view.players.length;
      } else if (claim.type === 'watched') {
        const { who } = claim;
        const fits =
          who === null ? !occupied : places.get(who) === plot || unknown.has(who) || plot === gnome;
        if (!fits) weight *= CONTRADICTION;
      } else if (claim.type === 'stole') {
        if (plot !== gnome) weight *= CONTRADICTION;
      } else if (claim.type === 'bees') {
        if (!bees.some((x) => x.plot === plot)) weight *= CONTRADICTION;
      } else if (loud !== null && (news.type === 'chased') !== (plot === loud))
        /* The warden chases a mole exactly where they are */
        weight *= CONTRADICTION;
    }
    if (verdict?.result === 'dismissed') digging = digging.filter((id) => id !== verdict.player);
  }
  for (const single of ['guarded', 'bees'])
    if ([...jobs.values()].filter((job) => job === single).length > 1) weight *= CONTRADICTION;
  return weight;
}

/* Innocents tell the truth, moles and thieves make something up and stick to their story */
export function botClaim(view: View, random = Math.random): Claim | null {
  const me = sure(view.players.find((p) => p.id === view.me));
  const { news, bees, report } = sure(view.days.at(-1));
  if (me.role !== 'mole' && me.role !== 'thief') return report;
  if (me.role === 'thief' && report?.type === 'home') return report;
  const before = view.days
    .flatMap((x) => x.claims ?? [])
    .find((x) => x.player === view.me && x.claim && x.claim.type !== 'home')?.claim?.type;
  const loud = news.type === 'quiet' ? null : news.plot;
  /* Both stay away from where something happened or somebody counted */
  const theft = me.role === 'thief' && report?.type === 'stole' ? report.plot : null;
  const met = report?.type === 'watched' ? report : null;
  const isMole = (id: number) => sure(view.players.find((p) => p.id === id)).role === 'mole';
  const watches = before
    ? before === 'watched'
    : view.roles.includes('neighbour') && random() < 0.45;
  if (met && met.plot === loud && met.who !== null && !isMole(met.who)) {
    /* Somebody was there, too. Then it was them. */
    if (watches) return { type: 'watched', plot: loud, who: met.who };
    return { type: 'watered', plot: loud, heard: true };
  }
  const quiet = view.players.filter((p) => p.id !== loud && p.id !== theft);
  const uncounted = quiet.filter((p) => !bees.some((x) => x.plot === p.id));
  const { id: plot } = sure(choose(uncounted.length ? uncounted : quiet, random));
  if (watches) return { type: 'watched', plot, who: null };
  return { type: 'watered', plot, heard: random() < 0.6 };
}

/* Nobody calculates perfectly: how far a guess may be off. Otherwise it would be enough to vote with the bots. */
const DOUBT = 0.8;

export function botVote(view: View, random = Math.random): number | null {
  const me = sure(view.players.find((p) => p.id === view.me));
  const scores = suspicions(view);
  const rated = view.players
    .filter((p) => p.id !== view.me && !p.dismissed && !(me.role === 'mole' && p.role === 'mole'))
    .map((p) => {
      const votes = view.players.filter((other) => other.vote === p.id).length;
      const chance = sure(scores.get(p.id)) * (1 - DOUBT + 2 * DOUBT * random());
      return { warned: p.warned, id: p.id, chance, score: chance + votes * 0.04 + random() * 0.05 };
    })
    .sort((a, b) => b.score - a.score);
  if (me.role === 'mole') return rated[0]?.id ?? null;
  /* A ban is a good test, but whoever loses the plot should deserve it */
  return rated.find((p) => p.chance > (p.warned ? 0.5 : 0.15))?.id ?? null;
}
