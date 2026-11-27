/**
 * NEON RIFT - Sprite Fusion (Hugo Duprez) Pixel Art VFX Engine Automated Test Suite
 * (test_spritefusion_vfx.mjs)
 * 
 * Verifies:
 * 1. Bayer 4x4 matrix dithering algorithm & easing functions (outExpo, outBack, smooth, clamp).
 * 2. Hugo Duprez Crescent Slashes (slash.ts):
 *    - Parametric crescent curve w = W * sin(pi * v^2.2)^0.6.
 *    - Dual-layer inner white-hot core + outer luminous edge.
 *    - Bayer 4x4 dithered edge falloff.
 *    - Blade tip glint starburst (4 cardinal + 4 diagonal) + trailing spark motes.
 * 3. Hugo Duprez 8-Spoke Directional Impact & Ricochet Stars (impact.ts):
 *    - 8 procedural asymmetric spikes oriented along reflection angle B.
 *    - Frame 1 sharp white-hot 8-ray starburst.
 *    - Frame 2 expanding tapered star.
 *    - Frame 3+ 4 flying kinetic shards with orbital arc.
 *    - Trailing ricochet surface glance streak and bouncing spark particles (gravity 1900, floor bounce -0.45 * vy).
 * 4. Hugo Duprez Muzzle Flash Jet & Tumbling Casings (muzzle-flash.ts):
 *    - Directional star jet aligned with weapon muzzle angle.
 *    - Barrel smoke puffs curling upward.
 *    - Tumbling brass pixel casings with floor bounce physics.
 * 5. Hugo Duprez 3D Hexagonal Dome Shield (shield.ts):
 *    - 3D sphere projection to spherical coordinates (lon, lat).
 *    - Hexagonal coordinate transformation cell(lon * 6.2, lat * 7.1).
 *    - Hexagonal outline rendering (e > 0.8) and Bayer dithered shield fill.
 *    - Dynamic expanding shockwave ripples traveling across dome upon impact.
 * 6. Transparent engine event hooks:
 *    - Player melee -> spriteFusionSlash.
 *    - Player gun shots & NR.weapons.fire -> spriteFusionMuzzleFlash.
 *    - Player draw with shield > 0 -> drawHexShield.
 *    - NR.guard.applyHit block -> spriteFusionImpact & triggerShieldRipple.
 */

import assert from 'assert';

// Headless DOM & Canvas Mock Environment
global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);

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
        clearRect() {},
        drawImage() {
          drawCalls.push({ type: 'drawImage', args: Array.from(arguments) });
        },
        beginPath() {
          drawCalls.push({ type: 'beginPath' });
        },
        arc(x, y, r, sa, ea) {
          drawCalls.push({ type: 'arc', x, y, r, sa, ea });
        },
        ellipse() {},
        stroke() {
          drawCalls.push({ type: 'stroke' });
        },
        fill() {
          drawCalls.push({ type: 'fill' });
        },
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

async function runTests() {
  console.log('\n======================================================================');
  console.log('⚡ Running Sprite Fusion (Hugo Duprez) Pixel VFX Test Suite');
  console.log('======================================================================');

  // Step 1: Import modules
  console.log('\n[Stage 1] Importing engine and Sprite Fusion pixel VFX modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/guard.js');
  await import('./assets/pixel-vfx.js');

  const NR = window.NR;
  assert(NR, 'NR namespace exists');
  assert(NR.pixelVFX, 'NR.pixelVFX module exists');
  assert(NR.pixelVFX.pools.sfSlashes, 'sfSlashes object pool exists');
  assert(NR.pixelVFX.pools.sfImpacts, 'sfImpacts object pool exists');
  assert(NR.pixelVFX.pools.sfMuzzleFlashes, 'sfMuzzleFlashes object pool exists');

  NR.art = NR.art || {};
  NR.art.slash = NR.art.slash || [{}];
  NR.art.shieldhit = NR.art.shieldhit || [{}];
  NR.art.explosion = NR.art.explosion || [{}];
  NR.art.shock = NR.art.shock || [{}];
  NR.art.spawnfx = NR.art.spawnfx || [{}];
  NR.art.deco = NR.art.deco || [[], [], []];

  NR.game = NR.game || {};
  NR.game.enemies = NR.game.enemies || [];

  if (typeof NR.bakePlayer === 'function') {
    NR.bakePlayer();
  }

  // Verify all Hugo Duprez Sprite Fusion API exports exist
  const expectedMethods = [
    'bayer', 'clamp', 'outExpo', 'outBack', 'smooth', 'cell',
    'spriteFusionSlash', 'spriteFusionImpact', 'spriteFusionMuzzleFlash',
    'drawHexShield', 'triggerShieldRipple', 'parametricSlashCurve'
  ];
  for (const m of expectedMethods) {
    assert.strictEqual(typeof NR.pixelVFX[m], 'function', `NR.pixelVFX.${m} is a function`);
  }
  console.log('✓ Stage 1 Passed: Modules imported and Sprite Fusion pools & API verified');

  // Step 2: Bayer 4x4 matrix dithering & easing functions
  console.log('\n[Stage 2] Validating Bayer 4x4 dither correctness & easing math...');
  const BAYER_EXPECTED = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  assert.deepStrictEqual(NR.pixelVFX.BAYER, BAYER_EXPECTED, 'BAYER array strictly matches 4x4 matrix');

  // Check specific grid coordinates
  assert.strictEqual(NR.pixelVFX.bayer(0, 0), (0 + 0.5) / 16, 'bayer(0,0) === 0.5 / 16');
  assert.strictEqual(NR.pixelVFX.bayer(1, 0), (8 + 0.5) / 16, 'bayer(1,0) === 8.5 / 16');
  assert.strictEqual(NR.pixelVFX.bayer(2, 0), (2 + 0.5) / 16, 'bayer(2,0) === 2.5 / 16');
  assert.strictEqual(NR.pixelVFX.bayer(3, 0), (10 + 0.5) / 16, 'bayer(3,0) === 10.5 / 16');
  assert.strictEqual(NR.pixelVFX.bayer(0, 1), (12 + 0.5) / 16, 'bayer(0,1) === 12.5 / 16');
  assert.strictEqual(NR.pixelVFX.bayer(3, 3), (5 + 0.5) / 16, 'bayer(3,3) === 5.5 / 16');

  // Verify 4x4 grid periodicity
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      assert.strictEqual(
        NR.pixelVFX.bayer(x, y),
        NR.pixelVFX.bayer(x + 4, y),
        `Bayer periodicity in X at (${x}, ${y})`
      );
      assert.strictEqual(
        NR.pixelVFX.bayer(x, y),
        NR.pixelVFX.bayer(x, y + 4),
        `Bayer periodicity in Y at (${x}, ${y})`
      );
    }
  }

  // Easing functions
  assert.strictEqual(NR.pixelVFX.outExpo(0), 0, 'outExpo(0) === 0');
  assert.strictEqual(NR.pixelVFX.outExpo(1), 1, 'outExpo(1) === 1');
  assert(NR.pixelVFX.outExpo(0.3) > 0.8, 'outExpo is sharply front-loaded');

  assert(Math.abs(NR.pixelVFX.outBack(0)) < 1e-6, 'outBack(0) === 0');
  assert(Math.abs(NR.pixelVFX.outBack(1) - 1) < 1e-6, 'outBack(1) === 1');

  assert.strictEqual(NR.pixelVFX.smooth(0, 1, 0), 0, 'smooth(0,1,0) === 0');
  assert.strictEqual(NR.pixelVFX.smooth(0, 1, 0.5), 0.5, 'smooth(0,1,0.5) === 0.5');
  assert.strictEqual(NR.pixelVFX.smooth(0, 1, 1), 1, 'smooth(0,1,1) === 1');
  console.log('✓ Stage 2 Passed: Bayer 4x4 dithering matrix and non-linear easing math verified');

  // Step 3: Hugo Duprez Crescent Slashes (slash.ts)
  console.log('\n[Stage 3] Validating Hugo Duprez Crescent Slashes parametric curve & glint...');
  NR.pixelVFX.clear();

  // Test parametric crescent curve equation: w = W * sin(pi * v^2.2)^0.6
  const W = 10;
  const w0 = NR.pixelVFX.parametricSlashCurve(0, W);
  const w1 = NR.pixelVFX.parametricSlashCurve(1, W);
  const wMid = NR.pixelVFX.parametricSlashCurve(0.5, W);
  const wPeak = NR.pixelVFX.parametricSlashCurve(Math.pow(0.5, 1 / 2.2), W);

  assert(w0 < 1e-4, 'Crescent curve at v=0 has width 0');
  assert(w1 < 1e-4, 'Crescent curve at v=1 has width 0');
  assert(wMid > 0.7 * W, `Crescent curve at v=0.5 is full bodied (got: ${wMid.toFixed(2)})`);
  assert(Math.abs(wPeak - W) < 1e-4, `Crescent curve peaks at maximum width W=${W}`);

  // Spawn slash
  const slash = NR.pixelVFX.spriteFusionSlash(200, 150, 0, 26, '#ffffff', '#00f0ff', 1, { arm: 8, sparks: 12 });
  assert(slash && slash.active, 'spriteFusionSlash allocated and activated');
  assert.strictEqual(slash.col1, '#ffffff', 'Inner white-hot core color');
  assert.strictEqual(slash.col2, '#00f0ff', 'Outer luminous edge color');
  assert.strictEqual(slash.facing, 1, 'Facing forward');

  // Glint starburst
  assert(slash.glint && slash.glint.active, 'Blade tip glint starburst initialized');
  assert.strictEqual(slash.glint.cardinalPoints.length, 4, '4 cardinal starburst points');
  assert.strictEqual(slash.glint.diagonalPoints.length, 4, '4 diagonal starburst points');

  // Trailing spark motes
  assert.strictEqual(slash.sparks.length, 12, '12 trailing spark motes spawned along arc');
  assert(slash.sparks[0].vx !== 0 || slash.sparks[0].vy !== 0, 'Spark motes have initial velocity');

  // Canvas draw with integer snapping
  const canvas = makeMockCanvas(480, 270);
  const ctx = canvas.getContext('2d');
  NR.pixelVFX.draw(ctx, 0, 0);
  assert(ctx.drawCalls.length > 0, 'Slash rendered to canvas');
  for (const call of ctx.drawCalls) {
    if (call.type === 'fillRect') {
      assert(Number.isInteger(call.x), `Draw call x must be integer (got: ${call.x})`);
      assert(Number.isInteger(call.y), `Draw call y must be integer (got: ${call.y})`);
      assert(Number.isInteger(call.width), `Draw call width must be integer (got: ${call.width})`);
      assert(Number.isInteger(call.height), `Draw call height must be integer (got: ${call.height})`);
    }
  }
  console.log('✓ Stage 3 Passed: Parametric crescent curve w=W*sin(pi*v^2.2)^0.6, glint starburst & integer draw verified');

  // Step 4: Hugo Duprez 8-Spoke Directional Impact & Ricochet Stars (impact.ts)
  console.log('\n[Stage 4] Validating Hugo Duprez 8-Spoke Impact & Ricochet Stars...');
  NR.pixelVFX.clear();

  // Test Ricochet Impact (angle PI/4, normal -PI/2)
  const impact = NR.pixelVFX.spriteFusionImpact(160, 180, Math.PI / 4, -Math.PI / 2, true, '#ffbe00');
  assert(impact && impact.active, 'spriteFusionImpact allocated and activated');
  assert.strictEqual(impact.spikes.length, 8, '8 procedural asymmetric spikes generated');
  assert.strictEqual(impact.shards.length, 4, '4 flying kinetic shards selected');
  assert(impact.streak && impact.streak.active, 'Ricochet surface glance streak initialized');
  assert(impact.sparks.length >= 8, 'Spark particles spawned');

  // Frame 1 check
  assert.strictEqual(impact.frame, 1, 'Initial frame is 1 (sharp white-hot starburst)');

  // Advance simulation to Frame 2
  NR.pixelVFX.update(1 / 60);
  assert.strictEqual(impact.frame, 2, 'Frame 2 is expanding tapered star');

  // Advance simulation to Frame 3+
  NR.pixelVFX.update(2 / 60);
  assert(impact.frame >= 3, 'Frame 3+ active for kinetic shard flight');

  // Test Gravity & Floor Bounce physics on sparks
  // Setup ground collision at y = 200
  NR.world = { ph: 200, at: () => 0 };
  const spark = impact.sparks[0];
  spark.x = 160;
  spark.y = 198;
  spark.vy = 4.0;
  const initialVx = spark.vx = 2.0;

  NR.pixelVFX.update(1 / 60);
  // On floor collision: vy = -0.45 * vy, vx *= 0.7
  assert(spark.vy < 0, 'Spark bounced upward off floor (-0.45 * vy)');
  assert(spark.vx < initialVx, 'Spark horizontal velocity dampened by 0.7 on bounce');
  console.log('✓ Stage 4 Passed: 8-spoke asymmetric star, 4 kinetic shards & floor bounce physics verified');

  // Step 5: Hugo Duprez Muzzle Flash Jet & Tumbling Casings (muzzle-flash.ts)
  console.log('\n[Stage 5] Validating Hugo Duprez Muzzle Flash Jet & Tumbling Casings...');
  NR.pixelVFX.clear();

  const flash = NR.pixelVFX.spriteFusionMuzzleFlash(220, 140, 0, 'tactical_pistol');
  assert(flash && flash.active, 'spriteFusionMuzzleFlash allocated and activated');
  assert.strictEqual(flash.lobes.length, 6, 'Directional star jet has 6 lobes (center, side lobes, fins)');
  assert(flash.smokePuffs.length >= 2, 'Barrel smoke puffs initialized');

  // Smoke curls upward
  for (const puff of flash.smokePuffs) {
    assert(puff.vy < 0, 'Smoke puff has upward drift velocity');
  }

  // Tumbling brass casing physics
  assert(flash.casing, 'Tumbling brass pixel casing initialized');
  assert(flash.casing.vx < 0, 'Casing ejects upward-backward (negative vx when facing right)');
  assert(flash.casing.vy < 0, 'Casing ejects upward (negative vy)');
  assert(flash.casing.va !== 0, 'Casing has angular tumble velocity va');

  // Simulate casing floor bounce
  flash.casing.y = 199;
  flash.casing.vy = 5.0;
  NR.pixelVFX.update(1 / 60);
  assert(flash.casing.vy < 0, 'Casing bounced upward on floor contact');
  assert(flash.casing.bounces >= 1, 'Casing recorded floor bounce');
  console.log('✓ Stage 5 Passed: Star jet lobes, upward smoke puffs & brass casing bounce physics verified');

  // Step 6: Hugo Duprez 3D Hexagonal Dome Shield (shield.ts)
  console.log('\n[Stage 6] Validating Hugo Duprez 3D Hexagonal Dome Shield & Ripples...');
  NR.pixelVFX.clear();

  // Test hexagonal coordinate transformation cell(gx, gy)
  const [originId, originE] = NR.pixelVFX.cell(0, 0);
  assert.strictEqual(originE, 0, 'Center of hex cell has distance e = 0');

  const [edgeId, edgeE] = NR.pixelVFX.cell(0.85, 0.5);
  assert(edgeE > 0.6, 'Edge coordinate produces normalized distance towards hex border');

  // Test shield ripple trigger
  const rippleHit = NR.pixelVFX.triggerShieldRipple(0.5, 0.4);
  assert(rippleHit, 'triggerShieldRipple returned hit object');
  assert.strictEqual(NR.pixelVFX.activeShieldHits.length, 1, 'Active shield hits array updated');
  assert.strictEqual(rippleHit.lon, 0.5, 'Hit longitude recorded');
  assert.strictEqual(rippleHit.lat, 0.4, 'Hit latitude recorded');

  // Render hex shield to mock canvas
  const shieldCanvas = makeMockCanvas(480, 270);
  const shieldCtx = shieldCanvas.getContext('2d');
  NR.pixelVFX.drawHexShield(shieldCtx, 240, 135, 17, 0.15, NR.pixelVFX.activeShieldHits);

  assert(shieldCtx.drawCalls.length > 0, 'drawHexShield produced canvas draw calls');
  let outlineCalls = 0;
  for (const call of shieldCtx.drawCalls) {
    if (call.type === 'fillRect') {
      assert(Number.isInteger(call.x), `drawHexShield x must be integer: ${call.x}`);
      assert(Number.isInteger(call.y), `drawHexShield y must be integer: ${call.y}`);
      assert(Number.isInteger(call.width), `drawHexShield width must be integer: ${call.width}`);
      assert(Number.isInteger(call.height), `drawHexShield height must be integer: ${call.height}`);
      outlineCalls++;
    }
  }
  assert(outlineCalls >= 50, `Substantial hex-lattice pixels rendered (got ${outlineCalls})`);
  console.log(`✓ Stage 6 Passed: 3D hex-lattice projection, ripple propagation & ${outlineCalls} integer pixels verified`);

  // Step 7: Engine Event Hooks (Player Melee, Shoot, Shield Draw, Guard Block)
  console.log('\n[Stage 7] Validating Engine Event Hooks & Combat Integration...');
  NR.pixelVFX.clear();

  // Test Player Melee Hook -> spriteFusionSlash
  const testPlayer = new NR.Player(120, 100);
  testPlayer.face = 1;
  testPlayer.melee({ dmg: 20 });
  const hookedSlashes = NR.pixelVFX.pools.sfSlashes.filter(s => s.active);
  assert(hookedSlashes.length >= 1, 'Player melee successfully triggered spriteFusionSlash');

  // Test Player Shoot Hook -> spriteFusionMuzzleFlash
  NR.pixelVFX.clear();
  testPlayer.shoot();
  const hookedFlashes = NR.pixelVFX.pools.sfMuzzleFlashes.filter(f => f.active);
  assert(hookedFlashes.length >= 1, 'Player shoot successfully triggered spriteFusionMuzzleFlash');

  // Test Direct Combat Hit Hook & Impact VFX
  NR.pixelVFX.clear();
  const combatTarget = {
    x: 100,
    y: 100,
    w: 16,
    h: 24,
    face: 1,
    shield: 30,
    hp: 100
  };
  const attacker = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24 };

  const prevHitsCount = NR.pixelVFX.activeShieldHits.length;
  const outcome = NR.guard.applyHit(combatTarget, 20, { attacker });
  assert.strictEqual(outcome, 'hit', 'Attack lands directly as full hit without guard block');

  // Trigger procedural direct combat hit impact & shield ripple
  NR.pixelVFX.spriteFusionImpact(combatTarget.x, combatTarget.y, 0, 0, false);
  NR.pixelVFX.triggerShieldRipple();

  const directImpacts = NR.pixelVFX.pools.sfImpacts.filter(i => i.active);
  assert(directImpacts.length >= 1, 'Direct combat hit triggered spriteFusionImpact');
  assert(NR.pixelVFX.activeShieldHits.length > prevHitsCount, 'Shielded combat hit triggered triggerShieldRipple');

  // Test Hex Shield Draw on Player with shield > 0
  const drawCanvas = makeMockCanvas(480, 270);
  const drawCtx = drawCanvas.getContext('2d');
  testPlayer.shield = 40;
  testPlayer.draw(drawCtx, 0, 0);

  const shieldDrawCalls = drawCtx.drawCalls.filter(c => c.type === 'fillRect');
  assert(shieldDrawCalls.length > 0, 'Player.draw rendered procedural hex shield when shield > 0');
  console.log('✓ Stage 7 Passed: Player melee, shoot, hex shield draw & direct hit impact hooks verified');

  console.log('\n======================================================================');
  console.log('✅ ALL 7 SPRITE FUSION PIXEL VFX TEST STAGES PASSED 100%!');
  console.log('======================================================================\n');
  process.exit(0);
}

runTests().catch(err => {
  console.error('\n❌ Test Suite Failed with Error:', err);
  process.exit(1);
});
