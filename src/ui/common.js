// @ts-check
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
    : `<span class="paper ${c.copied ? 'echoed' : ''} ${isRedSuit(c.suit) ? 'red' : ''} ${c.enhancement || ''}">${faceArt(c)}<b>${rankLabel(c.rank)}</b>${suit(c.suit)}${c.enhancement ? `<small>${ENHANCEMENTS[c.enhancement].name}</small>` : ''}</span>`;
export const jokerList = (ids) =>
  ids.map((id) => btn('joker:' + id, token(id) + jokers[id][0], 'tag')).join('');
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
  hide = setTimeout(() => node.classList.remove('on'), 2700);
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
    const name = (jokers[id] || traits[id] || bosses[id] || styles[id])?.[0];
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
  <p>Trump beats every other suit. Only another trump can beat it or tie it. If you can’t match or raise, follow the first suit. Out of that suit? Play trump and beat any trump you can. Out of both? Play anything. The winner starts the next trick. Wild cards play as trump.</p><p>One playable Mirror Joker replaces a random card in a hand or the hidden four. It copies the current winner, including trump. Lead it as the trump Ace. This is separate from your permanent Jokers.</p>`;
  const guide = {
    solo: `${btn('lesson:0', 'Learn in 3 moves', 'goldbtn wide')}
    <h3>Win a trick</h3><p>You and three rivals each play one card. Those four cards are a trick. The bidder leads. Tap a bright card twice or pick it and press Play.</p>
    ${trickRules}
    <h3>Raise or defend</h3><p>The highest bidder sees the four hidden cards. Swap up to four with cards in your hand, choose trump and lead. Win at least your bid for the green reward. Fall short and pay the red amount. Pass to let the rival choose trump and lead. You earn 1 ¤ per trick and 3 ¤ extra if the bidder falls short. You have no bid to miss. Bid and defense payments carry over to a retry, even if your balance goes below zero.</p>
    <h3>Turn wins into points</h3><p>Win and the four cards join the Sidecard. Your best combo scores automatically, plus 20 chips per win. After each loss you gain 1 Grit. Each Grit adds 1 to your next winning multiplier, then resets.</p>
    <p>When leading, swap a card from your hand with the Sidecard. When following, swap the Sidecard for the next card shown instead. On defense, if the Sidecard can legally take the lead, select a playable card and tap Swap in to trade it for the Sidecard. This costs one swap. Undo refunds it until you play or redraw.</p>
    <h3>The stolen sunrise</h3><p>Win 18 gates to bring morning back to the pond. Each boss frees one ray. Win more tricks than the opening bidder and clear the blind to earn a seal. Three seals buy a shop reroll. After shopping, enter the next portal. Carry an item and complete its challenge. The first qualifying combo gains a level when you clear and either make your bid or defend. Fire raises the target by 20% for 4 to 14 extra coins on a clear. At Dawn Gate, fire adds a Vault pick. Beat the opening bidder in suns at that last gate. Each trick earns one sun, and the eighth earns three. Ties lose.</p><h3>Beat the blind</h3><p>Each stage is a blind. Reach the target within eight tricks. Your bid is how many you promise to win. Meet both goals to finish early. Defenders play all eight tricks. Win at least two tricks on bosses and from gate 7 onward. After missing a bid, your next raise needs one extra trick to clear the gate. Miss twice in a row and your next raise is binding. Make it or lose that deal. Pass and clear to reset, or spend three seals before bidding. The Pact requires you to make your own bid or stop the rival.</p>
    <p>Every two unused tricks earn 1 ¤. You earn 1 ¤ interest per 5 ¤ saved, up to 5 ¤. Bonus Trick risks some reward on one more trick to upgrade the combo that cleared the blind.</p>
    <h3>Build your deck</h3><p>Buy jokers, change cards and level up combos in the shop. After the first boss you can spend spare coins before bidding to choose a new Sidecard from three reserves. Pick a perk after each boss. You can retry one lost blind per run.</p>
    <p>Even after a loss, save a change in the Vault. Earn extra picks every two nights, up to five on victory or six for a fire finish. Collect 14 jokers and equip three. Your permanent deck has a 30-point budget.</p>
    <h3>Keep exploring</h3><p>Clear 18 blinds to win and unlock Endless for that run. Try six styles with eight tiers each. Daily Deal follows your device clock. Solo works offline.</p>`,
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
