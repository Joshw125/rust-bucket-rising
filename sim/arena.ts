/**
 * Rust Bucket Rising — Agent Arena
 *
 * A move-by-move driver for the real GameEngine, designed so an external brain
 * (me + subagents) can play a full game. Game state is persisted to JSON between
 * CLI invocations, so each call is stateless: load -> act -> save.
 *
 * Legality is delegated entirely to the engine via trial-dispatch on a throwaway
 * clone (loadState), so the menu only ever offers moves the engine accepts —
 * including all hazard gating, affordability, location checks, etc.
 *
 * Usage:
 *   npx tsx sim/arena.ts init [cap1,cap2,...] [--seed N]   # new game (default: veteran,tycoon)
 *   npx tsx sim/arena.ts view                       # current player's POV + public-events digest + legal menu
 *   npx tsx sim/arena.ts act <index> [opts]         # apply menu choice #index
 *   npx tsx sim/arena.ts do <step> [<step> ...]     # intent steps (grammar below)
 *   npx tsx sim/arena.ts log [N]                    # last N public log entries (default 25)
 *   npx tsx sim/arena.ts auto [N]                   # auto-play N decisions (validation)
 *   npx tsx sim/arena.ts state                      # dump raw saved state path
 *
 * Variance control: `--seed N` makes setup deterministic AND persists the PRNG
 * stream (sim/.arena/rng.json), so seed + action sequence replays exactly. For a
 * MIRRORED PAIR, re-init with the captain list reversed and the same seed: the
 * board (markets, missions, hazard order) is identical, only the seats swap.
 * Legality probes never consume the stream. Unseeded init = Math.random as before.
 *
 * Information model: `view` opens with a "SINCE YOUR LAST VIEW" digest of the
 * engine log (the public multiplayer log: buys, completions, hazards, reveals) so
 * an agent sees what opponents did between its turns — same info a human has.
 *
 * act options:
 *   --alloc w=2,c=1,e=0,l=0   # required for PLAY_CARD of a powerChoice card (sum must match)
 *   --system <weapons|computers|engines|logistics>   # override INSTALL target system
 *   --note "free text"        # reasoning, recorded in the transcript
 *
 * do grammar (one step per arg):
 *   play:Title[:w=1,c=1]        install:Title[:system]    buy:Title    buyinstall:Title[:system]
 *   complete[:credits|power|system]   complete:<loc>[:hint]   # loc = adjacent # via Remote Ops
 *   move:fwd|back               activate:system[:abilityIndex]   reveal:stackIndex
 *   clear:HazardTitle           buyfame    end
 *   reallocate:<from>:<to>[:<amount>]   # USE_CAPTAIN_ABILITY (Technologist, up to 2⚡)
 *   useinstall:<system>[:gear][:payload]  # USE_INSTALL_ABILITY on that slot's install (or gear)
 *     payload by ability kind:
 *       reallocate (Remote Uplink / System Check gear):  w>c[=1][,e>l=1]   (default: 1⚡ lowest→highest)
 *       moveToPlayerLocation (Pursuit Drive):            player name or id
 *       weaponsToCredits (Intimidation):                 amount (default: max)
 *       discardForPower (Scrap Furnace):                 hand card title (default: first starter)
 *   buy/buyinstall search every card of every revealed stack here — and every station
 *   with Market Insider installed. clear:X with a discard-cost hazard auto-pays with
 *   the first hand cards; use `act` on the forceDiscard pending to pick exactly.
 *
 * Pending decisions (menu enumerates all choices; `do` auto-resolves with defaults):
 *   reallocatePower · chooseDiscardPile · giveHazardUpTo · buyDestination ·
 *   clearOwnHazardFree · installChoice · draw3keep1 (Strategist keeps 2) ·
 *   forceDiscard (incl. hazard clear-cost payment) ·
 *   blockHazard (Countermeasures reaction — ALWAYS halts: the DEFENDER's brain
 *   answers via view/act, choosing which card to pitch or declining the block) ·
 *   keepCards (Quartermaster/Stasis Locker cleanup — ALWAYS halts: pick cards to
 *   keep one at a time, null to stop; kept cards count toward the drawn-up hand)
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

import { GameEngine } from '../shared/engine/GameEngine.js';
import { CAPTAINS, getCaptainById } from '../shared/data/captains.js';
import { ALL_ACTION_CARDS } from '../shared/data/cards.js';
import { SYSTEMS, SYSTEM_CONFIG, STATION_LOCATIONS, ZONE_MAP } from '../shared/data/constants.js';
import type {
  GameState,
  GameAction,
  Player,
  SystemType,
  CardInstance,
  ActionCard,
  MissionInstance,
  PowerAllocation,
  PowerReallocation,
  InstallActivatedAbility,
} from '../shared/types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIR = path.join(__dirname, '.arena');
const STATE_FILE = path.join(DIR, 'state.json');
const TRANSCRIPT_FILE = path.join(DIR, 'transcript.jsonl');
const RNG_FILE = path.join(DIR, 'rng.json');
const SEEN_FILE = path.join(DIR, 'seen.json');

// ─── Seeded RNG (variance control) ───────────────────────────────────────────
// `init --seed N` makes setup deterministic (market stacks, mission layout, deck
// shuffles) and persists the PRNG stream across CLI calls, so the same seed + the
// same action sequence replays the same game. Mirrored pair = same seed, captains
// swapped: identical board, seats reversed. Only REAL dispatches consume the
// stream — trial-dispatch legality probes keep using Math.random, so how many
// moves get enumerated can never shift the game's randomness.

function mulberry32Next(s: number): { v: number; s: number } {
  const t = (s + 0x6D2B79F5) >>> 0;
  let r = t;
  r = Math.imul(r ^ (r >>> 15), r | 1);
  r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
  return { v: ((r ^ (r >>> 14)) >>> 0) / 4294967296, s: t };
}

function readRng(): { seed: number; state: number } | null {
  try { return JSON.parse(fs.readFileSync(RNG_FILE, 'utf-8')); } catch { return null; }
}

/** Run fn with Math.random swapped for the persisted seeded stream (no-op when unseeded). */
function withRng<T>(fn: () => T): T {
  const rng = readRng();
  if (!rng) return fn();
  const orig = Math.random;
  let s = rng.state >>> 0;
  Math.random = () => { const n = mulberry32Next(s); s = n.s; return n.v; };
  try { return fn(); }
  finally {
    Math.random = orig;
    fs.writeFileSync(RNG_FILE, JSON.stringify({ seed: rng.seed, state: s }));
  }
}

// Experiment toggles (sim/.arena/config.json). revealMissions: show all board missions'
// full details in `view` even before they're visited (tests the "blindness" lever).
function readConfig(): { revealMissions: boolean } {
  try { return { revealMissions: false, ...JSON.parse(fs.readFileSync(path.join(DIR, 'config.json'), 'utf-8')) }; }
  catch { return { revealMissions: false }; }
}

const SYS_ABBR: Record<SystemType, string> = { weapons: 'W', computers: 'C', engines: 'E', logistics: 'L' };
const SYS_FROM_ABBR: Record<string, SystemType> = { w: 'weapons', c: 'computers', e: 'engines', l: 'logistics' };

// ─── Persistence ──────────────────────────────────────────────────────────────

function ensureDir() { if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true }); }

function saveState(state: GameState) {
  ensureDir();
  fs.writeFileSync(STATE_FILE, JSON.stringify(state));
}

function loadEngine(): GameEngine {
  if (!fs.existsSync(STATE_FILE)) {
    console.error('No game in progress. Run: npx tsx sim/arena.ts init');
    process.exit(1);
  }
  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8')) as GameState;
  const engine = new GameEngine([{ name: 'tmp', captain: CAPTAINS[0] }]);
  engine.loadState(state);
  return engine;
}

// A reusable throwaway engine for trial-dispatch legality checks.
let _probe: GameEngine | null = null;
function isLegal(state: GameState, action: GameAction): boolean {
  if (!_probe) _probe = new GameEngine([{ name: 'probe', captain: CAPTAINS[0] }]);
  _probe.loadState(JSON.parse(JSON.stringify(state)));
  try {
    return _probe.dispatch(action) === true;
  } catch {
    return false;
  }
}

// ─── Legal-move enumeration ─────────────────────────────────────────────────────

interface Move {
  action: GameAction;
  label: string;
  needsAlloc?: number; // PLAY_CARD powerChoice amount that must be supplied via --alloc
}

function cardEffectText(c: CardInstance): string {
  const a = c as ActionCard & { effect?: string };
  return a.effect ?? '';
}

function powerChoiceOf(c: CardInstance): number {
  const ed = (c as any).effectData;
  return ed?.powerChoice ?? 0;
}

// ─── v4 helpers ───────────────────────────────────────────────────────────────

/** True if any installed card sets the given boolean installData flag (mirrors engine.hasInstallFlag). */
function hasInstallFlag(player: Player, flag: string): boolean {
  return SYSTEMS.some(s => {
    const inst = (player.installations as any)[s];
    return inst && inst.type === 'action' && inst.installData?.[flag];
  });
}

interface ActivatedSource {
  system: SystemType;
  source: 'installation' | 'gear';
  title: string;
  instanceId: string;
  activated: InstallActivatedAbility;
}

/** Every activated install/gear ability on this ship (mirrors engine.getActivatedSource). */
function activatedSources(player: Player): ActivatedSource[] {
  const out: ActivatedSource[] = [];
  for (const s of SYSTEMS) {
    const inst = (player.installations as any)[s];
    if (inst && inst.type === 'action' && inst.installData?.activated) {
      out.push({ system: s, source: 'installation', title: inst.title, instanceId: inst.instanceId, activated: inst.installData.activated });
    }
    const gear = (player.gearInstallations as any)?.[s];
    if (gear?.rewardData?.activated) {
      out.push({ system: s, source: 'gear', title: gear.title, instanceId: gear.instanceId, activated: gear.rewardData.activated });
    }
  }
  return out;
}

function usesLeft(player: Player, src: ActivatedSource): number | undefined {
  if (src.activated.usesPerTurn === undefined) return undefined; // unlimited
  return src.activated.usesPerTurn - ((player.usedInstallAbilities ?? {})[src.instanceId] ?? 0);
}

function enumerateTopLevel(state: GameState, player: Player): Move[] {
  const moves: Move[] = [];
  const at = player.location;
  const atStation = (STATION_LOCATIONS as readonly number[]).includes(at);

  // Plays
  for (const c of player.hand) {
    if (c.type === 'hazard') continue;
    const pc = powerChoiceOf(c);
    const action: GameAction = { type: 'PLAY_CARD', cardInstanceId: c.instanceId };
    if (isLegal(state, action)) {
      moves.push({
        action,
        label: `PLAY ${c.title}${cardEffectText(c) ? ` — ${cardEffectText(c)}` : ''}`,
        needsAlloc: pc > 0 ? pc : undefined,
      });
    }
  }

  // Installs (native system)
  for (const c of player.hand) {
    if (c.type !== 'action') continue;
    const ac = c as ActionCard & { instanceId: string };
    if (ac.installCost === undefined) continue;
    const sys = (ac.system ?? 'weapons') as SystemType;
    const action: GameAction = { type: 'INSTALL_CARD', cardInstanceId: c.instanceId, targetSystem: sys };
    if (isLegal(state, action)) {
      moves.push({ action, label: `INSTALL ${c.title} → ${sys} (cost ${ac.installCost}) — ${ac.installEffect ?? ''}` });
    }
  }

  // Complete mission here — and at adjacent locations with Remote Ops installed
  {
    const action: GameAction = { type: 'COMPLETE_MISSION' };
    if (isLegal(state, action)) {
      const m = state.trackMissions[at]?.mission;
      moves.push({ action, label: `COMPLETE MISSION${m ? ` "${m.title}" (+${m.fame} fame)` : ''}` });
    }
    if (hasInstallFlag(player, 'completeAdjacentMissions')) {
      for (const loc of [at - 1, at + 1]) {
        if (loc < 1 || loc > 6) continue;
        const adj: GameAction = { type: 'COMPLETE_MISSION', location: loc };
        if (isLegal(state, adj)) {
          const m = state.trackMissions[loc]?.mission;
          moves.push({ action: adj, label: `COMPLETE ADJACENT MISSION @L${loc} (Remote Ops)${m ? ` "${m.title}" (+${m.fame} fame)` : ''}` });
        }
      }
    }
  }

  // Moves
  for (const dir of [1, -1] as const) {
    const action: GameAction = { type: 'MOVE', direction: dir };
    if (isLegal(state, action)) {
      moves.push({ action, label: `MOVE ${dir > 0 ? 'forward' : 'back'} → location ${at + dir}` });
    }
  }

  // Market: reveal stacks here; buy / buy+install ANY card of a revealed stack (v4
  // market rule). With Market Insider installed, also shop every other station remotely.
  const shoppable: number[] = atStation ? [at] : [];
  if (hasInstallFlag(player, 'buyFromAnyStation')) {
    for (const st of STATION_LOCATIONS as readonly number[]) if (!shoppable.includes(st)) shoppable.push(st);
  }
  for (const st of shoppable) {
    const remote = st !== at;
    const tag = remote ? ` @stn${st} (Market Insider)` : '';
    const stacks = state.marketStacks[st as 1 | 3 | 5] ?? [];
    stacks.forEach((stack: any, stackIndex: number) => {
      if (!stack.revealed) {
        const action: GameAction = { type: 'REVEAL_STACK', station: st as 1 | 3 | 5, stackIndex };
        if (isLegal(state, action)) moves.push({ action, label: `REVEAL market stack #${stackIndex}${tag}` });
        return;
      }
      const seen = new Set<string>();
      (stack.cards as (ActionCard & { instanceId: string })[]).forEach((card, cardIndex) => {
        if (seen.has(card.title)) return; // identical copies: offer the first only
        seen.add(card.title);
        const buy: GameAction = { type: 'BUY_CARD', stackIndex, cardIndex, ...(remote ? { station: st as 1 | 3 | 5 } : {}) };
        if (isLegal(state, buy)) {
          moves.push({ action: buy, label: `BUY ${card.title}${tag} (cost ${card.cost}, T${card.tier}, ${card.system}) — ${card.effect}` });
        }
        if (card.installCost !== undefined) {
          const sys = (card.system ?? 'weapons') as SystemType;
          const bi: GameAction = { type: 'BUY_AND_INSTALL', stackIndex, cardIndex, targetSystem: sys, ...(remote ? { station: st as 1 | 3 | 5 } : {}) };
          if (isLegal(state, bi)) {
            moves.push({ action: bi, label: `BUY+INSTALL ${card.title}${tag} → ${sys} (cost ${card.cost}+${card.installCost}) — ${card.installEffect ?? ''}` });
          }
        }
      });
    });
  }

  // Fame card at this station (buyable VP)
  {
    const fameAction: GameAction = { type: 'BUY_FAME_CARD' };
    if (isLegal(state, fameAction)) {
      const slot = (state as any).fameMarket?.[at];
      moves.push({ action: fameAction, label: `BUY FAME CARD: ${slot?.card?.title ?? ''} (cost ${slot?.card?.cost}) — +${slot?.card?.fame} Fame [${slot?.remaining} left]` });
    }
  }

  // System abilities
  for (const sys of SYSTEMS) {
    const abilities = SYSTEM_CONFIG[sys].abilities;
    abilities.forEach((ab, abilityIndex) => {
      const action: GameAction = { type: 'ACTIVATE_SYSTEM', system: sys, abilityIndex };
      if (isLegal(state, action)) {
        // Show the DISCOUNTED cost (Weapons Core etc.), matching what the engine charges
        let realCost = ab.cost;
        if (sys === 'weapons') {
          for (const s2 of SYSTEMS) {
            const disc = ((player.installations as any)[s2]?.installData)?.weaponsAbilityDiscount;
            if (disc) realCost = Math.max(1, realCost - disc);
          }
        }
        moves.push({ action, label: `ACTIVATE ${sys} (cost ${realCost}⚡) — ${ab.description}` });
      }
    });
  }

  // v4: activated install/gear abilities (USE_INSTALL_ABILITY)
  for (const src of activatedSources(player)) {
    const left = usesLeft(player, src);
    if (left !== undefined && left <= 0) continue;
    const base = { type: 'USE_INSTALL_ABILITY' as const, system: src.system, source: src.source };
    const name = `${src.title}${src.source === 'gear' ? ' [gear]' : ''}`;
    const usesTag = left === undefined ? '' : ` [${left} use${left > 1 ? 's' : ''} left]`;
    switch (src.activated.kind) {
      case 'reallocate': {
        const budget = src.activated.amount ?? 1;
        for (const from of SYSTEMS) {
          if (player.currentPower[from] <= 0) continue;
          for (const to of SYSTEMS) {
            if (to === from) continue;
            const amount = Math.min(budget, player.currentPower[from]);
            const action: GameAction = { ...base, reallocations: [{ from, to, amount }] };
            if (isLegal(state, action)) {
              moves.push({ action, label: `USE ${name}: reallocate ${amount}⚡ ${from} → ${to}${usesTag}` });
            }
          }
        }
        break;
      }
      case 'moveToPlayerLocation': {
        for (const t of state.players) {
          if (t.id === player.id || t.location === player.location) continue;
          const action: GameAction = { ...base, targetPlayerId: t.id };
          if (isLegal(state, action)) {
            moves.push({ action, label: `USE ${name}: jump to ${t.name} @L${t.location}${usesTag}` });
          }
        }
        break;
      }
      case 'weaponsToCredits': {
        const max = Math.min(src.activated.amount ?? 2, player.currentPower.weapons);
        for (let amt = 1; amt <= max; amt++) {
          const action: GameAction = { ...base, convertAmount: amt };
          if (isLegal(state, action)) {
            moves.push({ action, label: `USE ${name}: convert ${amt}⚡ Weapons → ${amt} credit${amt > 1 ? 's' : ''}${usesTag}` });
          }
        }
        break;
      }
      case 'discardForPower': {
        for (const c of player.hand) {
          const action: GameAction = { ...base, discardCardInstanceId: c.instanceId };
          if (isLegal(state, action)) {
            moves.push({ action, label: `USE ${name}: discard ${c.title}${c.type === 'hazard' ? ' (hazard)' : ''} → +${src.activated.amount ?? 1}⚡ (choice)${usesTag}` });
          }
        }
        break;
      }
    }
  }

  // v4: captain reallocate (USE_CAPTAIN_ABILITY — Technologist)
  {
    const budget = player.captain.ability.reallocatePerTurn;
    if (budget && !player.usedCaptainReallocate) {
      for (const from of SYSTEMS) {
        if (player.currentPower[from] <= 0) continue;
        for (const to of SYSTEMS) {
          if (to === from) continue;
          const amount = Math.min(budget, player.currentPower[from]);
          const action: GameAction = { type: 'USE_CAPTAIN_ABILITY', reallocations: [{ from, to, amount }] };
          if (isLegal(state, action)) {
            moves.push({ action, label: `CAPTAIN ${player.captain.name}: reallocate ${amount}⚡ ${from} → ${to} (once/turn)` });
          }
        }
      }
    }
  }

  // Clear hazards in hand
  for (const c of player.hand) {
    if (c.type !== 'hazard') continue;
    const action: GameAction = { type: 'CLEAR_HAZARD', hazardInstanceId: c.instanceId };
    if (isLegal(state, action)) {
      moves.push({ action, label: `CLEAR HAZARD ${c.title} — ${(c as any).clearCondition ?? ''}` });
    }
  }

  // End turn is always available
  moves.push({ action: { type: 'END_TURN' }, label: 'END TURN' });
  return moves;
}

// Enumerate the discrete choices for the active pending action. The decision
// belongs to pendingAction.playerId — not always the current player (interaction
// pendings like forceDiscard/choosePowerLoss are resolved by the TARGET).
function enumeratePending(state: GameState, currentPlayer: Player): Move[] {
  const p = state.pendingAction!;
  const player = state.players.find(pl => pl.id === p.playerId) ?? currentPlayer;
  const d: any = p.data ?? {};
  const rp = (choice: unknown, label: string): Move => ({ action: { type: 'RESOLVE_PENDING', choice }, label });
  const moves: Move[] = [];

  const systemsWithPower = SYSTEMS.filter(s => player.currentPower[s] > 0);
  const installedSystems = SYSTEMS.filter(s => (player.installations as any)[s]);

  switch (p.type) {
    case 'revealHazards':
      return [rp(null, 'Acknowledge revealed hazards')];

    case 'powerAllocation': {
      // Engine expects a PowerAllocation OBJECT here (a bare string silently
      // granted nothing before the engine added coercion — keep sending the object).
      const amt = d.powerAmount ?? 1;
      for (const s of SYSTEMS) {
        const alloc = { weapons: 0, computers: 0, engines: 0, logistics: 0, [s]: amt };
        moves.push(rp(alloc, `Put +${amt}⚡ into ${s} (${player.currentPower[s]} → ${Math.min(player.maxPower[s], player.currentPower[s] + amt)})`));
      }
      return moves;
    }
    case 'missionReward': {
      const amt = d.powerAmount ?? 1;
      for (const s of SYSTEMS) {
        const label = d.rewardType === 'gear' && !amt
          ? `Install the gear in your ${s} slot${player.gearInstallations?.[s] ? ' (replaces current gear)' : ''}`
          : `Put +${amt}⚡ into ${s} (${player.currentPower[s]} → ${Math.min(player.maxPower[s], player.currentPower[s] + amt)})`;
        moves.push(rp(s, label));
      }
      return moves;
    }

    case 'missionRewardChoice': {
      const choices = d.mission?.rewardData?.choice ?? [];
      choices.forEach((ch: any, i: number) => moves.push(rp(i, `Reward option ${i}: ${JSON.stringify(ch)}`)));
      if (moves.length === 0) moves.push(rp(0, 'Take reward'));
      return moves;
    }

    case 'targetPlayer': {
      const ids: number[] = d.targetPlayerIds && d.targetPlayerIds.length
        ? d.targetPlayerIds
        : state.players.filter(pl => pl.id !== player.id
            && (d.source !== 'giveHazardAtLocation' || pl.location === player.location)).map(pl => pl.id);
      for (const id of ids) {
        const t = state.players.find(pl => pl.id === id)!;
        moves.push(rp(id, `Target ${t.name} (fame ${t.fame}, loc ${t.location})`));
      }
      moves.push(rp(-1, 'Cancel / no target'));
      return moves;
    }

    case 'moveOtherPlayer': {
      const ids: number[] = d.targetPlayerIds ?? state.players.filter(pl => pl.id !== player.id).map(pl => pl.id);
      for (const id of ids) {
        const t = state.players.find(pl => pl.id === id)!;
        for (const dir of [-1, 1]) moves.push(rp({ targetId: id, direction: dir }, `Move ${t.name} ${dir > 0 ? 'forward' : 'back'}`));
      }
      if (moves.length === 0) moves.push(rp({ targetId: -1, direction: 1 }, 'No valid target'));
      return moves;
    }

    case 'draw3keep1': {
      const cards: CardInstance[] = d.cards ?? [];
      const keepCount = d.amount ?? 1;
      if (keepCount <= 1) {
        cards.forEach((c, i) => moves.push(rp(i, `Keep ${c.title}`)));
      } else {
        // Strategist: draw 4 keep 2 — choice is an ARRAY of indices
        const combos = kCombinations(cards.map((_, i) => i), Math.min(keepCount, cards.length));
        for (const combo of combos) {
          moves.push(rp(combo, `Keep ${combo.map(i => cards[i].title).join(' + ')}`));
        }
      }
      if (moves.length === 0) moves.push(rp(0, 'Keep card'));
      return moves;
    }

    case 'trashCard': {
      const trashable = d.source === 'hand' ? player.hand
        : d.source === 'discard' ? player.discard
        : [...player.hand, ...player.played, ...player.discard];
      for (const c of trashable) moves.push(rp(c.instanceId, `Trash ${c.title}${c.type === 'hazard' ? ' (hazard)' : ''}`));
      if (!d.mandatory) moves.push(rp(null, 'Skip (trash nothing)'));
      if (moves.length === 0) moves.push(rp(null, 'Nothing to trash'));
      return moves;
    }

    case 'forceDiscard': {
      const amount = d.amount ?? 1;
      // Hazard clear-cost payment: any hand card EXCEPT the hazard being cleared.
      // Regular interaction discards: non-hazard hand cards.
      const clearingId = d.interactionType === 'hazardClearDiscard' ? d.card?.instanceId : undefined;
      const hand = clearingId
        ? player.hand.filter(c => c.instanceId !== clearingId)
        : player.hand.filter(c => c.type !== 'hazard');
      if (amount === 1) {
        for (const c of hand) moves.push(rp(c.instanceId, `Discard ${c.title}${c.type === 'hazard' ? ' (hazard)' : ''}`));
        if (hand.length === 0) moves.push(rp(null, 'Nothing to discard'));
      } else {
        // Multi-discard: choice is an ARRAY of instanceIds. Enumerate combinations (capped).
        const combos = kCombinations(hand, Math.min(amount, hand.length)).slice(0, 20);
        for (const combo of combos) {
          moves.push(rp(combo.map(c => c.instanceId), `Discard ${combo.map(c => c.title).join(' + ')}`));
        }
        if (combos.length === 0) moves.push(rp(hand.map(c => c.instanceId), `Discard all ${hand.length} (not enough cards)`));
      }
      return moves;
    }

    case 'chooseOpponentDiscard': {
      const oh: CardInstance[] = d.opponentHand ?? [];
      for (const c of oh) moves.push(rp(c.instanceId, `Make them discard ${c.title}`));
      if (oh.length === 0) moves.push(rp(null, 'Opponent hand empty'));
      return moves;
    }

    case 'choosePowerLoss': {
      for (const s of systemsWithPower) moves.push(rp(s, `Lose 1⚡ from ${s} (now ${player.currentPower[s]})`));
      if (moves.length === 0) moves.push(rp('weapons', 'No power to lose'));
      return moves;
    }

    case 'forceUninstall':
    case 'chooseOpponentInstall': {
      const targetId = d.targetPlayerId;
      const owner = p.type === 'chooseOpponentInstall'
        ? state.players.find(pl => pl.id === targetId)
        : player;
      const sysList = owner ? SYSTEMS.filter(s => (owner.installations as any)[s]) : installedSystems;
      for (const s of sysList) {
        const card = (owner!.installations as any)[s];
        moves.push(rp(s, `${p.type === 'forceUninstall' ? 'Return your' : 'Uninstall their'} ${s}: ${card?.title ?? ''}`));
      }
      if (moves.length === 0) moves.push(rp('weapons', 'No installations'));
      return moves;
    }

    case 'interactionChoice':
      return [rp('uninstall', 'Uninstall one of their cards'), rp('discard', 'Make them discard')];

    case 'mayDiscardToDraw':
      return [rp(true, 'Yes — discard 1 to draw 1'), rp(false, 'No')];

    case 'maySwapHandDiscard':
      return [rp(true, 'Yes — swap a hand card with a discard card'), rp(false, 'No')];

    case 'hazardClearPower': {
      const count = d.powerAmount ?? 2;
      const avail = systemsWithPower;
      // enumerate combinations of `count` systems
      const combos = kCombinations(avail, Math.min(count, avail.length));
      for (const combo of combos) {
        const alloc: any = { weapons: 0, computers: 0, engines: 0, logistics: 0 };
        for (const s of combo) alloc[s] = 1;
        moves.push(rp(alloc, `Spend 1⚡ each from: ${combo.join(', ')}`));
      }
      if (moves.length === 0) moves.push(rp({ weapons: 0, computers: 0, engines: 0, logistics: 0 }, 'Not enough power'));
      return moves;
    }

    case 'selectSwapDiscard': {
      const src = d.source === 'hand' ? player.hand.filter(c => c.type !== 'hazard') : player.discard;
      for (const c of src) moves.push(rp(c.instanceId, `Select ${c.title}`));
      if (src.length === 0) moves.push(rp(null, 'None available'));
      return moves;
    }

    // ── v4 pendings ────────────────────────────────────────────────────────

    case 'reallocatePower': {
      // Remote Uplink play: choice = PowerReallocation[] (or null to skip)
      const budget = d.amount ?? 1;
      moves.push(rp(null, 'Skip (no reallocation)'));
      for (const from of SYSTEMS) {
        if (player.currentPower[from] <= 0) continue;
        for (const to of SYSTEMS) {
          if (to === from) continue;
          const amount = Math.min(budget, player.currentPower[from]);
          moves.push(rp([{ from, to, amount }], `Reallocate ${amount}⚡ ${from} → ${to}`));
        }
      }
      return moves;
    }

    case 'chooseDiscardPile': {
      // Echo Engine: choice = playerId whose discard TOP to copy (or null to skip)
      const ids: number[] = d.targetPlayerIds ?? state.players
        .filter(pl => pl.discard.length > 0 && pl.discard[pl.discard.length - 1].type !== 'hazard')
        .map(pl => pl.id);
      for (const id of ids) {
        const t = state.players.find(pl => pl.id === id)!;
        const top = t.discard[t.discard.length - 1];
        moves.push(rp(id, `Copy ${top?.title ?? '(empty)'} from ${t.name}'s discard`));
      }
      moves.push(rp(null, 'Skip (copy nothing)'));
      return moves;
    }

    case 'giveHazardUpTo': {
      // Chain Reaction: choice = playerId to hit (or null to stop). Engine re-prompts
      // while targets+hazards remain; data.remaining / alreadyTargeted track progress.
      const already: number[] = d.alreadyTargeted ?? [];
      const ids: number[] = (d.targetPlayerIds ?? state.players.filter(pl => pl.id !== player.id).map(pl => pl.id))
        .filter((id: number) => !already.includes(id));
      for (const id of ids) {
        const t = state.players.find(pl => pl.id === id)!;
        const bonus = d.powerPerHazard ? ` (+${d.powerPerHazard}⚡ to you)` : '';
        moves.push(rp(id, `Give hazard to ${t.name} @L${t.location}${bonus} [${d.remaining ?? 1} left]`));
      }
      moves.push(rp(null, 'Stop giving hazards'));
      return moves;
    }

    case 'buyDestination': {
      // Express Lane / Refit Contract: where does the bought card go?
      const dests: Array<'deck' | 'discard' | 'hand'> = d.destinations ?? ['discard'];
      const title = d.boughtCard?.title ?? d.cardTitle ?? 'card';
      const desc: Record<string, string> = { deck: 'on TOP of deck (draw it soon)', hand: 'to HAND (usable now)', discard: 'to discard (normal)' };
      for (const dest of dests) moves.push(rp(dest, `Put ${title} ${desc[dest] ?? dest}`));
      return moves;
    }

    case 'clearOwnHazardFree': {
      // Salvage Rig play: choice = hazard instanceId to clear free (or null to skip)
      for (const c of player.hand) {
        if (c.type !== 'hazard') continue;
        moves.push(rp(c.instanceId, `Clear ${c.title} for FREE — ${(c as any).effect}`));
      }
      moves.push(rp(null, 'Skip (clear nothing)'));
      return moves;
    }

    case 'blockHazard': {
      // Discount Countermeasures reaction — the DEFENDER decides: discard a card
      // to block the incoming hazard, or decline and take it.
      const what = d.hazardTitle ? `${d.hazardTitle}` : 'the incoming hazard (face-down)';
      for (const c of player.hand) {
        if (c.type === 'hazard') continue;
        moves.push(rp(c.instanceId, `BLOCK ${what}: discard ${c.title} (${d.cardTitle ?? 'Countermeasures'})`));
      }
      moves.push(rp(null, `DECLINE — take ${what}`));
      return moves;
    }

    case 'keepCards': {
      // Quartermaster / Stasis Locker at cleanup: pick cards to keep one at a
      // time (the pending stays up while slots remain), or stop keeping.
      const keptIds = (d as any).keptIds ?? [];
      const remaining = d.remaining ?? 0;
      for (const c of player.hand) {
        if (keptIds.includes(c.instanceId)) continue;
        moves.push(rp(c.instanceId, `KEEP ${c.title} through cleanup (${remaining} slot${remaining !== 1 ? 's' : ''} left)`));
      }
      moves.push(rp(null, keptIds.length > 0 ? 'DONE keeping — discard the rest & draw' : 'Keep nothing — normal cleanup'));
      return moves;
    }

    case 'installChoice': {
      // Efficient Routing install: choice = index into the install's installChoice options
      let options: any[] | undefined;
      for (const s of SYSTEMS) {
        const inst = (player.installations as any)[s];
        if (inst && inst.type === 'action' && inst.title === d.cardTitle) options = inst.installData?.installChoice;
      }
      (options ?? []).forEach((opt, i) => moves.push(rp(i, `${d.cardTitle} option ${i}: ${JSON.stringify(opt)}`)));
      if (moves.length === 0) moves.push(rp(0, `Take ${d.cardTitle ?? 'install'} option 0`));
      return moves;
    }

    default:
      return [rp(null, `Resolve pending (${p.type})`)];
  }
}

function kCombinations<T>(arr: T[], k: number): T[][] {
  if (k <= 0) return [[]];
  if (k > arr.length) return [];
  const [head, ...rest] = arr;
  const withHead = kCombinations(rest, k - 1).map(c => [head, ...c]);
  const withoutHead = kCombinations(rest, k);
  return [...withHead, ...withoutHead];
}

function enumerate(state: GameState, player: Player): Move[] {
  return state.pendingAction ? enumeratePending(state, player) : enumerateTopLevel(state, player);
}

// ─── POV serialization ──────────────────────────────────────────────────────────

function fmtPower(p: any): string {
  return SYSTEMS.map(s => `${SYS_ABBR[s]}:${p[s]}`).join(' ');
}

function missionLine(m: MissionInstance): string {
  const req = SYSTEMS.filter(s => (m.requirements as any)[s]).map(s => `${SYS_ABBR[s]}${(m.requirements as any)[s]}`).join('+');
  return `"${m.title}" [${m.zone}] need ${req} → +${m.fame} fame, ${m.rewardType}: ${m.reward}`;
}

function renderPOV(state: GameState, player: Player, moves: Move[], digest: string[] = []): string {
  const cfg = readConfig();
  const L: string[] = [];
  L.push('═══════════════════════════════════════════════════════════════');
  L.push(`TURN ${state.turn} · phase ${state.phase} · ${player.name}'s decision  (victory at 25 fame)`);
  L.push('═══════════════════════════════════════════════════════════════');
  if (digest.length) { L.push(...digest); L.push(''); }

  // Self
  L.push(`YOU: ${player.name} [${player.captain.name}] — ${player.captain.effect}`);
  L.push(`  Fame ${player.fame} | Credits ${player.credits} | Location ${player.location} (${ZONE_MAP[player.location]}) | Power ${fmtPower(player.currentPower)} | Free moves available: ${player.movesRemaining ?? 0}`);
  const installs = SYSTEMS.filter(s => (player.installations as any)[s])
    .map(s => `${s}=${(player.installations as any)[s].title}`);
  const gears = SYSTEMS.filter(s => (player.gearInstallations as any)?.[s])
    .map(s => `${s}=${(player.gearInstallations as any)[s].title}`);
  const trophies = ((player as any).trophies ?? []).map((t: any) => `${t.title} (${t.reward})`);
  L.push(`  Installs: ${installs.length ? installs.join(', ') : '(none)'}${gears.length ? ` | Gear: ${gears.join(', ')}` : ''}${trophies.length ? ` | Trophies: ${trophies.join(', ')}` : ''} | Hand ${player.hand.length} | Deck ${player.deck.length} | Discard ${player.discard.length} | Hazards in cards ${player.hazardsInDeck ?? 0}`);

  // v4: activated abilities + captain reallocate + install perks
  {
    const acts = activatedSources(player).map(src => {
      const left = usesLeft(player, src);
      return `${src.title}${src.source === 'gear' ? ' [gear]' : ''} (${src.activated.kind}${left === undefined ? ', unlimited' : `, ${left} left`})`;
    });
    if (acts.length) L.push(`  Activated abilities: ${acts.join(' · ')}`);
    const reallocBudget = player.captain.ability.reallocatePerTurn;
    if (reallocBudget) {
      L.push(`  Captain reallocate: up to ${reallocBudget}⚡ — ${player.usedCaptainReallocate ? 'USED this turn' : 'available'}`);
    }
    const perks: string[] = [];
    if (hasInstallFlag(player, 'buyFromAnyStation')) perks.push('Market Insider: buy at ANY station remotely');
    if (hasInstallFlag(player, 'completeAdjacentMissions')) perks.push('Remote Ops: complete missions at adjacent locations');
    if (hasInstallFlag(player, 'peekAdjacentMissions')) perks.push('Survey Probes: adjacent face-down missions visible below');
    if (perks.length) L.push(`  Perks: ${perks.join(' · ')}`);
  }

  // Hand
  L.push('  Hand:');
  for (const c of player.hand) {
    if (c.type === 'hazard') {
      L.push(`    · [HAZARD] ${c.title} — ${(c as any).effect} (clear: ${(c as any).clearCondition})`);
    } else {
      const ac = c as ActionCard;
      const inst = ac.installCost !== undefined ? ` {installable ${ac.installCost}: ${ac.installEffect}}` : '';
      L.push(`    · ${c.title} — ${cardEffectText(c)}${inst}`);
    }
  }

  // Board missions (revealed only)
  L.push('  Board missions:');
  for (let loc = 1; loc <= 6; loc++) {
    const tm = state.trackMissions[loc];
    const here = loc === player.location ? ' ←you' : '';
    const station = (STATION_LOCATIONS as readonly number[]).includes(loc) ? ' [station]' : '';
    const peeked = !tm?.revealed && hasInstallFlag(player, 'peekAdjacentMissions') && Math.abs(loc - player.location) === 1;
    if (tm?.mission && (tm.revealed || cfg.revealMissions || peeked)) {
      const tag = tm.revealed ? '' : peeked ? ' (peeked via Survey Probes — still face-down)' : ' (not yet visited — travel here to complete)';
      L.push(`    L${loc}${station}: ${missionLine(tm.mission)}${tag}${here}`);
    } else if (tm && !tm.revealed) {
      L.push(`    L${loc}${station}: (mission hidden — reveal by visiting)${here}`);
    } else {
      L.push(`    L${loc}${station}: (empty)${here}`);
    }
  }

  // Markets: current station, plus every station with Market Insider installed.
  // v4 rule: ANY card of a revealed stack is buyable, so list the whole stack.
  {
    const marketStations: number[] = (STATION_LOCATIONS as readonly number[]).includes(player.location) ? [player.location] : [];
    if (hasInstallFlag(player, 'buyFromAnyStation')) {
      for (const st of STATION_LOCATIONS as readonly number[]) if (!marketStations.includes(st)) marketStations.push(st);
    }
    for (const stn of marketStations) {
      L.push(`  Market @ station ${stn}${stn !== player.location ? ' (remote — Market Insider)' : ''}:`);
      const stacks = (state.marketStacks as any)[stn] ?? [];
      stacks.forEach((st: any, i: number) => {
        if (!st.revealed) { L.push(`    stack#${i}: (unrevealed)`); return; }
        if (st.cards.length === 0) { L.push(`    stack#${i}: (empty)`); return; }
        const counts = new Map<string, { card: any; n: number }>();
        for (const c of st.cards) {
          const e = counts.get(c.title);
          if (e) e.n++; else counts.set(c.title, { card: c, n: 1 });
        }
        const parts = [...counts.values()].map(({ card: c, n }) => {
          const inst = c.installCost !== undefined ? `, install +${c.installCost}` : '';
          const instFx = c.installEffect ? ` [install: ${c.installEffect}]` : '';
          return `${c.title}${n > 1 ? ` ×${n}` : ''} (buy ${c.cost}${inst}, T${c.tier}, ${c.system}) — ${c.effect}${instFx}`;
        });
        L.push(`    stack#${i}: ${parts.join(' | ')}`);
      });
      const fameSlot = (state as any).fameMarketEnabled ? (state as any).fameMarket?.[stn] : undefined;
      if (fameSlot && fameSlot.card) {
        L.push(`    FAME CARD: ${fameSlot.card.title} — ${fameSlot.card.cost}cr → +${fameSlot.card.fame} Fame [${fameSlot.remaining} left]`);
      }
    }
  }

  // Opponents (public info only)
  L.push('  Opponents:');
  for (const o of state.players) {
    if (o.id === player.id) continue;
    const oInstalls = SYSTEMS.filter(s => (o.installations as any)[s]).map(s => (o.installations as any)[s].title);
    const oGears = SYSTEMS.filter(s => (o.gearInstallations as any)?.[s]).map(s => (o.gearInstallations as any)[s].title);
    const pub = [...oInstalls, ...oGears];
    L.push(`    ${o.name} [${o.captain.name}] — Fame ${o.fame} | Loc ${o.location} | Power ${fmtPower(o.currentPower)} | Hand ${o.hand.length} | Hazards ${o.hazardsInDeck ?? 0}${pub.length ? ` | Installed: ${pub.join(', ')}` : ''}`);
  }

  // Pending action context
  if (state.pendingAction) {
    const pp = state.players.find(pl => pl.id === state.pendingAction!.playerId);
    const who = pp && pp.id !== player.id ? ` — decided by ${pp.name}` : '';
    L.push(`  ⏳ PENDING DECISION: ${state.pendingAction.type}${state.pendingAction.data?.cardTitle ? ` (${state.pendingAction.data.cardTitle})` : ''}${who}`);
  }

  // Menu
  L.push('───────────────────────────────────────────────────────────────');
  L.push('LEGAL MOVES:');
  moves.forEach((m, i) => {
    const alloc = m.needsAlloc ? `  ⟨needs --alloc summing to ${m.needsAlloc}⟩` : '';
    L.push(`  [${i}] ${m.label}${alloc}`);
  });
  L.push('───────────────────────────────────────────────────────────────');
  L.push(`Act with:  npx tsx sim/arena.ts act <index> [--alloc w=..,c=..,e=..,l=..] [--system sys] [--note "why"]`);
  return L.join('\n');
}

// ─── Commands ───────────────────────────────────────────────────────────────────

function parseAlloc(s: string | undefined): PowerAllocation | undefined {
  if (!s) return undefined;
  const alloc: any = { weapons: 0, computers: 0, engines: 0, logistics: 0 };
  for (const part of s.split(',')) {
    const [k, v] = part.split('=');
    const sys = SYS_FROM_ABBR[k.trim().toLowerCase()] ?? (SYSTEMS.includes(k.trim() as SystemType) ? k.trim() as SystemType : undefined);
    if (sys) alloc[sys] = parseInt(v, 10) || 0;
  }
  return alloc;
}

function getFlag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function cmdInit(args: string[]) {
  const seedStr = getFlag(args, '--seed');
  const positional = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--seed');
  const capArg = positional[0];
  let capIds: string[];
  if (capArg) {
    capIds = capArg.split(',').map(s => s.trim());
  } else {
    capIds = ['veteran', 'tycoon'];
  }
  const players = capIds.map((id, i) => {
    const captain = getCaptainById(id);
    if (!captain) { console.error(`Unknown captain "${id}". Options: ${CAPTAINS.map(c => c.id).join(', ')}`); process.exit(1); }
    return { name: `P${i + 1}_${captain!.name}`, captain: captain! };
  });
  ensureDir();
  // Seed the RNG stream BEFORE construction so setup shuffles come from it; an
  // unseeded init clears any old stream so it doesn't leak into the new game.
  if (seedStr !== undefined) {
    const seed = parseInt(seedStr, 10);
    if (Number.isNaN(seed)) { console.error(`--seed must be an integer (got "${seedStr}")`); process.exit(1); }
    fs.writeFileSync(RNG_FILE, JSON.stringify({ seed, state: seed >>> 0 }));
  } else if (fs.existsSync(RNG_FILE)) {
    fs.unlinkSync(RNG_FILE);
  }
  const engine = withRng(() => new GameEngine(players));
  saveState(engine.getState());
  // Every player has "seen" the setup log; digests start from each one's first look.
  const seen0: Record<string, number> = {};
  for (const p of engine.getState().players) seen0[p.name] = engine.getState().log.length;
  fs.writeFileSync(SEEN_FILE, JSON.stringify(seen0));
  fs.writeFileSync(TRANSCRIPT_FILE, JSON.stringify({
    meta: 'init', captains: capIds, seed: seedStr !== undefined ? parseInt(seedStr, 10) : null, at: new Date().toISOString(),
  }) + '\n');
  console.log(`Initialized game: ${players.map(p => p.name).join(' vs ')}${seedStr !== undefined ? `  (seed ${seedStr} — mirror with: init ${[...capIds].reverse().join(',')} --seed ${seedStr})` : ''}`);
  cmdView();
}

// ─── Public-events digest ─────────────────────────────────────────────────────
// The engine log is the multiplayer-shared (public) log, so every entry is fair
// information for every player. `view` shows what landed in it since this
// player's previous view — buys, completions, hazards, reveals by opponents —
// the same picture a human at the table has. `log [N]` browses it manually.

function readSeen(): Record<string, number> {
  try { return JSON.parse(fs.readFileSync(SEEN_FILE, 'utf-8')); } catch { return {}; }
}

function digestFor(state: GameState, playerName: string): string[] {
  const seen = readSeen();
  const from = seen[playerName] ?? 0;
  const fresh = state.log.slice(from);
  seen[playerName] = state.log.length;
  ensureDir();
  fs.writeFileSync(SEEN_FILE, JSON.stringify(seen));
  if (fresh.length === 0) return [];
  const CAP = 40;
  const shown = fresh.slice(-CAP);
  const L: string[] = ['  📰 SINCE YOUR LAST VIEW (public log):'];
  if (fresh.length > CAP) L.push(`    … ${fresh.length - CAP} earlier events truncated (see: log ${fresh.length})`);
  for (const l of shown) L.push(`    [T${l.turn}] ${l.message}`);
  return L;
}

function cmdLog(args: string[]) {
  const n = parseInt(args[0], 10) || 25;
  const state = loadEngine().getState();
  for (const l of state.log.slice(-n)) console.log(`[T${l.turn}] ${l.message}`);
}

function cmdView() {
  const engine = loadEngine();
  const state = engine.getState();
  if (state.gameOver) { printGameOver(state); return; }
  // A pending decision is rendered from ITS owner's POV (blockHazard, forceDiscard,
  // choosePowerLoss belong to the defender) — their hand, their choices, no leak of
  // the acting player's private info to the deciding seat.
  const pov = (state.pendingAction
    ? state.players.find(pl => pl.id === state.pendingAction!.playerId)
    : undefined) ?? state.players[state.currentPlayerIndex];
  const moves = enumerate(state, pov);
  console.log(renderPOV(state, pov, moves, digestFor(state, pov.name)));
}

function cmdAct(args: string[]) {
  const index = parseInt(args[0], 10);
  if (Number.isNaN(index)) { console.error('Usage: act <index> [--alloc ..] [--system ..] [--note ..]'); process.exit(1); }
  const note = getFlag(args, '--note');
  const allocStr = getFlag(args, '--alloc');
  const systemOverride = getFlag(args, '--system') as SystemType | undefined;

  const engine = loadEngine();
  const state = engine.getState();
  const player = state.players[state.currentPlayerIndex];
  // A pending resolution is credited to the pending's OWNER (the defender on
  // blockHazard/forceDiscard), not the player whose turn it happens to be.
  const actorName = (state.pendingAction
    ? state.players.find(pl => pl.id === state.pendingAction!.playerId)?.name
    : undefined) ?? player.name;
  const moves = enumerate(state, player);
  if (index < 0 || index >= moves.length) { console.error(`Index out of range (0..${moves.length - 1}).`); process.exit(1); }

  const chosen = moves[index];
  let action = chosen.action;

  // PLAY_CARD powerChoice → attach allocation
  if (chosen.needsAlloc) {
    const alloc = parseAlloc(allocStr);
    if (!alloc) { console.error(`This move needs --alloc summing to ${chosen.needsAlloc} (e.g. --alloc e=${chosen.needsAlloc}).`); process.exit(1); }
    const sum = SYSTEMS.reduce((a, s) => a + (alloc as any)[s], 0);
    if (sum !== chosen.needsAlloc) { console.error(`--alloc sums to ${sum}, must be ${chosen.needsAlloc}.`); process.exit(1); }
    action = { ...(action as any), powerAllocation: alloc };
  }
  // INSTALL / BUY_AND_INSTALL → optional system override
  if (systemOverride && (action.type === 'INSTALL_CARD' || action.type === 'BUY_AND_INSTALL')) {
    action = { ...(action as any), targetSystem: systemOverride };
  }
  // powerAllocation pending + --alloc → SPLIT allocation overrides the all-in-one menu pick
  if (!chosen.needsAlloc && allocStr && state.pendingAction?.type === 'powerAllocation') {
    const amt = (state.pendingAction.data as any)?.powerAmount ?? 1;
    const alloc = parseAlloc(allocStr);
    const sum = alloc ? SYSTEMS.reduce((a, s) => a + (alloc as any)[s], 0) : -1;
    if (!alloc || sum !== amt) { console.error(`--alloc must sum to ${amt} (e.g. --alloc w=1,c=${Math.max(0, amt - 1)}).`); process.exit(1); }
    action = { type: 'RESOLVE_PENDING', choice: alloc } as any;
  }

  const ok = withRng(() => engine.dispatch(action));
  if (!ok) { console.error(`Engine REJECTED action: ${JSON.stringify(action)}. (State unchanged.)`); process.exit(1); }

  const newState = engine.getState();
  saveState(newState);

  // Transcript
  ensureDir();
  const actor = newState.players.find(p => p.name === actorName);
  fs.appendFileSync(TRANSCRIPT_FILE, JSON.stringify({
    turn: state.turn, actor: actorName, label: chosen.label, action,
    note: note ?? null,
    after: actor ? { fame: actor.fame, credits: actor.credits, location: actor.location, power: actor.currentPower } : null,
  }) + '\n');

  // Show recent log + next view
  const recent = newState.log.slice(-6).map(l => `   · ${l.message}`).join('\n');
  console.log(`✓ ${actorName}: ${chosen.label}${note ? `  (note: ${note})` : ''}`);
  if (recent) console.log(recent);
  console.log('');
  viewOrHandoff(actorName);
}

/** Print the full POV only while the same player is still deciding; once the turn
 *  has passed, print a public handoff line instead (no opponent hand/menu leak). */
function viewOrHandoff(actorName: string) {
  const state = loadEngine().getState();
  if (state.gameOver) { printGameOver(state); return; }
  const current = state.players[state.currentPlayerIndex];
  if (current.name === actorName) { cmdView(); return; }
  console.log(`— Turn passed to ${current.name} (turn ${state.turn}). Public: ` +
    state.players.map(p => `${p.name} fame ${p.fame}, loc ${p.location}`).join(' | '));
}

function printGameOver(state: GameState) {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('GAME OVER');
  const ranked = [...state.players].sort((a, b) => b.fame - a.fame);
  ranked.forEach((p, i) => console.log(`  ${i === 0 ? '🏆' : '  '} ${p.name} [${p.captain.name}] — ${p.fame} fame (${p.completedMissions?.length ?? 0} missions)`));
  console.log(`  Ended turn ${state.turn}${state.winner ? `, winner: ${state.winner.name}` : ''}`);
  console.log('═══════════════════════════════════════════════════════════════');
}

// Auto-play with a trivial policy (validation only): prefer completing missions,
// else first productive move, else end turn. Not a real AI — just exercises the loop.
function cmdAuto(args: string[]) {
  const maxDecisions = parseInt(args[0], 10) || 400;
  const engine = loadEngine();
  let decisions = 0;
  let endsInARow = 0;
  let lastSig = '';
  let sigRepeat = 0;
  while (decisions < maxDecisions) {
    const state = engine.getState();
    if (state.gameOver) break;
    const player = state.players[state.currentPlayerIndex];
    const moves = enumerate(state, player);

    // policy: complete > buy/install > play (non-alloc) > activate > move-forward > reveal > end
    const pick = (pred: (m: Move) => boolean) => moves.findIndex(pred);
    let idx = pick(m => m.action.type === 'COMPLETE_MISSION');
    if (idx < 0) idx = pick(m => (m.action.type === 'BUY_CARD' || m.action.type === 'BUY_AND_INSTALL'));
    if (idx < 0) idx = pick(m => m.action.type === 'PLAY_CARD' && !m.needsAlloc);
    if (idx < 0) idx = pick(m => m.action.type === 'PLAY_CARD'); // alloc card
    if (idx < 0) idx = pick(m => m.action.type === 'RESOLVE_PENDING');
    if (idx < 0) idx = pick(m => m.action.type === 'ACTIVATE_SYSTEM');
    if (idx < 0) idx = pick(m => m.action.type === 'REVEAL_STACK');
    if (idx < 0) idx = pick(m => m.action.type === 'MOVE' && (m.action as any).direction === 1);
    if (idx < 0) idx = pick(m => m.action.type === 'END_TURN');
    if (idx < 0) idx = 0;

    let action = moves[idx].action;
    if (moves[idx].needsAlloc) {
      const alloc: any = { weapons: 0, computers: 0, engines: 0, logistics: 0 };
      alloc.engines = moves[idx].needsAlloc; // dump into engines
      action = { ...(action as any), powerAllocation: alloc };
    }
    const sig = `${state.currentPlayerIndex}|${state.turn}|${state.pendingAction?.type ?? '-'}|${action.type}`;
    if (sig === lastSig) { sigRepeat++; } else { sigRepeat = 0; lastSig = sig; }
    if (sigRepeat > 25) {
      console.error(`LOOP: repeating ${sig} (chosen: ${moves[idx].label}). hand=${player.hand.length} power=${JSON.stringify(player.currentPower)} pendingData=${JSON.stringify(state.pendingAction?.data ?? null)}`);
      break;
    }
    endsInARow = action.type === 'END_TURN' ? endsInARow + 1 : 0;
    const turnBefore = state.turn;
    const ok = withRng(() => engine.dispatch(action));
    decisions++;
    if (!ok) {
      console.error(`STUCK: engine rejected ${JSON.stringify(action)} at turn ${state.turn}, phase ${state.phase}, pending ${state.pendingAction?.type ?? 'none'}`);
      break;
    }
    const after = engine.getState();
    if (action.type === 'END_TURN' && after.turn === turnBefore && !after.pendingAction && after.players[after.currentPlayerIndex].id === player.id) {
      console.error(`STUCK: END_TURN did not advance (turn ${after.turn}, phase ${after.phase})`);
      break;
    }
    if (endsInARow > state.players.length * 3 && after.turn > 60) break; // stall guard
  }
  saveState(engine.getState());
  const s = engine.getState();
  console.log(`Auto-played ${decisions} decisions. turn=${s.turn} gameOver=${s.gameOver}`);
  console.log(`Fame: ${s.players.map(p => `${p.name}=${p.fame}`).join(', ')}`);
  if (s.gameOver) printGameOver(s);
}

// Resolve any pending sub-decisions automatically, guided by an optional hint
// (e.g. reward preference "credits"/"power"/a system name). Defaults are sensible.
/** Returns true when a decision needs the player (do-loop halts and surfaces it). */
function resolvePendings(engine: GameEngine, hint?: string, actorIndex?: number, reallocHint?: PowerReallocation[], srcType?: string): boolean {
  let guard = 0;
  while (engine.getState().pendingAction && guard++ < 30) {
    const state = engine.getState();
    // After END_TURN the pending may belong to the NEXT player (turn-start power
    // choices etc.) — leave it for them to see in their own `view`.
    if (actorIndex !== undefined && state.currentPlayerIndex !== actorIndex) break;
    const player = state.players[state.currentPlayerIndex];
    const p = state.pendingAction!;
    // A block decision belongs to the DEFENDER, never the acting player — always
    // halt and surface it so the other seat's brain decides (view names them).
    if (p.type === 'blockHazard') return true;
    // keepCards (Quartermaster/Stasis Locker cleanup) is a real hand-shaping
    // decision — halt so the acting brain picks instead of auto-resolving.
    if (p.type === 'keepCards') return true;
    const choices = enumeratePending(state, player);
    let pick = choices[0];

    if (p.type === 'reallocatePower' && reallocHint) {
      const ok2 = engine.dispatch({ type: 'RESOLVE_PENDING', choice: reallocHint } as any);
      if (ok2) { console.log(`  (reallocated per payload)`); reallocHint = undefined; continue; }
      // fall through to default on rejection
    }
    if (p.type === 'draw3keep1') {
      // Keep default: prefer a power card over a Supply Check
      pick = choices.find(c => /(Cheap Battery|Basic Engines)/.test(c.label))
        ?? choices.find(c => !/Supply Check/.test(c.label))
        ?? pick;
    } else if (p.type === 'forceDiscard') {
      // Discard-payment default: Supply Checks first, then other starters, then
      // any non-hazard; a hazard only as the very last resort (discarding one
      // wastes the chance to clear it properly).
      pick = choices.find(c => /Supply Check/.test(c.label))
        ?? choices.find(c => /(Cheap Battery|Basic Engines)/.test(c.label))
        ?? choices.find(c => !/hazard/i.test(c.label))
        ?? pick;
    } else if (p.type === 'trashCard' && !p.data?.mandatory) {
      // A trash the player PAID for (3⚡ Logistics ability) is a deliberate pick —
      // surface it instead of guessing. Card-rider mayTrash keeps the safe default.
      if (srcType === 'ACTIVATE_ABILITY') return true;
      // Optional trash default: a held hazard first (dumping one is ~always right),
      // then thin a Supply Check, else skip (never auto-trash batteries/engines).
      pick = choices.find(c => /Trash .*(hazard)/i.test(c.label))
        ?? choices.find(c => /Trash Supply Check/.test(c.label))
        ?? choices.find(c => c.label.startsWith('Skip'))
        ?? pick;
    } else if (p.type === 'missionRewardChoice') {
      const wantCredits = hint === 'credits';
      const found = choices.find(c => /Credits|credit/.test(c.label) === wantCredits);
      if (found && hint) pick = found;
    } else if (p.type === 'missionReward' || p.type === 'powerAllocation') {
      // These are the "your choice" decisions (gear slot, +N⚡ choose-a-system from
      // trophies/gear/buy triggers). A usable hint resolves them; otherwise HALT and
      // hand the decision to the player instead of guessing — the physical game asks.
      // 'credits'/'power' are reward-TYPE hints, not system hints ('credits' must not parse as c=computers)
      const sysHint = hint && hint !== 'credits' && hint !== 'power' ? hint : undefined;
      const sys = sysHint ? (SYS_FROM_ABBR[sysHint[0]?.toLowerCase()] ?? (SYSTEMS.includes(sysHint as SystemType) ? sysHint as SystemType : undefined)) : undefined;
      const found = sys ? choices.find(c => c.label.includes(sys)) : undefined;
      if (!found) return true;
      pick = found;
    }
    const ok = engine.dispatch(pick.action);
    if (ok) { console.log(`  (auto-resolved ${p.type}: ${pick.label})`); }
    else { console.error(`  (pending ${p.type}: could not resolve, picking null)`); engine.dispatch({ type: 'RESOLVE_PENDING', choice: null }); }
  }
  return false;
}

// Best-effort explanation for why the engine rejected a step, so brains don't waste turns.
function rejectReason(state: GameState, player: Player, action: GameAction): string {
  const stacks = state.marketStacks[player.location as 1 | 3 | 5] as any;
  switch (action.type) {
    case 'BUY_CARD': {
      const st = action.station ? (state.marketStacks as any)[action.station] : stacks;
      const c = st?.[action.stackIndex]?.cards?.[action.cardIndex ?? 0];
      if (!c) return 'no revealed card at that stack/index';
      const cost = Math.max(0, c.cost - player.buyDiscount);
      return player.credits < cost ? `need ${cost} credits, have ${player.credits}` : `not buyable here`;
    }
    case 'BUY_AND_INSTALL': {
      const st = action.station ? (state.marketStacks as any)[action.station] : stacks;
      const c = st?.[action.stackIndex]?.cards?.[action.cardIndex ?? 0];
      if (!c) return 'no revealed card at that stack/index';
      const total = Math.max(0, c.cost - player.buyDiscount) + Math.max(0, (c.installCost ?? 0) - player.installDiscount);
      return player.credits < total ? `need ${total} credits (buy ${c.cost} + install ${c.installCost}), have ${player.credits}` : 'not installable/buyable here';
    }
    case 'INSTALL_CARD': {
      const c = player.hand.find(h => h.instanceId === action.cardInstanceId) as any;
      const cost = Math.max(0, (c?.installCost ?? 0) - player.installDiscount);
      return player.credits < cost ? `need ${cost} install credits, have ${player.credits}` : 'cannot install (hazard? not installable?)';
    }
    case 'COMPLETE_MISSION': {
      const m = state.trackMissions[player.location]?.mission;
      if (!m) return 'no mission at your location';
      const short = SYSTEMS.filter(s => player.currentPower[s] < ((m.requirements as any)[s] ?? 0))
        .map(s => `${s} ${player.currentPower[s]}/${(m.requirements as any)[s]}`);
      return short.length ? `short on ${short.join(', ')}` : 'blocked (hazard: corrupted-nav / warrant?)';
    }
    case 'MOVE':
      return player.currentPower.engines < 1 && player.movesRemaining < 1 ? 'no engine power or free move' : 'blocked (edge of board / thruster jam)';
    default:
      return 'not legal in current state';
  }
}

function findHandCard(player: Player, title: string, wantHazard = false): CardInstance | undefined {
  const t = title.toLowerCase();
  return player.hand.find(c => (wantHazard ? c.type === 'hazard' : c.type !== 'hazard')
    && (c.title.toLowerCase() === t || c.title.toLowerCase().includes(t)));
}

/** Find a card by title in ANY revealed stack at your station — or any station with Market Insider (v4). */
function findMarketCard(state: GameState, player: Player, title: string):
  { station: 1 | 3 | 5; stackIndex: number; cardIndex: number; card: ActionCard & { instanceId: string } } | null {
  const t = title.toLowerCase();
  const stations: number[] = (STATION_LOCATIONS as readonly number[]).includes(player.location) ? [player.location] : [];
  if (hasInstallFlag(player, 'buyFromAnyStation')) {
    for (const st of STATION_LOCATIONS as readonly number[]) if (!stations.includes(st)) stations.push(st);
  }
  for (const st of stations) {
    const stacks = (state.marketStacks as any)[st] ?? [];
    for (let stackIndex = 0; stackIndex < stacks.length; stackIndex++) {
      const stack = stacks[stackIndex];
      if (!stack.revealed) continue;
      const cardIndex = stack.cards.findIndex((c: any) => c.title.toLowerCase().includes(t));
      if (cardIndex >= 0) return { station: st as 1 | 3 | 5, stackIndex, cardIndex, card: stack.cards[cardIndex] };
    }
  }
  return null;
}

function parseSys(s: string | undefined): SystemType | undefined {
  if (!s) return undefined;
  const low = s.toLowerCase();
  if (SYSTEMS.includes(low as SystemType)) return low as SystemType;
  return SYS_FROM_ABBR[low] ?? SYS_FROM_ABBR[low[0]];
}

/** Parse "w>c=1,e>l" into reallocations; amount defaults to defaultAmount per step. */
function parseReallocs(payload: string | undefined, defaultAmount: number): PowerReallocation[] | undefined {
  if (!payload) return undefined;
  const out: PowerReallocation[] = [];
  for (const part of payload.split(',')) {
    const m = part.trim().match(/^(\w+)>(\w+)(?:=(\d+))?$/);
    if (!m) continue;
    const from = parseSys(m[1]);
    const to = parseSys(m[2]);
    if (!from || !to) continue;
    out.push({ from, to, amount: m[3] ? parseInt(m[3], 10) : defaultAmount });
  }
  return out.length ? out : undefined;
}

// Execute a turn as a sequence of intent steps. Grammar (one per arg):
//   play:Title[:w=1,c=1]   install:Title[:system]   buy:Title   buyinstall:Title[:system]
//   complete[:credits|power|system]   complete:<loc>[:hint]   move:fwd|back
//   activate:system[:abilityIndex]   reveal:stackIndex   clear:HazardTitle   buyfame
//   reallocate:<from>:<to>[:<amount>]   useinstall:<system>[:gear][:payload]   end
// (see the file header for useinstall payload forms per ability kind)
function cmdDo(steps: string[]) {
  const engine = loadEngine();
  const initialActor = engine.getState().players[engine.getState().currentPlayerIndex].name;
  for (const step of steps) {
    const state = engine.getState();
    const player = state.players[state.currentPlayerIndex];
    const [verb, ...rest] = step.split(':');
    let action: GameAction | null = null;
    let hint: string | undefined;
    let reallocHint: PowerReallocation[] | undefined;

    switch (verb) {
      case 'play': {
        const card = findHandCard(player, rest[0]);
        if (!card) { console.error(`  play: no hand card matching "${rest[0]}"`); continue; }
        action = { type: 'PLAY_CARD', cardInstanceId: card.instanceId };
        if (rest[1] && rest[1].includes('>')) {
          // Reallocation payload for cards whose play effect reallocates power
          // (Remote Uplink): play:Title:e>c=1,e>l=2
          reallocHint = parseReallocs(rest[1], 1);
        } else if (powerChoiceOf(card)) {
          const alloc = parseAlloc(rest[1]);
          if (!alloc) { console.error(`  play ${card.title}: needs alloc (e.g. play:${card.title}:c=${powerChoiceOf(card)})`); continue; }
          (action as any).powerAllocation = alloc;
        }
        break;
      }
      case 'install': {
        const card = findHandCard(player, rest[0]);
        if (!card) { console.error(`  install: no hand card "${rest[0]}"`); continue; }
        const sys = (rest[1] as SystemType) || ((card as any).system ?? 'weapons');
        action = { type: 'INSTALL_CARD', cardInstanceId: card.instanceId, targetSystem: sys };
        break;
      }
      case 'buy': {
        const found = findMarketCard(state, player, rest[0]);
        if (!found) { console.error(`  buy: no revealed market card "${rest[0]}" reachable`); continue; }
        action = { type: 'BUY_CARD', stackIndex: found.stackIndex, cardIndex: found.cardIndex,
          ...(found.station !== player.location ? { station: found.station } : {}) };
        break;
      }
      case 'buyinstall': {
        const found = findMarketCard(state, player, rest[0]);
        if (!found) { console.error(`  buyinstall: no revealed market card "${rest[0]}" reachable`); continue; }
        const sys = parseSys(rest[1]) ?? ((found.card.system ?? 'weapons') as SystemType);
        action = { type: 'BUY_AND_INSTALL', stackIndex: found.stackIndex, cardIndex: found.cardIndex, targetSystem: sys,
          ...(found.station !== player.location ? { station: found.station } : {}) };
        break;
      }
      case 'complete': {
        // complete[:credits|power|system]  or  complete:<loc>[:hint] (adjacent, via Remote Ops)
        const loc = /^\d+$/.test(rest[0] ?? '') ? parseInt(rest[0], 10) : undefined;
        action = loc !== undefined ? { type: 'COMPLETE_MISSION', location: loc } : { type: 'COMPLETE_MISSION' };
        hint = loc !== undefined ? rest[1] : rest[0];
        break;
      }
      case 'move': action = { type: 'MOVE', direction: /(-|back|b)/i.test(rest[0] ?? 'fwd') ? -1 : 1 }; break;
      case 'activate': {
        // activate:system[:abilityIndex][:targetName] — target picks the player for
        // give-hazard abilities (name match, case-insensitive substring)
        const act: GameAction = { type: 'ACTIVATE_SYSTEM', system: rest[0] as SystemType, abilityIndex: parseInt(rest[1] ?? '0', 10) };
        if (rest[2]) {
          const t = state.players.find(pp => pp.id !== player.id && pp.name.toLowerCase().includes(rest[2].toLowerCase()));
          if (t) (act as any).targetPlayerId = t.id;
          else console.error(`  activate: no opponent matching "${rest[2]}" (ignored)`);
        }
        action = act;
        break;
      }
      case 'buyfame': action = { type: 'BUY_FAME_CARD' }; break;
      case 'reveal': action = { type: 'REVEAL_STACK', station: player.location as 1 | 3 | 5, stackIndex: parseInt(rest[0], 10) }; break;
      case 'clear': { const h = findHandCard(player, rest[0], true); if (h) action = { type: 'CLEAR_HAZARD', hazardInstanceId: h.instanceId }; else console.error(`  clear: no hazard "${rest[0]}" in hand`); break; }
      case 'reallocate': {
        // USE_CAPTAIN_ABILITY (Technologist): reallocate:<from>:<to>[:<amount>]
        const from = parseSys(rest[0]);
        const to = parseSys(rest[1]);
        if (!from || !to) { console.error(`  reallocate: usage reallocate:<from>:<to>[:<amount>]`); continue; }
        const budget = player.captain.ability.reallocatePerTurn ?? 0;
        const amount = rest[2] ? parseInt(rest[2], 10) : Math.min(budget || 1, player.currentPower[from]);
        action = { type: 'USE_CAPTAIN_ABILITY', reallocations: [{ from, to, amount }] };
        break;
      }
      case 'useinstall': {
        // USE_INSTALL_ABILITY: useinstall:<system>[:gear][:payload]
        const sys = parseSys(rest[0]);
        if (!sys) { console.error(`  useinstall: usage useinstall:<system>[:gear][:payload]`); continue; }
        let pi = 1;
        let source: 'installation' | 'gear' = 'installation';
        if (rest[1] === 'gear') { source = 'gear'; pi = 2; }
        const payload = rest.slice(pi).join(':') || undefined;
        const src = activatedSources(player).find(a => a.system === sys && a.source === source);
        if (!src) { console.error(`  useinstall: no activated ${source} ability on ${sys}`); continue; }
        const base = { type: 'USE_INSTALL_ABILITY' as const, system: sys, source };
        switch (src.activated.kind) {
          case 'reallocate': {
            const budget = src.activated.amount ?? 1;
            let reallocations = parseReallocs(payload, budget);
            if (!reallocations) {
              // default: move budget⚡ from the highest-power system to the lowest
              const byPower = [...SYSTEMS].sort((a, b) => player.currentPower[b] - player.currentPower[a]);
              const from = byPower[0], to = byPower[byPower.length - 1];
              reallocations = [{ from, to, amount: Math.min(budget, player.currentPower[from]) }];
            }
            action = { ...base, reallocations };
            break;
          }
          case 'moveToPlayerLocation': {
            const t = payload
              ? state.players.find(pl => pl.id === parseInt(payload, 10) || pl.name.toLowerCase().includes(payload.toLowerCase()))
              : state.players.find(pl => pl.id !== player.id && pl.location !== player.location);
            if (!t) { console.error(`  useinstall: no target player "${payload ?? ''}"`); continue; }
            action = { ...base, targetPlayerId: t.id };
            break;
          }
          case 'weaponsToCredits':
            action = { ...base, ...(payload ? { convertAmount: parseInt(payload, 10) } : {}) };
            break;
          case 'discardForPower': {
            const c = payload ? player.hand.find(h => h.title.toLowerCase().includes(payload.toLowerCase()))
              : player.hand.find(h => h.type === 'starter') ?? player.hand[0];
            if (!c) { console.error(`  useinstall: no hand card${payload ? ` "${payload}"` : ''} to discard`); continue; }
            action = { ...base, discardCardInstanceId: c.instanceId };
            break;
          }
          default:
            console.error(`  useinstall: unknown ability kind ${src.activated.kind}`);
            continue;
        }
        break;
      }
      case 'end': action = { type: 'END_TURN' }; break;
      default: console.error(`  unknown step: ${step}`); continue;
    }
    if (!action) continue;
    const actorIndex = state.currentPlayerIndex;
    const logBefore = engine.getState().log.length;
    const ok = withRng(() => engine.dispatch(action));
    if (!ok) {
      console.error(`  ✗ step rejected: ${step}  (${rejectReason(state, player, action)})`);
      console.error(`  (batch halted — remaining steps skipped; review and re-issue, ending with "end")`);
      break;
    }
    const needsPlayer = withRng(() => resolvePendings(engine, hint, actorIndex, reallocHint, action.type));
    if (needsPlayer) {
      const pend = engine.getState().pendingAction!;
      const decider = engine.getState().players.find(pp => pp.id === pend.playerId);
      const whose = decider && decider.id !== player.id ? `${decider.name}'S CHOICE` : 'YOUR CHOICE';
      console.log(`  ⏸ ${whose} (${pend.type}) — remaining steps skipped.`);
      console.log(`  Run "view" for the numbered options, answer with "act <index>", then continue your turn (finish with "end").`);
      console.log(`  (Tip: hints avoid the pause — complete:weapons, complete:credits, etc.)`);
      break;
    }
    // Surface engine log lines this step produced (blocks, triggers, rewards) —
    // but stop at the next player's turn start so their turn-start income
    // isn't misread as the actor's own events.
    for (const l of engine.getState().log.slice(logBefore)) {
      if (/^Turn \d+:/.test(l.message)) break;
      if (l.type !== 'info') console.log(`    · ${l.message}`);
    }
    const a = engine.getState().players.find(pp => pp.id === player.id)!;
    console.log(`  ✓ ${step}  → fame ${a.fame} cr ${a.credits} loc ${a.location} pow ${fmtPower(a.currentPower)}`);
    fs.appendFileSync(TRANSCRIPT_FILE, JSON.stringify({ turn: state.turn, actor: player.name, step, after: { fame: a.fame, credits: a.credits, location: a.location, power: a.currentPower } }) + '\n');
  }
  saveState(engine.getState());
  console.log('');
  viewOrHandoff(initialActor);
}

// ─── Entry ───────────────────────────────────────────────────────────────────

const [cmd, ...rest] = process.argv.slice(2);
switch (cmd) {
  case 'init': cmdInit(rest); break;
  case 'view': cmdView(); break;
  case 'act': cmdAct(rest); break;
  case 'auto': cmdAuto(rest); break;
  case 'do': cmdDo(rest); break;
  case 'log': cmdLog(rest); break;
  case 'state': console.log(STATE_FILE); break;
  default:
    console.log('Commands: init [caps] [--seed N] | view | act <index> [--alloc][--system][--note] | do <steps> | log [N] | auto [N] | state');
}
