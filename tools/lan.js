// Same-origin WebSocket endpoint for Vite dev & preview. No signalling service or internet required.
import { networkInterfaces } from 'node:os';
import { WebSocketServer } from 'ws';
import { randomUUID, randomInt } from 'node:crypto';
import { Room } from '../src/net/room.js';

export function installLan({ httpServer, middlewares }) {
  if (!httpServer) return;
  const rooms = new Map();
  middlewares.use('/bataktro-lan', (req, res) => {
    const addr = httpServer.address();
    const local = Object.values(networkInterfaces())
      .flat()
      .find(
        (a) =>
          a.family === 'IPv4' &&
          !a.internal &&
          /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address),
      );
    const share =
      local &&
      ['0.0.0.0', '::'].includes(addr.address) &&
      /^(localhost|127\.0\.0\.1):/.test(req.headers.host);
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({ version: 'BTK1', origin: share ? 'http://' + local.address + ':' + addr.port : null }),
    );
  });
  const ws = new WebSocketServer({ noServer: true, maxPayload: 16384 });
  httpServer.on('upgrade', (req, socket, head) => {
    if (req.url !== '/bataktro-room') return;
    if (!['http://', 'https://'].some((s) => req.headers.origin === s + req.headers.host))
      return socket.destroy();
    ws.handleUpgrade(req, socket, head, (client) => ws.emit('connection', client));
  });
  const clock = setInterval(() => {
    for (const c of ws.clients) {
      if (c.waiting) c.terminate();
      else {
        c.waiting = true;
        c.ping();
      }
    }
  }, 15000);
  httpServer.on('close', () => clearInterval(clock));
  ws.on('connection', (c) => {
    let slot, room, code;
    const send = (msg) => c.send(JSON.stringify({ code, ...msg }));
    c.on('pong', () => (c.waiting = false));
    c.on('error', () => c.terminate());
    c.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (slot) return room.handle(slot, msg);
        code = msg.code;
        if (!code) {
          do {
            code = Array.from({ length: 4 }, () => String.fromCharCode(65 + randomInt(26))).join('');
          } while (rooms.has(code));
          room = new Room(randomUUID());
          slot = room.attach(msg.secret, msg.profile, send);
          rooms.set(code, room);
        } else {
          room = rooms.get(code);
          if (!room) throw Error('Room not found. Check the code and try again.');
          slot = room.attach(msg.secret, msg.profile, send);
          if (slot === room.seats[0]) clearTimeout(room.expiry);
        }
      } catch (e) {
        send({ error: e.message });
        if (!slot) c.close();
      }
    });
    c.on('close', () => {
      if (!slot) return;
      const host = slot === room.seats[0];
      if (host && room.match.phase === 'lobby') {
        clearTimeout(room.timer);
        rooms.delete(code);
        room.seats.slice(1).forEach((s) => s.send?.({ closed: true }));
      } else {
        room.detach(slot);
        if (host)
          room.expiry = setTimeout(() => {
            if (!slot.send && rooms.get(code) === room) {
              clearTimeout(room.timer);
              rooms.delete(code);
              room.seats.forEach((s) => s.send?.({ closed: true }));
            }
          }, 120000).unref();
      }
    });
  });
}
