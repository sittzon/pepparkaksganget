// The shared game: one room of up to three gingerbread men, each on his own device. On fieldkit's server parts: a
// SnapshotSession per device (snapshots as deltas against what it confirmed, events, backpressure) and a fixed 20 Hz
// loop (server.js). The messages are in shared/protocol.js, the levels in shared/levels.js. The server keeps one per
// group (a code of three pictures); playing alone, the page runs one itself (public/local.js), with no server at all.
//
//   lobby     everyone picks a gingerbread man (one each) and dresses him; when all have pressed Klar: 3, 2, 1
//   play      each device reports its own man; the room keeps the sprinkle jar, the button and ladder, the sugar
//             cube, the baubles, star and light bridge, and opens the goal once everyone playing stands in it
//   clear     a few seconds of celebration, then the next level (after the third: the finale, the house)
//
// Fewer than three is fine: a button or bauble whose tie isn't playing can be pressed by anyone / is lit already,
// and a man alone finds the ladder down (nobody to build a tower with).
import { Reader, Writer } from '../fieldkit/wire/codec.js';
import { EventQueue, SnapshotSession, createNetStats } from '../fieldkit/server/session.js';
import { VERSION, MAX_DEVICES, C, S, E, PHASE, POSE, FLAG, NO_STATE, NOBODY, TICK_RATE, COUNT_SECONDS, CLEAR_SECONDS, PIG_BONUS, canStart, HATS, EYES, FACES, CHARS, readState, writeCommon } from './protocol.js';
import { W, LEVELS, pigHiddenAt, pigSpot, PIG_REACH, PAN_LEFT, PAN_RIGHT, candlesLit, HOUSE, houseDone } from './levels.js';
import { BODY } from './physics.js';

const TYPES = { events: S.EVENTS, snapshot: S.SNAPSHOT, delta: S.DELTA };
const houseStart = (H) => { const sw = new Array(HOUSE.SIZE).fill(0); sw[HOUSE.CANE_X] = Math.round(H.cane.x * 8); return sw; };
const GRACE_MS = 10000;      // a dropped device has this long to come back as the same player
const CUBE_SPEED = 2.4;      // units a second while someone pushes
const BRIDGE_SECONDS = 2;    // the light bridge grows this long
const LIT = [FLAG.LIT0, FLAG.LIT1, FLAG.LIT2];
const LIFT_SPEED = 1.2;     // the scale moves this much of its way a second
// a resume token (Node and the browser both have crypto.getRandomValues)
const newToken = () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');

export class Room {
  // code: the group's pictures (told to each device in the welcome; '' alone); createSession(conn): what sends the
  // snapshots (a SnapshotSession over a socket; the page's own room needs no deltas)
  constructor({ log = () => {}, code = '', createSession = null } = {}) {
    this.log = log; this.code = code;
    this.createSession = createSession || ((conn) => new SnapshotSession(conn, { types: TYPES, stats: this.stats }));
    this.emptySince = 0;
    this.tick = 0; this.players = new Map(); this.nextId = 1;
    this.events = new EventQueue(256); this.stats = createNetStats(); this.common = new Writer(512);
    this.phase = PHASE.LOBBY; this.phaseAt = 0; this.level = 0; this.round = 0; this.bank = 0;
    this.taken = []; this.flags = 0; this.bridge = 0; this.cubeX = 0; this.owner = -1; this.pantryPlays = 0;
    this.sw = []; this.lift = 0; this.bowlT = 0; this.goatHop = 0; this.startAt = 0;
  }

  // ---------- phases and levels ----------
  setPhase(ph) { this.phase = ph; this.phaseAt = this.tick; }
  seconds() { return (this.tick - this.phaseAt) / TICK_RATE; }
  // the levels anyone in the room has finished (each device remembers its own)
  doneMask() { let m = 0; for (const p of this.players.values()) m |= p.done || 0; return m; }
  startLevel(i, fresh = false) {
    const L = LEVELS[i];
    this.level = i; this.round = (this.round % 255) + 1;
    if (fresh || i === 0) this.bank = 0;
    this.taken = L.sprinkles.map(() => false);
    this.flags = 0; this.bridge = 0; this.cubeX = L.cube ? L.cube.x : 0;
    this.sw = L.house ? houseStart(L.house) : (L.switches || []).map(() => 0); this.lift = 0; this.bowlT = 0;
    for (const p of this.players.values()) p.onHandle = false;
    // the coloured button: a different tie each time the pantry is played, so everyone gets to press it
    this.owner = L.button ? (L.button.owner === 'rotate' ? this.pantryPlays++ % CHARS.length : L.button.owner) : -1;
    for (const p of this.players.values()) { p.atGoal = false; p.state = { ...NO_STATE }; }
    this.setPhase(PHASE.PLAY);
    this.events.push().u8(E.START).u8(i);
  }
  toLobby() {
    for (const p of this.players.values()) { p.ready = false; p.go = false; p.atGoal = false; p.state = { ...NO_STATE }; }
    this.setPhase(PHASE.LOBBY);
  }

  // ---------- players ----------
  cast() { return [...this.players.values()].filter((p) => p.char >= 0); }
  add(conn) {
    const p = { id: this.nextId++, conn, grace: false, token: newToken(), char: -1, outfit: { hat: 0, eyes: 0, face: 0 }, ready: false, go: false, done: 0, atGoal: false, state: { ...NO_STATE }, events: new EventQueue(32) };
    p.session = this.createSession(conn);
    this.players.set(p.id, p);
    if (this.nextId > 250) this.nextId = 1;   // (ids are a byte on the wire, 0 is nobody)
    return p;
  }
  pick(p, ch) {
    if (ch === NOBODY) { p.char = -1; p.ready = false; p.go = false; return; }
    if (ch >= CHARS.length || [...this.players.values()].some((q) => q !== p && q.char === ch)) return;
    if (p.char !== ch) { p.char = ch; p.ready = false; p.go = false; p.state = { ...NO_STATE }; }
  }

  // ---------- the level's shared things ----------
  play() {
    const L = LEVELS[this.level];
    const cast = this.cast(), present = new Set(cast.map((p) => p.char));
    const active = cast.filter((p) => p.state.pose !== POSE.NONE && p.state.round === this.round);
    const near = (p, x, y, r) => Math.hypot(p.state.x - x, p.state.y + BODY[p.char].h / 2 - y) < r;

    // the coloured button drops the spaghetti ladder (alone, it's down already)
    if (L.button && !(this.flags & FLAG.LADDER)) {
      const b = L.button, anyone = this.owner < 0 || !present.has(this.owner);
      const presser = active.find((p) => (anyone || p.char === this.owner) && p.state.grounded && Math.abs(p.state.x - b.x) < b.w / 2 + 0.3 && Math.abs(p.state.y - b.y) < 0.35);
      if (presser || cast.length < 2) {
        this.flags |= FLAG.LADDER;
        this.events.push().u8(E.PRESS).u8(presser ? presser.char : NOBODY);
      }
    }
    // the sugar cube slides while someone walks into its side
    if (L.cube) {
      const c = L.cube;
      for (const p of active) {
        const d = p.state.push;
        if (!d || Math.abs(p.state.y - c.y) > 0.4) continue;
        const side = this.cubeX - d * (c.s / 2 + BODY[p.char].w / 2);
        if (Math.abs(p.state.x - side) < 0.6) this.cubeX = Math.max(c.min, Math.min(c.max, this.cubeX + d * CUBE_SPEED / TICK_RATE));
      }
    }
    // the baubles: each lit by its own tie (or already lit, when nobody wears that tie); all three light the star,
    // and the star grows the light bridge
    if (L.baubles) {
      L.baubles.forEach((b, i) => {
        if (this.flags & LIT[i]) return;
        const by = active.find((p) => p.char === b.char && near(p, b.x, b.y, 1.1));
        if (by || !present.has(b.char)) { this.flags |= LIT[i]; this.events.push().u8(E.LIT).u8(i); }
      });
      if (!(this.flags & FLAG.STAR) && L.baubles.every((_, i) => this.flags & LIT[i])) { this.flags |= FLAG.STAR; this.events.push().u8(E.STAR); }
      if (this.flags & FLAG.STAR) this.bridge = Math.min(1, this.bridge + 1 / (BRIDGE_SECONDS * TICK_RATE));
    }
    // buttons anyone can press (a bridge tips over, a ladder drops), switches that only work while held, candles lit
    // by touching them
    const hasCandles = !!L.switches?.some((w) => w.candle), wasLit = candlesLit(L, this.sw);
    (L.switches || []).forEach((w, i) => {
      if (w.candle) {
        if (this.sw[i]) return;
        const by = active.find((p) => near(p, w.x, w.y, 1.1));
        if (by) { this.sw[i] = 1; this.events.push().u8(E.LIT).u8(i); }
        return;
      }
      const by = active.find((p) => p.state.grounded && Math.abs(p.state.x - w.x) < w.w / 2 + 0.3 && Math.abs(p.state.y - w.y) < 0.35);
      if (w.hold) {   // (alone, the goat stands on it)
        const held = !!by || (cast.length < 2 && L.helpers?.hold === i);
        if (held && !this.sw[i]) this.events.push().u8(E.PRESS).u8(by ? by.char : NOBODY);
        this.sw[i] = held ? 1 : 0;
        return;
      }
      if (this.sw[i]) return;
      if (by) { this.sw[i] = 1; this.events.push().u8(E.PRESS).u8(by.char); }
    });
    // alone, the tomte lights the candle nobody could reach, once the others glow
    if (hasCandles && cast.length < 2 && L.helpers?.light != null) {
      const i = L.switches.findIndex((w, k) => w.candle && k - L.switches.findIndex((x) => x.candle) === L.helpers.light);
      if (!this.sw[i] && L.switches.every((w, k) => !w.candle || k === i || this.sw[k])) { this.sw[i] = 1; this.events.push().u8(E.LIT).u8(i); }
    }
    if (hasCandles && !wasLit && candlesLit(L, this.sw)) { this.flags |= FLAG.STAR; this.events.push().u8(E.STAR); }   // the window opens
    // the ladle: a friend landing on the handle throws whoever stands in the bowl up
    if (L.catapult) {
      const c = L.catapult, on = (p, [x0, x1, y]) => p.state.grounded && p.state.x > x0 && p.state.x < x1 && Math.abs(p.state.y - y) < 0.12;
      const inBowl = active.filter((p) => on(p, c.bowl));
      let launch = false;
      for (const p of active) { const now = on(p, c.handle); if (now && !p.onHandle) launch = true; p.onHandle = now; }
      this.bowlT = inBowl.length ? this.bowlT + 1 / TICK_RATE : 0;
      // (alone, jumping in the bowl throws you: the goat hops on the handle as you jump. That's the device's own doing)
      if (launch && inBowl.length) { for (const p of inBowl) this.events.push().u8(E.LAUNCH).u8(p.char); this.bowlT = 0; }
    }
    // the gravy-boat scale: while someone rides the right pan, it rises for each friend (or helper) on the left pan;
    // nobody on it, it stays down where it can be stepped on
    if (L.scale) {
      const onPan = (p, pan, n = 0) => n < 4 && (p.state.on === pan || (p.state.on && this.players.get(p.state.on) && onPan(this.players.get(p.state.on), pan, n + 1)));
      const helpers = (cast.length < 3 ? 1 : 0) + (cast.length < 2 ? 1 : 0);   // the goat, and alone the tomte too
      const riding = active.some((p) => onPan(p, PAN_RIGHT));
      const want = riding ? Math.min(2, active.filter((p) => onPan(p, PAN_LEFT)).length + helpers) / 2 : 0;
      const step = LIFT_SPEED / TICK_RATE;
      this.lift = this.lift < want ? Math.min(want, this.lift + step) : Math.max(want, this.lift - step);
    }
    if (L.house) this.house(L.house, active, present, cast, near);
    // the gingerbread pig, hiding: whoever touches him finds him (once he's got there), and he brings sprinkles
    if (L.pig && !(this.flags & FLAG.PIG) && this.seconds() >= pigHiddenAt(L)) {
      const [px, py] = pigSpot(L), by = active.find((p) => near(p, px, py + 0.4, PIG_REACH));
      if (by) { this.flags |= FLAG.PIG; this.bank += PIG_BONUS; this.events.push().u8(E.PIG).u8(by.char); }
    }
    // the goal: everyone who plays, standing in it
    const g = L.goal;
    for (const p of this.players.values()) p.atGoal = active.includes(p) && p.state.x > g.x0 && p.state.x < g.x1 && p.state.y > g.y0 - 0.1 && p.state.y < g.y1;
    if (cast.length && cast.every((p) => p.atGoal) && (!L.house || this.flags & FLAG.STAR)) {
      this.flags |= FLAG.OPEN;
      this.events.push().u8(E.CLEAR).u8(this.level);
      this.setPhase(PHASE.CLEAR);
    }
  }

  // the gingerbread house: gumdrops carried to the roof, windows lit, the candy cane carried to the door by two
  house(H, active, present, cast, near) {
    const sw = this.sw, ownerOf = (tie) => active.find((p) => p.char === tie);
    H.windows.forEach((w, i) => {
      if (sw[HOUSE.WIN + i]) return;
      const p = ownerOf(w.tie);
      if (!present.has(w.tie) || (p && near(p, w.x, w.y, 1.1))) { sw[HOUSE.WIN + i] = 1; if (p) this.events.push().u8(E.LIT).u8(i); }
    });
    H.gums.forEach((g, i) => {
      const k = HOUSE.GUM + i, st = sw[k], p = ownerOf(g.tie);
      if (st === HOUSE.PLACED) return;
      if (!present.has(g.tie)) { sw[k] = HOUSE.PLACED; return; }   // (the tomte put it there)
      if (st === 0 && p && p.state.pose === POSE.PLAY && near(p, g.home[0], g.home[1] + 0.4, 1.0)) { sw[k] = HOUSE.CARRIED; this.events.push().u8(E.PRESS).u8(g.tie); }
      else if (st === HOUSE.CARRIED) {
        if (!p || p.state.pose !== POSE.PLAY) sw[k] = 0;   // a bubble: the gumdrop rolls home
        else if (near(p, g.spot[0], g.spot[1] + 0.4, 1.0)) { sw[k] = HOUSE.PLACED; this.events.push().u8(E.LIT).u8(i); }
      }
    });
    // the candy cane: one friend at each end and it goes where they go; alone, the tomte holds the other end
    const c = H.cane;
    if (!sw[HOUSE.CANE_DONE]) {
      let x = sw[HOUSE.CANE_X] / 8;
      const ends = [x - c.len / 2, x + c.len / 2], grip = (p, e) => p.state.grounded && Math.abs(p.state.y - c.y) < 0.4 && Math.abs(p.state.x - e) < 1.0;
      const at = ends.map((e) => active.filter((p) => grip(p, e)).sort((a, b) => Math.abs(a.state.x - e) - Math.abs(b.state.x - e))[0] || null);
      if (at[0] && at[1] && at[0] === at[1]) at[Math.abs(at[0].state.x - ends[0]) < Math.abs(at[0].state.x - ends[1]) ? 1 : 0] = null;
      if (at[0] && at[1]) x = (at[0].state.x + at[1].state.x) / 2;
      else if (cast.length < 2 && (at[0] || at[1])) { const p = at[0] || at[1]; x = p.state.x + (at[0] ? c.len / 2 : -c.len / 2); }
      x = Math.max(c.len / 2, Math.min(W - c.len / 2, x));
      sw[HOUSE.CANE_HOLD] = (at[0] ? 1 << at[0].char : 0) | (at[1] ? 1 << at[1].char : 0);
      if (Math.abs(x - c.target) < 0.6) { x = c.target; sw[HOUSE.CANE_DONE] = 1; sw[HOUSE.CANE_HOLD] = 0; this.events.push().u8(E.PRESS).u8(NOBODY); }
      sw[HOUSE.CANE_X] = Math.round(x * 8);
    }
    if (!(this.flags & FLAG.STAR) && houseDone(sw)) { this.flags |= FLAG.STAR; this.events.push().u8(E.STAR); }   // the house lights up, the door opens
  }

  update() {
    this.tick++;
    if (!this.players.size) { if (this.phase !== PHASE.LOBBY) this.toLobby(); this.events.reset(); return; }
    // everyone with a gingerbread man must be ready; a device that hasn't picked one doesn't hold the others up
    // the waiting lobby: nothing starts by itself. Every player with a gingerbread man, dressed and in the lobby,
    // presses start (alone: "play alone"); when all have, the count begins, and stops if anyone takes it back
    // (a group on the server starts with two or more: playing alone is the menu's, a room of its own on the device)
    const cast = this.cast(), allGo = cast.length >= (this.code ? 2 : 1) && cast.every((p) => p.ready && p.go);
    if (this.phase === PHASE.LOBBY) {
      if (!canStart(this.startAt, this.doneMask())) this.startAt = 0;   // (whoever had finished the level before it left)
      if (allGo) this.setPhase(PHASE.COUNT);
    } else if (this.phase === PHASE.COUNT) {
      if (!allGo) this.setPhase(PHASE.LOBBY);
      else if (this.seconds() >= COUNT_SECONDS) this.startLevel(canStart(this.startAt, this.doneMask()) ? this.startAt : 0, true);
    } else if (this.phase === PHASE.PLAY) {
      if (!cast.length) this.toLobby(); else this.play();
    } else if (this.phase === PHASE.CLEAR) {
      if (this.seconds() >= CLEAR_SECONDS) { if (this.level + 1 < LEVELS.length) this.startLevel(this.level + 1); else this.setPhase(PHASE.FINALE); }
    }
    // the part every snapshot shares, written once
    const w = this.common.reset();
    writeCommon(w, this);
    const common = w.bytes().slice();
    for (const p of this.players.values()) {
      if (!p.conn) continue;
      p.session.flush(this.tick, this.events, p.events, (b) => b.u8(p.id), common);
    }
    this.events.reset();
  }

  message(p, data, conn) {
    const r = new Reader(data), type = r.u8();
    if (type === C.STATE) p.state = readState(r);
    else if (type === C.PICK) this.pick(p, r.u8());
    else if (type === C.OUTFIT) {
      const hat = r.u8(), eyes = r.u8(), face = r.u8();
      if (hat < HATS.length && eyes < EYES.length && face < FACES.length) p.outfit = { hat, eyes, face };
    } else if (type === C.READY) { p.ready = !!r.u8() && p.char >= 0; if (!p.ready) p.go = false; }
    else if (type === C.GRAB) {
      const round = r.u8(), i = r.u8();
      if (this.phase === PHASE.PLAY && round === this.round && i < this.taken.length && !this.taken[i] && p.char >= 0) {
        this.taken[i] = true; this.bank++;
        this.events.push().u8(E.GRAB).u8(i).u8(p.char);
      }
    } else if (type === C.AGAIN) { if (this.phase === PHASE.FINALE) this.toLobby(); }
    else if (type === C.PROGRESS) p.done = r.u8();
    else if (type === C.START) { const yes = !!r.u8(); if (this.phase === PHASE.LOBBY || this.phase === PHASE.COUNT) p.go = yes && p.ready; }
    else if (type === C.CHOOSE) { const n = r.u8(); if (this.phase === PHASE.LOBBY && n < LEVELS.length && canStart(n, this.doneMask())) this.startAt = n; }
    else if (type === C.ACK) p.session.ack(r.u32());
    else if (type === C.PING) conn.send(new Writer(17).u8(S.PONG).f64(r.f64()).f64(this.tick).bytes());
  }

  // a device's socket; hello: its first message, if the server already read it to find this group
  connect(conn, hello = null) {
    let p = null;
    const onMessage = (data, binary) => {
      if (!binary) return conn.close(1003, 'binary only');
      try {
        if (p) return this.message(p, data, conn);
        const r = new Reader(data);
        if (r.u8() !== C.HELLO) return conn.close(4001, 'expected hello');
        if (r.u8() !== VERSION) { conn.send(new Writer(16).u8(S.KICK).str('old').bytes()); return conn.close(4002, 'version'); }
        const token = r.str();
        p = [...this.players.values()].find((q) => q.token === token) || null;
        if (p) { p.conn = conn; p.grace = false; p.session = this.createSession(conn); }   // back after a drop
        else {
          if (this.players.size >= MAX_DEVICES) { conn.send(new Writer(16).u8(S.KICK).str('full').bytes()); return conn.close(4003, 'full'); }
          p = this.add(conn);
          this.events.push().u8(E.JOINED).u8(p.id);
        }
        conn.send(new Writer(64).u8(S.WELCOME).u8(p.id).u32(this.tick).str(p.token).str(this.code).bytes());
      } catch { conn.close(4000, 'bad message'); }
    };
    conn.on('message', onMessage);
    if (hello) onMessage(hello, true);
    conn.on('close', () => {
      if (!p || p.conn !== conn) return;
      const gone = p; gone.conn = null;
      const leave = () => { this.players.delete(gone.id); this.events.push().u8(E.LEFT).u8(gone.id); };
      if (gone.char < 0) return leave();   // (no man to keep: just gone)
      gone.grace = true;   // keeps his man a moment, in case he comes straight back
      setTimeout(() => { if (!gone.conn && this.players.get(gone.id) === gone) leave(); }, GRACE_MS).unref?.();
    });
  }
}
