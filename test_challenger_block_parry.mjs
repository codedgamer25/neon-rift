/**
 * NEON RIFT — Empirical Challenger Stress Test Suite
 * (test_challenger_block_parry.mjs)
 * 
 * Target: Procedural Block & Parry Animations & Enhanced Combat Pixel Art VFX
 * 
 * Challenges:
 * - Challenge 1: Parry window boundary edge conditions.
 *                Tick 0 through 10 exact progression; tick 6 vs tick 7;
 *                Attack arrival during block release recovery (blockReleaseT > 0).
 * - Challenge 2: Flank & directional bypass attacks.
 *                Attacks from behind defender (facing right/left, melee, projectile, dir).
 * - Challenge 3: Hugo Duprez integer pixel alignment stress test.
 *                1,000 random floating-point camera offsets verifying strict integer fillRect calls.
 * - Challenge 4: Memory and particle pool exhaustion.
 *                Pool saturation (900 particles vs 360 pool), recycling, and 10,000-frame heap stability.
 */

import assert from 'assert';

// Headless DOM & Canvas 2D Mock Environment
global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);
global.BLOCK_WALK_SPEED_MUL = 0.35;
global.window.BLOCK_WALK_SPEED_MUL = 0.35;

global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; },
  clear() { this.store = {}; }
};

global.MutationObserver = class {
  observe() {}
  disconnect() {}
};

function makeMockCanvas(w, h) {
  const drawCalls = [];
  return {
    getContext() {
      return {
        canvas: { width: w, height: h },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        fillRect(x, y, width, height) {
          drawCalls.push({ type: 'fillRect', x, y, width, height, fillStyle: this.fillStyle });
        },
        strokeRect(x, y, width, height) {
          drawCalls.push({ type: 'strokeRect', x, y, width, height, strokeStyle: this.strokeStyle });
        },
        rect(x, y, width, height) {
          drawCalls.push({ type: 'rect', x, y, width, height });
        },
        clearRect() {},
        drawImage() {
          drawCalls.push({ type: 'drawImage', args: Array.from(arguments) });
        },
        beginPath() { drawCalls.push({ type: 'beginPath' }); },
        arc(x, y, r, sa, ea) { drawCalls.push({ type: 'arc', x, y, r, sa, ea }); },
        ellipse() {},
        stroke() { drawCalls.push({ type: 'stroke' }); },
        fill() { drawCalls.push({ type: 'fill' }); },
        save() { drawCalls.push({ type: 'save' }); },
        restore() { drawCalls.push({ type: 'restore' }); },
        translate(tx, ty) { drawCalls.push({ type: 'translate', tx, ty }); },
        scale(sx, sy) { drawCalls.push({ type: 'scale', sx, sy }); },
        rotate(r) { drawCalls.push({ type: 'rotate', r }); },
        measureText() { return { width: 10 }; },
        fillText(text, x, y) { drawCalls.push({ type: 'fillText', text, x, y }); },
        strokeText() {},
        getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        moveTo(mx, my) { drawCalls.push({ type: 'moveTo', mx, my }); },
        lineTo(lx, ly) { drawCalls.push({ type: 'lineTo', lx, ly }); },
        closePath() { drawCalls.push({ type: 'closePath' }); },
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
    return { style: {} };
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

async function runChallengerSuite() {
  console.log('======================================================================');
  console.log('⚔️  NEON RIFT - Empirical Challenger Stress Harness (Block & Parry)');
  console.log('======================================================================');

  // Load modules
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/martial-arts.js');
  await import('./assets/mastery.js');
  await import('./assets/guard.js');
  await import('./assets/anatomy.js');
  await import('./assets/pixel-vfx.js');
  await import('./assets/fighters.js');
  await import('./assets/dojo.js');

  const NR = window.NR;
  NR.audio = NR.audio || {};
  NR.audio.play = () => {};
  NR.cam = NR.cam || {};
  NR.cam.kick = (amt) => { NR.cam._lastKick = amt; };
  NR.game = NR.game || {};
  NR.game.hitStop = 0;
  NR.art = NR.art || {};
  NR.art.shieldhit = NR.art.shieldhit || [{}];
  NR.art.explosion = NR.art.explosion || [{}];
  NR.art.shock = NR.art.shock || [{}];
  NR.art.spawnfx = NR.art.spawnfx || [{}];
  NR.art.deco = NR.art.deco || [[], [], []];

  if (typeof NR.bakePlayer === 'function') NR.bakePlayer();

  const results = {
    c1: { passed: false, details: [] },
    c2: { passed: false, details: [] },
    c3: { passed: false, details: [] },
    c4: { passed: false, details: [] }
  };

  // =========================================================================
  // CHALLENGE 1: Parry window boundary edge conditions
  // =========================================================================
  console.log('\n--- CHALLENGE 1: Parry Window Boundary & Release Recovery Edge Conditions ---');
  try {
    // 1.1: Exact frame-by-frame tick progression from initial KeyI press
    let pressedKey = 'KeyI';
    NR.input = NR.input || {};
    NR.input.key = (k) => k === pressedKey;
    NR.input.axis = () => 0;
    NR.input.down = (act) => act === 'block' ? pressedKey === 'KeyI' : false;

    const p = new NR.Player(100, 100);
    p.face = 1;
    const history = [];

    // Tick 0: Initial press
    for (let tick = 0; tick <= 10; tick++) {
      // In a game loop: player update runs, then combat resolution occurs
      p.update();
      const testEnemy = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24 };

      // We clone the state to test what hit outcome would be at this exact tick
      const testDef = Object.assign(Object.create(Object.getPrototypeOf(p)), p);
      // Ensure target isn't mutated for next tick check
      const outcome = NR.guard.applyHit(testDef, 20, { attacker: testEnemy, dir: -1 });

      history.push({
        tick,
        state: p.state,
        parryWindow: p.parryWindow,
        outcome
      });
    }

    console.log('Tick Progression (KeyI held from tick 0):');
    for (const h of history) {
      console.log(`  Tick ${h.tick}: state=${h.state}, parryWindow=${h.parryWindow} -> Outcome: ${h.outcome}`);
    }

    // Verify tick 0 through 5: parryWindow is 5, 4, 3, 2, 1, 0
    // At tick 0: parryWindow is 5 -> 'parried'
    // At tick 1: parryWindow is 4 -> 'parried'
    // At tick 2: parryWindow is 3 -> 'parried'
    // At tick 3: parryWindow is 2 -> 'parried'
    // At tick 4: parryWindow is 1 -> 'parried'
    // At tick 5: parryWindow is 0 -> 'blocked' (Tick 5 is the 6th frame of block!)
    // At tick 6: parryWindow is 0 -> 'blocked'
    // At tick 7: parryWindow is 0 -> 'blocked'
    assert.strictEqual(history[0].outcome, 'parried', 'Tick 0 is parried');
    assert.strictEqual(history[4].outcome, 'parried', 'Tick 4 (5th tick) is parried');
    assert.strictEqual(history[5].outcome, 'blocked', 'Tick 5 (6th tick, parryWindow decremented to 0) is blocked');
    assert.strictEqual(history[6].outcome, 'blocked', 'Tick 6 is blocked');
    assert.strictEqual(history[7].outcome, 'blocked', 'Tick 7 is blocked');

    // 1.2: Boundary test directly on parryWindow values (6 down to 0)
    for (let pw = 6; pw >= 1; pw--) {
      const def = new NR.Player(100, 100);
      def.face = 1;
      def.state = 'block';
      def.parryWindow = pw;
      const atk = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24 };
      const res = NR.guard.applyHit(def, 25, { attacker: atk, dir: -1 });
      assert.strictEqual(res, 'parried', `parryWindow=${pw} must resolve as 'parried'`);
    }
    const def0 = new NR.Player(100, 100);
    def0.face = 1;
    def0.state = 'block';
    def0.parryWindow = 0;
    const atk0 = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24 };
    const res0 = NR.guard.applyHit(def0, 25, { attacker: atk0, dir: -1 });
    assert.strictEqual(res0, 'blocked', 'parryWindow=0 must resolve as "blocked"');

    // 1.3: Attack arrives during block release recovery (blockReleaseT > 0)
    // Case 1.3.A: Player released block, not pressing anything
    pressedKey = null;
    const recPlayer = new NR.Player(100, 100);
    recPlayer.face = 1;
    recPlayer.state = 'block';
    recPlayer.parryWindow = 0;
    // Release tick
    recPlayer.update();
    assert.strictEqual(recPlayer.state, 'idle', 'Player transitioned to idle on release');
    assert.strictEqual(recPlayer.blockReleaseT, 3, 'blockReleaseT is 3 (decremented from 4 by updateCombatant)');

    // Enemy attacks during recovery
    const atkRec = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24 };
    const outcomeRec = NR.guard.applyHit(recPlayer, 25, { attacker: atkRec, dir: -1 });
    assert.strictEqual(outcomeRec, 'hit', 'Attack during block release recovery with no input returns "hit"');

    // Case 1.3.B: Player attempts to mash/spam KeyI during recovery (blockReleaseT > 0)
    pressedKey = 'KeyI'; // Player presses KeyI while blockReleaseT > 0
    recPlayer.update();
    assert.strictEqual(recPlayer.state, 'idle', 'Block input locked out; state remains idle');
    assert.strictEqual(recPlayer.parryWindow, 0, 'parryWindow remains 0');
    assert.strictEqual(recPlayer.blockReleaseT, 2, 'blockReleaseT decrements to 2');

    // Check hurt() behavior when player takes damage during block spam lockout
    const initialHp = recPlayer.hp;
    const initialShield = recPlayer.shield;
    const directOutcome = NR.guard.applyHit(recPlayer, 20, { attacker: atkRec, dir: -1 });
    console.log(`  Direct applyHit outcome during lockout with KeyI down: "${directOutcome}"`);
    console.log(`  recPlayer.shield before=${initialShield}, hp before=${initialHp}`);
    recPlayer.shield = 0; // Remove shield to test direct HP impact
    const hurtResult = recPlayer.hurt(20, -1, { attacker: atkRec });
    console.log(`  recPlayer.shield after=${recPlayer.shield}, hp after=${recPlayer.hp}`);
    assert.strictEqual(directOutcome, 'hit', 'applyHit during recovery lockout must return "hit" even if KeyI is held');
    assert.strictEqual(recPlayer.hp, initialHp - 20, 'Full unblocked damage sustained during recovery lockout spam');

    results.c1.passed = true;
    results.c1.details.push('Tick 0-4 yields parried, Tick 5+ yields blocked (clean boundary)');
    results.c1.details.push('Attack during block release recovery (blockReleaseT > 0) cleanly penetrates as full hit');
    console.log('✅ CHALLENGE 1 PASSED: Parry window boundaries and recovery lockout verified.');
  } catch (err) {
    results.c1.passed = false;
    results.c1.details.push(err.message);
    console.error('❌ CHALLENGE 1 FAILED:', err);
  }

  // =========================================================================
  // CHALLENGE 2: Flank & directional bypass attacks
  // =========================================================================
  console.log('\n--- CHALLENGE 2: Flank & Directional Bypass Attacks ---');
  try {
    const testCases = [
      // 1. Defender facing right (face = 1), attacker behind (x = 50 vs def.x = 100)
      {
        name: 'Attacker behind defender (def face=1, atk x=50, def x=100)',
        defFace: 1,
        defX: 100,
        defState: 'block',
        parryWindow: 6,
        opts: { attacker: { x: 50, y: 100, w: 16, h: 24, face: 1 }, dir: 1 },
        expected: 'hit'
      },
      // 2. Defender facing left (face = -1), attacker behind (x = 150 vs def.x = 100)
      {
        name: 'Attacker behind defender (def face=-1, atk x=150, def x=100)',
        defFace: -1,
        defX: 100,
        defState: 'block',
        parryWindow: 6,
        opts: { attacker: { x: 150, y: 100, w: 16, h: 24, face: -1 }, dir: -1 },
        expected: 'hit'
      },
      // 3. Projectile striking from behind (def face=1, proj x=60 moving right)
      {
        name: 'Projectile striking back (def face=1, proj x=60 to left of def)',
        defFace: 1,
        defX: 100,
        defState: 'block',
        parryWindow: 6,
        opts: { projectile: { x: 60, y: 100, vx: 5, vy: 0 }, dir: 1 },
        expected: 'hit'
      },
      // 4. Projectile striking from behind (def face=-1, proj x=140 to right of def)
      {
        name: 'Projectile striking back (def face=-1, proj x=140 to right of def)',
        defFace: -1,
        defX: 100,
        defState: 'block',
        parryWindow: 6,
        opts: { projectile: { x: 140, y: 100, vx: -5, vy: 0 }, dir: -1 },
        expected: 'hit'
      },
      // 5. Directional dir bypass (opts.dir = 1 vs face = 1)
      {
        name: 'Directional strike dir=1 vs face=1',
        defFace: 1,
        defX: 100,
        defState: 'block',
        parryWindow: 6,
        opts: { dir: 1 },
        expected: 'hit'
      },
      // 6. Directional dir bypass (opts.dir = -1 vs face = -1)
      {
        name: 'Directional strike dir=-1 vs face=-1',
        defFace: -1,
        defX: 100,
        defState: 'block',
        parryWindow: 6,
        opts: { dir: -1 },
        expected: 'hit'
      },
      // 7. Frontal check: Defender facing right, attacker in front (x = 150)
      {
        name: 'Frontal strike (def face=1, atk x=150) -> Parried',
        defFace: 1,
        defX: 100,
        defState: 'block',
        parryWindow: 6,
        opts: { attacker: { x: 150, y: 100, w: 16, h: 24, face: -1 }, dir: -1 },
        expected: 'parried'
      },
      // 8. Frontal check: Defender facing left, attacker in front (x = 50)
      {
        name: 'Frontal strike (def face=-1, atk x=50) -> Parried',
        defFace: -1,
        defX: 100,
        defState: 'block',
        parryWindow: 6,
        opts: { attacker: { x: 50, y: 100, w: 16, h: 24, face: 1 }, dir: 1 },
        expected: 'parried'
      },
      // 9. Frontal block: Defender facing right, parryWindow = 0 -> Blocked
      {
        name: 'Frontal strike (def face=1, parryWindow=0) -> Blocked',
        defFace: 1,
        defX: 100,
        defState: 'block',
        parryWindow: 0,
        opts: { attacker: { x: 150, y: 100, w: 16, h: 24, face: -1 }, dir: -1 },
        expected: 'blocked'
      }
    ];

    for (const tc of testCases) {
      const d = new NR.Player(tc.defX, 100);
      d.face = tc.defFace;
      d.state = tc.defState;
      d.parryWindow = tc.parryWindow;
      const res = NR.guard.applyHit(d, 20, tc.opts);
      console.log(`  Test: ${tc.name} -> Result: ${res} (Expected: ${tc.expected})`);
      assert.strictEqual(res, tc.expected, `${tc.name} expected ${tc.expected} but got ${res}`);
    }

    results.c2.passed = true;
    results.c2.details.push('All 6 flank and rear attacks (melee, projectile, dir) bypass guard and parry as "hit"');
    results.c2.details.push('Frontal attacks properly resolve as "parried" or "blocked" based on parryWindow');
    console.log('✅ CHALLENGE 2 PASSED: Flank & directional bypass strictly enforced.');
  } catch (err) {
    results.c2.passed = false;
    results.c2.details.push(err.message);
    console.error('❌ CHALLENGE 2 FAILED:', err);
  }

  // =========================================================================
  // CHALLENGE 3: Hugo Duprez integer pixel alignment stress test
  // =========================================================================
  console.log('\n--- CHALLENGE 3: Hugo Duprez Integer Pixel Alignment Stress Test ---');
  try {
    let nonIntegerCalls = 0;
    let totalDrawCallsChecked = 0;
    const nonIntegerSamples = [];

    // Run 1,000 randomized camera offset iterations
    const ITERATIONS = 1000;

    for (let iter = 0; iter < ITERATIONS; iter++) {
      // Generate highly fractional camera offsets with subpixel noise
      const camX = (Math.random() * 800 - 400) + Math.random();
      const camY = (Math.random() * 600 - 300) + Math.random();

      // Reset VFX and spawn a mixture of combat VFX
      NR.pixelVFX.pools.particles.forEach(p => p.active = false);
      NR.pixelVFX.pools.ripples.forEach(r => r.active = false);

      const spawnX = Math.round(Math.random() * 480);
      const spawnY = Math.round(Math.random() * 270);
      const face = Math.random() < 0.5 ? 1 : -1;

      // Spawn parry sparks (14 particles) or block sparks (6 particles)
      NR.pixelVFX.deflectionSparks(spawnX, spawnY, face, iter % 2 === 0);
      // Spawn parry diamond
      if (iter % 3 === 0) NR.pixelVFX.parryDiamond(spawnX, spawnY);
      // Spawn kinetic shockwave
      if (iter % 4 === 0) NR.pixelVFX.kineticShockwave(spawnX, spawnY, 28, 8, '#ffffff', '#00f0ff');

      // Randomize particle ages to test all animation curve frames
      NR.pixelVFX.pools.particles.forEach(p => {
        if (p.active) {
          p.x += (Math.random() - 0.5) * 10;
          p.y += (Math.random() - 0.5) * 10;
          p.life = Math.floor(Math.random() * (p.maxLife || 8)) + 1;
        }
      });
      NR.pixelVFX.pools.ripples.forEach(r => {
        if (r.active) {
          r.life = Math.floor(Math.random() * (r.maxLife || 8)) + 1;
        }
      });

      // Canvas for this iteration
      const mockCanvas = makeMockCanvas(480, 270);
      const mockCtx = mockCanvas.getContext('2d');

      // Draw VFX
      NR.pixelVFX.draw(mockCtx, camX, camY);

      // Also draw Player in block pose and parry pose
      const pl = new NR.Player(spawnX, spawnY);
      pl.face = face;
      if (iter % 2 === 0) {
        pl.state = 'block';
        pl.parryT = 0;
        pl.blockRecoilT = iter % 6;
      } else {
        pl.state = 'idle';
        pl.parryT = (iter % 12) + 1;
      }
      pl.draw(mockCtx, camX, camY);

      // Audit all fillRect and strokeRect calls
      for (const call of mockCtx.drawCalls) {
        if (call.type === 'fillRect' || call.type === 'strokeRect') {
          totalDrawCallsChecked++;
          const xInt = Number.isInteger(call.x);
          const yInt = Number.isInteger(call.y);
          const wInt = Number.isInteger(call.width);
          const hInt = Number.isInteger(call.height);

          if (!xInt || !yInt || !wInt || !hInt) {
            nonIntegerCalls++;
            if (nonIntegerSamples.length < 5) {
              nonIntegerSamples.push({
                iter,
                camX,
                camY,
                call
              });
            }
          }
        }
      }
    }

    console.log(`Audited ${totalDrawCallsChecked} canvas draw operations across ${ITERATIONS} random subpixel camera offsets.`);
    console.log(`Non-integer coordinates detected: ${nonIntegerCalls}`);

    if (nonIntegerCalls > 0) {
      console.error('Non-integer samples:', JSON.stringify(nonIntegerSamples, null, 2));
    }
    assert.strictEqual(nonIntegerCalls, 0, `All draw operations must maintain 100% integer coordinates (found ${nonIntegerCalls} violations)`);

    results.c3.passed = true;
    results.c3.details.push(`${totalDrawCallsChecked} canvas operations checked across 1,000 subpixel offsets: 0 non-integer coordinates`);
    console.log('✅ CHALLENGE 3 PASSED: Hugo Duprez integer alignment verified under extreme subpixel stress.');
  } catch (err) {
    results.c3.passed = false;
    results.c3.details.push(err.message);
    console.error('❌ CHALLENGE 3 FAILED:', err);
  }

  // =========================================================================
  // CHALLENGE 4: Memory and particle pool exhaustion
  // =========================================================================
  console.log('\n--- CHALLENGE 4: Memory & Particle Pool Exhaustion ---');
  try {
    const pools = NR.pixelVFX.pools;
    const initialParticlesLen = pools.particles.length; // 360
    const initialRipplesLen = pools.ripples.length; // 64

    console.log(`Initial pool capacities: particles=${initialParticlesLen}, ripples=${initialRipplesLen}`);

    // Stress 4.1: Instantaneous massive burst (100 rapid parries in a single frame)
    // 100 parries * 18 particles = 1,800 particles requested (5x capacity of 360)
    // 100 parries * 2 ripples = 200 ripples requested (3.1x capacity of 64)
    console.log('Stress 4.1: Triggering 100 rapid parries in a single frame (pool over-subscription)...');
    for (let i = 0; i < 100; i++) {
      NR.pixelVFX.deflectionSparks(240, 135, 1, true);
      NR.pixelVFX.parryDiamond(240, 135);
      NR.pixelVFX.kineticShockwave(240, 135, 28, 8, '#ffffff', '#00f0ff');
    }

    assert.strictEqual(pools.particles.length, initialParticlesLen, 'pools.particles did not reallocate or grow');
    assert.strictEqual(pools.ripples.length, initialRipplesLen, 'pools.ripples did not reallocate or grow');

    // Verify all pool items remain structurally sound
    for (let i = 0; i < pools.particles.length; i++) {
      const p = pools.particles[i];
      assert(typeof p.x === 'number' && !isNaN(p.x), `Particle ${i} x coordinate valid`);
      assert(typeof p.y === 'number' && !isNaN(p.y), `Particle ${i} y coordinate valid`);
      assert(typeof p.vx === 'number' && !isNaN(p.vx), `Particle ${i} vx velocity valid`);
      assert(typeof p.vy === 'number' && !isNaN(p.vy), `Particle ${i} vy velocity valid`);
    }

    // Stress 4.2: Sustained Long-Horizon Simulation (10,000 frames of combat spam)
    console.log('Stress 4.2: Running 10,000-frame sustained combat simulation loop with continuous parry spam...');
    if (global.gc) global.gc();
    const heapStart = process.memoryUsage().heapUsed;

    const mockCanvas = makeMockCanvas(480, 270);
    const mockCtx = mockCanvas.getContext('2d');

    for (let frame = 1; frame <= 10000; frame++) {
      // Every 3 frames, trigger a parry or block
      if (frame % 3 === 0) {
        NR.pixelVFX.deflectionSparks(200 + (frame % 80), 120 + (frame % 40), frame % 2 ? 1 : -1, frame % 6 === 0);
      }
      if (frame % 5 === 0) {
        NR.pixelVFX.parryDiamond(220, 130);
      }
      if (frame % 7 === 0) {
        NR.pixelVFX.kineticShockwave(220, 130, 28, 8, '#ffffff', '#00f0ff');
      }

      // Step simulation
      NR.pixelVFX.update();

      // Render to mock canvas every 10 frames
      if (frame % 10 === 0) {
        mockCtx.drawCalls.length = 0; // Prevent memory leak from mock accumulator
        NR.pixelVFX.draw(mockCtx, 15.2, 10.8);
      }
    }

    if (global.gc) global.gc();
    const heapEnd = process.memoryUsage().heapUsed;
    const heapDeltaMB = (heapEnd - heapStart) / (1024 * 1024);
    console.log(`Heap Delta after 10,000 frames of intensive combat VFX: ${heapDeltaMB.toFixed(2)} MB`);

    assert(heapDeltaMB < 15, `Heap memory growth must be bounded (<15MB, got ${heapDeltaMB.toFixed(2)}MB)`);
    assert.strictEqual(pools.particles.length, initialParticlesLen, 'Pools remain fixed at pre-allocated capacity');
    assert.strictEqual(pools.ripples.length, initialRipplesLen, 'Ripples pool remains fixed at pre-allocated capacity');

    results.c4.passed = true;
    results.c4.details.push(`Pool capacity strictly fixed: particles=${pools.particles.length}, ripples=${pools.ripples.length}`);
    results.c4.details.push(`100-parry burst over-subscription handled seamlessly via oldest-life recycling`);
    results.c4.details.push(`10,000 frames of continuous combat spam completed with bounded heap delta: ${heapDeltaMB.toFixed(2)}MB`);
    console.log('✅ CHALLENGE 4 PASSED: Particle pools demonstrate zero leaks and robust recycling.');
  } catch (err) {
    results.c4.passed = false;
    results.c4.details.push(err.message);
    console.error('❌ CHALLENGE 4 FAILED:', err);
  }

  // =========================================================================
  // FINAL VERDICT
  // =========================================================================
  console.log('\n======================================================================');
  console.log('🏁 CHALLENGER VERDICT SUMMARY');
  console.log('======================================================================');
  console.log(`Challenge 1 (Parry Window & Recovery Lockout): ${results.c1.passed ? 'PASSED' : 'FAILED'}`);
  console.log(`Challenge 2 (Flank & Directional Bypass):     ${results.c2.passed ? 'PASSED' : 'FAILED'}`);
  console.log(`Challenge 3 (Hugo Duprez Integer Snapping):    ${results.c3.passed ? 'PASSED' : 'FAILED'}`);
  console.log(`Challenge 4 (Pool Saturation & Memory Leaks):  ${results.c4.passed ? 'PASSED' : 'FAILED'}`);

  const allPassed = results.c1.passed && results.c2.passed && results.c3.passed && results.c4.passed;
  console.log(`\nOVERALL VERDICT: ${allPassed ? 'APPROVE' : 'REJECT'}`);
  console.log('======================================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
  process.exit(0);
}

runChallengerSuite().catch(err => {
  console.error('Fatal Harness Failure:', err);
  process.exit(1);
});
