// The levels' furniture and props, as shapes: what stands still (built once per level into a static Batch) and what
// moves or switches (sprinkles, the ladder, the sugar cube, the button, baubles, the star, the light bridge, jar lids,
// the gingerbread house). The colours are the sketches'.
import { X } from './render.js';
import { star, SPR } from './figures.js';
import { LEVELS, W, H } from '/shared/levels.js';
import { CHARS, FLAG } from '/shared/protocol.js';

const INK = '#3B2314';
const Z = 0;   // the players' plane

// the light, the background and the camera for each theme
export const LOOKS = {
  kitchen: { bg: '#FBEBD2', light: { dir: [-0.45, 0.85, 0.65], col: '#FFF1DC', sky: '#FFF6E8', ground: '#C9925A' } },
  pantry: { bg: '#E8D1AE', light: { dir: [0.4, 0.85, 0.6], col: '#FFEED6', sky: '#FFF1DE', ground: '#B9814C' } },
  tree: { bg: '#24324F', light: { dir: [-0.3, 0.8, 0.75], col: '#FFE6B8', sky: '#8FA6D6', ground: '#6B3E2A' } },
};

// a box from its corners, d deep, centred on z
const slab = (B, mesh, x0, x1, y0, y1, z, d, c, gloss = 0.2, glow = 0, line = 1) => B.add(mesh, new X().t((x0 + x1) / 2, (y0 + y1) / 2, z).s(x1 - x0, y1 - y0, d), c, gloss, glow, line);

// ---------- the still parts ----------
export function buildStatic(B, level) {
  const L = LEVELS[level], th = L.theme;
  if (th === 'kitchen') kitchen(B, L);
  else if (th === 'pantry') pantry(B, L);
  else tree(B, L);
  if (L.pig?.cover) cover(B, L.pig);
  for (const f of L.flags) { slab(B, 'cyl', f.x - 0.06, f.x + 0.06, f.y, f.y + 2.4, -0.6, 0.12, '#E3C08B', 0.2); B.add('cyl', new X().t(f.x, f.y + 0.05, -0.6).s(0.7, 0.1, 0.5), '#9C8A78', 0.2); }
}

function kitchen(B, L) {
  // tiled wall
  slab(B, 'cube', -2, W + 2, 0, H + 3, -4, 0.2, '#FBEBD2', 0, 0, 0);
  for (let x = 0; x <= W; x += 2.4) slab(B, 'cube', x - 0.04, x + 0.04, 2, H + 3, -3.88, 0.05, '#EED8B6', 0, 0, 0);
  for (let y = 2.4; y <= H + 3; y += 2.4) slab(B, 'cube', -2, W + 2, y - 0.04, y + 0.04, -3.88, 0.05, '#EED8B6', 0, 0, 0);
  // a window with snow outside, and a lamp
  slab(B, 'cube', 8, 14.4, 8.6, 15, -3.85, 0.1, '#9CC3E6', 0.6, 0.5, 0);
  for (const [x0, x1, y0, y1] of [[7.8, 14.6, 8.4, 8.8], [7.8, 14.6, 14.8, 15.2], [7.8, 8.2, 8.4, 15.2], [14.2, 14.6, 8.4, 15.2], [11, 11.4, 8.4, 15.2], [7.8, 14.6, 11.6, 12]]) slab(B, 'box', x0, x1, y0, y1, -3.7, 0.3, '#FFFFFF', 0.2);
  for (let i = 0; i < 14; i++) B.add('sph', new X().t(8.4 + (i * 1.71) % 5.6, 9 + (i * 2.37) % 5.6, -3.75).s(0.12), '#FFFFFF', 0, 0.8, 0);
  slab(B, 'box', 7.4, 15, 8.0, 8.45, -1.75, 3.6, '#E3B27A', 0.2);   // the window sill sticks out: the pig hides up here
  for (const x of [8, 14.4]) B.add('cube', new X().t(x, 7.6, -1.2).rz(Math.PI / 4).s(0.16, 1.1, 0.16), '#C99560', 0.2);
  B.add('cyl', new X().t(23, 15.5, -2).s(0.06, 5, 0.06), '#3B2314', 0, 0, 0);
  B.add('dome', new X().t(23, 12.6, -2).s(2.2, 1.1, 2.2), '#E85D2A', 0.4);
  B.add('sph', new X().t(23, 12.05, -2).s(0.7), '#FFF4C2', 0.3, 0.9, 0);
  // the counter, with the sink cut out
  for (const s of L.solids.filter((s) => s.kind === 'counter')) {
    slab(B, 'box', s.x0, s.x1, s.y1 - 0.45, s.y1, -1.4, 4.2, '#D89A5B', 0.3);
    slab(B, 'cube', s.x0, s.x1, -1, s.y1 - 0.45, -1.3, 3.6, '#B5713A', 0.1, 0, 0);
    for (let x = s.x0 + 1.6; x < s.x1 - 0.5; x += 3.2) B.add('cap', new X().t(x, s.y1 - 1.05, 0.55).rz(Math.PI / 2).s(0.12, 0.8, 0.12), '#E3C08B', 0.6);
  }
  // the sink, with water
  const w = L.water;
  slab(B, 'cube', w.x0, w.x1, -1, w.y, -1.4, 4.2, '#BFD7EA', 0.9, 0.05, 0);
  slab(B, 'box', w.x0 - 0.1, w.x1 + 0.1, w.y - 0.1, w.y + 0.06, -1.4, 4, '#7FB2DD', 0.9, 0.15, 0);
  for (let i = 0; i < 5; i++) B.add('sph', new X().t(w.x0 + 0.6 + i * 0.75, w.y + 0.12 + (i % 2) * 0.1, 0.4 - (i % 3) * 0.5).s(0.22 + (i % 2) * 0.1), '#FFFFFF', 0.9, 0.2, 0.5);
  B.add('cap', new X().t((w.x0 + w.x1) / 2, w.y + 3.6, -2.6).s(0.25, 2.2, 0.25), '#9C9A96', 0.8);   // the tap
  B.add('cap', new X().t((w.x0 + w.x1) / 2 + 0.5, w.y + 4.6, -2.6).rz(Math.PI / 2).s(0.22, 1.2, 0.22), '#9C9A96', 0.8);
  // the oven they come out of
  slab(B, 'box', -0.6, 6.4, 2, 8.6, -2.4, 3, '#6E6A6A', 0.4);
  slab(B, 'box', 0.2, 5.6, 4.4, 7.8, -0.85, 0.2, '#F6A04A', 0.6, 0.55);
  slab(B, 'cyl', 0.6, 5.2, 8.1, 8.3, -0.85, 0.2, '#9C9A96', 0.7);
  for (let i = 0; i < 4; i++) B.add('cyl', new X().t(0.8 + i * 1.4, 8.8, -1.4).rx(Math.PI / 2).s(0.5, 0.25, 0.5), '#3B3838', 0.4);
  const tray = L.solids.find((s) => s.kind === 'tray');
  slab(B, 'box', tray.x0, tray.x1, tray.y0, tray.y1, -0.3, 2.6, '#9C9A96', 0.8);
  // the cutting board on its legs
  const bd = L.solids.find((s) => s.kind === 'board');
  slab(B, 'box', bd.x0, bd.x1, bd.y0, bd.y1, -0.4, 2.4, '#E3B27A', 0.25);
  for (const x of [bd.x0 + 0.6, bd.x1 - 0.6]) slab(B, 'box', x - 0.25, x + 0.25, 2, bd.y0, -0.4, 1.8, '#C99560', 0.2);
  // the flour bag
  const fl = L.solids.find((s) => s.kind === 'flour');
  slab(B, 'box', fl.x0, fl.x1, fl.y0, fl.y1, -0.5, 2.6, '#F8F0E4', 0.1);
  slab(B, 'cube', fl.x0 + 0.3, fl.x1 - 0.3, fl.y0 + 1.2, fl.y0 + 2.2, 0.82, 0.04, '#C8323C', 0.2, 0, 0);
  for (let i = 0; i < 4; i++) slab(B, 'cube', fl.x0 + 0.6 + i * 0.6, fl.x0 + 0.9 + i * 0.6, fl.y0 + 1.45, fl.y0 + 1.95, 0.86, 0.04, '#FFFFFF', 0, 0, 0);
  for (let i = 0; i < 3; i++) B.add('cone', new X().t(fl.x0 + 0.6 + i * 1.2, fl.y1 + 0.15, -0.5).s(1.2, 0.4, 2.4), '#F8F0E4', 0.1);
  // the candy-cane bridge over the sink: red and white
  const br = L.solids.find((s) => s.kind === 'bridge');
  B.add('cap', new X().t((br.x0 + br.x1) / 2, (br.y0 + br.y1) / 2, 0).rz(Math.PI / 2).s(br.y1 - br.y0 + 0.05, br.x1 - br.x0 + 0.3, 0.9), '#FFFFFF', 0.6);
  for (let x = br.x0 - 0.05; x < br.x1 + 0.1; x += 0.32) B.add('cube', new X().t(x, (br.y0 + br.y1) / 2, 0.45).rz(-0.6).s(0.13, 0.5, 0.02), '#C8323C', 0.4, 0, 0);
  cookieJar(B, L.goal);
}

function pantry(B, L) {
  // wooden planks
  slab(B, 'cube', -2, W + 2, 0, H + 3, -4, 0.2, '#E8D1AE', 0, 0, 0);
  for (let x = 0; x <= W; x += 2.2) slab(B, 'cube', x - 0.07, x + 0.07, 0, H + 3, -3.88, 0.05, '#DDBF96', 0, 0, 0);
  slab(B, 'box', -1, W + 1, 1.5, 2, -1.4, 4.2, '#C98448', 0.2);
  slab(B, 'cube', -1, W + 1, -1, 1.55, -1.3, 3.6, '#A8652F', 0.1, 0, 0);
  // shelves on brackets
  for (const s of L.solids.filter((s) => s.kind === 'shelf')) {
    slab(B, 'box', s.x0, s.x1, s.y0 - 0.1, s.y1, -0.9, 3.4, '#D99A5B', 0.25);
    for (const x of [s.x0 + 0.8, s.x1 - 0.8]) if (x < W) B.add('cube', new X().t(x, s.y0 - 0.6, -2.3).rz(Math.PI / 4).s(0.18, 1.3, 0.18), '#B5713A', 0.2);
  }
  // jars on the first shelf (in the back)
  jar(B, 9.2, 7.2, '#E8A0B4', 1.6);
  jar(B, 11.4, 7.2, '#F6E3A4', 1.3);
  jar(B, 20.6, 11.2, '#E8A0B4', 1.1);
  // sacks and tins on the floor
  slab(B, 'box', 25, 28, 2, 4.6, -2.2, 2, '#EAD1AE', 0.1);
  B.add('cyl', new X().t(29.6, 3.2, -2.3).s(2, 2.4, 2), '#C8323C', 0.6);
  B.add('cyl', new X().t(29.6, 4.5, -2.3).s(2.1, 0.2, 2.1), '#9C9A96', 0.8);
  // the marshmallow trampoline
  for (const p of L.bounce) {
    B.add('box', new X().t((p.x0 + p.x1) / 2, p.y - 0.28, 0).s(p.x1 - p.x0, 0.6, 1.4), '#FFB3C7', 0.4);
    for (let i = 0; i < 4; i++) B.add('cap', new X().t(p.x0 + 0.4 + i * (p.x1 - p.x0 - 0.8) / 3, p.y - 0.75, 0).rz(0.5).s(0.1, 0.45, 0.1), '#3B2314', 0.1, 0, 0);
    B.add('cap', new X().t((p.x0 + p.x1) / 2 - 0.3, p.y - 0.1, 0.72).rz(Math.PI / 2).s(0.14, 1.2, 0.05), '#FFFFFF', 0.6, 0.3, 0);
  }
  cookieJar(B, L.goal);
}

function tree(B, L) {
  // night sky with stars, a dark floor
  slab(B, 'cube', -2, W + 2, 0, H + 3, -5, 0.2, '#24324F', 0, 0, 0);
  for (let i = 0; i < 40; i++) {
    const x = (i * 7.31) % (W + 2) - 1, y = 3 + ((i * 5.17) % (H - 2));
    if (x > 6 && x < 26 && y < 16) continue;
    B.add('sph', new X().t(x, y, -4.8).s(0.08 + (i % 3) * 0.04), '#FFF4E2', 0, 1, 0);
  }
  slab(B, 'box', -1, W + 1, 1.1, 1.5, -1.4, 4.2, '#8A5236', 0.25);
  slab(B, 'cube', -1, W + 1, -1, 1.15, -1.3, 3.6, '#6B3E2A', 0.1, 0, 0);
  // presents: red with a yellow ribbon, blue with a white one
  const [pa, pb] = L.solids.filter((s) => s.kind === 'present');
  present(B, pa, '#C8323C', '#F2C230');
  present(B, pb, '#2456A6', '#FFFFFF');
  // the tree: green layers behind the branches, a trunk
  slab(B, 'box', 18.6, 21.4, 1.5, 3.2, -2.6, 2, '#6B3E2A', 0.1);
  const layers = [[20, 3, 9, 8], [20, 7.4, 8, 6.4], [20, 11.4, 6.6, 5.2], [20, 14.6, 4.6, 3.8]];
  for (const [x, y, r, hgt] of layers) B.add('cone', new X().t(x, y + hgt / 2, -2.8).s(r * 2, hgt, 3), '#2F7D4F', 0.15);
  for (let i = 0; i < 14; i++) B.add('sph', new X().t(14 + (i * 1.37) % 12, 3.2 + (i * 2.11) % 11, -1.2).s(0.22), ['#F2C230', '#E85D2A', '#7FD0FF', '#E25C9A'][i % 4], 0.6, 0.6, 0);
  // the branches they walk on
  for (const s of L.solids.filter((s) => s.kind === 'branch')) {
    slab(B, 'box', s.x0, s.x1, s.y0 - 0.15, s.y1, -0.4, 1.8, '#2F7D4F', 0.2);
    for (let x = s.x0 + 0.4; x < s.x1; x += 0.9) B.add('cone', new X().t(x, s.y0 - 0.3, 0.2).rz(Math.PI).s(0.5, 0.5, 0.6), '#245F3D', 0.1, 0, 0);
  }
  // the cabinet and the gingerbread house's spot
  const cab = L.solids.find((s) => s.kind === 'cabinet');
  slab(B, 'cube', cab.x0, cab.x1 + 0.5, cab.y0, cab.y1, -1.2, 3.6, '#8A5236', 0.25);
  slab(B, 'box', cab.x0 - 0.2, cab.x1 + 0.7, cab.y1 - 0.35, cab.y1, -1.2, 3.9, '#9A6040', 0.3);
  for (let y = cab.y0 + 1.4; y < cab.y1 - 1; y += 2.8) B.add('sph', new X().t(cab.x0 + 0.8, y, 0.62).s(0.25), '#D4A72C', 0.8);
  // the bouncy pink bauble
  for (const p of L.bounce) {
    const cx = (p.x0 + p.x1) / 2, r = (p.x1 - p.x0) / 2 + 0.1;
    B.add('sph', new X().t(cx, p.y - r, 0).s(r * 2), '#E25C9A', 0.8);
    B.add('cyl', new X().t(cx, p.y + 0.1, -0.1).s(0.5, 0.3, 0.5), '#D4A72C', 0.8);
    B.add('sph', new X().t(cx - r * 0.35, p.y - r * 0.6, r * 0.75).s(0.35, 0.5, 0.2), '#FFFFFF', 0.4, 0.5, 0);
  }
}

// what the pig hides behind: a pot with a poinsettia, a big pine cone
function cover(B, p) {
  const k = new X().t(p.x, p.y, p.z + 0.55);
  if (p.cover === 'pot') {
    B.add('cyl', k.t(0, 0.35, 0).s(0.85, 0.7, 0.85), '#C8323C', 0.4);
    B.add('cyl', k.t(0, 0.72, 0).s(0.95, 0.12, 0.95), '#A8282F', 0.4);
    for (let i = 0; i < 7; i++) B.add('sph', k.t(0, 1.05, 0).ry(i * 0.9).rz(0.9 - (i % 2) * 0.5).t(0, 0.32, 0).s(0.2, 0.55, 0.07), i % 2 ? '#C8323C' : '#2F7D4F', 0.3);
    B.add('sph', k.t(0, 1.08, 0.05).s(0.16), '#F2C230', 0.4, 0, 0.5);
  } else if (p.cover === 'pinecone') {
    for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) B.add('cone', k.t(0, 0.2 + j * 0.2, 0).ry(i * 1.05 + j * 0.5).t(0, 0, 0.32 - j * 0.04).rx(1.2).s(0.3 - j * 0.03, 0.28, 0.12), j % 2 ? '#8A5236' : '#6B3E2A', 0.2, 0, 0.6);
    B.add('sph', k.t(0, 0.55, 0).s(0.75, 1.1, 0.75), '#6B3E2A', 0.2);
  }
}

function present(B, s, c, ribbon) {
  slab(B, 'box', s.x0, s.x1, s.y0, s.y1, -0.3, 2.6, c, 0.3);
  const cx = (s.x0 + s.x1) / 2;
  slab(B, 'cube', cx - 0.25, cx + 0.25, s.y0, s.y1 + 0.02, -0.3, 2.66, ribbon, 0.3, 0, 0);
  for (const sgn of [-1, 1]) B.add('sph', new X().t(cx + sgn * 0.35, s.y1 + 0.18, -0.3).rz(sgn * 0.6).s(0.6, 0.35, 0.3), ribbon, 0.3);
}
function jar(B, x, y, c, hgt) {
  B.add('box', new X().t(x, y + hgt / 2, -1.6).s(1.5, hgt, 1.2), c, 0.6);
  B.add('cyl', new X().t(x, y + hgt + 0.12, -1.6).s(1.5, 0.3, 1.2), '#C8323C', 0.4);
  slab(B, 'box', x - 0.5, x + 0.5, y + hgt * 0.35, y + hgt * 0.7, -0.98, 0.04, '#FFF4E2', 0.1, 0, 1);
}
// the cookie jar's glass and cookies (the lid is a moving part)
function cookieJar(B, g) {
  const x = g.x, y = g.y;
  B.add('box', new X().t(x, y + 1.15, -0.4).s(2.6, 2.3, 2.2), '#DCEFF2', 0.95, 0.1);
  for (const [dx, dy, r, c] of [[-0.5, 0.6, 0.9, '#C97B3C'], [0.45, 1.3, 0.85, '#C97B3C'], [0.4, 0.45, 0.6, '#E6A866']]) B.add('cyl', new X().t(x + dx, y + dy, 0.72).rx(Math.PI / 2).s(r, 0.12, r), c, 0.2, 0, 0.6);
  B.add('cap', new X().t(x - 0.75, y + 1.9, 0.72).rz(-0.6).s(0.12, 0.5, 0.05), '#FFFFFF', 0.6, 0.4, 0);
}

// ---------- what moves ----------
// w: { t, taken[], flags, bridge, cubeX, owner, ownerNear, bank, lidOpen (0..1), flagsUp[] }
export function buildDynamic(B, level, w) {
  const L = LEVELS[level], t = w.t;
  // sprinkles: spinning and bobbing
  L.sprinkles.forEach(([x, y], i) => {
    if (w.taken[i]) return;
    const k = new X().t(x, y + Math.sin(t * 3 + i) * 0.08, 0.2).rz(t * 2.2 + i * 1.7).ry(t * 1.3 + i);
    B.add('cap', k.s(0.13, 0.36, 0.13), SPR[i % SPR.length], 0.7, 0.15, 0.8);
  });
  // checkpoint flags: up once someone has passed
  L.flags.forEach((f, i) => {
    const up = w.flagsUp[i] ? 1 : 0.25, wav = Math.sin(t * 4 + i) * 0.08;
    const k = new X().t(f.x + 0.06, f.y + 0.6 + up * 1.6, -0.6);
    B.add('box', k.t(0.55, 0, 0).rz(wav).s(1.1, 0.7, 0.08), '#FFFFFF', 0.2);
    B.add('cap', k.t(0.5, 0.04, 0.06).rz(Math.PI / 2 + wav).s(0.08, 0.6, 0.03), '#E25C9A', 0.3, 0, 0);
  });
  // the goal: the cookie jar's lid lifts when everyone's there
  if (L.goal.kind === 'jar') {
    const g = L.goal, lift = w.lidOpen * 1.4;
    const k = new X().t(g.x - 1.2 * w.lidOpen, g.y + 2.45 + lift, -0.4).rz(w.lidOpen * 0.6);
    B.add('box', k.s(2.9, 0.42, 2.4), '#C8323C', 0.4);
    B.add('box', k.t(0, 0.32, 0).s(0.7, 0.36, 0.7), '#C8323C', 0.4);
  } else house(B, L.goal, w.bank, t, w.lidOpen);

  // the coloured button and the spaghetti ladder
  if (L.button) {
    const b = L.button, down = !!(w.flags & FLAG.LADDER), c = w.owner >= 0 ? CHARS[w.owner].tie : '#E25C9A';
    const glow = down ? 0.1 : w.ownerNear ? 0.35 + Math.sin(t * 8) * 0.25 : 0.05;
    B.add('cyl', new X().t(b.x, b.y + 0.08, 0).s(1.9, 0.16, 1.2), '#9C8A78', 0.3);
    B.add('cyl', new X().t(b.x, b.y + (down ? 0.2 : 0.36), 0).s(1.15, down ? 0.14 : 0.4, 0.9), c, 0.6, glow);
    pattern(B, new X().t(b.x, b.y + (down ? 0.28 : 0.57), 0.2), w.owner);
  }
  if (L.ladder) {
    const l = L.ladder, down = !!(w.flags & FLAG.LADDER), drop = w.ladderDrop ?? (down ? 1 : 0);
    const len = (l.y1 - l.y0) * drop + 0.4 * (1 - drop), y1 = l.y1 + 0.3, y0 = y1 - len;
    for (const s of [-1, 1]) B.add('cap', new X().t(l.x + s * 0.5, (y0 + y1) / 2, 0.15).s(0.16, len, 0.16), '#F0C46A', 0.3);
    for (let y = y1 - 0.5; y > y0 + 0.1; y -= 0.65) B.add('cap', new X().t(l.x, y, 0.15).rz(Math.PI / 2).s(0.12, 1.0, 0.12), '#F0C46A', 0.3);
  }
  if (L.cube) {
    const c = L.cube, k = new X().t(w.cubeX, c.y + c.s / 2, 0);
    B.add('box', k.s(c.s, c.s, c.s), '#FFFFFF', 0.3);
    for (let i = 0; i < 7; i++) B.add('sph', k.t(((i * 0.37) % 1 - 0.5) * c.s * 0.75, ((i * 0.61) % 1 - 0.5) * c.s * 0.75, c.s / 2).s(0.07, 0.07, 0.02), '#BFAE98', 0, 0, 0);
  }
  // each tie's bauble, the star, the light bridge
  if (L.baubles) {
    L.baubles.forEach((b, i) => {
      const lit = !!(w.flags & (FLAG.LIT0 << i)), c = CHARS[b.char].tie;
      const k = new X().t(b.x, b.y + Math.sin(t * 2 + i) * 0.05, 0.1);
      B.add('cyl', k.t(0, 0.62, -0.05).s(0.32, 0.22, 0.32), '#D4A72C', 0.8);
      B.add('sph', k.s(1.1), c, 0.8, lit ? 0.55 + Math.sin(t * 5) * 0.15 : 0);
      if (lit) B.add('sph', k.t(0, 0, -0.5).s(1.9 + Math.sin(t * 5) * 0.1, 1.9 + Math.sin(t * 5) * 0.1, 0.1), '#FFE58A', 0, 0.8, 0);
      pattern(B, k.t(0, 0, 0.56), b.char);
    });
    const s = L.star, on = !!(w.flags & FLAG.STAR);
    if (on) B.add('sph', new X().t(s.x, s.y, -0.6).s(2.8 + Math.sin(t * 4) * 0.2, 2.8 + Math.sin(t * 4) * 0.2, 0.1), '#FFE58A', 0, 0.9, 0);
    star(B, new X().t(s.x, s.y, 0).rz(Math.sin(t) * 0.08), 0.95, on ? '#F2C230' : '#9C8A60', on ? 0.6 : 0, 1);
    if (w.bridge > 0) {
      const g = L.bridge, x1 = g.x0 + (g.x1 - g.x0) * w.bridge, n = Math.max(1, Math.ceil((x1 - g.x0) / 0.5));
      for (let i = 0; i < n; i++) {
        const x = g.x0 + (i + 0.5) * (x1 - g.x0) / n;
        B.add('box', new X().t(x, g.y - 0.15, 0).s((x1 - g.x0) / n + 0.02, 0.3, 1.2), i % 2 ? '#FFE58A' : '#FFF4C2', 0.5, 0.75 + Math.sin(t * 6 + i) * 0.15, 0);
      }
      B.add('sph', new X().t(x1, g.y - 0.15, 0).s(0.5), '#FFFFFF', 0.5, 1, 0);
    }
  }
}

// the tie's pattern on a round face: dots, stripes or stars
function pattern(B, k, ch) {
  if (ch === 0) for (const [dx, dy] of [[-0.18, 0.06], [0.18, 0.06], [0, -0.14], [0, 0.16]]) B.add('sph', k.t(dx, dy, 0).s(0.13, 0.13, 0.05), '#FFFFFF', 0.3, 0.2, 0);
  else if (ch === 1) for (let i = -1; i <= 1; i++) B.add('cube', k.t(i * 0.2, 0, 0).rz(0.6).s(0.08, 0.6, 0.04), '#FFFFFF', 0.3, 0.2, 0);
  else if (ch === 2) star(B, k, 0.2, '#7A3E10');
}

// the gingerbread house: the whole game's goal; the sprinkles collected decorate it
function house(B, g, bank, t, open) {
  const x = g.x, y = g.y, k = new X().t(x, y, -1.0);
  B.add('box', k.t(0, 1.2, 0).s(3, 2.4, 2.2), '#B8692D', 0.2);
  for (const s of [-1, 1]) B.add('box', k.t(s * 0.85, 3.0, 0).rz(-s * 0.75).s(2.6, 0.32, 2.5), '#9A5622', 0.2);
  for (const s of [-1, 1]) squiggleRoof(B, k.t(s * 0.85, 2.86, 1.27).rz(-s * 0.75));
  B.add('box', k.t(0, 0.75, 1.1).s(0.85, 1.5, 0.1), '#5A2410', 0.2);
  B.add('sph', k.t(0.25, 0.75, 1.17).s(0.1), '#F2C230', 0.8, 0, 0);
  for (const s of [-1, 1]) { B.add('box', k.t(s * 0.95, 1.55, 1.1).s(0.6, 0.6, 0.08), '#FFE58A', 0.5, 0.5 + open * 0.4); B.add('cube', k.t(s * 0.95, 1.55, 1.15).s(0.6, 0.05, 0.02), '#FFFFFF', 0, 0, 0); }
  // sprinkles: one for each in the jar (up to 60)
  const n = Math.min(60, bank);
  for (let i = 0; i < n; i++) {
    const u = (i * 0.618) % 1, v = (i * 0.377) % 1;
    const px = (u - 0.5) * 2.7, py = 0.2 + v * 2.0;
    if (Math.abs(px) < 0.55 && py < 1.6) continue;
    B.add('cap', k.t(px, py, 1.12).rz(i * 2.3).s(0.07, 0.2, 0.05), SPR[i % SPR.length], 0.6, 0.1, 0);
  }
  B.add('sph', k.t(0, 3.75, 0).s(0.45), '#FFFFFF', 0.4, 0, 1);
  void t;
}
function squiggleRoof(B, k) { for (let i = 0; i < 7; i++) B.add('sph', k.t(-1.1 + i * 0.37, -0.05, 0).s(0.26, 0.2, 0.12), '#FFFFFF', 0.4, 0, 0); }

export { W, H };
