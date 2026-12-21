// @ts-check
import '@fontsource/fraunces/900.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/600.css';
import './style.css';
import { ENHANCEMENTS } from './core/cards.js';
import { randomSeed } from './core/rng.js';
import { fresh, validate, colors, undo, build, backup, restore } from './core/destem.js';
import { jokers, price } from './core/jokers.js';
import {
  newRun,
  bid,
  play,
  services,
  buy,
  reroll,
  sell,
  deckOf,
  nextRound,
  bank,
  unbank,
  options,
  picks,
} from './core/run.js';
import {
  app,
  $,
  modal,
  dialog,
  controls,
  avatar,
  card,
  enh,
  suitNames,
  btn,
  esc,
  icon,
  toast,
  copy,
  help,
  muted,
  toggleSound,
  tone,
} from './ui/common.js';
import { bidding, title, banking, inventory, profilePage, collection, shop, service } from './ui/solo.js';
import { active, blocked, board, clearBoard, handAction, ordered, animate } from './ui/hud.js';
import { lobby, masaAction } from './ui/masa.js';

const storage = 'bataktro.v1';
const params = new URLSearchParams(location.search);
let p = fresh(),
  r = null,
  page = 'home',
  color = p.color,
  readError = false;
try {
  const saved = JSON.parse(localStorage.getItem(storage));
  if (saved) {
    p = validate(saved.profile);
    r = saved.run;
    if (r) deckOf(r);
  }
} catch {
  readError = true;
  r = null;
}
function save() {
  if (readError) return toast('Eski kayıt okunamadı. Yeni profil kaydedilmiyor.');
  try {
    localStorage.setItem(storage, JSON.stringify({ profile: p, run: r }));
  } catch {
    toast('Cihaza kayıt yapılamadı. Profilini yedekle.');
  }
}
const field = (id) => /** @type {HTMLInputElement} */ ($(id))?.value;
function home() {
  page = 'home';
  modal.close();
  clearBoard();
  app.className = 'home';
  window.scrollTo(0, 0);
  const room = sessionStorage.getItem('bataktro.lastRoom');
  const resumable = /^[A-Z]{4}$/.test(room || '');
  const stage = { bank: 'Kasa', shop: 'Dükkân', play: 'Oyun', bid: 'İhale' }[r?.phase];
  const item = (go, s, label, hint, c) =>
    btn(go, `${icon(s)}<span>${label}</span><small>${hint}</small>${icon('arrow')}`, 'menu ' + c);
  app.innerHTML = `<header>${btn('profile', avatar(p) + '<b>' + esc(p.name) + '</b>', 'identity')}<div class="row">${controls()}</div></header>
  <section class="splash">
    <div class="brand"><img src="./papaz.png" alt="" fetchpriority="high"><h1>Bataktro</h1></div>
    <nav>${item('solo', 'play', r ? 'Devam et' : 'Yalnız', r ? stage + ' · ' + (r.step + 1) + '/18' : 'Tek oyuncu', 'goldbtn')}
    ${item('masa', 'group', 'Masa', resumable ? 'Dön · ' + room : '2–6 oyuncu', 'vermilion')}
    ${item('deck', 'deck', 'Destem', build(p.changes).cards.length + ' kart', 'cream')}</nav>
    ${btn('help', icon('help') + 'Nasıl oynanır?', 'text guide')}
  </section><div class="signature">♠ <i>♥</i> ♣ <i>♦</i></div>`;
}
let lastScreen = '';
function show(next = page) {
  const screen = next === 'solo' ? r.phase : next;
  if (lastScreen !== screen || page !== next) window.scrollTo(0, 0);
  lastScreen = screen;
  page = next;
  if (page === 'home') return home();
  if (page === 'solo' && r.phase === 'play') return board(r);
  clearBoard();
  app.className = '';
  if (page === 'masa') return lobby(p);
  if (page === 'deck') app.innerHTML = inventory(p, r);
  if (page === 'profile') {
    app.innerHTML = profilePage(p, r);
    color = p.color;
    swatches();
  }
  if (page === 'solo') app.innerHTML = { bid: bidding, shop, bank: banking }[r.phase](r, p);
}
function swatches() {
  $('colors').innerHTML = colors
    .map((c, i) =>
      btn(
        'color:' + i,
        `<span class="avatar" style="background:${c}">${c === color ? '✓' : ''}</span>`,
        'bare',
        false,
        'Renk ' + (i + 1),
      ),
    )
    .join('');
}
function commit() {
  modal.close();
  save();
  show();
}
function finish() {
  p.stats.runs++;
  p.stats.best = Math.max(p.stats.best, 1 + Math.floor(r.step / 3));
  if (r.cleared === 18) p.stats.wins++;
  const first = r.picked.length && !localStorage.getItem('bataktro.backed');
  r = null;
  save();
  home();
  if (first)
    dialog(
      'Desten güncellendi',
      `<p>Yeni desten bu tarayıcıya kaydedildi. Cihaz değiştirirsen profilini geri almak için yedek kodunu sakla.</p>${btn('export', 'Yedeği kopyala', 'wide goldbtn')}`,
    );
}
async function route(cmd) {
  const [a, n, k] = cmd.split(':'),
    i = Number(n);
  if (blocked()) return;
  if (a === 'close') return modal.close();
  if (a === 'sound') {
    toggleSound();
    const b = app.querySelector('[data-go="sound"]');
    b.innerHTML = icon(muted ? 'mute' : 'sound');
    b.setAttribute('aria-label', muted ? 'Sesi aç' : 'Sesi kapat');
    b.setAttribute('title', b.getAttribute('aria-label'));
    return;
  }
  if (['help', 'hands', 'guide'].includes(a)) {
    const section =
      a === 'guide'
        ? n
        : a === 'hands'
          ? 'hands'
          : page === 'masa'
            ? 'table'
            : page === 'solo' && r.phase === 'play'
              ? 'hands'
              : 'solo';
    return help(page === 'solo' ? r.levels : {}, section);
  }
  if (a === 'joker') return dialog(jokers[n][0], `<p>${jokers[n][2]}</p>`);
  if (a === 'home') return home();
  if (['profile', 'deck', 'masa'].includes(a)) return show(a);
  if (a === 'color') {
    color = colors[i];
    return swatches();
  }
  if (a === 'save') {
    if (!field('name').trim()) return toast('Oyuncu adını yaz.');
    p.name = field('name').trim();
    p.color = color;
    save();
    return home();
  }
  if (a === 'export') {
    const code = await backup(p);
    await copy(code);
    localStorage.setItem('bataktro.backed', '1');
    return;
  }
  if (a === 'import') {
    if (r) return toast('Önce devam eden koşuyu bitir.');
    try {
      const q = await restore(field('code'));
      dialog(
        'Profili değiştir?',
        `<p>${esc(q.name)} adlı profil ve destesi bu cihazdaki profilin yerine geçecek.</p>${btn('restore', 'Geri yükle', 'wide goldbtn')}`,
      );
    } catch {
      toast('Yedek kodu okunamadı. Kodu eksiksiz yapıştır.');
    }
    return;
  }
  if (a === 'restore') {
    p = await restore(field('code'));
    readError = false;
    commit();
    return toast('Profil geri yüklendi.');
  }
  if (a === 'undoAsk')
    return dialog(
      'Değişiklik geri alınsın mı?',
      `<p>Bu işlem kalıcı desteni değiştirir. Kopyayı silersen üzerindeki özellikler de silinir.</p>${btn('undo:' + i, 'Geri al', 'wide vermilion')}`,
    );
  if (a === 'undo') {
    const edit = p.changes[i];
    const next = undo(p.changes, edit);
    build(next);
    if (r?.phase === 'bank' && edit.kind === 'copy') r.picked = r.picked.filter((c) => c.id !== edit.id);
    p.changes = next;
    return commit();
  }
  if (['sort', 'card', 'clear'].includes(a)) return handAction(a, i);
  if (page === 'masa') return masaAction(a, n, k, p, save, home);
  if (a === 'solo') {
    r ??= newRun((params.get('seed') || randomSeed()).toUpperCase().slice(0, 30), p.changes, params.has('dev'));
    save();
    return show('solo');
  }
  if (!r || page !== 'solo') return;
  if (a === 'pause')
    return dialog(
      'Mola',
      `<p>${title(r)} · ${esc(r.seed)}</p>${btn('close', 'Devam et', 'goldbtn wide')}${btn('home', 'Kaydet ve çık', 'wide')}${btn('quit', 'Koşuyu sonlandır', 'text wide')}`,
    );
  if (a === 'quit')
    return dialog(
      'Koşuyu bitir?',
      `<p>Kasa’ya gidip kalıcı destene ekleyeceğin değişiklikleri seçebilirsin.</p>${btn('retire', 'Kasa’ya git', 'wide vermilion')}`,
    );
  if (a === 'retire') r.phase = 'bank';
  if (a === 'bid') bid(r, i);
  if (a === 'pile') return dialog('Çekilecek kartlar', collection(r.round.drawPile));
  if (a === 'runDeck') return dialog('Koşu destesi', collection(deckOf(r).cards));
  if (a === 'play' || a === 'discard') {
    const ids = ordered();
    if (!ids.length || r.phase !== 'play' || (a === 'discard' && !r.round.discardsLeft)) return;
    const result = play(r, ids, a === 'discard');
    save();
    try {
      await animate(ids, result, r.round.score);
    } finally {
      show();
    }
    return;
  }
  if (a === 'buy' && i === 3) return service(r, i);
  if (a === 'buy') buy(r, i);
  if (a === 'service') {
    const o = r.offers[i],
      value = field('value') || '';
    const original = deckOf(r).cards.find((c) => c.id === k);
    const trial = structuredClone(r);
    buy(trial, i, k, value);
    const after = deckOf(trial).cards.find((c) => c.id === k);
    const effect =
      o.kind === 'boost'
        ? ENHANCEMENTS[value].name + ' · ' + enh[value]
        : o.kind === 'suit'
          ? suitNames[original.suit] + ' → ' + suitNames[value]
          : o.kind === 'remove'
            ? 'Kart koşu destenden çıkacak.'
            : 'Aynı karttan bir tane daha alacaksın.';
    dialog(
      services[o.kind],
      `<div class="craft">${card(original)}${after ? (o.kind === 'copy' ? '+' : '→') + card(after) : ''}</div>
    <p>${effect}</p><p>İşlemden sonra ${r.money - o.price} ₺ kalacak.</p>
    ${btn('craft:' + i + ':' + k + ':' + value, 'Onayla · ' + o.price + ' ₺', 'wide goldbtn')}
    ${btn('buy:' + i, 'Başka kart seç', 'wide')}`,
    );
    return;
  }
  if (a === 'craft') buy(r, i, k, cmd.split(':')[3]);
  if (a === 'reroll') reroll(r);
  if (a === 'sellAsk')
    return dialog(
      jokers[n][0],
      `<p>${jokers[n][2]}</p>${btn('sell:' + n, 'Sat · ' + Math.floor(price(n) / 2) + ' ₺', 'wide vermilion')}`,
    );
  if (a === 'sell') sell(r, n);
  if (a === 'next') nextRound(r);
  if (a === 'bank') bank(r, p, i);
  if (a === 'unbank') unbank(r, p, i);
  if (a === 'finish' && picks(r) && options(r).length)
    return dialog('Kalan seçimlerden vazgeç?', btn('confirm', 'Kasayı kapat', 'wide vermilion'));
  if (a === 'finish' || a === 'confirm') return finish();
  commit();
}
function dispatch(cmd) {
  tone();
  route(cmd).catch((e) => toast(e.message));
}
document.addEventListener('click', (e) => {
  const b = /** @type {HTMLElement} */ (e.target).closest('button[data-go]');
  if (b) dispatch(b.getAttribute('data-go'));
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && active() && !modal.open) {
    e.preventDefault();
    if (e.repeat || blocked()) return;
    if (ordered().length) handAction('clear', 0);
    else dispatch(page === 'solo' ? 'pause' : 'leave');
    return;
  }
  if (!active() || modal.open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const cmd =
    { enter: 'play', d: 'discard', s: 'sort' }[e.key.toLowerCase()] ||
    (/^[1-8]$/.test(e.key) ? 'card:' + (Number(e.key) - 1) : null);
  if (cmd) {
    e.preventDefault();
    dispatch(cmd);
  }
});
const invite = params.get('masa');
if (/^[A-Z]{4}$/.test(invite || '')) {
  page = 'masa';
  lobby(p, invite);
  history.replaceState(null, '', location.pathname);
} else home();
if (readError) toast('Kayıt okunamadı. Profilinden yedeğini geri yükle.');
