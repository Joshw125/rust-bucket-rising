/**
 * Dump every tab in the spreadsheet to JSON files (for diffing against cache/expectations).
 * Usage: npx tsx sync/dump-all-tabs.ts <outputDir>
 */

import * as fs from 'fs';
import * as path from 'path';
import { getSheetsClient, readSheet } from './sheets-api.js';
import { SPREADSHEET_ID } from './sheet-config.js';

const outDir = process.argv[2];
if (!outDir) {
  console.error('Usage: npx tsx sync/dump-all-tabs.ts <outputDir>');
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

function safeName(tab: string): string {
  return tab.trim().replace(/[^a-zA-Z0-9-]+/g, '_');
}

async function main() {
  const client = await getSheetsClient();
  const meta = await client.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const tabs = (meta.data.sheets || [])
    .map(s => s.properties?.title)
    .filter((t): t is string => !!t);

  console.log(`Found ${tabs.length} tabs:`);
  for (const tab of tabs) {
    const rows = await readSheet(tab);
    const file = path.join(outDir, `${safeName(tab)}.json`);
    fs.writeFileSync(file, JSON.stringify(rows, null, 2));
    console.log(`  ${tab} -> ${rows.length} rows -> ${file}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
