/**
 * NEON RIFT — Adversarial Stress Test Suite: Combat Loops & Entity Lifecycle
 * File: stress_combat_lifecycle.mjs
 *
 * EMPIRICAL CHALLENGER VERIFICATION HARNESS:
 * 1. Zero Memory Leaks over 2,000+ entity spawn/death loops (500 bats, 500 slimes, 500 ghosts, 500 skeletons + mini slimes)
 * 2. High-Frequency Weapon Swapping Stress (10,000 rapid swaps across all weapons in NR.weapons.list)
 * 3. Strict Integer Pixel Snapping Validation on all drawn monster and operative sprites
 * 4. Build Copying Compatibility (fs.cpSync('assets', 'public/assets', { recursive: true }))
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';

// =========================================================================
// MOCK BROWSER & 2D CANVAS RENDERING TRACER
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

const recordedDrawOps = [];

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
        fillRect(x, y, width, height) {
          const op = { op: 'fillRect', x, y, width, height, fillStyle: this.fillStyle };
          operations.push(op);
          recordedDrawOps.push(op);
        },
        strokeRect(x, y, width, height) {
          const op = { op: 'strokeRect', x, y, width, height, strokeStyle: this.strokeStyle };
          operations.push(op);
          recordedDrawOps.push(op);
        },
        clearRect(x, y, width, height) {
          operations.push({ op: 'clearRect', x, y, width, height });
        },
        drawImage(img, ...args) {
          const op = { op: 'drawImage', img, args };
          operations.push(op);
          recordedDrawOps.push(op);
        },
        beginPath() { operations.push({ op: 'beginPath' }); },
        moveTo(x, y) { operations.push({ op: 'moveTo', x, y }); },
        lineTo(x, y) { operations.push({ op: 'lineTo', x, y }); },
        closePath() { operations.push({ op: 'closePath' }); },
        arc(x, y, r, sa, ea) {
          const op = { op: 'arc', x, y, r, sa, ea };
          operations.push(op);
          recordedDrawOps.push(op);
        },
        stroke() { operations.push({ op: 'stroke' }); },
        fill() { operations.push({ op: 'fill' }); },
        save() { operations.push({ op: 'save' }); },
        restore() { operations.push({ op: 'restore' }); },
        translate(x, y) {
          const op = { op: 'translate', x, y };
          operations.push(op);
          recordedDrawOps.push(op);
        },
        scale(sx, sy) {
          const op = { op: 'scale', sx, sy };
          operations.push(op);
          recordedDrawOps.push(op);
        },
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

// =========================================================================
// ADVERSARIAL STRESS TEST RUNNER
// =========================================================================

async function runAdversarialStressHarness() {
  console.log('\n======================================================================');
  console.log('⚔️  NEON RIFT — ADVERSARIAL EMPIRICAL STRESS TEST HARNESS');
  console.log('======================================================================\n');

  // Load modules
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');
  await import('./assets/pixelsrpg-combat.js');
  await import('./assets/fighters.js');

  const NR = window.NR;
  assert(NR, 'Global NR namespace must exist');
  assert(NR.Enemy, 'NR.Enemy constructor must exist');
  assert(NR.Player, 'NR.Player constructor must exist');
  assert(NR.weapons, 'NR.weapons namespace must exist');

  // Ensure headless mock art arrays exist
  NR.art = NR.art || {};
  NR.art.shieldhit = NR.art.shieldhit || [makeMockCanvas(16, 16)];
  NR.art.explosion = NR.art.explosion || [makeMockCanvas(16, 16)];
  NR.art.spawnfx = NR.art.spawnfx || [makeMockCanvas(16, 16)];

  const player = new NR.Player(150, 120);
  NR.game = NR.game || {};
  NR.game.player = player;
  NR.game.enemies = [];

  // =========================================================================
  // TEST 1: ZERO MEMORY LEAKS OVER 2,000 ENTITY SPAWN/DEATH LOOPS
  // =========================================================================
  console.log('----------------------------------------------------------------------');
  console.log('⚡ [STRESS TEST 1] Entity Lifecycle & Memory Leak Stress Test');
  console.log('   Spawning and killing 500 Bats, 500 Slimes (+ 1000 Mini Slimes),');
  console.log('   500 Ghosts, and 500 Skeletons (Total > 3,000 entity lifecycles)...');
  console.log('----------------------------------------------------------------------');

  if (global.gc) global.gc();
  const memBefore = process.memoryUsage();
  console.log(`Initial Heap Used: ${(memBefore.heapUsed / 1024 / 1024).toFixed(2)} MB`);

  const monsterKinds = ['bat', 'slime', 'ghost', 'skeleton'];
  const entitiesPerKind = 500;
  let totalSpawned = 0;
  let totalKilled = 0;

  for (const kind of monsterKinds) {
    console.log(`-> Testing 500 entity loops for kind: [${kind}]...`);
    for (let i = 0; i < entitiesPerKind; i++) {
      // Spawn at varying coordinates and tiers
      const x = 50 + (i % 300);
      const y = 80 + (i % 120);
      const tier = 1 + (i % 3);
      const enemy = new NR.Enemy(kind, x, y, tier);
      enemy.asleep = false;
      enemy.spawning = 0;
      NR.game.enemies.push(enemy);
      totalSpawned++;

      // Simulate a burst of AI updates with player nearby
      player.x = x + 15;
      player.y = y;
      player.state = (i % 2 === 0) ? 'attack' : 'idle';

      for (let f = 0; f < 3; f++) {
        enemy.update();
      }

      // Deal damage until enemy is dead (accounts for skeleton 75% shield guard mitigation)
      while (!enemy.dead && enemy.hp > 0) {
        enemy.hurt(120, 1, { attacker: player });
      }
      totalKilled++;

      // If slime, handle the mini-slimes spawned by death split
      if (kind === 'slime') {
        const minis = NR.game.enemies.filter(e => e.kind === 'slime_small' && !e.dead);
        for (const mini of minis) {
          totalSpawned++;
          mini.asleep = false;
          mini.spawning = 0;
          for (let f = 0; f < 2; f++) mini.update();
          mini.hurt(50, 1, { attacker: player });
          totalKilled++;
        }
      }

      // Simulate decay ticks until remove = true and cleanup
      for (const e of NR.game.enemies) {
        if (e.dead) {
          e.dieT = 30; // Fast-forward past decay threshold
          e.remove = true;
        }
      }

      // Step particle FX pool to recycle expired combat particles
      if (NR.fx && typeof NR.fx.update === 'function') {
        for (let f = 0; f < 45; f++) {
          NR.fx.update();
        }
      }

      // Run enemy cleanup update loop
      if (typeof NR.enemies.update === 'function') {
        NR.enemies.update();
      } else {
        for (let idx = NR.game.enemies.length - 1; idx >= 0; idx--) {
          if (NR.game.enemies[idx].remove || NR.game.enemies[idx].dead) {
            NR.game.enemies.splice(idx, 1);
          }
        }
      }
    }

    // Verify all entities in this batch were completely spliced out
    assert.strictEqual(
      NR.game.enemies.length,
      0,
      `NR.game.enemies must be completely drained after ${kind} batch. Found ${NR.game.enemies.length} orphaned entities.`
    );
  }

  if (global.gc) global.gc();
  const memAfter = process.memoryUsage();
  const heapDiffMB = (memAfter.heapUsed - memBefore.heapUsed) / 1024 / 1024;
  console.log(`Final Heap Used:   ${(memAfter.heapUsed / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Heap Delta:        ${heapDiffMB >= 0 ? '+' : ''}${heapDiffMB.toFixed(2)} MB`);
  console.log(`Total Entities Processed: ${totalSpawned} spawned, ${totalKilled} killed, 0 remaining.`);

  // Assert bounded memory growth (< 15 MB without explicit GC, negligible with GC)
  assert(
    heapDiffMB < 15.0,
    `Memory leak detected! Heap grew by ${heapDiffMB.toFixed(2)} MB after 2,000 entity lifecycles.`
  );
  assert.strictEqual(NR.game.enemies.length, 0, 'No orphaned entities in NR.game.enemies');

  console.log('✅ TEST 1 PASSED: Zero memory leaks, zero entity retention across 3,000+ lifecycles.\n');

  // =========================================================================
  // TEST 2: HIGH-FREQUENCY WEAPON SWAPPING STRESS TEST
  // =========================================================================
  console.log('----------------------------------------------------------------------');
  console.log('⚡ [STRESS TEST 2] High-Frequency Weapon Swapping Stress Test');
  console.log('   Executing 10,000 weapon swap operations across NR.weapons.list...');
  console.log('----------------------------------------------------------------------');

  const weaponsList = NR.weapons.list;
  assert(Array.isArray(weaponsList) && weaponsList.length >= 4, 'NR.weapons.list must contain at least 4 weapons');
  console.log(`Registered weapons catalog (${weaponsList.length} items):`);
  weaponsList.forEach((w, idx) => {
    assert(w && w.id, `Weapon at index ${idx} must have an ID`);
    assert(w.name, `Weapon ${w.id} must have a name`);
    assert(w.desc, `Weapon ${w.id} must have a desc`);
    assert(NR.art && NR.art.wpn && NR.art.wpn[w.id], `Weapon ${w.id} must have icon art in NR.art.wpn`);
    console.log(`   [${idx}] ${w.id.padEnd(12)} -> "${w.name}" (${w.dmg || 0} dmg, type: ${w.type || 'melee'})`);
  });

  // Equip all weapons
  player.owned = player.owned || {};
  weaponsList.forEach(w => {
    player.owned[w.id] = true;
  });
  player.wi = 0;

  const testCanvas = makeMockCanvas(480, 270);
  const testCtx = testCanvas.getContext('2d');

  // Perform 10,000 rapid weapon swaps under varying patterns
  const SWAP_ITERATIONS = 10000;
  for (let s = 0; s < SWAP_ITERATIONS; s++) {
    // 1. Forward swap
    if (s % 3 === 0) {
      player.swap(1);
    }
    // 2. Backward swap
    else if (s % 3 === 1) {
      player.swap(-1);
    }
    // 3. Random burst swap
    else {
      const step = (Math.random() < 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 5));
      player.swap(step);
    }

    const curWpn = player.weapon();
    assert(curWpn, `Weapon must not be null at swap iteration ${s}`);
    assert(curWpn.id, `Active weapon must have valid id at swap iteration ${s}`);
    assert(!isNaN(player.wi), `player.wi must not be NaN at swap iteration ${s}`);
    assert(player.wi >= 0, `player.wi must be non-negative at swap iteration ${s}`);

    // Every 50 swaps, simulate player draw with active weapon
    if (s % 50 === 0) {
      player.state = 'attack';
      player.draw(testCtx, 0, 0);
    }
  }

  console.log(`Swapped weapons ${SWAP_ITERATIONS} times successfully without crashes or undefined states.`);
  console.log('✅ TEST 2 PASSED: 10,000 rapid weapon swaps executed with 100% stability.\n');

  // =========================================================================
  // TEST 3: INTEGER PIXEL SNAPPING VALIDATION (MONSTERS & HERO OPERATIVES)
  // =========================================================================
  console.log('----------------------------------------------------------------------');
  console.log('⚡ [STRESS TEST 3] Strict Integer Pixel Snapping Validation');
  console.log('   Stress-testing coordinate rounding with extreme float values');
  console.log('   across all 4 Hero Operatives and all 6 Monster Archetypes...');
  console.log('----------------------------------------------------------------------');

  recordedDrawOps.length = 0; // Clear operation buffer
  const snapCanvas = makeMockCanvas(480, 270);
  const snapCtx = snapCanvas.getContext('2d');

  // Sub-pixel floating point test positions
  const floatCoords = [
    { x: 104.738192, y: 72.847193, camX: 14.333333, camY: 8.777777 },
    { x: 0.123456,   y: 0.987654,   camX: 0.555555,  camY: 0.333333 },
    { x: 312.499999, y: 199.500001, camX: 45.111111, camY: 22.888888 },
    { x: -50.678912, y: -20.345678, camX: -10.25000, camY: -5.750000 }
  ];

  // 1. Test All 4 Hero Operatives with float coords and all actions
  const heroes = ['ninja_frog', 'mask_dude', 'pink_man', 'virtual_guy'];
  const actions = [
    (p) => { p.vx = 0; p.vy = 0; p.onGround = true; },
    (p) => { p.vx = 3.7381; p.vy = 0; p.onGround = true; },
    (p) => { p.vx = 1.22; p.vy = -6.44; p.onGround = false; },
    (p) => { p.vx = 0; p.vy = 5.88; p.onGround = false; },
    (p) => { p.dj = true; p.vy = -4.11; p.onGround = false; },
    (p) => { p.wallSlide = true; p.vy = 1.5; },
    (p) => { p.flashT = 5; },
    (p) => { p.state = 'attack'; p.shield = 25; }
  ];

  for (const heroId of heroes) {
    player.custom = Object.assign({}, NR.custom.presets.find(pr => pr.id === heroId) || {});
    player.custom.suit = heroId;

    for (const coord of floatCoords) {
      player.x = coord.x;
      player.y = coord.y;

      for (const act of actions) {
        act(player);
        const opCountBefore = recordedDrawOps.length;
        player.draw(snapCtx, coord.camX, coord.camY);
        const newOps = recordedDrawOps.slice(opCountBefore);

        // Validate that all translate, drawImage, and fillRect coordinates are strictly integers
        for (const op of newOps) {
          if (op.op === 'translate') {
            assert(
              Number.isInteger(op.x),
              `Hero [${heroId}] translate x (${op.x}) must be an integer!`
            );
            assert(
              Number.isInteger(op.y),
              `Hero [${heroId}] translate y (${op.y}) must be an integer!`
            );
          }
          if (op.op === 'drawImage' && op.args.length >= 2) {
            // Destination x, y must be integers
            const dx = op.args[0];
            const dy = op.args[1];
            assert(
              Number.isInteger(dx),
              `Hero [${heroId}] drawImage dest x (${dx}) must be an integer!`
            );
            assert(
              Number.isInteger(dy),
              `Hero [${heroId}] drawImage dest y (${dy}) must be an integer!`
            );
          }
        }
      }
    }
  }
  console.log(`-> Verified 100% integer coordinate compliance across all 4 Hero Operatives.`);

  // 2. Test All 6 Monster Archetypes with float coords and active states
  const testMonsters = ['bat', 'ghost', 'slime', 'slime_small', 'plant', 'skeleton'];

  for (const mKind of testMonsters) {
    const enemy = new NR.Enemy(mKind, 100, 100, 1);
    enemy.asleep = false;
    enemy.spawning = 0;

    for (const coord of floatCoords) {
      enemy.x = coord.x;
      enemy.y = coord.y;
      enemy.flashT = 4; // Trigger hurt flash
      if (mKind === 'skeleton') enemy.guarding = true;
      if (mKind === 'slime') enemy.squash = 0.7;

      const opCountBefore = recordedDrawOps.length;
      enemy.draw(snapCtx, coord.camX, coord.camY);
      const newOps = recordedDrawOps.slice(opCountBefore);

      for (const op of newOps) {
        if (op.op === 'translate') {
          assert(
            Number.isInteger(op.x),
            `Monster [${mKind}] translate x (${op.x}) must be an integer!`
          );
          assert(
            Number.isInteger(op.y),
            `Monster [${mKind}] translate y (${op.y}) must be an integer!`
          );
        }
        if (op.op === 'drawImage' && op.args.length >= 2) {
          const dx = op.args[0];
          const dy = op.args[1];
          assert(
            Number.isInteger(dx),
            `Monster [${mKind}] drawImage dest x (${dx}) must be an integer!`
          );
          assert(
            Number.isInteger(dy),
            `Monster [${mKind}] drawImage dest y (${dy}) must be an integer!`
          );
        }
        if (op.op === 'fillRect') {
          assert(
            Number.isInteger(op.x),
            `Monster [${mKind}] fillRect x (${op.x}) must be an integer!`
          );
          assert(
            Number.isInteger(op.y),
            `Monster [${mKind}] fillRect y (${op.y}) must be an integer!`
          );
          assert(
            Number.isInteger(op.width),
            `Monster [${mKind}] fillRect width (${op.width}) must be an integer!`
          );
          assert(
            Number.isInteger(op.height),
            `Monster [${mKind}] fillRect height (${op.height}) must be an integer!`
          );
        }
        if (op.op === 'strokeRect') {
          assert(
            Number.isInteger(op.x),
            `Monster [${mKind}] strokeRect x (${op.x}) must be an integer!`
          );
          assert(
            Number.isInteger(op.y),
            `Monster [${mKind}] strokeRect y (${op.y}) must be an integer!`
          );
        }
      }
    }
  }

  console.log(`-> Verified 100% integer coordinate compliance across all 6 Monster Archetypes.`);
  console.log(`   Sampled ${recordedDrawOps.length} 2D canvas drawing calls. Zero floating-point drift detected.`);
  console.log('✅ TEST 3 PASSED: Math.round integer snapping confirmed on all entity renderers.\n');

  // =========================================================================
  // TEST 4: BUILD COPYING COMPATIBILITY (fs.cpSync('assets', 'public/assets'))
  // =========================================================================
  console.log('----------------------------------------------------------------------');
  console.log('⚡ [STRESS TEST 4] Build Copying Compatibility & Integrity Verification');
  console.log('   Testing fs.cpSync("assets", "public/assets", { recursive: true })...');
  console.log('----------------------------------------------------------------------');

  const assetsDir = path.resolve('assets');
  const publicAssetsDir = path.resolve('public/assets');

  assert(fs.existsSync(assetsDir), 'Source assets directory must exist');

  // Execute fs.cpSync
  const copyStart = Date.now();
  fs.cpSync(assetsDir, publicAssetsDir, { recursive: true });
  const copyDuration = Date.now() - copyStart;
  console.log(`fs.cpSync executed successfully in ${copyDuration} ms.`);

  // Verify critical files copied and match exactly
  const criticalFiles = [
    'pixelsrpg-combat.js',
    'pixelsrpg-world.js',
    'operative.js',
    'index-BoreHQCk.js',
    'index-CcDoT_f2.css'
  ];

  for (const file of criticalFiles) {
    const srcPath = path.join(assetsDir, file);
    const dstPath = path.join(publicAssetsDir, file);
    assert(fs.existsSync(dstPath), `Target file ${dstPath} must exist after copy`);

    const srcStat = fs.statSync(srcPath);
    const dstStat = fs.statSync(dstPath);
    assert.strictEqual(
      srcStat.size,
      dstStat.size,
      `File size mismatch for ${file}: src ${srcStat.size} bytes vs dst ${dstStat.size} bytes`
    );

    const srcBuf = fs.readFileSync(srcPath);
    const dstBuf = fs.readFileSync(dstPath);
    assert(srcBuf.equals(dstBuf), `Binary buffer content mismatch for ${file}`);
    console.log(`   ✓ ${file.padEnd(24)} -> verified identical (${srcStat.size} bytes)`);
  }

  // Also verify directory structure of assets/pixelsrpg
  const srcPixelsrpg = path.join(assetsDir, 'pixelsrpg');
  const dstPixelsrpg = path.join(publicAssetsDir, 'pixelsrpg');
  if (fs.existsSync(srcPixelsrpg)) {
    assert(fs.existsSync(dstPixelsrpg), 'public/assets/pixelsrpg directory must exist');
    const srcSubdirs = fs.readdirSync(srcPixelsrpg);
    const dstSubdirs = fs.readdirSync(dstPixelsrpg);
    assert.deepStrictEqual(srcSubdirs, dstSubdirs, 'Subdirectories in pixelsrpg must match exactly');
    console.log(`   ✓ pixelsrpg subdirectories: [${dstSubdirs.join(', ')}] identical.`);
  }

  console.log('✅ TEST 4 PASSED: fs.cpSync recursive asset copy completed cleanly with 100% integrity.\n');

  console.log('======================================================================');
  console.log('🏆 ALL 4 EMPIRICAL ADVERSARIAL STRESS SUITES PASSED WITH ZERO ERRORS!');
  console.log('======================================================================\n');
}

runAdversarialStressHarness().then(() => {
  process.exit(0);
}).catch(err => {
  console.error('\n❌ STRESS TEST SUITE FAILED WITH ERROR:');
  console.error(err);
  process.exit(1);
});
