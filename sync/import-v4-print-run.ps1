# ═══════════════════════════════════════════════════════════════════════════════
# Import the v4 Dextrous print-run exports (Downloads folders) into public/cards/.
#
# The exports are POSITIONAL (same order as the v4 sheet tabs):
#   "Rust Bucket Rising v4 - Print_pngs"      fronts/00-97: T1 ×4 copies (00-19),
#                                             T2 (20-56), T3 (57-67), missions (68-97)
#   "Rust Bucket Rising v4 - Print_pngs (1)"  fronts/00-09: starters (Supply ×6, Battery ×3, Engines ×1)
#   "Rust Bucket Rising v4 - Print_pngs (2)"  fronts/00-19: hazards with copies (3,3,3,3,3,1,1,1,1,1)
#   "Rust Bucket Rising v4 - Print_pngs (3)"  fronts/00-11: captains (rotated 90° — fixed on import)
#
# Usage: powershell -File sync/import-v4-print-run.ps1 [-DownloadsRoot <path>]
# ═══════════════════════════════════════════════════════════════════════════════

param(
  [string]$DownloadsRoot = "$env:USERPROFILE\Downloads"
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$repo = Split-Path $PSScriptRoot -Parent
$cards = Join-Path $repo 'public\cards'

$combined = Join-Path $DownloadsRoot 'Rust Bucket Rising v4 - Print_pngs\fronts'
$starters = Join-Path $DownloadsRoot 'Rust Bucket Rising v4 - Print_pngs (1)\fronts'
$hazards  = Join-Path $DownloadsRoot 'Rust Bucket Rising v4 - Print_pngs (2)\fronts'
$captains = Join-Path $DownloadsRoot 'Rust Bucket Rising v4 - Print_pngs (3)\fronts'

foreach ($p in @($combined, $starters, $hazards, $captains)) {
  if (-not (Test-Path $p)) { throw "Missing export folder: $p" }
}

# Mirror of Card.tsx idToFilename: kebab-id -> Title_Case (Mag-Leash keeps hyphen)
function Convert-IdToFilename([string]$id) {
  $sep = if ($id -eq 'mag-leash') { '-' } else { '_' }
  (($id -split '-') | ForEach-Object { $_.Substring(0,1).ToUpper() + $_.Substring(1) }) -join $sep
}

$copied = 0
function Copy-Card([string]$srcDir, [int]$index, [string]$destSubdir, [string]$id) {
  $src = Join-Path $srcDir ('{0:00}.png' -f $index)
  $destDir = Join-Path $cards $destSubdir
  if (-not (Test-Path $destDir)) { New-Item -ItemType Directory -Force $destDir | Out-Null }
  $dest = Join-Path $destDir ((Convert-IdToFilename $id) + '.png')
  Copy-Item $src $dest -Force
  $script:copied++
  Write-Host ("  {0,-8} {1}" -f $destSubdir, (Split-Path $dest -Leaf))
}

# ── Tier 1 (first copy of each; copies are consecutive ×4) ──
$t1 = @('weapons-core','engine-boosters','computational-node','cargo-relay','discount-countermeasures')
for ($i = 0; $i -lt $t1.Count; $i++) { Copy-Card $combined ($i * 4) 'tier1' $t1[$i] }

# ── Tier 2 (sheet-tab order, indices 20-56) ──
$t2 = @(
  'afterburner-surge','tactical-vectoring','interceptor-mode','efficient-routing','cargo-jettison',
  'market-insider','refit-contract','pulse-grenade','mag-leash','overload-conduit',
  'scrap-shot','nav-prediction','cyber-reflex','feedback-surge','synced-loop',
  'remote-uplink','targeting-array','signal-jam','data-breach','ramming-speed',
  'tractor-beam','repo-order','scrap-furnace','intimidation','pursuit-drive',
  'remote-ops','repulsor-blast','survey-probes','overdrive-governor','auto-dock',
  'express-lane','salvage-rig','siphon-array','leech-coupling','overclocked-processor',
  'fuel-injector','bulk-contracts'
)
for ($i = 0; $i -lt $t2.Count; $i++) { Copy-Card $combined (20 + $i) 'tier2' $t2[$i] }

# ── Tier 3 (sheet-tab order, indices 57-67) ──
$t3 = @(
  'chain-reaction','detonator-relay','scorch-protocol','quantum-core','echo-engine',
  'temporal-jump','phase-skip-drive','trade-nexus','gravity-sling','salvage-network','contract-breach'
)
for ($i = 0; $i -lt $t3.Count; $i++) { Copy-Card $combined (57 + $i) 'tier3' $t3[$i] }

# ── Missions (near 68-77, mid 78-87, deep 88-97 — app array order mirrors the tabs) ──
$missions = @(
  'refuel-station','signal-boost','cargo-recovery','trade-route-mapping','perimeter-patrol',
  'system-check','black-box-retrieval','merchant-escort','fence-the-goods','orbital-delivery',
  'encrypted-relay-spike','raider-ambush','smuggler-rendezvous','forbidden-artifact','orbital-tax-evasion',
  'broker-uprising','deep-void-courier','hazard-bounty','contraband-cleanup','adaptive-drone-deployment',
  'council-tribunal','asteroid-siege','silent-exchange','relic-excavation','fleet-arbitration',
  'hazard-dump-zone','quantum-proxy-hack','warlords-convoy','interstellar-arms-deal','forgotten-vault'
)
for ($i = 0; $i -lt $missions.Count; $i++) { Copy-Card $combined (68 + $i) 'missions' $missions[$i] }

# ── Starters (Supply Check 00, Cheap Battery 06, Basic Engines 09) ──
Copy-Card $starters 0 'starter' 'supply-check'
Copy-Card $starters 6 'starter' 'cheap-battery'
Copy-Card $starters 9 'starter' 'basic-engines'

# ── Hazards (first copy of each; copies 3,3,3,3,3,1,1,1,1,1) ──
$hazardMap = @(
  @(0,  'scrambled-controls'), @(3,  'thruster-jam'), @(6,  'corrupted-nav-chip'),
  @(9,  'warrant-issued'),     @(12, 'static-overload'), @(15, 'rogue-ai-fragment'),
  @(16, 'smuggled-parasite'),  @(17, 'failsafe-lockdown'), @(18, 'overloaded-circuits'),
  @(19, 'corrosive-spores')
)
foreach ($entry in $hazardMap) { Copy-Card $hazards $entry[0] 'hazards' $entry[1] }

# ── Captains (sheet-tab order; export is rotated 90° — un-rotate on import) ──
$captainNames = @(
  'Strategist','Veteran','Navigator','Scrapper','Tycoon','Broker',
  'Engineer','Pirate','Daredevil','Wanderer','Technologist','Ranger'
)
$destDir = Join-Path $cards 'captain'
for ($i = 0; $i -lt $captainNames.Count; $i++) {
  $src = Join-Path $captains ('{0:00}.png' -f $i)
  $dest = Join-Path $destDir ($captainNames[$i] + '.png')
  $img = [System.Drawing.Image]::FromFile($src)
  try {
    $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone)
    $img.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $img.Dispose()
  }
  $script:copied++
  Write-Host ("  {0,-8} {1}" -f 'captain', (Split-Path $dest -Leaf))
}

# ── Remove culled v3 leftovers ──
$stale = @(
  'tier1\Expensive_Countermeasures.png',
  'tier2\Impulse_Boosters.png', 'tier2\Thruster_Array.png',
  'tier2\Energy_Recoil.png', 'tier2\Credit_Surge.png',
  'tier3\Singularity_Drive.png'
)
foreach ($rel in $stale) {
  $p = Join-Path $cards $rel
  if (Test-Path $p) { Remove-Item $p -Confirm:$false; Write-Host "  removed stale $rel" }
}

Write-Host "`nImported $copied images into $cards"
