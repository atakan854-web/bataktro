// @ts-check
import { action, auto, createMatch, join, viewFor } from '../core/match.js';
import { check, colors } from '../core/destem.js';

// Transport independent referee. The reconnect secret never enters a player's view.
export class Room {
  constructor(seed) {
    this.match = createMatch(seed);
    this.seats = [];
  }
  attach(secret, profile, send) {
    check(typeof secret === 'string' && /^[\da-f]{32}$/.test(secret));
    let slot = this.seats.find((s) => s.secret === secret);
    if (!slot) {
      join(this.match, profile);
      slot = { secret };
      this.seats.push(slot);
    }
    check(!slot.send, 'Bu oyuncu zaten masada.');
    slot.substitute = false;
    slot.send = send;
    this.publish();
    return slot;
  }
  detach(slot) {
    if (!slot) return;
    slot.send = null;
    const i = this.seats.indexOf(slot);
    if (i >= 0 && this.match.phase === 'lobby') {
      this.seats.splice(i, 1);
      this.match.players.splice(i, 1);
    }
    this.publish();
  }
  handle(slot, msg) {
    const i = this.seats.indexOf(slot);
    check(i >= 0 && slot.send);
    if (msg.type === 'bot') {
      check(!i && this.match.phase === 'lobby');
      const n = this.seats.length;
      join(this.match, { name: ['', 'Efe', 'Seda', 'Can', 'Lale', 'Mert'][n], color: colors[n], changes: [] });
      this.seats.push({ bot: true });
    } else if (msg.type === 'remove') {
      check(!i && this.match.phase === 'lobby' && this.seats[msg.value]?.bot);
      this.seats.splice(msg.value, 1);
      this.match.players.splice(msg.value, 1);
    } else if (msg.type === 'auto') {
      check(
        !i && Number.isInteger(msg.value) && msg.value > 0 && this.seats[msg.value] && !this.seats[msg.value].send,
      );
      check(['bid', 'koz', 'play'].includes(this.match.phase) && !this.seats[msg.value].bot);
      this.seats[msg.value].substitute = true;
    } else {
      if (msg.type === 'start') check(this.seats.every((s) => s.send || s.bot));
      action(this.match, i, msg);
    }
    this.publish();
  }
  publish() {
    // Choosing trump may enable every bot to play, including lower seat indices.
    for (let pass = 0; pass < 3; pass++)
      this.seats.forEach((s, i) => {
        if (s.bot || s.substitute) auto(this.match, i);
      });
    this.seats.forEach((s, i) => {
      if (!s.send) return;
      const state = viewFor(this.match, i);
      state.players.forEach((p, k) =>
        Object.assign(p, {
          bot: !!this.seats[k].bot,
          substitute: !!this.seats[k].substitute,
          offline: !this.seats[k].send && !this.seats[k].bot && !this.seats[k].substitute,
        }),
      );
      s.send({ state });
    });
  }
}
