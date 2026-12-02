# 🃏 Bataktro

**A poker-hand roguelike with Batak's trumps and bids.** Grind alone to forge your own permanent deck, then sit down at a table with up to 5 friends and play it against theirs. HTML + Three.js, played in the browser on your phone.

> **Status:** Planning phase (Nov 18 → Nov 30, 2026) · **Build window:** Dec 1 → Dec 10, 2026
> **Goal:** a complete, playable game friends can open from a link — and the first project where I bring everything I know together and *finish*.

## Two modes

| | |
|---|---|
| **Yalnız** (Solo) | Roguelike runs. At the end of each run, bank a few changes into **Destem**, your permanent deck. |
| **Masa** (Table) | 2–6 friends in one room, each on their own phone with their own Destem. Join with a room code and play Batak-style tricks with bids and trumps. |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 (also reachable from your phone on the same Wi-Fi)
npm test           # core logic tests
npm run typecheck  # JSDoc / @ts-check types
npm run build      # → dist/
```

URL flags: `?seed=KAHVE42` replays the same deal · `&dev` sprinkles enhanced cards into the deck for testing.
Desktop keys: **Enter** play · **D** discard · **S** sort.

## Map

| File | What's in it |
|---|---|
| [NOTES.md](NOTES.md) | **Your notebook** — open questions, inbox, parking lot, play-log & dev-log templates |
| [docs/01-balatro-teardown.md](docs/01-balatro-teardown.md) | Why Balatro works: loop, numbers, scoring pipeline, pillars, scope traps |
| [docs/02-game-design.md](docs/02-game-design.md) | Both modes: Koz, İhale, Destem + banking + budget, Masa rules |
| [docs/03-jokers-draft.md](docs/03-jokers-draft.md) | ~23 original joker ideas with hooks + table suitability |
| [docs/04-tech-plan.md](docs/04-tech-plan.md) | Stack, architecture, folder layout, Three.js, profile/backup code, PeerJS networking |
| [docs/05-sprint-plan.md](docs/05-sprint-plan.md) | Day-by-day Dec 1–10, cut list, risks |
| [docs/decisions.md](docs/decisions.md) | Decisions log |

## One-liner rules for this project

1. Solo ugly-but-complete by **Dec 5**, Table playable by **Dec 7**.
2. Logic in `core/` never imports Three.js — the table host runs the same core.
3. New ideas go to the parking lot, not the code.
4. Inspired by Balatro's genre — every name, joker and pixel is our own.
