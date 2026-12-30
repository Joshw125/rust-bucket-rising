// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - How to Play
// In-app version of design/GENCON-RULES-REFERENCE.md (the canonical quick rules).
// Rules prose here mirrors that file — change both together. The captain and
// hazard tables read the live game data, so they cannot drift.
// ═══════════════════════════════════════════════════════════════════════════════

import type { ReactNode } from 'react';
import { CAPTAINS, HAZARD_CARDS } from '@shared/data';

const RULEBOOK_URL = 'https://github.com/Joshw125/rust-bucket-rising/blob/main/RULEBOOK.md';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="game-panel p-5">
      <h2 className="text-xl font-bold text-amber-400 mb-3">{title}</h2>
      <div className="space-y-2 text-slate-200 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

const SYSTEM_ABILITIES: { system: string; color: string; abilities: string[] }[] = [
  {
    system: 'Weapons',
    color: 'text-red-400',
    abilities: [
      '2⚡: give a hazard (from the hazard deck) to a player at your location',
      '3⚡: give a hazard from your hand to any player, anywhere',
    ],
  },
  {
    system: 'Computers',
    color: 'text-sky-400',
    abilities: ['1⚡: draw 1 card', '3⚡: draw 3, keep 1, discard the rest'],
  },
  {
    system: 'Engines',
    color: 'text-emerald-400',
    abilities: ['1⚡: move 1 space — no once-per-turn limit, pay per space'],
  },
  {
    system: 'Logistics',
    color: 'text-amber-300',
    abilities: ['1⚡: gain 1 credit', '3⚡: trash a card from your hand, played area or discard'],
  },
];

interface HowToPlayProps {
  /** Full-screen mode (from the main menu). */
  onBack?: () => void;
  /** Overlay mode (during a game). */
  onClose?: () => void;
}

export function HowToPlay({ onBack, onClose }: HowToPlayProps) {
  const overlay = !!onClose;

  const body = (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          {onBack && (
            <button
              onClick={onBack}
              className="mb-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-md text-sm transition-colors"
            >
              ← Back
            </button>
          )}
          <h1 className="text-3xl font-bold text-amber-500">How to Play</h1>
          <p className="text-slate-400 text-sm">
            2–4 players · 45–90 minutes · quick rules for the current version
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close rules"
            className="fixed top-4 right-4 z-[110] px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg text-sm transition-colors"
          >
            ✕ Close
          </button>
        )}
      </div>

      <Section title="The goal">
        <p>
          Everyone starts with the same junk-heap ship and the same ten-card deck. Buy upgrades at
          stations, bolt them onto your ship, bank power, and spend it on missions that pay{' '}
          <strong className="text-amber-300">Fame</strong>.
        </p>
        <p>
          Reaching <strong className="text-amber-300">25 Fame</strong> triggers the end:{' '}
          <strong>finish the round</strong> (players after you in turn order each take one more
          turn), then lose 1 Fame for every hazard still in your cards. Most Fame wins. Ties: most
          hazards held, then most missions, then most credits.
        </p>
      </Section>

      <Section title="Your turn">
        <ol className="list-decimal list-inside space-y-1">
          <li>
            <strong>Start</strong> — your installed cards and gear fire, your captain's ability
            triggers, and any hazards in your hand become active.
          </li>
          <li>
            <strong>Actions</strong> — any number, in any order: play cards · move · use system
            abilities · complete the mission where you are · buy or install · clear hazards.
          </li>
          <li>
            <strong>Cleanup</strong> — discard your hand and played cards, then draw 5.
          </li>
        </ol>
      </Section>

      <Section title="The two economies — learn this first">
        <p>
          ⚡ <strong className="text-amber-300">Power carries over between turns</strong> (max 6 per
          system). Playing a power card banks it; it stays until you spend it or a hazard drains
          it. Power with no system named goes wherever you choose.
        </p>
        <p>
          <strong className="text-amber-300">Credits vanish at the end of your turn.</strong> Spend
          them the turn you earn them.
        </p>
      </Section>

      <Section title="System abilities">
        <p className="text-slate-400">
          Spend power from a system to use its ability. Each ability once per turn, except Engines'
          move.
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          {SYSTEM_ABILITIES.map((s) => (
            <div key={s.system} className="bg-slate-900/60 rounded-lg p-3 border border-slate-700/50">
              <div className={`font-bold ${s.color}`}>{s.system}</div>
              <ul className="mt-1 space-y-1">
                {s.abilities.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title="The board and moving">
        <p>
          Six locations in a line. Moving 1 space costs 1 Engines power, or a free move from a card
          or captain. Stations at locations <strong>1 / 3 / 5</strong> sell Tier 1 / 2 / 3 cards.
          Every location has a mission; those at 2–6 are <strong>face-down until someone
          visits</strong>.
        </p>
      </Section>

      <Section title="Markets">
        <ul className="list-disc list-inside space-y-1">
          <li>You must be at a station to buy from it. Bought cards go to your discard.</li>
          <li>
            Once per turn at a station you may <strong>look through one closed stack</strong>. It
            then stays open for everyone.
          </li>
          <li>
            Buy <strong>any card</strong> from an open stack, not just the top one. Tier 1 stacks
            are always open.
          </li>
          <li>
            <strong className="text-amber-300">Premium cards score:</strong> a card costing 5–6
            credits gives +1 Fame when you buy it; 7 or more gives +2.
          </li>
        </ul>
      </Section>

      <Section title="Installing">
        <p>
          Pay a card's install cost to bolt it onto any one of your four systems. An installed card
          leaves your deck and fires its install effect{' '}
          <strong>every turn start, beginning the turn you install it</strong>. One install per
          system; a new one replaces the old, which goes to your discard. You can install anywhere,
          not only at stations.
        </p>
      </Section>

      <Section title="Missions">
        <ul className="list-disc list-inside space-y-1">
          <li>Be at the location, spend the power printed on the mission, gain its Fame and reward.</li>
          <li>One completion per location per turn.</li>
          <li>
            <strong>Gear</strong> rewards go in a system's gear slot and fire every turn start,
            starting the turn you earn them. <strong>Trophies</strong> are permanent passives.
          </li>
          <li>
            A completed mission is replaced at the end of that turn. The replacement arrives{' '}
            <strong>face-down unless a player is at that location</strong>.
          </li>
          <li>Gear with an end-game penalty only counts against you if it is still installed.</li>
        </ul>
      </Section>

      <Section title="Hazards">
        <p>
          Hazards are junk cards rivals put in your deck. A hazard you are given goes to your{' '}
          <strong>discard</strong>; it is active only while it is in your <strong>hand</strong>.
          Clear one on your turn by paying its clear cost. A player holding Discount
          Countermeasures may discard a hand card to block one incoming hazard per turn, or choose
          to take it.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="py-1 pr-3">Hazard</th>
                <th className="py-1 pr-3">While in your hand</th>
                <th className="py-1">To clear</th>
              </tr>
            </thead>
            <tbody>
              {HAZARD_CARDS.map((h) => (
                <tr key={h.id} className="border-t border-slate-700/50">
                  <td className="py-1 pr-3 font-semibold text-red-300">{h.title}</td>
                  <td className="py-1 pr-3">{h.effect}</td>
                  <td className="py-1">{h.clearCondition}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Captains">
        <p className="text-slate-400">
          Your captain sets your starting power (Weapons / Computers / Engines / Logistics) and
          gives you one ability.
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          {CAPTAINS.map((c) => (
            <div key={c.id} className="bg-slate-900/60 rounded-lg p-3 border border-slate-700/50">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-amber-300">{c.name}</span>
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  {c.startingArray.weapons} / {c.startingArray.computers} /{' '}
                  {c.startingArray.engines} / {c.startingArray.logistics}
                </span>
              </div>
              <p className="mt-1">{c.effect}</p>
            </div>
          ))}
        </div>
      </Section>

      <p className="text-center text-sm text-slate-400 pb-6">
        Want every detail?{' '}
        <a
          href={RULEBOOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-400 underline hover:text-amber-300"
        >
          Read the full rulebook
        </a>
        .
      </p>
    </div>
  );

  if (overlay) {
    return (
      <div
        className="fixed inset-0 z-[100] bg-black/85 overflow-y-auto p-4 sm:p-6 text-white"
        role="dialog"
        aria-modal="true"
        aria-label="How to Play"
      >
        {body}
      </div>
    );
  }

  return (
    <div className="min-h-screen relative text-white p-6">
      <div className="fixed inset-0 bg-black/60 pointer-events-none" />
      <div className="relative z-10">{body}</div>
    </div>
  );
}
