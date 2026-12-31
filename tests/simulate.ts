/* Lets bots play many games against each other: npm run simulate. Only a rough check of the balance,
   because bots do not talk. */
import { botClaim, botPick, botVote } from '../server/bots.ts';
import { Game } from '../server/game.ts';
import { MAX_PLAYERS, MIN_PLAYERS, type OptionalRole } from '../src/messages.ts';

const GAMES = 400;
const CHOICES: OptionalRole[][] = [
  ['neighbour', 'warden'],
  ['neighbour', 'warden', 'thief'],
  ['neighbour'],
  ['neighbour', 'warden', 'beekeeper'],
  ['neighbour', 'warden', 'thief', 'beekeeper'],
  ['neighbour', 'thief'],
  ['warden'],
  [],
];
for (const roles of CHOICES)
  for (let count = MIN_PLAYERS; count <= MAX_PLAYERS; count++) {
    let colony = 0;
    let nights = 0;
    let thief = 0;
    for (let i = 0; i < GAMES; i++) {
      const game = new Game();
      game.roles = new Set(roles);
      for (let p = 0; p < count; p++) game.add(`Bot ${p}`, true);
      game.start();
      while (game.phase !== 'over') {
        const { phase } = game;
        const order = [...game.players].sort(() => Math.random() - 0.5);
        for (const { id } of order) {
          if (phase === 'night') game.pick(id, botPick(game.view(id, 'TEST')));
          if (phase === 'claims') game.claim(id, botClaim(game.view(id, 'TEST')));
          if (phase === 'meeting') game.vote(id, botVote(game.view(id, 'TEST')));
        }
        if (game.phase !== phase) continue;
        for (const player of order) player.ready = true;
        game.tick();
      }
      if (game.winner === 'colony') colony++;
      if (game.view(1, 'TEST').thiefWon) thief++;
      nights += game.nights.length;
    }
    console.log(
      `${roles.join(' + ') || 'only gardeners'}, ${count} players: colony wins ${Math.round((100 * colony) / GAMES)} %, ` +
        `${(nights / GAMES).toFixed(1)} nights` +
        (roles.includes('thief') ? `, thief wins ${Math.round((100 * thief) / GAMES)} %` : ''),
    );
  }
