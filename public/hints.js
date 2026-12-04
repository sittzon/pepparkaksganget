// The hints: what this player should do next, from where he is and what is still left in the level. Each one is a
// place (an arrow in his tie colour bobs over it) and a picture (a bubble over the arrow, drawn with little
// gingerbread men: "jump on a friend here", "stand here so the others can cross", "carry it on your head").
// Where a step needs two, both sides get their own arrow: one to stand in the ladle's bowl, one to jump on its
// handle. No words: the youngest can't read them.
//
// hintsFor(game) -> [{ x, y, icon, arg, bx, by }]  (icon: a key of HINT_ICONS; arg: a colour the picture uses;
//                                                 bx, by: the bubble moved aside, where it would hide a shelf)
import { LEVELS, HOUSE, panTops } from '../shared/levels.js';
import { FLAG, CHARS, PHASE } from '../shared/protocol.js';

export function hintsFor(g) {
  const s = g.S, b = g.body, me = g.myPlayer();
  if (!s || s.phase !== PHASE.PLAY || !b || !me || me.char < 0 || g.bubble || me.atGoal) return [];
  const L = LEVELS[s.level], c = me.char, x = b.x, y = b.y;
  const friends = [...g.views.values()];
  const goal = (icon = 'home') => [{ x: L.goal.x, y: L.goal.y + (L.goal.kind === 'jar' ? 3.4 : 4.2), icon }];
  switch (L.theme) {
    case 'pantry': {
      if (y < 7) return [{ x: 6.2, y: 4.8, icon: 'bounce' }];
      if (!(s.flags & FLAG.LADDER)) {
        // the button's colour says whose it is; only he presses it, from up on the second shelf
        const anyone = s.owner < 0 || ![...s.players.values()].some((p) => p.char === s.owner);
        const mine = anyone || s.owner === c, col = s.owner >= 0 ? CHARS[s.owner].tie : '#E25C9A';
        if (y >= 11.1) return mine ? [{ x: L.button.x, y: L.button.y + 1.9, icon: 'press', arg: col }] : [];
        return [{ x: 14.7, y: 9.6, icon: 'tower', bx: -1.9, by: -1.6 }, ...(mine ? [{ x: L.button.x, y: L.button.y + 1.9, icon: 'press', arg: col }] : [])];
      }
      if (y < 11.1) return [{ x: L.ladder.x, y: 10.4, icon: 'climb' }];
      if (y < 14.5 && g.cubeX < L.cube.max - 0.3) return [{ x: g.cubeX, y: L.cube.y + L.cube.s + 1.4, icon: 'push' }];
      return goal();
    }
    case 'table': {
      const sw = s.sw || [], cat = L.catapult;
      if (!sw[0]) {
        if (y > 10.8) return [{ x: L.switches[0].x, y: L.switches[0].y + 1.9, icon: 'cakeButton' }];
        // two places to be: in the ladle's bowl, and jumping on its handle
        const alone = [...s.players.values()].filter((p) => p.char >= 0).length < 2;
        const inBowl = x > cat.bowl[0] && x < cat.bowl[1] && Math.abs(y - cat.bowl[2]) < 0.3;
        if (alone) return [{ x: (cat.bowl[0] + cat.bowl[1]) / 2, y: cat.bowl[2] + 2.2, icon: 'ladleJump' }];   // (jump in the bowl: the goat does the rest)
        return [{ x: (cat.bowl[0] + cat.bowl[1]) / 2, y: cat.bowl[2] + 2.2, icon: 'ladleBowl' }, ...(inBowl ? [] : [{ x: 14.4, y: cat.handle[2] + 2.0, icon: 'ladleHandle' }])];
      }
      if (x < 15.2) return [{ x: 18, y: 3.6, icon: 'cane' }];
      if (!sw[1]) {
        if (y > 8) return [{ x: L.switches[1].x, y: L.switches[1].y + 1.9, icon: 'press' }];
        // two on the left pan lift the one on the right (alone, the tomte and the goat are the two: just ride)
        const sc = L.scale, tops = panTops(sc, g.lift ?? s.lift), alone = [...s.players.values()].filter((p) => p.char >= 0).length < 2;
        const right = { x: (sc.right[0] + sc.right[1]) / 2, y: tops.right + 2.2, icon: 'scaleRight' };
        return alone ? [right] : [{ x: (sc.left[0] + sc.left[1]) / 2, y: tops.left + 2.2, icon: 'scaleLeft' }, right];
      }
      if (y < 8) return [{ x: L.switches[1].ladder.x, y: 6.4, icon: 'licorice' }];
      return goal('jar');
    }
    case 'window': {
      const sw = s.sw || [], held = (i) => !!sw[i], left = x < 12.2;
      const friendLeft = friends.some((f) => f.x < 12.2), friendRight = friends.some((f) => f.x > 17.8);
      const lit = L.switches.every((w, i) => !w.candle || sw[i]);
      if (left) {
        if (held(0) || held(1)) return [{ x: 15, y: 3.7, icon: 'go' }];
        // nobody holds the light walkway: stand on the switch for a friend (or wait for one on the far side)
        return [friendRight ? { x: 11.4, y: 3.7, icon: 'go' } : { x: L.switches[0].x, y: 3.9, icon: 'hold' }];
      }
      if (friendLeft && !held(0)) return [{ x: L.switches[1].x, y: 3.9, icon: 'hold' }];
      if (lit) return [{ x: L.goal.x, y: 5.4, icon: 'home' }];
      // the nearest dark candle; the top one from a friend's head
      let best = null, bd = Infinity;
      const top = L.switches.filter((w) => w.candle)[L.helpers.light], alone = [...s.players.values()].filter((p) => p.char >= 0).length < 2;
      L.switches.forEach((w, i) => { if (!w.candle || sw[i] || (alone && w === top)) return; const d = Math.hypot(w.x - x, w.y - y); if (d < bd) { bd = d; best = w; } });   // (alone, the tomte lights the top one)
      if (!best) return [];
      if (best === top) return [{ x: top.x - 1.15, y: 9.2, icon: 'tower' }];
      return [{ x: best.x, y: best.y + 1.1, icon: 'touch' }];
    }
    case 'tree': {
      const i = L.baubles.findIndex((k) => k.char === c);
      if (i >= 0 && !(s.flags & (FLAG.LIT0 << i))) return [{ x: L.baubles[i].x, y: L.baubles[i].y + 1.5, icon: 'touch' }];
      if (s.bridge < 1) return [];   // (waiting for the others' baubles)
      return goal();
    }
    case 'house': {
      const H = L.house, sw = s.sw || [];
      const gi = H.gums.findIndex((k) => k.tie === c), st = sw[HOUSE.GUM + gi];
      if (gi >= 0 && st !== HOUSE.PLACED) {
        const gm = H.gums[gi];
        return st === HOUSE.CARRIED ? [{ x: gm.spot[0], y: gm.spot[1] + 2.1, icon: 'stand' }] : [{ x: gm.home[0], y: gm.home[1] + 1.9, icon: 'carry', arg: CHARS[c].tie }];
      }
      const wi = H.windows.findIndex((w) => w.tie === c);
      if (wi >= 0 && !sw[HOUSE.WIN + wi]) return [{ x: H.windows[wi].x, y: H.windows[wi].y + 1.5, icon: 'touch' }];
      if (!sw[HOUSE.CANE_DONE]) { const cx = sw[HOUSE.CANE_X] / 8, end = cx + (x < cx ? -1 : 1) * H.cane.len / 2; return [{ x: end, y: 3.9, icon: 'together' }]; }
      return goal();
    }
    default: return goal();
  }
}
