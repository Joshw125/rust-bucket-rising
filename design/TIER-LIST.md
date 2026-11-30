# Rust Bucket Rising — Tier List (generated 2026-11-30)

Sources: static math over the data files, plus 25 archived reasoning playtest
games (Claude seat-brains, Nov 2026 campaign) mined for buys/plays/completions, plus
curated findings from those games. Regenerate with `npx tsx sim/tierlist.ts` after any
balance change. Small-sample caveat: reasoning counts are directional, not statistics.

## Captains (reasoning games only — AI winrates are invalid for captains)

| Captain | Record (W-G) | Avg placement | Notes |
|---|---|---|---|
| Wanderer | 3-4 | 1.25 | Reveal bonuses + deep rush = fastest 2p wins (Swiss R1 g2: 25-17 in FIVE turns; R2: 15 fame by T3 again, 2-0 in Swiss). New R2 data: the engine is FRONT-LOADED — it stalled 3 turns once the board was face-up and needed the closer seat to win. Cap is already 2/turn, so the nerf shape is SIZE: +1⚡ instead of +2. |
| Strategist | 2-3 | 1.33 | Won without using its kit — draw-filter rarely mattered; needs a look. |
| Engineer | 3-6 | 1.50 | Install engine compounds hard; auto-W income now steerable via prompts. Won the 4p blowout (33). |
| Pirate | 2-4 | 1.50 | BY DESIGN unhinged (user ruling). Post-DC-nerf: 2-0 in Swiss (27-12, then 28-4 vs Scrapper the "counter" kit, which trashed 2 hazards vs 13 landed). The burst math is the issue: blockers scale linearly + cost a card each, banked Weapons Cores make gives 1⚡, so a 3-turn bank = 5-7 gives = +6/+10 fame turns. 2p oppression confirmed; levers if wanted: fame-per-turn cap on gives, free block discards, or Weapons Core stack cap. |
| Navigator | 2-5 | 1.60 | Free move = reveal/snipe/deny tempo; won 2 (incl. stealing game B as closer seat). |
| Broker | 1-4 | 1.75 | Double-activate + Merchant Escort trophy = 4cr/turn engine; won its 2p game. |
| Ranger | 3-4 | 1.75 | Off-station income won in 2p; collapsed at 4p (linear income, stripped board). |
| Veteran | 2-5 | 1.80 | Give-refund aggro works as a hybrid; dormant vs blockers. Won its 2p game. |
| Technologist | 3-5 | 1.80 | Dual reallocation makes every mixed requirement reachable; won 2 of 2 as mission-rush. |
| Tycoon | 2-7 | 1.86 | Bank-3 alone is too slow; wins came from trophy+Intimidation credit SPIKES (and Temporal Jump). Swiss R2 (2-7 overall now): its own seat-brain called the bank "never decisive" — worth ~1-3 credits/turn, and the cap makes it dead once income exceeds spending. Weakest captain by record. |
| Scrapper | 1-5 | 2.00 | First win in Swiss R1 (27-18 vs Tycoon) using the actual kit: Refit Contract trash + buy/trash trophies compounded into power. Earlier "weakest kit" read softens: it needs trash OUTLETS bought early, then it functions. |
| Daredevil | 1-4 | 2.00 | Swiss R1 g6 (vs Pirate): the kit is REAL under fire — clears ran net-profitable three turns running; loses to hazard BLOAT, not refund failure. R2: FIRST WIN (27-26 vs Tycoon) with ZERO kit triggers in 8 turns — pure mission velocity + closer seat. Vs passive tables the captain is blank; both seat-brains converged on a self-activating hook (pull/clear hazards itself profitably). |

## Missions (static fame-per-net-⚡ + reasoning completions)

Net ⚡ = printed requirement minus unconditional ⚡ refunds. Gear/trophy ongoing value is
NOT in the number — see notes. Sorted by fame per net ⚡ (the rush metric); Grade S = most
undercosted for raw fame. Completion counts are confounded by visibility: near-zone (L1)
missions are revealed from turn 1, so high counts there measure access, not strength.

| Mission | Zone | Fame | Req ⚡ | Refund ⚡ | Fame/net⚡ | Done (by winner) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|
| Refuel Station | near | 2 | 3 | 2 | 2.00 | 16 (10) | S |  |
| Raider Ambush | mid | 4 | 5 | 3 | 2.00 | 15 (7) | S | Refund bolt ≈ net 2⚡ for 4 fame — same refund-pricing question. |
| Arms Deal | deep | 5 | 8 | 5 | 1.67 | 4 (3) | S |  |
| Hazard Bounty | mid | 3 | 5 | 3 | 1.50 | 14 (10) | A | Power-refund bolt makes it ~net 2⚡ for 3 fame — flagged underpriced by two brains. |
| Broker Uprising | mid | 4 | 5 | 2 | 1.33 | 12 (8) | A | +2cr.  |
| Council Tribunal | deep | 5 | 8 | 4 | 1.25 | 2 (2) | A | +2cr.  |
| Asteroid Siege | deep | 6 | 7 | 2 | 1.20 | 3 (3) | A | gear: +2⚡. Receive a hazard: +1⚡.  |
| Signal Boost | near | 2 | 3 | 1 | 1.00 | 18 (13) | B | gear: +1⚡.  |
| Perimeter Patrol | near | 2 | 3 | 1 | 1.00 | 21 (9) | B | +1cr.  |
| Forbidden Artifact | mid | 3 | 5 | 2 | 1.00 | 12 (6) | B | gear: +2⚡. Game end: -2 Fame if still installed. The -2-if-installed penalty is dodgeable by overwriting the gear slot (penalty laundering) — needs a rule call. Swiss R2: featured in ALL SIX games — kept it = lost the margin (Engineer, Broker), laundered it = free +3 (Wanderer, Tycoon). A skill-check, not a cost. |
| Deep Void Courier | mid | 4 | 5 | 1 | 1.00 | 14 (7) | B | gear: +1⚡ and +1 Credit.  |
| Silent Exchange | deep | 5 | 8 | 3 | 1.00 | 3 (3) | B | +3cr.  |
| Relic Excavation | deep | 5 | 7 | 2 | 1.00 | 6 (2) | B | gear: +2⚡. 5th mission: +1 Fame. 5th-mission bonus rewards mission-rush archetypes; fine. |
| Warlord's Convoy | deep | 6 | 7 | 1 | 1.00 | 4 (2) | B | trophy: +1⚡. Give hazard: +1 credit.  |
| Forgotten Vault | deep | 5 | 8 | 3 | 1.00 | 7 (6) | B |  |
| Quantum Proxy Hack | deep | 5 | 8 | 2 | 0.83 | 1 (1) | B | gear: +2⚡.  |
| Adaptive Drone | mid | 4 | 5 | 0 | 0.80 | 14 (8) | B | gear: Turn start: +1⚡ to lowest system.  |
| Encrypted Relay | mid | 3 | 5 | 1 | 0.75 | 11 (5) | B | gear: +1⚡. Mission: +1 credit. onMission credit gear is a repeating income source on every later completion. |
| Fleet Arbitration | deep | 5 | 8 | 1 | 0.71 | 6 (5) | C | trophy: +1⚡. Move onto a station: +2 Credits. Trophy triggers on same-turn station hop-off/hop-back (+2cr repeatable) — wording fix suggested ("a station you weren't at this turn"). |
| Hazard Dump Zone | deep | 5 | 7 | 0 | 0.71 | 7 (4) | C |  |
| Cargo Recovery | near | 2 | 3 | 0 | 0.67 | 23 (8) | D | +2cr.  |
| Trade Route Mapping | near | 2 | 3 | 0 | 0.67 | 21 (12) | D | trophy: Buy a card: +1⚡. Buy-trigger +1⚡ trophy scales with buy COUNT, mildly rewards junk-spam buying. |
| System Check | near | 2 | 3 | 0 | 0.67 | 21 (7) | D | gear: Once/turn: reallocate 1⚡. Reallocate gear was a "mission skeleton key" in multiple games; strong utility for 2 fame. |
| Black Box Retrieval | near | 2 | 3 | 0 | 0.67 | 21 (7) | D |  |
| Merchant Escort | near | 2 | 3 | 0 | 0.67 | 23 (5) | D | trophy: Logistics 1⚡ ability yields 2 Credits. Trophy (Logistics 1⚡→2cr) is a top-tier economy engine, double-dips with Broker; watch. |
| Fence the Goods | near | 2 | 3 | 0 | 0.67 | 20 (5) | D | +3cr.  |
| Orbital Delivery | near | 2 | 3 | 0 | 0.67 | 19 (7) | D | gear: +1 Credit/turn.  |
| Smuggler Rendezvous | mid | 4 | 6 | 0 | 0.67 | 12 (4) | D | trophy: +1 Credit. 2+ Trophy: +1⚡. Trophy-count synergy (2+ trophies: +1⚡) is a nice diversity hook. |
| Orbital Tax Evasion | mid | 3 | 5 | 0 | 0.60 | 15 (6) | D | +3cr.  |
| Contraband Cleanup | mid | 3 | 5 | 0 | 0.60 | 13 (8) | D | trophy: Trash: +1⚡.  |

## Action cards (static rate + reasoning usage)

Rate = (play value + ~2.5 turns of install income + 2×purchase-fame + special bonus) / cost —
a transparent on-paper heuristic; the Buys/Plays columns are winner(loser) counts across the
reasoning games and carry more signal where they exist. Grades are per-tier quantiles of Rate,
overridden by campaign evidence where noted.

### Tier 1

| Card | Cost | ★ | Play | Install/turn | Rate | Buys W(L) | Plays W(L) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Discount Countermeasures | 2 |  | 1.8 | * | 1.40 | 17(21) | 25(27) | S | NERF VERIFIED (Swiss R1): block taxes a hand card, stacks (2 installs = 2 blocks/turn), overloadable by burst — Pirate went 0-26 pre-nerf to 27-12 win post-nerf. Healthy now. NOTE: human playtests rarely buy it (arena brains bought it constantly) — likely reflects aggro-heavy arena metas. |
| Cargo Relay | 3 |  | 2.0 | 1.0 | 1.17 | 8(15) | 3(12) | A |  |
| Engine Boosters | 3 |  | 2.0 | 0.9 | 1.08 | 13(11) | 10(4) | B | Free move/turn makes 2-mission turns routine; strongest T1 install in practice. |
| Weapons Core | 3 |  | 2.0 | * | 1.00 | 8(10) | 9(9) | D | THE Pirate enabler: 1⚡ gives = 2 fame per ⚡, and bursts of 4-6 gives overload stacked blockers (Swiss g6: +8 and +4 burst turns). Fine for everyone else — the watch item is the Pirate+Core pairing, not the card. |
| Computational Node | 3 |  | 2.0 | 0.8 | 1.00 | 7(12) | 5(9) | D |  |

### Tier 2

| Card | Cost | ★ | Play | Install/turn | Rate | Buys W(L) | Plays W(L) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Overload Conduit | 5 | 1 | 3.0* | 2.0 | 1.90 | 2(1) | 1(1) | S |  |
| Afterburner Surge | 5 | 1 | 3.0 | 2.0 | 1.80 | 3(4) | 2(1) | S |  |
| Targeting Array | 4 |  | 3.0* | 1.0 | 1.38 | 2(0) | — | S |  |
| Tactical Vectoring | 3 |  | 2.8 | 0.9 | 1.35 | 3(1) | 4(0) | S |  |
| Cargo Jettison | 5 | 1 | 2.0* | 1.0 | 1.30 | 2(3) | 3(1) | A |  |
| Feedback Surge | 5 | 1 | 3.0 | 1.0 | 1.20 | 2(3) | 1(3) | A |  |
| Tractor Beam | 3 |  | 1.0* | 0.9 | 1.08 | — | — | A |  |
| Fuel Injector | 3 |  | 2.0 | * | 1.00 | 2(1) | 2(0) | A |  |
| Scrap Furnace | 5 | 1 | 2.0* | * | 1.00 | 1(2) | 2(1) | A | Trash-cost power; pre-fix it paid without a trash (fixed). Chains with trash trophies. |
| Bulk Contracts | 3 |  | 2.0 | * | 1.00 | 1(3) | 0(1) | A |  |
| Overclocked Processor | 3 |  | 2.0 | * | 1.00 | 2(0) | 2(0) | A |  |
| Pursuit Drive | 3 |  | 1.9 | * | 0.97 | 0(2) | 0(1) | B |  |
| Efficient Routing | 5 | 1 | 1.8* | * | 0.96 | 0(3) | 0(5) | B |  |
| Refit Contract | 5 | 1 | 1.8* | * | 0.96 | 0(8) | 1(5) | B |  |
| Auto-Dock | 3 |  | 1.8 | * | 0.93 | 1(0) | 0(2) | B |  |
| Express Lane | 3 |  | 1.8 | * | 0.93 | 0(1) | — | B |  |
| Remote Ops | 3 |  | 1.8 | * | 0.93 | 3(2) | 3(0) | B | Adjacent completion deletes travel tempo and wins races without committing position. Swiss R1: two more flags — Ranger kept its off-station bonus WHILE completing remotely (+9 turn), Technologist double-completed standing still. Consistently winner-skewed. Top nerf candidate (adjacent-only is already the limit; consider +1⚡ surcharge or once/turn). |
| Nav Prediction | 4 |  | 2.7 | 0.8 | 0.93 | 2(1) | 3(2) | B |  |
| Cyber Reflex | 3 |  | 1.6 | 0.8 | 0.87 | 3(2) | 0(5) | B |  |
| Ramming Speed | 4 |  | 0.9* | 0.9 | 0.79 | 0(1) | — | B |  |
| Repo Order | 4 |  | 0.9* | 0.9 | 0.79 | 0(2) | 0(1) | B |  |
| Overdrive Governor | 4 |  | 2.0 | * | 0.75 | 1(2) | 1(3) | C | The 8-cap matters for snowball decks; mostly bought as a play card in practice. |
| Pulse Grenade | 4 |  | 2.0* | * | 0.75 | — | — | C |  |
| Intimidation | 4 |  | 2.0* | * | 0.75 | 1(4) | 2(3) | C | Combos with Engineer auto-W income (W→credits conversion ran a 15-credit spike turn). Healthy but watch. |
| Data Breach | 4 |  | 1.0* | 0.8 | 0.75 | 1(0) | 1(0) | C |  |
| Interceptor Mode | 4 |  | 0.9* | 1.0* | 0.72 | 1(1) | 0(1) | C |  |
| Market Insider | 4 |  | 1.8 | * | 0.70 | 0(3) | 0(2) | C | Remote buying removes the mission-vs-station tradeoff for economy decks; watch. |
| Leech Coupling | 4 |  | 1.8 | * | 0.70 | 0(2) | 0(2) | C |  |
| Repulsor Blast | 3 |  | 1.0* | * | 0.67 | — | — | C |  |
| Siphon Array | 4 |  | * | 1.0 | 0.63 | 1(1) | — | C |  |
| Scrap Shot | 3 |  | 0.8* | * | 0.60 | 0(1) | 0(1) | D |  |
| Synced Loop | 5 | 1 | * | * | 0.60 | 0(5) | — | D |  |
| Remote Uplink | 3 |  | 0.8* | * | 0.60 | 3(2) | 3(4) | D |  |
| Signal Jam | 3 |  | 0.8* | * | 0.60 | — | — | D |  |
| Survey Probes | 3 |  | 0.8 | * | 0.60 | 0(2) | 0(2) | D |  |
| Salvage Rig | 4 |  | 1.0* | * | 0.50 | 0(1) | — | D |  |
| Mag-Leash | 3 |  | * | * | 0.33 | 0(1) | 0(1) | D | Pirate synergy: 0-power give (+2 fame) with displacement. |

### Tier 3

| Card | Cost | ★ | Play | Install/turn | Rate | Buys W(L) | Plays W(L) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Scorch Protocol | 5 | 1 | 4.0* | 2.0 | 2.00 | 4(3) | 4(1) | S |  |
| Trade Nexus | 7 | 2 | 3.6 | 1.8* | 1.59 | 5(3) | 2(1) | S |  |
| Quantum Core | 6 | 1 | 4.6 | 1.8 | 1.52 | 6(1) | 4(0) | A | Draw rider re-drew Temporal Jump for the game-2 comeback; strong but fair. |
| Gravity Sling | 6 | 1 | 3.8 | 1.9 | 1.43 | 2(0) | 1(0) | A |  |
| Salvage Network | 7 | 2 | 2.7* | 0.9* | 1.14 | 2(5) | 2(1) | B | Core of the Tycoon 15-credit spike turn. |
| Phase Skip Drive | 6 | 1 | 2.7* | n/a | 0.95 | 1(2) | — | B |  |
| Detonator Relay | 7 | 2 | * | * | 0.71 | 1(0) | — | C |  |
| Echo Engine | 7 | 2 | * | * | 0.71 | 2(2) | — | C |  |
| Contract Breach | 6 | 1 | 1.0* | 0.9 | 0.71 | — | — | C |  |
| Temporal Jump | 8 | 2 | * | n/a | 0.63 | 3(0) | 2(0) | D | Decided two straight games pre-nerf. Now draws only 3 cards for the extra turn (Nov 2026) — re-test. |
| Chain Reaction | 6 | 1 | * | * | 0.50 | 1(1) | 0(2) | D | Multi-give + ⚡ rider; any-location targeting per card text — confirm range is intended. |

`*` = has special text beyond raw rates (see card). Starter cards: Supply Check ×6, Cheap Battery ×3, Basic Engines ×1 — Starter — 6 of the 10 opening cards. Repeatedly produced dead power-less hands (credits reset, so unspent Supply Checks do nothing); standing feedback is to cut the count.

## Hazards

| Hazard | Copies | Held effect | Clear cost | Given (campaign) | Notes |
|---|---|---|---|---|---|
| Scrambled Controls | 3 | System abilities cost +1⚡ | Discard 2 cards | 11 | Ability surcharge also taxes paid moves; part of the stack-lock package. |
| Thruster Jam | 3 | Can't move more than 1 space | Spend all Engines ⚡ (min 2) | 14 | Move cap pins victims (combos with Nav Chip into a soft-lock); clear cost is free when Engines are dead late. |
| Corrupted Nav Chip | 3 | Can't complete missions | 2⚡ from Computers | 11 | Blocks completions while in hand — the single best anti-rush tool; stall-decisive twice. |
| Warrant Issued | 3 | Missions cost +2 Credits | 2 Credits + 1⚡ Logistics | 8 | Mission credit tax; brutal on credit-poor seats. |
| Static Overload | 3 | Lose 1⚡ from a system | 2⚡ from Computers | 11 |  |
| Rogue AI Fragment | 1 | Can't install cards | 1⚡ Computers + 1 Credit | 4 |  |
| Smuggled Parasite | 1 | Reveal when drawn | Discard 1 + 1⚡ Logistics | 5 |  |
| Failsafe Lockdown | 1 | Max 2 cards this turn | 1⚡ from 2 different systems | 5 |  |
| Overloaded Circuits | 1 | Max +2⚡ from cards this turn | 1⚡ from 2 different systems | 3 |  |
| Corrosive Spores | 1 | Can't install cards | 2⚡ Logistics | 4 | Install lock; crippling in multiples. |

Campaign totals: 76 hazards given, 43 blocked.

## Strategies (reasoning campaign verdicts)

- **Mission rush** — Best record (2 wins + the 4p blowout). Chained completions + treadmill replacements outpace everything when power income keeps up; stalls without power cards (turn-5 droughts).
- **Install engine** — Compounding per-turn income; the 33-fame 4p game. Needs early credit tempo; power caps are the soft limit.
- **Deep rush / explorer** — Banked power → adjacent deep missions produced the campaign's burst turns (+11 twice). Reveals are a public good at 3p+.
- **Economy / purchase-fame** — Geographically gated: dead without 5+cr cards in reach. Spike turns (trophies + Intimidation + banking) are the working version; banking alone is not.
- **Hazard aggro** — Taxes leaders effectively at 3p (dead-heat finish); blocked hard by Countermeasures pre-nerf; chase costs cripple it vs mobile targets.
- **Hazard-tolerant (clear-payoff)** — Structurally dormant — opponents simply don't feed it. Deterrence value only.

## Games in this dataset

- `game1`: P2_Engineer 24, P1_Tycoon 23
- `game2`: P2_Tycoon 28, P1_Engineer 27
- `game3`: P2_Navigator 25, P1_Scrapper 18
- `p1g1-broker-engineer`: P1_Broker 28, P2_Engineer 23
- `p1g2-wanderer-navigator`: P1_Wanderer 25, P2_Navigator 15
- `p1g3-veteran-daredevil`: P1_Veteran 26, P2_Daredevil 21
- `p1g4-technologist-scrapper`: P1_Technologist 27, P2_Scrapper 16
- `p1g5-ranger-tycoon`: P1_Ranger 26, P2_Tycoon 16
- `p1g6-strategist-pirate`: P1_Strategist 26, P2_Pirate 0
- `p2g1-3p-tycoon-veteran-technologist`: P3_Technologist 25, P2_Veteran 20, P1_Tycoon 14
- `p2g2-3p-scrapper-wanderer-navigator`: P3_Navigator 28, P2_Wanderer 26, P1_Scrapper 19
- `p2g3-4p-engineer-broker-daredevil-ranger`: P1_Engineer 33, P2_Broker 22, P3_Daredevil 21, P4_Ranger 10
- `p2g4-4p-pirate-veteran-tycoon-technologist`: P3_Tycoon 27, P1_Pirate 26, P2_Veteran 13, P4_Technologist 6
- `swiss1-g1-navigator-strategist`: P2_Strategist 28, P1_Navigator 25
- `swiss1-g2-wanderer-technologist`: P1_Wanderer 25, P2_Technologist 17
- `swiss1-g3-ranger-broker`: P1_Ranger 27, P2_Broker 23
- `swiss1-g4-veteran-engineer`: P2_Engineer 25, P1_Veteran 21
- `swiss1-g5-scrapper-tycoon`: P1_Scrapper 27, P2_Tycoon 18
- `swiss1-g6-daredevil-pirate`: P2_Pirate 27, P1_Daredevil 12
- `swiss2-g1-strategist-wanderer`: P2_Wanderer 25, P1_Strategist 19
- `swiss2-g2-engineer-ranger`: P2_Ranger 25, P1_Engineer 21
- `swiss2-g3-pirate-scrapper`: P1_Pirate 28, P2_Scrapper 4
- `swiss2-g4-technologist-navigator`: P1_Technologist 28, P2_Navigator 23
- `swiss2-g5-broker-veteran`: P2_Veteran 26, P1_Broker 22
- `swiss2-g6-tycoon-daredevil`: P2_Daredevil 27, P1_Tycoon 26
