// The sounds, all made on the spot with fieldkit's AudioCore (no sound files): soft, round and cheerful. Each
// gingerbread man jumps at his own pitch: Kanel high, Ingefära low, Nejlika in between.
import { AudioCore } from '/fieldkit/audio/core.js';

const JUMP = [660, 330, 500];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class GingerAudio extends AudioCore {
  constructor() { super({ maxVoices: { placed: 8, flat: 24 } }); this.pickRun = 0; this.pickAt = 0; }
  flat(gain) { return this._chain(null, gain); }
  jump(char) {
    const c = this.flat(0.35); if (!c) return;
    const f = JUMP[char] || 500;
    this._tone(c.out, c.when, 0.18, f, f * 1.9, 0.35, 'triangle');
  }
  land() {
    const c = this.flat(0.3); if (!c) return;
    this._noise(c.out, c.when, 0.09, { type: 'lowpass', freq: 600, sweepTo: 200, gain: 0.5 });
  }
  boing() {   // the marshmallow, a bouncy bauble
    const c = this.flat(0.5); if (!c) return;
    this._tone(c.out, c.when, 0.45, 160, 520, 0.4, 'sine');
    this._tone(c.out, c.when + 0.05, 0.35, 240, 700, 0.18, 'triangle');
  }
  pick() {    // a sprinkle: each one in a quick row a step higher up the scale
    const now = performance.now();
    this.pickRun = now - this.pickAt < 700 ? Math.min(this.pickRun + 1, SCALE.length - 1) : 0; this.pickAt = now;
    const c = this.flat(0.3); if (!c) return;
    const f = 880 * Math.pow(2, SCALE[this.pickRun] / 12);
    this._tone(c.out, c.when, 0.16, f, f, 0.3, 'triangle'); this._tone(c.out, c.when + 0.03, 0.22, f * 2, f * 2, 0.1, 'sine');
  }
  friendPick() { const c = this.flat(0.12); if (!c) return; this._tone(c.out, c.when, 0.12, 1320, 1320, 0.2, 'sine'); }
  pop() {     // into a soap bubble
    const c = this.flat(0.4); if (!c) return;
    this._tone(c.out, c.when, 0.12, 900, 300, 0.4, 'sine');
    this._noise(c.out, c.when, 0.08, { type: 'highpass', freq: 3000, gain: 0.3 });
  }
  float() {   // out of the bubble again
    const c = this.flat(0.3); if (!c) return;
    [523, 659, 784].forEach((f, i) => this._tone(c.out, c.when + i * 0.06, 0.2, f, f * 1.02, 0.25, 'sine'));
  }
  climb() { const c = this.flat(0.2); if (!c) return; this._tone(c.out, c.when, 0.1, 400, 500, 0.25, 'square'); }
  press() {   // a button goes down, the ladder unrolls
    const c = this.flat(0.45); if (!c) return;
    this._tone(c.out, c.when, 0.08, 300, 200, 0.4, 'square');
    for (let i = 0; i < 6; i++) this._tone(c.out, c.when + 0.15 + i * 0.07, 0.08, 400 + i * 80, 420 + i * 80, 0.2, 'triangle');
  }
  lit() {     // a bauble lights
    const c = this.flat(0.4); if (!c) return;
    [1047, 1319, 1568, 2093].forEach((f, i) => this._tone(c.out, c.when + i * 0.07, 0.5, f, f, 0.18, 'sine'));
  }
  star() {    // the star, and the bridge growing
    const c = this.flat(0.5); if (!c) return;
    [523, 659, 784, 1047, 1319].forEach((f, i) => this._tone(c.out, c.when + i * 0.11, 0.9, f, f, 0.25, 'triangle'));
    this._noise(c.out, c.when + 0.4, 1.6, { type: 'bandpass', freq: 6000, q: 2, gain: 0.08, attack: 0.4, decay: 1.6 });
  }
  clear() {   // everyone made it: a little fanfare
    const c = this.flat(0.55); if (!c) return;
    const notes = [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.4], [784, 0.56], [1047, 0.68]];
    for (const [f, t] of notes) { this._tone(c.out, c.when + t, 0.35, f, f, 0.3, 'triangle'); this._tone(c.out, c.when + t, 0.3, f / 2, f / 2, 0.12, 'sine'); }
  }
  count(n) {  // 3, 2, 1 ... go
    const c = this.flat(0.4); if (!c) return;
    const f = n > 0 ? 660 : 1320;
    this._tone(c.out, c.when, n > 0 ? 0.15 : 0.4, f, f, 0.35, 'sine');
  }
  whee() {    // thrown by the ladle
    const c = this.flat(0.5); if (!c) return;
    this._tone(c.out, c.when, 0.7, 300, 1400, 0.35, 'triangle');
    this._tone(c.out, c.when + 0.05, 0.6, 450, 1800, 0.15, 'sine');
  }
  purr() {    // the cat, bounced on in its sleep
    const c = this.flat(0.35); if (!c) return;
    for (let i = 0; i < 6; i++) this._noise(c.out, c.when + i * 0.09, 0.08, { type: 'lowpass', freq: 220, gain: 0.6, buffer: this.brown });
  }
  oink() {    // the pig is found: two snorts and a happy jingle
    const c = this.flat(0.5); if (!c) return;
    for (const w of [0, 0.22]) {
      this._tone(c.out, c.when + w, 0.16, 260, 190, 0.35, 'sawtooth');
      this._noise(c.out, c.when + w, 0.14, { type: 'bandpass', freq: 700, q: 3, gain: 0.35 });
    }
    [784, 988, 1175, 1568].forEach((f, i) => this._tone(c.out, c.when + 0.5 + i * 0.08, 0.3, f, f, 0.2, 'triangle'));
  }
  tap() { const c = this.flat(0.2); if (!c) return; this._tone(c.out, c.when, 0.06, 900, 1100, 0.2, 'sine'); }
  joined() { const c = this.flat(0.25); if (!c) return; this._tone(c.out, c.when, 0.18, 660, 660, 0.2, 'sine'); this._tone(c.out, c.when + 0.12, 0.25, 990, 990, 0.2, 'sine'); }
}
