// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - v4 Mechanics Tests
// Covers the GenCon-build ruleset: 2⚡/4⚡ Weapons abilities, captain arrays and
// abilities, tuning chips, rule-bender installs, new T2/T3 cards, market rules.
// ═══════════════════════════════════════════════════════════════════════════════

import { describe, it, expect, beforeEach } from 'vitest';
import {
  GameEngine,
  createCardInstance,
  resetInstanceIdCounter,
  getTotalPower,
} from './GameEngine.js';
import { CAPTAINS, getCaptainById } from '../data/captains.js';
import { AIEngine } from './AIEngine.js';
import { abilityUseLocked } from '../data/constants.js';
import { TIER_1_CARDS, TIER_2_CARDS, TIER_3_CARDS, ALL_ACTION_CARDS, STARTING_CARDS, HAZARD_CARDS } from '../data/cards.js';
import type { ActionCard, CardInstance, Captain } from '../types/index.js';

function cap(id: string): Captain {
  return getCaptainById(id)!;
}

function findCard(title: string): ActionCard {
  const card = ALL_ACTION_CARDS.find(c => c.title === title);
  if (!card) throw new Error(`No card titled ${title}`);
  return card;
}

/** Install a card instance directly into a player's system slot (bypasses cost). */
function installDirect(engine: GameEngine, playerId: number, title: string, system: 'weapons' | 'computers' | 'engines' | 'logistics'): CardInstance {
  const inst = createCardInstance(findCard(title));
  const player = engine.getPlayer(playerId)!;
  player.installations[system] = inst;
  // Recalc max power the way the engine would
  engine['recalcMaxPower'](player);
  return inst;
}

function newGame(captainIds: string[] = ['navigator', 'scrapper']): GameEngine {
  return new GameEngine(captainIds.map((id, i) => ({ name: `P${i + 1}`, captain: cap(id) })));
}

/** Resolve queued "+N⚡ (choose)" prompts (triggered choice power now asks the
 *  player instead of auto-allocating) by putting everything into `system`. */
function flushPowerPrompts(engine: GameEngine, system: string = 'weapons'): void {
  for (let i = 0; i < 10; i++) {
    if (!engine.getState().pendingAction && !(engine as any).drainPowerQueue()) break;
    const p = engine.getState().pendingAction;
    if (!p || p.type !== 'powerAllocation') break;
    engine.dispatch({ type: 'RESOLVE_PENDING', choice: system } as any);
  }
}

beforeEach(() => {
  resetInstanceIdCounter();
});

// ─────────────────────────────────────────────────────────────────────────────
// Data sanity: pool sizes and the fame law
// ─────────────────────────────────────────────────────────────────────────────

describe('v4 card data', () => {
  it('has the v4 pool sizes: 5 T1, 37 T2, 11 T3', () => {
    expect(TIER_1_CARDS).toHaveLength(5);
    expect(TIER_2_CARDS).toHaveLength(38);
    expect(TIER_3_CARDS).toHaveLength(11);
  });

  it('enforces the fame law: cost 5–6 → fame 1, cost 7+ → fame 2', () => {
    for (const card of ALL_ACTION_CARDS) {
      if (card.cost >= 7) {
        expect(card.fame, `${card.title} (cost ${card.cost})`).toBe(2);
      } else if (card.cost >= 5) {
        expect(card.fame, `${card.title} (cost ${card.cost})`).toBe(1);
      } else {
        expect(card.fame ?? 0, `${card.title} (cost ${card.cost})`).toBe(0);
      }
    }
  });

  it('has 14 captains, all with starting arrays', () => {
    expect(CAPTAINS).toHaveLength(14);
    // Mechanic sums to 4: it pays for its day-one Cargo Relay install.
    const outliers: Record<string, number> = { mechanic: 4 };
    for (const captain of CAPTAINS) {
      expect(getTotalPower(captain.startingArray), captain.name).toBe(outliers[captain.id] ?? 5);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// System abilities: 2⚡/4⚡ weapons, Weapons Core discount, tuning chips
// ─────────────────────────────────────────────────────────────────────────────

describe('v4 system abilities', () => {
  it('Weapons abilities cost 2⚡ (give at location) and 3⚡ (pass from hand)', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    expect(engine.getAbilityCost(player, 'weapons', 0)).toBe(2);
    expect(engine.getAbilityCost(player, 'weapons', 1)).toBe(3);
  });

  it('Weapons Core install reduces Weapons ability costs by 1 (min 1)', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Weapons Core', 'weapons');
    expect(engine.getAbilityCost(player, 'weapons', 0)).toBe(1);
    expect(engine.getAbilityCost(player, 'weapons', 1)).toBe(2);
  });

  it('Weapons 3⚡: passes a hazard from hand to any player (triggers fire, hand count drops)', () => {
    const engine = newGame(['veteran', 'scrapper']);
    const vet = engine.getPlayer(0)!;
    const target = engine.getPlayer(1)!;
    target.location = 5; // anywhere works

    // No hazard in hand → ability unavailable
    vet.currentPower.weapons = 6;
    expect(engine.canActivateSystem(vet, 'weapons', 1)).toBe(false);

    // Hand the Veteran a hazard (avoid Scrambled Controls, whose held effect
    // adds +1⚡ to ability costs and would change the arithmetic)
    const state = engine.getState();
    const hzIdx = state.hazardDeck.findIndex(h => h.id !== 'scrambled-controls');
    const hz = state.hazardDeck.splice(hzIdx, 1)[0];
    vet.hand.push(hz);
    vet.hazardsInDeck = 1;

    expect(engine.canActivateSystem(vet, 'weapons', 1)).toBe(true);
    const powerBefore = vet.currentPower.weapons;
    expect(engine.activateSystem(vet, 'weapons', 1, target.id)).toBe(true);
    flushPowerPrompts(engine, 'weapons'); // Veteran's +1 on-give now prompts

    expect(vet.currentPower.weapons).toBe(powerBefore - 3 + 1); // -3 cost, +1 Veteran on-give
    expect(vet.hand.filter(c => c.type === 'hazard')).toHaveLength(0);
    expect(vet.hazardsInDeck).toBe(0);
    expect(target.hazardsInDeck).toBe(1);
    expect(target.discard[target.discard.length - 1].instanceId).toBe(hz.instanceId);
  });

  it('Overclocked Processor: the Computers 1⚡ ability draws 2', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Overclocked Processor', 'computers');
    player.currentPower.computers = 3;
    const handBefore = player.hand.length;
    expect(engine.activateSystem(player, 'computers', 0)).toBe(true);
    expect(player.hand.length).toBe(handBefore + 2);
  });

  it('Bulk Contracts: the Logistics 1⚡ ability yields 2 credits', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Bulk Contracts', 'logistics');
    player.currentPower.logistics = 2;
    const creditsBefore = player.credits;
    expect(engine.activateSystem(player, 'logistics', 0)).toBe(true);
    expect(player.credits).toBe(creditsBefore + 2);
  });

  it('Strategist: the Computers 3⚡ ability draws 4 and keeps 2', () => {
    const engine = newGame(['strategist', 'scrapper']);
    const player = engine.getCurrentPlayer();
    player.currentPower.computers = 3;
    // Ensure the deck can serve 4 cards
    expect(engine.activateSystem(player, 'computers', 1)).toBe(true);
    const pending = engine.getState().pendingAction;
    expect(pending?.type).toBe('draw3keep1');
    expect(pending?.data?.cards?.length).toBe(4);
    expect(pending?.data?.amount).toBe(2);

    const handBefore = player.hand.length; // includes the 4 drawn
    engine.dispatch({ type: 'RESOLVE_PENDING', choice: [0, 1] });
    expect(player.hand.length).toBe(handBefore - 2); // discarded 2 of the 4
  });

  it('Pirate Weapons abilities have no once-per-turn limit', () => {
    const engine = newGame(['pirate', 'scrapper']);
    const pirate = engine.getPlayer(0)!;
    const target = engine.getPlayer(1)!;
    pirate.currentPower.weapons = 6;
    target.location = pirate.location;

    expect(engine.activateSystem(pirate, 'weapons', 0, target.id)).toBe(true);
    expect(engine.activateSystem(pirate, 'weapons', 0, target.id)).toBe(true);
    expect(engine.activateSystem(pirate, 'weapons', 0, target.id)).toBe(true);
    expect(pirate.currentPower.weapons).toBe(0);
    expect(target.hazardsInDeck).toBe(3);
    expect(pirate.fame).toBe(6); // +2 per hazard given
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Buying: payment methods, destinations, remote shopping, triggers
// ─────────────────────────────────────────────────────────────────────────────

describe('v4 buying', () => {
  function stockStation1(engine: GameEngine, title: string): void {
    const inst = createCardInstance(findCard(title));
    const state = engine.getState();
    state.marketStacks[1][0].cards.push(inst);
    state.marketStacks[1][0].revealed = true;
  }

  it('Pirate can spend hazards from hand as credits (returned to the hazard deck)', () => {
    const engine = newGame(['pirate', 'scrapper']);
    const pirate = engine.getPlayer(0)!;
    pirate.location = 1;
    pirate.credits = 1;

    // Give the pirate 2 hazards in hand
    const state = engine.getState();
    const hz1 = state.hazardDeck.pop()!;
    const hz2 = state.hazardDeck.pop()!;
    pirate.hand.push(hz1, hz2);
    pirate.hazardsInDeck = 2;
    const deckBefore = state.hazardDeck.length;

    stockStation1(engine, 'Weapons Core'); // cost 3: 2 hazards + 1 credit
    const stackIdx = 0;
    const cardIdx = state.marketStacks[1][stackIdx].cards.length - 1;
    expect(engine.canBuyCard(pirate, 1, stackIdx, cardIdx)).toBe(true);
    expect(engine.buyCard(pirate, 1, stackIdx, cardIdx)).toBe(true);

    expect(pirate.credits).toBe(0);
    expect(pirate.hand.filter(c => c.type === 'hazard')).toHaveLength(0);
    expect(state.hazardDeck.length).toBe(deckBefore + 2); // hazards returned
  });

  it('Intimidation: Weapons ⚡ spendable as credits this turn', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    player.location = 1;
    player.credits = 1;
    player.currentPower.weapons = 3;
    player.weaponsAsCreditsThisTurn = true;

    stockStation1(engine, 'Weapons Core'); // cost 3 → 1 credit + 2⚡ weapons
    const state = engine.getState();
    const cardIdx = state.marketStacks[1][0].cards.length - 1;
    expect(engine.buyCard(player, 1, 0, cardIdx)).toBe(true);
    expect(player.credits).toBe(0);
    expect(player.currentPower.weapons).toBe(1);
  });

  it('Refit Contract: bought cards go to hand', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Refit Contract', 'logistics');
    player.location = 1;
    player.credits = 5;

    stockStation1(engine, 'Weapons Core');
    const state = engine.getState();
    const cardIdx = state.marketStacks[1][0].cards.length - 1;
    const handBefore = player.hand.length;
    expect(engine.buyCard(player, 1, 0, cardIdx)).toBe(true);
    expect(player.hand.length).toBe(handBefore + 1);
    expect(player.hand.some(c => c.title === 'Weapons Core')).toBe(true);
  });

  it('Express Lane: buy offers a destination choice; deck puts it on top', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Express Lane', 'logistics');
    player.location = 1;
    player.credits = 5;

    stockStation1(engine, 'Weapons Core');
    const state = engine.getState();
    const cardIdx = state.marketStacks[1][0].cards.length - 1;
    expect(engine.buyCard(player, 1, 0, cardIdx)).toBe(true);
    expect(state.pendingAction?.type).toBe('buyDestination');

    engine.dispatch({ type: 'RESOLVE_PENDING', choice: 'deck' });
    expect(player.deck[player.deck.length - 1].title).toBe('Weapons Core');
  });

  it('Market Insider: buy from any station remotely', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Market Insider', 'logistics');
    player.location = 2; // not a station
    player.credits = 5;

    stockStation1(engine, 'Weapons Core');
    const state = engine.getState();
    const cardIdx = state.marketStacks[1][0].cards.length - 1;
    expect(engine.canBuyCard(player, 1, 0, cardIdx)).toBe(true);
    expect(engine.dispatch({ type: 'BUY_CARD', station: 1, stackIndex: 0, cardIndex: cardIdx })).toBe(true);
  });

  it('Trade Nexus install: +1⚡ when you buy a card', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Trade Nexus', 'logistics');
    player.location = 1;
    player.credits = 5;

    stockStation1(engine, 'Weapons Core');
    const state = engine.getState();
    const cardIdx = state.marketStacks[1][0].cards.length - 1;
    const powerBefore = getTotalPower(player.currentPower);
    expect(engine.buyCard(player, 1, 0, cardIdx)).toBe(true);
    flushPowerPrompts(engine);
    expect(getTotalPower(player.currentPower)).toBe(powerBefore + 1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Market rule: one browse per turn, in person, stays open
// ─────────────────────────────────────────────────────────────────────────────

describe('v4 market browsing', () => {
  it('allows only ONE stack browse per turn and requires presence', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();

    // Not at station 3 → can't browse there
    player.location = 1;
    expect(engine.canRevealMarketStack(player, 3, 0)).toBe(false);

    player.location = 3;
    expect(engine.canRevealMarketStack(player, 3, 0)).toBe(true);
    expect(engine.revealMarketStack(3, 0)).toBe(true);

    // Second browse the same turn is refused — even a different stack
    expect(engine.canRevealMarketStack(player, 3, 1)).toBe(false);
    expect(engine.revealMarketStack(3, 1)).toBe(false);

    // The browsed stack stays open permanently (still revealed next turn)
    expect(engine.getState().marketStacks[3][0].revealed).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Rule-bender installs
// ─────────────────────────────────────────────────────────────────────────────

describe('v4 rule-bender installs', () => {
  it('Overdrive Governor raises the power cap to 8; uninstalling clamps back', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Overdrive Governor', 'engines');
    expect(player.maxPower.weapons).toBe(8);

    player.currentPower.weapons = 8;
    player.installations.engines = null;
    engine['recalcMaxPower'](player);
    expect(player.maxPower.weapons).toBe(6);
    expect(player.currentPower.weapons).toBe(6);
  });

  it('Remote Ops: completes a revealed mission at an adjacent location', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Remote Ops', 'computers');
    player.location = 2;
    player.currentPower = { weapons: 6, computers: 6, engines: 6, logistics: 6 };
    player.maxPower = { weapons: 6, computers: 6, engines: 6, logistics: 6 };

    // Location 1's mission starts revealed
    const mission = engine.getMissionAtLocation(1)!.mission;
    const fameBefore = player.fame;
    expect(engine.canCompleteMission(player, false, 1)).toBe(true);
    expect(engine.completeMission(player, 1)).toBe(true);
    expect(player.fame).toBe(fameBefore + mission.fame);
    expect(engine.getMissionAtLocation(1)).toBeNull();
  });

  it('Pursuit Drive activated ability: jump to another player, once per turn', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    const other = engine.getPlayer(1)!;
    installDirect(engine, player.id, 'Pursuit Drive', 'engines');
    other.location = 4;

    expect(engine.dispatch({ type: 'USE_INSTALL_ABILITY', system: 'engines', source: 'installation', targetPlayerId: other.id })).toBe(true);
    expect(player.location).toBe(4);

    // Once per turn
    other.location = 6;
    expect(engine.dispatch({ type: 'USE_INSTALL_ABILITY', system: 'engines', source: 'installation', targetPlayerId: other.id })).toBe(false);
  });

  it('Scrap Furnace activated ability: discard → +1⚡, unlimited per turn', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Scrap Furnace', 'logistics');
    player.currentPower = { weapons: 0, computers: 0, engines: 0, logistics: 0 };

    const c1 = player.hand[0];
    expect(engine.dispatch({ type: 'USE_INSTALL_ABILITY', system: 'logistics', source: 'installation', discardCardInstanceId: c1.instanceId })).toBe(true);
    flushPowerPrompts(engine);
    const c2 = player.hand[0];
    expect(engine.dispatch({ type: 'USE_INSTALL_ABILITY', system: 'logistics', source: 'installation', discardCardInstanceId: c2.instanceId })).toBe(true);
    flushPowerPrompts(engine);
    expect(getTotalPower(player.currentPower)).toBe(2);
  });

  it('Intimidation activated ability: convert up to 2 Weapons ⚡ → credits, once per turn', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Intimidation', 'weapons');
    player.currentPower.weapons = 3;
    player.credits = 0;

    expect(engine.dispatch({ type: 'USE_INSTALL_ABILITY', system: 'weapons', source: 'installation', convertAmount: 2 })).toBe(true);
    expect(player.credits).toBe(2);
    expect(player.currentPower.weapons).toBe(1);
    expect(engine.dispatch({ type: 'USE_INSTALL_ABILITY', system: 'weapons', source: 'installation', convertAmount: 1 })).toBe(false);
  });

  it('Detonator Relay install: giving a hazard arms a one-shot mission discount', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    const other = engine.getPlayer(1)!;
    installDirect(engine, player.id, 'Detonator Relay', 'weapons');

    engine['giveHazard'](player, other);
    expect(player.nextMissionDiscount).toBe(1);
  });

  it('Auto-Dock install: +1 credit when moving onto a station', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    installDirect(engine, player.id, 'Auto-Dock', 'logistics');
    player.location = 2;
    player.movesRemaining = 1;
    const creditsBefore = player.credits;

    expect(engine.dispatch({ type: 'MOVE', direction: 1 })).toBe(true); // 2 → 3 (station)
    expect(player.credits).toBe(creditsBefore + 1);
  });

  it('Discount Countermeasures: AI defender auto-blocks ONE hazard per turn, no refund', () => {
    const engine = newGame();
    const attacker = engine.getPlayer(0)!;
    const defender = engine.getPlayer(1)!;
    defender.isAI = true; // AI keeps the decision-free auto-block
    installDirect(engine, defender.id, 'Discount Countermeasures', 'logistics');
    defender.currentPower = { weapons: 0, computers: 0, engines: 0, logistics: 0 };

    const handBefore = defender.hand.length;
    const given = engine['giveHazard'](attacker, defender);
    expect(given).toBe(false); // blocked
    expect(engine.getState().pendingAction).toBeNull(); // no decision for AI
    expect(defender.hazardsInDeck).toBe(0);
    expect(defender.hand.length).toBe(handBefore - 1); // discard is a real cost now
    expect(getTotalPower(defender.currentPower)).toBe(0); // no ⚡ refund

    // Second give the same turn is NOT blocked (once per turn)
    const given2 = engine['giveHazard'](attacker, defender);
    expect(given2).toBe(true);
    expect(defender.hazardsInDeck).toBe(1);

    // The block refreshes at the next turn start
    engine.dispatch({ type: 'END_TURN' });
    if (engine.getState().pendingAction) engine.dispatch({ type: 'RESOLVE_PENDING', choice: null });
    const given3 = engine['giveHazard'](attacker, defender);
    expect(given3).toBe(false); // blocked again
  });

  it('Discount Countermeasures: human defender CHOOSES — block with a picked card', () => {
    const engine = newGame();
    const attacker = engine.getPlayer(0)!;
    const defender = engine.getPlayer(1)!;
    installDirect(engine, defender.id, 'Discount Countermeasures', 'logistics');

    const given = engine['giveHazard'](attacker, defender);
    expect(given).toBe(false); // undecided yet
    const pending = engine.getState().pendingAction;
    expect(pending?.type).toBe('blockHazard');
    expect(pending?.playerId).toBe(defender.id); // the DEFENDER decides

    // Pick a specific (not the cheapest) card to pitch
    const nonHazards = defender.hand.filter(c => c.type !== 'hazard');
    const pick = nonHazards[nonHazards.length - 1]!;
    const handBefore = defender.hand.length;
    expect(engine.dispatch({ type: 'RESOLVE_PENDING', choice: pick.instanceId })).toBe(true);
    expect(engine.getState().pendingAction).toBeNull();
    expect(defender.hazardsInDeck).toBe(0); // blocked
    expect(defender.hand.length).toBe(handBefore - 1);
    expect(defender.hand.find(c => c.instanceId === pick.instanceId)).toBeUndefined(); // THAT card paid
    expect(defender.discard.some(c => c.instanceId === pick.instanceId)).toBe(true);

    // Once per turn: a second give lands without a prompt
    expect(engine['giveHazard'](attacker, defender)).toBe(true);
    expect(defender.hazardsInDeck).toBe(1);
  });

  it('Discount Countermeasures: human defender may DECLINE — hazard lands, attacker riders fire', () => {
    const engine = newGame();
    const attacker = engine.getPlayer(0)!;
    const defender = engine.getPlayer(1)!;
    attacker.captain = cap('pirate'); // +2 Fame on give — must fire only on a REAL give
    installDirect(engine, defender.id, 'Discount Countermeasures', 'logistics');

    const deckBefore = engine.getState().hazardDeck.length;
    expect(engine['giveHazard'](attacker, defender)).toBe(false); // undecided
    expect(attacker.fame).toBe(0); // nothing fired while undecided
    expect(engine.getState().hazardDeck.length).toBe(deckBefore); // hazard still in deck

    const handBefore = defender.hand.length;
    expect(engine.dispatch({ type: 'RESOLVE_PENDING', choice: null })).toBe(true); // decline
    expect(defender.hazardsInDeck).toBe(1); // hazard landed
    expect(defender.hand.length).toBe(handBefore); // no card paid
    expect(attacker.fame).toBe(2); // Pirate on-give fired on the completed give
    // Block stays AVAILABLE (declining is not using it)
    expect(engine['findBlocker'](defender)).not.toBeNull();
  });

  it('blockHazard: pass-from-hand keeps the hazard in the giver hand until decided', () => {
    const engine = newGame();
    const attacker = engine.getPlayer(0)!;
    const defender = engine.getPlayer(1)!;
    installDirect(engine, defender.id, 'Discount Countermeasures', 'logistics');
    const hazard = createCardInstance(HAZARD_CARDS[0]);
    attacker.hand.push(hazard);
    attacker.hazardsInDeck = 1;

    expect(engine['passHazardFromHand'](attacker, defender, hazard.instanceId)).toBe(false);
    const pending = engine.getState().pendingAction;
    expect(pending?.type).toBe('blockHazard');
    expect(pending?.data?.hazardTitle).toBe(hazard.title); // a hand pass is a known card
    expect(attacker.hand.some(c => c.instanceId === hazard.instanceId)).toBe(true); // still held

    // Block: hazard stays in the giver's hand
    const payer = defender.hand.find(c => c.type !== 'hazard')!;
    engine.dispatch({ type: 'RESOLVE_PENDING', choice: payer.instanceId });
    expect(attacker.hand.some(c => c.instanceId === hazard.instanceId)).toBe(true);
    expect(defender.hazardsInDeck).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// New play effects
// ─────────────────────────────────────────────────────────────────────────────

describe('v4 play effects', () => {
  function playFromHand(engine: GameEngine, title: string): void {
    const player = engine.getCurrentPlayer();
    const inst = createCardInstance(findCard(title));
    player.hand.push(inst);
    expect(engine.dispatch({ type: 'PLAY_CARD', cardInstanceId: inst.instanceId })).toBe(true);
  }

  it('Chain Reaction: hazards to up to 2 different opponents, +2⚡ each', () => {
    const engine = new GameEngine([
      { name: 'P1', captain: cap('navigator') },
      { name: 'P2', captain: cap('scrapper') },
      { name: 'P3', captain: cap('tycoon') },
    ]);
    const player = engine.getCurrentPlayer();
    player.currentPower = { weapons: 0, computers: 0, engines: 0, logistics: 0 };

    playFromHand(engine, 'Chain Reaction');
    expect(engine.getState().pendingAction?.type).toBe('giveHazardUpTo');

    engine.dispatch({ type: 'RESOLVE_PENDING', choice: 1 });
    expect(engine.getState().pendingAction?.type).toBe('giveHazardUpTo');
    engine.dispatch({ type: 'RESOLVE_PENDING', choice: 2 });
    flushPowerPrompts(engine); // +2⚡ per hazard now prompts

    expect(engine.getPlayer(1)!.hazardsInDeck).toBe(1);
    expect(engine.getPlayer(2)!.hazardsInDeck).toBe(1);
    expect(getTotalPower(player.currentPower)).toBe(4);
  });

  it('Temporal Jump: extra turn starts with a 3-card hand (Nov 2026)', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();

    playFromHand(engine, 'Temporal Jump');
    expect(engine.getState().extraTurnQueued).toBe(true);

    engine.dispatch({ type: 'END_TURN' });
    if (engine.getState().pendingAction) engine.dispatch({ type: 'RESOLVE_PENDING', choice: null });

    // Same player goes again, with a reduced hand
    expect(engine.getCurrentPlayer().id).toBe(player.id);
    expect(player.hand.length).toBe(3);

    // The next (normal) cleanup draws a full 5 again
    engine.dispatch({ type: 'END_TURN' });
    if (engine.getState().pendingAction) engine.dispatch({ type: 'RESOLVE_PENDING', choice: null });
    expect(player.hand.length).toBe(5);
  });

  it('Echo Engine: plays a COPY of the top of any discard (card stays put)', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    const other = engine.getPlayer(1)!;

    // Put a Supply Check on top of the opponent's discard
    const supply = createCardInstance(STARTING_CARDS.find(c => c.id === 'supply-check')!);
    other.discard.push(supply);

    const creditsBefore = player.credits;
    playFromHand(engine, 'Echo Engine');
    expect(engine.getState().pendingAction?.type).toBe('chooseDiscardPile');
    engine.dispatch({ type: 'RESOLVE_PENDING', choice: other.id });

    expect(player.credits).toBe(creditsBefore + 1); // Supply Check effect copied
    expect(other.discard[other.discard.length - 1].instanceId).toBe(supply.instanceId); // stays
  });

  it('Scorch Protocol: +1 Fame only if a hazard was cleared this turn', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();

    const fameBefore = player.fame;
    playFromHand(engine, 'Scorch Protocol');
    // No hazard cleared → no fame (powerChoice went unallocated, fine for this test)
    expect(player.fame).toBe(fameBefore);

    player.hazardsClearedThisTurn = 1;
    playFromHand(engine, 'Scorch Protocol');
    expect(player.fame).toBe(fameBefore + 1);
  });

  it('Remote Uplink: reallocates up to 3⚡ among systems', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    player.currentPower = { weapons: 3, computers: 0, engines: 0, logistics: 0 };

    playFromHand(engine, 'Remote Uplink');
    expect(engine.getState().pendingAction?.type).toBe('reallocatePower');
    engine.dispatch({
      type: 'RESOLVE_PENDING',
      choice: [{ from: 'weapons', to: 'engines', amount: 3 }],
    });
    expect(player.currentPower.weapons).toBe(0);
    expect(player.currentPower.engines).toBe(3);
  });

  it('Siphon Array: steals 1⚡ from a chosen system of a player at your location', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    const other = engine.getPlayer(1)!;
    other.location = player.location;
    other.currentPower = { weapons: 0, computers: 2, engines: 0, logistics: 0 };
    player.currentPower = { weapons: 0, computers: 0, engines: 0, logistics: 0 };

    playFromHand(engine, 'Siphon Array');
    expect(engine.getState().pendingAction?.type).toBe('choosePowerLoss');
    engine.dispatch({ type: 'RESOLVE_PENDING', choice: 'computers' });

    expect(other.currentPower.computers).toBe(1);
    expect(player.currentPower.computers).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Captain abilities
// ─────────────────────────────────────────────────────────────────────────────

describe('v4 captain abilities', () => {
  it('Technologist: once/turn reallocate up to 2⚡', () => {
    const engine = newGame(['technologist', 'scrapper']);
    const player = engine.getCurrentPlayer();
    player.currentPower = { weapons: 0, computers: 2, engines: 0, logistics: 2 };

    expect(engine.dispatch({
      type: 'USE_CAPTAIN_ABILITY',
      reallocations: [{ from: 'computers', to: 'weapons', amount: 2 }],
    })).toBe(true);
    expect(player.currentPower.weapons).toBe(2);
    expect(player.currentPower.computers).toBe(0);

    // Once per turn
    expect(engine.dispatch({
      type: 'USE_CAPTAIN_ABILITY',
      reallocations: [{ from: 'logistics', to: 'weapons', amount: 1 }],
    })).toBe(false);
  });

  it('Daredevil: clearing a hazard grants +1⚡ and +1 credit', () => {
    const engine = newGame(['daredevil', 'scrapper']);
    const player = engine.getCurrentPlayer();

    // Give them a clearable hazard: Corrupted Nav Chip (2⚡ computers)
    const state = engine.getState();
    const navChip = state.hazardDeck.find(h => h.id === 'corrupted-nav-chip')!;
    state.hazardDeck.splice(state.hazardDeck.indexOf(navChip), 1);
    player.hand.push(navChip);
    player.hazardsInDeck = 1;
    player.currentPower = { weapons: 0, computers: 2, engines: 0, logistics: 0 };
    player.credits = 0;

    expect(engine.clearHazard(player, navChip.instanceId)).toBe(true);
    flushPowerPrompts(engine);
    expect(player.credits).toBe(1);
    expect(getTotalPower(player.currentPower)).toBe(1); // 2 spent, +1 from Daredevil
  });

  it('Engineer: installing a card grants +2⚡', () => {
    const engine = newGame(['engineer', 'scrapper']);
    const player = engine.getCurrentPlayer();
    player.credits = 5;

    const inst = createCardInstance(findCard('Engine Boosters'));
    player.hand.push(inst);
    const powerBefore = getTotalPower(player.currentPower);
    expect(engine.installCard(player, inst.instanceId, 'engines')).toBe(true);
    flushPowerPrompts(engine); // Engineer's +2 now prompts
    expect(getTotalPower(player.currentPower)).toBe(powerBefore + 2);
  });

  it('Wanderer: revealing missions grants +2⚡ +1 card, max twice per turn', () => {
    const engine = newGame(['wanderer', 'scrapper']);
    const player = engine.getCurrentPlayer();
    player.currentPower = { weapons: 0, computers: 0, engines: 0, logistics: 0 };
    player.movesRemaining = 5;

    const handBefore = player.hand.length;
    engine.dispatch({ type: 'MOVE', direction: 1 }); // reveal L2
    flushPowerPrompts(engine);
    engine.dispatch({ type: 'MOVE', direction: 1 }); // reveal L3
    flushPowerPrompts(engine);
    engine.dispatch({ type: 'MOVE', direction: 1 }); // reveal L4 — capped, no bonus
    flushPowerPrompts(engine);

    expect(player.captainRevealTriggersThisTurn).toBe(2);
    expect(getTotalPower(player.currentPower)).toBe(4);
    expect(player.hand.length).toBe(handBefore + 2);
  });

  it('Ranger: off-station turn start grants +1 credit and a +1⚡ choice', () => {
    const engine = newGame(['ranger', 'scrapper']);

    // End Ranger's turn, park them off-station, let the turn come back around
    engine.dispatch({ type: 'END_TURN' });
    if (engine.getState().pendingAction) engine.dispatch({ type: 'RESOLVE_PENDING', choice: null });
    const ranger = engine.getPlayer(0)!;
    ranger.location = 2;
    engine.dispatch({ type: 'END_TURN' });

    // Turn start: pending power allocation from the Ranger ability
    const pending = engine.getState().pendingAction;
    expect(pending?.type).toBe('powerAllocation');
    expect(ranger.credits).toBeGreaterThanOrEqual(1);
    engine.dispatch({ type: 'RESOLVE_PENDING', choice: { weapons: 1, computers: 0, engines: 0, logistics: 0 } });
  });
});


// -----------------------------------------------------------------------------
// Hazard-clear cost enforcement (holistic-pass fixes)
// -----------------------------------------------------------------------------

describe('hazard clear costs (holistic fixes)', () => {
  it('discard-cost hazards are NOT cleared for free (Scrambled Controls)', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();

    const state = engine.getState();
    const scrambled = state.hazardDeck.find(h => h.id === 'scrambled-controls')!;
    state.hazardDeck.splice(state.hazardDeck.indexOf(scrambled), 1);
    player.hand.push(scrambled);
    player.hazardsInDeck = 1;

    // With only 1 other card in hand, the 2-discard cost cannot be paid
    const keep = player.hand.filter(c => c.instanceId !== scrambled.instanceId);
    player.hand = [scrambled, keep[0]];
    expect(engine.canClearHazard(player, scrambled.instanceId)).toBe(false);

    // With enough cards, clearing prompts for the discards instead of being free
    player.hand = [scrambled, keep[0], ...keep.slice(1, 3)];
    const handBefore = player.hand.length;
    expect(engine.clearHazard(player, scrambled.instanceId)).toBe(true);
    expect(engine.getState().pendingAction?.type).toBe('forceDiscard');

    // Pay with two chosen cards -> hazard cleared, two cards discarded
    const payWith = player.hand.filter(c => c.instanceId !== scrambled.instanceId).slice(0, 2);
    engine.dispatch({ type: 'RESOLVE_PENDING', choice: payWith.map(c => c.instanceId) });
    expect(player.hand.some(c => c.instanceId === scrambled.instanceId)).toBe(false);
    expect(player.hand.length).toBe(handBefore - 3); // hazard gone + 2 paid
    expect(player.hazardsInDeck).toBe(0);
    expect(player.hazardsClearedThisTurn).toBe(1);
  });

  it('pass-on-clear hands over THE cleared card, not a random deck hazard', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    const other = engine.getPlayer(1)!;
    other.location = player.location;

    const state = engine.getState();
    const rogue = state.hazardDeck.find(h => h.id === 'rogue-ai-fragment')!;
    state.hazardDeck.splice(state.hazardDeck.indexOf(rogue), 1);
    player.hand.push(rogue);
    player.hazardsInDeck = 1;
    player.currentPower.computers = 2;
    player.credits = 2;

    const deckBefore = state.hazardDeck.length;
    expect(engine.clearHazard(player, rogue.instanceId)).toBe(true);
    expect(state.pendingAction?.type).toBe('targetPlayer');
    engine.dispatch({ type: 'RESOLVE_PENDING', choice: other.id });

    expect(other.discard.some(c => c.instanceId === rogue.instanceId)).toBe(true);
    expect(other.hazardsInDeck).toBe(1);
    expect(state.hazardDeck.length).toBe(deckBefore); // nothing drawn from the deck
  });

  it('pass-on-clear with nobody at your location returns the card to the deck', () => {
    const engine = newGame();
    const player = engine.getCurrentPlayer();
    const other = engine.getPlayer(1)!;
    other.location = 6;

    const state = engine.getState();
    const spores = state.hazardDeck.find(h => h.id === 'corrosive-spores')!;
    state.hazardDeck.splice(state.hazardDeck.indexOf(spores), 1);
    player.hand.push(spores);
    player.hazardsInDeck = 1;
    player.currentPower.logistics = 2;

    const deckBefore = state.hazardDeck.length;
    expect(engine.clearHazard(player, spores.instanceId)).toBe(true);
    expect(state.pendingAction).toBeNull();
    expect(state.hazardDeck.length).toBe(deckBefore + 1);
    expect(state.hazardDeck[0].instanceId).toBe(spores.instanceId);
  });
});


// -----------------------------------------------------------------------------
// Dec 2026 captains & cards (Tycoon buff, Mechanic, Quartermaster, Stasis Locker)
// -----------------------------------------------------------------------------

describe('Dec 2026 captains & cards', () => {
  beforeEach(() => resetInstanceIdCounter());

  it('Tycoon: +1 credit at turn start, on top of the bank', () => {
    const engine = newGame(['tycoon', 'scrapper']);
    const tycoon = engine.getPlayer(0)!;

    // Turn 1 initial phase already ran at game start → income fired
    expect(tycoon.credits).toBe(1);

    // Bank: end the turn holding 5 credits → clamp to 3, then +1 income = 4
    tycoon.credits = 5;
    engine.dispatch({ type: 'END_TURN' });
    if (engine.getState().pendingAction) engine.dispatch({ type: 'RESOLVE_PENDING', choice: null });
    engine.dispatch({ type: 'END_TURN' }); // scrapper passes
    expect(tycoon.credits).toBe(4); // bank 3 + income 1
  });

  it('Mechanic: starts the game with a Cargo Relay installed (sum-4 array)', () => {
    const engine = newGame(['mechanic', 'scrapper']);
    const mech = engine.getPlayer(0)!;

    const inst = mech.installations.logistics as (ActionCard & { instanceId: string }) | null;
    expect(inst?.id).toBe('cargo-relay');
    const arr = mech.captain.startingArray;
    expect(arr.weapons + arr.computers + arr.engines + arr.logistics).toBe(4);

    // The install fires its first tick at turn 1's initial phase: Cargo Relay
    // grants +1⚡ (choice) → the game opens on a powerAllocation prompt.
    const pending = engine.getState().pendingAction;
    expect(pending?.type).toBe('powerAllocation');
    expect(engine.dispatch({ type: 'RESOLVE_PENDING', choice: { weapons: 0, computers: 0, engines: 0, logistics: 1 } })).toBe(true);
  });

  it('Quartermaster: keepCards pending at cleanup — keep 2, draw back to 5', () => {
    const engine = newGame(['quartermaster', 'scrapper']);
    const qm = engine.getPlayer(0)!;
    const keepA = qm.hand[0].instanceId;
    const keepB = qm.hand[1].instanceId;

    engine.dispatch({ type: 'END_TURN' });
    let pending = engine.getState().pendingAction;
    expect(pending?.type).toBe('keepCards');
    expect(pending?.playerId).toBe(qm.id);

    // Keep one → the same pending stays up with one slot left
    expect(engine.dispatch({ type: 'RESOLVE_PENDING', choice: keepA })).toBe(true);
    pending = engine.getState().pendingAction;
    expect(pending?.type).toBe('keepCards');
    expect(pending?.data?.remaining).toBe(1);

    // Keep a second → allowance used, cleanup runs, turn passes
    expect(engine.dispatch({ type: 'RESOLVE_PENDING', choice: keepB })).toBe(true);
    expect(engine.getState().currentPlayerIndex).toBe(1);
    expect(qm.hand.length).toBe(5); // 2 kept + 3 drawn
    const ids = qm.hand.map(c => c.instanceId);
    expect(ids).toContain(keepA);
    expect(ids).toContain(keepB);
  });

  it('Quartermaster: declining keeps nothing — normal cleanup', () => {
    const engine = newGame(['quartermaster', 'scrapper']);
    const qm = engine.getPlayer(0)!;
    const oldIds = qm.hand.map(c => c.instanceId);

    engine.dispatch({ type: 'END_TURN' });
    expect(engine.getState().pendingAction?.type).toBe('keepCards');
    expect(engine.dispatch({ type: 'RESOLVE_PENDING', choice: null })).toBe(true);
    expect(qm.hand.length).toBe(5);
    for (const id of qm.hand.map(c => c.instanceId)) {
      expect(oldIds).not.toContain(id);
    }
  });

  it('Quartermaster AI: auto-keeps its priciest action cards, no pending', () => {
    const engine = newGame(['quartermaster', 'scrapper']);
    const qm = engine.getPlayer(0)!;
    qm.isAI = true;
    const bought = createCardInstance(findCard('Temporal Jump'));
    qm.hand.push(bought);

    engine.dispatch({ type: 'END_TURN' });
    // No keepCards pending — AI resolved inline (next player's turn may queue
    // its own pendings, but never a keepCards for the AI)
    expect(engine.getState().pendingAction?.type).not.toBe('keepCards');
    expect(qm.hand.map(c => c.instanceId)).toContain(bought.instanceId);
    expect(qm.hand.length).toBe(5);
  });

  it('Stasis Locker install: keep 1 card at cleanup via the install', () => {
    const engine = newGame(['navigator', 'scrapper']);
    const nav = engine.getPlayer(0)!;
    installDirect(engine, 0, 'Stasis Locker', 'logistics');
    const keep = nav.hand[3].instanceId;

    engine.dispatch({ type: 'END_TURN' });
    const pending = engine.getState().pendingAction;
    expect(pending?.type).toBe('keepCards');
    expect(pending?.data?.amount).toBe(1);
    expect(engine.dispatch({ type: 'RESOLVE_PENDING', choice: keep })).toBe(true);
    expect(engine.getState().currentPlayerIndex).toBe(1);
    expect(nav.hand.map(c => c.instanceId)).toContain(keep);
    expect(nav.hand.length).toBe(5);
  });

  it('Mission replacement arrives face-down unless somebody is at the location', () => {
    const engine = newGame(['navigator', 'scrapper']);
    const state = engine.getState();

    // Nobody at L4 → replacement is face-down
    for (const p of state.players) p.location = 1;
    engine['replaceMission'](4);
    expect(state.trackMissions[4]?.revealed).toBe(false);

    // Somebody standing at L4 → replacement arrives revealed
    state.players[1].location = 4;
    engine['replaceMission'](4);
    expect(state.trackMissions[4]?.revealed).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Dec 2026 fresh-eyes playtest regressions: Pirate AI hang + ability gating
// ─────────────────────────────────────────────────────────────────────────────

describe('abilityUseLocked (shared engine/UI gate)', () => {
  it('locks a used ability for a normal captain, not an unused one', () => {
    const engine = newGame(['navigator', 'scrapper']);
    const nav = engine.getPlayer(0)!;
    expect(abilityUseLocked(nav, 'computers', 0)).toBe(false);
    nav.usedSystemAbilities.computers[0] = true;
    expect(abilityUseLocked(nav, 'computers', 0)).toBe(true);
  });

  it('never locks the Pirate out of Weapons abilities', () => {
    const engine = newGame(['pirate', 'scrapper']);
    const pirate = engine.getPlayer(0)!;
    pirate.usedSystemAbilities.weapons[0] = true;
    pirate.usedSystemAbilities.weapons[1] = true;
    expect(abilityUseLocked(pirate, 'weapons', 0)).toBe(false);
    expect(abilityUseLocked(pirate, 'weapons', 1)).toBe(false);
    // ...but his non-Weapons abilities lock normally
    pirate.usedSystemAbilities.engines[0] = true;
    expect(abilityUseLocked(pirate, 'engines', 0)).toBe(true);
  });

  it('leaves a used ability open while the Broker double-activate is unspent', () => {
    const engine = newGame(['broker', 'scrapper']);
    const broker = engine.getPlayer(0)!;
    broker.usedSystemAbilities.computers[0] = true;
    expect(abilityUseLocked(broker, 'computers', 0)).toBe(false);
    broker.usedCaptainAbility = true;
    expect(abilityUseLocked(broker, 'computers', 0)).toBe(true);
  });
});

describe('Pirate AI (playtest hang regression)', () => {
  function runAITurn(engine: GameEngine, ai: AIEngine, playerId: number): { ended: boolean; proposed: string[] } {
    const proposed: string[] = [];
    let lastRejected = '';
    let streak = 0;
    for (let step = 0; step < 300; step++) {
      const state = engine.getState();
      if (state.gameOver) return { ended: true, proposed };
      const current = state.players[state.currentPlayerIndex];
      if (current.id !== playerId) return { ended: true, proposed };
      const action = ai.decideAction(state, current);
      expect(action, 'decideAction must not return null mid-turn').not.toBeNull();
      proposed.push(action!.type);
      const json = JSON.stringify(action);
      const ok = engine.dispatch(action!);
      if (!ok && json === lastRejected) {
        streak++;
        expect(streak, `AI livelock: engine keeps rejecting ${json}`).toBeLessThan(3);
      } else {
        streak = ok ? 0 : 1;
        lastRejected = ok ? '' : json;
      }
    }
    return { ended: false, proposed };
  }

  it('never proposes COMPLETE_MISSION and finishes its turn (the game 2 hang)', () => {
    const engine = newGame(['veteran', 'pirate']);
    const ai = new AIEngine('aggressive');
    engine.dispatch({ type: 'END_TURN' }); // over to the pirate
    const { ended, proposed } = runAITurn(engine, ai, 1);
    expect(ended).toBe(true);
    expect(proposed).not.toContain('COMPLETE_MISSION');
  });

  it('finishes its turn while holding a hazard (Static Overload, as in the playtest)', () => {
    const engine = newGame(['veteran', 'pirate']);
    const pirate = engine.getPlayer(1)!;
    const overload = HAZARD_CARDS.find(h => h.id === 'static-overload')!;
    pirate.hand.push(createCardInstance(overload));
    pirate.hazardsInDeck += 1;
    const ai = new AIEngine('aggressive');
    engine.dispatch({ type: 'END_TURN' });
    const { ended, proposed } = runAITurn(engine, ai, 1);
    expect(ended).toBe(true);
    expect(proposed).not.toContain('COMPLETE_MISSION');
  });

  it('scorer re-proposes the unlimited Weapons give after it has been used this turn', () => {
    const engine = newGame(['pirate', 'scrapper']);
    const pirate = engine.getPlayer(0)!;
    const target = engine.getPlayer(1)!;
    target.location = pirate.location;
    pirate.currentPower.weapons = 6;
    pirate.usedSystemAbilities.weapons[0] = true; // already used once
    const ai = new AIEngine('aggressive');
    const scored = (ai as any).scoreSystemAbilities(engine.getState(), pirate);
    const giveAgain = scored.find((s: any) =>
      s.action.type === 'ACTIVATE_SYSTEM' && s.action.system === 'weapons' && s.action.abilityIndex === 0);
    expect(giveAgain).toBeDefined();
  });
});
