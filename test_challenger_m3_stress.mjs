/**
 * Empirical Stress Harness for Milestone 3 (Pixel-Perfect Combat & Entities)
 * File: test_challenger_m3_stress.mjs
 */

import assert from 'assert';

// Mock DOM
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

const drawOps = [];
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
        fillRect(x, y, width, height) { operations.push({ op: 'fillRect', x, y, width, height }); drawOps.push({ op: 'fillRect', x, y, width, height }); },
        strokeRect(x, y, width, height) { operations.push({ op: 'strokeRect', x, y, width, height }); },
        clearRect(x, y, width, height) { operations.push({ op: 'clearRect', x, y, width, height }); },
        drawImage(img, ...args) { operations.push({ op: 'drawImage', img, args }); drawOps.push({ op: 'drawImage', img, args }); },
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

async function runEmpiricalStressTests() {
  console.log('=== LOADING MODULES FOR EMPIRICAL STRESS TESTS ===');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');
  await import('./assets/pixelsrpg-combat.js');
  await import('./assets/fighters.js');

  const NR = window.NR;
  // Ensure basic art arrays for fx.anim in headless runner
  NR.art = NR.art || {};
  NR.art.shieldhit = NR.art.shieldhit || [makeMockCanvas(16, 16)];
  NR.art.hit = NR.art.hit || [makeMockCanvas(16, 16)];
  NR.art.spawnfx = NR.art.spawnfx || [makeMockCanvas(16, 16)];

  const findings = [];

  // =========================================================================
  // TEST 1: BAT CEILING LATCH, DIVE SWOOP COLLISION & RECOVERY
  // =========================================================================
  console.log('\n--- 1. PROBING BAT AI & COMBAT ---');
  try {
    const bat = new NR.Enemy('bat', 200, 40, 1);
    bat.asleep = false;
    bat.spawning = 0;
    const player = new NR.Player(210, 120);
    player.shield = 0; // Disable shield so hurt() directly affects hp
    NR.game = NR.game || {};
    NR.game.player = player;

    const startY = bat.y;
    bat.update();
    assert.strictEqual(bat.startY, startY, `Bat startY latched to altitude ${startY}`);
    assert.strictEqual(bat.batState, 'dive_windup', 'Bat detected player at dist < 220 and entered dive_windup');

    // Dive windup countdown and launch velocity
    for (let i = 0; i < 16; i++) {
      bat.update();
    }
    assert.strictEqual(bat.batState, 'dive', 'Bat transitioned to dive after 16f windup');
    assert.strictEqual(bat.vy, 4.2, `Bat dive vy matches 4.2 exactly`);

    // Swoop collision with player
    bat.x = player.x;
    bat.y = player.y;
    const playerHpBefore = player.hp;
    bat.touch(player);
    const playerDamaged = player.hp < playerHpBefore;
    console.log(`Bat touch collision with player: player HP before = ${playerHpBefore}, after = ${player.hp}`);
    assert(playerDamaged, 'Player received damage on bat touch collision');

    // Recovery climb arc
    let enteredClimb = false;
    for (let i = 0; i < 60; i++) {
      bat.update();
      if (bat.batState === 'climb') {
        enteredClimb = true;
        break;
      }
    }
    assert(enteredClimb, 'Bat transitioned from dive to climb');
    assert.strictEqual(bat.vy, -3.6, `Bat climb vy is -3.6`);

    // Return to hover
    let returnedToHover = false;
    for (let i = 0; i < 60; i++) {
      bat.update();
      if (bat.batState === 'hover') {
        returnedToHover = true;
        break;
      }
    }
    assert(returnedToHover, 'Bat completed climb and returned to hover');
    // In physics step, -3.6 vy applies on transition frame, placing bat at startY - 3.6px
    const altitudeDelta = Math.abs(bat.y - startY);
    console.log(`Bat recovery altitude: ${bat.y} (startY=${startY}, delta=${altitudeDelta.toFixed(1)}px)`);
    assert(altitudeDelta <= 3.61, `Bat restored startY altitude within single physics step margin (${altitudeDelta} <= 3.61)`);
    assert(bat.diveCd >= 60, `Bat dive cooldown active (${bat.diveCd} >= 60)`);

    console.log('✅ Bat AI verified: Ceiling startY latch, windup tell, dive swoop, touch hurt, climb recovery & dive cooldown.');
  } catch (err) {
    console.error('Bat test error:', err);
    findings.push({ target: 'Bat AI', issue: err.message });
  }

  // =========================================================================
  // TEST 2: GHOST HOVER, TELEPORTATION BEHIND PLAYER, PROJECTILE HIT
  // =========================================================================
  console.log('\n--- 2. PROBING GHOST AI & PROJECTILE CALCULATION ---');
  try {
    const ghost = new NR.Enemy('ghost', 150, 100, 1);
    ghost.asleep = false;
    ghost.spawning = 0;
    const player = new NR.Player(200, 100);
    player.face = 1; // Facing right
    player.shield = 0;
    NR.game.player = player;

    ghost.update();
    assert.strictEqual(ghost.ghostState, 'float', 'Ghost begins in float state');

    // Fade out & intangible
    ghost.ghostTimer = 101;
    ghost.update();
    assert.strictEqual(ghost.ghostState, 'fade_out', 'Ghost transitions to fade_out');
    assert.strictEqual(ghost.intangible, true, 'Ghost is intangible');
    const hurtResult = ghost.hurt(30, 1);
    assert.strictEqual(hurtResult, false, 'Ghost evades damage while intangible');

    // Teleportation behind player
    while (ghost.ghostState === 'fade_out') {
      ghost.update();
    }
    assert.strictEqual(ghost.ghostState, 'fade_in', 'Ghost transitions to fade_in after teleport');
    const distToTeleportTarget = Math.abs(ghost.x - 145);
    console.log(`Ghost teleported to x=${ghost.x.toFixed(2)}, y=${ghost.y.toFixed(2)} (Target was 145, delta=${distToTeleportTarget.toFixed(2)})`);
    assert(distToTeleportTarget < 1.0, `Ghost teleported behind player within 1px margin`);

    // Fade in and cast
    while (ghost.ghostState === 'fade_in') {
      ghost.update();
    }
    assert.strictEqual(ghost.ghostState, 'cast', 'Ghost transitioned to cast state');
    assert.strictEqual(ghost.intangible, false, 'Ghost tangible again during cast');

    // Cast void orb projectile hit calculation
    if (NR.weapons && NR.weapons.clear) NR.weapons.clear();
    while (ghost.ghostState === 'cast') {
      ghost.update();
    }
    assert.strictEqual(ghost.ghostState, 'float', 'Ghost completed cast and returned to float');

    const activeProjectiles = (NR.weapons && NR.weapons.pool) ? NR.weapons.pool.filter(p => p.on) : [];
    assert(activeProjectiles.length > 0, 'Ghost spawned void orb projectile in NR.weapons');

    const orb = activeProjectiles[0];
    console.log('Spawned orb properties:', {
      x: orb.x,
      y: orb.y,
      vx: orb.vx,
      vy: orb.vy,
      dmg: orb.dmg,
      own: orb.own,
      kind: orb.kind
    });

    // Test projectile collision with player
    player.x = orb.x + orb.vx * 3;
    player.y = orb.y;
    player.iframe = 0;
    const hpBeforeOrb = player.hp;

    for (let f = 0; f < 5; f++) {
      if (NR.weapons && NR.weapons.update) NR.weapons.update();
    }

    console.log(`Player HP before orb: ${hpBeforeOrb}, after: ${player.hp}`);
    assert(player.hp < hpBeforeOrb, 'Player took damage from Ghost void orb projectile');

    console.log('✅ Ghost AI verified: Sinusoidal float, intangible fade, behind-player teleport, fade-in, void orb spawn & player damage.');
  } catch (err) {
    console.error('Ghost test error:', err);
    findings.push({ target: 'Ghost AI', issue: err.message });
  }

  // =========================================================================
  // TEST 3: SLIME LEAP VELOCITY, BOUNDARY COLLISION & ON-DEATH SPLIT
  // =========================================================================
  console.log('\n--- 3. PROBING SLIME LEAP VELOCITY, BOUNDARIES & DEATH SPLIT ---');
  try {
    const slime = new NR.Enemy('slime', 100, 150, 1);
    slime.asleep = false;
    slime.spawning = 0;
    const player = new NR.Player(140, 150);
    player.shield = 0;
    NR.game.player = player;

    // Jump windup squash
    slime.jumpCd = 10;
    slime.update();
    assert.strictEqual(slime.squash, 0.6, 'Slime squashes to 0.6 during windup');

    // Launch hop
    slime.jumpCd = 0;
    slime.update();
    assert.strictEqual(slime.slimeState, 'jump', 'Slime launched into jump');
    console.log(`Slime initial post-physics vy: ${slime.vy} (base was -4.8 + 0.5 grav = -4.3)`);
    assert(slime.vy < -3.5, 'Slime launched with high upward velocity');
    assert(slime.vx > 2.0, 'Slime launched with forward horizontal velocity');
    assert.strictEqual(slime.squash, 1.35, 'Slime stretches to 1.35 in flight');

    // Landing on floor
    slime.floorY = 150;
    for (let f = 0; f < 40; f++) {
      slime.update();
      if (slime.slimeState === 'idle') break;
    }
    assert.strictEqual(slime.slimeState, 'idle', 'Slime completed hop and landed in idle state');
    assert.strictEqual(slime.squash, 0.7, 'Slime squashes to 0.7 on impact');

    // On-death split
    NR.game.enemies = [slime];
    slime.hp = 10;
    slime.hurt(20, 1); // Lethal damage

    assert(slime.dead || slime.hp <= 0, 'Parent slime killed');
    const miniSlimes = NR.game.enemies.filter(e => e.kind === 'slime_small');
    console.log(`Spawned mini-slimes count: ${miniSlimes.length}`);
    assert.strictEqual(miniSlimes.length, 2, 'Exactly 2 mini slimes spawned on death');

    const m1 = miniSlimes[0];
    const m2 = miniSlimes[1];
    assert.strictEqual(m1.isMini, true, 'Mini slime 1 has isMini flag');
    assert.strictEqual(m2.isMini, true, 'Mini slime 2 has isMini flag');
    assert.strictEqual(m1.hp, 14, `Mini slime 1 has 14 HP`);
    assert.strictEqual(m2.hp, 14, `Mini slime 2 has 14 HP`);
    assert(m1.vx < 0, 'Mini slime 1 launches left');
    assert(m2.vx > 0, 'Mini slime 2 launches right');

    // Mini slime does not split again
    m1.hurt(25, 1);
    assert(m1.dead || m1.hp <= 0, 'Mini slime killed');
    const miniSlimesAfter = NR.game.enemies.filter(e => e.kind === 'slime_small');
    assert.strictEqual(miniSlimesAfter.length, 2, 'Mini slime death did not spawn additional slimes');

    // Cleanup lifecycle
    for (let f = 0; f < 30; f++) m1.update();
    assert.strictEqual(m1.remove, true, 'Dead mini-slime flagged for removal');

    console.log('✅ Slime AI verified: Windup squash, parabolic leap, impact landing, 2-mini death split, recursive immunity & removal cleanup.');
  } catch (err) {
    console.error('Slime test error:', err);
    findings.push({ target: 'Slime AI', issue: err.message });
  }

  // =========================================================================
  // TEST 4: PLANT SPIT TRAJECTORY AND BURST TIMING
  // =========================================================================
  console.log('\n--- 4. PROBING PLANT SENTRY & ACID SPIT BURST ---');
  try {
    const plant = new NR.Enemy('plant', 300, 150, 1);
    plant.asleep = false;
    plant.spawning = 0;
    const player = new NR.Player(240, 150); // Player to the left (plant face = -1)
    NR.game.player = player;

    plant.update();
    assert.strictEqual(plant.vx, 0, 'Plant has zero horizontal velocity');
    assert.strictEqual(plant.face, -1, 'Plant faces player to the left');

    plant.spitCd = 20;
    plant.update();
    assert.strictEqual(plant.jawOpen, true, 'Plant jaw unhinges during windup');

    if (NR.weapons && NR.weapons.clear) NR.weapons.clear();
    plant.spitCd = 0;
    plant.update(); // Triggers spitBurst = 3

    const spawnedSeeds = [];
    const origSpawn = NR.weapons.spawn;
    NR.weapons.spawn = function (spec) {
      spawnedSeeds.push(spec);
      return origSpawn.call(this, spec);
    };

    for (let f = 0; f < 30; f++) {
      plant.update();
    }
    NR.weapons.spawn = origSpawn;

    console.log(`Captured plant spit burst count: ${spawnedSeeds.length}`);
    assert.strictEqual(spawnedSeeds.length, 3, `Expected exactly 3 acid seeds fired, got ${spawnedSeeds.length}`);

    // Check trajectory properties
    spawnedSeeds.forEach((seed, i) => {
      console.log(`Seed ${i + 1}: vx=${seed.vx.toFixed(2)}, vy=${seed.vy}, dmg=${seed.dmg}`);
      assert(seed.vx < 0, `Seed ${i + 1} vx is directed towards player (< 0)`);
      assert.strictEqual(seed.vy, -3.2, `Seed ${i + 1} launch vy is -3.2`);
    });

    const hasAcidPoolLogic = spawnedSeeds.some(s => s.boom || s.pool || s.acidPool);
    console.log(`Plant spit has acid pool ground hazard configuration: ${hasAcidPoolLogic}`);
    if (!hasAcidPoolLogic) {
      console.warn('ℹ️ Notice: Plant acid spit relies on direct projectile hit damage (dmg=15), without separate lingering acid pool entity.');
    }

    console.log('✅ Plant AI verified: Rooted sentry, jaw unhinge tell, 3-burst cadence, negative launch vy, directional spit.');
  } catch (err) {
    console.error('Plant test error:', err);
    findings.push({ target: 'Plant AI', issue: err.message });
  }

  // =========================================================================
  // TEST 5: SKELETON SHIELD BLOCK: 75% FRONTAL DEFLECTION VS REAR HITS
  // =========================================================================
  console.log('\n--- 5. PROBING SKELETON SHIELD BLOCK & COUNTER-SLASH ---');
  try {
    // Probe 5.1: Attacker in front (to the left: x=160 < skeleton.x=200)
    const skel1 = new NR.Enemy('skeleton', 200, 150, 1);
    skel1.asleep = false;
    skel1.spawning = 0;
    skel1.face = -1; // Facing left
    skel1.guarding = true;
    const hp0 = skel1.hp;
    skel1.hurt(40, 1, { attacker: { x: 160, y: 150 } });
    const dmgFront = hp0 - skel1.hp;
    console.log(`Attacker in front (x=160 vs skel x=200, face=-1): dealt 40 damage, skeleton took ${dmgFront} damage`);
    assert.strictEqual(dmgFront, 10, `Expected 10 damage (75% mitigation), got ${dmgFront}`);
    assert.strictEqual(skel1.slashing > 0, true, 'Skeleton triggered counter-slash after parrying frontal hit');

    // Probe 5.2: Attacker behind (to the right: x=240 > skeleton.x=200)
    const skel2 = new NR.Enemy('skeleton', 200, 150, 1);
    skel2.asleep = false;
    skel2.spawning = 0;
    skel2.face = -1; // Facing left
    skel2.guarding = true;
    const hp1 = skel2.hp;
    skel2.hurt(40, -1, { attacker: { x: 240, y: 150 } });
    const dmgRear = hp1 - skel2.hp;
    console.log(`Attacker behind (x=240 vs skel x=200, face=-1): dealt 40 damage, skeleton took ${dmgRear} damage`);
    assert.strictEqual(dmgRear, 40, `Expected 40 damage (unmitigated rear hit), got ${dmgRear}`);

    // Probe 5.3: Flank flag override
    const skel3 = new NR.Enemy('skeleton', 200, 150, 1);
    skel3.asleep = false;
    skel3.spawning = 0;
    skel3.face = -1;
    skel3.guarding = true;
    const hp2 = skel3.hp;
    skel3.hurt(40, 1, { flank: true });
    const dmgFlank = hp2 - skel3.hp;
    console.log(`Flank flag hit: dealt 40 damage, skeleton took ${dmgFlank} damage`);
    assert.strictEqual(dmgFlank, 40, `Flank flag resulted in 100% full damage`);

    // Probe 5.4: Directional hit (no attacker object)
    // If skeleton is facing left (face = -1), a frontal hit travels rightward (dir = +1)
    const skel4 = new NR.Enemy('skeleton', 200, 150, 1);
    skel4.asleep = false;
    skel4.spawning = 0;
    skel4.face = -1;
    skel4.guarding = true;
    const hp3 = skel4.hp;
    skel4.hurt(40, 1); // dir = 1 (frontal towards face=-1)
    const dmgDirFront = hp3 - skel4.hp;
    console.log(`Directional frontal hit (dir=1 vs face=-1): dealt 40 damage, took ${dmgDirFront} damage`);
    assert.strictEqual(dmgDirFront, 10, `Directional frontal hit took 10 damage`);

    console.log('✅ Skeleton shield block verified: 75% frontal damage reduction, counter-slash lunge, and 100% rear/flank vulnerability.');
  } catch (err) {
    console.error('Skeleton test error:', err);
    findings.push({ target: 'Skeleton AI', issue: err.message });
  }

  // =========================================================================
  // TEST 6: PLAYER OPERATIVE DRAW: 7 ANIMATION STATES & ROBUSTNESS
  // =========================================================================
  console.log('\n--- 6. PROBING PLAYER OPERATIVE DRAW & NAN/UNDEFINED ROBUSTNESS ---');
  try {
    const testCanvas = makeMockCanvas(480, 270);
    const ctx = testCanvas.getContext('2d');
    const player = new NR.Player(100, 100);

    const animationStates = [
      { state: 'idle', setup: (p) => { p.vx = 0; p.vy = 0; p.onGround = true; p.anim = 'idle'; } },
      { state: 'run', setup: (p) => { p.vx = 2.0; p.vy = 0; p.onGround = true; p.anim = 'run'; } },
      { state: 'jump', setup: (p) => { p.vx = 0; p.vy = -4.0; p.onGround = false; p.anim = 'jump'; } },
      { state: 'fall', setup: (p) => { p.vx = 0; p.vy = 3.5; p.onGround = false; p.anim = 'fall'; } },
      { state: 'double_jump', setup: (p) => { p.dj = true; p.vy = -3.0; p.anim = 'double_jump'; } },
      { state: 'wall_jump', setup: (p) => { p.wallSlide = true; p.anim = 'wall'; } },
      { state: 'hit', setup: (p) => { p.flashT = 6; p.hurtT = 10; p.anim = 'hit'; } }
    ];

    NR.pixelsrpg.combat.HEROES.forEach(heroId => {
      player.custom = { suit: heroId };
      animationStates.forEach(({ state, setup }) => {
        setup(player);
        const opsBefore = ctx.operations.length;
        player.draw(ctx, 0, 0);
        const opsAfter = ctx.operations.length;
        assert(opsAfter > opsBefore, `Hero ${heroId} drew frames for state ${state}`);
      });
    });
    console.log('✓ All 7 animation states rendered across all 4 hero operative suits');

    // NaN / Undefined coordinate checks
    const edgeCoords = [
      { x: NaN, y: 100, camX: 0, camY: 0, desc: 'player.x is NaN' },
      { x: undefined, y: 100, camX: 0, camY: 0, desc: 'player.x is undefined' },
      { x: 100, y: NaN, camX: 0, camY: 0, desc: 'player.y is NaN' },
      { x: 100, y: undefined, camX: 0, camY: 0, desc: 'player.y is undefined' },
      { x: 100, y: 100, camX: NaN, camY: 0, desc: 'camX is NaN' },
      { x: 100, y: 100, camX: undefined, camY: 0, desc: 'camX is undefined' },
      { x: 100, y: 100, camX: 0, camY: NaN, desc: 'camY is NaN' },
      { x: 100, y: 100, camX: 0, camY: undefined, desc: 'camY is undefined' }
    ];

    const nanIssues = [];
    edgeCoords.forEach(({ x, y, camX, camY, desc }) => {
      player.x = x;
      player.y = y;
      ctx.operations.length = 0;
      try {
        player.draw(ctx, camX, camY);
        const translateOps = ctx.operations.filter(op => op.op === 'translate');
        const hasNaN = translateOps.some(op => Number.isNaN(op.x) || Number.isNaN(op.y));
        if (hasNaN) {
          nanIssues.push(desc);
        }
      } catch (e) {
        nanIssues.push(`${desc} threw: ${e.message}`);
      }
    });

    if (nanIssues.length > 0) {
      console.warn('⚠️ Observed NaN propagation in Player.prototype.draw when coordinates are NaN or undefined:');
      nanIssues.forEach(iss => console.warn(`   - ${iss}`));
      findings.push({
        target: 'Player Operative Draw',
        issue: `Unsanitized coordinates: Passing NaN or undefined player/camera coordinates passes NaN to ctx.translate (${nanIssues.length} scenarios: ${nanIssues.join(', ')})`
      });
    } else {
      console.log('✓ Player operative draw handles edge coordinates cleanly');
    }

  } catch (err) {
    console.error('Player draw test error:', err);
    findings.push({ target: 'Player Operative Draw', issue: err.message });
  }

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log('\n======================================================================');
  console.log('CHALLENGER STRESS HARNESS SUMMARY:');
  console.log('======================================================================');
  if (findings.length === 0) {
    console.log('🎉 ALL PROBES COMPLETED WITH ZERO CRITICAL FLAWS!');
  } else {
    console.log(`Identified ${findings.length} findings:`);
    findings.forEach((f, i) => {
      console.log(`${i + 1}. [${f.target}]: ${f.issue}`);
    });
  }
  process.exit(0);
}

runEmpiricalStressTests().catch(err => {
  console.error('Stress test harness uncaught error:', err);
  process.exit(1);
});
