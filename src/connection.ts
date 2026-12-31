/* The connection to the game server. Comes back by itself with the same key, so nobody loses their seat. */
import type { Garden } from './garden.ts';
import {
  type ClientMessage,
  HEARTBEAT_SECONDS,
  parse,
  type Problem,
  ROOM_PATH,
  type ServerMessage,
  type View,
} from './messages.ts';
import { sure } from './sure.ts';

/* Seconds between two attempts */
const PAUSES = [0.5, 1, 2, 4, 8];
/* Longer than this without a word, and the connection is dead even if the browser has not noticed */
const SILENCE = 2.5 * HEARTBEAT_SECONDS * 1000;

interface Options {
  key: string;
  name: string;
  garden: Garden;
  /* Without one, a new round is opened */
  code?: string;
  onView: (view: View) => void;
  onProblem: (problem: Problem) => void;
  onLost: () => void;
}

export class Connection {
  #options: Options;
  #code: string | undefined;
  #socket: WebSocket | undefined;
  #heardAt = 0;
  #failures = 0;
  #retry: ReturnType<typeof setTimeout> | undefined;
  #watch: ReturnType<typeof setInterval>;

  constructor(options: Options) {
    this.#options = options;
    this.#code = options.code;
    this.#watch = setInterval(this.#check, 5000);
    addEventListener('online', this.#check);
    document.addEventListener('visibilitychange', this.#check);
    this.#connect();
  }

  send(message: ClientMessage) {
    if (this.#socket?.readyState === WebSocket.OPEN) this.#socket.send(JSON.stringify(message));
  }
  leave() {
    this.send({ type: 'leave' });
    this.#stop();
  }

  #stop() {
    clearInterval(this.#watch);
    removeEventListener('online', this.#check);
    document.removeEventListener('visibilitychange', this.#check);
    this.#drop();
  }
  #drop() {
    clearTimeout(this.#retry);
    this.#retry = undefined;
    const socket = this.#socket;
    this.#socket = undefined;
    if (!socket) return;
    socket.onopen = socket.onmessage = socket.onclose = null;
    socket.close();
  }

  #connect() {
    this.#drop();
    const url = new URL(ROOM_PATH, document.baseURI);
    url.hash = '';
    const socket = new WebSocket(url.href.replace(/^http/, 'ws'));
    this.#socket = socket;
    this.#heardAt = Date.now();
    const { key, name, garden } = this.#options;
    socket.onopen = () =>
      this.send(
        this.#code
          ? { type: 'join', code: this.#code, key, name, garden }
          : { type: 'create', key, name, garden },
      );
    socket.onmessage = (e) => this.#hear(String(e.data));
    socket.onclose = () => this.#fail();
  }

  #hear(text: string) {
    /* From the own server with the same version, so its shape is certain */
    const message = parse(text) as ServerMessage | undefined;
    if (!message) return;
    this.#heardAt = Date.now();
    if (message.type === 'view') {
      this.#failures = 0;
      this.#code = message.view.code;
      this.#options.onView(message.view);
    } else {
      this.#stop();
      this.#options.onProblem(message.problem);
    }
  }

  #fail() {
    this.#drop();
    this.#options.onLost();
    const pause = sure(PAUSES[Math.min(this.#failures++, PAUSES.length - 1)]);
    this.#retry = setTimeout(() => this.#connect(), pause * 1000);
  }

  /* Also right after a phone was unlocked, when the old connection often only looks alive */
  #check = (e?: Event) => {
    if (document.hidden) return;
    if (this.#socket ? Date.now() - this.#heardAt > SILENCE : e) this.#connect();
  };
}
