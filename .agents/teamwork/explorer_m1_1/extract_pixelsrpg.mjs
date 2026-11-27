/**
 * extract_pixelsrpg.mjs
 * 
 * Milestone 1 (R1: Asset Ingestion & Organization)
 * High-performance, zero-dependency Node.js extraction script for PixelSRPG-Forge.
 * 
 * Features:
 * - Pure Node.js (fs, path, zlib), zero npm package dependencies.
 * - Extracts 9 curated zip archives and 7 standalone assets into assets/pixelsrpg/.
 * - Explicitly excludes 'other_其他素材3万多张' (31,000+ files / 58MB) to preserve repo and Vercel limits.
 * - Parses PNG IHDR dimensions (width, height) and frame counts in memory.
 * - Produces assets/pixelsrpg/manifest.json with complete metadata catalog.
 * - Supports --dry-run flag for safe validation.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Project root: neon-rift/
const ROOT_DIR = path.resolve(__dirname, '../../..');
const SCRATCH_REPO = path.join(ROOT_DIR, 'scratch', 'PixelSRPG-Forge');
const TARGET_DIR = path.join(ROOT_DIR, 'assets', 'pixelsrpg');

const isDryRun = process.argv.includes('--dry-run');

/**
 * Reads central directory entries from a zip archive buffer.
 */
function readZipEntries(zipPath) {
  const buf = fs.readFileSync(zipPath);
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) {
    throw new Error(`EOCD record not found in zip archive: ${zipPath}`);
  }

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

/**
 * Extracts uncompressed buffer for a zip entry.
 */
function extractEntry(buf, entry) {
  const lo = entry.localOffset;
  if (buf.readUInt32LE(lo) !== 0x04034b50) {
    throw new Error(`Local file header signature mismatch for entry: ${entry.name}`);
  }
  const nameLen = buf.readUInt16LE(lo + 26);
  const extraLen = buf.readUInt16LE(lo + 28);
  const dataOffset = lo + 30 + nameLen + extraLen;
  const rawData = buf.subarray(dataOffset, dataOffset + entry.compSize);

  if (entry.method === 0) {
    return rawData;
  } else if (entry.method === 8) {
    return zlib.inflateRawSync(rawData);
  } else {
    throw new Error(`Unsupported compression method ${entry.method} for entry: ${entry.name}`);
  }
}

/**
 * Parses PNG image dimensions from IHDR chunk.
 */
function parsePngDimensions(buf) {
  if (buf.length < 24) return null;
  // PNG Magic: 0x89 50 4E 47 0D 0A 1A 0A
  if (buf.readUInt32BE(0) !== 0x89504e47 || buf.readUInt32BE(4) !== 0x0d0a1a0a) {
    return null;
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20)
  };
}

/**
 * Infers animation frame layout and counts.
 */
function inferFrames(filename, width, height) {
  const sizeMatch = filename.match(/\((\d+)x(\d+)\)/);
  if (sizeMatch) {
    const fw = parseInt(sizeMatch[1], 10);
    const fh = parseInt(sizeMatch[2], 10);
    const count = fw > 0 ? Math.floor(width / fw) : 1;
    return { frameWidth: fw, frameHeight: fh, frameCount: count };
  }

  const stripMatch = filename.match(/strip(\d+)/i);
  if (stripMatch) {
    const count = parseInt(stripMatch[1], 10);
    const fw = count > 0 ? Math.floor(width / count) : width;
    return { frameWidth: fw, frameHeight: height, frameCount: count };
  }

  return { frameWidth: width, frameHeight: height, frameCount: 1 };
}

/**
 * Maps source archive and internal entry name to clean destination path.
 */
function getDestinationPath(sourceZipName, entryName) {
  const norm = entryName.replace(/\\/g, '/');
  const base = path.basename(norm);
  const ext = path.extname(norm).toLowerCase();
  if (ext !== '.png' && ext !== '.jpg') return null;

  // 1. IconsPropsMonsters.zip
  if (sourceZipName.includes('IconsPropsMonsters')) {
    if (norm.includes('Main Characters/Ninja Frog/')) return 'characters/ninja_frog/' + base;
    if (norm.includes('Main Characters/Mask Dude/')) return 'characters/mask_dude/' + base;
    if (norm.includes('Main Characters/Pink Man/')) return 'characters/pink_man/' + base;
    if (norm.includes('Main Characters/Virtual Guy/')) return 'characters/virtual_guy/' + base;
    if (norm.includes('Main Characters/Appearing') || norm.includes('Main Characters/Desappearing')) return 'characters/vfx/' + base;
    if (norm.includes('Menu/Buttons/')) return 'ui/buttons/' + base;
    if (norm.includes('Menu/Levels/')) return 'ui/levels/' + base;
    if (norm.includes('Menu/Text/')) return 'ui/text/' + base;
    if (norm.includes('Background/')) return 'ui/backgrounds/' + base;
    if (norm.includes('Traps/')) {
      const parts = norm.split('Traps/')[1].split('/');
      return 'ui/traps/' + parts.join('/');
    }
    if (norm.includes('Items/')) {
      const parts = norm.split('Items/')[1].split('/');
      return 'ui/items/' + parts.join('/');
    }
    if (norm.includes('Terrain/')) return 'tilesets/misc_terrain/' + base;
    if (norm.includes('Other/')) return 'ui/other/' + base;
    return 'ui/misc/' + base;
  }

  // 2. monster.zip
  if (sourceZipName.includes('monster.zip')) {
    const parts = norm.split('/');
    const monsterName = parts[1] ? parts[1].replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase() : 'unknown';
    const sub = parts.slice(2).join('/');
    return 'monsters/' + monsterName + '/' + (sub || base);
  }

  // 3. 2D Pixel Dungeon Asset Pack.zip
  if (sourceZipName.includes('2D Pixel Dungeon')) {
    if (norm.includes('Character_animation/monsters_idle/')) {
      return 'monsters/skeletons/' + norm.split('monsters_idle/')[1];
    }
    if (norm.includes('Character_animation/priests_idle/')) {
      return 'characters/dungeon/priests/' + norm.split('priests_idle/')[1];
    }
    if (norm.includes('Dungeon_Character')) {
      return 'characters/dungeon/' + base;
    }
    if (norm.includes('interface/')) {
      return 'ui/interface/' + base;
    }
    if (norm.includes('items and trap_animation/')) {
      return 'ui/traps/' + norm.split('items and trap_animation/')[1];
    }
    if (norm.includes('Animated props/')) {
      return 'tilesets/dungeon/props/' + norm.split('Animated props/')[1];
    }
    if (norm.includes('Dungeon_Tileset') || norm.includes('demonstration')) {
      return 'tilesets/dungeon/' + base;
    }
    return 'tilesets/dungeon/' + base;
  }

  // 4. Tiles-SandstoneDungeons.zip
  if (sourceZipName.includes('Tiles-SandstoneDungeons')) {
    if (norm.includes('Characters-part-')) return 'characters/sandstone/' + base;
    return 'tilesets/sandstone/' + base;
  }

  // 5. CleanCity.zip
  if (sourceZipName.includes('CleanCity')) {
    const parts = norm.split('/');
    if (parts[0] === 'AnimatedTiles') {
      return 'tilesets/cleancity/animated/' + parts.slice(1).join('/');
    }
    return 'tilesets/cleancity/' + norm;
  }

  // 6. Basement of a Thief.zip
  if (sourceZipName.includes('Basement of a Thief')) {
    if (base.toLowerCase() === 'gui.png') return 'ui/frames/GUI.png';
    return 'tilesets/thief_basement/' + base;
  }

  // 7. weapons-MapleStory.zip
  if (sourceZipName.includes('weapons-MapleStory')) {
    return 'weapons/' + base;
  }

  // 8. Skill_Icons-MapleStory.zip
  if (sourceZipName.includes('Skill_Icons-MapleStory')) {
    return 'skills/' + base;
  }

  // 9. FarmLife.zip
  if (sourceZipName.includes('FarmLife')) {
    if (base.startsWith('base_')) return 'characters/farmlife/base/' + base;
    if (base.startsWith('hair_')) return 'characters/farmlife/hair/' + base;
    if (base.includes('Tileset') || base.includes('BUILDINGS')) return 'tilesets/farmlife/' + base;
    if (base.includes('UI')) return 'ui/frames/' + base;
    return 'characters/farmlife/misc/' + base;
  }

  return 'misc/' + base;
}

async function main() {
  console.log(`=== Fantasy Pixel Tactics Asset Ingestion Pipeline ===`);
  console.log(`Mode: ${isDryRun ? 'DRY RUN (no files written)' : 'LIVE EXTRACTION'}`);
  console.log(`Source Repo: ${SCRATCH_REPO}`);
  console.log(`Target Dir:  ${TARGET_DIR}\n`);

  if (!fs.existsSync(SCRATCH_REPO)) {
    throw new Error(`Scratch repository directory not found: ${SCRATCH_REPO}`);
  }

  // Curated zip files
  const zipFiles = [
    'UI_Elements_界面元素/IconsPropsMonsters.zip',
    'Characters_角色人物/monster.zip',
    'Asset_Packs_素材套图/2D Pixel Dungeon Asset Pack.zip',
    'Buildings_建筑场景/Tiles-SandstoneDungeons.zip',
    'Asset_Packs_素材套图/CleanCity.zip',
    'Asset_Packs_素材套图/Basement of a Thief.zip',
    'Weapons_武器装备/weapons-MapleStory.zip',
    'Skill_Icons_技能图标/Skill_Icons-MapleStory.zip'
  ];

  // Dynamically resolve FarmLife zip (handles unicode zero-width space in filename)
  const assetPacksDir = path.join(SCRATCH_REPO, 'Asset_Packs_素材套图');
  for (const f of fs.readdirSync(assetPacksDir)) {
    if (f.includes('FarmLife') && f.endsWith('.zip')) {
      zipFiles.push(path.join('Asset_Packs_素材套图', f));
      break;
    }
  }

  // Standalone files to ingest directly
  const standaloneFiles = [
    { src: 'Terrain_地形地块/cave.png', dest: 'tilesets/cave/cave.png' },
    { src: 'Interior_Decoration_室内装饰/Interior_1.png', dest: 'tilesets/interior/Interior_1.png' },
    { src: 'Interior_Decoration_室内装饰/Interior_2.png', dest: 'tilesets/interior/Interior_2.png' },
    { src: 'Weapons_武器装备/weapons-MapleStory-preview.png', dest: 'weapons/preview.png' },
    { src: 'Skill_Icons_技能图标/Skill_Icons-MapleStory-preview.png', dest: 'skills/preview.png' },
    { src: 'Skill_Icons_技能图标/Skill_Icons-MapleStory-preview_1.png', dest: 'skills/preview_sheet.png' },
    { src: 'UI_Elements_界面元素/IconsPropsMonsters_preview.png', dest: 'ui/preview.png' }
  ];

  const manifest = {
    name: 'Fantasy Pixel Tactics (PixelSRPG-Forge) Asset Library',
    version: '1.0.0',
    generatedAt: new Date().toISOString(),
    summary: {
      totalAssets: 0,
      totalSizeBytes: 0,
      categories: {}
    },
    assets: {
      characters: [],
      monsters: [],
      tilesets: [],
      ui: [],
      weapons: [],
      skills: []
    }
  };

  const collisionMap = new Map();
  let extractedCount = 0;
  let totalBytes = 0;

  // Process standalone files
  console.log(`Processing ${standaloneFiles.length} standalone assets...`);
  for (const item of standaloneFiles) {
    const srcPath = path.join(SCRATCH_REPO, item.src);
    if (!fs.existsSync(srcPath)) {
      console.warn(`[WARN] Standalone file missing: ${srcPath}`);
      continue;
    }
    const buf = fs.readFileSync(srcPath);
    const dims = parsePngDimensions(buf) || { width: 0, height: 0 };
    const frames = inferFrames(path.basename(item.dest), dims.width, dims.height);
    const cat = item.dest.split('/')[0];

    const destPath = path.join(TARGET_DIR, item.dest);
    if (!isDryRun) {
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, buf);
    }

    collisionMap.set(item.dest, item.src);
    extractedCount++;
    totalBytes += buf.length;
    manifest.summary.categories[cat] = (manifest.summary.categories[cat] || 0) + 1;

    if (manifest.assets[cat]) {
      manifest.assets[cat].push({
        id: path.basename(item.dest, path.extname(item.dest)),
        name: path.basename(item.dest),
        path: item.dest.replace(/\\/g, '/'),
        url: `/assets/pixelsrpg/${item.dest.replace(/\\/g, '/')}`,
        width: dims.width,
        height: dims.height,
        frameWidth: frames.frameWidth,
        frameHeight: frames.frameHeight,
        frameCount: frames.frameCount,
        sizeBytes: buf.length
      });
    }
  }

  // Process zip archives
  for (const relZip of zipFiles) {
    const fullZip = path.join(SCRATCH_REPO, relZip);
    const zipBase = path.basename(relZip);
    console.log(`Ingesting archive: ${zipBase}...`);

    const { buf: zipBuf, entries } = readZipEntries(fullZip);
    let countInZip = 0;

    for (const entry of entries) {
      const destRel = getDestinationPath(zipBase, entry.name);
      if (!destRel) continue;

      if (collisionMap.has(destRel)) {
        throw new Error(`Path collision detected: ${destRel} already extracted from ${collisionMap.get(destRel)}`);
      }
      collisionMap.set(destRel, `${zipBase}::${entry.name}`);

      const data = extractEntry(zipBuf, entry);
      const dims = parsePngDimensions(data) || { width: 0, height: 0 };
      const frames = inferFrames(path.basename(destRel), dims.width, dims.height);
      const cat = destRel.split('/')[0];

      const destPath = path.join(TARGET_DIR, destRel);
      if (!isDryRun) {
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.writeFileSync(destPath, data);
      }

      extractedCount++;
      countInZip++;
      totalBytes += data.length;
      manifest.summary.categories[cat] = (manifest.summary.categories[cat] || 0) + 1;

      if (manifest.assets[cat]) {
        manifest.assets[cat].push({
          id: path.basename(destRel, path.extname(destRel)),
          name: path.basename(destRel),
          path: destRel.replace(/\\/g, '/'),
          url: `/assets/pixelsrpg/${destRel.replace(/\\/g, '/')}`,
          width: dims.width,
          height: dims.height,
          frameWidth: frames.frameWidth,
          frameHeight: frames.frameHeight,
          frameCount: frames.frameCount,
          sizeBytes: data.length
        });
      }
    }
    console.log(`  -> Extracted ${countInZip} assets from ${zipBase}`);
  }

  manifest.summary.totalAssets = extractedCount;
  manifest.summary.totalSizeBytes = totalBytes;

  if (!isDryRun) {
    const manifestPath = path.join(TARGET_DIR, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    console.log(`\nWrote inventory manifest to: ${manifestPath}`);
  }

  console.log(`\n========================================`);
  console.log(`INGESTION SUMMARY:`);
  console.log(`Total Extracted Assets: ${extractedCount}`);
  console.log(`Total Uncompressed Size: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Categories:`);
  for (const [cat, cnt] of Object.entries(manifest.summary.categories)) {
    console.log(`  - ${cat}: ${cnt} files`);
  }
  console.log(`========================================\n`);
}

main().catch(err => {
  console.error('[FATAL ERROR]', err);
  process.exit(1);
});
