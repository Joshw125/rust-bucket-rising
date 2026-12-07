// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Install System Picker
// ═══════════════════════════════════════════════════════════════════════════════
// Shared popover for every install flow (hand install, market buy+install, stack
// browser). Both fresh-eyes playtests read the old unlabeled "→ Weapons" dropdown
// as a dead button: the first click looked like a silent no-op. This picker is
// unmistakably a menu — it has a title, and each row shows what is currently in
// that slot so overwrites are a visible, informed choice.

import { clsx } from 'clsx';
import type { Player, SystemType, ActionCard } from '@shared/types';
import { SYSTEMS, SYSTEM_CONFIG } from '@shared/data/constants';

export interface InstallPickerProps {
  player: Player;
  onPick: (system: SystemType) => void;
  /** Smaller paddings/text for tight spots (market stacks, vertical hand). */
  compact?: boolean;
  /** Positioning classes from the caller (e.g. absolute bottom-full ...). */
  className?: string;
}

export function InstallPicker({ player, onPick, compact, className }: InstallPickerProps) {
  return (
    <div
      className={clsx(
        'flex flex-col bg-slate-800 rounded-lg border border-amber-500/60 shadow-2xl overflow-hidden',
        className,
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={clsx(
          'bg-slate-900/95 text-amber-300 font-bold border-b border-slate-700 whitespace-nowrap',
          compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs',
        )}
      >
        Install to which system?
      </div>
      {SYSTEMS.map((sys) => {
        const config = SYSTEM_CONFIG[sys];
        const occupant = player.installations[sys];
        const occupantTitle = occupant
          ? (occupant as ActionCard & { instanceId: string }).title
          : null;
        return (
          <button
            key={sys}
            className={clsx(
              'flex items-center justify-between gap-3 text-left hover:bg-slate-700 transition-colors whitespace-nowrap',
              compact ? 'px-3 py-1.5' : 'px-4 py-2',
            )}
            onClick={(e) => {
              e.stopPropagation();
              onPick(sys);
            }}
          >
            <span className={clsx('font-semibold', compact ? 'text-xs' : 'text-sm', config.textClass)}>
              {config.name}
            </span>
            <span className={clsx(compact ? 'text-[10px]' : 'text-[11px]', occupantTitle ? 'text-orange-400' : 'text-slate-500')}>
              {occupantTitle ? `replaces ${occupantTitle}` : 'empty slot'}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default InstallPicker;
