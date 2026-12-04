// The sounds, all made on the spot with fieldkit's AudioCore (no sound files): soft, round and cheerful. Each
// gingerbread man jumps at his own pitch: Kanel high, Ingefära low, Nejlika in between.
import { AudioCore } from '/fieldkit/audio/core.js';

const JUMP = [660, 330, 500];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
// the music box's waltz (written for this game): bars of three beats, a melody note per beat or held, and the bar's
// bass note. MIDI numbers; 0 is a rest.
const TUNE = [
  [[64, 67, 72], 48], [[71, 0, 67], 43], [[69, 65, 62], 41], [[67, 0, 0], 43],
  [[65, 69, 74], 41], [[72, 0, 69], 45], [[71, 67, 64], 43], [[60, 0, 0], 48],
  [[64, 67, 72], 48], [[74, 0, 72], 43], [[71, 69, 67], 40], [[69, 0, 0], 45],
  [[65, 64, 62], 41], [[67, 0, 59], 43], [[60, 64, 67], 48], [[72, 0, 0], 48],
];
// flattened: [beat, midi, length in beats, bass?]
const NOTES = [];
TUNE.forEach(([mel, bass], b) => {
  NOTES.push([b * 3, bass, 3, true]);
  mel.forEach((m, k) => { if (!m) return; let len = 1; while (k + len < 3 && mel[k + len] === 0) len++; NOTES.push([b * 3 + k, m, len, false]); });
});
NOTES.sort((a, b) => a[0] - b[0]);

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
  // ---------- the music box: an original little waltz, looping softly under everything ----------
  // Each note a plucked tine (a sine and its octave, ringing down), a soft bass on the first beat of each bar.
  music(on) {
    this.musicOn = on;
    if (!on) { clearInterval(this.musicTimer); this.musicTimer = null; if (this.musicBus) this.musicBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); return; }
    if (!this.ctx || this.musicTimer) return;
    if (!this.musicBus) { this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.mix || this.master); }
    this.musicBus.gain.setTargetAtTime(0.09, this.ctx.currentTime, 0.3);   // (soft: under the sounds, not over them)
    const beat = 0.42, bar = beat * 3, song = TUNE.length * bar;
    if (this.musicT0 == null || this.musicT0 < this.ctx.currentTime - song) this.musicT0 = this.ctx.currentTime + 0.1;
    let next = 0;
    const plan = () => {
      const now = this.ctx.currentTime;
      while (true) {
        const loops = Math.floor(next / NOTES.length), i = next % NOTES.length, [t, m, len, bass] = NOTES[i];
        const when = this.musicT0 + loops * song + t * beat;
        if (when > now + 0.6) break;
        if (when > now - 0.05) this.tine(when, m, len * beat, bass);
        next++;
      }
    };
    plan(); this.musicTimer = setInterval(plan, 200);
  }
  tine(when, midi, len, bass) {
    const ctx = this.ctx, f = 440 * Math.pow(2, (midi - 69) / 12), g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(bass ? 0.5 : 0.35, when + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.6, len * 1.6));
    g.connect(this.musicBus);
    for (const [mul, type, amp] of bass ? [[1, 'triangle', 1]] : [[1, 'sine', 1], [2, 'sine', 0.35], [4.2, 'sine', 0.08]]) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f * mul; a.gain.value = amp;
      o.connect(a).connect(g); o.start(when); o.stop(when + Math.max(0.7, len * 1.7));
    }
  }
  tap() { const c = this.flat(0.2); if (!c) return; this._tone(c.out, c.when, 0.06, 900, 1100, 0.2, 'sine'); }
  joined() { const c = this.flat(0.25); if (!c) return; this._tone(c.out, c.when, 0.18, 660, 660, 0.2, 'sine'); this._tone(c.out, c.when + 0.12, 0.25, 990, 990, 0.2, 'sine'); }
}
