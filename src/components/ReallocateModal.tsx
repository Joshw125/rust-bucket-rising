// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Reallocate Power Picker (v4)
// Shared by: reallocatePower pending modal, Remote Uplink / System Check
// activated abilities, and the Technologist captain ability.
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import type { Player, PowerReallocation, SystemType } from '@shared/types';
import { SYSTEMS, SYSTEM_CONFIG } from '@shared/data/constants';

export interface ReallocateModalProps {
  title: string;
  subtitle?: string;
  /** Max ⚡ that may be moved. */
  maxAmount: number;
  player: Player;
  skipLabel?: string;
  onConfirm: (reallocations: PowerReallocation[]) => void;
  onSkip: () => void;
}

/**
 * Compact from → to power mover. Resolves with a single-step reallocation
 * array [{ from, to, amount }]. Portaled to body so it works inside the
 * scaled sidebar.
 */
export function ReallocateModal({
  title,
  subtitle,
  maxAmount,
  player,
  skipLabel = 'Skip',
  onConfirm,
  onSkip,
}: ReallocateModalProps) {
  const [from, setFrom] = useState<SystemType | null>(null);
  const [to, setTo] = useState<SystemType | null>(null);
  const [amount, setAmount] = useState(1);

  // Max movable for the chosen pair: budget, source power, room in target
  const maxForPair = from && to && from !== to
    ? Math.min(maxAmount, player.currentPower[from], player.maxPower[to] - player.currentPower[to])
    : 0;
  const clamped = Math.max(1, Math.min(amount, Math.max(1, maxForPair)));
  const canConfirm = !!from && !!to && from !== to && maxForPair >= 1;

  const systemButton = (
    sys: SystemType,
    selected: boolean,
    disabled: boolean,
    onClick: () => void,
    detail: string,
  ) => {
    const config = SYSTEM_CONFIG[sys];
    return (
      <button
        key={sys}
        className={clsx(
          'flex flex-col items-center px-1 py-1.5 rounded text-[10px] font-bold transition-all border',
          selected
            ? 'text-white ring-2 ring-white/50'
            : disabled
              ? 'bg-slate-800 text-slate-600 border-slate-700 cursor-not-allowed'
              : 'bg-slate-700 hover:bg-slate-600 text-white border-slate-600',
        )}
        style={selected ? { backgroundColor: config.color, borderColor: config.color } : undefined}
        onClick={() => !disabled && onClick()}
        disabled={disabled}
      >
        <span>{config.name}</span>
        <span className={clsx('font-normal', selected ? 'text-white/80' : 'text-slate-400')}>{detail}</span>
      </button>
    );
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="game-panel p-4 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
        <div className="text-center mb-3">
          <div className="text-amber-400 font-bold text-sm">{title}</div>
          {subtitle && <div className="text-slate-400 text-xs mt-0.5">{subtitle}</div>}
        </div>

        {/* From */}
        <div className="mb-2">
          <div className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider mb-1">From</div>
          <div className="grid grid-cols-4 gap-1">
            {SYSTEMS.map((sys) =>
              systemButton(
                sys,
                from === sys,
                player.currentPower[sys] <= 0,
                () => setFrom(from === sys ? null : sys),
                `${player.currentPower[sys]}⚡`,
              ),
            )}
          </div>
        </div>

        {/* To */}
        <div className="mb-3">
          <div className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider mb-1">To</div>
          <div className="grid grid-cols-4 gap-1">
            {SYSTEMS.map((sys) =>
              systemButton(
                sys,
                to === sys,
                sys === from || player.currentPower[sys] >= player.maxPower[sys],
                () => setTo(to === sys ? null : sys),
                `${player.currentPower[sys]}/${player.maxPower[sys]}`,
              ),
            )}
          </div>
        </div>

        {/* Amount stepper (only when more than 1 could move) */}
        {maxAmount > 1 && (
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="text-slate-500 text-xs">Amount</span>
            <button
              className={clsx(
                'w-7 h-7 rounded flex items-center justify-center font-bold text-sm transition-all',
                canConfirm && clamped > 1
                  ? 'bg-slate-600 hover:bg-slate-500 text-white'
                  : 'bg-slate-800 text-slate-600 cursor-not-allowed',
              )}
              onClick={() => setAmount(Math.max(1, clamped - 1))}
              disabled={!canConfirm || clamped <= 1}
            >
              −
            </button>
            <span className="w-8 text-center text-lg font-bold text-amber-400">{canConfirm ? clamped : '-'}</span>
            <button
              className={clsx(
                'w-7 h-7 rounded flex items-center justify-center font-bold text-sm transition-all',
                canConfirm && clamped < maxForPair
                  ? 'bg-slate-600 hover:bg-slate-500 text-white'
                  : 'bg-slate-800 text-slate-600 cursor-not-allowed',
              )}
              onClick={() => setAmount(Math.min(maxForPair, clamped + 1))}
              disabled={!canConfirm || clamped >= maxForPair}
            >
              +
            </button>
          </div>
        )}

        <div className="flex gap-2">
          <button
            className="flex-1 py-2 rounded-lg font-semibold text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 transition-all"
            onClick={onSkip}
          >
            {skipLabel}
          </button>
          <button
            className={clsx(
              'flex-1 py-2 rounded-lg font-bold text-sm transition-all',
              canConfirm
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-900'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed',
            )}
            onClick={() => canConfirm && onConfirm([{ from: from!, to: to!, amount: clamped }])}
            disabled={!canConfirm}
          >
            {canConfirm ? `Move ${clamped}⚡` : 'Pick systems'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default ReallocateModal;
