// @ts-check
import gsap from 'gsap';
import { SUITS, sortCards } from '../core/cards.js';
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
const share = () =>
  'Bataktro Masa — ' +
  ranking()
    .map((p, i) => `${i + 1}. ${p.name} ${p.points}`)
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
  code = invite;
  const section = `<section class="center"><h1>Masa</h1><p>2–6 oyuncu · 3 el · 5 löve</p>
  <label>Masadaki adın<input id="player" value="${esc(p.name)}" maxlength="18"></label>
  ${btn('host', 'Masa kur', 'wide goldbtn', true)}
  <div class="divider">veya</div>
  <input id="room" aria-label="Masa kodu" maxlength="4" autocapitalize="characters" placeholder="Masa kodu" value="${esc(code)}">
  ${btn('join', 'Masaya otur', 'wide vermilion', true)}
  <p id="net"></p><p class="gold" id="error">${esc(error)}</p></section>`;
  app.innerHTML = top('Masalar') + section;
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
    .map(
      (
        p,
        i,
      ) => `<div class="line rule"><span>${avatar(p)} ${esc(p.name)} ${i === m.seat ? '· Sen' : ''} ${p.bot ? '· Bot' : ''} ${i === m.contract ? '· ×2' : ''}
    <small>${p.offline ? 'Bağlantı kesildi' : m.phase === 'lobby' ? p.budget + ' / 30 puan' : m.phase === 'bid' ? (p.ready ? 'Hazır' : 'Teklif bekleniyor') : 'İhale ' + p.bid + ' · Aldığı ' + p.taken + ' · ' + p.points + ' puan'}</small></span>
    ${!m.seat && p.bot && m.phase === 'lobby' ? btn('remove:' + i, 'Çıkar', 'small') : p.ready && m.phase !== 'lobby' ? '✓' : ''}</div>`,
    )
    .join('');
}
function reveal() {
  return `<h2>${esc(m.players[m.winner].name)} aldı!</h2>
  ${m.reveal
    .map(
      (
        { result, cards },
        i,
      ) => `<div class="line rule reveal ${m.winner === i ? 'won' : ''}" style="animation-delay:${i * 0.23}s">
    <span>${esc(m.players[i].name)}<small>${result.handName}</small></span><div class="mini">${cards.map(card).join('')}</div>
    <b class="tally">${fmt(result.score)}</b></div>`,
    )
    .join('')}
  ${m.trick === 5 ? `<h3>El hesabı</h3>${m.players.map((p, i) => `<div class="line rule"><span>${esc(p.name)} ${i === m.contract ? '×2' : ''} · ${p.taken}/${p.bid} ${p.delta < 0 ? 'Battı!' : ''}</span><b>${p.delta > 0 ? '+' : ''}${p.delta} → ${p.points}</b></div>`).join('')}` : ''}
  ${!m.seat ? btn('move:next', m.trick === 5 ? (m.deal === 3 ? 'Sonuçları gör' : 'Sonraki el') : 'Sonraki löve', 'wide goldbtn') : '<p>Masa sahibinin devam etmesi bekleniyor.</p>'}`;
}
function draw() {
  const me = m.players[m.seat],
    phase = m.phase,
    host = !m.seat;
  if (phase === 'play' && !me.ready) return board(null, m);
  clearBoard();
  app.className = '';
  const start = top('Masa · ' + esc(code), 'leave') + '<section class="center">';
  let content = '';
  if (phase === 'lobby')
    content = `<small>MASA KODU</small><h1 class="code">${esc(code)}</h1>
    ${btn('invite', 'Davet bağlantısını kopyala', 'small')}<h3>Oyuncular · ${m.players.length}/6</h3>${roster()}
    ${host ? btn('bot', '+ Bot ekle', 'wide', m.players.length >= 6) + btn('move:start', 'Maçı başlat', 'goldbtn wide', m.players.length < 2) : '<p>Masa sahibinin başlatması bekleniyor.</p>'}`;
  else if (phase === 'end') {
    const best = ranking()[0];
    content = `<small>MASA SONUCU</small><h1>${ranking()[1].points === best.points ? 'Berabere!' : best === me ? 'Kazandın!' : esc(best.name) + ' kazandı!'}</h1>
    ${ranking()
      .map(
        (p, i) =>
          `<div class="line rule"><span>${i + 1}. ${avatar(p)} ${esc(p.name)}</span><b>${p.points}</b></div>`,
      )
      .join('')}
    ${btn('share', 'Sonucu kopyala', 'wide goldbtn')}${btn('exit', 'Ana menü', 'wide')}`;
  } else {
    content = `<div class="eyebrow">El ${m.deal} / 3 · Löve ${m.trick} / 5</div>`;
    if (phase === 'reveal') content += reveal();
    else {
      const bidding = phase === 'bid' && !me.ready,
        choosing = phase === 'koz' && m.seat === m.contract;
      content += `<h2>${bidding ? 'Kaç löve alırsın?' : choosing ? 'Kozu seç' : phase === 'koz' ? esc(m.players[m.contract].name) + ' kozu seçiyor' : phase === 'bid' ? 'Teklifin gizli · ' + me.bid : 'Elin kilitli'}</h2>
      <div class="peek">${sortCards(m.hand).map(card).join('')}</div>
      <div class="row wrap">${jokerList(me.held)}</div>
      ${bidding ? `<div class="row bids">${[1, 2, 3, 4, 5].map((n) => btn('move:bid:' + n, n, 'goldbtn')).join('')}</div><p>En yüksek teklifi veren kozu seçer. Kazancı da kaybı da iki katına çıkar.</p>` : ''}
      ${choosing ? `<div class="row bids">${SUITS.map((s) => btn('move:koz:' + s, suit(s), '', false, suitNames[s])).join('')}</div>` : ''}
      ${roster()}`;
    }
  }
  if (host && ['play', 'bid', 'koz'].includes(phase))
    m.players.forEach((p, i) => {
      if (p.offline && (phase === 'koz' ? m.contract === i : !p.ready))
        content += btn('auto:' + i, esc(p.name) + ' yerine oynat', 'wide');
    });
  app.innerHTML = start + content + '</section>';
  if (phase === 'reveal' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    app.querySelectorAll('.tally').forEach((el, i) => {
      const { events, score } = m.reveal[i].result;
      const tick = { v: 0 };
      gsap.to(tick, {
        v: events.length - 1,
        delay: i * 0.23,
        duration: 0.52,
        ease: 'none',
        onUpdate: () => {
          const event = events[Math.floor(tick.v)];
          el.textContent = fmt(Math.floor(event.chips * event.mult));
        },
        onComplete: () => {
          el.textContent = fmt(score);
          tone(340 + i * 75);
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
        closeRoom();
        error = reason;
        modal.close();
        lobby(p, prev);
      } else if (msg.error) toast(msg.error);
      else {
        const old = m;
        code = msg.code;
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
      `<p>${!m?.seat ? 'Masa sahibi ayrılırsa oyun devam edemez.' : 'Oyun sürüyorsa aynı sekmeden kodla geri dönebilirsin.'}</p>${btn('exit', 'Ayrıl', 'vermilion wide')}`,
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
