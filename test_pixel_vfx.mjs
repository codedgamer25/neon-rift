/**
 * NEON RIFT - Code-Driven Pixel Art VFX Engine Test Suite (test_pixel_vfx.mjs)
 * 
 * Verifies:
 * 1. Initialization and module exports on window.NR.pixelVFX with object pools.
 * 2. Dash & Blink System: Afterimage brightness stages and Voxel Shatter micro-cube physics.
 * 3. Ground Dust Puff generation on landing, sprint-turning, and dodging.
 * 4. Directional Slash Crescent multi-toned 8-bit arcs and spark dissolution.
 * 5. Pixel Spark 4-point/8-point diamond stars, Parry Diamond (6x6 + 4 ricochets), and Counter Rings.
 * 6. Rain floor collision against NR.world.at(col, row), 2-frame upward Splash Crown, and expanding Puddle Ripples.
 * 7. Gravitational Black Hole & Accretion Disk (Hugo Duprez): event horizon void, photon ring, and orbital spiral accretion.
 * 8. Bouncing Pixel Debris gravity & elasticity, and 3-stage 8-bit Pixel Explosion lifecycle.
 * 9. Transparent integration with NR.fx (spark, dir, smoke, rain), Player (dodge, double-jump, land), and NR.guard (parry, counter).
 */

import assert from 'assert';

// Mock Browser Environment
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
  removeItem(k) { delete this.store[k]; }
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
        strokeRect() {},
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
  console.log('✨ Running Code-Driven Pixel Art VFX Engine Test Suite');
  console.log('======================================================================');

  // Step 1: Import all modules in order
  console.log('\n[Test 1] Importing engine and pixel VFX modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/martial-arts.js');
  await import('./assets/mastery.js');
  await import('./assets/guard.js');
  await import('./assets/fighters.js');
  await import('./assets/anatomy.js');
  await import('./assets/pixel-vfx.js');

  const NR = window.NR;
  assert(NR, 'NR namespace exists');
  assert(NR.pixelVFX, 'NR.pixelVFX module exists');
  assert(NR.pixelVFX.pools, 'NR.pixelVFX.pools exists');
  assert(Array.isArray(NR.pixelVFX.pools.particles), 'particles pool exists');
  assert(Array.isArray(NR.pixelVFX.pools.afterimages), 'afterimages pool exists');
  assert(Array.isArray(NR.pixelVFX.pools.slashArcs), 'slashArcs pool exists');
  assert(Array.isArray(NR.pixelVFX.pools.ripples), 'ripples pool exists');
  assert(Array.isArray(NR.pixelVFX.pools.blackHoles), 'blackHoles pool exists');
  assert(Array.isArray(NR.pixelVFX.pools.explosions), 'explosions pool exists');

  // Verify all specified API methods exist
  const expectedMethods = [
    'afterimage', 'voxelShatter', 'dustPuff',
    'slashCrescent', 'pixelSpark', 'parryDiamond', 'counterRing',
    'splashCrown', 'floorRipple', 'blackHole',
    'bouncingDebris', 'pixelExplosion', 'update', 'draw', 'clear'
  ];
  for (const m of expectedMethods) {
    assert(typeof NR.pixelVFX[m] === 'function', `NR.pixelVFX.${m} is a function`);
  }
  console.log('✓ Successfully initialized NR.pixelVFX with 6 pre-allocated object pools and full API');

  // Step 2: Dash & Blink System (Afterimages and Voxel Shatter)
  console.log('\n[Test 2] Validating Dash Afterimages and Voxel Shatter...');
  NR.pixelVFX.clear();

  // Test afterimages
  NR.pixelVFX.afterimage(100, 150, 1, null, '#00f0ff', '#005588');
  const activeAfter = NR.pixelVFX.pools.afterimages.filter(a => a.active);
  assert(activeAfter.length === 3, `Expected 3 afterimages, got ${activeAfter.length}`);
  assert(activeAfter[0].facing === 1, 'Facing matches forward');
  assert(activeAfter[0].col1 === '#00f0ff', 'Primary bright color applied');

  // Verify brightness step down
  NR.pixelVFX.update();
  NR.pixelVFX.update();
  assert(activeAfter[0].life < activeAfter[0].maxLife, 'Afterimage life steps down');

  // Test voxel shatter
  NR.pixelVFX.clear();
  NR.pixelVFX.voxelShatter(120, 160, 4, -2, '#00f0ff');
  const activeVoxels = NR.pixelVFX.pools.particles.filter(p => p.active && p.type === 'voxel');
  assert(activeVoxels.length >= 8 && activeVoxels.length <= 12, `Expected 8-12 voxel light cubes, got ${activeVoxels.length}`);
  assert(activeVoxels[0].sz === 2, 'Voxel cube size is discrete 2x2');
  assert(activeVoxels[0].g > 0, 'Voxel cube has gravity');

  // Step frames until voxels pop out of existence
  const initialVoxelCount = activeVoxels.length;
  for (let f = 0; f < 20; f++) NR.pixelVFX.update();
  const remainingVoxels = NR.pixelVFX.pools.particles.filter(p => p.active && p.type === 'voxel');
  assert(remainingVoxels.length === 0, 'Voxel cubes successfully popped out of existence');
  console.log(`✓ Dash afterimages step down brightness stages and ${initialVoxelCount} 2x2 voxel cubes tumble and pop cleanly`);

  // Step 3: Dust Puff Spawning
  console.log('\n[Test 3] Validating Ground Dust Puffs...');
  NR.pixelVFX.clear();
  NR.pixelVFX.dustPuff(140, 200, 1, 3);
  const activeDust = NR.pixelVFX.pools.particles.filter(p => p.active && p.type === 'dust');
  assert(activeDust.length >= 4, `Expected 4-6 dust particles, got ${activeDust.length}`);
  assert(activeDust[0].sz === 3, 'Dust cluster is crisp 3px tall');
  assert(activeDust[0].vx < 0, 'Dust mushrooms backward away from movement');

  // Test Player landing trigger
  const player = new NR.Player(100, 100);
  player.vy = 6.0;
  NR.pixelVFX.clear();
  player.land();
  const landingDust = NR.pixelVFX.pools.particles.filter(p => p.active && p.type === 'dust');
  assert(landingDust.length >= 8, 'Landing triggered dual lateral dust puffs under feet');
  console.log('✓ Ground dust puffs mushroom outward at 3px height and trigger on player landing');

  // Step 4: Directional Slash Crescents
  console.log('\n[Test 4] Validating Directional Slash Crescents...');
  NR.pixelVFX.clear();
  NR.pixelVFX.slashCrescent(150, 120, Math.PI / 4, 24, '#ffffff', '#ff007f', 1);
  const activeArcs = NR.pixelVFX.pools.slashArcs.filter(a => a.active);
  assert(activeArcs.length === 1, 'Slash arc registered in pool');
  assert(activeArcs[0].radius === 24, 'Slash radius 24px');
  assert(activeArcs[0].life === 3, 'Slash crescent lingers for exactly 3 frames');

  // Step through frames to verify spark dust dissolution on final frame
  NR.pixelVFX.update(); // frame 2
  NR.pixelVFX.update(); // frame 1
  NR.pixelVFX.update(); // frame 0 -> dissolves into spark dust
  const dissolvedSparks = NR.pixelVFX.pools.particles.filter(p => p.active && p.type === 'spark');
  assert(dissolvedSparks.length >= 3, 'Slash crescent dissolved into pixel spark dust on expiry');
  console.log('✓ Directional 8-bit slash crescent lingered 3 frames and dissolved into pixel dust');

  // Step 5: Pixel Sparks, Parry Diamond & Counter Ring
  console.log('\n[Test 5] Validating Pixel Sparks, Parry Diamond & Counter Ring...');
  NR.pixelVFX.clear();

  // Test pixel spark diamond star over 4 frames
  NR.pixelVFX.pixelSpark(60, 60, '#ffffff', '#00f0ff', 1);
  const activeStars = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'star');
  assert(activeStars.length === 1, 'Pixel spark diamond star spawned');
  assert(activeStars[0].maxLife === 4, 'Expands over exactly 4 frames');

  // Test Parry Diamond flash & 4 ricocheting sparks
  NR.pixelVFX.clear();
  NR.pixelVFX.parryDiamond(80, 90);
  const parryDiamonds = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'parry');
  assert(parryDiamonds.length === 1, '6x6 parry diamond spawned');
  const ricochets = NR.pixelVFX.pools.particles.filter(p => p.active && p.type === 'spark');
  assert(ricochets.length === 4, `Expected 4 ricocheting spark pixels, got ${ricochets.length}`);
  assert(Math.abs(ricochets[0].vx) > 2.5, 'Ricochet sparks possess high diagonal velocity');

  // Test Counter Ring
  NR.pixelVFX.counterRing(100, 100, '#00f0ff');
  const counterRings = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'ring');
  assert(counterRings.length === 1, 'Counter shockwave ring spawned');
  const initialRadius = counterRings[0].radius;
  NR.pixelVFX.update();
  assert(counterRings[0].radius > initialRadius + 2.5, 'Counter ring expanded outward by >2.5px');
  console.log('✓ Pixel spark 4-frame diamond, 6x6 parry diamond + 4 ricochets, and counter ring verified');

  // Step 6: Environmental Rain, Splash Crowns & Floor Ripples
  console.log('\n[Test 6] Validating Rain Floor Collision, Splash Crown & Puddle Ripples...');
  NR.pixelVFX.clear();

  // Mock world with solid floor at row 15 (y = 240)
  NR.world = {
    cols: 30,
    rows: 20,
    ph: 240,
    at(col, row) { return row >= 15 ? 1 : 0; },
    solid(col, row) { return row >= 15; }
  };

  // Test Splash Crown
  NR.pixelVFX.splashCrown(120, 240, '#b4c8ff');
  const crowns = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'crown');
  assert(crowns.length === 1, 'Splash crown spawned');
  assert(crowns[0].maxLife === 2, 'Splash crown is authentic 2-frame effect');
  const droplets = NR.pixelVFX.pools.particles.filter(p => p.active && p.type === 'droplet');
  assert(droplets.length === 3, 'Spawned 3 tiny vertical droplets');
  assert(droplets[0].vy < 0, 'Droplets shoot upward');

  // Test Floor Ripple expansion (4px -> 8px -> 12px)
  NR.pixelVFX.floorRipple(120, 240, '#b4c8ff');
  const ripples = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'ripple');
  assert(ripples.length === 1, 'Floor puddle ripple spawned');
  assert(ripples[0].w === 4, 'Initial ripple is 4px wide');
  NR.pixelVFX.update();
  NR.pixelVFX.update();
  NR.pixelVFX.update();
  assert(ripples[0].w === 8, `Mid-life ripple expanded to 8px, got ${ripples[0].w}`);
  NR.pixelVFX.update();
  NR.pixelVFX.update();
  assert(ripples[0].w === 12, `Late-life ripple expanded to 12px, got ${ripples[0].w}`);

  // Test Rain cycle floor collision
  NR.pixelVFX.clear();
  NR.fx.clear();
  // Spawn a rain streak near floor (y = 236, vy = 8 -> will cross y = 240)
  const drop = { on: 1, t: 'rain', x: 180, y: 236, vx: -1.6, vy: 8, col: '#b4c8ff', sz: 1 };
  NR.fx.list.push(drop);
  NR.fx.rain(0, 0, 0); // Trigger rain collision update
  assert(drop.on === 0, 'Rain drop despawned upon solid floor collision');
  const collidedCrowns = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'crown');
  assert(collidedCrowns.length >= 1, 'Floor collision spawned upward splash crown');
  console.log('✓ Rain floor collision against NR.world verified: authentic 2-frame crown and 4->8->12px puddle ripples');

  // Step 7: Gravitational Black Hole & Accretion Disk
  console.log('\n[Test 7] Validating Hugo Duprez Gravitational Black Hole & Accretion Disk...');
  NR.pixelVFX.clear();
  const bh = NR.pixelVFX.blackHole(200, 150, 30, 60);
  assert(bh && bh.active, 'Black hole vortex created and active');
  assert(bh.rCore === 11, `Event horizon core radius is 11px, got ${bh.rCore}`);
  assert(bh.diskSparks.length >= 16, `Accretion disk possesses ${bh.diskSparks.length} orbiting sparks`);

  // Test orbital progression and inward logarithmic spiral
  const initTh = bh.diskSparks[0].th;
  const initR = bh.diskSparks[0].r;
  NR.pixelVFX.update();
  assert(bh.diskSparks[0].th > initTh, 'Accretion disk sparks advance angular orbital position');
  assert(bh.diskSparks[0].r < initR, 'Accretion disk sparks spiral inward toward singularity');

  // Test active gravitational pull on surrounding particles
  const testSpark = NR.pixelVFX.pools.particles.find(p => !p.active);
  testSpark.active = true;
  testSpark.type = 'spark';
  testSpark.x = 230; // 30px to the right of center (200)
  testSpark.y = 150;
  testSpark.vx = 0;
  testSpark.vy = 0;
  testSpark.life = testSpark.maxLife = 20;

  NR.pixelVFX.update();
  assert(testSpark.vx < 0, `Surrounding spark pulled inward toward black hole (vx < 0), got ${testSpark.vx}`);
  console.log('✓ Gravitational black hole event horizon, photon ring, and accretion spiral verified');

  // Step 8: Bouncing Pixel Debris & 3-Stage Pixel Explosion Lifecycle
  console.log('\n[Test 8] Validating Bouncing Debris & 3-Stage Pixel Explosion...');
  NR.pixelVFX.clear();

  // Test bouncing debris with elasticity
  NR.pixelVFX.bouncingDebris(100, 230, 2.0, 4.0, '#ffe600');
  const debris = NR.pixelVFX.pools.particles.filter(p => p.active && p.type === 'debris');
  assert(debris.length === 1, 'Bouncing debris particle spawned');
  assert(debris[0].elasticity > 0.5, 'Elasticity coefficient > 0.5');

  // Update until floor bounce at y = 240
  NR.pixelVFX.update();
  NR.pixelVFX.update();
  assert(debris[0].bounces >= 1, 'Debris bounced off floor');
  assert(debris[0].vy < 0, 'Velocity inverted upon floor elasticity rebound');

  // Test 3-stage pixel explosion
  NR.pixelVFX.clear();
  NR.pixelVFX.pixelExplosion(150, 120, 20);
  const activeExps = NR.pixelVFX.pools.explosions.filter(e => e.active);
  assert(activeExps.length === 1, 'Pixel explosion spawned');
  assert(activeExps[0].stage === 1, 'Explosion begins at Stage 1 (bright white core)');

  // Step to Stage 2 (jagged flame clusters)
  for (let f = 0; f < 6; f++) NR.pixelVFX.update();
  assert(activeExps[0].stage === 2, `Explosion reached Stage 2 (flame clusters), stage: ${activeExps[0].stage}`);

  // Step to Stage 3 (rising charcoal smoke)
  for (let f = 0; f < 8; f++) NR.pixelVFX.update();
  assert(activeExps[0].stage === 3, `Explosion reached Stage 3 (charcoal smoke), stage: ${activeExps[0].stage}`);

  // Step to complete dissipation
  for (let f = 0; f < 15; f++) NR.pixelVFX.update();
  assert(activeExps[0].active === false, 'Explosion fully dissipated and popped out of existence');
  console.log('✓ Bouncing pixel debris elasticity and 3-stage 8-bit explosion lifecycle verified');

  // Step 9: Transparent Integration with NR.fx, Player, and NR.guard
  console.log('\n[Test 9] Validating Transparent Integration with NR.fx & NR.guard...');
  NR.pixelVFX.clear();

  // Test NR.fx.spark transparent enhancement
  NR.fx.spark(100, 100, 6, '#00f0ff', 2, 10);
  const sparksFromFX = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'star');
  assert(sparksFromFX.length >= 1, 'NR.fx.spark transparently leverages NR.pixelVFX');

  // Test NR.guard.applyHit parry Diamond hook
  const dummy = {
    x: 100, y: 100, w: 16, h: 24, face: 1,
    parryWindow: 3,
    state: 'block'
  };
  const attacker = {
    x: 120, y: 100, w: 16, h: 24, face: -1,
    state: 'attack'
  };
  NR.pixelVFX.clear();
  const hitResult = NR.guard.applyHit(dummy, 15, { attacker: attacker });
  assert(hitResult === 'parried', `Guard correctly executed parry, got ${hitResult}`);
  const parryDiamondsHooked = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'parry');
  assert(parryDiamondsHooked.length === 1, 'NR.guard.applyHit automatically spawned parryDiamond');

  // Test Player dodge hook
  NR.pixelVFX.clear();
  const testPlayer = new NR.Player(100, 100);
  testPlayer.dodge();
  const dodgeAfter = NR.pixelVFX.pools.afterimages.filter(a => a.active);
  const dodgeVoxels = NR.pixelVFX.pools.particles.filter(p => p.active && p.type === 'voxel');
  assert(dodgeAfter.length >= 1, 'Player.prototype.dodge spawned afterimages');
  assert(dodgeVoxels.length >= 8, 'Player.prototype.dodge spawned voxel shatter cubes');

  // Test Integer Rendering
  const mockCanvas = makeMockCanvas(480, 270);
  const mockCtx = mockCanvas.getContext('2d');
  NR.pixelVFX.draw(mockCtx, 0, 0);
  assert(mockCtx.drawCalls.length > 0, 'Render executed draw calls on canvas');
  for (const call of mockCtx.drawCalls) {
    assert(Number.isInteger(call.x), `Draw call x is integer: ${call.x}`);
    assert(Number.isInteger(call.y), `Draw call y is integer: ${call.y}`);
    assert(Number.isInteger(call.width), `Draw call width is integer: ${call.width}`);
    assert(Number.isInteger(call.height), `Draw call height is integer: ${call.height}`);
  }
  console.log('✓ Transparent hooks into NR.fx, NR.guard, and Player verified with integer pixel alignment');

  console.log('\n======================================================================');
  console.log('✓ ALL 9 PIXEL VFX ENGINE INTEGRATION TESTS PASSED 100%!');
  console.log('======================================================================\n');
  process.exit(0);
}

runTests().catch(err => {
  console.error('\n❌ Test Suite Failed with Error:', err);
  process.exit(1);
});
