// @ts-check
import './masa.css';
import gsap from 'gsap';
import { SUITS, sortCards, hasSuit } from '../core/cards.js';
import { connect, lanAvailable } from '../net/connect.js';
import {
  app,
  avatar,
  btn,
  card,
  dialog,
  esc,
  fmt,
  jokerList,
  modal,
  suit,
  suitNames,
  toast,
  tone,
  top,
  copy,
  $,
} from './common.js';
import { board, clearBoard, ordered } from './hud.js';

let m,
  connection,
  lan = false,
  code = '',
  error = '',
  pending = false;
let inviteOrigin = location.origin;
const link = () => inviteOrigin + location.pathname + '?masa=' + code;
const ranking = () => [...m.players].sort((a, b) => b.points - a.points);
const rank = (p) => ranking().findIndex((other) => other.points === p.points) + 1;
const share = () =>
  'Bataktro Masa — ' +
  ranking()
    .map((p) => `${rank(p)}. ${p.name} ${p.points}`)
    .join(' · ');
export function closeRoom() {
  connection?.stop();
  m = null;
  connection = null;
  pending = false;
  code = error = '';
  clearBoard();
}
export async function lobby(p, invite = '') {
  const last = sessionStorage.getItem('bataktro.lastRoom');
  code = invite || last || '';
  const returning = code && code === last;
  app.className = 'masa';
  const section = `<section class="center"><h1>Masa</h1><p>2–6 oyuncu · 3 el · 5 löve</p>
  <label>Masadaki adın<input id="player" value="${esc(p.name)}" maxlength="18"></label>
  ${btn('host', 'Masa kur', 'wide goldbtn', true)}
  <div class="divider">veya</div>
  <input id="room" aria-label="Masa kodu" maxlength="4" autocapitalize="characters" placeholder="Masa kodu" value="${esc(code)}">
  ${btn('join', returning ? 'Masaya dön' : 'Masaya otur', 'wide vermilion', true)}
  <p id="net"></p><p class="gold" id="error">${esc(error)}</p></section>`;
  app.innerHTML = top('Masalar') + section;
  $('room').addEventListener('input', (e) => {
    const field = /** @type {HTMLInputElement} */ (e.target);
    field.value = field.value.toUpperCase().replaceAll('İ', 'I');
    app.querySelector('button[data-go="join"]').textContent = field.value === last ? 'Masaya dön' : 'Masaya otur';
  });
  const local = await lanAvailable();
  lan = !!local;
  inviteOrigin = local?.origin || location.origin;
  if ($('net'))
    app
      .querySelectorAll('button[data-go="host"],button[data-go="join"]')
      .forEach((b) => b.removeAttribute('disabled'));
  if ($('net'))
    $('net').textContent = lan
      ? 'Aynı Wi-Fi’daki arkadaşların bağlantınla katılabilir. Tek başınaysan masaya bot ekle.'
      : 'PeerJS ile bağlanırsın. Masa sahibinin sekmesi açık kalmalı.';
}

function roster() {
  return m.players
    .map((p, i) => {
      let status = 'İhale ' + p.bid + ' · Aldığı ' + p.taken + ' · ' + p.points + ' puan';
      if (m.phase === 'lobby') status = (i === 0 ? 'Masa sahibi · ' : '') + p.budget + ' / 30 deste puanı';
      if (m.phase === 'bid') status = (p.ready ? 'Hazır' : 'Teklif bekleniyor') + ' · ' + p.points + ' puan';
      if (p.offline) status = i === 0 ? 'Masa sahibinin bağlantısı kesildi' : 'Bağlantı kesildi';
      const ready = p.ready && ['play', 'bid'].includes(m.phase);
      const sign = p.bot ? ' · Bot' : p.substitute ? ' · Yedek bot' : i === m.seat ? ' · Sen' : '';
      return `<div class="line rule"><span>${avatar(p)} ${esc(p.name)}${sign}${i === m.contract ? ' · ×2' : ''}
      <small>${esc(status)}</small></span>
      ${!m.seat && p.bot && m.phase === 'lobby' ? btn('remove:' + i, 'Çıkar', 'small') : ready ? '✓' : ''}</div>`;
    })
    .join('');
}
function locked() {
  const { cards, result } = m.mine;
  return `<div class="commitment"><div class="peek">${cards.map(card).join('')}</div>
    <b>${esc(result.handName)} · ${fmt(result.chips)} × ${fmt(result.mult)} = ${fmt(result.score)}</b>
    <small>Koz ${suit(m.koz)} · ${m.players.filter((p) => p.ready).length} / ${m.players.length} oyuncu hazır</small>
    </div>`;
}
const signed = (n) => (n > 0 ? '+' + n : String(n));
const roundInfo = () => `<small class="round-info">El ${m.deal} / 3 · Löve ${m.trick} / 5</small>`;
function reveal() {
  const topScore = m.reveal[m.winner].result.score;
  const tied = m.reveal.filter((r) => r.result.score === topScore).length > 1;
  return `<h2>${m.seat === m.winner ? 'Löveyi aldın!' : esc(m.players[m.winner].name) + ' aldı!'}</h2>
    ${roundInfo()}<p>Koz ${suit(m.koz)} · ${esc(m.players[m.contract].name)} ihaleyi aldı ×2</p>
    ${tied ? '<small>Eşitlikte önce oturan kazanır.</small>' : ''}
    ${m.reveal
      .map(({ result, cards }, i) => {
        const p = m.players[i];
        return `<div class="line rule reveal ${m.winner === i ? 'won' : ''}" style="animation-delay:${i * 0.19}s">
        <span>${esc(p.name)}${i === m.seat ? ' · Sen' : ''}<small>${esc(result.handName)}</small><small>${p.taken}/${p.bid} löve</small></span>
        <div class="mini">${cards.map((c) => `<span class="${result.scoringIds.includes(c.id) ? 'scored' : 'kicker'}">${card(c)}</span>`).join('')}</div>
        <span class="result-total"><b class="tally">${fmt(result.score)}</b><small>${fmt(result.chips)} × ${fmt(result.mult)}</small></span>
      </div>`;
      })
      .join('')}
    ${
      m.trick === 5
        ? `<h3>El hesabı</h3><small>Alınan / teklif · Bu el → Toplam</small>
      ${m.players
        .map(
          (
            p,
            i,
          ) => `<div class="line rule"><span>${esc(p.name)} ${i === m.contract ? '×2' : ''} · ${p.taken}/${p.bid} ${p.delta < 0 ? 'Battı!' : ''}</span>
          <b>${esc(signed(p.delta))} → ${esc(p.points)}</b></div>`,
        )
        .join('')}`
        : ''
    }
    ${
      !m.seat
        ? btn(
            'move:next',
            m.trick === 5 ? (m.deal === 3 ? 'Sonuçları gör' : 'Sonraki el') : 'Sonraki löve',
            'wide goldbtn',
          )
        : m.players[0].offline
          ? '<p>Masa sahibinin yeniden bağlanması bekleniyor.</p>'
          : '<p>Masa sahibinin devam etmesi bekleniyor.</p>'
    }`;
}
function promptFor(me) {
  const bidding = m.phase === 'bid' && !me.ready,
    choosing = m.phase === 'koz' && m.seat === m.contract;
  const title = bidding
    ? 'Kaç löve alırsın?'
    : choosing
      ? 'Kozu seç'
      : m.phase === 'koz'
        ? esc(m.players[m.contract].name) + ' kozu seçiyor'
        : m.phase === 'bid'
          ? 'Teklifin gizli · ' + me.bid
          : 'Elin kilitli';
  return `<h2>${title}</h2>${roundInfo()}
    ${m.mine ? locked() : `<div class="peek">${sortCards(m.hand).map(card).join('')}</div>`}
    <div class="row wrap">${jokerList(me.held)}</div>
    ${
      bidding
        ? `<div class="row bids">${[1, 2, 3, 4, 5].map((n) => btn('move:bid:' + n, n, 'goldbtn')).join('')}</div>
      <p>Teklifin gizli. En yüksek teklifi veren kozu seçer, kazancı ve kaybı ikiye katlanır. Eşitlikte ilk koltuk öncelikli.</p>`
        : ''
    }
    ${
      choosing
        ? `<div class="row bids pick-suit">${SUITS.map((s) => btn('move:koz:' + s, suit(s) + '<small>' + suitNames[s] + '</small><small>' + m.hand.filter((c) => hasSuit(c, s)).length + ' kart</small>', '', false, suitNames[s])).join('')}</div>
      <p>Puan veren koz kartları iki kat fiş kazandırır.</p>`
        : ''
    }
    ${roster()}`;
}

function draw() {
  const me = m.players[m.seat],
    phase = m.phase,
    host = !m.seat;
  if (phase === 'play' && !me.ready) return board(null, m);
  clearBoard();
  app.className = 'masa';
  const start = top('Masa · ' + esc(code), 'leave') + '<section class="center">';
  let content = '';
  if (phase === 'lobby')
    content = `<h1 class="code" aria-label="Masa kodu ${esc(code)}">${esc(code)}</h1>
    ${btn('invite', 'Davet bağlantısını kopyala', 'small')}<h3>Oyuncular · ${m.players.length}/6</h3>${roster()}
    ${host && m.players.length === 1 ? '<p class="inline-note">Bir arkadaşını davet et veya botla başla.</p>' : ''}
    ${host ? btn('bot', '+ Bot ekle', 'wide', m.players.length >= 6) + btn('move:start', 'Maçı başlat', 'goldbtn wide', m.players.length < 2) : '<p>Masa sahibinin başlatması bekleniyor.</p>'}`;
  else if (phase === 'end') {
    const best = ranking()[0];
    content = `<h1>${ranking()[1].points === best.points ? 'Berabere!' : best === me ? 'Kazandın!' : esc(best.name) + ' kazandı!'}</h1>
    <small>El puanları · Genel toplam</small>
    ${ranking()
      .map(
        (p, i) =>
          `<div class="line rule"><span>${rank(p)}. ${avatar(p)} ${esc(p.name)}${p === me ? ' · Sen' : ''}<small>${esc(p.history?.map(signed).join(' · ') || '')}</small></span><b>${esc(p.points)}</b></div>`,
      )
      .join('')}
    ${btn('share', 'Sonucu kopyala', 'wide goldbtn')}${btn('exit', 'Ana menü', 'wide')}`;
  } else {
    content = phase === 'reveal' ? reveal() : promptFor(me);
  }
  if (!host && m.players[0].offline && ['bid', 'koz', 'play'].includes(phase))
    content += '<p class="gold">Masa sahibinin bağlantısı kesildi. Geri dönmesi bekleniyor.</p>';
  if (host && ['play', 'bid', 'koz'].includes(phase))
    m.players.forEach((p, i) => {
      if (p.offline && (phase === 'koz' ? m.contract === i : !p.ready))
        content += btn('auto:' + i, esc(p.name) + ' dönene kadar bot oynasın', 'wide');
    });
  app.innerHTML = start + content + '</section>';
  if (phase === 'reveal' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    app.querySelectorAll('.tally').forEach((el, i) => {
      const { events, score } = m.reveal[i].result;
      const tick = { v: 0 };
      gsap.to(tick, {
        v: events.length - 1,
        delay: i * 0.19,
        duration: 0.52,
        ease: 'none',
        onUpdate: () => {
          const event = events[Math.floor(tick.v)];
          el.nextElementSibling.textContent = fmt(event.chips) + ' × ' + fmt(event.mult);
          el.textContent = fmt(Math.floor(event.chips * event.mult));
        },
        onComplete: () => {
          el.textContent = fmt(score);
          if (el.isConnected) tone(340 + i * 75);
        },
      });
    });
  }
}
export function masaAction(a, n, k, p, save, home) {
  if (a === 'host' || a === 'join') {
    const name = /** @type {HTMLInputElement} */ ($('player')).value.trim();
    code = a === 'join' ? /** @type {HTMLInputElement} */ ($('room')).value.trim().toUpperCase() : '';
    if (!name) return toast('Oyuncu adını yaz.');
    if (a === 'join' && !/^[A-Z]{4}$/.test(code)) return toast('Dört harfli masa kodunu yaz.');
    p.name = name;
    save();
    error = '';
    app.innerHTML = top('Bağlanıyor…', 'exit') + '<section class="center">Masa hazırlanıyor…</section>';
    connection = connect(lan, code, { name, color: p.color, changes: p.changes }, (msg) => {
      pending = false;
      if (msg.closed || (msg.error && !m)) {
        const reason = error || msg.error || 'Masa kapandı.';
        const prev = code;
        if (
          (!msg.error || (msg.error.includes('bulunamadı') && !m)) &&
          prev === sessionStorage.getItem('bataktro.lastRoom')
        )
          sessionStorage.removeItem('bataktro.lastRoom');
        closeRoom();
        error = reason;
        modal.close();
        lobby(p, prev);
      } else if (msg.error) toast(msg.error);
      else {
        const old = m;
        code = msg.code;
        if (
          msg.state.phase === 'end' ||
          (msg.state.phase === 'lobby' && !msg.state.seat) ||
          (!lan && !msg.state.seat)
        )
          sessionStorage.removeItem('bataktro.lastRoom');
        else if (/^[A-Z]{4}$/.test(code)) sessionStorage.setItem('bataktro.lastRoom', code);
        m = { ...msg.state, code };
        if (m.phase === 'end' && old?.phase !== 'end') {
          const key = 'bataktro.result.' + code;
          if (
            !sessionStorage.getItem(key) &&
            ranking()[0] === m.players[m.seat] &&
            ranking()[1].points < ranking()[0].points
          ) {
            p.stats.tables++;
            save();
          }
          sessionStorage.setItem(key, '1');
        } else if (m.phase === 'lobby') sessionStorage.removeItem('bataktro.result.' + code);
        if (m.phase === 'reveal' && old?.phase !== 'reveal') tone(m.winner === m.seat ? 880 : 440, 0.35);
        draw();
      }
    });
    return;
  }
  if (a === 'leave')
    return dialog(
      'Masadan ayrıl?',
      `<p>${!m?.seat ? (lan && m.phase !== 'lobby' ? 'Masa iki dakika açık kalır. Aynı sekmede Masa’ya girerek geri dönebilirsin.' : 'Ayrılırsan masa kapanır.') : 'Oyun sürüyorsa aynı sekmeden kodla geri dönebilirsin.'}</p>${btn('exit', 'Ayrıl', 'vermilion wide')}`,
    );
  if (a === 'exit') {
    modal.close();
    closeRoom();
    home();
    return;
  }
  if (a === 'invite') return copy(link());
  if (a === 'share') return copy(share());
  if (a === 'seats') return dialog('Oyuncular', roster());
  if (!connection || pending) return;
  let msg;
  if (a === 'move') msg = { type: n, value: n === 'bid' ? Number(k) : k };
  if (['bot', 'remove', 'auto'].includes(a)) msg = { type: a, value: Number(n) };
  if (['play', 'discard'].includes(a) && ordered().length)
    msg = { type: a === 'play' ? 'lock' : 'discard', value: ordered() };
  if (msg) {
    pending = true;
    try {
      connection.send(msg);
    } catch (e) {
      pending = false;
      toast(e.message);
    }
  }
}
