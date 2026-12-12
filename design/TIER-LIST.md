# Rust Bucket Rising — Tier List (generated 2026-12-12)

Sources: static math over the data files, plus 37 archived reasoning playtest
games (Claude seat-brains, Nov 2026 campaign) mined for buys/plays/completions, plus
curated findings from those games. Regenerate with `npx tsx sim/tierlist.ts` after any
balance change. Small-sample caveat: reasoning counts are directional, not statistics.

## Captains (reasoning games only — AI winrates are invalid for captains)

| Captain | Record (W-G) | Avg placement | Notes |
|---|---|---|---|
| Wanderer | 5-6 | 1.17 | SWISS CHAMPION, 4-0 (25-17, 25-19, 25-24, 26-4). Reveal bonuses + deep rush = fastest 2p wins; the title fight (R4 vs Pirate) proved the engine beats aggro too — turn-1 Countermeasures install, never co-locate, 6 missions in 5 turns. RULED (Dec 2026): NO nerf — slightly broken is acceptable (modeled on a real playtester); the counter is revealing missions first. Do not re-propose the +1⚡ trim. |
| Broker | 3-6 | 1.50 | Double-activate + Merchant Escort trophy = 4cr/turn engine. Swiss R3: ceiling found — trophy engine + Refit Contract (buy-to-hand) + Market Insider (buy-anywhere) + Temporal Jump = buy-anything-play-it-now, 31-27 over Tycoon with 7/5/9-fame closing turns. The kit is real but rides on three specific cards. |
| Engineer | 4-8 | 1.50 | Install engine compounds hard; auto-W income now steerable via prompts. Won the 4p blowout (33). Swiss R4: +7/+7/+7 turns off install income ("borderline degenerate" per its own brain), then won the campaign's first TIEBREAK game 26-26 — by holding the hazard it was given (most-hazards-held is the first tiebreak). |
| Pirate | 3-6 | 1.50 | BY DESIGN unhinged (user ruling). Swiss 3-1 (27-12, 28-4, 26-9, then 4-26). The counter finally exists and it's "be strictly faster": the Wanderer held it to 4 fame (R4 title fight) via turn-1 Countermeasures + never co-locating — the Pirate needs hazards IN HAND for ranged 3⚡ gives and got none. vs slower captains the oppression stands: banked Cores = 1⚡ gives, 9-give turns = +14, hazard burial. 2p identity is binary; per-turn give-fame cap remains the lever if that binariness warps casual play. RULED (Dec 2026): unchanged. A Dec 2026 human-vs-AI playtest also flagged that the Pirate's unlimited Weapons was dead in the UI (fixed, commit c540007) and that 2p vs a passive AI target is miserable for both sides. |
| Veteran | 4-7 | 1.57 | Swiss 3-1 (2nd place). Give-refund aggro works as a hybrid; dormant vs blockers (blocked gives refund NOTHING — ruled in play). R4 showed the P1 version of its pattern: refuse the bare cross, then Arms Deal → give → Raider Ambush for +9 and cross at 32 — margin-crossing neutralized the Ranger's reply (+5 only). The captain is mid; the player pattern (deep chains + cross timing) is what wins. |
| Navigator | 3-7 | 1.57 | Free move = reveal/snipe/deny tempo. First Swiss win in R4 (22-13 over Tycoon): free-move near/mid chaining at ~5 fame/turn with buy-trophy power income. Its losses are all the same shape — stranded power with no converter — which the Technologist mirror makes obvious. |
| Technologist | 5-7 | 1.57 | Swiss 3-1 (3rd). Dual reallocation makes every mixed requirement reachable — R3: 3 counted miss→completion conversions including a game-winner; R4: converted stranded Computers into Raider Ambush and won 25-20 with a last-seat instant cross. Quietly the most consistent captain in the pool; the effect is invisible until you track it. |
| Strategist | 2-5 | 1.60 | Won without using its kit — draw-filter rarely mattered; needs a look. Swiss R4: produced the exact historical +9 reply turn and still lost 26-26 on tiebreak — its kept Forbidden Artifact -2 was the whole margin. The textbook victim of both the laundering question and the hazards-held tiebreak. |
| Daredevil | 2-6 | 1.83 | Swiss R1 (vs Pirate): the kit is REAL under fire — clears ran net-profitable; loses to hazard BLOAT. R2-R3: TWO WINS (27-26, 32-21) with ZERO career kit triggers — pure install-velocity + snipes + margin-managed crossing. The kit question is settled: vs passive tables the captain is blank; every seat-brain across 3 games converged on a self-activating hook (pull/clear hazards from deck or discard profitably). |
| Ranger | 3-6 | 1.83 | Off-station income won in 2p; collapsed at 4p (linear income, stripped board). |
| Tycoon | 2-9 | 1.89 | WOODEN SPOON: 0-4 Swiss, 2-9 campaign. Bank-3 alone is too slow; the structural problem surfaced in R4 — T2 stacks top out at 4cr, so the 5+/7+ purchase-fame thresholds need T3/L5 access that tempo captains deny. The bank bridges nothing. BUFF SHIPPED (Dec 2026): +1 credit at turn start, bank unchanged at 3 — no arena games on the new kit yet. |
| Scrapper | 1-7 | 2.00 | Verdict AMENDED in R4: with an outlet actually on the board (Cargo Jettison finally appeared) the trash engine minted ~5cr/turn off 2⚡ — the kit is availability-gated, not weak. But R2-R3's two zero-outlet games stand: no other captain's kit can roll a blank at setup. Fix candidates unchanged: innate cheaper trash (2⚡), or a starting outlet card in place of one Supply Check. |
| Mechanic | 0-0 | — | NEW (Dec 2026, experimental): starts with a Cargo Relay installed, paid for by a sum-4 array. No arena games yet. |
| Quartermaster | 0-0 | — | NEW (Dec 2026, experimental): keep up to 2 cards at cleanup, draw up to 5 (selection, not card advantage). No arena games yet. |

## Missions (static fame-per-net-⚡ + reasoning completions)

Net ⚡ = printed requirement minus unconditional ⚡ refunds. Gear/trophy ongoing value is
NOT in the number — see notes. Sorted by fame per net ⚡ (the rush metric); Grade S = most
undercosted for raw fame. Completion counts are confounded by visibility: near-zone (L1)
missions are revealed from turn 1, so high counts there measure access, not strength.

| Mission | Zone | Fame | Req ⚡ | Refund ⚡ | Fame/net⚡ | Done (by winner) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|
| Refuel Station | near | 2 | 3 | 2 | 2.00 | 24 (16) | S |  |
| Raider Ambush | mid | 4 | 5 | 3 | 2.00 | 23 (12) | S | Refund bolt ≈ net 2⚡ for 4 fame — same refund-pricing question. |
| Arms Deal | deep | 5 | 8 | 5 | 1.67 | 6 (5) | S |  |
| Hazard Bounty | mid | 3 | 5 | 3 | 1.50 | 22 (17) | A | Power-refund bolt makes it ~net 2⚡ for 3 fame — flagged underpriced by two brains. |
| Broker Uprising | mid | 4 | 5 | 2 | 1.33 | 22 (13) | A | +2cr.  |
| Council Tribunal | deep | 5 | 8 | 4 | 1.25 | 3 (3) | A | +2cr.  |
| Asteroid Siege | deep | 6 | 7 | 2 | 1.20 | 5 (5) | A | gear: +2⚡. Receive a hazard: +1⚡.  |
| Signal Boost | near | 2 | 3 | 1 | 1.00 | 28 (16) | B | gear: +1⚡.  |
| Perimeter Patrol | near | 2 | 3 | 1 | 1.00 | 33 (13) | B | +1cr.  |
| Forbidden Artifact | mid | 3 | 5 | 2 | 1.00 | 20 (12) | B | gear: +2⚡. Game end: -2 Fame if still installed. RULED (Dec 2026): overwrite "laundering" is INTENTIONAL — the gear is great as long as you dump it before game end. Campaign record for context: the -2-if-installed penalty is dodgeable by overwriting the gear slot. Swiss R2: in all six games. R4: in four of six — laundered by both margin-crossers, kept by both closers (who shrugged it off) and by the Strategist, where the -2 LOST a 26-26 tiebreak game outright. Half the field treats the penalty as fake, half pays it at the worst moment. |
| Deep Void Courier | mid | 4 | 5 | 1 | 1.00 | 22 (11) | B | gear: +1⚡ and +1 Credit.  |
| Silent Exchange | deep | 5 | 8 | 3 | 1.00 | 4 (3) | B | +3cr.  |
| Relic Excavation | deep | 5 | 7 | 2 | 1.00 | 7 (3) | B | gear: +2⚡. 5th mission: +1 Fame. 5th-mission bonus rewards mission-rush archetypes; fine. |
| Warlord's Convoy | deep | 6 | 7 | 1 | 1.00 | 4 (2) | B | trophy: +1⚡. Give hazard: +1 credit.  |
| Forgotten Vault | deep | 5 | 8 | 3 | 1.00 | 7 (6) | B |  |
| Quantum Proxy Hack | deep | 5 | 8 | 2 | 0.83 | 3 (2) | B | gear: +2⚡.  |
| Adaptive Drone | mid | 4 | 5 | 0 | 0.80 | 20 (12) | B | gear: Turn start: +1⚡ to lowest system.  |
| Encrypted Relay | mid | 3 | 5 | 1 | 0.75 | 17 (7) | B | gear: +1⚡. Mission: +1 credit. onMission credit gear is a repeating income source on every later completion. |
| Fleet Arbitration | deep | 5 | 8 | 1 | 0.71 | 7 (6) | C | trophy: +1⚡. Move onto a station: +2 Credits. Trophy triggers on same-turn station hop-off/hop-back (+2cr repeatable) — wording fix suggested ("a station you weren't at this turn"). |
| Hazard Dump Zone | deep | 5 | 7 | 0 | 0.71 | 7 (4) | C |  |
| Cargo Recovery | near | 2 | 3 | 0 | 0.67 | 33 (14) | D | +2cr.  |
| Trade Route Mapping | near | 2 | 3 | 0 | 0.67 | 31 (19) | D | trophy: Buy a card: +1⚡. Buy-trigger +1⚡ trophy scales with buy COUNT, mildly rewards junk-spam buying. |
| System Check | near | 2 | 3 | 0 | 0.67 | 32 (12) | D | gear: Once/turn: reallocate 1⚡. Reallocate gear was a "mission skeleton key" in multiple games; strong utility for 2 fame. |
| Black Box Retrieval | near | 2 | 3 | 0 | 0.67 | 30 (11) | D |  |
| Merchant Escort | near | 2 | 3 | 0 | 0.67 | 32 (7) | D | trophy: Logistics 1⚡ ability yields 2 Credits. Trophy (Logistics 1⚡→2cr) is a top-tier economy engine, double-dips with Broker; watch. |
| Fence the Goods | near | 2 | 3 | 0 | 0.67 | 30 (9) | D | +3cr.  |
| Orbital Delivery | near | 2 | 3 | 0 | 0.67 | 30 (13) | D | gear: +1 Credit/turn.  |
| Smuggler Rendezvous | mid | 4 | 6 | 0 | 0.67 | 20 (9) | D | trophy: +1 Credit. 2+ Trophy: +1⚡. Trophy-count synergy (2+ trophies: +1⚡) is a nice diversity hook. |
| Orbital Tax Evasion | mid | 3 | 5 | 0 | 0.60 | 22 (8) | D | +3cr.  |
| Contraband Cleanup | mid | 3 | 5 | 0 | 0.60 | 18 (12) | D | trophy: Trash: +1⚡.  |

## Action cards (static rate + reasoning usage)

Rate = (play value + ~2.5 turns of install income + 2×purchase-fame + special bonus) / cost —
a transparent on-paper heuristic; the Buys/Plays columns are winner(loser) counts across the
reasoning games and carry more signal where they exist. Grades are per-tier quantiles of Rate,
overridden by campaign evidence where noted.

### Tier 1

| Card | Cost | ★ | Play | Install/turn | Rate | Buys W(L) | Plays W(L) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Discount Countermeasures | 2 |  | 1.8 | * | 1.40 | 22(27) | 36(34) | S | NERF VERIFIED (Swiss R1): block taxes a hand card, stacks (2 installs = 2 blocks/turn), overloadable by burst — Pirate went 0-26 pre-nerf to 27-12 win post-nerf. Healthy now. NOTE: human playtests rarely buy it (arena brains bought it constantly) — likely reflects aggro-heavy arena metas. |
| Cargo Relay | 3 |  | 2.0 | 1.0 | 1.17 | 10(23) | 5(19) | A |  |
| Engine Boosters | 3 |  | 2.0 | 0.9 | 1.08 | 19(16) | 13(9) | B | Free move/turn makes 2-mission turns routine; strongest T1 install in practice. |
| Weapons Core | 3 |  | 2.0 | * | 1.00 | 12(15) | 14(9) | D | THE Pirate enabler: 1⚡ gives = 2 fame per ⚡, and bursts of 4-6 gives overload stacked blockers (Swiss g6: +8 and +4 burst turns). Fine for everyone else — the watch item is the Pirate+Core pairing, not the card. |
| Computational Node | 3 |  | 2.0 | 0.8 | 1.00 | 11(12) | 14(14) | D |  |

### Tier 2

| Card | Cost | ★ | Play | Install/turn | Rate | Buys W(L) | Plays W(L) | Grade | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Overload Conduit | 5 | 1 | 3.0* | 2.0 | 1.90 | 2(3) | 1(1) | S |  |
| Afterburner Surge | 5 | 1 | 3.0 | 2.0 | 1.80 | 3(4) | 2(1) | S |  |
| Targeting Array | 4 |  | 3.0* | 1.0 | 1.38 | 3(2) | 2(1) | S |  |
| Tactical Vectoring | 3 |  | 2.8 | 0.9 | 1.35 | 3(3) | 4(0) | S |  |
| Cargo Jettison | 5 | 1 | 2.0* | 1.0 | 1.30 | 2(5) | 3(2) | A |  |
| Feedback Surge | 5 | 1 | 3.0 | 1.0 | 1.20 | 4(4) | 4(3) | A |  |
| Tractor Beam | 3 |  | 1.0* | 0.9 | 1.08 | — | — | A |  |
| Fuel Injector | 3 |  | 2.0 | * | 1.00 | 2(1) | 2(0) | A |  |
| Scrap Furnace | 5 | 1 | 2.0* | * | 1.00 | 2(4) | 3(2) | A | Trash-cost power; pre-fix it paid without a trash (fixed). Chains with trash trophies. |
| Bulk Contracts | 3 |  | 2.0 | * | 1.00 | 1(5) | 1(1) | A |  |
| Overclocked Processor | 3 |  | 2.0 | * | 1.00 | 3(1) | 2(0) | A |  |
| Stasis Locker | 5 | 1 | 2.0 | * | 1.00 | — | — | A | NEW (Dec 2026): T2 logistics 5cr / install 2, keep 1 card at cleanup; stacks with the Quartermaster. No arena games yet. |
| Pursuit Drive | 3 |  | 1.9 | * | 0.97 | 0(2) | 0(1) | B |  |
| Efficient Routing | 5 | 1 | 1.8* | * | 0.96 | 0(3) | 0(5) | B |  |
| Refit Contract | 5 | 1 | 1.8* | * | 0.96 | 1(9) | 1(5) | B |  |
| Auto-Dock | 3 |  | 1.8 | * | 0.93 | 1(1) | 0(2) | B |  |
| Express Lane | 3 |  | 1.8 | * | 0.93 | 0(2) | — | B |  |
| Remote Ops | 3 |  | 1.8 | * | 0.93 | 3(4) | 3(0) | B | Adjacent completion deletes travel tempo and wins races without committing position. Swiss R1: two more flags — Ranger kept its off-station bonus WHILE completing remotely (+9 turn), Technologist double-completed standing still. Consistently winner-skewed. Top nerf candidate (adjacent-only is already the limit; consider +1⚡ surcharge or once/turn). |
| Nav Prediction | 4 |  | 2.7 | 0.8 | 0.93 | 2(1) | 3(2) | B |  |
| Cyber Reflex | 3 |  | 1.6 | 0.8 | 0.87 | 3(3) | 0(5) | B |  |
| Ramming Speed | 4 |  | 0.9* | 0.9 | 0.79 | 0(1) | — | B |  |
| Repo Order | 4 |  | 0.9* | 0.9 | 0.79 | 0(2) | 0(1) | B |  |
| Overdrive Governor | 4 |  | 2.0 | * | 0.75 | 2(2) | 2(3) | C | The 8-cap matters for snowball decks; mostly bought as a play card in practice. |
| Pulse Grenade | 4 |  | 2.0* | * | 0.75 | 0(1) | — | C |  |
| Intimidation | 4 |  | 2.0* | * | 0.75 | 2(4) | 3(4) | C | Combos with Engineer auto-W income (W→credits conversion ran a 15-credit spike turn). Healthy but watch. |
| Data Breach | 4 |  | 1.0* | 0.8 | 0.75 | 1(0) | 1(0) | C |  |
| Interceptor Mode | 4 |  | 0.9* | 1.0* | 0.72 | 1(2) | 0(2) | C |  |
| Market Insider | 4 |  | 1.8 | * | 0.70 | 1(4) | 0(3) | C | Remote buying removes the mission-vs-station tradeoff for economy decks. Swiss R3: enabled the Broker's buy-anything-play-it-now ceiling (with Refit Contract + Temporal Jump). Joins Remote Ops as a confirmed watch/nerf candidate. |
| Leech Coupling | 4 |  | 1.8 | * | 0.70 | 0(2) | 0(2) | C |  |
| Repulsor Blast | 3 |  | 1.0* | * | 0.67 | — | — | C |  |
| Siphon Array | 4 |  | * | 1.0 | 0.63 | 1(1) | — | C |  |
| Scrap Shot | 3 |  | 0.8* | * | 0.60 | 0(2) | 0(1) | D |  |
| Synced Loop | 5 | 1 | * | * | 0.60 | 0(7) | — | D |  |
| Remote Uplink | 3 |  | 0.8* | * | 0.60 | 3(4) | 3(7) | D |  |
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
| Gravity Sling | 6 | 1 | 3.8 | 1.9 | 1.43 | 3(0) | 2(0) | A |  |
| Salvage Network | 7 | 2 | 2.7* | 0.9* | 1.14 | 4(5) | 2(1) | B | Core of the Tycoon 15-credit spike turn. |
| Phase Skip Drive | 6 | 1 | 2.7* | n/a | 0.95 | 1(2) | — | B |  |
| Detonator Relay | 7 | 2 | * | * | 0.71 | 1(1) | — | C |  |
| Echo Engine | 7 | 2 | * | * | 0.71 | 2(4) | — | C |  |
| Contract Breach | 6 | 1 | 1.0* | 0.9 | 0.71 | 1(0) | — | C |  |
| Temporal Jump | 8 | 2 | * | n/a | 0.63 | 4(0) | 3(0) | D | Decided two straight games pre-nerf; POST-NERF (3-card hand) it decided a FOURTH (Swiss R3 g6: bought remotely via Market Insider, to hand via Refit Contract, played same turn — double-turn cross from 19→24). Still the strongest card in the pool. RULED (Dec 2026): NO second nerf — strong on purpose, buy-to-hand combo included; it rewards early deep scouting and still costs 8. |
| Chain Reaction | 6 | 1 | * | * | 0.50 | 1(1) | 0(2) | D | Multi-give + ⚡ rider; any-location targeting per card text — confirm range is intended. |

`*` = has special text beyond raw rates (see card). Starter cards: Supply Check ×6, Cheap Battery ×3, Basic Engines ×1 — Starter — 6 of the 10 opening cards. Repeatedly produced dead power-less hands (credits reset, so unspent Supply Checks do nothing); standing feedback is to cut the count — both Dec 2026 fresh-eyes playtests repeated it independently. No decision yet.

## Hazards

| Hazard | Copies | Held effect | Clear cost | Given (campaign) | Notes |
|---|---|---|---|---|---|
| Scrambled Controls | 3 | System abilities cost +1⚡ | Discard 2 cards | 14 | Ability surcharge also taxes paid moves; part of the stack-lock package. |
| Thruster Jam | 3 | Can't move more than 1 space | Spend all Engines ⚡ (min 2) | 18 | Move cap pins victims (combos with Nav Chip into a soft-lock); clear cost is free when Engines are dead late. |
| Corrupted Nav Chip | 3 | Can't complete missions | 2⚡ from Computers | 13 | Blocks completions while in hand — the single best anti-rush tool; stall-decisive twice. |
| Warrant Issued | 3 | Missions cost +2 Credits | 2 Credits + 1⚡ Logistics | 12 | Mission credit tax; brutal on credit-poor seats. |
| Static Overload | 3 | Lose 1⚡ from a system | 2⚡ from Computers | 14 |  |
| Rogue AI Fragment | 1 | Can't install cards | 1⚡ Computers + 1 Credit | 5 |  |
| Smuggled Parasite | 1 | Reveal when drawn | Discard 1 + 1⚡ Logistics | 6 |  |
| Failsafe Lockdown | 1 | Max 2 cards this turn | 1⚡ from 2 different systems | 7 |  |
| Overloaded Circuits | 1 | Max +2⚡ from cards this turn | 1⚡ from 2 different systems | 4 |  |
| Corrosive Spores | 1 | Can't install cards | 2⚡ Logistics | 5 | Install lock; crippling in multiples. |

Campaign totals: 98 hazards given, 52 blocked.

## Strategies (reasoning campaign verdicts)

- **Mission rush** — Best record (2 wins + the 4p blowout). Chained completions + treadmill replacements outpace everything when power income keeps up; stalls without power cards (turn-5 droughts).
- **Install engine** — Compounding per-turn income; the 33-fame 4p game. Needs early credit tempo; power caps are the soft limit.
- **Deep rush / explorer** — Banked power → adjacent deep missions produced the campaign's burst turns (+11 twice). Reveals are a public good at 3p+.
- **Economy / purchase-fame** — Geographically gated: dead without 5+cr cards in reach. Spike turns (trophies + Intimidation + banking) are the working version; banking alone is not.
- **Hazard aggro** — Taxes leaders effectively at 3p (dead-heat finish); blocked hard by Countermeasures pre-nerf; chase costs cripple it vs mobile targets.
- **Hazard-tolerant (clear-payoff)** — Structurally dormant — opponents simply don't feed it. Deterrence value only.

## Pacing & seats (reasoning games)

Reply-turn overturn = the player who crossed 25 first did NOT win (someone later in the
round out-scored them on the reply). Seat reads here are confounded by board luck in
unseeded games — for clean seat evidence use `arena init --seed N` mirrored pairs
(same board, seats swapped) and compare the pair.

| Players | Games | Avg turns | Avg winning fame | Avg margin | Wins by seat | Reply-turn overturns |
|---|---|---|---|---|---|---|
| 2p | 33 | 8.0 | 26.7 | 7.8 | P1:15 P2:18 | 5/33 |
| 3p | 2 | 8.5 | 26.5 | 3.5 | P1:0 P2:0 P3:2 | 1/2 |
| 4p | 2 | 9.5 | 30.0 | 6.0 | P1:1 P2:0 P3:1 P4:0 | 1/2 |

Close games (margin ≤ 2): 8 of 37; reply turns overturned the
trigger player in 5/8 of those — the "closer seat" effect lives in close games.

## Games in this dataset

- `game1`: P2_Engineer 24, P1_Tycoon 23 — 9T, margin 1
- `game2`: P2_Tycoon 28, P1_Engineer 27 — 9T, margin 1, reply overturn
- `game3`: P2_Navigator 25, P1_Scrapper 18 — 8T, margin 7
- `p1g1-broker-engineer`: P1_Broker 28, P2_Engineer 23 — 9T, margin 5
- `p1g2-wanderer-navigator`: P1_Wanderer 25, P2_Navigator 15 — 6T, margin 10
- `p1g3-veteran-daredevil`: P1_Veteran 26, P2_Daredevil 21 — 9T, margin 5
- `p1g4-technologist-scrapper`: P1_Technologist 27, P2_Scrapper 16 — 7T, margin 11
- `p1g5-ranger-tycoon`: P1_Ranger 26, P2_Tycoon 16 — 7T, margin 10
- `p1g6-strategist-pirate`: P1_Strategist 26, P2_Pirate 0 — 9T, margin 26
- `p2g1-3p-tycoon-veteran-technologist`: P3_Technologist 25, P2_Veteran 20, P1_Tycoon 14 — 9T, margin 5
- `p2g2-3p-scrapper-wanderer-navigator`: P3_Navigator 28, P2_Wanderer 26, P1_Scrapper 19 — 8T, margin 2, reply overturn
- `p2g3-4p-engineer-broker-daredevil-ranger`: P1_Engineer 33, P2_Broker 22, P3_Daredevil 21, P4_Ranger 10 — 9T, margin 11
- `p2g4-4p-pirate-veteran-tycoon-technologist`: P3_Tycoon 27, P1_Pirate 26, P2_Veteran 13, P4_Technologist 6 — 10T, margin 1, reply overturn
- `swiss1-g1-navigator-strategist`: P2_Strategist 28, P1_Navigator 25 — 9T, margin 3, reply overturn
- `swiss1-g2-wanderer-technologist`: P1_Wanderer 25, P2_Technologist 17 — 6T, margin 8
- `swiss1-g3-ranger-broker`: P1_Ranger 27, P2_Broker 23 — 7T, margin 4
- `swiss1-g4-veteran-engineer`: P2_Engineer 25, P1_Veteran 21 — 10T, margin 4
- `swiss1-g5-scrapper-tycoon`: P1_Scrapper 27, P2_Tycoon 18 — 8T, margin 9
- `swiss1-g6-daredevil-pirate`: P2_Pirate 27, P1_Daredevil 12 — 11T, margin 15
- `swiss2-g1-strategist-wanderer`: P2_Wanderer 25, P1_Strategist 19 — 7T, margin 6
- `swiss2-g2-engineer-ranger`: P2_Ranger 25, P1_Engineer 21 — 6T, margin 4
- `swiss2-g3-pirate-scrapper`: P1_Pirate 28, P2_Scrapper 4 — 11T, margin 24
- `swiss2-g4-technologist-navigator`: P1_Technologist 28, P2_Navigator 23 — 7T, margin 5
- `swiss2-g5-broker-veteran`: P2_Veteran 26, P1_Broker 22 — 8T, margin 4
- `swiss2-g6-tycoon-daredevil`: P2_Daredevil 27, P1_Tycoon 26 — 8T, margin 1, reply overturn
- `swiss3-g1-ranger-wanderer`: P2_Wanderer 25, P1_Ranger 24 — 7T, margin 1
- `swiss3-g2-engineer-pirate`: P2_Pirate 26, P1_Engineer 9 — 9T, margin 17
- `swiss3-g3-strategist-technologist`: P2_Technologist 32, P1_Strategist 26 — 9T, margin 6, reply overturn
- `swiss3-g4-scrapper-veteran`: P2_Veteran 29, P1_Scrapper 27 — 9T, margin 2, reply overturn
- `swiss3-g5-daredevil-navigator`: P1_Daredevil 32, P2_Navigator 21 — 8T, margin 11
- `swiss3-g6-broker-tycoon`: P1_Broker 31, P2_Tycoon 27 — 9T, margin 4
- `swiss4-g1-pirate-wanderer`: P2_Wanderer 26, P1_Pirate 4 — 6T, margin 22
- `swiss4-g2-veteran-ranger`: P1_Veteran 32, P2_Ranger 19 — 8T, margin 13
- `swiss4-g3-daredevil-technologist`: P2_Technologist 25, P1_Daredevil 20 — 8T, margin 5
- `swiss4-g4-engineer-strategist`: P1_Engineer 26, P2_Strategist 26 — 7T, margin 0
- `swiss4-g5-scrapper-broker`: P2_Broker 23, P1_Scrapper 18 — 7T, margin 5
- `swiss4-g6-tycoon-navigator`: P2_Navigator 22, P1_Tycoon 13 — 7T, margin 9
