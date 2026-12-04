// The three gingerbread men, built from rounded shapes like cookies (flat, about a quarter as deep as they are wide),
// with icing, faces, ties and the wardrobe's hats, glasses and face things. Everything moves: squash and stretch,
// running legs, arms that wave, a breathing body, blinking eyes that look at friends, and hats and ties that lag a
// little behind.
//
// drawMan(batch, x (an X at his feet, facing the camera), char, outfit, a) where a is the pose:
//   t       seconds (for breathing and idle motion)
//   run     the running phase (radians), speed 0..1 how fast
//   vy      speed up / down (stretch in the air), squash 0..1 (a landing, or getting ready to jump)
//   face    'glad' | 'surprised' | 'strain' | 'bored' | 'cheer'      blink 0..1 (1: shut)
//   look    [x, y] where the eyes look, -1..1          wave 0..1 (an arm up, waving)   clap 0..1
//   lag     [x, y]: how hats, ties and icing curls trail behind (the body's recent motion)
//   turn    radians about the vertical (facing where he walks), spin / flip: whole turns for a cheer
//   hands   { -1: [x, y], 1: [x, y] }: where a hand holds a friend's (from his feet, in his own units)
import { X } from './render.js';
import { CHARS } from '/shared/protocol.js';

const INK = '#3B2314', ICING = '#FFFDF8', CHEEK = '#F29BA0';
const SPR = ['#E85D2A', '#2456A6', '#F2C230', '#2F9E6A', '#E25C9A', '#FFFFFF'];

// each man's build: heights of feet-to-hip, body, head; widths; colours
export const BUILDS = [
  { // Kanel: small and round, bouncy
    cookie: '#D98A47', edge: null, hip: 0.3, body: [0.6, 0.44], bodyY: 0.47, head: [0.64, 0.6], headY: 0.86, depth: 0.26,
    leg: [0.21, 0.36], legX: 0.14, arm: [0.17, 0.36], shoulder: [0.24, 0.6], eyeX: 0.11, eye: 0.085,
  },
  { // Ingefära: long and lanky, a little burnt at the edges
    cookie: '#BC6A2C', edge: '#5A2410', hip: 0.5, body: [0.48, 0.6], bodyY: 0.8, head: [0.54, 0.52], headY: 1.3, depth: 0.24,
    leg: [0.19, 0.58], legX: 0.12, arm: [0.15, 0.56], shoulder: [0.21, 0.98], eyeX: 0.07, eye: 0.06,
  },
  { // Nejlika: pear-shaped, light on his toes
    cookie: '#DE9A55', edge: null, hip: 0.24, body: [0.78, 0.64], bodyY: 0.42, head: [0.62, 0.56], headY: 1.0, depth: 0.27,
    leg: [0.2, 0.3], legX: 0.17, arm: [0.16, 0.34], shoulder: [0.26, 0.72], eyeX: 0.12, eye: 0.11,
  },
];

// the tie, in front of the chest; its pattern is drawn on top
function tie(B, x, char, lag) {
  const c = CHARS[char].tie;
  if (char === 0) {   // a bow tie with white dots
    const k = x.rz(lag[0] * 0.3);
    for (const s of [-1, 1]) {
      const w = k.t(s * 0.1, 0, 0).rz(s * Math.PI / 2).s(0.17, 0.17, 0.06);
      B.add('cone', w, c, 0.3);
      B.add('sph', k.t(s * 0.12, 0.025, 0.035).s(0.03, 0.03, 0.02), '#FFFFFF', 0.2, 0, 0);
      B.add('sph', k.t(s * 0.12, -0.03, 0.035).s(0.025, 0.025, 0.02), '#FFFFFF', 0.2, 0, 0);
    }
    B.add('sph', k.s(0.075, 0.075, 0.07), c, 0.3);
  } else if (char === 1) {   // a long blue tie with white stripes, flapping behind when he runs
    const k = x.rz(lag[0] * 0.6);
    B.add('box', k.t(0, -0.2, 0).s(0.11, 0.36, 0.04), c, 0.3);
    B.add('box', k.t(0, -0.39, 0).rz(Math.PI / 4).s(0.1, 0.1, 0.04), c, 0.3);
    B.add('box', k.t(0, 0.01, 0).s(0.12, 0.07, 0.05), c, 0.3);
    for (let i = 0; i < 4; i++) B.add('cube', k.t(0, -0.08 - i * 0.085, 0.022).rz(-0.5).s(0.12, 0.022, 0.01), '#FFFFFF', 0.1, 0, 0);
  } else {   // a wide yellow tie with brown stars
    const k = x.rz(lag[0] * 0.4);
    B.add('box', k.t(0, -0.13, 0).s(0.19, 0.24, 0.045), c, 0.3);
    B.add('box', k.t(0, -0.26, 0).rz(Math.PI / 4).s(0.135, 0.135, 0.045), c, 0.3);
    B.add('box', k.t(0, 0.02, 0).s(0.13, 0.07, 0.05), c, 0.3);
    star(B, k.t(-0.03, -0.09, 0.026), 0.045, '#7A3E10');
    star(B, k.t(0.04, -0.2, 0.026), 0.04, '#7A3E10');
  }
}
// a five-pointed star facing the camera, from five cones and a middle
export function star(B, x, r, c, glow = 0, line = 0) {
  for (let i = 0; i < 5; i++) B.add('cone', x.rz(i * Math.PI * 2 / 5).t(0, r * 0.62, 0).s(r * 0.7, r * 1.05, r * 0.3), c, 0.3, glow, line);
  B.add('sph', x.s(r * 0.95, r * 0.95, r * 0.3), c, 0.3, glow, line);
}
// an icing squiggle: a little zigzag of short strokes
function squiggle(B, x, len, n = 3) {
  for (let i = 0; i < n; i++) B.add('cap', x.t((i - (n - 1) / 2) * len / n, 0, 0).rz(i % 2 ? 0.9 : -0.9).s(0.035, len / n * 1.25, 0.03), ICING, 0.5, 0, 0);
}

// ---------- the face ----------
function face(B, h, char, a, front) {
  const b = BUILDS[char], blink = a.blink || 0, lk = a.look || [0, 0];
  const mood = a.face || 'glad';
  const ex = b.eyeX, ey = 0.04, ez = front, sx = b.eye, lx = lk[0] * 0.022, ly = lk[1] * 0.018;
  const open = mood === 'bored' ? 0.45 : mood === 'cheer' ? 0.25 : mood === 'surprised' ? 1.25 : 1;
  const shut = Math.max(0.08, open * (1 - blink));
  for (const s of [-1, 1]) {
    const e = h.t(s * ex + lx, ey + ly, ez);
    if (mood === 'cheer' || blink > 0.9) B.add('cap', e.t(0, 0.01, 0).rz(Math.PI / 2).s(0.03, sx * 0.9, 0.02), INK, 0.1, 0, 0);   // happy shut eyes: a line
    else {
      B.add('sph', e.s(sx, sx * 1.1 * shut, 0.05), INK, 0.6, 0, 0);
      B.add('sph', e.t(-sx * 0.2, sx * 0.25 * shut, 0.022).s(sx * 0.36, sx * 0.36 * shut, 0.02), '#FFFFFF', 0.3, 0.6, 0);
      if (char === 2) B.add('sph', e.t(sx * 0.22, -sx * 0.2 * shut, 0.022).s(sx * 0.2, sx * 0.2 * shut, 0.02), '#FFFFFF', 0.3, 0.6, 0);   // glittery
    }
  }
  // cheeks
  for (const s of [-1, 1]) B.add('sph', h.t(s * (ex + 0.1), -0.06, ez - 0.01).s(0.09, 0.05, 0.03), CHEEK, 0.1, 0, 0);
  // the mouth
  const m = h.t(0, -0.13, ez);
  if (mood === 'surprised') B.add('sph', m.t(0, -0.01, 0).s(0.07, 0.09, 0.03), INK, 0.4, 0, 0);
  else if (mood === 'strain') { B.add('cap', m.rz(Math.PI / 2).s(0.035, 0.17, 0.02), INK, 0.1, 0, 0); for (let i = -1; i <= 1; i++) B.add('cube', m.t(i * 0.04, 0, 0.012).s(0.03, 0.03, 0.01), '#FFFFFF', 0, 0, 0); }
  else if (mood === 'bored') B.add('cap', m.t(0, 0.01, 0).rz(Math.PI / 2 + 0.15).s(0.03, 0.12, 0.02), INK, 0.1, 0, 0);
  else if (mood === 'cheer') { B.add('sph', m.t(0, -0.01, 0).s(0.16, 0.11, 0.03), '#5A2410', 0.3, 0, 0); B.add('sph', m.t(0, -0.04, 0.012).s(0.08, 0.04, 0.02), '#F07C8C', 0.2, 0, 0); }
  else {   // a smile of icing dots
    for (let i = 0; i < 5; i++) { const t = (i - 2) / 2; B.add('sph', m.t(t * 0.1, t * t * 0.035, 0).s(0.035, 0.035, 0.02), INK, 0.2, 0, 0); }
    if (char === 0) for (const s of [-1, 1]) B.add('cube', m.t(s * 0.022, -0.022, 0.01).s(0.03, 0.035, 0.01), '#FFFFFF', 0, 0, 0);   // the gap between his front teeth
  }
  // Kanel's one raised eyebrow
  if (char === 0) B.add('cap', h.t(ex + 0.01, 0.15 + (mood === 'surprised' ? 0.04 : 0), ez).rz(Math.PI / 2 - 0.35).s(0.03, 0.1, 0.02), ICING, 0.4, 0, 0);
}

// ---------- the wardrobe ----------
// at the top of the head; w is the head's width
function hat(B, x, kind, w, lag) {
  const k = x.rz(-lag[0] * 0.25).t(lag[0] * -0.02, 0, 0);
  if (kind === 1) {   // tomteluva: red, white brim, a pompom that flops
    B.add('cone', k.t(0, 0.38 * w, -0.02).rz(-0.25 - lag[0] * 0.3).t(0, 0, 0).s(0.88 * w, 0.85 * w, 0.62 * w), '#C8323C', 0.2);
    const tip = k.t(0, 0.38 * w, -0.02).rz(-0.25 - lag[0] * 0.3).p(0, 0.42 * w, 0);
    B.add('sph', new X().t(tip[0] + 0.12 * w, tip[1] - 0.06 * w, tip[2]).s(0.24 * w), '#FFFFFF', 0.1);
    B.add('cap', k.t(0, 0.04 * w, 0).rz(Math.PI / 2).s(0.22 * w, 1.02 * w, 0.66 * w), '#FFFFFF', 0.1);
  } else if (kind === 2) {   // mössa med tofs: green, a pink pompom
    B.add('dome', k.t(0, 0.18 * w, -0.01).s(0.92 * w, 0.5 * w, 0.66 * w), '#2F9E6A', 0.15);
    B.add('cyl', k.t(0, -0.02 * w, -0.01).s(0.96 * w, 0.14 * w, 0.68 * w), '#E25C9A', 0.15);
    B.add('sph', k.t(lag[0] * -0.08, 0.5 * w, -0.01).s(0.28 * w), '#E25C9A', 0.1);
  } else if (kind === 3) {   // papperskrona: pink, with points and white dots
    B.add('cyl', k.t(0, 0.08 * w, -0.01).s(0.86 * w, 0.24 * w, 0.62 * w), '#E25C9A', 0.2);
    for (let i = -2; i <= 2; i++) B.add('cone', k.t(i * 0.17 * w, 0.31 * w, 0.12 * w - Math.abs(i) * 0.03 * w).s(0.2 * w, 0.28 * w, 0.1 * w), '#E25C9A', 0.2);
    for (let i = -2; i <= 2; i++) B.add('sph', k.t(i * 0.16 * w, 0.08 * w, 0.32 * w).s(0.06 * w, 0.06 * w, 0.02), '#FFFFFF', 0.2, 0, 0);
  } else if (kind === 4) {   // kockmössa: tall and white, puffy on top
    B.add('cyl', k.t(0, 0.2 * w, -0.01).s(0.7 * w, 0.42 * w, 0.52 * w), '#FFFFFF', 0.1);
    for (const [px, py] of [[-0.24, 0.5], [0, 0.6], [0.24, 0.5], [-0.1, 0.72], [0.12, 0.7]]) B.add('sph', k.t(px * w, py * w, -0.01).s(0.42 * w, 0.36 * w, 0.42 * w), '#FFFFFF', 0.1);
  } else if (kind === 5) {   // cylinderhatt: dark chocolate, a pink band
    B.add('cyl', k.t(0, 0.02 * w, -0.01).s(1.1 * w, 0.06 * w, 0.8 * w), '#3E1F0E', 0.5);
    B.add('cyl', k.t(0, 0.42 * w, -0.01).s(0.66 * w, 0.78 * w, 0.5 * w), '#3E1F0E', 0.5);
    B.add('cyl', k.t(0, 0.16 * w, -0.01).s(0.68 * w, 0.13 * w, 0.52 * w), '#E25C9A', 0.3);
  } else if (kind === 6) {   // renhorn: two brown antlers
    for (const s of [-1, 1]) {
      const a = k.t(s * 0.22 * w, 0.02 * w, -0.02).rz(-s * 0.35 - lag[0] * 0.15);
      B.add('cap', a.t(0, 0.22 * w, 0).s(0.1 * w, 0.5 * w, 0.1 * w), '#8A4B1F', 0.2);
      B.add('cap', a.t(s * 0.1 * w, 0.34 * w, 0).rz(-s * 0.9).s(0.08 * w, 0.28 * w, 0.08 * w), '#8A4B1F', 0.2);
      B.add('cap', a.t(-s * 0.06 * w, 0.42 * w, 0).rz(s * 0.7).s(0.07 * w, 0.22 * w, 0.07 * w), '#8A4B1F', 0.2);
    }
  }
}
// over the eyes; ex the eyes' half spacing
function glasses(B, x, kind, ex, w) {
  const r = Math.max(0.1, ex * 0.95, w * 0.17);
  const lens = (s) => x.t(s * Math.max(ex, r * 0.95), 0, 0);
  if (kind === 1) {   // round icing rims
    for (const s of [-1, 1]) B.add('torus', lens(s).rx(Math.PI / 2).s(r * 2.2, r * 2.2, r * 2.2), ICING, 0.5, 0, 0.6);
    B.add('cap', x.rz(Math.PI / 2).s(0.03, Math.max(0.06, 2 * Math.max(ex, r * 0.95) - 2 * r), 0.03), ICING, 0.5, 0, 0);
  } else if (kind === 2) {   // pink star glasses
    for (const s of [-1, 1]) { star(B, lens(s).t(0, 0, -0.005), r * 1.35, '#E25C9A', 0, 0.6); B.add('sph', lens(s).t(0, 0, 0.01).s(r * 0.95, r * 0.95, 0.02), '#FFD3DE', 0.6, 0.1, 0); }
    B.add('cap', x.t(0, 0, 0.01).rz(Math.PI / 2).s(0.03, 0.08, 0.03), '#E25C9A', 0.3, 0, 0);
  } else if (kind === 3) {   // sunglasses
    for (const s of [-1, 1]) B.add('sph', lens(s).s(r * 2.2, r * 1.6, 0.05), '#24160E', 0.9, 0, 0.6);
    B.add('cap', x.t(0, 0.03, 0).rz(Math.PI / 2).s(0.03, 2 * Math.max(ex, r * 0.95), 0.03), '#24160E', 0.6, 0, 0);
  } else if (kind === 4) {   // hearts
    for (const s of [-1, 1]) {
      const l = lens(s);
      for (const q of [-1, 1]) B.add('sph', l.t(q * r * 0.45, r * 0.25, 0).s(r * 1.15, r * 1.15, 0.05), '#C8323C', 0.5, 0, 0.6);
      B.add('cone', l.t(0, -r * 0.45, 0).rz(Math.PI).s(r * 1.85, r * 1.2, 0.05), '#C8323C', 0.5, 0, 0.6);
    }
    B.add('cap', x.t(0, 0.02, 0).rz(Math.PI / 2).s(0.03, 0.1, 0.03), '#C8323C', 0.3, 0, 0);
  }
}
// under the nose
function faceThing(B, x, kind, w) {
  if (kind === 1) {   // chocolate moustache
    for (const s of [-1, 1]) B.add('cap', x.t(s * 0.08 * w / 0.6, 0, 0).rz(s * (Math.PI / 2 - 0.3)).s(0.07, 0.17, 0.05), '#5A2410', 0.4, 0, 0.6);
  } else if (kind === 2) {   // a Santa beard
    for (const [px, py, r] of [[-0.17, -0.02, 0.1], [0.17, -0.02, 0.1], [-0.09, -0.09, 0.11], [0.09, -0.09, 0.11], [0, -0.12, 0.11], [0, -0.03, 0.09]]) B.add('sph', x.t(px * w / 0.6, py, -0.01).s(r, r, 0.07), '#FFFFFF', 0.1, 0, 0.5);
  } else if (kind === 3) {   // a red nose
    B.add('sph', x.t(0, 0.06, 0.02).s(0.11, 0.1, 0.09), '#C8323C', 0.8, 0, 0.6);
  }
}

// ---------- the man ----------
export function drawMan(B, x0, char, outfit, a) {
  const b = BUILDS[char], t = a.t || 0, run = a.run || 0, speed = a.speed || 0, lag = a.lag || [0, 0];
  // squash and stretch about the feet; the body breathes 2 %
  const breathe = 1 + Math.sin(t * (char === 1 ? 2.2 : 3.4)) * 0.02;
  const stretch = Math.max(-0.25, Math.min(0.25, (a.vy || 0) * 0.018)) - (a.squash || 0) * 0.3;
  const sy = (1 + stretch) * breathe, sxz = 1 / Math.sqrt(Math.max(0.6, 1 + stretch));
  // Kanel bounces even standing still; Nejlika bobs on his toes
  const bob = char === 0 ? Math.abs(Math.sin(t * 6.5)) * 0.04 * (1 - speed) : char === 2 ? Math.abs(Math.sin(run)) * 0.05 * speed : 0;
  let x = x0.t(0, bob + (speed ? Math.abs(Math.sin(run)) * 0.06 * speed : 0), 0).ry(a.turn || 0);
  if (a.spin) x = x.ry(a.spin);
  if (a.flip) x = x.t(0, b.headY * 0.55, 0).rz(a.flip).t(0, -b.headY * 0.55, 0);
  x = x.s(sxz, sy, sxz);
  const d = b.depth, front = d / 2;

  // legs: swing from the hips when running; Nejlika's tiptoe, Ingefära's long strides
  const stride = (char === 1 ? 0.75 : char === 2 ? 0.45 : 0.6) * speed;
  for (const s of [-1, 1]) {
    const sw = Math.sin(run + (s > 0 ? Math.PI : 0)) * stride + (a.squash || 0) * s * -0.2;
    const leg = x.t(s * b.legX, b.hip, 0).rz(sw + s * 0.12);
    B.add('cap', leg.t(0, -b.leg[1] / 2 + 0.05, 0).s(b.leg[0], b.leg[1] + 0.06, d * 0.85), b.cookie, 0.15);   // (the round foot just touches the ground)
    squiggle(B, leg.t(0, -b.leg[1] + 0.12, front * 0.85), b.leg[0] * 0.7);
  }
  // body
  if (char === 2) {
    B.add('sph', x.t(0, b.bodyY, 0).s(b.body[0], b.body[1], d), b.cookie, 0.15);
    B.add('sph', x.t(0, b.bodyY + 0.3, 0).s(b.body[0] * 0.62, b.body[1] * 0.6, d * 0.95), b.cookie, 0.15);
    squiggle(B, x.t(0, b.bodyY - 0.08, front + 0.003), 0.42, 5);   // the icing hem of his pear
  } else {
    B.add('box', x.t(0, b.bodyY, 0).s(b.body[0], b.body[1], d), b.cookie, 0.15);
    if (b.edge) B.add('box', x.t(0, b.bodyY, -0.03).s(b.body[0] + 0.05, b.body[1] + 0.05, d * 0.9), b.edge, 0.1, 0, 0);
    if (char === 1) squiggle(B, x.t(0, b.bodyY - b.body[1] * 0.43, front + 0.003), 0.3, 4);   // (below the tie's tip)
  }
  // buttons: jelly sweets on Kanel, sprinkle dots on the others
  const bx = x.t(0, b.bodyY, front + 0.005);
  if (char === 0) { B.add('sph', bx.t(0, 0.02, 0).s(0.075, 0.075, 0.05), '#E25C9A', 0.7); B.add('sph', bx.t(0, -0.12, 0).s(0.075, 0.075, 0.05), '#2F9E6A', 0.7); }
  else if (char === 1) B.add('sph', bx.t(0, -0.2, 0).s(0.05, 0.05, 0.03), '#E85D2A', 0.5, 0, 0);
  else { B.add('sph', bx.t(0, 0.18, 0).s(0.05, 0.05, 0.03), '#2456A6', 0.5, 0, 0); B.add('sph', bx.t(0, -0.06, 0.02).s(0.05, 0.05, 0.03), '#E85D2A', 0.5, 0, 0); }

  // arms: swing opposite the legs, wave, clap, or go up in a cheer
  for (const s of [-1, 1]) {
    let ang = s * (1.0 + Math.sin(t * 2) * 0.03) + Math.sin(run + (s > 0 ? 0 : Math.PI)) * 0.5 * speed;
    if (a.wave && s > 0) ang = 2.6 + Math.sin(t * 10) * 0.45 * a.wave;
    if (a.clap) ang = s * (2.2 - Math.abs(Math.sin(t * 9)) * 0.9 * a.clap);
    if (a.cheer) ang = s * (2.5 + Math.sin(t * 8 + s) * 0.2);
    if ((a.vy || 0) > 2 && !a.wave && !a.clap) ang = s * 2.1;
    // holding a friend's hand: the arm reaches (and stretches a little, it's gingerbread) to where the hands meet
    let len = b.arm[1];
    const hand = a.hands && a.hands[s];
    if (hand) { const dx = hand[0] - s * b.shoulder[0], dy = hand[1] - b.shoulder[1]; ang = Math.atan2(dx, -dy); len = Math.max(b.arm[1], Math.min(b.arm[1] * 2.2, Math.hypot(dx, dy))); }
    const arm = x.t(s * b.shoulder[0], b.shoulder[1], 0).rz(ang);
    B.add('cap', arm.t(0, -len / 2 + 0.03, 0).s(b.arm[0], len + 0.06, d * 0.82), b.cookie, 0.15);
    squiggle(B, arm.t(0, -len + 0.1, front * 0.82), b.arm[0] * 0.7);
  }
  // the tie, at the neck
  const neckY = char === 2 ? b.bodyY + 0.47 : b.bodyY + b.body[1] / 2 - 0.02;
  tie(B, x.t(0, neckY, front + 0.03), char, lag);

  // head
  const h = x.t(0, b.headY, 0).rz(Math.sin(t * 1.7) * (char === 2 ? 0.06 : 0.025));
  B.add('sph', h.s(b.head[0], b.head[1], d), b.cookie, 0.15);
  if (b.edge) B.add('sph', h.t(0, 0, -0.03).s(b.head[0] + 0.05, b.head[1] + 0.05, d * 0.9), b.edge, 0.1, 0, 0);
  const hw = b.head[0], top = b.head[1] / 2;
  if (char === 0) {   // an icing curl on top that sways
    const c = h.t(-0.04, top - 0.02, 0).rz(-lag[0] * 0.8 + Math.sin(t * 6) * 0.15);
    B.add('cap', c.t(0, 0.08, 0).s(0.045, 0.18, 0.045), ICING, 0.5);
    B.add('sph', c.t(0, 0.18, 0).s(0.09), ICING, 0.5);
  } else if (char === 1) {   // three icing tufts
    for (let i = -1; i <= 1; i++) B.add('cap', h.t(i * 0.09, top - 0.01, 0.02).rz(i * 0.45 - lag[0] * 0.5).t(0, 0.06, 0).s(0.05, 0.14, 0.05), ICING, 0.5);
  } else {   // a zigzag icing fringe and sprinkle freckles
    for (let i = 0; i < 6; i++) B.add('cap', h.t(-0.2 + i * 0.08, top - 0.08, front - 0.02).rz(i % 2 ? 0.7 : -0.7).s(0.045, 0.11, 0.04), ICING, 0.5, 0, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B.add('cap', h.t(s * (0.2 + (i % 2) * 0.04), -0.03 - i * 0.03, front - 0.005).rz(i * 1.3 + s).s(0.018, 0.045, 0.012), SPR[(i + (s > 0 ? 3 : 0)) % SPR.length], 0.4, 0, 0);
  }
  face(B, h, char, a, front - 0.01);
  if (outfit) {
    if (outfit.face) faceThing(B, h.t(0, -0.08, front + 0.01), outfit.face, hw);
    if (outfit.eyes) glasses(B, h.t(0, 0.04, front + 0.02), outfit.eyes, b.eyeX, hw);
    if (outfit.hat) hat(B, h.t(0, top - 0.06, 0), outfit.hat, hw, lag);
  }
}

// where his head is, for name tags and a friend to stand on
export const headTop = (char) => BUILDS[char].headY + BUILDS[char].head[1] / 2;
export { SPR, INK, ICING };
