# Rust Bucket Rising - Digital Playtest Edition

**Fly junk. Get famous. Try not to die.**

A competitive spacefaring deck-builder for 2-4 players with real-time online multiplayer. You captain a salvaged junker along a six-stop space lane, upgrade it from tiered station markets, bank power across turns, dump that power into missions for Fame, and hand your rivals hazards to slow them down. First to 25 Fame triggers the final round; most Fame after the hazard penalty wins.

This repo is the digital build of a physical board game. The app and the Google Sheet are the live ruleset; the printed GenCon 2026 kit lags behind (see the divergence tracker in `CLAUDE.md`).

## Play Now

| | URL |
|--|-----|
| **Game** | https://rust-bucket-rising-client.onrender.com |
| **Server** | wss://rust-bucket-rising.onrender.com |
| **Health** | https://rust-bucket-rising.onrender.com/health (expect `version: 5`, `ruleset: v4`) |

> Free tier: server sleeps after ~15min idle, first reconnect takes ~30-50s to wake.

## Local Development

```bash
# Client (React + Vite)
npm install
npm run dev          # http://localhost:5173

# Server (WebSocket)
cd server
npm install
npm run dev          # ws://localhost:3001

# Tests + typecheck
npx vitest run       # 160 tests (GameEngine.test.ts + GameEngineV4.test.ts)
npx tsc --noEmit

# Production build
npm run build        # outputs to dist/
```

Dev builds expose the live game store on the browser console as `window.rbrStore` (`.getState().gameState`) for debugging and automated playtesting.

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, TypeScript 5.3, Vite 5, Tailwind CSS, Zustand (Immer) |
| Backend | Node.js, WebSocket (ws), UUID — **server-authoritative** engine |
| Testing | Vitest |
| Hosting | Render (free tier) — Web Service (server) + Static Site (client) |

## Project Structure

```
rust-bucket-rising/
├── shared/                         # Game logic used by BOTH client and server
│   ├── engine/
│   │   ├── GameEngine.ts           # Rules engine (dispatch(state, action))
│   │   ├── GameEngine.test.ts      # Core tests
│   │   ├── GameEngineV4.test.ts    # v4 ruleset + Dec 2026 content tests
│   │   ├── AIEngine.ts             # Greedy scoring AI (engine smoke tests, not balance)
│   │   └── SimulationRunner.ts     # Batch AI-vs-AI games
│   ├── data/
│   │   ├── cards.ts                # 54 action cards (5 T1 / 38 T2 / 11 T3), 10 hazards, 3 starters, fame cards
│   │   ├── captains.ts             # 14 captains
│   │   ├── missions.ts             # 30 missions across near / mid / deep
│   │   └── constants.ts            # Game settings, system abilities, abilityUseLocked
│   └── types/
│       ├── index.ts                # Game types
│       └── multiplayer.ts          # WebSocket protocol
├── src/                            # React client (pure view for online games)
│   ├── components/                 # GameBoard, PyramidMarket, InstallPicker, GameToasts, ...
│   ├── hooks/                      # useGameStore (Zustand), useMultiplayer
│   └── App.tsx                     # Menu routing
├── server/src/index.ts             # WebSocket server + /health + /stats
├── sim/                            # Reasoning-arena harness (arena.ts), tier-list generator
├── sync/                           # Google Sheets sync tooling (sheet owns costs/copies/fame)
├── design/                         # Rules reference, tier list, playtest reports, design drafts
├── public/cards/                   # Card art
└── CLAUDE.md                       # Project guide: architecture, rulings, divergence tracker
```

## Game Overview

- **2-4 players** captain salvaged starships along 6 locations
- **Two economies**: power **persists** across turns (max 6 per system); credits **reset** every turn
- **Deck-building**: buy from tiered markets at stations 1 / 3 / 5; browse one face-down stack per turn and it stays open for everyone
- **4 ship systems**: Weapons, Computers, Engines, Logistics, each with spend-power abilities
- **Installations**: one card per system, firing every turn start (and the turn you install it)
- **Missions**: pay power on-site for Fame and bolt / gear / trophy rewards; locations 2-6 start face-down
- **Fame law**: buying a card costing 5-6 credits gives +1 Fame, 7+ gives +2
- **Hazards**: delivered through Weapons; -1 Fame each at game end
- **14 captains** with asymmetric starting power and a signature ability

Full rules: [`RULEBOOK.md`](RULEBOOK.md). One-page reference: [`design/GENCON-RULES-REFERENCE.md`](design/GENCON-RULES-REFERENCE.md).

## In-App Tools

- **Analytics Dashboard** (main menu) — captain winrates and game history from the server's `/stats` endpoint
- **Simulation Lab** — batch AI games with action logs, fixed matchups, replays, JSON export and auto-analysis
- **Reasoning arena** (`npx tsx sim/arena.ts`) — command-line harness for Claude-as-player balance games; see `sim/.arena/PRIMER.md`

## Deployment

Both services deploy from the `main` branch of https://github.com/Joshw125/rust-bucket-rising

**Server** (Render Web Service):
- Root directory: `server/`
- Build: `npm install && npm run build`
- Start: `node dist/server/src/index.js`
- Env: `PORT=10000`, `NODE_ENV=production`

**Client** (Render Static Site):
- Build: `npm install && npm run build`
- Publish: `dist/`
- Env: `VITE_WS_URL=wss://rust-bucket-rising.onrender.com`

Push to `main` and manually deploy from the Render dashboard. Verify `/health` afterwards.

---

Built with Claude Code
