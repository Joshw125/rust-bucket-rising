// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Type Definitions
// ═══════════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// Core Types
// ─────────────────────────────────────────────────────────────────────────────

export type SystemType = 'weapons' | 'computers' | 'engines' | 'logistics';

export type ZoneType = 'near' | 'mid' | 'deep';

export type MissionType = 
  | 'Trade' 
  | 'Combat' 
  | 'Exploration' 
  | 'Diplomacy' 
  | 'Smuggling' 
  | 'Maintenance'
  | 'Research';

export type RewardType = 'bolt' | 'gear' | 'trophy';

export type CardType = 'starter' | 'action' | 'hazard';

export type GamePhase = 'setup' | 'initial' | 'action' | 'cleanup' | 'gameOver';

// ─────────────────────────────────────────────────────────────────────────────
// System Configuration
// ─────────────────────────────────────────────────────────────────────────────

export interface SystemAbility {
  cost: number;
  effect: string;
  description: string;
  requiresTarget?: boolean;
  targetType?: 'playerAtLocation' | 'anyPlayer' | 'card';
  /** Description shown when an ability upgrade (tuning chip / trophy) doubles this ability's output. */
  upgradedDescription?: string;
}

/** Reallocation step: move `amount` power from one system to another. */
export interface PowerReallocation {
  from: SystemType;
  to: SystemType;
  amount: number;
}

/**
 * An activated ability granted by an installed card or gear (v4).
 * Used via the USE_INSTALL_ABILITY action; usesPerTurn undefined = unlimited.
 */
export interface InstallActivatedAbility {
  kind: 'reallocate' | 'moveToPlayerLocation' | 'weaponsToCredits' | 'discardForPower';
  /** reallocate: max ⚡ moved · weaponsToCredits: max ⚡ converted · discardForPower: ⚡ per discard */
  amount?: number;
  usesPerTurn?: number;
  description: string;
}

export interface SystemConfig {
  name: string;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  gradient: string;
  abilities: SystemAbility[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Power & Resources
// ─────────────────────────────────────────────────────────────────────────────

export interface PowerState {
  weapons: number;
  computers: number;
  engines: number;
  logistics: number;
}

export interface PowerRequirement {
  weapons?: number;
  computers?: number;
  engines?: number;
  logistics?: number;
}

export interface PowerAllocation {
  weapons: number;
  computers: number;
  engines: number;
  logistics: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Card Effects
// ─────────────────────────────────────────────────────────────────────────────

export interface CardEffectData {
  // Resource generation
  credits?: number;
  fame?: number;
  power?: Partial<PowerState>;
  powerChoice?: number; // Player chooses which system(s)
  powerToTwo?: number; // Add to two different systems
  powerPerInstallation?: number; // +N⚡ per installation on ship

  // Movement
  moves?: number;
  moveOther?: number; // Move another player

  // Card manipulation
  draw?: number;
  mayTrash?: number;
  mustTrash?: number;
  extraPlay?: number;
  playFromDiscard?: boolean;

  // Discounts
  buyDiscount?: number;
  installDiscount?: number;
  missionDiscount?: number;

  // Hazards
  giveHazard?: boolean;
  giveHazardAnywhere?: boolean;
  hazardAllAtLocation?: boolean;
  hazardAll?: boolean;
  powerPerHazard?: number;
  trashHazard?: number;

  // Conditional effects
  conditionalPower?: {
    trigger: string;
    amount: number;
  };
  conditionalCredits?: {
    trigger: string;
    amount: number;
  };
  bonusIfHadHazard?: {
    power?: number;
    credits?: number;
  };

  // Special
  oneTimeUse?: boolean;
  extraTurn?: boolean;
  fameIfHazards?: {
    count: number;
    fame: number;
  };

  // Conditional misc
  conditionalMissionDiscount?: { trigger: string; amount: number };
  conditionalDraw?: { trigger: string; amount: number };

  // ─── v4 play effects ───
  /** Reallocate up to N⚡ among your systems (Remote Uplink play). */
  reallocate?: number;
  /** Chain Reaction: give a hazard to up to `count` different opponents, +powerPerHazard⚡ each. */
  giveHazardUpTo?: { count: number; powerPerHazard: number };
  /** Echo Engine v4: play a COPY of the top card of ANY player's discard pile. */
  playFromAnyDiscard?: boolean;
  /** Salvage Rig: clear one of your hazards for free. */
  clearOwnHazardFree?: boolean;
  /** Intimidation: this turn, Weapons ⚡ may be spent as credits when buying. */
  weaponsAsCreditsThisTurn?: boolean;
  /** Scorch Protocol v4: +N Fame if you cleared a hazard this turn. */
  fameIfClearedHazard?: number;
  /** Interceptor Mode: if you complete a mission this turn, gain +N⚡ (choice). */
  powerOnMissionThisTurn?: number;

  // Player interaction effects
  forceDiscard?: { target: 'playerAtLocation' | 'anyPlayer'; amount: number };
  revealHand?: boolean;
  forceDiscardChoice?: { target: 'opponent'; amount: number };
  drainPower?: { target: 'playerAtLocation'; amount: number };
  pullPlayer?: { range: number };
  /** Repulsor Blast: push a player at your location N spaces (you choose direction). */
  pushPlayer?: { distance: number };
  /** Siphon Array: steal N⚡ from a player at your location (you choose their system; gained to your same system). */
  stealPower?: { target: 'playerAtLocation'; amount: number };
  forceUninstall?: { target: 'playerAtLocation'; chooser: 'target' | 'self' };
  forceUninstallOrDiscard?: { target: 'playerAtLocation'; discardAmount: number; chooser: 'self' };
}

export interface InstallEffectData extends CardEffectData {
  trigger?: string;
  reallocate?: number;
  cardPowerDiscount?: number;
  mayPlayFromDiscard?: boolean;
  endGameFame?: number; // +N Fame at end of game
  onGiveHazard?: {
    targetDiscard?: number; // Target discards N cards when you give hazard
    credits?: number; // Gain N credits when you give hazard
  };

  // New install effects
  conditionalForceDiscard?: { trigger: string; target: string; amount: number };
  powerPerHazardGiven?: number;
  mayDiscardToDraw?: number;
  maySwapHandDiscard?: boolean;

  // ─── v4 install effects ───
  /** Overdrive Governor: systems can hold 6+N⚡. */
  maxPowerBonus?: number;
  /** Refit Contract: cards you buy go to your hand. */
  buysToHand?: boolean;
  /** Express Lane: cards you buy MAY go on top of your deck (choice per buy). */
  mayBuyToTopOfDeck?: boolean;
  /** Market Insider: buy from any station's market regardless of location. */
  buyFromAnyStation?: boolean;
  /** Remote Ops: complete missions at adjacent locations as if you were there. */
  completeAdjacentMissions?: boolean;
  /** Survey Probes: you may look at face-down missions at adjacent locations. */
  peekAdjacentMissions?: boolean;
  /** Tuning chips / Merchant Escort: doubles the output of one system ability. */
  abilityUpgrade?: { system: SystemType; abilityIndex: number };
  /** Weapons Core: your Weapons abilities cost N less ⚡ (min 1). */
  weaponsAbilityDiscount?: number;
  /** Chain Reaction install: your hazard-giving cards/abilities may target any location. */
  hazardTargetAnywhere?: boolean;
  /** Salvage Rig install: when you clear a hazard, +N⚡ (choice). */
  onClearHazardPower?: number;
  /** Leech Coupling: when another player at your location completes a mission, +N⚡ (choice). */
  onOpponentMissionHerePower?: number;
  /** Auto-Dock: when you move onto a station, +N credits. */
  onMoveOntoStationCredits?: number;
  /** Detonator Relay install: after you give a hazard, your next mission costs N⚡ less. */
  nextMissionDiscountOnGiveHazard?: number;
  /** Activated ability used via USE_INSTALL_ABILITY (Remote Uplink, Pursuit Drive, Intimidation, Scrap Furnace). */
  activated?: InstallActivatedAbility;
  /** Mag-Leash install: if you gave a hazard this turn, +N moves (fires on the give). */
  conditionalMoves?: { trigger: string; amount: number };
  /** Efficient Routing install: pick ONE of these effects each turn start. */
  installChoice?: CardEffectData[];
  /** Discount Countermeasures install: when you'd receive a hazard, you may discard a card to block it (Nov 2026: once per turn, no refund). */
  reactionBlockHazard?: { discardCost: number; draw?: number; powerChoice?: number; oncePerTurn?: boolean };
  /** Stasis Locker: at cleanup, keep up to N cards in hand (you still draw up to a full hand). */
  keepAtCleanup?: number;
}

export interface ReactionData {
  trigger: string;
  effect: string;
  bonus?: Partial<CardEffectData>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Cards
// ─────────────────────────────────────────────────────────────────────────────

export interface BaseCard {
  id: string;
  title: string;
  type: CardType;
  flavor?: string;
  copies: number;
}

export interface StarterCard extends BaseCard {
  type: 'starter';
  effect: string;
  effectData: CardEffectData;
}

export interface ActionCard extends BaseCard {
  type: 'action';
  tier: 1 | 2 | 3;
  cost: number;
  system?: SystemType;
  effect: string;
  effectData: CardEffectData;

  // Fame gained on purchase
  fame?: number;

  // Installation
  installCost?: number;
  installEffect?: string;
  installData?: InstallEffectData;

  // Reaction
  reaction?: ReactionData;
}

export interface HazardCard extends BaseCard {
  type: 'hazard';
  effect: string;
  clearCondition: string;
  clearCost: {
    credits?: number;
    discard?: number;
    power?: Partial<PowerState>;
    spendAll?: SystemType;
    min?: number;
    powerFromDifferent?: number;
  };
  passOnClear?: boolean;
  revealOnDraw?: boolean;
}

export type Card = StarterCard | ActionCard | HazardCard;

export type CardInstance = Card & {
  instanceId: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// Missions
// ─────────────────────────────────────────────────────────────────────────────

export interface MissionRewardData extends CardEffectData {
  choice?: CardEffectData[];
  passive?: {
    trigger: string;
    power?: number;
    credits?: number;
  };
  /** System Check gear: activated ability (e.g. once/turn reallocate 1⚡). */
  activated?: InstallActivatedAbility;
  /** Merchant Escort trophy: doubles the output of one system ability. */
  abilityUpgrade?: { system: SystemType; abilityIndex: number };
  /** Adaptive Drone gear: at turn start, +N⚡ to your lowest system (auto). */
  turnStartLowestPower?: number;
  endGamePenalty?: {
    fame?: number;
    credits?: number;
  };
  conditionalFame?: {
    trigger: string;
    amount: number;
  };
  conditionalReward?: {
    trigger: string;
    power?: number;
    fame?: number;
  };
}

export interface Mission {
  id: string;
  zone: 'near' | 'mid' | 'deep';
  title: string;
  requirements: PowerRequirement;
  fame: number;
  type: MissionType;
  rewardType: RewardType;
  reward: string;
  rewardData: MissionRewardData;
  flavor?: string;
}

export interface MissionInstance extends Mission {
  instanceId: string;
}

export interface TrackMission {
  mission: MissionInstance;
  revealed: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Captains
// ─────────────────────────────────────────────────────────────────────────────

export interface CaptainAbility {
  // Passive abilities
  freeMove?: number; // Navigator: once/turn, 1 free move
  doubleActivate?: boolean; // Broker: once/turn, activate one system ability twice

  // ─── v4 captain abilities ───
  /** Tycoon: credits carry over between turns, up to N. */
  creditBank?: number;
  /** Strategist: the Computers 3⚡ ability looks at 4 and keeps 2. */
  drawKeepUpgrade?: boolean;
  /** Technologist: once/turn, reallocate up to N⚡ between your systems. */
  reallocatePerTurn?: number;
  /** Wanderer: when you reveal a face-down mission, +power⚡ (choice) and +draw cards, max maxPerTurn times/turn. */
  onRevealMission?: { power: number; draw: number; maxPerTurn: number };
  /** Ranger: at turn start, if not at a station, +powerChoice⚡ and +credits. */
  offStationTurnStart?: { powerChoice: number; credits: number };
  /** Daredevil: when you clear a hazard, +powerChoice⚡ and +credits. */
  onClearHazard?: { powerChoice: number; credits: number };
  /** Engineer: when you install a card, +N⚡ (choice). */
  onInstallPower?: number;
  /** Scrapper: when you trash a card, +N credits. */
  onTrashCredits?: number;
  /** Veteran: when you give a hazard, +N⚡ (choice). */
  onGiveHazardPower?: number;
  /**
   * Pirate bundle: cannot complete missions; Weapons abilities have no
   * once-per-turn limit; +2 Fame when giving a hazard; may spend hazards
   * from hand as credits when buying (returned to the hazard deck).
   */
  pirate?: boolean;

  // ─── Dec 2026 captains ───
  /** Tycoon buff: +N credits at turn start (on top of the bank). */
  creditsPerTurn?: number;
  /** Mechanic: start the game with this card (by id) already installed. */
  startingInstall?: string;
  /** Quartermaster: at cleanup, keep up to N cards in hand (draw back up to a full hand). */
  keepAtCleanup?: number;
}

export interface Captain {
  id: string;
  name: string;
  effect: string;
  ability: CaptainAbility;
  /** v4: asymmetric starting power array (sums to 5; also the per-turn identity). */
  startingArray: PowerState;
  flavor?: string;
  image?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Player
// ─────────────────────────────────────────────────────────────────────────────

export interface Installations {
  weapons: CardInstance | null;
  computers: CardInstance | null;
  engines: CardInstance | null;
  logistics: CardInstance | null;
}

// Gear from completed missions installed to systems
export interface GearInstallations {
  weapons: MissionInstance | null;
  computers: MissionInstance | null;
  engines: MissionInstance | null;
  logistics: MissionInstance | null;
}

export interface Player {
  id: number;
  name: string;
  captain: Captain;
  isAI: boolean;
  aiStrategy?: AIStrategy;
  
  // Cards
  deck: CardInstance[];
  hand: CardInstance[];
  discard: CardInstance[];
  played: CardInstance[];
  installations: Installations;
  gearInstallations: GearInstallations; // Gear rewards from missions installed to systems

  // Progress
  completedMissions: MissionInstance[];
  trophies: MissionInstance[];
  
  // Resources
  credits: number;
  fame: number;
  location: 1 | 2 | 3 | 4 | 5 | 6;
  
  // Power (d6 tracking)
  maxPower: PowerState; // Always 6 for each
  startingPower: PowerState; // 1 + captain bonuses
  currentPower: PowerState; // Available this turn
  
  // Turn state
  movesRemaining: number;
  cardsPlayedThisTurn: number;
  cardsPlayedLastTurn: number; // Copied from cardsPlayedThisTurn at start of each turn, before reset (for cards2plus/cards5plus gear triggers)
  movesThisTurn: number; // Tracks actual spaces moved (for Thruster Jam)
  powerGainedFromCardsThisTurn: number; // Tracks power from cards (for Overloaded Circuits)
  usedCaptainAbility: boolean;
  usedOneTimeCards: string[];
  usedSystemAbilities: Record<SystemType, boolean[]>; // Track which abilities used this turn

  // Discounts (reset each turn)
  buyDiscount: number;
  installDiscount: number;
  missionDiscount: number;
  extraPlays: number;

  // Stats
  hazardsInDeck: number;
  hazardsGivenThisTurn: number;
  hazardsTrashedLifetime: number; // Total hazards this player has trashed this game (for trash2hazards mission trigger)

  // Turn tracking for reveals
  revealedStacksThisTurn: Record<1 | 3 | 5, number | false>; // Tracks which stack index was revealed per tier this turn (false = none)

  // ─── v4 turn state ───
  /** Uses of activated install/gear abilities this turn, keyed by source instanceId. */
  usedInstallAbilities: Record<string, number>;
  /** Technologist: reallocate used this turn. */
  usedCaptainReallocate: boolean;
  /** Wanderer: reveal-trigger fires so far this turn. */
  captainRevealTriggersThisTurn: number;
  /** Interceptor Mode: bonus ⚡ (choice) granted when you complete a mission this turn. */
  missionBonusPowerThisTurn: number;
  /** Detonator Relay install: one-shot discount on your next mission completion. */
  nextMissionDiscount: number;
  /** Intimidation play: Weapons ⚡ may be spent as credits when buying this turn. */
  weaponsAsCreditsThisTurn: boolean;
  /** Hazards cleared this turn (Scorch Protocol v4). */
  hazardsClearedThisTurn: number;
  /** Fame cards bought (set aside, never enter the deck). */
  fameCardsBought: FameCard[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Market
// ─────────────────────────────────────────────────────────────────────────────

export type MarketStack = CardInstance[];

export interface MarketStackInfo {
  cards: CardInstance[];
  revealed: boolean; // T1 always revealed, T2/T3 start face-down until browsed
}

export interface MarketStacks {
  1: MarketStackInfo[]; // Station 1 - Tier 1 (5 stacks of 4, always revealed)
  3: MarketStackInfo[]; // Station 3 - Tier 2 (4 stacks of 4, face-down initially)
  5: MarketStackInfo[]; // Station 5 - Tier 3 (3 stacks of 3, face-down initially)
}

// Fame (victory-point) cards — bought with credits at stations. They grant Fame
// immediately and are set aside (never enter your deck), with a finite supply per
// station. Tiered so deeper stations sell better Fame (rewards pushing outward).
export interface FameCard {
  id: string;
  title: string;
  cost: number;
  fame: number;
  flavor?: string;
}

export interface FameMarketSlot {
  card: FameCard;
  remaining: number;
}

export type FameMarket = Record<1 | 3 | 5, FameMarketSlot | null>;

// ─────────────────────────────────────────────────────────────────────────────
// Game State
// ─────────────────────────────────────────────────────────────────────────────

export interface MissionPools {
  near: MissionInstance[];
  mid: MissionInstance[];
  deep: MissionInstance[];
}

export interface LogEntry {
  turn: number;
  message: string;
  type?: 'info' | 'action' | 'reward' | 'hazard' | 'victory';
}

export interface PendingAction {
  type: 'powerAllocation' | 'targetPlayer' | 'selectCard' | 'draw3keep1' | 'trashCard' | 'installChoice' | 'revealHazards' | 'missionReward' | 'missionRewardChoice' | 'moveOtherPlayer' | 'hazardClearPower'
    // Interaction types
    | 'forceDiscard' | 'chooseOpponentDiscard' | 'choosePowerLoss' | 'pullPlayer' | 'forceUninstall' | 'interactionChoice' | 'chooseOpponentInstall'
    // Install effect types
    | 'mayDiscardToDraw' | 'maySwapHandDiscard' | 'selectSwapDiscard'
    // ─── v4 pending types ───
    | 'reallocatePower'      // Remote Uplink play: choice = PowerReallocation[]
    | 'chooseDiscardPile'    // Echo Engine v4: choice = playerId whose discard top to copy
    | 'giveHazardUpTo'       // Chain Reaction: choice = playerId or null to stop (data.remaining tracks count)
    | 'buyDestination'       // Express Lane: choice = 'deck' | 'discard' (or 'hand' when Refit Contract installed)
    | 'clearOwnHazardFree'   // Salvage Rig play: choice = hazardInstanceId or null
    | 'blockHazard'          // Discount Countermeasures reaction (DEFENDER decides): choice = hand card instanceId to discard & block, or null to take the hazard
    | 'keepCards';           // Quartermaster / Stasis Locker at cleanup: choice = hand card instanceId to keep (repeats while slots remain), or null to stop keeping
  playerId: number;
  data?: {
    amount?: number;
    cardTitle?: string;
    card?: CardInstance;
    cards?: CardInstance[];
    source?: 'hand' | 'discard' | 'both' | 'giveHazardAtLocation' | 'giveHazardAnywhere' | 'passHazardFromHand' | 'passOnClear';
    hazards?: CardInstance[];
    mission?: MissionInstance;
    powerAmount?: number;
    rewardType?: 'bolt' | 'gear' | 'trophy';
    choiceIndex?: number;
    mandatory?: boolean; // For mustTrash: can't skip
    deferredEffects?: CardEffectData; // Effects to apply after pending action resolves
    deferredAllocation?: PowerAllocation | null; // Player's up-front allocation for deferred powerChoice
    bonusIfHadHazard?: { power?: number; credits?: number }; // For Scrap Shot
    moveOther?: number; // Chain moveOther after giveHazard
    targetPlayerIds?: number[]; // Valid target player IDs for moveOtherPlayer
    fromInstallPhase?: boolean; // Power allocation is from turn-start installation effects

    // Interaction fields
    interactionType?: string; // Routes targetPlayer resolution to correct follow-up
    targetPlayerId?: number; // The opponent being targeted
    originPlayerId?: number; // The player who initiated the interaction
    opponentHand?: CardInstance[]; // Revealed hand for chooseOpponentDiscard
    discardAmount?: number; // For multi-discard (Contract Breach)
    selectedCardId?: string; // For swap: the hand card chosen in step 1

    // v4 fields
    remaining?: number; // giveHazardUpTo: hazards left to assign
    alreadyTargeted?: number[]; // giveHazardUpTo: players already hit (must be different)
    powerPerHazard?: number; // giveHazardUpTo: ⚡ gained per hazard given
    boughtCard?: CardInstance; // buyDestination: the card awaiting placement
    destinations?: Array<'deck' | 'discard' | 'hand'>; // buyDestination: legal placements

    // blockHazard fields (Discount Countermeasures reaction)
    giveSource?: 'deck' | 'hand' | 'passOnClear'; // where the incoming hazard comes from / returns to
    hazardInstanceId?: string; // giveSource 'hand': the hazard still sitting in the GIVER's hand
    hazardTitle?: string; // display: known for hand/passOnClear gives, undefined for face-down deck gives
    onGivePower?: number; // attacker's per-hazard rider (Chain Reaction) — granted only if the give completes
    resumePending?: PendingAction; // pending suspended under this decision; restored after it resolves

    // keepCards fields (Quartermaster captain / Stasis Locker install)
    keptIds?: string[]; // instanceIds already chosen to keep this cleanup
  };
}

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  turn: number;
  phase: GamePhase;

  // Board state
  trackMissions: Record<number, TrackMission | null>;
  missionPools: MissionPools;
  marketStacks: MarketStacks;
  fameMarket: FameMarket; // buyable Fame cards per station
  fameMarketEnabled: boolean; // setup toggle — physical GenCon build plays without Fame cards (default off)
  hazardDeck: CardInstance[];
  pendingMissionReplacements: number[]; // Locations that need new missions at end of turn

  // UI state
  log: LogEntry[];
  pendingAction: PendingAction | null;

  // Engine-internal resume support: queued turn-start "+N⚡ (choose)" allocations and
  // install interactions beyond the one in pendingAction. Serialized so a host that
  // round-trips the state through JSON (arena CLI, server restore) doesn't drop them.
  installPowerQueue?: Array<{ cardTitle: string; powerAmount: number }> | null;
  installInteractionQueue?: Array<{ type: string; cardTitle: string; data?: Record<string, unknown> }> | null;

  // Undo/Restart tracking
  hasRevealedInfo: boolean; // True if mission flipped, card revealed from stack, etc.
  turnStartSnapshot: string | null; // JSON snapshot of state at turn start (for restart)
  actionHistory: string[]; // Stack of JSON snapshots for granular undo (one per action)

  // Extra turn tracking (Temporal Jump)
  extraTurnQueued: boolean;

  // Game end
  gameOver: boolean;
  winner: Player | null;
  endGameTriggeredBy: Player | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// AI
// ─────────────────────────────────────────────────────────────────────────────

export type AIStrategy = 'balanced' | 'aggressive' | 'economic' | 'explorer' | 'rush';

export interface AIDecision {
  action: string;
  target?: unknown;
  priority: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Game Actions
// ─────────────────────────────────────────────────────────────────────────────

export type GameAction =
  | { type: 'PLAY_CARD'; cardInstanceId: string; powerAllocation?: PowerAllocation }
  | { type: 'INSTALL_CARD'; cardInstanceId: string; targetSystem: SystemType }
  | { type: 'ACTIVATE_SYSTEM'; system: SystemType; abilityIndex: number; targetPlayerId?: number }
  | { type: 'MOVE'; direction: -1 | 1 }
  | { type: 'COMPLETE_MISSION'; location?: number } // location: adjacent completion via Remote Ops
  | { type: 'BUY_CARD'; stackIndex: number; cardIndex: number; station?: 1 | 3 | 5 } // station: remote buying via Market Insider
  | { type: 'BUY_AND_INSTALL'; stackIndex: number; targetSystem: SystemType; cardIndex?: number; station?: 1 | 3 | 5 }
  | { type: 'BUY_FAME_CARD' }
  | { type: 'END_TURN' }
  | { type: 'RESOLVE_PENDING'; choice: unknown }
  | { type: 'CLEAR_HAZARD'; hazardInstanceId: string }
  | { type: 'REVEAL_STACK'; station: 1 | 3 | 5; stackIndex: number }
  | { type: 'RESTART_TURN' }
  // ─── v4 actions ───
  /** Use an activated install/gear ability (Remote Uplink, Pursuit Drive, Intimidation, Scrap Furnace, System Check). */
  | {
      type: 'USE_INSTALL_ABILITY';
      system: SystemType;
      source: 'installation' | 'gear';
      reallocations?: PowerReallocation[];
      targetPlayerId?: number;
      convertAmount?: number;
      discardCardInstanceId?: string;
    }
  /** Technologist: once/turn reallocate up to 2⚡. */
  | { type: 'USE_CAPTAIN_ABILITY'; reallocations: PowerReallocation[] };

// ─────────────────────────────────────────────────────────────────────────────
// Simulation
// ─────────────────────────────────────────────────────────────────────────────

export interface EconomyStats {
  avgCreditsPerTurn: number;
  avgCreditsSpentPerTurn: number;
  avgPowerPerTurn: number;
  avgPowerSpentPerTurn: number;
  avgTurnToFirstBuy: number | null;
  avgTurnToFirstInstall: number | null;
  avgTurnToFirstMission: number | null;
}

// Per-action trace captured during simulation. One entry per AI dispatch.
// Used for post-hoc replay/analysis — each entry records WHAT the AI did
// and the state immediately after (fame/credits/power/location) so you can
// see the effect of each decision without replaying the whole engine.
export interface SimActionLogEntry {
  turn: number;
  playerIndex: number; // seat index in this game (0..n-1)
  playerName: string;
  playerCaptain: string; // captain id
  playerStrategy: AIStrategy;
  action: GameAction;
  // Post-action snapshots:
  fame: number;
  credits: number;
  location: number;
  power: PowerState;
}

// Per-game result with enough detail to replay or drill into.
export interface SimGameResult {
  gameId: number; // 1..N
  winnerId: number;
  winnerName: string;
  winnerCaptain: string;
  winnerStrategy: AIStrategy;
  winnerFame: number;
  turns: number;
  finalScores: Array<{ name: string; fame: number; captain: string; strategy: AIStrategy }>;
  // Per-player summaries (from GameStatsTracker) — kept opaque here to avoid
  // a circular import. Consumers that need the shape import from the engine.
  playerSummaries: unknown[];
  // Per-action trace. Empty if captureActionLog was false (perf opt-out).
  actionLog: SimActionLogEntry[];
}

export interface SimulationResults {
  gamesPlayed: number;
  avgTurns: number;
  strategyWinRates: Record<string, number>;
  strategyAvgFame: Record<string, number>;
  captainWinRates: Record<string, number>;
  captainAvgFame: Record<string, number>;
  durationMs: number;

  // Balance analysis data
  cardPopularity: Record<string, number>;
  missionPopularity: Record<string, number>;
  avgEconomyByStrategy: Record<string, EconomyStats>;
  avgEconomyByCaptain: Record<string, EconomyStats>;
  fameCurvesByStrategy: Record<string, number[]>;

  // Individual games (for drill-down / replay / export). Included unless
  // the run explicitly disabled per-game retention.
  games: SimGameResult[];
}

export interface SimulationConfig {
  gamesCount: number;
  playerCount: number;
  strategies: AIStrategy[];
  captains: string[];
  randomizeCaptains: boolean;
  maxTurns: number;
  // Whether to capture per-action traces. Default true. Disable for ultra-
  // fast large batches where only aggregates matter.
  captureActionLog?: boolean;
  // Fixed matchup mode: pin a specific captain + strategy to each seat.
  // Overrides `captains`, `strategies`, and `randomizeCaptains` for the
  // captain/strategy assignment. Seat count = array length (sets playerCount).
  fixedMatchup?: Array<{ captainId: string; strategy: AIStrategy }>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Component Props
// ─────────────────────────────────────────────────────────────────────────────

export interface CardProps {
  card: CardInstance;
  size?: 'tiny' | 'small' | 'normal' | 'large';
  selected?: boolean;
  disabled?: boolean;
  showBack?: boolean;
  onClick?: () => void;
}

export interface PlayerBoardProps {
  player: Player;
  isCurrentPlayer: boolean;
  onPlayCard: (card: CardInstance) => void;
  onInstallCard: (card: CardInstance, system: SystemType) => void;
  onActivateSystem: (system: SystemType, abilityIndex: number) => void;
}

export interface SpaceTrackProps {
  state: GameState;
  currentPlayerId: number;
  onMove: (direction: -1 | 1) => void;
  onSelectLocation: (location: number) => void;
}

export interface MarketBrowserProps {
  stacks: MarketStack[];
  player: Player;
  onBuy: (stackIndex: number, cardIndex: number) => void;
  onClose: () => void;
}

export interface PowerAllocationModalProps {
  amount: number;
  cardTitle: string;
  player: Player;
  onAllocate: (allocation: PowerAllocation) => void;
  onCancel: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Multiplayer Types (re-exported)
// ─────────────────────────────────────────────────────────────────────────────

export * from './multiplayer.js';
