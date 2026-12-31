/* Checks the rooms, first alone, then the real server over WebSocket. Part of npm test */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { KEEP_EMPTY, Rooms, STAND_IN_AFTER } from '../server/rooms.ts';
import type { ServerMessage, View } from '../src/messages.ts';

const keyOf = (n: number) => n.toString(16).padStart(32, '0');
let now = 0;
class Device {
  last: ServerMessage | undefined;
  send(message: ServerMessage) {
    this.last = message;
  }
  get view(): View {
    assert.equal(this.last?.type, 'view');
    return (this.last as { view: View }).view;
  }
  get problem() {
    return this.last?.type === 'problem' ? this.last.problem : undefined;
  }
}
const rooms = new Rooms(() => now);
const join = (code: string, n: number, name = `P${n}`) => {
  const device = new Device();
  rooms.receive(device, { type: 'join', code, key: keyOf(n), name });
  return device;
};

const host = new Device();
rooms.receive(host, { type: 'create', key: keyOf(1), name: 'P1' });
const { code } = host.view;
assert.match(code, /^[A-Z]{4}$/);
assert.equal(join('QQQQ', 2).problem, 'unknown');
assert.equal(join(code, 2, 'p1').problem, 'name');
const second = join(code, 2);
const third = join(code, 3);
assert.equal(host.view.players.length, 3);

/* Only the host decides */
rooms.receive(second, { type: 'addBot' });
rooms.receive(second, { type: 'remove', id: 1 });
rooms.receive(second, { type: 'role', role: 'thief', on: true });
assert.deepEqual(host.view.roles, ['neighbour', 'warden']);
rooms.receive(host, { type: 'role', role: 'thief', on: true });
assert.deepEqual(second.view.roles, ['neighbour', 'warden', 'thief']);
assert.equal(host.view.players.length, 3);
rooms.receive(host, { type: 'remove', id: 3 });
assert.equal(third.problem, 'removed');
rooms.receive(host, { type: 'addBot' });
rooms.receive(host, { type: 'addBot' });
rooms.receive(host, { type: 'start' });
assert.equal(host.view.phase, 'roles');
assert.equal(join(code, 9).problem, 'running');

/* A reload keeps the role, and the old window is told */
const { role } = second.view.players[1]!;
assert.ok(role);
const reloaded = join(code, 2);
assert.equal(second.problem, 'replaced');
assert.equal(reloaded.view.players[1]!.role, role);
rooms.left(second);
assert.equal(host.view.players[1]!.online, true, 'the old connection no longer counts');

/* When the host is gone, the next one takes over. Never a bot. */
rooms.left(host);
assert.equal(reloaded.view.host, 2);

/* With one person and bots, a whole game runs by itself */
for (let i = 0; i < 20_000 && reloaded.view.phase !== 'over'; i++) {
  now += 1000;
  rooms.tick();
}
assert.equal(reloaded.view.phase, 'over');
assert.ok(reloaded.view.days.every((day) => day.moves));
rooms.receive(reloaded, { type: 'again' });
assert.equal(reloaded.view.phase, 'lobby');

rooms.left(reloaded);
now += KEEP_EMPTY + 1;
rooms.heartbeat();
assert.equal(rooms.size, 0);

/* ---------- Stand-ins ---------- */
{
  const first = new Device();
  rooms.receive(first, { type: 'create', key: keyOf(1), name: 'P1' });
  const { code: room } = first.view;
  let other = join(room, 2);
  const leaver = join(room, 3);
  const extra = join(room, 4);
  rooms.receive(first, { type: 'start' });
  const all = () => [first, other, leaver, extra];
  const absent = (id: number) => first.view.players.find((p) => p.id === id)!;
  for (const device of all()) rooms.receive(device, { type: 'ready' });
  assert.equal(first.view.phase, 'night');

  /* The round waits for a moment, then a computer player decides */
  rooms.left(other);
  for (const device of [first, leaver, extra]) rooms.receive(device, { type: 'ready' });
  now += STAND_IN_AFTER - 1;
  rooms.tick();
  assert.equal(first.view.phase, 'night');
  assert.equal(absent(2).standIn, false);
  now += 1;
  rooms.tick();
  assert.equal(first.view.phase, 'claims');
  assert.equal(absent(2).standIn, true);

  /* Whoever comes back decides again */
  other = join(room, 2);
  assert.equal(absent(2).standIn, false);
  assert.equal(other.view.days.length, 1);
  assert.ok(other.view.days[0]!.moves === null);

  /* Nobody has to wait for whoever leaves for good */
  rooms.receive(leaver, { type: 'leave' });
  rooms.tick();
  assert.equal(absent(3).standIn, true);

  /* While everyone is gone, nothing happens. Whoever is back first does not lose the others at once. */
  for (const device of [first, other, extra]) rooms.left(device);
  now += STAND_IN_AFTER * 2;
  rooms.tick();
  rooms.receive(first, { type: 'join', code: room, key: keyOf(1), name: 'P1' });
  rooms.tick();
  assert.equal(first.view.phase, 'claims');
  assert.equal(absent(2).standIn, false);
  now += STAND_IN_AFTER;
  rooms.tick();
  assert.equal(absent(2).standIn, true);
  assert.equal(absent(4).standIn, true);
}

/* ---------- The real server ---------- */
const PORT = 18_499;
const server = spawn(process.execPath, [path.join(import.meta.dirname, '../server/main.ts')], {
  env: { ...process.env, ROOM_PORT: String(PORT) },
  stdio: 'inherit',
});
try {
  const address = `http://127.0.0.1:${PORT}/room`;
  for (let i = 0; ; i++) {
    const status = await fetch(address).then(
      (r) => r.status,
      () => 0,
    );
    if (status === 204) break;
    assert.ok(i < 50, 'the server does not start');
    await wait(100);
  }
  const open = (origin?: string) => new WebSocket(address.replace('http', 'ws'), { origin });
  const foreign = open('https://example.com');
  await new Promise((done) => foreign.once('error', done));
  const socket = open();
  await new Promise((done) => socket.once('open', done));
  const answer = new Promise((done) =>
    socket.once('message', (x) => done((x as Buffer).toString())),
  );
  socket.send(JSON.stringify({ type: 'create', key: keyOf(1), name: 'P1' }));
  assert.match(String(await answer), /"phase":"lobby"/);
  const closed = new Promise((done) => socket.once('close', done));
  socket.send('nonsense');
  assert.equal(await closed, 1008);
} finally {
  server.kill();
}
console.log('Rooms: all fine');
