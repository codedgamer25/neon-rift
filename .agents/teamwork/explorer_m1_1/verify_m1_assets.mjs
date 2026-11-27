/**
 * verify_m1_assets.mjs
 * 
 * Milestone 1 (R1: Asset Ingestion & Organization) Verification Suite
 * Validates file existence, non-empty PNGs, manifest completeness, category spot checks,
 * exclusion of huge archives, and build script compatibility.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '../../..');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'pixelsrpg');
const MANIFEST_PATH = path.join(ASSETS_DIR, 'manifest.json');

let passedTests = 0;
let failedTests = 0;

function assert(condition, testName, details = '') {
  if (condition) {
    passedTests++;
    console.log(`[PASS] ${testName}`);
  } else {
    failedTests++;
    console.error(`[FAIL] ${testName}${details ? ' - ' + details : ''}`);
  }
}

async function verify() {
  console.log(`=== Milestone 1: Asset Ingestion Verification ===\n`);

  // 1. Directory & Manifest Existence
  assert(fs.existsSync(ASSETS_DIR), 'Target directory assets/pixelsrpg/ exists');
  assert(fs.existsSync(MANIFEST_PATH), 'manifest.json exists in assets/pixelsrpg/');

  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error('[FATAL] manifest.json missing, skipping downstream checks.');
    process.exit(1);
  }

  // 2. Manifest JSON Parsing & Schema Validation
  let manifest = null;
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    assert(true, 'manifest.json is valid JSON');
  } catch (err) {
    assert(false, 'manifest.json is valid JSON', err.message);
    process.exit(1);
  }

  assert(typeof manifest.summary === 'object', 'manifest contains summary block');
  assert(manifest.summary.totalAssets > 4000, `manifest totalAssets (${manifest.summary.totalAssets}) > 4000`);
  assert(manifest.summary.totalSizeBytes > 10 * 1024 * 1024, `manifest totalSizeBytes (${(manifest.summary.totalSizeBytes/1024/1024).toFixed(2)} MB) > 10MB`);

  // 3. Category Count Asserts
  const cats = manifest.summary.categories || {};
  assert(cats.characters >= 500, `characters count (${cats.characters}) >= 500`);
  assert(cats.monsters >= 120, `monsters count (${cats.monsters}) >= 120`);
  assert(cats.tilesets >= 900, `tilesets count (${cats.tilesets}) >= 900`);
  assert(cats.ui >= 200, `ui count (${cats.ui}) >= 200`);
  assert(cats.weapons >= 720, `weapons count (${cats.weapons}) >= 720`);
  assert(cats.skills >= 1650, `skills count (${cats.skills}) >= 1650`);

  // 4. Critical Asset Spot Checks
  const criticalPaths = [
    'characters/ninja_frog/Idle (32x32).png',
    'characters/ninja_frog/Run (32x32).png',
    'characters/mask_dude/Idle (32x32).png',
    'characters/pink_man/Idle (32x32).png',
    'characters/virtual_guy/Idle (32x32).png',
    'characters/vfx/Appearing (96x96).png',
    'characters/farmlife/base/base_attack_strip10.png',
    'characters/farmlife/base/base_idle_strip9.png',
    'characters/dungeon/Dungeon_Character.png',
    'monsters/angry_pig/Hit 1 (36x30).png',
    'monsters/bat/Idle (46x30).png',
    'monsters/ghost/Hit (44x30).png',
    'monsters/slime/Idle-Run (44x30).png',
    'monsters/skeletons/skeleton1/v1/skeleton_v1_1.png',
    'tilesets/dungeon/Dungeon_Tileset.png',
    'tilesets/cleancity/Tilemap.png',
    'tilesets/sandstone/Tiles-Door-packs.png',
    'tilesets/cave/cave.png',
    'ui/buttons/Play.png',
    'ui/frames/GUI.png',
    'weapons/001.png',
    'skills/0001.png'
  ];

  console.log(`\n--- Spot Checking ${criticalPaths.length} Critical Assets ---`);
  for (const rel of criticalPaths) {
    const full = path.join(ASSETS_DIR, rel);
    const exists = fs.existsSync(full);
    if (!exists) {
      assert(false, `Spot check asset exists: ${rel}`, 'File not found');
      continue;
    }
    const stat = fs.statSync(full);
    const isNonEmpty = stat.size > 0;
    assert(isNonEmpty, `Spot check asset non-empty: ${rel} (${stat.size} bytes)`);

    // Verify PNG header
    const buf = Buffer.alloc(8);
    const fd = fs.openSync(full, 'r');
    fs.readSync(fd, buf, 0, 8, 0);
    fs.closeSync(fd);
    const isPng = buf.readUInt32BE(0) === 0x89504e47 && buf.readUInt32BE(4) === 0x0d0a1a0a;
    assert(isPng, `Valid PNG magic header: ${rel}`);
  }

  // 5. Exclusion Verification (ensure other_ archive was NOT unpacked)
  console.log(`\n--- Verifying Exclusion of other_ Archive ---`);
  const hugeArchiveMarker = path.join(ASSETS_DIR, 'other_其他素材3万多张');
  assert(!fs.existsSync(hugeArchiveMarker), 'Excluded archive directory is not present in target');

  // Verify total file count under assets/pixelsrpg is bounded (< 5000 files)
  let countOnDisk = 0;
  function countFiles(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        countFiles(path.join(dir, ent.name));
      } else {
        countOnDisk++;
      }
    }
  }
  countFiles(ASSETS_DIR);
  assert(countOnDisk >= 4230 && countOnDisk <= 4500, `Total file count bounded: ${countOnDisk} (expected 4,232 files)`);

  // 6. Build Script Compatibility Test
  console.log(`\n--- Testing Build Script Compatibility ---`);
  const testPublic = path.join(ROOT_DIR, '.test_public_build');
  try {
    fs.mkdirSync(testPublic, { recursive: true });
    fs.cpSync(ASSETS_DIR, path.join(testPublic, 'assets', 'pixelsrpg'), { recursive: true });
    assert(fs.existsSync(path.join(testPublic, 'assets', 'pixelsrpg', 'manifest.json')), 'fs.cpSync copies assets/pixelsrpg cleanly to public build');
    fs.rmSync(testPublic, { recursive: true, force: true });
  } catch (err) {
    assert(false, 'Build copy simulation failed', err.message);
  }

  console.log(`\n========================================`);
  console.log(`VERIFICATION RESULTS:`);
  console.log(`Passed: ${passedTests}`);
  console.log(`Failed: ${failedTests}`);
  console.log(`========================================`);

  if (failedTests > 0) {
    process.exit(1);
  }
}

verify().catch(err => {
  console.error('[FATAL]', err);
  process.exit(1);
});
