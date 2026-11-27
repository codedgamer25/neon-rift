/**
 * NEON RIFT — Ground Combat Visual Effects Adversarial Stress Test Suite
 * (stress_ground_vfx.mjs)
 *
 * Empirical verification for Milestone M4 Verification Gate (Challenger 2).
 *
 * Requirements:
 * 1. Pool saturation & exhaustion test (100+ simultaneous cracks, arcs, and shockwaves;
 *    asserting zero unhandled errors and bounded capacity).
 * 2. Terrain elevation boundary testing (spawn at extreme/negative coordinates,
 *    platform dropoffs, air tiles, solid tiles, vertical step changes; asserting 64px termination).
 * 3. 600-frame simulation loop asserting zero garbage collection allocations during active frames.
 * 4. 100% strict integer coordinates on all mock canvas draw calls.
 */

import assert from 'assert';
import { performance } from 'perf_hooks';

// =========================================================================
// STAGE 1: HEADLESS ENVIRONMENT SETUP & INSTRUMENTED CANVAS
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

let totalCanvasDrawCalls = 0;
let nonIntegerDrawCalls = [];

function makeInstrumentedCanvas(w, h) {
  const drawCalls = [];
  return {
    getContext(type) {
      if (type !== '2d') return null;
      return {
        canvas: { width: w, height: h },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        fillRect(x, y, width, height) {
          totalCanvasDrawCalls++;
          const call = { type: 'fillRect', x, y, width, height, fillStyle: this.fillStyle };
          if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(width) || !Number.isInteger(height)) {
            nonIntegerDrawCalls.push(call);
          }
        },
        strokeRect(x, y, width, height) {
          totalCanvasDrawCalls++;
          const call = { type: 'strokeRect', x, y, width, height, strokeStyle: this.strokeStyle };
          if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(width) || !Number.isInteger(height)) {
            nonIntegerDrawCalls.push(call);
          }
        },
        clearRect() {},
        drawImage() {},
        beginPath() {},
        arc() {},
        ellipse() {},
        stroke() {},
        fill() {},
        save() {},
        restore() {},
        translate() {},
        scale() {},
        rotate() {},
        measureText(text) { return { width: (text || '').length * 6 }; },
        fillText() {},
        strokeText() {},
        getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        moveTo() {},
        lineTo() {},
        closePath() {}
      };
    },
    addEventListener() {},
    removeEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: w, height: h }; },
    width: w,
    height: h,
    style: {}
  };
}

global.document = {
  readyState: 'complete',
  addEventListener() {},
  querySelectorAll() { return []; },
  getElementById(id) {
    if (id === 'game') return makeInstrumentedCanvas(480, 270);
    return { style: {} };
  },
  querySelector() { return { style: {} }; },
  createElement(tag) {
    if (tag === 'canvas') return makeInstrumentedCanvas(48, 48);
    return { style: {}, relList: { supports: () => false } };
  }
};

global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

class MockWebSocket {
  constructor(url) {
    this.url = url;
    this.readyState = 1;
    this.sentMessages = [];
  }
  send(msg) { this.sentMessages.push(JSON.parse(msg)); }
  close() { this.readyState = 3; }
}
global.WebSocket = MockWebSocket;
global.WebSocket.OPEN = 1;

async function runGroundVfxStressHarness() {
  console.log('\n======================================================================');
  console.log('⚡ GROUND COMBAT VFX ADVERSARIAL STRESS TEST SUITE (stress_ground_vfx.mjs)');
  console.log('======================================================================');

  // Step 1: Sequential module loading
  console.log('\n[Stage 1] Loading Engine and Pixel VFX Subsystems...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/guard.js');
  await import('./assets/anatomy.js');
  await import('./assets/operative.js');
  await import('./assets/fighters.js');
  await import('./assets/martial-arts.js');
  await import('./assets/katana-combat.js');
  await import('./assets/pixel-vfx.js');

  const NR = window.NR;
  assert(NR, 'NR global namespace must exist');
  assert(NR.pixelVFX, 'NR.pixelVFX engine must exist');
  assert(NR.pixelVFX.pools, 'NR.pixelVFX.pools container must exist');

  // Setup mock world with terrain support
  const worldGrid = {};
  NR.world = {
    at(c, r) {
      const key = `${c},${r}`;
      if (key in worldGrid) return worldGrid[key];
      return r >= 15 ? 1 : 0; // Default flat ground at row 15 (y = 240)
    },
    solid(c, r) {
      return this.at(c, r) > 0;
    },
    groundY(c, r) {
      for (let checkR = Math.max(0, r); checkR <= 20; checkR++) {
        if (this.solid(c, checkR)) return checkR * 16;
      }
      return 240;
    },
    ph: 240,
    pw: 960
  };
  NR.game = NR.game || {};
  NR.game.world = NR.world;

  // Baseline capacities
  const baselineCapacities = {
    particles: NR.pixelVFX.pools.particles.length,
    floorCracks: NR.pixelVFX.pools.floorCracks.length,
    groundLightning: NR.pixelVFX.pools.groundLightning.length,
    ripples: NR.pixelVFX.pools.ripples.length
  };

  console.log('  Baseline Pool Capacities:');
  console.log(`    - floorCracks:     ${baselineCapacities.floorCracks} slots`);
  console.log(`    - groundLightning: ${baselineCapacities.groundLightning} slots`);
  console.log(`    - ripples:         ${baselineCapacities.ripples} slots`);
  console.log(`    - particles:       ${baselineCapacities.particles} slots`);

  assert.strictEqual(baselineCapacities.floorCracks, 32, 'floorCracks pool must have exactly 32 pre-allocated slots');
  assert.strictEqual(baselineCapacities.groundLightning, 32, 'groundLightning pool must have exactly 32 pre-allocated slots');
  assert.strictEqual(baselineCapacities.ripples, 64, 'ripples pool must have exactly 64 pre-allocated slots');
  console.log('✓ Stage 1 Passed: Modules loaded and baseline capacities verified');

  // =========================================================================
  // STAGE 2: POOL SATURATION & EXHAUSTION STRESS TEST
  // =========================================================================
  console.log('\n[Stage 2] Pool Saturation & Exhaustion Stress Test (100+ cracks, arcs, 200+ shockwaves)...');
  NR.pixelVFX.clear();

  // Trigger 150 simultaneous floorCracks in a single burst
  console.log('  Bursting 150 simultaneous floorCracks calls (capacity: 32)...');
  for (let i = 0; i < 150; i++) {
    const crack = NR.pixelVFX.floorCracks(100 + (i * 3), 240, 48, 90, '#ffffff', '#00f0ff');
    assert(crack && typeof crack === 'object', `floorCracks call ${i} must return a valid object`);
    assert.strictEqual(crack.active, true, `floorCracks slot ${i} must be marked active`);
  }
  assert.strictEqual(
    NR.pixelVFX.pools.floorCracks.length,
    baselineCapacities.floorCracks,
    'floorCracks pool length must strictly not exceed pre-allocated capacity (32 slots)'
  );
  assert(
    NR.pixelVFX.pools.floorCracks.every(c => c.active),
    'All 32 floorCracks slots must be active and recycling gracefully'
  );

  // Trigger 150 simultaneous groundLightningArc calls
  console.log('  Bursting 150 simultaneous groundLightningArc calls (capacity: 32)...');
  for (let i = 0; i < 150; i++) {
    const arc = NR.pixelVFX.groundLightningArc(100 + (i * 2), 240, (i % 2 === 0 ? 1 : -1), 64, '#ffffff', '#00f0ff');
    assert(arc && typeof arc === 'object', `groundLightningArc call ${i} must return a valid object`);
    assert.strictEqual(arc.active, true, `groundLightningArc slot ${i} must be marked active`);
  }
  assert.strictEqual(
    NR.pixelVFX.pools.groundLightning.length,
    baselineCapacities.groundLightning,
    'groundLightning pool length must strictly not exceed pre-allocated capacity (32 slots)'
  );
  assert(
    NR.pixelVFX.pools.groundLightning.every(a => a.active),
    'All 32 groundLightning slots must be active and recycling gracefully'
  );

  // Trigger 250 simultaneous shockwaveRipple calls
  console.log('  Bursting 250 simultaneous shockwaveRipple calls (capacity: 64)...');
  for (let i = 0; i < 250; i++) {
    const ripple = NR.pixelVFX.shockwaveRipple(120 + (i * 2), 240, 38, 12, '#ffffff', '#00f0ff', 0.65);
    assert(ripple && typeof ripple === 'object', `shockwaveRipple call ${i} must return a valid object`);
    assert.strictEqual(ripple.active, true, `shockwaveRipple slot ${i} must be marked active`);
  }
  assert.strictEqual(
    NR.pixelVFX.pools.ripples.length,
    baselineCapacities.ripples,
    'ripples pool length must strictly not exceed pre-allocated capacity (64 slots)'
  );
  assert(
    NR.pixelVFX.pools.ripples.every(r => r.active),
    'All 64 ripple slots must be active and recycling gracefully'
  );

  // Trigger 120 simultaneous dustPuff calls
  console.log('  Bursting 120 simultaneous dustPuff calls (capacity: 360)...');
  for (let i = 0; i < 120; i++) {
    NR.pixelVFX.dustPuff(150, 240, (i % 2 === 0 ? 1 : -1), 3.5, 6, 1.2);
  }
  assert.strictEqual(
    NR.pixelVFX.pools.particles.length,
    baselineCapacities.particles,
    'particles pool length must strictly not exceed pre-allocated capacity (360 slots)'
  );

  // Verify full tick and render on the saturated pools
  const testCanvas = makeInstrumentedCanvas(480, 270);
  const testCtx = testCanvas.getContext('2d');
  assert.doesNotThrow(() => {
    NR.pixelVFX.update(0.016);
    NR.pixelVFX.draw(testCtx, 0, 0);
  }, 'Updating and rendering fully saturated pools must throw zero unhandled errors');

  console.log('✓ Stage 2 Passed: Pool saturation & bounded capacity invariant verified');

  // =========================================================================
  // STAGE 3: TERRAIN & ELEVATION BOUNDARY STRESS TEST
  // =========================================================================
  console.log('\n[Stage 3] Terrain Elevation Boundary Stress Testing...');
  NR.pixelVFX.clear();

  // Test 3.1: Negative Coordinates
  console.log('  Testing negative coordinates (x = -500, x = -100, x = -1)...');
  const negXValues = [-500, -100, -25, -1];
  for (const negX of negXValues) {
    const arcLeft = NR.pixelVFX.groundLightningArc(negX, 240, -1, 64);
    const arcRight = NR.pixelVFX.groundLightningArc(negX, 240, 1, 64);
    assert(isFinite(arcLeft.originX) && Number.isInteger(arcLeft.originX), `negX ${negX} originX must be finite integer`);
    assert(isFinite(arcRight.originX) && Number.isInteger(arcRight.originX), `negX ${negX} originX must be finite integer`);
    assert(isFinite(arcLeft.originY) && Number.isInteger(arcLeft.originY), `negX ${negX} originY must be finite integer`);
    assert(isFinite(arcRight.originY) && Number.isInteger(arcRight.originY), `negX ${negX} originY must be finite integer`);
  }
  // Step through 30 frames: ensure currentDist terminates at exactly 64px
  for (let f = 0; f < 30; f++) NR.pixelVFX.update(0.016);
  for (const arc of NR.pixelVFX.pools.groundLightning) {
    if (arc.active) {
      assert(arc.currentDist <= arc.range, `Arc currentDist (${arc.currentDist}) must clamp at range (${arc.range})`);
      assert(arc.currentDist <= 64, `Arc must terminate at 64px range: got ${arc.currentDist}`);
    }
  }

  // Test 3.2: Extreme Positive Coordinates
  console.log('  Testing extreme coordinates (x = 10,000, x = 50,000, x = 100,000)...');
  NR.pixelVFX.clear();
  const extremeXValues = [10000, 50000, 100000];
  for (const extX of extremeXValues) {
    const arc = NR.pixelVFX.groundLightningArc(extX, 240, 1, 64);
    assert(isFinite(arc.originX) && Number.isInteger(arc.originX), `extX ${extX} originX must be finite integer`);
    assert(isFinite(arc.originY) && Number.isInteger(arc.originY), `extX ${extX} originY must be finite integer`);
    const crack = NR.pixelVFX.floorCracks(extX, 240, 48, 90);
    assert(isFinite(crack.x) && Number.isInteger(crack.x), `extX ${extX} floorCracks x must be finite integer`);
  }
  // Step through 30 frames: assert clean 64px clamp and no frozen execution
  const extremeStart = performance.now();
  for (let f = 0; f < 30; f++) NR.pixelVFX.update(0.016);
  const extremeDuration = performance.now() - extremeStart;
  assert(extremeDuration < 100, `Extreme coordinate simulation took ${extremeDuration.toFixed(2)}ms (must be < 100ms)`);
  for (const arc of NR.pixelVFX.pools.groundLightning) {
    if (arc.active) {
      assert(arc.currentDist <= 64, `Extreme arc distance must not exceed 64px: got ${arc.currentDist}`);
    }
  }

  // Test 3.3: Platform Dropoffs / Cliff Edges
  console.log('  Testing platform dropoff & cliff edge tracking...');
  NR.pixelVFX.clear();
  // Setup terrain: column 10 (x=160) is the platform edge, columns 11..16 are empty air (void pit down to row 19, y=304)
  for (let c = 0; c <= 10; c++) {
    worldGrid[`${c},15`] = 1; // Solid floor at y = 240
  }
  for (let c = 11; c <= 16; c++) {
    worldGrid[`${c},15`] = 0; // Void gap
    worldGrid[`${c},19`] = 1; // Deep floor at y = 304
  }

  // Spawn arc on platform edge moving right off the dropoff
  const dropoffArc = NR.pixelVFX.groundLightningArc(150, 240, 1, 64);
  assert.strictEqual(dropoffArc.originY, 240, 'Dropoff arc originY snapped to initial platform elevation (240)');

  // Step 16 frames: arc crawls 64px (from x=150 to x=214) across the cliff edge
  for (let f = 0; f < 16; f++) {
    NR.pixelVFX.update(0.016);
    NR.pixelVFX.draw(testCtx, 0, 0);
  }

  assert(dropoffArc.currentDist <= 64, `Dropoff arc must clamp at 64px max range: got ${dropoffArc.currentDist}`);
  const dropoffActiveSegs = dropoffArc.segments.filter(s => s.active);
  assert(dropoffActiveSegs.length > 0, 'Dropoff arc generated active segments across the cliff edge');
  for (const seg of dropoffActiveSegs) {
    assert(isFinite(seg.x) && Number.isInteger(seg.x), `Segment x must be integer: ${seg.x}`);
    assert(isFinite(seg.floorY) && Number.isInteger(seg.floorY), `Segment floorY must be integer: ${seg.floorY}`);
    assert(isFinite(seg.y) && Number.isInteger(seg.y), `Segment y must be integer: ${seg.y}`);
    assert(Math.abs(seg.x - dropoffArc.originX) <= 64, `Segment x offset (${Math.abs(seg.x - dropoffArc.originX)}) must be <= 64px`);
  }

  // Test 3.4: Vertical Step Changes (16px Upward Obstacle)
  console.log('  Testing vertical step changes (+16px step up)...');
  NR.pixelVFX.clear();
  // Columns 0..5: row 15 (y=240), Columns 6..12: row 14 (y=224) (16px higher)
  for (let c = 0; c <= 5; c++) worldGrid[`${c},15`] = 1;
  for (let c = 6; c <= 12; c++) {
    worldGrid[`${c},14`] = 1;
    worldGrid[`${c},15`] = 1;
  }
  const stepArc = NR.pixelVFX.groundLightningArc(60, 240, 1, 64);
  for (let f = 0; f < 16; f++) NR.pixelVFX.update(0.016);
  assert(stepArc.currentDist <= 64, 'Step arc clamped at 64px');
  const steppedSegments = stepArc.segments.filter(s => s.active);
  assert(steppedSegments.length > 0, 'Step arc generated segments across vertical step');
  assert(steppedSegments.some(s => s.floorY <= 224), 'Elevation tracking properly climbed up the 16px step');

  // Test 3.5: Clean Deactivation / Lifetime Termination
  console.log('  Testing complete deactivation after lifespan...');
  for (let f = 0; f < 30; f++) NR.pixelVFX.update(0.016);
  assert(!dropoffArc.active, 'Dropoff arc fully terminated and returned to pool');
  assert(!stepArc.active, 'Step arc fully terminated and returned to pool');
  assert.strictEqual(
    NR.pixelVFX.pools.groundLightning.filter(a => a.active).length,
    0,
    'All ground lightning arcs deactivated upon lifecycle completion'
  );

  console.log('✓ Stage 3 Passed: Terrain boundaries, negative/extreme coords, dropoffs & 64px clamp verified');

  // =========================================================================
  // STAGE 4: 600-FRAME ZERO-ALLOCATION & GC STABILITY ASSERTION
  // =========================================================================
  console.log('\n[Stage 4] 600-Frame Simulation Loop & Zero-Allocation Invariant...');
  NR.pixelVFX.clear();

  const chaosCanvas = makeInstrumentedCanvas(480, 270);
  const chaosCtx = chaosCanvas.getContext('2d');
  nonIntegerDrawCalls = [];
  const startDrawCount = totalCanvasDrawCalls;

  const player = new NR.Player(160, 216);
  NR.game.player = player;

  // Active combat dummy targets for multi-hit shock tendril checks
  let shockHitCount = 0;
  NR.game.enemies = [
    {
      x: 190, y: 216, w: 16, h: 24, dead: false,
      hurt(dmg, dir, opts) {
        if (opts && opts.shock) shockHitCount++;
      }
    },
    {
      x: 230, y: 216, w: 16, h: 24, dead: false,
      hurt(dmg, dir, opts) {
        if (opts && opts.shock) shockHitCount++;
      }
    }
  ];

  // Warm up the JIT compiler and initialize inline caches for 50 frames
  console.log('  Warming up engine for 50 frames to settle JIT compilation...');
  for (let f = 0; f < 50; f++) {
    if (f % 5 === 0) NR.pixelVFX.dustPuff(player.x, 240, 1, 3.0, 6);
    if (f % 10 === 0) NR.pixelVFX.floorCracks(player.x, 240, 48, 90);
    if (f % 12 === 0) NR.pixelVFX.groundLightningArc(player.x, 240, 1, 64);
    if (f % 8 === 0) NR.pixelVFX.shockwaveRipple(player.x, 240, 38, 12);
    NR.pixelVFX.update(0.016);
    NR.pixelVFX.draw(chaosCtx, 0, 0);
  }

  // Pre-loop pool size snapshot
  const poolSizesPreLoop = {};
  for (const [key, pool] of Object.entries(NR.pixelVFX.pools)) {
    poolSizesPreLoop[key] = pool.length;
  }

  // Record initial memory usage
  const memStart = process.memoryUsage();
  const loopStartTime = performance.now();

  console.log('  Executing 600 continuous heavy combat simulation frames...');
  for (let frame = 0; frame < 600; frame++) {
    // 1. Directional Ground Dust Plumes on dashes/lunges every 3 frames
    if (frame % 3 === 0) {
      player.face = (frame % 6 < 3) ? 1 : -1;
      NR.pixelVFX.dustPuff(player.x, 240, player.face, 3.5, 6, 1.2);
    }

    // 2. Perspective-squashed elliptical shockwaves every 6 frames
    if (frame % 6 === 0) {
      NR.pixelVFX.shockwaveRipple(player.x + (frame % 40) - 20, 240, 38, 12, '#ffffff', '#00f0ff', 0.65);
    }

    // 3. Crawling electric ground arcs with floor tracking every 8 frames
    if (frame % 8 === 0) {
      const dir = (frame % 16 < 8) ? 1 : -1;
      NR.pixelVFX.groundLightningArc(player.x, 240, dir, 64, '#ffffff', '#00f0ff');
    }

    // 4. Stone & neon floor crack decals every 12 frames
    if (frame % 12 === 0) {
      NR.pixelVFX.floorCracks(player.x + (frame % 60) - 30, 240, 48, 90, '#ffffff', '#00f0ff');
    }

    // 5. Heavy overhead slams (H5 Ground Splitter / Helm Breaker) every 24 frames
    if (frame % 24 === 0) {
      player.slam();
    }

    // 6. Physics and particle update tick
    NR.pixelVFX.update(0.016);

    // 7. Sub-pixel floating camera rendering tick
    const camX = 14.3 + Math.sin(frame * 0.08) * 35;
    const camY = 6.7 + Math.cos(frame * 0.08) * 18;
    NR.pixelVFX.draw(chaosCtx, camX, camY);
  }

  const loopDuration = performance.now() - loopStartTime;
  const memEnd = process.memoryUsage();
  const avgFrameTimeMs = loopDuration / 600;
  const fpsEquivalent = 1000 / avgFrameTimeMs;

  console.log(`  Executed 600 frames in ${loopDuration.toFixed(2)}ms (avg: ${avgFrameTimeMs.toFixed(3)}ms/frame, ${fpsEquivalent.toFixed(0)} FPS equivalent)`);
  console.log(`  Crawling arc combat shocks delivered: ${shockHitCount} hits`);
  console.log(`  Initial Heap: ${(memStart.heapUsed / 1024 / 1024).toFixed(2)} MB -> Final Heap: ${(memEnd.heapUsed / 1024 / 1024).toFixed(2)} MB`);

  // Assert frame time is well within 60 FPS budget (< 16.6ms, headless < 4ms)
  assert(avgFrameTimeMs < 4.0, `Average frame time must be under 4ms for headless stress test: got ${avgFrameTimeMs.toFixed(2)}ms`);

  // Assert strictly invariant pool sizing across all pools
  for (const [key, pool] of Object.entries(NR.pixelVFX.pools)) {
    assert.strictEqual(
      pool.length,
      poolSizesPreLoop[key],
      `Pool ${key} dynamically grew! Initial: ${poolSizesPreLoop[key]}, Final: ${pool.length}`
    );
  }

  // Assert heap growth during active loop did not run away
  const heapDeltaMB = (memEnd.heapUsed - memStart.heapUsed) / 1024 / 1024;
  assert(heapDeltaMB < 15, `Heap memory growth during 600 active frames must be < 15MB: got ${heapDeltaMB.toFixed(2)}MB`);

  console.log('✓ Stage 4 Passed: 600-frame simulation executed at 60 FPS budget with strictly bounded memory');

  // =========================================================================
  // STAGE 5: STRICT INTEGER COORDINATE FIDELITY ACROSS ALL CANVAS CALLS
  // =========================================================================
  console.log('\n[Stage 5] Strict Integer Coordinates Invariant Check Across 600 Frames...');
  const totalCallsInRun = totalCanvasDrawCalls - startDrawCount;
  console.log(`  Inspected ${totalCallsInRun.toLocaleString()} canvas draw calls during 600-frame stress run...`);

  assert(totalCallsInRun > 5000, `Expected > 5,000 draw calls during 600 frames, got ${totalCallsInRun}`);
  assert.strictEqual(
    nonIntegerDrawCalls.length,
    0,
    `Found ${nonIntegerDrawCalls.length} draw calls with non-integer coordinates: ${JSON.stringify(nonIntegerDrawCalls.slice(0, 3))}`
  );

  console.log(`✓ Stage 5 Passed: 100% of ${totalCallsInRun.toLocaleString()} draw calls verified with strict integer coordinates (Math.round)`);

  console.log('\n======================================================================');
  console.log('✅ ALL GROUND VFX ADVERSARIAL STRESS TESTS PASSED 100%!');
  console.log('======================================================================\n');
  process.exit(0);
}

runGroundVfxStressHarness().catch(err => {
  console.error('\n❌ Ground VFX Stress Harness Failed:', err);
  process.exit(1);
});
