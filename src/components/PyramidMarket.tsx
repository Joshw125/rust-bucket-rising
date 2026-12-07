// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Pyramid Market Component
// Market cards arranged in pyramid: Tier 3 top, Tier 2 middle, Tier 1 bottom
// ═══════════════════════════════════════════════════════════════════════════════

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import type { MarketStacks, MarketStackInfo, CardInstance, Player, SystemType, ActionCard, FameMarket } from '@shared/types';
import { CardStack, CardBack, Card } from './Card';
import { InstallPicker } from './InstallPicker';
import { AutoFitSection } from './ScaledSection';
import { STATION_ICONS } from '@shared/data/constants';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface PyramidMarketProps {
  marketStacks: MarketStacks;
  currentPlayer: Player;
  onBuyCard?: (station: 1 | 3 | 5, stackIndex: number, cardIndex?: number) => void;
  onBuyAndInstall?: (station: 1 | 3 | 5, stackIndex: number, targetSystem: SystemType, cardIndex?: number) => void;
  onViewCard?: (card: CardInstance) => void;
  onRevealStack?: (station: 1 | 3 | 5, stackIndex: number) => void;
  compact?: boolean; // Mobile-friendly smaller rendering
  // v4 Fame market (variant): buyable Fame cards at stations 1/3/5
  fameMarket?: FameMarket;
  fameMarketEnabled?: boolean;
  onBuyFameCard?: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Fame Card Panel (v4 variant) — shown when the current player is at a station
// with Fame cards remaining
// ─────────────────────────────────────────────────────────────────────────────

function FameCardPanel({
  fameMarket,
  currentPlayer,
  onBuyFameCard,
  compact,
}: {
  fameMarket: FameMarket;
  currentPlayer: Player;
  onBuyFameCard?: () => void;
  compact?: boolean;
}) {
  const station = currentPlayer.location;
  if (station !== 1 && station !== 3 && station !== 5) return null;

  const slot = fameMarket[station];
  if (!slot || slot.remaining <= 0) return null;

  const canAfford = currentPlayer.credits >= slot.card.cost;

  return (
    <div
      className={clsx(
        'flex items-center gap-2 rounded-lg bg-slate-950/80 border border-amber-500/40 shadow-lg',
        compact ? 'px-2 py-1' : 'px-3 py-1.5',
      )}
    >
      <span className="text-amber-400 text-lg">★</span>
      <div className="flex flex-col min-w-0">
        <span className="text-amber-300 text-xs font-bold truncate">{slot.card.title}</span>
        <span className="text-slate-500 text-[10px]">
          +{slot.card.fame} Fame • {slot.remaining} left
        </span>
      </div>
      <button
        className={clsx(
          'ml-1 px-2 py-1 rounded text-xs font-bold whitespace-nowrap transition-all',
          canAfford
            ? 'bg-amber-500 hover:bg-amber-400 text-slate-900'
            : 'bg-slate-700 text-slate-500 cursor-not-allowed',
        )}
        onClick={() => canAfford && onBuyFameCard?.()}
        disabled={!canAfford}
        title={canAfford
          ? undefined
          : `Costs $${slot.card.cost} — you have $${currentPlayer.credits}`}
      >
        Buy ${slot.card.cost}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Stack Browser Modal - Shows ALL cards in a T2/T3 stack
// ─────────────────────────────────────────────────────────────────────────────

interface StackBrowserModalProps {
  stackInfo: MarketStackInfo;
  station: 1 | 3 | 5;
  stackIndex: number;
  currentPlayer: Player;
  onBuyCard: (cardIndex: number) => void;
  onBuyAndInstall: (targetSystem: SystemType, cardIndex: number) => void;
  onClose: () => void;
}

function StackBrowserModal({
  stackInfo,
  station,
  currentPlayer,
  onBuyCard,
  onBuyAndInstall,
  onClose,
}: StackBrowserModalProps) {
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);
  const [showInstallMenu, setShowInstallMenu] = useState(false);
  const { cards } = stackInfo;

  if (cards.length === 0) return null;

  const isAtStation = currentPlayer.location === station;
  const tierLabel = station === 1 ? 'Tier 1' : station === 3 ? 'Tier 2' : 'Tier 3';

  // Get selected card info (or null if none selected)
  const selectedCard = selectedCardIndex !== null ? cards[selectedCardIndex] : null;
  const isAction = selectedCard?.type === 'action';
  const actionCard = isAction ? (selectedCard as ActionCard & { instanceId: string }) : null;

  const buyCost = actionCard ? Math.max(0, actionCard.cost - currentPlayer.buyDiscount) : 0;
  const canAfford = actionCard && currentPlayer.credits >= buyCost;
  const canBuy = isAtStation && canAfford && selectedCardIndex !== null;

  const isInstallable = actionCard?.installCost !== undefined;
  const installCost = isInstallable ? Math.max(0, actionCard!.installCost! - currentPlayer.installDiscount) : 0;
  const totalCost = buyCost + installCost;
  const canBuyAndInstall = isAtStation && isInstallable && currentPlayer.credits >= totalCost;

  return createPortal(
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={onClose}>
      <div className="game-panel p-6 max-w-4xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-amber-400">Browse {tierLabel} Stack</h2>
            <p className="text-slate-400 text-sm">{cards.length} cards in stack • Click a card to select it for purchase</p>
          </div>
          <button
            className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {/* All cards in stack, laid out horizontally - click to select */}
        <div className="flex gap-3 flex-wrap justify-center mb-6 p-4 bg-slate-800/50 rounded-lg">
          {cards.map((card, idx) => {
            const isSelected = selectedCardIndex === idx;
            const cardAction = card.type === 'action' ? (card as ActionCard & { instanceId: string }) : null;
            const cardCost = cardAction ? Math.max(0, cardAction.cost - currentPlayer.buyDiscount) : 0;
            const cardAffordable = cardAction && currentPlayer.credits >= cardCost;

            return (
              <div
                key={card.instanceId}
                className={clsx(
                  'relative cursor-pointer transition-all',
                  isSelected && 'ring-4 ring-amber-400 rounded-lg scale-105',
                  !isSelected && isAtStation && cardAffordable && 'hover:scale-105',
                  !cardAffordable && 'opacity-60',
                )}
                onClick={() => {
                  if (isAtStation && cardAffordable) {
                    setSelectedCardIndex(isSelected ? null : idx);
                    setShowInstallMenu(false);
                  }
                }}
                title={cardAffordable
                  ? undefined
                  : `Costs $${cardCost} — you have $${currentPlayer.credits}`}
              >
                <Card card={card} size="large" />
                {/* Cost badge */}
                <div className={clsx(
                  'absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded text-xs font-bold',
                  isSelected ? 'bg-amber-500 text-slate-900' :
                  cardAffordable ? 'bg-slate-600 text-slate-200' : 'bg-red-900 text-red-300'
                )}>
                  ${cardCost}
                </div>
              </div>
            );
          })}
        </div>

        {/* Purchase options for selected card */}
        <div className="flex items-center justify-center gap-4 pt-4 border-t border-slate-700">
          <div className="text-slate-400 text-sm">
            Credits: <span className="text-amber-400 font-bold">{currentPlayer.credits}</span>
          </div>

          {selectedCardIndex === null ? (
            <span className="text-slate-500 text-sm">Select a card to buy</span>
          ) : (
            <>
              <button
                className={clsx(
                  'px-4 py-2 rounded-lg font-semibold transition-all',
                  canBuy
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-900'
                    : 'bg-slate-700 text-slate-500 cursor-not-allowed',
                )}
                onClick={() => {
                  if (canBuy) {
                    onBuyCard(selectedCardIndex);
                    onClose();
                  }
                }}
                disabled={!canBuy}
                title={canBuy
                  ? undefined
                  : !isAtStation
                    ? 'You must be at this station to buy'
                    : `Costs $${buyCost} — you have $${currentPlayer.credits}`}
              >
                Buy {selectedCard?.title} (${buyCost})
              </button>

              {isInstallable && (
                <div className="relative">
                  <button
                    className={clsx(
                      'px-4 py-2 rounded-lg font-semibold transition-all',
                      canBuyAndInstall
                        ? 'bg-green-600 hover:bg-green-500 text-white'
                        : 'bg-slate-700 text-slate-500 cursor-not-allowed',
                    )}
                    onClick={() => {
                      if (canBuyAndInstall) {
                        setShowInstallMenu(!showInstallMenu);
                      }
                    }}
                    disabled={!canBuyAndInstall}
                    title={canBuyAndInstall
                      ? 'Choose a system to install this card to'
                      : !isAtStation
                        ? 'You must be at this station to buy'
                        : `Buy + install costs $${totalCost} — you have $${currentPlayer.credits}`}
                  >
                    Buy + Install (${totalCost}) ▾
                  </button>

                  {showInstallMenu && canBuyAndInstall && (
                    <InstallPicker
                      player={currentPlayer}
                      className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30"
                      onPick={(sys) => {
                        onBuyAndInstall(sys, selectedCardIndex);
                        onClose();
                      }}
                    />
                  )}
                </div>
              )}
            </>
          )}

          <button
            className="px-4 py-2 rounded-lg font-semibold bg-slate-700 hover:bg-slate-600 text-slate-300 transition-all"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Market Stack Component
// ─────────────────────────────────────────────────────────────────────────────

interface MarketStackComponentProps {
  stackInfo: MarketStackInfo;
  station: 1 | 3 | 5;
  stackIndex: number;
  currentPlayer: Player;
  canReveal?: boolean; // Whether this stack can be revealed (not already revealed another this turn)
  onBuyCard?: () => void;
  onBuyAndInstall?: (targetSystem: SystemType) => void;
  onViewCard?: (card: CardInstance) => void;
  onReveal?: () => void;
  compact?: boolean;
}

function MarketStackComponent({
  stackInfo,
  station,
  currentPlayer,
  canReveal = true,
  onBuyCard,
  onBuyAndInstall,
  onViewCard,
  onReveal,
  compact,
}: MarketStackComponentProps) {
  const [showInstallMenu, setShowInstallMenu] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const { cards, revealed } = stackInfo;

  const cardSize = compact ? 'small' : 'normal';

  // Show empty slot when stack is depleted
  if (cards.length === 0) {
    return (
      <div className="relative flex flex-col items-center opacity-30">
        <div className={clsx(
          'rounded-lg border-2 border-dashed border-slate-600 bg-slate-900/50 flex items-center justify-center',
          compact ? 'w-[80px] h-[112px]' : 'w-[100px] h-[140px]',
        )}>
          <span className="text-slate-600 text-xs">Empty</span>
        </div>
      </div>
    );
  }

  const topCard = cards[cards.length - 1];
  const isAction = topCard.type === 'action';
  const actionCard = isAction ? (topCard as ActionCard & { instanceId: string }) : null;

  // v4 Market Insider: buy from any station's market remotely (browsing a
  // face-down stack still requires being there — the engine enforces both).
  const hasMarketInsider = (['weapons', 'computers', 'engines', 'logistics'] as const).some(sys => {
    const install = currentPlayer.installations[sys];
    return install && install.type === 'action' &&
      (install as { installData?: { buyFromAnyStation?: boolean } }).installData?.buyFromAnyStation;
  });
  const isAtStation = currentPlayer.location === station;
  const canShopHere = isAtStation || hasMarketInsider;
  const buyCost = isAction && revealed ? Math.max(0, actionCard!.cost - currentPlayer.buyDiscount) : 0;
  const canAfford = isAction && currentPlayer.credits >= buyCost;
  const canBuy = canShopHere && canAfford && revealed;

  const isInstallable = actionCard?.installCost !== undefined;
  const installCost = isInstallable ? Math.max(0, actionCard!.installCost! - currentPlayer.installDiscount) : 0;
  const totalCost = buyCost + installCost;
  const canBuyAndInstall = canShopHere && isInstallable && currentPlayer.credits >= totalCost && revealed;

  // If not revealed, show face-down stack (grayed if not at station)
  const canClickToReveal = isAtStation && canReveal;

  if (!revealed) {
    return (
      <div
        className={clsx(
          'relative flex flex-col items-center',
          canClickToReveal ? 'cursor-pointer' : 'opacity-50',
        )}
        title={canClickToReveal
          ? 'Click to browse this stack — it stays open for everyone'
          : isAtStation
            ? 'You already browsed a stack at this station this turn'
            : 'Travel to this station to browse its market'}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={() => {
          if (canClickToReveal) onReveal?.();
        }}
      >
        <div className={clsx(
          'transition-transform duration-200',
          isHovered && canClickToReveal && 'scale-110 -translate-y-2',
        )}>
          {/* Stack of face-down cards */}
          <div className="relative">
            {cards.length > 2 && (
              <div className="absolute top-1 left-1 w-full h-full rounded-lg bg-slate-800 border border-slate-700" />
            )}
            {cards.length > 1 && (
              <div className="absolute top-0.5 left-0.5 w-full h-full rounded-lg bg-slate-800 border border-slate-700" />
            )}
            {/* Pulsing ring makes "you can browse this" discoverable without hover */}
            <div className={clsx(canClickToReveal && 'rounded-lg ring-2 ring-amber-400/80 animate-pulse')}>
              <CardBack size={cardSize} />
            </div>
          </div>
        </div>

        {/* Stack count */}
        <div className="absolute -bottom-1 -right-1 bg-slate-900 text-slate-400 text-xs font-bold px-1.5 py-0.5 rounded border border-slate-600">
          {cards.length}
        </div>

        {/* Hover hint: browsable, or why not */}
        {isHovered && canClickToReveal && (
          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 z-20">
            <span className="px-2 py-1 bg-amber-500 text-slate-900 text-xs font-bold rounded whitespace-nowrap">
              Click to Browse
            </span>
          </div>
        )}
        {isHovered && !canClickToReveal && isAtStation && (
          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 z-20">
            <span className="px-2 py-1 bg-slate-700 text-slate-300 text-xs font-semibold rounded whitespace-nowrap">
              1 browse per turn — already used
            </span>
          </div>
        )}
      </div>
    );
  }

  // Revealed stack — same fixed height as unrevealed, buttons appear as overlay
  return (
    <div
      className="relative flex flex-col items-center"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setShowInstallMenu(false);
      }}
    >
      {/* Card stack */}
      <div className={clsx(
        'relative transition-transform duration-200',
        isHovered && 'scale-110 -translate-y-2',
      )}>
        <CardStack
          cards={cards}
          size={cardSize}
          showTopCard={true}
          onClick={() => onViewCard?.(topCard)}
        />

        {/* Price tag — always visible, lit amber when buyable right now */}
        {isAction && (
          <div className={clsx(
            'absolute -top-1.5 -left-1.5 z-10 px-1.5 py-0.5 rounded text-[10px] font-bold border shadow-md',
            canBuy
              ? 'bg-amber-400 text-slate-950 border-amber-200'
              : canShopHere
                ? 'bg-slate-900/95 text-red-400 border-red-900/70'
                : 'bg-slate-900/95 text-slate-400 border-slate-600/60',
          )}>
            ${buyCost}
          </div>
        )}

        {/* Stack count - positioned relative to card */}
        <div className="absolute -bottom-1 -right-1 bg-slate-900 text-amber-400 text-xs font-bold px-1.5 py-0.5 rounded border border-amber-600/50">
          {cards.length}
        </div>
      </div>

      {/* Buy buttons - absolutely positioned below card, overlapping next row */}
      {isHovered && isAtStation && (
        <div className={clsx(
          'absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 z-30',
          compact ? 'top-[116px]' : 'top-[144px]',
        )}>
          {/* Buy only */}
          <button
            className={clsx(
              'px-2 py-1 rounded text-xs font-bold whitespace-nowrap transition-all shadow-lg',
              canBuy
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-900'
                : 'bg-slate-700 text-slate-500 cursor-not-allowed',
            )}
            onClick={(e) => {
              e.stopPropagation();
              if (canBuy) onBuyCard?.();
            }}
            disabled={!canBuy}
            title={canBuy
              ? `Buy the top card for $${buyCost}`
              : `Costs $${buyCost} — you have $${currentPlayer.credits}`}
          >
            Buy ${buyCost}
          </button>

          {/* Buy + Install */}
          {isInstallable && (
            <div className="relative">
              <button
                className={clsx(
                  'px-2 py-1 rounded text-xs font-bold whitespace-nowrap transition-all shadow-lg',
                  canBuyAndInstall
                    ? 'bg-green-600 hover:bg-green-500 text-white'
                    : 'bg-slate-700 text-slate-500 cursor-not-allowed',
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  if (canBuyAndInstall) setShowInstallMenu(!showInstallMenu);
                }}
                disabled={!canBuyAndInstall}
                title={canBuyAndInstall
                  ? 'Choose a system to install this card to'
                  : `Buy + install costs $${totalCost} — you have $${currentPlayer.credits}`}
              >
                +Install ${totalCost} ▾
              </button>

              {/* System picker */}
              {showInstallMenu && canBuyAndInstall && (
                <InstallPicker
                  player={currentPlayer}
                  compact
                  className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 z-30"
                  onPick={(sys) => {
                    onBuyAndInstall?.(sys);
                    setShowInstallMenu(false);
                  }}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Market Row Component
// ─────────────────────────────────────────────────────────────────────────────

interface MarketRowProps {
  station: 1 | 3 | 5;
  stackInfos: MarketStackInfo[];
  currentPlayer: Player;
  canReveal?: boolean; // Whether new stacks can be revealed at this station
  onBuyCard?: (stackIndex: number) => void;
  onBuyAndInstall?: (stackIndex: number, targetSystem: SystemType) => void;
  onViewCard?: (card: CardInstance) => void;
  onRevealStack?: (stackIndex: number) => void;
  compact?: boolean;
}

function MarketRow({
  station,
  stackInfos,
  currentPlayer,
  canReveal = true,
  onBuyCard,
  onBuyAndInstall,
  onViewCard,
  onRevealStack,
  compact,
}: MarketRowProps) {
  const isAtStation = currentPlayer.location === station;
  const tierLabel = station === 1 ? 'Tier 1' : station === 3 ? 'Tier 2' : 'Tier 3';

  // Filter out empty stacks
  const nonEmptyStacks = stackInfos
    .map((info, idx) => ({ info, idx }))
    .filter(s => s.info.cards.length > 0);

  if (nonEmptyStacks.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 opacity-50">
        <img src={STATION_ICONS[station]} alt={`Station ${station}`} className={clsx(compact ? 'w-5 h-5' : 'w-6 h-6', 'opacity-50')} />
        <span className="text-slate-500 text-xs">{tierLabel} - Empty</span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2">
      {/* Station indicator */}
      <div className={clsx(
        'flex flex-col items-center',
        isAtStation ? 'opacity-100' : 'opacity-40',
      )}>
        <img
          src={STATION_ICONS[station]}
          alt={`Station ${station}`}
          className={compact ? 'w-6 h-6' : 'w-8 h-8'}
        />
        <span className={clsx(
          'text-[9px] font-bold',
          isAtStation ? 'text-amber-400' : 'text-slate-500',
        )}>
          {tierLabel}
        </span>
      </div>

      {/* Card stacks */}
      <div className={clsx('flex', compact ? 'gap-1' : 'gap-1.5')}>
        {nonEmptyStacks.map(({ info, idx }) => (
          <MarketStackComponent
            key={idx}
            stackInfo={info}
            station={station}
            stackIndex={idx}
            currentPlayer={currentPlayer}
            canReveal={canReveal}
            onBuyCard={() => onBuyCard?.(idx)}
            onBuyAndInstall={(sys) => onBuyAndInstall?.(idx, sys)}
            onViewCard={onViewCard}
            onReveal={() => onRevealStack?.(idx)}
            compact={compact}
          />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Pyramid Market Component
// ─────────────────────────────────────────────────────────────────────────────

export function PyramidMarket({
  marketStacks,
  currentPlayer,
  onBuyCard,
  onBuyAndInstall,
  onViewCard,
  onRevealStack,
  compact,
  fameMarket,
  fameMarketEnabled,
  onBuyFameCard,
}: PyramidMarketProps) {
  // State for stack browser modal
  const [browsingStack, setBrowsingStack] = useState<{
    station: 1 | 3 | 5;
    stackIndex: number;
  } | null>(null);

  // Determine which stack (if any) the current player revealed THIS TURN at each tier
  // Only that stack can be fully browsed; other revealed stacks show top card only
  const revealedThisTurn = currentPlayer.revealedStacksThisTurn;

  // Check if a T2/T3 stack can be fully browsed (was just revealed this turn and player is present)
  const canBrowseStack = (station: 1 | 3 | 5, stackIndex: number): boolean => {
    if (station === 1) return false; // T1 never uses browser modal
    if (currentPlayer.location !== station) return false; // Must be at station
    return revealedThisTurn[station] === stackIndex; // Only the stack revealed this turn
  };

  // Handle opening the stack browser when a revealed T2/T3 stack is clicked
  const handleStackClick = (station: 1 | 3 | 5, stackIndex: number) => {
    const stackInfo = marketStacks[station][stackIndex];
    if (!stackInfo?.revealed || stackInfo.cards.length === 0) return;

    if (canBrowseStack(station, stackIndex)) {
      // This is the stack we revealed this turn — open full browser
      setBrowsingStack({ station, stackIndex });
    } else {
      // Just view the top card (T1, or stacks revealed on previous turns/by other players)
      onViewCard?.(stackInfo.cards[stackInfo.cards.length - 1]);
    }
  };

  // Check if the player can reveal a new stack at this station (haven't revealed one yet this turn)
  const canRevealAtStation = (station: 1 | 3 | 5): boolean => {
    if (station === 1) return true; // T1 always reveals (no limit)
    if (currentPlayer.location !== station) return false;
    return revealedThisTurn[station] === false; // Haven't revealed any stack this turn
  };

  // Handle reveal + browse for face-down stacks
  const handleRevealAndBrowse = (station: 1 | 3 | 5, stackIndex: number) => {
    if (!canRevealAtStation(station)) return; // Already revealed a stack this turn
    onRevealStack?.(station, stackIndex);
    // Only open browser for T2/T3 (T1 is always just top card)
    if (station !== 1) {
      setBrowsingStack({ station, stackIndex });
    }
  };

  const browsingStackInfo = browsingStack
    ? marketStacks[browsingStack.station][browsingStack.stackIndex]
    : null;

  return (
    <div className={clsx('flex flex-col items-center py-2', compact ? 'gap-1' : 'gap-1.5')}>
      {/* Tier 3 - Top of pyramid (3 stacks) */}
      <MarketRow
        station={5}
        stackInfos={marketStacks[5]}
        currentPlayer={currentPlayer}
        canReveal={canRevealAtStation(5)}
        onBuyCard={(idx) => onBuyCard?.(5, idx)}
        onBuyAndInstall={(idx, sys) => onBuyAndInstall?.(5, idx, sys)}
        onViewCard={(card) => {
          const idx = marketStacks[5].findIndex(s => s.cards.includes(card));
          if (idx >= 0) handleStackClick(5, idx);
          else onViewCard?.(card);
        }}
        onRevealStack={(idx) => handleRevealAndBrowse(5, idx)}
        compact={compact}
      />

      {/* Tier 2 - Middle (4 stacks) */}
      <MarketRow
        station={3}
        stackInfos={marketStacks[3]}
        currentPlayer={currentPlayer}
        canReveal={canRevealAtStation(3)}
        onBuyCard={(idx) => onBuyCard?.(3, idx)}
        onBuyAndInstall={(idx, sys) => onBuyAndInstall?.(3, idx, sys)}
        onViewCard={(card) => {
          const idx = marketStacks[3].findIndex(s => s.cards.includes(card));
          if (idx >= 0) handleStackClick(3, idx);
          else onViewCard?.(card);
        }}
        onRevealStack={(idx) => handleRevealAndBrowse(3, idx)}
        compact={compact}
      />

      {/* Tier 1 - Bottom of pyramid (5 stacks) */}
      <MarketRow
        station={1}
        stackInfos={marketStacks[1]}
        currentPlayer={currentPlayer}
        canReveal={canRevealAtStation(1)}
        onBuyCard={(idx) => onBuyCard?.(1, idx)}
        onBuyAndInstall={(idx, sys) => onBuyAndInstall?.(1, idx, sys)}
        onViewCard={onViewCard}
        onRevealStack={(idx) => onRevealStack?.(1, idx)}
        compact={compact}
      />

      {/* v4 Fame cards (variant) — hidden entirely when the toggle is off */}
      {fameMarketEnabled && fameMarket && (
        <FameCardPanel
          fameMarket={fameMarket}
          currentPlayer={currentPlayer}
          onBuyFameCard={onBuyFameCard}
          compact={compact}
        />
      )}

      {/* Stack Browser Modal */}
      {browsingStack && browsingStackInfo && (
        <StackBrowserModal
          stackInfo={browsingStackInfo}
          station={browsingStack.station}
          stackIndex={browsingStack.stackIndex}
          currentPlayer={currentPlayer}
          onBuyCard={(cardIdx) => onBuyCard?.(browsingStack.station, browsingStack.stackIndex, cardIdx)}
          onBuyAndInstall={(sys, cardIdx) => onBuyAndInstall?.(browsingStack.station, browsingStack.stackIndex, sys, cardIdx)}
          onClose={() => setBrowsingStack(null)}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Market Dock — the market as a visible piece of the table (desktop board).
// Wraps PyramidMarket in a stall frame with a docked/undocked status line.
// ─────────────────────────────────────────────────────────────────────────────

export function MarketDock(props: PyramidMarketProps & { onZoom?: () => void }) {
  const { onZoom, ...marketProps } = props;
  const { currentPlayer, marketStacks } = marketProps;
  const loc = currentPlayer.location;
  const docked = loc === 1 || loc === 3 || loc === 5;

  // Nudge toward the once-per-turn stack browse — the market's core verb, and
  // the one both fresh-eyes playtests never discovered on their own.
  const browseAvailable =
    docked &&
    loc !== 1 &&
    currentPlayer.revealedStacksThisTurn[loc as 3 | 5] === false &&
    marketStacks[loc as 3 | 5].some((s) => !s.revealed && s.cards.length > 0);

  return (
    <div className={clsx(
      'relative rounded-xl border px-4 pt-2 pb-2 transition-colors duration-300',
      docked
        ? 'border-amber-500/50 bg-slate-950/60 shadow-lg shadow-amber-500/10'
        : 'border-slate-700/50 bg-slate-950/40',
    )}>
      <div className="flex items-center justify-between gap-6 px-1">
        <span className={clsx(
          'font-display font-bold tracking-widest text-sm',
          docked ? 'text-amber-400' : 'text-slate-500',
        )}>
          STATION MARKET
        </span>
        <div className="flex items-center gap-2">
          {docked ? (
            <span className="font-display text-[11px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/40 rounded px-2 py-0.5 whitespace-nowrap">
              DOCKED AT STATION {loc} · {currentPlayer.credits} CREDITS
            </span>
          ) : (
            <span className="text-[11px] text-slate-500 whitespace-nowrap">
              Buy cards at stations 1 · 3 · 5
            </span>
          )}
          {onZoom && (
            <button
              className="px-2 py-0.5 rounded border border-slate-600 bg-slate-800/80 hover:bg-slate-700 hover:border-amber-500/50 text-slate-300 text-[11px] font-semibold transition-colors whitespace-nowrap"
              onClick={onZoom}
              title="Open the market full-screen"
            >
              🔍 Zoom
            </button>
          )}
        </div>
      </div>

      {browseAvailable && (
        <div className="text-center text-[11px] text-amber-300/90 pt-1">
          ✦ You may browse one face-down stack here this turn — click a pulsing stack
        </div>
      )}

      <PyramidMarket {...marketProps} />

      {/* Reserved space so hover buy buttons on the bottom row stay inside
          the auto-fit bounds instead of clipping at the section edge. */}
      <div className="h-10" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Market Zoom Modal — the market full-screen, auto-scaled UP to fill the
// window so cards are actually readable. Same interactions as the dock.
// ─────────────────────────────────────────────────────────────────────────────

export function MarketZoomModal(props: PyramidMarketProps & { isOpen: boolean; onClose: () => void }) {
  const { isOpen, onClose, ...marketProps } = props;
  const { currentPlayer } = marketProps;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // z-30: above the board, below ViewerModal (z-40) and the stack browser
  // (z-50) so card zoom / browse opened from here draw on top.
  return createPortal(
    <div className="fixed inset-0 z-30 bg-black/85 flex flex-col" onClick={onClose}>
      {/* Header */}
      <div
        className="flex-none flex items-center justify-between px-6 py-3 border-b border-amber-600/30 bg-slate-950/80"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="font-display font-bold tracking-widest text-amber-400 text-xl">
          STATION MARKET
        </span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-400">
            Credits: <span className="text-amber-400 font-bold">{currentPlayer.credits}</span>
            {currentPlayer.buyDiscount > 0 && (
              <span className="text-green-400 ml-2">-{currentPlayer.buyDiscount} discount</span>
            )}
          </span>
          <button
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            onClick={onClose}
            title="Close (Esc)"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Market, scaled up to fill the remaining space */}
      <div className="flex-1 min-h-0">
        <AutoFitSection maxScale={2.5}>
          <div className="pb-16 px-8" onClick={(e) => e.stopPropagation()}>
            <PyramidMarket {...marketProps} />
          </div>
        </AutoFitSection>
      </div>
    </div>,
    document.body,
  );
}

export default PyramidMarket;
