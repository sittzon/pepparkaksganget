// The room, with fake connections: the lobby (one man each, ready, the count), the shared sprinkle jar, the coloured
// button and its owner, the sugar cube, the baubles and the light bridge, the goal that needs everyone, the levels
// in a row and the finale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../shared/room.js';
import { Reader, Writer } from '../fieldkit/wire/codec.js';
import { VERSION, C, S, PHASE, POSE, FLAG, TICK_RATE, COUNT_SECONDS, CLEAR_SECONDS, helloMessage, pickMessage, readyMessage, startMessage, grabMessage, stateMessage, againMessage, outfitMessage } from '../shared/protocol.js';
import { LEVELS } from '../shared/levels.js';
const TREE = LEVELS.findIndex((l) => l.key === 'tree'), TABLE = LEVELS.findIndex((l) => l.key === 'table');

class FakeConn {
  constructor() { this.h = {}; this.sent = []; this.open = true; this.bufferedAmount = 0; }
  on(k, f) { this.h[k] = f; }
  send(b) { this.sent.push(new Uint8Array(b)); }
  close() { this.open = false; this.h.close?.(); }
  terminate() { this.close(); }
  msg(bytes) { this.h.message(bytes, true); }
}
function join(room) {
  const c = new FakeConn(); room.connect(c); c.msg(helloMessage(''));
  const w = new Reader(c.sent.find((b) => b[0] === S.WELCOME)); w.u8();
  return { c, id: w.u8() };
}
const ticks = (room, n) => { for (let i = 0; i < n; i++) room.update(); };
const at = (p, round, x, y, extra = {}) => p.c.msg(stateMessage({ round, x, y, vx: 0, vy: 0, grounded: true, facing: 1, pose: POSE.PLAY, on: 0, ox: 0, push: 0, ...extra }));
function start(room, chars) {
  const ps = chars.map((ch) => { const p = join(room); p.c.msg(pickMessage(ch)); p.c.msg(readyMessage(true)); p.c.msg(startMessage()); return p; });
  ticks(room, COUNT_SECONDS * TICK_RATE + 2);
  assert.equal(room.phase, PHASE.PLAY);
  return ps;
}

test('the lobby: one man each, and the count starts when everyone is ready', () => {
  const room = new Room();
  const a = join(room), b = join(room);
  a.c.msg(pickMessage(0)); b.c.msg(pickMessage(0));
  assert.equal(room.players.get(a.id).char, 0);
  assert.equal(room.players.get(b.id).char, -1, 'Kanel was taken');
  b.c.msg(pickMessage(2)); b.c.msg(outfitMessage({ hat: 1, eyes: 3, face: 2 }));
  assert.deepEqual(room.players.get(b.id).outfit, { hat: 1, eyes: 3, face: 2 });
  a.c.msg(readyMessage(true)); a.c.msg(startMessage()); ticks(room, 2);
  assert.equal(room.phase, PHASE.LOBBY, 'waits for the other');
  b.c.msg(readyMessage(true)); b.c.msg(startMessage()); ticks(room, 2);
  assert.equal(room.phase, PHASE.COUNT);
  b.c.msg(readyMessage(false)); ticks(room, 1);
  assert.equal(room.phase, PHASE.LOBBY, 'back to the wardrobe stops the count');
  b.c.msg(readyMessage(true)); b.c.msg(startMessage()); ticks(room, COUNT_SECONDS * TICK_RATE + 2);
  assert.equal(room.phase, PHASE.PLAY); assert.equal(room.level, 0);
});

test('a fourth device can join and watch; past eight the room is full; an old page is told to reload', async () => {
  const { MAX_DEVICES } = await import('../shared/protocol.js');
  const room = new Room();
  const ps = [0, 1, 2].map((ch) => { const p = join(room); p.c.msg(pickMessage(ch)); p.c.msg(readyMessage(true)); p.c.msg(startMessage()); return p; });
  const watcher = join(room);
  assert.ok(room.players.has(watcher.id));
  ticks(room, 2);
  assert.equal(room.phase, PHASE.COUNT, 'a device without a man holds nobody up');
  for (let i = 4; i < MAX_DEVICES; i++) join(room);
  void ps;
  const c = new FakeConn(); room.connect(c); c.msg(helloMessage(''));
  assert.equal(c.sent[0][0], S.KICK);
  const old = new FakeConn(); room.connect(old); old.msg(new Writer(8).u8(C.HELLO).u8(VERSION + 1).str('').bytes());
  assert.equal(old.sent[0][0], S.KICK);
});

test('sprinkles go in one shared jar, each only once', () => {
  const room = new Room();
  const [a, b] = start(room, [0, 1]);
  a.c.msg(grabMessage(room.round, 3)); b.c.msg(grabMessage(room.round, 3)); b.c.msg(grabMessage(room.round, 4));
  b.c.msg(grabMessage(room.round + 1, 5));   // (an old level's)
  assert.equal(room.bank, 2);
});

test('the goal opens only when everyone playing stands in it, then the next level', () => {
  const room = new Room();
  const [a, b] = start(room, [0, 2]);
  const g = LEVELS[0].goal;
  at(a, room.round, g.x, g.y); ticks(room, 2);
  assert.equal(room.phase, PHASE.PLAY);
  at(b, room.round, g.x - 1, g.y); ticks(room, 2);
  assert.equal(room.phase, PHASE.CLEAR);
  assert.ok(room.flags & FLAG.OPEN);
  ticks(room, CLEAR_SECONDS * TICK_RATE + 1);
  assert.equal(room.phase, PHASE.PLAY); assert.equal(room.level, 1);
});

test('the pantry button: only its owner presses it, it drops the ladder; the cube is pushed', () => {
  const room = new Room();
  const ps = start(room, [0, 1, 2]);
  room.startLevel(1);
  const L = LEVELS[1], owner = room.owner, other = ps.find((_, i) => i !== owner);
  at(other, room.round, L.button.x, L.button.y); ticks(room, 2);
  assert.ok(!(room.flags & FLAG.LADDER), 'not by another tie');
  at(ps[owner], room.round, L.button.x, L.button.y); ticks(room, 2);
  assert.ok(room.flags & FLAG.LADDER);
  // push the cube from its left side for a second
  const x0 = room.cubeX;
  for (let i = 0; i < TICK_RATE; i++) { at(other, room.round, room.cubeX - L.cube.s / 2 - 0.4, L.cube.y, { push: 1 }); room.update(); }
  assert.ok(room.cubeX > x0 + 1.5, `cube moved ${x0} -> ${room.cubeX}`);
  // the next time the pantry is played, someone else's tie
  const first = room.owner; room.startLevel(1); assert.notEqual(room.owner, first);
});

test('alone in the pantry, the ladder is down already', () => {
  const room = new Room();
  start(room, [1]); room.startLevel(1); ticks(room, 1);
  assert.ok(room.flags & FLAG.LADDER);
});

test('the tree: each lights his own bauble, then the star and the bridge; absent ties are lit already', () => {
  const room = new Room();
  const [a, b] = start(room, [0, 2]);
  room.startLevel(TREE); ticks(room, 1);
  const L = LEVELS[TREE];
  assert.ok(room.flags & FLAG.LIT1, "Ingefära isn't playing: his is lit");
  const kb = L.baubles[0], nb = L.baubles[2];
  at(b, room.round, kb.x, kb.y - 0.6); ticks(room, 2);
  assert.ok(!(room.flags & FLAG.LIT0), "not Nejlika on Kanel's");
  at(a, room.round, kb.x, kb.y - 0.6); at(b, room.round, nb.x, nb.y - 0.6); ticks(room, 2);
  assert.ok(room.flags & FLAG.STAR);
  ticks(room, 3 * TICK_RATE);
  assert.equal(room.bridge, 1);
  at(a, room.round, L.goal.x, L.goal.y); at(b, room.round, L.goal.x + 0.8, L.goal.y); ticks(room, 2);
  assert.equal(room.phase, PHASE.CLEAR);
  ticks(room, CLEAR_SECONDS * TICK_RATE + 1);
  assert.equal(room.level, LEVELS.findIndex((l) => l.key === 'house'), 'on to the gingerbread house');
  room.setPhase(PHASE.FINALE);
  a.c.msg(againMessage()); ticks(room, 1);
  assert.equal(room.phase, PHASE.LOBBY);
});

test('everyone leaving sends the room back to the lobby', async () => {
  const room = new Room();
  const [a] = start(room, [0]);
  a.c.close();
  room.players.clear(); ticks(room, 1);
  assert.equal(room.phase, PHASE.LOBBY);
});

test('the pig: found by touching him once he is hidden, worth bonus sprinkles, found only once', async () => {
  const { pigHiddenAt, pigSpot } = await import('../shared/levels.js');
  const { PIG_BONUS } = await import('../shared/protocol.js');
  const room = new Room();
  const [a, b] = start(room, [0, 1]);
  const L = LEVELS[0], [sx, sy] = pigSpot(L);
  at(a, room.round, sx, sy); ticks(room, 2);
  assert.ok(!(room.flags & FLAG.PIG), 'still on his way from the stove');
  ticks(room, Math.ceil(pigHiddenAt(L) * TICK_RATE));
  assert.ok(room.flags & FLAG.PIG);
  assert.equal(room.bank, PIG_BONUS);
  at(b, room.round, sx, sy); ticks(room, 2);
  assert.equal(room.bank, PIG_BONUS);
  for (const i of [1, 2, 3, 4, 5]) { room.startLevel(i); assert.ok(!(room.flags & FLAG.PIG), 'hiding again in the next level'); }
});

test('the Christmas table: the ladle throws, buttons tip the candy cane and drop the ladder, the scale lifts', async () => {
  const { PAN_LEFT, PAN_RIGHT } = await import('../shared/levels.js');
  const room = new Room();
  const [a, b, c] = start(room, [0, 1, 2]);
  room.startLevel(TABLE); ticks(room, 1);
  const L = LEVELS[TABLE], cat = L.catapult;
  const launched = () => b.c.sent.some((m) => { if (m[0] !== S.EVENTS) return false; const r = new Reader(m); r.u8(); r.u32(); for (let n = r.u16(); n > 0; n--) { const k = r.u8(); const ch = r.u8(); if (k === 10 && ch === 1) return true; } return false; });
  at(b, room.round, (cat.bowl[0] + cat.bowl[1]) / 2, cat.bowl[2]); ticks(room, 2);
  at(a, room.round, 14.3, 2); ticks(room, 1);
  assert.ok(!launched(), 'nobody on the handle yet');
  at(a, room.round, 14.3, cat.handle[2]); ticks(room, 2);
  assert.ok(launched(), 'landing on the handle throws the one in the bowl');
  // the button on the cake stand tips the candy cane
  const w0 = L.switches[0]; at(b, room.round, w0.x, w0.y); ticks(room, 2);
  assert.equal(room.sw[0], 1);
  // the scale: one on the left pan lifts halfway, two all the way
  at(a, room.round, 22.5, L.scale.y, { on: PAN_LEFT }); at(c, room.round, 25.7, L.scale.y, { on: PAN_RIGHT }); ticks(room, 2 * TICK_RATE);
  assert.equal(room.lift, 0.5);
  at(b, room.round, 22.9, L.scale.y, { on: PAN_LEFT }); ticks(room, 2 * TICK_RATE);
  assert.equal(room.lift, 1);
  const w1 = L.switches[1]; at(c, room.round, w1.x, w1.y); ticks(room, 2);
  assert.equal(room.sw[1], 1);
});

test('the Christmas table with fewer: the goat and the tomte weigh the scale', async () => {
  const room = new Room();
  const [a] = start(room, [2]);
  room.startLevel(TABLE); ticks(room, 2 * TICK_RATE);
  assert.equal(room.lift, 0, 'nobody on the right pan: it stays down, to be stepped on');
  const { PAN_RIGHT } = await import('../shared/levels.js');
  at(a, room.round, 25.7, LEVELS[TABLE].scale.y, { on: PAN_RIGHT }); ticks(room, 2 * TICK_RATE);
  assert.equal(room.lift, 1, 'alone: the goat and the tomte on the left pan lift him');
  at(a, room.round, 3, 2); ticks(room, 2 * TICK_RATE);
  assert.equal(room.lift, 0, 'off it: down again');
  const cat = LEVELS[TABLE].catapult;
  at(a, room.round, (cat.bowl[0] + cat.bowl[1]) / 2, cat.bowl[2]);
  const n = a.c.sent.length; ticks(room, 2 * TICK_RATE);
  assert.ok(!a.c.sent.slice(n).some((m) => m[0] === S.EVENTS), 'standing still throws nobody (alone, jumping does: on the device)');
});

test('the window sill: the walkway switches work only while held, candles light, the window opens', () => {
  const WIN = LEVELS.findIndex((l) => l.key === 'window'), L = LEVELS[WIN];
  const room = new Room();
  const [a, b] = start(room, [0, 1]);
  room.startLevel(WIN); ticks(room, 1);
  const [s0, s1] = L.switches;
  at(a, room.round, s0.x, s0.y); ticks(room, 1);
  assert.equal(room.sw[0], 1, 'held');
  at(a, room.round, 3, 2); ticks(room, 1);
  assert.equal(room.sw[0], 0, 'let go');
  at(b, room.round, s1.x, s1.y); ticks(room, 1);
  assert.equal(room.sw[1], 1);
  // the candles, one by one: the window opens after the last
  L.switches.forEach((w, i) => {
    if (!w.candle) return;
    assert.ok(!(room.flags & FLAG.STAR), 'not open yet');
    at(a, room.round, w.x, w.y - 0.8); ticks(room, 1);
    assert.equal(room.sw[i], 1);
  });
  assert.ok(room.flags & FLAG.STAR, 'the window opens');
});

test('the window sill alone: the goat holds the first switch, the tomte lights the top candle', () => {
  const WIN = LEVELS.findIndex((l) => l.key === 'window'), L = LEVELS[WIN];
  const room = new Room();
  const [a] = start(room, [2]);
  room.startLevel(WIN); ticks(room, 1);
  assert.equal(room.sw[0], 1);
  const first = L.switches.findIndex((w) => w.candle), top = first + L.helpers.light;
  L.switches.forEach((w, i) => { if (w.candle && i !== top) { at(a, room.round, w.x, w.y - 0.8); ticks(room, 1); } });
  ticks(room, 1);
  assert.equal(room.sw[top], 1);
  assert.ok(room.flags & FLAG.STAR);
});

test('the gingerbread house: gumdrops carried to the roof, windows lit, the cane carried by two, then the door', async () => {
  const { HOUSE } = await import('../shared/levels.js');
  const HI = LEVELS.findIndex((l) => l.key === 'house'), L = LEVELS[HI], H = L.house;
  const room = new Room();
  const ps = start(room, [0, 1, 2]);
  room.startLevel(HI); ticks(room, 1);
  // Kanel's gumdrop: not Nejlika's to pick up; Kanel picks it up and takes it to his spot
  const g = H.gums[0];
  at(ps[2], room.round, g.home[0], g.home[1]); ticks(room, 1);
  assert.equal(room.sw[HOUSE.GUM], 0);
  at(ps[0], room.round, g.home[0], g.home[1]); ticks(room, 1);
  assert.equal(room.sw[HOUSE.GUM], HOUSE.CARRIED);
  at(ps[0], room.round, 3, 2, { pose: POSE.BUBBLE }); ticks(room, 1);
  assert.equal(room.sw[HOUSE.GUM], 0, 'a bubble drops it');
  at(ps[0], room.round, g.home[0], g.home[1]); ticks(room, 1);
  at(ps[0], room.round, g.spot[0], g.spot[1]); ticks(room, 1);
  assert.equal(room.sw[HOUSE.GUM], HOUSE.PLACED);
  // the cane: one alone can't move it; one at each end walking together can
  const c = H.cane, x0 = c.x;
  at(ps[1], room.round, x0 + c.len / 2, 2); ticks(room, 1);
  at(ps[1], room.round, x0 + c.len / 2 + 0.8, 2); ticks(room, 1);
  assert.equal(room.sw[HOUSE.CANE_X] / 8, x0, 'not alone');
  at(ps[2], room.round, 28, 2);   // (out of the way)
  let l = x0 - c.len / 2, r = x0 + c.len / 2;
  for (let i = 0; i < 60 && !room.sw[HOUSE.CANE_DONE]; i++) { at(ps[0], room.round, l, 2); at(ps[1], room.round, r, 2); room.update(); l += 0.25; r += 0.25; }
  assert.equal(room.sw[HOUSE.CANE_DONE], 1);
  // the rest, then everyone at the door
  H.gums.slice(1).forEach((gg) => { const p = ps[gg.tie]; at(p, room.round, gg.home[0], gg.home[1]); ticks(room, 1); at(p, room.round, gg.spot[0], gg.spot[1]); ticks(room, 1); });
  const door = L.goal;
  ps.forEach((p, i) => at(p, room.round, door.x - 0.8 + i * 0.8, door.y)); ticks(room, 2);
  assert.equal(room.phase, PHASE.PLAY, 'the windows are still dark');
  H.windows.forEach((w) => { at(ps[w.tie], room.round, w.x, w.y - 0.8); ticks(room, 1); });
  assert.ok(room.flags & FLAG.STAR, 'the house lights up');
  ps.forEach((p, i) => at(p, room.round, door.x - 0.8 + i * 0.8, door.y)); ticks(room, 2);
  assert.equal(room.phase, PHASE.CLEAR);
  ticks(room, CLEAR_SECONDS * TICK_RATE + 1);
  assert.equal(room.phase, PHASE.FINALE);
});

test('the gingerbread house alone: the tomte holds the cane, the others are done already', async () => {
  const { HOUSE } = await import('../shared/levels.js');
  const HI = LEVELS.findIndex((l) => l.key === 'house'), H = LEVELS[HI].house;
  const room = new Room();
  const [a] = start(room, [1]);
  room.startLevel(HI); ticks(room, 1);
  assert.equal(room.sw[HOUSE.GUM], HOUSE.PLACED); assert.equal(room.sw[HOUSE.WIN + 2], 1);
  let x = H.cane.x + H.cane.len / 2;
  for (let i = 0; i < 200 && !room.sw[HOUSE.CANE_DONE]; i++) { at(a, room.round, x, 2); room.update(); x = Math.min(x + 0.25, room.sw[HOUSE.CANE_X] / 8 + H.cane.len / 2 + 0.6); }
  assert.equal(room.sw[HOUSE.CANE_DONE], 1);
});

test('the level map: a level opens once someone here finished the one before; the count starts there', async () => {
  const { progressMessage, chooseMessage } = await import('../shared/protocol.js');
  const room = new Room();
  const a = join(room), b = join(room);
  a.c.msg(chooseMessage(3)); assert.equal(room.startAt, 0, 'locked');
  a.c.msg(progressMessage(0b011)); b.c.msg(progressMessage(0b100));
  assert.equal(room.doneMask(), 0b111);
  a.c.msg(chooseMessage(4)); assert.equal(room.startAt, 0, 'level 3 not finished by anyone');
  b.c.msg(chooseMessage(3)); assert.equal(room.startAt, 3);
  room.bank = 9;
  for (const p of [a, b]) { p.c.msg(pickMessage(p === a ? 0 : 1)); p.c.msg(readyMessage(true)); p.c.msg(startMessage()); }
  ticks(room, COUNT_SECONDS * TICK_RATE + 2);
  assert.equal(room.phase, PHASE.PLAY); assert.equal(room.level, 3); assert.equal(room.bank, 0, 'a fresh jar');
});

test("a device without a man is gone at once when it closes; one with a man keeps it a moment", () => {
  const room = new Room();
  const a = join(room), b = join(room);
  b.c.msg(pickMessage(1));
  a.c.close(); b.c.close();
  assert.ok(!room.players.has(a.id), 'gone');
  assert.ok(room.players.has(b.id), 'kept for a moment');
});

test('the waiting lobby: nothing starts by itself; everyone with a man presses start', () => {
  const room = new Room();
  const a = join(room); a.c.msg(pickMessage(0)); a.c.msg(readyMessage(true)); ticks(room, 5);
  assert.equal(room.phase, PHASE.LOBBY, 'ready, but waiting');
  const b = join(room); b.c.msg(pickMessage(1)); b.c.msg(readyMessage(true)); ticks(room, 5);
  assert.equal(room.phase, PHASE.LOBBY, 'both ready: still nobody started');
  a.c.msg(startMessage()); ticks(room, 2);
  assert.equal(room.phase, PHASE.LOBBY, 'one pressed start');
  b.c.msg(startMessage()); ticks(room, 2);
  assert.equal(room.phase, PHASE.COUNT, 'both pressed start');
  b.c.msg(startMessage(false)); ticks(room, 1);
  assert.equal(room.phase, PHASE.LOBBY, 'taken back: the count stops');
  b.c.msg(startMessage()); ticks(room, 1);
  const c = join(room); c.c.msg(pickMessage(2)); ticks(room, 1);
  assert.equal(room.phase, PHASE.LOBBY, 'a third picks a man: he must press start too');
  c.c.msg(readyMessage(true)); c.c.msg(startMessage()); ticks(room, COUNT_SECONDS * TICK_RATE + 2);
  assert.equal(room.phase, PHASE.PLAY);
  const solo = new Room(), d = join(solo); d.c.msg(pickMessage(1)); d.c.msg(readyMessage(true)); ticks(solo, 3);
  assert.equal(solo.phase, PHASE.LOBBY);
  d.c.msg(startMessage()); ticks(solo, 2);
  assert.equal(solo.phase, PHASE.COUNT, 'alone: play alone');
});

test('a group starts with two or more; alone is the menu\'s (a room of its own)', () => {
  const group = new Room({ code: '123' }), a = join(group);
  a.c.msg(pickMessage(0)); a.c.msg(readyMessage(true)); a.c.msg(startMessage());
  ticks(group, COUNT_SECONDS * TICK_RATE + 2);
  assert.equal(group.phase, PHASE.LOBBY);
  const b = join(group); b.c.msg(pickMessage(1)); b.c.msg(readyMessage(true)); b.c.msg(startMessage());
  ticks(group, COUNT_SECONDS * TICK_RATE + 2);
  assert.equal(group.phase, PHASE.PLAY);
});
