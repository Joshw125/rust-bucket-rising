// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Game Store (Zustand)
// ═══════════════════════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { GameState, GameAction, Captain, CardInstance, SystemType, PowerAllocation, MissionInstance, AIStrategy } from '@shared/types';
import { GameEngine } from '@shared/engine';
import { AIEngine } from '@shared/engine/AIEngine';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

// Pending power choice state
export interface PendingPowerChoice {
  cardInstanceId: string;
  cardTitle: string;
  powerAmount: number;
}

export interface GameStore {
  // Engine reference
  engine: GameEngine | null;
  aiEngines: Map<number, AIEngine>; // Map of player ID to AI engine

  // Game state (synced from engine)
  gameState: GameState | null;

  // UI state
  selectedCardId: string | null;
  viewingCard: CardInstance | null;
  viewingMission: MissionInstance | null;
  showMarket: boolean;
  showLog: boolean;
  pendingPowerChoice: PendingPowerChoice | null;
  isAIThinking: boolean;
  aiSpeed: 'slow' | 'normal' | 'fast'; // AI action delay

  // Online-mode flags. When isOnlineGame is true, dispatch() does NOT run
  // the local engine — it just forwards the action to the server via
  // onlineDispatch and waits for GAME_STATE_UPDATE to update gameState.
  // This is how we eliminate the divergent-random-shuffle bug class.
  isOnlineGame: boolean;
  onlineDispatch: ((action: GameAction) => void) | null;

  // Set when the local engine refuses a human-initiated action, so the UI can
  // say so instead of failing silently (fresh-eyes playtest: "dead buttons").
  // id increments so repeated rejections of the same action re-trigger the toast.
  lastRejection: { id: number; actionType: string } | null;

  // Optimistic pending indicator. Set true when the local player fires an
  // action in online mode; cleared when the server's state update arrives
  // (or after a short safety timeout). Drives the "syncing…" UI hint so
  // there's feedback that the click registered.
  isOnlineDispatchPending: boolean;

  // Actions
  initGame: (
    players: Array<{ name: string; captain: Captain; isAI?: boolean; aiStrategy?: AIStrategy }>,
    options?: { fameMarket?: boolean },
  ) => void;
  // Initialize an online game with server-provided initial state. The engine
  // is created as a local "mirror" that just renders server state; actions
  // get routed through onlineDispatch rather than being dispatched locally.
  initOnlineGame: (
    players: Array<{ name: string; captain: Captain; isAI?: boolean }>,
    initialState: GameState,
    onlineDispatch: (action: GameAction) => void,
  ) => void;
  // Apply a full state update from the authoritative server. Overwrites
  // the local mirror engine's state. Used in online mode for GAME_STATE_UPDATE
  // and STATE_SNAPSHOT receipts.
  applyServerState: (state: GameState) => void;
  dispatch: (action: GameAction) => boolean;
  processAITurn: () => void;
  setAISpeed: (speed: 'slow' | 'normal' | 'fast') => void;

  // UI actions
  selectCard: (cardId: string | null) => void;
  viewCard: (card: CardInstance | null) => void;
  viewMission: (mission: MissionInstance | null) => void;
  toggleMarket: () => void;
  toggleLog: () => void;
  setPendingPowerChoice: (choice: PendingPowerChoice | null) => void;
  confirmPowerChoice: (allocation: PowerAllocation) => boolean;

  // Game action helpers
  playCard: (cardInstanceId: string, powerAllocation?: PowerAllocation) => boolean;
  playCardWithChoice: (card: CardInstance) => void;
  installCard: (cardInstanceId: string, targetSystem: SystemType) => boolean;
  activateSystem: (system: SystemType, abilityIndex: number, targetPlayerId?: number) => boolean;
  move: (direction: -1 | 1) => boolean;
  completeMission: (location?: number) => boolean;
  buyCard: (station: 1 | 3 | 5, stackIndex: number, cardIndex?: number) => boolean;
  revealMarketStack: (station: 1 | 3 | 5, stackIndex: number) => void;
  endTurn: () => boolean;
  clearHazard: (hazardInstanceId: string) => boolean;
  resolveHazardReveal: () => boolean;
  buyAndInstall: (station: 1 | 3 | 5, stackIndex: number, targetSystem: SystemType, cardIndex?: number) => boolean;
  resolveTrashCard: (cardInstanceId: string) => boolean;
  restartTurn: () => boolean;
  canRestartTurn: () => boolean;
  canCompleteMission: (location?: number) => boolean;

}

// ─────────────────────────────────────────────────────────────────────────────
// Helper to deep clone state (avoids Immer freezing engine's internal state)
// ─────────────────────────────────────────────────────────────────────────────

function cloneGameState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state));
}

// ─────────────────────────────────────────────────────────────────────────────
// Store Implementation
// ─────────────────────────────────────────────────────────────────────────────

// AI action delays in milliseconds
const AI_DELAYS = {
  slow: 1500,
  normal: 800,
  fast: 300,
};

// AI watchdog bookkeeping: tracks consecutive engine rejections of the same
// proposed action so a scorer/engine disagreement can't hang the game.
let aiRejectStreak = 0;
let aiLastRejectedAction = '';

export const useGameStore = create<GameStore>()(
  immer((set, get) => ({
    // Initial state
    engine: null,
    aiEngines: new Map(),
    gameState: null,
    selectedCardId: null,
    viewingCard: null,
    viewingMission: null,
    showMarket: false,
    showLog: false,
    pendingPowerChoice: null,
    isAIThinking: false,
    aiSpeed: 'normal' as const,
    isOnlineGame: false,
    onlineDispatch: null,
    isOnlineDispatchPending: false,
    lastRejection: null,

    // Initialize a new local (hotseat/AI/offline) game
    initGame: (players, options) => {
      const engine = new GameEngine(players, { fameMarket: options?.fameMarket ?? false });
      engine.enableStatsTracking();
      const aiEngines = new Map<number, AIEngine>();

      // Create AI engines for AI players
      players.forEach((p, idx) => {
        if (p.isAI) {
          aiEngines.set(idx, new AIEngine(p.aiStrategy ?? 'balanced'));
        }
      });

      set((state) => {
        state.engine = engine;
        state.aiEngines = aiEngines;
        // Clone state so Immer doesn't freeze the engine's internal state
        state.gameState = cloneGameState(engine.getState());
        state.selectedCardId = null;
        state.viewingCard = null;
        state.showMarket = false;
        state.isAIThinking = false;
        state.isOnlineGame = false;
        state.onlineDispatch = null;
      });

      // Check if first player is AI and start their turn
      const gameState = engine.getState();
      const currentPlayer = gameState.players[gameState.currentPlayerIndex];
      if (currentPlayer.isAI) {
        // Delay slightly so UI can render first
        setTimeout(() => get().processAITurn(), 500);
      }
    },

    // Initialize an online game from a server-provided initial state.
    // We create a local mirror engine so UI queries (canCompleteMission,
    // etc.) keep working, but the engine is a READ-ONLY view of whatever
    // the server sends us — our own dispatches skip it and go straight
    // to the server.
    initOnlineGame: (players, initialState, onlineDispatch) => {
      const engine = new GameEngine(players);
      engine.enableStatsTracking();
      // Overwrite the randomized local setup with the server's authoritative state
      engine.loadState(initialState);

      set((state) => {
        state.engine = engine;
        state.aiEngines = new Map();
        state.gameState = cloneGameState(engine.getState());
        state.selectedCardId = null;
        state.viewingCard = null;
        state.showMarket = false;
        state.isAIThinking = false;
        state.isOnlineGame = true;
        state.onlineDispatch = onlineDispatch;
      });
    },

    // Apply full state update from the authoritative server.
    // Defensive: some protocol-mismatched or stale servers may send messages
    // without a `state` field. Swallowing that gracefully beats unmounting
    // the whole React tree with an uncaught throw.
    applyServerState: (newState) => {
      const { engine } = get();
      if (!engine) return;
      if (!newState || typeof newState !== 'object') {
        console.warn(
          '[applyServerState] ignoring invalid state from server:',
          newState,
          '(server/client protocol mismatch? check server version)',
        );
        return;
      }
      engine.loadState(newState);
      set((state) => {
        state.gameState = cloneGameState(engine.getState());
        // Server responded — we're in sync again.
        state.isOnlineDispatchPending = false;
      });
    },

    // Dispatch an action.
    //  - Online mode: forward to the server and return optimistically. The
    //    local engine does NOT run the action; the UI updates when the server
    //    broadcasts the new authoritative state.
    //  - Local mode: run the action on the local engine and update state.
    dispatch: (action) => {
      const { engine, isOnlineGame, onlineDispatch } = get();
      if (!engine) return false;

      // Server-authoritative path
      if (isOnlineGame) {
        if (onlineDispatch) {
          onlineDispatch(action);
          // Mark pending; cleared in applyServerState (or auto-cleared below).
          set((state) => {
            state.isOnlineDispatchPending = true;
          });
          // Safety: if the server never responds (disconnect, etc.), don't
          // leave the "syncing…" indicator on forever.
          setTimeout(() => {
            if (get().isOnlineDispatchPending) {
              set((state) => {
                state.isOnlineDispatchPending = false;
              });
            }
          }, 5000);
        } else {
          console.warn('Online game missing onlineDispatch — action dropped:', action);
        }
        // Return true optimistically; the button UI expects a boolean.
        // If the server rejects, it will send an ERROR message.
        return true;
      }

      // Local path
      const result = engine.dispatch(action);
      set((state) => {
        state.gameState = cloneGameState(engine.getState());
        // Surface refusals: everything reaching this path is human-initiated
        // (AI turns dispatch on the engine directly in processAITurn).
        if (!result) {
          state.lastRejection = {
            id: (state.lastRejection?.id ?? 0) + 1,
            actionType: action.type,
          };
        }
      });

      const gameState = engine.getState();
      if (!gameState.gameOver) {
        const currentPlayer = gameState.players[gameState.currentPlayerIndex];
        if (currentPlayer.isAI && !get().isAIThinking) {
          setTimeout(() => get().processAITurn(), AI_DELAYS[get().aiSpeed]);
        }
      }

      return result;
    },

    // Process AI turn - called automatically when it's an AI's turn
    processAITurn: () => {
      const { engine, aiEngines, gameState, isAIThinking, aiSpeed } = get();
      if (!engine || !gameState || gameState.gameOver) return;

      const currentPlayer = gameState.players[gameState.currentPlayerIndex];
      if (!currentPlayer.isAI) return;

      // Prevent concurrent AI processing
      if (isAIThinking) return;

      set((state) => {
        state.isAIThinking = true;
      });

      // Get the AI engine for this player
      const aiEngine = aiEngines.get(currentPlayer.id);
      if (!aiEngine) {
        set((state) => {
          state.isAIThinking = false;
        });
        return;
      }

      // Get the AI's decision
      const action = aiEngine.decideAction(gameState, currentPlayer);

      if (action) {
        // Execute the action
        const accepted = engine.dispatch(action);

        // Watchdog: if the engine keeps rejecting the same proposed action, the
        // decide→dispatch loop would spin forever ("AI is thinking…" hang — the
        // fresh-eyes playtest lost a game to it). Force the turn to end instead.
        const actionJson = JSON.stringify(action);
        if (!accepted && actionJson === aiLastRejectedAction) {
          aiRejectStreak++;
        } else {
          aiRejectStreak = accepted ? 0 : 1;
          aiLastRejectedAction = accepted ? '' : actionJson;
        }
        if (aiRejectStreak >= 3) {
          console.warn('AI watchdog: engine rejected the same AI action 3 times — forcing END_TURN', action);
          aiRejectStreak = 0;
          aiLastRejectedAction = '';
          if (engine.getState().pendingAction) {
            engine.dispatch({ type: 'RESOLVE_PENDING', choice: null } as GameAction);
          }
          engine.dispatch({ type: 'END_TURN' } as GameAction);
        }

        set((state) => {
          state.gameState = cloneGameState(engine.getState());
          state.isAIThinking = false;
        });

        // Check if turn continues (AI might need to take more actions)
        const newState = engine.getState();
        if (!newState.gameOver) {
          const newCurrentPlayer = newState.players[newState.currentPlayerIndex];
          if (newCurrentPlayer.isAI && newCurrentPlayer.id === currentPlayer.id) {
            // Same AI player still has actions - continue
            setTimeout(() => get().processAITurn(), AI_DELAYS[aiSpeed]);
          } else if (newCurrentPlayer.isAI && newCurrentPlayer.id !== currentPlayer.id) {
            // Different AI player's turn now
            setTimeout(() => get().processAITurn(), AI_DELAYS[aiSpeed] * 2); // Extra delay between players
          }
        }
      } else {
        // decideAction returned null. If the turn somehow didn't end (a decide
        // bug), ending it beats leaving the game stuck on the AI's turn.
        if (!engine.getState().gameOver) {
          const stillMe = engine.getState().players[engine.getState().currentPlayerIndex];
          if (stillMe.isAI && stillMe.id === currentPlayer.id) {
            console.warn('AI watchdog: decideAction returned null mid-turn — forcing END_TURN');
            if (engine.getState().pendingAction) {
              engine.dispatch({ type: 'RESOLVE_PENDING', choice: null } as GameAction);
            }
            engine.dispatch({ type: 'END_TURN' } as GameAction);
            const after = engine.getState();
            const next = after.players[after.currentPlayerIndex];
            if (!after.gameOver && next.isAI) {
              setTimeout(() => get().processAITurn(), AI_DELAYS[aiSpeed]);
            }
          }
        }
        set((state) => {
          state.gameState = engine ? cloneGameState(engine.getState()) : state.gameState;
          state.isAIThinking = false;
        });
      }
    },

    // Set AI speed
    setAISpeed: (speed) => {
      set((state) => {
        state.aiSpeed = speed;
      });
    },

    // UI actions
    selectCard: (cardId) => {
      set((state) => {
        state.selectedCardId = cardId;
      });
    },

    viewCard: (card) => {
      set((state) => {
        state.viewingCard = card;
        state.viewingMission = null;
      });
    },

    viewMission: (mission) => {
      set((state) => {
        state.viewingMission = mission;
        state.viewingCard = null;
      });
    },

    toggleMarket: () => {
      set((state) => {
        state.showMarket = !state.showMarket;
      });
    },

    toggleLog: () => {
      set((state) => {
        state.showLog = !state.showLog;
      });
    },

    setPendingPowerChoice: (choice) => {
      set((state) => {
        state.pendingPowerChoice = choice;
      });
    },

    confirmPowerChoice: (allocation) => {
      const { pendingPowerChoice } = get();
      if (!pendingPowerChoice) return false;

      const result = get().playCard(pendingPowerChoice.cardInstanceId, allocation);

      set((state) => {
        state.pendingPowerChoice = null;
      });

      return result;
    },

    // Game action helpers
    playCard: (cardInstanceId, powerAllocation) => {
      return get().dispatch({ type: 'PLAY_CARD', cardInstanceId, powerAllocation });
    },

    // Play a card, checking if it needs a power choice first
    playCardWithChoice: (card) => {
      // Check if this card requires a power choice
      const effectData = (card as any).effectData;
      if (effectData?.powerChoice) {
        // Show the power choice modal
        set((state) => {
          state.pendingPowerChoice = {
            cardInstanceId: card.instanceId,
            cardTitle: card.title,
            powerAmount: effectData.powerChoice,
          };
        });
      } else {
        // Play directly
        get().playCard(card.instanceId);
      }
    },

    installCard: (cardInstanceId, targetSystem) => {
      return get().dispatch({ type: 'INSTALL_CARD', cardInstanceId, targetSystem });
    },

    activateSystem: (system, abilityIndex, targetPlayerId) => {
      return get().dispatch({ type: 'ACTIVATE_SYSTEM', system, abilityIndex, targetPlayerId });
    },

    move: (direction) => {
      return get().dispatch({ type: 'MOVE', direction });
    },

    completeMission: (location?: number) => {
      return get().dispatch({ type: 'COMPLETE_MISSION', location });
    },

    buyCard: (station, stackIndex, cardIndex = undefined) => {
      const { engine, gameState } = get();
      if (!engine || !gameState) return false;

      const player = engine.getCurrentPlayer();
      if (player.location !== station) {
        // v4: Market Insider (installData.buyFromAnyStation) allows remote buying
        const hasMarketInsider = (['weapons', 'computers', 'engines', 'logistics'] as const).some(sys => {
          const install = player.installations[sys];
          return !!(install && install.type === 'action' && install.installData?.buyFromAnyStation);
        });
        if (!hasMarketInsider) return false;
      }

      // If cardIndex not specified, default to top card (last in array)
      const stackInfo = gameState.marketStacks[station][stackIndex];
      const actualCardIndex = cardIndex ?? (stackInfo?.cards.length ? stackInfo.cards.length - 1 : 0);

      return get().dispatch({ type: 'BUY_CARD', stackIndex, cardIndex: actualCardIndex, station });
    },

    revealMarketStack: (station, stackIndex) => {
      get().dispatch({ type: 'REVEAL_STACK', station, stackIndex });
    },

    endTurn: () => {
      set((state) => {
        state.selectedCardId = null;
      });
      return get().dispatch({ type: 'END_TURN' });
    },

    clearHazard: (hazardInstanceId) => {
      return get().dispatch({ type: 'CLEAR_HAZARD', hazardInstanceId });
    },

    resolveHazardReveal: () => {
      return get().dispatch({ type: 'RESOLVE_PENDING', choice: null });
    },

    buyAndInstall: (_station, stackIndex, targetSystem, cardIndex = undefined) => {
      const { gameState } = get();
      if (!gameState) return false;

      // If cardIndex not specified, default to top card
      const station = _station as 1 | 3 | 5;
      const stackInfo = gameState.marketStacks[station][stackIndex];
      const actualCardIndex = cardIndex ?? (stackInfo?.cards.length ? stackInfo.cards.length - 1 : 0);

      return get().dispatch({ type: 'BUY_AND_INSTALL', stackIndex, targetSystem, cardIndex: actualCardIndex, station });
    },

    resolveTrashCard: (cardInstanceId) => {
      return get().dispatch({ type: 'RESOLVE_PENDING', choice: cardInstanceId });
    },

    restartTurn: () => {
      return get().dispatch({ type: 'RESTART_TURN' });
    },

    canRestartTurn: () => {
      const { engine } = get();
      if (!engine) return false;
      return engine.canRestartTurn();
    },

    canCompleteMission: (location?: number) => {
      const { engine } = get();
      if (!engine) return false;
      const player = engine.getCurrentPlayer();
      return engine.canCompleteMission(player, false, location);
    },

  }))
);

// ─────────────────────────────────────────────────────────────────────────────
// Selector Hooks
// ─────────────────────────────────────────────────────────────────────────────

export const useCurrentPlayer = () => {
  const gameState = useGameStore((state) => state.gameState);
  if (!gameState) return null;
  return gameState.players[gameState.currentPlayerIndex];
};

export const usePlayers = () => {
  const gameState = useGameStore((state) => state.gameState);
  return gameState?.players ?? [];
};

// Dev-only: expose the store for debugging local games from the console,
// plus a one-call bootstrap: __devNewGame(['scrapper','quartermaster'])
if (import.meta.env.DEV && typeof window !== 'undefined') {
  const w = window as unknown as Record<string, unknown>;
  w.__gameStore = useGameStore;
  w.__devNewGame = async (captainIds: string[] = ['scrapper', 'navigator']) => {
    const { getCaptainById } = await import('@shared/data/captains');
    useGameStore.getState().initGame(
      captainIds.map((id, i) => ({ name: `Player ${i + 1}`, captain: getCaptainById(id)!, isAI: false })),
    );
  };
}

export const useIsGameOver = () => {
  const gameState = useGameStore((state) => state.gameState);
  return gameState?.gameOver ?? false;
};

export const useWinner = () => {
  const gameState = useGameStore((state) => state.gameState);
  return gameState?.winner ?? null;
};

export const useGameLog = () => {
  const gameState = useGameStore((state) => state.gameState);
  return gameState?.log ?? [];
};

export const useLastRejection = () => useGameStore((state) => state.lastRejection);

// Dev-only debugging handle: lets the browser console (and automated
// playtesters) inspect live game state without React DevTools.
// Never available in production builds.
if (import.meta.env.DEV && typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).rbrStore = useGameStore;
}

export default useGameStore;
