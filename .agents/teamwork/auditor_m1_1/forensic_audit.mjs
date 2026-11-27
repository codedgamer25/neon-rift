/**
 * forensic_audit.mjs
 * 
 * Forensic Auditor Independent Verification Script
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '../../..');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'pixelsrpg');
const MANIFEST_PATH = path.join(ASSETS_DIR, 'manifest.json');
const SCRATCH_DIR = path.join(ROOT_DIR, 'scratch', 'PixelSRPG-Forge');

const results = {
  totalFilesOnDisk: 0,
  pngFiles: 0,
  nonPngFiles: [],
  zeroByteFiles: [],
  invalidPngHeaders: [],
  invalidPngFooters: [],
  hashCounts: new Map(), // hash -> count
  manifestTotal: 0,
  manifestMismatches: [],
  orphanedFiles: [],
  missingManifestFiles: [],
  provenanceChecks: [],
  categories: {}
};

function getSha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

// 1. Recursive scan of assets/pixelsrpg
console.log('=== Step 1: Scanning all files in assets/pixelsrpg/ ===');

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const ent of entries) {
    const fullPath = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      scanDir(fullPath);
    } else {
      results.totalFilesOnDisk++;
      const relPath = path.relative(ASSETS_DIR, fullPath).replace(/\\/g, '/');
      const stat = fs.statSync(fullPath);
      
      if (stat.size === 0) {
        results.zeroByteFiles.push(relPath);
      }
      
      if (relPath === 'manifest.json') {
        continue;
      }
      
      const buf = fs.readFileSync(fullPath);
      const hash = getSha256(buf);
      results.hashCounts.set(hash, (results.hashCounts.get(hash) || 0) + 1);

      if (relPath.toLowerCase().endsWith('.png')) {
        results.pngFiles++;
        // Check magic header: 89 50 4E 47 0D 0A 1A 0A
        if (buf.length < 8 ||
            buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47 ||
            buf[4] !== 0x0d || buf[5] !== 0x0a || buf[6] !== 0x1a || buf[7] !== 0x0a) {
          results.invalidPngHeaders.push(relPath);
        }
        // Check IEND footer
        if (buf.length >= 12) {
          const iend = buf.subarray(buf.length - 12);
          if (iend.readUInt32BE(4) !== 0x49454e44) {
            results.invalidPngFooters.push(relPath);
          }
        } else {
          results.invalidPngFooters.push(relPath);
        }
      } else {
        results.nonPngFiles.push({ path: relPath, size: stat.size });
      }

      // Category breakdown
      const cat = relPath.split('/')[0];
      results.categories[cat] = (results.categories[cat] || 0) + 1;
    }
  }
}

scanDir(ASSETS_DIR);
console.log(`Total files found on disk: ${results.totalFilesOnDisk}`);
console.log(`PNG files: ${results.pngFiles}`);
console.log(`Non-PNG files (${results.nonPngFiles.length}):`, results.nonPngFiles);
console.log(`Zero-byte files: ${results.zeroByteFiles.length}`);
console.log(`Invalid PNG headers: ${results.invalidPngHeaders.length}`);
console.log(`Invalid PNG footers: ${results.invalidPngFooters.length}`);
console.log(`Unique file hashes: ${results.hashCounts.size}`);
console.log('Category distribution on disk:', results.categories);

// 2. Manifest Verification & Cross-check
console.log('\n=== Step 2: Manifest Verification ===');
if (!fs.existsSync(MANIFEST_PATH)) {
  console.error('[FATAL] manifest.json not found!');
  process.exit(1);
}

const manifestContent = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const manifestMap = new Map();
let countedManifestAssets = 0;

for (const [category, items] of Object.entries(manifestContent.assets || {})) {
  for (const item of items) {
    countedManifestAssets++;
    manifestMap.set(item.path, item);
    const fullPath = path.join(ASSETS_DIR, item.path);
    if (!fs.existsSync(fullPath)) {
      results.missingManifestFiles.push(item.path);
    } else {
      const stat = fs.statSync(fullPath);
      if (stat.size !== item.sizeBytes) {
        results.manifestMismatches.push({
          path: item.path,
          expected: item.sizeBytes,
          actual: stat.size
        });
      }
    }
  }
}

results.manifestTotal = countedManifestAssets;
console.log(`Manifest asset count: ${results.manifestTotal}`);
console.log(`Manifest summary total: ${manifestContent.summary?.totalAssets}`);
console.log('Manifest summary categories:', manifestContent.summary?.categories);
console.log(`Missing files referenced by manifest: ${results.missingManifestFiles.length}`);
console.log(`Size mismatches between manifest and disk: ${results.manifestMismatches.length}`);

// 3. Provenance Check: Direct comparison across ALL 9 archives + standalone files
console.log('\n=== Step 3: Provenance Bit-for-Bit Hash Verification ===');

function readZipEntries(zipPath) {
  const buf = fs.readFileSync(zipPath);
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error(`EOCD not found: ${zipPath}`);
  const count = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  let pos = cdOffset;
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const uncompSize = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOffset = buf.readUInt32LE(pos + 42);
    const nameBuf = buf.subarray(pos + 46, pos + 46 + nameLen);
    let name = nameBuf.toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;
    if (!name.endsWith('/')) {
      entries.push({ name, method, compSize, uncompSize, localOffset });
    }
  }
  return { buf, entries };
}

function extractEntry(buf, entry) {
  const lo = entry.localOffset;
  const nameLen = buf.readUInt16LE(lo + 26);
  const extraLen = buf.readUInt16LE(lo + 28);
  const dataOffset = lo + 30 + nameLen + extraLen;
  const rawData = buf.subarray(dataOffset, dataOffset + entry.compSize);
  if (entry.method === 0) return rawData;
  if (entry.method === 8) return zlib.inflateRawSync(rawData);
  throw new Error(`Unsupported compression method ${entry.method}`);
}

function findZipInScratch(filename) {
  let found = null;
  function search(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.name.startsWith('other_') || f.name.startsWith('.')) continue;
      const p = path.join(d, f.name);
      if (f.isDirectory()) {
        search(p);
        if (found) return;
      } else if (f.name === filename) {
        found = p;
        return;
      }
    }
  }
  search(SCRATCH_DIR);
  return found;
}

const sampleArchives = [
  {
    zip: 'weapons-MapleStory.zip',
    samples: [
      { zipSuffix: '001.png', target: 'weapons/001.png' },
      { zipSuffix: '100.png', target: 'weapons/100.png' },
      { zipSuffix: '500.png', target: 'weapons/500.png' },
      { zipSuffix: '727.png', target: 'weapons/727.png' },
      { zipSuffix: 'wq (1).png', target: 'weapons/wq (1).png' }
    ]
  },
  {
    zip: 'Skill_Icons-MapleStory.zip',
    samples: [
      { zipSuffix: '0001.png', target: 'skills/0001.png' },
      { zipSuffix: '0500.png', target: 'skills/0500.png' },
      { zipSuffix: '1000.png', target: 'skills/1000.png' },
      { zipSuffix: '1670.png', target: 'skills/1670.png' }
    ]
  },
  {
    zip: 'monster.zip',
    samples: [
      { zipSuffix: 'monster/AngryPig/Hit 1 (36x30).png', target: 'monsters/angry_pig/Hit 1 (36x30).png' },
      { zipSuffix: 'monster/Bat/Flying (46x30).png', target: 'monsters/bat/Flying (46x30).png' },
      { zipSuffix: 'monster/Ghost/Idle (44x30).png', target: 'monsters/ghost/Idle (44x30).png' },
      { zipSuffix: 'monster/Slime/Idle-Run (44x30).png', target: 'monsters/slime/Idle-Run (44x30).png' }
    ]
  },
  {
    zip: 'IconsPropsMonsters.zip',
    samples: [
      { zipSuffix: 'Main Characters/Ninja Frog/Idle (32x32).png', target: 'characters/ninja_frog/Idle (32x32).png' },
      { zipSuffix: 'Main Characters/Mask Dude/Run (32x32).png', target: 'characters/mask_dude/Run (32x32).png' },
      { zipSuffix: 'Menu/Buttons/Play.png', target: 'ui/buttons/Play.png' },
      { zipSuffix: 'Background/Blue.png', target: 'ui/backgrounds/Blue.png' },
      { zipSuffix: 'Items/Boxes/Box1/Break.png', target: 'ui/items/Boxes/Box1/Break.png' }
    ]
  },
  {
    zip: '2D Pixel Dungeon Asset Pack.zip',
    samples: [
      { zipSuffix: 'skeleton_v1_1.png', target: 'monsters/skeletons/skeleton1/v1/skeleton_v1_1.png' },
      { zipSuffix: 'Dungeon_Tileset.png', target: 'tilesets/dungeon/Dungeon_Tileset.png' },
      { zipSuffix: 'Dungeon_Character.png', target: 'characters/dungeon/Dungeon_Character.png' }
    ]
  },
  {
    zip: 'CleanCity.zip',
    samples: [
      { zipSuffix: 'Tilemap/Tilemap.png', target: 'tilesets/cleancity/Tilemap/Tilemap.png' }
    ]
  },
  {
    zip: 'Basement of a Thief.zip',
    samples: [
      { zipSuffix: 'tiles0.png', target: 'tilesets/thief_basement/tiles0.png' },
      { zipSuffix: 'GUI.png', target: 'ui/frames/GUI.png' }
    ]
  },
  {
    zip: 'FarmLife.zip',
    samples: [
      { zipSuffix: 'base_idle_strip9.png', target: 'characters/farmlife/base/base_idle_strip9.png' },
      { zipSuffix: 'base_attack_strip10.png', target: 'characters/farmlife/base/base_attack_strip10.png' }
    ]
  },
  {
    zip: 'Tiles-SandstoneDungeons.zip',
    samples: [
      { zipSuffix: 'Tiles-Door-packs.png', target: 'tilesets/sandstone/Tiles-Door-packs.png' }
    ]
  }
];

let provenanceMatches = 0;
let provenanceFails = 0;

for (const sa of sampleArchives) {
  let zipFile = findZipInScratch(sa.zip);
  if (!zipFile) {
    const basePart = sa.zip.replace('.zip', '').trim();
    function searchPartial(d) {
      for (const f of fs.readdirSync(d, { withFileTypes: true })) {
        if (f.name.startsWith('other_') || f.name.startsWith('.')) continue;
        const p = path.join(d, f.name);
        if (f.isDirectory()) {
          const res = searchPartial(p);
          if (res) return res;
        } else if (f.name.includes(basePart.slice(-8)) && f.name.endsWith('.zip')) {
          return p;
        }
      }
      return null;
    }
    zipFile = searchPartial(SCRATCH_DIR);
  }

  if (!zipFile) {
    console.error(`[WARN] Zip archive not found: ${sa.zip}`);
    provenanceFails++;
    continue;
  }
  
  const { buf, entries } = readZipEntries(zipFile);
  for (const sample of sa.samples) {
    const entry = entries.find(e => e.name.replace(/\\/g, '/').endsWith(sample.zipSuffix));
    if (!entry) {
      console.error(`[FAIL] Sample entry not found in zip ${sa.zip}: ${sample.zipSuffix}`);
      provenanceFails++;
      continue;
    }
    const uncompressedBuf = extractEntry(buf, entry);
    const zipEntryHash = getSha256(uncompressedBuf);
    
    const targetFile = path.join(ASSETS_DIR, sample.target);
    if (!fs.existsSync(targetFile)) {
      console.error(`[FAIL] Target extracted file missing: ${sample.target}`);
      provenanceFails++;
      continue;
    }
    
    const targetBuf = fs.readFileSync(targetFile);
    const targetHash = getSha256(targetBuf);
    
    if (zipEntryHash === targetHash) {
      provenanceMatches++;
      console.log(`[PROVENANCE-PASS] ${sample.target} matches ${path.basename(zipFile)} entry bit-for-bit (SHA256: ${zipEntryHash.substring(0, 16)}...)`);
    } else {
      provenanceFails++;
      console.error(`[PROVENANCE-FAIL] Hash mismatch for ${sample.target}! Zip: ${zipEntryHash} vs Disk: ${targetHash}`);
    }
  }
}

// Standalone files verification
const standaloneChecks = [
  { src: 'Terrain_地形地块/cave.png', target: 'tilesets/cave/cave.png' },
  { src: 'Interior_Decoration_室内装饰/Interior_1.png', target: 'tilesets/interior/Interior_1.png' },
  { src: 'Interior_Decoration_室内装饰/Interior_2.png', target: 'tilesets/interior/Interior_2.png' },
  { src: 'Weapons_武器装备/weapons-MapleStory-preview.png', target: 'weapons/preview.png' },
  { src: 'Skill_Icons_技能图标/Skill_Icons-MapleStory-preview.png', target: 'skills/preview.png' },
  { src: 'Skill_Icons_技能图标/Skill_Icons-MapleStory-preview_1.png', target: 'skills/preview_sheet.png' },
  { src: 'UI_Elements_界面元素/IconsPropsMonsters_preview.png', target: 'ui/preview.png' }
];

console.log('\n--- Checking Standalone Assets Provenance ---');
for (const sc of standaloneChecks) {
  const srcFile = path.join(SCRATCH_DIR, sc.src);
  const targetFile = path.join(ASSETS_DIR, sc.target);
  if (!fs.existsSync(srcFile) || !fs.existsSync(targetFile)) {
    console.error(`[FAIL] Standalone file missing: ${sc.src} or ${sc.target}`);
    provenanceFails++;
    continue;
  }
  const srcHash = getSha256(fs.readFileSync(srcFile));
  const targetHash = getSha256(fs.readFileSync(targetFile));
  if (srcHash === targetHash) {
    provenanceMatches++;
    console.log(`[PROVENANCE-PASS] Standalone ${sc.target} matches source ${path.basename(sc.src)} (SHA256: ${srcHash.substring(0, 16)}...)`);
  } else {
    provenanceFails++;
    console.error(`[PROVENANCE-FAIL] Hash mismatch for standalone ${sc.target}`);
  }
}

console.log(`\nProvenance checks across archives & standalones: ${provenanceMatches} passed, ${provenanceFails} failed`);

// Output summary object for report consumption
const summary = {
  totalFilesOnDisk: results.totalFilesOnDisk,
  pngFiles: results.pngFiles,
  nonPngFiles: results.nonPngFiles,
  zeroByteFiles: results.zeroByteFiles.length,
  invalidPngHeaders: results.invalidPngHeaders.length,
  invalidPngFooters: results.invalidPngFooters.length,
  uniqueHashes: results.hashCounts.size,
  manifestTotal: results.manifestTotal,
  missingManifestFiles: results.missingManifestFiles.length,
  manifestMismatches: results.manifestMismatches.length,
  provenanceMatches,
  provenanceFails,
  categories: results.categories
};

fs.writeFileSync(
  path.join(__dirname, 'audit_results.json'),
  JSON.stringify(summary, null, 2)
);

console.log('Audit summary written to audit_results.json');
if (results.zeroByteFiles.length > 0 || results.invalidPngHeaders.length > 0 || provenanceFails > 0 || results.missingManifestFiles.length > 0) {
  console.log('\nVERDICT: INTEGRITY VIOLATION');
  process.exit(1);
} else {
  console.log('\nVERDICT: CLEAN');
  process.exit(0);
}
