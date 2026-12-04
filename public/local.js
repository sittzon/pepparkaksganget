// Playing alone: the whole room (shared/room.js, the same one the server keeps per group) runs here in the page, behind
// something shaped like a WebSocket for RoomNet. No server, so it plays offline (the service worker has the files) and
// without any lag. The room ticks at the server's 20 Hz on a timer, catching up a few ticks after a slow frame.
import { Room } from '../shared/room.js';
import { TICK_MS } from '../shared/protocol.js';

export class LocalSocket {
  constructor() {
    this.readyState = 0; this.bufferedAmount = 0; this.binaryType = 'arraybuffer';
    this.onopen = null; this.onmessage = null; this.onclose = null;
    const listeners = { message: [], close: [] };
    // the room's side: what the server's sockets look like to it
    this.conn = {
      open: true, bufferedAmount: 0,
      on: (kind, f) => { listeners[kind]?.push(f); },
      once: (kind, f) => { const g = (...a) => { listeners[kind] = listeners[kind].filter((h) => h !== g); f(...a); }; listeners[kind]?.push(g); },
      // (a copy of its own, a tick later than the room's write: the room reuses its buffers)
      send: (bytes) => { if (this.readyState !== 1) return; const data = bytes.slice().buffer; queueMicrotask(() => { if (this.readyState === 1) this.onmessage?.({ data }); }); },
      close: () => this.close(),
      terminate: () => this.close(),
    };
    this.listeners = listeners;
    this.room = new Room();
    this.room.connect(this.conn);
    this.next = performance.now();
    this.timer = setInterval(() => this.tick(), TICK_MS / 2);
    setTimeout(() => { if (this.readyState !== 0) return; this.readyState = 1; this.onopen?.(); }, 0);
  }
  tick() {
    const now = performance.now();
    if (now - this.next > 1000) this.next = now;   // (a hidden tab: the room waited too)
    for (let n = 0; now >= this.next && n < 4; n++) { this.room.update(); this.next += TICK_MS; }
  }
  send(bytes) {
    if (this.readyState !== 1) return;
    const data = bytes.slice();
    for (const f of this.listeners.message) f(data, true);
  }
  close() {
    if (this.readyState === 3) return;
    this.readyState = 3; this.conn.open = false;
    clearInterval(this.timer);
    for (const f of this.listeners.close) f();
    this.onclose?.({ code: 1000, reason: '' });
  }
}
