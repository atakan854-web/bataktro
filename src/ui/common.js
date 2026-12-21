// @ts-check
import { rankLabel, SUIT_SYMBOL, ENHANCEMENTS, isRedSuit } from '../core/cards.js';
import { jokers } from '../core/jokers.js';
import { HANDS } from '../core/evaluate.js';

export const $ = (id) => document.getElementById(id);
export const app = $('app');
export const modal = /** @type {HTMLDialogElement} */ ($('dialog'));
export const fmt = (n) => n.toLocaleString('tr-TR');
export const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const shapes = {
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a7 5 0 0 1 7-5h2a7 5 0 0 1 7 5v2Z"/>',
  group: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 5 0 0 1 14 0v2ZM16 4a4 4 0 0 1 0 8m2 3q5 1 4 6"/>',
  deck: '<rect x="8" y="5" width="13" height="16" rx="2" transform="rotate(12 14 14)"/><path d="M6 19 2 5l9-2m3 7 2 3-3 3-2-3Z"/>',
  sound: '<path d="M3 9h4l6-5v16l-6-5H3ZM17 8q4 4 0 8m3-11q6 7 0 14"/>',
  mute: '<path d="M3 9h4l6-5v16l-6-5H3ZM17 10l5 5m0-5-5 5"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 3l-1 1v1m0 3v.1"/>',
  arrow: '<path d="M9 5l7 7-7 7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  play: '<path fill="currentColor" d="M6 4v16l14-8Z"/>',
  sort: '<path d="M7 3v18m-4-4 4 4 4-4m6 4V3m-4 4 4-4 4 4"/>',
};
export const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round">${shapes[k]}</svg>`;
export const btn = (go, label, cls = '', off = false, title = '') =>
  `<button data-go="${go}" class="${cls}" ${off ? 'disabled' : ''} ${title ? `aria-label="${esc(title)}" title="${esc(title)}"` : ''}>${label}</button>`;
export const ib = (a, s, t) => btn(a, icon(s), 'square', false, t);
export const suit = (s) => `<span class="suit ${isRedSuit(s) ? 'red' : ''}">${SUIT_SYMBOL[s]}︎</span>`;
export const suitNames = { H: 'Kupa', S: 'Maça', D: 'Karo', C: 'Sinek' };
export const enh = {
  kizil: '+4 çarpan',
  cilali: '+30 fiş',
  cifte: 'İki kez puan verir',
  wild: 'Her simgeye uyar',
};
export const card = (c) =>
  `<span class="paper ${isRedSuit(c.suit) ? 'red' : ''} ${c.enhancement || ''}"><b>${rankLabel(c.rank)}</b>${suit(c.suit)}${c.enhancement ? `<small>${ENHANCEMENTS[c.enhancement].name}</small>` : ''}</span>`;
export const jokerList = (ids) => ids.map((id) => btn('joker:' + id, jokers[id][0], 'tag')).join('');
export const avatar = (p) =>
  `<span class="avatar" style="background:${p.color}">${esc([...p.name][0].toLocaleUpperCase('tr'))}</span>`;
export function dialog(title, body) {
  if ($('toast')) document.body.append($('toast'));
  modal.innerHTML = `<div class="line"><h2>${title}</h2>${ib('close', 'close', 'Kapat')}</div>${body}`;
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
    toast('Kopyalandı');
  } catch {
    dialog('Kopyala', `<textarea readonly>${esc(value)}</textarea>`);
    modal.querySelector('textarea').select();
  }
}
export function help(levels = {}) {
  dialog(
    'Nasıl oynanır?',
    `<h3>Yalnız</h3>
  <p>Her turda hedefi en fazla dört elde geç. İhalede kaç elde bitireceğini söyle. Riski sevmiyorsan pas geç. Altı bölümün her birinde üç masa var.</p>
  <p>1–5 kart seç. Yalnızca kombinasyonu oluşturan kartlar puan verir. <b>Koz</b> simgeli kartlar iki kat fiş verir. Fişleri çarpanla çarp, puanı bul. Elini beğenmediysen seçtiklerini değiştir.</p>
  <p>Dükkânda joker al, Fal ile kombinasyonlarını yükselt veya Usta ile desteni düzenle. Kaybetsen de Kasa’da değişikliklerini kalıcı yapabilirsin. Başta bir seçim hakkın var. Her iki bölüm sonunda bir hak daha alırsın. Son masayı geçersen bonusla birlikte beş hakkın olur.</p>
  <h3>Masa</h3><p>Herkes kendi destesini getirir. Beş löveden kaçını alacağını gizlice söyle. En yüksek teklifi veren kozu seçer. Her lövede en yüksek puanlı kombinasyon kazanır. Eşitlikte ilk koltuk öndedir.</p>
  <p>Teklifini tutturursan her vaat ettiğin löve +10, fazlası +1. Tutmazsa teklifinin 10 katını kaybedersin. Kozu seçenin sonucu ikiye katlanır. Üç el sonunda en çok puanı toplayan kazanır.</p>
  <h3>Fiş × çarpan</h3>${Object.entries(HANDS)
    .map(([id, h], i) => {
      const n = (levels[id] || 1) - 1;
      return `<div class="line rule"><span>${h.name} <small>${['En büyük kart', 'Aynı değerden iki', 'İki farklı per', 'Üç eş', 'Beş ardışık', 'Aynı simgeden beş', 'Üçlü ve per', 'Dört eş', 'Aynı simgede kent'][i]}</small></span><b>${h.chips + n * h.levelChips} × ${h.mult + n * h.levelMult}</b></div>`;
    })
    .join('')}<p>As 11, resimli kartlar 10, diğerleri üstündeki sayı kadar fiş verir.</p>
  ${Object.keys(enh)
    .map((k) => `<div class="line rule"><b>${ENHANCEMENTS[k].name}</b>${enh[k]}</div>`)
    .join('')}
  <p>Klavye · 1–8 kart seçer, Enter oynar, D değiştirir, S sıralar.</p>`,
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
export const controls = () =>
  ib('sound', muted ? 'mute' : 'sound', muted ? 'Sesi aç' : 'Sesi kapat') + ib('help', 'help', 'Nasıl oynanır?');
export const top = (title, back = 'home') =>
  `<header>${ib(back, 'back', 'Geri')}<strong>${title}</strong><div class="row">${controls()}</div></header>`;
