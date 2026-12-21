# Bataktro · Orbit v1.5

A four-seat trick-taking roguelike in English. Beat three rivals, build a deck and bring it to a private table with friends. No account or payment is required.

## Play

Open [Bataktro in Chrome](http://localhost:4173/) or [the standalone game](renders/final/Bataktro.html). Use **How to play** for a three-move lesson with real scoring. Try **Solo → Pilot → Start** for a first run.

The standalone HTML works from the first launch without a network connection. The localhost version caches assets after the first successful load. Browser profiles, the file, localhost and a LAN address all have separate save data. **Profile → Copy backup code** transfers your deck, collection and records. The active run stays on the original device. Clearing browser data erases local saves. An interrupted pre-trick game is backed up before its current blind is redealt under the new rules.

## Solo

- **Play a trick.** Choose a power suit (trump) and bid on wins. You start with eight cards. After you lead, three rivals each play one card. Match the first suit and beat the highest card when possible. Out of that suit, play trump and raise if you can. Highest trump wins, otherwise highest of the first suit. Earlier cards win ties. Winners play first next time.
- **Build a combo.** The four cards you take join the Sidecard. Your best combo scores automatically. Each win adds 20 chips. Printed trump value scores twice. Losses build Grit for the next win. Swap a card with the Sidecard when leading or replace the Sidecard from the reserve while following. From sector two, spare coins can buy a choice of three reserve cards before bidding, except during Blackout.
- **Win a run.** Reach the target in eight tricks. Beat 18 blinds across six sectors. Bosses require at least two wins. Clearing early offers a Bonus Trick to level up a combo at the risk of part of your payout. Pick perks after bosses, change cards in the shop and trade Jokers when all five run slots are full.
- **Keep your favorite cards.** Lock in changes at the Vault. A full victory awards five picks. Permanent decks have 40–60 cards and a 30-point budget. Collect 14 Jokers and equip three. My deck also shows personal records and actual scoring cards for nine combos.
- **Keep playing.** Collect 48 stamps across six styles and eight difficulty tiers. Daily Deal uses your device date and your own deck. Continue a victory in Endless before making a Vault pick. The first extra target starts at 70,000 and each subsequent target rises by 24% before tier and boss effects.

## Multiplayer

Host on a local network and share the invite. Add bots or play with 2–6 people. A match has three rounds of five tricks. The highest bidder picks trump and plays first. Successful bids earn 10 per promised trick and 1 per extra trick. Missing the bid costs 10 per promised trick. The lead bidder doubles that result.

Bring three equipped Jokers and prioritize up to four points of changes from My deck. Each Joker activates once per round. The deck bonus is capped at four, added after doubling and paid only for meeting the bid. The referee enforces deck and play limits. Local profiles are editable, so use private tables with people you trust.

## Development

Run locally with Node 24 and npm.

```sh
npm ci
npm run build
npm run preview -- --port 4173 --strictPort
```

The build regenerates `renders/final/Bataktro.html`. Both preview and `npm run dev` include the LAN referee. A static host needs PeerJS and internet for multiplayer. Solo has no external dependency.

```sh
npm test
npm run typecheck
npm run simulate -- 300
BAT_URL=http://localhost:4173/ npm run check:browser
BAT_URL=http://localhost:4173/ node tools/screens.mjs
node tools/offline-check.mjs
node tools/pvp-sim.mjs 2000
```

Chrome screenshots are saved in `renders/review/`. Use `?seed=KOZ7` with the same deck to replay deals. Solo shortcuts are 1–8 to select, Enter to play, D to swap, S to sort and Esc to clear or pause.

[Sources](notes/sources.md) · [Current project notes](handoff/CURRENT.md)

## Early design documents

| File | What's in it |
|---|---|
| [NOTES.md](NOTES.md) | **Your notebook** — open questions, inbox, parking lot, play-log & dev-log templates |
| [docs/01-balatro-teardown.md](docs/01-balatro-teardown.md) | Why Balatro works: loop, numbers, scoring pipeline, pillars, scope traps |
| [docs/02-game-design.md](docs/02-game-design.md) | Both modes: Koz, İhale, Destem + banking + budget, Masa rules |
| [docs/03-jokers-draft.md](docs/03-jokers-draft.md) | ~23 original joker ideas with hooks + table suitability |
| [docs/04-tech-plan.md](docs/04-tech-plan.md) | Stack, architecture, folder layout, Three.js, profile/backup code, PeerJS networking |
| [docs/05-sprint-plan.md](docs/05-sprint-plan.md) | Day-by-day Dec 1–10, cut list, risks |
| [docs/decisions.md](docs/decisions.md) | Decisions log |
