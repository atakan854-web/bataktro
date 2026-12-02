# Bataktro — Notebook

> Your space. Dump anything here during planning; we'll promote it into the docs later.
> Newest entries on top.

---

## ❓ Open questions (answer these before Dec 1)

Each has my suggested default — keep it, or overwrite with your call.

| # | Question | Suggested default | Your call |
|---|---|---|---|
| Q1 | ~~What does "among friends" mean?~~ | ✅ **Answered 11-18:** two modes. **Yalnız** = solo grind that permanently edits your deck (Destem). **Masa** = 2–6 at the same table, each on their own phone via room code, each with their own Destem, Batak-style tricks. Profile on the device + backup code. Grind banks cards + a few jokers, capped by a budget. | ✅ |
| Q2 | Lean into **Batak** (Koz + İhale) as the twist? | **Yes** — Masa mode is literally Batak now | |
| Q3 | Kahvehane theme vs. something else? | **Kahvehane** | |
| Q4 | Language of the game UI: Turkish, English, or mixed? | English UI with Turkish names for jokers/mechanics | |
| Q5 | Solo run length: 6 or 8 antes? | **6** (≈ 20–25 min run) | |
| Q6 | ~~JavaScript or TypeScript?~~ | ✅ **JS + `// @ts-check` + JSDoc types** | ✅ |
| Q7 | ~~Desktop-only or phone too?~~ | ✅ Phone-first now (Masa is played on phones) | ✅ |
| Q8 | Art: procedural (code-drawn) cards or hand-drawn? | Procedural for v1.0, art later if it evolves | |
| Q9 | Batak house rules your friends play — anything to borrow? (bidding order, penalties, minimum bid) | | |
| Q10 | ~~Hosting: GitHub Pages or Netlify?~~ | ✅ **GitHub Pages**, public repo (low-key account; move it if it evolves) | ✅ |
| Q11 | Deste Puanı budget: 30 points, 40–60 cards, max 3 jokers — feel right? | Start there, tune after Dec 9 table test | |
| Q12 | Masa bids: secret & simultaneous (fast on phones), or in seat order like real Batak? | **Secret & simultaneous** | |
| Q13 | Contract holder's result counts double? | **Yes** (drama), drop it if it feels swingy | |
| Q14 | Match length: 3 Deals × 5 tricks? | **Yes** (≈ 15 min) | |
| Q15 | Should solo get harder as your Destem grows (to keep the grind challenging)? | No for v1 — the budget cap already limits power | |
| Q16 | Can economy jokers (Kahveci, Kumbara, Pazarlıkçı) be carried even though they do nothing at the table? | Yes, they help solo grinding; at the table they just sit there | |

---

## 📥 Inbox

### 2026-11-18
- Project kicked off. Planning docs created (`docs/01`–`05`).
- Work window: **Dec 1–10, 2026**.
- Goal: consolidate what I know and **finish** something playable. If it evolves → pitch to a friend in the industry.
- **"Among friends" = two modes:** (1) solo grind that permanently edits my deck, (2) same table, up to 6 people, each with the unique deck they grinded in solo.
- 

---

## 🅿️ Parking lot (good ideas that are NOT for v1.0)

- Real accounts (login, deck in the cloud)
- Remote Masa (friends join from home) — tech is close, but testing isn't in the 10 days
- Deck trading / showing off a friend's Destem by code
- Daily seed + leaderboard
- Multiple decks (e.g. "Okey deck" with extra jokers)
- Card enhancements / editions
- Endless mode after Ante 6
- 

---

## 🎮 Balatro play-log template (copy per session)

```
Date:
Deck / stake:
Reached ante:
Build that worked:
Moment that felt amazing:
Moment that felt bad / confusing:
One thing to steal (as a principle, not a copy):
One thing to do differently in Bataktro:
```

---

## 🛠 Dev log (Dec 1–10)

```
Day N — date
Worked:
Broke:
Tomorrow's first task:
```

**Day 1+2 — Wed Dec 2**
- Worked: Vite + Three.js 0.187 scaffold. Pure core (seeded RNG, cards + enhancements, hand evaluator, scoring → events, round state) with 35 Vitest tests. Card faces drawn in code, fanned hand, tap to select, Koz, Play/Discard, scoring replay with floating numbers, win/lose screens. Kahvehane felt shader. GitHub Pages workflow. Checked on a 375×812 phone viewport.
- Broke: nothing open. Note: in a hidden or background browser tab, animations pause (no frames). That's expected and not a game bug.
- Tomorrow's first task: **PeerJS spike** (1 hour), then `run.js` (antes × blinds, money, Solo İhale, bosses).
