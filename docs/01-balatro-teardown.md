# 01 — Balatro Teardown (what we're learning from)

> Purpose: understand *why* Balatro works so we can build our **own** game in the same genre.
> Bataktro borrows the genre (poker-hand roguelike deckbuilder), **not** Balatro's names, jokers, art, music or look.

Balatro — LocalThunk (solo dev), published by Playstack, Feb 2024, built in LÖVE (Lua).
A strong reminder: one person, a 2D engine and a simple rule set shipped a hit. The magic is in **systems + juice**, not tech.

---

## 1. The core loop (one sentence)

> Play poker hands to score **Chips × Mult** past a target → earn money → buy modifiers in a shop → face a bigger target.

```
Run ── Ante 1..8 ── [Small Blind] → shop → [Big Blind] → shop → [Boss Blind] → shop → next ante
                        │
                        └─ a round: draw to hand size, play up to 5 cards OR discard,
                           limited hands + discards, beat the target score or the run ends
```

## 2. The numbers that define the feel

| Thing | Balatro default | Why it matters |
|---|---|---|
| Hand size | 8 | Enough choice to "see" hands, not so much it's trivial |
| Hands / discards per round | 4 / 3 | The core tension — every action is scarce |
| Max cards per play | 5 | Maps to poker vocabulary |
| Joker slots | 5 | Forces build choices, sells/replacements |
| Blind multipliers | Small 1× · Big 1.5× · Boss 2× of ante base | Rhythm: warm-up → test → exam |
| Ante base (approx.) | 300 → 800 → 2k → 5k → 11k → 20k → 35k → 50k | Exponential — linear builds die by ante 4–5 |
| Rewards | $3 / $4 / $5 + $1 per unused hand | Rewards efficiency |
| Interest | $1 per $5 held, capped | Save vs. spend dilemma every shop |

**Scoring = (hand base chips + card chips + bonus chips) × (hand base mult + bonus mult) × every ×Mult.**
Order matters: +Mult then ×Mult. Joker order (left → right) is a player skill.

Base hand values (standard poker; tune our own from these):

| Hand | Chips × Mult |
|---|---|
| High Card | 5 × 1 |
| Pair | 10 × 2 |
| Two Pair | 20 × 2 |
| Three of a Kind | 30 × 3 |
| Straight | 30 × 4 |
| Flush | 35 × 4 |
| Full House | 40 × 4 |
| Four of a Kind | 60 × 7 |
| Straight Flush | 100 × 8 |

Card chips: 2–10 = face value, J/Q/K = 10, A = 11.

## 3. The scoring pipeline (the most important thing to copy *structurally*)

1. Identify best poker hand from the played cards → which cards "score".
2. Start with the hand's base Chips & Mult (+ its level).
3. For each scoring card, left → right: add its chips, apply its enhancement, then any joker that reacts "when a card scores". Retriggers repeat this step.
4. Cards **held** in hand trigger their effects.
5. Each joker left → right: its independent effect (+Chips, +Mult, ×Mult).
6. Final = Chips × Mult. Animate every single step.

> Key insight for us: the score is computed instantly, but **presented** as a sequence of small events. That sequence *is* the fun.

## 4. Why it's fun (the design pillars)

1. **Zero onboarding cost** — everyone knows "pair", "flush". The novelty is layered on top of known rules.
2. **Additive vs multiplicative discovery** — the "aha" moment when a player realises ×Mult beats +Mult. Builds become puzzles.
3. **Scarcity tension** — 4 hands / 3 discards turns each click into a decision.
4. **Number go up** — exponential targets + exponential builds = huge, satisfying numbers.
5. **Synergy hunting** — 150 jokers; runs feel different because the shop offers random pieces of possible engines.
6. **Economy dilemma** — interest makes "don't buy" a real choice.
7. **Boss disruption** — bosses attack your current build (ban a suit, disable discards) so you can't autopilot.
8. **Juice** — card wobble, score tally ticking, screen shake, flames when the score is huge, CRT/swirl shader, punchy sound. Probably 30–40% of the perceived quality.
9. **Short runs, instant restart** — ~30–45 minutes, losing is quick and you immediately want "one more".

## 5. What's expensive to replicate (scope traps for 10 days)

| Feature | Cost | Verdict for MVP |
|---|---|---|
| 150 jokers with balance | Huge | **~20 jokers** |
| Tarot / Spectral / Planet consumables | Medium–High | **Only hand upgrades** (1 consumable type) |
| Card enhancements, editions, seals | Medium | Cut (stretch: 1–2 enhancements) |
| Vouchers, tags, skip blinds | Medium | Cut — replaced by our Bid mechanic |
| Multiple decks & stakes | Medium | Cut (1 deck, 1 difficulty) |
| Juice & shaders | Bottomless | **Timebox to ~1.5 days** |
| Booster packs | Medium | Cut (shop sells cards directly) |
| Endless mode | Low | Stretch |

## 6. Lessons to carry over

- Keep game logic **pure & deterministic** (seeded RNG) — makes testing, balancing and "same seed as my friend" trivial.
- Data-driven content: a joker is a small object with hooks, not a class hierarchy.
- Make the scoring *readable*: show where every chip and mult came from.
- Exponential targets must be matched by multiplicative effects, or runs die mid-game. Balance by simulation, not by feel.
- Ship ugly-but-complete before pretty-but-partial.

## 7. Your notes from 100 hours (fill in)

> What made *you* keep playing? What annoyed you? Which jokers/builds felt best and why?

- 
- 
- 
