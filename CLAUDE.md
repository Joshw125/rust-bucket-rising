# Rust Bucket Rising — Project Guide

## What This Is
Competitive spacefaring deck-builder board game themed as a deadly game show (2-4 players) with online multiplayer.
React 18 / TypeScript / Vite / Tailwind / Zustand / WebSocket server.

- **Live**: https://rust-bucket-rising-client.onrender.com
- **Server**: wss://rust-bucket-rising.onrender.com
- **Repo**: https://github.com/Joshw125/rust-bucket-rising

## Architecture (as of April 2026)

**Server-authoritative multiplayer.** The `GameEngine` runs on the server, not on each client. Clients send action intents; the server validates, dispatches, and broadcasts the resulting state. This eliminated the old class of desync bugs (missing mission reveals, wrong-location hazard targets, ghost completions).

```
/shared/          ← game logic consumed by BOTH client and server
  /engine/        ← GameEngine, AIEngine, SimulationRunner, tests
  /data/          ← cards, captains, missions, constants
  /types/         ← shared types, WS message protocol
/src/             ← React client (rendering + input only for online games)
/server/src/      ← Node WebSocket server + authoritative engine
```

**Key implication for development:** `shared/` is imported by both sides. Edits to `shared/engine/GameEngine.ts` affect both local AI games (client-side) and online games (server-side) — they're the same code.

### Server version health check
`GET https://rust-bucket-rising.onrender.com/health` → returns `version: 5, ruleset: 'v4', architecture: 'server-authoritative'`. `version: 4` = pre-v4-ruleset build; `version: 2/3` = pre-Phase-2 migration.

## Google Sheets Integration

The game data lives in two places that must stay in sync:

| Source | What | Format |
|--------|------|--------|
| **Google Sheets** | Card stats, costs, copies, text | Dextrous notation (`{RBR/credit.png}`, `{weapons: Weapons}`, `⚡`) |
| **App code** (`shared/data/`) | Same data + game logic (effectData, ability, etc.) | Clean display text + TypeScript objects |

**Spreadsheet**: `1wkwNEjC75ph0bmO6p5omltYcFbUC7eoBeFFVmZblqiA`
**Service account creds**: `sync/credentials.json` (gitignored)

### Source of Truth Rules
- **Sheet owns**: card costs, installCost, copies, system, mission power requirements, fame, rewardType
- **App owns**: effectData, installData, ability, clearCost, rewardData, captain abilities, display text
- **Parallel** (intentionally different): effect descriptions use Dextrous markup in sheets and clean text in app — do NOT sync these literally
- **Captains**: app is the source of truth

### Sync Tooling (`sync/`)
```bash
npx tsx sync/fetch-sheets.ts              # Pull all 12 sheets → sync/cache/*.json
npx tsx sync/diff-sheets.ts               # Compare sheet data vs app data
npx tsx sync/push-to-sheets.ts report     # Compare captains (app vs sheet)
npx tsx sync/push-to-sheets.ts captain X  # Push one captain to sheet
npx tsx sync/push-to-sheets.ts cell "tab" A2 val  # Write single cell
```

### Dextrous Icon Notation (for writing to sheets)
- `{RBR/credit.png}` — credit icon
- `{RBR/move.png}` — movement icon
- `{RBR/card.png}` — draw card icon
- `{RBR/hazard.png}` — hazard icon
- `{RBR/trashcan.png}` — trash icon
- `{weapons: Weapons}` — system-colored text (also: engines, computers, logistics)
- `⚡` — power/lightning bolt
- `bolt.png` / `gear.png` / `trophy.png` — reward type icons

## Key Data Files (now under shared/)
- `shared/data/cards.ts` — 54 action cards (5 T1 + 38 T2 + 11 T3) + 10 hazard types (v4 set + Dec 2026 Stasis Locker)
- `shared/data/captains.ts` — 14 captains, each with a starting array summing to 5 (deliberate breaks: Pirate W4 E1, alt-win "mess-around tier"; Mechanic sums to 4, paying for its day-one Cargo Relay install)
- `shared/data/missions.ts` — 30 missions across 3 zones (near/mid/deep), v3-rework rewards
- `shared/data/constants.ts` — Game settings (Weapons abilities cost 2⚡/4⚡ in v4)
- `shared/types/index.ts` — All type definitions
- `shared/types/multiplayer.ts` — WebSocket message protocol (used by both client and server)

**The app implements the v4 (GenCon print) ruleset as of Nov 2026.** Canon for card/captain
content is the v4 sheet tabs (including the user's Aug 2026 edits). The sheet owns
costs/copies/fame; the app owns effectData/installData. `design/GENCON-RULES-REFERENCE.md`
is the canonical rules summary.

## Game Mechanics Quick Reference
- 4 systems: Weapons, Computers, Engines, Logistics (max 6 power each)
- **Power PERSISTS across turns** (capped at 6/system; spent on missions/abilities, drained by hazards). Installs + recurring captain abilities are per-turn income. The old per-turn power reset was a bug, fixed June 2026. Credits DO reset each turn — a card giving `credits` only matters if spent that same turn (exception: v4 Tycoon banks up to 3).
- **Installations persist.** An installed card activates its `installData` effects at every turn start — **and immediately when installed** (`applyImmediateInstallBonus`; ruled intentional Nov 2026: benefits start the turn you get them, consistent with the July 2026 mission-gear first-tick ruling). Stacking installs is the scaling engine of the game. v4 adds ACTIVATED installs (`installData.activated`, used via the `USE_INSTALL_ABILITY` action), ability-upgrade "tuning chips", and rule-bender installs (8⚡ cap, buy-to-hand, buy-anywhere, adjacent-mission completion...).
- 3-phase turns: Initial (installations fire, hand drawn) → Action (unlimited plays) → Cleanup (discard hand, draw 5)
- 6 fixed locations, markets at stations 1/3/5, missions at all locations
- **v4 system abilities**: Weapons 2⚡ give-hazard-local (from deck) / 3⚡ pass a hazard FROM YOUR HAND to any player (per the printed ship mats — user ruling Nov 2026; the old "4⚡ anywhere from deck" in early drafts of the rules reference is dead); Computers 1⚡ draw / 3⚡ draw-3-keep-1; Engines 1⚡ move; Logistics 1⚡ credit / 3⚡ trash. Weapons Core install = W abilities cost 1⚡ less.
- **v4 market rule**: once per turn AT a station you may look through ONE stack; it stays open permanently for everyone. Buy ANY card from an open stack. T1 always open.
- **Fame law**: every card costing 5–6 credits awards 1 Fame on purchase; 7+ awards 2.
- **Fame cards** (Sponsor Plug etc.) are a setup-toggle variant, default OFF (matches the physical GenCon build).
- **Missions at locations 2-6 start hidden.** Only L1 is revealed at game start. Missions reveal when any player visits. **Replacements after completion arrive FACE-DOWN unless a player is at that location at end of the completing turn** (Dec 2026 ruling — previously replacements were always revealed). (A Nov 2026 experiment revealing L2 at setup was reverted — hidden ≠ unavailable, so it only added starting info that P1 acts on first, and it deleted an early Wanderer trigger.)
- 25 Fame triggers the game end: **finish the round** (remaining players in turn order take their turns; if the last player triggers it the game ends after their turn — user ruling Nov 2026, engine implements this). Then the end-game hazard penalty applies: **-1 Fame per hazard still in deck** (1:1, not 1:3; docs briefly claimed the latter — they lied).
- Hazard copies: 3 for common (first 5), 1 for rare (last 5)

## Features (as of April 2026)

### Multiplayer (server-authoritative)
- Server owns the engine. Room-state is one true source.
- Action rejection surfaces to the offending client as a toast.
- Rejoin on disconnect via name match; server serves stored state.

### Analytics Dashboard
Accessible from main menu. Reads `games.jsonl` event log on server and displays:
- Captain leaderboard (plays/wins/winrate/avg fame/avg missions), color-coded by winrate
- Summary: total games / avg duration / avg turns / avg winning fame / abandoned games
- Player-count distribution (2p / 3p / 4p histogram)
- Recent games list (winner, participants, duration, relative time)

Endpoint: `GET /stats` returns the full aggregated payload as JSON.

### Simulation Lab (in Simulation Mode)
- **Per-decision action log**: every AI dispatch recorded with turn, player, action, post-state (fame/credits/power/location)
- **Fixed matchup mode**: pin specific captain + strategy to each seat for focused testing
- **Per-game replay viewer**: click any game to scrub action logs, turn by turn
- **JSON export**: download full aggregates + action logs for offline analysis
- **Analysis layer** (auto-generated after each run):
  - Anomaly banner (flags captain/strategy winrate outliers, pacing issues, blowout rates)
  - Turn-length histogram
  - Captain matchup matrix (pairwise winrates)
  - Fame trajectory chart (avg fame/turn by strategy)
  - Card impact table (winrate delta: bought vs not)

### ErrorBoundary + Toast
- Uncaught component render errors show a recoverable error screen instead of a blank page (`src/components/ErrorBoundary.tsx`)
- Global toast (`src/components/Toast.tsx`) surfaces server ERROR messages on any screen, not just the lobby

## AI Engine Caveats

The AI is a **greedy scorer** (no lookahead). It's good enough to play legal games without infinite loops and produces directionally useful simulation data, but:

- It **camps Location 1** in basic balanced matchups because completing near-space missions always scores higher than moving to unknown locations. This was confirmed empirically via action-log diagnostics.
- It **under-installs** — installs rarely beat buys in the scorer when credits are tight.
- ~~Captain spread is wide (Scrapper ~52% / Tycoon ~2% in 4p random)~~ — **SCRAPPED (Nov 2026)**: greedy-AI winrates measure AI fit, not captain strength. Claude-as-player arena games contradicted them across the board (Tycoon's 2p 78% didn't hold; "weak" Navigator won convincingly). Captain balance data comes from the reasoning arena now; AI sims are for engine smoke-testing only.

**Conclusion from playtest:** for serious balance work you need a reasoning model (Claude-as-player) to stress test, not the algorithmic AI. The current AI is fine for "does the engine run end-to-end" and "does each card's effect fire" but not for "is Captain X strong against Captain Y."

**Recent AI fixes (won't regress):**
- Infinite dispatch loops on hazard-blocked actions (AI scored high, engine rejected, AI looped)
- Hazard awareness in scorers (Thruster Jam, Corrupted Nav Chip, Failsafe Lockdown, Rogue AI Fragment, Corrosive Spores, Warrant Issued)
- Deficit-aware power scoring (card giving `computers: 1` scores higher when that's exactly the gap)

## Testing
```bash
npx vitest run    # 99 tests in GameEngine.test.ts (was 70 pre-migration)
```

## Deployment
Push to main → manually deploy both services from Render dashboard.
- **Client**: static site, `rust-bucket-rising-client`
- **Server**: Node.js web service, `rust-bucket-rising`
  - ⚠️ **Start Command** is `node dist/server/src/index.js` (NOT `dist/index.js` — that was pre-Phase-1 layout). If deploy fails with "cannot find module /dist/index.js", the Start Command in Render dashboard needs updating.
- After deploy, verify `/health` returns `version: 4`.

## Known design/implementation mismatches (to fix)

- ~~**Mag-Leash** install text says "+1 move" but `installData` grants `+1 power`~~ — **FIXED in v4** (installData is now `conditionalMoves` on giving a hazard, matching the printed text).
- ~~**Targeting Array** `conditionalMissionDiscount` dead code~~ — **FIXED**: the play-effect conditional discount is implemented in `applyCardEffects`; the v4 install is a plain +1⚡ Weapons.
- ~~Triggered "+N⚡ (your choice)" auto-allocates~~ — **FIXED (Nov 2026)**: all choice-power granted to the CURRENT player now prompts (`grantChoicePower` queues → `powerAllocation` pending, chained via `drainPowerQueue` at dispatch end), matching the physical game. Only off-turn grants (block reactions, Leech-style auras to other players) still auto-allocate cap-aware via `gainChoicePower`.
- **v4 digital simplifications still to revisit** (engine auto-resolves choices the physical game gives the player): Discount Countermeasures' block reaction auto-fires, discarding the cheapest hand card; System Check gear's "at turn start" reallocate is a once-per-turn activated ability; Asteroid Siege's on-receive power goes to the gear's own system.
- ~~Mission reward `credits: 1` "double-dips" on gear rewards~~ — **RULED INTENTIONAL (July 2026)**: a gear's benefit starts the turn you earn it — the completion payout is the *first tick* of the ongoing effect, which then recurs each turn start. Not a bug; do not "fix".
- ~~Market installs fire their benefit immediately on install, not just at turn start~~ — **RULED INTENTIONAL (Nov 2026)**: same first-tick principle as mission gear, applied game-wide for simplicity ("benefits start the turn you get them"). `applyImmediateInstallBonus` is correct; do not "fix".
- ~~`cardIndex` in BUY_CARD / BUY_AND_INSTALL is unenforced~~ — **RULED INTENTIONAL (July 2026)**: looking through a stack grants access to buy ANY card in it. The engine was correct; the "top card only" rulebook claim was wrong. Not a bug; do not "fix".

## Post-GenCon balance changes (Nov 2026) — print divergence tracker

The app + sheet are the LIVE ruleset; the printed GenCon kit lags behind. Every balance change
goes to BOTH the app and the sheet in the same session, and gets a line here so we always know
how the printed cards differ:

| Change | App | Sheet | Printed GenCon kit |
|---|---|---|---|
| Discount Countermeasures: block is once per turn, no +1 card/+1⚡ refund | ✅ | ✅ (v4 Core Action Cards H6) | ❌ old text (unlimited + refund) |
| All "+N⚡ (your choice)" grants prompt the acting player | ✅ | n/a (app parity fix — physical always had the choice) | ✅ already the physical rule |
| Countermeasures block is the DEFENDER's choice (pick the discard, or decline and take the hazard) | ✅ (Dec 2026) | n/a (app parity fix — physical always had the choice) | ✅ already the physical rule |
| Temporal Jump: the extra turn starts with a 3-card hand (was full 5) | ✅ | ✅ (v4 Tier 3 Market Cards G7) | ❌ old text (full extra turn) |
| Tycoon: +1 credit at turn start (bank unchanged at 3) | ✅ (Dec 2026) | ✅ (Captains v4 F6) | ❌ old text (bank only) |
| NEW captains: Mechanic (starts with Cargo Relay installed, sum-4 array) & Quartermaster (keep up to 2 cards at cleanup) | ✅ (Dec 2026) | ✅ (Captains v4 rows 14-15) | ❌ not in kit |
| NEW card: Stasis Locker (T2 logistics 5cr, install 2: keep 1 card at cleanup) | ✅ (Dec 2026) | ✅ (v4 Tier 2 Market Cards row 39) | ❌ not in kit |
| Mission replacements arrive face-down unless a player is at that location | ✅ (Dec 2026) | n/a (rules change, not card text) | ❌ rulebook says replacements are revealed |

## Workflow
Sheets (source of truth for stats) → Dextrous (card design/JPGs) → Print / TTS / App
