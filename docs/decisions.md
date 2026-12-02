# Decisions Log

> One line per decision. Status: **proposed** → **accepted** / **rejected** / **superseded**. Change status as you confirm things in `NOTES.md`.

| # | Date | Decision | Status | Why |
|---|---|---|---|---|
| D1 | 2026-11-18 | Web game: HTML + Three.js, hosted as a static site; no app store | accepted | Your brief; friends just open a link |
| D2 | 2026-11-18 | Same genre as Balatro, but original names, jokers, art and look | accepted | Learn from the design, don't clone it |
| D3 | 2026-11-18 | Batak mechanics (Koz trump + İhale bid) are the core twist | proposed | Identity + fits the name |
| D4 | 2026-11-18 | ~~Single-player only with shared seeds, no backend~~ | superseded by D8 | |
| D5 | 2026-11-18 | Pure logic core emits scoring events; renderer replays them | proposed | Testable, simulatable, and reused by the table host |
| D6 | 2026-11-18 | ~~MVP = 6 antes, 1 deck, ~20 jokers, 4–6 bosses~~ → 6 antes, 12 jokers, 3 bosses | revised | Two modes need the time |
| D7 | 2026-11-18 | Vite + JS + Vitest + GSAP | accepted | Minimal new tools |
| D8 | 2026-11-18 | Two modes: **Yalnız** (solo grind edits a permanent Destem) + **Masa** (2–6 at one table, each with their own Destem) | accepted | Your definition of "among friends" |
| D9 | 2026-11-18 | Masa = own phones + 4-letter room code, PeerJS P2P, host-authoritative | accepted | Hidden hands, no server of our own |
| D10 | 2026-11-18 | Masa rules = Batak-style tricks: secret bids, highest bidder picks Koz, highest hand takes the trick, Batak settlement | accepted | The name made real |
| D11 | 2026-11-18 | Grind banks cards + a few jokers into Destem, capped by Deste Puanı (30) and deck limits | accepted | The grind matters, but the table stays fair |
| D12 | 2026-11-18 | "Account" = profile on the device + backup code; no login | accepted | Saves ~1.5 days |
| D13 | 2026-11-18 | Phone-portrait-first layout for every screen | proposed | Masa is played on phones |
| D14 | 2026-11-18 | If P2P isn't working by end of Day 6 → pass-and-play Masa on one device | proposed | Protects the Dec 10 date |
| D15 | 2026-12-02 | JavaScript with `// @ts-check` + JSDoc typedefs (no TypeScript compile step) | accepted | Type safety for events/net messages without learning TS mid-sprint |
| D16 | 2026-12-02 | Host on GitHub Pages from a public repo, deployed by GitHub Actions | accepted | Low-key personal account; move the repo if the project evolves |
