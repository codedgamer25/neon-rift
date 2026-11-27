import fs from 'fs';
import path from 'path';

const targetDir = 'c:\\Users\\HP\\Downloads\\neon-rift\\scratch\\PixelSRPG-Forge';

function getPngDimensions(buffer) {
  if (buffer.length < 24) return null;
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    return { width, height };
  }
  return null;
}

const stats = {
  totalFiles: 0,
  totalDirs: 0,
  byExt: {},
  byTopLevel: {},
  categories: {
    characters: [],
    buildings: [],
    terrain: [],
    ui: [],
    weapons: [],
    skillIcons: [],
    interior: [],
    assetPacks: [],
    other: [],
    audio: []
  }
};

function walk(dir, topLevel = '') {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git') continue;
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(targetDir, fullPath);
    if (entry.isDirectory()) {
      stats.totalDirs++;
      const currentTopLevel = topLevel || entry.name;
      walk(fullPath, currentTopLevel);
    } else {
      stats.totalFiles++;
      const ext = path.extname(entry.name).toLowerCase();
      stats.byExt[ext] = (stats.byExt[ext] || 0) + 1;
      const curTop = topLevel || 'root';
      stats.byTopLevel[curTop] = (stats.byTopLevel[curTop] || 0) + 1;

      const stat = fs.statSync(fullPath);
      let dims = null;
      if (ext === '.png') {
        try {
          const fd = fs.openSync(fullPath, 'r');
          const buf = Buffer.alloc(32);
          fs.readSync(fd, buf, 0, 32, 0);
          fs.closeSync(fd);
          dims = getPngDimensions(buf);
        } catch (e) {}
      }

      const item = {
        name: entry.name,
        relPath: relPath.replace(/\\/g, '/'),
        size: stat.size,
        ext,
        dims
      };

      if (curTop.includes('Character')) stats.categories.characters.push(item);
      else if (curTop.includes('Building')) stats.categories.buildings.push(item);
      else if (curTop.includes('Terrain')) stats.categories.terrain.push(item);
      else if (curTop.includes('UI')) stats.categories.ui.push(item);
      else if (curTop.includes('Weapon')) stats.categories.weapons.push(item);
      else if (curTop.includes('Skill_Icon')) stats.categories.skillIcons.push(item);
      else if (curTop.includes('Interior')) stats.categories.interior.push(item);
      else if (curTop.includes('Asset_Pack')) stats.categories.assetPacks.push(item);
      else if (curTop.includes('other')) stats.categories.other.push(item);
      
      if (['.wav', '.mp3', '.ogg'].includes(ext)) {
        stats.categories.audio.push(item);
      }
    }
  }
}

walk(targetDir);

// Summarize and print
console.log('Total files:', stats.totalFiles);
console.log('Total dirs:', stats.totalDirs);
console.log('By extension:', JSON.stringify(stats.byExt, null, 2));
console.log('By top-level folder:', JSON.stringify(stats.byTopLevel, null, 2));

fs.writeFileSync('c:\\Users\\HP\\Downloads\\neon-rift\\.agents\\teamwork\\explorer_survey_repo_1\\inventory_raw.json', JSON.stringify({
  summary: {
    totalFiles: stats.totalFiles,
    totalDirs: stats.totalDirs,
    byExt: stats.byExt,
    byTopLevel: stats.byTopLevel,
    audioCount: stats.categories.audio.length
  },
  categories: {
    characters: stats.categories.characters,
    buildings: stats.categories.buildings,
    terrain: stats.categories.terrain,
    ui: stats.categories.ui,
    weapons: stats.categories.weapons,
    skillIcons: stats.categories.skillIcons,
    interior: stats.categories.interior,
    assetPacks: stats.categories.assetPacks,
    audio: stats.categories.audio
    // omit 'other' from raw JSON if too huge, but let's check length
  },
  otherCount: stats.categories.other.length
}, null, 2));

console.log('Saved inventory_raw.json');
