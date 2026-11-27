/**
 * NEON RIFT — Pixel Art World Expansion Verification Suite (Milestone 2)
 * File: test_pixelsrpg_world.mjs
 *
 * Automated verification of:
 * 1. Area 4 & Area 5 registration and metadata in NR.levels.AREAS
 * 2. Dual-mode procedural canvas tiles and parallax background layers (Themes 3 & 4)
 * 3. Custom stage generation for Area 4 (Crypt corridors & Stage 3 Boss Arena)
 * 4. Custom stage generation for Area 5 (CleanCity Outpost town hub & peaceful rules)
 * 5. Tile collision matrix consistency (solid, solidAt, platAt, hazard, groundY)
 * 6. Rendering pipeline execution (draw, drawBg, drawDeco, drawExit, drawItems)
 * 7. Browser progressive asset loader & authentic 16x16 tile slicing pipeline
 * 8. Regression test confirming Areas 0, 1, 2 continue to build and function properly
 */

import assert from 'assert';

// =========================================================================
// MOCK DOM & BROWSER ENVIRONMENT
// =========================================================================

global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);

global.MutationObserver = class {
  observe() {}
  disconnect() {}
};

global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; },
  clear() { this.store = {}; }
};

const drawOps = [];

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
      if (type !== '2d') return null;
      return {
        canvas: { width: w, height: h },
        operations,
        globalCompositeOperation: 'source-over',
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        globalAlpha: 1.0,
        fillRect(x, y, width, height) {
          const rec = { op: 'fillRect', x, y, width, height, fillStyle: this.fillStyle };
          operations.push(rec);
          drawOps.push(rec);
        },
        strokeRect(x, y, width, height) {
          operations.push({ op: 'strokeRect', x, y, width, height, strokeStyle: this.strokeStyle });
        },
        clearRect(x, y, width, height) {
          operations.push({ op: 'clearRect', x, y, width, height });
        },
        drawImage(img, ...args) {
          const rec = { op: 'drawImage', img, args };
          operations.push(rec);
          drawOps.push(rec);
        },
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
        createLinearGradient() {
          return { addColorStop() {} };
        },
        createRadialGradient() {
          return { addColorStop() {} };
        },
        measureText(text) { return { width: (text || '').length * 5 }; },
        fillText(text, x, y) {
          operations.push({ op: 'fillText', text, x, y });
        }
      };
    }
  };
}

global.document = {
  readyState: 'complete',
  addEventListener() {},
  querySelectorAll() { return []; },
  getElementById(id) {
    if (id === 'game') return makeMockCanvas(480, 270);
    return { style: {} };
  },
  querySelector() { return { style: {} }; },
  createElement(tag) {
    if (tag === 'canvas') return makeMockCanvas(16, 16);
    return { style: {} };
  }
};

global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

// =========================================================================
// RUN TEST SUITE
// =========================================================================

async function runTests() {
  console.log('\n======================================================================');
  console.log('⚡ NEON RIFT — PIXEL ART WORLD EXPANSION VERIFICATION SUITE');
  console.log('======================================================================\n');

  // Load core bundle & modules
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');

  const NR = window.NR;
  assert(NR, 'NR global namespace exists');
  assert(NR.levels, 'NR.levels namespace exists');
  assert(NR.pixelsrpg, 'NR.pixelsrpg namespace exists');
  assert(NR.pixelsrpg.world, 'NR.pixelsrpg.world module exists');

  // -------------------------------------------------------------------------
  // STAGE 1: Area 4 & Area 5 Registration & Metadata in NR.levels.AREAS
  // -------------------------------------------------------------------------
  console.log('[Stage 1] Validating Area 4 & Area 5 registration in NR.levels.AREAS...');

  assert.strictEqual(NR.levels.AREAS.length, 5, `Expected 5 areas in NR.levels.AREAS, got ${NR.levels.AREAS.length}`);
  assert.strictEqual(NR.levels.count, 5, `Expected NR.levels.count to be 5, got ${NR.levels.count}`);

  const area4 = NR.levels.AREAS[3];
  assert(area4, 'Area 4 exists at index 3');
  assert.strictEqual(area4.name, 'ANCIENT CRYPT', 'Area 4 name is ANCIENT CRYPT');
  assert.strictEqual(area4.theme, 3, 'Area 4 theme is 3');
  assert.strictEqual(area4.music, 'crypt', 'Area 4 music cue is "crypt"');
  assert.strictEqual(area4.tier, 4, 'Area 4 difficulty tier is 4');
  assert.strictEqual(area4.stages, 3, 'Area 4 has 3 stages');
  assert(Array.isArray(area4.pool) && area4.pool.length > 0, 'Area 4 has enemy spawn pool');
  assert(area4.pool.includes('crawler'), 'Area 4 pool includes crawler');
  assert(area4.pool.includes('heavy'), 'Area 4 pool includes heavy');

  const area5 = NR.levels.AREAS[4];
  assert(area5, 'Area 5 exists at index 4');
  assert.strictEqual(area5.name, 'CLEANCITY OUTPOST', 'Area 5 name is CLEANCITY OUTPOST');
  assert.strictEqual(area5.theme, 4, 'Area 5 theme is 4');
  assert.strictEqual(area5.music, 'city', 'Area 5 music cue is "city"');
  assert.strictEqual(area5.tier, 1, 'Area 5 difficulty tier is 1');
  assert.strictEqual(area5.stages, 1, 'Area 5 has 1 stage (hub)');
  assert(Array.isArray(area5.pool) && area5.pool.length === 0, 'Area 5 has strictly empty enemy pool (peaceful hub)');

  // Validate boss detection logic
  assert.strictEqual(NR.levels.isBoss(3, 1), false, 'Area 4 Stage 1 is not a boss stage');
  assert.strictEqual(NR.levels.isBoss(3, 2), false, 'Area 4 Stage 2 is not a boss stage');
  assert.strictEqual(NR.levels.isBoss(3, 3), true, 'Area 4 Stage 3 is a boss stage');
  assert.strictEqual(NR.levels.isBoss(4, 1), false, 'Area 5 Stage 1 is not a boss stage');

  console.log('✓ Stage 1 Passed: Area 4 & Area 5 registration, metadata, and boss logic verified');

  // -------------------------------------------------------------------------
  // STAGE 2: Dual-Mode Tile Baking & Art Contracts
  // -------------------------------------------------------------------------
  console.log('\n[Stage 2] Validating Dual-Mode Tiles & Background Parallax contracts...');

  assert(NR.art && NR.art.tiles, 'NR.art.tiles exists');

  // Verify Theme 3 (Crypt)
  const cryptTiles = NR.art.tiles[3];
  assert(cryptTiles, 'NR.art.tiles[3] exists');
  assert(Array.isArray(cryptTiles.mid) && cryptTiles.mid.length >= 3, 'Theme 3 has at least 3 mid tile variations');
  assert(Array.isArray(cryptTiles.top) && cryptTiles.top.length >= 2, 'Theme 3 has at least 2 top tile variations');
  assert(cryptTiles.plat, 'Theme 3 plat canvas exists');
  assert.strictEqual(cryptTiles.plat.width, 16, 'Theme 3 plat width is 16');
  assert.strictEqual(cryptTiles.plat.height, 7, 'Theme 3 plat height is 7');
  assert(cryptTiles.spike, 'Theme 3 spike canvas exists');
  assert(Array.isArray(cryptTiles.liquid) && cryptTiles.liquid.length >= 2, 'Theme 3 has animated liquid frames');
  assert(cryptTiles.edgeL && cryptTiles.edgeR, 'Theme 3 edge bevels exist');
  assert(cryptTiles.theme && cryptTiles.theme.base, 'Theme 3 palette object exists');

  // Verify Theme 4 (CleanCity)
  const cityTiles = NR.art.tiles[4];
  assert(cityTiles, 'NR.art.tiles[4] exists');
  assert(Array.isArray(cityTiles.mid) && cityTiles.mid.length >= 3, 'Theme 4 has at least 3 mid tile variations');
  assert(Array.isArray(cityTiles.top) && cityTiles.top.length >= 2, 'Theme 4 has at least 2 top tile variations');
  assert(cityTiles.plat, 'Theme 4 plat canvas exists');
  assert(cityTiles.spike, 'Theme 4 spike canvas exists');
  assert(Array.isArray(cityTiles.liquid) && cityTiles.liquid.length >= 2, 'Theme 4 has animated liquid frames');
  assert(cityTiles.edgeL && cityTiles.edgeR, 'Theme 4 edge bevels exist');
  assert(cityTiles.theme && cityTiles.theme.base, 'Theme 4 palette object exists');

  // Verify Parallax Backgrounds
  assert(Array.isArray(NR.art.bg[3]) && NR.art.bg[3].length >= 2, 'Theme 3 has parallax background layers');
  assert.strictEqual(typeof NR.art.bg[3][0].sx, 'number', 'Crypt Bg Layer 0 has speedX');
  assert(Array.isArray(NR.art.bg[4]) && NR.art.bg[4].length >= 2, 'Theme 4 has parallax background layers');
  assert.strictEqual(typeof NR.art.bg[4][0].sx, 'number', 'City Bg Layer 0 has speedX');

  // Verify Decor Props
  assert(NR.art.deco[3] && NR.art.deco[3].torch, 'Crypt decor torch exists');
  assert(NR.art.deco[3].sarcophagus, 'Crypt decor sarcophagus exists');
  assert(NR.art.deco[4] && NR.art.deco[4].fountain, 'CleanCity decor fountain exists');
  assert(NR.art.deco[4].lamp, 'CleanCity decor lamp exists');

  console.log('✓ Stage 2 Passed: Procedural tilesets, backgrounds, and decor contracts verified');

  // -------------------------------------------------------------------------
  // STAGE 3: Custom Stage Generation for Area 4 (Crypt & Boss Arena)
  // -------------------------------------------------------------------------
  console.log('\n[Stage 3] Validating Custom Stage Generation for Area 4 (Dungeon & Boss)...');

  // Stage 1 (Corridor)
  const dStage1 = NR.levels.build(3, 1, 1001);
  assert(dStage1, 'Area 4 Stage 1 built');
  assert.strictEqual(dStage1.theme, 3, 'dStage1 theme is 3');
  assert.strictEqual(dStage1.area, 3, 'dStage1 area index is 3');
  assert.strictEqual(dStage1.stage, 1, 'dStage1 stage is 1');
  assert(dStage1.cols >= 110, `dStage1 cols (${dStage1.cols}) >= 110`);
  assert.strictEqual(dStage1.rows, 22, 'dStage1 rows is 22');
  assert.strictEqual(dStage1.bossStage, false, 'dStage1 is not boss stage');
  assert.strictEqual(dStage1.exitOpen, true, 'dStage1 standard exit is open');
  assert(dStage1.exit && dStage1.exit.x > 0, 'dStage1 exit position is defined');
  assert(dStage1.spawns.length > 0, `dStage1 has hostile spawns (${dStage1.spawns.length})`);
  assert(dStage1.deco.length > 0, `dStage1 has decorative props (${dStage1.deco.length})`);

  // Stage 3 (Boss Arena)
  const dStage3 = NR.levels.build(3, 3, 3003);
  assert(dStage3, 'Area 4 Stage 3 built');
  assert.strictEqual(dStage3.theme, 3, 'dStage3 theme is 3');
  assert.strictEqual(dStage3.stage, 3, 'dStage3 stage is 3');
  assert.strictEqual(dStage3.bossStage, true, 'dStage3 bossStage is true');
  assert(dStage3.bossAt, 'dStage3 bossAt coordinates defined');
  assert.strictEqual(dStage3.bossAt.tier, 4, 'dStage3 boss tier is 4');
  assert.strictEqual(dStage3.exitOpen, false, 'Boss arena exit is closed until boss defeat');

  console.log(`✓ Stage 3 Passed: Area 4 Stage 1 (${dStage1.cols} cols) & Stage 3 Boss Arena verified`);

  // -------------------------------------------------------------------------
  // STAGE 4: Custom Stage Generation for Area 5 (CleanCity Town Hub)
  // -------------------------------------------------------------------------
  console.log('\n[Stage 4] Validating CleanCity Outpost Town Hub generation & peaceful rules...');

  const town = NR.levels.build(4, 1, 5001);
  assert(town, 'CleanCity Outpost town built');
  assert.strictEqual(town.theme, 4, 'Town theme is 4');
  assert.strictEqual(town.area, 4, 'Town area index is 4');
  assert.strictEqual(town.cols, 80, 'Town width is 80 cols');
  assert.strictEqual(town.rows, 20, 'Town height is 20 rows');
  assert.strictEqual(town.bossStage, false, 'Town is not boss stage');
  assert.strictEqual(town.exitOpen, true, 'Town departure portal is open');

  // Strict peaceful hub constraint: 0 hostile enemy spawns
  assert.strictEqual(town.spawns.length, 0, `Town must have 0 enemy spawns, found ${town.spawns.length}`);

  // Decor: fountain and streetlamps
  const fountainDeco = town.deco.find(d => d.isFountain || (d.im && d.im.width >= 32));
  assert(fountainDeco, 'CleanCity plaza fountain decor found in town');
  const lamps = town.deco.filter(d => d.glow === true);
  assert(lamps.length >= 2, `Town has glowing streetlamps (${lamps.length} found)`);

  console.log('✓ Stage 4 Passed: CleanCity peaceful town hub, plaza fountain & 0 enemies verified');

  // -------------------------------------------------------------------------
  // STAGE 5: Tile Collision Matrix Consistency
  // -------------------------------------------------------------------------
  console.log('\n[Stage 5] Validating Tile Collision Matrix (solid, solidAt, platAt, hazard)...');

  // Test collision in Dungeon
  // Base floor row is 17
  assert.strictEqual(dStage1.solid(5, 17), true, 'Floor flagstone (row 17) is solid');
  assert.strictEqual(dStage1.solid(5, 18), true, 'Sub-floor brick (row 18) is solid');
  assert.strictEqual(dStage1.solid(5, 10), false, 'Air (row 10) is not solid');

  // Pixel coordinates solidAt
  assert.strictEqual(dStage1.solidAt(5 * 16 + 8, 17 * 16 + 8), true, 'solidAt inside floor flagstone is true');
  assert.strictEqual(dStage1.solidAt(5 * 16 + 8, 10 * 16 + 8), false, 'solidAt inside air is false');

  // One-way platform test
  // In dStage1, platform exists at (c=12..15, y=13)
  assert.strictEqual(dStage1.at(12, 13), 3, 'Tile at (12, 13) is platform (tile 3)');
  assert.strictEqual(dStage1.solid(12, 13), false, 'Platform is NOT solid (can jump through)');
  assert.strictEqual(dStage1.platAt(12 * 16 + 8, 13 * 16 + 4), true, 'platAt on platform is true');
  assert.strictEqual(dStage1.platAt(12 * 16 + 8, 10 * 16), false, 'platAt in air is false');

  // Hazard test
  // Place custom spikes and liquid to test hazard function
  dStage1.set(30, 17, 4); // Spikes
  dStage1.set(32, 17, 5); // Liquid
  assert.strictEqual(dStage1.hazard(30 * 16 + 2, 17 * 16 + 2, 12, 12), 4, 'hazard returns 4 for spikes');
  assert.strictEqual(dStage1.hazard(32 * 16 + 2, 17 * 16 + 2, 12, 12), 5, 'hazard returns 5 for liquid');
  assert.strictEqual(dStage1.hazard(5 * 16 + 2, 17 * 16 + 2, 12, 12), 0, 'hazard returns 0 for normal solid ground');

  // groundY scan test
  const groundY = dStage1.groundY(5, 10);
  assert.strictEqual(groundY, 17 * 16, `groundY correctly found floor at row 17 (${17 * 16}px)`);

  console.log('✓ Stage 5 Passed: Collision matrix consistency (solid, platAt, hazard, groundY) confirmed');

  // -------------------------------------------------------------------------
  // STAGE 6: Rendering Pipeline & World.draw Hooks
  // -------------------------------------------------------------------------
  console.log('\n[Stage 6] Validating Rendering Pipeline & World.draw Hooks...');

  const mockCtx = makeMockCanvas(480, 270).getContext('2d');
  const initialOpCount = drawOps.length;

  // Render Area 4
  dStage1.drawBg(mockCtx, 100, 50);
  dStage1.draw(mockCtx, 100, 50);
  dStage1.drawDeco(mockCtx, 100, 50);
  dStage1.drawExit(mockCtx, 100, 50);
  dStage1.drawItems(mockCtx, 100, 50);

  const cryptOpCount = drawOps.length - initialOpCount;
  assert(cryptOpCount > 0, `Expected draw operations for Crypt stage, got ${cryptOpCount}`);

  // Render CleanCity Town
  const townStartOps = drawOps.length;
  town.drawBg(mockCtx, 0, 0);
  town.draw(mockCtx, 0, 0);
  town.drawDeco(mockCtx, 0, 0);
  town.drawExit(mockCtx, 0, 0);

  const townOpCount = drawOps.length - townStartOps;
  assert(townOpCount > 0, `Expected draw operations for CleanCity town, got ${townOpCount}`);

  console.log(`✓ Stage 6 Passed: Rendered Crypt (${cryptOpCount} ops) & Town (${townOpCount} ops) with zero errors`);

  // -------------------------------------------------------------------------
  // STAGE 7: Browser Progressive Asset Loader & Authentic Slicing Pipeline
  // -------------------------------------------------------------------------
  console.log('\n[Stage 7] Validating Browser Progressive Asset Loader & Slicing Pipeline...');

  assert.strictEqual(typeof NR.pixelsrpg.world.loadTilesetImages, 'function', 'loadTilesetImages function exists');

  // 1. Headless test (Image is undefined)
  const headlessResult = await NR.pixelsrpg.world.loadTilesetImages();
  assert.strictEqual(headlessResult.loaded, false, 'Headless load gracefully returns loaded: false without error');

  // 2. Mock Image test validating slicing logic
  class MockImage {
    constructor() {
      this.crossOrigin = '';
      this._src = '';
      this.width = 160;
      this.height = 160;
    }
    set src(v) {
      this._src = v;
      if (v.includes('Tilemap.png')) {
        this.width = 640;
        this.height = 416;
      } else if (v.includes('Tiles-Props-pack.png')) {
        this.width = 352;
        this.height = 288;
      } else {
        this.width = 160;
        this.height = 160;
      }
      setTimeout(() => { if (this.onload) this.onload(); }, 1);
    }
    get src() { return this._src; }
  }

  global.Image = MockImage;

  const browserResult = await NR.pixelsrpg.world.loadTilesetImages('./');
  assert.strictEqual(browserResult.loaded, true, 'Browser asset loader sliced and populated authentic tiles');
  assert.strictEqual(NR.pixelsrpg.world.assetsLoaded, true, 'assetsLoaded marked true');

  // Verify sliced tiles in NR.art.tiles[3] and [4]
  assert.strictEqual(NR.art.tiles[3].mid.length, 3, 'Crypt sliced 3 mid tiles');
  assert.strictEqual(NR.art.tiles[3].top.length, 2, 'Crypt sliced 2 top tiles');
  assert.strictEqual(NR.art.tiles[4].mid.length, 3, 'CleanCity sliced 3 mid tiles');
  assert.strictEqual(NR.art.tiles[4].top.length, 2, 'CleanCity sliced 2 top tiles');

  console.log('✓ Stage 7 Passed: Progressive asset loader & 16x16 slicing pipeline confirmed');

  // -------------------------------------------------------------------------
  // STAGE 8: Zero Regression on Core Areas (Areas 0, 1, 2)
  // -------------------------------------------------------------------------
  console.log('\n[Stage 8] Validating Zero Regressions on Core Areas 0, 1, 2...');

  const area0Stage = NR.levels.build(0, 1, 101);
  assert.strictEqual(area0Stage.theme, 0, 'Area 0 built with theme 0');
  assert.strictEqual(area0Stage.area, 0, 'Area 0 area index is 0');

  const area1Stage = NR.levels.build(1, 1, 202);
  assert.strictEqual(area1Stage.theme, 1, 'Area 1 built with theme 1');

  const area2Stage = NR.levels.build(2, 1, 303);
  assert.strictEqual(area2Stage.theme, 2, 'Area 2 built with theme 2');

  console.log('✓ Stage 8 Passed: Core levels (Neon City, Reactor, Sky Tower) build perfectly without regressions');

  console.log('\n======================================================================');
  console.log('✅ ALL 8 STAGES OF PIXEL ART WORLD EXPANSION PASSED 100%!');
  console.log('======================================================================\n');
}

runTests().then(() => {
  process.exit(0);
}).catch((err) => {
  console.error('\n❌ TEST SUITE FAILED:', err);
  process.exit(1);
});
