# 02 — Bataktro Game Design (v1.0 draft)

> Status: **DRAFT — planning phase.** Items marked 🟡 are proposals waiting for your decision (see `../NOTES.md` → Open questions).

## Pitch

**Bataktro** is a poker-hand roguelike where Balatro's scoring loop meets **Batak**, the Turkish trick-taking game of **trumps (koz)** and **bids (ihale)**.
You **grind alone** to forge your own permanent deck — **Destem** ("my deck") — then **sit down at a table with up to 5 friends**. Each of you plays from your own deck on your own phone, in Batak-style tricks.

Theme: a smoky late-night *kahvehane* — green felt, tea glasses, worn cards, warm lamp light.

## The two modes

```
        ┌──────────────────────────┐   banks changes into   ┌──────────────────────┐
        │  YALNIZ  (Solo grind)    │ ─────────────────────▶ │  DESTEM              │
        │  roguelike runs, 6 antes │                        │  your permanent deck │
        │  starts from your Destem │ ◀───────────────────── │  + up to 3 jokers    │
        └──────────────────────────┘    each run starts     └──────────┬───────────┘
                                         from it                      │ you bring it to
                                                                      ▼
                                                         ┌──────────────────────────┐
                                                         │  MASA  (Table, 2–6)      │
                                                         │  own phones, room code,  │
                                                         │  Batak-style tricks      │
                                                         └──────────────────────────┘
```

| | Yalnız (Solo) | Masa (Table) |
|---|---|---|
| Players | 1 | 2–6, same room, each on own phone |
| Purpose | Grind → improve Destem | Show off Destem, beat friends |
| Session | ≈ 20–25 min run | ≈ 15 min match |
| Shop / money | Yes | No |
| Changes Destem? | Yes (banking at run end) | No |

## What makes it *not* a Balatro clone

| Balatro has | Bataktro has instead |
|---|---|
| Fresh deck every run | **Destem** — a permanent deck you shape across runs |
| Single-player only | **Masa** — 2–6 friends, each with their own deck |
| Skip blinds for tags | **İhale (Bid)** — a risk/reward call every blind / every deal |
| Suits mostly matter for flushes | **Koz (Trump)** — trump cards score double chips |
| Planet / Tarot / Spectral | One consumable type: **Fal** cards (hand upgrades) + **Usta** (craftsman) card services |
| Casino + CRT aesthetic | Kahvehane aesthetic, Turkish-flavoured jokers |

---

## Core rules (shared by both modes)

### Scoring
`Score = (Hand chips + Σ card chips [trump ×2] + bonus chips) × (Hand mult + bonus mult) × Π(×mult)`

Pipeline: detect best hand → base chips/mult → scoring cards L→R (chips, enhancement, trump bonus, card-reactive jokers) → cards held in hand → jokers L→R → total.
9 hands (High Card → Straight Flush), starting from standard poker values (see teardown §2).

### Koz (Trump)
A suit is marked trump. **Scoring trump cards give ×2 their chip value.**

### Card enhancements (needed now — this is what makes a Destem unique)

| Name | Effect |
|---|---|
| **Cilalı** (Polished) | +30 Chips when scored |
| **Kızıl** (Crimson) | +4 Mult when scored |
| **Çifte** (Double) | Retriggers once |
| **Joker Yüzü** (Wild face) 🟡 | Counts as every suit |

---

## Mode 1 — Yalnız (Solo grind)

### Run structure
```
Run = 6 Antes × 3 Blinds (Small → Big → Boss), shop after each
Before each blind: Koz revealed → you place your İhale → play the round
Run starts from YOUR Destem (cards + carried jokers)
```

| Parameter | Value | Notes |
|---|---|---|
| Starting deck | Your Destem (new player: standard 52) | |
| Hand size / Hands / Discards | 8 / 4 / 3 | |
| Joker slots | 5 (carried jokers occupy slots) | |
| Starting money | $4 | |
| Ante targets | 300 · 900 · 2.5k · 6k · 13k · 25k | Tune with simulator |
| Blind multipliers | 1× · 1.5× · 2× | |
| Rewards / interest | $3 · $4 · $5 + $1/unused hand · $1 per $5, cap $5 | |

### İhale (Solo bid)
| Bid | Hit | Miss (still beat the blind) |
|---|---|---|
| **Pas** | $0 | — |
| 3 hands | +$2 | −$1 |
| 2 hands | +$4 | −$2 |
| 1 hand | +$7 | −$3 |

### Shop
- 2 jokers · 1 Fal card (hand level +1, this run only) · **1 Usta service**
- **Usta services** ($4–6): enhance a card · remove a card · copy a card · change a card's suit
- Reroll $5, +$1 per reroll · sell jokers for half price

### Boss blinds (pick 1 per ante)
Koz Yasak (trump cards score no chips) · Gizli Koz (trump hidden until after 1st hand) · Zorunlu İhale (must bid ≤ 2) · Ağır Masa (target ×1.5, +1 hand) · Sessiz Masa (0 discards) · Kapalı Kart (every 4th card face down)

### Banking — how a run edits your Destem
At the end of every run (win **or** lose) you open the **Kasa** (strongbox) screen:

- You get **bank picks** = `1 + floor(antes cleared / 2)` (+1 if you won) → 1 to 5 picks.
- Each pick takes **one** change you made during the run and makes it permanent:
  a card enhancement, a removed card, a copied card, a suit change, **or** one joker you held.
- Everything not banked is lost. *This end screen is the grind's emotional payoff — make it feel good.*

### Deste Puanı — the deck budget (keeps the table fair)
Every permanent change costs points. **A Destem can hold at most 🟡 30 points.**

| Change | Points |
|---|---|
| Enhancement on a card | 2 |
| Removed card | 1 |
| Copied card | 2 |
| Suit change | 1 |
| Carried joker | C 3 · U 5 · R 8 |

Hard limits: **deck size 40–60**, **max 3 carried jokers**.
Over budget → to bank something new you must first undo an existing change. The grind becomes *optimising* your 30 points, not just piling up power.

---

## Mode 2 — Masa (Table, 2–6 players)

### Setup
1. Someone taps **Masa Kur** (host a table) → gets a 4-letter room code. The host can be a phone (also playing) or a laptop/TV (table screen only).
2. Friends tap **Masaya Otur** (join a table) and type the code. Each brings their Destem + carried jokers.
3. Host checks every deck is within budget (40–60 cards, ≤ 30 points, ≤ 3 jokers) → start.

### Match structure
```
Match = 3 Deals (El)  ·  each Deal = 5 Tricks  ·  ≈ 15 minutes
```

**Each Deal:**
1. **Deal** — everyone shuffles their own Destem and draws 8.
2. **İhale** — everyone bids **secretly and at the same time**: how many of the 5 tricks will I take? (1–5). Highest bid wins the contract and **chooses the Koz** for this Deal. Ties → earliest seat.
3. **5 Tricks** — in each trick:
   - Everyone picks up to 5 cards and locks in (3 discards per Deal, use whenever).
   - **Reveal**: hands are scored one by one on the table with full animation.
   - Highest score takes the trick. Played cards are gone; everyone refills to 8.
4. **Settle** (Batak-style):

| Result | Points |
|---|---|
| Took ≥ your bid | **+10 × bid**, +1 per extra trick |
| Took fewer than your bid | **−10 × bid** → *"Battın!"* |
| Contract holder (highest bidder) | Their result counts **double**, win or lose |

After 3 Deals, highest total wins. The end screen produces a share line:
`Bataktro Masa — 1. Atlas 74 · 2. Deniz 52 · 3. … 🃏 Koz king: ♥`

### Table-mode rules for jokers
- Your carried jokers are active (max 3).
- Economy jokers ($-based) do nothing at the table → they weigh less in the budget, or can't be carried 🟡.
- Bid jokers (İhaleci, Batık…) apply to table bids too, so they're strong picks for table players.
- No shop, no money, no Fal cards at the table. Hand levels are all 1 → **the deck is the build.**

---

## Profile ("account" for v1.0)

- Saved on your own device: name, colour, Destem, carried jokers, stats (runs, best ante, tables won).
- **Backup code**: one copyable string that exports and imports your whole profile (new phone, cleared browser, sharing your deck with a friend).
- No login and no server. 🟡 Real accounts are a post-v1 option if the game evolves.

## Out of scope for Dec 1–10
Real accounts/login · remote online matchmaking · multiple starting decks · difficulty stakes · editions / seals · vouchers · booster packs · endless mode · anti-cheat (it's friends) · app stores.
