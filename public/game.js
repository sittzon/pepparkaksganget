// The game on this device: this player's gingerbread man (run by shared/physics.js here, the authority on him), the
// friends as the server last reported them (drawn a little in the past, between two snapshots, so they move
// smoothly), and everything drawn each frame: the level, the men with their moods and motion, bubbles, sparkles,
// the pointing arrow and confetti.
//
// Standing on a friend: his head is a one-way top here (physics carriers) and we tell the others whose head we are
// on and where along it, so every device draws us on top of him as it sees him.
import { Batch, X, project } from './render.js';
import { drawMan, headTop, BUILDS } from './figures.js';
import { drawTomte, drawGoat, drawPig } from './npcs.js';
import { hintsFor } from './hints.js';
import { buildStatic, buildDynamic, LOOKS } from './scene.js';
import { LEVELS, W, H, pigAt, pigHiddenAt, pigSpot, panTops, HOUSE } from '/shared/levels.js';
import { newBody, stepBody, worldFor, BODY } from '/shared/physics.js';
import { PHASE, POSE, FLAG, CHARS, CLEAR_SECONDS, TICK_RATE } from '/shared/protocol.js';

const BUBBLE_SECONDS = 2.2;
const lerp = (a, b, t) => a + (b - a) * t;
const approach = (v, to, k) => v + (to - v) * Math.min(1, k);

export class Game {
  constructor({ renderer, audio, net, send }) {
    this.r = renderer; this.audio = audio; this.net = net; this.send = send;
    this.S = null; this.me = 0;
    this.stat = new Batch(); this.dyn = new Batch(); this.staticKey = '';
    this.body = null; this.round = 0; this.respawn = null; this.bubble = null;
    this.grabbed = new Set(); this.flagsUp = []; this.anim = new Map(); this.views = new Map(); this.prevViews = new Map();
    this.parts = []; this.t = 0; this.sendT = 0; this.cubeX = 0; this.ladderDrop = 0; this.lid = 0; this.idleT = 0;
    this.surpriseT = 0; this.clearAt = 0; this.localOutfit = null; this.localChar = -1;
    this.tags = new Map(); this.events = [];
  }

  // ---------- from the server ----------
  snapshot(s) {
    const was = this.S;
    this.S = s; this.me = s.me;
    this.levelT = s.phaseTicks / TICK_RATE;
    if ((s.flags & FLAG.PIG) && !(was && was.round === s.round && (was.flags & FLAG.PIG))) this.pigFoundAt = was && was.round === s.round ? this.t : -99;
    if (s.phase === PHASE.PLAY && (!was || was.round !== s.round)) this.startLevel(s);
    if (s.phase === PHASE.CLEAR && (!was || was.phase !== PHASE.CLEAR)) this.clearAt = this.t;
  }
  startLevel(s) {
    this.camSnap = true; this.pigFoundAt = null; this.padHit = []; this.introUntil = this.t + 3.2;
    this.round = s.round; this.body = null; this.bubble = null; this.grabbed.clear(); this.anim.clear();
    this.flagsUp = LEVELS[s.level].flags.map(() => false); this.parts.length = 0; this.cubeX = s.cubeX; this.ladderDrop = 0; this.lid = 0;
    this.drops = (s.sw || []).map(() => 0); this.lift = s.lift || 0; this.liftPrev = this.lift; this.ladleT = -1; this.goatHopT = -1;
  }
  event(kind, e) {
    if (kind === 'grab') { if (e.char !== this.myChar()) { this.audio.friendPick(); const a = this.animFor(this.idOf(e.char)); if (a && e.char === 2) a.spinT = 0.6; } }
    else if (kind === 'press') { if (LEVELS[this.S?.level]?.theme === 'house' && e.char !== 255) this.audio.carry(); else this.audio.press(); }   // (at the house: a gumdrop onto the head)
    else if (kind === 'lit') this.audio.lit();
    else if (kind === 'star') this.audio.star();
    else if (kind === 'clear') this.audio.clear();
    else if (kind === 'launch') {   // the ladle threw someone: if it's us, up we go
      this.ladleT = 0;
      if (this.S && this.S.players && [...this.S.players.values()].filter((p) => p.char >= 0).length < 2) this.goatHopT = 0;
      const b = this.body, L = LEVELS[this.S.level], c = L.catapult;
      if (e.char === this.myChar() && b && c && !this.bubble && b.x > c.bowl[0] - 0.2 && b.x < c.bowl[1] + 0.2 && Math.abs(b.y - c.bowl[2]) < 0.3) {
        b.vy = c.v; b.grounded = false; b.jumping = false; b.on = 0; this.audio.whee(); try { navigator.vibrate?.(30); } catch { /* none */ }
      } else this.audio.boing();
    }
    else if (kind === 'pig') { this.audio.oink(); const a = this.animFor(this.idOf(e.char)); if (a) a.spinT = 0.6; }
  }

  myPlayer() { return this.S?.players.get(this.me) || null; }
  myChar() { return this.myPlayer()?.char ?? -1; }
  idOf(char) { for (const p of this.S?.players.values() || []) if (p.char === char) return p.id; return 0; }
  animFor(id) {
    if (!id) return null;
    let a = this.anim.get(id);
    if (!a) { a = { run: 0, speed: 0, lag: [0, 0], squash: 0, blink: 0, blinkT: 1 + Math.random() * 3, spinT: 0, wasGrounded: true, idle: 0, prevX: null, prevY: null }; this.anim.set(id, a); }
    return a;
  }

  // ---------- the friends, between two snapshots ----------
  friends() {
    const s = this.S, views = new Map();
    if (!s || this.net.state !== 'open') return views;
    const smp = this.net.sample(this.net.serverTick() - this.net.interpDelay());
    if (!smp) return views;
    const [a, b, k] = smp;
    for (const [id, pb] of b.players) {
      if (id === this.me || pb.char < 0 || pb.pose === POSE.NONE || pb.round !== this.round) continue;
      const pa = a.players.get(id), same = pa && pa.round === pb.round && pa.pose === pb.pose ? pa : pb, t = same === pb ? 0 : k;
      views.set(id, { id, char: pb.char, outfit: pb.outfit, x: lerp(same.x, pb.x, t), y: lerp(same.y, pb.y, t), vx: lerp(same.vx, pb.vx, t), vy: lerp(same.vy, pb.vy, t),
        grounded: pb.grounded, facing: pb.facing, pose: pb.pose, on: pb.on, ox: pb.ox, push: pb.push, atGoal: s.players.get(id)?.atGoal });
    }
    // anyone on someone's head: drawn on that head as we see it (two levels: a whole tower of three)
    for (let pass = 0; pass < 2; pass++) for (const v of views.values()) {
      if (!v.on) continue;
      const c = v.on === this.me && this.body ? { x: this.body.x, y: this.body.y, char: this.body.char } : views.get(v.on);
      if (c) { v.x = c.x + v.ox; v.y = c.y + BODY[c.char].h; }
    }
    return views;
  }

  // ---------- each frame ----------
  frame(dt, input) {
    this.t += dt; this.levelT = (this.levelT || 0) + dt;
    const s = this.S;
    if (!s) return;
    const playing = s.phase === PHASE.PLAY || s.phase === PHASE.CLEAR;
    this.prevViews = this.views;
    this.views = playing ? this.friends() : new Map();
    if (playing) this.play(dt, input);
    this.follow(dt);
    this.draw(dt);
  }

  // The camera: the whole level while nobody plays here; once this player's man is in, it follows him, zoomed in a
  // little, ahead of where he runs, and never past the level's edges
  follow(dt) {
    // (the whole level while the curtain opens and a moment after, and again while everyone cheers at the goal)
    const s = this.S, b = this.body, on = !!b && s.phase === PHASE.PLAY && this.t >= (this.introUntil || 0);
    const c = this.cam || (this.cam = { x: W / 2, y: FULL.y, z: 0, lead: 0 });
    if (this.camSnap && on) { this.camSnap = false; c.x = b.x; c.y = b.y + 1.4; c.lead = 0; }
    c.z = approach(c.z, on ? 1 : 0, dt * 2.5);
    if (!on) return;
    c.lead = approach(c.lead, Math.max(-1, Math.min(1, b.vx / 6)) * 1.6, dt * 1.5);
    const k = 1 - Math.exp(-dt * 4);
    c.x += (b.x + c.lead - c.x) * k;
    c.y += (b.y + 1.4 - c.y) * k * (b.grounded || this.bubble ? 1 : 0.5);   // (in the air it follows up and down gently)
  }

  play(dt, input) {
    const s = this.S, L = LEVELS[s.level], me = this.myPlayer();
    this.cubeX = approach(this.cubeX, s.cubeX, dt * 12);
    this.ladderDrop = approach(this.ladderDrop, s.flags & FLAG.LADDER ? 1 : 0, dt * 3);
    this.drops = (s.sw || []).map((v, i) => approach(this.drops?.[i] || 0, v ? 1 : 0, dt * 2.2));
    this.liftPrev = this.lift ?? s.lift; this.lift = approach(this.lift ?? s.lift, s.lift, dt * 8);
    if (this.ladleT >= 0) this.ladleT += dt;
    if (this.goatHopT >= 0) this.goatHopT += dt;
    this.paneOpen = approach(this.paneOpen || 0, s.flags & FLAG.STAR ? 1 : 0, dt * 1.5);
    this.doorOpen = approach(this.doorOpen || 0, s.flags & FLAG.STAR || s.phase === PHASE.CLEAR ? 1 : 0, dt * 1.2);
    this.lid = approach(this.lid, s.flags & FLAG.OPEN || s.phase === PHASE.CLEAR ? 1 : 0, dt * 3);
    if (!me || me.char < 0 || !me.ready) { this.body = null; return; }
    // into the level: at the start, or (joining late) floating in to a friend in a bubble
    if (!this.body || this.body.char !== me.char) {
      const sp = L.spawn[me.char];
      this.body = newBody(me.char, sp[0], sp[1]);
      this.respawn = [sp[0], sp[1]];
      if (this.views.size && s.phaseTicks > 40) this.startBubble();
    }
    const b = this.body, ev = [];
    const frozen = s.phase === PHASE.CLEAR;
    if (this.bubble) this.floatBubble(dt);
    else {
      const world = worldFor(s.level, { ladder: s.flags & FLAG.LADDER, bridge: s.bridge, cubeX: this.cubeX, sw: s.sw, lift: this.lift, liftPrev: this.liftPrev, t: this.levelT });
      for (const v of this.views.values()) {
        if (v.pose !== POSE.PLAY) continue;
        const pv = this.prevViews.get(v.id);
        world.carriers.push({ id: v.id, x: v.x, w: BODY[v.char].w * 0.95, top: v.y + BODY[v.char].h, dx: pv ? v.x - pv.x : 0, dy: pv ? v.y - pv.y : 0 });
      }
      // fixed small steps, whatever the frame rate (the carriers' motion is spread over them)
      // alone in the ladle's bowl, a jump is a throw: the goat hops on the handle as you jump
      const cat = L.catapult, alone = [...s.players.values()].filter((p) => p.char >= 0).length < 2;
      const inBowl = cat && alone && b.grounded && b.x > cat.bowl[0] && b.x < cat.bowl[1] && Math.abs(b.y - cat.bowl[2]) < 0.15;
      const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      for (const c of world.carriers) { c.dx /= n; c.dy /= n; }
      for (let i = 0; i < n; i++) {
        const inp = frozen ? { dir: 0, jump: false, jumpPressed: false } : { ...input, jumpPressed: input.jumpPressed && i === 0 };
        stepBody(b, inp, h, world, ev);
      }
      for (const e of ev) {
        if (e === 'jump' && inBowl) { b.vy = cat.v; b.jumping = false; this.ladleT = 0; this.goatHopT = 0; this.audio.whee(); try { navigator.vibrate?.(30); } catch { /* none */ } }
        else if (e === 'jump') { this.audio.jump(b.char); try { navigator.vibrate?.(12); } catch { /* none */ } this.puff(b.x, b.y, 5, '#E9D8BF'); this.animFor(this.me).squash = 0.6; }
        else if (e === 'land') { this.audio.land(); this.puff(b.x, b.y, 4, '#FFF4E2'); }
        else if (e === 'boing') {
          this.audio.boing(); if (LEVELS[s.level].theme === 'window' && b.x > 19 && b.x < 22.5) this.audio.purr();
          const pads = LEVELS[s.level].bounce || [], i = pads.findIndex((p) => b.x > p.x0 - 0.5 && b.x < p.x1 + 0.5);   // (it squashes)
          if (i >= 0) (this.padHit ||= [])[i] = this.t;
        }
        else if (e === 'climb') this.audio.climb();
      }
      if (input.dir || input.jumpPressed) this.idleT = 0; else this.idleT += dt;
      // into the sink, or off the bottom: a soap bubble floats you to a friend
      const water = L.water && b.x > L.water.x0 && b.x < L.water.x1 && b.y < L.water.y;
      if (water || b.y < L.killY) { this.audio.pop(); this.startBubble(); }
      // sprinkles: picked by touching them
      if (!frozen) L.sprinkles.forEach(([sx, sy], i) => {
        if (s.taken[i] || this.grabbed.has(i)) return;
        if (Math.abs(sx - b.x) < b.w / 2 + 0.22 && sy > b.y - 0.2 && sy < b.y + b.h + 0.2) {
          this.grabbed.add(i); this.send.grab(this.round, i); this.audio.pick(); this.puff(sx, sy, 6, null); this.onPick?.(sx, sy, i);
          if (b.char === 2) { const a = this.animFor(this.me); if (a) a.spinT = 0.6; }
        }
      });
    }
    // checkpoints: passed by anyone, it's raised; passed by us, it's where we come back
    L.flags.forEach((f, i) => {
      const by = (x, y) => x > f.x - 0.3 && Math.abs(y - f.y) < 3;
      if (!this.bubble && by(b.x, b.y) && b.grounded) { this.respawn = [f.x + 0.6, f.y]; this.flagsUp[i] = true; }
      for (const v of this.views.values()) if (by(v.x, v.y)) this.flagsUp[i] = true;
    });
    // tell the room where we are
    if ((this.sendT -= dt) <= 0) {
      this.sendT = 1 / 20;
      this.send.state({ round: this.round, x: b.x, y: b.y, vx: b.vx, vy: b.vy, grounded: b.grounded, facing: b.facing, pose: this.bubble ? POSE.BUBBLE : POSE.PLAY, on: b.on, ox: b.ox, push: b.push });
    }
  }

  startBubble() {
    const b = this.body;
    this.bubble = { t: 0, x: b.x, y: b.y + b.h / 2 };
    b.vx = b.vy = 0; b.on = 0;
    this.surpriseT = 1.5;
  }
  // float to the nearest friend standing somewhere (or the last checkpoint), then pop out on top of him
  floatBubble(dt) {
    const bb = this.bubble, b = this.body;
    bb.t += dt;
    let tx = this.respawn[0], ty = this.respawn[1] + 1.2, best = Infinity;
    for (const v of this.views.values()) {
      if (v.pose !== POSE.PLAY || !v.grounded) continue;
      const d = Math.hypot(v.x - bb.x, v.y - bb.y);
      if (d < best) { best = d; tx = v.x; ty = v.y + BODY[v.char].h + 1.2; }
    }
    const k = Math.min(1, dt * (bb.t > 0.5 ? 2.6 : 0.6));
    bb.x = lerp(bb.x, tx, k); bb.y = lerp(bb.y, ty, k) + Math.sin(bb.t * 5) * 0.01;
    b.x = bb.x; b.y = bb.y - b.h / 2;
    if (bb.t > BUBBLE_SECONDS && Math.hypot(bb.x - tx, bb.y - ty) < 0.6) {
      this.bubble = null; b.vy = 2; b.grounded = false; this.audio.float(); this.puff(b.x, b.y + b.h / 2, 8, '#DFF4FF');
    }
  }

  puff(x, y, n, c, k = 1) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      this.parts.push({ x, y, vx: Math.cos(a) * 2.5 * k, vy: (Math.sin(a) * 2.5 + 1.5) * k, t: 0, life: 0.5 + Math.random() * 0.3, c: c || ['#E85D2A', '#2456A6', '#F2C230', '#2F9E6A', '#E25C9A'][i % 5] });
    }
  }

  // ---------- drawing ----------
  draw(dt) {
    const s = this.S, B = this.dyn.clear();
    const lobby = s.phase === PHASE.LOBBY || s.phase === PHASE.COUNT;
    const level = lobby ? 0 : s.phase === PHASE.FINALE ? LEVELS.length - 1 : s.level;
    const key = `${level}`;
    if (key !== this.staticKey) { this.stat.clear(); buildStatic(this.stat, level); this.r.upload('static', this.stat); this.staticKey = key; }
    const L = LEVELS[level];
    if (lobby) this.drawLobby(B);
    else {
      const me = this.myPlayer(), myChar = me?.char ?? -1;
      const ownerNear = s.owner >= 0 && [...this.allMen()].some((m) => m.char === s.owner && L.button && Math.hypot(m.x - L.button.x, m.y - L.button.y) < 3);
      buildDynamic(B, level, { t: this.t, taken: s.taken.map((x, i) => x || this.grabbed.has(i)), flags: s.flags, bridge: s.bridge, cubeX: this.cubeX, owner: s.owner, ownerNear, bank: s.bank, lidOpen: this.lid, flagsUp: this.flagsUp, ladderDrop: this.ladderDrop, levelT: this.levelT || 0, ladleT: this.ladleT ?? -1, sw: s.sw, drops: this.drops || [], lift: this.lift ?? s.lift, paneOpen: this.paneOpen || 0, padHit: this.padHit, doorOpen: s.phase === PHASE.FINALE ? 1 : this.doorOpen || 0, men: this.menByChar() });
      const clearT = s.phase === PHASE.CLEAR ? this.t - this.clearAt : s.phase === PHASE.FINALE ? this.t : -1;
      if (s.phase === PHASE.FINALE) {   // home: everyone in front of the gingerbread house, cheering
        const cast = [...s.players.values()].filter((p) => p.char >= 0);
        cast.forEach((p, i) => this.drawOne(B, { id: p.id, char: p.char, outfit: p.outfit, x: L.goal.x - 1.3 + i * 1.3, y: L.goal.y, vx: 0, vy: 0, grounded: true, facing: 1, pose: POSE.PLAY, atGoal: true }, dt, this.t));
        // the tomte and the goat came after all, and the pig has the best place
        drawTomte(B, new X().t(L.goal.x - 4.3, L.goal.y, 0.2), { t: this.t, wave: 1 });   // (beside the candy-cane lamp post, not in it)
        drawGoat(B, new X().t(L.goal.x + 3.7, L.goal.y, 0.1), { t: this.t, facing: -1, nod: 1 });
        drawPig(B, new X().t(L.goal.x + 2.5, L.goal.y, 0.6), { t: this.t, hop: (this.t * 1.2) % 1, happy: true, facing: -1 });
        this.confetti(B, this.t);
        this.fireworks(B, this.t);
      } else {
        const men = [...this.allMen()], hands = clearT < 0 ? holdHands(men) : new Map();
        if (L.house && !s.sw[HOUSE.CANE_DONE] && s.sw[HOUSE.CANE_HOLD]) {   // holding the candy cane: both hands on its end
          const c = L.house.cane, cx = s.sw[HOUSE.CANE_X] / 8;
          for (const m of men) if (s.sw[HOUSE.CANE_HOLD] & (1 << m.char)) {
            const end = cx + (m.x < cx ? -1 : 1) * c.len / 2, p = [end - m.x, c.y + 0.75 - m.y];
            hands.set(m.id, { [-1]: p, 1: p });
          }
        }
        for (const m of men) this.drawOne(B, m, dt, clearT, hands.get(m.id));
        this.drawHome(B, L);
      }
      this.hintList = [];
      if (s.phase === PHASE.PLAY && myChar >= 0) this.hint(B);
      if (clearT >= 0) this.confetti(B, clearT);
    }
    // little particles
    for (const p of this.parts) { p.t += dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const p of this.parts) B.add('sph', new X().t(p.x, p.y, 0.4).s(0.12 * (1 - p.t / p.life) + 0.03), p.c, 0.3, 0.3, 0);
    this.r.upload('frame', B);
    void H;
  }

  // the curtain opens (transition.js): show the whole level a moment, then glide in to this player's man
  intro() { this.introUntil = this.t + 1.6; this.cam && (this.cam.z = 0); }

  // the finale's fireworks: bursts of coloured sparks over the house, one after another
  fireworks(B, t) {
    const COL = ['#F2C230', '#E25C9A', '#7FD0FF', '#E85D2A', '#2F9E6A', '#FFFFFF'];
    for (let k = 0; k < 4; k++) {
      const period = 2.2, ph = (t + k * 0.55) % period, n = Math.floor((t + k * 0.55) / period);
      const cx = 16 + (k % 2 ? 1 : -1) * (10 + Math.sin(n * 2.3 + k * 1.7) * 2.5), cy = 9.6 + Math.cos(n * 1.9 + k) * 1.2, c = COL[(n + k) % COL.length];   // (in the sky either side of the house)
      if (ph < 0.35) { B.add('sph', new X().t(cx, cy - (0.35 - ph) * 14, -5).s(0.18), '#FFF4C2', 0, 1, 0); continue; }   // (rising)
      const q = ph - 0.35, fade = Math.max(0, 1 - q / 1.6);
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * Math.PI * 2, r = q * 2.6 * (0.85 + (i % 3) * 0.1);
        B.add('sph', new X().t(cx + Math.cos(a) * r, cy + Math.sin(a) * r - q * q * 1.6, -5).s(0.22 * fade + 0.02), c, 0, 1, 0);
      }
    }
  }

  // where each tie's man is now (for gumdrops carried on heads)
  menByChar() { const out = []; for (const m of this.allMen()) out[m.char] = { x: m.x, y: m.y }; return out; }

  // every man in the level: this one (from the physics) and the friends (as last reported)
  *allMen() {
    const me = this.myPlayer();
    if (this.body && me) yield { id: this.me, char: this.body.char, outfit: me.outfit, x: this.body.x, y: this.body.y, vx: this.body.vx, vy: this.body.vy, grounded: this.body.grounded, facing: this.body.facing, pose: this.bubble ? POSE.BUBBLE : POSE.PLAY, push: this.body.push, atGoal: me.atGoal, mine: true };
    for (const v of this.views.values()) yield v;
  }

  drawOne(B, m, dt, clearT, hands) {
    const a = this.animFor(m.id), t = this.t;
    // motion: running phase, squash on landing, trailing hats and ties
    const sp = Math.min(1, Math.abs(m.vx) / 6);
    a.speed = approach(a.speed, m.grounded ? sp : sp * 0.3, dt * 10);
    a.run += dt * Math.abs(m.vx) * (m.char === 1 ? 1.7 : m.char === 2 ? 3.4 : 2.8);
    if (m.grounded && !a.wasGrounded) a.squash = 1;
    a.wasGrounded = m.grounded;
    a.squash = Math.max(0, a.squash - dt * (m.char === 1 ? 3 : 5));
    a.lag[0] = approach(a.lag[0], -m.vx * 0.12, dt * (m.char === 1 ? 4 : 8));
    a.lag[1] = approach(a.lag[1], -m.vy * 0.05, dt * 6);
    if ((a.blinkT -= dt) <= 0) { a.blink = 1; a.blinkT = (m.char === 1 ? 3 : 2) + Math.random() * 3; }
    a.blink = Math.max(0, a.blink - dt * (m.char === 1 ? 4 : 9));
    a.spinT = Math.max(0, a.spinT - dt);
    // dust: little clouds behind running feet, a puff when a friend jumps off (this player's own puff is in play())
    if ((a.dustT = (a.dustT || 0) - dt) <= 0 && m.grounded && Math.abs(m.vx) > 4.5 && m.pose === POSE.PLAY) { a.dustT = 0.16; this.puff(m.x - Math.sign(m.vx) * 0.35, m.y + 0.05, 2, '#E9D8BF', 0.5); }
    if (!m.mine && m.vy > 8 && (a.prevVy ?? 0) <= 2 && m.pose === POSE.PLAY) this.puff(m.x, m.y, 5, '#E9D8BF');
    a.prevVy = m.vy;
    // the face: cheering at the goal, surprised when a friend pops into a bubble, straining at the cube, bored
    // (Ingefära falls asleep) when nothing happens for a while
    const idle = m.mine ? this.idleT : (Math.abs(m.vx) < 0.1 ? (a.idle += dt) : (a.idle = 0));
    const friendBubbled = [...this.allMen()].some((o) => o.id !== m.id && o.pose === POSE.BUBBLE);
    let mood = 'glad';
    if (m.pose === POSE.BUBBLE) mood = 'surprised';
    else if (clearT >= 0 || m.atGoal) mood = 'cheer';
    else if (friendBubbled) mood = 'surprised';
    else if (m.push) mood = 'strain';
    else if (idle > 6) mood = 'bored';
    // where the eyes look: the nearest friend, else the nearest sprinkle
    let look = [m.facing * 0.5, 0], bestD = 6;
    for (const o of this.allMen()) if (o.id !== m.id) { const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < bestD) { bestD = d; look = [(o.x - m.x) / Math.max(1, d), (o.y - m.y) / Math.max(1, d)]; } }
    const pose = { t: t + m.char * 1.3, run: a.run, speed: a.speed, vy: m.grounded ? 0 : m.vy, squash: a.squash, face: mood, blink: a.blink, look, lag: a.lag, turn: m.facing * 0.42 };
    if (a.spinT > 0) pose.spin = (1 - a.spinT / 0.6) * Math.PI * 2;
    let lift = 0;
    if (clearT >= 0) {   // the celebration, each in his own way
      if (m.char === 0) { const k = (clearT * 1.1) % 1.6; if (k < 1) { pose.flip = -k * Math.PI * 2 * 2; lift = Math.sin(k * Math.PI) * 1.6; } }
      else if (m.char === 1) pose.wave = 1;
      else { pose.clap = 1; lift = Math.abs(Math.sin(clearT * 5)) * 0.5; }
      pose.turn = 0;
    } else if (m.atGoal) { if (m.char === 1) pose.wave = 1; else if (m.char === 2) { pose.wave = 1; pose.spin = Math.sin(t * 2) * 0.5; } else lift = Math.abs(Math.sin(t * 7)) * 0.25; pose.turn = 0; }
    else if (idle > 6 && m.char === 1) pose.face = 'bored';
    if (hands && !m.atGoal) { pose.hands = hands; pose.turn = 0; if (pose.face === 'bored') pose.face = 'glad'; }
    const x = new X().t(m.x, m.y + lift, 0);
    drawMan(B, x, m.char, m.outfit, pose);
    if (m.pose === POSE.BUBBLE) {
      const r = BODY[m.char].h * 0.9 + 0.3, k = new X().t(m.x, m.y + BODY[m.char].h / 2, 0.3);
      B.add('torus', k.rx(Math.PI / 2).s(r * 2 + Math.sin(t * 4) * 0.08), '#BFE8FF', 0.95, 0.35, 0.4);
      B.add('sph', k.t(-r * 0.45, r * 0.45, 0.3).s(0.25, 0.35, 0.1), '#FFFFFF', 0.5, 0.8, 0);
    }
    // Ingefära asleep: little rising bubbles
    if (pose.face === 'bored' && m.char === 1) for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; B.add('sph', new X().t(m.x + 0.4 + k * 0.6, m.y + 1.7 + k * 1.2, 0.2).s(0.08 + k * 0.12), '#FFFFFF', 0.4, 0.4, 0.5); }
  }

  // the stove's household (the kitchen: the tomte and the goat stayed home) and the hiding pig
  drawHome(B, L) {
    const s = this.S, t = this.t, lt = this.levelT || 0;
    if (L.helpers && L.theme === 'house') {   // alone, the tomte holds the cane's other end; the goat waits by the door
      const hp = L.helpers, cast = [...s.players.values()].filter((p) => p.char >= 0).length, c = L.house.cane, cx = s.sw[HOUSE.CANE_X] / 8;
      const held = s.sw[HOUSE.CANE_HOLD] || 0, me = this.body;
      if (cast < 2 && !s.sw[HOUSE.CANE_DONE] && me) {
        const side = me.x > cx ? -1 : 1;
        drawTomte(B, new X().t(cx + side * (c.len / 2 + 0.35), c.y, 0.1), { t, wave: held ? 0 : 1, look: -side });
      } else drawTomte(B, new X().t(hp.tomte[0], hp.tomte[1], hp.tomte[2]), { t, wave: s.flags & FLAG.STAR ? 1 : 0 });
      drawGoat(B, new X().t(hp.goat[0], hp.goat[1], hp.goat[2]), { t, facing: -1, nod: s.flags & FLAG.STAR ? 1 : 0.3 });
    } else if (L.helpers && L.theme === 'window') {   // alone: the goat holds the first switch, the tomte waits up top
      const hp = L.helpers, cast = [...s.players.values()].filter((p) => p.char >= 0).length;
      if (cast < 2) {
        const sw = L.switches[hp.hold], top = L.switches.filter((w) => w.candle)[hp.light];
        drawGoat(B, new X().t(sw.x, sw.y, -0.65), { t, facing: 1, nod: 0.4 });   // (behind: the player can pass in front)
        drawTomte(B, new X().t(top.x + 0.25, top.y - 0.8, -0.3), { t, wave: s.sw[L.switches.indexOf(top)] ? 0 : 1 });
      } else {
        drawGoat(B, new X().t(hp.goat[0], hp.goat[1], hp.goat[2]), { t, facing: 1, nod: 0.5 });
        drawTomte(B, new X().t(hp.tomte[0], hp.tomte[1], hp.tomte[2]), { t, wave: 1 });
      }
    } else if (L.helpers) {   // the tomte and the goat came looking for their pig; with a friend missing, they help
      const hp = L.helpers, cast = [...s.players.values()].filter((p) => p.char >= 0).length;
      const tops = L.scale ? panTops(L.scale, this.lift ?? s.lift) : null, lx = L.scale ? L.scale.left[0] + 0.5 : 0;
      const nearLadle = this.body && this.body.x < (L.switches?.[0]?.bridge?.x1 ?? 0);
      if (cast < 2 && L.catapult && nearLadle) {   // alone at the ladle: the goat waits by the handle, and hops on
        const k = this.goatHopT >= 0 && this.goatHopT < 0.8 ? Math.sin(this.goatHopT / 0.8 * Math.PI) : 0;
        drawGoat(B, new X().t(hp.catapult[0], hp.catapult[1] + k * (L.catapult.handle[2] - 2 + 0.6), hp.catapult[2]), { t, facing: -1, nod: 0.3 });
      } else if (cast < 3 && tops) drawGoat(B, new X().t(lx + 0.5, tops.left, -0.55), { t, facing: 1, nod: 0.3 });   // (at the back of the pan, beside whoever stands on it)
      else drawGoat(B, new X().t(hp.goat[0], hp.goat[1], hp.goat[2]), { t, facing: -1, nod: 0.5 });
      if (cast < 2 && tops) drawTomte(B, new X().t(lx + 1.6, tops.left, -0.5), { t, wave: 0.5 });
      else drawTomte(B, new X().t(hp.tomte[0], hp.tomte[1], hp.tomte[2]), { t, wave: 1, look: -1 });
    }
    if (L.home) {
      const h = L.home, leaving = lt < 10;
      drawTomte(B, new X().t(h.x, h.y, h.z), { t, wave: leaving ? 1 : 0, look: lt > 4 && lt < 9 ? 1 : 0 });
      drawGoat(B, new X().t(h.x + 1.5, h.y, h.z - 0.1), { t, facing: lt > 4 && lt < 9 ? 1 : -1, nod: leaving ? 1 : 0.2 });
    }
    if (!L.pig) return;
    const p = L.pig;
    if (s.flags & FLAG.PIG) {   // found: a happy hop, then off ahead to the next level
      const ft = this.pigFoundAt == null || this.pigFoundAt < 0 ? 99 : this.t - this.pigFoundAt;
      if (ft > 4) return;
      const [sx, sy] = pigSpot(L), run = Math.max(0, ft - 0.9);
      drawPig(B, new X().t(sx + run * run * 2.2, sy + (run > 0 ? Math.abs(Math.sin(run * 9)) * 0.15 : 0), p.z * Math.max(0, 1 - ft) + 0.3), { t, hop: ft < 0.9 ? ft / 0.9 : 0, happy: ft < 2, walk: t * 12, speed: run > 0 ? 1 : 0, facing: 1 });
      return;
    }
    const at = pigAt(L, lt);
    if (!at.walking && !at.waiting) {   // hiding: peeking out now and then, more when someone is close
      const [sx, sy] = pigSpot(L);
      const close = [...this.allMen()].some((m) => Math.hypot(m.x - sx, m.y - sy) < 4.5);
      const peek = close ? 0.75 + Math.sin(t * 3) * 0.25 : Math.max(0, Math.sin(t * 0.8)) ** 2;
      drawPig(B, new X().t(p.x + p.peek * peek * 1.05, p.y, p.z), { t, facing: p.peek, walk: 0, speed: 0 });
      // nobody has found him for a while: a little pink arrow
      if (s.phase === PHASE.PLAY && lt > pigHiddenAt(L) + 45) {
        const k = new X().t(sx, sy + 1.9 + Math.abs(Math.sin(t * 3)) * 0.25, 0.4);
        B.add('cone', k.rz(Math.PI).s(0.45, 0.5, 0.35), '#E25C9A', 0.4, 0.25);
      }
    } else drawPig(B, new X().t(at.x, at.y, at.z), { t, walk: t * 12, speed: at.walking ? 1 : 0, facing: at.waiting ? 1 : at.facing });
  }

  // the arrows: over what to do next (hints.js); their pictures are bubbles the page puts over them
  hint(B) {
    this.hintList = hintsFor(this);
    const col = CHARS[this.myChar()]?.tie || '#9A5622';
    this.hintList.forEach((h, i) => {
      const k = new X().t(h.x, h.y + Math.abs(Math.sin(this.t * 3 + i)) * 0.35, 0.6);
      B.add('cone', k.rz(Math.PI).s(0.8, 0.9, 0.55), col, 0.4, 0.3);
      B.add('cap', k.t(0, 0.65, 0).s(0.34, 0.8, 0.34), col, 0.4, 0.3);
    });
  }

  confetti(B, ct) {
    for (let i = 0; i < 90; i++) {
      const x = (i * 7.77) % W, fall = (ct * (2 + (i % 5) * 0.4) + (i * 0.37) % 1 * 6) % 20;
      const y = H + 1 - fall;
      B.add('cube', new X().t(x + Math.sin(ct * 2 + i) * 0.5, y, 1 + (i % 4) * 0.5).rz(ct * 3 + i).rx(ct * 2 + i).s(0.25, 0.14, 0.03), ['#E85D2A', '#2456A6', '#F2C230', '#2F9E6A', '#E25C9A', '#FFFFFF'][i % 6], 0.3, 0.2, 0);
    }
  }

  // the lobby: the three on the baking tray in front of the oven, wearing what their players chose
  drawLobby(B) {
    const s = this.S;
    const takenBy = new Map();
    for (const p of s.players.values()) if (p.char >= 0) takenBy.set(p.char, p);
    for (let c = 0; c < 3; c++) {
      const p = takenBy.get(c), mine = p && p.id === this.me;
      const outfit = mine && this.localOutfit ? this.localOutfit : p ? p.outfit : null;
      const a = this.animFor(100 + c);
      if ((a.blinkT -= 1 / 60) <= 0) { a.blink = 1; a.blinkT = 2 + Math.random() * 3; }
      a.blink = Math.max(0, a.blink - 0.12);
      const preview = !p && this.localChar === c;
      const pose = { t: this.t + c, run: 0, speed: 0, face: p?.ready ? 'cheer' : 'glad', blink: a.blink, look: [0, 0], lag: [Math.sin(this.t * 2 + c) * 0.1, 0], turn: 0 };
      // dressing: a wave; in the lobby: waiting happily, bobbing; pressed start: arms up, hopping
      if (mine && !p.ready) pose.wave = 1;
      let hop = 0;
      if (p?.ready && !p.go) { pose.wave = 0.6; pose.t += c; hop = Math.abs(Math.sin(this.t * 3 + c)) * 0.06; }
      if (p?.go) { pose.cheer = 1; pose.face = 'cheer'; hop = Math.abs(Math.sin(this.t * 6 + c)) * 0.25; }
      if (s.phase === PHASE.COUNT) pose.face = 'cheer';
      if (!pose.wave && !pose.clap && !pose.cheer) {   // the free ones hold hands with a free neighbour
        const free = (k) => { const q = takenBy.get(k); return k >= 0 && k < 3 && !(q && (q.ready || q.id === this.me)); };
        const hands = {};
        for (const sd of [-1, 1]) if (free(c + sd)) hands[sd] = handPoint(c, c + sd, LOBBY_X[c], LOBBY_X[c + sd], 0, 0);
        if (hands[-1] || hands[1]) pose.hands = hands;
      }
      drawMan(B, new X().t(LOBBY_X[c], 2.35 + hop, 0.4), c, preview ? this.localOutfit : outfit, pose);
    }
  }

  // where each hint's bubble goes (CSS pixels in the canvas), over its arrow
  hintsOn(fn) {
    const s = this.S;
    if (!s || !this.r.vp || s.phase !== PHASE.PLAY) return;
    const w = this.r.canvas.clientWidth, h = this.r.canvas.clientHeight;
    (this.hintList || []).forEach((hh, i) => { const p = project(this.r.vp, [hh.x + (hh.bx || 0), hh.y + 1.6 + (hh.by || 0), 0.6], w, h); if (p) fn(hh, p, i); });
  }

  // name pills over each man (CSS pixels in the canvas)
  tagsOn(fn) {
    const s = this.S;
    if (!s || !this.r.vp) return;
    const w = this.r.canvas.clientWidth, h = this.r.canvas.clientHeight;
    if (s.phase === PHASE.LOBBY || s.phase === PHASE.COUNT || s.phase === PHASE.FINALE) return;
    for (const m of this.allMen()) {
      const p = project(this.r.vp, [m.x, m.y + headTop(m.char) + 0.45 + (m.pose === POSE.BUBBLE ? 0.6 : 0), 0], w, h);
      if (p) fn(m, p);
    }
  }

  view() {
    const s = this.S, lobby = !s || s.phase === PHASE.LOBBY || s.phase === PHASE.COUNT;
    const level = lobby ? 0 : s.phase === PHASE.FINALE ? LEVELS.length - 1 : s.level, look = LOOKS[LEVELS[level].theme];
    const light = { ...look.light, center: [16, 9, -1], half: [24, 20] };
    if (lobby) return { eye: [3, 4.1, 9.2], target: [3, 3.55, 0], fov: 0.6, light, bg: look.bg, line: 0.0022 };
    if (s.phase === PHASE.FINALE) return { eye: [16, 6.6, 16.5], target: [16, 5.6, 0], fov: 0.62, light, bg: look.bg, line: 0.0022 };
    // between the whole level (z 0) and following this player (z 1), kept inside the level
    const c = this.cam || { x: W / 2, y: FULL.y, z: 0 }, z = c.z * c.z * (3 - 2 * c.z);
    const half = FULL.half * (1 - z * (1 - ZOOM)), hw = half * 16 / 9;
    const fov = 2 * Math.atan(half / FULL.dist);
    const x = lerp(W / 2, Math.max(hw, Math.min(W - hw, c.x)), z);
    const y = lerp(FULL.y, Math.max(FULL.y - FULL.half + half, Math.min(FULL.y + FULL.half - half, c.y)), z);
    return { eye: [x, y + FULL.tilt, FULL.dist], target: [x, y, 0], fov, light, bg: look.bg, line: 0.0018 };
  }
}
export const LOBBY_X = [1.15, 3, 4.85];

// where two friends' hands meet, from one's feet: halfway between them, a little below their shoulders
function handPoint(ca, cb, xa, xb, ya, yb) {
  const sa = BUILDS[ca].shoulder[1], sb = BUILDS[cb].shoulder[1];
  return [(xb - xa) / 2, ((ya + sa) + (yb + sb)) / 2 - 0.22 - ya];
}
// friends standing still side by side hold hands (each hand only once: the nearest friend on that side)
function holdHands(men) {
  const out = new Map(), still = men.filter((m) => m.pose === POSE.PLAY && m.grounded && Math.abs(m.vx) < 0.4 && !m.atGoal);
  for (const a of still) for (const side of [-1, 1]) {
    let best = null, bd = 2.1;
    for (const b of still) {
      if (b === a) continue;
      const dx = (b.x - a.x) * side;
      if (dx > 0.6 && dx < bd && Math.abs(b.y - a.y) < 0.25) { best = b; bd = dx; }
    }
    if (!best) continue;
    const h = out.get(a.id) || {};
    h[side] = handPoint(a.char, best.char, a.x, best.x, a.y, best.y);
    out.set(a.id, h);
  }
  return out;
}
// the whole level in view (as the design's sketches), and how much of it the following camera shows
const FULL = { y: 9.05, tilt: 1.05, dist: 34, half: 34 * Math.tan(0.555 / 2) };
const ZOOM = 0.72;
export { CLEAR_SECONDS };
