// Two devices over the real server (Node 22's WebSocket): they join, pick, get ready, play, and each sees the other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameServer } from '../server.js';
import { RoomNet } from '../public/net.js';
import { PHASE, POSE, pickMessage, readyMessage, startMessage, stateMessage } from '../shared/protocol.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function device(port) {
  const d = { last: null, id: 0 };
  d.net = new RoomNet({ welcome: (w) => { d.id = w.id; }, snapshot: (r) => { d.last = d.net.readSnap(r); }, event: () => {}, kicked: () => {} });
  d.net.url = () => `ws://127.0.0.1:${port}/ws`;
  d.net.connect('');
  return d;
}
async function until(f, ms = 4000) { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timed out'); await sleep(20); } }

test('two devices play together', { timeout: 15000 }, async () => {
  const srv = await createGameServer({ port: 0, host: '127.0.0.1' });
  const a = device(srv.port), b = device(srv.port);
  try {
    await until(() => a.last && b.last);
    a.net.send(pickMessage(0)); b.net.send(pickMessage(1));
    a.net.send(readyMessage(true)); b.net.send(readyMessage(true));
    a.net.send(startMessage()); b.net.send(startMessage());
    await until(() => a.last.phase === PHASE.PLAY, 6000);
    const round = a.last.round;
    a.net.send(stateMessage({ round, x: 7.5, y: 2, vx: 3, vy: 0, grounded: true, facing: 1, pose: POSE.PLAY, on: 0, ox: 0, push: 0 }));
    await until(() => { const p = b.last.players.get(a.id); return p && p.pose === POSE.PLAY && Math.abs(p.x - 7.5) < 0.05; });
    assert.equal(b.last.players.get(a.id).char, 0);
  } finally { a.net.close(); b.net.close(); await srv.close(); }
});
