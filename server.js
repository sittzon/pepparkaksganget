// Pepparkaksgänget server: fieldkit's static host (brotli / gzip, ETags, a generated service worker whose version is
// a hash of every asset, so a deploy updates installed copies) for the game in public/ and the browser parts of
// fieldkit, and the shared room (room.js) that the players' devices join over a WebSocket at /ws.
//
//   node server.js                 PORT (8080), HOST (0.0.0.0), DEV=1 to read files from disk on every request,
//                                  PUBLIC_URL the address other devices open (shown in the lobby; for a container)
//   createGameServer({ port: 0 })  tests: resolves once listening, with close()
import http from 'node:http';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStaticHost } from './fieldkit/server/static.js';
import { sendJson, requestPath, lanAddresses, fromLoopback } from './fieldkit/server/http.js';
import { attachWebSockets } from './fieldkit/server/sockets.js';
import { startLoop } from './fieldkit/server/loop.js';
import { Room } from './room.js';
import { LEVELS } from './shared/levels.js';
import { TICK_RATE, MAX_DEVICES, PHASE } from './shared/protocol.js';

const HERE = dirname(fileURLToPath(import.meta.url)), ENGINE = join(HERE, 'fieldkit');
// only the engine folders the page imports, so the service worker doesn't download the rest
const ENGINE_PARTS = ['core', 'wire', 'client', 'audio', 'input', 'gfx'];

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export function createGameServer({ port = 8080, host = '0.0.0.0', dev = false, publicUrl = '', log = () => {} } = {}) {
  const room = new Room({ log });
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
    if (pathname === '/api/lan') return sendJson(res, 200, { addresses: [...(publicUrl ? [publicUrl] : []), ...lanAddresses(server.address().port).map((a) => a.url)], players: room.players.size });
    // development only, from this machine: jump straight to a level, or the finale (one past the last level)
    if (dev && pathname === '/api/dev/level' && fromLoopback(req)) {
      const n = Number(new URL(req.url, 'http://x').searchParams.get('n')) | 0;
      if (n >= LEVELS.length) room.setPhase(PHASE.FINALE); else room.startLevel(Math.max(0, n));
      return sendJson(res, 200, { level: n });
    }
    statics.serve(req, res, pathname);
  });
  // (a family's devices often share one address behind the router)
  const sockets = attachWebSockets(server, { path: '/ws', maxPerIp: MAX_DEVICES + 2, onConnection: (ws) => room.connect(ws) });
  const loop = startLoop({ rate: TICK_RATE, step: () => room.update(), bytes: () => room.stats.bytesTotal, log });
  return new Promise((resolve) => server.listen(port, host, () => resolve({
    server, room, port: server.address().port,
    close: () => new Promise((done) => { loop.stop(); for (const c of sockets.conns) c.terminate(); server.closeAllConnections?.(); server.close(done); }),
  })));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT) || 8080;
  const { close } = await createGameServer({ port, host: process.env.HOST || '0.0.0.0', dev: !!process.env.DEV, publicUrl: process.env.PUBLIC_URL || '', log: console.log });
  console.log(`[pepparkaksgänget] http://localhost:${port}`);
  for (const a of lanAddresses(port)) console.log(`[pepparkaksgänget] on the network: ${a.url}`);
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => close().then(() => process.exit(0)));
}
