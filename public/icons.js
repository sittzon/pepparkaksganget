// Small drawings for the buttons, so nobody has to read: the wardrobe's things, its tabs, the jump and arrow
// buttons, a die, a tick, play again. Inline SVG, ink outlines like the sketches.
const I = '#3B2314';
const svg = (body, vb = '0 0 48 48') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
const star = (cx, cy, r, fill) => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`); }
  return `<polygon points="${p.join(' ')}" fill="${fill}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>`;
};
const heart = (cx, cy, s, fill) => `<path d="M${cx} ${cy + s * 0.9} C${cx - s * 1.6} ${cy - s * 0.2} ${cx - s * 0.8} ${cy - s * 1.3} ${cx} ${cy - s * 0.45} C${cx + s * 0.8} ${cy - s * 1.3} ${cx + s * 1.6} ${cy - s * 0.2} ${cx} ${cy + s * 0.9}Z" fill="${fill}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>`;
const none = svg(`<circle cx="24" cy="24" r="15" fill="none" stroke="${I}" stroke-width="3.5"/><line x1="13" y1="35" x2="35" y2="13" stroke="${I}" stroke-width="3.5" stroke-linecap="round"/>`);

export const HAT_ICONS = [
  none,
  svg(`<path d="M10 34 Q16 10 34 8 Q30 20 38 34Z" fill="#C8323C" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/><rect x="7" y="32" width="34" height="8" rx="4" fill="#fff" stroke="${I}" stroke-width="2.5"/><circle cx="35" cy="9" r="5" fill="#fff" stroke="${I}" stroke-width="2.5"/>`),
  svg(`<path d="M10 34 Q10 14 24 14 Q38 14 38 34Z" fill="#2F9E6A" stroke="${I}" stroke-width="2.5"/><rect x="8" y="31" width="32" height="7" rx="3.5" fill="#E25C9A" stroke="${I}" stroke-width="2.5"/><circle cx="24" cy="11" r="6" fill="#E25C9A" stroke="${I}" stroke-width="2.5"/>`),
  svg(`<path d="M9 36 L9 18 L16 26 L24 12 L32 26 L39 18 L39 36Z" fill="#E25C9A" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="16" cy="31" r="2" fill="#fff"/><circle cx="24" cy="31" r="2" fill="#fff"/><circle cx="32" cy="31" r="2" fill="#fff"/>`),
  svg(`<rect x="13" y="22" width="22" height="16" rx="2" fill="#fff" stroke="${I}" stroke-width="2.5"/><circle cx="16" cy="18" r="7" fill="#fff" stroke="${I}" stroke-width="2.5"/><circle cx="32" cy="18" r="7" fill="#fff" stroke="${I}" stroke-width="2.5"/><circle cx="24" cy="14" r="8" fill="#fff" stroke="${I}" stroke-width="2.5"/>`),
  svg(`<rect x="15" y="9" width="18" height="24" rx="2" fill="#3E1F0E" stroke="${I}" stroke-width="2.5"/><rect x="15" y="26" width="18" height="5" fill="#E25C9A"/><rect x="7" y="33" width="34" height="6" rx="3" fill="#3E1F0E" stroke="${I}" stroke-width="2.5"/>`),
  svg(`<path d="M18 40 L15 22 L9 14 M15 22 L20 12 M30 40 L33 22 L39 14 M33 22 L28 12" fill="none" stroke="#8A4B1F" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
];
export const EYE_ICONS = [
  none,
  svg(`<circle cx="15" cy="24" r="9" fill="#FFF4E2" stroke="${I}" stroke-width="2.5"/><circle cx="33" cy="24" r="9" fill="#FFF4E2" stroke="${I}" stroke-width="2.5"/><circle cx="15" cy="24" r="5.5" fill="#fff"/><circle cx="33" cy="24" r="5.5" fill="#fff"/><line x1="22" y1="23" x2="26" y2="23" stroke="${I}" stroke-width="2.5"/>`),
  svg(`${star(14, 25, 11, '#E25C9A')}${star(34, 25, 11, '#E25C9A')}`),
  svg(`<ellipse cx="14" cy="24" rx="10" ry="7.5" fill="#24160E" stroke="${I}" stroke-width="2"/><ellipse cx="34" cy="24" rx="10" ry="7.5" fill="#24160E" stroke="${I}" stroke-width="2"/><path d="M23 22 Q24 20 25 22" stroke="${I}" stroke-width="2.5" fill="none"/><ellipse cx="11" cy="21" rx="3" ry="1.6" fill="#fff" opacity=".6"/>`),
  svg(`${heart(14, 24, 8, '#C8323C')}${heart(34, 24, 8, '#C8323C')}`),
];
export const FACE_ICONS = [
  none,
  svg(`<path d="M24 22 Q16 18 8 26 Q14 30 24 25 Q34 30 40 26 Q32 18 24 22Z" fill="#5A2410" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>`),
  svg(`<circle cx="14" cy="22" r="7" fill="#fff" stroke="${I}" stroke-width="2"/><circle cx="34" cy="22" r="7" fill="#fff" stroke="${I}" stroke-width="2"/><circle cx="18" cy="31" r="8" fill="#fff" stroke="${I}" stroke-width="2"/><circle cx="30" cy="31" r="8" fill="#fff" stroke="${I}" stroke-width="2"/><circle cx="24" cy="37" r="7" fill="#fff" stroke="${I}" stroke-width="2"/><circle cx="24" cy="25" r="7" fill="#fff"/>`),
  svg(`<circle cx="24" cy="24" r="11" fill="#C8323C" stroke="${I}" stroke-width="2.5"/><ellipse cx="20" cy="20" rx="3.5" ry="2.5" fill="#fff" opacity=".7"/>`),
];
export const TAB_ICONS = [HAT_ICONS[1], EYE_ICONS[1], FACE_ICONS[1]];

export const DIE = svg(`<rect x="8" y="8" width="32" height="32" rx="7" fill="#fff" stroke="${I}" stroke-width="3"/><circle cx="17" cy="17" r="3.2" fill="${I}"/><circle cx="31" cy="17" r="3.2" fill="${I}"/><circle cx="24" cy="24" r="3.2" fill="${I}"/><circle cx="17" cy="31" r="3.2" fill="${I}"/><circle cx="31" cy="31" r="3.2" fill="${I}"/>`);
export const TICK = svg(`<path d="M11 25 L20 34 L37 14" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`);
export const LEFT = svg(`<path d="M30 10 L14 24 L30 38" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
export const RIGHT = svg(`<path d="M18 10 L34 24 L18 38" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
export const JUMP = svg(`<path d="M24 8 L10 24 L19 24 L19 40 L29 40 L29 24 L38 24Z" fill="currentColor" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/>`);
export const AGAIN = svg(`<path d="M37 24 A13 13 0 1 1 31 13" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/><path d="M27 5 L35 13 L26 18" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`);
export const BACK = svg(`<path d="M28 12 L16 24 L28 36" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
export const JAR = svg(`<rect x="10" y="12" width="28" height="30" rx="7" fill="#DCEFF2" stroke="${I}" stroke-width="2.5"/><rect x="8" y="6" width="32" height="8" rx="4" fill="#C8323C" stroke="${I}" stroke-width="2.5"/><rect x="15" y="22" width="9" height="3.5" rx="1.7" fill="#E85D2A" transform="rotate(30 19 24)"/><rect x="24" y="28" width="9" height="3.5" rx="1.7" fill="#2456A6" transform="rotate(-25 28 30)"/><rect x="17" y="33" width="9" height="3.5" rx="1.7" fill="#F2C230"/><rect x="26" y="19" width="9" height="3.5" rx="1.7" fill="#2F9E6A" transform="rotate(60 30 21)"/>`);
export const BIG_STAR = svg(star(24, 25, 20, '#F2C230'));
// a tie badge: the colour and its pattern
export function tieBadge(char) {
  const c = ['#E85D2A', '#2456A6', '#F2C230'][char];
  const pat = char === 0 ? '<circle cx="18" cy="20" r="3" fill="#fff"/><circle cx="30" cy="20" r="3" fill="#fff"/><circle cx="24" cy="30" r="3" fill="#fff"/>'
    : char === 1 ? '<path d="M12 30 L30 12 M18 36 L36 18" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    : star(24, 25, 9, '#7A3E10');
  return svg(`<circle cx="24" cy="24" r="19" fill="${c}" stroke="${I}" stroke-width="3"/>${pat}`);
}

// the level map's stops: a picture for each level
export const LEVEL_ICONS = [
  svg(`<rect x="7" y="9" width="34" height="32" rx="6" fill="#6E6A6A" stroke="${I}" stroke-width="2.5"/><rect x="12" y="19" width="24" height="16" rx="3" fill="#F6A04A" stroke="${I}" stroke-width="2"/><circle cx="14" cy="14" r="2.2" fill="${I}"/><circle cx="21" cy="14" r="2.2" fill="${I}"/><circle cx="28" cy="14" r="2.2" fill="${I}"/>`),
  svg(`<rect x="15" y="10" width="18" height="24" rx="5" fill="#E8A0B4" stroke="${I}" stroke-width="2.5"/><rect x="13" y="7" width="22" height="6" rx="3" fill="#C8323C" stroke="${I}" stroke-width="2.5"/><rect x="5" y="34" width="38" height="6" rx="2" fill="#D99A5B" stroke="${I}" stroke-width="2.5"/><path d="M12 40 L16 46 M36 40 L32 46" stroke="${I}" stroke-width="2.5"/>`),
  svg(`<rect x="4" y="32" width="40" height="10" rx="3" fill="#B8323C" stroke="${I}" stroke-width="2.5"/><path d="M9 32 Q12 22 22 22 Q32 22 35 32Z" fill="#fff" stroke="${I}" stroke-width="2.5"/><path d="M30 24 L42 10" stroke="#9AA3A8" stroke-width="4" stroke-linecap="round"/><rect x="21" y="8" width="5" height="12" rx="1" fill="#FFFDF4" stroke="${I}" stroke-width="2"/><path d="M23.5 3 Q26 6 23.5 8 Q21 6 23.5 3Z" fill="#FFC24A"/>`),
  svg(`<path d="M6 40 L24 12 L42 40Z" fill="#8A5236" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/>${[[10, 36], [15, 29], [20, 22], [24, 14], [28, 22], [33, 29], [38, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y - 4}" r="3.2" fill="#FFD27A" stroke="${I}" stroke-width="1.5"/>`).join('')}`),
  svg(`<path d="M24 6 L39 38 L9 38Z" fill="#2F7D4F" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/><rect x="20" y="38" width="8" height="6" fill="#6B3E2A" stroke="${I}" stroke-width="2"/>${star(24, 8, 6, '#F2C230')}<circle cx="18" cy="28" r="2.5" fill="#E25C9A"/><circle cx="29" cy="31" r="2.5" fill="#E85D2A"/><circle cx="25" cy="21" r="2.5" fill="#2456A6"/>`),
  svg(`<rect x="10" y="22" width="28" height="20" fill="#B8692D" stroke="${I}" stroke-width="2.5"/><path d="M6 24 L24 8 L42 24" fill="#9A5622" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 23 Q11 26 14 23 Q17 26 20 23 Q23 26 26 23 Q29 26 32 23 Q35 26 38 23" stroke="#fff" stroke-width="2.5" fill="none"/><rect x="20" y="30" width="8" height="12" rx="4" fill="#5A2410" stroke="${I}" stroke-width="2"/><rect x="12" y="27" width="6" height="6" fill="#FFD27A" stroke="#fff" stroke-width="1.5"/><rect x="30" y="27" width="6" height="6" fill="#FFD27A" stroke="#fff" stroke-width="1.5"/>`),
];
export const SMALL_STAR = svg(star(24, 25, 20, '#F2C230'));

// ---------- hint pictures: what to do at the arrow, drawn with little gingerbread men ----------
const CK = '#D08A4A';
// a gingerbread man standing at (x, y = his feet), s = his height; hi: in the player's tie colour
function fig(x, y, s = 16, c = CK) {
  const k = s / 16;
  return `<g stroke="${I}" stroke-width="${1.6}" stroke-linejoin="round" fill="${c}">`
    + `<path d="M${x - 5 * k} ${y - 9 * k} L${x - 8 * k} ${y - 6 * k} M${x + 5 * k} ${y - 9 * k} L${x + 8 * k} ${y - 6 * k}" stroke-width="${3.2 * k}" stroke-linecap="round" fill="none" stroke="${c}"/>`
    + `<rect x="${x - 4.5 * k}" y="${y - 11 * k}" width="${9 * k}" height="${8 * k}" rx="${3 * k}"/>`
    + `<path d="M${x - 2.5 * k} ${y - 3.5 * k} L${x - 3 * k} ${y} M${x + 2.5 * k} ${y - 3.5 * k} L${x + 3 * k} ${y}" stroke-width="${3.4 * k}" stroke-linecap="round" fill="none" stroke="${c}"/>`
    + `<circle cx="${x}" cy="${y - 13.5 * k}" r="${4 * k}"/></g>`;
}
const up = (x, y, l = 9) => `<path d="M${x} ${y} L${x} ${y - l} M${x - 4} ${y - l + 4} L${x} ${y - l} L${x + 4} ${y - l + 4}" stroke="#2F9E6A" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const down = (x, y, l = 8) => `<path d="M${x} ${y} L${x} ${y + l} M${x - 4} ${y + l - 4} L${x} ${y + l} L${x + 4} ${y + l - 4}" stroke="#2F9E6A" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const right = (x, y, l = 10) => `<path d="M${x} ${y} L${x + l} ${y} M${x + l - 4} ${y - 4} L${x + l} ${y} L${x + l - 4} ${y + 4}" stroke="#2F9E6A" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const HINT_ICONS = {
  // jump on the marshmallow
  bounce: (c) => svg(`<rect x="10" y="36" width="28" height="8" rx="4" fill="#FFB3C7" stroke="${I}" stroke-width="2"/>${fig(24, 30, 15, c)}${up(38, 30, 14)}`),
  // one on a friend's head: a tower
  tower: (c) => svg(`${fig(20, 46, 15)}${fig(20, 29, 15, c)}${up(36, 26, 14)}`),
  // step on the button
  press: (c, b = '#E25C9A') => svg(`<ellipse cx="24" cy="42" rx="13" ry="4" fill="${b}" stroke="${I}" stroke-width="2"/>${fig(24, 38, 16, c)}${down(39, 14)}`),
  // climb the ladder
  climb: (c) => svg(`<path d="M15 46 L15 4 M31 46 L31 4 M15 12 L31 12 M15 22 L31 22 M15 32 L31 32 M15 42 L31 42" stroke="#C99A3C" stroke-width="3" fill="none"/>${fig(23, 34, 14, c)}${up(40, 30, 14)}`),
  // push the sugar cube
  push: (c) => svg(`<rect x="24" y="24" width="18" height="18" rx="3" fill="#fff" stroke="${I}" stroke-width="2"/>${fig(14, 42, 16, c)}${right(26, 14, 12)}`),
  // stand here (in the ladle, on the scale, on a switch)
  stand: (c) => svg(`<ellipse cx="24" cy="43" rx="13" ry="3.5" fill="#FFD27A" stroke="${I}" stroke-width="2"/>${fig(24, 40, 16, c)}${down(40, 6, 10)}`),
  // jump down on the ladle's handle: the friend in the bowl flies up
  stomp: (c) => svg(`<path d="M4 38 L44 26" stroke="#9AA3A8" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="36" r="3" fill="#CFE6F0" stroke="${I}" stroke-width="1.5"/>${fig(38, 22, 13, c)}${down(38, 2, 6)}${fig(9, 22, 13)}${up(17, 20, 12)}`),
  // two on the left pan lift the one on the right
  lift: (c) => svg(`<path d="M6 38 L20 38 M28 22 L42 22 M13 38 L35 22" stroke="#9C9690" stroke-width="3" stroke-linecap="round"/>${fig(10, 37, 12, c)}${fig(17, 37, 12)}${fig(36, 21, 12)}${up(45, 20, 10)}`),
  // hold the switch so the friends can cross
  hold: (c) => svg(`<ellipse cx="12" cy="43" rx="9" ry="3.5" fill="#FFD27A" stroke="${I}" stroke-width="2"/>${fig(12, 40, 15, c)}<path d="M22 38 L46 38" stroke="#FFD27A" stroke-width="4" stroke-dasharray="3 3"/>${fig(37, 36, 12)}${right(26, 18, 12)}`),
  // touch it to light it
  touch: (c) => svg(`<circle cx="31" cy="15" r="8" fill="#FFD27A" stroke="${I}" stroke-width="2"/><path d="M31 3 L31 0 M41 6 L44 3 M43 15 L47 15" stroke="#F2C230" stroke-width="2.5" stroke-linecap="round"/>${fig(17, 44, 17, c)}<path d="M21 31 L27 21" stroke="${CK}" stroke-width="3.4" stroke-linecap="round"/>`),
  // carry it on your head
  carry: (c, g = '#E85D2A') => svg(`<path d="M15 20 Q15 9 24 9 Q33 9 33 20Z" fill="${g}" stroke="${I}" stroke-width="2"/>${fig(24, 44, 20, c)}${right(34, 32, 10)}`),
  // two carry the candy cane together
  together: (c) => svg(`<path d="M6 26 L42 26" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M6 26 L42 26" stroke="#C8323C" stroke-width="5" stroke-dasharray="3 4" stroke-linecap="round"/>${fig(9, 44, 15, c)}${fig(39, 44, 15)}${right(18, 12, 12)}`),
  // walk across
  go: (c) => svg(`${fig(14, 42, 17, c)}${right(24, 26, 16)}`),
  // the goal: everyone there
  home: (c) => svg(`<path d="M24 4 L27 13 L36 13 L29 19 L32 28 L24 22 L16 28 L19 19 L12 13 L21 13Z" fill="#F2C230" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>${fig(12, 46, 13, c)}${fig(24, 46, 13)}${fig(36, 46, 13)}`),
};

// ---------- the Christmas table's own pictures: the real props, so the step explains itself ----------
const ladle = `<rect x="22" y="31" width="8" height="13" rx="1.5" fill="#CFE6F0" stroke="${I}" stroke-width="1.8"/><path d="M14 35 L45 24" stroke="#9AA3A8" stroke-width="3.6" stroke-linecap="round"/><path d="M3 33 Q9 43 16 34Z" fill="#B9C2C8" stroke="${I}" stroke-width="1.8" stroke-linejoin="round"/>`;
const stand = (x, y, w = 14) => `<path d="M${x} ${y} L${x} ${y + 10}" stroke="#C9C2B6" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="2.5" fill="#E8EEF2" stroke="${I}" stroke-width="1.8"/>`;
const arc = (d) => `<path d="${d}" stroke="#2F9E6A" stroke-width="2.6" stroke-dasharray="3 3" fill="none" stroke-linecap="round"/>`;
const tip = (x, y, a) => `<path d="M${x} ${y} l${Math.cos(a + 2.5) * 6} ${Math.sin(a + 2.5) * 6} M${x} ${y} l${Math.cos(a - 2.5) * 6} ${Math.sin(a - 2.5) * 6}" stroke="#2F9E6A" stroke-width="2.6" stroke-linecap="round"/>`;
Object.assign(HINT_ICONS, {
  // stand in the ladle's bowl: you fly up onto the cake stand
  ladleBowl: (c) => svg(`${stand(12, 7, 16)}${ladle}${fig(9, 34, 12, c)}${arc('M9 18 Q4 12 9 9')}${tip(9, 9, -1.2)}`),
  // alone: jump in the ladle's bowl, the goat hops on the handle, and up you go
  ladleJump: (c) => svg(`${stand(12, 7, 16)}${ladle}${fig(9, 28, 12, c)}${up(9, 14, 8)}<path d="M36 22 L41 13 L46 22 Z" fill="#D08A4A" stroke="${I}" stroke-width="1.5"/><path d="M38 14 L36 9 M44 14 L46 9" stroke="#B8692D" stroke-width="2" stroke-linecap="round"/>`),
  // jump on the ladle's handle: your friend in the bowl flies up
  ladleHandle: (c) => svg(`${ladle}${fig(9, 34, 12)}${up(16, 19, 12)}${fig(40, 14, 12, c)}${down(32, 4, 10)}`),
  // the button up on the cake stand
  cakeButton: (c) => svg(`${stand(24, 38, 34)}<ellipse cx="24" cy="36" rx="9" ry="3" fill="#E25C9A" stroke="${I}" stroke-width="1.8"/>${fig(24, 34, 18, c)}${down(41, 12, 10)}`),
  // across the candy cane, over the gap between the tables
  cane: (c) => svg(`<rect x="0" y="36" width="8" height="12" fill="#B8323C"/><rect x="40" y="36" width="8" height="12" fill="#B8323C"/><path d="M4 36 L44 36" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M4 36 L44 36" stroke="#C8323C" stroke-width="5" stroke-dasharray="3 4"/>${fig(14, 33, 17, c)}${right(27, 20, 14)}`),
  // two on the scale's left pan lift the one on the right
  scaleLeft: (c) => svg(`<path d="M8 40 L40 22" stroke="#9C9690" stroke-width="2.6" stroke-linecap="round"/><path d="M2 40 L16 40 M34 22 L46 22" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M2 40 L16 40 M34 22 L46 22" stroke="${I}" stroke-width="1.2"/>${fig(6, 39, 12, c)}${fig(13, 39, 12)}${fig(40, 21, 12)}${up(46, 16, 10)}`),
  // ride the right pan up to the tins
  scaleRight: (c) => svg(`<rect x="32" y="4" width="14" height="10" rx="2" fill="#C8323C" stroke="${I}" stroke-width="1.6"/><rect x="32" y="14" width="14" height="10" rx="2" fill="#2456A6" stroke="${I}" stroke-width="1.6"/><path d="M6 42 L30 30" stroke="#9C9690" stroke-width="2.6" stroke-linecap="round"/><path d="M2 42 L12 42 M22 30 L34 30" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${fig(28, 29, 13, c)}${arc('M30 15 Q30 6 34 4')}${tip(34, 4, -0.3)}`),
  // climb the licorice ladder to the tins
  licorice: (c) => svg(`<path d="M15 46 L15 4 M31 46 L31 4" stroke="#2A1A14" stroke-width="3.2"/><path d="M15 12 L31 12 M15 22 L31 22 M15 32 L31 32 M15 42 L31 42" stroke="#C8323C" stroke-width="3"/>${fig(23, 34, 14, c)}${up(40, 30, 14)}`),
  // the cookie jar on the tins
  jar: (c) => svg(`<rect x="12" y="10" width="24" height="24" rx="6" fill="#DCEFF2" stroke="${I}" stroke-width="2"/><rect x="10" y="5" width="28" height="7" rx="3" fill="#C8323C" stroke="${I}" stroke-width="2"/><circle cx="20" cy="24" r="5" fill="#C97B3C"/><circle cx="29" cy="20" r="4" fill="#E6A866"/>${fig(10, 47, 11, c)}${fig(24, 47, 11)}${fig(38, 47, 11)}`),
});

// the waiting lobby's start button: alone, or all together
export const PLAY_ALONE = svg(`${fig(17, 42, 24, '#FFF4E2')}<path d="M28 14 L44 24 L28 34Z" fill="#FFF4E2" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/>`);
export const PLAY_ALL = svg(`${fig(9, 42, 16, '#FFF4E2')}${fig(19, 42, 16, '#FFF4E2')}${fig(29, 42, 16, '#FFF4E2')}<path d="M32 8 L46 17 L32 26Z" fill="#FFF4E2" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/>`);
export const PLAYING = svg(`<path d="M14 8 L38 24 L14 40Z" fill="currentColor" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/>`);

// the music button
export const NOTE_ON = svg(`<path d="M18 34 L18 10 L38 6 L38 30" fill="none" stroke="${I}" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="14" cy="35" rx="6" ry="4.5" fill="${I}"/><ellipse cx="34" cy="31" rx="6" ry="4.5" fill="${I}"/>`);
export const NOTE_OFF = svg(`<path d="M18 34 L18 10 L38 6 L38 30" fill="none" stroke="#9C8A78" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="14" cy="35" rx="6" ry="4.5" fill="#9C8A78"/><ellipse cx="34" cy="31" rx="6" ry="4.5" fill="#9C8A78"/><line x1="8" y1="42" x2="42" y2="6" stroke="#C8323C" stroke-width="4" stroke-linecap="round"/>`);

// ---------- the menu and the groups ----------
// the group code's pictures, in the order of CODE_PICTURES (shared/protocol.js): big, plain and told apart by shape
// and colour, so a child can say them ("stjärna, gran, vante") and another can tap them in
export const CODE_ICONS = [
  svg(star(24, 25, 19, '#F2C230')),
  svg(`<path d="M24 40 C10 30 6 22 8 15 C10 8 19 7 24 14 C29 7 38 8 40 15 C42 22 38 30 24 40Z" fill="#D9304A" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/>`),
  svg(`<path d="M24 5 L36 20 L30 20 L39 31 L28 31 L28 40 L20 40 L20 31 L9 31 L18 20 L12 20Z" fill="#2F9E6A" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/>`),
  svg(`<path d="M30 7 A17 17 0 1 0 41 33 A14 14 0 1 1 30 7Z" fill="#F7E7A6" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/>`),
  svg(`<path d="M24 7 C15 7 12 15 12 23 L10 33 L38 33 L36 23 C36 15 33 7 24 7Z" fill="#E8A93A" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="37" r="4" fill="#E8A93A" stroke="${I}" stroke-width="2.5"/>`),
  svg(`<path d="M18 42 L18 15 A7.5 7.5 0 0 1 33 15 L33 19" fill="none" stroke="${I}" stroke-width="9" stroke-linecap="round"/><path d="M18 42 L18 15 A7.5 7.5 0 0 1 33 15 L33 19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M18 40 L18 34 M18 27 L18 21 M21 10 L25 8 M30 11 L32 14" stroke="#D9304A" stroke-width="5"/>`),
  svg(`<g stroke="#5AA6D6" stroke-width="4" stroke-linecap="round"><path d="M24 6 L24 42 M8.4 15 L39.6 33 M8.4 33 L39.6 15"/><path d="M19 9 L24 13 L29 9 M19 39 L24 35 L29 39 M8 21 L13 18 L9 13 M40 27 L35 30 L39 35 M8 27 L13 30 L9 35 M40 21 L35 18 L39 13" fill="none" stroke-width="3"/></g>`),
  svg(`<path d="M14 42 L14 20 C14 10 20 7 26 8 C33 9 35 14 34 20 L34 42Z" fill="#8E4BB8" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 22 C9 20 7 26 10 30 L14 31" fill="#8E4BB8" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/><rect x="12" y="36" width="24" height="7" rx="2" fill="#FFF4E2" stroke="${I}" stroke-width="2.5"/>`),
];
export const MENU_SOLO = svg(`${fig(20, 44, 30, CK)}<path d="M32 16 L46 25 L32 34Z" fill="#FFF4E2" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/>`);
export const MENU_NEW = svg(`${fig(10, 44, 18, CK)}${fig(24, 44, 18, CK)}${fig(38, 44, 18, CK)}<circle cx="38" cy="11" r="8" fill="#2F9E6A" stroke="${I}" stroke-width="2.5"/><path d="M38 7 L38 15 M34 11 L42 11" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
export const MENU_JOIN = svg(`<rect x="27" y="6" width="17" height="38" rx="3" fill="#B5643A" stroke="${I}" stroke-width="2.5"/><circle cx="31" cy="26" r="1.8" fill="${I}"/>${fig(14, 44, 24, CK)}<path d="M4 14 L18 14 M13 9 L18 14 L13 19" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
export const HOME = svg(`<path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 21 L13 39 L35 39 L35 21" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><rect x="20" y="28" width="8" height="11" fill="currentColor"/>`);
export const ERASE = svg(`<path d="M18 11 L42 11 L42 37 L18 37 L6 24Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M24 18 L34 30 M34 18 L24 30" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`);
