# 03 — Jokers Draft (original content)

> Working list for the MVP. Names are Turkish kahvehane / card-table flavoured to give Bataktro its own identity.
> Rule of thumb: genre-standard effects (+Mult, ×Mult, money) are fine; don't copy specific Balatro jokers' name + effect combos.
> 🟡 Rename / cut / add freely. Target: ~20 shipped by Day 8.

Legend: **C** common ($3–5) · **U** uncommon ($6–7) · **R** rare ($8–10)
Hook = when the code runs it (see tech plan).

## Starters & baselines

| # | Name | Rarity | Effect | Hook |
|---|---|---|---|---|
| 1 | **Çaylak** (Rookie) | C | +4 Mult | `onHandScored` |
| 2 | **Kibrit** (Matchstick) | C | +15 Chips per discard used this round | `onHandScored` |
| 3 | **Simit** | C | +20 Mult; loses 4 Mult after each round, gone at 0 | `onHandScored`, `onRoundEnd` |
| 4 | **Dolmuş** (Full Minibus) | C | +12 Mult if exactly 5 cards score | `onHandScored` |
| 5 | **Merdiven** (Ladder) | C | Straights give +60 Chips | `onHandScored` |
| 6 | **Çift Kale** (Two Towers) | U | Two Pair gives ×2 Mult | `onHandScored` |

## Koz (Trump) jokers — our signature

| # | Name | Rarity | Effect | Hook |
|---|---|---|---|---|
| 7 | **Koz Ağası** (Trump Boss) | C | Trump cards give +4 Mult when scored | `onCardScored` |
| 8 | **Lodos** (South Wind) | U | After each hand, trump shifts to the next suit; trump cards give ×1.5 Mult | `onCardScored`, `afterHand` |
| 9 | **Kozcu** (Trump Hunter) | U | +1 hand size if the round's trump is ♠ | `onRoundStart` |
| 10 | **Koz Yağmuru** (Trump Rain) | R | All scored cards count as trump | `modifyCard` |

## İhale (Bid) jokers

| # | Name | Rarity | Effect | Hook |
|---|---|---|---|---|
| 11 | **İhaleci** (Bidder) | U | Bid bonuses are doubled | `onBidResolved` |
| 12 | **Batık** (Sunk) | U | Gains +3 Mult permanently each time you miss a bid; resets when you hit one | `onBidResolved`, `onHandScored` |
| 13 | **Garantici** (Safe Player) | C | +$2 when you play **Pas** and win | `onBidResolved` |
| 14 | **Son Koz** (Last Trump) | U | ×3 Mult on the final hand of the round | `onHandScored` |

## Card-game flavour

| # | Name | Rarity | Effect | Hook |
|---|---|---|---|---|
| 15 | **Pişti** | U | ×2 Mult if the first card played shares a rank with the last card of your previous hand | `onHandScored` |
| 16 | **Okey Taşı** (Okey Tile) | U | First scored card each hand counts as every suit | `modifyCard` |
| 17 | **Ayna** (Mirror) | U | Retrigger the first scored card | `retrigger` |
| 18 | **Gökkuşağı** (Rainbow) | R | ×3 Mult if all four suits are among played cards | `onHandScored` |

## Economy & utility

| # | Name | Rarity | Effect | Hook |
|---|---|---|---|---|
| 19 | **Kahveci** (Coffee Regular) | C | +$1 at end of round per unused discard | `onRoundEnd` |
| 20 | **Kumbara** (Piggy Bank) | C | Interest cap +$5 | `modifyEconomy` |
| 21 | **Hesap Makinesi** (Calculator) | U | +1 Mult per $5 you hold | `onHandScored` |
| 22 | **Pazarlıkçı** (Haggler) | C | Shop items −$1, rerolls −$1 | `modifyShop` |
| 23 | **Nazar Boncuğu** (Evil Eye) | R | Disables the boss blind effect once per run, then breaks | `onBossStart` |

## Masa (Table) suitability

Jokers can be carried into the permanent Destem (max 3, they cost Deste Puanı). At the table there is no money and no shop, so:

| Works at the table | Solo only (no effect at the table) | Needs a table rule |
|---|---|---|
| 1, 2, 4–18 | 19 Kahveci, 20 Kumbara, 22 Pazarlıkçı | 3 Simit (decays per Deal), 21 Hesap Makinesi (no $), 23 Nazar Boncuğu (no bosses → 🟡 make it cancel one opponent's joker per match?) |

Table favourites will likely be the İhale jokers (11–14), because bids decide the table score.

## Fal cards (consumable hand upgrades) — 🟡 proposal

One per poker hand, e.g. **Fincan Falı: Flush** → Flush level +1 (+15 Chips, +2 Mult per level). Cost $3.
Keeping a single consumable type = one system to build instead of three.

## Balance notes (to verify in Day 8 simulation)

- Need at least **3–4 ×Mult sources** reachable by Ante 3, or runs stall at Ante 4.
- Watch Koz Yağmuru + Koz Ağası + Lodos — likely the "broken" build. Broken-but-rare is fun; broken-and-common is not.
