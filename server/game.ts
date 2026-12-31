/* The rules, without any network. Knows all secrets. What a player may see is decided in "view" alone. */
import { freeColours, type Garden, PLAIN } from '../src/garden.ts';
import {
  type Claim,
  type Day,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Minutes,
  type News,
  NIGHTS,
  type OptionalRole,
  OPTIONAL_ROLES,
  type Phase,
  type PlayerView,
  type Role,
  type Side,
  type Verdict,
  type View,
} from '../src/messages.ts';
import { sure } from '../src/sure.ts';

export interface Player {
  id: number;
  name: string;
  garden: Garden;
  bot: boolean;
  online: boolean;
  /* A computer player decides until the person is back (server/rooms.ts) */
  standIn: boolean;
  role: Role;
  ready: boolean;
  ruined: boolean;
  warned: boolean;
  banned: boolean;
  dismissed: boolean;
  /* undefined: not decided, null: nowhere or nobody */
  pick: number | null | undefined;
  vote: number | null | undefined;
  claim: Claim | null;
  guarded: number | null;
}
interface Night {
  news: News;
  gnome: number | null;
  bees: { plot: number; count: number }[];
  /* What everyone did, also the moles */
  truth: Map<number, Claim>;
  hedgehog: number;
  claims: Map<number, Claim | null>;
  banned: number | null;
  verdict: Verdict | null;
  moves: { player: number; plot: number | null }[];
}

const SECONDS = { roles: 40, night: 45, claims: 75, verdict: 20 };
export const molesFor = (players: number) => (players >= 7 ? 2 : 1);
export const limitFor = (players: number) => (players >= 7 ? 4 : 3);

/* How many special roles there is room for. The others have to be gardeners, because most contradictions come
   from them. */
export const placesFor = (players: number) => (players >= 7 ? 4 : players >= 5 ? 3 : 2);
/* The thief has a bit less time than the moles need for their gardens */
export const lootFor = (players: number) => limitFor(players) - 1;

export class Game {
  players: Player[] = [];
  phase: Phase = 'lobby';
  minutes: Minutes = 4;
  /* How many places there are. Whoever starts the game fills the free ones (server/rooms.ts). */
  size = MAX_PLAYERS;
  /* The thief makes the game harder to see through, so the first round does without */
  roles = new Set<OptionalRole>(['neighbour', 'warden']);
  nights: Night[] = [];
  winner: Side | null = null;
  phaseSince = 0;
  #deadline: number | null = null;
  #nextId = 1;
  #now: () => number;
  #random: () => number;

  constructor(now = Date.now, random = Math.random) {
    this.#now = now;
    this.#random = random;
  }

  /* ---------- Lobby ---------- */

  add(name: string, bot = false, garden = PLAIN) {
    if (this.phase !== 'lobby' || this.players.length >= this.size) return;
    const player: Player = {
      id: this.#nextId++,
      name,
      garden: this.#recolour(garden),
      bot,
      online: true,
      standIn: false,
      ...fresh(),
    };
    this.players.push(player);
    return player;
  }
  /* Every colour is only there once. Whoever comes later gets the next free one. */
  #recolour(garden: Garden, own?: Garden): Garden {
    const free = freeColours(
      this.players
        .map((p) => p.garden)
        .filter((g) => g !== own)
        .map((g) => g.colour),
    );
    if (free.includes(garden.colour)) return garden;
    return { ...garden, colour: own?.colour ?? sure(free[0]) };
  }
  /* If somebody else has the colour, the own one stays */
  design(id: number, garden: Garden) {
    const player = this.find(id);
    if (this.phase === 'lobby' && player) player.garden = this.#recolour(garden, player.garden);
  }
  remove(id: number) {
    if (this.phase === 'lobby') this.players = this.players.filter((p) => p.id !== id);
  }
  /* Never fewer places than people */
  resize(size: number) {
    if (this.phase === 'lobby' && size >= this.players.length) this.size = size;
  }
  /* The first one who is there. If they lose their connection, the next one takes over. */
  get host() {
    return (this.players.find((p) => p.online && !p.bot) ?? this.players[0])?.id ?? 0;
  }

  /* Whoever starts the game is ready by doing so. Whoever is away is waited for as well, but can be removed. */
  get everyoneReady() {
    return this.players.every((p) => p.ready || p.bot || p.id === this.host);
  }

  /* Without a neighbour, nobody could ever recognise a thief, and the moles would nearly always win */
  choose(role: OptionalRole, on: boolean) {
    if (this.phase !== 'lobby' || (on && role === 'thief' && !this.roles.has('neighbour'))) return;
    this.roles[on ? 'add' : 'delete'](role);
    if (!this.roles.has('neighbour')) this.roles.delete('thief');
  }

  start() {
    const count = this.players.length;
    if (this.phase !== 'lobby' || count < MIN_PLAYERS) return;
    /* If chosen, there is always a neighbour. Whoever the others notice anyway is there if there is room. A
       warden or a second neighbour may be there, but nobody can be sure. Otherwise it would be enough to count
       who claims to have which role. */
    const roles: Role[] = Array<Role>(molesFor(count)).fill('mole');
    let open = placesFor(count);
    const draw = (bag: Role[], n: number) => {
      while (n-- > 0) roles.push(...bag.splice(this.#pick(bag.length), 1));
    };
    if (this.roles.has('neighbour')) {
      roles.push('neighbour');
      open--;
    }
    const noticed = (['thief', 'beekeeper'] as const).filter((r) => this.roles.has(r));
    const warden: Role[] = this.roles.has('warden') ? ['warden'] : [];
    if (noticed.length + warden.length > open) draw([...noticed, ...warden], open);
    else {
      roles.push(...noticed);
      open -= noticed.length;
      const bag = [...warden];
      if (this.roles.has('neighbour')) bag.push('neighbour');
      while (bag.length <= open) bag.push('gardener');
      draw(bag, open);
    }
    while (roles.length < count) roles.push('gardener');
    for (const player of this.players) {
      const [role] = roles.splice(this.#pick(roles.length), 1);
      Object.assign(player, fresh(), { role });
    }
    this.nights = [];
    this.winner = null;
    this.#enter('roles', SECONDS.roles);
  }
  again() {
    if (this.phase !== 'over') return;
    this.players = this.players.filter((p) => p.online && !p.bot);
    for (const player of this.players) Object.assign(player, fresh());
    this.nights = [];
    this.winner = null;
    this.#enter('lobby');
  }

  /* ---------- What players do ---------- */

  pick(id: number, plot: number | null) {
    const player = this.find(id);
    if (this.phase !== 'night' || !player || player.banned) return;
    if (plot !== null && (!this.find(plot) || this.#blocked(player) === plot)) return;
    if (player.role === 'thief' && plot === id) return;
    /* One hive is enough for a plot */
    if (player.role === 'beekeeper' && this.nights.at(-1)?.bees.some((x) => x.plot === plot))
      return;
    player.pick = plot;
    player.ready = false;
  }
  vote(id: number, target: number | null) {
    const player = this.find(id);
    if (this.phase !== 'meeting' || !player || !canVote(player)) return;
    if (target !== null && (target === id || !this.candidates.some((p) => p.id === target))) return;
    player.vote = target;
    player.ready = false;
  }
  /* Once said, it stays. The others only see it when everyone has decided. */
  claim(id: number, claim: Claim | null) {
    const player = this.find(id);
    if (this.phase !== 'claims' || !player || player.ready || this.#excused(player)) return;
    if (claim && 'plot' in claim && !this.find(claim.plot)) return;
    if (claim?.type === 'watched' && claim.who !== null)
      if (claim.who === id || !this.find(claim.who)) return;
    player.claim = claim;
    this.ready(id);
  }
  /* Only in the lobby can it be taken back */
  ready(id: number, on = true) {
    const player = this.find(id);
    if (!player || this.phase === 'over' || (!on && this.phase !== 'lobby')) return;
    player.ready = on;
    this.tick();
  }
  /* Whoever was dismissed cannot be accused again */
  get candidates() {
    return this.players.filter((p) => !p.dismissed);
  }

  /* Goes on once everyone is ready or the time is up. Whoever is away soon gets a stand-in, so they are
     waited for as well. While nobody is there, the game waits. */
  tick() {
    if (this.#deadline === null) return false;
    const people = this.players.filter((p) => p.online && !p.bot);
    if (!people.length && this.players.some((p) => !p.bot)) return false;
    const waiting = this.players.some((p) => !p.ready && !this.#excused(p));
    if (waiting && this.#now() < this.#deadline) return false;
    if (this.phase === 'roles') this.#nightfall();
    else if (this.phase === 'night') this.#dawn();
    else if (this.phase === 'claims') this.#reveal();
    else if (this.phase === 'meeting') this.#count();
    else if (this.phase === 'verdict') this.#nightfall();
    return true;
  }

  /* ---------- Course of the game ---------- */

  find(id: number) {
    return this.players.find((p) => p.id === id);
  }
  #pick = (length: number) => Math.floor(this.#random() * length);
  #excused = (p: Player) =>
    (this.phase === 'night' && p.banned) ||
    (this.phase === 'claims' && (!canVote(p) || sure(this.nights.at(-1)).banned === p.id)) ||
    (this.phase === 'meeting' && !canVote(p));
  #blocked = (p: Player) => (p.role === 'warden' ? p.guarded : null);

  #enter(phase: Phase, seconds?: number) {
    this.phase = phase;
    this.phaseSince = this.#now();
    this.#deadline = seconds === undefined ? null : this.phaseSince + seconds * 1000;
    for (const player of this.players) player.ready = false;
  }
  #finish(winner: Side) {
    this.winner = winner;
    this.#enter('over');
  }

  #nightfall() {
    for (const player of this.players) player.pick = undefined;
    this.#enter('night', SECONDS.night);
  }

  #dawn() {
    const out = this.players.filter((p) => !p.banned && typeof p.pick === 'number');
    const guard = out.find((p) => p.role === 'warden');
    /* Two moles only dig together: while one of them is banned, the other one waits */
    const alone = this.players.some((p) => p.role === 'mole' && p.banned);
    const digging = alone
      ? []
      : out.filter((p) => p.role === 'mole' && !p.dismissed && this.#intact(sure(p.pick)));
    let news: News = { type: 'quiet' };
    if (digging.length) {
      /* Two moles only manage one plot. If they disagree, it is a matter of luck. */
      const plot = sure(sure(digging[this.#pick(digging.length)]).pick);
      if (guard?.pick === plot) news = { type: 'chased', plot };
      else {
        news = { type: 'dug', plot };
        sure(this.find(plot)).ruined = true;
      }
    }
    /* A thief never gets past the warden, and every garden only has one gnome */
    const thief = out.find((p) => p.role === 'thief');
    const gnome =
      thief && guard?.pick !== thief.pick && !this.nights.some((n) => n.gnome === thief.pick)
        ? sure(thief.pick)
        : null;
    /* The neighbour looks out of the window, so nobody ever sees them. The beekeeper has put up the bees
       before it gets dark, and is gone. */
    const seenAt = (plot: number) =>
      out
        .filter((p) => p.role !== 'neighbour' && p.role !== 'beekeeper' && p.pick === plot)
        .map((p) => p.id);
    /* A hive stays where it is and counts every night, also without the beekeeper */
    const hives = new Set(this.nights.at(-1)?.bees.map((x) => x.plot));
    const beekeeper = out.find((p) => p.role === 'beekeeper');
    if (beekeeper) hives.add(sure(beekeeper.pick));
    const bees = [...hives].map((plot) => ({ plot, count: seenAt(plot).length }));
    /* A hedgehog rustles somewhere, and whoever waters there takes it for a person. So that is no proof
       of a lie. */
    const hedgehog = sure(this.players[this.#pick(this.players.length)]).id;
    const truth = new Map<number, Claim>();
    for (const { id, role, pick: plot, banned } of this.players) {
      if (banned || typeof plot !== 'number') {
        truth.set(id, { type: 'home' });
        continue;
      }
      const seen = seenAt(plot).filter((other) => other !== id);
      if (role === 'warden') truth.set(id, { type: 'guarded', plot });
      else if (role === 'thief') truth.set(id, { type: 'stole', plot });
      else if (role === 'beekeeper') truth.set(id, { type: 'bees', plot });
      else if (role === 'gardener')
        truth.set(id, { type: 'watered', plot, heard: seen.length > 0 || plot === hedgehog });
      /* A mole smells who else was there, and can make use of it */
      else truth.set(id, { type: 'watched', plot, who: seen[this.#pick(seen.length)] ?? null });
    }
    this.nights.push({
      news,
      gnome,
      bees,
      truth,
      hedgehog,
      claims: new Map(),
      banned: this.players.find((p) => p.banned)?.id ?? null,
      verdict: null,
      moves: this.players.map((p) => ({ player: p.id, plot: p.banned ? null : (p.pick ?? null) })),
    });
    for (const player of this.players) {
      if (player.role === 'warden') player.guarded = player.banned ? null : (player.pick ?? null);
      player.banned = false;
      player.vote = undefined;
      player.claim = null;
    }
    if (this.ruined >= this.limit) this.#finish('moles');
    else if (this.nights.length >= NIGHTS) this.#finish('colony');
    else this.#enter('claims', SECONDS.claims);
  }

  /* A mole only tells the truth if it really stayed at home */
  #isTrue(id: number, claim: Claim, truth: Claim) {
    if (sure(this.find(id)).role === 'mole' && claim.type !== 'home') return false;
    return (
      JSON.stringify(Object.entries(claim).sort()) === JSON.stringify(Object.entries(truth).sort())
    );
  }

  #reveal() {
    const { claims } = sure(this.nights.at(-1));
    for (const player of this.players)
      if (!this.#excused(player)) claims.set(player.id, player.claim);
    this.#enter('meeting', this.minutes * 60);
  }

  #count() {
    const votes = this.players.filter(canVote).map((p) => ({ voter: p.id, for: p.vote ?? null }));
    const count = (id: number | null) => votes.filter((v) => v.for === id).length;
    const top = Math.max(...this.candidates.map((p) => count(p.id)));
    const accused = this.candidates.filter((p) => count(p.id) === top);
    /* Whoever has not voted wants nobody banned */
    const player = accused.length === 1 && top > count(null) ? sure(accused[0]) : undefined;
    const verdict: Verdict = { player: player?.id ?? null, result: 'none', votes };
    sure(this.nights.at(-1)).verdict = verdict;
    if (player?.warned) {
      verdict.result = 'dismissed';
      player.dismissed = true;
      /* The plot of an innocent runs wild, and that helps the moles */
      if (player.role !== 'mole') player.ruined = true;
    } else if (player) {
      verdict.result = 'ban';
      player.warned = true;
      player.banned = true;
    }
    if (this.players.every((p) => p.role !== 'mole' || p.dismissed)) this.#finish('colony');
    else if (this.ruined >= this.limit) this.#finish('moles');
    else this.#enter('verdict', SECONDS.verdict);
  }

  #intact(plot: number) {
    const owner = this.find(plot);
    return !!owner && !owner.ruined && !(owner.dismissed && owner.role === 'mole');
  }
  get ruined() {
    return this.players.filter((p) => p.ruined).length;
  }
  /* Only together with the colony, with enough gnomes and without ever having been banned */
  get #thiefWon() {
    const thief = this.players.find((p) => p.role === 'thief');
    if (!thief) return null;
    const loot = this.nights.filter((n) => n.gnome !== null).length;
    return this.winner === 'colony' && !thief.warned && loot >= lootFor(this.players.length);
  }
  get limit() {
    return limitFor(this.players.length);
  }

  /* ---------- What a player sees ---------- */

  view(id: number, code: string): View {
    const me = sure(this.find(id));
    const { phase } = this;
    const over = phase === 'over';
    const playing = phase !== 'lobby';
    const isMole = playing && me.role === 'mole';
    const mate = isMole && this.players.find((p) => p.role === 'mole' && p.id !== id);
    const players = this.players.map((p): PlayerView => {
      const known = p.id === id || over || p.dismissed || (isMole && p.role === 'mole');
      return {
        id: p.id,
        name: p.name,
        garden: p.garden,
        bot: p.bot,
        online: p.online,
        standIn: p.standIn,
        ready: p.ready || this.#excused(p),
        plot: p.ruined ? 'ruined' : this.#intact(p.id) ? 'fine' : 'vacated',
        warned: p.warned,
        banned: p.banned,
        dismissed: p.dismissed,
        ...(phase === 'meeting' && p.vote !== undefined && { vote: p.vote }),
        role: playing && known ? p.role : null,
      };
    });
    const days = this.nights.map(
      ({ news, gnome, bees, truth, hedgehog, claims, banned, verdict, moves }, i): Day => ({
        news,
        gnome,
        bees,
        report: truth.get(id) ?? null,
        claims:
          phase === 'claims' && i === this.nights.length - 1
            ? null
            : [...claims].map(([player, claim]) => ({ player, claim })),
        liars: over
          ? [...claims]
              .filter(
                ([player, claim]) => claim && !this.#isTrue(player, claim, sure(truth.get(player))),
              )
              .map(([player]) => player)
          : null,
        banned,
        verdict,
        moves: over ? moves : null,
        hedgehog: over ? hedgehog : null,
      }),
    );
    return {
      code,
      phase,
      me: id,
      host: this.host,
      minutes: this.minutes,
      size: this.size,
      players,
      night: this.nights.length + (phase === 'night' || phase === 'roles' ? 1 : 0),
      left: this.#deadline === null ? null : Math.max(0, this.#deadline - this.#now()),
      ruined: this.ruined,
      limit: this.limit,
      moles: molesFor(this.players.length),
      roles: OPTIONAL_ROLES.filter((r) => this.roles.has(r)),
      places: placesFor(playing ? this.players.length : this.size),
      loot: lootFor(this.players.length),
      thiefWon: over ? this.#thiefWon : null,
      ...(phase === 'night' && me.pick !== undefined && { pick: me.pick }),
      ...(phase === 'night' && mate && mate.pick !== undefined && { matePick: mate.pick }),
      blocked: playing ? this.#blocked(me) : null,
      days,
      winner: this.winner,
    };
  }
}

/* A mole that was found out may still talk and wander about, but no longer dig or vote */
const canVote = (p: Player) => !(p.dismissed && p.role === 'mole');

const fresh = () => ({
  role: 'gardener' as Role,
  ready: false,
  ruined: false,
  warned: false,
  banned: false,
  dismissed: false,
  pick: undefined,
  vote: undefined,
  claim: null,
  guarded: null,
});
