# 05 — Sprint Plan: Dec 1 → Dec 10, 2026

**Definition of done (Dec 10):**
1. **Yalnız:** a friend opens the link, plays solo runs with no explanation from you, and banks changes into their own Destem. The Destem survives closing the browser, and the backup code restores it.
2. **Masa:** 2–6 friends at one table, each on their own phone with their own Destem, join with a room code and finish a 3-Deal match. A winner is shown and a share line is produced.
3. No crashes that end a match.

> ⚠️ **Honest scope check:** two modes plus networking in 10 days is about 1.6× the original plan. It fits only because (a) the pure logic core is reused by both modes, (b) content is cut hard (12 jokers, 3 bosses), and (c) juice gets ~half a day instead of a full one. The **PeerJS warm-up before Dec 1 is now mandatory**, not optional.

**Strategy:** Solo ugly-but-complete by **Day 5** → Table playable by **Day 7** → make it feel good and survive a real table on **Days 8–10**.

---

## Before Dec 1 — planning phase (now → Nov 30)

- [ ] Answer the open questions in `NOTES.md`
- [ ] **PeerJS spike:** two phones exchange a message via a room code (home Wi-Fi + mobile data) ← biggest risk, kill it first
- [ ] Three.js warm-ups: card plane, hover/tap tilt on a phone
- [ ] `evaluate.js` + Vitest cases (can be done fully before Dec 1)
- [ ] Play 2–3 Balatro runs with the teardown open; fill §7
- [ ] Finalise the 12 v1.0 jokers (all table-compatible) + 3 bosses
- [ ] Paper-sketch 6 phone screens: menu · solo round · shop · Kasa (banking) · lobby · Masa hand
- [ ] GitHub repo + host chosen; fonts + 4–5 colour palette
- [ ] **Book the table test:** 4–6 friends, **Wed Dec 9, evening**

---

## Week

| Day | Date | Goal | Milestone / proof |
|---|---|---|---|
| ~~1~~ | ~~Tue Dec 1~~ | *Slipped — build started Dec 2. Days 1 + 2 merged below.* | |
| **1+2** | Wed Dec 2 | Scaffold Vite + Three.js, folder layout, seeded RNG, card model *with enhancement field*, `evaluate.js`, `scoring.js` → events, Koz, enhancements. Hand on a phone-portrait layout, tap to select (max 5), Play / Discard, counters, score readout. GitHub Pages workflow. | Beat one hard-coded blind on a phone-size screen · tests green |
| **3** | Thu Dec 3 | **First hour: PeerJS spike** (2 phones, room code, one message — it was skipped pre-Dec). Then `run.js`: 6 antes × 3 blinds, targets, money, interest, Solo İhale, win/lose. 3 bosses. | Spike go/no-go · full solo run with no shop |
| **4** | Fri Dec 4 | Joker hook system + 12 jokers. Shop: jokers, Fal, **Usta services** (enhance/remove/copy/suit), reroll, sell. | Builds change scores; deck edits work in-run |
| **5** | Sat Dec 5 | `destem.js` + `profile.js`: banking screen (Kasa), Deste Puanı + limits, Destem viewer, backup code. Runs start from your Destem. **Deploy v0.1.** | 🎯 **Solo complete (ugly)** · one friend plays it |
| **6** | Sun Dec 6 | `net/`: host/join with room code, lobby (names, deck validation), per-player private views, ping test with 3 devices. | 3 devices in one lobby · *go / no-go on P2P → fallback = pass-and-play* |
| **7** | Mon Dec 7 | `match.js`: Deals, secret simultaneous bids, contract holder picks Koz, 5 tricks, lock-in & reveal, Batak settle, 3-Deal match, end screen + share line. | 🎯 **Masa playable** with 2 phones |
| **8** | Tue Dec 8 | Reveal playback on the table (event replay, score tally, number pops, "Battın!" banner) + SFX. Optional laptop/TV table screen. Reconnect. | It *feels* good at the table |
| **9** | Wed Dec 9 | Solo balance via `tools/simulate.js` + budget sanity check (30 pts). How-to-play overlays. **Deploy v0.9 → evening table test, 4–6 people.** | Real table, real feedback |
| **10** | Thu Dec 10 | Fix the top 5 issues from the table test, final balance nudge, **release v1.0**, write a retro. | 🚀 Link in the group chat |

## Daily rhythm

1. 10 min: re-read today's row + yesterday's dev log in `NOTES.md`
2. Build the "proof" first, ugly
3. Last 20 min: commit, deploy if it works, write 3 dev-log lines (worked / broke / tomorrow's first task)

## Cut list (if behind, cut in this order)

1. Laptop/TV table screen → phones only (reveals play on every phone)
2. Background shader → flat felt colour
3. Reconnect → a dropped player's hand is auto-played
4. Jokers 12 → 8; bosses 3 → 2
5. Fal cards in solo → hand levels stay at 1
6. Usta "change suit" & "copy" → keep only enhance + remove
7. P2P networking → **pass-and-play Masa on one device** (decide end of Day 6)

**Never cut:** scoring correctness · Koz + İhale · Destem persistence + backup code · banking screen · Masa for 2–6 with Batak scoring · the reveal animation · the share line.

## Risks

| Risk | Mitigation |
|---|---|
| WebRTC fails on some networks / PeerJS server flaky | Spike before Dec 1, same Wi-Fi at the table, pass-and-play fallback decided on Day 6 |
| Two modes = twice the UI screens | Phone-portrait-only layout, DOM for all menus, reuse the hand component |
| Grinder steamrolls the table | Deste Puanı cap + deck size limits, enforced by the host on join |
| Lost decks (cleared browser) | Backup code + a one-time "save your code" nag after the first bank |
| Balance is off in solo | Simulator Day 9; targets & budget are config arrays |
| Juice is a bottomless pit | Only table reveals get juice; everything else stays plain |
| Scope creep | New ideas → `NOTES.md → Parking lot` |
