// The renderer: WebGL2, every shape an instance of a few unit meshes (fieldkit/gfx/geometry.js), drawn in three
// passes: a shadow map from the sun, the shapes with soft cartoon light, and an ink outline (each outlined shape
// again, pushed out along its normals and seen from behind), so it looks like the sketches: cookies with brown lines.
//
// A frame is a Batch: per mesh, the instances (an affine transform, a colour, gloss / glow / outline). The level's
// still parts are one Batch kept on the GPU; the moving parts (the men, sprinkles, lids, the cube) are a new Batch
// each frame.
import { cubeGeometry, sphereGeometry, cylGeometry, capsuleGeometry, pillowGeometry, domeGeometry, lathe } from '/fieldkit/gfx/geometry.js';
import { Program } from '/fieldkit/gfx/program.js';

// ---------- affine transforms: 12 floats, three rows of [3x3 | t] ----------
export const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
export function mul(a, b) {
  const r = new Array(12);
  for (let i = 0; i < 3; i++) {
    const a0 = a[i * 4], a1 = a[i * 4 + 1], a2 = a[i * 4 + 2];
    r[i * 4] = a0 * b[0] + a1 * b[4] + a2 * b[8];
    r[i * 4 + 1] = a0 * b[1] + a1 * b[5] + a2 * b[9];
    r[i * 4 + 2] = a0 * b[2] + a1 * b[6] + a2 * b[10];
    r[i * 4 + 3] = a0 * b[3] + a1 * b[7] + a2 * b[11] + a[i * 4 + 3];
  }
  return r;
}
// a chainable transform: X().t(1, 2, 0).rz(0.3).s(2, 1, 1)
export class X {
  constructor(m = ID) { this.m = m; }
  t(x, y, z = 0) { return new X(mul(this.m, [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z])); }
  s(x, y = x, z = x) { return new X(mul(this.m, [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0])); }
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return new X(mul(this.m, [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0])); }
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return new X(mul(this.m, [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0])); }
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return new X(mul(this.m, [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0])); }
  p(x, y, z = 0) { const m = this.m; return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]; }
}

export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const COLS = new Map();
const col = (c) => { if (typeof c !== 'string') return c; let v = COLS.get(c); if (!v) { v = hex(c); COLS.set(c, v); } return v; };

// ---------- meshes: all unit-sized and centred; round ones stand along Y ----------
const MESHES = ['box', 'cube', 'sph', 'cyl', 'cone', 'cap', 'torus', 'dome'];
const FLOATS = 18;   // per instance: 12 transform, 3 colour, gloss, glow, outline
function upright(g) {   // lathe meshes turn about Z; stand them up along Y
  const v = g.verts;
  for (let i = 0; i < v.length; i += 6) { const y = v[i + 1], ny = v[i + 4]; v[i + 1] = v[i + 2]; v[i + 2] = -y; v[i + 4] = v[i + 5]; v[i + 5] = -ny; }
  return g;
}
function coneGeometry(seg = 18) {
  const k = 1 / Math.hypot(1, 0.5);
  return lathe([[0, -0.5, 0, -1], [0.5, -0.5, 0, -1], [0.5, -0.5, k, 0.5 * k], [0.001, 0.5, k, 0.5 * k]], seg);
}
function torusGeometry(seg = 22, ring = 10, R = 0.36, r = 0.14) {
  const p = [];
  for (let j = 0; j <= ring; j++) { const t = -Math.PI + (j / ring) * Math.PI * 2; p.push([R + Math.cos(t) * r, Math.sin(t) * r, Math.cos(t), Math.sin(t)]); }
  return lathe(p, seg);
}
function buildMeshes() {
  return {
    box: pillowGeometry(14, 10, 0.22), cube: cubeGeometry(), sph: upright(sphereGeometry(20, 14)), cyl: upright(cylGeometry(20)),
    cone: upright(coneGeometry(20)), cap: upright(capsuleGeometry(14, 5)), torus: upright(torusGeometry()), dome: upright(domeGeometry(18, 7)),
  };
}

// one frame's (or the level's) instances
export class Batch {
  constructor() { this.d = {}; for (const m of MESHES) this.d[m] = []; }
  clear() { for (const m of MESHES) this.d[m].length = 0; return this; }
  // mesh, transform (X or 12 floats), colour ('#rrggbb' or [r, g, b]), { gloss 0..1, glow 0..1, line (outline, 1 = normal) }
  add(mesh, x, c, gloss = 0.25, glow = 0, line = 1) {
    const a = this.d[mesh], m = x.m || x, k = col(c);
    a.push(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], k[0], k[1], k[2], gloss, glow, line);
  }
  count() { let n = 0; for (const m of MESHES) n += this.d[m].length / FLOATS; return n; }
}

// ---------- shaders ----------
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
layout(location=2) in vec4 iR0; layout(location=3) in vec4 iR1; layout(location=4) in vec4 iR2;
layout(location=5) in vec3 iCol; layout(location=6) in vec3 iPar;
uniform mat4 uVP; uniform float uLine; uniform vec3 uCam;
out vec3 vW, vN, vC, vP;
void main() {
  mat3 M = transpose(mat3(iR0.xyz, iR1.xyz, iR2.xyz));
  vec3 n = normalize(transpose(inverse(M)) * aNor);
  vec3 w = M * aPos + vec3(iR0.w, iR1.w, iR2.w);
  if (uLine > 0.0) {
    if (iPar.z <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    w += n * uLine * iPar.z * length(w - uCam);   // the same thickness on screen near and far
  }
  vW = w; vN = n; vC = iCol; vP = iPar;
  gl_Position = uVP * vec4(w, 1.0);
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vW, vN, vC, vP;
uniform vec3 uSun, uSunCol, uSky, uGround, uCam, uInk; uniform mat4 uLightVP; uniform sampler2DShadow uShadow;
uniform float uLine, uTexel, uShadowOn;
out vec4 o;
float shadow(vec3 w, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  vec4 l = uLightVP * vec4(w + n * 0.03, 1.0); vec3 p = l.xyz / l.w * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float s = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(uShadow, vec3(p.xy + vec2(i, j) * uTexel * 1.3, p.z - 0.0015));
  return s / 9.0;
}
void main() {
  if (uLine > 0.0) { o = vec4(uInk, 1.0); return; }
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 alb = pow(vC, vec3(2.2)), V = normalize(uCam - vW);
  float ndl = dot(N, uSun), sh = shadow(vW, N);
  float lit = smoothstep(-0.05, 0.45, ndl) * sh;                       // soft cartoon steps
  vec3 hemi = mix(uGround, uSky, N.y * 0.5 + 0.5);
  vec3 c = alb * (hemi * 0.62 + uSunCol * (0.18 + 0.72 * lit));
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  c += alb * rim * 0.18;
  vec3 H = normalize(uSun + V);
  c += uSunCol * pow(max(dot(N, H), 0.0), mix(12.0, 90.0, vP.x)) * vP.x * 0.55 * sh;
  c = mix(c, alb * 1.35 + vec3(0.06), vP.y);                            // glow: lit from inside
  o = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}`;
const FS_DEPTH = `#version 300 es
precision highp float; out vec4 o; void main() { o = vec4(1.0); }`;

// ---------- camera maths (column-major 4x4) ----------
function m4mul(a, b) { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let w = 0; w < 4; w++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + w] * b[c * 4 + k]; r[c * 4 + w] = s; } return r; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
export function lookAt(e, t, up = [0, 1, 0]) { const f = norm(sub(t, e)), s = norm(cross(f, up)), u = cross(s, f); return new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, e), -dot(u, e), dot(f, e), 1]); }
export function persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
function ortho(l, r, b, t, n, f) { return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]); }
// a world point to CSS pixels in the canvas (null when behind the camera)
export function project(vp, p, w, h) {
  const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12], y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13], q = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
  if (q <= 0) return null;
  return [(x / q * 0.5 + 0.5) * w, (1 - (y / q * 0.5 + 0.5)) * h];
}

// ---------- the renderer ----------
export class Renderer {
  // antialias: multisampling; shadowSize: the shadow map's side
  constructor(canvas, { antialias = true, shadowSize = 2048 } = {}) {
    const gl = canvas.getContext('webgl2', { antialias, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl; this.canvas = canvas;
    this.prog = new Program(gl, VS, FS);
    this.depthProg = new Program(gl, VS, FS_DEPTH);
    this.shadowOn = true; this.shadowSize = shadowSize;
    this.meshes = {};
    const geo = buildMeshes();
    for (const name of MESHES) {
      const g = geo[name], vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.verts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      this.meshes[name] = { count: g.idx.length, vbo: vb, ibo: ib, sets: new Map() };
    }
    // the shadow map
    this.shadowTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.shadowSize, this.shadowSize);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    this.shadowFb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.vp = null;
  }

  // instance buffers: one VAO per mesh and set ('static', 'frame'), the set's instances uploaded into it
  upload(set, batch) {
    const gl = this.gl;
    for (const name of MESHES) {
      const m = this.meshes[name], data = batch.d[name];
      let s = m.sets.get(set);
      if (!s) {
        const vao = gl.createVertexArray(), buf = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        const stride = FLOATS * 4, parts = [[2, 4, 0], [3, 4, 16], [4, 4, 32], [5, 3, 48], [6, 3, 60]];
        for (const [loc, n, off] of parts) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(loc, 1); }
        gl.bindVertexArray(null);
        s = { vao, buf, n: 0, cap: 0 };
        m.sets.set(set, s);
      }
      s.n = data.length / FLOATS;
      if (!s.n) continue;
      const arr = new Float32Array(data);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.buf);
      if (arr.length > s.cap) { gl.bufferData(gl.ARRAY_BUFFER, arr, set === 'static' ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); s.cap = arr.length; }
      else gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr);
    }
  }

  drawAll(p) {
    const gl = this.gl;
    for (const name of MESHES) {
      const m = this.meshes[name];
      for (const s of m.sets.values()) {
        if (!s.n) continue;
        gl.bindVertexArray(s.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0, s.n);
      }
    }
    gl.bindVertexArray(null);
  }

  // view: { eye, target, fov, light: { dir, col, sky, ground, center, half }, bg: '#rrggbb', ink, line }
  draw(view, w, h) {
    const gl = this.gl;
    const sun = norm(view.light.dir), c = view.light.center, half = view.light.half;
    // the sun's box around the level
    const le = [c[0] + sun[0] * 40, c[1] + sun[1] * 40, c[2] + sun[2] * 40];
    const lightVP = m4mul(ortho(-half[0], half[0], -half[1], half[1], 1, 90), lookAt(le, c, [0, 1, 0]));
    gl.enable(gl.DEPTH_TEST);
    if (this.shadowOn) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFb);
      gl.viewport(0, 0, this.shadowSize, this.shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.CULL_FACE);
      this.depthProg.use(); gl.uniformMatrix4fv(this.depthProg.u('uVP'), false, lightVP); gl.uniform1f(this.depthProg.u('uLine'), 0); gl.uniform3fv(this.depthProg.u('uCam'), view.eye);
      this.drawAll();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, w, h);
    const bg = col(view.bg);
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const vp = m4mul(persp(view.fov, w / h, 0.5, 200), lookAt(view.eye, view.target));
    this.vp = vp;
    const P = this.prog.use();
    gl.uniformMatrix4fv(P.u('uVP'), false, vp);
    gl.uniformMatrix4fv(P.u('uLightVP'), false, lightVP);
    gl.uniform3fv(P.u('uSun'), sun); gl.uniform3fv(P.u('uSunCol'), col(view.light.col)); gl.uniform3fv(P.u('uSky'), col(view.light.sky)); gl.uniform3fv(P.u('uGround'), col(view.light.ground));
    gl.uniform3fv(P.u('uCam'), view.eye); gl.uniform3fv(P.u('uInk'), col(view.ink || '#3B2314'));
    gl.uniform1f(P.u('uTexel'), 1 / this.shadowSize); gl.uniform1f(P.u('uShadowOn'), this.shadowOn ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex); gl.uniform1i(P.u('uShadow'), 0);
    // the shapes
    gl.disable(gl.CULL_FACE);
    gl.uniform1f(P.u('uLine'), 0);
    this.drawAll();
    // the ink: each outlined shape again, a little bigger, only its back faces
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
    gl.uniform1f(P.u('uLine'), view.line ?? 0.0016);
    this.drawAll();
    gl.disable(gl.CULL_FACE);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
}
