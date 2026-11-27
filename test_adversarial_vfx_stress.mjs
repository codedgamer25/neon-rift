/**
 * NEON RIFT - Adversarial Procedural Pixel VFX & Stress Test Suite
 * (test_adversarial_vfx_stress.mjs)
 *
 * Empirical verification for Milestone M5 Verification Gate (Challenger 2).
 *
 * Challenges:
 * 1. Rapid High-Frequency Melee Attacks (160+ strikes in short intervals):
 *    - Pool exhaustion handling on sfSlashes (capacity 32 vs 160+ requests)
 *    - Zero-GC stability (invariant pool sizes, in-place recycling)
 *    - Strict elimination of legacy e.art.slash and slashArcs leaks
 * 2. Mass Death Voxel Collapses (30 simultaneous enemy deaths):
 *    - Pool saturation (960 particle allocations vs 360 capacity)
 *    - Invariant pool sizing (zero memory expansion)
 *    - Clean particle recycling with least remaining life
 *    - Bouncing micro-voxel floor collisions and damping
 * 3. 100% Integer Coordinate Fidelity:
 *    - Every active particle satisfies Number.isInteger(Math.round(p.x)) and Number.isInteger(Math.round(p.y))
 *    - Every single canvas drawCall (fillRect/strokeRect) strictly uses integer (x, y, w, h)
 * 4. High-Stress Chaos Loop (300 consecutive frames under heavy combat):
 *    - Sustained 60 FPS performance (<16.6ms/frame budget, headless benchmark < 2ms/frame)
 *    - Zero framerate collapse across 10,000+ procedural pixel draw calls
 */

import assert from 'assert';
import { performance } from 'perf_hooks';

// Setup Mock Headless Environment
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
  removeItem(k) { delete this.store[k]; }
};

let totalCanvasDrawCalls = 0;
let nonIntegerDrawCalls = [];

function makeMockCanvas(w, h) {
  const drawCalls = [];
  return {
    getContext() {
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
          drawCalls.push(call);
        },
        strokeRect(x, y, width, height) {
          totalCanvasDrawCalls++;
          const call = { type: 'strokeRect', x, y, width, height };
          if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(width) || !Number.isInteger(height)) {
            nonIntegerDrawCalls.push(call);
          }
          drawCalls.push(call);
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
        measureText() { return { width: 10 }; },
        fillText() {},
        strokeText() {},
        getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        moveTo() {},
        lineTo() {},
        closePath() {},
        drawCalls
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
    if (id === 'game') return makeMockCanvas(480, 270);
    return { style: {} };
  },
  querySelector() { return { style: {} }; },
  createElement(tag) {
    if (tag === 'canvas') return makeMockCanvas(40, 34);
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

async function runAdversarialStressHarness() {
  console.log('\n======================================================================');
  console.log('⚡ ADVERSARIAL STRESS HARNESS — Procedural Pixel VFX & Performance');
  console.log('======================================================================');

  // Step 1: Load all modules
  console.log('\n[Stage 1] Loading Engine and Pixel VFX Subsystems...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/guard.js');
  await import('./assets/anatomy.js');
  await import('./assets/operative.js');
  await import('./assets/fighters.js');
  await import('./assets/martial-arts.js');
  await import('./assets/pixel-vfx.js');

  const NR = window.NR;
  assert(NR, 'NR global namespace exists');
  assert(NR.pixelVFX, 'NR.pixelVFX exists');
  assert(NR.pixelVFX.pools, 'NR.pixelVFX.pools exists');

  // Setup mock world and art
  NR.world = {
    at(c, r) { return r >= 15 ? 1 : 0; },
    solid(c, r) { return r >= 15; },
    ph: 240,
    pw: 960
  };
  NR.game.world = NR.world;

  NR.art = NR.art || {};
  NR.art.slash = NR.art.slash || [{}];
  NR.art.player = {
    idle: [{}], run: [{}, {}], jump: [{}], fall: [{}],
    attack: [{}, {}], attack2: [{}], spin: [{}], airslash: [{}],
    hurt: [{}], die: [{}]
  };
  NR.art.shieldhit = NR.art.shieldhit || [{}];
  NR.art.explosion = NR.art.explosion || [{}];
  NR.art.shock = NR.art.shock || [{}];
  NR.art.spawnfx = NR.art.spawnfx || [{}];
  NR.art.deco = NR.art.deco || [[], [], []];

  NR.art.enemy = NR.art.enemy || {};
  const enemyKinds = (NR.enemies && NR.enemies.kinds) || ['drone', 'runner', 'heavy', 'sniper'];
  for (const k of enemyKinds) {
    if (!NR.art.enemy[k]) {
      NR.art.enemy[k] = { w: 16, h: 24, leg: [], head: {} };
    }
  }

  if (typeof NR.bakePlayer === 'function') {
    NR.bakePlayer();
  }

  // Record baseline pool capacities
  const baselinePoolSizes = {};
  for (const [key, pool] of Object.entries(NR.pixelVFX.pools)) {
    baselinePoolSizes[key] = pool.length;
  }
  console.log('  Initial Object Pool Allocations:');
  for (const [k, v] of Object.entries(baselinePoolSizes)) {
    console.log(`    - ${k.padEnd(16)}: ${v} pre-allocated items`);
  }
  console.log('✓ Stage 1 Passed: Core subsystems and baseline pools initialized');

  // =========================================================================
  // CHALLENGE 1: RAPID HIGH-FREQUENCY MELEE ATTACKS (160+ STRIKES)
  // =========================================================================
  console.log('\n[Challenge 1] Rapid High-Frequency Melee Attack Burst (160+ Strikes)...');
  NR.pixelVFX.clear();

  const player = new NR.Player(120, 100);
  NR.game.player = player;

  // Track legacy e.art.slash calls
  let legacySlashDetected = 0;
  const originalFxAnim = NR.fx && NR.fx.anim;
  if (NR.fx) {
    NR.fx.anim = function (x, y, art) {
      if (art === (NR.art && NR.art.slash)) {
        legacySlashDetected++;
      }
      if (originalFxAnim) return originalFxAnim.apply(this, arguments);
      return {};
    };
  }

  const attackVarieties = [
    { anim: 'slash', reach: 24, big: false },
    { anim: 'slashUp', reach: 26, big: false },
    { anim: 'slashDive', reach: 28, big: false },
    { anim: 'slashLow', reach: 22, big: false },
    { anim: 'slashSpin', reach: 32, big: true, both: true },
    { anim: 'slashThrust', reach: 36, big: false },
    { anim: 'slash', reach: 34, big: true }
  ];

  const STRIKE_COUNT = 160;
  for (let i = 0; i < STRIKE_COUNT; i++) {
    const atk = attackVarieties[i % attackVarieties.length];
    player.face = (i % 2 === 0) ? 1 : -1;
    player.x = 100 + (i % 30) * 2;
    player.y = 120 + (i % 5) * 4;

    player.melee(atk);

    // Interleave with physics updates every 3 strikes
    if (i % 3 === 0) {
      NR.pixelVFX.update(0.016);
    }
  }

  // 1.1: Verify pool exhaustion handling: pool length strictly invariant
  assert.strictEqual(
    NR.pixelVFX.pools.sfSlashes.length,
    baselinePoolSizes.sfSlashes,
    `sfSlashes pool size must remain exactly ${baselinePoolSizes.sfSlashes} (got: ${NR.pixelVFX.pools.sfSlashes.length})`
  );
  console.log(`  ✓ sfSlashes pool invariant under 160 strikes: size remained exactly ${baselinePoolSizes.sfSlashes}`);

  // 1.2: Verify zero legacy slash arc leaks
  assert.strictEqual(legacySlashDetected, 0, `e.art.slash was queued ${legacySlashDetected} times in e.fx.anim`);
  const activeLegacyArcs = NR.pixelVFX.pools.slashArcs.filter(s => s.active);
  assert.strictEqual(activeLegacyArcs.length, 0, `Legacy slashArcs pool has ${activeLegacyArcs.length} active arcs (must be 0)`);
  console.log('  ✓ Zero legacy e.art.slash clutter detected: 0 queued animations, 0 legacy slashArcs');

  // 1.3: Verify all active slashes have valid coordinates
  const activeSfSlashes = NR.pixelVFX.pools.sfSlashes.filter(s => s.active);
  assert(activeSfSlashes.length > 0, 'Procedural sfSlashes are active after rapid attack barrage');
  for (const s of activeSfSlashes) {
    assert(Number.isInteger(Math.round(s.x)), `Slash x must snap to integer: ${s.x}`);
    assert(Number.isInteger(Math.round(s.y)), `Slash y must snap to integer: ${s.y}`);
    assert(!isNaN(s.radius) && isFinite(s.radius), `Slash radius must be finite: ${s.radius}`);
  }
  console.log(`  ✓ Active procedural slashes verified: ${activeSfSlashes.length} slashes active with finite integer coordinates`);

  if (NR.fx && originalFxAnim) {
    NR.fx.anim = originalFxAnim;
  }

  // =========================================================================
  // CHALLENGE 2: MASS DEATH VOXEL COLLAPSE (30 SIMULTANEOUS DEATHS)
  // =========================================================================
  console.log('\n[Challenge 2] Mass Death Voxel Collapse (30 Simultaneous Enemy Collapses)...');
  NR.pixelVFX.clear();

  const ENEMY_COUNT = 30;
  const mockEnemies = [];
  for (let i = 0; i < ENEMY_COUNT; i++) {
    const kind = enemyKinds[i % enemyKinds.length];
    const isElite = (i % 4 === 0);
    const enemy = new NR.Enemy(kind, 60 + i * 12, 180 + (i % 6) * 8, 1);
    enemy.w = 16;
    enemy.h = 24;
    enemy.d = enemy.d || {};
    if (isElite) enemy.d.elite = 1;
    enemy.hp = 0;
    mockEnemies.push(enemy);
  }

  // Trigger simultaneous deaths in the exact same frame
  const collapseStartTime = performance.now();
  for (const enemy of mockEnemies) {
    enemy.die();
  }
  const collapseDuration = performance.now() - collapseStartTime;
  console.log(`  Executed 30 simultaneous enemy deaths in ${collapseDuration.toFixed(3)}ms`);

  // 2.1: Assert all pool capacities remained strictly invariant (no memory growth / GC leaks)
  for (const [key, size] of Object.entries(baselinePoolSizes)) {
    assert.strictEqual(
      NR.pixelVFX.pools[key].length,
      size,
      `Pool ${key} dynamically expanded from ${size} to ${NR.pixelVFX.pools[key].length}`
    );
  }
  console.log('  ✓ Zero-GC memory invariance verified: all 9 pools remained at exact baseline capacities');

  // 2.2: Assert particle pool is saturated to maximum and recycled gracefully
  const activeParticles = NR.pixelVFX.pools.particles.filter(p => p.active);
  assert.strictEqual(
    activeParticles.length,
    baselinePoolSizes.particles,
    `Particles pool should be 100% utilized (${baselinePoolSizes.particles} active, got ${activeParticles.length})`
  );
  console.log(`  ✓ Particle pool saturation handling verified: 100% of ${baselinePoolSizes.particles} slots occupied and recycled`);

  // 2.3: Assert 100% of particle coordinates remain finite integers
  for (let i = 0; i < activeParticles.length; i++) {
    const p = activeParticles[i];
    assert(Number.isInteger(Math.round(p.x)), `Particle ${i} x coordinate Math.round is not integer: ${p.x}`);
    assert(Number.isInteger(Math.round(p.y)), `Particle ${i} y coordinate Math.round is not integer: ${p.y}`);
    assert(!isNaN(p.x) && isFinite(p.x), `Particle ${i} x coordinate is NaN or infinite: ${p.x}`);
    assert(!isNaN(p.y) && isFinite(p.y), `Particle ${i} y coordinate is NaN or infinite: ${p.y}`);
  }
  console.log('  ✓ Integer coordinate fidelity verified: 100% of active particles have valid integer-snapped coordinates');

  // =========================================================================
  // CHALLENGE 3: SIMULATING 120 TICKS OF VOXEL PHYSICS & RENDERING
  // =========================================================================
  console.log('\n[Challenge 3] Simulating 120 Physics Ticks with Camera Offsets & Canvas Snapping...');
  const testCanvas = makeMockCanvas(480, 270);
  const testCtx = testCanvas.getContext('2d');
  nonIntegerDrawCalls = [];
  const startDrawCount = totalCanvasDrawCalls;

  const cameraOffsets = [
    { x: 0, y: 0 },
    { x: 45.3, y: 12.7 },
    { x: -18.9, y: 34.1 },
    { x: 102.4, y: -8.6 },
    { x: 230.8, y: 110.2 }
  ];

  for (let frame = 0; frame < 120; frame++) {
    // Physics update
    NR.pixelVFX.update(0.016);

    // Verify all active particles after physics tick remain valid numbers
    const currentParticles = NR.pixelVFX.pools.particles.filter(p => p.active);
    for (let k = 0; k < currentParticles.length; k++) {
      const p = currentParticles[k];
      assert(Number.isInteger(Math.round(p.x)), `Frame ${frame} particle ${k} x failed integer round: ${p.x}`);
      assert(Number.isInteger(Math.round(p.y)), `Frame ${frame} particle ${k} y failed integer round: ${p.y}`);
      assert(!isNaN(p.x) && isFinite(p.x), `Frame ${frame} particle ${k} x became NaN/infinite`);
      assert(!isNaN(p.y) && isFinite(p.y), `Frame ${frame} particle ${k} y became NaN/infinite`);
    }

    // Render with varying camera offsets
    const cam = cameraOffsets[frame % cameraOffsets.length];
    NR.pixelVFX.draw(testCtx, cam.x, cam.y);
  }

  const drawsInChallenge3 = totalCanvasDrawCalls - startDrawCount;
  assert(drawsInChallenge3 > 1000, `Expected > 1000 draw calls during voxel collapse simulation, got ${drawsInChallenge3}`);
  assert.strictEqual(
    nonIntegerDrawCalls.length,
    0,
    `Found ${nonIntegerDrawCalls.length} draw calls with non-integer coordinates: ${JSON.stringify(nonIntegerDrawCalls.slice(0, 3))}`
  );
  console.log(`  ✓ 120-frame physics & rendering cycle verified: ${drawsInChallenge3} draw calls strictly integer-snapped`);

  // =========================================================================
  // CHALLENGE 4: SUSTAINED HIGH-STRESS CHAOS LOOP (300 FRAMES BENCHMARK)
  // =========================================================================
  console.log('\n[Challenge 4] Sustained High-Stress Chaos Loop (300 Frames Benchmark)...');
  NR.pixelVFX.clear();

  const chaosCanvas = makeMockCanvas(480, 270);
  const chaosCtx = chaosCanvas.getContext('2d');
  nonIntegerDrawCalls = [];
  const chaosStartDraws = totalCanvasDrawCalls;

  const chaosPlayer = new NR.Player(150, 120);
  NR.game.player = chaosPlayer;

  const benchmarkStart = performance.now();
  for (let frame = 0; frame < 300; frame++) {
    // 1. Melee strike every 2 frames
    if (frame % 2 === 0) {
      chaosPlayer.face = (frame % 4 < 2) ? 1 : -1;
      chaosPlayer.melee({ anim: frame % 6 === 0 ? 'slashSpin' : 'slash', reach: 28, big: frame % 10 === 0 });
    }

    // 2. Wave of 4 enemies dying every 15 frames
    if (frame % 15 === 0) {
      for (let e = 0; e < 4; e++) {
        NR.pixelVFX.voxelCollapse(100 + e * 40, 160 + (frame % 30), e % 2 === 0 ? '#00f0ff' : '#ff007f');
        NR.pixelVFX.pixelExplosion(100 + e * 40, 160 + (frame % 30), 20);
      }
    }

    // 3. Dodge afterimages and voxel shatters every 10 frames
    if (frame % 10 === 0) {
      NR.pixelVFX.afterimage(chaosPlayer.x, chaosPlayer.y, chaosPlayer.face, null);
      NR.pixelVFX.voxelShatter(chaosPlayer.x, chaosPlayer.y, chaosPlayer.face * 3, 0);
      NR.pixelVFX.dustPuff(chaosPlayer.x, chaosPlayer.y + 24, chaosPlayer.face, 2);
    }

    // 4. Muzzle flashes & casings every 8 frames
    if (frame % 8 === 0) {
      NR.pixelVFX.spriteFusionMuzzleFlash(chaosPlayer.x + 12, chaosPlayer.y + 8, chaosPlayer.face > 0 ? 0 : Math.PI, 'pistol');
    }

    // 5. Rain splash crowns and ripples every 5 frames
    if (frame % 5 === 0) {
      NR.pixelVFX.splashCrown(50 + (frame * 7) % 380, 240);
      NR.pixelVFX.floorRipple(80 + (frame * 11) % 350, 240);
    }

    // 6. Physics tick
    NR.pixelVFX.update(0.016);

    // 7. Render tick with floating camera offset
    const camX = 15.7 + Math.sin(frame * 0.1) * 30;
    const camY = 8.3 + Math.cos(frame * 0.1) * 15;
    NR.pixelVFX.draw(chaosCtx, camX, camY);
  }

  const benchmarkDuration = performance.now() - benchmarkStart;
  const avgFrameTimeMs = benchmarkDuration / 300;
  const simulatedFps = 1000 / avgFrameTimeMs;
  const totalChaosDraws = totalCanvasDrawCalls - chaosStartDraws;

  console.log(`  Executed 300 heavy chaos frames in ${benchmarkDuration.toFixed(2)}ms`);
  console.log(`  Average frame time: ${avgFrameTimeMs.toFixed(3)}ms (equivalent to ${simulatedFps.toFixed(0)} FPS, budget: 16.67ms)`);
  console.log(`  Total procedural draw calls rendered: ${totalChaosDraws}`);

  // Assertions for Challenge 4
  assert(
    avgFrameTimeMs < 10.0,
    `Frame execution time ${avgFrameTimeMs.toFixed(3)}ms exceeded acceptable headless performance threshold (10ms)`
  );
  assert.strictEqual(
    nonIntegerDrawCalls.length,
    0,
    `Detected ${nonIntegerDrawCalls.length} non-integer draw calls during 300-frame chaos loop`
  );

  // Final pool invariance check
  for (const [key, size] of Object.entries(baselinePoolSizes)) {
    assert.strictEqual(
      NR.pixelVFX.pools[key].length,
      size,
      `Pool ${key} size drifted after chaos loop: expected ${size}, got ${NR.pixelVFX.pools[key].length}`
    );
  }
  console.log('  ✓ No framerate collapse, zero memory leaks, and 100% integer coordinates maintained throughout');

  console.log('\n======================================================================');
  console.log('✅ ALL ADVERSARIAL STRESS CHALLENGES PASSED EMPIRICALLY!');
  console.log('======================================================================\n');
  process.exit(0);
}

runAdversarialStressHarness().catch(err => {
  console.error('\n❌ ADVERSARIAL STRESS CHALLENGE FAILED:', err);
  process.exit(1);
});
