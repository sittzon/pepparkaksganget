// Pepparkaksgänget: the messages between the server (room.js) and each device (public/net.js), on fieldkit's wire
// codec. The same file runs in Node and in the browser (served at /shared/, beside /fieldkit/).
//
// Who decides what. Each device is the authority on its own gingerbread man (there is nothing to win, so nothing to
// cheat at): it runs the platformer physics (shared/physics.js) and sends where he is ~20 times a second. The server
// keeps everything the three share: the lobby (who is who, outfits, ready), the phase and level, the sprinkle jar,
// buttons, the spaghetti ladder, the sugar cube, the baubles, the star and the light bridge, and whether everyone has
// reached the cookie jar. It sends all of it in 20 snapshots a second (fieldkit deltas against what each device
// confirmed).
import { Reader, Writer } from '../fieldkit/wire/codec.js';

export const VERSION = 7;            // bump when a message changes: an old page is told to reload
export const TICK_RATE = 20, TICK_MS = 1000 / TICK_RATE, SNAPSHOT_EVERY = 1;
export const MAX_PLAYERS = 3;    // gingerbread men: the seats
export const MAX_DEVICES = 8;    // devices in the room (one without a man just watches, and blocks nobody)

// device -> server
export const C = { HELLO: 1, STATE: 2, ACK: 3, PING: 4, PICK: 5, OUTFIT: 6, READY: 7, GRAB: 8, AGAIN: 9, PROGRESS: 10, CHOOSE: 11, START: 12 };
// server -> device (snapshot and delta are framed by fieldkit's SnapshotSession)
export const S = { WELCOME: 10, SNAPSHOT: 11, DELTA: 12, EVENTS: 13, PONG: 14, KICK: 15 };
// events
export const E = { JOINED: 1, LEFT: 2, GRAB: 3, PRESS: 4, LIT: 5, STAR: 6, START: 7, CLEAR: 8, PIG: 9, LAUNCH: 10 };
// what the room is doing
export const PHASE = { LOBBY: 0, COUNT: 1, PLAY: 2, CLEAR: 3, FINALE: 4 };
// what a player's gingerbread man is doing
export const POSE = { NONE: 0, PLAY: 1, BUBBLE: 2 };
export const NOBODY = 255;
export const COUNT_SECONDS = 3, CLEAR_SECONDS = 6;

// The three. The tie is fixed and says who you are: its colour and pattern are on your buttons and your corner badge.
export const CHARS = [
  { key: 'kanel', name: 'Kanel', tie: '#E85D2A', pattern: 'prickar', shape: 'rund' },
  { key: 'ingefara', name: 'Ingefära', tie: '#2456A6', pattern: 'ränder', shape: 'lång' },
  { key: 'nejlika', name: 'Nejlika', tie: '#F2C230', pattern: 'stjärnor', shape: 'päron' },
];
// The wardrobe: one thing per place, 0 is none. Never orange, blue or yellow (those are the ties).
export const HATS = ['Ingen', 'Tomteluva', 'Mössa med tofs', 'Papperskrona', 'Kockmössa', 'Cylinderhatt', 'Renhorn'];
export const EYES = ['Inga', 'Runda glasyrbågar', 'Stjärnglasögon', 'Solglasögon', 'Hjärtglasögon'];
export const FACES = ['Inget', 'Chokladmustasch', 'Tomteskägg', 'Röd näsa'];

// Groups: the server keeps a room per group, named by a code of three pictures (CODE_PICTURES, a digit each), so
// children who can't read yet can tell it to each other. hello: JOIN the group `code`, or start a NEW one.
export const GROUP = { JOIN: 0, NEW: 1 };
export const CODE_LENGTH = 3;
export const CODE_PICTURES = ['Stjärna', 'Hjärta', 'Gran', 'Måne', 'Klocka', 'Polkagris', 'Snöflinga', 'Vante'];
export const isCode = (code) => typeof code === 'string' && code.length === CODE_LENGTH && [...code].every((d) => d >= '0' && d < String(CODE_PICTURES.length));
export const randomCode = () => Array.from({ length: CODE_LENGTH }, () => Math.floor(Math.random() * CODE_PICTURES.length)).join('');
export const helloMessage = (token, mode = GROUP.JOIN, code = '') => new Writer(64).u8(C.HELLO).u8(VERSION).str(token).u8(mode).str(code).bytes();
// the server's reading of a hello (null: not one); a hello from before groups has neither mode nor code
export function readHello(data) {
  const r = new Reader(data);
  if (r.u8() !== C.HELLO) return null;
  const version = r.u8(), token = r.str();
  const mode = r.left ? r.u8() : GROUP.JOIN, code = r.left ? r.str() : '';
  return { version, token, mode, code };
}
export const pickMessage = (char) => new Writer(2).u8(C.PICK).u8(char < 0 ? NOBODY : char).bytes();
export const outfitMessage = (o) => new Writer(4).u8(C.OUTFIT).u8(o.hat).u8(o.eyes).u8(o.face).bytes();
export const readyMessage = (yes) => new Writer(2).u8(C.READY).u8(yes ? 1 : 0).bytes();
export const grabMessage = (round, idx) => new Writer(3).u8(C.GRAB).u8(round).u8(idx).bytes();
export const againMessage = () => new Writer(1).u8(C.AGAIN).bytes();
// the level map: the levels this device has finished (a bit each), and where to start
export const progressMessage = (done) => new Writer(2).u8(C.PROGRESS).u8(done & 255).bytes();
export const chooseMessage = (level) => new Writer(2).u8(C.CHOOSE).u8(level).bytes();
// "start": every player with a gingerbread man presses it (and can take it back); when all have, the count begins
export const startMessage = (yes = true) => new Writer(2).u8(C.START).u8(yes ? 1 : 0).bytes();
// a level can be started once someone in the room has finished the one before it (or it)
export const canStart = (level, done) => level === 0 || !!(done & (1 << level)) || !!(done & (1 << (level - 1)));

// A player's gingerbread man. `on`: the id of the friend he stands on (0: none), and then `ox` is where along that
// friend's head, so the others draw him on top of the friend as they see that friend. `push`: -1 / 1 while he pushes
// the sugar cube.
export function writeState(w, s) {
  w.u8(s.round).pos(s.x).pos(s.y).i8(s.vx * 8).i8(s.vy * 4)
    .u8((s.grounded ? 1 : 0) | (s.facing < 0 ? 2 : 0) | ((s.pose & 3) << 2)).u8(s.on || 0).pos(s.ox || 0).i8(s.push || 0);
}
export function readState(r) {
  const round = r.u8(), x = r.pos(), y = r.pos(), vx = r.i8() / 8, vy = r.i8() / 4, f = r.u8(), on = r.u8(), ox = r.pos(), push = r.i8();
  return { round, x, y, vx, vy, grounded: !!(f & 1), facing: f & 2 ? -1 : 1, pose: (f >> 2) & 3, on, ox, push: Math.sign(push) };
}
export const stateMessage = (s) => { const w = new Writer(24).u8(C.STATE); writeState(w, s); return w.bytes(); };
export const NO_STATE = { round: 0, x: 0, y: 0, vx: 0, vy: 0, grounded: false, facing: 1, pose: POSE.NONE, on: 0, ox: 0, push: 0 };

// The world's switches, one bit each
export const FLAG = { LADDER: 1, LIT0: 2, LIT1: 4, LIT2: 8, STAR: 16, OPEN: 32, PIG: 64 };
export const PIG_BONUS = 5;   // sprinkles for finding the pig

// The snapshot body: the receiving player's id, then the part shared by all (written once a tick):
//   u8 phase, u8 level, u8 round, u16 ticks in this phase, u16 sprinkles in the jar, u8 where the map starts,
//   u8 the levels anyone here has finished,
//   u8 sprinkles in this level, their taken bits, u8 flags, u8 bridge (0..255), pos cube x, u8 button owner,
//   u8 switches, a byte each (pressed), u8 the scale's lift (0..255),
//   u8 players, players: u8 id, u8 char, u8 hat, u8 eyes, u8 face, u8 bits (ready, online, at the goal, pressed start), state
export function writeCommon(w, room) {
  w.u8(room.phase).u8(room.level).u8(room.round).u16(room.tick - room.phaseAt).u16(room.bank).u8(room.startAt).u8(room.doneMask());
  const n = room.taken.length; w.u8(n);
  for (let i = 0; i < n; i += 8) { let b = 0; for (let k = 0; k < 8 && i + k < n; k++) if (room.taken[i + k]) b |= 1 << k; w.u8(b); }
  w.u8(room.flags).u8(Math.round(room.bridge * 255)).pos(room.cubeX).u8(room.owner < 0 ? NOBODY : room.owner);
  w.u8(room.sw.length); for (const v of room.sw) w.u8(v);
  w.u8(Math.round(room.lift * 255));
  const ps = [...room.players.values()].filter((p) => p.conn || p.grace);
  w.u8(ps.length);
  for (const p of ps) {
    w.u8(p.id).u8(p.char < 0 ? NOBODY : p.char).u8(p.outfit.hat).u8(p.outfit.eyes).u8(p.outfit.face)
      .u8((p.ready ? 1 : 0) | (p.conn ? 2 : 0) | (p.atGoal ? 4 : 0) | (p.go ? 8 : 0));
    writeState(w, p.state);
  }
}
export function readSnapshot(r) {
  const tick = r.u32(), me = r.u8();
  const phase = r.u8(), level = r.u8(), round = r.u8(), phaseTicks = r.u16(), bank = r.u16(), startAt = r.u8(), done = r.u8();
  const n = r.u8(), taken = new Array(n).fill(false);
  for (let i = 0; i < n; i += 8) { const b = r.u8(); for (let k = 0; k < 8 && i + k < n; k++) taken[i + k] = !!(b & (1 << k)); }
  const flags = r.u8(), bridge = r.u8() / 255, cubeX = r.pos(), ow = r.u8(), owner = ow === NOBODY ? -1 : ow;
  const sw = []; for (let k = r.u8(); k > 0; k--) sw.push(r.u8());
  const lift = r.u8() / 255;
  const players = new Map();
  for (let k = r.u8(); k > 0; k--) {
    const id = r.u8(), ch = r.u8(), hat = r.u8(), eyes = r.u8(), face = r.u8(), bits = r.u8();
    players.set(id, { id, char: ch === NOBODY ? -1 : ch, outfit: { hat, eyes, face }, ready: !!(bits & 1), online: !!(bits & 2), atGoal: !!(bits & 4), go: !!(bits & 8), ...readState(r) });
  }
  return { tick, me, phase, level, round, phaseTicks, bank, startAt, done, taken, flags, bridge, cubeX, owner, sw, lift, players };
}
