// The hints, for a player in the situations where children got stuck: the pantry without the ladder (a tower first,
// the button only for its colour), the Christmas table (one in the ladle's bowl, one on its handle), the window sill
// (hold the switch for a friend), the house (carry your gumdrop). And a few places one could get stuck in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hintsFor } from '../public/hints.js';
import { LEVELS } from '../shared/levels.js';
import { PHASE, POSE, FLAG } from '../shared/protocol.js';
import { newBody, stepBody, worldFor } from '../shared/physics.js';

const at = (key) => LEVELS.findIndex((l) => l.key === key);
// a game as hints.js sees it: me (char, at x, y), friends, and the room's state
function game(key, char, x, y, { friends = [], cast = [char, ...friends.map((f) => f.char)], flags = 0, sw, owner = -1, cubeX } = {}) {
  const L = LEVELS[at(key)], players = new Map(cast.map((c, i) => [i + 1, { id: i + 1, char: c, atGoal: false }]));
  const S = { phase: PHASE.PLAY, level: at(key), flags, sw: sw || (L.switches || []).map(() => 0), owner, lift: 0, bridge: 0, players, me: 1 };
  if (key === 'house') S.sw = [0, 0, 0, 0, 0, 0, Math.round(L.house.cane.x * 8), 0, 0];
  return {
    S, body: newBody(char, x, y), bubble: null, cubeX: cubeX ?? L.cube?.x, lift: 0,
    views: new Map(friends.map((f, i) => [i + 2, { id: i + 2, char: f.char, x: f.x, y: f.y, pose: POSE.PLAY, grounded: true }])),
    myPlayer: () => players.get(1),
  };
}
const icons = (g) => hintsFor(g).map((h) => h.icon).sort().join(',');

test('the pantry with two: first the marshmallow, then a tower; the button only for its own colour', () => {
  assert.equal(icons(game('pantry', 0, 2, 2, { friends: [{ char: 1, x: 3, y: 2 }] })), 'bounce');
  assert.equal(icons(game('pantry', 1, 16, 7.2, { friends: [{ char: 0, x: 17, y: 7.2 }], owner: 0 })), 'tower', 'not his button: be the step');
  assert.equal(icons(game('pantry', 0, 16, 7.2, { friends: [{ char: 1, x: 17, y: 7.2 }], owner: 0 })), 'press,tower', 'his button: up on a friend, then press');
  assert.equal(icons(game('pantry', 0, 20, 11.2, { friends: [{ char: 1, x: 17, y: 7.2 }], owner: 0 })), 'press');
  assert.equal(icons(game('pantry', 1, 16, 7.2, { friends: [{ char: 0, x: 20, y: 11.2 }], owner: 0, flags: FLAG.LADDER })), 'climb');
  assert.equal(icons(game('pantry', 1, 20, 11.2, { friends: [{ char: 0, x: 20, y: 11.2 }], owner: 0, flags: FLAG.LADDER })), 'push');
});

test('the Christmas table with two: one in the bowl, one on the handle; the scale; the window sill: hold for a friend', () => {
  assert.equal(icons(game('table', 0, 3, 2, { friends: [{ char: 1, x: 4, y: 2 }] })), 'ladleBowl,ladleHandle');
  assert.equal(icons(game('table', 0, 3, 2)), 'ladleJump', 'alone: jump in the bowl, the goat hops on the handle');
  assert.equal(icons(game('table', 0, 22, 2, { friends: [{ char: 1, x: 23, y: 2 }], sw: [1, 0] })), 'scaleLeft,scaleRight');
  assert.equal(icons(game('table', 0, 22, 2, { sw: [1, 0] })), 'scaleRight', 'alone: just ride, the tomte and the goat are the weight');
  assert.equal(icons(game('window', 0, 3, 2, { friends: [{ char: 1, x: 4, y: 2 }] })), 'hold');
  const w = LEVELS[at('window')].switches.map(() => 0);
  assert.equal(icons(game('window', 1, 20, 2, { friends: [{ char: 0, x: 5, y: 2 }], sw: w })), 'hold', 'across, with a friend still behind');
});

test('the house: carry your own gumdrop, light your window, then the cane together', () => {
  assert.equal(icons(game('house', 2, 3, 2)), 'carry');
});

test('the window sill: either switch alone keeps the walkway', () => {
  const WIN = at('window'), L = LEVELS[WIN];
  for (const i of [0, 1]) {
    const sw = L.switches.map((_, k) => (k === i ? 1 : 0)), b = newBody(0, 11.5, 2), w = worldFor(WIN, { sw });
    for (let k = 0; k < 200; k++) stepBody(b, { dir: 1 }, 1 / 120, w);
    assert.equal(b.y, 2, `switch ${i}`);
  }
});

test('the pantry: the sugar cube pushed all the way left can still be pushed back', () => {
  const P = at('pantry'), L = LEVELS[P], w = worldFor(P, { cubeX: L.cube.min, ladder: true });
  const b = newBody(1, L.ladder.x, 11.2);   // just up the ladder: beside the cube's left side, on the shelf
  for (let k = 0; k < 10; k++) stepBody(b, {}, 1 / 120, w);
  assert.ok(b.grounded && b.x + b.w / 2 < L.cube.min - L.cube.s / 2, 'room to its left');
  let pushed = false;
  for (let k = 0; k < 120; k++) { stepBody(b, { dir: 1 }, 1 / 120, w); if (b.push === 1) pushed = true; }
  assert.ok(pushed);
});
