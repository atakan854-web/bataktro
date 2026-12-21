// @ts-check
import { SUITS, ENHANCEMENTS, sortCards } from '../core/cards.js';
import { HANDS } from '../core/evaluate.js';
import { jokers } from '../core/jokers.js';
import { build, points } from '../core/destem.js';
import { bonus, penalty, bids, bosses, deckOf, stages, services, options, picks } from '../core/run.js';
import { btn, card, dialog, enh, esc, fmt, jokerList, suit, suitNames, top, avatar } from './common.js';

export const title = (r) => `Bölüm ${1 + Math.floor(r.step / 3)} / 6 · ${stages[r.step % 3]}`;
export function bidding(r) {
  const { round: s } = r;
  const { held } = deckOf(r);
  return `${top('Yalnız')}<section class="center">
    <div class="eyebrow">${title(r)}</div><h1>${r.boss ? bosses[r.boss][0] : 'İhale'}</h1>
    ${r.boss ? `<p class="gold">${bosses[r.boss][1]}</p>` : ''}
    <div class="offer"><div><small>HEDEF</small><strong>${fmt(s.target)}</strong></div><div><small>KOZ</small><strong>${suit(s.koz)} ${suitNames[s.koz]}</strong></div></div>
    <p>Hedefi kaç elde geçersin?</p>
    <div class="grid bids">${[1, 2, 3, 0].map((n) => btn('bid:' + n, `<strong>${bids[n]}</strong><small>${n ? '+' + bonus[n] * (held.includes('ihale') ? 2 : 1) + ' ₺ / −' + penalty[n] + ' ₺' : 'Risksiz'}</small>`, n ? '' : 'goldbtn', r.boss === 'zor' && ![1, 2].includes(n))).join('')}</div>
    <p>${s.handsLeft} elin, ${s.discardsLeft} değişim hakkın var. ${suitNames[s.koz]} iki kat fiş verir.</p>
    <div class="row wrap">${jokerList(held)}</div></section>
    <div class="foot">${btn('quit', 'Koşuyu sonlandır', 'text')}<span>${esc(r.seed)} · ${r.money} ₺</span></div>`;
}

export function shop(r) {
  const { held } = deckOf(r),
    { interest, wager, total } = r.reward;
  return `${top('Dükkân')}<section><div class="line"><div><small>${title(r)}</small><h2>Masa senin!</h2></div><strong class="money">${r.money} ₺</strong></div>
  <p>+${total} ₺ kazandın · Masa ${3 + (r.step % 3)} · Kalan el ${r.round.handsLeft} · Faiz ${interest} · İhale ${wager}</p>
  <div class="grid">${r.offers
    .map((o, i) => {
      if (!o) return '<div class="sold">Alındı ✓</div>';
      const h = HANDS[o.id];
      const [name, desc] =
        o.kind === 'joker'
          ? [jokers[o.id][0], jokers[o.id][2]]
          : h
            ? [h.name, `Seviye ${(r.levels[o.id] || 1) + 1} · +${h.levelChips} fiş, +${h.levelMult} çarpan`]
            : [services[o.kind], 'Destenden bir kart seç.'];
      return btn(
        'buy:' + i,
        `<small>${['JOKER', 'JOKER', 'FAL', 'USTA'][i]}</small><strong>${name}</strong><span>${desc}</span><b>${o.price} ₺</b>`,
        'item item' + i,
        r.money < o.price || (i < 2 && held.length === 5),
      );
    })
    .join('')}</div>
  <div class="line rule"><b>Jokerler · ${held.length}/5</b>${btn('reroll', 'Yenile · ' + (5 + r.refresh) + ' ₺', 'small', r.money < 5 + r.refresh)}</div>
  <div class="row wrap">${held.map((id) => btn('sellAsk:' + id, jokers[id][0] + ' · Sat', 'tag')).join('') || '<small>Henüz jokerin yok.</small>'}</div></section>
  <div class="foot">${btn('runDeck', 'Desteyi gör')}${btn('next', 'Sonraki tur →', 'goldbtn')}</div>`;
}
export function service(r, i) {
  const o = r.offers[i];
  dialog(
    services[o.kind] + ' · ' + o.price + ' ₺',
    `<p>${o.kind === 'copy' ? 'Kopya ve ek özellikleri Kasa’da ayrı seçimlerdir.' : 'Kartını seç.'}</p>
  ${
    o.kind === 'boost'
      ? `<select id="value">${Object.keys(enh)
          .map((k) => `<option value="${k}">${ENHANCEMENTS[k].name} · ${enh[k]}</option>`)
          .join('')}</select>`
      : ''
  }
  ${o.kind === 'suit' ? `<select id="value">${SUITS.map((k) => `<option value="${k}">${suitNames[k]}</option>`).join('')}</select>` : ''}
  ${collection(deckOf(r).cards, 'service:' + i + ':')}`,
  );
}
export function collection(cards, prefix = '') {
  return `<div class="collection">${sortCards(cards, 'suit')
    .map((c) => (prefix ? btn(prefix + c.id, card(c), 'bare') : card(c)))
    .join('')}</div>`;
}
function edit(c) {
  if (c.kind === 'joker') return `${jokers[c.id][0]} · Joker`;
  const value = c.kind === 'boost' ? ENHANCEMENTS[c.value].name : c.kind === 'suit' ? suitNames[c.value] : '';
  const n = Number(c.id.slice(1).split('#')[0]);
  return `${suit(c.id[0])} ${{ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[n] || n}${c.id.includes('#') ? ' (kopya ' + c.id.split('#')[1] + ')' : ''} · ${value || { remove: 'Çıkar', copy: 'Kopyala', drop: 'Kopyayı sil' }[c.kind]}`;
}
export function records(p, editable = true) {
  return p.changes
    .map(
      (c, i) =>
        `<div class="line rule"><span>${edit(c)} · ${points(c)} P</span>${editable ? btn('undoAsk:' + i, 'Geri al', 'small') : ''}</div>`,
    )
    .join('');
}
export function inventory(p, r) {
  const { cards, held, budget } = build(p.changes);
  return `${top('Destem')}<section><div class="line"><h2>${cards.length} kart</h2><b class="gold">${budget} / 30 puan</b></div>
  <p>Koşulara ve masalara bu desteyle girersin. 40–60 kart ve en fazla 3 joker taşıyabilirsin.</p>
  <div class="row wrap">${jokerList(held) || '<small>Kasa’dan joker ekleyebilirsin.</small>'}</div>
  ${collection(cards)}
  ${r ? '<p>Kalıcı değişiklikleri koşu sonunda Kasa’da düzenleyebilirsin.</p>' : ''}
  ${records(p, !r)}</section>${btn('profile', 'Profil ve yedek', 'wide')}`;
}
export function banking(r, p) {
  const opts = options(r),
    n = picks(r);
  return `<section class="center"><div class="eyebrow">Kasa · ${r.cleared} / 18 masa</div>
  <h1>${r.cleared === 18 ? 'Kahve senin!' : r.round.status === 'lost' ? 'Battın!' : 'Koşu bitti'}</h1>
  <p>${fmt(r.round.score)} / ${fmt(r.round.target)} puan · ${esc(r.seed)}</p>
  <div class="line rule"><b>${n} seçim hakkın var</b><b class="gold">${build(p.changes).budget} / 30 P</b></div>
  ${opts.length && n ? '<p>Kalıcı destene eklemek istediğin değişiklikleri seç.</p>' : !r.picked.length ? '<p>Kaydedilecek değişiklik yok. Sonraki koşuda dükkândan joker al veya Usta’ya kart ver.</p>' : '<p>Seçimlerin Destem’e kaydedildi.</p>'}
  ${n ? opts.map((c, i) => btn('bank:' + i, edit(c) + ' · ' + (c.kind === 'drop' ? 'Sil' : points(c) + ' P'), 'wide goldbtn')).join('') : ''}
  ${p.changes.length ? `<h3>Kalıcı desten</h3>${records(p)}` : ''}
  </section>${btn('finish', 'Kasayı kapat', 'wide')}`;
}
export function profilePage(p) {
  return `${top('Profil')}<section><h2>${avatar(p)} ${esc(p.name)}</h2>
  <div class="stats">${['Koşu', 'En iyi bölüm', 'Zafer', 'Masa galibiyeti'].map((s, i) => `<div><strong>${p.stats[['runs', 'best', 'wins', 'tables'][i]]}</strong><small>${s}</small></div>`).join('')}</div>
  <label>Oyuncu adı<input maxlength="18" id="name" value="${esc(p.name)}"></label>
  <div id="colors" class="row"></div>${btn('save', 'Kaydet', 'goldbtn wide')}
  <h3>Profil yedeği</h3><p>Adın, istatistiklerin ve kalıcı desten bu tarayıcıda saklanır. Başka bir cihaza taşımak için yedek kodunu kullan.</p>
  ${btn('export', 'Yedek kodunu kopyala', 'wide')}
  <textarea id="code" placeholder="Yedek kodunu buraya yapıştır" aria-label="Yedek kodu"></textarea>${btn('import', 'Yedeği geri yükle', 'wide')}</section>`;
}
