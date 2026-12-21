// @ts-check
import '@fontsource/caprasimo/latin-400.css';
import '@fontsource/bree-serif/latin-400.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/600.css';
import './style.css';
import { crew } from './core/voyage.js';
import { shift, undoShift, glassTrump, glassOpening } from './core/escape.js';
import './ui/cache.css';
import { newTable, tableDeal, confirmSwap, toggleBury } from './core/auction.js';
import {
  classicBid,
  classicResult,
  classicGuide,
  classicHistory,
  buryScreen,
  showScores,
} from './ui/auction.js';
import { lesson } from './ui/lesson.js';
import { entrance } from './ui/home.js';
import { ENHANCEMENTS, SUITS, SUIT_SYMBOL } from './core/cards.js';
import { randomSeed } from './core/rng.js';
import { HANDS } from './core/evaluate.js';
import { collectPins, wearPin, pin } from './core/rivalry.js';
import { pinsDialog } from './ui/pins.js';
import { setup } from './ui/career.js';
import {
  styles,
  locks,
  tierLimit,
  applyEcho,
  record,
  collectCombo,
  dayKey,
  dailyStyle,
} from './core/career.js';

import { pvpText } from './core/pvp.js';
import { equip, fresh, validate, colors, undo, build, backup, restore } from './core/destem.js';
import { jokers, price } from './core/jokers.js';
import {
  newRun,
  takeDelivery,
  afterHours,
  turnSide,
  rescue,
  counter,
  undoCounter,
  chooseSide,
  claim,
  upgrade,
  trump,
  pickTrait,
  retry,
  bid,
  play,
  services,
  buy,
  reroll,
  shopPrice,
  tradeIn,
  sell,
  deckOf,
  enterGate,
  exitOffer,
  walkAway,
  openPortal,
  redeem,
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
import {
  claimPage,
  chipLine,
  factors,
  rewards,
  logbook,
  sideInfo,
  sideRestriction,
  scan,
  bidding,
  title,
  banking,
  trophyDialog,
  inventory,
  profilePage,
  collection,
  shop,
  inspectOffer,
  service,
} from './ui/solo.js';
import { active, blocked, openDefense, board, clearBoard, handAction, ordered, animate } from './ui/hud.js';
import { lobby, masaAction } from './ui/masa.js';
import { dealIn, touchCard, flash } from './ui/flight.js';
import './ui/orbit.css';
import './ui/pond.css';
import './ui/journey.css';
import { setWorld } from './ui/world.js';
import { portal, road, journal, passThrough, meet } from './ui/journey.js';
import { marsh } from './ui/horizon.js';

const storage = 'bataktro.v1';
const tableKey = 'bataktro.table.v1';
let tableGame = null,
  savedRun = null;
try {
  tableGame = JSON.parse(localStorage.getItem(tableKey));
} catch {
  toast('Unable to load Batak table.');
}
const params = new URLSearchParams(location.search);
let style = 'classic',
  tier = 1;
let p = fresh(),
  r = null,
  page = 'home',
  color = p.color,
  readError = false;
try {
  const raw = localStorage.getItem(storage);
  const saved = JSON.parse(raw);
  if (saved) {
    // Translate only the stock name from a pre-collection profile.
    const legacyName = saved.profile?.name === 'Oyuncu' && !Object.hasOwn(saved.profile, 'album');
    p = validate(saved.profile);
    if (legacyName) p.name = 'Player';
    r = saved.run;
    if (r) {
      deckOf(r);
      const interrupted = r.phase === 'play';
      if (upgrade(r)) {
        if (!localStorage.getItem('bataktro.preTricks')) localStorage.setItem('bataktro.preTricks', raw);
        if (interrupted) toast('Old game backed up. This blind has been redealt for the new rules.');
      }
    }
  }
} catch {
  readError = true;
  r = null;
}
function save() {
  if (readError) return toast('Save unavailable. Restore a profile before playing.');
  try {
    if (r?.classicTable) {
      tableGame = r;
      localStorage.setItem(tableKey, JSON.stringify(r));
      return;
    }
    collectPins(p, r);
    localStorage.setItem(storage, JSON.stringify({ profile: p, run: r }));
  } catch {
    toast('Could not save on this device. Back up your profile.');
  }
}
const field = (id) => /** @type {HTMLInputElement} */ ($(id))?.value;
document.body.insertAdjacentHTML('afterbegin', marsh);

function home() {
  setWorld();
  if (r?.classicTable) {
    r = savedRun;
    savedRun = null;
  }
  page = 'home';
  modal.close();
  clearBoard();
  app.className = 'home';
  app.onpointermove = null;
  window.scrollTo(0, 0);
  entrance(p, r, tableGame);
}
let lastScreen = '';
function show(next = page) {
  const screen = next === 'solo' ? r.phase : next;
  if (lastScreen !== screen || page !== next) window.scrollTo(0, 0);
  lastScreen = screen;
  page = next;
  setWorld(page === 'solo' && !r.classicTable ? r.step + Number(r.phase === 'portal') : null);
  if (page === 'home') return home();
  if (page === 'solo' && r.phase === 'play') return board(r);
  clearBoard();
  app.className = '';
  if (page === 'masa') return lobby(p);
  if (page === 'setup') app.innerHTML = setup(p, style, tier);
  if (page === 'deck') app.innerHTML = inventory(p, r);
  if (page === 'profile') {
    app.innerHTML = profilePage(p, r);
    color = p.color;
    swatches();
  }
  if (page === 'solo')
    app.innerHTML = {
      result: classicResult,
      cache: buryScreen,
      claim: claimPage,
      trait: rewards,
      bid: r.classicTable ? classicBid : bidding,
      shop,
      portal,
      bank: banking,
    }[r.phase](r, p);
  if (screen === 'bid') {
    dealIn(app);
    const choices = app.querySelector('.batak-deal .choices');
    if (choices) {
      const bids = Array.from(choices.querySelectorAll('button'));
      const price = (b) => {
        const n = Number(b.dataset.go.split(':')[1]);
        $('wager').textContent = 'Win ' + n + '+ tricks or lose ' + n * 10;
        bids.forEach((v) => v.classList.toggle('goldbtn', v === b));
      };
      for (const b of bids) {
        b.onpointerenter = () => price(b);
        b.onfocus = () => price(b);
      }
      choices.addEventListener('pointerleave', () =>
        price(bids.find((b) => b === document.activeElement) ?? bids[0]),
      );
    }
  }
  if (screen === 'result' && app.querySelector('.victory'))
    flash(app.querySelector('.podium > svg'), 'win', false, 180);
}
function swatches() {
  $('colors').innerHTML = colors
    .map((c, i) =>
      btn(
        'color:' + i,
        `<span class="avatar" style="background:${c}">${c === color ? '✓' : ''}</span>`,
        'bare',
        false,
        'Color ' + (i + 1),
      ),
    )
    .join('');
}
function commit() {
  modal.close();
  save();
  show();
}
function finish(again = '', glass = false) {
  const before = { ...p, album: r.owned ?? p.album, stamps: { ...p.stamps }, stats: { ...p.stats } };
  const wasOpen = Object.keys(styles).filter((id) => locks[id][1](before));
  const oldLimit = tierLimit(p, r.style);
  record(p, r);
  p.stats.runs++;
  p.stats.best = Math.max(p.stats.best, Math.min(6, 1 + Math.floor(r.step / 3)));
  if (r.cleared >= 18) p.stats.wins++;
  const unlocks = Object.keys(styles)
    .filter((id) => !wasOpen.includes(id) && locks[id][1](p))
    .map((id) => styles[id][0]);
  if (tierLimit(p, r.style) > oldLimit) unlocks.push(styles[r.style][0] + ' ' + tierLimit(p, r.style));
  const notice = unlocks.length ? 'Unlocked · ' + unlocks.join(' · ') : '';
  const first = r.picked.length && !localStorage.getItem('bataktro.backed');
  r = null;
  save();
  home();
  if (again) {
    style = again;
    if (!locks[style]?.[1](p)) style = 'classic';
    tier = 1;
    r = newRun(randomSeed(), p.changes, false, style, tier);
    r.owned = [...p.album];
    takeDelivery(p, r);
    applyEcho(p, r);
    wearPin(p, r);
    if (glass) glassOpening(r, p);
    save();
    show('solo');
    return;
  }
  if (notice && !first) toast(notice);
  if (first)
    dialog(
      'Deck saved',
      `<p class="gold">${notice}</p><p>Your deck lives in this browser. Keep a backup code to play on another device.</p>${btn('export', 'Copy backup code', 'wide goldbtn')}`,
    );
}
let crossing = false;
async function route(cmd) {
  if (crossing) return;
  const [a, n, k] = cmd.split(':'),
    i = Number(n);
  if (blocked()) return;
  if (a === 'pins') return pinsDialog(p);
  if (
    a === 'wear' &&
    (i === -1 || p.pins?.includes(i)) &&
    (page === 'setup' || page === 'deck' || r?.phase === 'bank')
  ) {
    if (i === -1) delete p.wearing;
    else p.wearing = pin(i).id;
    return commit();
  }
  if (a === 'close') return modal.close();
  if (a === 'sound') {
    toggleSound();
    const b = app.querySelector('[data-go="sound"]');
    b.innerHTML = icon(muted ? 'mute' : 'sound');
    b.setAttribute('aria-label', muted ? 'Enable sound' : 'Mute sound');
    b.setAttribute('title', b.getAttribute('aria-label'));
    return;
  }
  if (a === 'batak' && page === 'home') {
    savedRun = r;
    r = tableGame ?? newTable((params.get('seed') || randomSeed()).toUpperCase().slice(0, 30));
    save();
    return show('solo');
  }
  if (a === 'batakHelp') return classicGuide();
  if (r?.classicTable) {
    if (a === 'help') return classicGuide();
    if (a === 'history') return classicHistory(r);
    if (a === 'tableScores') return showScores(r);
    if (a === 'pause')
      return dialog(
        'Batak · Deal ' + (r.step + 1) + '/4',
        btn('close', 'Resume', 'goldbtn wide') +
          btn('tableScores', 'Scores', 'wide') +
          btn('home', 'Save and exit', 'wide'),
      );
    if (a === 'deal' && r.phase === 'result') {
      tableDeal(r);
      return commit();
    }
    if (a === 'newTable' && r.phase === 'result' && r.results.length === 4) {
      r = newTable(randomSeed());
      return commit();
    }
  }
  if (a === 'help' && page === 'home')
    return dialog(
      'How to play',
      '<p>The highest bidder sees four hidden cards, can exchange up to four and chooses trump.</p>' +
        btn('lesson:0', 'Play a practice trick', 'goldbtn wide') +
        btn('guide:solo', 'Solo Run · 8 tricks per gate', 'wide') +
        btn('batakHelp', 'Batak · 12 tricks per deal', 'wide') +
        btn('guide:table', 'Multiplayer · 2–6 players', 'wide'),
    );
  if (a === 'lesson') return lesson(i || 0, k, page === 'home' ? (r ? 'Continue run' : 'Start Solo') : '');
  if (a === 'lessonStart' && page === 'home') {
    modal.close();
    return route('solo');
  }
  if (['help', 'hands', 'guide'].includes(a)) {
    const section = a === 'guide' ? n : a === 'hands' ? 'hands' : page === 'masa' ? 'table' : 'solo';
    return help(page === 'solo' ? r.levels : {}, section, p.combos);
  }
  if (a === 'joker')
    return dialog(
      jokers[n][0],
      `<p>Solo · ${jokers[n][2]}</p><p class="gold">Multiplayer · ${pvpText(n)}</p><small>Triggers once per round. Up to 4 bonus points. Only the lead bidder loses bonuses for missing a bid.</small>`,
    );
  if (a === 'equip' && page === 'deck' && !r) {
    equip(p, n);
    return commit();
  }
  if (a === 'home') return home();
  if (a === 'masa' && location.protocol === 'file:')
    return dialog(
      'Offline edition',
      '<p>Solo, Daily Deal and your collection work offline. Open the local server for multiplayer. Use a profile backup code to transfer your deck.</p>',
    );
  if (['profile', 'deck', 'masa'].includes(a)) return show(a);
  if (a === 'color') {
    color = colors[i];
    return swatches();
  }
  if (a === 'save') {
    if (!field('name').trim()) return toast('Enter your name.');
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
    if (r) return toast('Finish your current run first.');
    try {
      const q = await restore(field('code'));
      dialog(
        'Replace your profile?',
        `<p>${esc(q.name)} and their deck will replace your profile on this device.</p>${btn('restore', 'Restore', 'wide goldbtn')}`,
      );
    } catch {
      toast('Invalid backup. Paste the full code.');
    }
    return;
  }
  if (a === 'restore') {
    p = await restore(field('code'));
    readError = false;
    commit();
    return toast('Profile restored.');
  }
  if (a === 'pin' && page === 'deck' && !r) {
    const c = p.changes[i];
    const promoted = [c, ...p.changes.filter((x) => x !== c)];
    build(promoted);
    p.changes = promoted;
    return commit();
  }
  if (a === 'undoAsk')
    return dialog(
      'Undo this change?',
      `<p>This changes your permanent deck. Removing a copy also removes its upgrades.</p>${btn('undo:' + i, 'Undo', 'wide vermilion')}`,
    );
  if (a === 'undo') {
    const edit = p.changes[i];
    const next = undo(p.changes, edit);
    build(next);
    if (r?.phase === 'bank' && edit.kind === 'copy') r.picked = r.picked.filter((c) => c.id !== edit.id);
    p.changes = next;
    return commit();
  }
  if (['sort', 'card', 'clear', 'speed'].includes(a)) return handAction(a, i);
  if (page === 'masa') return masaAction(a, n, k, p, save, home);
  if (a === 'solo' && r) {
    save();
    return show('solo');
  }
  if (a === 'solo' && !params.has('seed')) {
    style = 'classic';
    tier = tierLimit(p, style);
    return show('setup');
  }
  if (page === 'setup' && a === 'style' && Object.hasOwn(styles, n)) {
    style = n;
    tier = tierLimit(p, n);
    return show();
  }
  if (page === 'setup' && a === 'tier' && i > 0 && i <= tierLimit(p, style)) {
    tier = i;
    return show();
  }
  if (!r && (a === 'solo' || (page === 'setup' && ['daily', 'start', 'glassStart'].includes(a)))) {
    const day = a === 'daily' ? dayKey() : '';
    const seed = day ? 'DAILY-' + day : (params.get('seed') || randomSeed()).toUpperCase().slice(0, 30);
    if (!day && (!locks[style][1](p) || tier > tierLimit(p, style))) return;

    r = newRun(seed, p.changes, params.has('dev'), day ? dailyStyle(day) : style, day ? 1 : tier);
    r.daily = day;
    if (!params.has('seed')) {
      takeDelivery(p, r);
      applyEcho(p, r);
      wearPin(p, r);
    }
    r.owned = [...p.album];
    if (a === 'glassStart') glassOpening(r, p);
    save();
    return show('solo');
  }
  if (!r || page !== 'solo') return;
  if (a === 'pause')
    return dialog(
      'Paused',
      `<p>${title(r)} · ${esc(r.seed)}</p>${btn('close', 'Resume', 'goldbtn wide')}${btn('home', 'Save and exit', 'wide')}${btn('quit', 'End run', 'text wide')}`,
    );
  if (a === 'quit')
    return dialog(
      'End this run?',
      `${r.phase === 'portal' && r.reward?.trophy ? btn('trophy', 'Vault pick · Keep playing', 'goldbtn wide') : ''}<p>Choose what to keep in your permanent deck.${r.highlight && r.cleared && !r.daily ? ' Start your next run with +1 level in ' + HANDS[r.highlight.handType].name + '.' : ''}</p>${btn('close', 'Keep playing', 'wide')}${btn('retire', 'Open Vault', 'wide vermilion')}`,
    );
  if (a === 'retire') {
    if (r.phase === 'claim') claim(r);
    r.phase = 'bank';
  }
  if (a === 'bid') {
    bid(r, i);
    if (r.phase === 'play' && r.round.contract > 0) {
      save();
      window.scrollTo(0, 0);
      lastScreen = 'play';
      return openDefense(r);
    }
  }
  if (a === 'counter' || a === 'undoCounter') {
    const [pick] = ordered();
    const restoredPick = r.round.trade?.outgoing;
    if (a === 'undoCounter') undoCounter(r);
    else {
      if (!pick) return toast('Pick a card to trade for the Sidecard.');
      counter(r, pick);
    }
    save();
    return board(r, false, restoredPick);
  }
  if (a === 'turnSide' || a === 'rescue') {
    if (a === 'rescue') rescue(r);
    else turnSide(r);
    modal.close();
    save();
    return handAction('renew', 0);
  }
  if (a === 'buryCard') {
    toggleBury(r, n);
    save();
    show();
    const target = /** @type {HTMLElement} */ (app.querySelector('[data-go="buryCard:' + n + '"]'));
    touchCard(target, !!target?.closest('.fresh'));
    target?.focus({
      preventScroll: true,
    });
    return;
  }
  if (a === 'bury') confirmSwap(r);
  if (a === 'trump') trump(r, n);
  if (a === 'claim' || a === 'press') claim(r, a === 'press');
  if (a === 'retry') retry(r);
  if (a === 'trait') pickTrait(r, n);
  if (a === 'history') return logbook(r);
  if (a === 'scan') return scan(r);
  if (a === 'sidePick') chooseSide(r, i);
  if (a === 'sideInfo') return sideInfo(r);
  if (a === 'runDeck') return dialog('Run deck', collection(deckOf(r).cards));
  if (a === 'draw') {
    const action = app.querySelector('#buttons [data-go="rescue"], #buttons [data-go="turnSide"]');
    if (action && r.phase === 'play') return route(action.getAttribute('data-go'));
    return;
  }
  if (a === 'discard' && r.phase === 'play' && r.round.table.length) {
    if (r.classicTable) return;
    if (r.round.trade) return route('undoCounter');
    if (app.querySelector('.side[data-go="counter"]')) return route('counter');
    if (!r.round.discardsLeft) return toast('No swaps left.');
    return toast((sideRestriction(r) || 'Choose a card other than Mirror.') + ' R to draw.');
  }
  if (a === 'exitOffer') {
    const offer = exitOffer(r);
    if (!offer) return;
    const s = r.round,
      name = crew(s)[s.contract];
    return dialog(
      'Leave the table?',
      `<p>Give ${name} the last ${s.handsLeft} ${s.handsLeft === 1 ? 'trick' : 'tricks'} and clear the gate now.</p><p class="gold">You ${s.taken[0]} – ${offer.them} ${name} · ${offer.seal ? 'Seal won' : 'No seal'}</p><p>Keep playing to win more tricks and coins.</p>${btn('close', 'Keep playing', 'wide')}${btn('walkAway', 'Leave with +' + offer.total + ' ¤', 'goldbtn wide')}`,
    );
  }
  if (a === 'walkAway') walkAway(r);
  if (a === 'chooseTrump')
    return dialog(
      r.round.escape.name,
      '<p>Choose trump before you lead. ' +
        (r.round.escape.exact
          ? 'Take exactly one trick. A second win wakes Pip.'
          : 'Win the last trick to escape.') +
        '</p>' +
        SUITS.map((k) =>
          btn(
            'glassTrump:' + k,
            SUIT_SYMBOL[k] + ' ' + suitNames[k] + (r.round.koz === k ? ' ✓' : ''),
            r.round.koz === k ? 'goldbtn wide' : 'wide',
          ),
        ).join(''),
    );
  if (a === 'glassTrump') glassTrump(r, n);
  if (a === 'shift' || a === 'undoShift') {
    const [pick] = ordered();
    if (a === 'shift') shift(r);
    else undoShift(r);
    save();
    return board(r, false, pick);
  }
  if (a === 'play' || a === 'discard' || a === 'shadow') {
    const ids = ordered();
    if (!ids.length || r.phase !== 'play' || (a === 'discard' && !r.round.discardsLeft)) return;
    const result = play(r, ids, a === 'discard', a === 'shadow');
    if (!r.classicTable) collectCombo(p, r, result);
    if (result?.record) {
      const best = p.combos[result.result.handType];
      best.chipLine = chipLine(result);
      best.multLine = factors(result.result, r);
    }
    save();
    try {
      await animate(ids, result, r.round.score);
    } finally {
      show();
    }
    return;
  }
  if (a === 'buy' && i === 3) return service(r, i);
  if (a === 'buy') return inspectOffer(r, i);
  if (a === 'purchase') buy(r, i);
  if (a === 'replace') tradeIn(r, i, k);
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
            ? 'Remove this card from your run deck.'
            : 'Add a copy of this card.';
    dialog(
      services[o.kind],
      `<div class="craft">${card(original)}${after ? (o.kind === 'copy' ? '+' : '→') + card(after) : ''}</div>
    <p>${effect}</p><p>Balance after purchase · ${trial.money} ¤${trial.purchased[i].seal ? ' · ' + trial.seals + ' seals' : ''}.</p>
    ${btn('craft:' + i + ':' + k + ':' + value, trial.purchased[i].seal ? 'Spend 1 seal' : 'Confirm · ' + o.price + ' ¤', 'wide goldbtn')}
    ${btn('buy:' + i, 'Pick another card', 'wide')}`,
    );
    return;
  }
  if (a === 'craft') buy(r, i, k, cmd.split(':')[3]);
  if (a === 'order') {
    const held = deckOf(r).held;
    return dialog(
      'Order a Joker',
      '<p>Spend 3 seals to refresh the shop with your pick in the first slot. Buy or trade for it at the regular price. You have ' +
        r.money +
        ' ¤.</p>' +
        Object.keys(jokers)
          .filter((id) => !held.includes(id))
          .map((id) => {
            return btn('orderAsk:' + id, jokers[id][0] + ' · ' + shopPrice(r, id) + ' ¤', 'wide');
          })
          .join('') +
        btn('close', 'Cancel', 'text wide'),
    );
  }
  if (a === 'orderAsk') {
    const trial = structuredClone(r);
    reroll(trial, n);
    return dialog(
      jokers[n][0],
      '<p>' +
        jokers[n][2] +
        '</p><p>Replace all offers. ' +
        jokers[n][0] +
        ' will cost ' +
        trial.offers[0].price +
        ' ¤.</p>' +
        btn('reroll:' + n, 'Refresh shop · Spend 3 seals', 'wide goldbtn') +
        btn('order', 'Back', 'wide'),
    );
  }
  if (a === 'reroll') reroll(r, n || '');
  if (a === 'sellAsk')
    return dialog(
      jokers[n][0],
      `<p>${jokers[n][2]}</p>${btn('sell:' + n, 'Sell · ' + Math.floor(price(n) / 2) + ' ¤', 'wide vermilion')}`,
    );
  if (a === 'sell') sell(r, n);
  if (a === 'meet') return meet(r, i);
  if (a === 'atlas') return road(r);
  if (a === 'journal') return journal(r);
  if (a === 'redeem') redeem(r);
  if (a === 'gate') openPortal(r);
  if (a === 'returnShop' && r.phase === 'portal') r.phase = 'shop';
  if (
    (a === 'next' || a === 'flare' || a === 'showdown' || a === 'hunt' || a === 'escape') &&
    r.phase === 'portal'
  ) {
    crossing = true;
    try {
      await passThrough(a === 'flare');
      enterGate(r, a);
    } finally {
      crossing = false;
    }
  }
  if (a === 'endless') afterHours(r);
  if (a === 'trophy' && r.reward?.trophy && ['shop', 'portal'].includes(r.phase)) return trophyDialog(r, p);
  if (a === 'bank') bank(r, p, i);
  if (a === 'unbank') unbank(r, p, i);
  if (a === 'again' && r.phase === 'bank' && Object.hasOwn(styles, n)) {
    if (picks(r) && options(r).length)
      return dialog(
        'Leave unused picks behind?',
        btn(
          'againConfirm:' + n + (k === 'glass' ? ':glass' : ''),
          'Start ' + styles[n][0] + ' anyway',
          'wide vermilion',
        ) + btn('close', 'Back to Vault', 'wide'),
      );
    return finish(n, k === 'glass');
  }
  if (a === 'againConfirm' && r.phase === 'bank' && Object.hasOwn(styles, n)) return finish(n, k === 'glass');
  if (a === 'finish' && picks(r) && options(r).length)
    return dialog('Leave unused picks behind?', btn('confirm', 'Close Vault', 'wide vermilion'));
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
  if (
    page === 'masa' &&
    !modal.open &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    app.querySelector('.table-hand')
  ) {
    if (e.key === 'Escape') dispatch('leave');
    if (/^[1-5]$/.test(e.key))
      /** @type {HTMLButtonElement} */ (
        app.querySelectorAll('.table-hand button')[Number(e.key) - 1]
      )?.click();
    return;
  }
  if (e.key === 'Escape' && active() && !modal.open) {
    e.preventDefault();
    if (e.repeat || blocked()) return;
    if (ordered().length) handAction('clear', 0);
    else dispatch(page === 'solo' ? 'pause' : 'leave');
    return;
  }
  if (!active() || modal.open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const cmd =
    { enter: 'play', f: 'shadow', d: 'discard', r: 'draw', s: 'sort' }[e.key.toLowerCase()] ||
    ('1234567890-='.includes(e.key) && e.key.length === 1 ? 'card:' + '1234567890-='.indexOf(e.key) : null);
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
if (readError) toast('Save unavailable. Restore a backup in your profile.');
if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => toast('Offline storage unavailable.'));
