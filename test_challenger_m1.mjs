/**
 * NEON RIFT — Milestone 1 Adversarial Challenger Suite
 * Comprehensive empirical stress-testing for Fantasy Pixel Tactics Asset Ingestion.
 */

import fs from 'node:fs';
import path from 'node:path';

const TARGET_DIR = path.resolve('assets/pixelsrpg');
const MANIFEST_PATH = path.join(TARGET_DIR, 'manifest.json');

console.log('====================================================');
console.log('  MILESTONE 1 ADVERSARIAL CHALLENGER TEST SUITE     ');
console.log('====================================================');

let testsPassed = 0;
let testsFailed = 0;
const failures = [];
const warnings = [];

function assert(condition, message) {
  if (condition) {
    testsPassed++;
  } else {
    testsFailed++;
    failures.push(message);
    console.error(`  [FAIL] ${message}`);
  }
}

function warn(message) {
  warnings.push(message);
  console.warn(`  [WARN] ${message}`);
}

// ----------------------------------------------------
// Step 1: Manifest Schema & JSON Validity
// ----------------------------------------------------
console.log('\n--- 1. MANIFEST SCHEMA & SYNTAX PROBING ---');
assert(fs.existsSync(MANIFEST_PATH), 'manifest.json exists on disk');

let manifest;
try {
  const content = fs.readFileSync(MANIFEST_PATH, 'utf8');
  manifest = JSON.parse(content);
  assert(true, 'manifest.json parses as valid JSON');
} catch (err) {
  assert(false, `manifest.json failed to parse: ${err.message}`);
}

if (manifest) {
  assert(typeof manifest.summary === 'object' && manifest.summary !== null, 'manifest contains summary object');
  assert(typeof manifest.summary.totalAssets === 'number', 'summary.totalAssets is a number');
  assert(typeof manifest.summary.totalSizeBytes === 'number', 'summary.totalSizeBytes is a number');
  assert(typeof manifest.assets === 'object' && manifest.assets !== null, 'manifest.assets is an object of categories');
}

// ----------------------------------------------------
// Step 2: Full Disk Walk & Non-Asset File Detection
// ----------------------------------------------------
console.log('\n--- 2. FULL DISK WALK & FILE ANOMALY DETECTION ---');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const item of list) {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      results = results.concat(walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

const allDiskFiles = walk(TARGET_DIR);
console.log(`Discovered ${allDiskFiles.length} total files under ${TARGET_DIR}`);

// Check for stray archives (.zip, .rar, .tar, .7z)
const strayArchives = allDiskFiles.filter(f => /\.(zip|rar|tar|gz|7z)$/i.test(f));
assert(strayArchives.length === 0, `No compressed archives left in target dir (found: ${strayArchives.length})`);

// Check for 0-byte files
const zeroByteFiles = allDiskFiles.filter(f => fs.statSync(f).size === 0);
assert(zeroByteFiles.length === 0, `No 0-byte files on disk (found: ${zeroByteFiles.length})`);
if (zeroByteFiles.length > 0) {
  console.error('Zero byte files:', zeroByteFiles.slice(0, 5));
}

// Non-PNG files (excluding manifest.json)
const nonPngAssets = allDiskFiles.filter(f => {
  const rel = path.relative(TARGET_DIR, f).replace(/\\/g, '/');
  return rel !== 'manifest.json' && !f.toLowerCase().endsWith('.png');
});
console.log(`Non-PNG asset count: ${nonPngAssets.length}`);
if (nonPngAssets.length > 0) {
  warn(`Found non-PNG asset on disk: ${nonPngAssets.map(f => path.relative(TARGET_DIR, f)).join(', ')}`);
}

// ----------------------------------------------------
// Step 3: 100% PNG Magic Bytes & Chunk Validation
// ----------------------------------------------------
console.log('\n--- 3. 100% PNG MAGIC BYTES & CHUNK VALIDATION ---');
const pngFiles = allDiskFiles.filter(f => f.toLowerCase().endsWith('.png'));
console.log(`Validating headers and chunks across ALL ${pngFiles.length} PNG files...`);

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
const IEND_BYTES = Buffer.from([0x49, 0x45, 0x4E, 0x44]); // 'IEND'

let magicFailures = 0;
let ihdrFailures = 0;
let iendFailures = 0;
const corruptFiles = [];

for (const filePath of pngFiles) {
  const fd = fs.openSync(filePath, 'r');
  const buffer = Buffer.alloc(32);
  fs.readSync(fd, buffer, 0, 32, 0);

  // Magic bytes
  if (!buffer.subarray(0, 8).equals(PNG_MAGIC)) {
    magicFailures++;
    corruptFiles.push({ file: filePath, reason: 'Invalid PNG magic bytes' });
    fs.closeSync(fd);
    continue;
  }

  // IHDR chunk check (bytes 12..16 must be 'IHDR')
  const chunkType = buffer.toString('ascii', 12, 16);
  if (chunkType !== 'IHDR') {
    ihdrFailures++;
    corruptFiles.push({ file: filePath, reason: `Missing IHDR chunk (got: ${chunkType})` });
    fs.closeSync(fd);
    continue;
  }

  // Dimensions
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width === 0 || height === 0) {
    ihdrFailures++;
    corruptFiles.push({ file: filePath, reason: `Invalid dimensions: ${width}x${height}` });
    fs.closeSync(fd);
    continue;
  }

  // Read end of file for IEND chunk (last 12 bytes: 4 len + 4 'IEND' + 4 CRC)
  const stat = fs.fstatSync(fd);
  const endBuffer = Buffer.alloc(12);
  fs.readSync(fd, endBuffer, 0, 12, Math.max(0, stat.size - 12));
  fs.closeSync(fd);

  if (!endBuffer.subarray(4, 8).equals(IEND_BYTES)) {
    iendFailures++;
    corruptFiles.push({ file: filePath, reason: 'Truncated PNG: Missing IEND footer' });
  }
}

assert(magicFailures === 0, `All ${pngFiles.length} PNGs have valid magic bytes (failures: ${magicFailures})`);
assert(ihdrFailures === 0, `All ${pngFiles.length} PNGs have valid IHDR chunks (failures: ${ihdrFailures})`);
assert(iendFailures === 0, `All ${pngFiles.length} PNGs have valid IEND footers (failures: ${iendFailures})`);

if (corruptFiles.length > 0) {
  console.error('Corrupt files summary:', corruptFiles.slice(0, 10));
}

// ----------------------------------------------------
// Step 4: Bidirectional Manifest Parity & Metadata Accuracy
// ----------------------------------------------------
console.log('\n--- 4. BIDIRECTIONAL MANIFEST PARITY & METADATA ACCURACY ---');

const manifestAssets = [];
const manifestAssetMap = new Map();
let totalCategoryCount = 0;

for (const [category, items] of Object.entries(manifest.assets)) {
  assert(Array.isArray(items), `Category '${category}' is an array`);
  const reportedCount = manifest.summary.categories[category];
  assert(reportedCount === items.length, `Summary count for '${category}' (${reportedCount}) matches array length (${items.length})`);
  totalCategoryCount += items.length;

  for (const item of items) {
    manifestAssets.push(item);
    manifestAssetMap.set(item.path, item);
  }
}

assert(totalCategoryCount === manifest.summary.totalAssets, `Sum of categories (${totalCategoryCount}) equals manifest.summary.totalAssets (${manifest.summary.totalAssets})`);

// Check Manifest -> Disk: Every manifest asset exists on disk and matches size/IHDR
let manifestDiskMisses = 0;
let sizeMismatches = 0;
let dimensionMismatches = 0;
const casingMismatches = [];

for (const item of manifestAssets) {
  const diskPath = path.join(TARGET_DIR, item.path);
  if (!fs.existsSync(diskPath)) {
    manifestDiskMisses++;
    continue;
  }
  
  // Realpath canonical casing check
  const realNative = fs.realpathSync.native(diskPath);
  const realRel = path.relative(TARGET_DIR, realNative).replaceAll('\\', '/');
  if (realRel !== item.path) {
    casingMismatches.push({
      manifestPath: item.path,
      canonicalDiskPath: realRel
    });
  }

  const stat = fs.statSync(diskPath);
  if (stat.size !== item.sizeBytes) {
    sizeMismatches++;
  }
  
  if (diskPath.toLowerCase().endsWith('.png')) {
    const fd = fs.openSync(diskPath, 'r');
    const b = Buffer.alloc(24);
    fs.readSync(fd, b, 0, 24, 0);
    fs.closeSync(fd);
    const w = b.readUInt32BE(16);
    const h = b.readUInt32BE(20);
    if (w !== item.width || h !== item.height) {
      dimensionMismatches++;
    }
  }
}

assert(manifestDiskMisses === 0, `All ${manifestAssets.length} manifest entries exist on disk (misses: ${manifestDiskMisses})`);
assert(sizeMismatches === 0, `All manifest file sizes match disk sizes (mismatches: ${sizeMismatches})`);
assert(dimensionMismatches === 0, `All manifest dimensions match PNG IHDR dimensions (mismatches: ${dimensionMismatches})`);

console.log(`Canonical casing mismatches between manifest and disk: ${casingMismatches.length}`);
if (casingMismatches.length > 0) {
  for (const m of casingMismatches) {
    warn(`Case mismatch: manifest says "${m.manifestPath}", but disk is "${m.canonicalDiskPath}"`);
  }
}

// Check Disk -> Manifest: Every file on disk is in manifest
const diskRelativePaths = allDiskFiles
  .map(f => path.relative(TARGET_DIR, f).replaceAll('\\', '/'))
  .filter(f => f !== 'manifest.json');

const unmanifestedFiles = diskRelativePaths.filter(f => !manifestAssetMap.has(f));
console.log(`Unmanifested files count: ${unmanifestedFiles.length}`);
if (unmanifestedFiles.length > 0) {
  console.log('Unmanifested files:', unmanifestedFiles);
  warn(`Found ${unmanifestedFiles.length} files on disk not indexed in manifest.json: ${unmanifestedFiles.join(', ')}`);
}

// ----------------------------------------------------
// Step 5: Special Characters, URL & Path Portability
// ----------------------------------------------------
console.log('\n--- 5. SPECIAL CHARACTERS & URL PORTABILITY ---');

let backslashCount = 0;
let spaceCount = 0;
let parenCount = 0;
let urlMismatchCount = 0;

for (const item of manifestAssets) {
  if (item.path.includes('\\')) backslashCount++;
  if (item.path.includes(' ')) spaceCount++;
  if (item.path.includes('(') || item.path.includes(')')) parenCount++;
  
  // Verify URL construction
  const expectedUrl = `/assets/pixelsrpg/${item.path}`;
  if (item.url !== expectedUrl) {
    urlMismatchCount++;
  }
}

assert(backslashCount === 0, `Manifest paths use forward slashes strictly (backslashes: ${backslashCount})`);
assert(urlMismatchCount === 0, `Manifest urls match standard format (mismatches: ${urlMismatchCount})`);
console.log(`Assets containing spaces: ${spaceCount}`);
console.log(`Assets containing parentheses: ${parenCount}`);

// Verify case collisions
const lowerMap = new Map();
let caseCollisions = 0;
for (const f of diskRelativePaths) {
  const lower = f.toLowerCase();
  if (lowerMap.has(lower)) {
    caseCollisions++;
    console.error(`Case collision: "${lowerMap.get(lower)}" vs "${f}"`);
  } else {
    lowerMap.set(lower, f);
  }
}
assert(caseCollisions === 0, `No case-sensitivity collisions on disk (collisions: ${caseCollisions})`);

// ----------------------------------------------------
// Step 6: Exclusion of 'other_其他素材3万多张'
// ----------------------------------------------------
console.log('\n--- 6. VERIFICATION OF EXCLUDED ARCHIVE (other_) ---');

const otherMatches = allDiskFiles.filter(f => {
  return f.includes('other_') || f.includes('其他素材') || f.includes('xs004') || f.includes('31000');
});
assert(otherMatches.length === 0, `Zero files from 'other_' archive exist in assets (found: ${otherMatches.length})`);

// Check total size to ensure 31k archive (100+ MB) did not leak
const totalSizeOnDisk = allDiskFiles.reduce((acc, f) => acc + fs.statSync(f).size, 0);
const totalSizeMB = (totalSizeOnDisk / (1024 * 1024)).toFixed(2);
console.log(`Total size of assets/pixelsrpg on disk: ${totalSizeMB} MB`);
assert(totalSizeOnDisk < 50 * 1024 * 1024, `Asset footprint is lean (<50MB, actual: ${totalSizeMB} MB)`);
// ----------------------------------------------------
// Step 7: HTTP Static Serving & Browser URL Verification
// ----------------------------------------------------
console.log('\n--- 7. HTTP STATIC SERVING & BROWSER URL VERIFICATION ---');

import http from 'node:http';
import express from 'express';

const app = express();
app.use(express.static(path.resolve('.')));

const server = http.createServer(app);
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;
console.log(`Ephemeral Express test server running on ${baseUrl}`);

async function httpGet(subPath) {
  return new Promise((resolve, reject) => {
    http.get(`${baseUrl}${subPath}`, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks)
        });
      });
    }).on('error', reject);
  });
}

// 7.1 Manifest serving
const manifestRes = await httpGet('/assets/pixelsrpg/manifest.json');
assert(manifestRes.statusCode === 200, `GET /assets/pixelsrpg/manifest.json returns 200 (got ${manifestRes.statusCode})`);
assert(manifestRes.headers['content-type'].includes('json'), `manifest.json served with json content-type (${manifestRes.headers['content-type']})`);

// 7.2 Sample URLs from all 6 categories
const samplePaths = [
  'characters/ninja_frog/Run (32x32).png',
  'monsters/bat/Idle (46x30).png',
  'tilesets/dungeon/Dungeon_Tileset.png',
  'ui/buttons/Play.png',
  'weapons/001.png',
  'skills/0001.png'
];

for (const p of samplePaths) {
  const encodedUrl = `/assets/pixelsrpg/${encodeURI(p)}`;
  const res = await httpGet(encodedUrl);
  assert(res.statusCode === 200, `GET ${encodedUrl} returns 200`);
  assert(res.headers['content-type'] === 'image/png', `GET ${encodedUrl} has image/png content-type`);
  assert(res.body.subarray(0, 8).equals(PNG_MAGIC), `GET ${encodedUrl} delivers valid PNG binary payload`);
}

// 7.3 Raw spaces and parentheses
const rawSpaceRes = await httpGet('/assets/pixelsrpg/characters/ninja_frog/Idle (32x32).png');
assert(rawSpaceRes.statusCode === 200, 'GET /assets/pixelsrpg/characters/ninja_frog/Idle (32x32).png with raw spaces returns 200');

server.close();

// ----------------------------------------------------
// Step 8: Build Copy & Deployment Portability Simulation
// ----------------------------------------------------
console.log('\n--- 8. BUILD COPY SIMULATION (Vercel static build) ---');
const testDistDir = path.resolve('.test_pixelsrpg_dist_tmp');
try {
  if (fs.existsSync(testDistDir)) {
    fs.rmSync(testDistDir, { recursive: true, force: true });
  }
  fs.mkdirSync(testDistDir, { recursive: true });
  fs.cpSync(TARGET_DIR, path.join(testDistDir, 'pixelsrpg'), { recursive: true });
  
  const copiedFiles = walk(path.join(testDistDir, 'pixelsrpg'));
  assert(copiedFiles.length === allDiskFiles.length, `fs.cpSync preserved exact file count (${copiedFiles.length} === ${allDiskFiles.length})`);
} finally {
  if (fs.existsSync(testDistDir)) {
    fs.rmSync(testDistDir, { recursive: true, force: true });
  }
}

// ----------------------------------------------------
// Summary
// ----------------------------------------------------
console.log('\n====================================================');
console.log(`CHALLENGER RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED, ${warnings.length} WARNINGS`);
console.log('====================================================');

if (testsFailed > 0) {
  console.error('\nFailures:');
  failures.forEach(f => console.error(`  - ${f}`));
  process.exit(1);
} else {
  console.log('\nAll empirical challenger tests PASSED.');
  if (warnings.length > 0) {
    console.log('Warnings noted:');
    warnings.forEach(w => console.log(`  * ${w}`));
  }
  process.exit(0);
}
