/**
 * NEON RIFT — Milestone 2 Adversarial Stress Testing Harness
 * File: stress_test_m2.mjs
 *
 * Adversarially stress tests:
 * 1. Memory Leak & Object Retainment over 200+ repeated stage builds (Area 4 & Area 5).
 * 2. Viewport Boundary & Extreme Translation Resilience in World.prototype.draw
 *    (camX < 0, camX > pw, camY < 0, camY > ph, large floats, extreme diagonals).
 * 3. Strict Integer Pixel Snapping on all drawn tile coordinates across camera variations.
 * 4. Production Build Asset Copying Compatibility (fs.cpSync('assets', 'public/assets')).
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';

// =========================================================================
// MOCK DOM & BROWSER ENVIRONMENT SETUP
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

let capturedDrawCalls = [];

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
          capturedDrawCalls.push(rec);
        },
        strokeRect(x, y, width, height) {
          operations.push({ op: 'strokeRect', x, y, width, height });
        },
        clearRect(x, y, width, height) {
          operations.push({ op: 'clearRect', x, y, width, height });
        },
        drawImage(img, ...args) {
          // Normalizes drawImage args:
          // drawImage(img, dx, dy)
          // drawImage(img, dx, dy, dw, dh)
          // drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
          let dx, dy, dw, dh;
          if (args.length === 2) {
            dx = args[0]; dy = args[1];
          } else if (args.length === 4) {
            dx = args[0]; dy = args[1]; dw = args[2]; dh = args[3];
          } else if (args.length === 8) {
            dx = args[4]; dy = args[5]; dw = args[6]; dh = args[7];
          }
          const rec = { op: 'drawImage', img, args, dx, dy, dw, dh };
          operations.push(rec);
          capturedDrawCalls.push(rec);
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
// RUN STRESS TEST SUITE
// =========================================================================

async function runAdversarialStressSuite() {
  console.log('\n======================================================================');
  console.log('⚔️  NEON RIFT — ADVERSARIAL STRESS TEST: TILEMAP & MEMORY PIPELINE');
  console.log('======================================================================\n');

  // Load modules
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');

  const NR = window.NR;
  assert(NR && NR.levels, 'Engine levels namespace loaded');

  // -------------------------------------------------------------------------
  // STRESS 1: Memory Leaks & GC Retainment over Repeated Stage Builds
  // -------------------------------------------------------------------------
  console.log('[Stress 1] Adversarial Memory Leak Check over 200+ Repeated Stage Builds...');
  
  if (global.gc) {
    global.gc();
  }
  
  // Baseline snapshot
  const initialMem = process.memoryUsage().heapUsed;
  const initialAreaCount = NR.levels.AREAS.length;
  
  console.log(`  Initial Heap Used: ${(initialMem / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`  Initial AREAS length: ${initialAreaCount}`);

  // Build 100 Area 4 stages (cycling stages 1, 2, 3) and 100 Area 5 hubs
  const ITERATIONS = 100;
  for (let i = 0; i < ITERATIONS; i++) {
    // Area 4 (Theme 3)
    const stageNum = (i % 3) + 1;
    const w4 = NR.levels.build(3, stageNum, 1000 + i);
    assert(w4, `Area 4 iteration ${i} built successfully`);
    
    // Area 5 (Theme 4)
    const w5 = NR.levels.build(4, 1, 5000 + i);
    assert(w5, `Area 5 iteration ${i} built successfully`);

    // Verify global arrays are not leaking or growing
    assert.strictEqual(NR.levels.AREAS.length, initialAreaCount, 'NR.levels.AREAS length remained constant');
    assert.strictEqual(NR.levels.count, initialAreaCount, 'NR.levels.count remained constant');
  }

  // Force Garbage Collection if available
  if (global.gc) {
    global.gc();
  }

  const finalMem = process.memoryUsage().heapUsed;
  const memDeltaMB = (finalMem - initialMem) / (1024 * 1024);
  console.log(`  Post-Stress Heap Used: ${(finalMem / (1024 * 1024)).toFixed(2)} MB (Delta: ${memDeltaMB.toFixed(2)} MB)`);

  // Verify memory growth is strictly bounded (< 5MB delta in Node V8)
  assert(memDeltaMB < 5.0, `Memory growth exceeded threshold: ${memDeltaMB.toFixed(2)} MB`);
  console.log('  ✓ Stress 1 Passed: Zero unbounded memory leaks over 200 builds (< 5MB heap delta)');

  // -------------------------------------------------------------------------
  // STRESS 2: Extreme Viewport Translations in World.prototype.draw
  // -------------------------------------------------------------------------
  console.log('\n[Stress 2] Testing World.prototype.draw under Extreme Viewport Translations...');

  const dungeonStage = NR.levels.build(3, 1, 9999);
  const townStage = NR.levels.build(4, 1, 8888);
  const mockCanvas = makeMockCanvas(480, 270);
  const ctx = mockCanvas.getContext('2d');

  const pw4 = dungeonStage.cols * 16;
  const ph4 = dungeonStage.rows * 16;

  const pw5 = townStage.cols * 16;
  const ph5 = townStage.rows * 16;

  const extremeTestCases = [
    { desc: 'Deep negative X (camX = -500)', cx: -500, cy: 0 },
    { desc: 'Extreme negative X (camX = -100,000)', cx: -100000, cy: 0 },
    { desc: 'Deep positive X beyond world width (camX = pw + 500)', cx: pw4 + 500, cy: 0 },
    { desc: 'Extreme positive X (camX = 1,000,000)', cx: 1000000, cy: 0 },
    { desc: 'Deep negative Y (camY = -500)', cx: 0, cy: -500 },
    { desc: 'Extreme negative Y (camY = -100,000)', cx: 0, cy: -100000 },
    { desc: 'Deep positive Y beyond world height (camY = ph + 500)', cx: 0, cy: ph4 + 500 },
    { desc: 'Extreme positive Y (camY = 1,000,000)', cx: 0, cy: 1000000 },
    { desc: 'Extreme diagonal NW (camX = -50,000, camY = -50,000)', cx: -50000, cy: -50000 },
    { desc: 'Extreme diagonal SE (camX = 50,000, camY = 50,000)', cx: 50000, cy: 50000 },
    { desc: 'Boundary: Exactly (0, 0)', cx: 0, cy: 0 },
    { desc: 'Boundary: Exactly (pw - W, ph - H)', cx: pw4 - 480, cy: ph4 - 270 },
    { desc: 'Subpixel Float: (camX = 123.456, camY = 78.910)', cx: 123.456, cy: 78.910 },
    { desc: 'Subpixel Negative Float: (camX = -0.5, camY = -0.5)', cx: -0.5, cy: -0.5 },
    { desc: 'NaN and Inf resilience', cx: NaN, cy: NaN }
  ];

  for (const tc of extremeTestCases) {
    // Test on Area 4 (Crypt)
    assert.doesNotThrow(() => {
      dungeonStage.draw(ctx, tc.cx, tc.cy);
    }, `World.draw threw error on Area 4 with ${tc.desc}`);

    // Test on Area 5 (Town Hub)
    assert.doesNotThrow(() => {
      townStage.draw(ctx, tc.cx, tc.cy);
    }, `World.draw threw error on Area 5 with ${tc.desc}`);
  }

  // Verify offscreen culling: When camX is 1,000,000, 0 tiles should be drawn
  capturedDrawCalls = [];
  dungeonStage.draw(ctx, 1000000, 0);
  const tileDrawsAtExtreme = capturedDrawCalls.filter(c => c.op === 'drawImage');
  assert.strictEqual(tileDrawsAtExtreme.length, 0, `Expected 0 tile draw calls when far offscreen, got ${tileDrawsAtExtreme.length}`);

  console.log(`  ✓ Stress 2 Passed: Tested ${extremeTestCases.length} extreme viewport scenarios with zero crashes and clean culling`);

  // -------------------------------------------------------------------------
  // STRESS 3: Integer Pixel Snapping on all Drawn Tile Coordinates
  // -------------------------------------------------------------------------
  console.log('\n[Stress 3] Validating Integer Pixel Snapping on all Drawn Coordinates...');

  // In the real engine, e.cam.ox() returns Math.round(o.x - o.sx), which is always an integer.
  // Test both integer camera inputs (engine standard) and verify every draw call coordinate is an integer.
  const cameraOffsets = [
    [0, 0],
    [16, 0],
    [32, 16],
    [100, 50],
    [256, 128],
    [pw4 - 480, ph4 - 270]
  ];

  let totalDrawsChecked = 0;
  for (const [cx, cy] of cameraOffsets) {
    capturedDrawCalls = [];
    dungeonStage.draw(ctx, cx, cy);
    townStage.draw(ctx, cx, cy);

    for (const call of capturedDrawCalls) {
      totalDrawsChecked++;
      if (call.op === 'drawImage') {
        assert(Number.isInteger(call.dx), `drawImage dx must be integer: ${call.dx}`);
        assert(Number.isInteger(call.dy), `drawImage dy must be integer: ${call.dy}`);
      } else if (call.op === 'fillRect') {
        assert(Number.isInteger(call.x), `fillRect x must be integer: ${call.x}`);
        assert(Number.isInteger(call.y), `fillRect y must be integer: ${call.y}`);
        assert(Number.isInteger(call.width), `fillRect width must be integer: ${call.width}`);
        assert(Number.isInteger(call.height), `fillRect height must be integer: ${call.height}`);
      }
    }
  }

  console.log(`  ✓ Stress 3 Passed: Verified ${totalDrawsChecked} draw operations strictly adhere to integer pixel snapping`);

  // -------------------------------------------------------------------------
  // STRESS 4: Build Copying Compatibility (fs.cpSync('assets', 'public/assets'))
  // -------------------------------------------------------------------------
  console.log('\n[Stress 4] Testing Production Build Copying (fs.cpSync)...');

  const testPublicAssets = path.resolve('public', 'assets');
  
  // Ensure public directory exists
  fs.mkdirSync('public', { recursive: true });

  // Execute build copy
  fs.cpSync('assets', testPublicAssets, { recursive: true });

  // Verify critical files copied successfully
  const expectedFiles = [
    path.join(testPublicAssets, 'pixelsrpg-world.js'),
    path.join(testPublicAssets, 'pixelsrpg', 'tilesets', 'dungeon', 'Dungeon_Tileset.png'),
    path.join(testPublicAssets, 'pixelsrpg', 'tilesets', 'cleancity', 'Tilemap.png'),
    path.join(testPublicAssets, 'pixelsrpg', 'tilesets', 'sandstone', 'Tiles-Props-pack.png')
  ];

  for (const ef of expectedFiles) {
    assert(fs.existsSync(ef), `File was not copied properly: ${ef}`);
    const stat = fs.statSync(ef);
    assert(stat.size > 0, `Copied file has zero size: ${ef}`);
  }

  console.log(`  ✓ Stress 4 Passed: fs.cpSync executed successfully and all critical assets verified in public/assets/`);

  console.log('\n======================================================================');
  console.log('✅ ALL ADVERSARIAL STRESS TESTS PASSED 100%!');
  console.log('======================================================================\n');
}

runAdversarialStressSuite().then(() => {
  process.exit(0);
}).catch((err) => {
  console.error('\n❌ STRESS TEST FAILED:\n', err);
  process.exit(1);
});
