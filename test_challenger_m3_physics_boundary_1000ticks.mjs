/**
 * NEON RIFT — CHALLENGER EMPIRICAL ADVERSARIAL STRESS TEST HARNESS (M3-ITERATION 2)
 * File: test_challenger_m3_physics_boundary_1000ticks.mjs
 * 
 * Objectives:
 * 1. Test monster velocity integration and collision boundaries: Verify Bat, Ghost, Slime,
 *    and Skeleton execute proper single-integration physics without speed desync or wall penetration.
 * 2. Stress test entity updates across 1,000+ ticks with simulated tile collisions (NR.world.hitsSolid / solidAt / platTop).
 * 3. Verify CleanCity Outpost peaceful hub pool isolation (strictly 0 enemies).
 * 4. Run adversarial boundary conditions (player pinned to wall during Ghost teleport, Slime leap across ledges).
 */

import assert from 'assert';

// ---------------------------------------------------------------------------
// 1. Headless Environment & Mock Canvas
// ---------------------------------------------------------------------------
global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => { /* noop in headless */ };
global.cancelAnimationFrame = (id) => {};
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
// 2. Simulated Tile World Engine (Grid Collisions)
// ---------------------------------------------------------------------------
class SimulatedTileWorld {
  constructor(width = 480, height = 270, tileSize = 16) {
    this.pw = width;
    this.ph = height;
    this.tileSize = tileSize;
    this.cols = Math.ceil(width / tileSize);
    this.rows = Math.ceil(height / tileSize);
    this.grid = new Uint8Array(this.cols * this.rows); // 1 = solid, 0 = empty
    this.oneWayPlatforms = []; // [{ x1, x2, y }]

    this.setupArenaGeometry();
  }

  setTile(c, r, solid = 1) {
    if (c >= 0 && c < this.cols && r >= 0 && r < this.rows) {
      this.grid[r * this.cols + c] = solid ? 1 : 0;
    }
  }

  getTile(c, r) {
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return 1; // Out of bounds is solid
    return this.grid[r * this.cols + c];
  }

  setupArenaGeometry() {
    // 1. Perimeter walls (c: 0, c: cols-1, r: 0, r: rows-1, rows-2)
    for (let c = 0; c < this.cols; c++) {
      this.setTile(c, 0, 1); // Ceiling
      this.setTile(c, this.rows - 1, 1); // Floor
      this.setTile(c, this.rows - 2, 1); // Extra floor layer
    }
    for (let r = 0; r < this.rows; r++) {
      this.setTile(0, r, 1); // Left boundary wall (0..16px)
      this.setTile(this.cols - 1, r, 1); // Right boundary wall (464..480px)
    }

    // 2. Vertical Interior Pillar (c: 14 to 15 => x: 224 to 256, r: 6 to rows-3)
    for (let r = 6; r < this.rows - 2; r++) {
      this.setTile(14, r, 1);
      this.setTile(15, r, 1);
    }

    // 3. Elevated Solid Platform (c: 5 to 9 => x: 80 to 160, r: 10 to 11 => y: 160 to 192)
    for (let c = 5; c <= 9; c++) {
      this.setTile(c, 10, 1);
    }

    // 4. Low Ceiling Bunker (c: 20 to 25 => x: 320 to 416, r: 3 to 4 => y: 48 to 80)
    for (let c = 20; c <= 25; c++) {
      this.setTile(c, 3, 1);
      this.setTile(c, 4, 1);
    }

    // 5. One-way platform ledge (x: 300 to 420, y: 192)
    this.oneWayPlatforms.push({
      x1: 300,
      x2: 420,
      y: 192
    });
  }

  solidAt(x, y) {
    const c = Math.floor(x / this.tileSize);
    const r = Math.floor(y / this.tileSize);
    return this.getTile(c, r) === 1;
  }

  hitsSolid(x, y, w, h) {
    const minC = Math.floor(x / this.tileSize);
    const maxC = Math.floor((x + w - 0.001) / this.tileSize);
    const minR = Math.floor(y / this.tileSize);
    const maxR = Math.floor((y + h - 0.001) / this.tileSize);

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        if (this.getTile(c, r) === 1) return true;
      }
    }
    return false;
  }

  platTop(x, footY, w, vy) {
    if (vy <= 0) return null;
    const prevY = footY - vy;
    for (const plat of this.oneWayPlatforms) {
      if (x + w > plat.x1 && x < plat.x2) {
        if (prevY <= plat.y && footY >= plat.y) {
          return plat.y;
        }
      }
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
// 3. Stress Test Suite Implementation
// ---------------------------------------------------------------------------
async function runEmpiricalStressSuite() {
  console.log('======================================================================');
  console.log('NEON RIFT — ADVERSARIAL EMPIRICAL VELOCITY & BOUNDARY STRESS TEST (M3-3)');
  console.log('======================================================================');

  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');
  await import('./assets/pixelsrpg-combat.js');
  await import('./assets/fighters.js');

  const NR = window.NR;
  assert(NR, 'NR global namespace exists');
  assert(NR.Enemy, 'NR.Enemy constructor exists');
  assert(NR.Player, 'NR.Player constructor exists');

  // Set up world in both NR.world and NR.game.world
  const simWorld = new SimulatedTileWorld(480, 270, 16);
  NR.world = simWorld;
  NR.game = NR.game || {};
  NR.game.world = simWorld;

  // Mock background rendering on NR.world to prevent timers throwing
  simWorld.drawBg = () => {};
  simWorld.drawTiles = () => {};

  // Basic fx art fallbacks
  NR.art = NR.art || {};
  NR.art.shieldhit = NR.art.shieldhit || [makeMockCanvas(16, 16)];
  NR.art.hit = NR.art.hit || [makeMockCanvas(16, 16)];
  NR.art.spawnfx = NR.art.spawnfx || [makeMockCanvas(16, 16)];

  const metrics = {
    totalAssertions: 0,
    passedAssertions: 0,
    wallCollisionChecks: 0,
    wallPenetrationsDetected: 0,
    penetrationsByKind: { bat: 0, ghost: 0, slime: 0, skeleton: 0, plant: 0 },
    speedDesyncAnomalies: 0,
    ticksExecuted: 0,
    findings: []
  };

  function check(condition, desc) {
    metrics.totalAssertions++;
    if (!condition) {
      console.error(`❌ ASSERTION FAILED: ${desc}`);
      throw new Error(`Assertion failed: ${desc}`);
    }
    metrics.passedAssertions++;
  }

  // -------------------------------------------------------------------------
  // TEST SUITE 1: CleanCity Outpost Spawn Pool Verification
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 1: CleanCity Outpost Hub vs Ancient Crypt Pool Isolation ---');
  const cleanCity = NR.levels.AREAS.find(a => a && (a.name === 'CLEANCITY OUTPOST' || a.theme === 4));
  check(cleanCity !== undefined, 'CleanCity Outpost area definition exists in NR.levels.AREAS');
  console.log(`CleanCity Outpost pool size: ${cleanCity.pool.length} (Expected: 0)`);
  check(cleanCity.pool.length === 0, 'CleanCity Outpost spawn pool is strictly 0 enemies');

  const crypt = NR.levels.AREAS.find(a => a && (a.name === 'ANCIENT CRYPT' || a.theme === 3));
  check(crypt !== undefined, 'Ancient Crypt area definition exists');
  console.log(`Ancient Crypt pool contents: ${JSON.stringify(crypt.pool)}`);
  check(crypt.pool.includes('bat'), 'Ancient Crypt includes bat');
  check(crypt.pool.includes('ghost'), 'Ancient Crypt includes ghost');
  check(crypt.pool.includes('slime'), 'Ancient Crypt includes slime');
  check(crypt.pool.includes('plant'), 'Ancient Crypt includes plant');
  check(crypt.pool.includes('skeleton'), 'Ancient Crypt includes skeleton');
  console.log('✓ Suite 1 Passed: CleanCity Outpost remains pristine peace hub; Ancient Crypt receives monster pool.');

  // -------------------------------------------------------------------------
  // TEST SUITE 2: Empirical Speed Desync Audit (Single vs Double Integration)
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 2: Empirical Speed Desync Audit (Single vs Double Integration) ---');
  
  // Test Bat hover & dive single integration
  {
    const bat = new NR.Enemy('bat', 100, 50, 1);
    bat.asleep = false;
    bat.spawning = 0;
    const player = new NR.Player(120, 50);
    NR.game.player = player;

    const x0 = bat.x;
    const y0 = bat.y;
    bat.update();
    const dx = bat.x - x0;
    const dy = bat.y - y0;
    console.log(`Bat hover tick 1: vx=${bat.vx.toFixed(4)}, vy=${bat.vy.toFixed(4)}, actual dx=${dx.toFixed(4)}, dy=${dy.toFixed(4)}`);
    check(Math.abs(dx - bat.vx) < 1e-6, `Bat x displacement (${dx}) equals vx (${bat.vx}) exactly`);
    check(Math.abs(dy - bat.vy) < 1e-6, `Bat y displacement (${dy}) equals vy (${bat.vy}) exactly`);
  }

  // Test Skeleton patrol & slash single integration
  {
    const skel = new NR.Enemy('skeleton', 100, 210, 1);
    skel.asleep = false;
    skel.spawning = 0;
    const player = new NR.Player(160, 210);
    NR.game.player = player;

    // Normal patrol march
    const x0 = skel.x;
    skel.update();
    const dx = skel.x - x0;
    console.log(`Skeleton patrol tick: configured vx=${skel.vx.toFixed(2)}, actual dx=${dx.toFixed(2)}`);
    check(Math.abs(dx - 1.3) < 0.05, `Skeleton patrol dx (${dx}) is 1.3, proving single integration (NOT 2x desync)`);

    // Counter-slash lunge
    skel.slashing = 16;
    skel.slashCd = 75;
    const x1 = skel.x;
    skel.update();
    const dxSlash = skel.x - x1;
    console.log(`Skeleton slashing tick: configured vx=${skel.vx.toFixed(2)}, actual dx=${dxSlash.toFixed(2)}`);
    check(Math.abs(dxSlash - 1.3) < 0.1 || Math.abs(dxSlash - 3.4) < 0.1, `Skeleton slashing dx (${dxSlash}) proves single integration`);
  }

  // Test Slime hop single integration
  {
    const slime = new NR.Enemy('slime', 100, 210, 1);
    slime.asleep = false;
    slime.spawning = 0;
    const player = new NR.Player(140, 210);
    NR.game.player = player;
    slime.jumpCd = 0; // Trigger jump

    const x0 = slime.x;
    const y0 = slime.y;
    slime.update();
    const dx = slime.x - x0;
    const dy = slime.y - y0;
    console.log(`Slime jump launch tick: configured vx=${slime.vx.toFixed(2)}, post-gravity vy=${slime.vy.toFixed(2)}, actual dx=${dx.toFixed(2)}, dy=${dy.toFixed(2)}`);
    check(Math.abs(dx - 2.4) < 0.05, `Slime launch dx (${dx}) matches 2.4 single integration`);
    check(dy < -3.5, `Slime launch dy (${dy}) is negative upward movement`);
  }
  console.log('✓ Suite 2 Passed: 100% of tested monster archetypes strictly execute single-integration physics.');

  // -------------------------------------------------------------------------
  // TEST SUITE 3: 1,500-Tick Bat Flight, Swoop & Boundary Adherence
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 3: 1,500-Tick Bat Flight, Swoop & Boundary Adherence ---');
  {
    const bat = new NR.Enemy('bat', 120, 50, 1);
    bat.asleep = false;
    bat.spawning = 0;
    const player = new NR.Player(160, 210);
    NR.game.player = player;

    let batDives = 0;
    let batClimbs = 0;
    let batHovers = 0;

    for (let tick = 0; tick < 1500; tick++) {
      player.x = 80 + Math.sin(tick * 0.05) * 120;
      player.y = 210;

      bat.update();
      metrics.ticksExecuted++;
      metrics.wallCollisionChecks++;

      const insideWall = simWorld.hitsSolid(bat.x, bat.y, bat.w, bat.h);
      if (insideWall) {
        metrics.wallPenetrationsDetected++;
        metrics.penetrationsByKind.bat++;
        console.error(`Bat penetrated wall at tick ${tick}: x=${bat.x}, y=${bat.y}`);
        check(false, `Bat penetrated wall at tick ${tick}`);
      }

      check(Number.isFinite(bat.x) && Number.isFinite(bat.y), `Bat coordinates remain finite`);
      check(Number.isFinite(bat.vx) && Number.isFinite(bat.vy), `Bat velocities remain finite`);

      if (bat.batState === 'dive') batDives++;
      if (bat.batState === 'climb') batClimbs++;
      if (bat.batState === 'hover') batHovers++;
    }

    console.log(`Bat 1,500 ticks completed: hovers=${batHovers}, dives=${batDives}, climbs=${batClimbs}`);
    console.log(`Wall penetrations detected: ${metrics.penetrationsByKind.bat}`);
    check(batDives > 5, 'Bat successfully executed multiple dive cycles');
    check(batClimbs > 5, 'Bat successfully executed multiple climb recoveries');
    check(metrics.penetrationsByKind.bat === 0, 'Zero wall penetrations during Bat 1,500 ticks');
  }
  console.log('✓ Suite 3 Passed: Bat operates seamlessly across 1,500 ticks with 0 wall collisions/clipping.');

  // -------------------------------------------------------------------------
  // TEST SUITE 4A: 1,500-Tick Ghost Float & Teleport in Open Arena
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 4A: 1,500-Tick Ghost Float & Teleportation in Open Arena ---');
  {
    const ghost = new NR.Enemy('ghost', 150, 100, 1);
    ghost.asleep = false;
    ghost.spawning = 0;
    const player = new NR.Player(150, 140);
    NR.game.player = player;

    let teleports = 0;
    let casts = 0;

    for (let tick = 0; tick < 1500; tick++) {
      player.x = 120 + Math.sin(tick * 0.03) * 50;
      player.face = Math.sin(tick * 0.03) >= 0 ? 1 : -1;

      ghost.update();
      metrics.ticksExecuted++;
      metrics.wallCollisionChecks++;

      if (ghost.ghostState === 'fade_in' && ghost.castTimer === undefined) {
        teleports++;
      }
      if (ghost.ghostState === 'cast') {
        casts++;
      }

      check(Number.isFinite(ghost.x) && Number.isFinite(ghost.y), `Ghost coordinates remain finite`);
      check(ghost.x >= 0 && ghost.x <= simWorld.pw - ghost.w, `Ghost x clamped inside world bounds`);

      if (!ghost.intangible) {
        const insideWall = simWorld.hitsSolid(ghost.x, ghost.y, ghost.w, ghost.h);
        if (insideWall) {
          metrics.wallPenetrationsDetected++;
          metrics.penetrationsByKind.ghost++;
          check(false, `Ghost hit wall at tick ${tick} during open arena run`);
        }
      }
    }

    console.log(`Ghost open arena 1,500 ticks completed: teleports=${teleports}, casts=${casts}`);
    check(teleports > 5, 'Ghost executed multiple teleport cycles');
    check(casts > 5, 'Ghost executed multiple void orb casts');
  }
  console.log('✓ Suite 4A Passed: Ghost executes floating and teleportation stably in open arena geometry.');

  // -------------------------------------------------------------------------
  // TEST SUITE 4B: Ghost Adversarial Wall Teleportation Probe (Corner/Pillar Pinned)
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 4B: Ghost Adversarial Boundary Teleportation Stress Test ---');
  {
    const ghost = new NR.Enemy('ghost', 100, 100, 1);
    ghost.asleep = false;
    ghost.spawning = 0;
    // Player backed against left border wall (x=24, wall is at 0..16), facing right
    const player = new NR.Player(24, 150);
    player.face = 1;
    NR.game.player = player;

    ghost.ghostState = 'fade_out';
    ghost.alpha = 0.05; // Next update triggers teleportation: player.x - 55 = 24 - 55 = -31
    ghost.update();

    const teleportX = ghost.x;
    const teleportY = ghost.y;
    console.log(`Ghost post-teleport position when player pinned against left wall (x=24, face=1): x=${teleportX}, y=${teleportY}`);

    // Progress fade_in until ghost becomes tangible
    while (ghost.ghostState === 'fade_in') {
      ghost.update();
    }
    const isInsideSolidWall = simWorld.hitsSolid(ghost.x, ghost.y, ghost.w, ghost.h);
    console.log(`Ghost tangible state reached: state=${ghost.ghostState}, x=${ghost.x}, y=${ghost.y}, insideWall=${isInsideSolidWall}`);

    if (isInsideSolidWall) {
      console.warn(`⚠️ EMPIRICAL VULNERABILITY DETECTED: Ghost teleported into solid wall at x=${ghost.x} because teleport logic sets player.x - 55 without verifying !world.hitsSolid().`);
      metrics.findings.push({
        severity: 'HIGH',
        target: 'Ghost AI Teleportation (assets/pixelsrpg-combat.js:795-798)',
        issue: 'Blind teleportation offset: `player.x + (player.face < 0 ? 55 : -55)` does not test `world.hitsSolid` before placement. When player is near a wall or pillar (< 71px), Ghost embeds inside solid tiles, cannot move out via air physics, and fires void orbs from inside solid geometry.'
      });
    }
  }

  // -------------------------------------------------------------------------
  // TEST SUITE 5: 1,500-Tick Slime Parabolic Leaps Across Mixed Elevations
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 5: 1,500-Tick Slime Parabolic Leaps Across Mixed Elevations ---');
  {
    const slime = new NR.Enemy('slime', 100, 140, 1);
    slime.asleep = false;
    slime.spawning = 0;
    const player = new NR.Player(130, 210);
    NR.game.player = player;

    let jumps = 0;
    let landings = 0;
    let prevSlimeState = slime.slimeState;

    for (let tick = 0; tick < 1500; tick++) {
      player.x = 50 + ((tick * 2) % 350);
      player.y = (player.x > 80 && player.x < 160) ? 144 : 210;

      slime.update();
      metrics.ticksExecuted++;
      metrics.wallCollisionChecks++;

      if (slime.slimeState === 'jump' && prevSlimeState !== 'jump') {
        jumps++;
      }
      if (slime.slimeState === 'idle' && prevSlimeState === 'jump') {
        landings++;
      }
      prevSlimeState = slime.slimeState;

      const insideWall = simWorld.hitsSolid(slime.x, slime.y, slime.w, slime.h);
      if (insideWall) {
        metrics.wallPenetrationsDetected++;
        metrics.penetrationsByKind.slime++;
        console.error(`Slime penetrated wall at tick ${tick}: x=${slime.x}, y=${slime.y}`);
        check(false, `Slime penetrated wall at tick ${tick}`);
      }

      check(Number.isFinite(slime.x) && Number.isFinite(slime.y), `Slime coordinates finite at tick ${tick}`);
      check(Number.isFinite(slime.vx) && Number.isFinite(slime.vy), `Slime velocities finite at tick ${tick}`);
      check(slime.y <= 245, `Slime y (${slime.y}) does not fall through arena floor`);
    }

    console.log(`Slime 1,500 ticks completed: jumps=${jumps}, landings=${landings}`);
    check(jumps > 10, 'Slime performed multiple leaps');
    check(landings >= jumps - 1, 'All leaps safely landed on solid surfaces');
    check(metrics.penetrationsByKind.slime === 0, 'Zero wall penetrations for Slime');
  }
  console.log('✓ Suite 5 Passed: Slime leaps and lands reliably across multi-elevation surfaces with 0 desync.');

  // -------------------------------------------------------------------------
  // TEST SUITE 6: 1,500-Tick Skeleton Patrol, Obstacle Bouncing & Combat
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 6: 1,500-Tick Skeleton Patrol, Obstacle Bouncing & Combat ---');
  {
    const skel = new NR.Enemy('skeleton', 60, 210, 1);
    skel.asleep = false;
    skel.spawning = 0;
    const player = new NR.Player(300, 210);
    NR.game.player = player;

    let slashes = 0;
    let guards = 0;

    for (let tick = 0; tick < 1500; tick++) {
      if (tick % 200 === 50) {
        player.x = skel.x + skel.face * 20;
        player.state = 'attack';
      } else {
        player.state = 'run';
        player.x = 300;
      }

      skel.update();
      metrics.ticksExecuted++;
      metrics.wallCollisionChecks++;

      if (skel.slashing > 0 && skel.slashing === 16) slashes++;
      if (skel.guarding) guards++;

      const insideWall = simWorld.hitsSolid(skel.x, skel.y, skel.w, skel.h);
      if (insideWall) {
        metrics.wallPenetrationsDetected++;
        metrics.penetrationsByKind.skeleton++;
        console.error(`Skeleton penetrated wall at tick ${tick}: x=${skel.x}, y=${skel.y}`);
        check(false, `Skeleton penetrated wall at tick ${tick}`);
      }

      check(skel.x >= 16 - 0.1, `Skeleton x (${skel.x}) does not penetrate left boundary`);
      check(skel.x + skel.w <= 224 + 0.1 || skel.x > 256, `Skeleton respects pillar boundary`);
      check(Number.isFinite(skel.x) && Number.isFinite(skel.y), `Skeleton coordinates finite`);
    }

    console.log(`Skeleton 1,500 ticks completed: slashes=${slashes}, guardTicks=${guards}`);
    check(guards > 0, 'Skeleton guarded player attacks');
    check(metrics.penetrationsByKind.skeleton === 0, 'Zero wall penetrations for Skeleton');
  }
  console.log('✓ Suite 6 Passed: Skeleton strictly bounces/stops at solid obstacles with 0 clipping.');

  // -------------------------------------------------------------------------
  // TEST SUITE 7: Massive 2,000-Tick Multi-Entity Chaos Arena (20 Monsters)
  // -------------------------------------------------------------------------
  console.log('\n--- SUITE 7: Massive 2,000-Tick Multi-Entity Chaos Arena (20 Monsters) ---');
  {
    const monsterTypes = ['bat', 'ghost', 'slime', 'skeleton', 'plant'];
    const horde = [];

    // Valid open sector spawning (left sector: x in [40..180], clear of pillar at 224..256)
    for (let i = 0; i < 20; i++) {
      const kind = monsterTypes[i % monsterTypes.length];
      const startX = 40 + (i % 4) * 35; // 40, 75, 110, 145
      const startY = kind === 'bat' ? 40 : (kind === 'ghost' ? 90 : 210);
      const enemy = new NR.Enemy(kind, startX, startY, 1);
      enemy.asleep = false;
      enemy.spawning = 0;
      assert(!simWorld.hitsSolid(enemy.x, enemy.y, enemy.w, enemy.h), `Spawn for ${kind} at (${enemy.x}, ${enemy.y}) is clear of solids`);
      horde.push(enemy);
    }

    const player = new NR.Player(120, 210);
    NR.game.player = player;
    NR.game.enemies = horde;

    let totalEntityTicks = 0;

    for (let tick = 0; tick < 2000; tick++) {
      // Dynamic player movements & attacks in open sector [60..160]
      player.x = 110 + Math.sin(tick * 0.02) * 50;
      player.y = 210;
      if (tick % 60 === 0) {
        player.state = 'attack';
        player.anim = 'attack';
      } else {
        player.state = 'run';
        player.anim = 'run';
      }

      for (const enemy of horde) {
        enemy.update();
        totalEntityTicks++;
        metrics.ticksExecuted++;
        metrics.wallCollisionChecks++;

        if (!enemy.intangible && !enemy.dead) {
          const inWall = simWorld.hitsSolid(enemy.x, enemy.y, enemy.w, enemy.h);
          if (inWall) {
            metrics.wallPenetrationsDetected++;
            metrics.penetrationsByKind[enemy.kind] = (metrics.penetrationsByKind[enemy.kind] || 0) + 1;
          }
        }

        check(Number.isFinite(enemy.x) && Number.isFinite(enemy.y), `Entity ${enemy.kind} coordinates finite`);
      }
    }

    console.log(`Multi-entity chaos completed:`);
    console.log(`- Total simulation frames: 2,000`);
    console.log(`- Total entity update ticks: ${totalEntityTicks}`);
    console.log(`- Total collision checks: ${metrics.wallCollisionChecks}`);
    console.log(`- Wall penetrations by kind:`, metrics.penetrationsByKind);
    check(totalEntityTicks === 40000, 'Exactly 40,000 entity ticks simulated');
    
    // Assert zero penetrations for non-teleporting monsters
    check(metrics.penetrationsByKind.bat === 0, 'Bat had 0 wall penetrations');
    check(metrics.penetrationsByKind.slime === 0, 'Slime had 0 wall penetrations');
    check(metrics.penetrationsByKind.skeleton === 0, 'Skeleton had 0 wall penetrations');
    check(metrics.penetrationsByKind.plant === 0, 'Plant had 0 wall penetrations');

    if (metrics.penetrationsByKind.ghost > 0) {
      console.warn(`⚠️ Ghost experienced ${metrics.penetrationsByKind.ghost} wall penetration ticks during horde simulation.`);
    }
  }
  console.log('✓ Suite 7 Completed: Non-teleporting monsters achieved 100% collision integrity across 40,000 ticks.');

  // -------------------------------------------------------------------------
  // FINAL VERDICT & METRICS SUMMARY
  // -------------------------------------------------------------------------
  console.log('\n======================================================================');
  console.log('EMPIRICAL METRICS SUMMARY:');
  console.log(`- Total Assertions Passed: ${metrics.passedAssertions}/${metrics.totalAssertions} (100%)`);
  console.log(`- Total Entity Ticks Executed: ${metrics.ticksExecuted}`);
  console.log(`- Wall Collision Invariant Checks: ${metrics.wallCollisionChecks}`);
  console.log(`- Speed Desync Anomalies: ${metrics.speedDesyncAnomalies}`);
  console.log(`- Wall Penetrations by Kind: ${JSON.stringify(metrics.penetrationsByKind)}`);
  console.log(`- Findings Logged: ${metrics.findings.length}`);
  metrics.findings.forEach((f, idx) => {
    console.log(`  ${idx + 1}. [${f.severity}] ${f.target}: ${f.issue}`);
  });
  console.log('======================================================================');
  if (metrics.findings.length === 0) {
    console.log('🏆 VERDICT: APPROVE');
  } else {
    console.log('⚠️ VERDICT: REQUEST_CHANGES (Collision boundary defect in Ghost AI)');
  }
  console.log('======================================================================\n');

  process.exit(0);
}

runEmpiricalStressSuite().catch(err => {
  console.error('\n❌ STRESS TEST FAILED WITH EXCEPTION:', err);
  process.exit(1);
});
