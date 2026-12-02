// The platformer, headless: the jumps the levels are built around, one-way tops, bouncing, climbing, standing on a
// friend's head (and being carried by him), and pushing the sugar cube.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newBody, stepBody, worldFor, PHYS, BODY } from '../shared/physics.js';
import { LEVELS } from '../shared/levels.js';

const DT = 1 / 120;
const run = (b, world, inp, seconds, ev = []) => { for (let i = 0; i < seconds / DT; i++) stepBody(b, { dir: 0, jump: false, jumpPressed: false, ...inp(i) }, DT, world, ev); return ev; };
const flat = () => ({ solids: [{ x0: 0, x1: 32, y0: 0, y1: 2 }], bounce: [], ladders: [], carriers: [] });

test('a full jump is a little over 3 units high, a tap is lower', () => {
  for (const [hold, lo, hi] of [[true, 2.9, 3.3], [false, 1.0, 2.2]]) {
    const b = newBody(0, 5, 2), w = flat();
    run(b, w, () => ({}), 0.1);
    let top = 0;
    for (let i = 0; i < 120; i++) { stepBody(b, { dir: 0, jump: hold || i < 6, jumpPressed: i === 0 }, DT, w); top = Math.max(top, b.y); }
    assert.ok(top - 2 > lo && top - 2 < hi, `jump height ${(top - 2).toFixed(2)} (hold ${hold})`);
  }
  assert.ok(PHYS.jumpV ** 2 / (2 * PHYS.g) > 3);
});

test('a one-way shelf is jumped through from below and stood on from above', () => {
  const b = newBody(0, 5, 2), w = flat();
  w.solids.push({ x0: 3, x1: 7, y0: 4.2, y1: 4.5, oneWay: true });
  run(b, w, (i) => ({ jump: true, jumpPressed: i === 0 }), 1.2);
  assert.equal(b.y, 4.5); assert.ok(b.grounded);
});

test('a jump pressed just after running off an edge still counts (coyote time)', () => {
  const w = { solids: [{ x0: 0, x1: 10, y0: 0, y1: 2 }], bounce: [], ladders: [], carriers: [] };
  const b = newBody(0, 9, 2); run(b, w, () => ({}), 0.05);
  for (let i = 0; i < 400 && b.grounded; i++) stepBody(b, { dir: 1 }, DT, w);
  run(b, w, () => ({ dir: 1 }), 0.06);
  assert.ok(!b.grounded && b.x > 10.4 && b.vy < 0);
  const ev = []; stepBody(b, { dir: 1, jump: true, jumpPressed: true }, DT, w, ev);
  assert.deepEqual(ev, ['jump']);
});

test('the marshmallow throws you up onto the first pantry shelf', () => {
  const L = LEVELS[1], w = worldFor(1), m = L.bounce[0];
  const b = newBody(2, (m.x0 + m.x1) / 2, 2);
  const ev = run(b, w, (i) => ({ jump: i < 30, jumpPressed: i === 0, dir: i > 60 ? 1 : 0 }), 2.5);
  assert.ok(ev.includes('boing'));
  assert.equal(b.y, 7.2, `ends at ${b.y}`);
});

test('nobody reaches the second pantry shelf alone, but does from a friend\'s head', () => {
  const shelf2 = LEVELS[1].solids.find((s) => s.y1 === 11.2);
  for (const char of [0, 1, 2]) {
    const b = newBody(char, 16, 7.2), w = worldFor(1);
    let top = 0; for (let i = 0; i < 200; i++) { stepBody(b, { dir: 0, jump: true, jumpPressed: i === 0 }, DT, w); top = Math.max(top, b.y); }
    assert.ok(top < shelf2.y1 - 0.4, `${char} alone reached ${top.toFixed(2)}`);
    for (const under of [0, 1, 2]) {
      if (under === char) continue;
      const w2 = worldFor(1); w2.carriers.push({ id: 9, x: 16, w: BODY[under].w, top: 7.2 + BODY[under].h, dx: 0, dy: 0 });
      const c = newBody(char, 16, 7.2 + BODY[under].h); run(c, w2, () => ({}), 0.05);
      assert.equal(c.on, 9, 'stands on the friend');
      run(c, w2, (i) => ({ jump: true, jumpPressed: i === 0, dir: i > 50 ? 1 : 0 }), 1.5);
      assert.equal(c.y, shelf2.y1, `${char} on ${under} reached ${c.y.toFixed(2)}`);
    }
  }
});

test('a friend who walks carries the one on his head', () => {
  const w = flat(), c = { id: 4, x: 10, w: 0.8, top: 3.1, dx: 0, dy: 0 };
  w.carriers.push(c);
  const b = newBody(0, 10, 3.1); run(b, w, () => ({}), 0.05);
  assert.equal(b.on, 4);
  for (let i = 0; i < 60; i++) { c.x += 0.02; c.dx = 0.02; stepBody(b, { dir: 0 }, DT, w); }
  assert.ok(Math.abs(b.x - c.x) < 0.01, `rider at ${b.x.toFixed(2)}, friend at ${c.x.toFixed(2)}`);
});

test('holding jump on the spaghetti ladder climbs to the next shelf', () => {
  const L = LEVELS[1], w = worldFor(1, { ladder: true });
  const b = newBody(1, L.ladder.x, 7.2);
  run(b, w, (i) => ({ jump: i < 150, jumpPressed: i === 0 }), 2);
  assert.equal(b.y, 11.2);
});

test('walking into the sugar cube on the ground pushes it', () => {
  const L = LEVELS[1], w = worldFor(1);
  const b = newBody(0, L.cube.x - 1.5, 11.2);
  run(b, w, () => ({ dir: 1 }), 0.6);
  assert.equal(b.push, 1);
});

// the jump that goes furthest up and right from (x, y): where it can land
function bestLanding(char, x, y, world, dir = 1) {
  const b = newBody(char, x, y); run(b, world, () => ({}), 0.05);
  let landed = false;
  for (let i = 0; i < 240; i++) { stepBody(b, { jump: !landed, jumpPressed: i === 0, dir: landed ? 0 : dir }, DT, world); if (i > 10 && b.grounded) landed = true; }
  return b;
}

test('the kitchen: the flour bag needs the cutting board first', () => {
  const w = worldFor(0), fl = LEVELS[0].solids.find((s) => s.kind === 'flour');
  assert.notEqual(bestLanding(0, 15, 2, w).y, fl.y1, 'not from the floor');
  assert.equal(bestLanding(0, 13.6, 3.6, w).y, fl.y1, 'from the board');
});

test('the pantry: the last shelf needs the sugar cube pushed to the end (or a tower)', () => {
  const L = LEVELS[1], top = L.solids.find((s) => s.x0 === 25.6);
  assert.notEqual(bestLanding(0, 25.2, 11.2, worldFor(1, { cubeX: L.cube.x })).y, top.y1, 'not from the shelf alone');
  assert.equal(bestLanding(0, L.cube.max, 11.2 + L.cube.s, worldFor(1, { cubeX: L.cube.max })).y, top.y1, 'from the cube');
});

test('the tree: the house needs the light bridge; the branches go up one by one', () => {
  const TREE = LEVELS.findIndex((l) => l.key === 'tree'), L = LEVELS[TREE];
  assert.notEqual(bestLanding(1, 22.2, 9.8, worldFor(TREE)).x > 28.6, true, 'no jumping the gap');
  const b = newBody(1, 22.2, 9.8), w = worldFor(TREE, { bridge: 1 });
  run(b, w, () => ({ dir: 1 }), 1.6);
  assert.ok(b.x > L.goal.x0 && b.y === L.goal.y, `walked to ${b.x.toFixed(1)}, ${b.y}`);
  const steps = [[4.6, 3.5], [7.3, 5.5], [14.8, 7.4], [16.3, 9.8], [16.1, 12.4], [17.6, 14.8]];
  const w2 = worldFor(TREE);
  for (let i = 0; i < steps.length - 1; i++) {
    const [x, y] = steps[i], [nx, ny] = steps[i + 1];
    const d = Math.sign(nx - x) || 1, b2 = newBody(0, x, y); run(b2, w2, () => ({}), 0.05);
    let landed = false;
    for (let k = 0; k < 240; k++) { stepBody(b2, { jump: !landed, jumpPressed: k === 0, dir: landed || k < 40 ? 0 : d }, DT, w2); if (k > 10 && b2.grounded) landed = true; }
    assert.equal(b2.y, ny, `step ${i}: from (${x}, ${y}) landed at (${b2.x.toFixed(1)}, ${b2.y})`);
  }
});

test("the pig's hiding places can be reached", async () => {
  const { pigSpot } = await import('../shared/levels.js');
  // the kitchen's window sill: from the top of the flour bag
  const sill = LEVELS[0].solids.find((s) => s.kind === 'sill');
  assert.equal(bestLanding(0, 15.8, 5.6, worldFor(0), -1).y, sill.y1);
  // and each spot stands on something
  LEVELS.forEach((L, i) => {
    const [x, y] = pigSpot(L);
    assert.ok(L.solids.some((s) => x > s.x0 && x < s.x1 && Math.abs(s.y1 - y) < 0.01), `level ${i}: the pig's spot is on a top`);
  });
});

test('the Christmas table: the ladle and the scale are needed, and work', () => {
  const T = LEVELS.findIndex((l) => l.key === 'table'), L = LEVELS[T], cat = L.catapult;
  const stand = L.solids.find((s) => s.kind === 'cakestand'), tins = L.solids.find((s) => s.kind === 'tins');
  // nobody jumps onto the cake stand, not even from the handle
  for (const ch of [0, 1, 2]) { let top = 0; const b = newBody(ch, 14.4, cat.handle[2]), w = worldFor(T); run(b, w, () => ({}), 0.05); for (let i = 0; i < 200; i++) { stepBody(b, { jump: true, jumpPressed: i === 0 }, DT, w); top = Math.max(top, b.y); } assert.ok(top + 1.6 < stand.y1, `${ch} reached ${top.toFixed(1)}`); }
  // thrown from the bowl, he lands on it
  const b = newBody(1, 10.8, cat.bowl[2]), w = worldFor(T); run(b, w, () => ({}), 0.05);
  b.vy = cat.v; b.grounded = false; run(b, w, () => ({}), 2.5);
  assert.equal(b.y, stand.y1);
  // the gap needs the candy cane
  const g = newBody(0, 14.6, 2); run(g, worldFor(T), (i) => ({ jump: i < 60, jumpPressed: i === 0, dir: 1 }), 1.5);
  assert.ok(g.y < 0, 'falls in the gap');
  const g2 = newBody(0, 14.6, 2); run(g2, worldFor(T, { sw: [1, 0] }), () => ({ dir: 1 }), 1.5);
  assert.equal(g2.y, 2);
  // the scale: from the right pan, the tins only with two friends on the left
  for (const [lift, ok] of [[0.5, false], [1, true]]) {
    const w2 = worldFor(T, { lift }), top = w2.carriers.find((c) => c.id === 202).top;
    assert.equal(bestLanding(2, 26.4, top, w2).y === tins.y1, ok, `lift ${lift}`);
  }
  // the rice pudding is slow
  const p = newBody(0, 4.4, 3), q = newBody(0, 1, 2), wp = worldFor(T);
  run(p, wp, () => ({ dir: 1 }), 0.4); run(q, wp, () => ({ dir: 1 }), 0.4);
  assert.ok(p.x - 4.4 < (q.x - 1) * 0.7, 'slower in the pudding');
});

test('the window sill: the walkway, the candlestick and the window', () => {
  const WIN = LEVELS.findIndex((l) => l.key === 'window'), L = LEVELS[WIN];
  const off = L.switches.map(() => 0), walk = L.switches.map((w, i) => (i === 0 ? 1 : 0));
  // the gap: only over the walkway
  const g = newBody(0, 11.5, 2); run(g, worldFor(WIN, { sw: off }), (i) => ({ dir: 1, jump: i < 60, jumpPressed: i === 0 }), 1.6);
  assert.ok(g.y < 0, 'falls without the walkway');
  const g2 = newBody(0, 11.5, 2); run(g2, worldFor(WIN, { sw: walk }), () => ({ dir: 1 }), 1.6);
  assert.equal(g2.y, 2);
  // the candlestick: step by step to the third, but the top one only from a friend's head
  const steps = L.solids.filter((s) => s.kind === 'step');
  const w = worldFor(WIN, { sw: off });
  for (let i = 0; i < 2; i++) {
    const s = steps[i], b = newBody(1, (s.x0 + s.x1) / 2, s.y1); run(b, w, () => ({}), 0.05);
    assert.ok(bestLanding(1, (s.x0 + s.x1) / 2, s.y1, w).y >= steps[i + 1].y1, `step ${i}`);
  }
  const s2 = steps[2], top = steps[3];
  assert.notEqual(bestLanding(0, (s2.x0 + s2.x1) / 2, s2.y1, w).y, top.y1, 'not alone');
  const wt = worldFor(WIN, { sw: off }); wt.carriers.push({ id: 7, x: (s2.x0 + s2.x1) / 2, w: BODY[0].w, top: s2.y1 + BODY[0].h, dx: 0, dy: 0 });
  const f = newBody(2, (s2.x0 + s2.x1) / 2, s2.y1 + BODY[0].h); run(f, wt, () => ({}), 0.05);
  run(f, wt, (i) => ({ jump: i < 70, jumpPressed: i === 0, dir: i > 30 && i < 58 ? 1 : 0 }), 1.5);
  assert.equal(f.y, top.y1, 'from a friend');
  // the window: closed until the candles are lit
  const lit = L.switches.map((x) => (x.candle ? 1 : 0));
  const c = newBody(0, 29.8, 2); run(c, worldFor(WIN, { sw: off }), () => ({ dir: 1 }), 1);
  assert.ok(c.x < L.goal.x0, 'the window is shut');
  const d = newBody(0, 29.8, 2); run(d, worldFor(WIN, { sw: lit }), () => ({ dir: 1 }), 1);
  assert.ok(d.x > L.goal.x0, 'open');
});

test('the gingerbread house: up the roof step by step, the windows and the spots stand on tops', () => {
  const HI = LEVELS.findIndex((l) => l.key === 'house'), L = LEVELS[HI], w = worldFor(HI);
  const path = [[6, 4.4], [7.7, 6.6], [9.6, 8.6], [11.6, 10.6], [13.6, 12.6], [15.4, 14.2]];
  for (let i = 0; i < path.length - 1; i++) {
    const [x, y] = path[i], [nx, ny] = path[i + 1], b = newBody(1, x, y); run(b, w, () => ({}), 0.05);
    let landed = false;
    for (let k = 0; k < 240; k++) { stepBody(b, { jump: !landed, jumpPressed: k === 0, dir: landed || k < 30 ? 0 : Math.sign(nx - x) }, DT, w); if (k > 10 && b.grounded) landed = true; }
    assert.equal(b.y, ny, `from (${x}, ${y}) landed at (${b.x.toFixed(1)}, ${b.y})`);
  }
  const top = (x, y) => L.solids.some((s) => x > s.x0 && x < s.x1 && Math.abs(s.y1 - y) < 0.01);
  for (const g of L.house.gums) assert.ok(top(...g.spot) && top(...g.home), 'gumdrop home and spot');
  for (const win of L.house.windows) assert.ok(L.solids.some((s) => s.kind === 'windowsill' && win.x > s.x0 && win.x < s.x1 && win.y - s.y1 < 1.1), 'a sill under each window');
});
