# 04 — Tech Plan (HTML + Three.js)

## Stack

| Layer | Choice | Why |
|---|---|---|
| Build / dev server | **Vite** | Instant reload, zero config, one command to build a static site |
| Language | **JavaScript (ES modules) + `// @ts-check` + JSDoc types** ✅ | Editor catches type bugs (events, net messages) with no compile step |
| 3D / rendering | **Three.js** (pin exact version on Day 1: `npm i three@x.y.z`) | Cards as 3D planes → tilt, flip, depth, shaders for free |
| UI text & menus | **Plain HTML/CSS overlay** on top of the canvas | Text, buttons, tooltips are 10× faster in DOM than in WebGL |
| Animation | **GSAP** (free) or a 40-line tween helper | Score tally, card flights, shake |
| Sound | Web Audio / Howler; SFX generated with **jsfxr** | Own sounds, no licensing |
| Tests | **Vitest** for game logic only | Hand evaluator & scoring must be correct |
| Hosting | **GitHub Pages** ✅ (public repo on your low-key account; move it private/elsewhere if it evolves) | Static site → friends just open a link |
| Table networking | **PeerJS** (WebRTC peer-to-peer, free public signalling server) | Room codes with no server of our own. The host's browser runs the match |
| Profile storage | `localStorage` + **backup code** (JSON → compressed → base64url) | "Account" with no backend |

No backend of our own, no logins, no app store.

## The one architecture rule

> **Logic never touches Three.js. Three.js never decides rules.**

```
┌──────────────┐   actions (play, discard, buy)   ┌──────────────┐
│   render/ +  │ ───────────────────────────────▶ │    core/     │
│     ui/      │                                  │ pure JS,     │
│ (Three.js,   │ ◀─────────────────────────────── │ seeded RNG,  │
│  DOM, audio) │   new state + list of EVENTS     │ no DOM       │
└──────────────┘                                  └──────────────┘
```

`core.playHand(state, cardIds)` returns `{ state, events }` where `events` is the scoring story:

```js
[
  { type: 'handDetected', hand: 'FLUSH', chips: 35, mult: 4 },
  { type: 'cardScored',  cardId: 'H10', chips: +10 },
  { type: 'trumpBonus',  cardId: 'H10', chips: +10 },
  { type: 'jokerTrigger', jokerId: 'koz-agasi', mult: +4, cardId: 'H10' },
  { type: 'jokerTrigger', jokerId: 'cift-kale', xmult: 2 },
  { type: 'total', score: 1840 },
]
```

The renderer just **replays events with delays** (pop number, wiggle card/joker, play blip). That's where the juice lives — and the logic stays testable and simulatable.

Benefits: unit tests, a headless balance simulator, deterministic seeds for friends, and if Three.js fights you the core still works.

**This rule is what makes table mode affordable.** The same pure `core/` runs inside the host's browser as the match referee. Clients only send *intents* ("I play these 5 cards") and replay the *events* they get back. No rule is written twice.

## Folder layout (create on Day 1)

```
bataktro/
├─ index.html
├─ package.json
├─ src/
│  ├─ main.js              # boot: create core state, renderer, ui, wire events
│  ├─ core/                # PURE — no imports from three/dom
│  │  ├─ rng.js            # seeded RNG (mulberry32) + shuffle
│  │  ├─ cards.js          # deck, ranks, suits, chip values
│  │  ├─ evaluate.js       # best poker hand from ≤5 cards
│  │  ├─ scoring.js        # pipeline → events
│  │  ├─ run.js            # SOLO: antes, blinds, koz, ihale, money, win/lose
│  │  ├─ shop.js           # offers, reroll, buy/sell, Usta services
│  │  ├─ bosses.js         # data
│  │  ├─ jokers.js         # data: [{ id, name, rarity, price, tableOk, hooks: {...} }]
│  │  ├─ destem.js         # permanent deck: apply changes, Deste Puanı, validate limits
│  │  ├─ profile.js        # profile JSON, backup code encode/decode (+ version, checksum)
│  │  └─ match.js          # MASA: deals, secret bids, koz pick, tricks, Batak settle
│  ├─ net/                 # table networking (PeerJS)
│  │  ├─ protocol.js       # message types: join, bid, lockHand, discard, state, events
│  │  ├─ host.js           # owns the match state, validates intents, sends per-player views
│  │  └─ client.js         # sends intents, receives its view + public events
│  ├─ render/              # Three.js
│  │  ├─ scene.js          # renderer, camera, lights, table
│  │  ├─ cardMesh.js       # plane + CanvasTexture face, hover tilt
│  │  ├─ handLayout.js     # fan the hand, selection lift
│  │  ├─ background.js     # ShaderMaterial (our own swirl/smoke)
│  │  └─ playback.js       # replays scoring events as animations
│  ├─ ui/                  # DOM overlay: score panel, buttons, shop, tooltips
│  └─ audio/
├─ tests/                  # vitest: evaluate, scoring, run
└─ tools/simulate.js       # headless N runs → score curve vs targets
```

## Three.js specifics

- **Camera:** perspective, small FOV (~30°) looking down at the table → near-2D readability with real depth on tilt/flip.
- **Cards:** `PlaneGeometry` with rounded-corner alpha; faces drawn at runtime with **Canvas 2D → CanvasTexture** (rank + suit glyph). Zero art needed on Day 1; swap for drawn art later.
- **Picking:** `Raycaster` on pointer move/click → hover tilt toward cursor, click to select (lift 0.3 units).
- **Background:** one full-screen `ShaderMaterial` (animated felt/smoke noise). Cheap, huge mood payoff.
- **Text in 3D:** avoid. Numbers & labels live in the DOM overlay, positioned over cards when needed.
- **Performance budget:** < 60 meshes, one shader, `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))` → fine on phones.

## Joker hook system

```js
// jokers.js
{ id: 'koz-agasi', name: 'Koz Ağası', rarity: 'C', price: 4,
  hooks: {
    onCardScored: (ctx, card) => card.isTrump ? { mult: 4 } : null,
  } }
```

Hooks (MVP): `onRoundStart`, `onCardScored`, `onHandScored`, `afterHand`, `onBidResolved`, `onRoundEnd`, `modifyCard`, `modifyShop`, `modifyEconomy`, `retrigger`, `onBossStart`.
Scoring loops call hooks in joker order and turn each returned delta into an event.

## Persistence & profile

- **Profile** (`bataktro.profile` in `localStorage`): `{ v, id, name, color, destem: { cards: [...], jokers: [...] }, stats }`.
- **Run save**: the current solo run's state after each action → refresh-safe.
- **Backup code**: `BTK1-` + base64url(deflate(JSON)) + a short checksum. Use the browser's built-in `CompressionStream`, or `lz-string` if that's easier. Shown on the profile screen with Copy and Paste buttons. Nag once after the first bank: "Save your code!"
- Seed in URL for solo challenges: `?seed=KAHVE42`.
- Cheating by editing a code: ignore for v1 (friends). The host still re-validates deck limits on join.

## Table networking (Masa)

```
          host device (phone or laptop/TV)
          ┌───────────────────────────────┐
          │ PeerJS peer id = "btk-" + CODE│
          │ match.js (authoritative)      │
          │ table screen (optional)       │
          └───────┬────────┬────────┬─────┘
       WebRTC data│        │        │
            ┌─────▼──┐ ┌───▼────┐ ┌─▼──────┐   up to 6 players
            │ phone  │ │ phone  │ │ phone  │   each: own hand view
            └────────┘ └────────┘ └────────┘
```

- **Host-authoritative.** Only the host runs `match.js`. Clients send intents; the host validates them, advances the state, and sends each player **their own private view** (their hand) plus **public events** (bids revealed, scoring replays, trick winners).
- **Simultaneous phases** (bid, lock hand) need no turn order: the host waits for all players or a timeout, then reveals.
- **Room code** = 4 letters → peer id `btk-ABCD`. Joining = `peer.connect('btk-ABCD')`.
- **Reconnect**: a client rejoins with the same profile `id` → the host re-sends its view. Cut-list fallback: a dropped player auto-plays their highest-scoring hand.
- **Risks**: the free PeerJS signalling server is best-effort, and some networks block peer-to-peer (strict NAT, e.g. mobile data on some carriers). Mitigation: play on the same Wi-Fi (you're at the same table anyway). If it's still flaky, self-host `peerjs-server` on a free tier or add a free TURN server.
- **Fallback if networking isn't working by end of Day 6:** pass-and-play on one device with a "Pass to Deniz 👀" privacy screen. It's the same `match.js`; only the transport changes.

## Screens

| Screen | Device | Orientation |
|---|---|---|
| Menu / Profile / Destem viewer / Kasa (banking) | phone + desktop | portrait-first |
| Solo round + shop | phone + desktop | portrait-first, landscape OK |
| Masa — player hand | phone | portrait |
| Masa — table screen (optional) | laptop / TV | landscape |

Because table mode is phone-first, design **every** screen for a 390×844 portrait phone from Day 1. Desktop gets the same layout, centred.

## Deploy

1. Create a GitHub repo named `bataktro` and push `main`.
2. Repo → Settings → Pages → Source: **GitHub Actions**. The workflow `.github/workflows/deploy.yml` builds and publishes on every push to `main`.
3. The site lives at `https://<username>.github.io/bataktro/`. `vite.config.js` sets `base: './'` so assets load under that sub-path.
4. Share the link with friends.

Pinned versions (Dec 2): three 0.187.0 · vite 8.4.1 · vitest 5.1.2 · gsap 3.15.1.

## Learning warm-ups before Dec 1 (≈ 3–4 evenings)

1. Vite + Three.js: render one card plane, rotate it on hover. 
2. Raycaster: tap a card on your **phone** → it lifts (test touch early).
3. Write `evaluate.js` + 15 Vitest cases (pure JS, no 3D) — this alone de-risks Day 2.
4. **PeerJS spike (most important):** a page where phone A hosts with a 4-letter code, phone B joins, and they exchange a message. Test it on your home Wi-Fi **and** on mobile data. If this works before Dec 1, table mode is realistic.
