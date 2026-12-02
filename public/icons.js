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
