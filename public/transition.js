// Between levels: a circle closes on this player's gingerbread man, a card shows where the gang goes next (its
// picture, its name, and dots for how far along the six they are), and the circle opens again on the new level.
// Also into the first level after the count, and into the finale.
//
//   close(x, y, card)  the circle shrinks onto (x, y) in the stage's CSS pixels, then the card shows
//   arrive(card)       the new level is here: the card for a moment (closing at once if it wasn't), then open
//   update(dt, at)     each frame; `at` () -> [x, y] where to centre the circle
//   covered            true while the screen is (being) covered: the game holds the controls still
//   onOpen             called when the circle starts opening (the game shows the whole level first)
const CLOSE = 0.75, HOLD = 1.3, OPEN = 0.85;
const ease = (k) => k * k * (3 - 2 * k);

export class Iris {
  constructor(root) {
    this.el = root; this.card = root.querySelector('.card');
    this.state = 'idle'; this.t = 0; this.r = 1; this.cx = 0.5; this.cy = 0.5; this.onOpen = null; this.cardKey = '';
    this.render();
  }
  get covered() { return this.state !== 'idle' && this.state !== 'opening'; }
  close(x, y, card) {
    if (this.state === 'closing' || this.state === 'closed') return;
    this.state = 'closing'; this.t = 0; this.setCard(card);
    if (x != null) { this.cx = x; this.cy = y; }
  }
  arrive(card) {
    if (card) this.setCard(card);
    if (this.state === 'idle' || this.state === 'opening') { this.state = 'closed'; this.r = 0; this.t = 0; }
    this.arrived = true;
  }
  setCard(card) {
    const key = card ? card.key : '';
    if (key === this.cardKey) return;
    this.cardKey = key;
    this.card.innerHTML = card ? card.html : '';
  }
  update(dt, at) {
    if (this.state === 'idle') return;
    this.t += dt;
    if (this.state === 'closing') {
      if (at) { const p = at(); if (p) { this.cx = p[0]; this.cy = p[1]; } }
      this.r = 1 - ease(Math.min(1, this.t / CLOSE));
      if (this.t >= CLOSE) { this.state = 'closed'; this.t = 0; this.r = 0; }
    } else if (this.state === 'closed') {
      if (this.arrived && this.t >= HOLD) { this.state = 'opening'; this.t = 0; this.arrived = false; this.onOpen?.(); }
    } else if (this.state === 'opening') {
      if (at) { const p = at(); if (p) { this.cx = p[0]; this.cy = p[1]; } }
      this.r = ease(Math.min(1, this.t / OPEN));
      if (this.t >= OPEN) { this.state = 'idle'; this.r = 1; this.setCard(null); }
    }
    this.render();
  }
  render() {
    const el = this.el, w = el.clientWidth || 1, h = el.clientHeight || 1;
    const far = Math.max(Math.hypot(this.cx, this.cy), Math.hypot(w - this.cx, this.cy), Math.hypot(this.cx, h - this.cy), Math.hypot(w - this.cx, h - this.cy));
    el.style.setProperty('--ix', `${Math.round(this.cx)}px`); el.style.setProperty('--iy', `${Math.round(this.cy)}px`);
    el.style.setProperty('--ir', `${Math.round(this.r * far)}px`);
    el.hidden = this.state === 'idle';
    el.classList.toggle('shut', this.state === 'closed');
  }
}
