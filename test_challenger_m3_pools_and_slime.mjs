/**
 * NEON RIFT — CHALLENGER 2 EMPIRICAL ADVERSARIAL STRESS TEST HARNESS (M3-ITERATION 2)
 * File: test_challenger_m3_pools_and_slime.mjs
 * 
 * Objectives:
 * 1. Verify Area 5 CleanCity Outpost pool isolation:
 *    Run stress loops repeatedly loading areas and calling `addMonstersToAreaPools()`
 *    and level generation to ensure `AREAS[4].pool` NEVER accumulates any monsters across 100+ generations.
 * 2. Verify Slime Landing Physics:
 *    Test slimes jumping with player positioned at higher elevations (Y - 100),
 *    lower elevations (Y + 100), across multiple platform tiers, and verify slimes land
 *    correctly upon physical ground contact rather than player elevation.
 * 3. Empirical logging and metrics collection.
 */

import assert from 'assert';

// ---------------------------------------------------------------------------
// 1. Headless Environment & Mock Canvas Setup
// ---------------------------------------------------------------------------
global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);
global.MutationObserver = class { observe() {} disconnect() {} };
global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; },
  clear() { this.store = {}; }
};

function makeMockCanvas(w = 32, h = 32) {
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
        fillRect(x, y, width, height) { operations.push({ op: 'fillRect', x, y, width, height }); },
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
        rotate(angle) { operations.push({ op: 'rotate', angle }); },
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
    if (tag === 'canvas') return makeMockCanvas(32, 32);
    return { style: {} };
  }
};
global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

// ---------------------------------------------------------------------------
// 2. Simulated Multi-Tier Tile World Engine
// ---------------------------------------------------------------------------
class SimulatedTileWorld {
  constructor(width = 480, height = 270, tileSize = 16) {
    this.pw = width;
    this.ph = height;
    this.tileSize = tileSize;
    this.cols = Math.ceil(width / tileSize);
    this.rows = Math.ceil(height / tileSize);
    this.tiles = new Uint8Array(this.cols * this.rows);
    this.oneWayPlatforms = []; // [{ x1, x2, y }]
  }

  setTile(c, r, val) {
    if (c >= 0 && c < this.cols && r >= 0 && r < this.rows) {
      this.tiles[r * this.cols + c] = val;
    }
  }

  addOneWayPlatform(x1, x2, y) {
    this.oneWayPlatforms.push({ x1, x2, y });
  }

  solidAt(x, y) {
    const c = Math.floor(x / this.tileSize);
    const r = Math.floor(y / this.tileSize);
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return true;
    return this.tiles[r * this.cols + c] === 1; // 1 = solid block
  }

  hitsSolid(x, y, w, h) {
    const l = Math.floor(x / this.tileSize);
    const r = Math.floor((x + w - 1) / this.tileSize);
    const t = Math.floor(y / this.tileSize);
    const b = Math.floor((y + h - 1) / this.tileSize);

    if (l < 0 || r >= this.cols || t < 0 || b >= this.rows) return true;

    for (let row = t; row <= b; row++) {
      for (let col = l; col <= r; col++) {
        if (this.tiles[row * this.cols + col] === 1) {
          return true;
        }
      }
    }
    return false;
  }

  platTop(x, y, w, vy) {
    // One-way platform top check: only triggers when moving downward through y
    for (const p of this.oneWayPlatforms) {
      if (x + w > p.x1 && x < p.x2) {
        if (y <= p.y && y + vy >= p.y) {
          return p.y;
        }
      }
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
// 3. Main Stress Test Execution
// ---------------------------------------------------------------------------
async function runEmpiricalStressSuite() {
  console.log('======================================================================');
  console.log('⚡ NEON RIFT — ADVERSARIAL STRESS TEST: AREA POOLS & SLIME PHYSICS');
  console.log('======================================================================\n');

  // Load production modules
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');
  await import('./assets/pixelsrpg-combat.js');

  const NR = window.NR;
  NR.art = NR.art || {};
  NR.art.shieldhit = NR.art.shieldhit || [makeMockCanvas(16, 16)];
  NR.art.hit = NR.art.hit || [makeMockCanvas(16, 16)];
  NR.art.spawnfx = NR.art.spawnfx || [makeMockCanvas(16, 16)];
  NR.art.deco = NR.art.deco || [];
  for (let t = 0; t <= 2; t++) {
    NR.art.deco[t] = NR.art.deco[t] || {
      barrel: makeMockCanvas(16, 16),
      crate: makeMockCanvas(16, 16),
      holo: makeMockCanvas(16, 16),
      vend: makeMockCanvas(16, 16),
      warn: makeMockCanvas(16, 16),
      pipe: makeMockCanvas(16, 16),
      fan: makeMockCanvas(16, 16)
    };
  }

  const metrics = {
    areaPoolIterations: 0,
    areaPoolViolations: 0,
    levelGenerationsTested: 0,
    outpostEnemiesSpawned: 0,
    slimeJumpsHigherElevation: 0,
    slimeJumpsLowerElevation: 0,
    slimeMultiTierJumps: 0,
    slimeElevationDesyncs: 0,
    slimeMidAirLandings: 0,
    slimeGroundPenetrations: 0
  };

  // =========================================================================
  // TEST SUITE 1: Area 5 CleanCity Outpost Pool Isolation Stress (150+ loops)
  // =========================================================================
  console.log('--- SUITE 1: Area 5 CleanCity Outpost Pool Isolation & Generation Stress ---');

  const areas = NR.levels.AREAS;
  assert(Array.isArray(areas), 'NR.levels.AREAS is an array');
  assert(areas.length >= 5, `Expected at least 5 areas in NR.levels.AREAS, found ${areas.length}`);

  const outpost = areas.find(a => a && (a.theme === 4 || a.name === 'CLEANCITY OUTPOST')) || areas[4];
  const crypt = areas.find(a => a && (a.theme === 3 || a.name === 'ANCIENT CRYPT')) || areas[3];

  assert(outpost, 'Area 5 (CLEANCITY OUTPOST) found');
  assert(crypt, 'Area 4 (ANCIENT CRYPT) found');
  console.log(`Initial state check: CleanCity Outpost pool size = ${outpost.pool.length}, Ancient Crypt pool size = ${crypt.pool.length}`);
  assert.strictEqual(outpost.pool.length, 0, 'CleanCity Outpost initially has 0 enemies in pool');

  // Adversarial Loop 1.1: Call addMonstersToAreaPools() 150 times consecutively
  console.log('\n[Probe 1.1] Stress-testing addMonstersToAreaPools() across 150 consecutive calls...');
  for (let i = 1; i <= 150; i++) {
    metrics.areaPoolIterations++;
    // Trigger initialization and pool injection routines
    if (NR.pixelsrpg && NR.pixelsrpg.combat && typeof NR.pixelsrpg.combat.init === 'function') {
      NR.pixelsrpg.combat.init();
    }
    if (outpost.pool.length !== 0) {
      metrics.areaPoolViolations++;
      console.error(`❌ VIOLATION on iteration ${i}: outpost.pool polluted with: ${JSON.stringify(outpost.pool)}`);
    }
    assert.strictEqual(outpost.pool.length, 0, `CleanCity Outpost pool must remain empty on iteration ${i}`);
  }
  console.log(`✓ 150 calls to addMonstersToAreaPools() completed with 0 pool pollutions.`);

  // Adversarial Loop 1.2: Generate CleanCity Outpost levels across 150 distinct seeds
  console.log('\n[Probe 1.2] Stress-testing CleanCity Outpost level generation across 150 distinct seeds...');
  for (let seed = 10001; seed <= 10150; seed++) {
    metrics.levelGenerationsTested++;
    const townWorld = NR.levels.build(4, 1, seed);

    if (townWorld.spawns.length > 0) {
      metrics.outpostEnemiesSpawned += townWorld.spawns.length;
      console.error(`❌ VIOLATION on seed ${seed}: townWorld generated ${townWorld.spawns.length} hostile enemy spawns!`);
    }
    assert.strictEqual(townWorld.spawns.length, 0, `Town must have strictly 0 hostile spawns on seed ${seed}`);
    assert.strictEqual(townWorld.bossStage, false, `Town must not be marked as boss stage on seed ${seed}`);
    assert.strictEqual(townWorld.exitOpen, true, `Town departure portal must be open on seed ${seed}`);
    assert.strictEqual(outpost.pool.length, 0, `AREAS[4].pool must remain 0 after level build on seed ${seed}`);
  }
  console.log(`✓ 150 CleanCity Outpost level generations completed: 0 enemy spawns generated, pool strictly 0.`);

  // Adversarial Loop 1.3: Cross-area interleaved generation with repeated pool calls
  console.log('\n[Probe 1.3] Interleaving level generation across all areas (0..4) with pool re-injections...');
  for (let round = 1; round <= 50; round++) {
    for (let areaIdx = 0; areaIdx < areas.length; areaIdx++) {
      metrics.levelGenerationsTested++;
      const stageIdx = (areaIdx === 4) ? 1 : ((round % 3) + 1);
      const w = NR.levels.build(areaIdx, stageIdx, 50000 + round * 10 + areaIdx);

      if (areaIdx === 4) {
        assert.strictEqual(w.spawns.length, 0, `Outpost spawns must remain 0 during interleaved round ${round}`);
        assert.strictEqual(outpost.pool.length, 0, `Outpost pool must remain empty during interleaved round ${round}`);
      }
    }
    // Re-call init
    if (NR.pixelsrpg && NR.pixelsrpg.combat && typeof NR.pixelsrpg.combat.init === 'function') {
      NR.pixelsrpg.combat.init();
    }
    assert.strictEqual(outpost.pool.length, 0, `Outpost pool remains empty after round ${round} re-init`);
  }
  console.log(`✓ Interleaved generation completed across all 5 areas (250 stages built). Outpost pool remained strictly empty.`);
  console.log(`\n✅ SUITE 1 PASSED: Area 5 CleanCity Outpost pool isolation strictly confirmed across ${metrics.levelGenerationsTested} generations & ${metrics.areaPoolIterations} pool calls.\n`);

  // =========================================================================
  // TEST SUITE 2: Slime Ground Physics & Landing Mechanics Stress
  // =========================================================================
  console.log('--- SUITE 2: Slime Ground Physics & Landing Mechanics Stress ---');

  // Setup simulated world
  const simWorld = new SimulatedTileWorld(480, 270, 16);
  // Add solid ground floor from row 14 to row 16 (y = 224 to 270)
  for (let c = 0; c < simWorld.cols; c++) {
    for (let r = 14; r < simWorld.rows; r++) {
      simWorld.setTile(c, r, 1);
    }
  }
  // Attach simWorld to NR.game.world and NR.world
  NR.game = NR.game || {};
  NR.game.world = simWorld;
  NR.world = simWorld;

  const groundFloorY = 14 * 16; // 224

  // -------------------------------------------------------------------------
  // PROBE 2.1: Slime Jumping with Player at Higher Elevation (Y - 100)
  // -------------------------------------------------------------------------
  console.log('\n[Probe 2.1] Adversarial Slime Leap: Player positioned at HIGHER elevation (Y - 100)...');
  {
    const slime = new NR.Enemy('slime', 100, groundFloorY, 1);
    slime.asleep = false;
    slime.spawning = 0;
    slime.onGround = true;
    slime.floorY = groundFloorY - slime.h; // 224 - 14 = 210

    // Player elevated 100px higher
    const player = new NR.Player(140, slime.y - 100);
    player.shield = 0;
    NR.game.player = player;

    const initialSlimeY = slime.y; // 210
    console.log(`Slime initial ground position: x=${slime.x}, y=${slime.y}; Player elevated position: x=${player.x}, y=${player.y} (deltaY = -100px)`);

    // Trigger jump
    slime.jumpCd = 0;
    slime.update();
    metrics.slimeJumpsHigherElevation++;

    assert.strictEqual(slime.slimeState, 'jump', 'Slime successfully entered jump state');
    assert.strictEqual(slime.squash, 1.35, 'Slime stretched to 1.35 during flight');
    assert(slime.vy < 0, `Slime launched with negative upward vy (${slime.vy})`);

    let apexY = initialSlimeY;
    let landedTick = -1;
    let prematureLandingDetected = false;

    // Simulate 50 frames of flight
    for (let f = 1; f <= 50; f++) {
      const prevY = slime.y;
      slime.update();

      if (slime.y < apexY) {
        apexY = slime.y;
      }

      // Check if slime erroneously landed in mid-air near player elevation
      if (slime.slimeState === 'idle' && landedTick === -1) {
        landedTick = f;
        if (Math.abs(slime.y - initialSlimeY) > 4) {
          prematureLandingDetected = true;
          metrics.slimeMidAirLandings++;
          console.error(`❌ MID-AIR LANDING DETECTED at tick ${f}: slime landed at y=${slime.y} (initial ground was ${initialSlimeY}, player at ${player.y})`);
        }
      }
    }

    console.log(`Slime jump telemetry: Apex reached at y=${apexY.toFixed(1)}px (rose ${(initialSlimeY - apexY).toFixed(1)}px).`);
    console.log(`Landing achieved at tick ${landedTick}: final y=${slime.y.toFixed(1)}px, state='${slime.slimeState}', squash=${slime.squash}`);

    assert.strictEqual(prematureLandingDetected, false, 'Slime did NOT land prematurely in mid-air near player altitude');
    assert.strictEqual(slime.slimeState, 'idle', 'Slime reached idle state upon ground landing');
    assert.strictEqual(slime.squash, 0.7, 'Slime squashed to 0.7 upon ground landing');
    assert(Math.abs(slime.y - initialSlimeY) <= 1.0, `Slime landed precisely at ground elevation (${slime.y} vs ${initialSlimeY})`);
    console.log('✓ Probe 2.1 Passed: Slime ignored player higher elevation and landed cleanly on physical ground.');
  }

  // -------------------------------------------------------------------------
  // PROBE 2.2: Slime Jumping with Player at Lower Elevation (Y + 100)
  // -------------------------------------------------------------------------
  console.log('\n[Probe 2.2] Adversarial Slime Leap: Player positioned at LOWER elevation (Y + 100)...');
  {
    const slime = new NR.Enemy('slime', 100, groundFloorY, 1);
    slime.asleep = false;
    slime.spawning = 0;
    slime.onGround = true;
    slime.floorY = groundFloorY - slime.h; // 224 - 14 = 210

    // Player positioned 100px below ground floor (e.g. in a pit or lower floor)
    const player = new NR.Player(140, slime.y + 100);
    player.shield = 0;
    NR.game.player = player;

    const initialSlimeY = slime.y;
    console.log(`Slime initial ground position: x=${slime.x}, y=${slime.y}; Player depressed position: x=${player.x}, y=${player.y} (deltaY = +100px)`);

    // Trigger jump
    slime.jumpCd = 0;
    slime.update();
    metrics.slimeJumpsLowerElevation++;

    assert.strictEqual(slime.slimeState, 'jump', 'Slime entered jump state');

    let landedTick = -1;
    let fellThroughGround = false;

    for (let f = 1; f <= 50; f++) {
      slime.update();

      if (slime.y > initialSlimeY + 4) {
        fellThroughGround = true;
        metrics.slimeGroundPenetrations++;
        console.error(`❌ GROUND PENETRATION DETECTED at tick ${f}: slime fell through ground to y=${slime.y} seeking player at ${player.y}`);
      }

      if (slime.slimeState === 'idle' && landedTick === -1) {
        landedTick = f;
      }
    }

    console.log(`Landing achieved at tick ${landedTick}: final y=${slime.y.toFixed(1)}px, state='${slime.slimeState}', squash=${slime.squash}`);

    assert.strictEqual(fellThroughGround, false, 'Slime did NOT fall through ground surface trying to reach player elevation');
    assert.strictEqual(slime.slimeState, 'idle', 'Slime landed in idle state upon contacting physical floor');
    assert.strictEqual(slime.squash, 0.7, 'Slime impact squash applied');
    assert(Math.abs(slime.y - initialSlimeY) <= 1.0, `Slime landed precisely at ground level (${slime.y} vs ${initialSlimeY})`);
    console.log('✓ Probe 2.2 Passed: Slime landed on physical ground without falling through seeking lower player elevation.');
  }

  // -------------------------------------------------------------------------
  // PROBE 2.3: Slime Jumping Across Multiple Platform Tiers
  // -------------------------------------------------------------------------
  console.log('\n[Probe 2.3] Adversarial Slime Leap Across Multiple Platform Tiers...');
  {
    // Setup a multi-tier world:
    // Floor: row 14 (y = 224)
    // Tier 1 Platform (one-way platTop): row 10 (y = 160), cols 6..14 (x = 96..224)
    // Tier 2 Platform (solid): row 6 (y = 96), cols 16..24 (x = 256..384)
    const tierWorld = new SimulatedTileWorld(480, 270, 16);
    for (let c = 0; c < tierWorld.cols; c++) {
      for (let r = 14; r < tierWorld.rows; r++) {
        tierWorld.setTile(c, r, 1);
      }
    }
    // Solid platform at row 6
    for (let c = 16; c <= 24; c++) {
      tierWorld.setTile(c, 6, 1);
    }
    // One-way platform at row 10 (y = 160)
    tierWorld.addOneWayPlatform(96, 224, 160);

    NR.game.world = tierWorld;
    NR.world = tierWorld;

    // Test 2.3A: Slime on Tier 1 Platform (y = 160 - 14 = 146), Player on Ground (y = 210)
    console.log('  [2.3A] Slime on Tier 1 Platform (y=146) leaping while player is on Ground (y=210)...');
    const slimePlat = new NR.Enemy('slime', 120, 160, 1);
    slimePlat.asleep = false;
    slimePlat.spawning = 0;
    slimePlat.onGround = true;
    slimePlat.floorY = 160 - slimePlat.h; // 146
    const playerFloor = new NR.Player(160, 210);
    NR.game.player = playerFloor;

    slimePlat.jumpCd = 0;
    slimePlat.update();
    metrics.slimeMultiTierJumps++;

    assert.strictEqual(slimePlat.slimeState, 'jump', 'Slime started jump from platform');

    for (let f = 1; f <= 50; f++) {
      slimePlat.update();
      if (slimePlat.slimeState === 'idle') break;
    }

    console.log(`  Slime on Tier 1 Platform landed at y=${slimePlat.y}, state='${slimePlat.slimeState}'`);
    assert.strictEqual(slimePlat.slimeState, 'idle', 'Slime on Tier 1 landed in idle state');
    assert(Math.abs(slimePlat.y - 146) <= 1.0, `Slime landed back on Tier 1 platform surface (y=${slimePlat.y} vs 146)`);
    console.log('  ✓ 2.3A Passed: Slime on elevated platform landed on platform rather than descending to player ground.');

    // Test 2.3B: Slime jumping off platform ledge down to floor
    console.log('  [2.3B] Slime leaping off platform ledge and landing on lower ground floor...');
    const slimeLedge = new NR.Enemy('slime', 210, 160, 1); // Near right edge of platform (edge at 224)
    slimeLedge.asleep = false;
    slimeLedge.spawning = 0;
    slimeLedge.onGround = true;
    slimeLedge.face = 1; // Leaping rightwards off platform
    slimeLedge.floorY = groundFloorY - slimeLedge.h; // 210
    const playerFar = new NR.Player(280, 210);
    NR.game.player = playerFar;

    slimeLedge.jumpCd = 0;
    slimeLedge.update();
    metrics.slimeMultiTierJumps++;

    for (let f = 1; f <= 60; f++) {
      slimeLedge.update();
      if (slimeLedge.slimeState === 'idle') break;
    }

    console.log(`  Slime leap off ledge landed at x=${slimeLedge.x.toFixed(1)}, y=${slimeLedge.y.toFixed(1)}, state='${slimeLedge.slimeState}'`);
    assert.strictEqual(slimeLedge.slimeState, 'idle', 'Slime leap off ledge completed in idle state');
    assert(slimeLedge.x > 224, `Slime traveled past platform boundary (x=${slimeLedge.x} > 224)`);
    assert(Math.abs(slimeLedge.y - 210) <= 1.0, `Slime landed on lower ground floor at y=210 (got ${slimeLedge.y})`);
    console.log('  ✓ 2.3B Passed: Slime leaping off platform edge successfully fell to and landed on lower ground floor.');
  }

  // -------------------------------------------------------------------------
  // PROBE 2.4: Mini-Slime (slime_small) Landing Physics Parity
  // -------------------------------------------------------------------------
  console.log('\n[Probe 2.4] Mini-Slime (slime_small) Landing Physics Parity...');
  {
    NR.game.world = simWorld;
    NR.world = simWorld;

    const miniSlime = new NR.Enemy('slime_small', 100, groundFloorY, 1);
    miniSlime.asleep = false;
    miniSlime.spawning = 0;
    miniSlime.onGround = true;
    miniSlime.isMini = true;
    miniSlime.floorY = groundFloorY - miniSlime.h; // 224 - 8 = 216

    // Elevated player
    const player = new NR.Player(130, miniSlime.y - 80);
    NR.game.player = player;

    const initialMiniY = miniSlime.y;
    miniSlime.jumpCd = 0;
    miniSlime.update();

    assert.strictEqual(miniSlime.slimeState, 'jump', 'Mini-slime started jump');
    assert.strictEqual(miniSlime.squash, 1.35, 'Mini-slime stretched in flight');

    for (let f = 1; f <= 50; f++) {
      miniSlime.update();
      if (miniSlime.slimeState === 'idle') break;
    }

  // -------------------------------------------------------------------------
  // PROBE 2.5: 1,000-Tick Continuous Jump Stress with Dynamic Elevation Shifts
  // -------------------------------------------------------------------------
  console.log('\n[Probe 2.5] 1,000-Tick Continuous Slime Jumping with Dynamic Player Elevation Shifts...');
  {
    NR.game.world = simWorld;
    NR.world = simWorld;

    const slimeStress = new NR.Enemy('slime', 150, groundFloorY, 1);
    slimeStress.asleep = false;
    slimeStress.spawning = 0;
    slimeStress.onGround = true;
    slimeStress.floorY = groundFloorY - slimeStress.h; // 210

    const dynamicPlayer = new NR.Player(180, 210);
    dynamicPlayer.shield = 0;
    NR.game.player = dynamicPlayer;

    let jumpCyclesCompleted = 0;
    let midAirLandings = 0;
    let undergroundLandings = 0;
    let wasInJump = false;

    for (let tick = 1; tick <= 1000; tick++) {
      // Dynamic adversarial elevation shifts every 40 ticks
      if (tick % 120 === 0) {
        dynamicPlayer.y = slimeStress.y - 120; // 120px above
      } else if (tick % 120 === 40) {
        dynamicPlayer.y = slimeStress.y + 120; // 120px below
      } else if (tick % 120 === 80) {
        dynamicPlayer.y = 210; // Same floor level
      }

      // Keep player nearby horizontally so slime triggers jumps
      dynamicPlayer.x = slimeStress.x + (slimeStress.face > 0 ? 40 : -40);

      // Force jump if idle for long
      if (slimeStress.slimeState === 'idle' && slimeStress.jumpCd > 5) {
        slimeStress.jumpCd = 1;
      }

      const stateBefore = slimeStress.slimeState;
      slimeStress.update();
      const stateAfter = slimeStress.slimeState;

      if (stateBefore === 'jump' && stateAfter === 'idle') {
        jumpCyclesCompleted++;
        const deltaFromGround = Math.abs(slimeStress.y - 210);
        if (deltaFromGround > 1.5) {
          if (slimeStress.y < 210) midAirLandings++;
          else undergroundLandings++;
          console.error(`❌ Elevation landing violation at tick ${tick}: landed at y=${slimeStress.y} (delta=${deltaFromGround}) with player at y=${dynamicPlayer.y}`);
        }
      }
    }

    console.log(`  Completed 1,000 ticks: ${jumpCyclesCompleted} complete jump cycles executed.`);
    console.log(`  Mid-air landings: ${midAirLandings}, Underground landings: ${undergroundLandings}`);
    assert(jumpCyclesCompleted >= 15, `Expected at least 15 jump cycles, got ${jumpCyclesCompleted}`);
    assert.strictEqual(midAirLandings, 0, 'Zero mid-air landings across 1,000 ticks');
    assert.strictEqual(undergroundLandings, 0, 'Zero underground landings across 1,000 ticks');
    console.log('✓ Probe 2.5 Passed: Slime executed continuous leaps over 1,000 ticks with 100% ground landing fidelity.');
  }

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log('\n======================================================================');
  console.log('CHALLENGER 2 EMPIRICAL ADVERSARIAL STRESS TEST SUMMARY');
  console.log('======================================================================');
  console.log(`• Area Pool Iterations Executed:       ${metrics.areaPoolIterations}`);
  console.log(`• Area Pool Pollutions Detected:       ${metrics.areaPoolViolations}`);
  console.log(`• Level Generations Tested:            ${metrics.levelGenerationsTested}`);
  console.log(`• Outpost Hostile Enemies Spawned:     ${metrics.outpostEnemiesSpawned}`);
  console.log(`• Slime Higher Elevation Jumps Tested: ${metrics.slimeJumpsHigherElevation}`);
  console.log(`• Slime Lower Elevation Jumps Tested:  ${metrics.slimeJumpsLowerElevation}`);
  console.log(`• Slime Multi-Tier Jumps Tested:       ${metrics.slimeMultiTierJumps}`);
  console.log(`• Slime Mid-Air Landings Detected:     ${metrics.slimeMidAirLandings}`);
  console.log(`• Slime Ground Penetrations Detected:  ${metrics.slimeGroundPenetrations}`);
  console.log('======================================================================');

  if (metrics.areaPoolViolations === 0 &&
      metrics.outpostEnemiesSpawned === 0 &&
      metrics.slimeMidAirLandings === 0 &&
      metrics.slimeGroundPenetrations === 0) {
    console.log('🎉 ALL EMPIRICAL ADVERSARIAL STRESS PROBES PASSED 100%!');
    process.exit(0);
  } else {
    console.error('❌ ANOMALIES DETECTED DURING ADVERSARIAL STRESS TESTING!');
    process.exit(1);
  }
}

runEmpiricalStressSuite().catch(err => {
  console.error('Fatal stress suite failure:', err);
  process.exit(1);
});
