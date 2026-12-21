// @ts-check
import { token } from './tokens.js';
import { faceArt } from '../render/print.js';
import { icon, pip } from './pixels.js';
export { icon };
import { rankLabel, SUIT_SYMBOL, ENHANCEMENTS, isRedSuit } from '../core/cards.js';
import { jokers } from '../core/jokers.js';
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
export const enh = {
  kizil: '+4 multiplier',
  cilali: '+30 chips',
  cifte: 'Scores twice',
  wild: 'Trump in play, any suit when scoring',
};
export const card = (c) =>
  `<span class="paper ${isRedSuit(c.suit) ? 'red' : ''} ${c.enhancement || ''}">${faceArt(c)}<b>${rankLabel(c.rank)}</b>${suit(c.suit)}${c.enhancement ? `<small>${ENHANCEMENTS[c.enhancement].name}</small>` : ''}</span>`;
export const jokerList = (ids) => ids.map((id) => btn('joker:' + id, token(id) + jokers[id][0], 'tag')).join('');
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
  const guide = {
    solo: `${btn('lesson:0', 'Learn in 3 moves', 'goldbtn wide')}
    <h3>Win a trick</h3><p>You and three rivals each play one card. Those four cards are a trick. You play first. Tap a bright card twice or pick it and press Play.</p>
    <p>Match the first symbol (the suit). Beat the highest card if you can. A beats K, Q, J, then 10 down to 2. Out of that suit? Play your power suit (trump) and beat any trump you can. Out of both? Play anything.</p>
    <p>Highest trump wins. Without trump, the highest card of the first suit wins. Ties go to the earlier card. The winner leads next. Wild cards count as trump in play.</p>
    <h3>Turn wins into points</h3><p>Win and the four cards join the Sidecard. Your best combo scores automatically, plus 20 chips per win. After each loss you gain 1 Grit. Each Grit adds 1 to your next winning multiplier, then resets.</p>
    <p>When leading, swap a card from your hand with the Sidecard. When following, swap the Sidecard for the next card shown instead.</p>
    <h3>Beat the blind</h3><p>Each stage is a blind. Reach the target within eight tricks. Your bid is how many you promise to win. Meet both goals to finish early. Miss the bid and pay the penalty after eight tricks. Every boss needs two wins. The Pact also requires your bid.</p>
    <p>Every two unused tricks earn 1 ¤. You earn 1 ¤ interest per 5 ¤ saved, up to 5 ¤. Bonus Trick risks some reward on one more trick to upgrade the combo that cleared the blind.</p>
    <h3>Build your deck</h3><p>Buy jokers, change cards and level up combos in the shop. After the first boss you can spend spare coins before bidding to choose a new Sidecard from three reserves. Pick a perk after each boss. You can retry one lost blind per run.</p>
    <p>Even after a loss, save a change in the Vault. Earn extra picks every two sectors, up to five on victory. Collect 14 jokers and equip three. Your permanent deck has a 30-point budget.</p>
    <h3>Keep exploring</h3><p>Clear 18 blinds to win and unlock Endless for that run. Try six styles with eight tiers each. Daily Deal follows your device clock. Solo works offline.</p>`,
    table: `<h3>Play with friends or bots</h3><p>Host a room and share the invite or add bots. Bring your own deck. Each match lasts three rounds of five tricks.</p>
    <h3>Bid in secret</h3><p>Predict how many tricks you will win. The highest bidder picks trump and plays first. The earlier seat breaks a tie.</p>
    <h3>Play one card each</h3><p>Follow the first suit and beat the top card if you can. If you have none, play trump and beat any trump you can. Otherwise play anything. Highest trump wins, or highest of the first suit if no trump appears. Earlier cards win ties. The winner leads next.</p>
    <h3>Make your bid</h3><p>Score 10 per promised win and 1 per extra win. Fall short and lose 10 times your bid instead. The trump picker doubles that result. Bid two and take three for 21 points, or 42 if you picked trump. Highest total wins.</p>
    <h3>Deck bonus</h3><p>Prioritize four points of Solo changes in My deck and bring your active jokers. Tap a joker for its once-per-round effect. Win with an enhanced card for +1. Wild counts as trump instead. Make your bid to collect up to 4 bonus points after doubling.</p>`,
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
      (section === 'solo' ? '<p class="shortcuts">1–8 pick · Enter play · D swap · S sort · Esc clear</p>' : ''),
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
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3;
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
  ib('sound', muted ? 'mute' : 'sound', muted ? 'Enable sound' : 'Mute sound') + ib('help', 'help', 'How to play');
export const top = (title, back = 'home') =>
  `<header>${ib(back, 'back', 'Back')}<strong>${title}</strong><div class="row">${controls()}</div></header>`;
