// The others from the song: the tomte and the goat, who stayed home by their stove because they wouldn't leave their
// gingerbread pig, and the pig, who sneaks after the three friends anyway. Cookies like the friends (the same flat
// rounded shapes, icing and ink outlines), with a few simple moves each.
//
//   drawTomte(B, x, a)  a: { t, wave 0..1, look -1..1 (which way he faces) }
//   drawGoat(B, x, a)   a: { t, walk (phase), speed 0..1, nod 0..1, facing -1 | 1 }
//   drawPig(B, x, a)    a: { t, walk, speed, hop (0..1 a little jump), peek (0..1 how far out of hiding), facing, happy }
// x is at their feet, facing the camera (the animals stand side-on, turned a little toward the camera).
import { X } from './render.js';
import { star } from './figures.js';

const INK = '#3B2314', ICING = '#FFFDF8', COOKIE = '#D08A4A', DARK = '#B8692D', RED = '#C8323C', PINK = '#F29BA0';

// a short zigzag of icing
function zig(B, x, len, n = 4, c = ICING) {
  for (let i = 0; i < n; i++) B.add('cap', x.t((i - (n - 1) / 2) * len / n, 0, 0).rz(i % 2 ? 0.9 : -0.9).s(0.03, len / n * 1.25, 0.025), c, 0.5, 0, 0);
}
function eyes(B, h, dx, r, blink) {
  for (const s of [-1, 1]) {
    const e = h.t(s * dx, 0, 0);
    if (blink > 0.8) B.add('cap', e.rz(Math.PI / 2).s(0.025, r * 1.6, 0.02), INK, 0.1, 0, 0);
    else { B.add('sph', e.s(r, r * 1.1, 0.04), INK, 0.6, 0, 0); B.add('sph', e.t(-r * 0.25, r * 0.3, 0.02).s(r * 0.35, r * 0.35, 0.02), '#FFFFFF', 0.3, 0.6, 0); }
  }
}
const blinkAt = (t, seed) => { const k = (t + seed * 1.7) % 3.3; return k < 0.12 ? 1 : 0; };

// ---------- the tomte: small, round, a red icing cap and a white beard ----------
export function drawTomte(B, x0, a) {
  const t = a.t || 0, d = 0.24;
  const x = x0.ry((a.look || 0) * 0.35).s(1, 1 + Math.sin(t * 3) * 0.015, 1);
  for (const s of [-1, 1]) B.add('cap', x.t(s * 0.12, 0.17, 0).s(0.18, 0.34, d * 0.85), COOKIE, 0.15);
  B.add('sph', x.t(0, 0.46, 0).s(0.56, 0.5, d), COOKIE, 0.15);
  zig(B, x.t(0, 0.33, d / 2), 0.36, 5);
  B.add('sph', x.t(0, 0.5, d / 2).s(0.06, 0.06, 0.03), RED, 0.6, 0, 0);
  for (const s of [-1, 1]) {
    const ang = s > 0 && a.wave ? 2.5 + Math.sin(t * 9) * 0.45 * a.wave : s * 0.9;
    const arm = x.t(s * 0.22, 0.6, 0).rz(ang);
    B.add('cap', arm.t(0, -0.15, 0).s(0.15, 0.32, d * 0.8), COOKIE, 0.15);
  }
  const h = x.t(0, 0.88, 0);
  B.add('sph', h.s(0.5, 0.46, d), COOKIE, 0.15);
  eyes(B, h.t(0, 0.04, d / 2), 0.09, 0.055, blinkAt(t, 1));
  B.add('sph', h.t(0, -0.02, d / 2 + 0.01).s(0.08, 0.07, 0.05), '#E8846A', 0.4, 0, 0);
  // the beard: white icing puffs round the chin
  for (const [px, py, r] of [[-0.15, -0.1, 0.11], [0.15, -0.1, 0.11], [-0.07, -0.17, 0.12], [0.07, -0.17, 0.12], [0, -0.22, 0.12]]) B.add('sph', h.t(px, py, d / 2 - 0.02).s(r, r, 0.06), ICING, 0.2, 0, 0.5);
  // the cap, flopping
  const cap = h.t(0, 0.2, 0).rz(0.25 + Math.sin(t * 1.5) * 0.06);
  B.add('cone', cap.t(0, 0.22, 0).s(0.5, 0.5, 0.34), RED, 0.3);
  B.add('cap', h.t(0, 0.18, 0).rz(Math.PI / 2).s(0.12, 0.52, 0.3), ICING, 0.2);
  B.add('sph', cap.t(0.06, 0.48, 0).s(0.13), ICING, 0.2);
}

// ---------- the goat: a Christmas goat, four stiff legs, curly horns, a red ribbon ----------
export function drawGoat(B, x0, a) {
  const t = a.t || 0, walk = a.walk || 0, sp = a.speed || 0, f = a.facing || 1, d = 0.22;
  const x = x0.ry(f > 0 ? -0.5 : Math.PI + 0.5).t(0, Math.abs(Math.sin(walk)) * 0.04 * sp, 0);
  // legs
  for (const [lx, ph] of [[-0.32, 0], [-0.18, Math.PI], [0.2, Math.PI], [0.34, 0]]) {
    const leg = x.t(lx, 0.42, 0).rz(Math.sin(walk + ph) * 0.4 * sp);
    B.add('cap', leg.t(0, -0.2, 0).s(0.11, 0.44, d * 0.8), COOKIE, 0.15);
    B.add('cap', leg.t(0, -0.36, d * 0.42).rz(Math.PI / 2).s(0.025, 0.1, 0.02), ICING, 0.5, 0, 0);
  }
  // body, with an icing saddle
  B.add('cap', x.t(0, 0.52, 0).rz(Math.PI / 2).s(0.34, 0.9, d), COOKIE, 0.15);
  zig(B, x.t(0, 0.6, d / 2), 0.5, 5);
  // the tail
  B.add('cap', x.t(-0.48, 0.64, 0).rz(0.9 + Math.sin(t * 4) * 0.2).s(0.07, 0.18, 0.08), COOKIE, 0.15);
  // neck and head (nodding)
  const nod = (a.nod || 0) * Math.sin(t * 6) * 0.25;
  const neck = x.t(0.36, 0.62, 0).rz(-0.5 + nod);
  B.add('cap', neck.t(0, 0.16, 0).s(0.16, 0.36, d * 0.9), COOKIE, 0.15);
  const h = neck.t(0, 0.36, 0).rz(0.5 - nod);
  B.add('cap', h.t(0.08, 0, 0).rz(Math.PI / 2 - 0.25).s(0.24, 0.42, d), COOKIE, 0.15);
  // curly horns
  for (const s of [-1, 1]) {
    const hr = h.t(-0.04, 0.1, s * 0.04).rz(0.7);
    B.add('cap', hr.t(0, 0.12, 0).s(0.07, 0.26, 0.07), DARK, 0.3);
    B.add('cap', hr.t(-0.08, 0.24, 0).rz(1.4).s(0.06, 0.18, 0.06), DARK, 0.3);
  }
  B.add('cone', h.t(-0.1, 0.06, 0.08).rz(1.9).s(0.12, 0.16, 0.06), COOKIE, 0.15);   // the ear
  eyes(B, h.t(0.06, 0.06, d / 2 + 0.03), 0.0, 0.05, blinkAt(t, 2));
  B.add('cap', h.t(0.26, -0.12, 0).s(0.05, 0.14, 0.05), COOKIE, 0.15);              // the beard
  // the red ribbon round his neck
  B.add('torus', neck.t(0, 0.04, 0).s(0.36, 0.36, 0.36), RED, 0.4, 0, 0.6);
  for (const s of [-1, 1]) B.add('cone', neck.t(s * 0.08, -0.04, d * 0.6).rz(s * Math.PI / 2).s(0.1, 0.12, 0.05), RED, 0.4);
}

// ---------- the pig: round, a pink snout, a curly tail ----------
export function drawPig(B, x0, a) {
  const t = a.t || 0, walk = a.walk || 0, sp = a.speed || 0, f = a.facing || 1, d = 0.24;
  const hop = Math.sin(Math.min(1, a.hop || 0) * Math.PI) * 0.45;
  const x = x0.t(0, hop + Math.abs(Math.sin(walk * 1.3)) * 0.05 * sp, 0).ry(f > 0 ? -0.55 : Math.PI + 0.55);
  for (const [lx, ph] of [[-0.18, 0], [-0.06, Math.PI], [0.1, Math.PI], [0.22, 0]]) {
    const leg = x.t(lx, 0.18, 0).rz(Math.sin(walk * 1.3 + ph) * 0.5 * sp);
    B.add('cap', leg.t(0, -0.08, 0).s(0.1, 0.2, d * 0.8), COOKIE, 0.15);
  }
  B.add('sph', x.t(0, 0.34, 0).s(0.7, 0.48, d), COOKIE, 0.15);
  zig(B, x.t(-0.02, 0.28, d / 2), 0.4, 5, PINK);
  B.add('sph', x.t(-0.08, 0.42, d / 2 + 0.005).s(0.06, 0.06, 0.03), '#E25C9A', 0.6, 0, 0);
  // curly tail
  B.add('torus', x.t(-0.38, 0.44, 0).rz(t * 3).s(0.14, 0.14, 0.14), COOKIE, 0.15, 0, 0.6);
  // the head, with a snout, ears and pink cheeks
  const h = x.t(0.3, 0.46, 0.01).rz(Math.sin(t * 2.4) * 0.08);
  B.add('sph', h.s(0.38, 0.36, d * 1.05), COOKIE, 0.15);
  B.add('cyl', h.t(0.16, -0.04, 0.02).rz(Math.PI / 2).s(0.17, 0.08, 0.15), '#F2B3A6', 0.4);
  for (const s of [-1, 1]) B.add('sph', h.t(0.21, -0.04 + s * 0.035, 0.07).s(0.025, 0.025, 0.02), INK, 0.2, 0, 0);
  for (const s of [-1, 1]) B.add('cone', h.t(-0.06 + s * 0.04, 0.17, s * 0.06).rz(0.5).s(0.12, 0.14, 0.06), COOKIE, 0.15);
  eyes(B, h.t(0.04, 0.06, d / 2 + 0.03), 0.0, 0.045, blinkAt(t, 3));
  B.add('sph', h.t(0.0, -0.08, d / 2).s(0.07, 0.04, 0.02), PINK, 0.1, 0, 0);
  if (a.happy) star(B, x.t(0.1, 1.0 + Math.sin(t * 6) * 0.05, 0.3), 0.12, '#F2C230', 0.5, 0.6);
}

export { INK };
