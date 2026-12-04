// Two devices over the real server (Node 22's WebSocket): they join, pick, get ready, play, and each sees the other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameServer } from '../server.js';
import { RoomNet } from '../public/net.js';
import { PHASE, POSE, GROUP, isCode, pickMessage, readyMessage, startMessage, stateMessage } from '../shared/protocol.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// how: { mode: GROUP.NEW } or { mode: GROUP.JOIN, code }, or { local: true } (no server)
function device(port, how) {
  const d = { last: null, id: 0, code: '', kicked: '' };
  d.net = new RoomNet({ welcome: (w) => { d.id = w.id; d.code = w.code; }, snapshot: (r) => { d.last = d.net.readSnap(r); }, event: () => {}, kicked: (why) => { d.kicked = why; } });
  d.net.url = () => `ws://127.0.0.1:${port}/ws`;
  d.net.open(how);
  return d;
}
async function until(f, ms = 4000) { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timed out'); await sleep(20); } }

test('two devices play together', { timeout: 15000 }, async () => {
  const srv = await createGameServer({ port: 0, host: '127.0.0.1' });
  const a = device(srv.port, { mode: GROUP.NEW });
  await until(() => a.code);
  assert.ok(isCode(a.code));
  const b = device(srv.port, { mode: GROUP.JOIN, code: a.code });
  try {
    await until(() => a.last && b.last);
    assert.equal(b.code, a.code);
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

test('groups are apart, and a wrong code is told so', { timeout: 15000 }, async () => {
  const srv = await createGameServer({ port: 0, host: '127.0.0.1' });
  const a = device(srv.port, { mode: GROUP.NEW }), b = device(srv.port, { mode: GROUP.NEW });
  try {
    await until(() => a.last && b.last);
    assert.notEqual(a.code, b.code);
    assert.equal(srv.groups.rooms.size, 2);
    assert.equal(a.last.players.size, 1);
    const free = ['000', '111', '222', '333'].find((c) => !srv.groups.rooms.has(c));
    const c = device(srv.port, { mode: GROUP.JOIN, code: free });
    await until(() => c.kicked);
    assert.equal(c.kicked, 'nocode');
    c.net.close();
  } finally { a.net.close(); b.net.close(); await srv.close(); }
});

test('alone, the room runs right here: no server', { timeout: 10000 }, async () => {
  const d = device(1, { local: true });
  try {
    await until(() => d.last);
    assert.equal(d.code, '');
    d.net.send(pickMessage(2)); d.net.send(readyMessage(true)); d.net.send(startMessage());
    await until(() => d.last.phase === PHASE.PLAY, 6000);
    assert.equal(d.last.players.get(d.id).char, 2);
  } finally { d.net.close(); }
});
