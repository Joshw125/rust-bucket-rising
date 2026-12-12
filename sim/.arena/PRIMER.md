# Rust Bucket Rising — Player Primer (for arena seat-brains, v4 ruleset)

You control ONE seat in a 2-player game. Play to WIN (first to **25 Fame**). We are also
stress-testing balance — flag anything degenerate/confusing/exploitable.

## Rules (v4)
- Deck-builder: you draw 5 cards each turn; played cards + leftover hand discard at cleanup;
  bought cards go to your discard (reshuffled into your deck when it empties).
- 4 systems: Weapons(W) Computers(C) Engines(E) Logistics(L), each 0–6 power.
- **POWER PERSISTS** across turns (accumulates, capped 6/system); only removed by SPENDING
  (missions, system abilities) or hazard drains. Installs re-add power each turn start; a
  captain's starting power is ONE-TIME (only a captain whose printed ability is recurring gives
  per-turn income). Power is durable & scarce — **"fame per power spent" is the key metric.**
- **CREDITS RESET** each turn (unspent = lost). Spend them the same turn.
- Stations (markets) at locations 1/3/5 sell Tier 1/2/3 cards. Missions at every location;
  L2–6 hidden until someone visits. Near(L1-2)=2 fame, mid(L3-4)=3-4, deep(L5-6)=5-6. **Near
  space totals only 20 fame, so you must push outward to reach 25.** Mission = be there, pay
  the required power (permanently) → gain fame + reward. One completion per location per turn;
  completed missions are replaced at end of turn — the replacement is FACE-DOWN unless someone
  is standing at that location when it lands (so a Wanderer can re-trigger on it later).
- **Markets**: once per TURN (total, not per station) while AT a station you may `reveal` one
  face-down stack — it then stays open PERMANENTLY for both players. You may buy ANY card from
  any open stack at your station (Tier 1 stacks start open).
- **Purchase fame**: buying a card costing 5–6 credits gives +1 Fame on the spot; 7+ gives +2.
- Moving 1 space costs 1 Engine power (or a free move from a card/install/captain).
- System abilities (spend power, each once/turn): Weapons → 2⚡ give a hazard (from the hazard
  deck) to a player at your location / 3⚡ give a hazard FROM YOUR HAND to ANY player;
  Computers → 1⚡ draw 1 / 3⚡ draw 3 keep 1; Engines → 1⚡ move 1; Logistics → 1⚡ gain
  1 credit / 3⚡ trash a card (from hand, played, or discard — the menu is canon).
- Hazards you are given land in your DISCARD; they are revealed (become active in hand) when
  drawn. Clear one on your turn by paying its printed cost. **Game end: −1 fame per hazard
  anywhere in your cards.** A hazard in your discard cannot be cleared — only from hand.
- Installable cards: pay the install cost to slot into ANY of your 4 system slots — a card's
  printed system color does NOT restrict where it installs (one card per slot; a new install
  overwrites the old → old goes to discard). Fires its install effect every turn start **and
  immediately when installed** (benefits start the turn you get them). Installing is the main
  way to scale. Use `install:Title:system` / `buyinstall:Title:system` to pick the slot.
- Mission "gear" rewards also start working the turn you earn them, then fire each turn start.
  One gear slot per system; only another gear replaces it. Gear with an end-game penalty
  (Forbidden Artifact −2) only counts if still installed at game end — replacing it is legal play.
- Game end: reaching 25 fame finishes the round (players after you in turn order still go),
  then highest fame wins. Ties: most hazards held → most missions → most credits.
- Cleanup keeps: the Quartermaster keeps up to 2 hand cards at cleanup and a Stasis Locker
  install keeps 1 (they stack); kept cards count toward the 5-card draw-up.
- Discount Countermeasures: when a hazard is given to you while you hold it, YOU decide (as a
  pending prompt) whether to discard a hand card to block, or decline and take the hazard.
  A blocked give refunds the attacker nothing.

## How to play your turn (command line; cwd = project root)
1. See your POV + numbered legal menu (shows only the current player — that's you):
     npx tsx sim/arena.ts view
2. Execute steps (quote each). You may run several `do` commands per turn — the turn ends only
   when you issue `end`:
     npx tsx sim/arena.ts do "step1" "step2" ... "end"
   Intent grammar:
     play:CardTitle                  play a card. For "+X choose" power cards add an allocation
                                     summing to X, e.g.  play:Cheap Battery:c=1
                                     For reallocation cards add transfers: play:Remote Uplink:e>c=1,e>l=2
                                     (optional "may trash" play effects auto-trash a Supply Check or
                                     skip; use `act` on the pending for a precise pick)
     buy:CardTitle                   buy a card from any open stack at your station (→ your discard)
     buyinstall:CardTitle:system     buy AND install (needs credits for BOTH buy + install cost)
     install:CardTitle:system        install a card already in hand
     complete[:hint]                 complete the mission here (reward choice: complete:credits /
                                     complete:power; "choose system" reward: complete:weapons etc.)
     complete:<loc>                  complete at an ADJACENT location (only with Remote Ops installed)
     move:fwd | move:back            move 1 space (1 Engine ⚡ unless you have a free move)
     activate:system[:abilityIndex]  e.g. activate:logistics:0 (credit), activate:weapons:1 (3⚡ pass
                                     a hazard from your hand to any player)
     reveal:stackIndex               open a face-down stack at your station (once per turn, permanent)
     clear:HazardTitle               clear a hazard in hand (discard-cost hazards auto-pay with the
                                     first hand cards; use `view` + `act` on the pending to pick exactly)
     reallocate:<from>:<to>[:<amt>]  captain power reallocate (Technologist only)
     useinstall:<system>[:gear][:payload]  use an ACTIVATED install/gear ability in that slot, e.g.
                                     useinstall:weapons:gear:l>w=1 (System Check gear reallocate)
     end                             END your turn — REQUIRED as the final step
   Output prints ✓/✗ per step (✗ includes a reason, e.g. "need 5 credits, have 3") then your new state.
   If a pending decision interrupts, `view` shows it as a numbered menu — answer with
   `npx tsx sim/arena.ts act <index>`. Two pendings can land on you OUTSIDE your own turn and
   are always yours to answer: **blockHazard** (an opponent gave you a hazard while you hold
   Countermeasures — pick the card to pitch, or decline) and **keepCards** (Quartermaster /
   Stasis Locker at cleanup — pick cards to keep one at a time, then "done").

## Rules of engagement
- Play exactly ONE turn (your current turn); make `end` the final step.
- Run `view` first, think, then issue your steps; re-run `view` mid-turn whenever uncertain.
- Earn credits before buying; raise the right power before completing a mission.
- Use ONLY `view`/`do`/`act` to gather info (never read raw state files, engine code, or card
  data files — you know only what a player at the table would know).

## After your turn, report
SUMMARY: 2–4 sentences — what you did, your strategic intent, your read on the game.
OBSERVATIONS: bullets — anything off/degenerate/confusing/exploitable, or "none this turn".
