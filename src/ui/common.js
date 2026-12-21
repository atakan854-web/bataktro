// @ts-check
import { crews, roads } from '../core/flight.js';
import { token } from './tokens.js';
import { faceArt } from '../render/print.js';
import { icon, pip } from './pixels.js';
export { icon };
import { rankLabel, SUIT_SYMBOL, ENHANCEMENTS, isRedSuit } from '../core/cards.js';
import { jokers } from '../core/jokers.js';
import { leader, suitOf } from '../core/trick.js';
import { traits, bosses } from '../core/run.js';
import { styles } from '../core/career.js';
import { HANDS } from '../core/evaluate.js';

export const $ = (id) => document.getElementById(id);
export const app = $('app');
export const modal = /** @type {HTMLDialogElement} */ ($('dialog'));
const displayNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 10 });
export const fmt = (n) => displayNumber.format(n);
export const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const btn = (go, label, cls = '', off = false, title = '') =>
  `<button data-go="${go}" class="${cls}" ${off ? 'disabled' : ''} ${title ? `aria-label="${esc(title)}" title="${esc(title)}"` : ''}>${label}</button>`;
export const ib = (a, s, t) => btn(a, icon(s), 'square', false, t);
export const suit = (s) =>
  `<span class="suit ${isRedSuit(s) ? 'red' : ''}">${pip(s)}<span class="sr">${SUIT_SYMBOL[s]}︎</span></span>`;
export const suitNames = { H: 'Hearts', S: 'Spades', D: 'Diamonds', C: 'Clubs' };
export function winReason(table, winner, koz) {
  const index = table.findIndex((t) => t.seat === winner);
  if (index < 0) return '';
  const best = table[index].card;
  if (best.copied)
    return index === 0
      ? 'Mirror opened as the trump Ace.'
      : 'Mirror Joker copied ' + rankLabel(best.rank) + SUIT_SYMBOL[best.suit] + '︎ and won the tie.';
  const previous = leader(table.slice(0, index), koz)?.card;
  const trump = suitOf(best, koz) === koz;
  if (previous?.rank === best.rank && (suitOf(previous, koz) === koz) === trump)
    return trump ? 'Last matching trump wins.' : 'Last ' + rankLabel(best.rank) + ' wins the tie.';
  if (trump) return suitNames[koz] + ' are trump. Highest trump wins.';
  return 'Highest card in ' + suitNames[suitOf(table[0].card, koz)] + ' wins.';
}
export const enh = {
  kizil: '+4 multiplier',
  cilali: '+30 chips',
  cifte: 'Scores twice',
  wild: 'Trump in play, any suit when scoring',
};
export const card = (c) =>
  c.mirror
    ? `<span class="paper mirror" aria-label="Mirror Joker">${faceArt(c)}</span>`
    : `<span class="paper ${c.copied ? 'echoed' : c.frozen ? 'frozen' : ''} ${isRedSuit(c.suit) ? 'red' : ''} ${c.enhancement || ''}">${faceArt(c)}<b>${rankLabel(c.rank)}</b>${suit(c.suit)}${c.enhancement ? `<small>${ENHANCEMENTS[c.enhancement].name}</small>` : ''}</span>`;
export const jokerList = (ids) =>
  ids
    .map((id) =>
      btn('joker:' + id, token(id) + jokers[id][0], 'tag', false, jokers[id][0] + ' · ' + jokers[id][2]),
    )
    .join('');
export const avatar = (p) =>
  `<span class="avatar" style="background:${p.color}">${esc([...p.name][0].toLocaleUpperCase('en'))}</span>`;
export function dialog(title, body) {
  if ($('toast')) document.body.append($('toast'));
  modal.innerHTML = `<div class="line"><h2>${title}</h2>${ib('close', 'close', 'Close')}</div>${body}`;
  modal.showModal();
  modal.scrollTop = 0;
}
let hide;
export function toast(msg) {
  const node = $('toast');
  (modal.open ? modal : document.body).append(node);
  node.textContent = msg;
  node.classList.add('on');
  clearTimeout(hide);
  hide = setTimeout(() => {
    node.classList.remove('on');
    node.textContent = '';
  }, 2700);
}
modal.addEventListener('close', () => {
  const node = $('toast');
  if (node) document.body.append(node);
});
export async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast('Copied');
  } catch {
    dialog('Copy', `<textarea readonly>${esc(value)}</textarea>`);
    modal.querySelector('textarea').select();
  }
}
const examples = [
  'A♠',
  '9♠ 9♥',
  '9♠ 9♥ 4♦ 4♣',
  '7♠ 7♥ 7♦',
  '2♣ 3♥ 4♦ 5♠ 6♥',
  '2♥ 4♥ 7♥ 9♥ K♥',
  '5♠ 5♥ 5♦ K♣ K♥',
  '8♠ 8♥ 8♦ 8♣',
  '5♣ 6♣ 7♣ 8♣ 9♣',
];
export function multiplierLine(label, value) {
  if (label.includes(' · ')) return esc(label) + ' = ' + fmt(value);
  const amount = fmt(value);
  return esc(label.endsWith(' ' + amount) ? label.slice(0, -amount.length) : label + ' ') + '×' + amount;
}
function recipe(best) {
  if (!best?.chips) return '';
  const names = Array.from(new Set(best.effects), (id) => {
    const name =
      (jokers[id] || traits[id] || bosses[id] || styles[id] || crews[id])?.[0] ??
      roads[id]?.gift ??
      { bond: 'Link', favor: 'Favor' }[id];
    const n = best.effects.filter((x) => x === id).length;
    return name ? esc(name) + (n > 1 ? ' ×' + n : '') : '';
  }).filter(Boolean);
  return `<details class="recipe"><summary>Score breakdown</summary>
 <small>${fmt(best.chips)} × ${fmt(best.mult)} → ${fmt(best.score)}</small>
 ${best.chipLine && best.multLine ? `<small>Chips · ${esc(best.chipLine)} = ${fmt(best.chips)}</small><small>Multiplier · ${multiplierLine(best.multLine, best.mult)}</small>` : names.length ? `<small>${names.join(' · ')}</small>` : ''}
 ${best.previous ? `<small>+${fmt(best.score - best.previous)} over your last best</small>` : ''}</details>`;
}
export function help(levels = {}, section = 'solo', records = {}) {
  const tabs = { solo: 'Solo', table: 'Multiplayer', hands: 'Combos' };
  const bar = `<div class="help-tabs">${Object.entries(tabs)
    .map(([id, name]) => btn('guide:' + id, name, id === section ? 'goldbtn' : ''))
    .join('')}</div>`;
  const hands = Object.entries(HANDS)
    .map(([id, h], i) => {
      const n = (levels[id] || 1) - 1;
      const best = records[id];
      const sample = examples[i]
        .split(' ')
        .map((x) => `<span class="${/[♥♦]/.test(x) ? 'red' : ''}">${x}︎</span>`)
        .join(' ');
      return `<div class="line rule example-row"><div><b>${h.name}${n ? ' · Lv. ' + (n + 1) : ''}</b><small class="sample">Example ${sample}</small>${best ? `<small class="achieved">Your best · ${fmt(best.score)} · ${fmt(best.wins)} ${best.wins === 1 ? 'win' : 'wins'}</small><div class="specimen">${best.cards.map((c) => card(c)).join('')}</div>${recipe(best)}` : ''}</div><b class="gold"><small>Base score</small>${h.chips + n * h.levelChips} × ${h.mult + n * h.levelMult}</b></div>`;
    })
    .join('');
  const trickRules = `<p>With 5♥ leading, play any 5 to steal the lead or a higher Heart to raise. The last matching rank wins a tie. After 5♣ steals it, 6♥ still beats it. Match the current leader, not a lower card.</p>
  <p>Follow the opening suit before cutting with trump, even with a matching rank. Trump beats every other suit. Only another trump can beat it or tie it. If you can’t match or raise, follow the first suit. Out of that suit? Play trump and beat any trump you can. Out of both? Play anything. The winner starts the next trick. Wild cards play as trump.</p><p>One playable Mirror Joker replaces a random card in a hand or the hidden four. It copies the current winner, including trump. Lead it as the trump Ace. This is separate from your permanent Jokers.</p>`;
  const guide = {
    solo: `${btn('lesson:0', 'Learn in 3 moves', 'goldbtn wide')}
    <div class="solo-help">
    <h3>First deal</h3>
    <p>In Dawn Run, win at least two tricks and score 300 points in eight tricks on Tier 1. The first Long voyage goal is 160. Win a trick to score the four cards on the table plus your Sidecard. The game finds the best combo for you.</p>
    <p><b>Raise</b> to choose trump, swap up to four hidden cards and lead. Promise only as many tricks as you think you can win.</p>
    <p><b>Pass</b> to let the rival choose trump. You earn 1 ¤ per win and 3 ¤ more if they miss.</p>
    <p>Tap a bright card twice to play it. The winner leads next.</p>
    <details><summary>Which card wins?</summary>${trickRules}</details>
    <details><summary>Shadow and escapes</summary>
    <p>Only one legal card? Tap Shadow or press F once per deal to spend it as a Mirror. Copy the current leader or open as a trump Ace. If a trail needs one last win and every legal reply loses, you can use your unused Shadow on any of them. A later match can still beat you. On a Lose step, if you play last and every reply wins, Shadow can copy a losing card on the table instead. On later score gates, reach 130% of the target to buy a second Shadow for 30% of that target. Long voyage requires double and charges one full target. Before the final gate, if you play last and your final card loses with no swaps or Burn left, you may pay 3 Grit for a second Shadow. If you have less Grit, it costs one seal instead.</p>
    <p>In chapter two, the forge and kite paths test your timing. You lead with your strongest suit as trump. Win a gold Win step or let any rival take a Lose step. Switch trades the two numbered goals once. Undo until you play. Two mistakes end the escape. A perfect escape pays 5 extra coins and levels up your best combo. A missed bid still affects your next raise.</p>
    <p>The moon path opens a Glass table. Take exactly one of three tricks there. The Glass table shows all three rival hands. Set trump before leading. A gold rank is trump and ✦ is a Mirror. You have two spare cards. Win the last trick to escape. Reach the bonus score too for 5 more coins and a level for your best combo.</p>
    <p>On defense, tap Gate safe to leave once you can clear. The bidder takes all remaining tricks. Check the seal and coins before accepting.</p></details>
    <details><summary>Sidecard, Grit and Rescue</summary>
    <p>Each win adds 20 chips. Each loss gives 1 Grit, or 2 with Moth. Add your Grit to your next winning multiplier, then reset it.</p>
    <p>When leading, trade a hand card with the Sidecard. When following, redraw the Sidecard from the reserve. Each costs one swap. In Dawn Run, swap back before leading to undo the exchange and reverse any bonuses.</p>
    <p>On defense, select a legal card and tap <b>Swap in</b> to take the lead with the Sidecard. Undo refunds that swap until you play or redraw.</p>
    <p>Keyboard · D trades a card or undoes a defensive trade. R uses Redraw or Rescue.</p>
    <p>If you cannot afford a Card Lab edit, one seal covers it once per shop. Your debt stays. After two consecutive losses, Rescue can draw a legal winning reply to the side for free once per deal. Swapping it into your hand costs one swap.</p></details>
    <details><summary>Score, bids and penalties</summary>
    <p>Reach the score target and take at least two tricks on a Dawn Run opening or Small Blind. Big and Boss Blinds require at least three. In Long voyage, this applies on the fire path and from gate 3 onward. Meet your bid too and you can finish early. Defense normally lasts eight tricks.</p>
    <p>A missed bid costs the amount in red plus all gate pay, bonus coins and interest. Bid and defense payments carry into a retry, even below zero.</p>
    <p>After a miss, your next raise needs one more trick to clear. After two misses, meet your next bid or lose the gate. Defend and clear to reset, or spend three seals before raising.</p>
    <p>The Pact requires you to meet your bid or stop the bidder. It ends when you can no longer win.</p></details>
    <details><summary>Shop and Card Lab</summary>
    <p>Take one free Joker at the first shop. Your last copy, suit change or enhancement goes into your next opening hand. Spend three seals to refresh the shop with a Joker of your choice at its regular price. After the first boss you can buy a choice of three reserve cards before bidding.</p>
    <p>Make your bid to earn 1 ¤ per two unused tricks. Savings earn 1 ¤ per 5 ¤ up to 5 ¤. Bonus Trick lets you risk part of your reward to level the combo you just scored.</p></details>
    <details><summary>Rivals, marked cards and pins</summary>
    <p>Outscore the opening bidder in tricks and clear the gate to earn a seal and their pin. Wear one pin on your next Solo run. Change pins in My deck or the Vault.</p>
    <p>From gate two, win the marked trick to gain a swap. In Blackout you start with one swap. Only a scoring Sidecard refills it. Get 3 ¤ on clear if you defended or met your bid.</p></details>
    <details><summary>Portals and Showdown</summary>
    <h3>Dawn Run</h3><p>Choose one of eight decks. Each chapter starts with an opening, followed by a Small Blind from the left, a Big Blind from the right and a Boss Blind opposite you. Win three or more tricks on Big and Boss Blinds. Meet a boss bid you raise, or pass and take more tricks than the boss. Against Vesper, compare suns instead. Each trick earns one sun and the last earns three. Ties lose. Two chapters win the run. Your route grants lasting powers for this run. Look for a matching Joker in the first shop to unlock a second deck skill.</p><p>After the first boss you can stake 18 ¤ on your final. Choose two wins with trump or two without. Clear the final with those wins to earn another Vault pick. Cancel for a full refund before leaving the shop.</p><p>Spend one Focus per deal to bait a rival into playing high, or bluff when you lead. Save your strongest cards for a gate’s special rule. On open tables, Predict replaces Bluff. Name a rival who will take the trick for +5 ¤. A wrong call costs 3 ¤. After a loss or a clear, open a rival’s invitation in the Vault to start a new three-gate rematch. Open your deck name to read the rules and scout your rivals.</p>
<h3>Long voyage</h3><p>Recover six rays across 18 gates. Each boss frees one ray. Carry a keepsake to level a qualifying combo, or Brave the fire for a 20% higher target and 4–14 extra coins. Clear on defense or meet your bid to earn either reward.</p>
    <p>In Showdown, hit the score target and take more tricks than the opener. If you bid, you must make it. Win an extra Vault pick once per night, twice per run.</p>
    <p>After a Showdown win, Hunt all three can appear at a Big Blind. Pay 12 ¤ once to reveal a marked card from each rival after the swap. Clear on defense or meet your bid. Each capture raises the winning combo one level and collects that rival’s pin in regular Solo.</p>
    <p>At Dawn Gate beat the opener in suns. Each trick earns one sun, the last earns three. Ties lose. Fire adds a Vault pick if you defend or meet your bid.</p></details>
    <details><summary>What survives a run?</summary>
    <p>Retry one lost deal per run on tiers 1–6. Even after losing, keep a change at the Vault. Gain another pick every two nights and one more on victory. Collect 14 Jokers and equip three within your 30-point budget.</p>
    <p>After a clear, your best combo starts one level higher next run. Win at least two tricks from the start. Score 2,400 in your first deal and defend or make your bid for an extra Vault pick. Your last saved Card Lab edit starts in your opening hand. Pins and combo boosts stay out of Daily Deal and multiplayer. Try six styles, eight tiers and Endless after a win. Daily Deal uses your device clock. Solo works offline.</p></details>
    </div>`,
    table: `<h3>Play with friends or bots</h3><p>Host a room and share the invite or add bots. Bring your own deck. Each match lasts three rounds of five tricks.</p>
    <h3>Bid in secret</h3><p>Bid or pass. Only the highest bidder sees the four hidden cards. They can swap up to four cards, choose trump and play first. Equal bids go to the earlier seat. If everyone passes, the lead rotates and everyone scores as a defender.</p>
    <h3>Play one card each</h3>${trickRules}
    <h3>Make the bid or stop it</h3><p>The bidder earns 20 per promised win and 2 per extra trick, or loses 20 per promised win if they fall short. Bid two and take three for 42 points. Each defender earns 10 per trick, even if their own lower bid was higher than their wins. Highest total wins.</p>
    <h3>Deck bonus</h3><p>Prioritize four points of Solo changes in My deck and bring your active jokers. Tap a joker for its once-per-round effect. Win with an enhanced card for +1. Wild counts as trump instead. The bonus is capped at 4 per round. Only a bidder who misses loses their bonus.</p>`,
    hands: `<h3>Combo collection · ${Object.keys(records).length}/9</h3>
    <p>Win with each combo to collect it. Your highest scoring cards stay here, even after a loss.</p><h3>Chips × multiplier</h3><p>Only cards in your best combo add chips. Aces give 11, faces 10 and numbers their printed value. Trump adds its value twice. Each win adds 20 chips. Final points round down.</p>
    ${hands}<p>With Spades as trump, a level 1 Pair of 9♠ and 9♥ earns (10 + 20 + 18 + 9) × 2 = 114 points. Aces can start or end a Straight.</p>
    <h3>Enhancements</h3>${Object.keys(enh)
      .map((k) => `<div class="line rule"><b>${ENHANCEMENTS[k].name}</b>${enh[k]}</div>`)
      .join('')}`,
  };
  dialog(
    'How to play',
    bar +
      guide[section] +
      (section === 'solo'
        ? '<p class="shortcuts">1–8 pick · Enter play · D swap · S sort · Esc clear</p>'
        : ''),
  );
}
let audio;
export let muted = localStorage.getItem('bataktro.mute') === '1';
export function toggleSound() {
  muted = !muted;
  localStorage.setItem('bataktro.mute', muted ? '1' : '0');
}
export function tone(freq = 360, duration = 0.075) {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = freq;
  osc.type = 'triangle';
  gain.gain.setValueAtTime(0.055, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + duration);
}
// Short paper transient under each throw. Reuse the existing mute and volume controls.
export function flick() {
  if (muted || !audio || audio.state !== 'running') return;
  const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.082), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3;
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain();
  filter.type = 'bandpass';
  filter.frequency.value = 1650;
  gain.gain.value = 0.105;
  source.buffer = buffer;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
}
export const controls = () =>
  ib('sound', muted ? 'mute' : 'sound', muted ? 'Enable sound' : 'Mute sound') +
  ib('help', 'help', 'How to play');
export const top = (title, back = 'home') =>
  `<header>${ib(back, 'back', 'Back')}<strong>${title}</strong><div class="row">${controls()}</div></header>`;
