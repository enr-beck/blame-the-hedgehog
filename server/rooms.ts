/* The rooms: which connection plays for whom in which game. Everything is only in memory. */
import {
  type ClientMessage,
  MAX_PLAYERS,
  type Problem,
  type ServerMessage,
} from '../src/messages.ts';
import { BOT_NAMES, botClaim, botPick, botVote } from './bots.ts';
import { Game } from './game.ts';
import { sure } from '../src/sure.ts';

/* A connected device */
export interface Member {
  send(message: ServerMessage): void;
}
interface Seat {
  id: number;
  member: Member | undefined;
}
interface Room {
  code: string;
  game: Game;
  /* By the key that only the device knows */
  seats: Map<string, Seat>;
  /* When somebody was here the last time */
  seenAt: number;
}

export const MAX_ROOMS = 500;
export const KEEP_EMPTY = 60 * 60 * 1000;
/* Without letters that are easy to mix up */
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

export class Rooms {
  #rooms = new Map<string, Room>();
  #members = new Map<Member, { room: Room; key: string }>();
  #now: () => number;
  #random: () => number;

  constructor(now = Date.now, random = Math.random) {
    this.#now = now;
    this.#random = random;
  }

  get size() {
    return this.#rooms.size;
  }

  receive(member: Member, message: ClientMessage) {
    const place = this.#members.get(member);
    if (message.type === 'create' || message.type === 'join') {
      /* A connection belongs to one room until it leaves */
      if (!place) this.#enter(member, message);
      return;
    }
    if (!place) return;
    const { room, key } = place;
    const { game } = room;
    const { id } = sure(room.seats.get(key));
    const isHost = game.host === id;
    switch (message.type) {
      case 'pick':
        game.pick(id, message.id);
        break;
      case 'vote':
        game.vote(id, message.id);
        break;
      case 'claim':
        game.claim(id, message.claim);
        break;
      case 'ready':
        game.ready(id);
        break;
      case 'leave':
        this.#leave(member);
        break;
      case 'start':
        if (isHost) game.start();
        break;
      case 'again':
        if (isHost) this.#again(room);
        break;
      case 'minutes':
        if (isHost && game.phase === 'lobby') game.minutes = message.minutes;
        break;
      case 'addBot': {
        const name = BOT_NAMES.find((bot) => !game.players.some((p) => sameName(p.name, bot)));
        if (isHost && name) game.add(name, true);
        break;
      }
      case 'remove':
        if (isHost && game.phase === 'lobby' && message.id !== id) this.#remove(room, message.id);
    }
    this.#tell(room);
  }

  /* The connection is gone, but the seat stays, because phones like to be locked */
  left(member: Member) {
    const place = this.#members.get(member);
    if (!place) return;
    const { room, key } = place;
    this.#members.delete(member);
    const seat = sure(room.seats.get(key));
    seat.member = undefined;
    room.seenAt = this.#now();
    const player = room.game.find(seat.id);
    if (player) player.online = false;
    this.#tell(room);
  }

  /* Several times a second: bots, and whether the time is up */
  tick() {
    for (const room of this.#rooms.values()) {
      const moved = this.#moveBots(room);
      if (room.game.tick() || moved) this.#tell(room);
    }
  }
  /* Now and then: shows everyone that the connection is alive, and removes abandoned rooms */
  heartbeat() {
    for (const [code, room] of this.#rooms)
      if ([...room.seats.values()].some((seat) => seat.member)) this.#tell(room);
      else if (this.#now() - room.seenAt > KEEP_EMPTY) this.#rooms.delete(code);
  }

  #enter(member: Member, message: Extract<ClientMessage, { type: 'create' | 'join' }>) {
    const { key, name } = message;
    const refuse = (problem: Problem) => member.send({ type: 'problem', problem });
    let room: Room | undefined;
    if (message.type === 'create') {
      if (this.#rooms.size >= MAX_ROOMS) {
        refuse('busy');
        return;
      }
      room = {
        code: this.#newCode(),
        game: new Game(this.#now, this.#random),
        seats: new Map(),
        seenAt: this.#now(),
      };
      this.#rooms.set(room.code, room);
    } else room = this.#rooms.get(message.code);
    if (!room) {
      refuse('unknown');
      return;
    }
    const { game, seats } = room;
    let seat = seats.get(key);
    if (seat) {
      /* The same player on a new connection, for example after a reload */
      if (seat.member) {
        this.#members.delete(seat.member);
        seat.member.send({ type: 'problem', problem: 'replaced' });
      }
    } else {
      if (game.phase !== 'lobby') {
        refuse('running');
        return;
      }
      if (game.players.length >= MAX_PLAYERS) {
        refuse('full');
        return;
      }
      if (game.players.some((p) => sameName(p.name, name))) {
        refuse('name');
        return;
      }
      seat = { id: sure(game.add(name)).id, member };
      seats.set(key, seat);
    }
    seat.member = member;
    sure(game.find(seat.id)).online = true;
    this.#members.set(member, { room, key });
    this.#tell(room);
  }

  #leave(member: Member) {
    const { room, key } = sure(this.#members.get(member));
    const { id } = sure(room.seats.get(key));
    if (room.game.phase === 'lobby') {
      this.#members.delete(member);
      room.seats.delete(key);
      room.game.remove(id);
      if (!room.seats.size) this.#rooms.delete(room.code);
    } else this.left(member);
  }

  #remove(room: Room, id: number) {
    room.game.remove(id);
    for (const [key, seat] of room.seats)
      if (seat.id === id) {
        room.seats.delete(key);
        if (!seat.member) continue;
        this.#members.delete(seat.member);
        seat.member.send({ type: 'problem', problem: 'removed' });
      }
  }

  #again({ game, seats }: Room) {
    game.again();
    for (const [key, seat] of seats) if (!game.find(seat.id)) seats.delete(key);
  }

  #moveBots({ code, game }: Room) {
    const age = this.#now() - game.phaseSince;
    let moved = false;
    for (const [i, bot] of game.players.entries()) {
      if (!bot.bot || bot.ready || game.phase === 'lobby' || game.phase === 'over') continue;
      /* One after the other, in a meeting only after a moment */
      if (age < (game.phase === 'meeting' ? 8000 : 1000) + i * 1200) continue;
      if (game.phase === 'night') game.pick(bot.id, botPick(game.view(bot.id, code), this.#random));
      if (game.phase === 'claims')
        game.claim(bot.id, botClaim(game.view(bot.id, code), this.#random));
      if (game.phase === 'meeting')
        game.vote(bot.id, botVote(game.view(bot.id, code), this.#random));
      bot.ready = true;
      moved = true;
    }
    return moved;
  }

  #newCode(): string {
    const letter = () => sure(LETTERS[Math.floor(this.#random() * LETTERS.length)]);
    for (;;) {
      const code = letter() + letter() + letter() + letter();
      if (!this.#rooms.has(code)) return code;
    }
  }

  #tell({ code, game, seats }: Room) {
    for (const { id, member } of seats.values())
      member?.send({ type: 'view', view: game.view(id, code) });
  }
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
