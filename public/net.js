// This device's link to its room, on fieldkit's Connection: reconnect with backoff, resume by token, clock sync, delta
// snapshots rebuilt and confirmed. The messages are in /shared/protocol.js.
//
// Two kinds of room, the same messages:
//   a group     on the server (server.js), named by three pictures: open({ mode: GROUP.NEW }) starts one,
//               open({ mode: GROUP.JOIN, code }) joins one; the welcome says its code
//   alone       open({ local: true }): the room runs right here in the page (public/local.js), no server needed
import { Connection } from '../fieldkit/client/connection.js';
import { Writer } from '../fieldkit/wire/codec.js';
import { TICK_MS, SNAPSHOT_EVERY, C, S, E, GROUP, helloMessage, readSnapshot } from '../shared/protocol.js';
import { LocalSocket } from './local.js';

export class RoomNet extends Connection {
  constructor(handlers) {
    super(handlers, { types: { welcome: S.WELCOME, snapshot: S.SNAPSHOT, delta: S.DELTA, pong: S.PONG }, tickMs: TICK_MS, snapshotEvery: SNAPSHOT_EVERY, tokenKey: 'pepparkaksganget.token' });
    this.local = false;
    this.group = { mode: GROUP.JOIN, code: '' };
  }
  // into a room: { local: true }, { mode: GROUP.NEW } or { mode: GROUP.JOIN, code }
  open(how) {
    this.close();
    this.local = !!how.local;
    this.group = this.local ? { mode: GROUP.JOIN, code: '' } : { mode: how.mode, code: how.code || '' };
    if (!this.local && how.mode === GROUP.NEW) this.token = '';   // (a new group: nobody to come back as)
    this.connect('', this.local);   // (alone, the welcome's token isn't kept: it would replace the group's)
  }
  get code() { return this.local ? '' : this.group.code; }

  hello() { return helloMessage(this.token, this.group.mode, this.group.code); }
  readWelcome(r) {
    const w = { id: r.u8(), tick: r.u32(), token: r.str() };
    w.code = r.left ? r.str() : '';
    if (!this.local && w.code) this.group = { mode: GROUP.JOIN, code: w.code };   // (a reconnect goes back into it)
    return w;
  }
  // alone: the room is a LocalSocket away, opened at once and never dropped
  connectNow() {
    if (!this.local) return super.connectNow();
    clearTimeout(this.retryTimer);
    if (this.ws) { this.ws.onclose = null; try { this.ws.close(); } catch { /* ignore */ } }
    this.state = 'connecting';
    this.h.status?.('connecting', 0);
    const ws = new LocalSocket();
    this.ws = ws;
    ws.onopen = () => { if (ws === this.ws) ws.send(this.hello()); };
    ws.onmessage = (e) => { if (ws === this.ws) this.onMessage(e.data); };
  }
  ackMessage(tick) { return new Writer(5).u8(C.ACK).u32(tick).bytes(); }
  pingMessage() { return new Writer(9).u8(C.PING).f64(performance.now()).bytes(); }
  message(type, r) {
    if (type === S.EVENTS) {
      r.u32();
      for (let n = r.u16(); n > 0; n--) {
        const kind = r.u8();
        if (kind === E.GRAB) { const i = r.u8(); this.h.event('grab', { i, char: r.u8() }); }
        else if (kind === E.PRESS) this.h.event('press', { char: r.u8() });
        else if (kind === E.LIT) this.h.event('lit', { i: r.u8() });
        else if (kind === E.STAR) this.h.event('star', {});
        else if (kind === E.START) this.h.event('start', { level: r.u8() });
        else if (kind === E.CLEAR) this.h.event('clear', { level: r.u8() });
        else if (kind === E.PIG) this.h.event('pig', { char: r.u8() });
        else if (kind === E.LAUNCH) this.h.event('launch', { char: r.u8() });
        else if (kind === E.JOINED || kind === E.LEFT) this.h.event(kind === E.JOINED ? 'joined' : 'left', { id: r.u8() });
      }
    } else if (type === S.KICK) { this.h.kicked(r.str()); this.fail(); }
  }
  // decode and keep for interpolation
  readSnap(r) { const s = readSnapshot(r); this.pushSnapshot(s); return s; }
}
