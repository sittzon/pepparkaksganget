// The levels' furniture and props, as shapes: what stands still (built once per level into a static Batch) and what
// moves or switches (sprinkles, the ladder, the sugar cube, the button, baubles, the star, the light bridge, jar lids,
// the gingerbread house). The colours are the sketches'.
import { X } from './render.js';
import { star, SPR } from './figures.js';
import { drawTomte } from './npcs.js';
import { BUILDS } from './figures.js';
import { LEVELS, W, H, clementineAt, panTops, HOUSE } from '/shared/levels.js';
import { CHARS, FLAG } from '/shared/protocol.js';

const INK = '#3B2314';
const Z = 0;   // the players' plane

// the light, the background and the camera for each theme
export const LOOKS = {
  kitchen: { bg: '#FBEBD2', light: { dir: [-0.45, 0.85, 0.65], col: '#FFF1DC', sky: '#FFF6E8', ground: '#C9925A' } },
  pantry: { bg: '#E8D1AE', light: { dir: [0.4, 0.85, 0.6], col: '#FFEED6', sky: '#FFF1DE', ground: '#B9814C' } },
  table: { bg: '#F1E4CC', light: { dir: [0.35, 0.9, 0.6], col: '#FFF3DE', sky: '#FFF8EC', ground: '#B8323C' } },
  window: { bg: '#2B3557', light: { dir: [-0.4, 0.75, 0.75], col: '#FFD9A6', sky: '#7B86B8', ground: '#8A5236' } },
  house: { bg: '#1E2846', light: { dir: [0.3, 0.8, 0.8], col: '#FFE2B8', sky: '#8FA6D6', ground: '#DDE6F2' } },
  tree: { bg: '#24324F', light: { dir: [-0.3, 0.8, 0.75], col: '#FFE6B8', sky: '#8FA6D6', ground: '#6B3E2A' } },
};

// a box from its corners, d deep, centred on z
const slab = (B, mesh, x0, x1, y0, y1, z, d, c, gloss = 0.2, glow = 0, line = 1) => B.add(mesh, new X().t((x0 + x1) / 2, (y0 + y1) / 2, z).s(x1 - x0, y1 - y0, d), c, gloss, glow, line);

// ---------- the still parts ----------
export function buildStatic(B, level) {
  const L = LEVELS[level], th = L.theme;
  if (th === 'kitchen') kitchen(B, L);
  else if (th === 'pantry') pantry(B, L);
  else if (th === 'table') table(B, L);
  else if (th === 'window') windowSill(B, L);
  else if (th === 'house') bigHouse(B, L);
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
  B.add('cyl', new X().t(0.3, 8.75, -2.6).s(0.7, 0.18, 0.7), '#3B3838', 0.4);   // a burner at the back (the tomte, the goat and the pig sit up front)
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
  // (the marshmallow trampoline is drawn with the moving parts: it wobbles)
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
  // (the bouncy pink bauble is drawn with the moving parts: it wobbles)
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

// ---------- things that throw you up: they wobble, squash when landed on, and little arrows keep rising over them ----------
function bouncePads(B, L, w) {
  const t = w.t;
  (L.bounce || []).forEach((p, i) => {
    const cx = (p.x0 + p.x1) / 2, hit = w.padHit?.[i] ?? -9, since = t - hit;
    // a springy wobble while waiting; a deep squash, then a rebound, when someone lands
    const squash = since >= 0 && since < 0.6 ? Math.sin(since / 0.6 * Math.PI * 2) * Math.exp(-since * 4) * 0.45 : 0;
    const sy = 1 - squash + Math.sin(t * 5 + i) * 0.04, sx = 1 + squash * 0.5 - Math.sin(t * 5 + i) * 0.02;
    if (p.kind === 'marshmallow') {
      const k = new X().t(cx, p.y - 0.58, 0).s(sx, sy, 1);
      B.add('box', k.t(0, 0.3, 0).s(p.x1 - p.x0, 0.62, 1.4), '#FFB3C7', 0.4);
      B.add('cap', k.t(-0.3, 0.5, 0.72).rz(Math.PI / 2).s(0.14, 1.2, 0.05), '#FFFFFF', 0.6, 0.3, 0);
      if (L.theme === 'pantry') for (let j = 0; j < 4; j++) B.add('cap', new X().t(p.x0 + 0.4 + j * (p.x1 - p.x0 - 0.8) / 3, p.y - 0.75, 0).rz(0.5).s(0.1, 0.45, 0.1), '#3B2314', 0.1, 0, 0);
    } else if (p.kind === 'bauble') {
      const r = (p.x1 - p.x0) / 2 + 0.1, k = new X().t(cx, p.y - 2 * r, 0).s(sx, sy, sx);
      B.add('sph', k.t(0, r, 0).s(r * 2), '#E25C9A', 0.8);
      B.add('cyl', k.t(0, 2 * r + 0.1, -0.1).s(0.5, 0.3, 0.5), '#D4A72C', 0.8);
      B.add('sph', k.t(-r * 0.35, r * 1.4, r * 0.75).s(0.35, 0.5, 0.2), '#FFFFFF', 0.4, 0.5, 0);
      for (let j = 0; j < 3; j++) B.add('torus', k.t(0, r, 0).rx(Math.PI / 2).rz(j).s(r * 2.05, r * 2.05, r * 0.6 + j * 0.02), '#FFFFFF', 0.5, 0.2, 0);   // (a spring's coils, painted on)
    }
    // the rising arrows: "jump here, up you go"
    for (let j = 0; j < 3; j++) {
      const q = (t * 0.7 + j / 3) % 1, size = 0.55 * Math.sin(q * Math.PI);
      if (size < 0.05) continue;
      const k = new X().t(cx, p.y + 0.5 + q * 2.6, 0.6);
      for (const sd of [-1, 1]) B.add('cap', k.t(sd * 0.22 * size / 0.55, 0, 0).rz(sd * 0.8).s(0.16 * size / 0.55, size, 0.12), '#FFFFFF', 0.4, 0.4, 0.9);
    }
  });
}

// ---------- the Christmas table ----------
function table(B, L) {
  // wallpaper with stripes, a sideboard, and the floor far below the gap between the tables
  slab(B, 'cube', -2, W + 2, -6, H + 3, -4.5, 0.2, '#F1E4CC', 0, 0, 0);
  for (let x = 0.6; x <= W; x += 1.6) slab(B, 'cube', x - 0.12, x + 0.12, -6, H + 3, -4.38, 0.05, '#DCCBA8', 0, 0, 0);
  slab(B, 'cube', -2, W + 2, -6, -3.6, -1, 8, '#8A5236', 0.2, 0, 0);
  for (const [x0, x1] of [[0, 15], [21, W]]) {
    slab(B, 'box', x0 - 0.3, x1 + 0.3, 1.6, 2, -1.6, 4.6, '#B8323C', 0.2);            // the red tablecloth
    slab(B, 'cube', x0 - 0.25, x1 + 0.25, -0.6, 1.65, 0.65, 0.08, '#B8323C', 0.15, 0, 1);
    for (let x = x0; x < x1; x += 0.6) B.add('sph', new X().t(x + 0.3, -0.62, 0.7).s(0.5, 0.36, 0.08), '#FFFFFF', 0.2, 0, 0);   // lace
    for (const lx of [x0 + 1, x1 - 1]) if (lx > 0 && lx < W) slab(B, 'box', lx - 0.35, lx + 0.35, -3.8, -0.6, -1.4, 0.7, '#8A5236', 0.2);
  }
  // candles at the back, and a straw goat for decoration
  for (const x of [2.5, 11.6, 26]) {   // (on the tables: none over the gap)
    B.add('cyl', new X().t(x, 3.4, -3.2).s(0.4, 2.8, 0.4), '#FFFDF4', 0.3);
    B.add('sph', new X().t(x, 5.05, -3.2).s(0.22, 0.42, 0.22), '#FFC24A', 0.2, 1, 0);
  }
  // the rice pudding: a blue-and-white bowl, its rim higher than the pudding
  const pb = L.solids.find((s) => s.kind === 'porridge'), cx = (pb.x0 + pb.x1) / 2;
  B.add('cyl', new X().t(cx, 2.72, -0.6).s(pb.x1 - pb.x0 + 0.3, 1.45, 2.8), '#FFFFFF', 0.6);
  for (let i = 0; i < 6; i++) B.add('sph', new X().t(pb.x0 + 0.5 + i * 0.55, 2.75, 0.82).s(0.28, 0.28, 0.04), '#2456A6', 0.5, 0, 0);
  B.add('cyl', new X().t(cx, 2.95, -0.6).s(pb.x1 - pb.x0 - 0.1, 0.1, 2.5), '#F4EBDC', 0.3, 0, 0);
  for (let i = 0; i < 9; i++) B.add('sph', new X().t(pb.x0 + 0.4 + (i * 0.37) % 3, 3.02, -1.5 + (i * 0.71) % 2).s(0.12, 0.04, 0.12), '#A8652F', 0, 0, 0);
  // saffron buns on a plate
  B.add('cyl', new X().t(1.4, 2.05, -2.4).s(2.6, 0.1, 1.8), '#FFFFFF', 0.6);
  for (const [x, z] of [[0.9, -2.5], [1.9, -2.2]]) for (const sd of [-1, 1]) B.add('torus', new X().t(x + sd * 0.22, 2.25, z).s(0.6, 0.6, 0.6), '#F2B33A', 0.4, 0, 0.6);
  // the glass the ladle rests on
  const gl = L.solids.find((s) => s.kind === 'glass');
  B.add('cyl', new X().t((gl.x0 + gl.x1) / 2, (gl.y0 + gl.y1) / 2, 0).s(gl.x1 - gl.x0, gl.y1 - gl.y0, 1), '#CFE6F0', 0.95, 0.15);
  // the cake stand: a stem behind, a wide plate, a cake at the back
  const st = L.solids.find((s) => s.kind === 'cakestand'), sx = (st.x0 + st.x1) / 2;
  B.add('cyl', new X().t(sx, (2 + st.y0) / 2, -1.6).s(0.4, st.y0 - 2, 0.4), '#E8EEF2', 0.9);
  B.add('cyl', new X().t(sx, 2.15, -1.6).s(1.8, 0.3, 1.8), '#E8EEF2', 0.9);
  B.add('cyl', new X().t(sx, (st.y0 + st.y1) / 2, -0.6).s(st.x1 - st.x0, st.y1 - st.y0, 2.8), '#E8EEF2', 0.9);
  B.add('cyl', new X().t(sx + 0.6, st.y1 + 0.6, -1.5).s(2.2, 1.2, 1.2), '#F6D9E2', 0.3);
  for (let i = 0; i < 5; i++) B.add('sph', new X().t(sx - 0.3 + i * 0.45, st.y1 + 1.25, -1.0).s(0.2), '#C8323C', 0.8);
  // the tins under the tray, the tray, the ham
  const tn = L.solids.find((s) => s.kind === 'tins');
  for (const [y, c] of [[2, '#2456A6'], [4.05, '#C8323C'], [6, '#2F7D4F']]) B.add('cyl', new X().t(29.8, y + 0.95, -1.9).s(3.4, 1.9, 2.4), c, 0.7);
  slab(B, 'box', tn.x0, tn.x1 + 0.3, tn.y0, tn.y1, -0.7, 2.8, '#C9C2B6', 0.8);
  B.add('dome', new X().t(31.4, tn.y1 + 0.55, -1.6).s(1.6, 1.1, 1.3), '#E89A8A', 0.4);
  for (let i = 0; i < 5; i++) B.add('sph', new X().t(30.9 + i * 0.25, tn.y1 + 0.75 + (i % 2) * 0.2, -1.0).s(0.08), '#5A2410', 0.3, 0, 0);
  // the gravy boat the scale stands on
  const sc = L.scale;
  B.add('dome', new X().t(sc.pivot, 2.3, -0.2).s(1.6, 0.8, 1.1), '#FFFFFF', 0.7);
  B.add('cyl', new X().t(sc.pivot, 2.6, -0.2).s(0.25, 1.2, 0.25), '#C9C2B6', 0.8);
  cookieJar(B, L.goal);
}
function tableMoving(B, L, w) {
  const t = w.t;
  // the clementine, rolling
  const c = L.clementine, cx = clementineAt(c, w.levelT);
  B.add('sph', new X().t(cx, c.y + c.r, 0).rz(-cx / c.r).s(c.r * 2), '#F28C28', 0.5);
  B.add('cyl', new X().t(cx, c.y + c.r, 0).rz(-cx / c.r).t(0, c.r, 0).s(0.1, 0.1, 0.1), '#2F7D4F', 0.2, 0, 0);
  // the ladle: rests bowl-down on the glass; tips the other way for a moment when it throws
  const cat = L.catapult, [px, py] = cat.glass, k = w.ladleT >= 0 && w.ladleT < 0.6 ? Math.sin(w.ladleT / 0.6 * Math.PI) : 0;
  const ang = Math.atan2(cat.handle[2] - cat.bowl[2], (cat.handle[0] + cat.handle[1]) / 2 - (cat.bowl[0] + cat.bowl[1]) / 2) * (1 - 1.8 * k);
  const ld = new X().t(px, py + 0.05, 0).rz(ang);
  B.add('cap', ld.t(1.1, 0, 0).rz(Math.PI / 2).s(0.18, 2.6, 0.22), '#B9C2C8', 0.9);
  B.add('dome', ld.t(-1.95, -0.05, 0).rz(Math.PI).s(2.1, 0.55, 1.6), '#B9C2C8', 0.9);
  // the switches: pink buttons
  (L.switches || []).forEach((sw, i) => {
    const down = !!(w.sw && w.sw[i]);
    B.add('cyl', new X().t(sw.x, sw.y + 0.07, 0).s(1.5, 0.14, 1.0), '#9C8A78', 0.3);
    B.add('cyl', new X().t(sw.x, sw.y + (down ? 0.18 : 0.32), 0).s(0.95, down ? 0.12 : 0.34, 0.75), '#E25C9A', 0.6, down ? 0.05 : 0.25 + Math.sin(t * 6) * 0.15);
  });
  // the candy cane: leaning against the cake stand, then tipped over the gap
  const br = L.switches[0].bridge, fall = w.drops[0];
  const ease = fall * fall * (3 - 2 * fall), cane = new X().t(br.x0 + 0.2, br.y1 - 0.2, 0.2).rz((1 - ease) * (Math.PI / 2 + 0.1));
  const len = br.x1 - br.x0 + 0.2;
  B.add('cap', cane.t(len / 2, 0, 0).rz(Math.PI / 2).s(0.42, len, 0.6), '#FFFFFF', 0.6);
  for (let i = 0; i < 12; i++) B.add('cube', cane.t(0.4 + i * 0.5, 0, 0.3).rz(0.6).s(0.13, 0.48, 0.02), '#C8323C', 0.4, 0, 0);
  B.add('torus', cane.t(len - 0.1, -0.45, 0).s(1.0, 0.6, 1.0).rx(Math.PI / 2), '#C8323C', 0.5);
  // the licorice ladder from the tray
  const ld2 = L.switches[1].ladder, drop = w.drops[1];
  const ll = (ld2.y1 - ld2.y0) * drop + 0.4 * (1 - drop), y1 = ld2.y1 + 0.3, y0 = y1 - ll;
  for (const sd of [-1, 1]) B.add('cap', new X().t(ld2.x + sd * 0.5, (y0 + y1) / 2, 0.15).s(0.16, ll, 0.16), '#2A1A14', 0.5);
  for (let y = y1 - 0.5; y > y0 + 0.1; y -= 0.65) B.add('cap', new X().t(ld2.x, y, 0.15).rz(Math.PI / 2).s(0.12, 1.0, 0.12), '#C8323C', 0.4);
  // the scale's pans on a beam
  const sc = L.scale, tops = panTops(sc, w.lift), lx = (sc.left[0] + sc.left[1]) / 2, rx = (sc.right[0] + sc.right[1]) / 2;
  B.add('cyl', new X().t(lx, tops.left - 0.1, 0).s(sc.left[1] - sc.left[0] + 0.2, 0.2, 1.5), '#FFFFFF', 0.7);
  B.add('cyl', new X().t(rx, tops.right - 0.1, 0).s(sc.right[1] - sc.right[0] + 0.2, 0.2, 1.5), '#FFFFFF', 0.7);
  const beamY = 3.2 + (tops.right - tops.left) * 0.15;
  B.add('cap', new X().t(sc.pivot, beamY, -0.2).rz(Math.PI / 2 - Math.atan2(tops.right - tops.left, rx - lx) * 0.5).s(0.14, rx - lx, 0.14), '#C9C2B6', 0.8);
  for (const [x, y] of [[lx, tops.left], [rx, tops.right]]) B.add('cap', new X().t(x, (y + beamY) / 2, -0.2).s(0.07, Math.abs(beamY - y) + 0.2, 0.07), '#C9C2B6', 0.8, 0, 0);
}

// ---------- the window sill at dusk ----------
function windowSill(B, L) {
  // the wall, the big window with the snowy night outside, a curtain, a radiator under the gap
  slab(B, 'cube', -2, W + 2, -6, H + 3, -4.6, 0.2, '#B89A78', 0, 0, 0);
  slab(B, 'cube', 6, 30, 2.4, 17, -4.4, 0.1, '#2B3A66', 0.4, 0.35, 0);
  for (let i = 0; i < 46; i++) B.add('sph', new X().t(6.5 + (i * 3.71) % 23, 2.8 + (i * 2.13) % 14, -4.3).s(0.07 + (i % 3) * 0.04), '#FFFFFF', 0, 0.9, 0);
  B.add('sph', new X().t(26.5, 14.6, -4.3).s(1.6, 1.6, 0.1), '#FFF4C2', 0, 1, 0);
  slab(B, 'cube', 6, 30, 2.4, 3.6, -4.3, 0.1, '#E8EEF6', 0.2, 0.3, 0);   // snow on the window ledge outside
  for (const [x0, x1, y0, y1] of [[5.6, 6.2, 2, 17.4], [29.8, 30.4, 2, 17.4], [5.6, 30.4, 16.8, 17.4], [17.7, 18.3, 2, 17.4], [5.6, 30.4, 9.4, 9.9]]) slab(B, 'box', x0, x1, y0, y1, -4, 0.5, '#FFFFFF', 0.2);
  for (let i = 0; i < 5; i++) B.add('cap', new X().t(3.2 + i * 0.6, 11, -3.4).s(0.7, 14, 0.5), i % 2 ? '#C8323C' : '#E25C5C', 0.1);   // the curtain
  slab(B, 'box', 2, 32, 16.6, 18.4, -3.3, 0.8, '#C8323C', 0.1);
  for (let i = 0; i < 7; i++) B.add('cyl', new X().t(13 + i * 0.7, -1.4, -1.6).s(0.4, 3.2, 0.4), '#F4F1EA', 0.6);
  // the two sills
  for (const sl of L.solids.filter((s) => s.kind === 'sill')) {
    slab(B, 'box', sl.x0 - (sl.x0 ? 0.1 : 0.3), sl.x1 + 0.1, 1.55, 2, -1.4, 4.4, '#F4F1EA', 0.3);
    slab(B, 'cube', sl.x0, sl.x1, -6, 1.6, -2.2, 3, '#A88866', 0.1, 0, 0);
  }
  // the poinsettia, its leaves wide enough to stand on
  const lf = L.solids.find((s) => s.kind === 'leaf'), px = (lf.x0 + lf.x1) / 2;
  B.add('cyl', new X().t(px, 2.7, -0.4).s(1.4, 1.4, 1.4), '#C8323C', 0.4);
  B.add('cyl', new X().t(px, 3.0, -0.4).s(0.15, 1.6, 0.15), '#2F7D4F', 0.2);
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.28; B.add('sph', new X().t(px + Math.sin(a) * 1.2, lf.y1 - 0.12 + Math.abs(a) * 0.3, -0.4 + (i % 2) * 0.5).rz(-a * 1.4).s(1.2, 0.3, 0.9), i % 2 ? '#C8323C' : '#B82A34', 0.3); }
  B.add('sph', new X().t(px, lf.y1 + 0.05, 0).s(0.35), '#F2C230', 0.5, 0.2);
  // the Santa figurine (a big tomte, painted)
  const sa = L.solids.find((s) => s.kind === 'santa');
  drawTomte(B, new X().t((sa.x0 + sa.x1) / 2, 2, -0.2).s(1.6), { t: 0 });
  // the Advent candlestick: a wooden triangle; its steps and candles
  slab(B, 'box', 22, 30.1, 2, 2.6, -0.6, 1.2, '#6B3E2A', 0.4);
  const steps = L.solids.filter((s) => s.kind === 'step');
  for (const st of steps) {
    const x = (st.x0 + st.x1) / 2;
    slab(B, 'box', st.x0, st.x1, st.y0, st.y1, -0.5, 1.1, '#8A5236', 0.4);
    B.add('cap', new X().t(x, (2.6 + st.y0) / 2, -0.75).s(0.18, st.y0 - 2.6 + 0.2, 0.18), '#6B3E2A', 0.4);
    B.add('cyl', new X().t(x, st.y1 + 0.2, -0.75).s(0.3, 0.4, 0.3), '#FFFDF4', 0.4);
  }
}
function windowMoving(B, L, w) {
  const t = w.t;
  // the switches: pads that glow while someone stands on them
  L.switches.forEach((sw, i) => {
    if (sw.candle) {   // the candles: a bulb, lit or not
      const on = !!(w.sw && w.sw[i]), k = new X().t(sw.x, sw.y - 0.25, -0.75);
      B.add('sph', k.s(0.36, 0.5, 0.36), on ? '#FFD27A' : '#D8D2C4', 0.6, on ? 0.9 : 0.05, 0.6);
      if (on) B.add('sph', k.t(0, 0, -0.3).s(1.3 + Math.sin(t * 3 + i) * 0.08, 1.3 + Math.sin(t * 3 + i) * 0.08, 0.1), '#FFE58A', 0, 0.7, 0);
      return;
    }
    const on = !!(w.sw && w.sw[i]);
    B.add('cyl', new X().t(sw.x, sw.y + 0.05, 0).s(sw.w + 0.4, 0.1, 1.2), '#9C8A78', 0.3);
    B.add('cyl', new X().t(sw.x, sw.y + (on ? 0.14 : 0.24), 0).s(sw.w, on ? 0.1 : 0.26, 0.95), '#FFD27A', 0.6, on ? 0.9 : 0.25 + Math.sin(t * 4) * 0.12);
  });
  // the walkway of candle light: glows while a switch is held, a faint dotted line otherwise
  const wk = L.opens.walk, on = L.switches.some((sw, i) => sw.opens === 'walk' && w.sw && w.sw[i]);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const x = wk.x0 + (i + 0.5) * (wk.x1 - wk.x0) / n;
    if (on) B.add('box', new X().t(x, wk.y1 - 0.15, 0).s((wk.x1 - wk.x0) / n + 0.02, 0.3, 1.2), i % 2 ? '#FFE58A' : '#FFF4C2', 0.5, 0.8 + Math.sin(t * 6 + i) * 0.1, 0);
    else B.add('sph', new X().t(x, wk.y1 - 0.1, 0).s(0.14), '#FFE58A', 0, 0.5 + Math.sin(t * 3 + i) * 0.3, 0);
  }
  // the sleeping cat: curled up, breathing, a slow tail
  const c = L.bounce.find((b) => b.kind === 'cat'), cx = (c.x0 + c.x1) / 2, br = 1 + Math.sin(t * 1.6) * 0.04;
  const k = new X().t(cx, 2, -0.1);
  B.add('sph', k.t(0, 0.45, 0).s(2.3, 0.95 * br, 1.4), '#9C9690', 0.2);
  for (let i = 0; i < 4; i++) B.add('cap', k.t(-0.6 + i * 0.4, 0.5 + 0.38 * br, 0.1).rz(0.2).s(0.1, 0.4, 0.1), '#6E6A6A', 0.1, 0, 0);
  const h = k.t(0.95, 0.55, 0.35);
  B.add('sph', h.s(0.75, 0.62, 0.65), '#9C9690', 0.2);
  for (const sd of [-1, 1]) B.add('cone', h.t(sd * 0.2, 0.32, 0).rz(-sd * 0.3).s(0.26, 0.3, 0.12), '#9C9690', 0.2);
  for (const sd of [-1, 1]) B.add('cap', h.t(sd * 0.14, 0.04, 0.32).rz(Math.PI / 2 - sd * 0.15).s(0.03, 0.14, 0.02), '#3B2314', 0.1, 0, 0);
  B.add('sph', h.t(0, -0.06, 0.33).s(0.07, 0.05, 0.03), '#E8A0B4', 0.3, 0, 0);
  B.add('cap', k.t(-1.0, 0.25, 0.55).rz(1.3 + Math.sin(t * 0.8) * 0.15).s(0.2, 1.3, 0.2), '#9C9690', 0.2);
  for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; B.add('sph', new X().t(cx + 1.3 + q * 0.5, 3.1 + q * 1.1, 0.3).s(0.07 + q * 0.1), '#FFFFFF', 0.4, 0.4, 0.5); }
  // the inner window: shut, then it opens
  const pn = L.pane, open = w.paneOpen;
  const pk = new X().t(pn.x1, pn.y0 + open * open * 9.5, 0);   // (it slides up, out of the way)
  B.add('box', pk.t(-(pn.x1 - pn.x0) / 2, (pn.y1 - pn.y0) / 2, 0).s(pn.x1 - pn.x0, pn.y1 - pn.y0, 1.6), '#FFFFFF', 0.3);
  B.add('cube', pk.t(-(pn.x1 - pn.x0) / 2, (pn.y1 - pn.y0) / 2, 0).s(pn.x1 - pn.x0 + 0.04, pn.y1 - pn.y0 - 1, 1.2), '#BFD7EA', 0.9, 0.2, 0);
}

// falling snow: in front of everything outdoors (the house), behind the tree in the living room's dark window
function snow(B, t, z) {
  for (let i = 0; i < 70; i++) {
    const sp = 0.6 + (i % 5) * 0.15, y = H + 2 - ((t * sp + i * 0.37) % (H + 4)), x = ((i * 7.31) % (W + 4)) - 2 + Math.sin(t * 0.9 + i) * 0.5;
    B.add('sph', new X().t(x, y, z - (i % 4) * 0.8).s(0.09 + (i % 3) * 0.04), '#FFFFFF', 0, 0.8, 0);
  }
}

// ---------- the gingerbread house, up close ----------
const TIE = ['#E85D2A', '#2456A6', '#F2C230'];
function bigHouse(B, L) {
  // the night: stars, a moon, snowy firs; a tray of powdered-sugar snow
  slab(B, 'cube', -4, W + 4, -6, H + 4, -7, 0.2, '#1E2846', 0, 0, 0);
  for (let i = 0; i < 60; i++) B.add('sph', new X().t((i * 5.31) % (W + 6) - 3, 3 + (i * 3.17) % 16, -6.8).s(0.07 + (i % 3) * 0.05), '#FFF4E2', 0, 1, 0);
  B.add('sph', new X().t(4, 15.5, -6.6).s(2, 2, 0.1), '#FFF4C2', 0, 1, 0);
  for (const [x, sc] of [[2.4, 1.2], [29.8, 1.4], [26.6, 0.9]]) { for (let j = 0; j < 3; j++) B.add('cone', new X().t(x, 2 + (1.4 + j * 1.5) * sc, -4.2).s((3.4 - j * 0.8) * sc, 2.4 * sc, 2 * sc), '#2F7D4F', 0.2); B.add('cone', new X().t(x, 2 + 5.2 * sc, -4.1).s(1.2 * sc, 1 * sc, 1 * sc), '#FFFFFF', 0.2); }
  slab(B, 'box', -1, W + 1, 1.5, 2, -1.6, 5.2, '#F4F7FB', 0.3);
  slab(B, 'cube', -1, W + 1, -6, 1.6, -1.6, 5, '#C9C2B6', 0.6, 0, 0);
  for (let i = 0; i < 16; i++) B.add('sph', new X().t(0.8 + i * 2.05, 2, -0.4 - (i % 3) * 0.9).s(1.1, 0.4, 0.8), '#FFFFFF', 0.2, 0, 0);
  // the house: walls, icing, the door frame, windows' frames, the roof behind its candy steps, a chimney
  slab(B, 'box', 8.6, 23.4, 2, 8.4, -3.2, 3.2, '#B8692D', 0.2);
  for (let x = 9; x < 23.2; x += 0.55) B.add('sph', new X().t(x, 8.25, -1.55).s(0.34, 0.5, 0.2), '#FFFFFF', 0.3, 0, 0);
  for (const [x0, x1] of [[8.6, 23.4]]) for (let y = 2.4; y < 8; y += 1.4) slab(B, 'cube', x0 + 0.3, x1 - 0.3, y, y + 0.06, -1.58, 0.02, '#9A5622', 0, 0, 0);
  slab(B, 'box', 14.5, 17.5, 2, 5.9, -1.5, 0.2, '#FFFFFF', 0.3);
  for (const w of L.house.windows.slice(0, 2)) slab(B, 'box', w.x - 1.05, w.x + 1.05, w.y - 0.95, w.y + 0.95, -1.5, 0.2, '#FFFFFF', 0.3);
  for (const sd of [-1, 1]) {
    const r = new X().t(16 + sd * 4.1, 11.4, -3.2).rz(-sd * 0.62);
    B.add('box', r.s(10.6, 0.6, 3.6), '#9A5622', 0.2);
    for (let i = 0; i < 12; i++) B.add('sph', r.t(-4.9 + i * 0.9, -0.32, 1.8).s(0.42, 0.5, 0.2), '#FFFFFF', 0.3, 0, 0);
  }
  B.add('box', new X().t(16, 10.2, -1.75).s(5.6, 4.4, 0.3), '#B8692D', 0.2);   // the gable
  B.add('torus', new X().t(16, 11.4, -1.4).rx(Math.PI / 2).s(2.1), '#FFFFFF', 0.4);
  slab(B, 'box', 19.6, 20.8, 12.6, 15.4, -3.6, 1.2, '#9A5622', 0.2);
  slab(B, 'box', 19.4, 21, 15.2, 15.6, -3.6, 1.4, '#FFFFFF', 0.3);
  // the roof's candy steps: rows of sweets
  const SW = ['#E25C9A', '#2F9E6A', '#FFFFFF', '#C8323C', '#8A5236'];
  for (const st of L.solids.filter((x) => x.kind === 'roof')) {
    slab(B, 'box', st.x0, st.x1, st.y0 - 0.1, st.y1, -0.7, 1.8, '#E3B27A', 0.3);
    for (let x = st.x0 + 0.3, i = 0; x < st.x1; x += 0.6, i++) B.add('sph', new X().t(x, st.y0 - 0.12, 0.25).s(0.36, 0.28, 0.2), SW[(i + Math.round(st.y1)) % SW.length], 0.6, 0, 0.5);
  }
  for (const st of L.solids.filter((x) => x.kind === 'windowsill')) slab(B, 'box', st.x0, st.x1, st.y0 - 0.1, st.y1, -0.7, 1.6, '#FFFFFF', 0.3);
  // lollipops to climb on, the marshmallow
  for (const st of L.solids.filter((x) => x.kind === 'lollipop')) {
    const cx = (st.x0 + st.x1) / 2;
    B.add('cyl', new X().t(cx, (2 + st.y0) / 2, -0.7).s(0.16, st.y0 - 2, 0.16), '#FFFFFF', 0.3);
    B.add('cyl', new X().t(cx, st.y1 - 0.15, -0.3).s(st.x1 - st.x0 + 0.1, 0.3, 1.6), st.x0 < 6 ? '#E25C9A' : '#2F9E6A', 0.7);
    B.add('torus', new X().t(cx, st.y1 + 0.01, -0.3).s(1.1, 0.25, 1.1), '#FFFFFF', 0.5, 0, 0);
  }
  // (the marshmallow is drawn with the moving parts: it wobbles)
  // where each gumdrop goes: a ring in its tie's colour
  for (const g of L.house.gums) B.add('torus', new X().t(g.spot[0], g.spot[1] + 0.04, 0).s(0.9, 0.5, 0.9), TIE[g.tie], 0.4, 0.3, 0);
}
function houseMoving(B, L, w) {
  const t = w.t, sw = w.sw || [], lit = !!(w.flags & 16), H = L.house;
  // the windows: dark, then warm (each with its tie's colour on the frame)
  H.windows.forEach((win, i) => {
    const on = !!sw[HOUSE.WIN + i];
    const k = new X().t(win.x, win.y, -1.35);
    if (i < 2) B.add('box', k.s(1.7, 1.5, 0.12), on ? '#FFD27A' : '#2B3557', 0.6, on ? 0.85 : 0.1, 0);
    else B.add('sph', k.s(1.6, 1.6, 0.12), on ? '#FFD27A' : '#2B3557', 0.6, on ? 0.85 : 0.1, 0);
    B.add('sph', k.t(0, -0.95, 0.15).s(0.32, 0.32, 0.1), TIE[win.tie], 0.5, on ? 0.4 : 0, 0.6);
  });
  // the door: shut, then open (and warm light inside)
  const open = w.doorOpen || 0;
  B.add('box', new X().t(16, 3.9, -1.2).s(2.4, 3.7, 0.12), open > 0.05 ? '#FFC76A' : '#3B2314', 0.4, open * 0.9, 0);
  B.add('box', new X().t(14.85, 3.9, -1.15).ry(open * 1.4).t(1.15, 0, 0).s(2.3, 3.6, 0.22), '#5A2410', 0.3);   // (swings in, not into whoever stands at the door)
  // the string of lights along the eaves, when the house is lit
  for (let i = 0; i < 22; i++) { const x = 9 + i * 0.67; B.add('sph', new X().t(x, 7.95 - Math.abs(Math.sin(i * 0.8)) * 0.12, -1.3).s(0.22), TIE[i % 3], 0.6, lit ? 0.6 + 0.4 * Math.sin(t * 4 + i) : 0, 0); }
  // the gumdrops: at home, on their carrier's head, or in their spot
  H.gums.forEach((g, i) => {
    const st = sw[HOUSE.GUM + i];
    let pos = g.home;
    if (st === HOUSE.PLACED) pos = g.spot;
    else if (st === HOUSE.CARRIED && w.men[g.tie]) { const m = w.men[g.tie]; pos = [m.x, m.y + BUILDS[g.tie].headY + BUILDS[g.tie].head[1] / 2 + 0.05]; }
    const bob = st === 0 ? Math.abs(Math.sin(t * 2 + i)) * 0.12 : 0;
    const k = new X().t(pos[0], pos[1] + bob, st === HOUSE.CARRIED ? 0.05 : 0);
    B.add('dome', k.t(0, 0.35, 0).s(0.9, 0.75, 0.8), TIE[g.tie], 0.7, st === HOUSE.PLACED && lit ? 0.5 : 0.1);
    for (let j = 0; j < 6; j++) B.add('sph', k.t(Math.cos(j) * 0.25, 0.45 + (j % 3) * 0.12, Math.sin(j) * 0.25).s(0.06), '#FFFFFF', 0.3, 0, 0);
  });
  // the candy cane: lying, carried (at the holders' hands), or standing by the door with a lantern
  const c = H.cane, cx = sw[HOUSE.CANE_X] / 8;
  if (sw[HOUSE.CANE_DONE]) {
    const k = new X().t(cx, 2, -0.2);
    B.add('cap', k.t(0, 1.9, 0).s(0.32, 3.8, 0.32), '#FFFFFF', 0.6);
    for (let i = 0; i < 9; i++) B.add('cube', k.t(0, 0.4 + i * 0.42, 0.17).rz(0.6).s(0.32, 0.1, 0.02), '#C8323C', 0.4, 0, 0);
    B.add('torus', k.t(0.45, 3.8, 0).rx(Math.PI / 2).s(1.1, 1.1, 0.7), '#C8323C', 0.5);
    B.add('sph', k.t(0.9, 3.2, 0).s(0.45, 0.6, 0.45), '#FFD27A', 0.6, 0.9, 0.6);
  } else {
    const held = sw[HOUSE.CANE_HOLD] || 0, y = c.y + (held ? 0.75 : 0.22);
    const k = new X().t(cx, y, 0.35);
    B.add('cap', k.rz(Math.PI / 2).s(0.32, c.len, 0.32), '#FFFFFF', 0.6);
    for (let i = 0; i < 9; i++) B.add('cube', k.t(-c.len / 2 + 0.3 + i * 0.32, 0, 0.17).rz(0.6).s(0.1, 0.32, 0.02), '#C8323C', 0.4, 0, 0);
    B.add('torus', k.t(c.len / 2 + 0.25, 0.3, 0).rx(Math.PI / 2).s(0.9, 0.9, 0.6), '#C8323C', 0.5);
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
    if (i === L.almond) B.add('sph', k.s(0.32, 0.5, 0.2), '#F4E6CF', 0.5, 0.25, 0.8);   // the almond in the rice pudding
    else B.add('cap', k.s(0.13, 0.36, 0.13), SPR[i % SPR.length], 0.7, 0.15, 0.8);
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
  } else if (L.goal.kind === 'house') house(B, L.goal, w.bank, t, w.lidOpen);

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
    if (drop < 0.15) {   // rolled up on the shelf's edge, tied with a ribbon in the button's colour: plain to see
      const k = new X().t(l.x, l.y1 + 0.55, 0.55);
      for (let i = -1; i <= 1; i++) B.add('torus', k.t(i * 0.3, 0, 0).ry(Math.PI / 2).s(1.1, 1.1, 1.1), '#F0C46A', 0.3);
      B.add('cyl', k.rz(Math.PI / 2).s(0.95, 1.1, 0.95), '#F0C46A', 0.3, 0, 0);
      B.add('cyl', k.rz(Math.PI / 2).s(1.05, 0.18, 1.05), w.owner >= 0 ? CHARS[w.owner].tie : '#E25C9A', 0.5, 0.1, 0.6);
    } else {
      // (hung in front of the shelf's edge, hooked over it: not through it)
      for (const s of [-1, 1]) {
        B.add('cap', new X().t(l.x + s * 0.5, (y0 + y1 - 0.3) / 2, 1.0).s(0.16, len - 0.3, 0.16), '#F0C46A', 0.3);
        B.add('cap', new X().t(l.x + s * 0.5, l.y1 + 0.12, 0.55).rx(Math.PI / 2).s(0.14, 0.9, 0.14), '#F0C46A', 0.3);
      }
      for (let y = y1 - 0.8; y > y0 + 0.1; y -= 0.65) B.add('cap', new X().t(l.x, y, 1.0).rz(Math.PI / 2).s(0.12, 1.0, 0.12), '#F0C46A', 0.3);
    }
  }
  if (L.cube) {
    const c = L.cube, k = new X().t(w.cubeX, c.y + c.s / 2, 0);
    B.add('box', k.s(c.s, c.s, c.s), '#FFFFFF', 0.3);
    for (let i = 0; i < 7; i++) B.add('sph', k.t(((i * 0.37) % 1 - 0.5) * c.s * 0.75, ((i * 0.61) % 1 - 0.5) * c.s * 0.75, c.s / 2).s(0.07, 0.07, 0.02), '#BFAE98', 0, 0, 0);
  }
  bouncePads(B, L, w);
  if (L.theme === 'table') tableMoving(B, L, w);
  if (L.theme === 'window') windowMoving(B, L, w);
  if (L.theme === 'house') houseMoving(B, L, w);
  if (L.theme === 'house' || L.theme === 'tree') snow(B, w.t, L.theme === 'house' ? 1 : -4.6);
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
