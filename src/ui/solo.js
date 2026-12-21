import { circuit } from '../core/blinds.js';
import {
  bossHint,
  wardenRule,
  crews,
  deckName,
  progress,
  place,
  limit,
  flightName,
  bondText,
} from '../core/flight.js';
import { capacity } from '../core/run.js';
import { secondChapter, invitation, homecoming, crewStrip, playNote } from './expedition.js';
// @ts-check
import './ihale.css';
import { sealed, mirrorRule } from './auction.js';
import { destination, crew, dawnDuel, tellLine } from '../core/voyage.js';
import { badge, pinButton } from './pins.js';
import { caught, pin, hasSkill } from '../core/rivalry.js';
import { lostMemory, voice, relic } from '../core/fables.js';
import { keeper } from './keepers.js';
import { gate, company, landscape } from './world.js';
import { nightNo, rays, goalText, rayPrize } from './journey.js';
import { styles, carriedCard } from '../core/career.js';
import './shop.css';
import { token } from './tokens.js';
import { SUIT_SYMBOL, hasSuit, SUITS, ENHANCEMENTS, rankLabel, sortCards } from '../core/cards.js';
import { HANDS } from '../core/evaluate.js';
import { jokers, price } from '../core/jokers.js';
import { loadout, craftLimit, pvpText } from '../core/pvp.js';
import { canEquip, apply, build, points } from '../core/destem.js';
import {
  payout,
  gift,
  labSeal,
  inDuel,
  bonusGoal,
  openingGoal,
  bonusLevel,
  freeRoll,
  binding,
  mustBid,
  minimum,
  rescueCard,
  canCounter,
  canScan,
  scanCost,
  risk,
  traits,
  perkOptions,
  perkLimit,
  bonus,
  penalty,
  bids,
  defend,
  defensePay,
  stopped,
  stopBonus,
  bosses,
  deckOf,
  stages,
  services,
  options,
  finalPicks,
  trophyAvailable,
  picks,
} from '../core/run.js';
import {
  btn,
  card,
  multiplierLine,
  dialog,
  enh,
  esc,
  fmt,
  jokerList,
  suit,
  suitNames,
  winReason,
  top,
  avatar,
} from './common.js';

const swaps = (s) => s.discardsLeft + (s.discardsLeft === 1 ? ' swap' : ' swaps');
const tricks = (n) => n + (n === 1 ? ' trick' : ' tricks');

const seals = (n = 0) => (n < 3 ? '◆ ' + n + '/3' : '◆ ' + n + ' seals');
export const title = (r) =>
  r.flight
    ? progress(r) + ' · ' + deckName(r)
    : (r.round?.escape?.name ??
      (r.endless && r.step >= 18
        ? 'Endless · Blind ' + Math.max(1, r.step - 17)
        : `Night ${1 + Math.floor(r.step / 3)}/6 · ${stages[r.step % 3]}`));
function frostLine({ a, b, joined, draw }) {
  const face = (c) => rankLabel(c.rank) + SUIT_SYMBOL[c.suit] + '︎';
  return (
    '<div class="frost-line"><b>Rime</b> <i>' +
    face(a) +
    '</i> + <i>' +
    face(b) +
    '</i> → <strong>' +
    face(joined) +
    '</strong> · Draw ' +
    face(draw) +
    '</div>'
  );
}
export function bidding(r) {
  const { round: s } = r;
  const { held } = deckOf(r);
  const rival = s.rival;
  const rivalName = crew(s)[rival.seat];
  const d = destination(place(r));
  const upgrades = Object.entries(r.levels)
    .map(([id, n]) => btn('hands', HANDS[id].name + ' · Lv. ' + n, 'tag fal'))
    .join('');
  const first = sortCards(s.hand, 'suit')
    .map((c, i) => `<span class="${c.frozen ? 'frozen' : ''}" style="--i:${i}">${card(c)}</span>`)
    .join('');
  const choices = Array.from({ length: 8 - rival.bid }, (_, i) => {
    const n = rival.bid + i + 1;
    const gain = bonus[n] * (held.includes('ihale') ? 2 : 1) + (hasSkill(r, 2) ? 3 : 0);
    return btn(
      'bid:' + n,
      `<strong>${n}</strong><small>+${gain}</small><small>−${penalty[n]}</small>`,
      i === 0 ? 'goldbtn' : '',
      false,
      `Bid ${n} tricks · Earn ${gain} or lose ${penalty[n]} coins${mustBid(r) ? ' and the gate' : ''}`,
    );
  }).join('');
  return `${top(r.flight ? title(r) : (r.daily ? 'Daily · ' : '') + nightNo(r.step) + ' · ' + stages[r.step % 3])}
 <section class="expedition">
  <div class="poster">
   <div class="threshold">${r.step ? landscape(place(r)) : gate(0)}${company(place(r), rival.seat)}</div>
   <div class="chapter">
    ${btn('atlas', r.flight ? 'Route · ' + r.flight.focus + ' Focus ↗' : rays(r.cleared) + 'Meet rivals ↗', 'text route-link')}
    <h1>${d.place}</h1>
    <p>${r.flight && r.step === 0 ? crews[r.flight.deck][2] : r.step === 0 ? d.story : `<b>${rivalName}${d.index === 5 && rival.seat === 1 ? ' the Golden Beagle' : ''}</b> “${voice(place(r), rival.seat)}”`}</p>
    <small class="read-rival">${rivalName} · ${tellLine(place(r), rival.seat)}</small>
    ${r.step === 0 && r.echo ? '<small class="gold">' + (deckName(r) || styles[r.style][0]) + ' · ' + HANDS[r.echo].name + ' Lv. ' + r.levels[r.echo] + ' from last run</small>' : ''}
    ${pin(r.pin) ? '<small class="rival-promise">◆ ' + pin(r.pin).name + ' · ' + pin(r.pin).desc + '</small>' : ''}
    ${circuit(r) && r.boss ? '<small class="challenge-rule">' + wardenRule(r) + '</small>' : s.spy ? '<small>Two marked rivals. Catch either for +3 ¤ and a swap. A second catch refills a swap.</small>' : s.hunt ? '<small>One mark per rival. Each capture gives +1 combo level' + (r.daily || r.dev ? '.' : ' and their pin.') + '</small>' : r.step > 0 ? '<small class="rival-promise">Marked card · +3 ¤ on clear if you defend or meet bid.</small>' : ''}
   </div>
  </div>
  <section class="bid-book">
   <div class="objective"><div><small>Score to open</small><strong>${fmt(s.target)}</strong></div>
    <div><small>Tricks</small><strong>8</strong></div><div><small>Side swaps</small><strong>${s.discardsLeft}</strong></div>
    <div><small>Purse</small><strong>${r.money} ¤</strong></div></div>
   ${s.hunt ? '<b class="hazard">Hunt · Clear on defense or meet your bid to keep upgrades.</b>' : inDuel(r) ? '<b class="hazard">Showdown · Beat ' + rivalName + ' on tricks. ' + (r.showdown.binding ? 'Any bid you make must hold.' : 'Win +1 Vault pick.') + '</b>' : goalText(r) ? '<b class="hazard">' + goalText(r) + (r.flareAt === r.step || inDuel(r) ? '' : ' → +1 level') + '</b>' : ''}
   ${!circuit(r) && dawnDuel(r) ? `<strong class="final-oath">Beat ${rivalName} in suns · 1 per trick, 3 for the last. Ties lose.</strong>` : ''}
   ${binding(r) && !inDuel(r) && r.boss !== 'zor' ? `<div class="oath">Two missed bids. Meet your next bid or pass.${r.seals >= 3 ? btn('redeem', 'Lift rule · 3 seals', 'small') : ''}</div>` : r.broken ? '<small>Missed bid · Raise needs ' + minimum(r, true) + ' wins. Pass needs ' + minimum(r, false) + '.</small>' : ''}
   ${openingGoal(r) ? '<b class="hazard">Win 2+ tricks. Extra Vault pick at 2,400 if you defend or meet bid.</b>' : !r.broken && !r.boss && minimum(r, false) > 1 ? '<small>Win at least ' + minimum(r, false) + ' tricks to clear.</small>' : ''}
   ${circuit(r) && r.boss ? `<p class="mission-note"><b>♛ ${bosses[r.boss][0]}</b> · Win 3+ tricks. ${r.boss === 'dawn' ? 'Meet any bid you make. Win on suns.' : 'Meet your bid or pass and beat ' + rivalName + '.'}</p>` : r.boss ? `<p class="mission-note"><b>♛ ${bosses[r.boss][0]}</b> · ${r.broken && !binding(r) ? '' : `Win ${minimum(r, false)}+ tricks. `}${r.flight ? wardenRule(r) : bosses[r.boss][1]}${bonusGoal(r) ? ' Free reroll at ' + fmt(bonusGoal(r)) + ' points.' : ''}</p>` : ''}
   ${r.style !== 'classic' ? '<small>' + styles[r.style][0] + ' · ' + (r.style === 'pair' ? 'Pair Lv. ' + r.levels.PAIR + ' · Two Pair Lv. ' + r.levels.TWO_PAIR + ' · High Card scores half.' : styles[r.style][1]) + '</small>' : ''}
   <div class="line hand-label"><b class="${s.lab ? 'delivery' : ''}"><span>Your hand</span>${
     s.lab
       ? (r.step ? ' · Lab ' : ' · Vault ') +
         s.hand
           .filter((c) => c.id === s.lab)
           .map((c) => rankLabel(c.rank) + SUIT_SYMBOL[c.suit])
           .join('')
       : ''
   }</b>${btn('hands', 'Combos ↗', 'text gold')}</div>
   ${s.frost ? frostLine(s.frost) : ''}
   <div class="deal-eight">${first}</div>
   ${mirrorRule(s.hand)}
   <div class="loadout-controls">
   ${held.length || upgrades ? `<details class="loadout"><summary>${held.length} Joker${held.length === 1 ? '' : 's'} · ${Object.keys(r.levels).length} upgrade${Object.keys(r.levels).length === 1 ? '' : 's'}</summary><div class="perks">${jokerList(held)}${upgrades}</div></details>` : ''}
   ${canScan(r) ? btn('scan', 'Sidecard · ' + (scanCost(r) ? scanCost(r) + ' ¤' : 'Free'), 'text gold', !!scanCost(r) && r.money < scanCost(r), 'Pick another Sidecard') : ''}</div>
   <div class="blind-loot">
     <div>${sealed()}<span><b>Win the bid</b>Take 0–4 here.<br>Pick trump.</span></div>
     ${btn('sideInfo', card(s.side) + '<span><b>Sidecard</b>Joins every<br>trick you win.</span>', 'bare', false, 'How does the Sidecard work?')}
   </div>
   <div class="rival-raise"><h2>${rivalName} bids ${rival.bid}</h2><span>${mustBid(r) ? 'Binding bids' : 'Raise to lead'}</span></div>
   <div class="duel-line"><span id="bid-risk">${mustBid(r) ? 'Miss a bid and lose the gate.' : 'Beat ' + rivalName + ' on tricks to win a seal'}</span> <b>${seals(r.seals)}</b></div>
   <div class="offer-row"><div><strong>Bid</strong><small>Win ¤</small><small>Miss ¤</small></div>${choices}</div>
   ${btn('bid:0', `<strong>Pass</strong><span>${circuit(r) && r.boss ? (r.boss === 'dawn' ? 'Beat Vesper in suns' : 'Take more tricks than ' + rivalName) : 'Stop ' + rivalName + ' for +' + stopBonus + ' ¤'}<br>Earn 1 ¤ per trick</span>`, 'pass-bid wide')}
  </section>
 </section>`;
}

function cardLabel(id) {
  const [base, copy] = id.split('#');
  return (
    suit(base[0]) +
    rankLabel(/** @type {import('../core/cards.js').Rank} */ (Number(base.slice(1)))) +
    (copy ? ' · Copy ' + esc(copy) : '')
  );
}

function product(r, i, full, size) {
  const current = r.offers[i];
  const o = current || r.purchased?.[i];
  if (!o) return '<div class="sold">Bought ✓</div>';
  const h = HANDS[o.id];
  const level = (r.levels[o.id] || 1) + Number(!!current);
  const crafted =
    o.kind === 'boost' ? ENHANCEMENTS[o.value]?.name : o.kind === 'suit' ? suitNames[o.value] : '';
  const [name, desc] =
    o.kind === 'joker'
      ? [jokers[o.id][0], jokers[o.id][2]]
      : h
        ? [h.name, 'Lv. ' + level + ' · +' + h.levelChips + ' chips · +' + h.levelMult + ' multiplier']
        : [
            services[o.kind],
            o.cardId
              ? cardLabel(o.cardId) + (crafted ? ' → ' + crafted : '')
              : {
                  suit: 'Pick a new suit and a card. Draw it next gate.',
                  boost: 'Choose a power and a card. Draw it next gate.',
                  copy: 'Pick a card to copy. Draw the copy next gate.',
                  remove: 'Pick a card to remove from your deck.',
                }[o.kind],
          ];
  const art = token(o.kind === 'joker' ? o.id : o.kind);
  if (!current) {
    const sold = o.kind === 'joker' && !deckOf(r).held.includes(o.id);
    return `<div class="sold">${art}<strong>${name}</strong><span>${desc}</span><b>${sold ? 'Sold' : o.traded ? '✓ Traded' : '✓ Bought'} · ${o.seal ? '1 seal' : o.price ? o.price + ' ¤' : 'Free'}</b></div>`;
  }
  let reason = '';
  const replace = o.kind === 'joker' && full;
  if (replace) reason = 'Replace…';
  else if (o.kind === 'remove' && size <= 40) reason = 'Keep at least 40 cards';
  else if (o.kind === 'copy' && size >= 60) reason = '60 cards max';
  else if (!gift(r, i) && !labSeal(r, i) && r.money < o.price) reason = o.price - r.money + ' ¤ short';
  return btn(
    'buy:' + i,
    `<small>${r.flight && o.id === crews[r.flight.deck][4] ? deckName(r) + ' link' : ['Joker', 'Joker', 'Upgrade · This run', 'Card Lab'][i]}</small>
    ${art}<strong>${name}</strong><span>${desc}</span>
    <b>${gift(r, i) ? 'Take free' : labSeal(r, i) ? 'Use 1 seal' : o.price + ' ¤'}${reason ? '<em>' + reason + '</em>' : ''}</b>`,
    'item item' + i + (gift(r, i) ? ' starter-gift' : ''),
    !!reason && !replace,
  );
}

export function inspectOffer(r, i) {
  const o = r.offers[i];
  const hand = HANDS[o.id];
  const held = deckOf(r).held;
  const full = !hand && held.length >= capacity(r);
  const next = r.levels[o.id] || 1;
  const example =
    jokers[o.id] &&
    {
      cay: 'A multiplier of 2 becomes 6.',
      kibrit: 'Spend both starting swaps to add 40 chips.',
      dolmus: 'Five cards in a row all score. A single pair only scores two.',
      merdiven: 'Aces can sit below 2 or above K. Matching suits also work.',
      kale: 'Two 4s and two 9s work. Three 4s and two 9s work too.',
      aga: 'Two scoring Hearts with Hearts as trump add 8 to your multiplier.',
      son: 'This only helps on the last scheduled trick.',
      gok: 'Look for ♠ ♥ ♦ ♣ among the four cards and the Sidecard.',
      nazar: 'The Sidecard and cards played by rivals count too.',
      simit: 'A single King or two matching 8s qualify. Three 8s do not.',
      lale: 'A pair of Queens adds 50 chips.',
      yildiz: 'A multiplier of 7 becomes 14.',
      ihale: 'Bid two and win two for 6 ¤ instead of 3 ¤.',
      fincan: 'Three matching numbers work. Two pairs work too.',
    }[o.id];
  const info = hand
    ? `<p>${hand.name} · Lv. ${next} → ${next + 1}</p><p>${hand.chips + (next - 1) * hand.levelChips} × ${hand.mult + (next - 1) * hand.levelMult} → <b class="gold">${hand.chips + next * hand.levelChips} × ${hand.mult + next * hand.levelMult}</b></p><p>Applies for the rest of this run.</p>`
    : `<p>${jokers[o.id][2]}</p><p class="gold">${example}</p>${r.flight && o.id === crews[r.flight.deck][4] ? bondText(r) : ''}`;
  dialog(
    hand ? 'Upgrade combo' : jokers[o.id][0],
    info +
      (full
        ? `<p>All ${capacity(r)} slots are full. Trade one Joker toward the ${o.price} ¤ price. You have ${r.money} ¤.</p>` +
          held
            .map((id) => {
              const diff = o.price - Math.floor(price(id) / 2);
              return btn(
                'replace:' + i + ':' + id,
                token(id) + 'Replace ' + jokers[id][0] + ' · Pay ' + diff + ' ¤',
                'wide exchange',
                diff > r.money,
              );
            })
            .join('')
        : gift(r, i)
          ? '<p>Choose one free Joker. The other stays in the shop at its regular price.</p>' +
            btn('purchase:' + i, 'Take ' + jokers[o.id][0] + ' free', 'wide goldbtn')
          : `<p>Balance after purchase · ${r.money - o.price} ¤</p>` +
            btn('purchase:' + i, 'Buy · ' + o.price + ' ¤', 'wide goldbtn', r.money < o.price)) +
      btn('close', 'Cancel', 'text wide'),
  );
}
function defenseLine(s) {
  return `${crew(s)[s.contract]} ${s.taken[s.contract]}/${s.promise} · Your tricks ${s.taken[0]}${stopped(s) ? ' · Stopped +' + stopBonus + ' ¤' : ''}`;
}
export function shop(r) {
  const { held, cards } = deckOf(r);
  const { interest, wager, total } = r.reward;
  const duel = r.duels?.[r.step];
  const last = r.lastHand;
  const outcome = r.round.escape?.foe
    ? 'Rematch won'
    : r.round.escape?.exact
      ? 'One trick · Key stolen'
      : r.round.escape?.glass
        ? 'Last trick won'
        : r.round.escape
          ? r.round.escape.hits + '/' + r.round.escape.pattern.length + ' matched'
          : defend(r.round)
            ? 'Defense +' + wager + ' ¤' + (stopped(r.round) ? ' (incl. +' + stopBonus + ' stop)' : '')
            : !r.bid
              ? 'Passed'
              : wager > 0
                ? 'Bid met +' + (wager + (r.reward.pinPay || 0)) + ' ¤'
                : 'Bid missed −' + Math.abs(wager) + ' ¤';
  const victory =
    r.broken && !r.round.escape ? 'Gate clear · Bid lost' : destination(place(r)).place + ' cleared!';
  const chapter = secondChapter(r);
  const history = `<div class="line shop-win">${last?.table ? btn('history', 'Last trick · ' + (last.score ? last.name + ' +' + fmt(last.score) : crew(r.round)[last.winner] + ' won') + ' ↗', 'text') : ''}<b class="${wager < 0 ? 'red' : 'gold'}">${outcome}</b></div>`;
  const sign = `<span class="shop-victory">${duel ? keeper(place(r), duel.rival) : ''}<span>${victory}<small>${title(r)}${r.reward.gate ? ' · Fire +' + r.reward.gate + ' ¤' : ''}</small></span></span>
    <span class="shop-purse"><span>Shop<small>Jokers · ${held.length}/${capacity(r)}</small></span> <span class="money">${r.money} ¤</span></span>`;
  return `${top(sign)}<section class="shop">
    <div class="shop-ledger">
    ${r.money < 0 ? '<small>Debt · Future earnings repay this balance. Free picks and seals still work.</small>' : ''}
    ${duel ? `<div class="duel-result"><b>You ${duel.you} – ${duel.them} ${crew(r.round)[duel.rival]}</b><span>${duel.you > duel.them ? 'Seal won · ' : ''}${seals(r.seals)}</span></div>` : ''}
    ${chapter}
    ${r.reward.relic ? `<small class="reward-line">${relic(r.step).name} · ${HANDS[r.reward.relic].name} ↑ Lv. ${r.levels[r.reward.relic]}<br>${relic(r.step).memory}</small>` : r.broken ? `<small class="reward-line">${!r.flight && lostMemory(r) ? relic(r.step).name + ' lost · ' : 'Missed bid · '} ${binding(r) ? 'Next raise must succeed. Pass to reset.' : 'Your next raise needs one extra win. Pass and clear to reset.'}</small>` : ''}
    ${r.round.yielded ? '<small class="reward-line">Gave the last ' + tricks(r.round.yielded) + ' to ' + crew(r.round)[r.round.contract] + '.</small>' : ''}
    ${r.reward.blind === 0 ? '<small class="red">No gate pay, interest or bonus coins</small>' : ''}
    ${
      r.round.escape
        ? `<small class="reward-line">Escape +${r.reward.blind} · Loot +${r.reward.loot} · Perfect +${r.reward.clean} · Total +${total} ¤${r.reward.trailLevel ? ' · ' + HANDS[r.reward.trailLevel].name + ' ↑' : ''}</small>`
        : `<details class="receipt"><summary>${fmt(r.round.score)} / ${fmt(r.round.target)} points · ${total >= 0 ? '+' : ''}${total} ¤</summary>
    ${chapter ? history : ''}
    <div class="dealt-scores">${crew(r.round)
      .map((name, i) => `<span>${keeper(place(r), i)}${name} <b>${r.round.taken[i]}</b></span>`)
      .join('')}</div>
    <small>Blind +${(r.reward.blind ?? 3 + (r.step % 3)) - (r.reward.pot || 0)}${r.reward.pot ? ' · Pot +7' : ''}${r.reward.gate ? ' · Fire +' + r.reward.gate : ''}${r.reward.bounty ? ' · Capture +3' : ''} · Unused tricks +${r.reward.spare ?? r.round.handsLeft} · Interest +${interest} ${r.reward.stake ? '· Bonus Trick −' + r.reward.stake + ' ' : ''}· ${defend(r.round) ? 'Defense' : 'Bid'} ${wager > 0 ? '+' : ''}${wager}${r.reward.pinPay ? ' · Blitz +3' : ''}</small>
    <small>${defend(r.round) ? defenseLine(r.round) : 'Bid · ' + bids[r.bid]} · Tricks played · ${r.round.handsPlayed}</small>
    </details>`
    }
    ${r.press ? `<p class="press-award">Bonus Trick ${r.press.won ? 'won' : 'lost'} · ${r.press.won ? HANDS[r.press.id].name + ' Lv. ' + bonusLevel(r) : '−' + r.reward.stake + ' ¤'}</p>` : ''}
    ${r.endless ? btn('quit', 'End run · Open Vault', 'text gold') : ''}
    ${chapter && !r.round.escape ? '' : history}
    ${duel?.newPin != null ? '<div class="pin-drop">' + badge(duel.newPin, 'Next run · ') + '</div>' : ''}
    ${duel?.unlockedPins?.length > 1 ? '<small class="gold">Pins collected · ' + duel.unlockedPins.map((id) => pin(id).name).join(' · ') + '</small>' : ''}
    ${r.reward.pinPay ? '<small class="gold">Bid includes Blitz +3 ¤</small>' : ''}
    ${r.reward.gift ? `<b class="welcome-gift">${r.round.escape?.glass && !r.refresh ? 'Glass picks · Choose one free Joker' : 'Pick one free Joker before leaving'}</b>` : ''}
    ${r.round.hunt ? '<small class="gold">Hunt · ' + (r.reward.hunt?.length ? r.reward.hunt.map((id) => HANDS[id].name + ' +1').join(' · ') : 'No levels earned') + '</small>' : ''}
    ${r.reward.challenge ? '<b class="welcome-gift">2,400 reached · +1 permanent Vault pick</b>' : ''}
    ${r.reward.trophy ? (trophyAvailable(r) ? (options(r).length ? btn('trophy', 'Keep an upgrade &amp; play on', 'goldbtn showdown-prize') : '<b class="welcome-gift">Extra pick saved for the Vault</b>') : btn('trophy', 'Saved to My deck · Review pick', 'showdown-prize')) : ''}
    ${r.reward.bounty ? '<small class="gold">Captured ' + crew(r.round)[caught(r.round)[0].seat] + '’s card · +3 ¤</small>' : ''}
    </div>
    <div class="shop-stock"><div class="grid">${r.offers.map((_, i) => product(r, i, held.length >= capacity(r), cards.length)).join('')}</div>
    <div class="line rule"><b>Jokers · ${held.length}/${capacity(r)}</b>${btn(!freeRoll(r) && r.seals >= 3 ? 'order' : 'reroll', freeRoll(r) ? 'Free reroll · 3× score' : r.seals >= 3 ? 'Order a Joker · 3 seals' : 'Reroll · ' + (5 + r.refresh) + ' ¤', 'small', !freeRoll(r) && !(r.seals >= 3) && r.money < 5 + r.refresh)}</div>
    <div class="row wrap">${
      held
        .map((id) =>
          btn(
            'sellAsk:' + id,
            token(id) +
              '<span>' +
              jokers[id][0] +
              ' <span>Sell ' +
              Math.floor(price(id) / 2) +
              ' ¤</span></span>',
            'tag',
            false,
            'Sell ' + jokers[id][0] + ' · ' + Math.floor(price(id) / 2) + ' ¤',
          ),
        )
        .join('') || '<small>No Jokers yet.</small>'
    }</div>
    </div>
  </section><div class="foot shop-foot">${btn('runDeck', 'Deck · ' + cards.length)}${crewStrip(r, true)}${btn('gate', '<span class="gate-icon">' + gate(r.flight ? place(r) : r.step + 1) + '</span>Open portal →', 'goldbtn open-gate')}</div>`;
}

export function service(r, i) {
  const o = r.offers[i];
  const notes = {
    copy: 'Choose a card to copy. Save the copy and its enhancements separately in the Vault.',
    remove: 'Choose a card to remove. Keep at least 40 cards in your deck.',
    boost: 'Pick an enhancement, then a card. It replaces any current enhancement.',
    suit: 'Pick a new suit, then a card.',
  };
  dialog(
    services[o.kind] + ' · ' + (labSeal(r, i) ? '1 seal' : o.price + ' ¤'),
    `<p>${notes[o.kind]}${o.kind === 'remove' ? '' : ' Your latest Lab edit starts in your next hand.'}</p>
    ${
      o.kind === 'boost'
        ? `<select aria-label="Card enhancement" id="value">${Object.keys(enh)
            .map((k) => `<option value="${k}">${ENHANCEMENTS[k].name} · ${enh[k]}</option>`)
            .join('')}</select>`
        : ''
    }
    ${
      o.kind === 'suit'
        ? `<select aria-label="New suit" id="value">${SUITS.map(
            (k) => `<option value="${k}">${suitNames[k]}</option>`,
          ).join('')}</select>`
        : ''
    }
    ${collection(deckOf(r).cards, 'service:' + i + ':')}`,
  );
}

export function collection(cards, prefix = '') {
  const sorted = sortCards(cards, 'suit');
  const powers = [...new Set(cards.map((c) => c.enhancement).filter(Boolean))];
  return (
    '<div class="catalog">' +
    powers.map((k) => `<small>${ENHANCEMENTS[k].name} · ${enh[k]}</small>`).join('') +
    SUITS.map((s) => {
      const group = sorted.filter((c) => c.suit === s);
      if (!group.length) return '';
      return `<div class="suit-label">${suit(s)} ${suitNames[s]} · ${group.length}</div>
      <div class="collection">${group
        .map((c) => {
          const copy = c.id.includes('#') ? '<i aria-label="Copy">+</i>' : '';
          const item = card(c) + copy;
          const name =
            rankLabel(c.rank) +
            ' ' +
            suitNames[c.suit] +
            (copy ? ' copy' : '') +
            (c.enhancement ? ' ' + ENHANCEMENTS[c.enhancement].name : '');
          return prefix
            ? btn(prefix + c.id, item, 'bare', false, name)
            : `<div title="${name}">${item}</div>`;
        })
        .join('')}</div>`;
    }).join('') +
    '</div>'
  );
}

function edit(c) {
  if (c.kind === 'joker') return token(c.id) + jokers[c.id][0];
  if (c.kind === 'copy') return cardLabel(c.id);
  const action = {
    drop: 'Delete',
    remove: 'Remove from deck',
    boost: ENHANCEMENTS[c.value]?.name,
    suit: '→ ' + suitNames[c.value],
  };
  return cardLabel(c.id) + ' · ' + action[c.kind];
}

function explanation(c) {
  if (c.kind === 'joker') return jokers[c.id][2] + '<br>Multiplayer · ' + pvpText(c.id);
  if (c.kind === 'boost') return enh[c.value];
  if (c.kind === 'copy') return 'Save enhancements separately.';
  if (c.kind === 'drop' || c.kind === 'remove') return 'This also removes the card’s enhancements.';
  return 'Change this card’s suit.';
}

const same = (a, b) => a.id === b.id && a.kind === b.kind;
export function records(p, editable = true, picked = [], manage = false) {
  const { selected } = loadout(p.changes);
  return p.changes
    .map((c, i) => {
      if (picked.some((x) => same(x, c))) return '';
      return `<div class="line rule"><span>${edit(c)} · ${points(c)} ${points(c) === 1 ? 'pt' : 'pts'}
      ${['joker', 'boost'].includes(c.kind) ? '<small>' + explanation(c) + '</small>' : ''}</span>
      ${c.kind === 'joker' ? '' : `<div class="edits">${manage ? (selected.includes(c) ? '<small class="gold">PvP ✓</small>' : btn('pin:' + i, 'Prioritize for PvP', 'small')) : ''}${editable ? btn('undoAsk:' + i, 'Undo', 'small') : ''}</div>`}</div>`;
    })
    .join('');
}

export function inventory(p, r) {
  const { cards, held, budget } = build(p.changes);
  return `${top('My deck')}<section class="inventory"><div class="line">
    <h2>${cards.length} cards</h2><b class="gold">${budget} / 30 points</b></div>
    <p>40–60 cards · ${held.length}/3 Jokers · ${30 - budget} points left</p>
    ${r ? '<small>Edit your permanent deck in the Vault after this run.</small>' : ''}
    <small>Multiplayer uses your equipped Jokers and the first ${craftLimit} points of card changes. ${r ? '' : 'Prioritize the changes you want to use first.'}</small>
    ${records(p, !r, [], !r) || '<p>You start with a standard deck. Save card changes and Jokers in the Vault after a run.</p>'}
    ${btn('hands', 'Combo collection · ' + Object.keys(p.combos).length + '/9', 'wide')}
    ${pinButton(p)}
    <h3>Joker album · ${p.album.length}/${Object.keys(jokers).length}</h3>
    <small>Jokers you save in the Vault stay here. Equip up to 3 at once. Select a Joker to see its effect.</small>
    <div class="album">${Object.keys(jokers)
      .map((id) => {
        const active = held.includes(id),
          unlocked = p.album.includes(id);
        return `<div class="${unlocked ? '' : 'locked'}">${btn('joker:' + id, token(id) + jokers[id][0], 'bare')}
      ${unlocked ? btn('equip:' + id, active ? 'Unequip' : points({ kind: 'joker', id }) + ' pts · Equip', active ? 'small goldbtn' : 'small', !!r || (!active && !canEquip(p, id)), active ? 'Unequip and keep in the album' : 'Equip in deck') : '<small>Locked</small>'}</div>`;
      })
      .join('')}</div>
    ${btn('profile', 'Profile & backup', 'wide')}
    ${collection(cards)}
  </section>`;
}

function candidate(p, c, i, budget) {
  const stored = c.kind === 'joker' && !canEquip(p, c.id);
  const changes = stored ? p.changes : apply(p.changes, c);
  const delta = changes.reduce((sum, change) => sum + points(change), 0) - budget;
  let blocked = '';
  try {
    build(changes);
  } catch (e) {
    blocked = e.message;
  }
  const amount = stored
    ? 'To album'
    : delta === 0
      ? '0 pts'
      : delta < 0
        ? -delta + ' pts back'
        : delta + ' pts';
  return btn(
    'bank:' + i,
    `<span>${edit(c)}<small>${explanation(c)}</small>
    ${blocked ? '<small class="reason">' + esc(blocked) + '</small>' : ''}</span><b>${amount}</b>`,
    'wide goldbtn choice',
    !!blocked,
  );
}

function highlight(h) {
  if (!h) return '';
  const cards = [...h.table, { seat: 4, card: h.side }];
  return `<div class="trick-log best-trick"><small>Best trick · ${h.step < 18 ? 'Blind ' + (h.step + 1) : 'Endless ' + (h.step - 17)}</small>
    <h2>${HANDS[h.handType].name} · ${fmt(h.score)} points</h2>
    <div>${cards.map((t) => `<span class="${h.scoringIds.includes(t.card.id) ? 'shines' : 'dim'}">${destination(h.stop ?? h.step ?? 0).names[t.seat] || 'Sidecard'}${card(t.card)}</span>`).join('')}</div>
    <small>${fmt(h.chips)} chips × ${fmt(h.mult)} multiplier</small></div>`;
}
export function trophyDialog(r, p) {
  const i = r.picked.findIndex((c) => c.earlyAt === r.step);
  const { budget } = build(p.changes);
  dialog(
    'Vault prize',
    '<div class="vault"><p>Keep one upgrade in My deck and continue this run. This uses your extra pick. You keep any remaining retry and can still reach Endless.</p>' +
      (i < 0
        ? options(r)
            .map((c, index) => candidate(p, c, index, budget))
            .join('')
        : '<p>' + edit(r.picked[i]) + '</p>' + btn('unbank:' + i, 'Undo this pick', 'wide')) +
      btn('close', i < 0 ? 'Save the pick for later' : 'Continue', 'wide') +
      '</div>',
  );
}
export function banking(r, p) {
  const opts = options(r),
    n = Math.min(picks(r), opts.length);
  const { budget, held } = build(p.changes);
  const canRetry = r.round.status === 'lost' && r.round.others && r.retry && !finalPicks(r);
  const previous = records(p, true, r.picked);
  const wins = r.duels?.filter((x) => x && x.you > x.them).length || 0;
  const carry = build(p.changes).cards.find((c) => c.id === ((!r.daily && carriedCard(r)) || p.openingCard));
  const again = r.style === 'pair' ? 'classic' : 'pair';
  const echo = (!r.daily && r.cleared && r.highlight?.handType) || p.echo;
  const end = r.round.history?.at(-1);
  const bestCard = r.flight && r.highlight?.table?.find((t) => t.seat === 0)?.card;
  const finalScore = r.round.escape?.glass
    ? 'Last table · ' + fmt(r.round.score) + ' points · '
    : r.round.escape
      ? r.round.escape.hits + '/' + r.round.escape.pattern.length + ' matched · '
      : r.round.handsPlayed
        ? 'Last table · ' + fmt(r.round.score) + ' / ' + fmt(r.round.target) + ' points · '
        : r.previousScore
          ? 'Last blind · ' + fmt(r.previousScore) + ' points · '
          : '';
  return `<section class="center vault">${r.flight && r.cleared === limit(r) ? homecoming(r) : ''}
    ${r.cleared >= 18 ? `<div class="trophy">${token(styles[r.style][2])}</div><p class="gold">${styles[r.style][0]} · Tier ${r.tier} cleared ✓</p>` : ''}
    <h1>${r.endless ? 'Endless · ' + (r.cleared - 18) + ' cleared' : r.cleared === limit(r) ? 'Run complete!' : r.round.loss ? 'Gate lost' : r.round.status === 'lost' ? 'Out of tricks' : 'Run ended'}</h1>
    <p>Vault · ${Math.min(r.cleared, limit(r))} / ${limit(r)} gates cleared${r.duels?.length ? ` · ${wins} ${wins === 1 ? 'seal' : 'seals'} won` : ''}<br>${finalScore}${esc(r.seed)}</p>
    ${r.cleared === 18 && !r.endless ? rayPrize(r) : ''}
    ${r.cleared === limit(r) && !r.endless && dawnDuel(r) ? '<small class="gold">Suns · You ' + dawnDuel(r).you + '–' + dawnDuel(r).them + ' ' + dawnDuel(r).name + (r.fireVault ? ' · Fire +1 Vault pick' : '') + '</small>' : ''}
    ${r.cleared >= 18 ? highlight(r.highlight) : ''}
    ${!r.endless && r.cleared === 18 && !finalPicks(r) ? btn('endless', 'Continue in Endless', 'goldbtn wide') + '<small>Keep your win and all Vault picks. Each new target rises by 24%. Choose Endless before making a Vault pick.</small>' : ''}
    ${r.round.contractPay !== undefined ? `<small class="gold">${defend(r.round) ? defenseLine(r.round) : 'Your bid · ' + r.round.taken[0] + '/' + r.bid} · ${r.round.contractPay >= 0 ? '+' : ''}${r.round.contractPay} ¤</small>` : ''}
    ${r.round.status === 'lost' && end?.table ? '<small>' + 'Last trick · ' + crew(r.round)[end.winner] + ' · ' + winReason(end.table, end.winner, end.trump ?? r.round.koz) + '</small>' : ''}
    ${r.money < 0 ? '<small>Debt · Your next earnings repay the balance.</small>' : ''}${r.round.history?.length ? btn('history', 'Review tricks', 'text') : ''}
    ${r.round.contractPay > 0 && r.round.status === 'lost' ? '<small>Contract pay stays in your purse even if the gate was lost.</small>' : ''}
    ${btn('hands', 'Combo collection · ' + Object.keys(p.combos).length + '/9', 'text gold')}
    ${
      r.round.status === 'lost' && r.round.others
        ? `<p>${r.round.loss === 'rematch' ? r.round.escape.story : r.round.loss === 'warden' && !dawnDuel(r) ? (r.flight ? (r.boss === 'ice' ? 'Rime kept the crown. Missing win · ' + bossHint(r).replace('Win ', '') : wardenRule(r)) : bosses[r.boss][1]) : r.round.escape?.exact ? (r.round.taken[0] ? 'Two wins woke Pip. You only needed one.' : 'You left the key behind. Take exactly one trick.') : r.round.escape?.glass ? 'Glass table · You needed the last trick.' : r.round.loss === 'trail' ? r.round.escape.name + ' · Match ' + r.round.escape.need + ' steps. Switch once to change the order.' : r.round.loss === 'stopped' ? crew(r.round)[r.round.contract] + ' made the bid. The Pact ended the deal. You keep your defense pay.' : r.round.loss === 'missed' ? 'Your bid was out of reach. You needed ' + tricks(r.bid) + '.' : (inDuel(r) || r.round.loss === 'outpaced') && r.round.taken[0] <= r.round.taken[r.round.rival.seat] ? 'Showdown lost. You needed more tricks than ' + crew(r.round)[r.round.rival.seat] + '.' : r.round.score < r.round.target ? fmt(r.round.target - r.round.score) + (r.round.target - r.round.score === 1 ? ' point short.' : ' points short.') : dawnDuel(r) && !dawnDuel(r).won ? 'Dawn duel · You ' + dawnDuel(r).you + '–' + dawnDuel(r).them + ' ' + dawnDuel(r).name + '. You needed more suns.' : r.round.taken[0] < minimum(r) ? 'Only ' + tricks(r.round.taken[0]) + ' won. You needed ' + minimum(r) + '.' : defend(r.round) ? crew(r.round)[r.round.contract] + ' made the bid. The Pact required you to stop it.' : 'You won fewer tricks than you bid.'}</p>
    ${r.retry && !finalPicks(r) ? btn('retry', inDuel(r) && r.showdown.seat ? 'Rematch ' + crew(r.round)[r.showdown.seat] + ' · 1 left' : 'Retry with new cards · 1 left', 'wide goldbtn') + '<small>Same gate, new deal. Keep your deck.</small>' : ''}`
        : ''
    }
    ${bestCard ? '<small class="gold">Best trick · ' + rankLabel(bestCard.rank) + suit(bestCard.suit) + ' · ' + HANDS[r.highlight.handType].name + ' +' + fmt(r.highlight.score) + '</small>' : ''}
    ${r.flight && !canRetry ? invitation(p, r) : ''}
    ${canRetry ? '<details class="vault-path"><summary>End run · ' + (n ? 'Review ' + n + (n === 1 ? ' pick' : ' picks') : 'New run options') + '</summary><small>Preview safely. Saving a pick or leaving this run ends your retry.</small>' : ''}
    ${r.flight && canRetry ? invitation(p, r) : ''}
    <div class="line rule"><b>${n ? n + (n === 1 ? ' pick left' : ' picks left') : r.picked.length ? 'Picks saved' : 'Vault'}</b><b class="gold">${budget} / 30 pts</b></div>
    <small>Joker album · ${p.album.length}/14 · Equipped ${held.length}/3 · ${30 - budget} pts left</small>
    ${
      opts.length && n
        ? `<p>Choose what to keep. Extra Jokers go to your album.${r.daily ? '' : ' Your last saved copy, suit change or enhancement starts in your next hand.'}</p>` +
          opts.map((c, i) => candidate(p, c, i, budget)).join('')
        : !r.picked.length
          ? '<p>Nothing to save yet. Buy a Joker or edit a card in the shop to keep it after a run.</p>'
          : ''
    }
    ${
      r.picked.length
        ? `<h3>Saved to My deck</h3>
      <small>Undo a pick before closing the Vault to choose again.</small>
      ${r.picked
        .map(
          (
            c,
            i,
          ) => `<div class="line rule"><span>${edit(c)}${c.stored ? ' · In album' : ''}<small>${explanation(c)}</small></span>
        ${btn('unbank:' + i, 'Undo', 'small')}</div>`,
        )
        .join('')}`
        : ''
    }
    ${r.cleared < 18 && r.highlight ? '<details class="vault-fold"><summary>Best trick · ' + HANDS[r.highlight.handType].name + ' · ' + fmt(r.highlight.score) + '</summary>' + highlight(r.highlight) + '</details>' : ''}
    ${previous ? '<details class="vault-fold"><summary>Existing deck edits</summary>' + previous + '</details>' : ''}
  ${canRetry ? '' : '</section>'}
  <aside class="again">${pinButton(p)}
  <b>${echo ? 'Carry ' + HANDS[echo].name + ' · +1 level next run' : 'A fresh deal at Night Pond'}</b>
  ${carry ? '<b>Next opening hand · ' + rankLabel(carry.rank) + SUIT_SYMBOL[carry.suit] + (carry.enhancement ? ' · ' + ENHANCEMENTS[carry.enhancement].name : '') + '</b>' : ''}
  ${
    r.flight
      ? btn('nextCrew', 'Choose a deck →', 'wide goldbtn')
      : `<small>${styles[again][1]}</small>
  ${btn('again:' + again, 'New run · ' + styles[again][0], 'wide goldbtn')}
  ${btn('again:' + again + ':glass', 'Glass opening · ' + styles[again][0], 'wide goldbtn')}
  <small>See all hands. Win trick 3 to reach the shop. Then steal the key in exactly one win.</small>`
  }
  </aside>${btn('finish', 'Close Vault', 'wide')}${r.daily ? '<small>Open the Daily Deal in your Run Log to replay today’s starting cards.</small>' : ''}${canRetry ? '</details></section>' : ''}`;
}

export function profilePage(p, r = null) {
  return `${top('Profile')}<section class="profile"><h2>${avatar(p)} ${esc(p.name)}</h2>
    <small>Dawn Run · ${Object.keys(crews).filter((key) => p.stamps['flight' + key]).length}/8 decks cleared · ${Object.keys(crews).filter((key) => p.stamps['link' + key]).length}/8 links discovered</small><small>Endless best · ${p.longest || 0} cleared</small><div class="stats">${[
      'Runs',
      'Best night',
      'Wins',
      'PvP wins',
    ]
      .map(
        (s, i) =>
          `<div><strong>${p.stats[['runs', 'best', 'wins', 'tables'][i]]}</strong><small>${s}</small></div>`,
      )
      .join('')}</div>
    <label>Player name<input maxlength="18" id="name" value="${esc(p.name)}"></label>
    <div id="colors" class="row"></div>${btn('save', 'Save', 'goldbtn wide')}
    <h3>Profile backup</h3><p>Transfer your name, stats and permanent deck to another device. Your current run stays here.</p>
    ${btn('export', 'Copy backup code', 'wide')}
    ${
      r
        ? '<p>Finish this run before restoring a backup.</p>'
        : '<textarea id="code" spellcheck="false" placeholder="Paste your backup code here" aria-label="Backup code"></textarea>' +
          btn('import', 'Restore backup', 'wide')
    }
  </section>`;
}
export function rewards(r) {
  return `${top('Perk', 'pause')}<section class="center mastery"><small>${bosses[r.boss][0]} cleared · ${fmt(r.round.score)} points${r.reward?.over ? ' · Free reroll earned!' : ''}</small>${r.flight ? '<h2>' + destination(place(r)).place + '</h2><p>' + (r.boss === 'ice' ? 'Rime opens his fist. “The cold remembers every loss.”' : r.boss === 'wax' ? 'Bram lifts his seal. “Want to learn how I made those copies?”' : 'Skiff catches the bell before it can turn again. “Give me a berth. I’ll steer the tides.”') + '</p>' : rayPrize(r)}
${r.press ? `<small class="gold">${r.press.won ? 'Bonus Trick · ' + HANDS[r.press.id].name + ' Lv. ' + bonusLevel(r) : 'Bonus Trick · ' + crew(r.round)[r.lastHand.winner] + ' won · −' + r.reward.stake + ' ¤'}</small>` : ''}
${defend(r.round) ? `<small>${defenseLine(r.round)}</small>` : ''}<p>${r.flight ? 'Recruit the boss or keep a passive perk.' : 'Pick a perk for the rest of this run.'}</p>${perkOptions(
    r,
  )
    .map((id) => {
      const [label, desc] = traits[id];
      const count = r.traits.filter((t) => t === id).length;
      const limit = perkLimit(id);
      const stacks = Number.isFinite(limit) ? ' · ' + count + '/' + limit : count ? ' · ×' + count : '';
      return btn(
        'trait:' + id,
        (['bram', 'skiff', 'rime'].includes(id)
          ? keeper(place(r), 1)
          : token({ tray: 'kibrit', tea: 'cay', cut: 'aga', link: 'nazar', chase: 'dolmus' }[id])) +
          `<span>${['bram', 'skiff', 'rime'].includes(id) ? 'Recruit ' : ''}${label}${stacks}<small>${desc}</small></span>`,
        'wide',
        count >= limit,
      );
    })
    .join('')}
${btn('history', 'Review tricks', 'text')}</section>`;
}
export function scan(r) {
  const s = r.round;
  dialog(
    'Pick a Sidecard',
    `<p>Trade the ${rankLabel(s.side.rank)} of ${suitNames[s.side.suit]} for one reserve card. This costs ${scanCost(r)} ¤ and uses no swaps. You’ll have ${r.money - scanCost(r)} ¤ left.</p>
  <div class="demo-row">${s.drawPile
    .slice(0, 3)
    .map((c, i) =>
      btn(
        'sidePick:' + i,
        card(c),
        'demo-pick',
        false,
        'Pick ' + rankLabel(c.rank) + ' of ' + suitNames[c.suit],
      ),
    )
    .join('')}</div>
  <p>Your hand</p><div class="first-hand">${sortCards(s.hand, 'suit')
    .map((c) => `<span>${card(c)}</span>`)
    .join('')}</div>
  ${btn('close', 'Keep current Sidecard', 'wide')}`,
  );
}
export function sideRestriction(r) {
  const s = r.round;
  if (r.phase !== 'play' || !s.table.length || s.trade || r.classicTable) return '';
  if (!s.discardsLeft) return 'No swaps left.';
  if (!defend(s) && !hasSkill(r, 4) && r.flight?.deck !== 'thief')
    return 'You took the bid. Trade only when you lead.';
  if (canCounter(r)) return '';
  return 'A defensive swap must follow suit rules and take the lead.';
}
export function sideInfo(r) {
  const restriction = sideRestriction(r);
  const reserve = rescueCard(r) && r.round.drawPile[0];
  dialog(
    'Sidecard',
    `${restriction ? '<p class="gold">' + restriction + '</p>' : ''}<p>Win a trick and this extra card joins the four played cards. Only cards in your best combo score. The Sidecard stays on the table and never decides who wins.</p>
    ${reserve ? '<p>Rescue draws a legal winning answer for free. To keep Rescue for later, redraw normally for one swap.</p>' + btn('turnSide', 'Redraw ' + rankLabel(reserve.rank) + SUIT_SYMBOL[reserve.suit] + ' · 1 swap', 'wide') : ''}
    <p><b>When you lead</b>, you can swap a card in your hand for the Sidecard before you play. Try leaving a 9 here and winning with another 9. Those two cards form a pair.</p>
    <p><b>When a rival leads</b>, you can swap the Sidecard for the next card shown on the swap button. On defense, a Sidecard that can take the lead shows <b>Swap in</b>. Select a playable card and tap the Sidecard to trade. It costs one swap. Undo refunds the swap until you play or redraw.</p>
    <p>Keyboard · D to trade or undo a defensive trade. R to redraw or use Rescue.</p>
    ${btn('hands', 'How scoring works', 'wide')}`,
  );
}
export function chipLine(d, r = null) {
  const res = d.result;
  const terms = [res.handName + ' ' + res.events[0].chips];
  for (const e of res.events.slice(1)) {
    if (!e.addChips) continue;
    const c = [...d.table.map((t) => t.card), d.side].find((c) => c.id === e.cardId);
    const name =
      e.jokerId === 'pot'
        ? 'Trick'
        : ((r && flightName(r, e.jokerId)) ??
          jokers[e.jokerId]?.[0] ??
          traits[e.jokerId]?.[0] ??
          (e.kind === 'koz'
            ? 'Trump'
            : e.kind === 'enhancement'
              ? 'Chrome'
              : c
                ? rankLabel(c.rank) + SUIT_SYMBOL[c.suit] + '︎'
                : 'Card'));
    terms.push(name + ' +' + e.addChips);
  }
  return terms.join(' · ');
}
export function factors(res, r) {
  const factors = [res.handName + ' ' + fmt(res.events[0].mult)];
  for (const e of res.events.slice(1)) {
    if (!e.addMult && !e.xMult) continue;
    const name =
      e.jokerId === 'style'
        ? styles[r.style]?.[0] || 'Style'
        : e.jokerId === 'boss'
          ? bosses[r.boss]?.[0] || 'Boss'
          : e.jokerId === 'pot'
            ? 'Grit'
            : (flightName(r, e.jokerId) ??
              jokers[e.jokerId]?.[0] ??
              traits[e.jokerId]?.[0] ??
              (e.kind === 'enhancement' ? 'Plasma' : 'Card'));
    factors.push(name + ' ' + (e.xMult ? '×' + fmt(e.xMult) : '+' + fmt(e.addMult)));
  }
  // Preserve the scoring order. Only adjacent identical effects can be folded.
  return factors
    .flatMap((term, i) => {
      if (term === factors[i - 1]) return [];
      let count = 1;
      while (factors[i + count] === term) count++;
      return [count > 1 ? term + ' (' + count + ' stacks)' : term];
    })
    .join(' · ');
}
export function logbook(r) {
  const s = r.round;
  dialog(
    'Trick history',
    `${defend(s) ? `<p class="gold">${defenseLine(s)} · Earned +${defensePay(s)} ¤</p>` : ''}<p>${title(r)} · Trump ${suit(s.koz)} · ${s.escape && !s.escape.glass ? s.escape.hits + ' matched' : fmt(s.score) + ' / ' + fmt(s.target)}</p>
${Array.from(new Set(r.traits), (id) => `<small>${traits[id][0]} ×${r.traits.filter((t) => t === id).length} · ${traits[id][1]}</small>`).join('')}
${
  [...s.history]
    .reverse()
    .map(
      (
        {
          table,
          result,
          winner,
          side,
          capture,
          shadow,
          burn,
          sealSpent,
          gritSpent,
          call,
          hit,
          trump,
          ploy,
          earned,
          link,
          ally,
        },
        i,
      ) => `<div class="trick-log"><b>Trick ${s.history.length - i} · ${winner ? crew(s)[winner] + ' won' : 'You won'}</b>
<div>${[...table, { seat: 4, card: side }].map((t) => `<span class="${winner === t.seat ? 'gold' : ''}">${t.card.copied ? 'Mirror · ' : ''}${crew(s)[t.seat] || 'Sidecard'}${card(t.card)}</span>`).join('')}</div>
<small>${call ? (call === 'W' ? 'Win' : 'Lose') + (hit ? ' ✓ · ' : ' × · ') : ''}${gritSpent ? '−3 Grit · ' : sealSpent ? '−1 seal · ' : burn ? '−' + fmt(burn) + ' points · ' : ''}${shadow ? 'Shadow on ' + rankLabel(shadow.rank) + SUIT_SYMBOL[shadow.suit] + ' · ' : ''}${winReason(table, winner, trump ?? s.koz)}${trump ? ' · Trump ' + suit(trump) + ' · ' + playNote({ ploy, earned, link, ally }, crew(s)) : ''}${capture ? ' · Bounty won' : ''}</small>
${
  result
    ? `<small>Chips · ${chipLine({ result, table, side }, r)} = ${fmt(result.chips)}</small><small>Multiplier · ${multiplierLine(factors(result, r), result.mult)}</small><details><summary>${result.handName} · ${fmt(result.chips)} × ${fmt(result.mult)} → +${fmt(result.score)}</summary>${result.events
        .slice(0, -1)
        .map(
          (e) =>
            `<small>${e.cardId ? cardLabel(e.cardId) : ''} ${flightName(r, e.jokerId) ?? jokers[e.jokerId]?.[0] ?? traits[e.jokerId]?.[0] ?? (e.jokerId === 'pot' ? 'Trick and Grit' : e.jokerId === 'boss' ? bosses[r.boss]?.[0] || 'Boss' : e.jokerId === 'style' ? styles[r.style]?.[0] || 'Deck' : e.kind === 'enhancement' ? (e.addMult ? 'Plasma' : 'Chrome') : '')} ${e.label} · ${fmt(e.chips)} × ${fmt(e.mult)}</small>`,
        )
        .join('')}</details>`
    : ''
}</div>`,
    )
    .join('') || '<p>Finish your first trick to see it here.</p>'
}
${btn('hands', 'How scoring works', 'wide')}`,
  );
}
export function claimPage(r) {
  const s = r.round,
    d = r.lastHand,
    res = d.result;
  const cards = [...d.table, { seat: 4, card: d.side }];
  const level = bonusLevel(r);
  const payoff = payout(r).total;
  const gain = HANDS[res.handType],
    cost = risk(r);
  return `${top('Bonus Trick', 'pause')}<section class="claim center">
 <small>${title(r)} · ${tricks(s.taken[0])} won</small><h1>${fmt(s.score)} / ${fmt(s.target)} ✓</h1>
 ${openingGoal(r) ? '<small class="gold">' + (s.score >= openingGoal(r) ? 'Extra Vault pick earned!' : fmt(openingGoal(r) - s.score) + ' points to an extra Vault pick') + '</small>' : bonusGoal(r) ? '<small class="gold">' + (s.score >= bonusGoal(r) ? 'Free reroll earned!' : fmt(bonusGoal(r) - s.score) + ' more points for a free reroll') + '</small>' : ''}
 <div class="trick-log"><div>${cards.map((t) => `<span class="${t.seat === 0 ? 'gold' : ''}">${crew(s)[t.seat] || 'Sidecard'}${card(t.card)}<small>${res.scoringIds.includes(t.card.id) ? 'Scores' : ' '}</small></span>`).join('')}</div></div>
 ${btn('history', d.name + ' · ' + fmt(res.chips) + ' × ' + fmt(res.mult) + ' → +' + fmt(d.score) + ' ↗', 'text gold')}
 <small class="bill">${chipLine(d, r)}</small><small class="bill">${factors(res, r)}</small>
 ${s.keepsake ? '<small class="reward-line">' + relic(r.step).name + ' · ' + HANDS[s.keepsake.id].name + ' +1 level secured</small>' : ''}<h2>One more trick?</h2><p>Win to upgrade <b class="gold">${d.name} to Lv. ${level}</b>.<br>+${gain.levelChips} chips · +${gain.levelMult} multiplier</p>
 <div class="first-hand leftovers">${sortCards(s.hand, 'suit')
   .map((c) => `<span class="${hasSuit(c, s.koz) ? 'trump' : ''}">${card(c)}</span>`)
   .join('')}</div>
 <small>Trump ${suit(s.koz)} ${suitNames[s.koz]} · ${swaps(s)} · Risk ${cost} ¤</small>
 ${btn('press', 'Play one · Keep ' + (payoff - cost) + ' ¤ if you lose', 'wide')}
 ${btn('claim', 'Earn ' + payoff + ' ¤ · ' + (r.boss ? 'Pick a perk' : 'Go to shop'), 'wide goldbtn')}
 </section>`;
}
