# RUST BUCKET RISING — Rulebook

*Live ruleset (v4, Dec 2026). This is what the app and the Google Sheet implement. The printed
GenCon 2026 kit differs in a few places — see the divergence tracker in `CLAUDE.md`. For the
one-page version, see `design/GENCON-RULES-REFERENCE.md`.*

---

## 1. The Pitch

Everyone starts with the same heap: a junker ship with four barely-working systems, a ten-card
deck of spare parts, and nowhere to go but out. Along a six-stop space lane you buy upgrades at
stations, bolt them onto your hull, bank power across turns, and spend it all at once on missions
that pay out in **Fame**. Your rivals are doing the same thing — and anyone with working Weapons
can hand you a hazard that gums up your deck.

**2-4 players.** The first player to reach **25 Fame** triggers the end of the game: finish the
current round, apply the end-game penalties, and the most Fame wins.

---

## 2. The Board

Six locations on a line, in three zones:

| Location | Zone | What's there |
|----------|------|--------------|
| 1 | Near | **Station 1** (Tier 1 market) + mission |
| 2 | Near | Mission |
| 3 | Mid | **Station 3** (Tier 2 market) + mission |
| 4 | Mid | Mission |
| 5 | Deep | **Station 5** (Tier 3 market) + mission |
| 6 | Deep | Mission |

Everyone starts at Location 1. The mission at Location 1 starts face-up; missions at 2-6 start
**face-down** and are revealed the moment any player arrives there.

---

## 3. Your Ship

Four systems — **Weapons**, **Computers**, **Engines**, **Logistics** — each holding **0 to 6
power** (⚡). Your captain sets the starting values.

### Power persists
**Power carries over between turns.** Playing a power card banks power in a system; it stays
there until you spend it on a system ability or a mission, or a hazard drains it. Your dials do
not reset at end of turn. (Max 6 per system; Overdrive Governor raises the cap to 8.)

### Credits do not
**Credits reset to zero at cleanup.** Spend them the turn you earn them. (The Tycoon is the
exception: it banks up to 3.)

### System abilities
Spend power from a system to use its ability. Each ability may be used **once per turn**
(Broker and Pirate break this rule).

| System | Ability | Ability |
|---|---|---|
| **Weapons** | **2⚡**: give a hazard (from the hazard deck) to a player at your location | **3⚡**: give a hazard **from your hand** to any player anywhere |
| **Computers** | 1⚡: draw 1 card | 3⚡: draw 3, keep 1, discard the rest |
| **Engines** | 1⚡: move 1 space (repeatable — no once-per-turn limit) | — |
| **Logistics** | 1⚡: gain 1 credit | 3⚡: trash a card from your hand, played area, or discard |

**Weapons Core** installed: your Weapons abilities cost 1⚡ less.

### Installation slots
Each system has **one installation slot** and **one gear slot** (gear comes from missions). A new
install replaces the old one, which goes to your discard. Only another gear replaces gear.

---

## 4. Your Deck

Everyone starts with the same 10 cards:

- **6× Supply Check** — +1 credit
- **3× Cheap Battery** — +1⚡ to a system of your choice
- **1× Basic Engines** — +2⚡ Engines

Draw a 5-card hand at the start of the game and after every cleanup. When your deck runs out,
shuffle your discard pile into a new deck. Cards you buy go to your discard; hazards you are
given go to your discard too.

---

## 5. Turn Structure

### Start
1. Your installed cards fire their install effects (power, credits, draws).
2. Your gear fires.
3. Your captain's start-of-turn ability triggers (if any).
4. Any hazards in your hand are revealed and active.

If a start-of-turn effect gives you "+N⚡ (your choice)", you choose the system right then.

### Actions — any number, any order
- **Play a card** from your hand; its effect resolves immediately.
- **Move** 1 space per Engine power spent, or using free moves from cards, installs or captains.
- **Use a system ability.**
- **Buy** a card at your station (see Markets).
- **Install** a card from your hand (pay its install cost in credits). You can install anywhere —
  installing is not tied to stations.
- **Buy & install** in one action at a station (pay both costs).
- **Complete the mission** at your location.
- **Clear a hazard** from your hand by paying its printed clear cost.
- **Use an activated install or gear ability** (some v4 installs have a once-per-turn ability).
- **Use your captain's once-per-turn ability** (Technologist reallocate, Broker double-activate…).

### Cleanup
1. Discard your hand and played cards. (Quartermaster keeps up to 2 cards; a Stasis Locker
   install keeps 1 more. Kept cards count toward your next hand.)
2. Credits reset (Tycoon banks up to 3). Power stays where it is.
3. Draw back up to 5 cards.
4. If you have 25+ Fame and the game end has not been triggered yet, it is now (see Section 10).

---

## 6. Markets

Stations 1, 3 and 5 sell Tier 1, 2 and 3 cards. Each market is a pyramid of stacks.

- **Tier 1 stacks are always open.** Tier 2 and 3 stacks start **face-down**.
- **Once per turn, while at a station, you may look through ONE face-down stack.** It then stays
  **open permanently, for everyone**.
- You may buy **any card** from an open stack — not just the top one.
- You must be **at the station** to buy from it (Market Insider lets you buy from anywhere).
- Bought cards go to your discard (Refit Contract puts them in your hand).

### The Fame law
**Every card costing 5-6 credits awards +1 Fame when you buy it. 7+ awards +2.** Shopping is
scoring.

### Fame cards (optional variant, default OFF)
A setup toggle adds a stack of pure Fame-for-credits cards to each station. The physical GenCon
build does not include them.

---

## 7. Installations

Pay a card's install cost to slot it into any one of your four systems — the card's printed
system does not restrict where it goes. Installed cards are **not in your deck**; they fire their
install effect **every turn start, and immediately when installed** (benefits start the turn you
get them).

- One install per system. A new install replaces the old one (to your discard).
- Some v4 installs are **activated** (use once per turn), **tuning chips** (upgrade a system
  ability), or **rule-benders** (8⚡ cap, buy-to-hand, buy-anywhere, complete the mission at an
  adjacent location…).
- Stacking installs is how a deck scales from "heap" to "ship".

---

## 8. Missions

Every location holds one mission. To complete the mission where you are:

1. It must be face-up (it is, if you are standing there).
2. Your systems must meet every power requirement printed on it.
3. **Spend** that power.
4. Gain the Fame and the reward.

One completion per location per turn. At the **end of the completing turn** the slot is
refilled from the zone's pool. **The replacement arrives face-down unless a player is standing
at that location at that moment.**

| Zone | Locations | Fame | Requirements |
|------|-----------|------|--------------|
| Near | 1-2 | 2 | ~3 power |
| Mid | 3-4 | 3-4 | ~5-6 power |
| Deep | 5-6 | 5-6 | ~7-8 power |

Near space holds only enough Fame to get you started — you have to push outward to reach 25.

### Rewards
- **Bolt** — immediate: power, credits, draws, a trash, sometimes a choice.
- **Gear** — goes in a system's gear slot and fires every turn start, **starting immediately** (the
  completion payout is the first tick). One gear per system; another gear replaces it.
- **Trophy** — a permanent passive that triggers on events (buy a card, trash, give a hazard…).

Some gear carries an **end-game penalty if still installed** (Forbidden Artifact: -2 Fame).
Replacing it before the game ends avoids the penalty. That is the point of the card.

**Mission discounts** (Phase Skip Drive, etc.) reduce each printed requirement, to a minimum of 0.

---

## 9. Hazards

Hazards are junk cards that get shoved into a rival's deck. While a hazard is **in your hand** it
is active and its restriction applies. Hazards you are **given** land in your **discard**, so
they bite a shuffle or two later.

| Hazard | Copies | While in hand | Clear cost |
|---|---|---|---|
| Scrambled Controls | 3 | System abilities cost +1⚡ | Discard 2 cards |
| Thruster Jam | 3 | Can't move more than 1 space | Spend all Engines ⚡ (min 2) |
| Corrupted Nav Chip | 3 | Can't complete missions | 2⚡ Computers |
| Warrant Issued | 3 | Missions cost +2 credits | 2 credits + 1⚡ Logistics |
| Static Overload | 3 | Lose 1⚡ from a system | 2⚡ Computers |
| Rogue AI Fragment | 1 | Can't install cards | 1⚡ Computers + 1 credit |
| Smuggled Parasite | 1 | Reveal when drawn | Discard 1 + 1⚡ Logistics |
| Failsafe Lockdown | 1 | Max 2 cards this turn | 1⚡ from 2 different systems |
| Overloaded Circuits | 1 | Max +2⚡ from cards this turn | 1⚡ from 2 different systems |
| Corrosive Spores | 1 | Can't install cards | 2⚡ Logistics |

- **Giving**: Weapons 2⚡ (from the deck, to a player at your location), Weapons 3⚡ (a hazard from
  your own hand, to anyone), or a card effect.
- **Clearing**: on your turn, pay the clear cost; the hazard returns to the hazard deck. You can
  only clear hazards from your hand. The Logistics 3⚡ trash also removes one.
- **Blocking**: a player holding **Discount Countermeasures** may, once per turn, discard a hand
  card to block an incoming hazard — or decline and take it. The defender chooses. A blocked
  give refunds the attacker nothing and triggers none of their give-riders.
- **Game end**: **-1 Fame for every hazard anywhere in your cards** (deck, hand, discard, played).

---

## 10. Ending the Game

When a player has **25 or more Fame at the end of their turn**, the end is triggered: **finish the
round**. Every player after them in turn order takes one more turn. If the last player in turn
order triggers it, the game ends after their turn.

Then score:
1. -1 Fame per hazard still in your cards.
2. Any still-installed gear with an end-game penalty.
3. **Most Fame wins.**

**Ties**: most hazards held → most missions completed → most credits.

---

## 11. Captains

Pick one at setup. Your captain fixes your starting power (arrays sum to 5; the Pirate and the
Mechanic deliberately break the shape) and gives you a signature ability.

| Captain | Start (W/C/E/L) | Ability |
|---|---|---|
| **Strategist** | 0/3/1/1 | Your Computers 3⚡ ability looks at 4 cards and keeps 2. |
| **Veteran** | 3/1/1/0 | When you give a hazard: +1⚡. |
| **Navigator** | 1/1/2/1 | Once per turn: 1 free move. |
| **Scrapper** | 1/1/0/3 | When you trash a card: +1 credit. |
| **Tycoon** | 0/2/1/2 | At turn start: +1 credit. Your credits carry over between turns (max 3). |
| **Broker** | 1/2/0/2 | Once per turn: activate one system ability twice. |
| **Engineer** | 1/2/1/1 | When you install a card: +2⚡. |
| **Pirate** | 4/0/1/0 | You cannot complete missions. Your Weapons abilities have no once-per-turn limit. When you give a hazard: +2 Fame. When buying, you may spend hazards from your hand as credits (return them to the hazard deck). |
| **Daredevil** | 2/1/1/1 | When you clear a hazard: +1⚡ and +1 credit. |
| **Wanderer** | 0/1/3/1 | When you reveal a face-down mission: +2⚡ and +1 card (max twice per turn). |
| **Technologist** | 0/2/1/2 | Once per turn: reallocate up to 2⚡ between your systems. |
| **Ranger** | 2/0/2/1 | At the start of your turn, if you're not at a station: +1⚡ and +1 credit. |
| **Mechanic** *(experimental)* | 0/1/1/2 | Start the game with a Cargo Relay installed. |
| **Quartermaster** *(experimental)* | 1/1/1/2 | At cleanup: keep up to 2 cards in hand, then draw up to a 5-card hand. |

The Pirate is an alternate-win captain: it scores by giving hazards, not by running missions,
and it is meant to make everyone else want to stay out of reach. Mechanic and Quartermaster are
Dec 2026 additions not in the printed kit.

---

## 12. Player Interaction Cards

Several market cards act on a rival at your location (or adjacent): forcing discards, draining
power, pulling their ship, uninstalling their gear, or handing out hazards to everyone nearby.
An effect only fires if a legal target exists; if several do, you pick.

---

## 13. Key Terms

| Term | Meaning |
|---|---|
| **Fame** | Victory points. 25 triggers the final round; most Fame wins. |
| **Power (⚡)** | Stored in your four systems. **Persists** across turns. Spent on abilities and missions. |
| **Credits** | Buy and install currency. **Reset** every turn. |
| **Install** | A card slotted into a system, firing every turn start and on the turn it's installed. |
| **Gear / Trophy / Bolt** | Mission reward types: ongoing slot effect / permanent passive / one-shot. |
| **Hazard** | Junk a rival puts in your deck. Active in hand. -1 Fame each at game end. |
| **Open stack** | A market stack someone has looked through. Anyone may buy any card from it. |
| **Station** | Locations 1, 3, 5 — where the markets are. |
| **Trash** | Remove a card from the game for good. |
