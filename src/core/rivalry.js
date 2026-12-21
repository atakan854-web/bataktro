// @ts-check
import { circuit } from './blinds.js';
import { legalCards, leader, suitOf } from './trick.js';
import { destination, tactic, tell } from './voyage.js';
import { rankLabel, SUIT_SYMBOL } from './cards.js';

// One public card, chosen entirely from the rival's own hand. A pass can
// change the suit and the hand, so only announce after the exchange.
export function announce(s) {
  if (s.hunt) s.marks = [1, 2, 3].map((seat) => publicCard(s, seat));
  else {
    s.mark = publicCard(s, s.rival.seat);
    if (s.spy) s.marks = [s.mark, publicCard(s, s.rival.seat === 1 ? 3 : 1)].filter(Boolean);
  }
}
function publicCard(s, seat) {
  const hand = s.others[seat - 1].filter((c) => !c.mirror);
  const move = tell(s.stop, seat);
  const style = tactic(s.stop, seat);
  const weight = (c) => {
    const tr = suitOf(c, s.koz) === s.koz;
    const length = hand.filter((x) => suitOf(x, s.koz) === suitOf(c, s.koz)).length;
    if (move === 1) return Number(tr) * 100 + c.rank;
    if (move === 4) return Number(!tr) * 100 + 16 * length - c.rank;
    if (style === 0) return -16 * length + c.rank;
    return style === 1 ? c.rank : -c.rank;
  };
  const card = hand.sort((a, b) => weight(b) - weight(a))[0];
  if (card) return { seat, card, claimed: null };
}
export const marks = (s) => s.marks ?? (s.mark ? [s.mark] : []);
export const caught = (s) => marks(s).filter((m) => m.claimed === 0);
export const markedName = (m) => rankLabel(m.card.rank) + SUIT_SYMBOL[m.card.suit] + '︎';
export function guard(s, seat) {
  const mark = marks(s).find((m) => m.seat === seat);
  if (!mark || mark.seat !== seat || mark.claimed !== null) return;
  const options = legalCards(s.others[seat - 1], s.table, s.koz);
  const card = options.find((c) => c.id === mark.card.id);
  if (!card) return;
  // Lead the public card. On a reply, try to take the trick with it.
  // If it can't win, use a legal alternative to keep it in reserve.
  if (!s.table.length || leader([...s.table, { seat, card }], s.koz).seat === seat) return card;
  return options.filter((c) => c !== card && !c.mirror).sort((a, b) => a.rank - b.rank)[0];
}
export function capture(r, detail) {
  const s = r.round;
  const played = marks(s).filter(
    (m) => m.claimed === null && detail.table.some((t) => t.seat === m.seat && t.card.id === m.card.id),
  );
  if (!played.length) return;
  for (const m of played) {
    m.claimed = detail.winner;
    if (s.hunt && detail.winner === 0) m.combo = detail.result.handType;
  }
  detail.capture = detail.winner === 0;
  if (s.hunt) detail.targets = played.length;
  if (detail.capture && r.boss !== 'sessiz' && s.handsLeft && !r.press) {
    s.discardsLeft++;
    detail.refill = true;
  }
}
export function lockedLoss(r) {
  const s = r.round;
  if (r.classicTable || r.step === 17 || r.press) return '';
  if (r.boss === 'zor' && s.contract > 0 && s.taken[s.contract] >= s.promise) return 'stopped';
  const duel =
    (r.showdown?.step === r.step && !!r.showdown?.binding) ||
    (circuit(r) && r.boss && r.boss !== 'dawn' && s.contract > 0);
  if (duel && s.taken[0] + s.handsLeft <= s.taken[s.rival.seat]) return 'outpaced';
  if (
    (duel || (circuit(r) && r.boss) || r.boss === 'zor' || r.broken >= 2) &&
    s.contract === 0 &&
    s.taken[0] + s.handsLeft < s.promise
  )
    return 'missed';
  return '';
}

// Each rival leaves a pin on your travel coat. Only one can be worn in Solo.
const perks = [
  ['Twins', 'Pair and Two Pair start one level higher.'],
  ['Undertow', 'Winning a trick with trump restores one swap per deal.'],
  ['Blitz', 'Make your own bid to earn 3 extra coins.'],
  ['Pocket', 'Choose a free Sidecard from three reserves before each bid.'],
  ['Decoy', 'Swap in a winning Sidecard even when you took the bid.'],
  ['Reflection', 'Start with an extra swap each deal.'],
];
export const pinKey = (step, seat) => (step % 18) * 3 + seat - 1;
export function pin(id) {
  if (!Number.isInteger(id) || id < 0 || id >= 54) return null;
  const step = Math.floor(id / 3),
    seat = 1 + (id % 3);
  const skill = tell(step, seat);
  const [title, desc] = perks[skill];
  return { id, step, seat, skill, title, desc, name: destination(step).names[seat] };
}
export const hasSkill = (r, skill) => !r.classicTable && !r.daily && pin(r.pin)?.skill === skill;
export function collectPins(p, r) {
  if (!r || r.daily || r.classicTable || r.dev || !r.duels) return;
  p.pins ??= [];
  for (const [step, d] of r.duels.slice(0, 18).entries()) {
    if (!d) continue;
    const seats = new Set(d.hunted ?? []);
    if (d.you > d.them) seats.add(d.rival);
    for (const seat of seats) {
      const id = pinKey(d.stop ?? step, seat);
      if (!pin(id) || p.pins.includes(id)) continue;
      p.pins.push(id);
      p.wearing = id;
      d.newPin = id;
      (d.unlockedPins ??= []).push(id);
    }
  }
}
export function wearPin(p, r) {
  if (r.daily || r.dev || r.classicTable || r.pin != null || !p.pins?.includes(p.wearing) || !pin(p.wearing))
    return;
  r.pin = p.wearing;
  if (hasSkill(r, 0)) for (const type of ['PAIR', 'TWO_PAIR']) r.levels[type] = (r.levels[type] || 1) + 1;
  if (hasSkill(r, 5)) r.round.discardsLeft++;
}
