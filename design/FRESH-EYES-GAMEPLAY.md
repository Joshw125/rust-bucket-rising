# Fresh Eyes Gameplay Review — 2026-12-05

> **Verification & follow-up (Dec 6 2026).** The two "blocking" subsystem claims in §5a were **both false**, verified end-to-end in the real UI: a market install (Weapons Core, bought and installed) and a hazard delivery (Static Overload arriving in the target's discard) both worked. Root causes were UI discoverability — hover-gated buttons that swallow un-hovered clicks, a two-step install dropdown whose first click looked like a no-op, and hazard delivery that changed nothing visible for the giver. All three are addressed by the Dec 2026 UI feedback pass (titled `InstallPicker`, hazard-event toasts, refusal explanations — commit 0b173d5). **The balance reads in §5b–§6 therefore stand without the asterisk**, with one caveat: the AI opponent never attacks, so defence and the hazard axis are still under-tested here; the reasoning-arena campaign (`sim/.arena/SWISS.md`) covers them. Forgotten Vault's trash rider: unverified. The §6 suggestions overlap the standing design list in `CLAUDE.md` (Supply Check count, Tycoon — since buffed, leader pressure, Countermeasures play-value).

Hired playtester, no prior knowledge of design intent. Played in the digital build as a stand-in
for cardboard. Rules learned from GENCON-RULES-REFERENCE.md only. One environment note: my test
rig rendered card art too small to read, so I read card text from the data files exactly as a
player would read the printed cards — no design notes, no balance docs.

## 1. Verdict in three sentences

The mission-running core — bank persistent power across turns, then dump it all on a big
requirement check — is genuinely good: my best turns felt like coiling a spring for two rounds
and releasing it for 15 Fame in three. But as played, this is a race with almost no contact:
in ~26 rounds across three sessions neither I nor my opponent ever successfully landed a hazard
or fought over a mission, so it played as efficient, pleasant multiplayer solitaire. I'd bring
it back to the table — eagerly, if the interaction layer (hazards, contested missions, catch-up
tension) shows up next time.

## 2. Session log

| # | Matchup | Result | Rounds | Arc |
|---|---------|--------|--------|-----|
| 1 | **Tester (Strategist, mission rush)** vs AI (Technologist, well-rounded) | **26 – 12** | 9 | Mission on turn 1, never looked back; banked power turn 6, then QPH (5F) → Forgotten Vault (5F) → Council Tribunal (5F) on turns 7-9. Winner decided by turn 4 (10–6, trajectory obvious). |
| 2 | **Tester (Tycoon, economy/weapons attempt)** vs AI (Navigator, "focuses on hazards") | **25 – 14** | 8 | Trophy engine (Merchant Escort + Trade Route Mapping) + two mission gears snowballed; turn 8 was a 6-Fame sequencing puzzle (L-ability → premium buy → trophy ⚡ → Phase Skip → Arms Deal). My two hazard "deliveries" turned out to be no-ops (see §5a). |
| 3 | Hotseat sandbox (Technologist vs Quartermaster), 5 turns | — | — | Deliberate hazard-delivery test. Three Weapons-2⚡ hazards "given"; target deck still totaled exactly 10 starter cards after multiple reshuffles. Hazards never arrived. |

Mission scores, game 1: Fence the Goods 2F (T1), Orbital Tax Evasion 3F (T3), Smuggler
Rendezvous 4F (T4), Quantum Proxy Hack 5F (T7), Forgotten Vault 5F (T8), Council Tribunal 5F
(T9), + 2 premium-purchase Fame. Game 2: Merchant Escort 2F, Black Box Retrieval 2F, Trade
Route Mapping 2F, Asteroid Siege 6F (T5), QPH 5F (T7), Arms Deal 5F (T8), + 3 premium Fame.

## 3. The core loop — what's working

- **Persistent power is the game.** Banking is tactile and strategic: on game 1 turn 6 I had
  nothing worth doing at L5, so I banked W1/C3/E2/L1 and the next three turns each cashed a
  deep mission. The build-release rhythm (missions drain you to 0, you rebuild) gives turns a
  pulse that credit-reset deck-builders usually lack. Best mechanic in the box.
- **Free action ordering rewards play skill.** Game 2 turn 5: Asteroid Siege needed W4/E3 and
  the move there would eat my third Engine. Solution: play power, move to Station 5, convert
  Logistics to credits (Merchant Escort trophy), buy Phase Skip Drive — its purchase triggered
  Trade Route Mapping's "+1⚡ on buy," which refilled Engines to exactly 3 — then complete for
  6 Fame. A table would have applauded. That this line *exists* is excellent design.
- **Trophy/gear mission rewards are the real engine-builder.** Logistics-1⚡-yields-2-credits,
  buy-a-card-gains-1⚡, +2⚡-per-turn gears — these stack into a visible, personal machine and
  were the most fun acquisitions in both games. (With market installs broken — §5a — they were
  the *only* engine, and the game still worked, which says a lot about how strong they are.)
- **The market pyramid works.** One browse per turn is a real decision (which stack, this turn
  or next), opened stacks being public creates a mini info-game (I shopped stacks the AI paid
  to open), and the T1/T2/T3 station ladder gives movement an economic reason. The
  **premium-Fame law visibly shaped my buys**: I took Scrap Furnace $5 over two $3s, Quantum
  Core $6, Contract Breach $6 — at least 3 of my 5 premium purchases were partly bought *for*
  the Fame. It converts shopping into scoring without feeling free.
- **Multi-system mission requirements force real diversification.** Game 2's board was a
  Logistics-starved nightmare for me — three straight missions where L was my only gap — and
  solving that (ironically with three mis-bought Cargo Relays) was a satisfying arc.

## 4. Dead air

- **The starter deck is 60% Supply Check and it shows.** Game 1 turn 2: hand was 4 Supply
  Checks + 1 Cheap Battery — with credits resetting and only T1 in reach, the turn was "+4
  credits, buy a $3, pass." Game 1 turn 3: Cargo Relay + 4 Supply Checks. Sandbox turn 1:
  **all five cards were Supply Checks.** Rounds 1–3 reliably contain one hand that plays
  itself. After turn 4-5 (first buys cycling in) this disappears.
- **Credits-in-the-wrong-place turns.** Game 1: 2cr stranded at L4 (no market), 1cr at L6,
  ~4cr wasted total across the game. It's a real routing cost (fine), but it stings most in
  the exact turns that are already weak. Tycoon's 3-credit bank erased this entirely and felt
  *much* smoother — evidence the frustration is tuned slightly too high for everyone else.
- **The endgame had zero tension twice.** Game 1 was 16–6 after my turn 7; game 2 was 19–9
  after turn 7. The final round is a formality — the trailing player's last turn changes
  nothing. Missions refund power and credits, so the player who completes missions is also
  the player best fueled for the *next* mission; nothing in the system pushes back on the
  leader. The "finish the round" rule never mattered in either game.
- **The AI is a rules demo, not an opponent** (noting it only because a tabletop buyer won't
  have this problem — but it means these sessions under-test defense). It camped stations
  playing Supply Checks, averaged ~1.5 Fame/round, and the "focuses on hazards" profile never
  attempted a single hazard in 8 rounds.

## 5. Balance reads

**(a) First, the two subsystems I could not actually test — flagged as blocking:**
- **Market installations are non-functional in this build.** Dock "+Install $X" and the
  from-hand "🔧 Install ($N)" button both silently do nothing (tested 3 times across both
  games: Cargo Relay ×2, Weapons Core ×1; no log entry, no credit change, no console error).
  Mission *gear* installs work fine. I won both games without ever installing a market card,
  which means every install-text card (Weapons Core's ability discount, Market Insider's
  buy-anywhere, Overdrive Governor's 8-cap…) is currently dead weight you still pay card-cost
  for. **Every balance conclusion below has an asterisk until installs work.**
- **Hazard delivery is non-functional.** Weapons 2⚡ "give a hazard" spends the power and
  writes the log line, but the sandbox proved no card is ever delivered (target's
  deck+hand+discard stayed at exactly 10 starter cards through 3 "gifts" and several
  reshuffles). The AI I "hazarded" twice in game 2 showed no endgame penalty. So the entire
  hazard axis — the game's main interaction channel, five market cards, the Weapons system's
  identity, the endgame -1F/hazard rule, Daredevil/Veteran/Pirate's whole kits — is
  unobservable. The Weapons 3⚡ from-hand ability correctly greys out when you hold no hazard,
  which with delivery broken means it can *never* be used.
- Smaller: **Forgotten Vault's "may trash up to 2" rider never prompted** (the +3⚡ resolved,
  the trash option never appeared). And mission hidden-ness was inconsistent in game 1 — L2/L3
  missions were identifiable before anyone obviously visited (game 2 behaved correctly), worth
  one engine check.

**(b) What I can read from play:**
- **Missions >> everything else.** Six missions won me each game; purchases contributed 2-3
  Fame. Near missions (2F for ~3 power) are cheap tempo; deep missions (5-6F for 7-9 power)
  are where games are won, and with power persisting, a deep mission is really "two quiet
  turns, one loud one" — great rhythm, but nothing contests it.
- **Asteroid Siege (6F) and the deep-gear missions are the jackpot.** Whoever gets to deep
  space first with a bank converts it into 6F *plus* a permanent +2⚡/turn gear that funds the
  next mission. Both my wins accelerated at exactly that moment (G1 T7, G2 T5). If two players
  race for it the game is healthy; if one player is unopposed it's a coronation.
- **Tycoon felt strong and *comfortable*** — +1cr/turn plus the 3-bank converted every
  would-be-wasted credit into tempo, and it has no activation cost. **Strategist felt like a
  blank captain**: its upgraded Computers-3⚡ never once made sense to use (banked C was always
  earmarked for mission requirements; spending 3 of it to filter cards was always worse). I
  won with Strategist *despite* the ability, on the strength of the C3 starting array.
- **Trade Route Mapping's trophy ("buy a card: +1⚡") and Merchant Escort's ("Logistics 1⚡ →
  2 credits") out-performed their 2-Fame price wildly** — both fueled every subsequent turn of
  game 2. The trophy tier is where the spice is.
- **Quantum Core ($6: +3⚡ +2 cards +1 Fame on purchase)** was the best card I bought in either
  game. **Nav Prediction ($4)** quietly excellent. **Discount Countermeasures ($2)** was the
  buy I regretted — a worse Supply Check pair that clogged two hands.
- **Phase Skip Drive's "missions cost 2⚡ less" + 3 moves** is a mission-rusher's dream and
  likely undercosted at $6 if deep missions are the win condition.

## 6. Design suggestions

1. **Make the hazard loop worth the power before anything else** (once delivery works).
   Problem it solves: right now (on paper) 2⚡ Weapons buys your opponent a *maybe* -1F and a
   nuisance, while the same 2⚡ toward a mission is guaranteed Fame-equity for you. Racing will
   always beat fighting at that exchange rate. Ideas: hazard-giver gains 1 credit or the
   printed clear cost leaks to the giver; or hazards in hand block the *mission completion*
   action specifically (Corrupted Nav Chip does — make that the norm, not the rare case).
2. **Cut Supply Check to 4 copies; add one starter that offers a choice** (e.g. "Gain 1 credit
   OR +1⚡"). Problem: rounds 1–3 contain auto-pilot hands; a 10-card deck with 6 identical
   vanilla cards delays the moment the game starts being about decisions.
3. **Give everyone a 1-credit carryover (keep Tycoon at 3).** Problem: "right credits, wrong
   station" stings hardest on already-weak turns; a 1-credit pocket keeps the routing decision
   but removes the pure feel-bad. Playing Tycoon back-to-back with Strategist made the gap
   obvious.
4. **Add leader pressure to the mission board.** Problem: both games were decided by round 4
   because mission rewards refund the leader's engine. Options: deep missions reveal to
   everyone when *anyone* banks 6+ power (telegraphed race); or completed-mission replacements
   enter at +1 requirement for the player who has completed the most missions; or the 25th
   Fame must come from a mission, not a purchase.
5. **Rebalance captain activation costs against the mission tax.** Problem: any ability that
   spends the same banked power missions need (Strategist) will lose to any passive drip
   (Tycoon, Navigator). Strategist's filter at 2⚡, or free once per turn, would actually get
   used.
6. **Print total power cost on missions alongside the per-system pips.** Problem: at the table
   you evaluate "can I afford this" constantly; a 7⚡-total badge makes long-range planning
   (and the bank-up rhythm, your best feature) legible at a glance.
7. **More trophy-tier rewards that upgrade abilities** (Merchant Escort / Trade Route Mapping
   pattern). They were the most fun purchases-by-another-name in my sessions, they're unique
   per player, and they create build identity that survives deck shuffles.
8. **Look at Discount Countermeasures' play-value** ($2 for +2 credits in a credit-reset game
   is a trap for new players). Either make it $1, or give it a rider so the block text isn't
   the only reason it exists.

## 7. Open questions (next tests)

- **Does the hazard axis pay once it works?** A dedicated Weapons build (Weapons Core
  installed, Pulse Grenade/Chain Reaction) versus a pure rusher — does the rusher just win
  anyway? My guess from the power math: yes, by 2+ missions. Needs a real test.
- **Mission contention at 3-4 players.** With 6 locations and 2 players we never once wanted
  the same mission. At 4p, do deep missions become races (good) or does the board still feed
  everyone separately (solitaire persists)?
- **Seat order.** With "trigger at 25, finish the round," does the first seat's extra
  information/tempo matter? Both my wins were from seat 1.
- **Is deep-zone gear (Asteroid Siege, QPH) a win-more trap or legitimate comeback tool?**
  Someone behind who snipes a 6F+gear mission swings ~8 Fame of equity in one turn — if they
  can ever get there first.
- **Premium-Fame-only strategy:** can a player who just ferries between stations buying $5+
  cards (1-2F per turn, no mission risk) keep pace? My 2-3 purchase Fame per game suggests
  no, but a Tycoon dedicated to it might surprise.
- **Install economy (once fixed):** is buy-cost + install-cost for +1/turn income ever better
  than just buying a deep mission's gear with power? The physical game's answer decides
  whether half the T1 row gets bought.
