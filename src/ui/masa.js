// @ts-check
import './masa.css';
import { flash, touchCard } from './flight.js';
import { toggleSwap, swapPlan } from '../core/swap.js';
import { swapView } from './swap.js';
import { loadout, craftLimit } from '../core/pvp.js';
import { jokers } from '../core/jokers.js';
import { leader, obligation, suitOf } from '../core/trick.js';
import { SUITS, sortCards, hasSuit, rankLabel } from '../core/cards.js';
import { connect, lanAvailable } from '../net/connect.js';
import {
  app,
  avatar,
  winReason,
  btn,
  card,
  dialog,
  esc,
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

let m,
  connection,
  lan = false,
  code = '',
  error = '',
  pending = false;
let advance = false,
  timer;
let swaps = [];
let inviteOrigin = location.origin;
const link = () => inviteOrigin + location.pathname + '?masa=' + code;
const ranking = () => [...m.players].sort((a, b) => b.points - a.points);
const rank = (p) => ranking().findIndex((other) => other.points === p.points) + 1;
const share = () =>
  'Bataktro Multiplayer — ' +
  ranking()
    .map((p) => `${rank(p)}. ${p.name} ${p.points}`)
    .join(' · ');
export function closeRoom() {
  clearTimeout(timer);
  advance = false;
  connection?.stop();
  m = null;
  swaps = [];
  connection = null;
  pending = false;
  code = error = '';
}
export async function lobby(p, invite = '') {
  const last = sessionStorage.getItem('bataktro.lastRoom');
  code = invite || last || '';
  const returning = code && code === last;
  app.className = 'masa';
  const deck = loadout(p.changes);
  const section = `<section class="center"><h1>Multiplayer</h1><p>2–6 players · 3 rounds · 5 tricks per round</p><small>Your deck · ${deck.cards.length} cards · ${deck.used}/${craftLimit} upgrade points</small><div class="row wrap">${jokerList(deck.held)}</div><small>${deck.held.length ? 'Earn up to 4 bonus points per round. A missed winning bid cancels your bonus.' : 'Jokers you collect in Solo work here too.'}</small>
  <label>Your name<input id="player" value="${esc(p.name)}" maxlength="18"></label>
  ${btn('host', 'Host a game', 'wide goldbtn', true)}
  <div class="divider">or</div>
  <input id="room" aria-label="Room code" maxlength="4" autocapitalize="characters" placeholder="Room code" value="${esc(code)}">
  ${btn('join', returning ? 'Rejoin game' : 'Join game', 'wide vermilion', true)}
  <p id="net"></p><p class="gold" id="error">${esc(error)}</p></section>`;
  app.innerHTML = top('Play with friends') + section;
  $('room').addEventListener('input', (e) => {
    const field = /** @type {HTMLInputElement} */ (e.target);
    field.value = field.value.toUpperCase().replaceAll('İ', 'I');
    app.querySelector('button[data-go="join"]').textContent =
      field.value === last ? 'Rejoin game' : 'Join game';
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
      ? 'Share your invite link with friends on the same Wi-Fi network, or add bots to play on your own.'
      : 'The host must keep the game tab open for everyone to stay connected.';
}

function roster() {
  return m.players
    .map((p, i) => {
      const role = m.contract < 0 ? 'Passed' : i === m.contract ? 'Lead bidder' : 'Defending';
      const bid = p.bid ? ' · Bid ' + p.bid : m.contract >= 0 ? ' · Passed' : '';
      let status = role + bid + ' · Won ' + p.taken + ' · ' + p.points + ' pts';
      if (m.phase === 'lobby')
        status = (i === 0 ? 'Host · ' : '') + p.used + ' / ' + craftLimit + ' upgrade points';
      if (m.phase === 'bid') status = (p.ready ? 'Locked in' : 'Bidding…') + ' · ' + p.points + ' pts';
      if (p.offline) status = i === 0 ? 'Host disconnected' : 'Disconnected';
      if (m.phase === 'lobby' && p.held.length)
        status += ' · ' + p.held.map((id) => jokers[id][0]).join(', ');
      if (m.phase !== 'lobby' && p.edge)
        status += p.delta < 0 ? ' · Missed bid, no bonus' : ' · Deck bonus +' + p.edge + '/4';
      const ready = p.ready && m.phase === 'bid';
      const sign = p.bot ? ' · Bot' : p.substitute ? ' · Bot filling in' : i === m.seat ? ' · You' : '';
      return `<div class="line rule"><span>${avatar(p)} ${esc(p.name)}${sign}${i === m.contract ? ' · ×2' : ''}
      <small>${esc(status)}</small></span>
      ${!m.seat && p.bot && m.phase === 'lobby' ? btn('remove:' + i, 'Remove', 'small') : ready ? '✓' : ''}</div>`;
    })
    .join('');
}
const signed = (n) => (n > 0 ? '+' + n : String(n));
const roundInfo = () => `<small class="round-info">Round ${m.deal}/3 · Trick ${m.trick}/5</small>`;
const nameOf = (i) => (m.seat === i ? 'You' : esc(m.players[i].name));
const displayCard = (c) => (c.mirror ? card(c) : card({ ...c, suit: suitOf(c, m.koz) }));
const mirrorNote = (cards) =>
  cards.some((c) => c.mirror)
    ? '<small class="mirror-note">Mirror Joker copies the top card. Lead with it for the ace of trump.</small>'
    : '';
function turnOrder(first) {
  const count = m.players.length;
  const next = m.table.length + 1 < count ? (m.turn + 1) % count : -1;
  const lead = nameOf(first) + (m.table.length ? ' opened' : first === m.seat ? ' open' : ' opens');
  const mirror = m.table.find(({ card }) => card.copied)?.card;
  const line = [lead];
  if (m.phase === 'play') {
    const last = m.turn === m.seat ? 'You play last' : nameOf(m.turn) + ' plays last';
    line.push(next >= 0 ? nameOf(next) + ' next' : last);
  }
  if (mirror) line.push('Mirror → ' + rankLabel(mirror.rank) + ' of ' + suitNames[mirror.suit].toLowerCase());
  return line.join(' · ');
}
function spread() {
  const first = m.table[0]?.seat ?? m.turn;
  const best = leader(m.table, m.koz);
  const seats = m.players.map((_, offset) => {
    const i = (first + offset) % m.players.length;
    const player = m.players[i];
    const played = m.table[offset];
    const active = i === m.turn;
    const lit = best?.seat === i;
    const info = player.offline
      ? 'Offline'
      : active
        ? 'Now'
        : lit
          ? m.winner === i
            ? 'Won'
            : 'Ahead'
          : offset === m.table.length + 1
            ? 'Next'
            : '';
    return `<li class="${active ? 'current' : lit ? 'leading' : ''}">
      <b title="${esc(player.name)}"><span class="seat-number">${offset + 1}</span> ${nameOf(i)}</b>
      <small>${i === m.contract ? player.taken + '/' + player.bid + ' ×2' : 'Won ' + player.taken}</small>
      ${played ? displayCard(played.card) : `<span class="empty-card">${offset + 1}</span>`}
      <small>${info}</small></li>`;
  });
  return `<small class="trick-label">${objective()}<span class="turn-order">${turnOrder(first)}</span></small>
    <ol class="trick-order peek" aria-label="Turn order">${seats.join('')}</ol>`;
}
const trickCount = (n) => n + (n === 1 ? ' trick' : ' tricks');
function objective() {
  if (m.contract < 0) return 'Everyone passed · Win tricks without risking a penalty';
  const bidder = m.players[m.contract];
  const mine = m.seat === m.contract;
  const left = bidder.bid - bidder.taken;
  const remaining = 6 - m.trick - Number(m.phase === 'reveal');
  if (left <= 0) return mine ? 'Bid met · +2 per extra trick' : 'Bid met · +10 per trick for defenders';
  if (left > remaining)
    return mine ? 'Bid missed · −' + 20 * bidder.bid + ' points' : 'Bid stopped · +10 per trick';
  if (mine) return 'Win ' + trickCount(left) + ' to meet your bid';
  const goal = left + (bidder.taken ? ' more' : '') + (left === 1 ? ' trick' : ' tricks');
  return 'Stop ' + nameOf(m.contract) + ' from winning ' + goal + ' · +10 per trick';
}
function playArea(me) {
  const mine = m.turn === m.seat;
  const { cards, rule, suit: required, rank, match } = obligation(m.hand, m.table, m.koz);
  const suitName = suitNames[required]?.toLowerCase();
  const labelRank = (n) => rankLabel(/** @type {import('../core/cards.js').Rank} */ (n));
  const hints = {
    lead: 'Play any card to start the trick',
    mirror: 'Play your Mirror Joker',
    follow: 'Play ' + suitName,
    cut: 'Play a trump card',
    raise: 'Play a ' + suitName?.slice(0, -1) + ' higher than ' + labelRank(rank),
    free: 'Play any card',
    match: 'Match the ' + labelRank(match || rank),
  };
  const instruction =
    hints[rule] + (match && rule !== 'match' ? ' or match the ' + labelRank(match) : '') + '.';
  const mirror = cards.find((c) => c.mirror);
  const copy = leader(m.table, m.koz)?.card;
  const mirrorHelp =
    mirror &&
    (copy
      ? 'Mirror Joker copies the ' +
        rankLabel(copy.rank) +
        ' of ' +
        suitNames[suitOf(copy, m.koz)].toLowerCase() +
        '.'
      : 'Mirror Joker leads as the ace of trump.');
  const buttons = sortCards(m.hand, 'suit').map((c) => {
    const trump = !c.mirror && suitOf(c, m.koz) === m.koz;
    const label = c.mirror
      ? 'Mirror Joker'
      : rankLabel(c.rank) + ' of ' + suitNames[suitOf(c, m.koz)].toLowerCase() + (trump ? ' · Trump' : '');
    return btn(
      'move:play:' + c.id,
      displayCard(c),
      'bare' + (trump ? ' trump' : ''),
      !mine || !cards.includes(c),
      label,
    );
  });
  const headline = mine
    ? m.trick === 1
      ? 'Your turn · Tap to play instantly'
      : 'Your turn'
    : m.players[m.turn].offline
      ? 'Waiting for ' + nameOf(m.turn)
      : nameOf(m.turn) + ' is choosing a card';
  return `<div role="status"><h2 class="${mine ? 'gold' : ''}">${headline}</h2>
    <small>${mine ? instruction : 'You won ' + trickCount(me.taken) + ' this round.'}</small>
    ${mine && mirrorHelp ? '<small class="mirror-note">' + mirrorHelp + '</small>' : ''}</div>
    <div class="peek table-hand ${mine ? 'my-turn' : ''}">${buttons.join('')}</div>`;
}
function reveal() {
  return `<h2 class="gold" role="status">${m.seat === m.winner ? 'You won the trick!' : nameOf(m.winner) + ' won the trick!'}</h2>
    ${m.triggers?.length ? `<small class="gold">${esc(m.triggers.join(' · '))} · Deck bonus ${m.players[m.winner].edge}/4${m.winner === m.contract && m.players[m.winner].taken < m.players[m.winner].bid ? (m.trick === 5 ? ' · Missed bid, no bonus' : ' · Only if the bid is met') : ''}</small>` : ''}
    ${!m.seat && m.trick < 5 ? btn('pace', advance ? 'Auto-advance · 3s ✓' : 'Auto-advance', 'small') : ''}
    <small>${winReason(m.table, m.winner, m.koz)}</small>
    ${
      m.trick === 5
        ? `<h3>Round scores</h3><small>This round → Total</small>
      ${m.players
        .map(
          (p, i) =>
            `<div class="line rule"><span>${nameOf(i)} · ${i === m.contract ? p.taken + '/' + p.bid + ' ×2' : trickCount(p.taken)}${p.delta < 0 ? ' · Missed bid' : p.edge ? ' · Deck bonus +' + p.edge : ''}</span>
          <b>${signed(p.delta)} → ${p.points}</b></div>`,
        )
        .join('')}`
        : `<small>${m.winner === m.seat ? 'You start the next trick.' : nameOf(m.winner) + ' starts the next trick.'}</small>`
    }
    ${
      !m.seat
        ? btn(
            'move:next',
            m.trick === 5 ? (m.deal === 3 ? 'See results' : 'Next round') : 'Next trick',
            'wide goldbtn',
          )
        : m.players[0].offline
          ? '<p>Waiting for the host to reconnect.</p>'
          : m.trick < 5
            ? '<p>Waiting for the next trick…</p>'
            : '<p>Waiting for the host to continue…</p>'
    }`;
}
function table(me) {
  return `<div class="line">${roundInfo()}${btn('seats', 'Scores', 'small')}</div>
    <div class="status"><div class="kozum">${suit(m.koz)}
    <div><small>Trump</small><strong>${suitNames[m.koz]}</strong></div></div>
    <div class="table-contract">${m.contract < 0 ? '<small>No bid</small><b>+10 per trick</b>' : '<small>Lead bidder · Bid ' + m.players[m.contract].bid + '</small><b>' + nameOf(m.contract) + ' ×2</b>'}</div></div>
    ${me.held.length || me.edge ? `<div class="row wrap pvp-row">${jokerList(me.held)}<small>${me.delta < 0 ? 'Missed bid · No bonus' : 'Deck bonus +' + me.edge + '/4' + (me.edge === 4 ? ' · Max' : '')}</small></div>` : ''}
    ${spread()}
    ${m.phase === 'play' ? playArea(me) : reveal()}`;
}

function hiddenCards() {
  return `<div class="hidden-cards row">
    <span class="hidden-stack">${'<span class="cache-back" aria-hidden="true"></span>'.repeat(4)}</span>
    <span><b>4 hidden cards</b><small>Only the winner sees them.</small></span>
  </div>`;
}
function cachePrompt(me) {
  const { take, give, ids, hint, prompt, row } = swapView(m, swaps);
  return `<div class="private-hand">
    <small class="gold">You won the bid · ${trickCount(me.bid)}</small>
    <h2>Swap up to 4 cards</h2>
    <p>Only you can see these cards. Choose trump next.</p>
    <small class="take-label">Table · Take ${take}</small>
    <div class="peek cache-pool">${row(true)}</div>
    <small class="give-label">Your hand · Give ${give}</small>
    <div class="peek cache-pool">${row(false)}</div>
    ${mirrorNote([...m.cache, ...m.hand])}
    <small role="status">${hint}</small>
    ${btn('bury', prompt, 'wide goldbtn', !ids)}
  </div>`;
}
function promptFor(me) {
  if (m.phase === 'cache' && m.contract === m.seat) return cachePrompt(me);
  const countCards = (s) => {
    const n = m.hand.filter((c) => hasSuit(c, s)).length;
    return n === 1 ? '1 card' : n + ' cards';
  };
  const bidding = m.phase === 'bid' && !me.ready,
    choosing = m.phase === 'koz' && m.seat === m.turn;
  const title = bidding
    ? 'How many tricks can you win?'
    : m.phase === 'cache'
      ? nameOf(m.turn) + ' is choosing cards'
      : choosing
        ? 'Choose the trump suit'
        : m.phase === 'koz'
          ? nameOf(m.turn) + ' is choosing the trump suit'
          : me.bid
            ? 'Your secret bid · ' + me.bid
            : 'You passed · Waiting for bids';
  return `<h2>${title}</h2>${roundInfo()}
    <div class="peek bid-cards">${sortCards(m.hand, 'suit').map(card).join('')}</div>
    ${mirrorNote(m.hand)}
    <div class="row wrap">${jokerList(me.held)}</div>
    ${['bid', 'cache'].includes(m.phase) ? hiddenCards() : ''}
    ${m.phase === 'cache' ? '<p class="gold bid-help">' + objective() + '</p>' : ''}
    ${
      bidding
        ? `<div class="row bids">${[1, 2, 3, 4, 5].map((n) => btn('move:bid:' + n, n + `<small>+${20 * n} / −${20 * n}</small>`, 'goldbtn bid-value', false, 'Bid ' + n + ' · Win ' + 20 * n + ' or lose ' + 20 * n)).join('')}</div>
      ${btn('move:bid:0', 'Pass · +10 per trick · No penalty', 'wide pass')}
      <p class="bid-help">Win the secret bid to see the hidden cards. Swap up to 4, pick trump and lead. Tied bids go to the earlier seat.</p>
      <p class="bid-help">Meet the winning bid for the points shown, plus 2 per extra trick. Miss it and lose the amount shown.</p>
      <p class="bid-help">Defenders earn 10 per trick. If all pass, skip the draw and rotate who plays first.</p>`
        : ''
    }
    ${
      choosing
        ? `<div class="row bids pick-suit">${SUITS.map((s) => btn('move:koz:' + s, suit(s) + '<small>' + suitNames[s] + '</small><small>' + countCards(s) + '</small>', '', false, suitNames[s])).join('')}</div>
      <p>Pick the suit that beats all others. The highest trump wins the trick. The last matching card wins a tie.</p>`
        : ''
    }
    ${m.phase === 'koz' ? `<p class="bid-help gold">${m.contract < 0 ? 'Everyone passed. ' + (choosing ? 'You lead' : nameOf(m.turn) + ' leads') + ' this round. Everyone earns 10 points per trick.' : objective()}</p>` : ''}
    ${roster()}`;
}

function draw() {
  clearTimeout(timer);
  if (advance && !m.seat && m.phase === 'reveal' && m.trick < 5) {
    timer = setTimeout(function step() {
      if (modal.open || document.hidden) {
        timer = setTimeout(step, 1200);
        return;
      }
      if (!pending && m?.phase === 'reveal') {
        pending = true;
        connection.send({ type: 'next' });
      }
    }, 3000);
  }
  const me = m.players[m.seat],
    phase = m.phase,
    host = !m.seat;
  app.className = 'masa';
  const onFelt = phase === 'play' || phase === 'reveal';
  const start = top('Room · ' + esc(code), 'leave') + `<section class="center${onFelt ? ' on-felt' : ''}">`;
  let content = '';
  if (phase === 'lobby')
    content = `<h1 class="code" aria-label="Room code ${esc(code)}">${esc(code)}</h1>
    ${btn('invite', 'Copy invite link', 'small')}<h3>Players · ${m.players.length}/6</h3>${roster()}
    ${host && m.players.length === 1 ? '<p class="inline-note">Invite a friend or add a bot to get started.</p>' : ''}
    ${host ? btn('bot', '+ Add bot', 'wide', m.players.length >= 6) + btn('move:start', 'Start game', 'goldbtn wide', m.players.length < 2) : '<p>Waiting for the host to start the game…</p>'}`;
  else if (phase === 'end') {
    const best = ranking()[0];
    content = `<h1>${ranking()[1].points === best.points ? 'It’s a tie!' : best === me ? 'You won!' : esc(best.name) + ' won!'}</h1>
    <small>Round scores · Final score</small>
    ${ranking()
      .map(
        (p, i) =>
          `<div class="line rule"><span>${rank(p)}. ${avatar(p)} ${esc(p.name)}${p === me ? ' · You' : ''}<small>${esc(p.history?.map(signed).join(' · ') || '')}${p.edgeHistory?.some(Boolean) ? ' · Includes +' + p.edgeHistory.reduce((a, b) => a + b, 0) + ' from deck bonuses' : ''}</small></span><b>${esc(p.points)}</b></div>`,
      )
      .join('')}
    ${btn('again', (me.again ? 'Cancel rematch' : 'Rematch') + ' · ' + m.players.filter((p) => p.again).length + '/' + m.players.length, 'wide goldbtn')}${btn('share', 'Copy results', 'wide')}${btn('exit', 'Main menu', 'wide')}`;
  } else {
    content = onFelt ? table(me) : promptFor(me);
  }
  if (!host && m.players[0].offline && ['bid', 'cache', 'koz', 'play'].includes(phase))
    content += '<p class="gold">The host disconnected. Waiting for them to rejoin.</p>';
  if (host && ['play', 'bid', 'cache', 'koz'].includes(phase))
    m.players.forEach((p, i) => {
      if (p.offline && (phase === 'play' || (phase === 'bid' ? !p.ready : m.turn === i)))
        content += btn('auto:' + i, 'Let a bot play until ' + esc(p.name) + ' returns', 'wide');
    });
  app.innerHTML = start + content + '</section>';
}
export function masaAction(a, n, k, p, save, home) {
  if (a === 'host' || a === 'join') {
    const name = /** @type {HTMLInputElement} */ ($('player')).value.trim();
    code = a === 'join' ? /** @type {HTMLInputElement} */ ($('room')).value.trim().toUpperCase() : '';
    if (!name) return toast('Enter your name.');
    if (a === 'join' && !/^[A-Z]{4}$/.test(code)) return toast('Enter the four-letter room code.');
    p.name = name;
    save();
    error = '';
    app.innerHTML = top('Connecting…', 'exit') + '<section class="center">Setting up the room…</section>';
    connection = connect(lan, code, { name, color: p.color, changes: p.changes }, (msg) => {
      pending = false;
      if (msg.closed || (msg.error && !m)) {
        const reason = error || msg.error || 'The room has closed.';
        const prev = code;
        if (
          (!msg.error || (msg.error.includes('Room not found') && !m)) &&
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
        if (m.phase !== 'cache') swaps = [];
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
        } else if (m.phase === 'lobby' || m.phase === 'bid')
          sessionStorage.removeItem('bataktro.result.' + code);
        if (m.phase === 'reveal' && old?.phase !== 'reveal') tone(m.winner === m.seat ? 880 : 440, 0.35);
        else if (m.phase === 'play' && m.table.length && m.table.length > (old?.table.length || 0))
          tone(340 + m.table.length * 75);
        draw();
        if (m.table.length && m.table.length > (old?.table.length || 0)) {
          const landed = app.querySelector('.trick-order li:nth-child(' + m.table.length + ') .paper');
          const last = m.table.at(-1);
          const before = leader(m.table.slice(0, -1), m.koz)?.card;
          const cut = before && suitOf(last.card, m.koz) === m.koz && suitOf(before, m.koz) !== m.koz;
          if (last.card.copied) flash(landed, 'mirror', false, 130);
          else if (cut) flash(landed, 'trump', false, 130);
          else if (before?.rank === last.card.rank && leader(m.table, m.koz) === last)
            flash(landed, 'match', false, 130);
          landed?.classList.add('landed');
        }
        if (m.phase === 'reveal' && old?.phase === 'play' && m.winner === m.seat)
          flash(app.querySelector('.trick-order .leading .paper'), 'win', false, 285);
      }
    });
    return;
  }
  if (a === 'leave')
    return dialog(
      'Leave this game?',
      `<p>${!m?.seat ? (lan && m.phase !== 'lobby' ? 'The room stays open for two minutes. To rejoin, open Multiplayer in this tab.' : 'Leaving will close the room for everyone.') : 'If the game is still in progress, you can rejoin with the room code in this tab.'}</p>${btn('exit', 'Leave game', 'vermilion wide')}`,
    );
  if (a === 'exit') {
    modal.close();
    closeRoom();
    home();
    return;
  }
  if (a === 'pace') {
    advance = !advance;
    return draw();
  }
  if (a === 'invite') return copy(link());
  if (a === 'share') return copy(share());
  if (a === 'seats') return dialog('Scores', roster());
  if (!connection || pending) return;
  let msg;
  if (a === 'buryCard' && m?.cache) {
    swaps = toggleSwap(m, swaps, n);
    draw();
    const selected = app.querySelector('[data-go="buryCard:' + n + '"]');
    if (selected instanceof HTMLButtonElement) {
      touchCard(selected, selected.classList.contains('take'));
      selected.focus({ preventScroll: true });
    }
    return;
  }
  if (a === 'bury' && m?.cache) {
    const { ids } = swapPlan(m, swaps);
    if (ids) msg = { type: 'bury', value: ids };
  }
  if (a === 'again') msg = { type: 'again' };
  if (a === 'move') msg = { type: n, value: n === 'bid' ? Number(k) : k };
  if (['bot', 'remove', 'auto'].includes(a)) msg = { type: a, value: Number(n) };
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
