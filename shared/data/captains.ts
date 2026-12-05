// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - Captain Data (v4)
//
// Canon: "Captains v4" sheet tab (including the user's Aug 2026 edits:
// Navigator E2/L1, Pirate E1/L0, Ranger +1 credit).
// Arrays sum to 5 (deliberate shape breaks: Pirate W4 E1; Mechanic sums to 4,
// paying for its day-one Cargo Relay install).
// ═══════════════════════════════════════════════════════════════════════════════

import type { Captain } from '../types/index.js';

export const CAPTAINS: Captain[] = [
  {
    id: 'strategist',
    name: 'Strategist',
    effect: 'Your Computers 3⚡ ability looks at 4 cards and keeps 2.',
    startingArray: { weapons: 0, computers: 3, engines: 1, logistics: 1 },
    ability: { drawKeepUpgrade: true },
    flavor: 'Peer review is for survivors.',
    image: 'Strategist.png',
  },
  {
    id: 'veteran',
    name: 'Veteran',
    effect: 'When you give a hazard: +1⚡.',
    startingArray: { weapons: 3, computers: 1, engines: 1, logistics: 0 },
    ability: { onGiveHazardPower: 1 },
    flavor: 'Seven-time returning contestant. The producers hate him.',
    image: 'Veteran.png',
  },
  {
    id: 'navigator',
    name: 'Navigator',
    effect: 'Once per turn: 1 free move.',
    startingArray: { weapons: 1, computers: 1, engines: 2, logistics: 1 },
    ability: { freeMove: 1 },
    flavor: 'Routes? No. I make jumps.',
    image: 'Navigator.png',
  },
  {
    id: 'scrapper',
    name: 'Scrapper',
    effect: 'When you trash a card: +1 Credit.',
    startingArray: { weapons: 1, computers: 1, engines: 0, logistics: 3 },
    ability: { onTrashCredits: 1 },
    flavor: 'Nothing is useless. Some things are just waiting.',
    image: 'Scrapper.png',
  },
  {
    id: 'tycoon',
    name: 'Tycoon',
    // Dec 2026 buff: 0-4 Swiss / 2-9 campaign — the bank never filled under tempo
    // pressure. +1cr/turn ≈ +1⚡/turn of kit value (Logistics 1⚡→1cr), in line
    // with other captains, and gives the bank something to hold.
    effect: 'At turn start: +1 Credit. Your credits carry over between turns (max 3).',
    startingArray: { weapons: 0, computers: 2, engines: 1, logistics: 2 },
    ability: { creditBank: 3, creditsPerTurn: 1 },
    flavor: 'Profit first. Then plasma.',
    image: 'Tycoon.png',
  },
  {
    id: 'broker',
    name: 'Broker',
    effect: 'Once per turn: activate one system ability twice.',
    startingArray: { weapons: 1, computers: 2, engines: 0, logistics: 2 },
    ability: { doubleActivate: true },
    flavor: 'Deals don’t wait. Neither do I.',
    image: 'Broker.png',
  },
  {
    id: 'engineer',
    name: 'Engineer',
    effect: 'When you install a card: +2⚡.',
    startingArray: { weapons: 1, computers: 2, engines: 1, logistics: 1 },
    ability: { onInstallPower: 2 },
    flavor: 'Give me duct tape and I’ll give you a fleet.',
    image: 'Engineer.png',
  },
  {
    id: 'pirate',
    name: 'Pirate',
    effect:
      'You cannot complete missions. Your Weapons abilities have no once-per-turn limit. ' +
      'When you give a hazard: +2 Fame. When buying, you may spend hazards from your hand ' +
      'as credits (return them to the hazard deck).',
    startingArray: { weapons: 4, computers: 0, engines: 1, logistics: 0 },
    ability: { pirate: true },
    flavor: 'Nobody invited him. Ratings tripled.',
    image: 'Pirate.png',
  },
  {
    id: 'daredevil',
    name: 'Daredevil',
    effect: 'When you clear a hazard: +1⚡ and +1 Credit.',
    startingArray: { weapons: 2, computers: 1, engines: 1, logistics: 1 },
    ability: { onClearHazard: { powerChoice: 1, credits: 1 } },
    flavor: 'Presumed dead after Season 4. Showed up anyway.',
    image: 'Daredevil.png',
  },
  {
    id: 'wanderer',
    name: 'Wanderer',
    effect: 'When you reveal a face-down mission: +2⚡ and +1 Card (max twice per turn).',
    startingArray: { weapons: 0, computers: 1, engines: 3, logistics: 1 },
    ability: { onRevealMission: { power: 2, draw: 1, maxPerTurn: 2 } },
    flavor: 'The map ended three sectors ago.',
    image: 'Wanderer.png',
  },
  {
    id: 'technologist',
    name: 'Technologist',
    effect: 'Once per turn: reallocate up to 2⚡ between your systems.',
    startingArray: { weapons: 0, computers: 2, engines: 1, logistics: 2 },
    ability: { reallocatePerTurn: 2 },
    flavor: 'Every system has slack, if you know where to look.',
    image: 'Technologist.png',
  },
  {
    id: 'ranger',
    name: 'Ranger',
    effect: 'At the start of your turn, if you’re not at a station: +1⚡ and +1 Credit.',
    startingArray: { weapons: 2, computers: 0, engines: 2, logistics: 1 },
    ability: { offStationTurnStart: { powerChoice: 1, credits: 1 } },
    flavor: 'The stations smell like recycled air and lies.',
    image: 'Ranger.png',
  },

  // ─── Dec 2026 experimental captains (not in the printed GenCon kit) ───
  {
    id: 'mechanic',
    name: 'Mechanic',
    // Pays for the day-one install with a sum-4 starting array (deliberate
    // shape break, like the Pirate's W4 E1).
    effect: 'Start the game with a Cargo Relay installed.',
    startingArray: { weapons: 0, computers: 1, engines: 1, logistics: 2 },
    ability: { startingInstall: 'cargo-relay' },
    flavor: 'If it rattles, it works. If it screams, it works harder.',
  },
  {
    id: 'quartermaster',
    name: 'Quartermaster',
    effect: 'At cleanup: keep up to 2 cards in hand, then draw up to a 5-card hand.',
    startingArray: { weapons: 1, computers: 1, engines: 1, logistics: 2 },
    ability: { keepAtCleanup: 2 },
    flavor: 'Everything in its place. Especially the contraband.',
  },
];

export const getCaptainById = (id: string): Captain | undefined => {
  return CAPTAINS.find(c => c.id === id);
};
