// @ts-check
import './ihale.css';
import './shop.css';
import { token } from './tokens.js';
import { hasSuit, SUITS, ENHANCEMENTS, rankLabel, sortCards } from '../core/cards.js';
import { HANDS } from '../core/evaluate.js';
import { jokers, price } from '../core/jokers.js';
import { apply, build, points } from '../core/destem.js';
import { bonus, penalty, bids, bosses, deckOf, stages, services, options, picks } from '../core/run.js';
import { btn, card, dialog, enh, esc, fmt, jokerList, suit, suitNames, top, avatar } from './common.js';

export const title = (r) => `Bölüm ${1 + Math.floor(r.step / 3)} / 6 · ${stages[r.step % 3]}`;
export function bidding(r) {
  const { round: s } = r;
  const { held } = deckOf(r);
  const force = r.boss === 'zor';
  const trumps = s.hand.filter((c) => hasSuit(c, s.koz)).length;
  const path = Array.from(
    { length: 6 },
    (_, b) =>
      `<span>${[0, 1, 2].map((j) => `<i class="${b * 3 + j === r.step ? 'now' : b * 3 + j < r.step ? 'done' : ''}"></i>`).join('')}</span>`,
  ).join('');
  const upgrades = Object.entries(r.levels)
    .map(([id, n]) => btn('hands', HANDS[id].name + ' · Sv. ' + n, 'tag fal'))
    .join('');
  const first = sortCards(s.hand)
    .map((c, i) => `<span class="${hasSuit(c, s.koz) ? 'trump' : ''}" style="--i:${i}">${card(c)}</span>`)
    .join('');
  const choices = (force ? [1, 2] : [1, 2, 3, 0])
    .map((n) => {
      const gain = bonus[n] * (held.includes('ihale') ? 2 : 1);
      const amount = n
        ? `<span class="gain">+${gain} ₺</span><span class="loss">−${penalty[n]} ₺</span>`
        : 'Risksiz';
      return btn('bid:' + n, `<strong>${bids[n]}</strong><small>${amount}</small>`, n ? '' : 'goldbtn');
    })
    .join('');
  return `${top('Yalnız')}<section class="auction">
    <div class="line contract"><h1>${r.boss ? bosses[r.boss][0] : 'İhale'}</h1><span>${title(r)}</span></div>
    <div class="route" aria-label="${r.step + 1}. masa, toplam 18">${path}</div>
    ${r.boss ? `<p class="gold risk">${bosses[r.boss][1]}</p>` : ''}
    <div class="offer"><div><small>HEDEF</small><strong>${fmt(s.target)}</strong></div><div><small>KOZ · ×2 FİŞ</small><strong>${suit(s.koz)}${suitNames[s.koz]}</strong></div></div>
    <div class="line deal-label"><span>İlk elin · <b class="gold">${trumps} koz</b></span><small>${s.handsLeft} el · ${s.discardsLeft} değişim</small></div>
    <div class="first-hand">${first}</div>
    <div class="perks">${jokerList(held)}${upgrades}</div>
    <h2>Hedefi kaç elde geçersin?</h2>
    <div class="grid bids ${force ? 'force' : ''}">${choices}</div>
    <p class="risk">Zamanında bitirirsen <b>ödül</b> alırsın. Gecikirsen oyun sürer, kazancından ceza düşer.</p>
    ${btn('hands', 'Hangi el kaç puan?', 'text gold')}
    </section>
    <div class="foot">${btn('quit', 'Koşuyu sonlandır', 'text')}<span>${esc(r.seed)} · ${r.money} ₺</span></div>`;
}

function cardLabel(id) {
  const [base, copy] = id.split('#');
  return (
    suit(base[0]) +
    rankLabel(/** @type {import('../core/cards.js').Rank} */ (Number(base.slice(1)))) +
    (copy ? ' · Kopya ' + esc(copy) : '')
  );
}

function product(r, i, full, size) {
  const current = r.offers[i];
  const o = current || r.purchased?.[i];
  if (!o) return '<div class="sold">Alındı ✓</div>';
  const h = HANDS[o.id];
  const level = (r.levels[o.id] || 1) + Number(!!current);
  const crafted = o.kind === 'boost' ? ENHANCEMENTS[o.value]?.name : o.kind === 'suit' ? suitNames[o.value] : '';
  const [name, desc] =
    o.kind === 'joker'
      ? [jokers[o.id][0], jokers[o.id][2]]
      : h
        ? [h.name, 'Sv. ' + level + ' · +' + h.levelChips + ' fiş · +' + h.levelMult + ' çarpan']
        : [
            services[o.kind],
            o.cardId ? cardLabel(o.cardId) + (crafted ? ' → ' + crafted : '') : 'Destenden bir kart seç.',
          ];
  const art = token(o.kind === 'joker' ? o.id : o.kind);
  if (!current) {
    const sold = o.kind === 'joker' && !deckOf(r).held.includes(o.id);
    return `<div class="sold">${art}<strong>${name}</strong><span>${desc}</span><b>${sold ? 'Satıldı' : '✓ Alındı'} · ${o.price} ₺</b></div>`;
  }
  let reason = '';
  if (o.kind === 'joker' && full) reason = 'Önce joker sat';
  else if (o.kind === 'remove' && size <= 40) reason = 'En az 40 kart';
  else if (o.kind === 'copy' && size >= 60) reason = 'En fazla 60 kart';
  else if (r.money < o.price) reason = o.price - r.money + ' ₺ eksik';
  return btn(
    'buy:' + i,
    `<small>${['Joker', 'Joker', 'Fal · Bu koşu', 'Usta'][i]}</small>
    ${art}<strong>${name}</strong><span>${desc}</span>
    <b>${o.price} ₺${reason ? '<em>' + reason + '</em>' : ''}</b>`,
    'item item' + i,
    !!reason,
  );
}

export function shop(r) {
  const { held, cards } = deckOf(r);
  const { interest, wager, total } = r.reward;
  const last = r.lastHand;
  const outcome = !r.bid
    ? 'Pas'
    : wager > 0
      ? 'İhale tuttu +' + wager + ' ₺'
      : 'İhale kaçtı −' + Math.abs(wager) + ' ₺';
  return `${top('Dükkân')}<section class="shop">
    <div class="line"><div><h2>Masa senin!</h2><small>${title(r)}</small></div>
    <strong class="money">${r.money} ₺</strong></div>
    <details class="receipt"><summary>${fmt(r.round.score)} / ${fmt(r.round.target)} puan · +${total} ₺</summary>
    <small>Masa +${3 + (r.step % 3)} · Kalan el +${r.round.handsLeft} · Faiz +${interest} · İhale ${wager > 0 ? '+' : ''}${wager}</small>
    <small>Teklif · ${bids[r.bid]} · Oynanan el · ${r.round.handsPlayed}</small>
    </details>
    <small>${last ? 'Son el · ' + esc(last.name) + ' · ' + fmt(last.score) + ' puan · ' : ''}<b class="${wager < 0 ? 'red' : 'gold'}">${outcome}</b></small>
    <div class="grid">${r.offers.map((_, i) => product(r, i, held.length === 5, cards.length)).join('')}</div>
    <div class="line rule"><b>Jokerler · ${held.length}/5</b>${btn('reroll', 'Yenile · ' + (5 + r.refresh) + ' ₺', 'small', r.money < 5 + r.refresh)}</div>
    <div class="row wrap">${
      held
        .map((id) =>
          btn('sellAsk:' + id, token(id) + jokers[id][0] + ' · Sat ' + Math.floor(price(id) / 2) + ' ₺', 'tag'),
        )
        .join('') || '<small>Henüz jokerin yok.</small>'
    }</div>
  </section><div class="foot shop-foot">${btn('runDeck', 'Deste · ' + cards.length)}${btn('next', 'Sonraki tur →', 'goldbtn')}</div>`;
}

export function service(r, i) {
  const o = r.offers[i];
  const notes = {
    copy: 'Kopyalamak istediğin kartı seç. Kasa’da kopya ve ek özellikleri ayrı kaydedilir.',
    remove: 'Çıkarmak istediğin kartı seç. Destende en az 40 kart kalmalı.',
    boost: 'Gücü ve ardından kartı seç. Yeni güç eskisinin yerini alır.',
    suit: 'Yeni simgeyi ve ardından kartı seç.',
  };
  dialog(
    services[o.kind] + ' · ' + o.price + ' ₺',
    `<p>${notes[o.kind]}</p>
    ${
      o.kind === 'boost'
        ? `<select aria-label="Kart gücü" id="value">${Object.keys(enh)
            .map((k) => `<option value="${k}">${ENHANCEMENTS[k].name} · ${enh[k]}</option>`)
            .join('')}</select>`
        : ''
    }
    ${
      o.kind === 'suit'
        ? `<select aria-label="Yeni simge" id="value">${SUITS.map(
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
          const copy = c.id.includes('#') ? '<i aria-label="Kopya">+</i>' : '';
          const item = card(c) + copy;
          const name =
            rankLabel(c.rank) +
            ' ' +
            suitNames[c.suit] +
            (copy ? ' kopya' : '') +
            (c.enhancement ? ' ' + ENHANCEMENTS[c.enhancement].name : '');
          return prefix ? btn(prefix + c.id, item, 'bare', false, name) : `<div title="${name}">${item}</div>`;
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
    drop: 'Sil',
    remove: 'Desteden çıkar',
    boost: ENHANCEMENTS[c.value]?.name,
    suit: '→ ' + suitNames[c.value],
  };
  return cardLabel(c.id) + ' · ' + action[c.kind];
}

function explanation(c) {
  if (c.kind === 'joker') return jokers[c.id][2];
  if (c.kind === 'boost') return enh[c.value];
  if (c.kind === 'copy') return 'Ek özellikler ayrı kaydedilir.';
  if (c.kind === 'drop' || c.kind === 'remove') return 'Kartın ek özellikleri de silinir.';
  return 'Kartın simgesi değişir.';
}

const same = (a, b) => a.id === b.id && a.kind === b.kind;
export function records(p, editable = true, picked = []) {
  return p.changes
    .map((c, i) => {
      if (picked.some((x) => same(x, c))) return '';
      return `<div class="line rule"><span>${edit(c)} · ${points(c)} P
      ${['joker', 'boost'].includes(c.kind) ? '<small>' + explanation(c) + '</small>' : ''}</span>
      ${editable ? btn('undoAsk:' + i, 'Geri al', 'small') : ''}</div>`;
    })
    .join('');
}

export function inventory(p, r) {
  const { cards, held, budget } = build(p.changes);
  return `${top('Destem')}<section class="inventory"><div class="line">
    <h2>${cards.length} kart</h2><b class="gold">${budget} / 30 puan</b></div>
    <p>40–60 kart · ${held.length}/3 joker · ${30 - budget} puan boş</p>
    ${r ? '<small>Kalıcı değişiklikleri koşu sonunda Kasa’da düzenleyebilirsin.</small>' : ''}
    ${records(p, !r) || '<p>Standart desteyle başlıyorsun. Koşu sonunda Kasa’dan kart değişikliklerini ve jokerleri kaydet.</p>'}
    ${btn('profile', 'Profil ve yedek', 'wide')}
    ${collection(cards)}
  </section>`;
}

function candidate(p, c, i, budget) {
  const changes = apply(p.changes, c);
  const delta = changes.reduce((sum, change) => sum + points(change), 0) - budget;
  let blocked = '';
  try {
    build(changes);
  } catch (e) {
    blocked = e.message;
  }
  const amount = delta === 0 ? '0 P' : delta < 0 ? -delta + ' P iade' : delta + ' P';
  return btn(
    'bank:' + i,
    `<span>${edit(c)}<small>${explanation(c)}</small>
    ${blocked ? '<small class="reason">' + esc(blocked) + '</small>' : ''}</span><b>${amount}</b>`,
    'wide goldbtn choice',
    !!blocked,
  );
}

export function banking(r, p) {
  const opts = options(r),
    n = picks(r);
  const { budget, held } = build(p.changes);
  const previous = records(p, true, r.picked);
  const finalScore = r.round.handsPlayed ? fmt(r.round.score) + ' / ' + fmt(r.round.target) + ' puan · ' : '';
  return `<section class="center vault">
    <h1>${r.cleared === 18 ? 'Kahve senin!' : r.round.status === 'lost' ? 'Battın!' : 'Koşu bitti'}</h1>
    <p>Kasa · ${r.cleared} / 18 masa<br>${finalScore}${esc(r.seed)}</p>
    <div class="line rule"><b>${n ? n + ' seçim hakkın var' : 'Seçimler tamam'}</b><b class="gold">${budget} / 30 P</b></div>
    <small>Kalıcı jokerler · ${held.length}/3 · ${30 - budget} puan boş</small>
    ${
      opts.length && n
        ? '<p>Kalıcı destene eklemek istediğin değişiklikleri seç.</p>' +
          opts.map((c, i) => candidate(p, c, i, budget)).join('')
        : !r.picked.length
          ? '<p>Kaydedilecek değişiklik yok. Sonraki koşuda dükkândan joker al veya Usta’ya kart ver.</p>'
          : ''
    }
    ${
      r.picked.length
        ? `<h3>Destem’e kaydedildi</h3>
      <small>Kasayı kapatmadan geri alırsan seçim hakkın iade edilir.</small>
      ${r.picked
        .map(
          (c, i) => `<div class="line rule"><span>${edit(c)}<small>${explanation(c)}</small></span>
        ${btn('unbank:' + i, 'Geri al', 'small')}</div>`,
        )
        .join('')}`
        : ''
    }
    ${previous ? '<h3>Önceki kayıtlar</h3>' + previous : ''}
  </section>${btn('finish', 'Kasayı kapat', 'wide')}`;
}

export function profilePage(p, r = null) {
  return `${top('Profil')}<section class="profile"><h2>${avatar(p)} ${esc(p.name)}</h2>
    <div class="stats">${['Koşu', 'En iyi bölüm', 'Zafer', 'Masa galibiyeti']
      .map(
        (s, i) =>
          `<div><strong>${p.stats[['runs', 'best', 'wins', 'tables'][i]]}</strong><small>${s}</small></div>`,
      )
      .join('')}</div>
    <label>Oyuncu adı<input maxlength="18" id="name" value="${esc(p.name)}"></label>
    <div id="colors" class="row"></div>${btn('save', 'Kaydet', 'goldbtn wide')}
    <h3>Profil yedeği</h3><p>Adını, istatistiklerini ve kalıcı desteni başka cihaza taşı. Devam eden koşu yedeğe dahil olmaz.</p>
    ${btn('export', 'Yedek kodunu kopyala', 'wide')}
    ${
      r
        ? '<p>Yedek yüklemek için önce koşunu bitir.</p>'
        : '<textarea id="code" spellcheck="false" placeholder="Yedek kodunu buraya yapıştır" aria-label="Yedek kodu"></textarea>' +
          btn('import', 'Yedeği geri yükle', 'wide')
    }
  </section>`;
}
