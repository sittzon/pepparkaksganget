// Pepparkaksgänget server: fieldkit's static host (brotli / gzip, ETags, a generated service worker whose version is
// a hash of every asset, so a deploy updates installed copies) for the game in public/ and the browser parts of
// fieldkit, and the groups: a shared room each (shared/room.js), named by a code of three pictures, that the players'
// devices join over a WebSocket at /ws. (Playing alone needs none of it: the page runs its own room.)
//
//   node server.js                 PORT (8080), HOST (0.0.0.0), DEV=1 to read files from disk on every request,
//                                  PUBLIC_URL the address other devices open (shown in the lobby; for a container),
//                                  MAX_GROUPS (40) groups at once
//   createGameServer({ port: 0 })  tests: resolves once listening, with close()
import http from 'node:http';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStaticHost } from './fieldkit/server/static.js';
import { sendJson, requestPath, lanAddresses, fromLoopback } from './fieldkit/server/http.js';
import { attachWebSockets } from './fieldkit/server/sockets.js';
import { startLoop } from './fieldkit/server/loop.js';
import { Writer } from './fieldkit/wire/codec.js';
import { Room } from './shared/room.js';
import { LEVELS } from './shared/levels.js';
import { TICK_RATE, MAX_DEVICES, PHASE, VERSION, S, GROUP, CODE_PICTURES, isCode, randomCode, readHello } from './shared/protocol.js';

const HERE = dirname(fileURLToPath(import.meta.url)), ENGINE = join(HERE, 'fieldkit');
// only the engine folders the page imports, so the service worker doesn't download the rest (server/: the page's own
// room, for playing alone, uses its snapshot session)
const ENGINE_PARTS = ['core', 'wire', 'client', 'audio', 'input', 'gfx', 'server'];
const EMPTY_MS = 3 * 60 * 1000;   // a group nobody is in is kept this long (a reload, the Wi-Fi gone a while)

// The groups: a Room each, by code. A device's first message (hello) says which: one to join, or a new one.
export class Groups {
  constructor({ log = () => {}, max = 40 } = {}) { this.log = log; this.max = max; this.rooms = new Map(); this.bytesGone = 0; }
  get players() { let n = 0; for (const r of this.rooms.values()) n += r.players.size; return n; }
  get bytesTotal() { let n = this.bytesGone; for (const r of this.rooms.values()) n += r.stats.bytesTotal; return n; }
  connect(conn) {
    const kick = (why, code) => { conn.send(new Writer(16).u8(S.KICK).str(why).bytes()); conn.close(code, why); };
    conn.once('message', (data, binary) => {
      let h = null;
      try { h = binary ? readHello(data) : null; } catch { /* not one */ }
      if (!h) return conn.close(4001, 'expected hello');
      if (h.version !== VERSION) return kick('old', 4002);
      const room = h.mode === GROUP.NEW ? this.create() : isCode(h.code) ? this.rooms.get(h.code) : null;
      if (!room) return kick(h.mode === GROUP.NEW ? 'busy' : 'nocode', 4004);
      room.connect(conn, data);
    });
  }
  create() {
    if (this.rooms.size >= this.max) return null;
    let code = randomCode();
    for (let i = 0; this.rooms.has(code) && i < 200; i++) code = randomCode();
    if (this.rooms.has(code)) return null;
    const room = new Room({ log: this.log, code });
    this.rooms.set(code, room);
    this.log(`[groups] new ${[...code].map((d) => CODE_PICTURES[d]).join(' ')} (${this.rooms.size} now)`);
    return room;
  }
  update() {
    const now = Date.now();
    for (const [code, room] of this.rooms) {
      room.update();
      if (room.players.size) { room.emptySince = 0; continue; }
      if (!room.emptySince) room.emptySince = now;
      else if (now - room.emptySince > EMPTY_MS) { this.bytesGone += room.stats.bytesTotal; this.rooms.delete(code); }
    }
  }
}

// connect-src names ws: and wss:, as Safari before 15.4 doesn't count a WebSocket to this same host as 'self' (an iPad
// Air 2 then refused every connection and said it was reconnecting for ever)
const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws: wss:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export function createGameServer({ port = 8080, host = '0.0.0.0', dev = false, publicUrl = '', maxGroups = 40, log = () => {} } = {}) {
  const groups = new Groups({ log, max: maxGroups });
  const statics = createStaticHost({
    mounts: [...ENGINE_PARTS.map((d) => [`/fieldkit/${d}/`, join(ENGINE, d)]), ['/shared/', join(HERE, 'shared')], ['/', join(HERE, 'public')]],
    dev, log, headers: SECURITY_HEADERS,
    // (the sound files, 8 MB with the music, are fetched when first played, not all before the game can start)
    sw: { name: 'pepparkaksganget', bypass: ['/healthz', '/api', '/ws'], lazy: ['/sounds/'] },
  });
  const server = http.createServer((req, res) => {
    const pathname = requestPath(req);
    if (pathname === null) { res.writeHead(400); return res.end(); }
    if (pathname === '/healthz') return sendJson(res, 200, { ok: true });
    // where the other devices on the home network open the game, and how many are in
    // (in a container the server only sees its own network: PUBLIC_URL is the address the other devices use)
    if (pathname === '/api/lan') return sendJson(res, 200, { addresses: [...(publicUrl ? [publicUrl] : []), ...lanAddresses(server.address().port).map((a) => a.url)], players: groups.players, groups: groups.rooms.size });
    // development only, from this machine: every group jumps straight to a level, or the finale (one past the last)
    if (dev && pathname === '/api/dev/level' && fromLoopback(req)) {
      const n = Number(new URL(req.url, 'http://x').searchParams.get('n')) | 0;
      for (const room of groups.rooms.values()) { if (n >= LEVELS.length) room.setPhase(PHASE.FINALE); else room.startLevel(Math.max(0, n)); }
      return sendJson(res, 200, { level: n });
    }
    statics.serve(req, res, pathname);
  });
  // (a family's devices often share one address behind the router)
  const sockets = attachWebSockets(server, { path: '/ws', maxPerIp: MAX_DEVICES + 2, onConnection: (ws) => groups.connect(ws) });
  const loop = startLoop({ rate: TICK_RATE, step: () => groups.update(), bytes: () => groups.bytesTotal, log });
  return new Promise((resolve) => server.listen(port, host, () => resolve({
    server, groups, port: server.address().port,
    close: () => new Promise((done) => { loop.stop(); for (const c of sockets.conns) c.terminate(); server.closeAllConnections?.(); server.close(done); }),
  })));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT) || 8080;
  const { close } = await createGameServer({ port, host: process.env.HOST || '0.0.0.0', dev: !!process.env.DEV, publicUrl: process.env.PUBLIC_URL || '', maxGroups: Number(process.env.MAX_GROUPS) || 40, log: console.log });
  console.log(`[pepparkaksgänget] http://localhost:${port}`);
  for (const a of lanAddresses(port)) console.log(`[pepparkaksgänget] on the network: ${a.url}`);
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => close().then(() => process.exit(0)));
}
