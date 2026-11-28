/**
 * Import Dextrous print-export card images into public/cards/.
 *
 * Usage:
 *   npx tsx sync/import-print-images.ts <folderWithExtractedPngs> [--dry-run]
 *
 * Scans the folder recursively for .png/.jpg files, matches each filename
 * against card/captain/mission titles (normalized: lowercase, alphanumerics
 * only), and copies matches into the right public/cards/ subfolder using the
 * app's naming convention (Title_Case with underscores; Mag-Leash keeps its
 * hyphen). Unmatched files and unmatched cards are reported at the end.
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { TIER_1_CARDS, TIER_2_CARDS, TIER_3_CARDS, HAZARD_CARDS, STARTING_CARDS } from '../shared/data/cards.js';
import { ALL_MISSIONS } from '../shared/data/missions.js';
import { CAPTAINS } from '../shared/data/captains.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_CARDS = path.join(__dirname, '..', 'public', 'cards');

const srcDir = process.argv[2];
const dryRun = process.argv.includes('--dry-run');
if (!srcDir || !fs.existsSync(srcDir)) {
  console.error('Usage: npx tsx sync/import-print-images.ts <folderWithExtractedPngs> [--dry-run]');
  process.exit(1);
}

// Normalize a name for matching: lowercase, alphanumerics only.
function norm(s: string): string {
  return s.toLowerCase().replace(/\.(png|jpg|jpeg)$/i, '').replace(/[^a-z0-9]/g, '');
}

// App filename convention (mirrors Card.tsx idToFilename)
function idToFilename(id: string): string {
  const hyphenPreserved = ['mag-leash'];
  if (hyphenPreserved.includes(id)) {
    return id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('-');
  }
  return id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('_');
}

interface Target {
  key: string; // normalized title for matching
  dest: string; // destination path
  label: string;
}

const targets: Target[] = [];
for (const card of TIER_1_CARDS) targets.push({ key: norm(card.title), dest: path.join(PUBLIC_CARDS, 'tier1', `${idToFilename(card.id)}.png`), label: `T1 ${card.title}` });
for (const card of TIER_2_CARDS) targets.push({ key: norm(card.title), dest: path.join(PUBLIC_CARDS, 'tier2', `${idToFilename(card.id)}.png`), label: `T2 ${card.title}` });
for (const card of TIER_3_CARDS) targets.push({ key: norm(card.title), dest: path.join(PUBLIC_CARDS, 'tier3', `${idToFilename(card.id)}.png`), label: `T3 ${card.title}` });
for (const card of HAZARD_CARDS) targets.push({ key: norm(card.title), dest: path.join(PUBLIC_CARDS, 'hazards', `${idToFilename(card.id)}.png`), label: `Hazard ${card.title}` });
for (const card of STARTING_CARDS) targets.push({ key: norm(card.title), dest: path.join(PUBLIC_CARDS, 'starter', `${idToFilename(card.id)}.png`), label: `Starter ${card.title}` });
for (const mission of ALL_MISSIONS) targets.push({ key: norm(mission.title), dest: path.join(PUBLIC_CARDS, 'missions', `${idToFilename(mission.id)}.png`), label: `Mission ${mission.title}` });
for (const captain of CAPTAINS) targets.push({ key: norm(captain.name), dest: path.join(PUBLIC_CARDS, 'captain', `${captain.name}.png`), label: `Captain ${captain.name}` });

// Collect source images
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(png|jpg|jpeg)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

const sources = walk(srcDir);
console.log(`Found ${sources.length} images in ${srcDir}\n`);

const matched = new Set<string>();
const usedSources = new Set<string>();

for (const target of targets) {
  // Exact normalized match wins; then substring match (file contains title)
  let hit = sources.find(s => norm(path.basename(s)) === target.key);
  if (!hit) hit = sources.find(s => !usedSources.has(s) && norm(path.basename(s)).includes(target.key) && target.key.length >= 6);
  if (!hit) continue;

  matched.add(target.key);
  usedSources.add(hit);
  if (dryRun) {
    console.log(`  ${path.basename(hit)} → ${path.relative(path.join(__dirname, '..'), target.dest)}`);
  } else {
    fs.mkdirSync(path.dirname(target.dest), { recursive: true });
    fs.copyFileSync(hit, target.dest);
    console.log(`  ✓ ${target.label}`);
  }
}

console.log(`\nMatched ${matched.size}/${targets.length} targets.`);

const unmatchedTargets = targets.filter(t => !matched.has(t.key));
if (unmatchedTargets.length > 0) {
  console.log(`\nNo image found for:`);
  for (const t of unmatchedTargets) console.log(`  - ${t.label}`);
}

const unusedSources = sources.filter(s => !usedSources.has(s));
if (unusedSources.length > 0) {
  console.log(`\nImages with no matching card (${unusedSources.length}):`);
  for (const s of unusedSources.slice(0, 40)) console.log(`  - ${path.basename(s)}`);
  if (unusedSources.length > 40) console.log(`  … and ${unusedSources.length - 40} more`);
}
