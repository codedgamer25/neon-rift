import assert from 'assert';

// Mock browser environment
global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.MutationObserver = class { observe() {} disconnect() {} };

function makeMockCanvas(w = 16, h = 16) {
  const operations = [];
  return {
    width: w,
    height: h,
    style: {},
    operations,
    addEventListener() {},
    removeEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: w, height: h }; },
    getContext(type) {
      return {
        canvas: { width: w, height: h },
        operations,
        globalCompositeOperation: 'source-over',
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        globalAlpha: 1.0,
        fillRect(x, y, width, height) { operations.push({ op: 'fillRect', x, y, width, height, fillStyle: this.fillStyle }); },
        strokeRect(x, y, width, height) { operations.push({ op: 'strokeRect', x, y, width, height }); },
        clearRect(x, y, width, height) { operations.push({ op: 'clearRect', x, y, width, height }); },
        drawImage(img, ...args) { operations.push({ op: 'drawImage', img, args }); },
        beginPath() { operations.push({ op: 'beginPath' }); },
        moveTo(x, y) { operations.push({ op: 'moveTo', x, y }); },
        lineTo(x, y) { operations.push({ op: 'lineTo', x, y }); },
        closePath() { operations.push({ op: 'closePath' }); },
        arc(x, y, r, sa, ea) { operations.push({ op: 'arc', x, y, r, sa, ea }); },
        stroke() { operations.push({ op: 'stroke' }); },
        fill() { operations.push({ op: 'fill' }); },
        save() { operations.push({ op: 'save' }); },
        restore() { operations.push({ op: 'restore' }); },
        translate(x, y) { operations.push({ op: 'translate', x, y }); },
        scale(sx, sy) { operations.push({ op: 'scale', sx, sy }); },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        measureText(text) { return { width: (text || '').length * 5 }; },
        fillText(text, x, y) { operations.push({ op: 'fillText', text, x, y }); }
      };
    }
  };
}

global.document = {
  readyState: 'complete',
  addEventListener() {},
  querySelectorAll() { return []; },
  getElementById(id) { return makeMockCanvas(480, 270); },
  querySelector() { return { style: {} }; },
  createElement(tag) { return makeMockCanvas(16, 16); }
};
global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

// Load core engine
await import('../../../assets/index-BoreHQCk.js');

console.log('--- Prototype Test: Registering Area 4 & Area 5 ---');

// Mock World Extension logic
const NR = global.NR;
NR.pixelsrpg = NR.pixelsrpg || {};
NR.pixelsrpg.world = {
  init() {
    // 1. Register Areas
    const cryptArea = {
      name: "ANCIENT CRYPT",
      short: "CRYPT",
      full: "AREA 4: ANCIENT CRYPT & SANDSTONE DUNGEONS",
      theme: 3,
      music: "crypt",
      tier: 4,
      stages: 3,
      sub: "SARCOPHAGI, DUNGEON SPIKES, AND ANCIENT GUARDIANS",
      pool: ["crawler", "heavy", "drone", "turret"]
    };

    const outpostArea = {
      name: "CLEANCITY OUTPOST",
      short: "OUTPOST",
      full: "HUB: CLEANCITY OUTPOST",
      theme: 4,
      music: "city",
      tier: 1,
      stages: 1,
      sub: "SAFE HAVEN, MARKET OUTPOST, AND ANCIENT TECH BAZAAR",
      pool: []
    };

    if (NR.levels.AREAS.length === 3) {
      NR.levels.AREAS.push(cryptArea, outpostArea);
      NR.levels.count = NR.levels.AREAS.length;
    }

    // 2. Populate NR.art.tiles[3] and NR.art.tiles[4]
    NR.art.tiles[3] = {
      mid: [makeMockCanvas(16, 16), makeMockCanvas(16, 16), makeMockCanvas(16, 16)],
      top: [makeMockCanvas(16, 16), makeMockCanvas(16, 16)],
      plat: makeMockCanvas(16, 7),
      spike: makeMockCanvas(16, 16),
      liquid: [makeMockCanvas(16, 16), makeMockCanvas(16, 16)],
      edgeL: makeMockCanvas(2, 16),
      edgeR: makeMockCanvas(2, 16),
      theme: {
        base: '#241d24',
        hi: '#e5b76b',
        dk: '#110c14',
        trim: '#ff4b3e',
        glow: '#ffaa33',
        det: '#8a6840',
        wet: '#2f2038'
      }
    };

    NR.art.tiles[4] = {
      mid: [makeMockCanvas(16, 16), makeMockCanvas(16, 16), makeMockCanvas(16, 16)],
      top: [makeMockCanvas(16, 16), makeMockCanvas(16, 16)],
      plat: makeMockCanvas(16, 7),
      spike: makeMockCanvas(16, 16),
      liquid: [makeMockCanvas(16, 16), makeMockCanvas(16, 16)],
      edgeL: makeMockCanvas(2, 16),
      edgeR: makeMockCanvas(2, 16),
      theme: {
        base: '#2d3748',
        hi: '#e2e8f0',
        dk: '#1a202c',
        trim: '#00f0ff',
        glow: '#38bdf8',
        det: '#94a3b8',
        wet: '#334155'
      }
    };

    // 3. Populate NR.art.bg[3] and NR.art.bg[4]
    NR.art.bg = NR.art.bg || [];
    NR.art.bg[3] = [
      { c: makeMockCanvas(480, 270), sx: 0.12, sy: 0.05 },
      { c: makeMockCanvas(480, 270), sx: 0.35, sy: 0.15 }
    ];
    NR.art.bg[4] = [
      { c: makeMockCanvas(480, 270), sx: 0.08, sy: 0.04 },
      { c: makeMockCanvas(480, 270), sx: 0.28, sy: 0.12 }
    ];

    // 4. Hook NR.levels.build
    const origBuild = NR.levels.build;
    NR.levels.build = function (n, r, a) {
      if (n === 3) return NR.pixelsrpg.world.buildDungeonStage(n, r, a);
      if (n === 4) return NR.pixelsrpg.world.buildTownStage(n, r, a);
      return origBuild.call(this, n, r, a);
    };

    // 5. Hook NR.levels.isBoss
    const origIsBoss = NR.levels.isBoss;
    NR.levels.isBoss = function (e, n) {
      if (e >= 3) {
        const area = NR.levels.AREAS[e];
        return area ? n >= area.stages : false;
      }
      return origIsBoss.call(this, e, n);
    };
  },

  buildDungeonStage(areaIdx, stageIdx, seed) {
    const cols = 120 + stageIdx * 10;
    const rows = 22;
    const world = new NR.levels.World(cols, rows, areaIdx, stageIdx);
    const floorY = 17;
    for (let c = 0; c < cols; c++) {
      world.set(c, floorY, 2);
      for (let r = floorY + 1; r < rows; r++) world.set(c, r, 1);
    }
    // Platforms & spikes
    for (let p = 15; p < 22; p++) world.set(p, 13, 3);
    world.set(25, floorY, 4);
    world.set(26, floorY, 4);
    world.spawnX = 34;
    world.spawnY = floorY * 16 - 26;
    world.exit = { x: (cols - 4) * 16, y: floorY * 16 };
    world.exitOpen = false;

    if (stageIdx >= 3) {
      world.bossStage = true;
      world.bossAt = { x: (cols >> 1) * 16, y: floorY * 16 - 96, tier: 4, floorY: floorY * 16 };
    }

    world.deco.push({ im: makeMockCanvas(16, 24), x: 80, y: floorY * 16 - 24, glow: true });
    NR.world = world;
    return world;
  },

  buildTownStage(areaIdx, stageIdx, seed) {
    const cols = 80;
    const rows = 20;
    const world = new NR.levels.World(cols, rows, areaIdx, stageIdx);
    const floorY = 15;
    for (let c = 0; c < cols; c++) {
      world.set(c, floorY, 2);
      for (let r = floorY + 1; r < rows; r++) world.set(c, r, 1);
    }
    world.spawnX = 34;
    world.spawnY = floorY * 16 - 26;
    world.exit = { x: (cols - 4) * 16, y: floorY * 16 };
    world.exitOpen = true;
    world.spawns = []; // Peaceful hub

    // Central Fountain & flag decor
    world.deco.push({ im: makeMockCanvas(32, 32), x: 300, y: floorY * 16 - 32, glow: false });
    NR.world = world;
    return world;
  }
};

NR.pixelsrpg.world.init();

console.log('✓ Initialized successfully!');
console.log('AREAS count:', NR.levels.AREAS.length);
assert.strictEqual(NR.levels.AREAS.length, 5, 'AREAS length should be 5');
assert.strictEqual(NR.levels.count, 5, 'NR.levels.count should be 5');

// Build Area 4 Stage 1
const dStage1 = NR.levels.build(3, 1, 12345);
console.log('Dungeon Stage 1:', { cols: dStage1.cols, rows: dStage1.rows, theme: dStage1.theme, boss: dStage1.bossStage });
assert.strictEqual(dStage1.theme, 3, 'Area 4 theme must be 3');
assert.strictEqual(dStage1.bossStage, false, 'Stage 1 must not be boss stage');

// Build Area 4 Stage 3 (Boss)
const dStage3 = NR.levels.build(3, 3, 12345);
console.log('Dungeon Stage 3:', { cols: dStage3.cols, rows: dStage3.rows, theme: dStage3.theme, boss: dStage3.bossStage });
assert.strictEqual(dStage3.bossStage, true, 'Stage 3 must be boss stage');

// Build Area 5 (Town Outpost)
const town = NR.levels.build(4, 1, 12345);
console.log('Town Outpost:', { cols: town.cols, rows: town.rows, theme: town.theme, spawns: town.spawns.length });
assert.strictEqual(town.theme, 4, 'Area 5 theme must be 4');
assert.strictEqual(town.spawns.length, 0, 'Town must be peaceful with 0 enemy spawns');

// Test Drawing
const mockCtx = makeMockCanvas(480, 270).getContext('2d');
dStage1.draw(mockCtx, 0, 0);
dStage1.drawBg(mockCtx, 0, 0);
dStage1.drawDeco(mockCtx, 0, 0);
town.draw(mockCtx, 0, 0);
town.drawBg(mockCtx, 0, 0);
town.drawDeco(mockCtx, 0, 0);
console.log('✓ All draw calls executed cleanly on mockCtx!');

process.exit(0);
