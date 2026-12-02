// @ts-check
/**
 * Boot + controller for the Day 1–2 slice: one blind, Koz, Play / Discard.
 * main.js owns the game state; core/ computes it; render/ and ui/ show it.
 */
import './style.css';
import { createStandardDeck, sortCards } from './core/cards.js';
import { createRng, randomSeed } from './core/rng.js';
import { createRound, discardCards, playCards, previewHand } from './core/round.js';
import { createBackground } from './render/background.js';
import { playback } from './render/playback.js';
import { createSceneContext } from './render/scene.js';
import { TableView } from './render/table.js';
import { createHud, fmt } from './ui/hud.js';

/** @typedef {import('./core/cards.js').Card} Card */
/** @typedef {import('./core/cards.js').Enhancement} Enhancement */

// ── Seed & flags from the URL ───────────────────────────────────────────────
const params = new URLSearchParams(location.search);
const seed = (params.get('seed') || randomSeed()).toUpperCase();
const dev = params.has('dev'); // ?dev → sprinkle enhanced cards into the deck for testing
if (params.get('seed') !== seed) {
  params.set('seed', seed);
  history.replaceState(null, '', `?${params}`);
}

/** Standard 52 for now. Day 5 replaces this with the player's Destem. */
function buildDeck() {
  const deck = createStandardDeck();
  if (!dev) return deck;
  const rng = createRng(`${seed}:dev`);
  /** @type {Enhancement[]} */
  const kinds = ['cilali', 'kizil', 'cifte', 'wild'];
  rng.shuffle(deck.map((_, i) => i)).slice(0, 16).forEach((idx, n) => {
    deck[idx] = { ...deck[idx], enhancement: kinds[n % kinds.length] };
  });
  return deck;
}

// ── Setup ───────────────────────────────────────────────────────────────────
const hud = createHud();
const ctx = createSceneContext(/** @type {HTMLCanvasElement} */ (document.getElementById('scene')));
createBackground(ctx);
const view = new TableView(ctx, () => hud.anchors());

let state = createRound({ deck: buildDeck(), seed, target: 300 });
/** @type {string[]} */
let selected = [];
/** @type {'rank' | 'suit'} */
let sortMode = 'rank';
let busy = false;

const handInOrder = () => sortCards(state.hand, sortMode);
/** Selected ids in the order they sit in the hand (left → right = scoring order). */
const selectedInOrder = () => handInOrder().map((c) => c.id).filter((id) => selected.includes(id));

function refreshHud() {
  hud.update(state, {
    busy,
    selectedCount: selected.length,
    preview: busy ? null : previewHand(state, selectedInOrder()),
    seed,
    sortMode,
  });
}

// ── Actions ─────────────────────────────────────────────────────────────────
view.onCardTap = (id) => {
  if (busy || state.status !== 'playing') return;
  if (selected.includes(id)) {
    selected = selected.filter((x) => x !== id);
  } else if (selected.length >= 5) {
    hud.toast('Max 5 cards');
    return;
  } else {
    selected = [...selected, id];
  }
  view.setSelected(selected);
  refreshHud();
};

async function onPlay() {
  if (busy || !selected.length || state.status !== 'playing') return;
  busy = true;
  const ids = selectedInOrder();
  const prevScore = state.score;
  const { state: next, result, drawn } = playCards(state, ids);
  selected = [];
  refreshHud();

  await view.moveToPlay(ids, result.scoringIds);
  await playback(result.events, { view, hud });
  await hud.addToRoundScore(prevScore, next.score);
  await view.sweepAway(ids);

  state = next;
  view.setHand(handInOrder(), drawn.map((c) => c.id));
  busy = false;
  refreshHud();
  if (state.status !== 'playing') endRound();
}

async function onDiscard() {
  if (busy || !selected.length || state.discardsLeft <= 0 || state.status !== 'playing') return;
  busy = true;
  const ids = selectedInOrder();
  const { state: next, drawn } = discardCards(state, ids);
  selected = [];
  refreshHud();

  await view.sweepAway(ids);

  state = next;
  view.setHand(handInOrder(), drawn.map((c) => c.id));
  busy = false;
  refreshHud();
}

function onSort() {
  if (busy) return;
  sortMode = sortMode === 'rank' ? 'suit' : 'rank';
  view.setHand(handInOrder());
  refreshHud();
}

/** @param {string} nextSeed */
function restart(nextSeed) {
  params.set('seed', nextSeed);
  location.search = params.toString();
}

function endRound() {
  const won = state.status === 'won';
  hud.showOverlay({
    kind: won ? 'won' : 'lost',
    title: won ? 'Masa senin!' : 'Battın!',
    body: won
      ? `You beat the blind: ${fmt(state.score)} / ${fmt(state.target)} in ${state.handsPlayed} hand${state.handsPlayed === 1 ? '' : 's'}.`
      : `${fmt(state.score)} / ${fmt(state.target)} — the table wins this time.`,
    actions: [
      { label: 'Replay seed', onClick: () => restart(seed) },
      { label: 'New seed', primary: true, onClick: () => restart(randomSeed()) },
    ],
  });
}

hud.els.btnPlay.addEventListener('click', onPlay);
hud.els.btnDiscard.addEventListener('click', onDiscard);
hud.els.btnSort.addEventListener('click', onSort);

// Keyboard on desktop: Enter = play, D = discard, S = sort
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') onPlay();
  else if (e.key === 'd' || e.key === 'D') onDiscard();
  else if (e.key === 's' || e.key === 'S') onSort();
});

// ── Go ──────────────────────────────────────────────────────────────────────
// Wait for the web font so the HUD has its final size before cards are laid out.
document.fonts.ready.then(() => {
  view.setHand(handInOrder(), state.hand.map((c) => c.id));
  refreshHud();
});
refreshHud();
