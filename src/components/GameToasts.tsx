// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Game Toasts
// ═══════════════════════════════════════════════════════════════════════════════
// Transient top-center notifications for in-game events that otherwise happen
// invisibly (both fresh-eyes playtests concluded working subsystems were
// "non-functional" because nothing on screen acknowledged them):
//
// 1. Hazard events — deliveries land silently in the target's DISCARD pile, so
//    neither the giver nor the receiver sees anything change. Every engine log
//    entry of type 'hazard' (gives, passes, blocks, effect ticks like "Warrant
//    Issued: -2 Credits") is surfaced here. Works for local AND online games,
//    since both paths update gameState.log.
// 2. Engine rejections — when the local engine refuses a human action, say so
//    instead of letting the click die silently. (Online rejections already
//    arrive as server ERROR messages via the red <Toast />.)

import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { useGameLog, useLastRejection } from '@/hooks';
import type { GameAction } from '@shared/types';

const AUTO_DISMISS_MS = 4500;
const MAX_VISIBLE = 4;

interface GameToast {
  id: number;
  message: string;
  kind: 'hazard' | 'reject';
}

// Friendly, slightly-specific messages per rejected action type. The engine
// doesn't report a reason, so these name the usual suspects.
const REJECTION_MESSAGES: Partial<Record<GameAction['type'], string>> = {
  PLAY_CARD: "That card can't be played right now.",
  INSTALL_CARD: "Can't install that — check its install cost and your credits.",
  BUY_CARD: "Can't buy that card — check your credits and location.",
  BUY_AND_INSTALL: "Can't buy + install that — check the combined cost and your location.",
  MOVE: "Can't move right now — a hazard or a pending choice may be blocking it.",
  COMPLETE_MISSION: "Can't complete that mission — check its power cost, your location, and your captain.",
  ACTIVATE_SYSTEM: "That ability can't be used right now — check its power cost and once-per-turn limit.",
  CLEAR_HAZARD: "Can't clear that hazard — check its clear cost.",
  END_TURN: "Can't end the turn yet — resolve the pending choice first.",
};

let nextToastId = 1;

export function GameToasts() {
  const log = useGameLog();
  const rejection = useLastRejection();
  const [toasts, setToasts] = useState<GameToast[]>([]);

  // Last log index we've surfaced. Initialized lazily to the CURRENT length so
  // mounting mid-game (or joining online) doesn't replay the whole history.
  const seenLogLen = useRef<number | null>(null);
  const seenRejectionId = useRef<number>(rejection?.id ?? 0);

  const pushToast = (message: string, kind: GameToast['kind']) => {
    setToasts((prev) => [...prev.slice(-(MAX_VISIBLE - 1)), { id: nextToastId++, message, kind }]);
  };

  // Watch the engine log for hazard events
  useEffect(() => {
    if (seenLogLen.current === null || log.length < seenLogLen.current) {
      // First render, or a new game reset the log — don't replay history.
      seenLogLen.current = log.length;
      return;
    }
    const fresh = log.slice(seenLogLen.current);
    seenLogLen.current = log.length;
    for (const entry of fresh) {
      if (entry.type === 'hazard') {
        pushToast(entry.message.trim(), 'hazard');
      }
    }
  }, [log]);

  // Watch for local engine rejections
  useEffect(() => {
    if (!rejection || rejection.id === seenRejectionId.current) return;
    seenRejectionId.current = rejection.id;
    pushToast(
      REJECTION_MESSAGES[rejection.actionType as GameAction['type']] ??
        "That move isn't allowed right now.",
      'reject',
    );
  }, [rejection]);

  // Auto-dismiss
  useEffect(() => {
    if (toasts.length === 0) return;
    const oldest = toasts[0];
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== oldest.id));
    }, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toasts]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] flex flex-col gap-2 items-center pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={clsx(
            'pointer-events-auto max-w-md px-4 py-2.5 rounded-lg border shadow-xl backdrop-blur-sm',
            'animate-in slide-in-from-top-2 fade-in',
            toast.kind === 'hazard'
              ? 'bg-red-950/95 border-red-500/50 text-red-100'
              : 'bg-slate-900/95 border-amber-500/50 text-amber-100',
          )}
          onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
        >
          <div className="flex items-center gap-2.5 text-sm leading-snug">
            <span className="shrink-0">{toast.kind === 'hazard' ? '☄️' : '🚫'}</span>
            <span>{toast.message}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default GameToasts;
