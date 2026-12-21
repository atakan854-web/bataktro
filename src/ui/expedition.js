import { pin } from '../core/rivalry.js';
import { HANDS } from '../core/evaluate.js';
import { archway } from './archway.js';
import { circuit, blindName, bossStep, paths } from '../core/blinds.js';
import { rules } from '../core/career.js';
import { companion } from './companions.js';
import {
  limit,
  stakeCost,
  giftStarts,
  finalCall,
  letterFor,
  allyOf,
  favors,
  wardenRule,
  crews,
  roads,
  progress,
  place,
  choices,
  routeInfo,
  flightTarget,
  deckName,
  bondText,
  linkActive,
  ployReady,
  bossHint,
} from '../core/flight.js';
import { destination, crew, tellLine } from '../core/voyage.js';
import { traits, deckOf, minimum } from '../core/run.js';
import { jokers } from '../core/jokers.js';
import { btn, top, dialog, fmt, suit, suitNames } from './common.js';
import { keeper } from './keepers.js';

import { rankLabel } from '../core/cards.js';
import { gate } from './world.js';

export function outfitter(p, id, tier) {
  const [name, , power, , link, bonus] = crews[id];
  const best = p.stamps['flight' + id] || 0;
  const badge = p.pins?.includes(p.wearing) ? pin(p.wearing) : null;
  const echo = Object.hasOwn(HANDS, p.echo) ? HANDS[p.echo].name : '';
  const carried = [echo && echo + ' +1 level', badge && badge.title + ' pin'].filter(Boolean).join(' · ');
  return `${top('Dawn Run')}
 <section class="outfit">
 <div class="dawn-cover">${gate(17)}<div><h1>Steal back the sun</h1><small>${carried ? 'Carry in · ' + carried : 'Eight gates · Two bosses · Eight decks'}</small></div></div>
 <div class="rack">${Object.entries(crews)
   .map(([key, [label, tag]]) =>
     btn(
       'crew:' + key,
       companion(key) +
         '<b>' +
         label +
         (p.stamps['flight' + key] ? ' ★' : '') +
         '</b><small>' +
         tag +
         '</small>',
       key === id ? 'chosen' : '',
     ),
   )
   .join('')}</div>
 <section class="manifest" aria-live="polite"><strong>${companion(id)}${name}</strong><p>${power}</p>
 <small>${p.stamps['link' + id] ? '✓ ' : ''}Link with <b>${jokers[link][0]}</b> · ${bonus}</small></section>
 ${best ? '<div class="line">Difficulty ' + Array.from({ length: Math.min(8, best + 1) }, (_, i) => btn('difficulty:' + (i + 1), String(i + 1), tier === i + 1 ? 'small goldbtn' : 'small')).join('') + '</div><small>' + (tier === 1 ? rules[0] : 'Opening goal ' + fmt(flightTarget({ tier, flight: { circuit: true } }, 0)) + ' · Final ' + fmt(flightTarget({ tier, flight: { circuit: true } }, 7)) + (tier > 2 && tier < 8 ? ' · ' + rules[tier - 1] : '')) + '</small>' : ''}
 ${btn('launch', 'Deal ' + name + (tier > 1 ? ' · Tier ' + tier : '') + ' →', 'goldbtn wide')}
 ${invitation(p, null, id)}<div class="line">${btn('voyage', 'Long voyage · 18 gates', 'text')}${p.stats.runs ? btn('launch:glass', 'Glass opening', 'text') : ''}${btn('daily', 'Daily Deal', 'text')}</div>
 </section>`;
}
export function invitation(p, r = null, deck = '') {
  const l = r ? letterFor(r) : p.letter;
  if (!l || (r && !r.cleared && r.round.status !== 'lost')) return '';
  const id =
    deck ||
    {
      smith: 'rook',
      moth: 'twin',
      rook: 'smith',
      twin: 'moth',
      fox: 'star',
      thief: 'minnow',
      star: 'fox',
      minnow: 'thief',
    }[l.deck];
  const who = destination(l.place).names[l.seat];
  return btn(
    r ? 'chase:' + id : 'launch:letter',
    keeper(l.place, l.seat) +
      '<span><b>' +
      who +
      ' wants a rematch</b><small>Beat ' +
      who +
      ' in 3 open tricks. Then face Rime or Lace.</small><strong>' +
      crews[id][0] +
      ' · 3 gates →</strong></span>',
    'wide invitation',
  );
}
function chart(r) {
  const f = r.flight;
  const points = circuit(r)
    ? Array.from({ length: 8 }, (_, i) => [14 + i * 45, [0, 3, 7].includes(i) ? 28 : 14])
    : f.letter
      ? [
          [14, 28],
          [172, 14],
          [330, 28],
        ]
      : [
          [14, 28],
          [75, 14],
          [139, 28],
          [203, 14],
          [267, 14],
          [330, 28],
        ];
  const tracks = points.slice(1).flatMap(([x, y], index) => {
    const [px, py] = points[index];
    return [...new Set([py, 56 - py])].flatMap((a) =>
      [...new Set([y, 56 - y])].map((b) => [
        [px, a],
        [x, b],
      ]),
    );
  });
  const line = (pts) => pts.map((pt) => pt.join(',')).join(' ');
  const curve = points.map(([x, y], i) => [
    x,
    ['reef', 'moon', 'raid', 'kite', 'purse'].includes(f.log[i - 1]) ? 56 - y : y,
  ]);
  return `<svg class="chart" viewBox="0 0 344 56" aria-label="Route · ${r.cleared} of ${limit(r)} gates cleared">
 ${tracks.map((pts) => `<polyline points="${line(pts)}"/>`).join('')}
 <polyline class="traced" points="${line(curve.slice(0, f.log.length + 1))}"/>
 ${points.map(([x, y], i) => [...new Set([y, 56 - y])].map((v) => `<g class="${i < r.cleared && curve[i][1] === v ? 'passed' : i === (r.phase === 'portal' ? r.step + 1 : r.step) ? 'current' : ''}"><circle cx="${x}" cy="${v}" r="11"/><text x="${x}" y="${v + 4}">${bossStep(r, i) ? '♛' : i + 1}</text></g>`).join('')).join('')}</svg>`;
}
export function secondChapter(r) {
  if (!circuit(r) || r.step !== 3) return '';
  const bosses = paths(r, 1).map((key) => roads[key].boss);
  const call = finalCall(r);
  const teaser = bosses
    .map((i) => '<span>' + keeper(i, 1) + destination(i).names[1] + '</span>')
    .join(' or ');
  return (
    '<div class="next-chapter"><div>' +
    teaser +
    '</div><div><b>Who stole the sun?</b><small>Win the final gate with 2 tricks ' +
    (call ? call.goal : 'as called') +
    ' for +1 Vault pick.</small><div>' +
    (call
      ? btn('finalCall:cancel', 'Cancel · Recover ' + stakeCost + ' ¤', 'small')
      : ['trump', 'plain']
          .map((k) =>
            btn(
              'finalCall:' + k,
              (k === 'trump' ? 'With' : 'Without') + ' trump · ' + stakeCost + ' ¤',
              'small',
              r.money < stakeCost,
            ),
          )
          .join('')) +
    '</div></div></div>'
  );
}
export function crewStrip(r, buy = false) {
  const f = r.flight;
  if (!f) return '';
  const active = linkActive(r, deckOf(r).held);
  const gift = buy && f.roads.find((id) => r.step + 1 === giftStarts(r, id));
  return `<div class="crew-strip">${gift ? '<small class="gold">Next gate onward · ' + roads[gift].gift + ' · ' + roads[gift].rule + '</small>' : ''}<div class="line">${btn('journal', deckName(r) + ' · ' + f.focus + ' Focus ↗', 'text gold')}${buy && f.focus < 6 ? btn('focus', '+1 Focus · 6 ¤', 'small', r.money < 6) : ''}</div>
 <small>${active ? (f.links.includes(f.deck) ? 'Triggered ★' : 'Linked ✓') : 'Link'} · ${bondText(r)}</small>${finalCall(r) && (!buy || r.step > 3) ? '<small>Final bet · Win twice ' + finalCall(r).goal + ' at gate 8 for +1 Vault pick.</small>' : ''}</div>`;
}
export function flightPortal(r) {
  const f = r.flight;
  const story = {
    steady: 'The scouts step aside. The keeper opens the next bid.',
    spy: 'The second mark fades. The right seat calls for a bigger pot.',
    purse: 'You leave the purse behind. One last guard stands before the throne.',
    frost: 'The ice cracks under the throne. You found the Snowcap.',
    kite: 'A gust carries the kite to the loom. You ride the Tailwind.',
    honey: 'Pip leaves a honeycomb in your pocket.',
    reef: 'The harbor crew hands you a shard of sea glass.',
    spark: 'The hinges melt into a glowing cinder.',
    moon: 'A seed falls from the lily into your hand.',
    mirror: 'You slipped through. +1 Focus.',
    raid: 'The dealer yields. You earned a Vault pick.',
  };
  const recap =
    (circuit(r) && r.step === 3
      ? {
          wax: 'Bram unseals two letters. “The thief paid me with these. Pick your suspect.”',
          tide: 'Skiff fishes two names from his hat. “One of these scallywags took your sun.”',
          ice: 'Two shadows stir under the ice. Rime whispers, “One of them is hiding your sun.”',
        }[r.boss]
      : '') ||
    story[f.log.at(-1)] ||
    (f.letter ? crew(r.round)[f.letter.seat] + ' bows. Two winter roads open.' : null) ||
    (r.step === 2
      ? r.boss === 'wax'
        ? r.traits.includes('bram')
          ? 'Bram climbs aboard with his pot of wax. “I can copy any card I see.”'
          : 'Bram stamps two paths into the wax. One smells of smoke.'
        : r.traits.includes('skiff')
          ? 'Skiff brings the bell. “You choose which way the tide turns now.”'
          : 'Skiff taps the bell. Two echoes answer from far away.'
      : 'A thief stole the sunrise. You find two trails in the dew.');
  return `${top((blindName(r, r.step + 1) || 'Gate') + ' ' + (r.step + 2) + '/' + limit(r) + ' · ' + r.money + ' ¤', 'returnShop')}
 <section class="dawn-map">${chart(r)}
 <p>${recap} ${r.round.escape ? '+' + r.reward.total + ' ¤' : ''}</p>
 <div class="dawn-roads">${choices(r)
   .map((id) => {
     const path = routeInfo(r, id);
     const target = flightTarget(
       { ...r, flareAt: id === 'fire' ? r.step + 1 : null },
       r.step + 1,
       !!path.duel,
       id,
     );
     const boss = path.id ? destination(path.boss).names[1] : null;
     const recruit =
       path.id === 'ice' && circuit(r)
         ? 'Recruit Rime for double points after a loss.'
         : path.id === 'wax'
           ? 'Recruit Bram to copy a rival card.'
           : path.id === 'tide'
             ? 'Recruit Skiff to change trump.'
             : '';
     const art = `<span class="threshold">${archway(path.place, id === 'fire')}${gate(path.place)}${path.boss != null ? '<span class="gatekeeper">' + keeper(path.boss, 1) + '</span>' : ''}</span>`;
     const steps = path.puzzle && !path.puzzle.glass && !path.puzzle.exact;
     const condition = steps
       ? '<span class="steps">' +
         [...path.puzzle.pattern]
           .map((x, i) => '<i>' + (i + 1) + ' ' + (x === 'W' ? 'Win' : 'Lose') + '</i>')
           .join(' ') +
         '</span> Match any ' +
         path.puzzle.need +
         ' of ' +
         path.puzzle.pattern.length
       : path.goal;
     return btn(
       'path:' + id,
       art +
         `<span class="route-note"><strong>${path.name}</strong><small class="destination">${destination(path.place).place} ${boss ? '→ ' + boss : ''}</small>
 <span>${condition}${path.puzzle ? '' : ' · ' + fmt(target) + ' pts'}</span>
 <b>${path.gift ? 'On clear · ' + path.gift + ' · ' : ''}${path.rule}</b><small>${path.story}</small>${recruit ? '<small class="recruit">' + recruit + '</small>' : ''}</span>`,
       'path ' + id,
     );
   })
   .join('')}</div>
 ${r.reward?.trophy ? btn('trophy', 'Vault pick · Keep playing', 'goldbtn wide') : ''}
 <div class="line">${btn('returnShop', r.round.escape ? 'Shop · ' + r.money + ' ¤' : '← Shop', r.round.escape ? 'goldbtn small' : 'text')}${btn('journal', 'Route · ' + f.focus + ' Focus', 'text gold')}${btn('quit', 'End run', 'text')}</div>
 </section>`;
}
export function flightLog(r) {
  const f = r.flight,
    d = destination(place(r));
  dialog(
    progress(r) + ' · ' + deckName(r),
    `<div class="atlas">${chart(r)}
 <p>${crews[f.deck][2]}</p>${crewStrip(r)}
 ${f.roads.map((key) => '<p><b>' + roads[key].gift + '</b> · ' + (r.step >= giftStarts(r, key) ? 'Active' : 'From gate ' + (giftStarts(r, key) + 1)) + ' · ' + roads[key].rule + '</p>').join('')}
 <p><b>${d.place}</b> · ${r.round.discardsLeft} swaps · ${r.round.misses} Grit · ${r.seals} seals</p>
 ${r.round.escape ? '<p>' + r.round.escape.story + '</p>' : '<p>Win ' + minimum(r) + '+ tricks and reach ' + fmt(r.round.target) + ' points. ' + (r.boss ? wardenRule(r) + ' ' + bossHint(r) : '') + '</p>'}
 ${r.round.escape?.glass ? '<p>Tap Trump before leading to pick your suit. Gold faces are trump.</p>' : ''}
 ${[1, 2, 3].map((seat) => `<div class="line scout">${keeper(place(r), seat)}<b>${d.names[seat]}</b><span>${tellLine(place(r), seat)}</span></div>`).join('')}
 <p>On score gates after the first, reach 130% to spend the extra 30% on a second Shadow.</p>
 <p>One ploy per deal, 1 Focus each. Refill at the shop. Unspent Focus carries over.</p>
 ${btn('runDeck', 'Inspect deck', 'wide')}${btn('quit', 'End run · Vault', 'text wide')}</div>`,
  );
}
export function ploys(r) {
  const s = r.round,
    names = crew(s);
  const targets = [1, 2, 3].filter((i) => !s.table.some((x) => x.seat === i));
  const row = (kind) =>
    '<div class="row">' +
    targets.map((i) => btn('aim:' + kind + ':' + i, names[i], 'wide')).join('') +
    '</div>';
  dialog(
    'Ploy · ' + r.flight.focus + ' Focus',
    s.ploy
      ? `<p>${s.ploy.kind} · ${names[s.ploy.seat]} on your next play</p>${btn('cancelAim', 'Cancel ploy', 'wide')}`
      : `<p>Choose a rival who still has to play. Spend 1 Focus when your card lands. Once per deal.</p>
 ${
   !ployReady(r)
     ? '<b>Wait for the next deal or refill at the shop.</b>'
     : `<h3>Bait</h3><p>Force their strongest legal card out now.</p>${row('bait')}
 ${s.escape?.glass ? '<h3>Predict</h3><p>Name the rival who will win this trick. Earn 5 ¤ if right or pay 3 ¤ if wrong. They play normally.</p>' + row('predict') : '<h3>Bluff</h3>'}${s.escape?.glass ? '' : s.table.length ? 'Lead a trick to bluff.' : `<p>Claim you have another J or higher in the suit you lead. They play low unless they hold J or higher there. Then they call and play high.</p><p class="gold">An unchallenged bluff pays 3 ¤${r.flight.deck === 'fox' ? ' (6 ¤ if you lied)' : ''}. They can still win the trick. If called, prove it and win this trick for 3 ¤ or lose 3 ¤.</p>${row('bluff')}`}`
 }`,
  );
}
export function playNote(t, names) {
  if (!t) return '';
  const p = t.ploy;
  const value = t.earned;
  return [
    p?.kind === 'predict'
      ? names[p.seat] + (p.coins > 0 ? ' · predicted ✓' : ' · missed')
      : p
        ? names[p.seat] +
          (p.kind === 'bait'
            ? ' baited'
            : p.called
              ? p.trueClaim
                ? p.coins > 0
                  ? ' called · proved'
                  : ' called · trick lost'
                : ' caught you'
              : ' played low') +
          ' · ' +
          p.card
        : '',
    t.link ? 'Link!' : '',
    t.ally ? t.ally + ' helped' : '',
    value?.cash ? (value.cash > 0 ? '+' : '') + value.cash + ' ¤' : '',
    value?.energy ? '+1 Focus' : '',
    value?.swap ? '+1 swap' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
export function homecoming(r) {
  const f = r.flight;
  return `<div class="dawn-cover">${gate(place(r))}<div><h2>${deckName(r)} · Tier ${r.tier} ★</h2><p>${r.boss === 'ice' ? 'The crown cracks in two. A warm current returns to the pond.' : r.boss === 'loom' ? 'Lace ties the last thread around your wrist. The sky holds.' : r.boss === 'dawn' ? 'Vesper keeps one hour of dusk. The lily blooms in both worlds.' : 'The firebird breaks free. Its first wingbeat paints the pond gold.'}</p></div></div>
 ${chart(r)}<small>${f.roads.map((i) => roads[i].gift).join(' + ')} · ${f.wins} tricks won ${finalCall(r)?.won ? '· Bet +1 Vault pick' : finalCall(r) ? '· Bet lost' : ''} ${r.fireVault ? '· Fire +1 Vault pick' : ''}</small>`;
}
export function favorButton(r) {
  const id = allyOf(r);
  if (!id) return '';
  const active = r.round.allyAt === r.round.handsPlayed;
  return btn(
    'ally',
    traits[id][0] + (active ? ' ×' : r.round.allyAt != null ? ' ✓' : favors(r).length ? ' ★' : ' …'),
    'tag perks-tag',
    r.round.allyAt != null && !active,
  );
}
export function allyDialog(r) {
  const id = allyOf(r),
    s = r.round,
    actions = favors(r);
  return dialog(
    traits[id][0],
    '<p>' +
      traits[id][1] +
      '</p>' +
      (s.allyBefore
        ? btn('unfavor', 'Undo favor', 'wide')
        : actions.length
          ? '<p class="gold">Free · Use now or save for a later trick.</p><div class="favor-list">' +
            actions
              .map((c, i) =>
                btn(
                  'favor:' + i,
                  typeof c === 'string'
                    ? suit(c) + suitNames[c]
                    : suit(c.suit) + rankLabel(c.rank) + ' · ' + crew(s)[c.seat],
                ),
              )
              .join('') +
            '</div>'
          : '<p>' +
            (s.trade
              ? 'Undo the swap first.'
              : id === 'bram'
                ? 'Finish one trick to collect rival cards.'
                : 'Wait until you lead.') +
            '</p>'),
  );
}
