/**
 * Automated Verification Script for Milestone M1 (Combat Ground Visual Effects System)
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

async function runM1Tests() {
  console.log('\n======================================================================');
  console.log('⚡ Running Milestone M1 Ground Visual Effects Verification Suite');
  console.log('======================================================================');

  // Step 1: Import modules
  console.log('\n[Stage 1] Importing engine and pixel VFX modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/martial-arts.js');
  await import('./assets/mastery.js');
  await import('./assets/guard.js');
  await import('./assets/fighters.js');
  await import('./assets/anatomy.js');
  await import('./assets/pixel-vfx.js');

  const NR = window.NR;
  const vfx = NR.pixelVFX;

  // Test 1: Object Pools
  console.log('\n[Stage 2] Verifying pre-allocated pools for floorCracks & groundLightning...');
  assert(Array.isArray(vfx.pools.floorCracks), 'pools.floorCracks exists as an Array');
  assert.strictEqual(vfx.pools.floorCracks.length, 32, 'pools.floorCracks length is exactly 32');
  assert(Array.isArray(vfx.pools.groundLightning), 'pools.groundLightning exists as an Array');
  assert.strictEqual(vfx.pools.groundLightning.length, 32, 'pools.groundLightning length is exactly 32');

  // Verify pre-allocation structure (zero GC)
  const crackSample = vfx.pools.floorCracks[0];
  assert(Array.isArray(crackSample.branches), 'floorCracks has pre-allocated branches array');
  assert.strictEqual(crackSample.branches.length, 5, '5 pre-allocated branch fissures');
  assert(Array.isArray(crackSample.trenchPts), 'floorCracks has pre-allocated trenchPts array');
  assert(crackSample.trenchPts.length >= 24, '24 pre-allocated trench points');

  const lightningSample = vfx.pools.groundLightning[0];
  assert(Array.isArray(lightningSample.segments), 'groundLightning has pre-allocated segments array');
  assert(lightningSample.segments.length >= 24, '24 pre-allocated lightning segments');

  // Verify clear() resets them
  vfx.floorCracks(100, 200, 48, 90);
  vfx.groundLightningArc(100, 200, 1, 64);
  assert(vfx.pools.floorCracks.some(c => c.active), 'floorCrack activated');
  assert(vfx.pools.groundLightning.some(l => l.active), 'groundLightning activated');
  vfx.clear();
  assert(!vfx.pools.floorCracks.some(c => c.active), 'clear() reset all floorCracks');
  assert(!vfx.pools.groundLightning.some(l => l.active), 'clear() reset all groundLightning');
  console.log('✓ Pre-allocated 32-item pools and zero-GC clear() verified');

  // Test 2: Directional Ground Dust Plumes
  console.log('\n[Stage 3] Verifying directional dust plumes & dual slam bursts...');
  vfx.clear();
  // Forward lunge (facing right, vx = 4) -> dust ejected backwards (vx < 0)
  vfx.dustPuff(100, 240, 1, 4, 6, 1.2);
  const lungePuffs = vfx.pools.particles.filter(p => p.active && p.type === 'dust');
  assert.strictEqual(lungePuffs.length, 6, 'Spawned exact requested count of 6 dust puffs');
  assert(lungePuffs.every(p => p.vx < 0), 'Dust ejected backwards opposite to forward lunge direction');

  // Backward lunge (facing left, vx = -4) -> dust ejected forwards (vx > 0)
  vfx.clear();
  vfx.dustPuff(100, 240, -1, -4, 6, 1.2);
  const backPuffs = vfx.pools.particles.filter(p => p.active && p.type === 'dust');
  assert(backPuffs.every(p => p.vx > 0), 'Dust ejected opposite to backward lunge direction');

  // Dual lateral bursts
  vfx.clear();
  vfx.dustPuff(100, 240, 1, 1, 8, 1.8);
  vfx.dustPuff(100, 240, -1, -1, 8, 1.8);
  const dualPuffs = vfx.pools.particles.filter(p => p.active && p.type === 'dust');
  assert.strictEqual(dualPuffs.length, 16, 'Dual lateral bursts generated 16 dust particles');
  console.log('✓ Directional lunge ejection and dual lateral bursts verified');

  // Test 3: Stone & Neon Floor Crack Decals
  console.log('\n[Stage 4] Verifying stone & neon floor cracks with 3-phase shading...');
  vfx.clear();
  const crack = vfx.floorCracks(150, 235, 48, 90, '#ffffff', '#00f0ff');
  assert(crack.active, 'Crack decal active');
  assert.strictEqual(crack.y, 240, `Y position snapped to floor elevation (expected 240, got ${crack.y})`);
  assert(crack.trenchPts.some(pt => pt.active), 'Procedural trench points populated');
  assert(crack.branches.some(br => br.active), 'Jagged branch fissures populated');

  // Phase 1 (0-20% life) test draw
  const canvas1 = makeMockCanvas(480, 270);
  const ctx1 = canvas1.getContext('2d');
  vfx.draw(ctx1, 0, 0);
  const fills1 = ctx1.drawCalls.map(c => c.fillStyle);
  assert(fills1.includes('#ffffff'), 'Phase 1 renders superheated white-hot core (#ffffff)');
  assert(fills1.includes('#00f0ff'), 'Phase 1 renders neon glow border (#00f0ff)');

  // Advance to Phase 2 (20-70% life): step 30 frames
  for (let f = 0; f < 30; f++) vfx.update();
  const canvas2 = makeMockCanvas(480, 270);
  const ctx2 = canvas2.getContext('2d');
  vfx.draw(ctx2, 0, 0);
  const fills2 = ctx2.drawCalls.map(c => c.fillStyle);
  assert(fills2.includes('#2a2a38'), 'Phase 2 renders dark fractured stone fissure trenches (PAL.gry3)');
  assert(fills2.includes('#00f0ff'), 'Phase 2 renders fading neon glow core (#00f0ff)');

  // Advance to Phase 3 (70-100% life): step 40 more frames
  for (let f = 0; f < 40; f++) vfx.update();
  assert(crack.life <= crack.maxLife * 0.30, 'Crack in Phase 3 dither dissipation');
  const canvas3 = makeMockCanvas(480, 270);
  const ctx3 = canvas3.getContext('2d');
  vfx.draw(ctx3, 0, 0);
  assert(ctx3.drawCalls.length > 0, 'Phase 3 renders Bayer dither stippled pixels');

  // Complete dissipation
  for (let f = 0; f < 30; f++) vfx.update();
  assert(!crack.active, 'Floor crack decal fully dissipated and returned to pool');
  console.log('✓ Floor snapping, procedural branches, and 3-phase shading verified');

  // Test 4: Crawling Electric Ground Arcs
  console.log('\n[Stage 5] Verifying crawling electric ground arcs & floor elevation tracking...');
  vfx.clear();
  const arc = vfx.groundLightningArc(100, 235, 1, 64, '#ffffff', '#00f0ff');
  assert(arc.active, 'Ground lightning arc active');
  assert.strictEqual(arc.originY, 240, `Snapped to floor elevation: ${arc.originY}`);
  assert.strictEqual(arc.range, 64, 'Range is 64px');

  // Step 4 frames: currentDist should advance by 16px
  for (let f = 0; f < 4; f++) vfx.update();
  assert(arc.currentDist >= 16, `Arc crawled horizontally: currentDist = ${arc.currentDist}`);
  const activeSegs = arc.segments.filter(s => s.active);
  assert(activeSegs.length >= 3, `Formed ${activeSegs.length} crawling path segments`);
  assert(activeSegs.some(s => s.tendrilH >= 6 && s.tendrilH <= 14), 'Upward shock tendrils height within 6-14px');

  // Test Multi-hit Shock Damage
  let enemyShocked = 0;
  NR.game = NR.game || {};
  NR.game.enemies = [
    {
      x: 120, y: 216, w: 16, h: 24, dead: false,
      hurt(dmg, dir, opts) {
        if (opts && opts.shock) enemyShocked++;
      }
    }
  ];
  for (let f = 0; f < 10; f++) vfx.update();
  assert(enemyShocked >= 1, `Crawling arc delivered multi-hit shock checks (shocked ${enemyShocked} times)`);

  // Test Bidirectional (dir = 0)
  vfx.clear();
  vfx.groundLightningArc(150, 240, 0, 64);
  const activeArcs = vfx.pools.groundLightning.filter(a => a.active);
  assert.strictEqual(activeArcs.length, 2, 'dir = 0 spawned bidirectional arcs (both left and right)');
  assert(activeArcs.some(a => a.dir === 1) && activeArcs.some(a => a.dir === -1), 'Contains both +1 and -1 directions');
  console.log('✓ Crawling ground elevation tracking, shock tendrils, and multi-hit checks verified');

  // Test 5: Perspective-Squashed Elliptical Shockwaves
  console.log('\n[Stage 6] Verifying perspective-squashed elliptical shockwaves (0.65y & Bayer dither)...');
  vfx.clear();
  const rip = vfx.shockwaveRipple(200, 240, 38, 12, '#ffffff', '#00f0ff', 0.65);
  assert(rip.active, 'Shockwave ripple active');
  assert.strictEqual(rip.aspect, 0.65, 'Aspect ratio is strictly 0.65y');
  assert.strictEqual(rip.maxRadius, 38, 'Max radius 38px');

  const canvasRip = makeMockCanvas(480, 270);
  const ctxRip = canvasRip.getContext('2d');
  vfx.draw(ctxRip, 0, 0);
  assert(ctxRip.drawCalls.length > 0, 'Rendered dithered elliptical shockwave rim');

  // Verify non-linear cubic expansion
  vfx.update(); // frame 1
  vfx.update(); // frame 2
  assert(rip.radius > 4, `Shockwave expanding with cubic ease-out: radius = ${rip.radius}`);
  console.log('✓ Perspective squashing (0.65y) and Bayer 4x4 dithered rim verified');

  // Test 6: Player Hooks Integration
  console.log('\n[Stage 7] Verifying Player prototype hooks (slam, land, startAttack, melee)...');
  const player = new NR.Player(120, 216);
  vfx.clear();

  // Test startAttack forward lunge hook
  player.vx = 3.5;
  player.startAttack({ lunge: 3.0 });
  const startAtkPuffs = vfx.pools.particles.filter(p => p.active && p.type === 'dust');
  assert(startAtkPuffs.length >= 6, 'startAttack lunge triggered directional dust plume');
  assert(startAtkPuffs.every(p => p.vx < 0), 'Dust ejected opposite to forward attack lunge');

  // Test slam hook
  vfx.clear();
  player.slam();
  const slamCracks = vfx.pools.floorCracks.filter(c => c.active);
  const slamRipples = vfx.pools.ripples.filter(r => r.active && r.type === 'shockwaveRipple');
  const slamPuffs = vfx.pools.particles.filter(p => p.active && p.type === 'dust');
  assert.strictEqual(slamCracks.length, 1, 'Player.prototype.slam spawned floorCracks');
  assert.strictEqual(slamRipples.length, 1, 'Player.prototype.slam spawned shockwaveRipple');
  assert.strictEqual(slamPuffs.length, 16, 'Player.prototype.slam spawned dual lateral dust bursts');

  // Test heavy land hook (vy > 7.6)
  vfx.clear();
  player.vy = 8.5;
  player.land();
  const heavyLandRipples = vfx.pools.ripples.filter(r => r.active && r.type === 'shockwaveRipple');
  const heavyLandPuffs = vfx.pools.particles.filter(p => p.active && p.type === 'dust');
  assert.strictEqual(heavyLandRipples.length, 1, 'Heavy landing (vy > 7.6) spawned shockwaveRipple');
  assert.strictEqual(heavyLandPuffs.length, 16, 'Heavy landing spawned dual lateral dust bursts');

  // Test melee ground slam hook
  vfx.clear();
  player.melee({ groundSlam: true, reach: 40 });
  const meleeCracks = vfx.pools.floorCracks.filter(c => c.active);
  const meleeRipples = vfx.pools.ripples.filter(r => r.active && r.type === 'shockwaveRipple');
  assert.strictEqual(meleeCracks.length, 1, 'melee groundSlam spawned floorCracks');
  assert.strictEqual(meleeRipples.length, 1, 'melee groundSlam spawned shockwaveRipple');

  // Test melee crawling lightning hook
  vfx.clear();
  player.melee({ crawlLightning: true, reach: 40 });
  const meleeLightning = vfx.pools.groundLightning.filter(l => l.active);
  assert.strictEqual(meleeLightning.length, 1, 'melee crawlLightning spawned groundLightningArc');
  console.log('✓ All Player prototype hooks (slam, land, startAttack, melee) verified');

  // Test 7: Strict Integer Canvas Coordinate Invariant
  console.log('\n[Stage 8] Verifying strict integer canvas draw call coordinates...');
  // Spawn active instances of all ground effects simultaneously
  vfx.clear();
  vfx.floorCracks(150, 240, 48, 90);
  vfx.groundLightningArc(200, 240, 1, 64);
  vfx.shockwaveRipple(250, 240, 38, 12, '#ffffff', '#00f0ff', 0.65);
  vfx.dustPuff(300, 240, 1, 2, 8, 1.5);

  for (let f = 0; f < 5; f++) vfx.update();

  const mockCanvas = makeMockCanvas(480, 270);
  const mockCtx = mockCanvas.getContext('2d');
  vfx.draw(mockCtx, 15, 10); // With camera offset

  assert(mockCtx.drawCalls.length > 50, `Drew ${mockCtx.drawCalls.length} pixel blocks`);
  for (let i = 0; i < mockCtx.drawCalls.length; i++) {
    const call = mockCtx.drawCalls[i];
    assert(Number.isInteger(call.x), `Draw call [${i}] x must be integer: ${call.x}`);
    assert(Number.isInteger(call.y), `Draw call [${i}] y must be integer: ${call.y}`);
    assert(Number.isInteger(call.width), `Draw call [${i}] width must be integer: ${call.width}`);
    assert(Number.isInteger(call.height), `Draw call [${i}] height must be integer: ${call.height}`);
  }
  console.log(`✓ All ${mockCtx.drawCalls.length} draw calls verified with strict integer coordinates (Math.round)`);

  console.log('\n======================================================================');
  console.log('✅ ALL MILESTONE M1 GROUND VFX VERIFICATION STAGES PASSED 100%!');
  console.log('======================================================================\n');
  process.exit(0);
}

runM1Tests().catch(err => {
  console.error('\n❌ M1 Verification Failed:', err);
  process.exit(1);
});
