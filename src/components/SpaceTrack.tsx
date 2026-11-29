// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Space Track Component (Straight Line Design)
// ═══════════════════════════════════════════════════════════════════════════════

import { Fragment } from 'react';
import { clsx } from 'clsx';
import type { GameState, Player, TrackMission } from '@shared/types';
import { MissionCard } from './Card';
import { STATION_LOCATIONS, STATION_ICONS, ZONE_MAP } from '@shared/data/constants';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface SpaceTrackProps {
  state: GameState;
  currentPlayerId: number;
  /** The player whose eyes we render through (Survey Probes peeks). Defaults to currentPlayerId. */
  viewer?: Player | null;
  onMove?: (direction: -1 | 1) => void;
  onSelectLocation?: (location: number) => void;
  onViewMission?: (mission: TrackMission) => void;
  compact?: boolean; // Mobile-friendly smaller rendering
}

/** v4 Survey Probes: the viewer may look at face-down missions at adjacent locations. */
function getPeekedLocations(viewer: Player | null | undefined): Set<number> {
  const peeked = new Set<number>();
  if (!viewer) return peeked;
  const hasProbes = (['weapons', 'computers', 'engines', 'logistics'] as const).some(sys => {
    const install = viewer.installations[sys];
    return install && install.type === 'action' && (install as { installData?: { peekAdjacentMissions?: boolean } }).installData?.peekAdjacentMissions;
  });
  if (!hasProbes) return peeked;
  if (viewer.location - 1 >= 1) peeked.add(viewer.location - 1);
  if (viewer.location + 1 <= 6) peeked.add(viewer.location + 1);
  return peeked;
}

// ─────────────────────────────────────────────────────────────────────────────
// Player Colors
// ─────────────────────────────────────────────────────────────────────────────

export const PLAYER_COLORS = [
  { bg: 'bg-purple-500', ring: 'ring-purple-400', text: 'text-purple-400', hex: '#a855f7' },
  { bg: 'bg-orange-500', ring: 'ring-orange-400', text: 'text-orange-400', hex: '#fb923c' },
  { bg: 'bg-cyan-400', ring: 'ring-cyan-300', text: 'text-cyan-300', hex: '#67e8f9' },
  { bg: 'bg-pink-400', ring: 'ring-pink-300', text: 'text-pink-300', hex: '#f9a8d4' },
];

// ─────────────────────────────────────────────────────────────────────────────
// Zone colors
// ─────────────────────────────────────────────────────────────────────────────

const ZONE_STYLES = {
  near: {
    trackBg: 'bg-near/20',
    border: 'border-near/60',
    text: 'text-near',
    labelBg: 'bg-near/15',
    label: 'NEAR SPACE'
  },
  mid: {
    trackBg: 'bg-mid/20',
    border: 'border-mid/60',
    text: 'text-mid',
    labelBg: 'bg-mid/15',
    label: 'MID SPACE'
  },
  deep: {
    trackBg: 'bg-deep/20',
    border: 'border-deep/60',
    text: 'text-deep',
    labelBg: 'bg-deep/15',
    label: 'DEEP SPACE'
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Track Location Column (station icon + number node + mission card in one column)
// ─────────────────────────────────────────────────────────────────────────────

interface TrackLocationProps {
  location: number;
  mission: TrackMission | null;
  playersHere: Player[];
  allPlayers: Player[];
  currentPlayerId: number;
  isStation: boolean;
  hasCurrentPlayer: boolean;
  /** Face-down mission is visible to the viewer via Survey Probes. */
  peeked?: boolean;
  onViewMission?: (mission: TrackMission) => void;
  compact?: boolean;
}

function TrackLocation({
  location,
  mission,
  playersHere,
  allPlayers,
  currentPlayerId,
  isStation,
  hasCurrentPlayer,
  peeked,
  onViewMission,
  compact,
}: TrackLocationProps) {
  const zone = ZONE_MAP[location];
  const zoneStyle = ZONE_STYLES[zone];

  return (
    <div className="flex flex-col items-center">
      {/* Station icon if applicable */}
      {isStation && (
        <img
          src={STATION_ICONS[location as 1 | 3 | 5]}
          alt={`Station ${location}`}
          className={clsx(compact ? 'w-7 h-7 mb-0.5' : 'w-10 h-10 mb-1', 'drop-shadow-md')}
        />
      )}
      {!isStation && <div className={compact ? 'w-7 h-7 mb-0.5' : 'w-10 h-10 mb-1'} />}

      {/* Location node on the track */}
      <div
        className={clsx(
          'relative rounded-lg border-2 flex items-center justify-center',
          compact ? 'w-10 h-10' : 'w-16 h-16',
          zoneStyle.trackBg,
          zoneStyle.border,
          hasCurrentPlayer && 'ring-2 ring-amber-400 ring-offset-2 ring-offset-transparent shadow-lg shadow-amber-500/30',
        )}
      >
        {/* Location number */}
        <span className={clsx(
          'font-bold',
          compact ? 'text-base' : 'text-2xl',
          hasCurrentPlayer ? 'text-white' : 'text-white/70',
        )}>
          {location}
        </span>

        {/* Player tokens - positioned around the node */}
        {playersHere.map((player, idx) => {
          const playerIndex = allPlayers.findIndex(p => p.id === player.id);
          const color = PLAYER_COLORS[playerIndex % PLAYER_COLORS.length];
          const isCurrentPlayer = player.id === currentPlayerId;

          // Position tokens in corners
          const positions = [
            'top-0 right-0 translate-x-1/3 -translate-y-1/3',
            'bottom-0 right-0 translate-x-1/3 translate-y-1/3',
            'top-0 left-0 -translate-x-1/3 -translate-y-1/3',
            'bottom-0 left-0 -translate-x-1/3 translate-y-1/3',
          ];

          return (
            <div
              key={player.id}
              className={clsx(
                'absolute rounded-full border-2 border-white',
                compact ? 'w-3.5 h-3.5' : 'w-5 h-5',
                color.bg,
                isCurrentPlayer && 'ring-2 ring-amber-400',
                positions[idx % 4],
              )}
              title={`${player.name} (${player.captain.name})`}
            />
          );
        })}
      </div>

      {/* Mission card directly below its number */}
      <div className={compact ? 'mt-1' : 'mt-2'}>
        {mission ? (
          <div
            className="relative cursor-pointer transition-transform hover:scale-105"
            onClick={() => onViewMission?.(mission)}
          >
            <MissionCard
              mission={mission.mission}
              size={compact ? 'small' : 'large'}
              showBack={!mission.revealed && !peeked}
            />
            {/* Survey Probes peek: face-down to the table, visible to you */}
            {!mission.revealed && peeked && (
              <div
                className="absolute top-1 right-1 bg-slate-900/80 border border-computers rounded-full px-1.5 py-0.5 text-[10px] text-computers-light"
                title="Survey Probes: only you can see this face-down mission"
              >
                👁
              </div>
            )}
          </div>
        ) : (
          <div className={clsx(
            'rounded-lg border-2 border-dashed border-slate-700/30 bg-slate-900/20 flex items-center justify-center',
            compact ? 'w-20 h-28' : 'w-40 h-56',
          )}>
            <span className="text-slate-600 text-xs">No Mission</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Zone Label (zero-width flex child — sits in the gap without taking space)
// ─────────────────────────────────────────────────────────────────────────────

function ZoneLabel({ zone, compact }: { zone: 'near' | 'mid' | 'deep'; compact?: boolean }) {
  const style = ZONE_STYLES[zone];
  return (
    <div className="relative w-0 flex-shrink-0 flex items-start justify-center" style={{ marginTop: compact ? 38 : 60 }}>
      <span className={clsx(
        'absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-bold px-1.5 py-0.5 rounded z-10',
        compact ? 'text-[8px]' : 'text-[10px]',
        style.text,
        style.labelBg,
      )}>
        {compact ? zone.toUpperCase() : style.label}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Space Track Component
// ─────────────────────────────────────────────────────────────────────────────

export function SpaceTrack({
  state,
  currentPlayerId,
  viewer,
  onViewMission,
  compact,
}: SpaceTrackProps) {
  const locations = [1, 2, 3, 4, 5, 6] as const;

  // Survey Probes: which face-down missions the viewer may look at
  const peekViewer = viewer ?? state.players.find(p => p.id === currentPlayerId);
  const peekedLocations = getPeekedLocations(peekViewer);

  // Group players by location
  const playersByLocation: Record<number, Player[]> = {};
  for (const loc of locations) {
    playersByLocation[loc] = state.players.filter(p => p.location === loc);
  }

  const currentPlayer = state.players.find(p => p.id === currentPlayerId);

  // Zone labels appear between the two locations of each zone:
  // After location 1 → NEAR SPACE → location 2
  // After location 3 → MID SPACE  → location 4
  // After location 5 → DEEP SPACE → location 6
  const zoneLabelAfter: Record<number, 'near' | 'mid' | 'deep'> = {
    1: 'near',
    3: 'mid',
    5: 'deep',
  };

  return (
    <div className="flex flex-col items-center">
      {/* Track with locations as full columns (number + mission) */}
      <div className="relative">
        {/* Connecting line behind the nodes */}
        <div className={clsx(
          'absolute left-8 right-8 h-1 bg-gradient-to-r from-near/40 via-mid/40 to-deep/40 rounded-full',
          compact ? 'top-[38px]' : 'top-[60px]',
        )} />

        {/* Location columns with zero-width zone labels between pairs */}
        <div className={clsx('flex items-start', compact ? 'gap-1' : 'gap-2')}>
          {locations.map((loc) => {
            const zoneAfter = zoneLabelAfter[loc];
            return (
              <Fragment key={loc}>
                <TrackLocation
                  location={loc}
                  mission={state.trackMissions[loc]}
                  playersHere={playersByLocation[loc]}
                  allPlayers={state.players}
                  currentPlayerId={currentPlayerId}
                  isStation={STATION_LOCATIONS.includes(loc as 1 | 3 | 5)}
                  hasCurrentPlayer={currentPlayer?.location === loc}
                  peeked={peekedLocations.has(loc)}
                  onViewMission={onViewMission}
                  compact={compact}
                />
                {zoneAfter && <ZoneLabel zone={zoneAfter} compact={compact} />}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default SpaceTrack;
