/**
 * One-off push (Dec 2026): Tycoon buff + Mechanic/Quartermaster captains +
 * Stasis Locker card → the live v4 sheet tabs.
 *
 * Usage: npx tsx sync/push-dec-2026.ts
 */
import { findRow, writeCell, appendRow } from './sheets-api.js';

async function main(): Promise<void> {
  // 1. Tycoon: new effect text (Captains v4 — Effect is column F)
  const tycoonRow = await findRow('Captains v4', 0, 'Tycoon');
  if (tycoonRow > 0) {
    await writeCell('Captains v4', `F${tycoonRow}`,
      'Start of turn: +1{RBR/credit.png}. Your {RBR/credit.png} carry over between turns (max 3).');
    console.log(`✓ Tycoon effect updated (Captains v4 row ${tycoonRow})`);
  } else {
    console.log('✗ Tycoon row not found in Captains v4');
  }

  // 2. New captains (Captain Name, Weapons, Computers, Engines, Logistics, Effect, Flavor Text, Image)
  await appendRow('Captains v4', [
    'Mechanic', '', '1', '1', '2',
    'Start the game with a Cargo Relay installed.',
    'If it rattles, it works. If it screams, it works harder.',
    '',
  ]);
  console.log('✓ Mechanic appended to Captains v4');

  await appendRow('Captains v4', [
    'Quartermaster', '1', '1', '1', '2',
    'At cleanup: keep up to 2 {RBR/card.png} in hand, then draw back up to 5.',
    'Everything in its place. Especially the contraband.',
    '',
  ]);
  console.log('✓ Quartermaster appended to Captains v4');

  // 3. Stasis Locker (Card Title, Installable, Credit Cost, Installation Cost,
  //    Fame, Star Fame, Effect When Played, Installation Text, Flavor Text, Copies, System)
  await appendRow('v4 Tier 2 Market Cards', [
    'Stasis Locker', 'RBR/gear.png', '5', '2', '1', '1',
    '+2⚡ in {logistics: Logistics}.',
    'At cleanup, keep 1 {RBR/card.png} in hand.',
    'Time moves differently in drawer three. Don’t ask about drawer four.',
    '2', 'Logistics',
  ]);
  console.log('✓ Stasis Locker appended to v4 Tier 2 Market Cards');
}

main().catch(e => { console.error(e); process.exit(1); });
