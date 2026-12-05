// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Player Stats Bar Component
// Compact horizontal bar showing captain + systems + resources
// ═══════════════════════════════════════════════════════════════════════════════

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';
import type { Player, SystemType, CardInstance, MissionInstance, ActionCard, InstallActivatedAbility } from '@shared/types';
import { SYSTEMS, SYSTEM_CONFIG, MAX_POWER } from '@shared/data/constants';
import { Card, MissionCard } from './Card';
import { ReallocateModal } from './ReallocateModal';
import { useGameStore } from '@/hooks';

// ─────────────────────────────────────────────────────────────────────────────
// Helper: does the player have an upgrade (tuning chip install / gear / trophy)
// doubling this system ability? Mirrors the engine's hasAbilityUpgrade check.
// ─────────────────────────────────────────────────────────────────────────────

function playerHasAbilityUpgrade(player: Player, system: SystemType, abilityIndex: number): boolean {
  for (const sys of SYSTEMS) {
    const install = player.installations[sys];
    if (install && install.type === 'action') {
      const up = install.installData?.abilityUpgrade;
      if (up && up.system === system && up.abilityIndex === abilityIndex) return true;
    }
    const gearUp = player.gearInstallations[sys]?.rewardData?.abilityUpgrade;
    if (gearUp && gearUp.system === system && gearUp.abilityIndex === abilityIndex) return true;
  }
  return player.trophies.some(t => {
    const up = t.rewardData?.abilityUpgrade;
    return !!up && up.system === system && up.abilityIndex === abilityIndex;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface PlayerStatsBarProps {
  player: Player;
  isCurrentPlayer: boolean;
  onActivateSystem?: (system: SystemType, abilityIndex: number) => void;
  layout?: 'horizontal' | 'vertical';
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper: Get captain image path
// ─────────────────────────────────────────────────────────────────────────────

function getCaptainImagePath(captainId: string): string {
  const filename = captainId.charAt(0).toUpperCase() + captainId.slice(1);
  return `/cards/captain/${filename}.webp`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Power Pips Component
// ─────────────────────────────────────────────────────────────────────────────

interface PowerPipsProps {
  system: SystemType;
  current: number;
  max?: number;
}

function PowerPips({ system, current, max = MAX_POWER }: PowerPipsProps) {
  const config = SYSTEM_CONFIG[system];
  const prevRef = useRef(current);
  const [animatingPips, setAnimatingPips] = useState<Set<number>>(new Set());

  useEffect(() => {
    const prev = prevRef.current;
    if (prev !== current) {
      const newAnimating = new Set<number>();
      if (current > prev) {
        // Filling pips
        for (let i = prev; i < current; i++) newAnimating.add(i);
      } else {
        // Draining pips
        for (let i = current; i < prev; i++) newAnimating.add(i);
      }
      setAnimatingPips(newAnimating);
      prevRef.current = current;

      // Clear animation state after animation completes
      const timer = setTimeout(() => setAnimatingPips(new Set()), 450);
      return () => clearTimeout(timer);
    }
  }, [current]);

  return (
    <div className="flex gap-1">
      {Array.from({ length: max }, (_, i) => {
        const isFilled = i < current;
        const isAnimating = animatingPips.has(i);
        const isFilling = isAnimating && isFilled;
        const isDraining = isAnimating && !isFilled;

        return (
          <motion.div
            key={i}
            className={clsx(
              'w-4 h-4 rounded-full border-2',
              isFilled ? 'power-pip-overlay filled' : 'power-pip-overlay',
              isFilling && 'pip-filling',
              isDraining && 'pip-draining',
            )}
            style={{ color: config.color, borderColor: config.color }}
            animate={isFilling ? { scale: [1, 1.4, 1] } : isDraining ? { scale: [1, 1.3, 1] } : { scale: 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// System Panel Component (Compact)
// ─────────────────────────────────────────────────────────────────────────────

interface SystemPanelProps {
  system: SystemType;
  player: Player;
  isCurrentPlayer: boolean;
  onActivate?: (abilityIndex: number) => void;
}

function SystemPanel({ system, player, isCurrentPlayer, onActivate }: SystemPanelProps) {
  const config = SYSTEM_CONFIG[system];
  const engine = useGameStore((s) => s.engine);
  const currentPower = player.currentPower[system];
  const usedAbilities = player.usedSystemAbilities?.[system] ?? [];

  return (
    <div
      className={clsx(
        'flex flex-col items-center gap-1 px-3 py-2 rounded-lg',
        'bg-slate-900/80 border',
      )}
      style={{ borderColor: `${config.color}50` }}
    >
      {/* System name */}
      <span
        className="text-xs font-bold uppercase tracking-wide"
        style={{ color: config.color }}
      >
        {config.name}
      </span>

      {/* Power pips */}
      <PowerPips system={system} current={currentPower} />

      {/* Ability buttons */}
      <div className="flex gap-1 mt-1">
        {config.abilities.map((ability, idx) => {
          const isUsed = usedAbilities[idx] ?? false;
          const cost = engine ? engine.getAbilityCost(player, system, idx) : ability.cost;
          const description = ability.upgradedDescription && playerHasAbilityUpgrade(player, system, idx)
            ? ability.upgradedDescription
            : ability.description;
          const canActivate = isCurrentPlayer && currentPower >= cost && !isUsed;

          return (
            <button
              key={idx}
              className={clsx(
                'px-2 py-0.5 rounded text-xs font-bold transition-all',
                canActivate
                  ? 'bg-slate-700 hover:bg-slate-600 text-white'
                  : 'bg-slate-800/50 text-slate-500 cursor-not-allowed',
                isUsed && 'line-through opacity-50',
              )}
              onClick={() => canActivate && onActivate?.(idx)}
              disabled={!canActivate}
              title={description}
              style={canActivate ? { color: config.color } : undefined}
            >
              {cost}⚡
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Expanded System Panel Component (Shows abilities explicitly)
// ─────────────────────────────────────────────────────────────────────────────

interface ExpandedSystemPanelProps {
  system: SystemType;
  player: Player;
  isCurrentPlayer: boolean;
  onActivate?: (abilityIndex: number) => void;
  allPlayers?: Player[];
}

// Hover preview component for installed cards - portaled to body to escape sidebar transform
function InstallationPreview({
  card,
  hoverPos,
}: {
  card: CardInstance;
  hoverPos: { x: number; y: number };
}) {
  return createPortal(
    <div
      className="fixed pointer-events-none"
      style={{
        left: hoverPos.x,
        top: hoverPos.y,
        transform: 'translate(-100%, -50%)',
        zIndex: 9999,
      }}
    >
      <Card card={card} size="normal" />
    </div>,
    document.body
  );
}

// Hover preview for gear (mission) cards - portaled to body to escape sidebar transform
function GearPreview({
  mission,
  hoverPos,
}: {
  mission: MissionInstance;
  hoverPos: { x: number; y: number };
}) {
  return createPortal(
    <div
      className="fixed pointer-events-none"
      style={{
        left: hoverPos.x,
        top: hoverPos.y,
        transform: 'translate(-100%, -50%)',
        zIndex: 9999,
      }}
    >
      <MissionCard mission={mission} size="normal" />
    </div>,
    document.body
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Activated Install Ability Row (v4)
// "Use" button for installed cards / gear carrying installData.activated /
// rewardData.activated. Opens a kind-specific picker and dispatches
// USE_INSTALL_ABILITY.
// ─────────────────────────────────────────────────────────────────────────────

interface ActivatedAbilityRowProps {
  system: SystemType;
  source: 'installation' | 'gear';
  instanceId: string;
  sourceTitle: string;
  ability: InstallActivatedAbility;
  player: Player;
  isCurrentPlayer: boolean;
  allPlayers?: Player[];
}

function ActivatedAbilityRow({
  system,
  source,
  instanceId,
  sourceTitle,
  ability,
  player,
  isCurrentPlayer,
  allPlayers,
}: ActivatedAbilityRowProps) {
  const dispatch = useGameStore((s) => s.dispatch);
  const [picker, setPicker] = useState<'reallocate' | 'target' | 'convert' | 'discard' | null>(null);
  const [convertAmount, setConvertAmount] = useState(1);

  const uses = player.usedInstallAbilities?.[instanceId] ?? 0;
  const hasUsesLeft = ability.usesPerTurn === undefined || uses < ability.usesPerTurn;

  // Kind-specific preconditions so the button isn't enabled when it can't resolve
  let kindOk = true;
  if (ability.kind === 'reallocate') {
    kindOk = SYSTEMS.some(sys => player.currentPower[sys] > 0);
  } else if (ability.kind === 'moveToPlayerLocation') {
    kindOk = !!allPlayers?.some(p => p.id !== player.id && p.location !== player.location);
  } else if (ability.kind === 'weaponsToCredits') {
    kindOk = player.currentPower.weapons >= 1;
  } else if (ability.kind === 'discardForPower') {
    kindOk = player.hand.length > 0;
  }

  const enabled = isCurrentPlayer && hasUsesLeft && kindOk;

  const openPicker = () => {
    if (!enabled) return;
    switch (ability.kind) {
      case 'reallocate':
        setPicker('reallocate');
        break;
      case 'moveToPlayerLocation':
        setPicker('target');
        break;
      case 'weaponsToCredits':
        setConvertAmount(Math.max(1, Math.min(ability.amount ?? 1, player.currentPower.weapons)));
        setPicker('convert');
        break;
      case 'discardForPower':
        setPicker('discard');
        break;
    }
  };

  const fireAbility = (payload: {
    reallocations?: Array<{ from: SystemType; to: SystemType; amount: number }>;
    targetPlayerId?: number;
    convertAmount?: number;
    discardCardInstanceId?: string;
  }) => {
    setPicker(null);
    dispatch({ type: 'USE_INSTALL_ABILITY', system, source, ...payload });
  };

  const validTargets = (allPlayers ?? []).filter(p => p.id !== player.id && p.location !== player.location);
  const maxConvert = Math.max(1, Math.min(ability.amount ?? 1, player.currentPower.weapons));

  return (
    <div className="flex items-center gap-2 text-[10px]">
      <button
        className={clsx(
          'flex-none px-1.5 py-0.5 rounded font-bold transition-all',
          enabled
            ? 'bg-amber-500 hover:bg-amber-400 text-slate-900'
            : 'bg-slate-800 text-slate-600 cursor-not-allowed',
        )}
        onClick={openPicker}
        disabled={!enabled}
        title={ability.description}
      >
        Use
      </button>
      <span className="text-slate-400 flex-1 truncate" title={ability.description}>
        {ability.description}
      </span>
      {ability.usesPerTurn !== undefined && (
        <span className={clsx('flex-none', hasUsesLeft ? 'text-slate-500' : 'text-slate-600 line-through')}>
          {uses}/{ability.usesPerTurn}
        </span>
      )}

      {/* Reallocate picker */}
      {picker === 'reallocate' && (
        <ReallocateModal
          title={sourceTitle}
          subtitle={`Move up to ${ability.amount ?? 1}⚡ between your systems`}
          maxAmount={ability.amount ?? 1}
          player={player}
          skipLabel="Cancel"
          onConfirm={(reallocations) => fireAbility({ reallocations })}
          onSkip={() => setPicker(null)}
        />
      )}

      {/* Target picker (Pursuit Drive: jump to an opponent's location) */}
      {picker === 'target' && createPortal(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="game-panel p-4 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-3">
              <div className="text-amber-400 font-bold text-sm">{sourceTitle}</div>
              <div className="text-slate-400 text-xs mt-0.5">Jump to a player at a different location</div>
            </div>
            <div className="space-y-2 mb-3">
              {validTargets.map(p => (
                <button
                  key={p.id}
                  className="w-full p-2 rounded-lg font-semibold text-sm text-white bg-slate-700 hover:bg-engines/30 transition-all border border-slate-600 hover:border-engines flex items-center justify-between"
                  onClick={() => fireAbility({ targetPlayerId: p.id })}
                >
                  <span>{p.name}</span>
                  <span className="text-slate-400 text-xs">📍 Location {p.location}</span>
                </button>
              ))}
            </div>
            <button
              className="w-full py-2 rounded-lg font-semibold text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 transition-all"
              onClick={() => setPicker(null)}
            >
              Cancel
            </button>
          </div>
        </div>,
        document.body,
      )}

      {/* Convert picker (Intimidation install: Weapons ⚡ → credits) */}
      {picker === 'convert' && createPortal(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="game-panel p-4 max-w-xs w-full" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-3">
              <div className="text-amber-400 font-bold text-sm">{sourceTitle}</div>
              <div className="text-slate-400 text-xs mt-0.5">Convert Weapons ⚡ into Credits</div>
            </div>
            <div className="flex items-center justify-center gap-2 mb-3">
              <button
                className={clsx(
                  'w-7 h-7 rounded flex items-center justify-center font-bold text-sm transition-all',
                  convertAmount > 1
                    ? 'bg-slate-600 hover:bg-slate-500 text-white'
                    : 'bg-slate-800 text-slate-600 cursor-not-allowed',
                )}
                onClick={() => setConvertAmount(Math.max(1, convertAmount - 1))}
                disabled={convertAmount <= 1}
              >
                −
              </button>
              <span className="w-20 text-center text-lg font-bold text-amber-400">
                {convertAmount}⚡ → ${convertAmount}
              </span>
              <button
                className={clsx(
                  'w-7 h-7 rounded flex items-center justify-center font-bold text-sm transition-all',
                  convertAmount < maxConvert
                    ? 'bg-slate-600 hover:bg-slate-500 text-white'
                    : 'bg-slate-800 text-slate-600 cursor-not-allowed',
                )}
                onClick={() => setConvertAmount(Math.min(maxConvert, convertAmount + 1))}
                disabled={convertAmount >= maxConvert}
              >
                +
              </button>
            </div>
            <div className="flex gap-2">
              <button
                className="flex-1 py-2 rounded-lg font-semibold text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 transition-all"
                onClick={() => setPicker(null)}
              >
                Cancel
              </button>
              <button
                className="flex-1 py-2 rounded-lg font-bold text-sm bg-amber-500 hover:bg-amber-400 text-slate-900 transition-all"
                onClick={() => fireAbility({ convertAmount })}
              >
                Convert
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* Discard picker (Scrap Furnace: discard a card for ⚡) */}
      {picker === 'discard' && createPortal(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="game-panel p-4 max-w-2xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-3">
              <div className="text-amber-400 font-bold text-sm">{sourceTitle}</div>
              <div className="text-slate-400 text-xs mt-0.5">Discard a card from hand</div>
            </div>
            <div className="flex gap-2 flex-wrap justify-center mb-3">
              {player.hand.map(card => (
                <div key={card.instanceId} className="relative group">
                  <Card card={card} size="small" />
                  <button
                    className="absolute inset-0 bg-amber-500/0 group-hover:bg-amber-500/30 transition-colors rounded flex items-center justify-center opacity-0 group-hover:opacity-100"
                    onClick={() => fireAbility({ discardCardInstanceId: card.instanceId })}
                  >
                    <span className="bg-amber-500 text-slate-900 px-2 py-1 rounded text-xs font-bold">Discard</span>
                  </button>
                </div>
              ))}
            </div>
            <button
              className="w-full py-2 rounded-lg font-semibold text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 transition-all"
              onClick={() => setPicker(null)}
            >
              Cancel
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

export function ExpandedSystemPanel({ system, player, isCurrentPlayer, onActivate, allPlayers }: ExpandedSystemPanelProps) {
  const config = SYSTEM_CONFIG[system];
  const engine = useGameStore((s) => s.engine);
  const currentPower = player.currentPower[system];
  const usedAbilities = player.usedSystemAbilities?.[system] ?? [];

  // Get installed card and gear for this system
  const installedCard = player.installations[system];
  const installedGear = player.gearInstallations[system];

  // v4: activated abilities carried by the installed card / gear
  const installActivated = installedCard && installedCard.type === 'action'
    ? installedCard.installData?.activated
    : undefined;
  const gearActivated = installedGear?.rewardData?.activated;

  // Hover state for previews
  const [hoveringCard, setHoveringCard] = useState(false);
  const [hoveringGear, setHoveringGear] = useState(false);
  const [cardHoverPos, setCardHoverPos] = useState({ x: 0, y: 0 });
  const [gearHoverPos, setGearHoverPos] = useState({ x: 0, y: 0 });

  const handleCardMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCardHoverPos({ x: rect.left - 10, y: rect.top + rect.height / 2 });
    setHoveringCard(true);
  };

  const handleGearMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setGearHoverPos({ x: rect.left - 10, y: rect.top + rect.height / 2 });
    setHoveringGear(true);
  };

  return (
    <div
      className="console-module border overflow-hidden"
      style={{ borderColor: `${config.color}40` }}
    >
      {/* Header: System name + Power pips */}
      <div
        className="flex items-center justify-between px-3 py-2"
        style={{
          backgroundColor: `${config.color}15`,
          boxShadow: `inset 0 -1px 0 ${config.color}50`,
        }}
      >
        <span
          className="text-sm font-display font-bold uppercase tracking-widest"
          style={{ color: config.color, textShadow: `0 0 10px ${config.color}60` }}
        >
          {config.name}
        </span>
        <PowerPips system={system} current={currentPower} />
      </div>

      {/* Installed Card & Gear */}
      {(installedCard || installedGear) && (
        <div className="px-3 py-2 bg-slate-800/50 border-b border-slate-700 space-y-1">
          {installedCard && (
            <div
              className="relative flex items-center gap-2 text-xs cursor-pointer hover:bg-slate-700/50 rounded px-1 -mx-1"
              onMouseEnter={handleCardMouseEnter}
              onMouseLeave={() => setHoveringCard(false)}
            >
              <span className="text-amber-400">⚙️</span>
              <span className="text-slate-300 truncate" title={installedCard.title}>
                {installedCard.title}
              </span>
              <span className="text-slate-500 text-[10px]">
                {(installedCard as ActionCard).installEffect || 'Installed'}
              </span>
              {hoveringCard && <InstallationPreview card={installedCard} hoverPos={cardHoverPos} />}
            </div>
          )}
          {installedCard && installActivated && (
            <ActivatedAbilityRow
              system={system}
              source="installation"
              instanceId={installedCard.instanceId}
              sourceTitle={installedCard.title}
              ability={installActivated}
              player={player}
              isCurrentPlayer={isCurrentPlayer}
              allPlayers={allPlayers}
            />
          )}
          {installedGear && (
            <div
              className="relative flex items-center gap-2 text-xs cursor-pointer hover:bg-slate-700/50 rounded px-1 -mx-1"
              onMouseEnter={handleGearMouseEnter}
              onMouseLeave={() => setHoveringGear(false)}
            >
              <span className="text-purple-400">⚙️</span>
              <span className="text-slate-300 truncate" title={installedGear.title}>
                {installedGear.title}
              </span>
              <span className="text-slate-500 text-[10px]">
                {installedGear.reward}
              </span>
              {hoveringGear && <GearPreview mission={installedGear} hoverPos={gearHoverPos} />}
            </div>
          )}
          {installedGear && gearActivated && (
            <ActivatedAbilityRow
              system={system}
              source="gear"
              instanceId={installedGear.instanceId}
              sourceTitle={installedGear.title}
              ability={gearActivated}
              player={player}
              isCurrentPlayer={isCurrentPlayer}
              allPlayers={allPlayers}
            />
          )}
        </div>
      )}

      {/* Abilities list - each on its own row */}
      <div className="divide-y divide-slate-800">
        {config.abilities.map((ability, idx) => {
          const isUsed = usedAbilities[idx] ?? false;
          // Effective cost from the engine (Weapons Core discount, Scrambled
          // Controls surcharge); falls back to SYSTEM_CONFIG base cost.
          const cost = engine ? engine.getAbilityCost(player, system, idx) : ability.cost;
          // Show the upgraded text when a tuning chip / gear / trophy doubles this ability
          const description = ability.upgradedDescription && playerHasAbilityUpgrade(player, system, idx)
            ? ability.upgradedDescription
            : ability.description;
          // Check if ability requires targets and none are available
          const hasValidTargets = !ability.requiresTarget || !allPlayers || (
            ability.targetType === 'playerAtLocation'
              ? allPlayers.some(p => p.id !== player.id && p.location === player.location)
              : allPlayers.some(p => p.id !== player.id)
          );
          const canActivate = isCurrentPlayer && currentPower >= cost && !isUsed && hasValidTargets;

          return (
            <div
              key={idx}
              className={clsx(
                'flex items-center gap-2 px-3 py-2',
                isUsed && 'opacity-40',
                canActivate && 'cursor-pointer hover:bg-slate-800/60 transition-colors',
              )}
              onClick={() => canActivate && onActivate?.(idx)}
            >
              {/* Ability button */}
              <button
                className={clsx(
                  'flex-none w-10 h-8 rounded font-bold text-sm transition-all',
                  canActivate
                    ? 'hover:scale-105 shadow-md'
                    : 'cursor-not-allowed',
                  isUsed && 'line-through',
                )}
                style={{
                  backgroundColor: canActivate ? config.color : '#374151',
                  color: canActivate ? 'white' : '#6b7280',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (canActivate) onActivate?.(idx);
                }}
                disabled={!canActivate}
              >
                {cost}⚡
              </button>

              {/* Ability description */}
              <span
                className={clsx(
                  'flex-1 text-xs',
                  canActivate ? 'text-slate-200' : 'text-slate-500',
                  isUsed && 'line-through',
                )}
              >
                {description}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Player Stats Bar Component
// ─────────────────────────────────────────────────────────────────────────────

export function PlayerStatsBar({
  player,
  isCurrentPlayer,
  onActivateSystem,
  layout = 'horizontal',
}: PlayerStatsBarProps) {
  const captainImg = getCaptainImagePath(player.captain.id);

  // Vertical layout for sidebar - just the systems grid
  if (layout === 'vertical') {
    return (
      <div className="grid grid-cols-2 gap-2">
        <SystemPanel
          system="weapons"
          player={player}
          isCurrentPlayer={isCurrentPlayer}
          onActivate={(idx) => onActivateSystem?.('weapons', idx)}
        />
        <SystemPanel
          system="computers"
          player={player}
          isCurrentPlayer={isCurrentPlayer}
          onActivate={(idx) => onActivateSystem?.('computers', idx)}
        />
        <SystemPanel
          system="engines"
          player={player}
          isCurrentPlayer={isCurrentPlayer}
          onActivate={(idx) => onActivateSystem?.('engines', idx)}
        />
        <SystemPanel
          system="logistics"
          player={player}
          isCurrentPlayer={isCurrentPlayer}
          onActivate={(idx) => onActivateSystem?.('logistics', idx)}
        />
      </div>
    );
  }

  // Horizontal layout (default)
  return (
    <div className="flex items-center justify-center gap-4 px-4 py-2 bg-slate-950/60 backdrop-blur-sm rounded-xl border border-amber-900/30">
      {/* Captain portrait + info */}
      <div className="flex items-center gap-3">
        <img
          src={captainImg}
          alt={player.captain.name}
          className="w-16 h-12 rounded object-cover border border-amber-600/50"
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
        <div className="text-left">
          <div className="text-amber-400 font-bold">{player.name}</div>
          <div className="text-slate-500 text-xs">{player.captain.name}</div>
        </div>
      </div>

      {/* Divider */}
      <div className="w-px h-12 bg-amber-900/30" />

      {/* Fame & Credits */}
      <div className="flex flex-col items-center gap-0.5">
        <div className="flex items-center gap-1">
          <span className="text-amber-400 text-lg">★</span>
          <span className="text-amber-400 font-bold text-xl">{player.fame}</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-amber-300">💰</span>
          <span className="text-amber-300 font-semibold">{player.credits}</span>
        </div>
      </div>

      {/* Divider */}
      <div className="w-px h-12 bg-amber-900/30" />

      {/* All 4 Systems */}
      <div className="flex gap-2">
        <SystemPanel
          system="weapons"
          player={player}
          isCurrentPlayer={isCurrentPlayer}
          onActivate={(idx) => onActivateSystem?.('weapons', idx)}
        />
        <SystemPanel
          system="computers"
          player={player}
          isCurrentPlayer={isCurrentPlayer}
          onActivate={(idx) => onActivateSystem?.('computers', idx)}
        />
        <SystemPanel
          system="engines"
          player={player}
          isCurrentPlayer={isCurrentPlayer}
          onActivate={(idx) => onActivateSystem?.('engines', idx)}
        />
        <SystemPanel
          system="logistics"
          player={player}
          isCurrentPlayer={isCurrentPlayer}
          onActivate={(idx) => onActivateSystem?.('logistics', idx)}
        />
      </div>

      {/* Divider */}
      <div className="w-px h-12 bg-amber-900/30" />

      {/* Deck stats */}
      <div className="flex gap-3 text-xs text-slate-400">
        <div className="flex flex-col items-center">
          <span className="font-bold text-slate-300">{player.deck.length}</span>
          <span>Deck</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="font-bold text-slate-300">{player.discard.length}</span>
          <span>Discard</span>
        </div>
        <div className="flex flex-col items-center">
          <span className={clsx('font-bold', player.hazardsInDeck > 0 ? 'text-red-400' : 'text-green-400')}>
            {player.hazardsInDeck}
          </span>
          <span>Hazards</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="font-bold text-amber-400">{player.completedMissions.length}</span>
          <span>Missions</span>
        </div>
      </div>

      {/* Free moves indicator */}
      {player.movesRemaining > 0 && (
        <>
          <div className="w-px h-12 bg-amber-900/30" />
          <div className="flex items-center gap-1 px-2 py-1 bg-engines/20 rounded border border-engines/40">
            <span className="text-engines font-bold">{player.movesRemaining}</span>
            <span className="text-engines text-xs">Free Move{player.movesRemaining > 1 ? 's' : ''}</span>
          </div>
        </>
      )}
    </div>
  );
}

export default PlayerStatsBar;
