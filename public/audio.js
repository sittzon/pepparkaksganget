// The sounds and the music. Generated with Stable Audio 3 (the audio-studio MCP; tools/sound/build.py cuts, levels and
// encodes the chosen takes into public/sounds) and played through fieldkit: a SampleBank for the effects, a MusicTrack
// per piece of music. Every effect also has a version made on the spot with AudioCore's tones and noise, played
// instead whenever its file isn't there (still downloading, or a browser that can't decode it).
//
// Music: a bouncy romp while playing, another in the lobby, a party at the finale, and a fanfare when a level is
// cleared (the play music steps back for it). The music button turns the music off; the effects stay.
import { AudioCore } from '/fieldkit/audio/core.js';
import { SampleBank } from '/fieldkit/audio/samples.js';
import { MusicTrack } from '/fieldkit/audio/music.js';

const JUMP = [660, 330, 500];
const JUMP_RATE = [1.15, 0.86, 1.0];   // each man's jump at his own pitch: Kanel high, Ingefära low
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const MUSIC_LEVEL = 0.42;              // the music under the effects
const MUSIC = ['music_lobby', 'music_play', 'music_finale'];

export class GingerAudio extends AudioCore {
  constructor() {
    super({ maxVoices: { placed: 8, flat: 24 } });
    this.pickRun = 0; this.pickAt = 0;
    this.musicOn = true; this.scene = null; this.duckUntil = 0;
    // the files start downloading at once; they decode once there is an AudioContext
    this.bank = new SampleBank();
    this.useSamples(this.bank);
    this.tracks = {};
    this.loaded = fetch('/sounds/sounds.json').then((r) => (r.ok ? r.json() : null)).then((m) => {
      if (!m) return;
      this.bank.load(m, '/sounds/');
      for (const id of MUSIC) if (m[id]) { const t = new MusicTrack(); t.load(m[id], '/sounds/', m.formats || ['ogg']); this.tracks[id] = t; }
      if (this.ctx) this.attachMusic();
    }).catch(() => {});
  }
  ready() { this.attachMusic(); }
  attachMusic() {
    if (!this.ctx || this.offline) return;
    for (const t of Object.values(this.tracks)) t.attach(this.ctx, this.mix || this.master);
    this.playScene();
  }
  flat(gain) { return this._chain(null, gain); }
  // a generated effect if it's there (true), else the caller makes its own
  file(c, id, opts) { return this._sample(c.out, c.when, id, opts); }

  // ---------- the music ----------
  // which piece plays: 'lobby', 'play', 'finale' (or null: none); the others fade out
  music(on) { this.musicOn = on; this.playScene(); }
  setScene(scene) { if (scene === this.scene) return; this.scene = scene; this.playScene(); }
  playScene() {
    const want = this.musicOn && this.scene ? `music_${this.scene}` : null, duck = performance.now() < this.duckUntil ? 0.25 : 1;
    for (const [id, t] of Object.entries(this.tracks)) t.level(id === want ? MUSIC_LEVEL * duck : 0, id === want ? 1.2 : 0.8);
  }
  // the level is cleared: the fanfare, with the music stepping back for it
  clear() {
    const c = this.flat(0.7); if (!c) return;
    if (this.file(c, 'fanfare', { rate: 1 })) { this.duckUntil = performance.now() + 5500; this.playScene(); setTimeout(() => this.playScene(), 5600); return; }
    const notes = [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.4], [784, 0.56], [1047, 0.68]];
    for (const [f, t] of notes) { this._tone(c.out, c.when + t, 0.35, f, f, 0.3, 'triangle'); this._tone(c.out, c.when + t, 0.3, f / 2, f / 2, 0.12, 'sine'); }
  }

  // ---------- the effects ----------
  jump(char) {
    const c = this.flat(0.55); if (!c) return;
    if (this.file(c, 'jump', { rate: JUMP_RATE[char] ?? 1 })) return;
    const f = JUMP[char] || 500;
    this._tone(c.out, c.when, 0.18, f, f * 1.9, 0.35, 'triangle');
  }
  land() {
    const c = this.flat(0.5); if (!c) return;
    if (this.file(c, 'land')) return;
    this._noise(c.out, c.when, 0.09, { type: 'lowpass', freq: 600, sweepTo: 200, gain: 0.5 });
  }
  boing() {   // the marshmallow, a bouncy bauble
    const c = this.flat(0.7); if (!c) return;
    if (this.file(c, 'boing')) return;
    this._tone(c.out, c.when, 0.45, 160, 520, 0.4, 'sine');
    this._tone(c.out, c.when + 0.05, 0.35, 240, 700, 0.18, 'triangle');
  }
  pick() {    // a sprinkle: each one in a quick row a step higher up the scale
    const now = performance.now();
    this.pickRun = now - this.pickAt < 700 ? Math.min(this.pickRun + 1, SCALE.length - 1) : 0; this.pickAt = now;
    const c = this.flat(0.55); if (!c) return;
    if (this.file(c, 'pick', { rate: Math.pow(2, SCALE[Math.min(this.pickRun, 7)] / 12) })) return;
    const f = 880 * Math.pow(2, SCALE[this.pickRun] / 12);
    this._tone(c.out, c.when, 0.16, f, f, 0.3, 'triangle'); this._tone(c.out, c.when + 0.03, 0.22, f * 2, f * 2, 0.1, 'sine');
  }
  friendPick() {
    const c = this.flat(0.2); if (!c) return;
    if (this.file(c, 'pick', { rate: 1.5 })) return;
    this._tone(c.out, c.when, 0.12, 1320, 1320, 0.2, 'sine');
  }
  pop() {     // into a soap bubble
    const c = this.flat(0.6); if (!c) return;
    if (this.file(c, 'pop')) return;
    this._tone(c.out, c.when, 0.12, 900, 300, 0.4, 'sine');
    this._noise(c.out, c.when, 0.08, { type: 'highpass', freq: 3000, gain: 0.3 });
  }
  float() {   // out of the bubble again
    const c = this.flat(0.5); if (!c) return;
    if (this.file(c, 'float')) return;
    [523, 659, 784].forEach((f, i) => this._tone(c.out, c.when + i * 0.06, 0.2, f, f * 1.02, 0.25, 'sine'));
  }
  climb() {
    const c = this.flat(0.4); if (!c) return;
    if (this.file(c, 'climb')) return;
    this._tone(c.out, c.when, 0.1, 400, 500, 0.25, 'square');
  }
  press() {   // a button goes down, the ladder unrolls; a gumdrop picked up
    const c = this.flat(0.6); if (!c) return;
    if (this.file(c, 'press')) return;
    this._tone(c.out, c.when, 0.08, 300, 200, 0.4, 'square');
    for (let i = 0; i < 6; i++) this._tone(c.out, c.when + 0.15 + i * 0.07, 0.08, 400 + i * 80, 420 + i * 80, 0.2, 'triangle');
  }
  carry() {   // a gumdrop onto the head
    const c = this.flat(0.6); if (!c) return;
    if (this.file(c, 'carry')) return;
    this._tone(c.out, c.when, 0.12, 500, 900, 0.3, 'sine');
  }
  lit() {     // a bauble, a candle, a window lights
    const c = this.flat(0.55); if (!c) return;
    if (this.file(c, 'lit')) return;
    [1047, 1319, 1568, 2093].forEach((f, i) => this._tone(c.out, c.when + i * 0.07, 0.5, f, f, 0.18, 'sine'));
  }
  star() {    // the star, the window opening, the house lighting up
    const c = this.flat(0.7); if (!c) return;
    if (this.file(c, 'star')) return;
    [523, 659, 784, 1047, 1319].forEach((f, i) => this._tone(c.out, c.when + i * 0.11, 0.9, f, f, 0.25, 'triangle'));
    this._noise(c.out, c.when + 0.4, 1.6, { type: 'bandpass', freq: 6000, q: 2, gain: 0.08, attack: 0.4, decay: 1.6 });
  }
  count(n) {  // 3, 2, 1 ... go (made here: short and exact)
    const c = this.flat(0.4); if (!c) return;
    const f = n > 0 ? 660 : 1320;
    this._tone(c.out, c.when, n > 0 ? 0.15 : 0.4, f, f, 0.35, 'sine');
  }
  whee() {    // thrown by the ladle
    const c = this.flat(0.65); if (!c) return;
    if (this.file(c, 'whee')) return;
    this._tone(c.out, c.when, 0.7, 300, 1400, 0.35, 'triangle');
    this._tone(c.out, c.when + 0.05, 0.6, 450, 1800, 0.15, 'sine');
  }
  purr() {    // the cat, bounced on in its sleep
    const c = this.flat(0.55); if (!c) return;
    if (this.file(c, 'purr')) return;
    for (let i = 0; i < 6; i++) this._noise(c.out, c.when + i * 0.09, 0.08, { type: 'lowpass', freq: 220, gain: 0.6, buffer: this.brown });
  }
  oink() {    // the pig is found: happy snorts, and a sparkle
    const c = this.flat(0.7); if (!c) return;
    if (this.file(c, 'oink')) { const s = this.flat(0.35); if (s) this._sample(s.out, s.when + 0.6, 'lit', { rate: 1.3 }); return; }
    for (const w of [0, 0.22]) {
      this._tone(c.out, c.when + w, 0.16, 260, 190, 0.35, 'sawtooth');
      this._noise(c.out, c.when + w, 0.14, { type: 'bandpass', freq: 700, q: 3, gain: 0.35 });
    }
    [784, 988, 1175, 1568].forEach((f, i) => this._tone(c.out, c.when + 0.5 + i * 0.08, 0.3, f, f, 0.2, 'triangle'));
  }
  tap() {
    const c = this.flat(0.45); if (!c) return;
    if (this.file(c, 'tap')) return;
    this._tone(c.out, c.when, 0.06, 900, 1100, 0.2, 'sine');
  }
  joined() {  // a friend came in
    const c = this.flat(0.45); if (!c) return;
    if (this.file(c, 'joined')) return;
    this._tone(c.out, c.when, 0.18, 660, 660, 0.2, 'sine'); this._tone(c.out, c.when + 0.12, 0.25, 990, 990, 0.2, 'sine');
  }
}
