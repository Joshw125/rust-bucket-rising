// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Game Engine
// ═══════════════════════════════════════════════════════════════════════════════

import type {
  GameState,
  Player,
  Captain,
  CardInstance,
  Card,
  PowerState,
  PowerAllocation,
  SystemType,
  GameAction,
  LogEntry,
  MissionInstance,
  TrackMission,
  MarketStacks,
  MissionPools,
  ActionCard,
  HazardCard,
  PendingAction,
} from '../types/index.js';

import {
  VICTORY_THRESHOLD,
  HAND_SIZE,
  MAX_POWER,
  SYSTEMS,
  ZONE_MAP,
  SYSTEM_CONFIG,
} from '../data/constants.js';

import { STARTING_CARDS, TIER_1_CARDS, TIER_2_CARDS, TIER_3_CARDS, HAZARD_CARDS, FAME_CARDS } from '../data/cards.js';
import { GameStatsTracker } from './GameStatsTracker.js';
import { NEAR_MISSIONS, MID_MISSIONS, DEEP_MISSIONS } from '../data/missions.js';

// ─────────────────────────────────────────────────────────────────────────────
// Utility Functions
// ─────────────────────────────────────────────────────────────────────────────

let instanceIdCounter = 0;

export function generateInstanceId(): string {
  return `inst_${++instanceIdCounter}_${Date.now()}`;
}

export function resetInstanceIdCounter(): void {
  instanceIdCounter = 0;
}

export function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createCardInstance(card: Card): CardInstance {
  return {
    ...card,
    instanceId: generateInstanceId(),
  };
}

export function createMissionInstance(mission: typeof NEAR_MISSIONS[0]): MissionInstance {
  return {
    ...mission,
    instanceId: generateInstanceId(),
  };
}

export function createEmptyPowerState(): PowerState {
  return { weapons: 0, computers: 0, engines: 0, logistics: 0 };
}

export function createStartingPowerState(captain: Captain): PowerState {
  // v4: each captain has an asymmetric starting array (sums to 5).
  return { ...captain.startingArray };
}

export function createMaxPowerState(): PowerState {
  return {
    weapons: MAX_POWER,
    computers: MAX_POWER,
    engines: MAX_POWER,
    logistics: MAX_POWER,
  };
}

export function clampPower(power: PowerState, max: PowerState = createMaxPowerState()): PowerState {
  return {
    weapons: Math.min(max.weapons, Math.max(0, power.weapons)),
    computers: Math.min(max.computers, Math.max(0, power.computers)),
    engines: Math.min(max.engines, Math.max(0, power.engines)),
    logistics: Math.min(max.logistics, Math.max(0, power.logistics)),
  };
}

export function getTotalPower(power: PowerState): number {
  return power.weapons + power.computers + power.engines + power.logistics;
}

export function getHighestSystem(power: PowerState): SystemType {
  let highest: SystemType = 'weapons';
  let max = power.weapons;

  for (const system of SYSTEMS) {
    if (power[system] > max) {
      max = power[system];
      highest = system;
    }
  }

  return highest;
}

// ─────────────────────────────────────────────────────────────────────────────
// Player Creation
// ─────────────────────────────────────────────────────────────────────────────

export function createPlayer(id: number, name: string, captain: Captain, isAI = false): Player {
  // Build starting deck
  const deck: CardInstance[] = [];
  for (const card of STARTING_CARDS) {
    for (let i = 0; i < card.copies; i++) {
      deck.push(createCardInstance(card));
    }
  }

  const startingPower = createStartingPowerState(captain);

  // Mechanic: starts the game with a card already installed (fires its first
  // tick at turn 1's initial phase like any other install — no setup bonus).
  const installations: Player['installations'] = {
    weapons: null,
    computers: null,
    engines: null,
    logistics: null,
  };
  if (captain.ability.startingInstall) {
    const startCard = [...TIER_1_CARDS, ...TIER_2_CARDS, ...TIER_3_CARDS]
      .find(c => c.id === captain.ability.startingInstall);
    if (startCard && startCard.system) {
      installations[startCard.system] = createCardInstance(startCard);
    }
  }

  return {
    id,
    name,
    captain,
    isAI,

    // Cards - start with shuffled deck, draw initial hand later
    deck: shuffle(deck),
    hand: [],
    discard: [],
    played: [],
    installations,
    gearInstallations: {
      weapons: null,
      computers: null,
      engines: null,
      logistics: null,
    },

    // Progress
    completedMissions: [],
    trophies: [],

    // Resources
    credits: 0,
    fame: 0,
    location: 1,

    // Power
    maxPower: createMaxPowerState(),
    startingPower,
    currentPower: { ...startingPower },

    // Turn state
    movesRemaining: 0,
    cardsPlayedThisTurn: 0,
    cardsPlayedLastTurn: 0,
    movesThisTurn: 0,
    powerGainedFromCardsThisTurn: 0,
    usedCaptainAbility: false,
    usedOneTimeCards: [],
    usedSystemAbilities: {
      weapons: [false, false],
      computers: [false, false],
      engines: [false],
      logistics: [false, false],
    },

    // Discounts
    buyDiscount: 0,
    installDiscount: 0,
    missionDiscount: 0,
    extraPlays: 0,

    // Stats
    hazardsInDeck: 0,
    hazardsGivenThisTurn: 0,
    hazardsTrashedLifetime: 0,

    // Turn tracking for reveals
    revealedStacksThisTurn: { 1: false, 3: false, 5: false },

    // v4 turn state
    usedInstallAbilities: {},
    usedCaptainReallocate: false,
    captainRevealTriggersThisTurn: 0,
    missionBonusPowerThisTurn: 0,
    nextMissionDiscount: 0,
    weaponsAsCreditsThisTurn: false,
    hazardsClearedThisTurn: 0,
    fameCardsBought: [],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Game Setup
// ─────────────────────────────────────────────────────────────────────────────

export function setupMarket(): MarketStacks {
  // Station 1 - Tier 1: 5 stacks of 4 identical cards each (always revealed)
  // Shuffle the tier 1 card types first, take 5 of them
  const shuffledTier1Types = shuffle([...TIER_1_CARDS]).slice(0, 5);
  const station1 = shuffledTier1Types.map(card => ({
    cards: Array.from({ length: 4 }, () => createCardInstance(card)),
    revealed: true, // T1 always face-up
  }));

  // Station 3 - Tier 2: 4 stacks of 4 cards (shuffled, face-down initially)
  const tier2Pool: CardInstance[] = [];
  for (const card of TIER_2_CARDS) {
    for (let i = 0; i < (card.copies || 2); i++) {
      tier2Pool.push(createCardInstance(card));
    }
  }
  const shuffledTier2 = shuffle(tier2Pool);
  const station3 = [];
  for (let i = 0; i < 4; i++) {
    const stackStart = i * 4;
    const stackCards = shuffledTier2.slice(stackStart, stackStart + 4);
    if (stackCards.length > 0) {
      station3.push({
        cards: stackCards,
        revealed: false, // T2 starts face-down
      });
    }
  }

  // Station 5 - Tier 3: 3 stacks of 3 cards (shuffled, face-down initially)
  const tier3Pool: CardInstance[] = [];
  for (const card of TIER_3_CARDS) {
    for (let i = 0; i < (card.copies || 2); i++) {
      tier3Pool.push(createCardInstance(card));
    }
  }
  const shuffledTier3 = shuffle(tier3Pool);
  const station5 = [];
  for (let i = 0; i < 3; i++) {
    const stackStart = i * 3;
    const stackCards = shuffledTier3.slice(stackStart, stackStart + 3);
    if (stackCards.length > 0) {
      station5.push({
        cards: stackCards,
        revealed: false, // T3 starts face-down
      });
    }
  }

  return {
    1: station1,
    3: station3,
    5: station5,
  };
}

export function setupFameMarket() {
  return {
    1: { card: FAME_CARDS[1].card, remaining: FAME_CARDS[1].copies },
    3: { card: FAME_CARDS[3].card, remaining: FAME_CARDS[3].copies },
    5: { card: FAME_CARDS[5].card, remaining: FAME_CARDS[5].copies },
  };
}

export function setupMissions(): { pools: MissionPools; track: Record<number, TrackMission | null> } {
  // Create instance pools for each zone
  const nearPool = shuffle(NEAR_MISSIONS.map(createMissionInstance));
  const midPool = shuffle(MID_MISSIONS.map(createMissionInstance));
  const deepPool = shuffle(DEEP_MISSIONS.map(createMissionInstance));

  // Place one mission at each location
  // Per rules: Only location 1 starts revealed, others are face-down.
  // (A Nov 2026 experiment revealing L2 at setup was reverted: it only added
  // starting information — acted on first by P1 — and deleted a Wanderer trigger.)
  const track: Record<number, TrackMission | null> = {};

  // Locations 1-2: Near space (only location 1 revealed)
  track[1] = nearPool.length > 0 ? { mission: nearPool.pop()!, revealed: true } : null;
  track[2] = nearPool.length > 0 ? { mission: nearPool.pop()!, revealed: false } : null;

  // Locations 3-4: Mid space (face-down)
  track[3] = midPool.length > 0 ? { mission: midPool.pop()!, revealed: false } : null;
  track[4] = midPool.length > 0 ? { mission: midPool.pop()!, revealed: false } : null;

  // Locations 5-6: Deep space (face-down)
  track[5] = deepPool.length > 0 ? { mission: deepPool.pop()!, revealed: false } : null;
  track[6] = deepPool.length > 0 ? { mission: deepPool.pop()!, revealed: false } : null;

  return {
    pools: { near: nearPool, mid: midPool, deep: deepPool },
    track,
  };
}

export function setupHazardDeck(): CardInstance[] {
  const deck: CardInstance[] = [];
  for (const hazard of HAZARD_CARDS) {
    for (let i = 0; i < hazard.copies; i++) {
      deck.push(createCardInstance(hazard));
    }
  }
  return shuffle(deck);
}

// ─────────────────────────────────────────────────────────────────────────────
// Trigger matching helper
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Used by trophy/gear conditional effects. Decides whether a data-declared
 * trigger (like `trophies2plus` or `onGiveHazard`) should fire for the
 * current event.
 *
 * - Direct event triggers match when dataTrigger === eventTrigger
 *   (onTrash, onGainCredits, onGiveHazard, atStation, ifAlone, onMission).
 * - State-based triggers (trophies2plus, missions3plus, ...) only evaluate
 *   at 'turnStart' — the caller is responsible for firing a turnStart pass
 *   at the start of each player's turn.
 */
function matchesTrigger(
  dataTrigger: string,
  eventTrigger: string,
  player: Player,
): boolean {
  // Direct event match
  if (dataTrigger === eventTrigger) return true;

  // State-based triggers are only evaluated during turn start sweeps.
  if (eventTrigger !== 'turnStart') return false;

  switch (dataTrigger) {
    case 'trophies2plus':
      return player.trophies.length >= 2;
    case 'missions3plus':
      return player.completedMissions.length >= 3;
    case 'hazards2plus':
      return player.hazardsInDeck >= 2;
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// Game Engine Class
// ─────────────────────────────────────────────────────────────────────────────

export class GameEngine {
  private state: GameState;
  private stats: GameStatsTracker | null = null;
  private _pendingInstallPowerChoices: Array<{ cardTitle: string; powerAmount: number }> | null = null;
  private _pendingInstallInteractions: Array<{ type: string; cardTitle: string; data?: Record<string, unknown> }> | null = null;

  constructor(
    players: Array<{ name: string; captain: Captain; isAI?: boolean }>,
    options?: { fameMarket?: boolean },
  ) {
    resetInstanceIdCounter();

    // Create players
    const gamePlayers = players.map((p, i) => createPlayer(i, p.name, p.captain, p.isAI ?? false));

    // Setup market
    const marketStacks = setupMarket();

    // Setup missions
    const { pools, track } = setupMissions();

    // Setup hazard deck
    const hazardDeck = setupHazardDeck();

    // Initialize game state
    this.state = {
      players: gamePlayers,
      currentPlayerIndex: 0,
      turn: 1,
      phase: 'setup',
      trackMissions: track,
      missionPools: pools,
      marketStacks,
      fameMarket: setupFameMarket(),
      fameMarketEnabled: options?.fameMarket ?? false,
      hazardDeck,
      pendingMissionReplacements: [],
      log: [],
      pendingAction: null,
      hasRevealedInfo: false,
      turnStartSnapshot: null,
      actionHistory: [],
      extraTurnQueued: false,
      gameOver: false,
      winner: null,
      endGameTriggeredBy: null,
    };

    // Draw initial hands
    for (const player of this.state.players) {
      this.drawCards(player, HAND_SIZE);
    }

    // Transition to action phase
    this.state.phase = 'action';
    this.startTurn();

    this.log('Game started!', 'info');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // State Access
  // ─────────────────────────────────────────────────────────────────────────

  getState(): GameState {
    // Mirror the private install queues into the state so JSON round-trips
    // (arena CLI, server state restore) don't silently drop queued choices.
    this.state.installPowerQueue = this._pendingInstallPowerChoices;
    this.state.installInteractionQueue = this._pendingInstallInteractions;
    return this.state;
  }

  getCurrentPlayer(): Player {
    return this.state.players[this.state.currentPlayerIndex];
  }

  getPlayer(playerId: number): Player | undefined {
    return this.state.players.find(p => p.id === playerId);
  }

  // Load a full state snapshot (for rejoin / resync)
  loadState(snapshot: GameState): void {
    this.state = snapshot;
    this._pendingInstallPowerChoices = snapshot.installPowerQueue ?? null;
    this._pendingInstallInteractions = (snapshot.installInteractionQueue ?? null) as typeof this._pendingInstallInteractions;
  }

  enableStatsTracking(): GameStatsTracker {
    this.stats = new GameStatsTracker();
    return this.stats;
  }

  getStatsTracker(): GameStatsTracker | null {
    return this.stats;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Logging
  // ─────────────────────────────────────────────────────────────────────────

  private log(message: string, type: LogEntry['type'] = 'info'): void {
    this.state.log.push({
      turn: this.state.turn,
      message,
      type,
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Card Operations
  // ─────────────────────────────────────────────────────────────────────────

  drawCards(player: Player, count: number): CardInstance[] {
    const drawn: CardInstance[] = [];

    for (let i = 0; i < count; i++) {
      // If deck is empty, shuffle discard into deck
      if (player.deck.length === 0) {
        if (player.discard.length === 0) {
          break; // No cards left to draw
        }
        // Count hazards in discard before shuffle for debugging
        const hazardsInDiscard = player.discard.filter(c => c.type === 'hazard').length;
        if (hazardsInDiscard > 0) {
          this.log(`Shuffling ${player.discard.length} cards including ${hazardsInDiscard} hazard(s)`, 'info');
        }
        player.deck = shuffle(player.discard);
        player.discard = [];
        this.log(`${player.name} shuffled their discard pile into deck`, 'info');
      }

      const card = player.deck.pop()!;
      drawn.push(card);
      player.hand.push(card);
    }

    // Track mid-turn draws (not the end-of-turn hand refill)
    if (this.stats && drawn.length > 0 && this.state.phase !== 'cleanup') {
      this.stats.onCardDrawn(player.id, drawn.length);
    }

    return drawn;
  }

  discardCard(player: Player, cardInstanceId: string): boolean {
    const cardIndex = player.hand.findIndex(c => c.instanceId === cardInstanceId);
    if (cardIndex === -1) return false;

    const [card] = player.hand.splice(cardIndex, 1);
    player.discard.push(card);
    return true;
  }

  trashCard(player: Player, cardInstanceId: string, from: 'hand' | 'discard' | 'played'): boolean {
    let source: CardInstance[];
    switch (from) {
      case 'hand':
        source = player.hand;
        break;
      case 'discard':
        source = player.discard;
        break;
      case 'played':
        source = player.played;
        break;
    }

    const cardIndex = source.findIndex(c => c.instanceId === cardInstanceId);
    if (cardIndex === -1) return false;

    const [card] = source.splice(cardIndex, 1);

    // Track hazard removal
    if (card.type === 'hazard') {
      player.hazardsInDeck = Math.max(0, player.hazardsInDeck - 1);
      player.hazardsTrashedLifetime += 1;
    }

    this.stats?.onCardTrashed(player.id);
    this.log(`${player.name} trashed ${card.title}`, 'action');

    // v4: Scrapper — when you trash a card: +1 credit
    if (player.captain.ability.onTrashCredits) {
      player.credits += player.captain.ability.onTrashCredits;
      this.log(`  ${player.captain.name} ability: +${player.captain.ability.onTrashCredits} Credit`, 'reward');
    }

    // Trophy passive: onTrash (Contraband Cleanup)
    this.checkTrophyPassives(player, 'onTrash');

    return true;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Turn Management - 3 Phase Structure (Initial → Action → Cleanup)
  // ─────────────────────────────────────────────────────────────────────────

  private startTurn(): void {
    const player = this.getCurrentPlayer();

    // Reset turn state. Snapshot cards played last turn BEFORE resetting
    // (cards2plus/cards5plus gear triggers read cardsPlayedLastTurn).
    player.cardsPlayedLastTurn = player.cardsPlayedThisTurn;
    player.movesRemaining = 0;
    player.cardsPlayedThisTurn = 0;
    player.movesThisTurn = 0;
    player.powerGainedFromCardsThisTurn = 0;
    player.usedCaptainAbility = false;
    player.hazardsGivenThisTurn = 0;
    player.buyDiscount = 0;
    player.installDiscount = 0;
    player.missionDiscount = 0;
    player.extraPlays = 0;

    // v4 per-turn state
    player.usedInstallAbilities = {};
    // Block reactions (Discount Countermeasures) are "once per turn" counted
    // against EVERY turn, so clear their usage markers for all players too.
    // (Activated installs are only usable on the owner's turn, so the broader
    // reset changes nothing for them.)
    for (const p of this.state.players) {
      if (p.id !== player.id) p.usedInstallAbilities = {};
    }
    player.usedCaptainReallocate = false;
    player.captainRevealTriggersThisTurn = 0;
    player.missionBonusPowerThisTurn = 0;
    player.weaponsAsCreditsThisTurn = false;
    player.hazardsClearedThisTurn = 0;

    // Credits don't carry over between turns — except for the Tycoon (banks up to N).
    const bank = player.captain.ability.creditBank;
    if (bank && player.credits > 0) {
      const kept = Math.min(player.credits, bank);
      if (kept > 0 && kept < player.credits) {
        this.log(`${player.name}'s Tycoon ability: banked ${kept} credit${kept > 1 ? 's' : ''}`, 'action');
      }
      player.credits = kept;
    } else {
      player.credits = 0;
    }

    // Reset system ability usage tracking
    player.usedSystemAbilities = {
      weapons: [false, false],
      computers: [false, false],
      engines: [false],
      logistics: [false, false],
    };

    // Reset stack reveal tracking
    player.revealedStacksThisTurn = { 1: false, 3: false, 5: false };

    // Power PERSISTS across turns by design — it is NOT reset here.
    // Only spending (missions, system abilities) or drains (hazards, attacks) remove power.
    // Per-turn power "income" comes from installations (re-applied in applyInstallationEffects)
    // and recurring captain abilities (Veteran), clamped to MAX_POWER. The captain START bonus
    // (Scrapper/Engineer) is applied once at player creation and simply persists.
    // (Was previously `player.currentPower = { ...player.startingPower }`, which wiped played-card
    // power and silently re-granted captain start bonuses every turn — see power-persists-intent.)

    // Reset info reveal tracking for new turn
    this.state.hasRevealedInfo = false;

    // Stats tracking
    this.stats?.onTurnStart(player, this.state.turn);

    this.log(`Turn ${this.state.turn}: ${player.name}'s turn`, 'info');

    // Start with Initial Phase
    this.enterInitialPhase();
  }

  // Create a snapshot of the current state for restart functionality
  private createTurnSnapshot(): void {
    // Only create snapshot right before action phase begins
    // We exclude log and turn-start effects that shouldn't be replayed
    this.state.turnStartSnapshot = JSON.stringify({
      players: this.state.players,
      currentPlayerIndex: this.state.currentPlayerIndex,
      turn: this.state.turn,
      phase: this.state.phase,
      trackMissions: this.state.trackMissions,
      missionPools: this.state.missionPools,
      marketStacks: this.state.marketStacks,
      fameMarket: this.state.fameMarket,
      hazardDeck: this.state.hazardDeck,
      pendingMissionReplacements: this.state.pendingMissionReplacements,
    });
    // Also clear action history at start of turn
    this.state.actionHistory = [];
  }

  // Push a snapshot before each action for granular undo
  private pushActionSnapshot(): void {
    if (this.state.hasRevealedInfo) return; // Can't undo after info revealed
    this.state.actionHistory.push(JSON.stringify({
      players: this.state.players,
      currentPlayerIndex: this.state.currentPlayerIndex,
      turn: this.state.turn,
      phase: this.state.phase,
      trackMissions: this.state.trackMissions,
      missionPools: this.state.missionPools,
      marketStacks: this.state.marketStacks,
      fameMarket: this.state.fameMarket,
      hazardDeck: this.state.hazardDeck,
      pendingMissionReplacements: this.state.pendingMissionReplacements,
    }));
  }

  // Undo the last action (granular) or restart turn if no actions taken
  restartTurn(): boolean {
    // If we have action history, undo the last action
    if (this.state.actionHistory.length > 0 && !this.state.hasRevealedInfo) {
      const snapshot = JSON.parse(this.state.actionHistory.pop()!);
      this.state.players = snapshot.players;
      this.state.currentPlayerIndex = snapshot.currentPlayerIndex;
      this.state.turn = snapshot.turn;
      this.state.phase = snapshot.phase;
      this.state.trackMissions = snapshot.trackMissions;
      this.state.missionPools = snapshot.missionPools;
      this.state.marketStacks = snapshot.marketStacks;
      this.state.fameMarket = snapshot.fameMarket;
      this.state.hazardDeck = snapshot.hazardDeck;
      this.state.pendingMissionReplacements = snapshot.pendingMissionReplacements;
      this.state.pendingAction = null;

      this.log(`${this.getCurrentPlayer().name} undid their last action`, 'info');
      return true;
    }

    // Fallback to turn start snapshot
    if (!this.state.hasRevealedInfo && this.state.turnStartSnapshot) {
      const snapshot = JSON.parse(this.state.turnStartSnapshot);
      this.state.players = snapshot.players;
      this.state.currentPlayerIndex = snapshot.currentPlayerIndex;
      this.state.turn = snapshot.turn;
      this.state.phase = snapshot.phase;
      this.state.trackMissions = snapshot.trackMissions;
      this.state.missionPools = snapshot.missionPools;
      this.state.marketStacks = snapshot.marketStacks;
      this.state.fameMarket = snapshot.fameMarket;
      this.state.hazardDeck = snapshot.hazardDeck;
      this.state.pendingMissionReplacements = snapshot.pendingMissionReplacements;
      this.state.pendingAction = null;
      this.state.actionHistory = [];

      this.log(`${this.getCurrentPlayer().name} restarted their turn`, 'info');
      return true;
    }

    return false;
  }

  // Check if undo is allowed
  canRestartTurn(): boolean {
    if (this.state.hasRevealedInfo) return false;
    return this.state.actionHistory.length > 0 || this.state.turnStartSnapshot !== null;
  }

  private enterInitialPhase(): void {
    const player = this.getCurrentPlayer();
    this.state.phase = 'initial';

    // 1. Resolve start-of-turn card effects FIRST (installations give power)
    this._pendingInstallPowerChoices = [];
    this._pendingInstallInteractions = [];
    this.applyInstallationEffects(player);

    // Ranger: at turn start, if not at a station, +1⚡ (choice) and +1 credit
    const offStation = player.captain.ability.offStationTurnStart;
    if (offStation && ![1, 3, 5].includes(player.location)) {
      if (offStation.credits) {
        player.credits += offStation.credits;
      }
      if (offStation.powerChoice) {
        this._pendingInstallPowerChoices.push({
          cardTitle: `${player.captain.name} ability`,
          powerAmount: offStation.powerChoice,
        });
      }
      this.log(`${player.name}'s ${player.captain.name} ability: off-station +${offStation.powerChoice}⚡, +${offStation.credits} credit`, 'action');
    }

    // If any installations need player power allocation, prompt for the first one
    // (applyInstallationEffects may have populated _pendingInstallPowerChoices)
    if (this._pendingInstallPowerChoices.length > 0) {
      const first = this._pendingInstallPowerChoices.shift()!;
      this.state.pendingAction = {
        type: 'powerAllocation',
        playerId: player.id,
        data: {
          powerAmount: first.powerAmount,
          cardTitle: first.cardTitle,
          fromInstallPhase: true,
        },
      };
      return; // Wait for player to allocate, then continueInitialPhase
    }

    // No pending power choices — check for install interactions
    if (this.processNextInstallInteraction()) {
      return; // Wait for install interaction to resolve
    }
    this.continueInitialPhase();
  }

  // Continue the initial phase after all installation power choices are resolved
  private continueInitialPhase(): void {
    const player = this.getCurrentPlayer();

    // 2. Apply captain turn-start abilities
    // Navigator free move
    if (player.captain.ability.freeMove) {
      player.movesRemaining += player.captain.ability.freeMove;
    }

    // Tycoon (Dec 2026 buff): +N credits at turn start, on top of the bank
    const creditsPerTurn = player.captain.ability.creditsPerTurn;
    if (creditsPerTurn) {
      player.credits += creditsPerTurn;
      this.log(`${player.name}'s ${player.captain.name} ability: +${creditsPerTurn} credit${creditsPerTurn > 1 ? 's' : ''}`, 'action');
    }

    // 3. Reveal Hazard Cards in hand (AFTER installations/captains have given power)
    const hazardsInHand = player.hand.filter(c => c.type === 'hazard');

    if (hazardsInHand.length > 0) {
      // Set pending action to show hazards to player
      this.state.pendingAction = {
        type: 'revealHazards',
        playerId: player.id,
        data: {
          hazards: hazardsInHand,
        },
      };

      // Log each hazard and apply immediate effects
      for (const hazard of hazardsInHand) {
        const hazardCard = hazard as HazardCard & { instanceId: string };
        this.log(`${player.name} reveals: ${hazardCard.title} - ${hazardCard.effect}`, 'hazard');

        // Apply immediate hazard effects (e.g., Static Overload: -1⚡ from a system)
        this.applyHazardRevealEffect(player, hazardCard);
      }
    }

    // If no hazards to reveal, go directly to action phase
    if (hazardsInHand.length === 0) {
      this.enterActionPhase();
    }
    // Otherwise, wait for player to acknowledge hazards (resolved via dispatch)
  }

  // Process the next queued install interaction, returns true if one was started
  private processNextInstallInteraction(): boolean {
    if (!this._pendingInstallInteractions || this._pendingInstallInteractions.length === 0) {
      this._pendingInstallInteractions = null;
      return false;
    }

    const player = this.getCurrentPlayer();
    const next = this._pendingInstallInteractions.shift()!;

    switch (next.type) {
      case 'mayDiscardToDraw':
        if (player.hand.length > 0) {
          this.state.pendingAction = {
            type: 'mayDiscardToDraw',
            playerId: player.id,
            data: { cardTitle: next.cardTitle, amount: next.data?.amount as number ?? 1 },
          };
          return true;
        }
        break;

      case 'maySwapHandDiscard':
        if (player.hand.length > 0 && player.discard.length > 0) {
          this.state.pendingAction = {
            type: 'maySwapHandDiscard',
            playerId: player.id,
            data: { cardTitle: next.cardTitle },
          };
          return true;
        }
        break;

      case 'conditionalForceDiscard': {
        const targetIds = next.data?.targets as number[] | undefined;
        const amount = next.data?.amount as number ?? 1;
        if (targetIds && targetIds.length > 0) {
          const targets = targetIds.map(id => this.getPlayer(id)).filter((p): p is Player => p !== undefined);
          if (targets.length > 0) {
            this.startInteraction(player, targets, 'forceDiscard', next.cardTitle, { amount });
            return true;
          }
        }
        break;
      }

      case 'installChoice': {
        // v4 Efficient Routing: pick one of the install's effects this turn
        this.state.pendingAction = {
          type: 'installChoice',
          playerId: player.id,
          data: { cardTitle: next.cardTitle },
        };
        return true;
      }

      case 'mayTrash':
        if (player.hand.length > 0 || player.discard.length > 0 || player.played.length > 0) {
          this.state.pendingAction = {
            type: 'trashCard',
            playerId: player.id,
            data: {
              amount: (next.data?.amount as number) ?? 1,
              source: 'both',
              cardTitle: next.cardTitle,
              fromInstallPhase: true,
            },
          };
          return true;
        }
        break;
    }

    // If this interaction was skipped, try the next one
    return this.processNextInstallInteraction();
  }

  enterActionPhase(): void {
    this.state.phase = 'action';
    this.state.pendingAction = null;

    // Take snapshot for restart functionality after initial phase effects have been applied
    this.createTurnSnapshot();

    this.log(`Action Phase begins`, 'info');
  }

  private enterCleanupPhase(keptIds: string[] = []): void {
    const player = this.getCurrentPlayer();

    // Stats tracking — capture before cleanup discards/draws
    this.stats?.onTurnEnd(player);

    this.state.phase = 'cleanup';

    // Replace completed missions — new missions fill in at end of turn
    for (const location of this.state.pendingMissionReplacements) {
      this.replaceMission(location);
    }
    this.state.pendingMissionReplacements = [];

    // Discard played cards
    player.discard.push(...player.played);
    player.played = [];

    // Discard remaining hand (including hazards) — except cards kept through
    // cleanup (Quartermaster / Stasis Locker). Kept cards count against the
    // hand you draw back up to, so keeping is selection, not card advantage.
    const kept = keptIds.length > 0 ? player.hand.filter(c => keptIds.includes(c.instanceId)) : [];
    player.discard.push(...player.hand.filter(c => !keptIds.includes(c.instanceId)));
    player.hand = kept;
    if (kept.length > 0) {
      this.log(`${player.name} keeps ${kept.map(c => c.title).join(', ')} through cleanup`, 'action');
    }

    // Draw new hand — a Temporal Jump extra turn starts with only 3 cards
    // (Nov 2026 balance: the extra turn decided two straight playtest games
    // as a full second turn; the smaller hand taxes it without touching fame).
    this.drawCards(player, Math.max(0, (this.state.extraTurnQueued ? 3 : HAND_SIZE) - player.hand.length));

    // Check victory condition
    if (player.fame >= VICTORY_THRESHOLD && !this.state.endGameTriggeredBy) {
      this.state.endGameTriggeredBy = player;
      this.log(`${player.name} reached ${VICTORY_THRESHOLD} Fame! Finishing round...`, 'victory');
    }

    // Check for extra turn (Temporal Jump)
    if (this.state.extraTurnQueued) {
      this.state.extraTurnQueued = false;
      this.log(`${player.name} takes an extra turn!`, 'action');
      // Same player goes again - don't advance currentPlayerIndex
    } else {
      // Move to next player
      this.state.currentPlayerIndex = (this.state.currentPlayerIndex + 1) % this.state.players.length;

      // Check if round is complete (back to first player)
      if (this.state.currentPlayerIndex === 0) {
        this.state.turn++;

        // Check for game end
        if (this.state.endGameTriggeredBy) {
          this.endGame();
          return;
        }
      }
    }

    // Start next player's turn
    if (!this.state.gameOver) {
      this.startTurn();
    }
  }

  private applyInstallationEffects(player: Player): void {
    // Apply card installation effects
    for (const system of SYSTEMS) {
      const installation = player.installations[system];
      if (!installation) continue;

      const card = installation as ActionCard & { instanceId: string };
      if (!card.installData) continue;

      const data = card.installData;
      const effects: string[] = [];

      // Power bonuses
      if (data.power) {
        for (const sys of SYSTEMS) {
          if (data.power[sys]) {
            player.currentPower[sys] = Math.min(player.maxPower[sys], player.currentPower[sys] + data.power[sys]!);
            effects.push(`+${data.power[sys]}⚡ ${sys}`);
          }
        }
      }

      // Power choice (queue for player allocation)
      if (data.powerChoice) {
        // Queue this for the player to allocate - collected after method returns
        if (!this._pendingInstallPowerChoices) {
          this._pendingInstallPowerChoices = [];
        }
        this._pendingInstallPowerChoices.push({
          cardTitle: card.title,
          powerAmount: data.powerChoice,
        });
        effects.push(`+${data.powerChoice}⚡ (choose)`);
      }

      // Movement
      if (data.moves) {
        player.movesRemaining += data.moves;
        effects.push(`+${data.moves} move`);
      }

      // Card draw
      if (data.draw) {
        this.drawCards(player, data.draw);
        effects.push(`+${data.draw} card${data.draw > 1 ? 's' : ''}`);
      }

      // Credits
      if (data.credits) {
        player.credits += data.credits;
        effects.push(`+${data.credits} credit${data.credits > 1 ? 's' : ''}`);
      }

      // Discounts
      if (data.buyDiscount) {
        player.buyDiscount += data.buyDiscount;
        effects.push(`-${data.buyDiscount} buy cost`);
      }
      if (data.installDiscount) {
        player.installDiscount += data.installDiscount;
        effects.push(`-${data.installDiscount} install cost`);
      }

      // Queue optional install interactions for after power choices resolve
      if (data.mayDiscardToDraw) {
        if (!this._pendingInstallInteractions) this._pendingInstallInteractions = [];
        this._pendingInstallInteractions.push({
          type: 'mayDiscardToDraw',
          cardTitle: card.title,
          data: { amount: data.mayDiscardToDraw },
        });
        effects.push(`may discard→draw`);
      }
      if (data.maySwapHandDiscard) {
        if (!this._pendingInstallInteractions) this._pendingInstallInteractions = [];
        this._pendingInstallInteractions.push({
          type: 'maySwapHandDiscard',
          cardTitle: card.title,
        });
        effects.push(`may swap hand/discard`);
      }
      // v4: Salvage Network install — "+1 Credit. You may trash a card"
      if (data.mayTrash) {
        if (!this._pendingInstallInteractions) this._pendingInstallInteractions = [];
        this._pendingInstallInteractions.push({
          type: 'mayTrash',
          cardTitle: card.title,
          data: { amount: data.mayTrash },
        });
        effects.push(`may trash`);
      }
      if (data.conditionalForceDiscard) {
        // Check trigger condition
        let triggered = false;
        if (data.conditionalForceDiscard.trigger === 'computersPower3plus') {
          triggered = player.currentPower.computers >= 3;
        }
        if (triggered) {
          const fdTargets = this.getInteractionTargets(player, data.conditionalForceDiscard.target);
          if (fdTargets.length > 0) {
            if (!this._pendingInstallInteractions) this._pendingInstallInteractions = [];
            this._pendingInstallInteractions.push({
              type: 'conditionalForceDiscard',
              cardTitle: card.title,
              data: { amount: data.conditionalForceDiscard.amount, targets: fdTargets.map(p => p.id) },
            });
            effects.push(`force discard triggered`);
          }
        }
      }

      // v4: Efficient Routing install — choose one effect each turn
      if (data.installChoice && data.installChoice.length > 0) {
        if (!this._pendingInstallInteractions) this._pendingInstallInteractions = [];
        this._pendingInstallInteractions.push({
          type: 'installChoice',
          cardTitle: card.title,
        });
        effects.push(`choose effect`);
      }

      // v4: Interceptor Mode install — arm the "+N⚡ if you complete a mission this turn" bonus
      if (data.powerOnMissionThisTurn) {
        player.missionBonusPowerThisTurn += data.powerOnMissionThisTurn;
        effects.push(`+${data.powerOnMissionThisTurn}⚡ on mission this turn`);
      }

      // Log all effects from this installation
      if (effects.length > 0) {
        this.log(`${card.title} (installed): ${effects.join(', ')}`, 'reward');
      }
    }

    // Apply gear installation effects (mission cards installed to systems)
    for (const system of SYSTEMS) {
      const gearInstall = player.gearInstallations[system];
      if (!gearInstall) continue;

      const data = gearInstall.rewardData;
      const effects: string[] = [];

      // Gear with direct credits per turn (e.g., "Orbital Delivery: +1 Credit/turn")
      if (data.credits && !data.conditionalCredits && !data.passive) {
        player.credits += data.credits;
        effects.push(`+${data.credits} Credit${data.credits > 1 ? 's' : ''}`);
      }

      // v4: Gear with per-turn power of the player's choice (Signal Boost,
      // Forbidden Artifact, Quantum Proxy Hack, Asteroid Siege, Deep Void Courier)
      if (data.powerChoice) {
        if (!this._pendingInstallPowerChoices) {
          this._pendingInstallPowerChoices = [];
        }
        this._pendingInstallPowerChoices.push({
          cardTitle: gearInstall.title,
          powerAmount: data.powerChoice,
        });
        effects.push(`+${data.powerChoice}⚡ (choose)`);
      }

      // v4: Adaptive Drone — +N⚡ to the lowest system (auto)
      if (data.turnStartLowestPower) {
        let lowest: SystemType = 'weapons';
        for (const sys of SYSTEMS) {
          if (player.currentPower[sys] < player.currentPower[lowest]) lowest = sys;
        }
        player.currentPower[lowest] = Math.min(player.maxPower[lowest], player.currentPower[lowest] + data.turnStartLowestPower);
        effects.push(`+${data.turnStartLowestPower}⚡ ${lowest} (lowest)`);
      }

      // Conditional power based on game state
      if (data.conditionalPower) {
        const trigger = data.conditionalPower.trigger;
        const isAloneHere = !this.state.players.some(p => p.id !== player.id && p.location === player.location);
        let triggered = false;

        switch (trigger) {
          case 'missions3plus':
            triggered = player.completedMissions.length >= 3;
            break;
          case 'cards2plus':
            // Evaluated against LAST turn's play count (cardsPlayedThisTurn
            // resets at turn start, so checking it here would always be 0).
            triggered = player.cardsPlayedLastTurn >= 2;
            break;
          case 'cards5plus':
            triggered = player.cardsPlayedLastTurn >= 5;
            break;
          case 'hazards2plus':
            triggered = player.hazardsInDeck >= 2;
            break;
          case 'trophies2plus':
            triggered = player.trophies.length >= 2;
            break;
          case 'soloMission':
            // Quantum Proxy Hack: bonus power when alone at current location.
            triggered = isAloneHere;
            break;
        }

        if (triggered) {
          player.currentPower[system] = Math.min(player.maxPower[system], player.currentPower[system] + data.conditionalPower.amount);
          effects.push(`+${data.conditionalPower.amount}⚡ (${trigger})`);
        }
      }

      // Conditional credits on gear (Encrypted Relay, Deep Void Courier).
      // onMission fires from completeMission(); atStation / ifAlone fire here.
      if (data.conditionalCredits) {
        const trigger = data.conditionalCredits.trigger;
        let triggered = false;
        const isAtStation = [1, 3, 5].includes(player.location);
        const isAloneHere = !this.state.players.some(p => p.id !== player.id && p.location === player.location);
        switch (trigger) {
          case 'atStation':
            triggered = isAtStation;
            break;
          case 'ifAlone':
            triggered = isAloneHere;
            break;
          // onMission is handled in completeMission() — don't fire here.
        }
        if (triggered) {
          player.credits += data.conditionalCredits.amount;
          effects.push(`+${data.conditionalCredits.amount} Credit${data.conditionalCredits.amount > 1 ? 's' : ''} (${trigger})`);
        }
      }

      // Log gear effects
      if (effects.length > 0) {
        this.log(`${gearInstall.title} (gear): ${effects.join(', ')}`, 'reward');
      }
    }

    // Trophy passives that trigger at turn start
    const isAtStation = [1, 3, 5].includes(player.location);
    const isAlone = !this.state.players.some(p => p.id !== player.id && p.location === player.location);

    // State-based trophy triggers (trophies2plus, missions3plus, etc.)
    // These evaluate current game state every turn start.
    this.checkTrophyPassives(player, 'turnStart');

    if (isAtStation) {
      this.checkTrophyPassives(player, 'atStation');
    }
    if (isAlone) {
      this.checkTrophyPassives(player, 'ifAlone');
    }

    player.currentPower = clampPower(player.currentPower, player.maxPower);
  }

  endTurn(): void {
    // An unanswered "+N⚡ (choose)" prompt or queued grant must not be LOST by
    // ending the turn — the physical player would simply take the power, so
    // bank it cap-aware instead.
    const endingPlayer = this.getCurrentPlayer();
    const pa = this.state.pendingAction;
    if (pa?.type === 'powerAllocation' && pa.playerId === endingPlayer.id && ((pa.data as any)?.powerAmount ?? 0) > 0) {
      this.gainChoicePower(endingPlayer, (pa.data as any).powerAmount, (pa.data as any).cardTitle ?? 'unanswered choice power');
      this.state.pendingAction = null;
    }
    while (this._pendingInstallPowerChoices && this._pendingInstallPowerChoices.length > 0) {
      const g = this._pendingInstallPowerChoices.shift()!;
      this.gainChoicePower(endingPlayer, g.powerAmount, g.cardTitle ?? 'queued choice power');
    }

    // Quartermaster captain / Stasis Locker install: the player may keep up to N
    // hand cards through cleanup (they still only draw up to a full hand).
    const keepAllowance = this.getKeepAllowance(endingPlayer);
    if (keepAllowance > 0 && endingPlayer.hand.length > 0) {
      if (endingPlayer.isAI) {
        // AI heuristic: keep the most expensive non-hazard, non-starter cards.
        const kept = [...endingPlayer.hand]
          .filter(c => c.type === 'action')
          .sort((a, b) => ((b as ActionCard).cost ?? 0) - ((a as ActionCard).cost ?? 0))
          .slice(0, keepAllowance)
          .map(c => c.instanceId);
        this.enterCleanupPhase(kept);
        return;
      }
      this.state.pendingAction = {
        type: 'keepCards',
        playerId: endingPlayer.id,
        data: {
          amount: keepAllowance,
          remaining: keepAllowance,
          keptIds: [],
          cardTitle: endingPlayer.captain.ability.keepAtCleanup ? endingPlayer.captain.name : 'Stasis Locker',
        },
      };
      return; // cleanup continues when the keepCards pending resolves
    }

    // Transition to cleanup phase which handles end-of-turn logic
    this.enterCleanupPhase();
  }

  /** Total keep-at-cleanup allowance: captain ability + any installed cards that grant it. */
  private getKeepAllowance(player: Player): number {
    let n = player.captain.ability.keepAtCleanup ?? 0;
    for (const system of SYSTEMS) {
      const inst = player.installations[system] as (ActionCard & { instanceId: string }) | null;
      if (inst?.installData?.keepAtCleanup) n += inst.installData.keepAtCleanup;
    }
    return n;
  }

  private endGame(): void {
    this.state.gameOver = true;
    this.state.phase = 'gameOver';

    // Apply end-game hazard penalty: -1 Fame per hazard in deck
    for (const player of this.state.players) {
      const totalHazards = this.countPlayerHazards(player);
      if (totalHazards > 0) {
        player.fame = Math.max(0, player.fame - totalHazards);
        this.log(`${player.name} loses ${totalHazards} Fame from ${totalHazards} hazard${totalHazards > 1 ? 's' : ''} in deck`, 'hazard');
      }
    }

    // Apply end-game gear penalties (Forbidden Artifact: -2 Fame if STILL INSTALLED).
    // Escaping the curse means overwriting the gear slot with another gear reward.
    for (const player of this.state.players) {
      for (const system of SYSTEMS) {
        const gear = player.gearInstallations[system];
        if (gear?.rewardData.endGamePenalty?.fame) {
          const penalty = gear.rewardData.endGamePenalty.fame;
          player.fame = Math.max(0, player.fame + penalty);
          this.log(`${player.name} loses ${Math.abs(penalty)} Fame from ${gear.title} (still installed)`, 'hazard');
        }
      }
    }

    // Find winner with tiebreakers:
    // 1) Highest fame, 2) Most hazards (risk/reward — braver player wins), 3) Most missions, 4) Most credits
    const ranked = [...this.state.players].sort((a, b) => {
      if (b.fame !== a.fame) return b.fame - a.fame;
      const aHazards = this.countPlayerHazards(a);
      const bHazards = this.countPlayerHazards(b);
      if (bHazards !== aHazards) return bHazards - aHazards; // More hazards wins (braver)
      if (b.completedMissions.length !== a.completedMissions.length) {
        return b.completedMissions.length - a.completedMissions.length;
      }
      return b.credits - a.credits;
    });

    const winner = ranked[0];
    this.state.winner = winner;
    this.log(`Game Over! ${winner.name} wins with ${winner.fame} Fame!`, 'victory');
  }

  private countPlayerHazards(player: Player): number {
    // Count hazards in deck, hand, discard, and played piles
    const allCards = [...player.deck, ...player.hand, ...player.discard, ...player.played];
    return allCards.filter(c => c.type === 'hazard').length;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Power Operations
  // ─────────────────────────────────────────────────────────────────────────

  spendPower(player: Player, cost: Partial<PowerState>): boolean {
    // Check if player has enough power
    for (const system of SYSTEMS) {
      const required = cost[system] ?? 0;
      if (player.currentPower[system] < required) {
        return false;
      }
    }

    // Spend the power
    let totalSpent = 0;
    for (const system of SYSTEMS) {
      const required = cost[system] ?? 0;
      player.currentPower[system] -= required;
      totalSpent += required;
    }

    this.stats?.onPowerSpent(player.id, totalSpent);
    return true;
  }

  addPower(player: Player, amount: Partial<PowerState>): void {
    for (const system of SYSTEMS) {
      const add = amount[system] ?? 0;
      player.currentPower[system] = Math.min(player.maxPower[system], player.currentPower[system] + add);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // v4 Helpers
  // ─────────────────────────────────────────────────────────────────────────

  /** Recompute a player's max power (6 + any installed maxPowerBonus, e.g. Overdrive Governor) and clamp. */
  private recalcMaxPower(player: Player): void {
    let bonus = 0;
    for (const sys of SYSTEMS) {
      const install = player.installations[sys];
      if (install && install.type === 'action') {
        const data = (install as ActionCard & { instanceId: string }).installData;
        if (data?.maxPowerBonus) bonus += data.maxPowerBonus;
      }
    }
    for (const sys of SYSTEMS) {
      player.maxPower[sys] = MAX_POWER + bonus;
      if (player.currentPower[sys] > player.maxPower[sys]) {
        player.currentPower[sys] = player.maxPower[sys];
      }
    }
  }

  /**
   * Grant "+N⚡ (your choice)" from a triggered ability without a UI prompt:
   * auto-allocates to the highest system that still has headroom.
   * (Simplification of the physical "player's choice" — see holistic-review notes.)
   */
  /** Pop the next queued "+N⚡ (choose)" grant into a powerAllocation prompt. */
  private drainPowerQueue(): boolean {
    if (this._pendingInstallPowerChoices && this._pendingInstallPowerChoices.length > 0 && !this.state.pendingAction) {
      const next = this._pendingInstallPowerChoices.shift()!;
      this.state.pendingAction = {
        type: 'powerAllocation',
        playerId: this.getCurrentPlayer().id,
        data: {
          powerAmount: next.powerAmount,
          cardTitle: next.cardTitle,
          fromInstallPhase: this.state.phase === 'initial',
        },
      };
      return true;
    }
    return false;
  }

  /** "+N⚡ (your choice)" granted to the CURRENT player prompts, like the physical
   *  game (Nov 2026 ruling: no auto-allocation of choice power). The grant queues
   *  behind any pending decision and is prompted when the action settles. Grants
   *  to off-turn players (reactions, auras) still auto-allocate cap-aware. */
  private grantChoicePower(p: Player, amount: number, label: string): void {
    if (amount <= 0) return;
    if (p.id !== this.getCurrentPlayer().id) {
      this.gainChoicePower(p, amount, label);
      return;
    }
    if (!this._pendingInstallPowerChoices) this._pendingInstallPowerChoices = [];
    this._pendingInstallPowerChoices.push({ cardTitle: label, powerAmount: amount });
    this.log(`  ${label}: +${amount}⚡ (choose)`, 'reward');
  }

  private gainChoicePower(player: Player, amount: number, label: string): void {
    let remaining = amount;
    while (remaining > 0) {
      let best: SystemType | null = null;
      for (const sys of SYSTEMS) {
        if (player.currentPower[sys] >= player.maxPower[sys]) continue;
        if (best === null || player.currentPower[sys] > player.currentPower[best]) best = sys;
      }
      if (best === null) break; // every system at cap
      player.currentPower[best] += 1;
      remaining -= 1;
    }
    const granted = amount - remaining;
    if (granted > 0) {
      this.log(`  ${label}: +${granted}⚡`, 'reward');
    }
  }

  /** True if any of the player's installed cards sets the given boolean installData flag. */
  private hasInstallFlag(
    player: Player,
    flag: 'buysToHand' | 'mayBuyToTopOfDeck' | 'buyFromAnyStation' | 'completeAdjacentMissions' | 'peekAdjacentMissions' | 'hazardTargetAnywhere',
  ): boolean {
    return SYSTEMS.some(sys => {
      const install = player.installations[sys];
      if (!install || install.type !== 'action') return false;
      return !!(install as ActionCard & { instanceId: string }).installData?.[flag];
    });
  }

  /** Sum of a numeric installData field across the player's installed cards. */
  private sumInstallField(player: Player, field: 'weaponsAbilityDiscount'): number {
    let total = 0;
    for (const sys of SYSTEMS) {
      const install = player.installations[sys];
      if (install && install.type === 'action') {
        const v = (install as ActionCard & { instanceId: string }).installData?.[field];
        if (typeof v === 'number') total += v;
      }
    }
    return total;
  }

  /** True if an ability upgrade (tuning chip install, trophy, or gear) doubles this system ability. */
  private hasAbilityUpgrade(player: Player, system: SystemType, abilityIndex: number): boolean {
    for (const sys of SYSTEMS) {
      const install = player.installations[sys];
      if (install && install.type === 'action') {
        const up = (install as ActionCard & { instanceId: string }).installData?.abilityUpgrade;
        if (up && up.system === system && up.abilityIndex === abilityIndex) return true;
      }
      const gear = player.gearInstallations[sys];
      if (gear?.rewardData.abilityUpgrade) {
        const up = gear.rewardData.abilityUpgrade;
        if (up.system === system && up.abilityIndex === abilityIndex) return true;
      }
    }
    for (const trophy of player.trophies) {
      const up = trophy.rewardData.abilityUpgrade;
      if (up && up.system === system && up.abilityIndex === abilityIndex) return true;
    }
    return false;
  }

  /**
   * Fire event-driven install triggers on the player's installed cards:
   * conditionalPower / conditionalCredits / conditionalMoves with a matching
   * trigger, plus Detonator Relay's next-mission discount on 'onGiveHazard'
   * and Salvage Rig's power on 'onClearHazard'.
   * `excludeInstanceId` skips the card that caused the event (Synced Loop
   * only pays for installing ANOTHER card).
   */
  private fireInstallTriggers(player: Player, trigger: string, excludeInstanceId?: string): void {
    for (const sys of SYSTEMS) {
      const install = player.installations[sys];
      if (!install || install.type !== 'action') continue;
      if (excludeInstanceId && install.instanceId === excludeInstanceId) continue;
      const data = (install as ActionCard & { instanceId: string }).installData;
      if (!data) continue;

      if (data.conditionalPower && data.conditionalPower.trigger === trigger) {
        this.grantChoicePower(player,data.conditionalPower.amount, `${install.title} install`);
      }
      if (data.conditionalCredits && data.conditionalCredits.trigger === trigger) {
        player.credits += data.conditionalCredits.amount;
        this.log(`  ${install.title} install: +${data.conditionalCredits.amount} Credit${data.conditionalCredits.amount > 1 ? 's' : ''}`, 'reward');
      }
      if (data.conditionalMoves && data.conditionalMoves.trigger === trigger) {
        player.movesRemaining += data.conditionalMoves.amount;
        this.log(`  ${install.title} install: +${data.conditionalMoves.amount} move`, 'reward');
      }
      if (trigger === 'onGiveHazard' && data.nextMissionDiscountOnGiveHazard) {
        player.nextMissionDiscount = Math.max(player.nextMissionDiscount, data.nextMissionDiscountOnGiveHazard);
        this.log(`  ${install.title} install: next mission -${data.nextMissionDiscountOnGiveHazard}⚡`, 'reward');
      }
      if (trigger === 'onClearHazard' && data.onClearHazardPower) {
        this.grantChoicePower(player,data.onClearHazardPower, `${install.title} install`);
      }
      if (trigger === 'onMoveOntoStation' && data.onMoveOntoStationCredits) {
        player.credits += data.onMoveOntoStationCredits;
        this.log(`  ${install.title} install: +${data.onMoveOntoStationCredits} Credit${data.onMoveOntoStationCredits > 1 ? 's' : ''}`, 'reward');
      }
    }
  }

  /** Fire event-driven gear passives (e.g. Asteroid Siege's +1⚡ on receiving a hazard). */
  private fireGearPassives(player: Player, trigger: string): void {
    for (const sys of SYSTEMS) {
      const gear = player.gearInstallations[sys];
      if (!gear) continue;
      const passive = gear.rewardData.passive;
      if (passive && passive.trigger === trigger) {
        if (passive.power) {
          player.currentPower[sys] = Math.min(player.maxPower[sys], player.currentPower[sys] + passive.power);
          this.log(`  ${gear.title} (gear): +${passive.power}⚡ ${sys}`, 'reward');
        }
        if (passive.credits) {
          player.credits += passive.credits;
          this.log(`  ${gear.title} (gear): +${passive.credits} Credit${passive.credits > 1 ? 's' : ''}`, 'reward');
        }
      }
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Movement
  // ─────────────────────────────────────────────────────────────────────────

  canMove(player: Player, direction: -1 | 1): boolean {
    const newLocation = player.location + direction;
    return newLocation >= 1 && newLocation <= 6;
  }

  move(player: Player, direction: -1 | 1): boolean {
    if (!this.canMove(player, direction)) return false;

    // Check for Thruster Jam hazard: Can't move more than 1 space per turn
    if (this.playerHasActiveHazard(player, 'thruster-jam') && player.movesThisTurn >= 1) {
      this.log(`Thruster Jam: Cannot move more than 1 space this turn`, 'hazard');
      return false;
    }

    player.location = (player.location + direction) as 1 | 2 | 3 | 4 | 5 | 6;
    player.movesThisTurn++;
    this.log(`${player.name} moved to location ${player.location}`, 'action');

    // Reveal mission at this location if it's face-down
    this.revealMissionAtLocation(player.location, player);

    // v4: moving onto a station fires Auto-Dock installs and Fleet Arbitration trophies
    if ([1, 3, 5].includes(player.location)) {
      this.fireInstallTriggers(player, 'onMoveOntoStation');
      this.checkTrophyPassives(player, 'onMoveOntoStation');
      this.fireGearPassives(player, 'onMoveOntoStation');
    }

    return true;
  }

  private revealMissionAtLocation(location: number, revealer?: Player): void {
    const trackMission = this.state.trackMissions[location];
    if (trackMission && !trackMission.revealed) {
      trackMission.revealed = true;
      // Mark that info has been revealed - can't restart/undo anymore
      this.state.hasRevealedInfo = true;
      this.log(`Mission revealed at location ${location}: "${trackMission.mission.title}"`, 'info');

      // Wanderer: when YOU reveal a face-down mission (on your own turn),
      // +2⚡ and +1 card, max twice per turn.
      if (revealer && revealer.id === this.getCurrentPlayer().id) {
        const reveal = revealer.captain.ability.onRevealMission;
        if (reveal && revealer.captainRevealTriggersThisTurn < reveal.maxPerTurn) {
          revealer.captainRevealTriggersThisTurn++;
          if (reveal.power) {
            this.grantChoicePower(revealer, reveal.power, `${revealer.captain.name} ability`);
          }
          if (reveal.draw) {
            this.drawCards(revealer, reveal.draw);
            this.log(`  ${revealer.captain.name} ability: +${reveal.draw} card`, 'reward');
          }
        }
      }
    }
  }

  private playerHasActiveHazard(player: Player, hazardId: string): boolean {
    // Hazards are only "active" when in the player's hand (not buried in deck/discard)
    return player.hand.some(c => c.type === 'hazard' && c.id === hazardId);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Card Playing
  // ─────────────────────────────────────────────────────────────────────────

  canPlayCard(player: Player, cardInstanceId: string): boolean {
    const card = player.hand.find(c => c.instanceId === cardInstanceId);
    if (!card) return false;
    if (card.type === 'hazard') return false; // Can't play hazards

    // Check for Failsafe Lockdown: Max 2 cards this turn
    if (this.playerHasActiveHazard(player, 'failsafe-lockdown') && player.cardsPlayedThisTurn >= 2) {
      return false;
    }

    // One-time use enforcement: a card marked oneTimeUse can only be played
    // once PER GAME. Without this, a shuffled-back copy could be played again.
    const effectData = (card as ActionCard).effectData;
    if (effectData?.oneTimeUse && player.usedOneTimeCards.includes(card.id)) {
      return false;
    }

    return true;
  }

  playCard(player: Player, cardInstanceId: string, powerAllocation?: PowerAllocation): boolean {
    if (!this.canPlayCard(player, cardInstanceId)) return false;

    const cardIndex = player.hand.findIndex(c => c.instanceId === cardInstanceId);
    const [card] = player.hand.splice(cardIndex, 1);
    player.played.push(card);
    player.cardsPlayedThisTurn++;

    this.log(`${player.name} played ${card.title}`, 'action');

    // Apply card effects
    this.applyCardEffects(player, card, powerAllocation);

    return true;
  }

  private applyCardEffects(player: Player, card: CardInstance, powerAllocation?: PowerAllocation): void {
    if (card.type === 'hazard') return;

    const effectData = card.type === 'starter'
      ? (card as typeof STARTING_CARDS[0] & { instanceId: string }).effectData
      : (card as ActionCard & { instanceId: string }).effectData;

    if (!effectData) return;

    // Check Overloaded Circuits hazard: max +2 power from cards this turn
    const hasOverloadedCircuits = this.playerHasActiveHazard(player, 'overloaded-circuits');

    // Mandatory trash COST ("Trash a card: +X") must resolve BEFORE any payoff —
    // otherwise an inline power allocation pays out even when the cost can't be
    // paid. Defer the whole effect (and the player's allocation) behind the trash.
    if (effectData.mustTrash) {
      this.state.pendingAction = {
        type: 'trashCard',
        playerId: player.id,
        data: {
          amount: effectData.mustTrash,
          source: 'hand',
          cardTitle: card.title,
          mandatory: true,
          deferredEffects: effectData,
          deferredAllocation: powerAllocation ?? null,
        },
      };
      return; // Everything applies after the trash resolves (or is forfeited)
    }

    // Credits
    if (effectData.credits) {
      player.credits += effectData.credits;
      this.log(`  +${effectData.credits} Credits`, 'reward');
      this.checkTrophyPassives(player, 'onGainCredits');
    }

    // Direct power (capped by Overloaded Circuits if active)
    if (effectData.power) {
      if (hasOverloadedCircuits) {
        const cappedPower: Partial<PowerState> = {};
        for (const sys of SYSTEMS) {
          if (effectData.power[sys]) {
            const remaining = Math.max(0, 2 - player.powerGainedFromCardsThisTurn);
            const capped = Math.min(effectData.power[sys]!, remaining);
            if (capped > 0) {
              cappedPower[sys] = capped;
              player.powerGainedFromCardsThisTurn += capped;
            }
          }
        }
        if (Object.keys(cappedPower).length > 0) {
          this.addPower(player, cappedPower);
        }
        if (player.powerGainedFromCardsThisTurn >= 2) {
          this.log(`  Overloaded Circuits: power from cards capped at 2`, 'hazard');
        }
      } else {
        this.addPower(player, effectData.power);
      }
      const powerStr = SYSTEMS.filter(s => effectData.power![s])
        .map(s => `+${effectData.power![s]} ${s}`)
        .join(', ');
      this.log(`  ${powerStr}`, 'reward');
    }

    // Power choice - use allocation if provided, otherwise prompt needed
    if (effectData.powerChoice && powerAllocation) {
      let total = getTotalPower(powerAllocation);
      if (hasOverloadedCircuits) {
        const remaining = Math.max(0, 2 - player.powerGainedFromCardsThisTurn);
        total = Math.min(total, remaining);
        player.powerGainedFromCardsThisTurn += total;
      }
      if (total === effectData.powerChoice || (hasOverloadedCircuits && total >= 0)) {
        // Cap each system proportionally if overloaded
        if (hasOverloadedCircuits && total < effectData.powerChoice) {
          const ratio = total / effectData.powerChoice;
          const capped: PowerAllocation = { weapons: 0, computers: 0, engines: 0, logistics: 0 };
          let allocated = 0;
          for (const sys of SYSTEMS) {
            const amount = Math.floor(powerAllocation[sys] * ratio);
            capped[sys] = amount;
            allocated += amount;
          }
          // Distribute remaining
          if (allocated < total) {
            for (const sys of SYSTEMS) {
              if (powerAllocation[sys] > 0 && allocated < total) {
                capped[sys]++;
                allocated++;
              }
            }
          }
          this.addPower(player, capped);
          this.log(`  Overloaded Circuits: power from cards capped at 2`, 'hazard');
        } else {
          this.addPower(player, powerAllocation);
        }
      }
    }

    // Movement
    if (effectData.moves) {
      player.movesRemaining += effectData.moves;
      this.log(`  +${effectData.moves} moves`, 'reward');
    }

    // Card draw
    if (effectData.draw) {
      this.drawCards(player, effectData.draw);
      this.log(`  Drew ${effectData.draw} cards`, 'reward');
    }

    // Conditional card draw (Gravity Sling: +1 card if moved 2+ this turn)
    if (effectData.conditionalDraw) {
      const { trigger, amount } = effectData.conditionalDraw;
      let triggered = false;
      switch (trigger) {
        case 'moved2plus':
          triggered = player.movesThisTurn >= 2;
          break;
      }
      if (triggered) {
        this.drawCards(player, amount);
        this.log(`  +${amount} Card (${trigger})`, 'reward');
      }
    }

    // Conditional play-time power (Remote Uplink: +2⚡ if 7+ cards played this turn)
    if (effectData.conditionalPower) {
      const { trigger, amount } = effectData.conditionalPower;
      let triggered = false;
      switch (trigger) {
        case 'cardsPlayed7plus':
          triggered = player.cardsPlayedThisTurn >= 7;
          break;
      }
      if (triggered) {
        this.grantChoicePower(player,amount, `(${trigger})`);
      }
    }

    // Discounts
    if (effectData.buyDiscount) {
      player.buyDiscount += effectData.buyDiscount;
    }
    if (effectData.installDiscount) {
      player.installDiscount += effectData.installDiscount;
    }
    if (effectData.missionDiscount) {
      player.missionDiscount += effectData.missionDiscount;
    }

    // Conditional mission discount (Targeting Array: -1⚡ missions if weapons ≥ 3)
    if (effectData.conditionalMissionDiscount) {
      const { trigger, amount } = effectData.conditionalMissionDiscount;
      let triggered = false;
      switch (trigger) {
        case 'weaponsPower3plus':
          triggered = player.currentPower.weapons >= 3;
          break;
      }
      if (triggered) {
        player.missionDiscount += amount;
        this.log(`  Mission -${amount}⚡ (${trigger})`, 'reward');
      }
    }

    // Extra plays
    if (effectData.extraPlay) {
      player.extraPlays += effectData.extraPlay;
    }

    // ── v4 play effects (non-pending) ───────────────────────────────────────

    // Intimidation: spend Weapons ⚡ as credits when buying this turn
    if (effectData.weaponsAsCreditsThisTurn) {
      player.weaponsAsCreditsThisTurn = true;
      this.log(`  Weapons ⚡ may be spent as credits this turn`, 'reward');
    }

    // Interceptor Mode: arm "+N⚡ if you complete a mission this turn"
    if (effectData.powerOnMissionThisTurn) {
      player.missionBonusPowerThisTurn += effectData.powerOnMissionThisTurn;
      this.log(`  +${effectData.powerOnMissionThisTurn}⚡ if you complete a mission this turn`, 'reward');
    }

    // Scorch Protocol v4: +N Fame if you cleared a hazard this turn
    if (effectData.fameIfClearedHazard) {
      if (player.hazardsClearedThisTurn > 0) {
        player.fame += effectData.fameIfClearedHazard;
        this.log(`  +${effectData.fameIfClearedHazard} Fame (cleared a hazard this turn)`, 'reward');
      }
    }

    // One-time use: trash the card after playing (remove from played pile
    // entirely) AND record the card id so it can't be replayed if re-drawn.
    if (effectData.oneTimeUse) {
      const playedIdx = player.played.findIndex(c => c.instanceId === card.instanceId);
      if (playedIdx >= 0) {
        player.played.splice(playedIdx, 1);
        this.log(`  ${card.title} is consumed (one-time use)`, 'info');
      }
      if (!player.usedOneTimeCards.includes(card.id)) {
        player.usedOneTimeCards.push(card.id);
      }
    }

    // (mustTrash is handled at the TOP of this method — cost before payoff.)

    // Optional trash on play (Efficient Routing / Refit Contract / Salvage Network):
    // "+X Credits. You may trash N card(s)" — prompt, don't silently skip.
    if (effectData.mayTrash && !this.state.pendingAction
        && (player.hand.length > 0 || player.discard.length > 0 || player.played.length > 0)) {
      this.state.pendingAction = {
        type: 'trashCard',
        playerId: player.id,
        data: { amount: effectData.mayTrash, source: 'both', cardTitle: card.title },
      };
    }

    // Power per installation (Synced Loop: +N per installation on ship)
    if (effectData.powerPerInstallation) {
      const installCount = SYSTEMS.filter(s => player.installations[s] !== null).length;
      const bonus = effectData.powerPerInstallation * installCount;
      if (bonus > 0) {
        this.grantChoicePower(player,bonus, `(${installCount} installations)`);
      }
    }

    // Fame if hazards (Scorch Protocol: +N fame if M+ hazards in deck)
    if (effectData.fameIfHazards) {
      const { count, fame } = effectData.fameIfHazards;
      const totalHazards = this.countPlayerHazards(player);
      if (totalHazards >= count) {
        player.fame += fame;
        this.log(`  +${fame} Fame (${totalHazards} hazards in deck)`, 'reward');
      }
    }

    // Extra turn (Temporal Jump)
    if (effectData.extraTurn) {
      this.state.extraTurnQueued = true;
      this.log(`  Extra turn activated!`, 'reward');
    }

    // Play from discard (Echo Engine: play top card of discard pile)
    if (effectData.playFromDiscard) {
      if (player.discard.length > 0) {
        const topCard = player.discard[player.discard.length - 1];
        if (topCard.type !== 'hazard') {
          player.discard.pop();
          this.log(`  Replaying ${topCard.title} from discard`, 'reward');
          player.played.push(topCard);
          this.applyCardEffects(player, topCard);
        } else {
          this.log(`  Top of discard is a hazard (${topCard.title}), cannot replay`, 'info');
        }
      } else {
        this.log(`  Discard pile is empty, nothing to replay`, 'info');
      }
    }

    // Hazard to all players at same location (Pulse Grenade)
    if (effectData.hazardAllAtLocation) {
      const targets = this.state.players.filter(p => p.id !== player.id && p.location === player.location);
      let hazardsGiven = 0;
      for (const target of targets) {
        if (this.giveHazard(player, target)) {
          hazardsGiven++;
        }
      }
      if (targets.length === 0) {
        this.log(`  No other players at location ${player.location}`, 'info');
      }
    }

    // Hazard to all players (Chain Reaction, Detonator Relay)
    if (effectData.hazardAll) {
      const targets = this.state.players.filter(p => p.id !== player.id);
      // The per-hazard ⚡ rider rides each give, so it still pays out correctly
      // when some defenders' block decisions resolve later (blockHazard pending).
      for (const target of targets) {
        this.giveHazard(player, target, { onGivePower: effectData.powerPerHazard });
      }
    }

    // Give hazard (single target - needs player selection, must be at same location)
    if (effectData.giveHazard) {
      const validTargets = this.state.players.filter(p =>
        p.id !== player.id && p.location === player.location
      );
      if (validTargets.length > 0) {
        this.state.pendingAction = {
          type: 'targetPlayer',
          playerId: player.id,
          data: {
            cardTitle: card.title,
            bonusIfHadHazard: effectData.bonusIfHadHazard,
            moveOther: effectData.moveOther,
            source: 'giveHazardAtLocation',
            targetPlayerIds: validTargets.map(p => p.id),
          },
        };
      } else {
        this.log(`  No targets at location for hazard`, 'info');
      }
    }

    // Give hazard anywhere (Overload Conduit - can target any player)
    if (effectData.giveHazardAnywhere) {
      const validTargets = this.state.players.filter(p => p.id !== player.id);
      if (validTargets.length > 0) {
        this.state.pendingAction = {
          type: 'targetPlayer',
          playerId: player.id,
          data: {
            cardTitle: card.title,
            source: 'giveHazardAnywhere',
            targetPlayerIds: validTargets.map(p => p.id),
          },
        };
      }
    }

    // Move other player (Mag-Leash: when no giveHazard, standalone moveOther)
    if (effectData.moveOther && !effectData.giveHazard) {
      const validTargets = this.state.players.filter(p => p.id !== player.id);
      if (validTargets.length > 0) {
        this.state.pendingAction = {
          type: 'moveOtherPlayer',
          playerId: player.id,
          data: {
            cardTitle: card.title,
            amount: effectData.moveOther,
            targetPlayerIds: validTargets.map(p => p.id),
          },
        };
      }
    }

    // ── Player Interaction Effects ──────────────────────────────────────────

    // Force discard (Signal Jam: opponent at location discards 1, they choose)
    if (effectData.forceDiscard) {
      const targets = this.getInteractionTargets(player, effectData.forceDiscard.target);
      if (targets.length > 0) {
        this.startInteraction(player, targets, 'forceDiscard', card.title, {
          amount: effectData.forceDiscard.amount,
        });
      }
    }

    // Reveal hand + force discard choice (Data Breach: you see opponent's hand, you choose their discard)
    if (effectData.revealHand && effectData.forceDiscardChoice) {
      const targets = this.getInteractionTargets(player, 'playerAtLocation');
      if (targets.length > 0) {
        this.startInteraction(player, targets, 'revealAndChooseDiscard', card.title);
      }
    }

    // Drain power (Ramming Speed: opponent at location loses 1⚡, they choose system)
    if (effectData.drainPower) {
      const targets = this.getInteractionTargets(player, effectData.drainPower.target);
      // Only target opponents who have power to lose
      const poweredTargets = targets.filter(t =>
        SYSTEMS.some(s => t.currentPower[s] > 0)
      );
      if (poweredTargets.length > 0) {
        this.startInteraction(player, poweredTargets, 'drainPower', card.title, {
          amount: effectData.drainPower.amount,
        });
      }
    }

    // Pull player (Tractor Beam: pull player from adjacent location to yours)
    if (effectData.pullPlayer) {
      const adjacentTargets = this.state.players.filter(p =>
        p.id !== player.id && Math.abs(p.location - player.location) <= effectData.pullPlayer!.range
      );
      if (adjacentTargets.length === 1) {
        // Auto-select single target
        const target = adjacentTargets[0];
        target.location = player.location;
        this.revealMissionAtLocation(target.location);
        this.log(`${player.name} pulled ${target.name} to location ${player.location}`, 'action');
      } else if (adjacentTargets.length > 1) {
        this.state.pendingAction = {
          type: 'targetPlayer',
          playerId: player.id,
          data: {
            cardTitle: card.title,
            interactionType: 'pullPlayer',
            targetPlayerIds: adjacentTargets.map(p => p.id),
          },
        };
      }
    }

    // Force uninstall (Repo Order: opponent at location returns installed card, they choose)
    if (effectData.forceUninstall) {
      const targets = this.getInteractionTargets(player, effectData.forceUninstall.target);
      // Only target opponents who have installations
      const installTargets = targets.filter(t =>
        SYSTEMS.some(s => t.installations[s] !== null)
      );
      if (installTargets.length > 0) {
        this.startInteraction(player, installTargets, 'forceUninstall', card.title);
      }
    }

    // Force uninstall or discard (Contract Breach: you choose mode, then opponent suffers)
    if (effectData.forceUninstallOrDiscard) {
      const targets = this.getInteractionTargets(player, effectData.forceUninstallOrDiscard.target);
      if (targets.length > 0) {
        this.startInteraction(player, targets, 'forceUninstallOrDiscard', card.title, {
          discardAmount: effectData.forceUninstallOrDiscard.discardAmount,
        });
      }
    }

    // ── v4 play effects (pending-setting) ───────────────────────────────────

    // Remote Uplink: reallocate up to N⚡ among your systems
    if (effectData.reallocate) {
      if (getTotalPower(player.currentPower) > 0) {
        this.state.pendingAction = {
          type: 'reallocatePower',
          playerId: player.id,
          data: { amount: effectData.reallocate, cardTitle: card.title },
        };
      }
    }

    // Chain Reaction: give a hazard to up to N different opponents, +M⚡ each
    if (effectData.giveHazardUpTo) {
      const validTargets = this.state.players.filter(p => p.id !== player.id);
      if (validTargets.length > 0 && this.state.hazardDeck.length > 0) {
        this.state.pendingAction = {
          type: 'giveHazardUpTo',
          playerId: player.id,
          data: {
            cardTitle: card.title,
            remaining: Math.min(effectData.giveHazardUpTo.count, validTargets.length),
            alreadyTargeted: [],
            powerPerHazard: effectData.giveHazardUpTo.powerPerHazard,
            targetPlayerIds: validTargets.map(p => p.id),
          },
        };
      }
    }

    // Echo Engine v4: play a COPY of the top card of any player's discard pile
    if (effectData.playFromAnyDiscard) {
      const validIds = this.state.players
        .filter(p => p.discard.length > 0 && p.discard[p.discard.length - 1].type !== 'hazard')
        .map(p => p.id);
      if (validIds.length > 0) {
        this.state.pendingAction = {
          type: 'chooseDiscardPile',
          playerId: player.id,
          data: { cardTitle: card.title, targetPlayerIds: validIds },
        };
      } else {
        this.log(`  No playable card on top of any discard pile`, 'info');
      }
    }

    // Salvage Rig: clear one of your hazards for free
    if (effectData.clearOwnHazardFree) {
      const hazardsInHand = player.hand.filter(c => c.type === 'hazard');
      if (hazardsInHand.length > 0) {
        this.state.pendingAction = {
          type: 'clearOwnHazardFree',
          playerId: player.id,
          data: { cardTitle: card.title, hazards: hazardsInHand },
        };
      } else {
        this.log(`  No hazards in hand to clear`, 'info');
      }
    }

    // Repulsor Blast: push a player at your location 1 space (you choose direction)
    if (effectData.pushPlayer) {
      const targets = this.getInteractionTargets(player, 'playerAtLocation');
      if (targets.length > 0) {
        this.startInteraction(player, targets, 'pushPlayer', card.title, {
          amount: effectData.pushPlayer.distance,
        });
      } else {
        this.log(`  No players at your location to push`, 'info');
      }
    }

    // Siphon Array: steal 1⚡ from a player at your location (you choose their system)
    if (effectData.stealPower) {
      const targets = this.getInteractionTargets(player, effectData.stealPower.target)
        .filter(t => SYSTEMS.some(s => t.currentPower[s] > 0));
      if (targets.length > 0) {
        this.startInteraction(player, targets, 'stealPower', card.title, {
          amount: effectData.stealPower.amount,
        });
      } else {
        this.log(`  No players with power at your location`, 'info');
      }
    }
  }

  // Get valid interaction targets based on target type
  private getInteractionTargets(player: Player, target: string): Player[] {
    if (target === 'playerAtLocation') {
      return this.state.players.filter(p => p.id !== player.id && p.location === player.location);
    } else if (target === 'anyPlayer') {
      return this.state.players.filter(p => p.id !== player.id);
    }
    return [];
  }

  // Start an interaction: auto-select single target or prompt for multi-target
  private startInteraction(
    player: Player,
    targets: Player[],
    interactionType: string,
    cardTitle: string,
    extra?: { amount?: number; discardAmount?: number }
  ): void {
    if (targets.length === 1) {
      // Auto-select single target, chain directly to interaction
      this.chainInteraction(player, targets[0], interactionType, cardTitle, extra);
    } else {
      // Multiple targets: prompt for selection
      this.state.pendingAction = {
        type: 'targetPlayer',
        playerId: player.id,
        data: {
          cardTitle,
          interactionType,
          targetPlayerIds: targets.map(p => p.id),
          amount: extra?.amount,
          discardAmount: extra?.discardAmount,
        },
      };
    }
  }

  // Chain from target selection into the actual interaction pending action
  private chainInteraction(
    player: Player,
    target: Player,
    interactionType: string,
    cardTitle: string,
    extra?: { amount?: number; discardAmount?: number }
  ): void {
    switch (interactionType) {
      case 'forceDiscard':
        this.state.pendingAction = {
          type: 'forceDiscard',
          playerId: target.id, // Opponent makes the choice
          data: {
            amount: extra?.amount ?? 1,
            originPlayerId: player.id,
            cardTitle,
          },
        };
        break;

      case 'revealAndChooseDiscard':
        // Filter out hazards from revealed hand (they can't discard hazards)
        const visibleHand = target.hand.filter(c => c.type !== 'hazard');
        if (visibleHand.length > 0) {
          this.state.pendingAction = {
            type: 'chooseOpponentDiscard',
            playerId: player.id, // Active player makes the choice
            data: {
              cardTitle,
              targetPlayerId: target.id,
              opponentHand: visibleHand,
            },
          };
        }
        break;

      case 'drainPower':
        this.state.pendingAction = {
          type: 'choosePowerLoss',
          playerId: target.id, // Opponent chooses which system
          data: {
            amount: extra?.amount ?? 1,
            originPlayerId: player.id,
            cardTitle,
          },
        };
        break;

      case 'pullPlayer':
        target.location = player.location;
        this.revealMissionAtLocation(target.location);
        this.log(`${player.name} pulled ${target.name} to location ${player.location}`, 'action');
        this.state.pendingAction = null; // No further action needed
        break;

      case 'pushPlayer':
        // v4 Repulsor Blast: the active player chooses the push direction
        this.state.pendingAction = {
          type: 'moveOtherPlayer',
          playerId: player.id,
          data: {
            cardTitle,
            amount: extra?.amount ?? 1,
            targetPlayerIds: [target.id],
            interactionType: 'push',
          },
        };
        break;

      case 'stealPower':
        // v4 Siphon Array: the active player chooses WHICH of the target's systems to drain;
        // the stolen power lands in the active player's same system.
        this.state.pendingAction = {
          type: 'choosePowerLoss',
          playerId: player.id,
          data: {
            amount: extra?.amount ?? 1,
            targetPlayerId: target.id,
            originPlayerId: player.id,
            interactionType: 'steal',
            cardTitle,
          },
        };
        break;

      case 'forceUninstall':
        this.state.pendingAction = {
          type: 'forceUninstall',
          playerId: target.id, // Opponent chooses which card
          data: {
            originPlayerId: player.id,
            cardTitle,
          },
        };
        break;

      case 'forceUninstallOrDiscard':
        // Check if opponent has installations — if not, default to discard
        const hasInstalls = SYSTEMS.some(s => target.installations[s] !== null);
        if (!hasInstalls) {
          // No installations — force discard directly
          this.state.pendingAction = {
            type: 'forceDiscard',
            playerId: target.id,
            data: {
              amount: extra?.discardAmount ?? 2,
              originPlayerId: player.id,
              cardTitle,
            },
          };
        } else {
          this.state.pendingAction = {
            type: 'interactionChoice',
            playerId: player.id, // Active player chooses the mode
            data: {
              cardTitle,
              targetPlayerId: target.id,
              discardAmount: extra?.discardAmount ?? 2,
            },
          };
        }
        break;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Hazards
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * v4: Discount Countermeasures install — reaction: discard a card to BLOCK an
   * incoming hazard. Dec 2026: the DEFENDER decides (which card to pitch, or to
   * decline and take the hazard), via a `blockHazard` pending — matching the
   * physical game. AI defenders keep the old auto-resolution (block with the
   * cheapest card) so simulations stay decision-free.
   */

  /** An available blocker install on the defender, or null. */
  private findBlocker(toPlayer: Player): { install: ActionCard & { instanceId: string }; reaction: { discardCost: number; draw?: number; powerChoice?: number; oncePerTurn?: boolean } } | null {
    for (const sys of SYSTEMS) {
      const install = toPlayer.installations[sys];
      if (!install || install.type !== 'action') continue;
      const inst = install as ActionCard & { instanceId: string };
      const reaction = inst.installData?.reactionBlockHazard;
      if (!reaction) continue;
      // Nov 2026: the block is once per turn (resets at every turn start)
      if (reaction.oncePerTurn && toPlayer.usedInstallAbilities[inst.instanceId]) continue;
      const discardable = toPlayer.hand.filter(c => c.type !== 'hazard');
      if (discardable.length < reaction.discardCost) continue;
      return { install: inst, reaction };
    }
    return null;
  }

  /** Pay a block: discard the chosen cards (cheapest fill-in), bonuses, mark used. */
  private executeBlock(
    toPlayer: Player,
    blocker: NonNullable<ReturnType<GameEngine['findBlocker']>>,
    discardIds?: string[],
  ): void {
    const { install, reaction } = blocker;
    const chosen: CardInstance[] = (discardIds ?? [])
      .map(id => toPlayer.hand.find(c => c.instanceId === id && c.type !== 'hazard'))
      .filter((c): c is CardInstance => !!c)
      .slice(0, reaction.discardCost);
    const fill = toPlayer.hand
      .filter(c => c.type !== 'hazard' && !chosen.includes(c))
      .sort((a, b) => ((a as ActionCard).cost ?? 0) - ((b as ActionCard).cost ?? 0));
    const toDiscard = [...chosen, ...fill].slice(0, reaction.discardCost);
    for (const c of toDiscard) {
      this.discardCard(toPlayer, c.instanceId);
      this.log(`${toPlayer.name} discards ${c.title} — ${install.title} blocks the hazard!`, 'action');
    }
    if (reaction.draw) this.drawCards(toPlayer, reaction.draw);
    if (reaction.powerChoice) this.gainChoicePower(toPlayer, reaction.powerChoice, `${install.title} reaction`);
    if (reaction.oncePerTurn) toPlayer.usedInstallAbilities[install.instanceId] = 1;
  }

  /**
   * Set a follow-up pending, tucking it under an in-flight blockHazard decision
   * (at the end of its resume chain) instead of overwriting it.
   */
  private setOrSuspendPending(p: PendingAction): void {
    let cur = this.state.pendingAction;
    if (!cur || cur.type !== 'blockHazard') { this.state.pendingAction = p; return; }
    while (cur.data?.resumePending) cur = cur.data.resumePending;
    (cur.data ??= {}).resumePending = p;
  }

  /**
   * Offer the block decision for an incoming hazard. Returns 'blocked' (AI
   * auto-blocked), 'pending' (human defender must decide), or 'none'.
   */
  private offerBlock(
    fromPlayer: Player,
    toPlayer: Player,
    give: { giveSource: 'deck' | 'hand' | 'passOnClear'; hazardInstanceId?: string; hazardTitle?: string; card?: CardInstance; onGivePower?: number },
  ): 'blocked' | 'pending' | 'none' {
    const blocker = this.findBlocker(toPlayer);
    if (!blocker) return 'none';
    if (toPlayer.isAI) {
      this.executeBlock(toPlayer, blocker);
      return 'blocked';
    }
    this.setOrSuspendPending({
      type: 'blockHazard',
      playerId: toPlayer.id,
      data: {
        cardTitle: blocker.install.title,
        originPlayerId: fromPlayer.id,
        ...give,
      },
    });
    this.log(`${toPlayer.name} may block the incoming hazard with ${blocker.install.title}`, 'hazard');
    return 'pending';
  }

  /** The unconditional deck give (after any block decision has been declined/skipped). */
  private performGiveFromDeck(fromPlayer: Player, toPlayer: Player, onGivePower?: number): boolean {
    if (this.state.hazardDeck.length === 0) return false;
    const hazard = this.state.hazardDeck.pop()!;
    toPlayer.discard.push(hazard);
    toPlayer.hazardsInDeck++;
    fromPlayer.hazardsGivenThisTurn++;
    this.stats?.onHazardGiven(fromPlayer.id, toPlayer.id);
    this.log(`${fromPlayer.name} gave ${toPlayer.name} a hazard: ${hazard.title}`, 'hazard');
    this.fireGiveHazardTriggers(fromPlayer, toPlayer);
    if (onGivePower) this.grantChoicePower(fromPlayer, onGivePower, 'hazard given');
    return true;
  }

  /** Everything that fires when a hazard is successfully given (any source). */
  private fireGiveHazardTriggers(fromPlayer: Player, toPlayer: Player): void {
    // v4 captain triggers
    if (fromPlayer.captain.ability.onGiveHazardPower) {
      this.grantChoicePower(fromPlayer, fromPlayer.captain.ability.onGiveHazardPower, `${fromPlayer.captain.name} ability`);
    }
    if (fromPlayer.captain.ability.pirate) {
      fromPlayer.fame += 2;
      this.log(`${fromPlayer.name}'s Pirate ability: +2 Fame`, 'reward');
    }

    // Trophy passive: onGiveHazard (e.g. Warlord's Convoy)
    this.checkTrophyPassives(fromPlayer, 'onGiveHazard');

    // Install triggers: Scrap Shot (+1⚡), Mag-Leash (+1 move), Detonator Relay (next mission -1⚡)
    this.fireInstallTriggers(fromPlayer, 'onGiveHazard');

    // Receiver's gear passives (Asteroid Siege: +1⚡ when receiving a hazard)
    this.fireGearPassives(toPlayer, 'onReceiveHazard');

    // Chain Reaction install: +N⚡ per hazard given
    for (const sys of SYSTEMS) {
      const install = fromPlayer.installations[sys];
      if (install && install.type === 'action') {
        const installData = (install as ActionCard & { instanceId: string }).installData;
        if (installData?.powerPerHazardGiven) {
          this.grantChoicePower(fromPlayer, installData.powerPerHazardGiven, `${install.title} install`);
        }
      }
    }
  }

  /**
   * Give a hazard from the deck. Returns true only when it was actually given —
   * false when the deck is empty, an AI defender auto-blocked, or a human
   * defender's blockHazard pending was queued (the give then completes, or not,
   * when THEY resolve it; onGivePower riders carry through the pending).
   */
  giveHazard(fromPlayer: Player, toPlayer: Player, opts?: { onGivePower?: number }): boolean {
    if (this.state.hazardDeck.length === 0) return false;
    const offered = this.offerBlock(fromPlayer, toPlayer, { giveSource: 'deck', onGivePower: opts?.onGivePower });
    if (offered !== 'none') return false;
    return this.performGiveFromDeck(fromPlayer, toPlayer, opts?.onGivePower);
  }

  /**
   * v4 Weapons 3⚡ ability (printed on the ship mats): give a hazard FROM YOUR
   * HAND to any player. The hazard moves from the giver's hand to the
   * receiver's discard; all on-give triggers fire. A blocked pass leaves the
   * hazard in the giver's hand (and the power stays spent).
   */
  passHazardFromHand(fromPlayer: Player, toPlayer: Player, hazardInstanceId?: string): boolean {
    const idx = hazardInstanceId
      ? fromPlayer.hand.findIndex(c => c.instanceId === hazardInstanceId && c.type === 'hazard')
      : fromPlayer.hand.findIndex(c => c.type === 'hazard');
    if (idx < 0) return false;

    const incoming = fromPlayer.hand[idx];
    const offered = this.offerBlock(fromPlayer, toPlayer, {
      giveSource: 'hand',
      hazardInstanceId: incoming.instanceId,
      hazardTitle: incoming.title, // a hand pass is a known card — the defender sees it
    });
    if (offered !== 'none') return false; // blocked (AI) or awaiting the defender's decision

    return this.performPassFromHand(fromPlayer, toPlayer, incoming.instanceId);
  }

  /** The unconditional pass of a just-cleared hazard card (after any block decision). */
  private performPassOnClear(fromPlayer: Player, toPlayer: Player, passed: CardInstance): void {
    toPlayer.discard.push(passed);
    toPlayer.hazardsInDeck++;
    fromPlayer.hazardsGivenThisTurn++;
    this.stats?.onHazardGiven(fromPlayer.id, toPlayer.id);
    this.log(`${fromPlayer.name} passes the cleared ${passed.title} to ${toPlayer.name}`, 'hazard');
    this.fireGiveHazardTriggers(fromPlayer, toPlayer);
  }

  /** The unconditional hand pass (after any block decision has been declined/skipped). */
  private performPassFromHand(fromPlayer: Player, toPlayer: Player, hazardInstanceId: string): boolean {
    const idx = fromPlayer.hand.findIndex(c => c.instanceId === hazardInstanceId && c.type === 'hazard');
    if (idx < 0) return false;
    const [hazard] = fromPlayer.hand.splice(idx, 1);
    fromPlayer.hazardsInDeck = Math.max(0, fromPlayer.hazardsInDeck - 1);
    toPlayer.discard.push(hazard);
    toPlayer.hazardsInDeck++;
    fromPlayer.hazardsGivenThisTurn++;

    this.stats?.onHazardGiven(fromPlayer.id, toPlayer.id);
    this.log(`${fromPlayer.name} passes ${hazard.title} from hand to ${toPlayer.name}`, 'hazard');

    this.fireGiveHazardTriggers(fromPlayer, toPlayer);

    return true;
  }

  // Check and apply trophy passive effects
  /**
   * Fire event-based credit triggers on installed gear. Covers things like
   * Encrypted Relay's "+1 credit on every mission completion" — the gear
   * is installed in a system slot and `data.conditionalCredits.trigger ===
   * 'onMission'` is read here rather than at turn start.
   */
  private fireGearCreditTrigger(player: Player, trigger: string): void {
    for (const system of SYSTEMS) {
      const gear = player.gearInstallations[system];
      if (!gear) continue;
      const data = gear.rewardData;
      if (data.conditionalCredits && data.conditionalCredits.trigger === trigger) {
        player.credits += data.conditionalCredits.amount;
        this.log(`  ${gear.title} (gear): +${data.conditionalCredits.amount} Credit${data.conditionalCredits.amount > 1 ? 's' : ''} (${trigger})`, 'reward');
      }
    }
  }

  private checkTrophyPassives(player: Player, trigger: string): void {
    for (const trophy of player.trophies) {
      const data = trophy.rewardData;

      // Legacy passive format: { trigger, power?, credits? }
      const passive = data.passive;
      if (passive && passive.trigger === trigger) {
        if (passive.power) {
          this.grantChoicePower(player,passive.power, `${trophy.title} trophy`);
        }
        if (passive.credits) {
          player.credits += passive.credits;
          this.log(`  ${trophy.title} trophy: +${passive.credits} Credits`, 'reward');
        }
      }

      // Newer format: trophies can also use conditionalPower / conditionalCredits
      // with a string trigger that matches one of the event names below.
      // (Smuggler Rendezvous uses conditionalPower trophies2plus; Fleet
      // Arbitration uses conditionalCredits atStation.)
      if (data.conditionalPower && matchesTrigger(data.conditionalPower.trigger, trigger, player)) {
        this.grantChoicePower(player,data.conditionalPower.amount, `${trophy.title} trophy`);
      }
      if (data.conditionalCredits && matchesTrigger(data.conditionalCredits.trigger, trigger, player)) {
        player.credits += data.conditionalCredits.amount;
        this.log(`  ${trophy.title} trophy: +${data.conditionalCredits.amount} Credits`, 'reward');
      }
    }
  }

  // Apply immediate effects when hazard is revealed in hand
  private applyHazardRevealEffect(player: Player, hazard: HazardCard & { instanceId: string }): void {
    switch (hazard.id) {
      case 'static-overload':
        // "Lose 1⚡ from a system" - reduce lowest system with power
        // Find a system with power > 0 and reduce it
        for (const system of SYSTEMS) {
          if (player.currentPower[system] > 0) {
            player.currentPower[system] -= 1;
            this.log(`  Static Overload: -1⚡ from ${system}`, 'hazard');
            break;
          }
        }
        break;

      // Most hazards are ongoing effects that just need to be in hand
      // and checked during relevant actions (moving, playing cards, etc.)
      // These don't need immediate application:
      // - scrambled-controls: "System abilities cost +1⚡"
      // - thruster-jam: "Can't move more than 1 space"
      // - corrupted-nav-chip: "Can't complete missions"
      // - warrant-issued: "Missions cost +2 Credits"
      // - rogue-ai-fragment: "Can't install cards"
      // - failsafe-lockdown: "Max 2 cards this turn"
      // - overloaded-circuits: "Max +2⚡ from cards this turn"
      // - corrosive-spores: "Can't install cards"
      // - smuggled-parasite: Reveal on draw (handled separately)
    }
  }

  canClearHazard(player: Player, hazardInstanceId: string): boolean {
    const hazard = player.hand.find(c => c.instanceId === hazardInstanceId && c.type === 'hazard');
    if (!hazard) return false;

    const hazardCard = hazard as HazardCard & { instanceId: string };
    const cost = hazardCard.clearCost;

    // Check credits
    if (cost.credits && player.credits < cost.credits) return false;

    // Check discard cost: need enough OTHER cards in hand to discard
    if (cost.discard) {
      const otherCards = player.hand.filter(c => c.instanceId !== hazardInstanceId).length;
      if (otherCards < cost.discard) return false;
    }

    // Check power requirements
    if (cost.power) {
      for (const system of SYSTEMS) {
        if (cost.power[system] && player.currentPower[system] < cost.power[system]!) {
          return false;
        }
      }
    }

    // Check spend all (with minimum)
    if (cost.spendAll) {
      const available = player.currentPower[cost.spendAll];
      if (cost.min && available < cost.min) return false;
    }

    // Check power from different systems
    if (cost.powerFromDifferent) {
      const systemsWithPower = SYSTEMS.filter(s => player.currentPower[s] >= 1);
      if (systemsWithPower.length < cost.powerFromDifferent) return false;
    }

    return true;
  }

  clearHazard(player: Player, hazardInstanceId: string, discardCardIds?: string[]): boolean {
    if (!this.canClearHazard(player, hazardInstanceId)) return false;

    const hazard = player.hand.find(c => c.instanceId === hazardInstanceId)!;
    const hazardCard = hazard as HazardCard & { instanceId: string };
    const cost = hazardCard.clearCost;

    // If powerFromDifferent is needed, prompt the player to choose systems
    if (cost.powerFromDifferent) {
      this.state.pendingAction = {
        type: 'hazardClearPower',
        playerId: player.id,
        data: {
          cardTitle: hazard.title,
          card: hazard,
          powerAmount: cost.powerFromDifferent,
        },
      };
      return true; // Wait for player to choose systems
    }

    // Discard costs must actually be paid: if the caller didn't pre-select
    // the discards, prompt for them (pre-fix, CLEAR_HAZARD carried no discard
    // selection and these hazards cleared for free).
    if (cost.discard && (!discardCardIds || discardCardIds.length < cost.discard)) {
      this.state.pendingAction = {
        type: 'forceDiscard',
        playerId: player.id,
        data: {
          amount: cost.discard,
          cardTitle: hazard.title,
          card: hazard,
          interactionType: 'hazardClearDiscard',
        },
      };
      return true; // Wait for the player to choose which cards to pitch
    }

    // Complete the clear immediately for other cost types
    return this.completeClearHazard(player, hazardInstanceId, discardCardIds);
  }

  private completeClearHazard(player: Player, hazardInstanceId: string, discardCardIds?: string[]): boolean {
    const hazardIndex = player.hand.findIndex(c => c.instanceId === hazardInstanceId);
    if (hazardIndex < 0) return false;
    const [hazard] = player.hand.splice(hazardIndex, 1);
    const hazardCard = hazard as HazardCard & { instanceId: string };
    const cost = hazardCard.clearCost;

    // Pay costs
    if (cost.credits) {
      player.credits -= cost.credits;
      this.stats?.onCreditSpent(player.id, cost.credits);
    }

    if (cost.power) {
      this.spendPower(player, cost.power); // spendPower already tracks stats
    }

    if (cost.spendAll) {
      const spent = player.currentPower[cost.spendAll];
      player.currentPower[cost.spendAll] = 0;
      this.stats?.onPowerSpent(player.id, spent);
    }

    if (cost.discard && discardCardIds) {
      for (const cardId of discardCardIds.slice(0, cost.discard)) {
        this.discardCard(player, cardId);
      }
    }

    player.hazardsInDeck--;
    player.hazardsClearedThisTurn++;
    this.stats?.onHazardCleared(player.id);
    this.log(`${player.name} cleared ${hazard.title}`, 'action');

    // v4: Daredevil — when you clear a hazard: +1⚡ and +1 credit
    const onClear = player.captain.ability.onClearHazard;
    if (onClear) {
      if (onClear.powerChoice) this.grantChoicePower(player,onClear.powerChoice, `${player.captain.name} ability`);
      if (onClear.credits) {
        player.credits += onClear.credits;
        this.log(`  ${player.captain.name} ability: +${onClear.credits} Credit`, 'reward');
      }
    }

    // v4: Salvage Rig install — when you clear a hazard: +1⚡
    this.fireInstallTriggers(player, 'onClearHazard');

    // Pass on clear: THE CLEARED CARD itself goes to a player at your location
    // (pre-fix it was shuffled to the deck bottom and a random deck hazard was
    // given instead). With no one at your location it returns to the deck.
    if (hazardCard.passOnClear) {
      const targets = this.state.players.filter(p => p.id !== player.id && p.location === player.location);
      if (targets.length > 0) {
        this.state.pendingAction = {
          type: 'targetPlayer',
          playerId: player.id,
          data: {
            cardTitle: hazard.title,
            card: hazard,
            source: 'passOnClear',
            targetPlayerIds: targets.map(p => p.id),
          },
        };
      } else {
        this.state.hazardDeck.unshift(hazard);
        this.log(`  No one at location ${player.location} — ${hazard.title} returns to the hazard deck`, 'info');
      }
    }

    return true;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Market / Buying Cards
  // ─────────────────────────────────────────────────────────────────────────

  getAvailableMarketStacks(player: Player): { station: 1 | 3 | 5; stacks: CardInstance[][] }[] {
    const result: { station: 1 | 3 | 5; stacks: CardInstance[][] }[] = [];

    // Can only buy from station at current location
    const stations = [1, 3, 5] as const;
    for (const station of stations) {
      if (player.location === station) {
        // Only return revealed stacks with cards
        const stacks = this.state.marketStacks[station]
          .filter(s => s.revealed && s.cards.length > 0)
          .map(s => s.cards);
        if (stacks.length > 0) {
          result.push({ station, stacks });
        }
      }
    }

    return result;
  }

  // v4 market rule: "Once per turn at a station, you may look through ONE stack —
  // it stays open afterward." One browse per turn TOTAL, in person only.
  canRevealMarketStack(player: Player, station: 1 | 3 | 5, stackIndex: number): boolean {
    const stackInfo = this.state.marketStacks[station][stackIndex];
    // Can't reveal if already revealed
    if (!stackInfo || stackInfo.revealed) return false;
    // T1 is always revealed, so this shouldn't apply
    if (station === 1) return true;
    // Browsing requires being at the station (Market Insider only remote-buys from OPEN stacks)
    if (player.location !== station) return false;
    // Only one stack browsed per turn, across all stations
    return ([1, 3, 5] as const).every(s => player.revealedStacksThisTurn[s] === false);
  }

  // Reveal a market stack when a player browses it (it stays open for everyone, permanently)
  revealMarketStack(station: 1 | 3 | 5, stackIndex: number): boolean {
    const player = this.getCurrentPlayer();
    const stackInfo = this.state.marketStacks[station][stackIndex];

    if (!stackInfo || stackInfo.revealed) return false;

    if (!this.canRevealMarketStack(player, station, stackIndex)) {
      this.log(`Cannot look through another stack this turn`, 'info');
      return false;
    }

    stackInfo.revealed = true;
    this.state.hasRevealedInfo = true;

    // Mark the one browse this turn
    if (station !== 1) {
      player.revealedStacksThisTurn[station] = stackIndex;
    }

    this.log(`Market stack at station ${station} was revealed`, 'info');
    return true;
  }

  /**
   * v4: credits available for buying, including Intimidation's Weapons-power-as-credits
   * (this turn only) and the Pirate's hazards-from-hand-as-credits.
   */
  effectiveCredits(player: Player): number {
    let total = player.credits;
    if (player.weaponsAsCreditsThisTurn) {
      total += player.currentPower.weapons;
    }
    if (player.captain.ability.pirate) {
      total += player.hand.filter(c => c.type === 'hazard').length;
    }
    return total;
  }

  /**
   * Pay a buy cost: Pirate hazards first (they're a liability — returned to the
   * hazard deck), then credits, then Weapons power (Intimidation).
   */
  private payBuyCost(player: Player, cost: number): boolean {
    if (this.effectiveCredits(player) < cost) return false;
    let remaining = cost;

    if (player.captain.ability.pirate) {
      while (remaining > 0) {
        const idx = player.hand.findIndex(c => c.type === 'hazard');
        if (idx < 0) break;
        const [hz] = player.hand.splice(idx, 1);
        player.hazardsInDeck = Math.max(0, player.hazardsInDeck - 1);
        this.state.hazardDeck.unshift(hz);
        remaining--;
        this.log(`  ${player.name} spends ${hz.title} as a credit (returned to hazard deck)`, 'action');
      }
    }

    const fromCredits = Math.min(player.credits, remaining);
    player.credits -= fromCredits;
    remaining -= fromCredits;
    if (fromCredits > 0) this.stats?.onCreditSpent(player.id, fromCredits);

    if (remaining > 0 && player.weaponsAsCreditsThisTurn) {
      const fromWeapons = Math.min(player.currentPower.weapons, remaining);
      player.currentPower.weapons -= fromWeapons;
      remaining -= fromWeapons;
      if (fromWeapons > 0) {
        this.stats?.onPowerSpent(player.id, fromWeapons);
        this.log(`  ${player.name} spends ${fromWeapons}⚡ Weapons as credits (Intimidation)`, 'action');
      }
    }

    return remaining === 0;
  }

  /**
   * Deliver a bought card: discard by default; Refit Contract sends it to hand;
   * Express Lane offers top-of-deck as a choice.
   */
  private deliverBoughtCard(player: Player, card: CardInstance): void {
    const toHand = this.hasInstallFlag(player, 'buysToHand');
    const mayTop = this.hasInstallFlag(player, 'mayBuyToTopOfDeck');

    if (mayTop) {
      const destinations: Array<'deck' | 'discard' | 'hand'> = ['deck', toHand ? 'hand' : 'discard'];
      this.state.pendingAction = {
        type: 'buyDestination',
        playerId: player.id,
        data: { boughtCard: card, destinations, cardTitle: card.title },
      };
      return;
    }
    if (toHand) {
      player.hand.push(card);
      this.log(`  ${card.title} goes to hand (Refit Contract)`, 'reward');
    } else {
      player.discard.push(card);
    }
  }

  /** Fire everything that triggers on buying a card (Trade Nexus install, Trade Route Mapping, etc.). */
  private fireOnBuyTriggers(player: Player): void {
    this.fireInstallTriggers(player, 'onBuy');
    this.checkTrophyPassives(player, 'onBuy');
    this.fireGearPassives(player, 'onBuy');
  }

  /** v4: a player can shop at a station in person, or anywhere with Market Insider installed. */
  private canShopAt(player: Player, station: 1 | 3 | 5): boolean {
    return player.location === station || this.hasInstallFlag(player, 'buyFromAnyStation');
  }

  canBuyCard(player: Player, station: 1 | 3 | 5, stackIndex: number, cardIndex?: number): boolean {
    // Must be at the station (or have Market Insider installed)
    if (!this.canShopAt(player, station)) return false;

    // Must have cards in stack
    const stacks = this.state.marketStacks[station];
    if (stackIndex >= stacks.length || stacks[stackIndex].cards.length === 0) return false;

    // Stack must be revealed (T2/T3 start face-down)
    if (!stacks[stackIndex].revealed) return false;

    // Get the card to buy (default to top card if not specified)
    const actualIndex = cardIndex ?? stacks[stackIndex].cards.length - 1;
    if (actualIndex < 0 || actualIndex >= stacks[stackIndex].cards.length) return false;

    const card = stacks[stackIndex].cards[actualIndex];
    if (card.type !== 'action') return false;

    const actionCard = card as ActionCard & { instanceId: string };
    const cost = Math.max(0, actionCard.cost - player.buyDiscount);

    return this.effectiveCredits(player) >= cost;
  }

  buyCard(player: Player, station: 1 | 3 | 5, stackIndex: number, cardIndex?: number): boolean {
    if (!this.canBuyCard(player, station, stackIndex, cardIndex)) return false;

    const stackInfo = this.state.marketStacks[station][stackIndex];
    const actualIndex = cardIndex ?? stackInfo.cards.length - 1;

    // Remove the card from the stack (splice removes by index, not pop)
    const [card] = stackInfo.cards.splice(actualIndex, 1);
    const actionCard = card as ActionCard & { instanceId: string };

    const cost = Math.max(0, actionCard.cost - player.buyDiscount);
    this.payBuyCost(player, cost);
    this.deliverBoughtCard(player, card);

    // Fame on purchase
    if (actionCard.fame) {
      player.fame += actionCard.fame;
      this.log(`  +${actionCard.fame} Fame from purchasing ${card.title}`, 'reward');
    }

    this.stats?.onCardBought(player.id, card.title);

    // Buying from a stack reveals info - mark info revealed
    this.state.hasRevealedInfo = true;

    // Reset buy discount after use
    player.buyDiscount = 0;

    this.log(`${player.name} bought ${card.title} for ${cost} credits`, 'action');

    // v4: on-buy triggers (Trade Nexus install, Trade Route Mapping trophy, ...)
    this.fireOnBuyTriggers(player);

    return true;
  }

  canBuyFameCard(player: Player): boolean {
    if (!this.state.fameMarketEnabled) return false;
    const station = player.location as 1 | 3 | 5;
    if (station !== 1 && station !== 3 && station !== 5) return false;
    const slot = this.state.fameMarket[station];
    if (!slot || slot.remaining <= 0) return false;
    return player.credits >= slot.card.cost;
  }

  // Buy a Fame card: pay credits, gain Fame immediately, set aside (never enters
  // the deck), decrement the finite supply. Victory (25 Fame) is checked at end of turn.
  buyFameCard(player: Player): boolean {
    if (!this.canBuyFameCard(player)) return false;
    const station = player.location as 1 | 3 | 5;
    const slot = this.state.fameMarket[station]!;
    player.credits -= slot.card.cost;
    player.fame += slot.card.fame;
    player.fameCardsBought.push(slot.card);
    slot.remaining -= 1;
    this.state.hasRevealedInfo = true;
    this.stats?.onCreditSpent(player.id, slot.card.cost);
    this.log(`${player.name} bought ${slot.card.title} (+${slot.card.fame} Fame) for ${slot.card.cost} credits`, 'reward');
    return true;
  }

  canBuyAndInstall(player: Player, station: 1 | 3 | 5, stackIndex: number, _targetSystem: SystemType, cardIndex?: number): boolean {
    // Must be at the station (or have Market Insider installed)
    if (!this.canShopAt(player, station)) return false;

    // Must have cards in stack
    const stacks = this.state.marketStacks[station];
    if (stackIndex >= stacks.length || stacks[stackIndex].cards.length === 0) return false;

    // Stack must be revealed
    if (!stacks[stackIndex].revealed) return false;

    // Get the card to buy (default to top card if not specified)
    const actualIndex = cardIndex ?? stacks[stackIndex].cards.length - 1;
    if (actualIndex < 0 || actualIndex >= stacks[stackIndex].cards.length) return false;

    const card = stacks[stackIndex].cards[actualIndex];
    if (card.type !== 'action') return false;

    const actionCard = card as ActionCard & { instanceId: string };

    // Must be installable
    if (!actionCard.installCost) return false;

    // Check for hazards that prevent installation
    if (this.playerHasActiveHazard(player, 'rogue-ai-fragment')) return false;
    if (this.playerHasActiveHazard(player, 'corrosive-spores')) return false;

    // Calculate total cost (buy + install, with discounts)
    const buyCost = Math.max(0, actionCard.cost - player.buyDiscount);
    const installCost = Math.max(0, actionCard.installCost - player.installDiscount);
    const totalCost = buyCost + installCost;

    return this.effectiveCredits(player) >= totalCost;
  }

  buyAndInstall(player: Player, station: 1 | 3 | 5, stackIndex: number, targetSystem: SystemType, cardIndex?: number): boolean {
    if (!this.canBuyAndInstall(player, station, stackIndex, targetSystem, cardIndex)) return false;

    const stackInfo = this.state.marketStacks[station][stackIndex];
    const actualIndex = cardIndex ?? stackInfo.cards.length - 1;

    // Remove the card from the stack
    const [card] = stackInfo.cards.splice(actualIndex, 1);
    const actionCard = card as ActionCard & { instanceId: string };

    // Calculate costs
    const buyCost = Math.max(0, actionCard.cost - player.buyDiscount);
    const installCost = Math.max(0, actionCard.installCost! - player.installDiscount);
    const totalCost = buyCost + installCost;

    // Pay total cost (credits, plus Pirate hazards / Intimidation Weapons power)
    this.payBuyCost(player, totalCost);

    // Fame on purchase
    if (actionCard.fame) {
      player.fame += actionCard.fame;
      this.log(`  +${actionCard.fame} Fame from purchasing ${card.title}`, 'reward');
    }

    this.stats?.onCardBought(player.id, card.title);
    this.stats?.onCardInstalled(player.id);

    // Buying from a stack reveals info - mark info revealed
    this.state.hasRevealedInfo = true;

    // Reset discounts
    player.buyDiscount = 0;
    player.installDiscount = 0;

    // Remove old installation if present - goes to discard pile
    const oldInstallation = player.installations[targetSystem];
    if (oldInstallation) {
      player.discard.push(oldInstallation);
      this.log(`  ${oldInstallation.title} returned to discard`, 'info');
    }

    // Install the new card directly
    player.installations[targetSystem] = card;

    // Apply immediate install bonuses
    this.applyImmediateInstallBonus(player, actionCard, targetSystem);

    this.log(`${player.name} bought and installed ${card.title} for ${totalCost} credits`, 'action');

    // v4: on-buy triggers (Trade Nexus install, Trade Route Mapping trophy, ...)
    this.fireOnBuyTriggers(player);

    return true;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Missions
  // ─────────────────────────────────────────────────────────────────────────

  getMissionAtLocation(location: number): TrackMission | null {
    return this.state.trackMissions[location] ?? null;
  }

  /** v4: locations this player may complete missions at (own location, plus adjacent with Remote Ops). */
  getCompletableLocations(player: Player): number[] {
    const locations = [player.location as number];
    if (this.hasInstallFlag(player, 'completeAdjacentMissions')) {
      if (player.location - 1 >= 1) locations.push(player.location - 1);
      if (player.location + 1 <= 6) locations.push(player.location + 1);
    }
    return locations;
  }

  canCompleteMission(player: Player, verbose = false, location?: number): boolean {
    const targetLocation = location ?? player.location;

    // v4: Pirate cannot complete missions
    if (player.captain.ability.pirate) {
      if (verbose) this.log(`Mission check: the Pirate cannot complete missions`, 'info');
      return false;
    }

    // Must be your location — or adjacent with Remote Ops installed
    if (!this.getCompletableLocations(player).includes(targetLocation)) {
      if (verbose) this.log(`Mission check: location ${targetLocation} is out of reach`, 'info');
      return false;
    }

    const trackMission = this.getMissionAtLocation(targetLocation);
    if (!trackMission || !trackMission.revealed) {
      if (verbose) this.log(`Mission check: No revealed mission at location ${targetLocation}`, 'info');
      return false;
    }

    // Check for Corrupted Nav Chip hazard
    if (this.playerHasActiveHazard(player, 'corrupted-nav-chip')) {
      if (verbose) this.log(`Mission check: Blocked by Corrupted Nav Chip in hand`, 'info');
      return false;
    }

    const mission = trackMission.mission;
    const requirements = mission.requirements;

    // Check power requirements (with mission discount distributed as total budget)
    let discountRemaining = player.missionDiscount + player.nextMissionDiscount;
    let totalDeficit = 0;
    for (const system of SYSTEMS) {
      const base = requirements[system] ?? 0;
      if (base <= 0) continue;
      const discountForThis = Math.min(base, discountRemaining);
      discountRemaining -= discountForThis;
      const required = base - discountForThis;
      if (required > 0 && player.currentPower[system] < required) {
        totalDeficit += required - player.currentPower[system];
      }
    }
    if (totalDeficit > 0) {
      if (verbose) this.log(`Mission check: Not enough power (deficit: ${totalDeficit})`, 'info');
      return false;
    }

    // Check for Warrant Issued hazard (missions cost +2 credits)
    if (this.playerHasActiveHazard(player, 'warrant-issued')) {
      if (player.credits < 2) {
        if (verbose) this.log(`Mission check: Warrant Issued requires 2 credits, have ${player.credits}`, 'info');
        return false;
      }
    }

    return true;
  }

  completeMission(player: Player, location?: number): boolean {
    const targetLocation = location ?? player.location;
    if (!this.canCompleteMission(player, false, targetLocation)) return false;

    const trackMission = this.getMissionAtLocation(targetLocation)!;
    const mission = trackMission.mission;
    const requirements = mission.requirements;

    // Spend power (with discount distributed as total budget across systems)
    let spendDiscountRemaining = player.missionDiscount + player.nextMissionDiscount;
    let missionPowerSpent = 0;
    for (const system of SYSTEMS) {
      const base = requirements[system] ?? 0;
      if (base <= 0) continue;
      const discountForThis = Math.min(base, spendDiscountRemaining);
      spendDiscountRemaining -= discountForThis;
      const required = Math.max(0, base - discountForThis);
      if (required > 0) {
        player.currentPower[system] -= required;
        missionPowerSpent += required;
      }
    }
    this.stats?.onPowerSpent(player.id, missionPowerSpent);

    // Reset mission discounts (Detonator Relay's next-mission discount is one-shot)
    player.missionDiscount = 0;
    player.nextMissionDiscount = 0;

    // Warrant Issued hazard: pay 2 extra credits
    if (this.playerHasActiveHazard(player, 'warrant-issued')) {
      player.credits -= 2;
      this.stats?.onCreditSpent(player.id, 2);
      this.log(`  Warrant Issued: -2 Credits`, 'hazard');
    }

    // Grant fame
    player.fame += mission.fame;
    this.stats?.onMissionCompleted(player.id, mission.title);
    this.log(`${player.name} completed "${mission.title}" (+${mission.fame} Fame)`, 'action');

    // Apply rewards
    this.applyMissionRewards(player, mission);

    // Move mission to completed
    player.completedMissions.push(mission);
    if (mission.rewardType === 'trophy') {
      player.trophies.push(mission);
    }

    // Fire onMission trigger for gear + trophy conditional effects
    // (Encrypted Relay gear gives +1 credit per mission completion;
    // future trophies with onMission triggers would also fire here.)
    this.checkTrophyPassives(player, 'onMission');
    this.fireGearCreditTrigger(player, 'onMission');

    // v4: Interceptor Mode — "+N⚡ if you complete a mission this turn" (armed
    // earlier this turn by playing the card or at turn start by the install)
    if (player.missionBonusPowerThisTurn > 0) {
      this.grantChoicePower(player,player.missionBonusPowerThisTurn, 'Interceptor bonus');
      player.missionBonusPowerThisTurn = 0;
    }

    // v4: Leech Coupling — other players at this location with it installed gain +1⚡
    for (const other of this.state.players) {
      if (other.id === player.id || other.location !== targetLocation) continue;
      for (const sys of SYSTEMS) {
        const install = other.installations[sys];
        if (install && install.type === 'action') {
          const amount = (install as ActionCard & { instanceId: string }).installData?.onOpponentMissionHerePower;
          if (amount) {
            this.gainChoicePower(other, amount, `${other.name}'s ${install.title}`);
          }
        }
      }
    }

    // Clear mission slot — replacement happens at end of turn
    this.state.trackMissions[targetLocation] = null;
    this.state.pendingMissionReplacements.push(targetLocation);

    return true;
  }

  private applyMissionRewards(player: Player, mission: MissionInstance): void {
    const data = mission.rewardData;

    // Handle choice rewards first (e.g., "+2⚡ or +3 Credits")
    if (data.choice && data.choice.length > 0) {
      this.state.pendingAction = {
        type: 'missionRewardChoice',
        playerId: player.id,
        data: {
          mission,
          rewardType: mission.rewardType,
        },
      };
      this.log(`  Choose your reward!`, 'reward');
      return; // Wait for player choice
    }

    // Instant credits (all reward types can have this)
    if (data.credits) {
      player.credits += data.credits;
      this.log(`  +${data.credits} Credits`, 'reward');
    }

    // Handle based on reward type
    switch (mission.rewardType) {
      case 'bolt':
        // Instant reward - power goes directly to player's choice
        if (data.powerChoice) {
          // Set pending action to let player choose where to allocate power
          this.state.pendingAction = {
            type: 'missionReward',
            playerId: player.id,
            data: {
              mission,
              powerAmount: data.powerChoice,
              rewardType: 'bolt',
            },
          };
          this.log(`  Choose where to allocate +${data.powerChoice}⚡`, 'reward');
        }
        break;

      case 'gear':
        // Gear reward - the mission card itself gets installed to a system slot!
        // Player must choose which system to install it to
        this.state.pendingAction = {
          type: 'missionReward',
          playerId: player.id,
          data: {
            mission,
            powerAmount: data.powerChoice ?? 0,
            rewardType: 'gear',
          },
        };
        this.log(`  Choose a system to install this gear!`, 'reward');
        break;

      case 'trophy':
        // Trophy - passive effect, automatically tracked via trophies array
        // Trophies do NOT get installed to a system - they go to the trophies list only
        // Any immediate power still goes to player's choice
        if (data.powerChoice) {
          this.state.pendingAction = {
            type: 'missionReward',
            playerId: player.id,
            data: {
              mission,
              powerAmount: data.powerChoice,
              rewardType: 'trophy',
            },
          };
        }
        this.log(`  Trophy acquired: ${mission.reward} (passive effect)`, 'reward');
        break;
    }

    // Handle mayTrash (can happen with any reward type)
    if (data.mayTrash && !this.state.pendingAction) {
      this.state.pendingAction = {
        type: 'trashCard',
        playerId: player.id,
        data: { amount: data.mayTrash, source: 'both' },
      };
    }

    // Handle trashHazard
    if (data.trashHazard) {
      const hazardsInHand = player.hand.filter(c => c.type === 'hazard');
      if (hazardsInHand.length > 0) {
        this.trashCard(player, hazardsInHand[0].instanceId, 'hand');
      }
    }

    // One-shot conditional fame at completion time (Relic Excavation:
    // "+1 Fame if this is your 5th mission"). completedMissions.push()
    // happens AFTER applyMissionRewards in completeMission(), so the count
    // here is pre-push — e.g. mission5 means "this one makes it 5."
    if (data.conditionalFame) {
      const { trigger, amount } = data.conditionalFame;
      let triggered = false;
      switch (trigger) {
        case 'mission5':
          triggered = player.completedMissions.length + 1 >= 5;
          break;
      }
      if (triggered) {
        player.fame += amount;
        this.log(`  +${amount} Fame (${trigger})`, 'reward');
      }
    }

    // One-shot conditional reward at completion (Hazard Dump Zone:
    // "+4⚡, +1 Fame if trashed 2+ hazards this game").
    if (data.conditionalReward) {
      const { trigger, power, fame } = data.conditionalReward;
      let triggered = false;
      switch (trigger) {
        case 'trash2hazards':
          triggered = player.hazardsTrashedLifetime >= 2;
          break;
      }
      if (triggered) {
        if (fame) {
          player.fame += fame;
          this.log(`  +${fame} Fame (${trigger})`, 'reward');
        }
        if (power) {
          // No choice prompt for this edge case; auto-allocate cap-aware.
          this.grantChoicePower(player,power, `(${trigger})`);
        }
      }
    }
  }

  private replaceMission(location: number): void {
    const zone = ZONE_MAP[location];
    const pool = this.state.missionPools[zone];

    if (pool.length > 0) {
      const newMission = pool.pop()!;
      // Dec 2026 ruling: a replacement mission is only revealed if somebody is
      // AT that location when it arrives (end of the completing turn) —
      // otherwise it enters face-down like a setup mission, and reveals when
      // visited (which also feeds Wanderer triggers).
      const someoneThere = this.state.players.some(p => p.location === location);
      this.state.trackMissions[location] = {
        mission: newMission,
        revealed: someoneThere,
      };
      if (!someoneThere) {
        this.log(`A new mission arrives face-down at location ${location}`, 'info');
      }
    } else {
      this.state.trackMissions[location] = null;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // System Activation
  // ─────────────────────────────────────────────────────────────────────────

  /** Effective ability cost: base + Scrambled Controls, − Weapons Core discount (min 1). */
  getAbilityCost(player: Player, system: SystemType, abilityIndex: number): number {
    const ability = SYSTEM_CONFIG[system].abilities[abilityIndex];
    let cost = ability.cost;
    if (system === 'weapons') {
      const discount = this.sumInstallField(player, 'weaponsAbilityDiscount');
      if (discount > 0) cost = Math.max(1, cost - discount);
    }
    if (this.playerHasActiveHazard(player, 'scrambled-controls')) {
      cost += 1;
    }
    return cost;
  }

  canActivateSystem(player: Player, system: SystemType, abilityIndex: number): boolean {
    const abilities = SYSTEM_CONFIG[system].abilities;
    if (abilityIndex >= abilities.length) return false;

    // Check if already used this turn (each ability can only be used once per turn)
    // v4: the Pirate's Weapons abilities have NO once-per-turn limit.
    const pirateUnlimited = system === 'weapons' && player.captain.ability.pirate;
    if (player.usedSystemAbilities[system][abilityIndex] && !pirateUnlimited) {
      // Broker captain ability: can use one ability twice per turn
      if (player.captain.ability.doubleActivate && !player.usedCaptainAbility) {
        // Allow it - will mark captain ability as used in activateSystem
      } else {
        return false;
      }
    }

    // v4: passing a hazard from hand requires actually holding one
    if (abilities[abilityIndex].effect === 'passHazardFromHand' &&
        !player.hand.some(c => c.type === 'hazard')) {
      return false;
    }

    const cost = this.getAbilityCost(player, system, abilityIndex);
    return player.currentPower[system] >= cost;
  }

  activateSystem(player: Player, system: SystemType, abilityIndex: number, targetPlayerId?: number): boolean {
    if (!this.canActivateSystem(player, system, abilityIndex)) return false;

    const ability = SYSTEM_CONFIG[system].abilities[abilityIndex];
    const cost = this.getAbilityCost(player, system, abilityIndex);

    // v4: Chain Reaction install — hazard-giving abilities may target ANY location
    const rangeAnywhere = this.hasInstallFlag(player, 'hazardTargetAnywhere');
    const effectiveEffect =
      ability.effect === 'giveHazardAtLocation' && rangeAnywhere ? 'giveHazardAnywhere' : ability.effect;

    // For giveHazardAtLocation, validate targets BEFORE spending power
    if (effectiveEffect === 'giveHazardAtLocation') {
      if (targetPlayerId !== undefined) {
        const target = this.getPlayer(targetPlayerId);
        if (!target || target.location !== player.location) {
          this.log(`No valid target at location ${player.location}`, 'info');
          return false;
        }
      } else {
        const validTargets = this.state.players.filter(p =>
          p.id !== player.id && p.location === player.location
        );
        if (validTargets.length === 0) {
          this.log(`No valid targets at location ${player.location}`, 'info');
          return false;
        }
      }
    }

    // Trash ability needs something to trash (hand, played, or discard) BEFORE spending power
    if (ability.effect === 'trashCard'
        && player.hand.length === 0 && player.played.length === 0 && player.discard.length === 0) {
      this.log(`Nothing to trash`, 'info');
      return false;
    }

    // v4: upgraded abilities (tuning chips / Merchant Escort trophy / Strategist)
    const upgraded = this.hasAbilityUpgrade(player, system, abilityIndex);
    const strategistKeep2 = ability.effect === 'draw3keep1' && player.captain.ability.drawKeepUpgrade;

    // Broker captain ability: if ability was already used, this is the double-activate
    // (the Pirate's unlimited Weapons never consumes the Broker slot)
    const pirateUnlimited = system === 'weapons' && player.captain.ability.pirate;
    if (player.usedSystemAbilities[system][abilityIndex] && !pirateUnlimited &&
        player.captain.ability.doubleActivate && !player.usedCaptainAbility) {
      player.usedCaptainAbility = true;
      this.log(`${player.name}'s Broker ability: double activate!`, 'action');
    }

    // Mark ability as used this turn
    player.usedSystemAbilities[system][abilityIndex] = true;

    // Spend power
    player.currentPower[system] -= cost;
    this.stats?.onPowerSpent(player.id, cost);
    this.stats?.onSystemActivated(player.id);

    this.log(`${player.name} activated ${system}: ${(upgraded && ability.upgradedDescription) || ability.description}`, 'action');

    // Apply effect
    switch (effectiveEffect) {
      case 'giveHazardAtLocation':
        if (targetPlayerId !== undefined) {
          const target = this.getPlayer(targetPlayerId)!;
          this.giveHazard(player, target);
        } else {
          // Valid targets already verified in pre-check above
          this.state.pendingAction = {
            type: 'targetPlayer',
            playerId: player.id,
            data: {
              cardTitle: `Weapons ${cost}⚡ (at location)`,
              source: 'giveHazardAtLocation'
            },
          };
        }
        break;

      case 'giveHazardAnywhere':
        if (targetPlayerId !== undefined) {
          const target = this.getPlayer(targetPlayerId);
          if (target) {
            this.giveHazard(player, target);
          }
        } else {
          // Need to select a target - set pending action
          const validTargets = this.state.players.filter(p => p.id !== player.id);
          if (validTargets.length > 0) {
            this.state.pendingAction = {
              type: 'targetPlayer',
              playerId: player.id,
              data: {
                cardTitle: `Weapons ${cost}⚡ (any player)`,
                source: 'giveHazardAnywhere'
              },
            };
          } else {
            this.log(`No valid targets available`, 'info');
          }
        }
        break;

      case 'passHazardFromHand': {
        // v4 ship-mat ability: hand one of YOUR hazards to any player
        // (hazard-in-hand availability checked in canActivateSystem)
        if (targetPlayerId !== undefined) {
          const target = this.getPlayer(targetPlayerId);
          if (target && target.id !== player.id) {
            this.passHazardFromHand(player, target);
          }
        } else {
          const validTargets = this.state.players.filter(p => p.id !== player.id);
          if (validTargets.length > 0) {
            this.state.pendingAction = {
              type: 'targetPlayer',
              playerId: player.id,
              data: {
                cardTitle: `Weapons ${cost}⚡ (pass from hand)`,
                source: 'passHazardFromHand',
                targetPlayerIds: validTargets.map(p => p.id),
              },
            };
          } else {
            this.log(`No valid targets available`, 'info');
          }
        }
        break;
      }

      case 'draw1':
        this.state.hasRevealedInfo = true;
        // Overclocked Processor: the 1⚡ ability draws 2
        this.drawCards(player, upgraded ? 2 : 1);
        break;

      case 'draw3keep1': {
        // Draw 3 keep 1 — or, with the Strategist, draw 4 keep 2.
        this.state.hasRevealedInfo = true;
        const drawCount = strategistKeep2 ? 4 : 3;
        const keepCount = strategistKeep2 ? 2 : 1;
        const drawn = this.drawCards(player, drawCount);
        this.state.pendingAction = {
          type: 'draw3keep1',
          playerId: player.id,
          data: { cards: drawn, amount: keepCount },
        };
        break;
      }

      case 'move1':
        // Fuel Injector: the 1⚡ ability moves 2 spaces
        player.movesRemaining += upgraded ? 2 : 1;
        break;

      case 'gain1Credit':
        // Bulk Contracts / Merchant Escort: the 1⚡ ability yields 2 credits
        player.credits += upgraded ? 2 : 1;
        break;

      case 'trashCard':
        this.state.pendingAction = {
          type: 'trashCard',
          playerId: player.id,
          data: { amount: 1, source: 'both' },
        };
        break;
    }

    // Broker's double-activate is handled above (before marking ability as used)

    return true;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Installation
  // ─────────────────────────────────────────────────────────────────────────

  canInstallCard(player: Player, cardInstanceId: string, _targetSystem: SystemType): boolean {
    const card = player.hand.find(c => c.instanceId === cardInstanceId);
    if (!card || card.type !== 'action') return false;

    const actionCard = card as ActionCard & { instanceId: string };
    if (!actionCard.installCost) return false;

    // Check for hazards that prevent installation
    if (this.playerHasActiveHazard(player, 'rogue-ai-fragment')) return false;
    if (this.playerHasActiveHazard(player, 'corrosive-spores')) return false;

    // Check cost
    const cost = Math.max(0, actionCard.installCost - player.installDiscount);
    return player.credits >= cost;
  }

  installCard(player: Player, cardInstanceId: string, targetSystem: SystemType): boolean {
    if (!this.canInstallCard(player, cardInstanceId, targetSystem)) return false;

    const cardIndex = player.hand.findIndex(c => c.instanceId === cardInstanceId);
    if (cardIndex === -1) {
      this.log(`Card ${cardInstanceId} not found in hand for installation`, 'info');
      return false;
    }

    const [card] = player.hand.splice(cardIndex, 1);
    const actionCard = card as ActionCard & { instanceId: string };

    // Pay cost
    const cost = Math.max(0, actionCard.installCost! - player.installDiscount);
    player.credits -= cost;
    player.installDiscount = 0;

    this.stats?.onCreditSpent(player.id, cost);
    this.stats?.onCardInstalled(player.id);

    // Remove old installation if present - goes to discard pile
    const oldInstallation = player.installations[targetSystem];
    if (oldInstallation) {
      player.discard.push(oldInstallation);
      this.log(`  ${oldInstallation.title} returned to discard`, 'info');
    }

    // Install new card
    player.installations[targetSystem] = card;

    // Apply immediate install bonuses
    this.applyImmediateInstallBonus(player, actionCard, targetSystem);

    this.log(`${player.name} installed ${card.title} in ${targetSystem}`, 'action');

    return true;
  }

  // Apply install bonuses immediately when installing (not just at turn start)
  private applyImmediateInstallBonus(player: Player, card: ActionCard, _targetSystem: SystemType): void {
    if (!card.installData) return;

    const data = card.installData;
    const effects: string[] = [];

    // Power bonuses
    if (data.power) {
      for (const sys of SYSTEMS) {
        if (data.power[sys]) {
          player.currentPower[sys] = Math.min(player.maxPower[sys], player.currentPower[sys] + data.power[sys]!);
          effects.push(`+${data.power[sys]}⚡ ${sys}`);
        }
      }
    }

    // Power choice - let player choose where to allocate
    if (data.powerChoice) {
      this.state.pendingAction = {
        type: 'powerAllocation',
        playerId: player.id,
        data: {
          powerAmount: data.powerChoice,
          cardTitle: card.title,
        },
      };
      effects.push(`+${data.powerChoice}⚡ (choose)`);
    }

    // Movement
    if (data.moves) {
      player.movesRemaining += data.moves;
      effects.push(`+${data.moves} move`);
    }

    // Card draw
    if (data.draw) {
      this.drawCards(player, data.draw);
      effects.push(`+${data.draw} card${data.draw > 1 ? 's' : ''}`);
    }

    // Credits
    if (data.credits) {
      player.credits += data.credits;
      effects.push(`+${data.credits} credit${data.credits > 1 ? 's' : ''}`);
    }

    // Discounts
    if (data.buyDiscount) {
      player.buyDiscount += data.buyDiscount;
      effects.push(`-${data.buyDiscount} buy cost`);
    }
    if (data.installDiscount) {
      player.installDiscount += data.installDiscount;
      effects.push(`-${data.installDiscount} install cost`);
    }

    player.currentPower = clampPower(player.currentPower, player.maxPower);

    // Log all immediate effects
    if (effects.length > 0) {
      this.log(`  Install bonus: ${effects.join(', ')}`, 'reward');
    }

    // v4: installing may change the power cap (Overdrive Governor)
    this.recalcMaxPower(player);

    // v4: Interceptor Mode install — benefits start the turn you install (Nov 2026
    // ruling), so arm "+N⚡ if you complete a mission this turn" immediately too.
    if (data.powerOnMissionThisTurn) {
      player.missionBonusPowerThisTurn += data.powerOnMissionThisTurn;
      effects.push(`+${data.powerOnMissionThisTurn}⚡ on mission this turn`);
    }

    // v4: optional trash on install (Salvage Network) — also starts immediately.
    if (data.mayTrash && !this.state.pendingAction
        && (player.hand.length > 0 || player.discard.length > 0 || player.played.length > 0)) {
      this.state.pendingAction = {
        type: 'trashCard',
        playerId: player.id,
        data: { amount: data.mayTrash, source: 'both', cardTitle: card.title },
      };
      effects.push(`may trash`);
    }

    // v4: Engineer — when you install a card: +2⚡
    if (player.captain.ability.onInstallPower) {
      this.grantChoicePower(player,player.captain.ability.onInstallPower, `${player.captain.name} ability`);
    }

    // v4: Synced Loop install — when you install ANOTHER card: +2⚡
    this.fireInstallTriggers(player, 'onInstall', (card as ActionCard & { instanceId?: string }).instanceId);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // v4: Activated install/gear abilities & captain abilities
  // ─────────────────────────────────────────────────────────────────────────

  /** Look up the activated ability on an installation or gear in the given system slot. */
  private getActivatedSource(
    player: Player,
    system: SystemType,
    source: 'installation' | 'gear',
  ): { instanceId: string; title: string; activated: NonNullable<ActionCard['installData']>['activated'] } | null {
    if (source === 'gear') {
      const gear = player.gearInstallations[system];
      if (gear?.rewardData.activated) {
        return { instanceId: gear.instanceId, title: gear.title, activated: gear.rewardData.activated };
      }
      return null;
    }
    const install = player.installations[system];
    if (install && install.type === 'action') {
      const activated = (install as ActionCard & { instanceId: string }).installData?.activated;
      if (activated) return { instanceId: install.instanceId, title: install.title, activated };
    }
    return null;
  }

  canUseInstallAbility(player: Player, system: SystemType, source: 'installation' | 'gear'): boolean {
    const found = this.getActivatedSource(player, system, source);
    if (!found || !found.activated) return false;
    const uses = player.usedInstallAbilities[found.instanceId] ?? 0;
    if (found.activated.usesPerTurn !== undefined && uses >= found.activated.usesPerTurn) return false;
    return true;
  }

  useInstallAbility(
    player: Player,
    action: {
      system: SystemType;
      source: 'installation' | 'gear';
      reallocations?: Array<{ from: SystemType; to: SystemType; amount: number }>;
      targetPlayerId?: number;
      convertAmount?: number;
      discardCardInstanceId?: string;
    },
  ): boolean {
    if (!this.canUseInstallAbility(player, action.system, action.source)) return false;
    const found = this.getActivatedSource(player, action.system, action.source)!;
    const ability = found.activated!;

    switch (ability.kind) {
      case 'reallocate': {
        if (!action.reallocations || action.reallocations.length === 0) return false;
        if (!this.applyReallocations(player, action.reallocations, ability.amount ?? 1)) return false;
        break;
      }

      case 'moveToPlayerLocation': {
        // Pursuit Drive: move directly to any location where another player is
        if (action.targetPlayerId === undefined) return false;
        const target = this.getPlayer(action.targetPlayerId);
        if (!target || target.id === player.id || target.location === player.location) return false;
        player.location = target.location;
        this.log(`${player.name} uses ${found.title}: jumps to location ${player.location}`, 'action');
        this.revealMissionAtLocation(player.location, player);
        if ([1, 3, 5].includes(player.location)) {
          this.fireInstallTriggers(player, 'onMoveOntoStation');
          this.checkTrophyPassives(player, 'onMoveOntoStation');
          this.fireGearPassives(player, 'onMoveOntoStation');
        }
        break;
      }

      case 'weaponsToCredits': {
        // Intimidation install: convert up to N Weapons ⚡ into credits
        const max = Math.min(ability.amount ?? 2, player.currentPower.weapons);
        const amount = Math.min(action.convertAmount ?? max, max);
        if (amount <= 0) return false;
        player.currentPower.weapons -= amount;
        player.credits += amount;
        this.stats?.onPowerSpent(player.id, amount);
        this.log(`${player.name} uses ${found.title}: ${amount}⚡ Weapons → ${amount} Credit${amount > 1 ? 's' : ''}`, 'action');
        break;
      }

      case 'discardForPower': {
        // Scrap Furnace install: discard a card → +1⚡ (unlimited per turn)
        if (!action.discardCardInstanceId) return false;
        const idx = player.hand.findIndex(c => c.instanceId === action.discardCardInstanceId);
        if (idx < 0) return false;
        const [card] = player.hand.splice(idx, 1);
        player.discard.push(card);
        this.log(`${player.name} uses ${found.title}: discards ${card.title}`, 'action');
        this.grantChoicePower(player,ability.amount ?? 1, found.title);
        break;
      }

      default:
        return false;
    }

    player.usedInstallAbilities[found.instanceId] = (player.usedInstallAbilities[found.instanceId] ?? 0) + 1;
    return true;
  }

  canUseCaptainAbility(player: Player): boolean {
    return !!player.captain.ability.reallocatePerTurn && !player.usedCaptainReallocate;
  }

  /** Technologist: once per turn, reallocate up to 2⚡ between systems. */
  useCaptainAbility(player: Player, reallocations: Array<{ from: SystemType; to: SystemType; amount: number }>): boolean {
    if (!this.canUseCaptainAbility(player)) return false;
    if (!reallocations || reallocations.length === 0) return false;
    if (!this.applyReallocations(player, reallocations, player.captain.ability.reallocatePerTurn!)) return false;
    player.usedCaptainReallocate = true;
    this.log(`${player.name}'s ${player.captain.name} ability: reallocated power`, 'action');
    return true;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Action Dispatch
  // ─────────────────────────────────────────────────────────────────────────

  dispatch(action: GameAction): boolean {
    const result = this.dispatchInner(action);
    // Promote any queued "+N⚡ (choose)" grants to a prompt once the action
    // (and any pending it resolved) has settled.
    if (result && !this.state.pendingAction) this.drainPowerQueue();
    return result;
  }

  private dispatchInner(action: GameAction): boolean {
    const player = this.getCurrentPlayer();

    // Save snapshot before each action for granular undo
    // (skip END_TURN and RESTART_TURN since those change turns)
    if (action.type !== 'END_TURN' && action.type !== 'RESTART_TURN') {
      this.pushActionSnapshot();
    }

    switch (action.type) {
      case 'PLAY_CARD':
        return this.playCard(player, action.cardInstanceId, action.powerAllocation);

      case 'INSTALL_CARD':
        return this.installCard(player, action.cardInstanceId, action.targetSystem);

      case 'ACTIVATE_SYSTEM':
        return this.activateSystem(player, action.system, action.abilityIndex, action.targetPlayerId);

      case 'MOVE':
        if (player.movesRemaining > 0) {
          // Use free move
          player.movesRemaining--;
          return this.move(player, action.direction);
        } else if (this.canActivateSystem(player, 'engines', 0)) {
          // Spend engine power to move - directly move without adding to movesRemaining
          const cost = this.getAbilityCost(player, 'engines', 0);
          player.currentPower.engines -= cost;
          this.stats?.onPowerSpent(player.id, cost);
          this.log(`${player.name} spent ${cost}⚡ Engines to move`, 'action');
          // Fuel Injector: the 1⚡ Engines ability moves 2 spaces — bank the second move
          if (this.hasAbilityUpgrade(player, 'engines', 0)) {
            player.movesRemaining += 1;
          }
          return this.move(player, action.direction);
        }
        return false;

      case 'COMPLETE_MISSION':
        return this.completeMission(player, action.location);

      case 'BUY_CARD': {
        // Buy at the given station (Market Insider), or the station you stand at
        const station = action.station ?? player.location;
        if (station === 1 || station === 3 || station === 5) {
          return this.buyCard(player, station as 1 | 3 | 5, action.stackIndex, action.cardIndex);
        }
        return false;
      }

      case 'BUY_AND_INSTALL': {
        // Buy a card and immediately install it
        const station = action.station ?? player.location;
        if (station === 1 || station === 3 || station === 5) {
          return this.buyAndInstall(player, station as 1 | 3 | 5, action.stackIndex, action.targetSystem, action.cardIndex);
        }
        return false;
      }

      case 'USE_INSTALL_ABILITY':
        return this.useInstallAbility(player, action);

      case 'USE_CAPTAIN_ABILITY':
        return this.useCaptainAbility(player, action.reallocations);

      case 'BUY_FAME_CARD':
        return this.buyFameCard(player);

      case 'END_TURN':
        this.endTurn();
        return true;

      case 'CLEAR_HAZARD':
        return this.clearHazard(player, action.hazardInstanceId);

      case 'RESOLVE_PENDING':
        return this.resolvePendingAction(action.choice);

      case 'REVEAL_STACK':
        if (player.location === action.station || action.station === 1) {
          // Propagate the result: revealMarketStack returns false when the
          // per-turn reveal limit is hit (or the stack is already revealed),
          // so callers/UI can react instead of silently no-op'ing.
          return this.revealMarketStack(action.station, action.stackIndex);
        }
        return false;

      case 'RESTART_TURN':
        return this.restartTurn();

      default:
        return false;
    }
  }

  private resolvePendingAction(choice: unknown): boolean {
    if (!this.state.pendingAction) return false;

    const pending = this.state.pendingAction;
    const player = this.getPlayer(pending.playerId)!;

    switch (pending.type) {
      case 'revealHazards':
        // Player acknowledged hazards, move to action phase
        this.enterActionPhase();
        return true;

      case 'targetPlayer': {
        const targetId = choice as number;
        if (targetId >= 0) {
          const target = this.getPlayer(targetId);
          if (target) {
            // Check if this is a generalized interaction (not giveHazard)
            if (pending.data?.interactionType) {
              this.chainInteraction(player, target, pending.data.interactionType, pending.data.cardTitle || '', {
                amount: pending.data.amount,
                discardAmount: pending.data.discardAmount,
              });
              return true; // Chained into interaction pending action
            }

            // v4: pass-from-hand routes to its own give (any location)
            if (pending.data?.source === 'passHazardFromHand') {
              this.passHazardFromHand(player, target);
              break;
            }

            // Pass-on-clear: hand over THE cleared hazard card itself
            if (pending.data?.source === 'passOnClear' && pending.data.card) {
              const passed = pending.data.card;
              if (target.location !== player.location) {
                this.log(`Target not at same location`, 'info');
                this.state.hazardDeck.unshift(passed);
                break;
              }
              const offered = this.offerBlock(player, target, {
                giveSource: 'passOnClear',
                card: passed,
                hazardTitle: passed.title,
              });
              if (offered === 'blocked') {
                this.state.hazardDeck.unshift(passed); // AI auto-blocked — back to the deck
                break;
              }
              if (offered === 'pending') return true; // defender decides; card travels in the pending
              this.performPassOnClear(player, target, passed);
              break;
            }

            // Default behavior: giveHazard — validate location for non-anywhere sources
            if (pending.data?.source !== 'giveHazardAnywhere' && target.location !== player.location) {
              this.log(`Target not at same location`, 'info');
              break;
            }
            const targetHadHazard = target.hand.some(c => c.type === 'hazard');
            this.giveHazard(player, target);

            // Apply bonus if target already had a hazard (Scrap Shot)
            if (pending.data?.bonusIfHadHazard && targetHadHazard) {
              if (pending.data.bonusIfHadHazard.power) {
                const sys = getHighestSystem(player.currentPower);
                player.currentPower[sys] = Math.min(player.maxPower[sys], player.currentPower[sys] + pending.data.bonusIfHadHazard.power);
                this.log(`  +${pending.data.bonusIfHadHazard.power}⚡ (target had hazard)`, 'reward');
              }
              if (pending.data.bonusIfHadHazard.credits) {
                player.credits += pending.data.bonusIfHadHazard.credits;
                this.log(`  +${pending.data.bonusIfHadHazard.credits} Credits (target had hazard)`, 'reward');
              }
            }

            // Chain moveOther after giveHazard (Mag-Leash) — only the hazard recipient.
            // Suspends under the defender's block decision when one is in flight.
            if (pending.data?.moveOther) {
              this.setOrSuspendPending({
                type: 'moveOtherPlayer',
                playerId: player.id,
                data: {
                  cardTitle: pending.data.cardTitle,
                  amount: pending.data.moveOther,
                  targetPlayerIds: [target.id],
                },
              });
              return true;
            }
            if (this.state.pendingAction?.type === 'blockHazard') return true; // defender decides
          }
        } else {
          this.log(`${player.name} cancelled the ability`, 'info');
          // Pass-on-clear cancelled: the cleared hazard returns to the deck
          if (pending.data?.source === 'passOnClear' && pending.data.card) {
            this.state.hazardDeck.unshift(pending.data.card);
          }
        }
        break;
      }

      // ── Interaction Resolution Cases ────────────────────────────────────

      case 'forceDiscard': {
        // Player/opponent chose card(s) to discard from their hand
        const discardIds = Array.isArray(choice) ? choice as string[] : [choice as string];

        // v4 fix: discards paying a hazard's clear cost may not include the
        // hazard being cleared itself
        const clearingHazardId = pending.data?.interactionType === 'hazardClearDiscard'
          ? pending.data?.card?.instanceId
          : undefined;

        let discardedCount = 0;
        for (const cardId of discardIds) {
          if (clearingHazardId && cardId === clearingHazardId) continue;
          const idx = player.hand.findIndex(c => c.instanceId === cardId);
          if (idx >= 0) {
            const [discarded] = player.hand.splice(idx, 1);
            player.discard.push(discarded);
            discardedCount++;
            this.log(`${player.name} discarded ${discarded.title}`, 'action');
          }
        }

        // Hazard-clear payment: once the discards are paid, finish the clear
        if (clearingHazardId) {
          const required = pending.data?.amount ?? 1;
          if (discardedCount >= required) {
            this.state.pendingAction = null;
            this.completeClearHazard(player, clearingHazardId);
            // completeClearHazard may set its own pending (pass-on-clear)
            if (this.state.pendingAction) return true;
          } else {
            this.log(`Not enough cards discarded — ${pending.data?.cardTitle} stays`, 'info');
          }
          break;
        }
        // Apply deferred effects (mayDiscardToDraw: draw after discard)
        if (pending.data?.deferredEffects?.draw) {
          this.drawCards(player, pending.data.deferredEffects.draw);
          this.log(`  Drew ${pending.data.deferredEffects.draw} card${pending.data.deferredEffects.draw > 1 ? 's' : ''}`, 'reward');
        }
        // If this was from install phase, continue
        if (pending.data?.originPlayerId === player.id && this._pendingInstallInteractions !== null) {
          if (this.processNextInstallInteraction()) return true;
          this.continueInitialPhase();
          return true;
        }
        break;
      }

      case 'chooseOpponentDiscard': {
        // Active player chose a card from opponent's revealed hand
        const chosenId = choice as string;
        const opponentId = pending.data?.targetPlayerId;
        const opponent = opponentId !== undefined ? this.getPlayer(opponentId) : undefined;
        if (opponent && chosenId) {
          const idx = opponent.hand.findIndex(c => c.instanceId === chosenId);
          if (idx >= 0) {
            const [discarded] = opponent.hand.splice(idx, 1);
            opponent.discard.push(discarded);
            this.log(`${player.name} forced ${opponent.name} to discard ${discarded.title}`, 'action');
          }
        }
        break;
      }

      case 'choosePowerLoss': {
        const systemChoice = choice as SystemType;

        // v4 Siphon Array steal: the ACTIVE player (pending owner) chose which of the
        // TARGET's systems to drain; the power moves into the active player's same system.
        if (pending.data?.interactionType === 'steal' && pending.data.targetPlayerId !== undefined) {
          const stealTarget = this.getPlayer(pending.data.targetPlayerId);
          const amount = pending.data.amount ?? 1;
          if (stealTarget && stealTarget.currentPower[systemChoice] > 0) {
            const stolen = Math.min(amount, stealTarget.currentPower[systemChoice]);
            stealTarget.currentPower[systemChoice] -= stolen;
            player.currentPower[systemChoice] = Math.min(
              player.maxPower[systemChoice],
              player.currentPower[systemChoice] + stolen
            );
            this.log(`${player.name} stole ${stolen}⚡ ${systemChoice} from ${stealTarget.name}`, 'action');
          }
          break;
        }

        // Opponent chose which system to lose power from (Ramming Speed)
        if (player.currentPower[systemChoice] > 0) {
          player.currentPower[systemChoice] -= 1;
          this.log(`${player.name} lost 1⚡ from ${systemChoice}`, 'hazard');
        }
        break;
      }

      case 'pullPlayer': {
        // Active player chose which adjacent player to pull (fallback if not auto-resolved)
        const pullTargetId = choice as number;
        const pullTarget = this.getPlayer(pullTargetId);
        const originPlayer = pending.data?.originPlayerId !== undefined
          ? this.getPlayer(pending.data.originPlayerId)
          : player;
        if (pullTarget && originPlayer) {
          pullTarget.location = originPlayer.location;
          this.revealMissionAtLocation(pullTarget.location);
          this.log(`${originPlayer.name} pulled ${pullTarget.name} to location ${originPlayer.location}`, 'action');
        }
        break;
      }

      case 'forceUninstall': {
        // Opponent chose which installed card to return to discard
        const uninstallSystem = choice as SystemType;
        const installedCard = player.installations[uninstallSystem];
        if (installedCard) {
          player.installations[uninstallSystem] = null;
          player.discard.push(installedCard);
          this.recalcMaxPower(player);
          this.log(`${player.name} returned ${installedCard.title} from ${uninstallSystem} to discard`, 'action');
        }
        break;
      }

      case 'interactionChoice': {
        // Active player chose: 'discard' or 'uninstall'
        const mode = choice as 'discard' | 'uninstall';
        const interactionTarget = pending.data?.targetPlayerId !== undefined
          ? this.getPlayer(pending.data.targetPlayerId)
          : undefined;
        if (interactionTarget) {
          if (mode === 'discard') {
            this.state.pendingAction = {
              type: 'forceDiscard',
              playerId: interactionTarget.id,
              data: {
                amount: pending.data?.discardAmount ?? 2,
                originPlayerId: player.id,
                cardTitle: pending.data?.cardTitle,
              },
            };
            return true;
          } else {
            this.state.pendingAction = {
              type: 'chooseOpponentInstall',
              playerId: player.id,
              data: {
                targetPlayerId: interactionTarget.id,
                cardTitle: pending.data?.cardTitle,
              },
            };
            return true;
          }
        }
        break;
      }

      case 'chooseOpponentInstall': {
        // Active player chose which of opponent's installations to remove
        const removeSystem = choice as SystemType;
        const removeTarget = pending.data?.targetPlayerId !== undefined
          ? this.getPlayer(pending.data.targetPlayerId)
          : undefined;
        if (removeTarget) {
          const removedCard = removeTarget.installations[removeSystem];
          if (removedCard) {
            removeTarget.installations[removeSystem] = null;
            removeTarget.discard.push(removedCard);
            this.recalcMaxPower(removeTarget);
            this.log(`${player.name} uninstalled ${removedCard.title} from ${removeTarget.name}'s ${removeSystem}`, 'action');
          }
        }
        break;
      }

      // ── Install Phase Interactions ──────────────────────────────────────

      case 'mayDiscardToDraw': {
        const doIt = choice as boolean;
        if (doIt && player.hand.length > 0) {
          // Chain to card selection: reuse trashCard-like pending but for discard
          this.state.pendingAction = {
            type: 'forceDiscard', // Reuse: player picks from own hand to discard
            playerId: player.id,
            data: {
              amount: 1,
              cardTitle: pending.data?.cardTitle,
              originPlayerId: player.id,
            },
          };
          // After this resolves, draw a card — we'll handle in forceDiscard resolution
          // Actually we need a different approach: tag it so we know to draw after
          this.state.pendingAction.data!.deferredEffects = { draw: 1 };
          return true;
        }
        // Skipped or no cards — try next install interaction
        if (this.processNextInstallInteraction()) return true;
        this.continueInitialPhase();
        return true;
      }

      case 'maySwapHandDiscard': {
        const doSwap = choice as boolean;
        if (doSwap && player.hand.length > 0 && player.discard.length > 0) {
          // Step 1: pick card from hand
          this.state.pendingAction = {
            type: 'selectSwapDiscard',
            playerId: player.id,
            data: {
              cardTitle: pending.data?.cardTitle,
              source: 'hand',
            },
          };
          return true;
        }
        // Skipped — try next install interaction
        if (this.processNextInstallInteraction()) return true;
        this.continueInitialPhase();
        return true;
      }

      case 'selectSwapDiscard': {
        if (pending.data?.source === 'hand') {
          // Player chose a hand card — now pick from discard
          const handCardId = choice as string;
          this.state.pendingAction = {
            type: 'selectSwapDiscard',
            playerId: player.id,
            data: {
              cardTitle: pending.data.cardTitle,
              source: 'discard',
              selectedCardId: handCardId,
            },
          };
          return true;
        } else if (pending.data?.source === 'discard') {
          // Player chose a discard card — perform the swap
          const discardCardId = choice as string;
          const handCardId = pending.data.selectedCardId;
          if (handCardId) {
            const handIdx = player.hand.findIndex(c => c.instanceId === handCardId);
            const discardIdx = player.discard.findIndex(c => c.instanceId === discardCardId);
            if (handIdx >= 0 && discardIdx >= 0) {
              const handCard = player.hand[handIdx];
              const discardCard = player.discard[discardIdx];
              player.hand[handIdx] = discardCard;
              player.discard[discardIdx] = handCard;
              this.log(`${player.name} swapped ${handCard.title} for ${discardCard.title}`, 'action');
            }
          }
          // Try next install interaction
          if (this.processNextInstallInteraction()) return true;
          this.continueInitialPhase();
          return true;
        }
        break;
      }

      case 'draw3keep1': {
        // choice: index (keep 1) or array of indices (Strategist keeps 2)
        const keepSet = new Set(Array.isArray(choice) ? (choice as number[]) : [choice as number]);
        const keepCount = pending.data?.amount ?? 1;
        const cards = pending.data?.cards ?? [];
        // Enforce keep count: extra selections beyond keepCount are discarded too
        const kept: number[] = [];
        for (const idx of keepSet) {
          if (kept.length < keepCount && idx >= 0 && idx < cards.length) kept.push(idx);
        }
        for (let i = 0; i < cards.length; i++) {
          if (!kept.includes(i)) {
            // Remove from hand (they were drawn to hand) and discard
            const handIdx = player.hand.findIndex(c => c.instanceId === cards[i].instanceId);
            if (handIdx >= 0) player.hand.splice(handIdx, 1);
            player.discard.push(cards[i]);
          }
        }
        break;
      }

      case 'trashCard':
        const cardId = choice as string;
        if (cardId) {
          // Try hand first, then played, then discard
          if (!this.trashCard(player, cardId, 'hand')) {
            if (!this.trashCard(player, cardId, 'played')) {
              this.trashCard(player, cardId, 'discard');
            }
          }
          // "Trash up to N": keep prompting until N spent or player declines (null)
          const remaining = ((pending.data?.amount as number | undefined) ?? 1) - 1;
          if (remaining > 0 && !pending.data?.deferredEffects && !pending.data?.mandatory) {
            pending.data!.amount = remaining;
            return true; // keep the pending for the next optional trash
          }
        }

        // Apply deferred effects after mandatory trash (Cargo Jettison / Scrap
        // Furnace: trash then get power) — ONLY if a card was actually trashed;
        // declining or having nothing to trash forfeits the payoff.
        if (cardId && pending.data?.deferredEffects) {
          const deferred = pending.data.deferredEffects;
          const deferredAlloc = pending.data.deferredAllocation as PowerAllocation | null | undefined;
          if (deferred.powerChoice && deferredAlloc) {
            // The player supplied the allocation up front (play:Card:w=1,...)
            this.addPower(player, deferredAlloc);
            this.log(`  +${deferred.powerChoice}⚡ (allocated)`, 'reward');
          } else if (deferred.powerChoice) {
            // Need power allocation UI
            this.state.pendingAction = {
              type: 'powerAllocation',
              playerId: player.id,
              data: { powerAmount: deferred.powerChoice, cardTitle: pending.data.cardTitle || '' },
            };
            return true; // Don't clear pending - chained into powerAllocation
          }
          if (deferred.power) {
            this.addPower(player, deferred.power);
          }
          if (deferred.credits) {
            player.credits += deferred.credits;
          }
        }
        // v4: trash prompted during the initial phase (Efficient Routing install choice)
        if (pending.data?.fromInstallPhase) {
          if (this.processNextInstallInteraction()) return true;
          this.state.pendingAction = null;
          this.continueInitialPhase();
          return true;
        }
        break;

      case 'moveOtherPlayer':
        // Player chose a target to move (Mag-Leash, Repulsor Blast push)
        const moveChoice = choice as { targetId: number; direction: -1 | 1 };
        if (moveChoice && moveChoice.targetId >= 0) {
          const moveTarget = this.getPlayer(moveChoice.targetId);
          if (moveTarget) {
            const newLoc = moveTarget.location + moveChoice.direction;
            if (newLoc >= 1 && newLoc <= 6) {
              moveTarget.location = newLoc as 1 | 2 | 3 | 4 | 5 | 6;
              this.log(`${player.name} moved ${moveTarget.name} to location ${moveTarget.location}`, 'action');
              this.revealMissionAtLocation(moveTarget.location);

              // v4 Repulsor Blast install: +1⚡ when you push a player
              if (pending.data?.interactionType === 'push') {
                this.fireInstallTriggers(player, 'onPushPlayer');
              }
            }
          }
        }
        break;

      case 'powerAllocation': {
        // Accept either a full allocation object or a bare system name
        // (drivers/UIs may send 'weapons' meaning "all of it there").
        let allocation = choice as PowerAllocation;
        if (typeof choice === 'string' && SYSTEMS.includes(choice as SystemType)) {
          const amt = (pending.data?.powerAmount as number | undefined) ?? 1;
          allocation = { weapons: 0, computers: 0, engines: 0, logistics: 0, [choice]: amt } as PowerAllocation;
        }
        this.addPower(player, allocation);

        // Check if there are more queued power choices (chained prompts)
        this.state.pendingAction = null;
        if (this.drainPowerQueue()) {
          return true; // Don't fall through - chained into next power choice
        }

        // If this was from the install phase, check for pending install interactions
        if (pending.data?.fromInstallPhase) {
          this._pendingInstallPowerChoices = null;
          this.state.pendingAction = null;
          // Process install interactions before continuing initial phase
          if (this.processNextInstallInteraction()) {
            return true;
          }
          this.continueInitialPhase();
          return true;
        }
        break;
      }

      case 'hazardClearPower': {
        // Player chose which systems to spend 1 power each from to clear a hazard
        const hcAllocation = choice as PowerAllocation;
        const requiredCount = pending.data?.powerAmount ?? 0;

        // Validate: exactly requiredCount systems with exactly 1 power each
        let systemsUsed = 0;
        for (const sys of SYSTEMS) {
          if (hcAllocation[sys] === 1) systemsUsed++;
        }
        if (systemsUsed !== requiredCount) return false;

        // Spend the power
        for (const sys of SYSTEMS) {
          if (hcAllocation[sys] === 1) {
            player.currentPower[sys] -= 1;
          }
        }
        this.stats?.onPowerSpent(player.id, requiredCount);

        // Now complete the hazard clear
        const hazardId = pending.data?.card?.instanceId;
        if (hazardId) {
          this.state.pendingAction = null;
          this.completeClearHazard(player, hazardId);
          return true;
        }
        break;
      }

      case 'missionReward':
        // Choice is the system to apply power/gear to
        const targetSystem = choice as SystemType;
        const rewardData = pending.data;

        // If this is a gear reward, install the mission to the system slot
        // (Trophy rewards do NOT get installed - they only go to trophies array)
        if (rewardData?.rewardType === 'gear' && rewardData.mission) {
          // Remove any existing gear installation - it goes to completed missions
          const oldGear = player.gearInstallations[targetSystem];
          if (oldGear) {
            // Add the old gear to completed missions (it was already earned)
            if (!player.completedMissions.find(m => m.instanceId === oldGear.instanceId)) {
              player.completedMissions.push(oldGear);
            }
            this.log(`  Replaced ${oldGear.title} gear in ${targetSystem} (moved to completed)`, 'info');
          }

          // Install the gear mission to this system
          player.gearInstallations[targetSystem] = rewardData.mission;
          this.log(`  Installed ${rewardData.mission.title} gear in ${targetSystem}`, 'reward');

          // Apply immediate bonuses from the gear's rewardData
          const gearData = rewardData.mission.rewardData;
          if (gearData) {
            if (gearData.credits && !gearData.conditionalCredits && !gearData.passive) {
              player.credits += gearData.credits;
              this.log(`  Gear bonus: +${gearData.credits} credit${gearData.credits > 1 ? 's' : ''}`, 'reward');
            }
            if (gearData.draw) {
              this.drawCards(player, gearData.draw);
              this.log(`  Gear bonus: +${gearData.draw} card${gearData.draw > 1 ? 's' : ''}`, 'reward');
            }
            // Benefits start the turn you get them (Nov 2026 ruling): an
            // onMission-triggered gear counts the mission that just awarded it
            // as its first trigger (Encrypted Relay "Mission: +1 credit").
            if (gearData.conditionalCredits?.trigger === 'onMission') {
              player.credits += gearData.conditionalCredits.amount;
              this.log(`  ${rewardData.mission.title} gear: +${gearData.conditionalCredits.amount} Credit (this mission)`, 'reward');
            }
          }
        }

        // Apply any immediate power bonus (for both gear and trophy rewards)
        if (rewardData?.powerAmount && rewardData.powerAmount > 0) {
          player.currentPower[targetSystem] = Math.min(
            player.maxPower[targetSystem],
            player.currentPower[targetSystem] + rewardData.powerAmount
          );
          this.log(`  +${rewardData.powerAmount}⚡ to ${targetSystem}`, 'reward');
        }
        break;

      case 'missionRewardChoice':
        // Player chose one of the reward options (e.g., "+2⚡ or +3 Credits")
        const choiceIdx = choice as number;
        const missionData = pending.data?.mission?.rewardData;
        if (missionData?.choice && missionData.choice[choiceIdx]) {
          const chosenReward = missionData.choice[choiceIdx];

          // Apply the chosen reward
          if (chosenReward.credits) {
            player.credits += chosenReward.credits;
            this.log(`  +${chosenReward.credits} Credits (chosen)`, 'reward');
          }

          if (chosenReward.powerChoice) {
            // Need to ask which system
            this.state.pendingAction = {
              type: 'missionReward',
              playerId: player.id,
              data: {
                mission: pending.data?.mission,
                powerAmount: chosenReward.powerChoice,
                rewardType: 'bolt',
              },
            };
            return true; // Don't clear pending action yet
          }
        }
        break;

      // ── v4 pending types ─────────────────────────────────────────────────

      case 'reallocatePower': {
        // choice: PowerReallocation[] (or null to skip)
        const reallocations = (choice ?? []) as Array<{ from: SystemType; to: SystemType; amount: number }>;
        const budget = pending.data?.amount ?? 0;
        this.applyReallocations(player, reallocations, budget);
        break;
      }

      case 'chooseDiscardPile': {
        // Echo Engine v4: choice = playerId whose discard top to COPY (or null to skip)
        const sourceId = choice as number | null;
        if (sourceId !== null && sourceId !== undefined && sourceId >= 0) {
          const source = this.getPlayer(sourceId);
          const top = source && source.discard.length > 0 ? source.discard[source.discard.length - 1] : null;
          if (top && top.type !== 'hazard') {
            this.log(`  ${player.name} plays a copy of ${top.title} (from ${source!.name}'s discard)`, 'action');
            this.state.pendingAction = null;
            this.applyCardEffects(player, top);
            // applyCardEffects may have queued its own pending — keep it
            if (this.state.pendingAction) return true;
          }
        }
        break;
      }

      case 'giveHazardUpTo': {
        // Chain Reaction: choice = playerId to hit, or null/-1 to stop early
        const targetId = choice as number | null;
        if (targetId === null || targetId === undefined || targetId < 0) break;

        const already = pending.data?.alreadyTargeted ?? [];
        if (already.includes(targetId)) break; // must be DIFFERENT opponents

        const target = this.getPlayer(targetId);
        if (target && target.id !== player.id) {
          // The per-hazard ⚡ rider travels with the give: it is granted only if
          // the give completes (a blocked give refunds nothing — ruled in play).
          this.giveHazard(player, target, { onGivePower: pending.data?.powerPerHazard });
          const remaining = (pending.data?.remaining ?? 1) - 1;
          const newTargeted = [...already, targetId];
          const stillValid = this.state.players.filter(
            p => p.id !== player.id && !newTargeted.includes(p.id)
          );
          if (remaining > 0 && stillValid.length > 0 && this.state.hazardDeck.length > 0) {
            // If the defender's block decision is in flight, the chain's next
            // prompt waits underneath it (resumePending) instead of overwriting.
            this.setOrSuspendPending({
              type: 'giveHazardUpTo',
              playerId: player.id,
              data: {
                ...pending.data,
                remaining,
                alreadyTargeted: newTargeted,
                targetPlayerIds: stillValid.map(p => p.id),
              },
            });
            return true;
          }
          if (this.state.pendingAction?.type === 'blockHazard') return true; // defender decides
        }
        break;
      }

      case 'buyDestination': {
        // Express Lane / Refit Contract: where does the bought card go?
        const dest = choice as 'deck' | 'discard' | 'hand';
        const bought = pending.data?.boughtCard;
        if (bought) {
          const allowed = pending.data?.destinations ?? ['discard'];
          const finalDest = allowed.includes(dest) ? dest : allowed[allowed.length - 1];
          if (finalDest === 'deck') {
            player.deck.push(bought); // deck draws from the end → this is the top
            this.log(`  ${bought.title} goes on top of the deck (Express Lane)`, 'reward');
          } else if (finalDest === 'hand') {
            player.hand.push(bought);
            this.log(`  ${bought.title} goes to hand (Refit Contract)`, 'reward');
          } else {
            player.discard.push(bought);
          }
        }
        break;
      }

      case 'clearOwnHazardFree': {
        // Salvage Rig: choice = hazard instanceId to clear for free (or null to skip)
        const hazardId = choice as string | null;
        if (hazardId) {
          const idx = player.hand.findIndex(c => c.instanceId === hazardId && c.type === 'hazard');
          if (idx >= 0) {
            const [hazard] = player.hand.splice(idx, 1);
            player.hazardsInDeck = Math.max(0, player.hazardsInDeck - 1);
            player.hazardsClearedThisTurn++;
            this.stats?.onHazardCleared(player.id);
            this.log(`${player.name} cleared ${hazard.title} for free`, 'action');

            // Clearing triggers fire as usual (Daredevil, Salvage Rig install)
            const onClear = player.captain.ability.onClearHazard;
            if (onClear) {
              if (onClear.powerChoice) this.grantChoicePower(player,onClear.powerChoice, `${player.captain.name} ability`);
              if (onClear.credits) {
                player.credits += onClear.credits;
                this.log(`  ${player.captain.name} ability: +${onClear.credits} Credit`, 'reward');
              }
            }
            this.fireInstallTriggers(player, 'onClearHazard');

            // Pass-on-clear hazards still pass
            const hazardCard = hazard as HazardCard & { instanceId: string };
            if (hazardCard.passOnClear) {
              this.state.hazardDeck.unshift(hazard);
              const targets = this.state.players.filter(p => p.id !== player.id);
              if (targets.length > 0) {
                this.state.pendingAction = {
                  type: 'targetPlayer',
                  playerId: player.id,
                  data: { cardTitle: hazard.title, card: hazard },
                };
                return true;
              }
            }
          }
        }
        break;
      }

      case 'installChoice': {
        // Efficient Routing install: choice = index into installChoice options
        const optIdx = choice as number;
        const sourceTitle = pending.data?.cardTitle;
        let options: import('../types/index.js').CardEffectData[] | undefined;
        for (const sys of SYSTEMS) {
          const install = player.installations[sys];
          if (install && install.type === 'action' && install.title === sourceTitle) {
            options = (install as ActionCard & { instanceId: string }).installData?.installChoice;
          }
        }
        const picked = options?.[optIdx];
        if (picked) {
          if (picked.credits) {
            player.credits += picked.credits;
            this.log(`  ${sourceTitle}: +${picked.credits} Credit${picked.credits > 1 ? 's' : ''}`, 'reward');
          }
          if (picked.mayTrash && (player.hand.length > 0 || player.discard.length > 0)) {
            this.state.pendingAction = {
              type: 'trashCard',
              playerId: player.id,
              data: { amount: picked.mayTrash, source: 'both', cardTitle: sourceTitle, fromInstallPhase: true },
            };
            return true;
          }
        }
        // Continue the initial phase
        if (this.processNextInstallInteraction()) return true;
        this.state.pendingAction = null;
        this.continueInitialPhase();
        return true;
      }

      case 'blockHazard': {
        // The DEFENDER (pending.playerId) decides: choice = hand card instanceId
        // to discard & block, or null to decline and take the hazard.
        const d = pending.data ?? {};
        const from = this.getPlayer(d.originPlayerId ?? -1);
        const discardId = typeof choice === 'string' ? choice : null;
        const blocker = this.findBlocker(player);

        if (discardId && blocker) {
          this.executeBlock(player, blocker, [discardId]);
          // Where the dodged hazard ends up mirrors the pre-pending behavior:
          // deck gives never left the deck; hand passes stay in the giver's hand;
          // a cleared-and-passed card goes back on top of the hazard deck.
          if (d.giveSource === 'passOnClear' && d.card) this.state.hazardDeck.unshift(d.card);
        } else if (from) {
          if (discardId && !blocker) this.log(`${player.name} can no longer block — the hazard lands`, 'info');
          if (d.giveSource === 'hand' && d.hazardInstanceId) {
            this.performPassFromHand(from, player, d.hazardInstanceId);
          } else if (d.giveSource === 'passOnClear' && d.card) {
            this.performPassOnClear(from, player, d.card);
          } else {
            this.performGiveFromDeck(from, player, d.onGivePower);
          }
        }

        // Restore whatever was suspended under this decision (another block,
        // a Chain Reaction prompt, a Mag-Leash move...).
        if (d.resumePending) {
          this.state.pendingAction = d.resumePending;
          return true;
        }
        break;
      }

      case 'keepCards': {
        // Quartermaster / Stasis Locker at cleanup: choice = hand card instanceId
        // to keep (repeats while slots remain), or null to stop and clean up.
        const d = pending.data ?? {};
        const keptIds = d.keptIds ?? [];
        const keepId = typeof choice === 'string' ? choice : null;

        if (keepId) {
          const valid = (d.remaining ?? 0) > 0
            && !keptIds.includes(keepId)
            && player.hand.some(c => c.instanceId === keepId);
          if (!valid) return false;
          keptIds.push(keepId);
          d.keptIds = keptIds;
          d.remaining = (d.remaining ?? 1) - 1;
          // More slots and more cards to pick from? The same pending stays up.
          if (d.remaining > 0 && player.hand.length > keptIds.length) {
            return true;
          }
        }

        this.state.pendingAction = null;
        this.enterCleanupPhase(keptIds);
        return true;
      }
    }

    // A resolver may have replaced the pending with a new one it queued (e.g. a
    // give inside it put the DEFENDER's blockHazard up) — only clear our own.
    if (this.state.pendingAction === pending) this.state.pendingAction = null;
    return true;
  }

  /** Validate and apply a set of power reallocations within a total budget. */
  private applyReallocations(
    player: Player,
    reallocations: Array<{ from: SystemType; to: SystemType; amount: number }>,
    budget: number,
  ): boolean {
    let moved = 0;
    for (const r of reallocations) {
      if (!SYSTEMS.includes(r.from) || !SYSTEMS.includes(r.to) || r.from === r.to) continue;
      let amount = Math.max(0, Math.floor(r.amount));
      amount = Math.min(amount, budget - moved, player.currentPower[r.from], player.maxPower[r.to] - player.currentPower[r.to]);
      if (amount <= 0) continue;
      player.currentPower[r.from] -= amount;
      player.currentPower[r.to] += amount;
      moved += amount;
      this.log(`  Reallocated ${amount}⚡ ${r.from} → ${r.to}`, 'action');
      if (moved >= budget) break;
    }
    return moved > 0;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Export
// ─────────────────────────────────────────────────────────────────────────────

export default GameEngine;
