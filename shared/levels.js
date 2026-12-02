// The three levels, as data both the server (room.js: buttons, the ladder, the cube, baubles, the goal) and every
// device (physics, drawing) read. The world is always 32 x 18 units (16:9) and a whole level fits on the screen.
// Units: about one gingerbread man high. y is up, x to the right; the players walk along z = 0.
//
//   solids    boxes: {x0, x1, y0, y1, kind}; oneWay: only the top, jumped through from below
//   bounce    one-way tops that throw you up: {x0, x1, y, v (the speed up), kind}
//   water     falling in turns you into a soap bubble (so does falling off the bottom)
//   sprinkles [x, y] in the shared jar
//   flags     checkpoints: you come back here after a bubble
//   goal      everyone who plays must be inside it (the cookie jar, the gingerbread house)
//   button    {x, y, w}: only the owner's tie can press it (owner -1: anyone); it drops the ladder
//   ladder    {x, y0, y1}: hold jump to climb, once it's down
//   cube      the sugar cube: {x, y, s (size), min, max}; pushed along its shelf, a step at the end
//   baubles   one per tie: {char, x, y}; all lit -> the star -> the light bridge
//   bridge    {x0, x1, y}: solid once it has grown
//   hint      where the pointing arrow goes, in order: the first whose condition isn't met yet
//   pig       where the gingerbread pig hides: {x, y, z (how far back), peek (-1 | 1: which side he peeks out of),
//             path: the way he runs there at the start, at: seconds into the level he sets off; found by touching him}
//   home      the stove where the tomte and the goat stayed: {x, y, z}
//   soft      (on a solid) slow to run through: the rice pudding
//   clementine  rolls to and fro along the table and nudges whoever it meets: clementineAt()
//   catapult  the ladle: whoever stands in its bowl is thrown up at v when a friend lands on the handle
//   scale     the gravy-boat scale: its right pan rises `rise` for each friend on its left pan (two at most)
//   switches  buttons anyone can press, each opening a bridge (a solid) or a ladder; `hold`: only while someone
//             stands on it (opening `opens[key]` while any switch with that key is held); `candle`: lit by touching
//   pane      a solid (the inner window) that goes once every candle is lit
//   house     the gingerbread house: windows (lit by touching, each by its own tie), gums (a gumdrop per tie, carried
//             on the head from home to its spot on the roof), the candy cane (carried by two to its target)
//   helpers   where the tomte and the goat stand, the goat's spot by the ladle handle; alone, the switch the goat
//             holds (`hold`) and the candle the tomte lights (`light`)
export const W = 32, H = 18;

const S = (x0, x1, y0, y1, kind, oneWay = false) => ({ x0, x1, y0, y1, kind, oneWay });

// sprinkles along an arc from a to b, peaking `lift` above the higher end
function arc(a, b, n, lift) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t;
    out.push([+x.toFixed(2), +(a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * lift).toFixed(2)]);
  }
  return out;
}
const row = (x0, x1, y, n) => Array.from({ length: n }, (_, i) => [+(x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0.5)).toFixed(2), y]);

// the Advent candlestick's seven candles: where each one's step is (x, the top of the step), rising to the middle
const CANDLES = [3.5, 5, 6.5, 9.9, 6.5, 5, 3.5].map((y, i) => [+(22.6 + i * 1.15).toFixed(2), y]);

export const LEVELS = [
  {
    key: 'kitchen', name: 'Köksbänken', theme: 'kitchen',
    spawn: [[1.4, 2.6], [2.6, 2.6], [3.8, 2.6]],
    solids: [
      S(0, 21, 0, 2, 'counter'), S(25, W, 0, 2, 'counter'),
      S(0.3, 5.6, 2, 2.35, 'tray'),
      S(9, 14, 3.25, 3.6, 'board', true),
      S(15.5, 19, 2, 5.6, 'flour'),
      S(22.1, 23.9, 1.6, 2, 'bridge'),
      S(7.4, 15, 8.0, 8.45, 'sill', true),
    ],
    bounce: [],
    water: { x0: 21, x1: 25, y: 1.2 },
    killY: -1,
    sprinkles: [
      ...row(6.2, 8.6, 2.5, 4),
      ...arc([8.6, 2.6], [10.2, 3.9], 3, 1.2), ...row(10.8, 13.2, 4.0, 3),
      ...arc([13.6, 4.0], [15.8, 6.0], 3, 1.0), ...row(16.4, 18.2, 6.0, 3),
      ...arc([19.4, 5.6], [20.6, 2.4], 2, 0.6),
      ...arc([21.0, 2.4], [25.0, 2.4], 4, 1.8),
      ...row(26.6, 27.8, 2.5, 2),
    ],
    flags: [{ x: 26.2, y: 2 }],
    goal: { x0: 27.6, x1: W, y0: 2, y1: 6, kind: 'jar', x: 30.2, y: 2 },
    home: { x: 2.2, y: 8.6, z: -1.2 },
    pig: { x: 9.3, y: 8.45, z: -0.9, peek: 1, cover: 'pot', at: 4, path: [[5.2, 8.6, -1.2], [6.3, 8.6, -1.1], [7.9, 8.45, -1.0], [9.3, 8.45, -0.9]] },
    hint: [{ until: 'goal', x: 30.2, y: 5.4 }],
  },
  {
    key: 'pantry', name: 'Skafferiet', theme: 'pantry',
    spawn: [[1.2, 2], [2.4, 2], [3.6, 2]],
    solids: [
      S(0, W, 0, 2, 'floor'),
      S(7, 19, 6.85, 7.2, 'shelf', true),
      S(14, 25.6, 10.85, 11.2, 'shelf', true),
      S(25.6, W, 14.25, 14.6, 'shelf', true),
    ],
    bounce: [{ x0: 5, x1: 7.4, y: 2.6, v: 21, kind: 'marshmallow' }],
    water: null,
    killY: -1,
    sprinkles: [
      ...arc([4.4, 3.2], [7.8, 9.4], 4, 0.8),
      ...row(8.4, 12.6, 7.6, 4),
      ...arc([15.6, 8.2], [17.6, 11.8], 3, 0.6),
      ...row(19, 23.6, 11.6, 4),
      ...row(26.8, 28.4, 15.0, 2),
      ...row(10, 13, 2.5, 3),
    ],
    flags: [{ x: 9.2, y: 7.2 }, { x: 15, y: 11.2 }],
    goal: { x0: 27.6, x1: W, y0: 14.6, y1: 18, kind: 'jar', x: 30.2, y: 14.6 },
    pig: { x: 9.3, y: 7.2, z: -2.5, peek: 1 },
    button: { x: 22.6, y: 11.2, w: 1.4, owner: 'rotate' },
    ladder: { x: 14.7, y0: 7.2, y1: 11.2 },
    cube: { x: 18, y: 11.2, s: 1.3, min: 16.2, max: 24.95 },
    hint: [{ until: 'ladder', x: 22.6, y: 13.2 }, { until: 'goal', x: 30.2, y: 17.4 }],
  },
  {
    // The Christmas table, at lunch. The ladle on a glass throws whoever stands in its bowl up onto the cake stand
    // when a friend jumps on the handle; up there a button tips the candy cane over the gap between the tables. The
    // gravy-boat scale lifts the one on its right pan by as many friends as stand on its left; up on the tins a
    // button drops the licorice ladder for the others. The tomte and the goat have come looking for their pig, and
    // fill in when a friend is missing.
    key: 'table', name: 'Julbordet', theme: 'table',
    spawn: [[1, 2], [2, 2], [3, 2]],
    solids: [
      S(0, 15, 0, 2, 'table'), S(21, W, 0, 2, 'table'),
      { ...S(4, 7.6, 2, 3, 'porridge'), soft: true },
      S(12.3, 13.3, 2, 4, 'glass'),
      S(9.8, 11.8, 2.75, 3.1, 'ladlebowl', true),
      S(13.7, 15, 4.25, 4.6, 'ladlehandle', true),
      S(7.8, 11.6, 10.7, 11, 'cakestand', true),
      S(27.6, W, 7.85, 8.2, 'tins', true),
    ],
    bounce: [],
    water: null,
    killY: -1,
    sprinkles: [
      ...arc([1.6, 2.4], [4.4, 3.4], 3, 0.8), ...row(4.8, 6.4, 3.4, 2),
      ...row(10.2, 11.4, 6.5, 2), ...row(8.4, 11, 11.6, 4),
      ...row(15.6, 20.4, 2.5, 4),
      ...row(21.8, 23.2, 3.2, 2), ...arc([25, 6.4], [27.6, 8.8], 3, 0.6),
      ...row(28.6, 29.6, 8.8, 2),
      [6.9, 3.35],   // the almond, hidden in the rice pudding
    ],
    almond: 22,   // (its index: the last sprinkle)
    flags: [{ x: 22, y: 2 }],
    goal: { x0: 29.4, x1: W, y0: 8.2, y1: 12, kind: 'jar', x: 30.7, y: 8.2 },
    pig: { x: 5.4, y: 3, z: -1.4, peek: 1 },
    clementine: { x0: 7.9, x1: 9.3, y: 2, r: 0.42, speed: 0.9 },
    catapult: { bowl: [9.8, 11.8, 3.1], handle: [13.7, 15, 4.6], v: 26, glass: [12.8, 4] },
    scale: { left: [21.4, 23.6], right: [24.6, 26.8], y: 2.6, rise: 1.6, drop: 0.25, pivot: 24.1 },
    switches: [
      { x: 9.2, y: 11, w: 1.2, bridge: S(15, 21, 1.6, 2, 'candycane') },
      { x: 28.3, y: 8.2, w: 1.0, ladder: { x: 28.2, y0: 2, y1: 8.2 } },
    ],
    helpers: { tomte: [29.4, 2, -0.8], goat: [31, 2, -0.9], catapult: [14.3, 2, -0.2] },
    hint: [{ until: 'sw', i: 0, x: 10.8, y: 4.8 }, { until: 'sw', i: 1, x: 22.5, y: 4.6 }, { until: 'goal', x: 30.7, y: 11.6 }],
  },
  {
    // The window sill at dusk. A glowing walkway crosses the gap between the two sills only while someone stands on
    // one of its two switches (one on each side: hold it for the others, then they hold it for you). The electric
    // Advent candlestick is a staircase of seven candles, lit by touching them; the top one needs a friend's head.
    // When all seven glow, the inner window swings open. A sleeping cat is a soft bounce. Alone, the goat holds the
    // first switch and the tomte lights the top candle.
    key: 'window', name: 'Fönsterbrädan', theme: 'window',
    spawn: [[1, 2], [2, 2], [3, 2]],
    solids: [
      S(0, 12, 0, 2, 'sill'), S(18, W, 0, 2, 'sill'),
      S(7, 8.2, 2, 3.6, 'santa'),
      S(3.6, 6.4, 3.9, 4.2, 'leaf', true),
      ...CANDLES.map(([x, y]) => S(x - 0.5, x + 0.5, y - 0.3, y, 'step', true)),
    ],
    bounce: [{ x0: 19.8, x1: 21.8, y: 2.9, v: 19, kind: 'cat' }],
    water: null,
    killY: -1,
    sprinkles: [
      ...row(4, 6, 4.8, 3), ...row(8.8, 10, 2.5, 2),
      ...row(13, 17, 2.6, 4),
      ...arc([19.6, 3.4], [22, 3.4], 3, 3.6),
      ...CANDLES.filter((_, i) => i !== 3).map(([x, y]) => [x + 0.02, y + 1.9]),
      [26.05, 11.6],
    ],
    flags: [{ x: 22.3, y: 2 }],
    goal: { x0: 30.6, x1: W, y0: 2, y1: 6, kind: 'window', x: 31.3, y: 2 },
    pane: S(30.2, 30.6, 2, 14, 'pane'),
    pig: { x: 7.6, y: 2, z: -1.3, peek: 1 },
    switches: [
      { x: 10.6, y: 2, w: 1.2, hold: true, opens: 'walk' },
      { x: 18.75, y: 2, w: 1.0, hold: true, opens: 'walk' },
      ...CANDLES.map(([x, y]) => ({ candle: true, x, y: y + 0.8 })),
    ],
    opens: { walk: S(12, 18, 1.7, 2, 'lightwalk', true) },
    helpers: { tomte: [9.2, 2, -1.4], goat: [0.9, 2, -1.2], hold: 0, light: 3 },
    hint: [{ until: 'past', past: 18.2, x: 10.6, y: 3.9 }, { until: 'candles' }, { until: 'goal', x: 31.3, y: 5.2 }],
  },
  {
    key: 'tree', name: 'Julgranen', theme: 'tree',
    spawn: [[0.9, 1.5], [1.9, 1.5], [2.9, 1.5]],
    solids: [
      S(0, W, 0, 1.5, 'floor'),
      S(3.2, 6, 1.5, 3.5, 'present'),
      S(6, 8.6, 1.5, 5.5, 'present'),
      S(9.2, 15.2, 7.1, 7.4, 'branch', true),
      S(16, 22.5, 9.5, 9.8, 'branch', true),
      S(9.6, 16.4, 12.1, 12.4, 'branch', true),
      S(17, 23.4, 14.5, 14.8, 'branch', true),
      S(28.5, W, 1.5, 9.8, 'cabinet'),
    ],
    bounce: [{ x0: 24.6, x1: 26.2, y: 2.7, v: 23, kind: 'bauble' }],
    water: null,
    killY: -1,
    sprinkles: [
      ...row(4, 5.4, 4.1, 2), ...row(6.6, 8, 6.1, 2),
      ...row(11, 14, 8.0, 3), ...row(17.4, 21, 10.4, 3),
      ...row(11, 15, 13.0, 3), ...row(18, 22, 15.4, 3),
      ...arc([22.8, 10.4], [28, 10.4], 4, 1.4),
    ],
    flags: [{ x: 10.2, y: 7.4 }, { x: 17.4, y: 9.8 }],
    goal: { x0: 28.6, x1: W, y0: 9.8, y1: 14, kind: 'house', x: 30.3, y: 9.8 },
    pig: { x: 10.6, y: 12.4, z: -0.9, peek: -1, cover: 'pinecone' },
    baubles: [{ char: 0, x: 13.8, y: 8.3 }, { char: 1, x: 11, y: 13.3 }, { char: 2, x: 21.8, y: 15.7 }],
    star: { x: 20.2, y: 16.9 },
    bridge: { x0: 22.5, x1: 28.5, y: 9.8 },
    hint: [{ until: 'bauble' }, { until: 'bridge', x: 20.2, y: 17.4 }, { until: 'goal', x: 30.3, y: 13.8 }],
  },
  {
    // Christmas Eve, at the gingerbread house: dark and bare. Each friend carries the gumdrop in his tie's colour on
    // his head up the stepped roof to his own spot, and lights his own window; two carry the big candy cane to the
    // door together (it only moves while one holds each end). Then the house lights up and the door opens. Alone, the
    // tomte holds the cane's other end; a tie nobody plays has its gumdrop and window done already.
    key: 'house', name: 'Pepparkakshuset', theme: 'house',
    spawn: [[1, 2], [2, 2], [3, 2]],
    solids: [
      S(0, W, 0, 2, 'tray'),
      S(5, 7, 4.1, 4.4, 'lollipop', true), S(6.8, 8.6, 6.3, 6.6, 'lollipop', true),
      S(10.2, 12, 4.1, 4.4, 'windowsill', true), S(20, 21.8, 4.1, 4.4, 'windowsill', true),
      S(8.4, 12, 8.25, 8.6, 'roof', true), S(10.6, 14, 10.25, 10.6, 'roof', true), S(12.6, 15, 12.25, 12.6, 'roof', true),
      S(14.6, 17.4, 13.85, 14.2, 'roof', true),
      S(17, 19.4, 12.25, 12.6, 'roof', true), S(18, 21.4, 10.25, 10.6, 'roof', true), S(20, 23.6, 8.25, 8.6, 'roof', true),
      S(15.2, 16.8, 10.25, 10.6, 'windowsill', true),
    ],
    bounce: [{ x0: 26, x1: 28.2, y: 2.6, v: 21, kind: 'marshmallow' }],
    water: null,
    killY: -1,
    sprinkles: [
      ...row(4.6, 6.6, 2.5, 3), ...row(5.4, 6.6, 5, 2), ...row(7.2, 8.2, 7.2, 2),
      ...row(9, 11.4, 9.2, 3), ...row(20.6, 23, 9.2, 3), ...row(15.4, 16.6, 14.8, 2),
      ...arc([25.8, 3.4], [23.2, 9.2], 3, 1.4), ...row(18.6, 24, 2.5, 4),
    ],
    flags: [],
    goal: { x0: 14.6, x1: 17.4, y0: 2, y1: 5.5, kind: 'door', x: 16, y: 2 },
    pig: { x: 16.8, y: 2, z: -1.4, peek: 1 },
    house: {
      windows: [{ tie: 0, x: 11.1, y: 5.4 }, { tie: 1, x: 20.9, y: 5.4 }, { tie: 2, x: 16, y: 11.4 }],
      gums: [{ tie: 0, home: [8.8, 2], spot: [9.8, 8.6] }, { tie: 1, home: [24, 2], spot: [22.2, 8.6] }, { tie: 2, home: [30.6, 2], spot: [16, 14.2] }],
      cane: { x: 5.5, y: 2, len: 3, target: 13.3 },
    },
    helpers: { tomte: [12.6, 2, -1.2], goat: [19, 2, -1.3] },
    hint: [{ until: 'gum' }, { until: 'window' }, { until: 'cane' }, { until: 'goal', x: 16, y: 6.2 }],
  },
];

// The pig's way to his hiding place (the kitchen: from the stove along the oven to the window sill), shared so the
// server knows when he can be found and every device draws him in the same place.
export const PIG_SPEED = 2.2, PIG_REACH = 1.3;
export function pigAt(L, t) {
  const p = L.pig;
  if (!p.path || t >= pigHiddenAt(L)) return { x: p.x, y: p.y, z: p.z, walking: false, facing: p.peek };
  if (t < p.at) { const [x, y, z] = p.path[0]; return { x, y, z, walking: false, facing: 1, waiting: true }; }
  let d = (t - p.at) * PIG_SPEED;
  for (let i = 1; i < p.path.length; i++) {
    const a = p.path[i - 1], b = p.path[i], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (d <= len) { const k = d / len; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * (Math.abs(b[1] - a[1]) > 0.05 || len > 1.4 ? 0.5 : 0), z: a[2] + (b[2] - a[2]) * k, walking: true, facing: Math.sign(b[0] - a[0]) || 1 }; }
    d -= len;
  }
  return { x: p.x, y: p.y, z: p.z, walking: false, facing: p.peek };
}
// seconds into the level when he is in his hiding place (and can be found)
export function pigHiddenAt(L) {
  const p = L.pig;
  if (!p || !p.path) return 0;
  let len = 0;
  for (let i = 1; i < p.path.length; i++) len += Math.hypot(...p.path[i].map((v, k) => v - p.path[i - 1][k]));
  return p.at + len / PIG_SPEED;
}
// where to touch him: beside his hiding place, on the side he peeks out of
export const pigSpot = (L) => [L.pig.x + L.pig.peek * 0.9, L.pig.y];

// the clementine: rolls to and fro (from the level's own clock, so every device has it in the same place)
export function clementineAt(c, t) { return c.x0 + (c.x1 - c.x0) * (0.5 - 0.5 * Math.cos(t * c.speed * Math.PI)); }
// the scale's pans: their tops for a lift of 0..1 (1 = two friends on the left pan)
export function panTops(sc, lift) { return { left: sc.y - sc.drop * 2 * lift, right: sc.y + sc.rise * 2 * lift }; }
export const PAN_LEFT = 201, PAN_RIGHT = 202;   // (what a player standing on a pan reports as `on`)

// every candle lit (the window sill: then the window opens)
export const candlesLit = (L, sw) => !!L.switches && L.switches.every((w, i) => !w.candle || (sw && sw[i]));

// The house's state is in the room's switch bytes: the three windows (lit), the three gumdrops (0 at home, 1 carried,
// 255 in its spot), the candy cane's place (x * 8), who holds it (a bit per tie) and whether it stands by the door.
export const HOUSE = { WIN: 0, GUM: 3, CANE_X: 6, CANE_HOLD: 7, CANE_DONE: 8, SIZE: 9, CARRIED: 1, PLACED: 255 };
export const houseDone = (sw) => sw.length >= HOUSE.SIZE && [0, 1, 2].every((i) => sw[HOUSE.WIN + i] && sw[HOUSE.GUM + i] === HOUSE.PLACED) && !!sw[HOUSE.CANE_DONE];
