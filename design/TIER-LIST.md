# Rust Bucket Rising — Tier List (generated 2026-11-30)

Sources: static math over the data files, plus 31 archived reasoning playtest
games (Claude seat-brains, Nov 2026 campaign) mined for buys/plays/completions, plus
curated findings from those games. Regenerate with `npx tsx sim/tierlist.ts` after any
balance change. Small-sample caveat: reasoning counts are directional, not statistics.

## Captains (reasoning games only — AI winrates are invalid for captains)

| Captain | Record (W-G) | Avg placement | Notes |
|---|---|---|---|
| Wanderer | 4-5 | 1.20 | Reveal bonuses + deep rush = fastest 2p wins. 3-0 IN SWISS (25-17, 25-19, 25-24): front-loaded burst, 3-turn stall, then power-refund mission chains close it out. R3 was its closest — a fast P1 stealing reveals almost beat it. Top captain-nerf candidate; shape is SIZE (+1⚡ per reveal instead of +2; the 2/turn cap already exists). |
| Pirate | 3-5 | 1.40 | BY DESIGN unhinged (user ruling). Post-DC-nerf: 3-0 IN SWISS (27-12, 28-4, 26-9). Every counter has now lost: blocking (R2), trash-monetizing (R2), racing+running (R3 — a 20-12 raw lead became 9 after -11 hazards; chase costs 1 Engines so running fails). Burst math: banked Cores = 1⚡ gives, 9-give turns = +14 fame + opponent hazard burial. The 6⚡ cap doesn't bind (interleaving). 2p oppression is now DATA, not vibes — remaining levers: per-turn give-fame cap, free block discards, Core stack cap, or pricier chase denial. |
| Strategist | 2-4 | 1.50 | Won without using its kit — draw-filter rarely mattered; needs a look. |
| Engineer | 3-7 | 1.57 | Install engine compounds hard; auto-W income now steerable via prompts. Won the 4p blowout (33). |
| Broker | 2-5 | 1.60 | Double-activate + Merchant Escort trophy = 4cr/turn engine. Swiss R3: ceiling found — trophy engine + Refit Contract (buy-to-hand) + Market Insider (buy-anywhere) + Temporal Jump = buy-anything-play-it-now, 31-27 over Tycoon with 7/5/9-fame closing turns. The kit is real but rides on three specific cards. |
| Veteran | 3-6 | 1.67 | Give-refund aggro works as a hybrid; dormant vs blockers (blocked gives refund NOTHING — ruled in play). Swiss R2-R3: 2-0 as a closer — won 26-22 and 29-27, both via +8/+9 LAST-SEAT reply/closing chains (Arms Deal bolt → adjacent mission). The captain is mid; the player pattern (deep chains + reply timing) is what wins. |
| Navigator | 2-6 | 1.67 | Free move = reveal/snipe/deny tempo; won 2 (incl. stealing game B as closer seat). |
| Technologist | 4-6 | 1.67 | Dual reallocation makes every mixed requirement reachable. Swiss R3: won 32-26 via a +10 reply turn; its brain COUNTED the reallocate converting a miss into a completion 3 times, including the decisive final mission. Quietly strong — the effect is invisible until you track it. |
| Daredevil | 2-5 | 1.80 | Swiss R1 (vs Pirate): the kit is REAL under fire — clears ran net-profitable; loses to hazard BLOAT. R2-R3: TWO WINS (27-26, 32-21) with ZERO career kit triggers — pure install-velocity + snipes + margin-managed crossing. The kit question is settled: vs passive tables the captain is blank; every seat-brain across 3 games converged on a self-activating hook (pull/clear hazards from deck or discard profitably). |
| Ranger | 3-5 | 1.80 | Off-station income won in 2p; collapsed at 4p (linear income, stripped board). |
| Tycoon | 2-8 | 1.88 | Bank-3 alone is too slow; wins came from trophy+Intimidation credit SPIKES (and Temporal Jump). Swiss R2 (2-7 overall now): its own seat-brain called the bank "never decisive" — worth ~1-3 credits/turn, and the cap makes it dead once income exceeds spending. Weakest captain by record. |
| Scrapper | 1-6 | 2.00 | First win in Swiss R1 (27-18) using the actual kit: Refit Contract + buy/trash trophies. But R2-R3 exposed the dependency: in TWO later games no trash outlet appeared in any revealed stack and the passive earned ZERO credits all game. The kit is market-lottery-dependent like no other captain's. Fix candidates: innate cheaper trash (2⚡), or a starting outlet card in place of one Supply Check. |

## Missions (static fame-per-net-⚡ + reasoning completions)

Net ⚡ = printed requirement minus unconditional ⚡ refunds. Gear/trophy ongoing value is
NOT in the number — see notes. Sorted by fame per net ⚡ (the rush metric); Grade S = most
undercosted for raw fame. Completion counts are confounded by visibility: near-zone (L1)
missions are revealed from turn 1, so high counts there measure access, not strength.

| Mission | Zone | Fame | Req ⚡ | Refund ⚡ | Fame/net⚡ | Done (by winner) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|
| Refuel Station | near | 2 | 3 | 2 | 2.00 | 21 (14) | S |  |
| Raider Ambush | mid | 4 | 5 | 3 | 2.00 | 19 (10) | S | Refund bolt ≈ net 2⚡ for 4 fame — same refund-pricing question. |
| Arms Deal | deep | 5 | 8 | 5 | 1.67 | 4 (3) | S |  |
| Hazard Bounty | mid | 3 | 5 | 3 | 1.50 | 19 (15) | A | Power-refund bolt makes it ~net 2⚡ for 3 fame — flagged underpriced by two brains. |
| Broker Uprising | mid | 4 | 5 | 2 | 1.33 | 17 (11) | A | +2cr.  |
| Council Tribunal | deep | 5 | 8 | 4 | 1.25 | 3 (3) | A | +2cr.  |
| Asteroid Siege | deep | 6 | 7 | 2 | 1.20 | 4 (4) | A | gear: +2⚡. Receive a hazard: +1⚡.  |
| Signal Boost | near | 2 | 3 | 1 | 1.00 | 24 (16) | B | gear: +1⚡.  |
| Perimeter Patrol | near | 2 | 3 | 1 | 1.00 | 27 (10) | B | +1cr.  |
| Forbidden Artifact | mid | 3 | 5 | 2 | 1.00 | 16 (9) | B | gear: +2⚡. Game end: -2 Fame if still installed. The -2-if-installed penalty is dodgeable by overwriting the gear slot (penalty laundering) — needs a rule call. Swiss R2: featured in ALL SIX games — kept it = lost the margin (Engineer, Broker), laundered it = free +3 (Wanderer, Tycoon). A skill-check, not a cost. |
| Deep Void Courier | mid | 4 | 5 | 1 | 1.00 | 19 (10) | B | gear: +1⚡ and +1 Credit.  |
| Silent Exchange | deep | 5 | 8 | 3 | 1.00 | 4 (3) | B | +3cr.  |
| Relic Excavation | deep | 5 | 7 | 2 | 1.00 | 6 (2) | B | gear: +2⚡. 5th mission: +1 Fame. 5th-mission bonus rewards mission-rush archetypes; fine. |
| Warlord's Convoy | deep | 6 | 7 | 1 | 1.00 | 4 (2) | B | trophy: +1⚡. Give hazard: +1 credit.  |
| Forgotten Vault | deep | 5 | 8 | 3 | 1.00 | 7 (6) | B |  |
| Quantum Proxy Hack | deep | 5 | 8 | 2 | 0.83 | 2 (1) | B | gear: +2⚡.  |
| Adaptive Drone | mid | 4 | 5 | 0 | 0.80 | 18 (10) | B | gear: Turn start: +1⚡ to lowest system.  |
| Encrypted Relay | mid | 3 | 5 | 1 | 0.75 | 14 (5) | B | gear: +1⚡. Mission: +1 credit. onMission credit gear is a repeating income source on every later completion. |
| Fleet Arbitration | deep | 5 | 8 | 1 | 0.71 | 7 (6) | C | trophy: +1⚡. Move onto a station: +2 Credits. Trophy triggers on same-turn station hop-off/hop-back (+2cr repeatable) — wording fix suggested ("a station you weren't at this turn"). |
| Hazard Dump Zone | deep | 5 | 7 | 0 | 0.71 | 7 (4) | C |  |
| Cargo Recovery | near | 2 | 3 | 0 | 0.67 | 28 (9) | D | +2cr.  |
| Trade Route Mapping | near | 2 | 3 | 0 | 0.67 | 26 (14) | D | trophy: Buy a card: +1⚡. Buy-trigger +1⚡ trophy scales with buy COUNT, mildly rewards junk-spam buying. |
| System Check | near | 2 | 3 | 0 | 0.67 | 27 (10) | D | gear: Once/turn: reallocate 1⚡. Reallocate gear was a "mission skeleton key" in multiple games; strong utility for 2 fame. |
| Black Box Retrieval | near | 2 | 3 | 0 | 0.67 | 26 (8) | D |  |
| Merchant Escort | near | 2 | 3 | 0 | 0.67 | 28 (7) | D | trophy: Logistics 1⚡ ability yields 2 Credits. Trophy (Logistics 1⚡→2cr) is a top-tier economy engine, double-dips with Broker; watch. |
| Fence the Goods | near | 2 | 3 | 0 | 0.67 | 25 (5) | D | +3cr.  |
| Orbital Delivery | near | 2 | 3 | 0 | 0.67 | 24 (10) | D | gear: +1 Credit/turn.  |
| Smuggler Rendezvous | mid | 4 | 6 | 0 | 0.67 | 15 (5) | D | trophy: +1 Credit. 2+ Trophy: +1⚡. Trophy-count synergy (2+ trophies: +1⚡) is a nice diversity hook. |
| Orbital Tax Evasion | mid | 3 | 5 | 0 | 0.60 | 18 (7) | D | +3cr.  |
| Contraband Cleanup | mid | 3 | 5 | 0 | 0.60 | 15 (10) | D | trophy: Trash: +1⚡.  |

## Action cards (static rate + reasoning usage)

Rate = (play value + ~2.5 turns of install income + 2×purchase-fame + special bonus) / cost —
a transparent on-paper heuristic; the Buys/Plays columns are winner(loser) counts across the
reasoning games and carry more signal where they exist. Grades are per-tier quantiles of Rate,
overridden by campaign evidence where noted.

### Tier 1

| Card | Cost | ★ | Play | Install/turn | Rate | Buys W(L) | Plays W(L) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Discount Countermeasures | 2 |  | 1.8 | * | 1.40 | 21(25) | 31(30) | S | NERF VERIFIED (Swiss R1): block taxes a hand card, stacks (2 installs = 2 blocks/turn), overloadable by burst — Pirate went 0-26 pre-nerf to 27-12 win post-nerf. Healthy now. NOTE: human playtests rarely buy it (arena brains bought it constantly) — likely reflects aggro-heavy arena metas. |
| Cargo Relay | 3 |  | 2.0 | 1.0 | 1.17 | 10(17) | 5(16) | A |  |
| Engine Boosters | 3 |  | 2.0 | 0.9 | 1.08 | 16(14) | 11(9) | B | Free move/turn makes 2-mission turns routine; strongest T1 install in practice. |
| Weapons Core | 3 |  | 2.0 | * | 1.00 | 12(12) | 14(9) | D | THE Pirate enabler: 1⚡ gives = 2 fame per ⚡, and bursts of 4-6 gives overload stacked blockers (Swiss g6: +8 and +4 burst turns). Fine for everyone else — the watch item is the Pirate+Core pairing, not the card. |
| Computational Node | 3 |  | 2.0 | 0.8 | 1.00 | 11(12) | 10(14) | D |  |

### Tier 2

| Card | Cost | ★ | Play | Install/turn | Rate | Buys W(L) | Plays W(L) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Overload Conduit | 5 | 1 | 3.0* | 2.0 | 1.90 | 2(2) | 1(1) | S |  |
| Afterburner Surge | 5 | 1 | 3.0 | 2.0 | 1.80 | 3(4) | 2(1) | S |  |
| Targeting Array | 4 |  | 3.0* | 1.0 | 1.38 | 2(2) | 0(1) | S |  |
| Tactical Vectoring | 3 |  | 2.8 | 0.9 | 1.35 | 3(2) | 4(0) | S |  |
| Cargo Jettison | 5 | 1 | 2.0* | 1.0 | 1.30 | 2(3) | 3(1) | A |  |
| Feedback Surge | 5 | 1 | 3.0 | 1.0 | 1.20 | 4(4) | 4(3) | A |  |
| Tractor Beam | 3 |  | 1.0* | 0.9 | 1.08 | — | — | A |  |
| Fuel Injector | 3 |  | 2.0 | * | 1.00 | 2(1) | 2(0) | A |  |
| Scrap Furnace | 5 | 1 | 2.0* | * | 1.00 | 2(3) | 3(2) | A | Trash-cost power; pre-fix it paid without a trash (fixed). Chains with trash trophies. |
| Bulk Contracts | 3 |  | 2.0 | * | 1.00 | 1(3) | 0(1) | A |  |
| Overclocked Processor | 3 |  | 2.0 | * | 1.00 | 3(1) | 2(0) | A |  |
| Pursuit Drive | 3 |  | 1.9 | * | 0.97 | 0(2) | 0(1) | B |  |
| Efficient Routing | 5 | 1 | 1.8* | * | 0.96 | 0(3) | 0(5) | B |  |
| Refit Contract | 5 | 1 | 1.8* | * | 0.96 | 1(8) | 1(5) | B |  |
| Auto-Dock | 3 |  | 1.8 | * | 0.93 | 1(0) | 0(2) | B |  |
| Express Lane | 3 |  | 1.8 | * | 0.93 | 0(1) | — | B |  |
| Remote Ops | 3 |  | 1.8 | * | 0.93 | 3(3) | 3(0) | B | Adjacent completion deletes travel tempo and wins races without committing position. Swiss R1: two more flags — Ranger kept its off-station bonus WHILE completing remotely (+9 turn), Technologist double-completed standing still. Consistently winner-skewed. Top nerf candidate (adjacent-only is already the limit; consider +1⚡ surcharge or once/turn). |
| Nav Prediction | 4 |  | 2.7 | 0.8 | 0.93 | 2(1) | 3(2) | B |  |
| Cyber Reflex | 3 |  | 1.6 | 0.8 | 0.87 | 3(2) | 0(5) | B |  |
| Ramming Speed | 4 |  | 0.9* | 0.9 | 0.79 | 0(1) | — | B |  |
| Repo Order | 4 |  | 0.9* | 0.9 | 0.79 | 0(2) | 0(1) | B |  |
| Overdrive Governor | 4 |  | 2.0 | * | 0.75 | 2(2) | 2(3) | C | The 8-cap matters for snowball decks; mostly bought as a play card in practice. |
| Pulse Grenade | 4 |  | 2.0* | * | 0.75 | — | — | C |  |
| Intimidation | 4 |  | 2.0* | * | 0.75 | 2(4) | 3(4) | C | Combos with Engineer auto-W income (W→credits conversion ran a 15-credit spike turn). Healthy but watch. |
| Data Breach | 4 |  | 1.0* | 0.8 | 0.75 | 1(0) | 1(0) | C |  |
| Interceptor Mode | 4 |  | 0.9* | 1.0* | 0.72 | 1(2) | 0(2) | C |  |
| Market Insider | 4 |  | 1.8 | * | 0.70 | 1(3) | 0(2) | C | Remote buying removes the mission-vs-station tradeoff for economy decks. Swiss R3: enabled the Broker's buy-anything-play-it-now ceiling (with Refit Contract + Temporal Jump). Joins Remote Ops as a confirmed watch/nerf candidate. |
| Leech Coupling | 4 |  | 1.8 | * | 0.70 | 0(2) | 0(2) | C |  |
| Repulsor Blast | 3 |  | 1.0* | * | 0.67 | — | — | C |  |
| Siphon Array | 4 |  | * | 1.0 | 0.63 | 1(1) | — | C |  |
| Scrap Shot | 3 |  | 0.8* | * | 0.60 | 0(1) | 0(1) | D |  |
| Synced Loop | 5 | 1 | * | * | 0.60 | 0(6) | — | D |  |
| Remote Uplink | 3 |  | 0.8* | * | 0.60 | 3(2) | 3(4) | D |  |
| Signal Jam | 3 |  | 0.8* | * | 0.60 | — | — | D |  |
| Survey Probes | 3 |  | 0.8 | * | 0.60 | 0(2) | 0(2) | D |  |
| Salvage Rig | 4 |  | 1.0* | * | 0.50 | 0(2) | — | D |  |
| Mag-Leash | 3 |  | * | * | 0.33 | 0(1) | 0(1) | D | Pirate synergy: 0-power give (+2 fame) with displacement. |

### Tier 3

| Card | Cost | ★ | Play | Install/turn | Rate | Buys W(L) | Plays W(L) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Scorch Protocol | 5 | 1 | 4.0* | 2.0 | 2.00 | 4(4) | 4(2) | S |  |
| Trade Nexus | 7 | 2 | 3.6 | 1.8* | 1.59 | 5(4) | 2(1) | S |  |
| Quantum Core | 6 | 1 | 4.6 | 1.8 | 1.52 | 7(1) | 4(0) | A | Draw rider re-drew Temporal Jump for the game-2 comeback; strong but fair. |
| Gravity Sling | 6 | 1 | 3.8 | 1.9 | 1.43 | 2(0) | 1(0) | A |  |
| Salvage Network | 7 | 2 | 2.7* | 0.9* | 1.14 | 4(5) | 2(1) | B | Core of the Tycoon 15-credit spike turn. |
| Phase Skip Drive | 6 | 1 | 2.7* | n/a | 0.95 | 1(2) | — | B |  |
| Detonator Relay | 7 | 2 | * | * | 0.71 | 1(1) | — | C |  |
| Echo Engine | 7 | 2 | * | * | 0.71 | 2(4) | — | C |  |
| Contract Breach | 6 | 1 | 1.0* | 0.9 | 0.71 | 1(0) | — | C |  |
| Temporal Jump | 8 | 2 | * | n/a | 0.63 | 4(0) | 3(0) | D | Decided two straight games pre-nerf; POST-NERF (3-card hand) it decided a FOURTH (Swiss R3 g6: bought remotely via Market Insider, to hand via Refit Contract, played same turn — double-turn cross from 19→24). Still the strongest card in the pool; next levers: cost 9-10, or "cannot be played the turn it is bought". |
| Chain Reaction | 6 | 1 | * | * | 0.50 | 1(1) | 0(2) | D | Multi-give + ⚡ rider; any-location targeting per card text — confirm range is intended. |

`*` = has special text beyond raw rates (see card). Starter cards: Supply Check ×6, Cheap Battery ×3, Basic Engines ×1 — Starter — 6 of the 10 opening cards. Repeatedly produced dead power-less hands (credits reset, so unspent Supply Checks do nothing); standing feedback is to cut the count.

## Hazards

| Hazard | Copies | Held effect | Clear cost | Given (campaign) | Notes |
|---|---|---|---|---|---|
| Scrambled Controls | 3 | System abilities cost +1⚡ | Discard 2 cards | 12 | Ability surcharge also taxes paid moves; part of the stack-lock package. |
| Thruster Jam | 3 | Can't move more than 1 space | Spend all Engines ⚡ (min 2) | 17 | Move cap pins victims (combos with Nav Chip into a soft-lock); clear cost is free when Engines are dead late. |
| Corrupted Nav Chip | 3 | Can't complete missions | 2⚡ from Computers | 12 | Blocks completions while in hand — the single best anti-rush tool; stall-decisive twice. |
| Warrant Issued | 3 | Missions cost +2 Credits | 2 Credits + 1⚡ Logistics | 12 | Mission credit tax; brutal on credit-poor seats. |
| Static Overload | 3 | Lose 1⚡ from a system | 2⚡ from Computers | 13 |  |
| Rogue AI Fragment | 1 | Can't install cards | 1⚡ Computers + 1 Credit | 4 |  |
| Smuggled Parasite | 1 | Reveal when drawn | Discard 1 + 1⚡ Logistics | 6 |  |
| Failsafe Lockdown | 1 | Max 2 cards this turn | 1⚡ from 2 different systems | 6 |  |
| Overloaded Circuits | 1 | Max +2⚡ from cards this turn | 1⚡ from 2 different systems | 4 |  |
| Corrosive Spores | 1 | Can't install cards | 2⚡ Logistics | 5 | Install lock; crippling in multiples. |

Campaign totals: 91 hazards given, 51 blocked.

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
- `swiss3-g1-ranger-wanderer`: P2_Wanderer 25, P1_Ranger 24
- `swiss3-g2-engineer-pirate`: P2_Pirate 26, P1_Engineer 9
- `swiss3-g3-strategist-technologist`: P2_Technologist 32, P1_Strategist 26
- `swiss3-g4-scrapper-veteran`: P2_Veteran 29, P1_Scrapper 27
- `swiss3-g5-daredevil-navigator`: P1_Daredevil 32, P2_Navigator 21
- `swiss3-g6-broker-tycoon`: P1_Broker 31, P2_Tycoon 27
