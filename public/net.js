// This device's link to the shared room (room.js on the server), on fieldkit's Connection: reconnect with backoff,
// resume by token, clock sync, delta snapshots rebuilt and confirmed. The messages are in /shared/protocol.js.
import { Connection } from '../fieldkit/client/connection.js';
import { Writer } from '../fieldkit/wire/codec.js';
import { TICK_MS, SNAPSHOT_EVERY, C, S, E, helloMessage, readSnapshot } from '../shared/protocol.js';

export class RoomNet extends Connection {
  constructor(handlers) {
    super(handlers, { types: { welcome: S.WELCOME, snapshot: S.SNAPSHOT, delta: S.DELTA, pong: S.PONG }, tickMs: TICK_MS, snapshotEvery: SNAPSHOT_EVERY, tokenKey: 'pepparkaksganget.token' });
  }
  hello() { return helloMessage(this.token); }
  readWelcome(r) { return { id: r.u8(), tick: r.u32(), token: r.str() }; }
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
