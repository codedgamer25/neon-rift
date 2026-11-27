/**
 * NEON RIFT — Milestone 2 Adversarial Stress Test Suite
 * File: test_m2_adversarial.mjs
 *
 * EMPIRICAL ADVERSARIAL CHALLENGER:
 * Probes boundaries, procedural generation seeds, collision matrices,
 * hazard bounding boxes, and town hub invariants.
 */

import assert from 'assert';

// -------------------------------------------------------------------------
// Mock Environment
// -------------------------------------------------------------------------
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

// -------------------------------------------------------------------------
// Main Adversarial Harness
// -------------------------------------------------------------------------
async function runAdversarialChallenge() {
  console.log('\n======================================================================');
  console.log('⚔️  NEON RIFT — ADVERSARIAL STRESS HARNESS: MILESTONE 2');
  console.log('======================================================================\n');

  // Load engine & expansion
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');

  const NR = window.NR;
  assert(NR, 'NR global namespace exists');
  assert(NR.pixelsrpg && NR.pixelsrpg.world, 'NR.pixelsrpg.world module exists');

  if (NR.art && !NR.art.shieldhit) {
    NR.art.shieldhit = [makeMockCanvas(16, 16)];
  }

  let passedTests = 0;
  let totalTests = 0;

  function test(name, fn) {
    totalTests++;
    try {
      fn();
      passedTests++;
      console.log(`  ✓ [PASS] ${name}`);
    } catch (err) {
      console.error(`  ❌ [FAIL] ${name}:`, err.message);
      throw err;
    }
  }

  // =========================================================================
  // 1. AREA 4 PROCEDURAL GENERATION: MULTI-SEED BOUNDARY & REACHABILITY HARNESS
  // =========================================================================
  console.log('\n--- 1. AREA 4 PROCEDURAL GENERATION MULTI-SEED HARNESS ---');

  const testSeeds = [
    0, 1, 2, -1, 42, 9999, 1234567, 0x7FFFFFFF, 314159, 271828,
    undefined, null, NaN
  ];
  // Add 300 random integer seeds
  for (let i = 0; i < 300; i++) {
    testSeeds.push(Math.floor(Math.random() * 1000000));
  }

  test(`Probe Area 4 across ${testSeeds.length} distinct seeds per stage (Stages 1, 2, 3)`, () => {
    for (let sIdx = 1; sIdx <= 3; sIdx++) {
      for (const seed of testSeeds) {
        const world = NR.levels.build(3, sIdx, seed);
        assert(world, `World built for stage ${sIdx}, seed ${seed}`);

        // Grid dimensions
        assert(typeof world.cols === 'number' && Number.isFinite(world.cols) && world.cols >= 110,
          `Invalid world.cols (${world.cols}) at stage ${sIdx}, seed ${seed}`);
        assert(typeof world.rows === 'number' && Number.isFinite(world.rows) && world.rows === 22,
          `Invalid world.rows (${world.rows}) at stage ${sIdx}, seed ${seed}`);

        // Spawn coordinates
        assert(typeof world.spawnX === 'number' && Number.isFinite(world.spawnX) && !isNaN(world.spawnX),
          `Invalid world.spawnX (${world.spawnX}) at stage ${sIdx}, seed ${seed}`);
        assert(typeof world.spawnY === 'number' && Number.isFinite(world.spawnY) && !isNaN(world.spawnY),
          `Invalid world.spawnY (${world.spawnY}) at stage ${sIdx}, seed ${seed}`);
        assert(world.spawnX >= 0 && world.spawnX <= world.cols * 16,
          `Spawn X out of bounds (${world.spawnX}) at stage ${sIdx}, seed ${seed}`);

        // Exit coordinates & state
        assert(world.exit, `Exit object missing at stage ${sIdx}, seed ${seed}`);
        assert(typeof world.exit.x === 'number' && Number.isFinite(world.exit.x) && !isNaN(world.exit.x),
          `Invalid exit.x (${world.exit.x}) at stage ${sIdx}, seed ${seed}`);
        assert(typeof world.exit.y === 'number' && Number.isFinite(world.exit.y) && !isNaN(world.exit.y),
          `Invalid exit.y (${world.exit.y}) at stage ${sIdx}, seed ${seed}`);
        assert(world.exit.x > world.spawnX,
          `Exit.x (${world.exit.x}) must be ahead of spawnX (${world.spawnX}) at stage ${sIdx}, seed ${seed}`);

        if (sIdx === 3) {
          // Boss arena invariant
          assert.strictEqual(world.bossStage, true, `Stage 3 must be bossStage, seed ${seed}`);
          assert.strictEqual(world.exitOpen, false, `Stage 3 exit must be closed initially, seed ${seed}`);
          assert(world.bossAt, `Stage 3 bossAt missing, seed ${seed}`);
          assert(typeof world.bossAt.x === 'number' && Number.isFinite(world.bossAt.x) && !isNaN(world.bossAt.x),
            `bossAt.x invalid at stage ${sIdx}, seed ${seed}`);
          assert.strictEqual(world.bossAt.tier, 4, `boss tier must be 4 at stage ${sIdx}, seed ${seed}`);
        } else {
          assert.strictEqual(world.bossStage, false, `Stage ${sIdx} must not be bossStage, seed ${seed}`);
          assert.strictEqual(world.exitOpen, true, `Stage ${sIdx} exit must be open, seed ${seed}`);
          assert(world.spawns.length > 0, `Stage ${sIdx} must have hostile spawns, seed ${seed}`);
        }

        // Check for missing floors or out of bounds gaps
        const floorRow = 17;
        for (let c = 0; c < world.cols; c++) {
          const tileAtFloor = world.at(c, floorRow);
          // Tile must be top surface (2), spike (4), or liquid (5)
          assert([2, 4, 5].includes(tileAtFloor),
            `Col ${c} has invalid floor tile ${tileAtFloor} at stage ${sIdx}, seed ${seed}`);

          // Every column must have solid foundation below floorRow (row 18 to rows - 1)
          for (let y = floorRow + 1; y < world.rows; y++) {
            const subTile = world.at(c, y);
            assert.strictEqual(subTile, 1,
              `Col ${c}, Row ${y} missing foundation brick (got ${subTile}) at stage ${sIdx}, seed ${seed}`);
            assert.strictEqual(world.solid(c, y), true,
              `Col ${c}, Row ${y} foundation must be solid at stage ${sIdx}, seed ${seed}`);
          }

          // Ceiling check: row 0 must be solid
          assert.strictEqual(world.solid(c, 0), true,
            `Col ${c}, Row 0 ceiling must be solid at stage ${sIdx}, seed ${seed}`);
        }

        // Reachability & pathing check:
        // Ensure player is not blocked by a solid wall that spans floor to ceiling
        for (let c = Math.floor(world.spawnX / 16); c <= Math.floor(world.exit.x / 16); c++) {
          let hasPassage = false;
          // Player height is ~24-30px (~2 tiles). Check if there is at least a 2-tile vertical gap
          // between row 1 and row 16
          for (let y = 1; y <= floorRow - 2; y++) {
            if (!world.solid(c, y) && !world.solid(c, y + 1)) {
              hasPassage = true;
              break;
            }
          }
          assert(hasPassage, `Impassable solid wall found at column ${c} blocking exit reachability!`);
        }

        // Decor and Item bounds and non-NaN checks
        if (world.deco) {
          for (const d of world.deco) {
            assert(typeof d.x === 'number' && Number.isFinite(d.x) && !isNaN(d.x), `Decor x is NaN/infinite`);
            assert(typeof d.y === 'number' && Number.isFinite(d.y) && !isNaN(d.y), `Decor y is NaN/infinite`);
            assert(d.im, `Decor image object missing`);
          }
        }
        if (world.items) {
          for (const it of world.items) {
            assert(typeof it.x === 'number' && Number.isFinite(it.x) && !isNaN(it.x), `Item x is NaN/infinite`);
            assert(typeof it.y === 'number' && Number.isFinite(it.y) && !isNaN(it.y), `Item y is NaN/infinite`);
            assert(['health', 'energy', 'coin', 'pow'].includes(it.kind), `Item kind ${it.kind} is invalid`);
          }
        }
      }
    }
  });

  // =========================================================================
  // 2. AREA 5 TOWN HUB INVARIANTS & FLAT SIDEWALK HARNESS
  // =========================================================================
  console.log('\n--- 2. AREA 5 TOWN HUB INVARIANTS & SIDEWALK HARNESS ---');

  test('Area 5 town hub: strict 0 hostile enemy spawns across 100 seeds', () => {
    for (let i = 0; i < 100; i++) {
      const seed = Math.floor(Math.random() * 1000000);
      const hub = NR.levels.build(4, 1, seed);
      assert.strictEqual(hub.spawns.length, 0, `Hub must have 0 spawns, got ${hub.spawns.length} at seed ${seed}`);
      assert.strictEqual(hub.bossStage, false, `Hub must never be bossStage at seed ${seed}`);
      assert.strictEqual(hub.exitOpen, true, `Hub exit must always be open at seed ${seed}`);
    }
  });

  test('Area 5 town hub: player spawn position validity and ground contact', () => {
    const hub = NR.levels.build(4, 1, 42);
    const floorY = 15 * 16; // 240px
    assert.strictEqual(hub.floorY, floorY, `Hub floorY must be 240px`);
    assert(hub.spawnX >= 16 && hub.spawnX <= 100, `SpawnX ${hub.spawnX} in normal start range`);
    assert(hub.spawnY < floorY, `SpawnY ${hub.spawnY} above floor`);
    // Ground right underneath spawn must be solid sidewalk
    const spawnCol = Math.floor(hub.spawnX / 16);
    assert.strictEqual(hub.solid(spawnCol, 15), true, 'Sidewalk under spawn must be solid');
    assert.strictEqual(hub.groundY(spawnCol, 10), floorY, 'groundY under spawn matches floorY');
  });

  test('Area 5 town hub: flat uninterrupted walkable sidewalk across all 80 columns', () => {
    const hub = NR.levels.build(4, 1, 999);
    const floorRow = 15;
    for (let c = 0; c < hub.cols; c++) {
      // 1. Sidewalk top is solid flagstone/concrete (tile 2)
      assert.strictEqual(hub.at(c, floorRow), 2, `Col ${c} sidewalk surface must be tile 2`);
      assert.strictEqual(hub.solid(c, floorRow), true, `Col ${c} sidewalk surface must be solid`);

      // 2. Foundation below sidewalk is solid asphalt (tile 1)
      for (let y = floorRow + 1; y < hub.rows; y++) {
        assert.strictEqual(hub.at(c, y), 1, `Col ${c}, Row ${y} must be foundation brick (tile 1)`);
        assert.strictEqual(hub.solid(c, y), true, `Col ${c}, Row ${y} must be solid`);
      }

      // 3. Clear sidewalk headroom (rows 13 & 14 must not be solid)
      assert.strictEqual(hub.solid(c, floorRow - 1), false, `Col ${c} headroom at row 14 must be open`);
      assert.strictEqual(hub.solid(c, floorRow - 2), false, `Col ${c} headroom at row 13 must be open`);
    }
  });

  test('Area 5 town hub: simulated continuous player run from spawn to departure exit', () => {
    const hub = NR.levels.build(4, 1, 1001);
    let playerX = hub.spawnX;
    const playerY = hub.floorY - 26;
    let frames = 0;
    let reachedExit = false;

    // Simulate running right at 3.5 px/frame
    while (playerX < hub.exit.x + 30 && frames < 1000) {
      frames++;
      playerX += 3.5;
      const col = Math.floor(playerX / 16);
      if (col < hub.cols) {
        // Must stay grounded on sidewalk
        const ground = hub.groundY(col, 10);
        assert.strictEqual(ground, hub.floorY, `Player fell off or hit uneven ground at col ${col}`);
      }
      if (Math.abs(playerX - hub.exit.x) < 16) {
        reachedExit = true;
        break;
      }
    }
    assert(reachedExit, `Player was unable to reach town exit after ${frames} frames`);
  });

  // =========================================================================
  // 3. HAZARD BOUNDARIES & COLLISION BOUNDING BOX PRECISION HARNESS
  // =========================================================================
  console.log('\n--- 3. HAZARD BOUNDARIES & COLLISION BOUNDING BOX PRECISION HARNESS ---');

  test('world.hazard exact sub-pixel boundary tests for Spikes (tile 4)', () => {
    const world = new NR.levels.World(40, 20, 3, 1);
    const spikeCol = 10;
    const spikeRow = 10;
    world.set(spikeCol, spikeRow, 4); // Spikes at [160..176, 160..176]

    const tileLeft = spikeCol * 16;
    const tileRight = (spikeCol + 1) * 16;
    const tileTop = spikeRow * 16;
    const tileBottom = (spikeRow + 1) * 16;

    // 1. Completely Outside (Left, Right, Top, Bottom)
    assert.strictEqual(world.hazard(tileLeft - 20, tileTop, 10, 16), 0, 'Hazard outside left returns 0');
    assert.strictEqual(world.hazard(tileRight + 5, tileTop, 10, 16), 0, 'Hazard outside right returns 0');
    assert.strictEqual(world.hazard(tileLeft, tileTop - 20, 16, 10), 0, 'Hazard outside top returns 0');
    assert.strictEqual(world.hazard(tileLeft, tileBottom + 5, 16, 10), 0, 'Hazard outside bottom returns 0');

    // 2. Sub-pixel touching left edge:
    // Box [144, 160, 15.99, 16] ends at 159.99 -> no overlap
    assert.strictEqual(world.hazard(144, tileTop, 15.99, 16), 0, 'Sub-pixel 159.99 does not overlap tileLeft (160)');
    // Box [144, 160, 16.01, 16] ends at 160.01 -> overlaps tileLeft
    assert.strictEqual(world.hazard(144, tileTop, 16.01, 16), 4, 'Sub-pixel 160.01 triggers spike hazard');

    // 3. Sub-pixel touching right edge:
    // Box starting at exactly 176 with width 10 -> outside
    assert.strictEqual(world.hazard(tileRight, tileTop, 10, 16), 0, 'Box at 176.00 does not overlap');
    // Box starting at 175.99 with width 10 -> inside by 0.01px
    assert.strictEqual(world.hazard(tileRight - 0.01, tileTop, 10, 16), 4, 'Box at 175.99 triggers spike hazard');

    // 4. Sub-pixel touching top edge:
    assert.strictEqual(world.hazard(tileLeft, 144, 16, 15.99), 0, 'Sub-pixel top 159.99 does not overlap tileTop (160)');
    assert.strictEqual(world.hazard(tileLeft, 144, 16, 16.01), 4, 'Sub-pixel top 160.01 triggers spike hazard');

    // 5. Sub-pixel touching bottom edge:
    assert.strictEqual(world.hazard(tileLeft, tileBottom, 16, 10), 0, 'Box at 176.00 bottom does not overlap');
    assert.strictEqual(world.hazard(tileLeft, tileBottom - 0.01, 16, 10), 4, 'Box at 175.99 bottom triggers spike hazard');

    // 6. Deep inside center
    assert.strictEqual(world.hazard(tileLeft + 4, tileTop + 4, 8, 8), 4, 'Inside center triggers spike hazard');
  });

  test('world.hazard exact sub-pixel boundary tests for Toxic Liquid (tile 5)', () => {
    const world = new NR.levels.World(40, 20, 3, 1);
    const acidCol = 15;
    const acidRow = 12;
    world.set(acidCol, acidRow, 5); // Liquid at [240..256, 192..208]

    const tileLeft = acidCol * 16;
    const tileTop = acidRow * 16;

    assert.strictEqual(world.hazard(tileLeft - 16, tileTop, 15.99, 16), 0, 'Outside left returns 0');
    assert.strictEqual(world.hazard(tileLeft - 16, tileTop, 16.01, 16), 5, 'Overlapping left by 0.01px triggers liquid hazard (5)');
    assert.strictEqual(world.hazard(tileLeft + 4, tileTop + 4, 8, 8), 5, 'Inside center triggers liquid hazard (5)');
  });

  test('world.hazard priority and multi-tile overlap test', () => {
    const world = new NR.levels.World(40, 20, 3, 1);
    // Col 5: spike (4), Col 6: liquid (5), Col 7: solid ground (2)
    world.set(5, 10, 4);
    world.set(6, 10, 5);
    world.set(7, 10, 2);

    // Box spanning spike & liquid: loop evaluates col 5 then col 6 -> f is updated to 5
    const multiHazard = world.hazard(5 * 16 + 8, 10 * 16 + 4, 16, 8);
    assert([4, 5].includes(multiHazard), `Spanning multi-hazard returned valid hazard ID ${multiHazard}`);

    // Box spanning liquid & solid: returns 5
    assert.strictEqual(world.hazard(6 * 16 + 8, 10 * 16 + 4, 16, 8), 5, 'Spanning liquid and solid ground returns 5');

    // Box spanning only solid ground: returns 0
    assert.strictEqual(world.hazard(7 * 16, 10 * 16, 16, 16), 0, 'Solid ground tile 2 returns 0 for hazard');
  });

  test('End-to-end player interaction: World.prototype.update hazard hurt, knockback, and iframes', () => {
    const world = new NR.levels.World(40, 20, 3, 1);
    world.set(10, 10, 4); // Spikes at [160, 160]
    world.set(15, 10, 5); // Liquid at [240, 160]

    // Create player
    const player = new NR.Player(50, 50);
    player.hp = 100;
    player.maxHp = 100;
    player.shield = 0;
    player.iframe = 0;
    player.dead = false;
    player.face = 1;

    // 1. Standing on non-hazard area: no damage
    world.update(player);
    assert.strictEqual(player.hp, 100, 'No damage when player is away from hazards');

    // 2. Step into spikes (tile 4): deals 18 damage, vy = -6.4, vx = knockback
    player.x = 160;
    player.y = 158;
    player.w = 12;
    player.h = 24;
    player.iframe = 0;

    const hpBefore = player.hp;
    world.update(player);
    const damageTaken = hpBefore - player.hp;
    assert.strictEqual(damageTaken, 18, `Spikes must deal exactly 18 damage, dealt ${damageTaken}`);
    assert.strictEqual(player.vy, -6.4, `Spikes set vertical knockback vy to -6.4, got ${player.vy}`);
    assert(player.iframe > 0, `Player must gain invulnerability frames after hazard hit`);

    // 3. Next frame with iframes active: player should NOT take damage again
    const hpDuringIframe = player.hp;
    world.update(player);
    assert.strictEqual(player.hp, hpDuringIframe, 'Iframes prevent damage on consecutive frame inside spikes');

    // 4. Step into toxic liquid (tile 5): deals 13 damage
    player.x = 240;
    player.y = 158;
    player.iframe = 0; // Reset iframes
    const hpBeforeAcid = player.hp;
    world.update(player);
    const acidDmg = hpBeforeAcid - player.hp;
    assert.strictEqual(acidDmg, 13, `Liquid must deal exactly 13 damage, dealt ${acidDmg}`);
    assert.strictEqual(player.vy, -6.4, `Liquid sets vertical knockback vy to -6.4, got ${player.vy}`);
  });

  // =========================================================================
  // 4. EDGE CASE & MALFORMED PARAMETERS HARNESS
  // =========================================================================
  console.log('\n--- 4. EDGE CASES & MALFORMED PARAMETER HARNESS ---');

  test('NR.levels.isBoss robustness across extreme area & stage indexes', () => {
    assert.strictEqual(NR.levels.isBoss(-1, 1), false, 'isBoss(-1, 1) returns false');
    assert.strictEqual(NR.levels.isBoss(0, 1), false, 'isBoss(0, 1) returns false');
    assert.strictEqual(NR.levels.isBoss(0, 3), true, 'isBoss(0, 3) returns true');
    assert.strictEqual(NR.levels.isBoss(3, 1), false, 'isBoss(3, 1) returns false');
    assert.strictEqual(NR.levels.isBoss(3, 3), true, 'isBoss(3, 3) returns true');
    assert.strictEqual(NR.levels.isBoss(4, 1), false, 'isBoss(4, 1) returns false');
    assert.strictEqual(NR.levels.isBoss(4, 99), false, 'isBoss(4, 99) returns false (peaceful hub)');
    assert.strictEqual(NR.levels.isBoss(999, 1), false, 'isBoss(999, 1) handles out-of-range area gracefully');
    assert.strictEqual(NR.levels.isBoss(NaN, 1), false, 'isBoss(NaN, 1) handles NaN gracefully');
  });

  test('Out-of-bounds world.at and world.solid query safety', () => {
    const world = NR.levels.build(3, 1, 123);
    // Lateral borders are treated as solid wall boundaries (return 1, solid = true)
    assert.strictEqual(world.at(-5, 10), 1, 'at(-5, 10) returns 1 (solid boundary wall)');
    assert.strictEqual(world.at(world.cols + 5, 10), 1, 'at(cols+5, 10) returns 1 (solid boundary wall)');
    assert.strictEqual(world.solid(-1, 10), true, 'solid(-1, 10) returns true (prevent walking past left wall)');
    assert.strictEqual(world.solid(world.cols, 10), true, 'solid(cols, 10) returns true (prevent walking past right wall)');
    assert.strictEqual(world.solidAt(-100, 100), true, 'solidAt(-100, 100) returns true (boundary wall)');
    // Vertical out of bounds (sky above / void below) within column bounds returns 0 (non-solid)
    assert.strictEqual(world.at(10, -5), 0, 'at(10, -5) sky returns 0');
    assert.strictEqual(world.solid(10, -5), false, 'solid(10, -5) sky returns false');
    assert.strictEqual(world.at(10, world.rows + 5), 0, 'at(10, rows+5) void returns 0');
    assert.strictEqual(world.solid(10, world.rows + 5), false, 'solid(10, rows+5) void returns false');
    // Hazard query outside world returns 0
    assert.strictEqual(world.hazard(-100, -100, 10, 10), 0, 'hazard outside world returns 0');
  });

  test('World.draw and drawWorldOverlay survive extreme offscreen and NaN camera coordinates', () => {
    const world = NR.levels.build(3, 1, 456);
    const mockCtx = makeMockCanvas(480, 270).getContext('2d');

    // Extreme negative
    assert.doesNotThrow(() => {
      world.draw(mockCtx, -10000, -10000);
      NR.pixelsrpg.world.drawWorldOverlay(world, mockCtx, -10000, -10000);
    }, 'Extreme negative camera coordinates do not crash');

    // Extreme positive
    assert.doesNotThrow(() => {
      world.draw(mockCtx, 1000000, 1000000);
      NR.pixelsrpg.world.drawWorldOverlay(world, mockCtx, 1000000, 1000000);
    }, 'Extreme positive camera coordinates do not crash');

    // Null or undefined context safety
    assert.doesNotThrow(() => {
      NR.pixelsrpg.world.drawWorldOverlay(world, null, 0, 0);
      NR.pixelsrpg.world.drawWorldOverlay(world, undefined, 0, 0);
    }, 'Null/undefined context handled safely');
  });

  console.log('\n======================================================================');
  console.log(`⚔️  ADVERSARIAL STRESS CHALLENGE COMPLETE: ${passedTests}/${totalTests} TESTS PASSED!`);
  console.log('======================================================================\n');
}

runAdversarialChallenge().then(() => {
  process.exit(0);
}).catch((err) => {
  console.error('\n❌ ADVERSARIAL STRESS HARNESS FAILED:', err);
  process.exit(1);
});
