// The platformer: one gingerbread man's movement for one step, run on his own device (the authority on him) and in
// the tests. Forgiving on purpose, for 5-9 year olds: a jump pressed a moment too early or a moment after running off
// an edge still counts, letting go of jump early makes a smaller hop, and nothing hurts.
//
// world: { solids, bounce, ladders, carriers } as built by worldFor() and the page:
//   solids    {x0, x1, y0, y1, oneWay, push}   push: the sugar cube (pushed when walked into on the ground)
//   bounce    {x0, x1, y, v}                   a one-way top that throws you up at v
//   ladders   {x0, x1, y0, y1}                 hold jump inside to climb
//   carriers  {id, x, w, top, dx, dy}          friends' heads and the scale's pans: one-way tops that carry you
//   nudge     {x, y, r}                        round things that roll into you and push you gently aside
//   (a solid with soft: slow to run through)
import { W, LEVELS, clementineAt, panTops, candlesLit, PAN_LEFT, PAN_RIGHT } from './levels.js';

export const PHYS = { g: 34, jumpV: 14.5, speed: 6, accel: 70, airAccel: 40, coyote: 0.12, buffer: 0.14, lowJump: 2.2, maxFall: 24, climb: 5 };
// the three bodies: Kanel round and small, Ingefära long, Nejlika pear-shaped
export const BODY = [{ w: 0.8, h: 1.1 }, { w: 0.72, h: 1.55 }, { w: 0.9, h: 1.25 }];

export function newBody(char, x, y) {
  const { w, h } = BODY[char] || BODY[0];
  return { char, x, y, vx: 0, vy: 0, w, h, grounded: false, on: 0, ox: 0, coyote: 0, buffer: 0, jumping: false, facing: 1, push: 0, climbing: false, airT: 0 };
}

const OVER = 0.04;   // how far a body must overlap a top to stand on it (no standing on a corner pixel)

// The static and switched parts of a level, as the physics sees them.
// state: { ladder, bridge (0..1), cubeX, sw (the switches), lift (the scale, 0..1) and liftPrev, t (the level's clock) }
export function worldFor(level, state = {}) {
  const L = LEVELS[level];
  const solids = L.solids.map((s) => ({ ...s }));
  if (L.cube) { const c = L.cube, x = state.cubeX ?? c.x; solids.push({ x0: x - c.s / 2, x1: x + c.s / 2, y0: c.y, y1: c.y + c.s, kind: 'cube', push: true }); }
  if (L.bridge && state.bridge >= 1) solids.push({ x0: L.bridge.x0, x1: L.bridge.x1, y0: L.bridge.y - 0.3, y1: L.bridge.y, kind: 'light', oneWay: true });
  const ladder = (l) => ({ x0: l.x - 0.55, x1: l.x + 0.55, y0: l.y0 - 0.2, y1: l.y1 + 0.35 });
  const ladders = L.ladder && state.ladder ? [ladder(L.ladder)] : [];
  const opened = new Set();
  (L.switches || []).forEach((w, i) => {
    if (!state.sw || !state.sw[i]) return;
    if (w.bridge) solids.push({ ...w.bridge });
    if (w.ladder) ladders.push(ladder(w.ladder));
    if (w.opens && !opened.has(w.opens)) { opened.add(w.opens); solids.push({ ...L.opens[w.opens] }); }
  });
  if (L.pane && !candlesLit(L, state.sw)) solids.push({ ...L.pane });
  const carriers = [];
  if (L.scale) {
    const sc = L.scale, now = panTops(sc, state.lift || 0), was = panTops(sc, state.liftPrev ?? state.lift ?? 0);
    carriers.push({ id: PAN_LEFT, x: (sc.left[0] + sc.left[1]) / 2, w: sc.left[1] - sc.left[0], top: now.left, dx: 0, dy: now.left - was.left });
    carriers.push({ id: PAN_RIGHT, x: (sc.right[0] + sc.right[1]) / 2, w: sc.right[1] - sc.right[0], top: now.right, dx: 0, dy: now.right - was.right });
  }
  const nudge = L.clementine ? [{ x: clementineAt(L.clementine, state.t || 0), y: L.clementine.y + L.clementine.r, r: L.clementine.r }] : [];
  return { solids, bounce: L.bounce || [], ladders, carriers, nudge };
}

// input: { dir (-1..1), jump (held), jumpPressed (this step) }. Pushes onto ev: 'jump', 'land', 'boing', 'climb'.
export function stepBody(b, inp, dt, world, ev = []) {
  const P = PHYS;
  // carried: a friend under us moved, so we move with him
  if (b.on) {
    const c = world.carriers.find((k) => k.id === b.on);
    if (c && Math.abs(b.y - c.top) < 0.3) { b.x += c.dx; b.y = c.top; } else b.on = 0;
  }
  b.buffer = inp.jumpPressed ? P.buffer : Math.max(0, b.buffer - dt);
  b.coyote = b.grounded ? P.coyote : Math.max(0, b.coyote - dt);

  // run
  const dir = Math.max(-1, Math.min(1, inp.dir || 0)), want = dir * P.speed * (b.grounded && b.soft ? 0.5 : 1), acc = (b.grounded ? P.accel : P.airAccel) * dt;
  b.vx += Math.max(-acc, Math.min(acc, want - b.vx));
  if (dir) b.facing = dir > 0 ? 1 : -1;

  // climb: holding jump inside a ladder
  const lad = world.ladders.find((l) => b.x > l.x0 && b.x < l.x1 && b.y >= l.y0 && b.y < l.y1);
  const wasClimbing = b.climbing;
  b.climbing = !!(lad && inp.jump);
  if (b.climbing) {
    if (!wasClimbing) ev.push('climb');
    b.vy = P.climb; b.jumping = false; b.buffer = 0; b.vx *= 0.6;
  } else if (b.buffer > 0 && b.coyote > 0) {   // jump
    b.vy = P.jumpV; b.buffer = 0; b.coyote = 0; b.grounded = false; b.on = 0; b.jumping = true;
    ev.push('jump');
  }
  if (!b.climbing) {
    b.vy -= P.g * dt;
    if (b.jumping && !inp.jump && b.vy > 0) b.vy -= P.g * P.lowJump * dt;   // let go early: a smaller hop
    if (b.vy < -P.maxFall) b.vy = -P.maxFall;
  }

  // across, against the solid sides
  b.push = 0;
  b.x += b.vx * dt;
  const hw = b.w / 2;
  for (const s of world.solids) {
    if (s.oneWay) continue;
    if (b.y + b.h <= s.y0 + 0.02 || b.y >= s.y1 - 0.02) continue;
    if (b.x + hw <= s.x0 || b.x - hw >= s.x1) continue;
    if (b.x < (s.x0 + s.x1) / 2) { b.x = s.x0 - hw; if (s.push && dir > 0 && b.grounded) b.push = 1; }
    else { b.x = s.x1 + hw; if (s.push && dir < 0 && b.grounded) b.push = -1; }
    b.vx = 0;
  }
  b.x = Math.max(hw, Math.min(W - hw, b.x));
  // rolled into: pushed gently aside, never hurt
  for (const n of world.nudge || []) {
    const dx = b.x - n.x, cy = Math.max(b.y, Math.min(b.y + b.h, n.y));
    if (Math.abs(dx) < hw + n.r && Math.abs(cy - n.y) < n.r) { const sgn = dx < 0 ? -1 : 1; b.x = n.x + sgn * (hw + n.r); b.vx = sgn * 5; }
  }

  // up and down
  const was = b.y, wasGrounded = b.grounded, fall = b.vy;
  b.y += b.vy * dt;
  b.grounded = false;
  let land = null, carrier = 0, boing = 0, soft = false;
  const overlaps = (x0, x1) => Math.min(b.x + hw, x1) - Math.max(b.x - hw, x0) > OVER;
  const top = (y, onto) => { if (b.vy <= 0 && was >= y - 0.02 && b.y <= y && (land === null || y > land)) { land = y; onto(); } };
  for (const s of world.solids) {
    if (!overlaps(s.x0, s.x1)) continue;
    if (s.oneWay) { top(s.y1, () => { carrier = 0; boing = 0; soft = !!s.soft; }); continue; }
    if (b.y + b.h <= s.y0 || b.y >= s.y1) continue;
    if (b.vy <= 0 && was >= s.y1 - 0.05) { if (land === null || s.y1 > land) { land = s.y1; carrier = 0; boing = 0; soft = !!s.soft; } }
    else if (b.vy > 0) { b.y = s.y0 - b.h; b.vy = 0; }
  }
  for (const s of world.bounce) if (overlaps(s.x0, s.x1)) top(s.y, () => { carrier = 0; boing = s.v; soft = false; });
  for (const c of world.carriers) if (overlaps(c.x - c.w / 2, c.x + c.w / 2)) top(c.top, () => { carrier = c.id; boing = 0; soft = false; });
  if (land !== null) {
    b.y = land;
    if (boing) { b.vy = boing; b.jumping = false; ev.push('boing'); }
    else {
      if (!wasGrounded && fall < -7) ev.push('land');
      b.vy = 0; b.grounded = true; b.jumping = false; b.soft = soft;
      b.on = carrier;
      if (carrier) { const c = world.carriers.find((k) => k.id === carrier); b.ox = b.x - c.x; }
    }
  }
  if (!b.grounded) b.on = 0;
  b.airT = b.grounded ? 0 : b.airT + dt;
  return ev;
}
