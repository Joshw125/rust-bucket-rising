# Fresh-Eyes Playtest Report

> **Verification & follow-up (Dec 6 2026).** Every claim below was re-tested live before acting.
> - **Confirmed and FIXED** (commit c540007): the Pirate's unlimited Weapons was dead in the UI (engine was right, every ability row greyed it — now gated by the shared `abilityUseLocked`), and the Pirate AI hang (scorer proposed COMPLETE_MISSION forever; `AIEngine.canCompleteMission` now mirrors the Pirate rule and `processAITurn` has a watchdog).
> - **Addressed by the UI feedback pass** (commit 0b173d5): silent refusals now explain themselves in a toast; install uses a titled system picker; stack browsing has an on-screen affordance; why-disabled tooltips on market buttons; the full-screen market is transactional (commit 3a48ed8).
> - **Not bugs**: installs are NOT station-gated — the "silent no-op" was the un-hovered two-step dropdown. Hazard delivery works; it landed silently in the target's discard (now toasted). Second Data Breach: unverified.
> - **Design feedback stands** (starter deck Supply Check count, 2p Pirate feel, AI never defends) and is tracked in `CLAUDE.md` → Design rulings. Still open: autosave, rematch button, scoring breakdown at game end, in-app rules, Esc unwinding one layer, ability-strip overflow at ≤1366px.

*Hired-gun playtester, no prior knowledge of the design docs. Three sessions against the AI on the local build (Dec 2026): one full 2p game to completion, one aborted 2p game, one 6-round 2p probe. Rules knowledge came only from GENCON-RULES-REFERENCE.md and what the screen told me.*

**Sessions played:**
- **Game 1 (completed):** Playtester (Wanderer) def. AI (Engineer, Balanced) **23–16 in 7 rounds**. I triggered game end at 25 Fame, finished at 23 after a -2 cursed-gear penalty.
- **Game 2 (aborted):** Playtester (Veteran) vs AI (Pirate, Aggressive). AI hung permanently on its first turn after receiving a hazard. Unrecoverable; reload lost the game.
- **Game 3 (probe, 6 rounds):** Playtester (Pirate) vs AI (Quartermaster, Balanced). Score 10–4 when I stopped. Played specifically to test the Pirate kit and to isolate the Game 2 hang.

---

## 1. Verdict in three sentences

The mission-running core loop is genuinely good — banked persistent power, reset-every-turn credits, and premium-purchase Fame create real tension on almost every turn, and my winning game had a legitimately thrilling double-mission finish. But the game around that loop is under-communicated to a degree that would sink it with real new players: the single most important market rule (browsing face-down stacks) is completely undiscoverable, buttons routinely sit enabled and silently do nothing, and nothing on screen ever tells you *why* you can't do a thing. Add one unrecoverable AI hang and a captain whose printed headline ability doesn't work, and this build is a strong game that currently fails the first-hour test.

## 2. What's genuinely fun

- **The premium fame law** (5–6cr = +1 Fame, 7+ = +2) is the best rule in the game. It makes shopping a scoring action and rescues otherwise-dead big-credit turns. Buying Stasis Locker at $5 purely for the Fame tick felt clever, not degenerate.
- **The two-economy split** — power persists, credits evaporate — is easy to learn and constantly relevant. "Spend it or lose it" credit turns create real urgency; banking Weapons power across turns in Game 3 felt like loading a gun.
- **Compounding gear engines.** By Game 1 turn 5 I had a Logistics trophy ("1⚡ ability yields 2 credits"), Encrypted Relay gear (+1⚡/turn, +1cr on missions), and Computational Node (+1 card/turn). Watching the turn-start cascade fire is the deck-builder dopamine loop working as intended.
- **Mission rewards with choices.** Black Box Retrieval's "+2⚡ OR +3 credits" and Orbital Tax Evasion's trash-a-card reward were my two favorite completions; choosing mattered both times.
- **The cursed artifact.** Forbidden Artifact (+2⚡ now, -2 Fame at game end if still installed) decided my Game 1 final score (25 → 23). Great risk-reward design; more of this.
- **Data Breach.** Peeking the AI's hand and forcing it to discard its Tractor Beam — the card that had dragged my ship a turn earlier — was the single most fun moment across all three games. Direct interaction cards like this and Tractor Beam give the game personality.
- **Wanderer's reveal engine.** +2⚡ (your choice) +1 card per face-down mission revealed made moving into the unknown feel like its own reward track and powered a comfortable win.
- **The endgame.** Triggering 25 Fame by completing TWO missions in one turn (Hazard Bounty at L4, free-move, Fleet Arbitration at L5) was a real climax. "Finish the round" as an end condition works.
- **Small touches that land:** mission "READY" badges when requirements are met; stacks revealing the next card after a purchase; the "Still your turn (X:XX)" idle nudge.

## 3. What feels unbalanced (with evidence)

- **The starter deck is 40% Supply Check and it plays terribly.** In Game 3 my turn-2 hand was Basic Engines + FOUR Supply Checks; in Game 1 turn 4 was 5x Supply Check + one bought card. Because credits reset, a fistful of +1-credit cards you can't spend at a non-station location is a genuinely dead turn. Two of the ten starters should be something else.
- **Pirate (as played, 2p) is a one-button captain — and his button is capped.** His printed "no once-per-turn limit on Weapons abilities" does not function (see Bugs), so his actual output is exactly +2 Fame per turn from one hazard give, forever. Meanwhile his victim drowned: by round 6 the Quartermaster AI had **5 hazards in a 12-card deck** and had been frozen at 4 Fame since turn 2. In 2p there is no "run away" — one ship cannot outrun a 5-Engine chaser, and the hazard-as-credits part of his kit literally never activates (no one gives the Pirate hazards). Scores at my stopping point: 10–4 and widening. 2p Pirate looks miserable for both sides: capped-linear for him, unplayable for the target.
- **The hazard axis is entirely optional for mission players.** Game 1 saw **zero hazards for the whole game** — the AI never used Weapons, I never needed to. An entire system (Weapons, hazard clearing, Discount Countermeasures) only exists if someone opts in. Fine in 4p maybe; in 2p vs a non-aggressive opponent, Weapons power and hazard-tech purchases are dead weight.
- **Mid-game missions lean hard on Computers.** In Game 1 I repeatedly found 2–3 open missions all wanting Computers 2–4 while my board was Engines/Logistics shaped; in Game 3 the L1 mission needed Computers 1 that the Pirate (C0) can never easily produce. A fresh player can't see requirement distribution coming and it punishes committing to a system.
- **The AI doesn't defend itself.** Across 6 rounds holding up to 5 hazards, the Quartermaster AI never cleared one, never changed its route, never bought Discount Countermeasures. That makes any hazard strategy look stronger than it presumably is — and means AI games can't tell you whether Pirate is balanced.
- **Wanderer snowballs pleasantly but unthreatened.** 4 Fame on turn 1, 23 by turn 7, never behind after turn 3. One game is one game, but the reveal trigger paying both power AND cards, twice per turn, is a lot of free engine.

## 4. What's annoying / should be removed or simplified (ranked)

1. **Silent failure everywhere (interface).** This is the #1 fix and it's one pattern, not one bug: buttons stay enabled and do nothing, with no toast, no tooltip, no greyed state, no log entry. Observed: (a) 3⚡ Weapons give-from-hand clickable with no hazards in hand — click, nothing; (b) 🔧 Install ($2) on a hand card clickable away from a station — click, nothing, five times; (c) full-screen market cards not purchasable at all — no feedback saying "buy from the dock"; (d) 2⚡ Weapons disabled for three different reasons at different times (already used / no local target / no power) and the UI never says which. Every action gate needs a visible reason.
2. **Stack browsing is invisible (interface).** The market's signature rule — browse one face-down stack per turn, it opens permanently — has NO on-screen affordance. No button, no hover hint, no tooltip on the stacks; the full-screen "Zoom" market looks like the place to shop but can't browse or buy. I only found it by exhaustively clicking the dock. This is the game's best rule and a new player will never meet it.
3. **Two shopping UIs, one of which is a decoy (interface).** The full-screen market (big, beautiful, labeled "Market") is read-only; actual buying happens via tiny hover-reveal buttons on the cramped dock. Either make the full-screen market transactional or remove it.
4. **Pirate AI hang / no AI watchdog (interface/engine).** Game 2 died permanently at "AI 2 is thinking…" (60+ seconds, Fast speed, no console errors) after the Pirate AI received a Static Overload on turn 1. Game 3 proved the same hazard doesn't hang a Quartermaster AI — it's Pirate-AI-specific. There is no skip-AI-turn button and no autosave, so the game is simply lost. Needs a watchdog timeout plus a manual "skip AI turn" escape hatch.
5. **No autosave (interface).** Refreshing the page loses the entire game. Combined with item 4, one AI bug costs a full session.
6. **Unexplained badges and modes (interface).** "🔒 Info Revealed" appears mid-turn, unexplained, and silently kills Undo. If revealing hidden info locks Undo, say so at the moment it happens.
7. **Choice-power modal fatigue (rules+interface).** Every Cheap Battery triggers a full-screen "pick a system" modal. Three batteries = three modals before your turn starts moving. A persistent allocation row (or "repeat last choice" default) would halve early-turn clicks.
8. **No scoring breakdown at game end (interface).** Game 1's victory screen said "Playtester wins with 23 Fame!" after showing 25 on the track all turn. The -2 came from the artifact, but nothing itemized it. Show the math: track Fame, curses, hazard penalties.
9. **"Select Captains for All Players" + two-card offers (interface).** Only 2 random captains offered per seat with no re-roll and no browse-all; the heading reads like a disabled feature. Captain select is the game's shop window — show the roster.
10. **AI speed resets to Normal every game; "Play Again" goes to the menu instead of a rematch (interface).** Small, but both bite every single session.
11. **Esc closes the whole full-screen market instead of the inner card viewer first (interface).** Modal stack should unwind one layer per Esc.
12. **Quit uses a native browser confirm() (interface).** Inconsistent with the otherwise custom UI (and it ate my abort attempt in Game 2).

## 5. What's missing / what I'd add

- **In-app rules.** "How to Play (Coming Soon)" is the only entry point. Without the repo's reference doc I could not have learned stack browsing, the premium fame law, or the hazard-penalty endgame from the app alone. Even a 10-line cheat sheet (the two economies + market rule + fame law) would transform onboarding.
- **Why-disabled tooltips** on every gated button (Complete Mission, system abilities, Install, Buy). The data is clearly there — the mission popover already shows "Computers: 0 of 1 needed".
- **An activity ticker for the AI turn.** The log is good but buried bottom-right at one-line height; Tractor Beam moved my ship and I only understood it from log archaeology (which also disagreed with the footer about my location).
- **Hazard pressure indicator.** "AI 2 holds 5 hazards (-5 Fame at game end)" — the single most important hidden score in Game 3 was never surfaced anywhere.
- **Rematch button + persisted AI speed setting.**
- **A "stack browsable here" glow/badge** on the dock stacks at your station, tied to the once-per-turn allowance.
- **Autosave to localStorage** (see 4.5).

## 6. New-player confusion log

In the order I hit them:

1. Clicked a hand card to play it (the card says "▶ Click to Play") — nothing happened. Only the hover-revealed "▶ Play" button works. The label lies.
2. Could not find where Tier 2/3 cards are bought for two full turns; full-screen market accepted clicks but opened only a read-only detail viewer.
3. "🔒 Info Revealed" badge appeared; Undo vanished; no explanation of either.
4. Mission popover showed "Weapons: 4 of 1 needed ✓" alongside unmet requirements — the ✓-per-row layout initially read as "mission ready" when it wasn't.
5. The market dock lists all three tiers with prices at every station; took a purchase attempt to learn only the local tier (plus opened stacks) is buyable. Nothing distinguishes them visually.
6. Install button on hand cards is always present and enabled; silently no-ops away from stations. I assumed the game was broken before I guessed the station rule from the rulebook's "buy/install at a station" phrasing. (If installs genuinely are station-gated, the button should say so; if they aren't, it's a bug.)
7. The Weapons/Computers ability strip overflows horizontally off-screen at 1366px width with no scroll indicator — Weapons abilities appeared simply not to exist until I scrolled a panel I didn't know scrolled.
8. The AI speed control lives on the transient "AI is thinking" indicator, so you can only change it during an AI turn.
9. Tractor Beam: log said "pulled Playtester to location 4" while the footer said location 3. One of them was wrong, and I genuinely didn't know where my ship was until the next turn.
10. As Pirate, the Complete Mission button sat enabled despite the captain text "You cannot complete missions" (clicking opened the requirements popover). Whether the engine would have blocked completion I couldn't test — but the button shouldn't invite it.

## 7. Bugs or suspected bugs

1. **CONFIRMED, game-breaking: Pirate AI hangs permanently.** Game 2: Pirate AI (Aggressive), turn 1, after receiving Static Overload from my Weapons 2⚡: played one Cheap Battery, then "AI 2 is thinking…" forever (>60s on Fast, zero console errors, no recovery). Differential from Game 3: Quartermaster AI processed the same Static Overload (plus Warrant Issued x2, Corrosive Spores, Thruster Jam) across 5 turns without hanging. Points at the Pirate AI's decision loop, possibly scoring a hazard-affected action it can never legally take.
2. **CONFIRMED: Pirate's "no once-per-turn limit on Weapons abilities" does not work.** Game 3, turns 1 and 2: with 6⚡ (then 4⚡) banked in Weapons and the AI standing at my location, the 2⚡ give-hazard button disabled immediately after one use each turn. Reproduced twice with a valid target and ample power. The captain's headline mechanic is dead; he's reduced to +2 Fame/turn.
3. **Suspected: second Data Breach play skipped the hand-reveal modal.** Game 1: first play showed the "AI 2's Hand Revealed" modal and discard pick; a later play of the same card produced no modal and no visible effect. (Possible the effect resolved invisibly — nothing in the log either.)
4. **UI bug: "▶ Click to Play" on card images does nothing** (hover-button is the only path). Either make images clickable or remove the label.
5. **UI bug: position desync in log vs footer after Tractor Beam** ("moved to location 4" vs footer "📍 3").
6. **UI bug: ability strip horizontal overflow at ≤1366px** hides the Weapons panel entirely (negative x) with no scrollbar; at ~840px the whole layout breaks.
7. **Suspected UI gap: enabled-but-inert controls** — 3⚡ give with empty hand, Install off-station, full-screen market cards, Complete Mission for Pirate. Some of these may be engine-correct rejections that the client swallows silently; from the chair they are indistinguishable from bugs.
8. **No autosave / native confirm() on quit** — not bugs per se, but they turn bug #1 from an annoyance into a lost session.

---

*Methodology note: all observations from live play against the shipped UI; no source code was read. Hands and logs were read from the DOM for accuracy. Game 1 played to completion on standard settings; Games 2–3 on default setup with AI speed Fast where possible.*
