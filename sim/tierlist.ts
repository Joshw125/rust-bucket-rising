/**
 * Rust Bucket Rising — Tier List Generator
 *
 * Combines three evidence sources into design/TIER-LIST.md:
 *   1. STATIC MATH over the data files (no play needed): mission fame per net
 *      power, card rates and install income, hazard clear costs.
 *   2. REASONING-GAME MINING over the archived arena games in sim/.arena/* /
 *      (transcript.jsonl + final-state.json): buys/plays/completions/hazards
 *      split by winners vs losers, captain records.
 *   3. CURATED FLAGS from the playtest campaign (qualitative findings).
 *
 * Usage:  npx tsx sim/tierlist.ts     → writes design/TIER-LIST.md
 *
 * Re-run after every balance change; the report is versioned in git so each
 * regeneration diffs against the last.
 */
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { ALL_ACTION_CARDS, STARTING_CARDS, HAZARD_CARDS } from '../shared/data/cards.js';
import { ALL_MISSIONS } from '../shared/data/missions.js';
import { CAPTAINS } from '../shared/data/captains.js';
import type { ActionCard, Mission } from '../shared/types/index.js';

const __dirname2 = path.dirname(fileURLToPath(import.meta.url));
const ARENA_DIR = path.join(__dirname2, '.arena');
const OUT_FILE = path.join(__dirname2, '..', 'design', 'TIER-LIST.md');

// ─── Curated flags from the Nov 2026 reasoning campaign ──────────────────────
const CARD_FLAGS: Record<string, string> = {
  'Remote Ops': 'Adjacent completion deletes travel tempo and wins races without committing position. Swiss R1: two more flags — Ranger kept its off-station bonus WHILE completing remotely (+9 turn), Technologist double-completed standing still. Consistently winner-skewed. Top nerf candidate (adjacent-only is already the limit; consider +1⚡ surcharge or once/turn).',
  'Temporal Jump': 'Decided two straight games pre-nerf; POST-NERF (3-card hand) it decided a FOURTH (Swiss R3 g6: bought remotely via Market Insider, to hand via Refit Contract, played same turn — double-turn cross from 19→24). Still the strongest card in the pool. RULED (Dec 2026): NO second nerf — strong on purpose, buy-to-hand combo included; it rewards early deep scouting and still costs 8.',
  'Discount Countermeasures': 'NERF VERIFIED (Swiss R1): block taxes a hand card, stacks (2 installs = 2 blocks/turn), overloadable by burst — Pirate went 0-26 pre-nerf to 27-12 win post-nerf. Healthy now. NOTE: human playtests rarely buy it (arena brains bought it constantly) — likely reflects aggro-heavy arena metas.',
  'Intimidation': 'Combos with Engineer auto-W income (W→credits conversion ran a 15-credit spike turn). Healthy but watch.',
  'Chain Reaction': 'Multi-give + ⚡ rider; any-location targeting per card text — confirm range is intended.',
  'Mag-Leash': 'Pirate synergy: 0-power give (+2 fame) with displacement.',
  'Quantum Core': 'Draw rider re-drew Temporal Jump for the game-2 comeback; strong but fair.',
  'Scrap Furnace': 'Trash-cost power; pre-fix it paid without a trash (fixed). Chains with trash trophies.',
  'Market Insider': 'Remote buying removes the mission-vs-station tradeoff for economy decks. Swiss R3: enabled the Broker\'s buy-anything-play-it-now ceiling (with Refit Contract + Temporal Jump). Joins Remote Ops as a confirmed watch/nerf candidate.',
  'Salvage Network': 'Core of the Tycoon 15-credit spike turn.',
  'Engine Boosters': 'Free move/turn makes 2-mission turns routine; strongest T1 install in practice.',
  'Overdrive Governor': 'The 8-cap matters for snowball decks; mostly bought as a play card in practice.',
  'Weapons Core': 'THE Pirate enabler: 1⚡ gives = 2 fame per ⚡, and bursts of 4-6 gives overload stacked blockers (Swiss g6: +8 and +4 burst turns). Fine for everyone else — the watch item is the Pirate+Core pairing, not the card.',
  'Supply Check': 'Starter — 6 of the 10 opening cards. Repeatedly produced dead power-less hands (credits reset, so unspent Supply Checks do nothing); standing feedback is to cut the count — both Dec 2026 fresh-eyes playtests repeated it independently. No decision yet.',
  'Stasis Locker': 'NEW (Dec 2026): T2 logistics 5cr / install 2, keep 1 card at cleanup; stacks with the Quartermaster. No arena games yet.',
};
const MISSION_FLAGS: Record<string, string> = {
  'Hazard Bounty': 'Power-refund bolt makes it ~net 2⚡ for 3 fame — flagged underpriced by two brains.',
  'Raider Ambush': 'Refund bolt ≈ net 2⚡ for 4 fame — same refund-pricing question.',
  'Merchant Escort': 'Trophy (Logistics 1⚡→2cr) is a top-tier economy engine, double-dips with Broker; watch.',
  'Forbidden Artifact': 'RULED (Dec 2026): overwrite "laundering" is INTENTIONAL — the gear is great as long as you dump it before game end. Campaign record for context: the -2-if-installed penalty is dodgeable by overwriting the gear slot. Swiss R2: in all six games. R4: in four of six — laundered by both margin-crossers, kept by both closers (who shrugged it off) and by the Strategist, where the -2 LOST a 26-26 tiebreak game outright. Half the field treats the penalty as fake, half pays it at the worst moment.',
  'Fleet Arbitration': 'Trophy triggers on same-turn station hop-off/hop-back (+2cr repeatable) — wording fix suggested ("a station you weren\'t at this turn").',
  'System Check': 'Reallocate gear was a "mission skeleton key" in multiple games; strong utility for 2 fame.',
  'Smuggler Rendezvous': 'Trophy-count synergy (2+ trophies: +1⚡) is a nice diversity hook.',
  'Relic Excavation': '5th-mission bonus rewards mission-rush archetypes; fine.',
  'Trade Route Mapping': 'Buy-trigger +1⚡ trophy scales with buy COUNT, mildly rewards junk-spam buying.',
  'Encrypted Relay': 'onMission credit gear is a repeating income source on every later completion.',
};
const HAZARD_FLAGS: Record<string, string> = {
  'Corrupted Nav Chip': 'Blocks completions while in hand — the single best anti-rush tool; stall-decisive twice.',
  'Thruster Jam': 'Move cap pins victims (combos with Nav Chip into a soft-lock); clear cost is free when Engines are dead late.',
  'Scrambled Controls': 'Ability surcharge also taxes paid moves; part of the stack-lock package.',
  'Warrant Issued': 'Mission credit tax; brutal on credit-poor seats.',
  'Corrosive Spores': 'Install lock; crippling in multiples.',
};
const CAPTAIN_NOTES: Record<string, string> = {
  mechanic: 'NEW (Dec 2026, experimental): starts with a Cargo Relay installed, paid for by a sum-4 array. No arena games yet.',
  quartermaster: 'NEW (Dec 2026, experimental): keep up to 2 cards at cleanup, draw up to 5 (selection, not card advantage). No arena games yet.',
  engineer: 'Install engine compounds hard; auto-W income now steerable via prompts. Won the 4p blowout (33). Swiss R4: +7/+7/+7 turns off install income ("borderline degenerate" per its own brain), then won the campaign\'s first TIEBREAK game 26-26 — by holding the hazard it was given (most-hazards-held is the first tiebreak).',
  technologist: 'Swiss 3-1 (3rd). Dual reallocation makes every mixed requirement reachable — R3: 3 counted miss→completion conversions including a game-winner; R4: converted stranded Computers into Raider Ambush and won 25-20 with a last-seat instant cross. Quietly the most consistent captain in the pool; the effect is invisible until you track it.',
  navigator: 'Free move = reveal/snipe/deny tempo. First Swiss win in R4 (22-13 over Tycoon): free-move near/mid chaining at ~5 fame/turn with buy-trophy power income. Its losses are all the same shape — stranded power with no converter — which the Technologist mirror makes obvious.',
  wanderer: 'SWISS CHAMPION, 4-0 (25-17, 25-19, 25-24, 26-4). Reveal bonuses + deep rush = fastest 2p wins; the title fight (R4 vs Pirate) proved the engine beats aggro too — turn-1 Countermeasures install, never co-locate, 6 missions in 5 turns. RULED (Dec 2026): NO nerf — slightly broken is acceptable (modeled on a real playtester); the counter is revealing missions first. Do not re-propose the +1⚡ trim.',
  broker: 'Double-activate + Merchant Escort trophy = 4cr/turn engine. Swiss R3: ceiling found — trophy engine + Refit Contract (buy-to-hand) + Market Insider (buy-anywhere) + Temporal Jump = buy-anything-play-it-now, 31-27 over Tycoon with 7/5/9-fame closing turns. The kit is real but rides on three specific cards.',
  ranger: 'Off-station income won in 2p; collapsed at 4p (linear income, stripped board).',
  tycoon: 'WOODEN SPOON: 0-4 Swiss, 2-9 campaign. Bank-3 alone is too slow; the structural problem surfaced in R4 — T2 stacks top out at 4cr, so the 5+/7+ purchase-fame thresholds need T3/L5 access that tempo captains deny. The bank bridges nothing. BUFF SHIPPED (Dec 2026): +1 credit at turn start, bank unchanged at 3 — no arena games on the new kit yet.',
  veteran: 'Swiss 3-1 (2nd place). Give-refund aggro works as a hybrid; dormant vs blockers (blocked gives refund NOTHING — ruled in play). R4 showed the P1 version of its pattern: refuse the bare cross, then Arms Deal → give → Raider Ambush for +9 and cross at 32 — margin-crossing neutralized the Ranger\'s reply (+5 only). The captain is mid; the player pattern (deep chains + cross timing) is what wins.',
  strategist: 'Won without using its kit — draw-filter rarely mattered; needs a look. Swiss R4: produced the exact historical +9 reply turn and still lost 26-26 on tiebreak — its kept Forbidden Artifact -2 was the whole margin. The textbook victim of both the laundering question and the hazards-held tiebreak.',
  daredevil: 'Swiss R1 (vs Pirate): the kit is REAL under fire — clears ran net-profitable; loses to hazard BLOAT. R2-R3: TWO WINS (27-26, 32-21) with ZERO career kit triggers — pure install-velocity + snipes + margin-managed crossing. The kit question is settled: vs passive tables the captain is blank; every seat-brain across 3 games converged on a self-activating hook (pull/clear hazards from deck or discard profitably).',
  scrapper: 'Verdict AMENDED in R4: with an outlet actually on the board (Cargo Jettison finally appeared) the trash engine minted ~5cr/turn off 2⚡ — the kit is availability-gated, not weak. But R2-R3\'s two zero-outlet games stand: no other captain\'s kit can roll a blank at setup. Fix candidates unchanged: innate cheaper trash (2⚡), or a starting outlet card in place of one Supply Check.',
  pirate: 'BY DESIGN unhinged (user ruling). Swiss 3-1 (27-12, 28-4, 26-9, then 4-26). The counter finally exists and it\'s "be strictly faster": the Wanderer held it to 4 fame (R4 title fight) via turn-1 Countermeasures + never co-locating — the Pirate needs hazards IN HAND for ranged 3⚡ gives and got none. vs slower captains the oppression stands: banked Cores = 1⚡ gives, 9-give turns = +14, hazard burial. 2p identity is binary; per-turn give-fame cap remains the lever if that binariness warps casual play. RULED (Dec 2026): unchanged. A Dec 2026 human-vs-AI playtest also flagged that the Pirate\'s unlimited Weapons was dead in the UI (fixed, commit c540007) and that 2p vs a passive AI target is miserable for both sides.',
};
const STRATEGY_NOTES: Array<[string, string]> = [
  ['Mission rush', 'Best record (2 wins + the 4p blowout). Chained completions + treadmill replacements outpace everything when power income keeps up; stalls without power cards (turn-5 droughts).'],
  ['Install engine', 'Compounding per-turn income; the 33-fame 4p game. Needs early credit tempo; power caps are the soft limit.'],
  ['Deep rush / explorer', 'Banked power → adjacent deep missions produced the campaign\'s burst turns (+11 twice). Reveals are a public good at 3p+.'],
  ['Economy / purchase-fame', 'Geographically gated: dead without 5+cr cards in reach. Spike turns (trophies + Intimidation + banking) are the working version; banking alone is not.'],
  ['Hazard aggro', 'Taxes leaders effectively at 3p (dead-heat finish); blocked hard by Countermeasures pre-nerf; chase costs cripple it vs mobile targets.'],
  ['Hazard-tolerant (clear-payoff)', 'Structurally dormant — opponents simply don\'t feed it. Deterrence value only.'],
];

// ─── Static math ─────────────────────────────────────────────────────────────
type Pow = Record<string, number | undefined>;
const sumPow = (p?: Pow) => p ? Object.values(p).reduce((a: number, b) => a + (b ?? 0), 0) : 0;

function missionStatics(m: Mission) {
  const req = sumPow(m.requirements as Pow);
  const rd: any = m.rewardData ?? {};
  const refundPower = (rd.powerChoice ?? 0) + sumPow(rd.power) + (rd.powerAmount ?? 0);
  const credits = rd.credits ?? 0;
  const net = Math.max(1, req - refundPower);
  return { req, refundPower, credits, net, famePerNet: m.fame / net };
}

function cardStatics(c: ActionCard) {
  const ed: any = c.effectData ?? {};
  const id: any = c.installData ?? {};
  const playPower = sumPow(ed.power) + (ed.powerChoice ?? 0);
  const playValue = playPower + (ed.credits ?? 0) * 0.9 + (ed.draw ?? 0) * 0.8 + (ed.moves ?? 0) * 0.9;
  const installIncome = sumPow(id.power) + (id.powerChoice ?? 0) + (id.credits ?? 0) * 0.9 + (id.draw ?? 0) * 0.8 + (id.moves ?? 0) * 0.9;
  const specialPlay = Object.keys(ed).some(k => !['power', 'powerChoice', 'credits', 'draw', 'moves'].includes(k));
  const specialInstall = Object.keys(id).some(k => !['power', 'powerChoice', 'credits', 'draw', 'moves'].includes(k));
  const purchaseFame = c.fame ?? 0;
  // On-paper rate: play value now + ~2.5 turns of install income (minus install cost),
  // + purchase fame weighted heavily (fame is the win condition), per credit spent.
  const installNet = installIncome > 0 ? installIncome * 2.5 - (c.installCost ?? 0) * 0.5 : 0;
  const rate = (Math.max(playValue, 0) + Math.max(installNet, 0) + purchaseFame * 2 + (specialPlay || specialInstall ? 1 : 0)) / Math.max(1, c.cost);
  return { playPower, playValue, installIncome, specialPlay, specialInstall, purchaseFame, rate };
}

function gradeByQuantile(values: number[], v: number): string {
  const sorted = [...values].sort((a, b) => a - b);
  const pct = sorted.indexOf(v) / Math.max(1, sorted.length - 1);
  if (pct >= 0.9) return 'S';
  if (pct >= 0.7) return 'A';
  if (pct >= 0.4) return 'B';
  if (pct >= 0.15) return 'C';
  return 'D';
}

// ─── Transcript mining ───────────────────────────────────────────────────────
interface GameRecord {
  dir: string;
  turns: number;
  margin: number;          // winner fame − runner-up fame
  winnerSeat: number;      // 1-based seat (state.players order)
  triggerName: string | null;   // who crossed 25 first (endGameTriggeredBy)
  replyWin: boolean | null;     // true = a reply turn overturned the trigger player
  players: Array<{ name: string; captain: string; fame: number; missions: number; placement: number; winner: boolean }>;
}
const cardBuys: Record<string, { w: number; l: number }> = {};
const cardPlays: Record<string, { w: number; l: number }> = {};
const missionDone: Record<string, { count: number; byWinner: number; totalFame: number }> = {};
const hazardGiven: Record<string, number> = {};
let hazardBlocks = 0;
const captainRecord: Record<string, { games: number; wins: number; placements: number[] }> = {};
const games: GameRecord[] = [];

function mineArchives() {
  if (!fs.existsSync(ARENA_DIR)) return;
  const dirs = fs.readdirSync(ARENA_DIR).filter(d => {
    const p = path.join(ARENA_DIR, d);
    return fs.statSync(p).isDirectory() && fs.existsSync(path.join(p, 'final-state.json'));
  });
  for (const dir of dirs) {
    const state = JSON.parse(fs.readFileSync(path.join(ARENA_DIR, dir, 'final-state.json'), 'utf8'));
    if (!state.gameOver) continue;
    const ranked = [...state.players].sort((a: any, b: any) => b.fame - a.fame);
    const trigger = state.endGameTriggeredBy ?? null;
    const rec: GameRecord = {
      dir,
      turns: state.turn ?? 0,
      margin: ranked[0].fame - (ranked[1]?.fame ?? 0),
      winnerSeat: state.players.findIndex((p: any) => p.id === ranked[0].id) + 1,
      triggerName: trigger?.name ?? null,
      replyWin: trigger ? ranked[0].id !== trigger.id : null,
      players: [],
    };
    const winnersByName: Record<string, boolean> = {};
    state.players.forEach((p: any) => {
      const placement = ranked.findIndex(r => r.id === p.id) + 1;
      const winner = placement === 1;
      winnersByName[p.name] = winner;
      const capId = p.captain?.id ?? 'unknown';
      captainRecord[capId] ??= { games: 0, wins: 0, placements: [] };
      captainRecord[capId].games++;
      if (winner) captainRecord[capId].wins++;
      captainRecord[capId].placements.push(placement);
      rec.players.push({ name: p.name, captain: capId, fame: p.fame, missions: (p.completedMissions ?? []).length, placement, winner });
    });
    games.push(rec);

    // Mission completions + hazard events from the engine log
    for (const l of state.log ?? []) {
      const msg: string = l.message ?? '';
      let m = msg.match(/^(\S+) completed "([^"]+)" \(\+(\d+) Fame\)/);
      if (m) {
        const entry = (missionDone[m[2]] ??= { count: 0, byWinner: 0, totalFame: 0 });
        entry.count++;
        entry.totalFame += parseInt(m[3], 10);
        if (winnersByName[m[1]]) entry.byWinner++;
        continue;
      }
      m = msg.match(/^(\S+) gave (\S+) a hazard: (.+)$/);
      if (m) { hazardGiven[m[3].trim()] = (hazardGiven[m[3].trim()] ?? 0) + 1; continue; }
      if (/blocks the hazard!/.test(msg)) hazardBlocks++;
    }

    // Buys & plays from the transcript (both `act` labels and `do` steps)
    const tPath = path.join(ARENA_DIR, dir, 'transcript.jsonl');
    if (!fs.existsSync(tPath)) continue;
    for (const line of fs.readFileSync(tPath, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      let e: any; try { e = JSON.parse(line); } catch { continue; }
      const who = winnersByName[e.actor] ? 'w' : 'l';
      const text: string = e.label ?? e.step ?? '';
      let title: string | undefined; let kind: 'buy' | 'play' | undefined;
      let m = text.match(/^BUY\+INSTALL (.+?) →/) ?? text.match(/^BUY (.+?) \(/);
      if (m) { title = m[1]; kind = 'buy'; }
      else if (text.startsWith('buyinstall:') || text.startsWith('buy:')) { title = text.split(':')[1]; kind = 'buy'; }
      else if ((m = text.match(/^PLAY (.+?) —/))) { title = m[1]; kind = 'play'; }
      else if (text.startsWith('play:')) { title = text.split(':')[1]; kind = 'play'; }
      if (!title || !kind) continue;
      title = title.trim();
      const bucket = kind === 'buy' ? cardBuys : cardPlays;
      bucket[title] ??= { w: 0, l: 0 };
      bucket[title][who]++;
    }
  }
}

// ─── Report ──────────────────────────────────────────────────────────────────
function fmt(n: number, d = 1): string { return n.toFixed(d); }

function generate(): string {
  mineArchives();
  const L: string[] = [];
  const today = new Date().toISOString().slice(0, 10);
  L.push(`# Rust Bucket Rising — Tier List (generated ${today})`);
  L.push('');
  L.push(`Sources: static math over the data files, plus ${games.length} archived reasoning playtest`);
  L.push('games (Claude seat-brains, Nov 2026 campaign) mined for buys/plays/completions, plus');
  L.push('curated findings from those games. Regenerate with `npx tsx sim/tierlist.ts` after any');
  L.push('balance change. Small-sample caveat: reasoning counts are directional, not statistics.');
  L.push('');

  // Captains
  L.push('## Captains (reasoning games only — AI winrates are invalid for captains)');
  L.push('');
  L.push('| Captain | Record (W-G) | Avg placement | Notes |');
  L.push('|---|---|---|---|');
  const capRows = CAPTAINS.map(c => {
    const r = captainRecord[c.id] ?? { games: 0, wins: 0, placements: [] };
    const avgPl = r.placements.length ? r.placements.reduce((a, b) => a + b, 0) / r.placements.length : NaN;
    return { c, r, avgPl };
  }).sort((a, b) => (a.avgPl || 9) - (b.avgPl || 9));
  for (const { c, r, avgPl } of capRows) {
    L.push(`| ${c.name} | ${r.wins}-${r.games} | ${isNaN(avgPl) ? '—' : fmt(avgPl, 2)} | ${CAPTAIN_NOTES[c.id] ?? ''} |`);
  }
  L.push('');

  // Missions
  L.push('## Missions (static fame-per-net-⚡ + reasoning completions)');
  L.push('');
  L.push('Net ⚡ = printed requirement minus unconditional ⚡ refunds. Gear/trophy ongoing value is');
  L.push('NOT in the number — see notes. Sorted by fame per net ⚡ (the rush metric); Grade S = most');
  L.push('undercosted for raw fame. Completion counts are confounded by visibility: near-zone (L1)');
  L.push('missions are revealed from turn 1, so high counts there measure access, not strength.');
  L.push('');
  L.push('| Mission | Zone | Fame | Req ⚡ | Refund ⚡ | Fame/net⚡ | Done (by winner) | Grade | Notes |');
  L.push('|---|---|---|---|---|---|---|---|---|');
  const mRows = ALL_MISSIONS.map(m => ({ m, s: missionStatics(m) }))
    .sort((a, b) => b.s.famePerNet - a.s.famePerNet);
  const mVals = mRows.map(r => r.s.famePerNet);
  for (const { m, s } of mRows) {
    const d = missionDone[m.title];
    const done = d ? `${d.count} (${d.byWinner})` : '0';
    const rewardNote = m.rewardType !== 'bolt' ? `${m.rewardType}: ${m.reward}. ` : (s.credits ? `+${s.credits}cr. ` : '');
    L.push(`| ${m.title} | ${m.zone} | ${m.fame} | ${s.req} | ${s.refundPower} | ${fmt(s.famePerNet, 2)} | ${done} | ${gradeByQuantile(mVals, s.famePerNet)} | ${rewardNote}${MISSION_FLAGS[m.title] ?? ''} |`);
  }
  L.push('');

  // Cards
  L.push('## Action cards (static rate + reasoning usage)');
  L.push('');
  L.push('Rate = (play value + ~2.5 turns of install income + 2×purchase-fame + special bonus) / cost —');
  L.push('a transparent on-paper heuristic; the Buys/Plays columns are winner(loser) counts across the');
  L.push('reasoning games and carry more signal where they exist. Grades are per-tier quantiles of Rate,');
  L.push('overridden by campaign evidence where noted.');
  L.push('');
  for (const tier of [1, 2, 3]) {
    const cards = ALL_ACTION_CARDS.filter(c => c.tier === tier);
    const rows = cards.map(c => ({ c, s: cardStatics(c) })).sort((a, b) => b.s.rate - a.s.rate);
    const vals = rows.map(r => r.s.rate);
    L.push(`### Tier ${tier}`);
    L.push('');
    L.push('| Card | Cost | ★ | Play | Install/turn | Rate | Buys W(L) | Plays W(L) | Grade | Notes |');
    L.push('|---|---|---|---|---|---|---|---|---|---|');
    for (const { c, s } of rows) {
      const b = cardBuys[c.title]; const p = cardPlays[c.title];
      const buys = b ? `${b.w}(${b.l})` : '—';
      const plays = p ? `${p.w}(${p.l})` : '—';
      const play = `${s.playValue > 0 ? fmt(s.playValue) : ''}${s.specialPlay ? '*' : ''}` || '—';
      const inst = c.installCost !== undefined ? `${s.installIncome > 0 ? fmt(s.installIncome) : ''}${s.specialInstall ? '*' : ''}` || '—' : 'n/a';
      L.push(`| ${c.title} | ${c.cost} | ${s.purchaseFame || ''} | ${play} | ${inst} | ${fmt(s.rate, 2)} | ${buys} | ${plays} | ${gradeByQuantile(vals, s.rate)} | ${CARD_FLAGS[c.title] ?? ''} |`);
    }
    L.push('');
  }
  L.push('`*` = has special text beyond raw rates (see card). Starter cards: ' +
    STARTING_CARDS.map(c => `${c.title} ×${c.copies}`).join(', ') +
    ` — ${CARD_FLAGS['Supply Check'] ?? ''}`);
  L.push('');

  // Hazards
  L.push('## Hazards');
  L.push('');
  L.push('| Hazard | Copies | Held effect | Clear cost | Given (campaign) | Notes |');
  L.push('|---|---|---|---|---|---|');
  for (const h of HAZARD_CARDS) {
    L.push(`| ${h.title} | ${h.copies} | ${h.effect} | ${h.clearCondition} | ${hazardGiven[h.title] ?? 0} | ${HAZARD_FLAGS[h.title] ?? ''} |`);
  }
  L.push('');
  L.push(`Campaign totals: ${Object.values(hazardGiven).reduce((a, b) => a + b, 0)} hazards given, ${hazardBlocks} blocked.`);
  L.push('');

  // Strategies
  L.push('## Strategies (reasoning campaign verdicts)');
  L.push('');
  for (const [name, note] of STRATEGY_NOTES) L.push(`- **${name}** — ${note}`);
  L.push('');

  // Pacing & seats — the numbers the campaign tracked by hand (reply turns,
  // closer-seat wins, game length), aggregated from every archived game.
  L.push('## Pacing & seats (reasoning games)');
  L.push('');
  L.push('Reply-turn overturn = the player who crossed 25 first did NOT win (someone later in the');
  L.push('round out-scored them on the reply). Seat reads here are confounded by board luck in');
  L.push('unseeded games — for clean seat evidence use `arena init --seed N` mirrored pairs');
  L.push('(same board, seats swapped) and compare the pair.');
  L.push('');
  L.push('| Players | Games | Avg turns | Avg winning fame | Avg margin | Wins by seat | Reply-turn overturns |');
  L.push('|---|---|---|---|---|---|---|');
  const byCount = new Map<number, GameRecord[]>();
  for (const g of games) {
    const n = g.players.length;
    byCount.set(n, [...(byCount.get(n) ?? []), g]);
  }
  for (const [n, gs] of [...byCount.entries()].sort((a, b) => a[0] - b[0])) {
    const avg = (f: (g: GameRecord) => number) => gs.reduce((a, g) => a + f(g), 0) / gs.length;
    const seatWins = Array.from({ length: n }, (_, i) => gs.filter(g => g.winnerSeat === i + 1).length);
    const withTrigger = gs.filter(g => g.replyWin !== null);
    const overturns = withTrigger.filter(g => g.replyWin).length;
    L.push(`| ${n}p | ${gs.length} | ${fmt(avg(g => g.turns))} | ${fmt(avg(g => g.players.find(p => p.winner)!.fame))} | ${fmt(avg(g => g.margin))} | ${seatWins.map((w, i) => `P${i + 1}:${w}`).join(' ')} | ${overturns}/${withTrigger.length} |`);
  }
  L.push('');
  const close = games.filter(g => g.margin <= 2);
  const closeWithTrigger = close.filter(g => g.replyWin !== null);
  const closeOverturns = closeWithTrigger.filter(g => g.replyWin).length;
  L.push(`Close games (margin ≤ 2): ${close.length} of ${games.length}; reply turns overturned the`);
  L.push(`trigger player in ${closeOverturns}/${closeWithTrigger.length} of those — the "closer seat" effect lives in close games.`);
  L.push('');

  L.push('## Games in this dataset');
  L.push('');
  for (const g of games) {
    const line = g.players.sort((a, b) => a.placement - b.placement)
      .map(p => `${p.name} ${p.fame}`).join(', ');
    const pace = g.turns ? ` — ${g.turns}T, margin ${g.margin}${g.replyWin === true ? ', reply overturn' : ''}` : '';
    L.push(`- \`${g.dir}\`: ${line}${pace}`);
  }
  L.push('');
  return L.join('\n');
}

fs.writeFileSync(OUT_FILE, generate());
console.log(`Wrote ${OUT_FILE}`);
console.log(`Games mined: ${games.length}`);
