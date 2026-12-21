// @ts-check
import { Room } from './room.js';

function token() {
  const key = 'bataktro.seat';
  const secret =
    sessionStorage.getItem(key) ||
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');
  sessionStorage.setItem(key, secret);
  return secret;
}
export async function lanAvailable() {
  try {
    const local = await (await fetch('./bataktro-lan')).json();
    return local.version === 'BTK1' ? local : null;
  } catch {
    return null;
  }
}

export function connect(lan, code, profile, receive) {
  const secret = token();
  let stopped = false,
    close = () => {},
    send = (msg) => {};
  const timer = setTimeout(() => fail('Connection timed out. Check your network and try again.'), 15000);
  function emit(msg) {
    if (stopped) return;
    clearTimeout(timer);
    receive(msg);
  }
  function fail(error = 'Connection lost. Rejoin from this tab to get your seat back.') {
    emit({ closed: true, error });
    stop();
  }
  function stop() {
    stopped = true;
    clearTimeout(timer);
    close();
  }
  if (lan) {
    const ws = new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/bataktro-room',
    );
    send = (msg) => ws.send(JSON.stringify(msg));
    close = () => ws.close();
    ws.onopen = () => send({ code, secret, profile });
    ws.onmessage = (e) => {
      let message;
      try {
        message = JSON.parse(e.data);
      } catch {
        return fail('Unreadable table update. Rejoin the room.');
      }
      emit(message);
    };
    ws.onclose = () => fail();
  } else {
    // Static builds use PeerJS. Only the host owns a Room and sees the private deck data.
    import('peerjs')
      .then(({ Peer }) => {
        if (stopped) return;
        const host = !code;
        if (host)
          code = Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) =>
            String.fromCharCode(65 + (n % 26)),
          ).join('');
        const id = 'bataktro-v1-' + code;
        const peer = host ? new Peer(id) : new Peer();
        close = () => peer.destroy();
        peer.on('error', (e) => {
          if (!host || !peer.open || e.type === 'unavailable-id')
            fail('Couldn’t connect. Check the room code and your internet connection.');
        });
        peer.on('open', () => {
          if (!host) {
            const c = peer.connect(id, { reliable: true });
            send = (msg) => c.send(msg);
            c.on('open', () => send({ secret, profile }));
            c.on('data', emit);
            c.on('close', () => fail());
            c.on('error', () => fail());
            return;
          }
          const room = new Room(crypto.getRandomValues(new Uint32Array(4)).join('-'));
          const owner = room.attach(secret, profile, (msg) => emit({ ...msg, code }));
          send = (msg) => room.handle(owner, msg);
          peer.on('connection', (c) => {
            let slot;
            c.on('data', (/** @type {{secret:string,profile:object}} */ msg) => {
              try {
                if (slot) room.handle(slot, msg);
                else slot = room.attach(msg.secret, msg.profile, (reply) => c.send({ ...reply, code }));
              } catch (e) {
                c.send({ error: e.message });
              }
            });
            c.on('close', () => room.detach(slot));
          });
        });
      })
      .catch(() => fail('Couldn’t open the room. Try again.'));
  }
  return { send: (msg) => send(msg), stop };
}
