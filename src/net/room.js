// @ts-check
import { rematch, action, auto, createMatch, join, viewFor } from '../core/match.js';
import { check, colors } from '../core/destem.js';

// Transport independent referee. The reconnect secret never enters a player's view.
export class Room {
  constructor(seed) {
    this.match = createMatch(seed);
    this.seats = [];
    this.timer = null;
  }
  attach(secret, profile, send) {
    check(typeof secret === 'string' && /^[\da-f]{32}$/.test(secret));
    let slot = this.seats.find((s) => s.secret === secret);
    if (!slot) {
      join(this.match, profile);
      slot = { secret };
      this.seats.push(slot);
    }
    check(!slot.send, 'You’re already connected to this room.');
    slot.substitute = false;
    slot.send = send;
    this.publish();
    return slot;
  }
  detach(slot) {
    if (!slot) return;
    slot.send = null;
    slot.again = false;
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
    if (msg.type === 'again') {
      check(this.match.phase === 'end');
      slot.again = !slot.again;
      if (this.seats.every((s) => s.bot || (s.send && s.again))) {
        for (const s of this.seats) {
          s.again = false;
          s.substitute = false;
        }
        rematch(this.match);
      }
    } else if (msg.type === 'bot') {
      check(!i && this.match.phase === 'lobby');
      const n = this.seats.length;
      join(this.match, {
        name: ['', 'Max', 'Luna', 'Kai', 'Zoe', 'Rio'][n],
        color: colors[n],
        changes: [],
      });
      this.seats.push({ bot: true });
    } else if (msg.type === 'remove') {
      check(!i && this.match.phase === 'lobby' && this.seats[msg.value]?.bot);
      this.seats.splice(msg.value, 1);
      this.match.players.splice(msg.value, 1);
    } else if (msg.type === 'auto') {
      check(
        !i &&
          Number.isInteger(msg.value) &&
          msg.value > 0 &&
          this.seats[msg.value] &&
          !this.seats[msg.value].send,
      );
      check(['bid', 'cache', 'koz', 'play'].includes(this.match.phase) && !this.seats[msg.value].bot);
      this.seats[msg.value].substitute = true;
    } else {
      if (msg.type === 'start') check(this.seats.every((s) => s.send || s.bot));
      action(this.match, i, msg);
    }
    this.publish();
  }
  publish() {
    // Reconnecting players can reclaim their seat even while a bot is thinking.
    clearTimeout(this.timer);
    const m = this.match;
    const automated = (i) => this.seats[i].bot || this.seats[i].substitute;
    if (m.phase === 'bid') {
      this.seats.forEach((_, i) => {
        if (m.phase === 'bid' && automated(i)) auto(m, i);
      });
    }
    if (m.phase === 'cache' && automated(m.turn)) auto(m, m.turn);
    if (m.phase === 'koz' && automated(m.turn)) auto(m, m.turn);
    if (m.phase === 'play' && automated(m.turn)) {
      this.timer = setTimeout(() => {
        auto(m, m.turn);
        this.publish();
      }, 550);
    }
    this.seats.forEach((s, i) => {
      if (!s.send) return;
      const state = viewFor(this.match, i);
      state.players.forEach((p, k) =>
        Object.assign(p, {
          bot: !!this.seats[k].bot,
          again: !!(this.seats[k].again || this.seats[k].bot),
          substitute: !!this.seats[k].substitute,
          offline: !this.seats[k].send && !this.seats[k].bot && !this.seats[k].substitute,
        }),
      );
      s.send({ state });
    });
  }
}
