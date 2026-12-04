// Pepparkaksgänget on fieldkit: the page. It lays the 16:9 game out for the device (phone upright, phone on its
// side, tablet, computer), reads the buttons (touch, keyboard, gamepad), runs the lobby and the wardrobe, joins the
// room (net.js) and draws every frame (game.js, render.js). Also the PWA: service worker, updates.
import { registerWorker, reloadForUpdate } from '/fieldkit/client/pwa.js';
import { InputDevices } from '/fieldkit/input/devices.js';
import { deviceClass, renderSize } from '/fieldkit/gfx/device.js';
import { Renderer, project } from './render.js';
import { Game, LOBBY_X } from './game.js';
import { Iris } from './transition.js';
import { RoomNet } from './net.js';
import { GingerAudio } from './audio.js';
import { HAT_ICONS, EYE_ICONS, FACE_ICONS, TAB_ICONS, DIE, TICK, LEFT, RIGHT, JUMP, AGAIN, BACK, JAR, BIG_STAR, LEVEL_ICONS, SMALL_STAR, HINT_ICONS, PLAY_ALONE, PLAY_ALL, PLAYING, NOTE_ON, NOTE_OFF, CODE_ICONS, MENU_SOLO, MENU_NEW, MENU_JOIN, HOME, ERASE, tieBadge } from './icons.js';
import { PHASE, CHARS, HATS, EYES, FACES, COUNT_SECONDS, CLEAR_SECONDS, TICK_RATE, stateMessage, grabMessage, pickMessage, outfitMessage, readyMessage, againMessage, progressMessage, chooseMessage, startMessage, canStart, GROUP, CODE_LENGTH, CODE_PICTURES, isCode } from '/shared/protocol.js';
import { LEVELS } from '/shared/levels.js';

const $ = (id) => document.getElementById(id);
const body = document.body;
const OUTFIT_KEY = 'pepparkaksganget.outfit', DONE_KEY = 'pepparkaksganget.done';
// the levels finished on this device (a bit each), for the level map
let done = 0;
try { done = Number(localStorage.getItem(DONE_KEY)) & 255; } catch { /* no storage */ }

// ---------- PWA ----------
registerWorker({ onUpdate: () => location.reload() });

// ---------- the pieces ----------
const canvas = $('c');
let renderer;
// An older or weaker device (an iPad Air 2: Safari 15, which has no container units either; two cores) starts with
// no multisampling, a smaller shadow map and fewer pixels, and every device steps its resolution down while frames
// run late (and back up once they keep time again)
const weak = !(window.CSS && CSS.supports && CSS.supports('width', '1cqw')) || (navigator.hardwareConcurrency || 4) <= 2;
const RES_TOP = 1, RES_FLOOR = 0.5;
let res = weak ? 0.7 : RES_TOP;
try { renderer = new Renderer(canvas, { antialias: !weak, shadowSize: weak ? 1024 : 2048 }); } catch (e) { showMsg('Den här webbläsaren kan inte visa spelet (WebGL2 saknas).'); throw e; }
const audio = new GingerAudio();
const touch = matchMedia('(pointer: coarse)').matches;
body.classList.toggle('touch', touch);

// ---------- input: keyboard and gamepad (fieldkit), and the touch buttons ----------
class Buttons extends InputDevices {
  constructor() { super(canvas, { pointerLock: false, preventKeys: ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }); this.padDir = 0; this.padJump = false; }
  padGame(g, b) { this.padJump = b(0) || b(1); this.padDir = b(14) ? -1 : b(15) ? 1 : 0; }
  padGone() { this.padDir = 0; this.padJump = false; }
}
const inp = new Buttons();
const held = { left: false, right: false, jump: false };
let touchJumpEdge = false, padJumpWas = false, keyJumpWas = false;
for (const [id, k] of [['left', 'left'], ['right', 'right'], ['jump', 'jump']]) {
  const el = $(id);
  el.innerHTML = id === 'left' ? LEFT : id === 'right' ? RIGHT : JUMP;
  const down = (e) => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); if (!held[k] && k === 'jump') touchJumpEdge = true; held[k] = true; el.classList.add('down'); unlockAudio(); };
  const up = (e) => { e.preventDefault(); held[k] = false; el.classList.remove('down'); };
  el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
function readInput(dt) {
  inp.pollGamepad(dt);
  const k = inp.keys;
  const kd = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0);
  const sd = Math.abs(inp.gp.mx) > 0.3 ? Math.sign(inp.gp.mx) : 0;
  const dir = Math.max(-1, Math.min(1, kd + (held.right ? 1 : 0) - (held.left ? 1 : 0) + inp.padDir + sd));
  const keyJump = k.has('Space') || k.has('ArrowUp') || k.has('KeyW');
  const jump = keyJump || held.jump || inp.padJump;
  const jumpPressed = (keyJump && !keyJumpWas) || touchJumpEdge || (inp.padJump && !padJumpWas);
  keyJumpWas = keyJump; padJumpWas = inp.padJump; touchJumpEdge = false;
  if (dir || jump) hideKeysSoon();
  return { dir, jump, jumpPressed };
}
let audioOn = false;
function unlockAudio() { if (audioOn) return; audioOn = true; try { audio.init(); audio.music(musicOn); } catch { audioOn = false; } }
// the music box: on unless turned off here (remembered on the device)
const MUSIC_KEY = 'pepparkaksganget.music';
let musicOn = true;
try { musicOn = localStorage.getItem(MUSIC_KEY) !== 'off'; } catch { /* no storage */ }
addEventListener('pointerdown', unlockAudio, { capture: true });
addEventListener('keydown', unlockAudio, { capture: true });

// ---------- the room ----------
let S = null, me = 0;
const net = new RoomNet({
  status: (state) => { if (state === 'open') hideMsg(); else if (state === 'reconnecting' && !net.local) showMsg('Ansluter igen…'); },
  welcome: (w) => { me = w.id; hideMsg(); if (myOutfit) net.send(outfitMessage(myOutfit)); net.send(progressMessage(done)); },
  snapshot: (r) => { const s = net.readSnap(r); const was = S; S = s; game.snapshot(s); onSnap(was, s); },
  event: (kind, e) => {
    game.event(kind, e);
    if (kind === 'joined' && e.id !== me) audio.joined();
    if (kind === 'clear') {   // a level done: remembered here, and the room told (it opens the next one on the map)
      done |= 1 << e.level;
      try { localStorage.setItem(DONE_KEY, String(done)); } catch { /* no storage */ }
      net.send(progressMessage(done));
    }
  },
  kicked: (why) => {
    if (why === 'old') return reloadForUpdate({ key: 'pepparkaksganget.reload' });
    if (why === 'nocode') return menu.show({ join: true, note: 'Hittar ingen grupp med de bilderna. Fråga kompisen igen!', shake: true });
    menu.show({ note: why === 'full' ? 'Gruppen är full.' : why === 'busy' ? 'Servern har för många grupper just nu. Spela själv en stund!' : 'Kunde inte vara med.' });
  },
  disconnected: () => {},
});
const send = {
  state: (s) => net.send(stateMessage(s)),
  grab: (round, i) => net.send(grabMessage(round, i)),
};
const game = new Game({ renderer, audio, net, send });

let myOutfit = { hat: 0, eyes: 0, face: 0 };
try { const o = JSON.parse(localStorage.getItem(OUTFIT_KEY) || 'null'); if (o) myOutfit = { hat: o.hat % HATS.length | 0, eyes: o.eyes % EYES.length | 0, face: o.face % FACES.length | 0 }; } catch { /* none */ }
game.localOutfit = myOutfit;
function setOutfit(o) {
  myOutfit = o; game.localOutfit = o;
  try { localStorage.setItem(OUTFIT_KEY, JSON.stringify(o)); } catch { /* none */ }
  net.send(outfitMessage(o));
  renderWardrobe();
}

// ---------- the menu: alone (the room runs on this device), a new group, or a friend's group by its pictures ----------
// Behind it the lobby of a room of this device's own, so the gang stands there waving.
const GROUP_KEY = 'pepparkaksganget.group';   // (this tab's group: a reload goes back into it)
let server = null;                            // what /api/lan said (null: no server to play together on)
let addr = location.origin;
function enter(how) {
  S = null; me = 0; game.S = null; iris.setCard(null); iris.state = 'idle'; iris.arrived = false; iris.r = 1; iris.render();
  waitingRoom.key = null; onSnap.wkey = null; renderMap.key = null;
  net.open(how);
  try { if (how.local) sessionStorage.removeItem(GROUP_KEY); } catch { /* none */ }
}
const menu = {
  el: $('menu'), pad: $('joinpad'), typed: [],
  show({ join = false, note = '', shake = false } = {}) {
    if (!net.local || net.state !== 'open') enter({ local: true });
    body.classList.add('menu');
    this.el.classList.toggle('join', join);
    $('m-note').textContent = note || (server ? '' : 'Ingen kontakt med servern: spela själv så länge!');
    for (const id of ['m-new', 'm-join']) $(id).disabled = !server;
    this.typed = []; this.slots();
    if (shake) { this.pad.classList.remove('shake'); void this.pad.offsetWidth; this.pad.classList.add('shake'); }
  },
  hide() { body.classList.remove('menu'); this.el.classList.remove('join'); },
  slots() {
    [...this.pad.querySelectorAll('.slots i')].forEach((el, i) => { const d = this.typed[i]; el.classList.toggle('on', d != null); el.innerHTML = d != null ? CODE_ICONS[d] : ''; });
  },
  type(d) {
    if (this.typed.length >= CODE_LENGTH) return;
    this.typed.push(d); this.slots(); audio.tap();
    if (this.typed.length === CODE_LENGTH) { const code = this.typed.join(''); setTimeout(() => join(code), 250); }
  },
};
function join(code) { menu.hide(); enter({ mode: GROUP.JOIN, code }); }
$('m-solo').innerHTML = `${MENU_SOLO}<span>Spela själv</span>`;
$('m-new').innerHTML = `${MENU_NEW}<span>Ny grupp</span>`;
$('m-join').innerHTML = `${MENU_JOIN}<span>Gå med</span>`;
$('m-solo').onclick = () => { audio.tap(); menu.hide(); };
$('m-new').onclick = () => { audio.tap(); menu.hide(); enter({ mode: GROUP.NEW }); };
$('m-join').onclick = () => { audio.tap(); menu.show({ join: true, note: 'Tryck kompisens tre bilder' }); };
menu.pad.querySelector('.keys').innerHTML = CODE_ICONS.map((ic, i) => `<button data-d="${i}" aria-label="${CODE_PICTURES[i]}">${ic}</button>`).join('');
menu.pad.querySelector('.keys').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) menu.type(Number(b.dataset.d)); });
$('j-back').innerHTML = BACK; $('j-back').onclick = () => { audio.tap(); menu.show(); };
$('j-erase').innerHTML = ERASE; $('j-erase').onclick = () => { audio.tap(); menu.typed.pop(); menu.slots(); };
// home: back to the menu. In the middle of a level it asks first (a second tap within 3 s), so a stray tap doesn't
// take a child out of the game
const homeBtn = $('home');
homeBtn.innerHTML = `${HOME}<span>Till menyn?</span>`;
homeBtn.onclick = (e) => {
  audio.tap();
  if (e.detail) homeBtn.blur();   // (or the jump key would press it again)
  const midGame = body.classList.contains('play') || body.classList.contains('finale');
  if (midGame && !homeBtn.classList.contains('ask')) {
    homeBtn.classList.add('ask'); clearTimeout(homeBtn.timer);
    homeBtn.timer = setTimeout(() => homeBtn.classList.remove('ask'), 3000);
    return;
  }
  clearTimeout(homeBtn.timer); homeBtn.classList.remove('ask');
  menu.show();
};
addEventListener('keydown', (e) => {   // the pictures by 1-8 too, on a computer
  if (!body.classList.contains('menu')) return;
  const digit = /^Digit([1-8])$/.exec(e.code);
  if (digit && menu.el.classList.contains('join')) menu.type(Number(digit[1]) - 1);
  else if (e.code === 'Backspace' && menu.el.classList.contains('join')) { menu.typed.pop(); menu.slots(); }
  else if (e.code === 'Escape' && menu.el.classList.contains('join')) menu.show();
});
// the group's pictures in the lobby, and where the friends open the game
function showGroup() {
  const code = net.code, el = $('group');
  el.classList.toggle('on', !!code);
  if (el.dataset.code === code) return;
  el.dataset.code = code;
  el.innerHTML = code ? `<b>Gruppen:</b>${[...code].map((d) => CODE_ICONS[d]).join('')}` : '';
  el.setAttribute('aria-label', code ? `Gruppen: ${[...code].map((d) => CODE_PICTURES[d]).join(', ')}` : '');
  $('net').textContent = code ? `Kompisar: öppna ${addr}, tryck Gå med och sedan bilderna` : '';
  try { if (code) sessionStorage.setItem(GROUP_KEY, code); } catch { /* none */ }
}

// is there a server to play together on? (and where the others open the game) Then: a link with ?grupp=, or this
// tab's group from before a reload, goes straight in; otherwise the menu.
fetch('/api/lan', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((lan) => {
  server = lan;
  if (lan) addr = (lan.addresses && lan.addresses[0]) || location.origin;
  let code = new URLSearchParams(location.search).get('grupp');
  if (code) history.replaceState(null, '', location.pathname);
  if (!isCode(code)) { try { code = sessionStorage.getItem(GROUP_KEY); } catch { code = null; } }
  if (server && isCode(code)) join(code);
  else menu.show();
});

// ---------- the lobby and the wardrobe ----------
let tab = 0, pickFocus = 0;
const picks = $('picks');
picks.innerHTML = CHARS.map((c, i) => `<button class="pick" data-c="${i}" style="--c:${c.tie}"><span>${c.name}</span><span class="who"></span><span class="tick">${TICK}</span></button><button class="hit" data-c="${i}" aria-label="${c.name}"></button>`).join('');
picks.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) choose(Number(b.dataset.c)); });
function choose(c) {
  if (!S) return;
  const taken = [...S.players.values()].some((p) => p.id !== me && p.char === c);
  if (taken) return;
  audio.tap();
  net.send(pickMessage(c)); net.send(outfitMessage(myOutfit));
}
$('back').innerHTML = BACK; $('back').onclick = () => { audio.tap(); net.send(pickMessage(-1)); };
$('dice').innerHTML = DIE; $('dice').onclick = () => {
  audio.tap();
  const r = (n) => Math.floor(Math.random() * n);
  setOutfit({ hat: 1 + r(HATS.length - 1), eyes: r(EYES.length), face: r(FACES.length) });
};
// dressed: ready. Alone (the room on this device) that starts the game too: there is nobody to wait for
function dressed() { net.send(readyMessage(true)); if (net.local) net.send(startMessage(true)); }
$('done').innerHTML = `${TICK}<span>Klar!</span>`; $('done').onclick = () => { audio.tap(); dressed(); };
$('unready').innerHTML = BACK; $('unready').onclick = () => { audio.tap(); net.send(readyMessage(false)); };
$('again').innerHTML = AGAIN; $('again').onclick = () => { audio.tap(); net.send(againMessage()); };
$('jar').innerHTML = `${JAR}<span id="bank">0</span>`;
$('cleared').innerHTML = BIG_STAR + BIG_STAR + BIG_STAR;
// the mute button for the music (the sounds stay)
const muteBtn = $('mute');
function showMute() { muteBtn.innerHTML = musicOn ? NOTE_ON : NOTE_OFF; muteBtn.setAttribute('aria-pressed', String(!musicOn)); muteBtn.setAttribute('aria-label', musicOn ? 'Stäng av musiken' : 'Sätt på musiken'); }
muteBtn.onclick = () => { musicOn = !musicOn; try { localStorage.setItem(MUSIC_KEY, musicOn ? 'on' : 'off'); } catch { /* none */ } unlockAudio(); audio.music(musicOn); showMute(); };
showMute();

const SLOTS = ['hat', 'eyes', 'face'], LISTS = [HATS, EYES, FACES], ICONS = [HAT_ICONS, EYE_ICONS, FACE_ICONS], TAB_NAMES = ['Huvud', 'Ögon', 'Ansikte'];
const tabsEl = document.querySelector('.tabs'), itemsEl = document.querySelector('.items');
tabsEl.innerHTML = TAB_ICONS.map((ic, i) => `<button role="tab" data-t="${i}" aria-label="${TAB_NAMES[i]}">${ic}</button>`).join('');
tabsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { tab = Number(b.dataset.t); audio.tap(); renderWardrobe(); } });
itemsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { audio.tap(); setOutfit({ ...myOutfit, [SLOTS[tab]]: Number(b.dataset.i) }); } });
function renderWardrobe() {
  for (const b of tabsEl.children) b.setAttribute('aria-selected', String(Number(b.dataset.t) === tab));
  const cur = myOutfit[SLOTS[tab]];
  itemsEl.innerHTML = LISTS[tab].map((name, i) => `<button data-i="${i}" aria-label="${name}" title="${name}" aria-pressed="${i === cur}">${ICONS[tab][i]}</button>`).join('');
}
renderWardrobe();

// keys for the lobby on a computer: arrows and Enter, 1-6 for the map
addEventListener('keydown', (e) => {
  if (!S || !body.classList.contains('lobby') || body.classList.contains('menu')) return;
  const digit = /^Digit([1-9])$/.exec(e.code);   // 1-6: where on the map to start
  if (digit && S.phase === PHASE.LOBBY && canStart(Number(digit[1]) - 1, S.done) && Number(digit[1]) <= LEVELS.length) { audio.tap(); net.send(chooseMessage(Number(digit[1]) - 1)); return; }
  const p = S.players.get(me);
  if (!p || p.char < 0) {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { pickFocus = (pickFocus + (e.code === 'ArrowLeft' ? 2 : 1)) % 3; picks.querySelector(`.pick[data-c="${pickFocus}"]`)?.focus(); }
    else if (e.code === 'Enter' || e.code === 'Space') { if (document.activeElement?.classList.contains('pick')) return; choose(pickFocus); }
  } else if (!p.ready) {
    const list = LISTS[tab];
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') setOutfit({ ...myOutfit, [SLOTS[tab]]: (myOutfit[SLOTS[tab]] + (e.code === 'ArrowLeft' ? list.length - 1 : 1)) % list.length });
    else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { tab = (tab + (e.code === 'ArrowUp' ? 2 : 1)) % 3; renderWardrobe(); }
    else if (e.code === 'Enter') dressed();
    else if (e.code === 'Escape' || e.code === 'Backspace') net.send(pickMessage(-1));
  } else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); goBtn.click(); }
  else if (e.code === 'Escape' || e.code === 'Backspace') net.send(readyMessage(false));
});

// ---------- between levels: the circle and the card (transition.js) ----------
const iris = new Iris($('iris'));
iris.onOpen = () => game.intro();
// where this player's man is on the screen (the circle closes and opens on him)
function myScreenPos() {
  const b = game.body;
  if (!b || !renderer.vp) return null;
  return project(renderer.vp, [b.x, b.y + 0.8, 0], canvas.clientWidth, canvas.clientHeight);
}
function cardFor(level, s) {
  if (level < 0) return { key: 'finale', html: `<div class="pic">${LEVEL_ICONS[LEVELS.length - 1]}</div><h2>God jul!</h2>` };
  const dots = LEVELS.map((_, i) => `<i class="${i === level ? 'here' : s.done & (1 << i) || i < level ? 'done' : ''}"></i>`).join('');
  return { key: `l${level}`, html: `<div class="pic">${LEVEL_ICONS[level] || ''}</div><h2>${LEVELS[level].name}</h2><div class="dots">${dots}</div>` };
}
function curtain(was, s) {
  const mine = s.players.get(me);
  if (!mine || mine.char < 0 || !mine.ready) return;   // (watching, or still choosing: no curtain)
  const secs = s.phaseTicks / TICK_RATE, at = myScreenPos() || [canvas.clientWidth / 2, canvas.clientHeight / 2];
  if (s.phase === PHASE.COUNT && secs >= COUNT_SECONDS - CURTAIN_LEAD) iris.close(canvas.clientWidth / 2, canvas.clientHeight * 0.6, cardFor(s.startAt, s));
  if (s.phase === PHASE.CLEAR && secs >= CLEAR_SECONDS - CURTAIN_LEAD) iris.close(at[0], at[1], cardFor(s.level + 1 < LEVELS.length ? s.level + 1 : -1, s));
  if (s.phase === PHASE.PLAY && (!was || was.round !== s.round)) iris.arrive(cardFor(s.level, s));
  if (s.phase === PHASE.FINALE && was && was.phase !== PHASE.FINALE) iris.arrive(cardFor(-1, s));
}
const CURTAIN_LEAD = 0.85;   // the circle starts closing this long before the room moves on

// ---------- a sprinkle picked up flies to the jar in the corner ----------
const SPRINKLE = ['#E85D2A', '#2456A6', '#F2C230', '#2F9E6A', '#E25C9A', '#FFFFFF'];
game.onPick = (x, y, i) => {
  if (!renderer.vp) return;
  const from = project(renderer.vp, [x, y, 0.2], canvas.clientWidth, canvas.clientHeight), jar = $('jar').getBoundingClientRect(), st = stage.getBoundingClientRect();
  if (!from) return;
  const el = document.createElement('i'), tx = jar.left - st.left + jar.height / 2, ty = jar.top - st.top + jar.height / 2;
  el.style.background = SPRINKLE[i % SPRINKLE.length]; el.style.left = `${from[0]}px`; el.style.top = `${from[1]}px`;
  $('flyers').appendChild(el);
  const dx = tx - from[0], dy = ty - from[1];
  el.animate([
    { transform: 'translate(0,0) rotate(0) scale(1.4)' },
    { transform: `translate(${dx * 0.35}px,${dy * 0.35 - 60}px) rotate(320deg) scale(1.6)`, offset: 0.4 },
    { transform: `translate(${dx}px,${dy}px) rotate(720deg) scale(0.8)` },
  ], { duration: 650, easing: 'ease-in' }).onfinish = () => { el.remove(); const j = $('jar'); j.classList.remove('pop'); void j.offsetWidth; j.classList.add('pop'); };
};

// ---------- the waiting lobby: everyone with a man presses start; alone it says "play alone" ----------
const goBtn = $('go');
goBtn.onclick = () => { const p = S?.players.get(me); if (!p || !p.ready) return; audio.tap(); net.send(startMessage(!p.go)); };
function waitingRoom(s, p, cast) {
  if (!p || p.char < 0) return;
  const alone = cast.length === 1, waitingFor = cast.filter((q) => q.id !== me && !(q.ready && q.go));
  // alone in a group: no start yet, it waits for a friend (playing alone is the menu's)
  const lonely = alone && !net.local;
  body.classList.toggle('lonely', lonely);
  const key = `${alone}:${p.go}:${waitingFor.length}:${net.local}`;
  goBtn.classList.toggle('nudge', !p.go && cast.some((q) => q.id !== me && q.go));   // (friends are waiting for you)
  if (key === waitingRoom.key) return;
  waitingRoom.key = key;
  goBtn.setAttribute('aria-pressed', String(!!p.go));
  const label = alone ? 'Spela!' : 'Starta';
  goBtn.innerHTML = p.go ? `${TICK}<span>${label}</span>` : `${alone ? PLAY_ALONE : PLAY_ALL}<span>${label}</span>`;
  goBtn.setAttribute('aria-label', p.go ? 'Vänta, inte än' : label);
  $('waitmsg').textContent = lonely ? 'Väntar på kompisar … visa dem gruppens bilder!' : alone ? '' : p.go ? (waitingFor.length ? 'Väntar på kompisarna …' : '') : 'Tryck Starta när du är redo!';
}

// ---------- the level map ----------
const map = $('map');
map.insertAdjacentHTML('beforeend', LEVELS.map((L, i) => `<button class="stop" data-l="${i}" aria-label="${L.name}" title="${L.name}">${LEVEL_ICONS[i] || ''}<span class="done">${SMALL_STAR}</span></button>`).join(''));
map.addEventListener('click', (e) => {
  const b = e.target.closest('[data-l]');
  if (!b || !S) return;
  const n = Number(b.dataset.l);
  if (!canStart(n, S.done)) return;
  audio.tap(); net.send(chooseMessage(n));
});
function renderMap(s) {
  const key = `${s.startAt}:${s.done}`;
  if (key === renderMap.key) return;
  renderMap.key = key;
  for (const b of map.querySelectorAll('.stop')) {
    const n = Number(b.dataset.l);
    b.classList.toggle('finished', !!(s.done & (1 << n)));
    b.classList.toggle('locked', !canStart(n, s.done));
    b.setAttribute('aria-pressed', String(n === s.startAt));
  }
}

// ---------- what the page shows, from the room's state ----------
let lastCount = -1, lastBank = 0, keysTimer = 0;
function onSnap(was, s) {
  const p = s.players.get(me), mine = p?.char ?? -1;
  const lobby = s.phase === PHASE.LOBBY || s.phase === PHASE.COUNT || ((s.phase === PHASE.PLAY || s.phase === PHASE.CLEAR) && (mine < 0 || !p.ready));
  const playing = !lobby && (s.phase === PHASE.PLAY || s.phase === PHASE.CLEAR);
  body.classList.toggle('lobby', lobby);
  body.classList.toggle('play', playing);
  body.classList.toggle('dress', lobby && mine >= 0 && !p.ready);
  body.classList.toggle('wait', lobby && mine >= 0 && !!p.ready);
  body.classList.toggle('count', s.phase === PHASE.COUNT);
  body.classList.toggle('cleared', s.phase === PHASE.CLEAR);
  // the level's stars: one for getting there, more for the sprinkles the gang picked up on the way
  if (s.phase === PHASE.CLEAR && (!was || was.phase !== PHASE.CLEAR)) {
    const got = s.taken.filter(Boolean).length, n = Math.max(1, s.taken.length), stars = got / n >= 0.8 ? 3 : got / n >= 0.4 ? 2 : 1;
    [...$('cleared').children].forEach((el, i) => { el.classList.toggle('dim', i >= stars); el.style.animation = 'none'; void el.getBoundingClientRect(); el.style.animation = ''; });
    for (let i = 0; i < stars; i++) setTimeout(() => audio.lit(), 250 + i * 220);
  }
  body.classList.toggle('finale', s.phase === PHASE.FINALE);
  audio.setScene(s.phase === PHASE.FINALE ? 'finale' : playing ? 'play' : 'lobby');   // (which music)
  document.documentElement.style.setProperty('--tie', mine >= 0 ? CHARS[mine].tie : '#9A5622');
  renderMap(s);
  curtain(was, s);
  showGroup();
  // the three cards
  for (const b of picks.querySelectorAll('.pick')) {
    const c = Number(b.dataset.c), by = [...s.players.values()].find((q) => q.char === c);
    b.classList.toggle('taken', !!by && by.id !== me);
    b.classList.toggle('mine', !!by && by.id === me);
    b.querySelector('.who').textContent = by ? (by.id === me ? 'Du' : '') : '';
  }
  // waiting for the others
  const cast = [...s.players.values()].filter((q) => q.char >= 0).sort((a, b) => a.char - b.char);
    const wk = cast.map((q) => `${q.char}${q.ready ? 1 : 0}${q.go ? 1 : 0}`).join();
  if (wk !== onSnap.wkey) {
    onSnap.wkey = wk;
    $('waiting').innerHTML = cast.map((q) => `<div class="badge${q.ready ? ' ready' : ' dressing'}${q.go ? ' go' : ''}${q.id === me ? ' me' : ''}" aria-label="${CHARS[q.char].name}">${tieBadge(q.char)}<span class="ok">${TICK}</span><span class="go">${PLAYING}</span><span class="dots"><i></i><i></i><i></i></span></div>`).join('');
  }
  waitingRoom(s, p, cast);
  // 3, 2, 1
  if (s.phase === PHASE.COUNT) {
    const n = Math.max(0, COUNT_SECONDS - Math.floor(s.phaseTicks / TICK_RATE));
    if (n !== lastCount) { lastCount = n; $('count').textContent = n || ''; audio.count(n); }
  } else lastCount = -1;
  if (was && was.phase === PHASE.COUNT && s.phase === PHASE.PLAY) { audio.count(0); showKeys(); }
  // the jar and the corner badges
  if (s.bank !== lastBank) { $('bank').textContent = s.bank; const j = $('jar'); j.classList.remove('pop'); void j.offsetWidth; j.classList.add('pop'); lastBank = s.bank; }
  const bkey = [0, 1, 2].map((c) => { const q = cast.find((x) => x.char === c); return q ? `${q.id === me ? 'm' : ''}${q.atGoal ? 'g' : ''}${q.online ? '' : 'o'}` : '-'; }).join();
  if (bkey !== onSnap.bkey) {
    onSnap.bkey = bkey;
    $('badges').innerHTML = [0, 1, 2].map((c) => { const q = cast.find((x) => x.char === c); return `<div class="badge${q ? '' : ' away'}${q?.id === me ? ' me' : ''}${q?.atGoal ? ' goal' : ''}" aria-label="${CHARS[c].name}">${tieBadge(c)}<span class="ok">${TICK}</span></div>`; }).join('');
  }
}
function showKeys() { const k = $('keys'); k.classList.remove('gone'); clearTimeout(keysTimer); keysTimer = setTimeout(() => k.classList.add('gone'), 60000); }
let keysHiding = false;
function hideKeysSoon() { if (keysHiding) return; keysHiding = true; setTimeout(() => { keysHiding = false; }, 1000); }

// name pills over the men, kept as elements and moved each frame
const tagEls = new Map();
function placeTags() {
  const seen = new Set(), placed = [];
  game.tagsOn((m, p) => {
    // friends standing close: their tags step up out of each other's way instead of overlapping
    for (let k = 0; k < 3; k++) { const hit = placed.find((q) => Math.abs(q[0] - p[0]) < 78 && Math.abs(q[1] - p[1]) < 22); if (!hit) break; p = [p[0], hit[1] - 24]; }
    placed.push(p);
    seen.add(m.id);
    let el = tagEls.get(m.id);
    if (!el) { el = document.createElement('div'); el.className = 'tag'; $('tags').appendChild(el); tagEls.set(m.id, el); }
    if (el.dataset.c !== String(m.char)) { el.dataset.c = String(m.char); el.textContent = CHARS[m.char].name; el.style.background = CHARS[m.char].tie; el.style.color = m.char === 2 ? '#3B2314' : '#fff'; }
    el.classList.toggle('me', !!m.mine);
    el.style.left = `${p[0]}px`; el.style.top = `${p[1]}px`;
  });
  for (const [id, el] of tagEls) if (!seen.has(id)) { el.remove(); tagEls.delete(id); }
}
// the hint pictures, over the arrows
const hintEls = [];
function placeHints() {
  const seen = new Set(), mine = S?.players.get(me)?.char ?? -1, col = CHARS[mine]?.tie;
  game.hintsOn((h, p, i) => {
    seen.add(i);
    let el = hintEls[i];
    if (!el) { el = hintEls[i] = document.createElement('div'); el.className = 'hb'; $('hints').appendChild(el); }
    const key = `${h.icon}:${h.arg || ''}:${col}`;
    if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = (HINT_ICONS[h.icon] || HINT_ICONS.home)(col, h.arg); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    el.style.left = `${p[0]}px`; el.style.top = `${p[1]}px`; el.hidden = false;
  });
  hintEls.forEach((el, i) => { if (el && !seen.has(i)) el.hidden = true; });
}
// the pick cards sit under the three men in the lobby
function placePicks(w, h) {
  if (body.classList.contains('portrait') || !renderer.vp) { for (const b of picks.children) b.style.left = ''; return; }
  const inLobby = S && (S.phase === PHASE.LOBBY || S.phase === PHASE.COUNT);
  for (const b of picks.children) {
    const c = Number(b.dataset.c);
    const p = inLobby ? project(renderer.vp, [LOBBY_X[c], 2.35, 0.4], w, h) : null;
    b.style.left = `${p ? p[0] : w * (0.25 + c * 0.25)}px`;
  }
}

// ---------- layout: the 16:9 game fitted to the screen, with room for buttons or the wardrobe below when upright ----------
const stage = $('stage');
function layout() {
  const vw = innerWidth, vh = innerHeight, portrait = vh > vw * 1.05;
  body.classList.toggle('portrait', portrait); body.classList.toggle('landscape', !portrait);
  const pad = 12;
  let w = vw - pad, h = vh - pad;
  if (portrait) h = Math.min(h, vh * 0.42);
  else if (touch && body.classList.contains('play')) { /* the buttons float over the corners */ }
  w = Math.min(w, h * 16 / 9); h = w * 9 / 16;
  stage.style.width = `${Math.round(w)}px`; stage.style.height = `${Math.round(h)}px`;
  stage.style.setProperty('--cqw', `${(w / 100).toFixed(2)}px`); stage.style.setProperty('--cqh', `${(h / 100).toFixed(2)}px`);
  document.getElementById('app').style.justifyContent = portrait ? 'flex-start' : 'center';
  const dpr = Math.min(weak ? 1.5 : 2, devicePixelRatio || 1), cw = Math.max(64, Math.round((w - 12) * dpr)), ch = Math.max(36, Math.round((h - 12) * dpr));
  const [rw, rh] = renderSize(cw, ch, res, deviceClass());
  if (canvas.width !== rw || canvas.height !== rh) { canvas.width = rw; canvas.height = rh; }
  const r = stage.getBoundingClientRect();
  document.documentElement.style.setProperty('--below', `${Math.round(r.bottom)}px`);
}
addEventListener('resize', layout); addEventListener('orientationchange', layout);
layout();

// ---------- messages ----------
function showMsg(t) { const m = $('msg'); m.textContent = t; m.classList.add('on'); }
function hideMsg() { $('msg').classList.remove('on'); }

// ---------- the frame ----------
let last = performance.now();
// frame time, smoothed: late for a while -> fewer pixels; on time for longer -> more
const pace = { ms: 16, late: 0, early: 0 };
function govern(raw) {
  if (raw > 250 || document.hidden) return;   // (a pause, a hidden tab: not the device being slow)
  pace.ms += (raw - pace.ms) * 0.08;
  if (pace.ms > 26) { pace.late += raw; pace.early = 0; } else if (pace.ms < 18) { pace.early += raw; pace.late = 0; } else pace.late = pace.early = 0;
  if (pace.late > 1500 && res > RES_FLOOR) { res = Math.max(RES_FLOOR, res - 0.1); pace.late = 0; layout(); }
  else if (pace.early > 8000 && res < RES_TOP) { res = Math.min(RES_TOP, res + 0.1); pace.early = 0; layout(); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const raw = now - last;
  const dt = Math.min(0.05, raw / 1000); last = now;
  govern(raw);
  let input = readInput(dt);
  inp.endFrame();
  if (iris.covered) input = { dir: 0, jump: false, jumpPressed: false };   // (behind the curtain, nobody runs off)
  game.frame(dt, input);
  iris.update(dt, myScreenPos);
  if (!S) return;
  const v = game.view();
  // dressing up: the camera goes close to this player's man, beside the wardrobe
  const p = S.players.get(me);
  if (body.classList.contains('dress') && p && p.char >= 0 && (S.phase === PHASE.LOBBY || S.phase === PHASE.COUNT)) {
    const portrait = body.classList.contains('portrait'), x = LOBBY_X[p.char] + (portrait ? 0 : 1.25);
    v.eye = [x, 3.5, portrait ? 4.6 : 4.4]; v.target = [x, 3.05, 0];
  }
  renderer.draw(v, canvas.width, canvas.height);
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  placeTags(); placeHints(); placePicks(cw, ch);
  if (body.classList.contains('play') !== onSnap.playWas) { onSnap.playWas = body.classList.contains('play'); layout(); }
}
requestAnimationFrame(frame);

// (on this machine only: a handle for poking at the game from the console)
if (location.hostname === 'localhost') window.__pk = { game, net, renderer, iris, audio };
