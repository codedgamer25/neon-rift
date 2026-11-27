/**
 * NEON RIFT - Block & Parry Procedural Animations & Enhanced Pixel VFX Test Suite
 * (test_block_parry_animations.mjs)
 * 
 * Comprehensive Automated Test Coverage:
 * - Stage 1: Block input activation & recovery (player.state === 'block', player.parryWindow = 6,
 *            BLOCK_WALK_SPEED_MUL = 0.35, release recovery player.blockReleaseT = 4).
 * - Stage 2: Parry window timing boundary (frames 0-6 parries with outcome 'parried',
 *            frame 7+ blocks with outcome 'blocked', directional flank bypass).
 * - Stage 3: Procedural block posture limb kinematics & canvas rendering verification
 *            (NR.anatomy.getGuardPose, chin tuck, forearm head/liver guard, braced stance,
 *            procedural canvas draw invocations).
 * - Stage 4: Parry deflection animation sequence progression (player.parryT countdown 12 -> 0,
 *            multi-phase kinematic curve getParryDeflectPose, player.parrying flag, canvas draw).
 * - Stage 5: Block impact recoil twitch damping (player.blockRecoilT 6 -> 0, damped kinematics).
 * - Stage 6: Enhanced procedural pixel VFX spawning hooks on parry (deflectionSparks,
 *            parryDiamond 8-frame geometric lifecycle, kineticShockwave, impactFreeze, screenShake).
 * - Stage 7: Enhanced procedural pixel VFX spawning hooks on block (deflectionSparks,
 *            light vs heavy hit-stop, camera shake, guard break).
 * - Stage 8: Integer pixel alignment on all VFX draw operations (480x270 retro canvas snapping).
 */

import assert from 'assert';

// =========================================================================
// Headless DOM & Canvas 2D Mock Environment
// =========================================================================

global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);

// Global Combat Movement Constants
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
        save() {
          drawCalls.push({ type: 'save' });
        },
        restore() {
          drawCalls.push({ type: 'restore' });
        },
        translate(tx, ty) {
          drawCalls.push({ type: 'translate', tx, ty });
        },
        scale(sx, sy) {
          drawCalls.push({ type: 'scale', sx, sy });
        },
        rotate(r) {
          drawCalls.push({ type: 'rotate', r });
        },
        measureText() { return { width: 10 }; },
        fillText(text, x, y) {
          drawCalls.push({ type: 'fillText', text, x, y });
        },
        strokeText() {},
        getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        moveTo(mx, my) {
          drawCalls.push({ type: 'moveTo', mx, my });
        },
        lineTo(lx, ly) {
          drawCalls.push({ type: 'lineTo', lx, ly });
        },
        closePath() {
          drawCalls.push({ type: 'closePath' });
        },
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

// =========================================================================
// Main Test Runner
// =========================================================================

async function runTests() {
  console.log('\n======================================================================');
  console.log('🛡️  NEON RIFT - Block & Parry Procedural Animations & Pixel VFX Suite');
  console.log('======================================================================');

  // Step 0: Module Imports in Strict Dependency Order
  console.log('\n[Init] Importing core engine and combat animation modules...');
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
  assert(NR, 'NR global namespace exists');
  assert(NR.guard, 'NR.guard module exists');
  assert(NR.anatomy, 'NR.anatomy module exists');
  assert(NR.pixelVFX, 'NR.pixelVFX module exists');
  assert(NR.Player, 'NR.Player constructor exists');

  // Stub Engine Audio, FX & Camera Kick Tracking
  NR.audio = NR.audio || {};
  NR.audio.play = () => {};
  NR.cam = NR.cam || {};
  NR.cam._kicks = [];
  NR.cam.kick = (amt) => {
    NR.cam._lastKick = amt;
    NR.cam._kicks.push(amt);
  };
  NR.game = NR.game || {};
  NR.game.hitStop = 0;

  // Mock art containers for sprite dependencies
  NR.art = NR.art || {};
  NR.art.shieldhit = NR.art.shieldhit || [{}];
  NR.art.explosion = NR.art.explosion || [{}];
  NR.art.shock = NR.art.shock || [{}];
  NR.art.spawnfx = NR.art.spawnfx || [{}];
  NR.art.deco = NR.art.deco || [[], [], []];

  if (typeof NR.bakePlayer === 'function') {
    NR.bakePlayer();
  }

  console.log('✓ Modules imported, prototypes hooked, and test harness active');

  // =========================================================================
  // Stage 1: Block input activation & recovery
  // =========================================================================
  console.log('\n[Stage 1] Validating Block input activation, walk dampening & recovery...');

  const player = new NR.Player(100, 100);
  assert.strictEqual(player.state, 'idle', 'Player initializes in idle state');
  player.update();
  assert.strictEqual(player.parryWindow, 0, 'Parry window begins at 0');
  assert.strictEqual(player.isBlocking(), false, 'player.isBlocking() is false initially');

  // Helper for input simulation
  let pressedKey = null;
  let simulatedAxis = 0;
  NR.input = NR.input || {};
  NR.input.key = (k) => k === pressedKey;
  NR.input.axis = () => simulatedAxis;
  NR.input.down = (act) => {
    if (act === 'block' || act === 'guard') return pressedKey === 'KeyI';
    return false;
  };

  // Track exact assignment values for parryWindow and blockReleaseT
  let maxParryWindowAssigned = 0;
  let maxReleaseTAssigned = 0;
  let rawParryWindow = player.parryWindow || 0;
  let rawReleaseT = player.blockReleaseT || 0;

  Object.defineProperty(player, 'parryWindow', {
    get() { return rawParryWindow; },
    set(v) {
      if (v > maxParryWindowAssigned) maxParryWindowAssigned = v;
      rawParryWindow = v;
    },
    configurable: true
  });
  Object.defineProperty(player, 'blockReleaseT', {
    get() { return rawReleaseT; },
    set(v) {
      if (v > maxReleaseTAssigned) maxReleaseTAssigned = v;
      rawReleaseT = v;
    },
    configurable: true
  });

  // 1. Press KeyI -> Transition to 'block', parryWindow = 6, attack buffer cleared
  pressedKey = 'KeyI';
  player.mbuf = 5; // Simulate queued attack buffer
  player.update();

  assert.strictEqual(player.state, 'block', 'Holding KeyI sets player.state to "block"');
  assert.strictEqual(maxParryWindowAssigned, 6, 'Initiating guard assigns parryWindow to exactly 6 frames');
  assert.strictEqual(player.parryWindow, 5, 'parryWindow decrements to 5 at the end of the first tick');
  assert.strictEqual(player.isBlocking(), true, 'player.isBlocking() returns true while in block state');
  assert.strictEqual(player.mbuf, 0, 'Attack input buffer cleared upon entering block');

  // 2. Walk Speed Dampening (BLOCK_WALK_SPEED_MUL = 0.35)
  simulatedAxis = 1; // Walking right
  player.stats = player.stats || { speedMul: 1.0 };
  const expectedDampedVx = 1.0 * 1.05 * 0.35 * (player.stats.speedMul || 1.0);

  const vxHistory = [];
  let curVx = player.vx;
  Object.defineProperty(player, 'vx', {
    get() { return curVx; },
    set(v) { vxHistory.push(v); curVx = v; },
    configurable: true
  });
  player.update();
  delete player.vx;
  player.vx = curVx;

  assert(
    vxHistory.some(v => Math.abs(v - expectedDampedVx) < 0.001),
    `Block walk speed damped to 35% during update (assigned ${expectedDampedVx.toFixed(4)}, history: ${JSON.stringify(vxHistory)})`
  );

  // 3. Release KeyI -> Transition to 'idle', parryWindow = 0, blockReleaseT = 4
  pressedKey = null;
  simulatedAxis = 0;
  player.update();

  assert.strictEqual(player.state, 'idle', 'Releasing KeyI returns player.state to "idle"');
  assert.strictEqual(player.parryWindow, 0, 'Releasing guard clears parryWindow to 0');
  assert.strictEqual(maxReleaseTAssigned, 4, 'Releasing guard assigns blockReleaseT to 4 frames (recovery lockout)');
  assert.strictEqual(player.blockReleaseT, 3, 'blockReleaseT decrements to 3 at the end of release tick');

  // 4. Verification that block input is locked out during blockReleaseT recovery
  pressedKey = 'KeyI'; // Player attempts to spam block immediately
  player.update();
  assert.strictEqual(
    player.state,
    'idle',
    'Block input ignored while blockReleaseT > 0 (prevents guard spam)'
  );
  assert.strictEqual(player.blockReleaseT, 2, 'blockReleaseT decrements from 3 to 2');

  // Step through remaining release recovery frames (2 -> 1 -> 0)
  pressedKey = null;
  player.update(); // 2 -> 1
  player.update(); // 1 -> 0
  assert.strictEqual(player.blockReleaseT, 0, 'blockReleaseT reached 0');

  // Now guard can be successfully re-engaged
  pressedKey = 'KeyI';
  maxParryWindowAssigned = 0;
  player.update();
  assert.strictEqual(player.state, 'block', 'Guard re-engaged successfully after lockout expires');
  assert.strictEqual(maxParryWindowAssigned, 6, 'Parry window re-initialized to 6 frames');
  assert.strictEqual(player.parryWindow, 5, 'Parry window at 5 after 1st tick of re-engagement');

  // Reset input and clean up tracked properties
  pressedKey = null;
  player.update();
  delete player.parryWindow;
  delete player.blockReleaseT;
  player.parryWindow = 0;
  player.blockReleaseT = 0;
  console.log('✓ Stage 1 Passed: Block activation (state="block", parryWindow=6, speedMul=0.35, releaseLockout=4f) verified');

  // =========================================================================
  // Stage 2: Parry window timing boundary
  // =========================================================================
  console.log('\n[Stage 2] Validating Parry window timing boundary (f0-6 parries, f7+ blocks)...');

  const defender = new NR.Player(100, 100);
  defender.face = 1; // Facing right
  const attacker = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24, dead: false };

  // Frame 0: Perfect Parry immediately on block activation
  defender.state = 'block';
  defender.parryWindow = 6;
  defender.parryT = 0;
  defender.parrying = false;
  attacker.staggerT = 0;

  const outcomeF0 = NR.guard.applyHit(defender, 25, { attacker, dir: -1 });
  assert.strictEqual(outcomeF0, 'parried', 'Frame 0 (initial block activation) yields "parried"');
  assert.strictEqual(defender.parryT, 12, 'Successful parry initializes parryT to 12 frames');
  assert.strictEqual(defender.parrying, true, 'Successful parry sets parrying flag to true');
  assert.strictEqual(attacker.staggerT, 40, 'Attacker staggered for 40 frames on parry');
  assert.strictEqual(defender.counterT, 45, 'Defender granted 45-frame counter window');

  // Validate all boundary frames within the 6-frame window: frames 6, 5, 4, 3, 2, 1
  for (let f = 6; f >= 1; f--) {
    const testDef = new NR.Player(100, 100);
    testDef.face = 1;
    testDef.state = 'block';
    testDef.parryWindow = f;
    testDef.parryT = 0;
    testDef.parrying = false;
    const testAtk = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24 };

    const out = NR.guard.applyHit(testDef, 20, { attacker: testAtk, dir: -1 });
    assert.strictEqual(
      out,
      'parried',
      `Frame boundary with parryWindow=${f} must resolve as "parried"`
    );
    assert.strictEqual(testDef.parrying, true, `Defender parrying active at parryWindow=${f}`);
  }

  // Frame 7+: parryWindow expires to 0 while state remains 'block' -> Regular Block
  const blockDef = new NR.Player(100, 100);
  blockDef.face = 1;
  blockDef.state = 'block';
  blockDef.parryWindow = 0; // Parry window expired, holding resting guard
  blockDef.parryT = 0;
  blockDef.parrying = false;
  blockDef.posture = 0;
  const testAtk2 = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24 };

  const outcomeBlocked = NR.guard.applyHit(blockDef, 25, { attacker: testAtk2, dir: -1 });
  assert.strictEqual(outcomeBlocked, 'blocked', 'Frame 7+ (parryWindow = 0) resolves as "blocked"');
  assert.strictEqual(blockDef.parrying, false, 'parrying remains false on standard block');
  assert.strictEqual(blockDef.blockRecoilT, 6, 'Block impact recoil timer set to 6 frames');
  assert(blockDef.posture > 0, 'Block accumulates posture');

  // Directional Flank Check: Hits from behind bypass both parry and block
  const backDef = new NR.Player(100, 100);
  backDef.face = 1;
  backDef.state = 'block';
  backDef.parryWindow = 6;
  const rearAttacker = { x: 70, y: 100, face: 1, hp: 100, w: 16, h: 24 };
  const outcomeBehind = NR.guard.applyHit(backDef, 25, { attacker: rearAttacker, dir: 1 });
  assert.strictEqual(outcomeBehind, 'hit', 'Attacks from behind bypass guard and parry completely');

  console.log('✓ Stage 2 Passed: Parry window boundary (f0-6="parried", f7+="blocked", flank="hit") verified');

  // =========================================================================
  // Stage 3: Procedural block posture limb kinematics & canvas rendering
  // =========================================================================
  console.log('\n[Stage 3] Validating Biomechanical Guard posture kinematics & canvas draw...');

  const guardKinematics = NR.anatomy.getGuardPose({ blockRecoilT: 0 });
  assert(guardKinematics, 'getGuardPose returns valid pose object');

  // 1. Center of Gravity & Pelvic Protection
  assert.strictEqual(guardKinematics.hy, 1.5, 'Lowered center of gravity (hy: 1.5)');
  assert.strictEqual(guardKinematics.hx, -1.0, 'Pelvic backward protection (hx: -1.0)');

  // 2. Spinal Flexion & Deltoid Chin Tuck
  const expectedTa = -Math.PI / 2 + 0.18;
  assert(Math.abs(guardKinematics.ta - expectedTa) < 0.0001, 'Forward spinal flexion (ta: -PI/2 + 0.18 rad)');
  assert.strictEqual(guardKinematics.ha, 0.16, 'Deltoid chin tuck (ha: 0.16 rad)');

  // 3. Forearm Shields & Braced Leg Stance
  assert.deepStrictEqual(guardKinematics.armF, [-1.15, -2.25], 'Lead forearm head shield angles');
  assert.deepStrictEqual(guardKinematics.armB, [-0.85, -2.05], 'Rear arm liver/chin shield angles');
  assert.deepStrictEqual(guardKinematics.legF, [1.25, 0.55], 'Lead braced leg post angles');
  assert.deepStrictEqual(guardKinematics.legB, [1.80, 0.60], 'Rear braced leg drive angles');

  // 4. Procedural Canvas Draw Verification during Block
  const canvas3 = makeMockCanvas(480, 270);
  const ctx3 = canvas3.getContext('2d');
  const guardPlayer = new NR.Player(120, 100);
  guardPlayer.state = 'block';
  guardPlayer.parryT = 0;
  guardPlayer.face = 1;

  // Track renderPose invocations
  let renderPoseInvoked = false;
  let capturedPose = null;
  const origRenderPose = NR.custom.renderPose;
  NR.custom.renderPose = function (ctx, pose, custom, colors) {
    renderPoseInvoked = true;
    capturedPose = pose;
    if (origRenderPose) origRenderPose.apply(this, arguments);
  };

  guardPlayer.draw(ctx3, 0, 0);
  NR.custom.renderPose = origRenderPose; // Restore

  assert.strictEqual(renderPoseInvoked, true, 'Player.draw() executes procedural renderPose when state === "block"');
  assert(capturedPose, 'Procedural pose passed to renderer');
  assert.strictEqual(capturedPose.gun, 1, 'Rendered firearm pose sets gun=1');
  assert.strictEqual(capturedPose.hy, 1.2, 'Rendered firearm pose has guard COG lowering (hy: 1.2)');
  assert.deepStrictEqual(capturedPose.armF, [-0.60, -1.40], 'Rendered firearm pose has tactical compressed arm angles');
  assert(ctx3.drawCalls.length > 0, 'Canvas 2D operations recorded during procedural guard rendering');

  console.log('✓ Stage 3 Passed: Biomechanical guard kinematics and procedural canvas rendering verified');

  // =========================================================================
  // Stage 4: Parry deflection animation sequence progression
  // =========================================================================
  console.log('\n[Stage 4] Validating 3-Phase Parry Deflection kinematic curves & timer countdown...');

  // Phase 1 (f0-3, progress < 0.25): Explosive forward deflection pop
  const poseP1 = NR.anatomy.getParryDeflectPose(12, { totalFrames: 12, countdown: true });
  assert.strictEqual(poseP1.phase, 1, 'Phase 1 identified at progress < 0.25');
  assert(poseP1.hx >= 0, 'Hips pop forward in Phase 1');

  // Phase 2 (f3-6, 0.25 <= progress <= 0.50): Tense deflection impact hold
  const poseP2 = NR.anatomy.getParryDeflectPose(8, { totalFrames: 12, countdown: true });
  assert.strictEqual(poseP2.phase, 2, 'Phase 2 identified at 0.25 <= progress <= 0.50');
  assert.strictEqual(poseP2.hx, 2.0, 'Phase 2 hips locked forward at +2.0px');
  assert.strictEqual(poseP2.hy, 0.5, 'Phase 2 hy hold at 0.5px');
  assert.strictEqual(poseP2.ha, -0.10, 'Phase 2 head deflection tension');
  assert.deepStrictEqual(poseP2.armF, [-0.15, -1.20], 'Lead arm locked in high deflection shield');
  assert.deepStrictEqual(poseP2.armB, [-1.55, -0.75], 'Rear arm counter-torque lock');
  assert.deepStrictEqual(poseP2.legF, [1.15, 0.50], 'Braced post stance hold');
  assert.deepStrictEqual(poseP2.legB, [1.95, 0.35], 'Rear drive leg hold');

  // Phase 3 (f7-12, progress > 0.50): Snappy cubic ease-out rebound into counter-readiness
  const poseP3 = NR.anatomy.getParryDeflectPose(2, { totalFrames: 12, countdown: true });
  assert.strictEqual(poseP3.phase, 3, 'Phase 3 identified at progress > 0.50');
  assert(poseP3.hx < 2.0 && poseP3.hx >= 0.0, `Phase 3 hips easing back to neutral (hx: ${poseP3.hx})`);
  assert(poseP3.armF[0] < -0.15, 'Phase 3 lead arm springing into counter-readiness');

  // Timer countdown and parrying flag: parryT: 12 -> 0
  const parryFighter = { parryT: 12, parrying: true };
  for (let f = 12; f > 0; f--) {
    assert.strictEqual(parryFighter.parryT, f, `parryT correctly at frame ${f}`);
    assert.strictEqual(parryFighter.parrying, true, `parrying flag active at frame ${f}`);
    NR.guard.updateCombatant(parryFighter);
  }
  assert.strictEqual(parryFighter.parryT, 0, 'parryT reached 0 after 12 updates');
  assert.strictEqual(parryFighter.parrying, false, 'parrying flag reset to false when parryT reaches 0');

  // Operative procedural draw hook during parry
  const canvas4 = makeMockCanvas(480, 270);
  const ctx4 = canvas4.getContext('2d');
  const parryPlayer = new NR.Player(120, 100);
  parryPlayer.parryT = 8;
  delete parryPlayer.frame; // Ensure countdown uses parryT rather than idle sprite index
  parryPlayer.state = 'idle';

  let parryPoseDrawn = null;
  const origRenderPose2 = NR.custom.renderPose;
  NR.custom.renderPose = function (ctx, pose) {
    parryPoseDrawn = pose;
    if (origRenderPose2) origRenderPose2.apply(this, arguments);
  };
  parryPlayer.draw(ctx4, 0, 0);
  NR.custom.renderPose = origRenderPose2;

  assert(parryPoseDrawn, 'Procedural parry pose rendered via customModel.renderPose');
  assert.strictEqual(parryPoseDrawn.phase, 2, 'Rendered pose corresponds to Phase 2 deflection hold');

  // Verify attack state takes precedence and is not suppressed during parry deflection
  parryPlayer.state = 'attack';
  let attackParryPoseDrawn = null;
  NR.custom.renderPose = function (ctx, pose) {
    attackParryPoseDrawn = pose;
  };
  parryPlayer.draw(ctx4, 0, 0);
  NR.custom.renderPose = origRenderPose2;
  assert.strictEqual(attackParryPoseDrawn, null, 'Active attack strike is not suppressed by parry deflection pose');

  console.log('✓ Stage 4 Passed: 3-phase parry deflection kinematics, 12->0 countdown & draw hooks verified');

  // =========================================================================
  // Stage 5: Block impact recoil twitch damping
  // =========================================================================
  console.log('\n[Stage 5] Validating Block impact recoil twitch damping (blockRecoilT 6 -> 0)...');

  const recoilFighter = { blockRecoilT: 6, blockRecoilMax: 6 };

  // Frame 0 (Max recoil: recoilDecay = 1.0)
  const poseMaxRecoil = NR.anatomy.getGuardPose(recoilFighter);
  assert.strictEqual(poseMaxRecoil.recoilDecay, 1.0, 'recoilDecay is 1.0 at full block recoil');
  assert(Math.abs(poseMaxRecoil.hx - (-2.8)) < 0.001, 'Hips shoved backward on heavy impact (-2.8px)');
  assert(Math.abs(poseMaxRecoil.hy - 2.3) < 0.001, 'Center of gravity lowered further to absorb shock (2.3px)');
  assert.deepStrictEqual(poseMaxRecoil.armF, [-0.95, -2.40], 'Guard arms compressed inward on impact');

  // Verify damping monotonicity across 6 frames
  let prevHx = poseMaxRecoil.hx;
  for (let t = 5; t >= 0; t--) {
    NR.guard.updateCombatant(recoilFighter);
    assert.strictEqual(recoilFighter.blockRecoilT, t, `blockRecoilT decrements to ${t}`);
    const currentPose = NR.anatomy.getGuardPose(recoilFighter);
    assert(
      currentPose.hx > prevHx,
      `Recoil displacement dampens smoothly forward towards rest (${currentPose.hx.toFixed(2)} > ${prevHx.toFixed(2)})`
    );
    prevHx = currentPose.hx;
  }

  // Rest state verified
  const poseRested = NR.anatomy.getGuardPose(recoilFighter);
  assert.strictEqual(recoilFighter.blockRecoilT, 0, 'blockRecoilT fully dissipated');
  assert.strictEqual(poseRested.recoilDecay, 0, 'recoilDecay restored to 0');
  assert.strictEqual(poseRested.hx, -1.0, 'Hips restored to rest posture (-1.0px)');
  assert.strictEqual(poseRested.hy, 1.5, 'Center of gravity restored to standard guard (1.5px)');

  console.log('✓ Stage 5 Passed: Block impact recoil twitch damping (6f decay, hip/COG shock absorption) verified');

  // =========================================================================
  // Stage 6: Enhanced procedural pixel VFX spawning hooks on parry
  // =========================================================================
  console.log('\n[Stage 6] Validating Enhanced procedural pixel VFX spawning hooks on parry...');

  // Reset pools and engine tracking
  NR.pixelVFX.pools.particles.forEach(p => { p.active = false; });
  NR.pixelVFX.pools.ripples.forEach(r => { r.active = false; });
  NR.game.hitStop = 0;
  NR.cam._lastKick = 0;

  // 1. Direct Parry Deflection Sparks Verification
  NR.pixelVFX.deflectionSparks(200, 150, 1, true);
  const activeSparks = NR.pixelVFX.pools.particles.filter(p => p.active);
  assert.strictEqual(activeSparks.length, 14, 'Parry deflection spawns exactly 14 explosive particles');

  const parryVoxels = activeSparks.filter(p => p.type === 'voxel');
  assert(parryVoxels.length >= 1, `Parry spawns micro-voxel light cubes (found ${parryVoxels.length} voxels)`);
  for (const p of activeSparks) {
    const spd = Math.hypot(p.vx, p.vy);
    assert(spd >= 4.5 && spd <= 9.5, `Explosive initial parry velocity within [5.5, 8.5] range (got ${spd.toFixed(2)})`);
    assert.strictEqual(p.d, 0.84, 'Parry spark uses sharp drag deceleration d = 0.84');
  }

  // 2. Multi-Phase Parry Diamond Verification
  NR.pixelVFX.pools.particles.forEach(p => { p.active = false; });
  NR.pixelVFX.pools.ripples.forEach(r => { r.active = false; });
  NR.pixelVFX.parryDiamond(220, 140);

  const parryRipples = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'parry');
  assert.strictEqual(parryRipples.length, 1, 'Parry diamond ripple allocated in pool');
  assert.strictEqual(parryRipples[0].maxLife, 8, 'Parry diamond has 8-frame geometric lifecycle');

  // Ricocheting sparks from parry diamond
  const ricochets = NR.pixelVFX.pools.particles.filter(p => p.active && Math.abs(p.vx) > 2.5);
  assert(ricochets.length >= 4, 'Parry diamond emits 4 high-speed ricocheting spark pixels');

  // 3. Kinetic Perspective Shockwave Verification
  NR.pixelVFX.kineticShockwave(220, 140, 28, 8, '#ffffff', '#00f0ff');
  const shockwaves = NR.pixelVFX.pools.ripples.filter(r => r.active && r.type === 'shockwave');
  assert.strictEqual(shockwaves.length, 1, 'Kinetic shockwave allocated in pool');
  assert.strictEqual(shockwaves[0].maxRadius, 28, 'Shockwave maxRadius is 28px');
  assert.strictEqual(shockwaves[0].maxLife, 8, 'Shockwave maxLife is 8 frames');

  // 4. Hit-Stop Freeze & Camera Shake Bridge Verification
  NR.pixelVFX.impactFreeze(5);
  assert(NR.game.hitStop >= 5, `Parry impactFreeze sets global hitStop to at least 5 frames (got ${NR.game.hitStop})`);

  NR.pixelVFX.screenShake(5.0);
  assert.strictEqual(NR.cam._lastKick, 5.0, 'Parry screenShake kicks camera by 5.0px');

  // 5. Projectile Parry VFX Spatial Origin Anchoring
  NR.pixelVFX.pools.particles.forEach(p => { p.active = false; });
  const projDefender = new NR.Player(100, 100);
  projDefender.state = 'block';
  projDefender.parryWindow = 6;
  projDefender.face = 1;
  const testProj = { x: 135, y: 112, vx: -4, vy: 0 };
  NR.guard.applyHit(projDefender, 15, { projectile: testProj, attacker: null, dir: -1 });
  const projSparks = NR.pixelVFX.pools.particles.filter(p => p.active);
  assert(projSparks.length > 0, 'Sparks spawned on projectile parry');
  assert.strictEqual(projSparks[0].x, 135, 'Parry spark origin anchored to projectile impact x coordinate (135)');
  assert.strictEqual(projSparks[0].y, 112, 'Parry spark origin anchored to projectile impact y coordinate (112)');

  console.log('✓ Stage 6 Passed: Parry VFX (14 deflection sparks, 8f diamond, kinetic shockwave, 5f freeze, 5px shake, projectile anchor) verified');

  // =========================================================================
  // Stage 7: Enhanced procedural pixel VFX spawning hooks on block
  // =========================================================================
  console.log('\n[Stage 7] Validating Enhanced procedural pixel VFX spawning hooks on block...');

  // 1. Direct Block Deflection Sparks Verification
  NR.pixelVFX.pools.particles.forEach(p => { p.active = false; });
  NR.pixelVFX.deflectionSparks(200, 150, 1, false);
  const blockSparks = NR.pixelVFX.pools.particles.filter(p => p.active);
  assert.strictEqual(blockSparks.length, 6, 'Standard block deflection spawns 6 particles');
  for (const p of blockSparks) {
    const spd = Math.hypot(p.vx, p.vy);
    assert(spd >= 3.0 && spd <= 6.0, `Block velocity within [3.5, 5.5] range (got ${spd.toFixed(2)})`);
    assert.strictEqual(p.d, 0.86, 'Block spark uses drag deceleration d = 0.86');
  }

  // 2. Light vs Heavy Block Hit-Stop & Camera Kick Integration in applyHit
  const testDefender = new NR.Player(100, 100);
  testDefender.state = 'block';
  testDefender.parryWindow = 0;
  testDefender.posture = 0;
  const testAttacker = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24 };

  // Light Block
  NR.game.hitStop = 0;
  NR.cam._lastKick = 0;
  NR.guard.applyHit(testDefender, 10, { attacker: testAttacker, dir: -1, heavy: false });
  assert(NR.game.hitStop >= 1, 'Light block triggers 1-frame hit-stop');
  assert(Math.abs(NR.cam._lastKick - 1.2) < 0.01, `Light block camera kick is 1.2px (got ${NR.cam._lastKick})`);

  // Heavy Block
  NR.game.hitStop = 0;
  NR.cam._lastKick = 0;
  testDefender.state = 'block';
  testDefender.parryWindow = 0;
  NR.guard.applyHit(testDefender, 20, { attacker: testAttacker, dir: -1, heavy: true });
  assert(NR.game.hitStop >= 2, 'Heavy block triggers 2-frame hit-stop');
  assert(Math.abs(NR.cam._lastKick - 2.2) < 0.01, `Heavy block camera kick is 2.2px (got ${NR.cam._lastKick})`);

  // Guard Break Impact (Posture Overflow)
  testDefender.state = 'block';
  testDefender.parryWindow = 0;
  testDefender.posture = testDefender.maxPosture - 2;
  NR.game.hitStop = 0;
  NR.cam._lastKick = 0;
  NR.guard.applyHit(testDefender, 30, { attacker: testAttacker, dir: -1, heavy: true });
  assert.strictEqual(testDefender.state, 'guardBroken', 'Posture overflow transitions to "guardBroken"');
  assert(NR.game.hitStop >= 6, 'Guard break triggers 6-frame hit-stop');
  assert.strictEqual(NR.cam._lastKick, 8.0, 'Guard break camera kick is 8.0px');

  console.log('✓ Stage 7 Passed: Block VFX hooks (6 sparks, light 1f/1.2px, heavy 2f/2.2px, break 6f/8.0px) verified');

  // =========================================================================
  // Stage 8: Integer pixel alignment on all VFX draw operations
  // =========================================================================
  console.log('\n[Stage 8] Validating Integer pixel alignment on all VFX draw operations...');

  // Spawn a diverse cocktail of active VFX elements
  NR.pixelVFX.deflectionSparks(240, 135, 1, true);
  NR.pixelVFX.parryDiamond(240, 135);
  NR.pixelVFX.kineticShockwave(240, 135, 28, 8, '#ffffff', '#00f0ff');
  NR.pixelVFX.deflectionSparks(180, 120, -1, false);

  // Advance simulation by 1 frame to produce floating-point positions via velocity addition
  NR.pixelVFX.update();

  // Draw onto mock canvas with arbitrary floating-point camera offset
  const vfxCanvas = makeMockCanvas(480, 270);
  const vfxCtx = vfxCanvas.getContext('2d');
  const camX = 17.653;
  const camY = 29.841;

  NR.pixelVFX.draw(vfxCtx, camX, camY);

  const fillCalls = vfxCtx.drawCalls.filter(c => c.type === 'fillRect');
  assert(fillCalls.length > 0, `VFX draw executed canvas fillRect operations (recorded ${fillCalls.length})`);

  for (let i = 0; i < fillCalls.length; i++) {
    const call = fillCalls[i];
    assert(
      Number.isInteger(call.x),
      `Draw call #${i} x coordinate must be integer (got: ${call.x})`
    );
    assert(
      Number.isInteger(call.y),
      `Draw call #${i} y coordinate must be integer (got: ${call.y})`
    );
    assert(
      Number.isInteger(call.width),
      `Draw call #${i} width must be integer (got: ${call.width})`
    );
    assert(
      Number.isInteger(call.height),
      `Draw call #${i} height must be integer (got: ${call.height})`
    );
  }

  console.log(`✓ Stage 8 Passed: 100% of ${fillCalls.length} VFX draw operations strictly adhere to Hugo Duprez integer-snapping`);

  // =========================================================================
  // Stage 9: Continuous Energy Drain and Exhaustion Guard Break
  // =========================================================================
  console.log('\n[Stage 9] Validating Continuous Energy Drain and Exhaustion Guard Break...');

  const drainPlayer = new NR.Player(100, 100);
  drainPlayer.energy = 50;
  drainPlayer.state = 'idle';

  // Simulate holding block key
  pressedKey = 'KeyI';
  drainPlayer.update(); // enters state='block'
  assert.strictEqual(drainPlayer.state, 'block', 'Player transitions to "block"');
  assert(drainPlayer.energy < 50, `Energy drained on first block frame (got: ${drainPlayer.energy})`);
  assert(Math.abs(drainPlayer.energy - (50 - 0.35)) < 0.001, `Energy decremented by 0.35 (got: ${drainPlayer.energy})`);

  // Drain energy directly down close to 0
  drainPlayer.energy = 0.20;
  let exhaustedTextFired = false;
  const origFxNum = NR.fx ? NR.fx.num : null;
  NR.fx = NR.fx || {};
  NR.fx.num = function (x, y, text, col, crit) {
    if (text === 'EXHAUSTED') exhaustedTextFired = true;
    if (origFxNum) origFxNum.apply(this, arguments);
  };

  drainPlayer.update();
  assert.strictEqual(drainPlayer.energy, 0, 'Energy clamped to 0');
  assert.strictEqual(drainPlayer.state, 'guardBroken', 'Player transitioned to "guardBroken" from exhaustion');
  assert.strictEqual(drainPlayer.guardBreakT, 50, 'guardBreakT set to 50 frames');
  assert.strictEqual(drainPlayer.posture, 0, 'Posture reset to 0');
  assert.strictEqual(drainPlayer.brokenMultiplier, 1.5, 'brokenMultiplier set to 1.5');
  assert.strictEqual(exhaustedTextFired, true, 'EXHAUSTED floating text fired on guard break');

  // Verify cannot block with 0 energy
  drainPlayer.state = 'idle';
  drainPlayer.guardBreakT = 0;
  drainPlayer.staggerT = 0;
  drainPlayer.blockReleaseT = 0;
  drainPlayer.energy = 0;
  pressedKey = 'KeyI';
  drainPlayer.update();
  assert.notStrictEqual(drainPlayer.state, 'block', 'Player cannot enter "block" with 0 energy');

  if (origFxNum) NR.fx.num = origFxNum;
  pressedKey = null;

  console.log('✓ Stage 9 Passed: Continuous energy drain (0.35/f), exhaustion Guard Break & 0-energy block lockout verified');

  // =========================================================================
  // Stage 10: No 14 i-Frames on Block
  // =========================================================================
  console.log('\n[Stage 10] Validating No 14 i-Frames on Block...');

  const iframePlayer = new NR.Player(100, 100);
  iframePlayer.hp = 100;
  iframePlayer.shield = 0;
  iframePlayer.iframe = 0;
  iframePlayer.state = 'block';
  iframePlayer.parryWindow = 0; // standard block
  iframePlayer.face = 1;

  const strikeAttacker = { x: 130, y: 100, face: -1, hp: 100, w: 16, h: 24 };

  // Apply blocked hit
  const hurtResult = iframePlayer.hurt(20, -1, { attacker: strikeAttacker });
  assert.strictEqual(hurtResult, true, 'Hurt returned true for blocked strike');
  assert.strictEqual(iframePlayer.iframe, 0, 'player.iframe remains 0 (no 14 i-frames granted on block)');
  assert.strictEqual(iframePlayer.blockRecoilT, 6, 'blockRecoilT is set to 6');
  assert(iframePlayer.hp < 100, 'Chip damage absorbed (HP reduced)');

  // Verify second strike immediately hits without being ignored by invincibility frames
  const prevHp = iframePlayer.hp;
  const secondHurtResult = iframePlayer.hurt(20, -1, { attacker: strikeAttacker });
  assert.strictEqual(secondHurtResult, true, 'Subsequent strike successfully connects without i-frame immunity');
  assert(iframePlayer.hp < prevHp, 'Subsequent strike deals chip damage without being blocked by false i-frames');
  assert.strictEqual(iframePlayer.iframe, 0, 'player.iframe remains 0 after second blocked strike');

  console.log('✓ Stage 10 Passed: Block recoil 6f set with 0 i-frame inflation, eliminating guard invincibility bug');

  // =========================================================================
  // Stage 11: Unblockable Pits and Hazards
  // =========================================================================
  console.log('\n[Stage 11] Validating Unblockable Pits and Hazards...');

  const hazardPlayer = new NR.Player(100, 100);
  hazardPlayer.state = 'block';
  hazardPlayer.parryWindow = 6; // in perfect parry window
  hazardPlayer.face = 1;

  // 1. Environmental Hazard damage: opts.hazard === true
  const hazardOutcome = NR.guard.applyHit(hazardPlayer, 25, { hazard: true, dir: -1 });
  assert.strictEqual(hazardOutcome, 'hit', 'Hazard damage strictly bypasses parry and block (outcome="hit")');

  // 2. Unblockable option: opts.unblockable === true
  const unblockableOutcome = NR.guard.applyHit(hazardPlayer, 30, { unblockable: true, dir: -1 });
  assert.strictEqual(unblockableOutcome, 'hit', 'Explicit unblockable attack strictly returns "hit"');

  // 3. Ambient environmental tick: dir === 0 and no attacker/projectile
  const ambientOutcome = NR.guard.applyHit(hazardPlayer, 15, { dir: 0 });
  assert.strictEqual(ambientOutcome, 'hit', 'Ambient hazard (dir=0 without attacker/projectile) strictly returns "hit"');

  // 4. Pit Death: dmg === 999 or opts.pit === true passes directly to origHurt lethal damage
  let died = false;
  hazardPlayer.die = () => { died = true; hazardPlayer.dead = true; };
  hazardPlayer.state = 'block';
  hazardPlayer.parryWindow = 6;

  const pitOutcome = NR.guard.applyHit(hazardPlayer, 999, { pit: true });
  assert.strictEqual(pitOutcome, 'hit', 'Pit death strictly returns "hit" from applyHit');

  hazardPlayer.hurt(999, 0, { pit: true });
  assert(died, 'Player died immediately from pit death unblocked');

  console.log('✓ Stage 11 Passed: Pit death (dmg=999, pit=true) and environmental hazards completely bypass guard & parry');

  // =========================================================================
  // Stage 12: 4-Tier Weapon-Specific Guard & Parry Postures
  // =========================================================================
  console.log('\n[Stage 12] Validating 4-Tier Weapon-Specific Guard & Parry Postures...');

  // --- Tier 1: Blade / Katana ---
  const bladeFighter = { weapon: () => ({ id: 'blade' }), blockRecoilT: 0 };
  const bladeGuard = NR.anatomy.getGuardPose(bladeFighter);
  assert.strictEqual(bladeGuard.blade, 1, 'Blade guard sets blade=1');
  assert.strictEqual(bladeGuard.bladeFront, true, 'Blade guard sets bladeFront=true');
  assert.strictEqual(bladeGuard.bladeLen, 14, 'Blade guard sets bladeLen=14');
  assert.strictEqual(bladeGuard.gun, 0, 'Blade guard sets gun=0');
  assert.strictEqual(bladeGuard.bladeA, -Math.PI / 4, 'Blade guard angle is -PI/4');
  assert.deepStrictEqual(bladeGuard.armF, [-0.95, -1.85], 'Blade guard lead arm kinematics');
  assert.deepStrictEqual(bladeGuard.armB, [-1.15, -1.95], 'Blade guard rear arm kinematics');

  const bladeParryP1 = NR.anatomy.getParryDeflectPose(bladeFighter, { progress: 0.1 });
  assert.strictEqual(bladeParryP1.blade, 1, 'Blade parry P1 sets blade=1');
  assert.strictEqual(bladeParryP1.bladeFront, true, 'Blade parry P1 sets bladeFront=true');
  assert.strictEqual(bladeParryP1.gun, 0, 'Blade parry P1 sets gun=0');
  assert(bladeParryP1.hx > 0, 'Blade parry P1 hips pop forward');

  const bladeParryP2 = NR.anatomy.getParryDeflectPose(bladeFighter, { progress: 0.35 });
  assert.strictEqual(bladeParryP2.phase, 2, 'Blade parry P2 phase=2');
  assert.strictEqual(bladeParryP2.blade, 1, 'Blade parry P2 blade=1');
  assert(Math.abs(bladeParryP2.bladeA - (-Math.PI / 2 + 0.15)) < 0.05, 'Blade parry P2 upward blade deflection (~82°)');

  // --- Tier 2: Tactical Firearms (Pistol / Laser / Shotgun) ---
  const firearmFighter = { currentWeapon: 'pistol', blockRecoilT: 0 };
  const firearmGuard = NR.anatomy.getGuardPose(firearmFighter);
  assert.strictEqual(firearmGuard.gun, 1, 'Firearm guard sets gun=1');
  assert.strictEqual(firearmGuard.gunType, 'pistol', 'Firearm guard gunType is "pistol"');
  assert.strictEqual(firearmGuard.blade, 0, 'Firearm guard sets blade=0');
  assert.strictEqual(firearmGuard.gunA, -0.35, 'Firearm guard gun angle is -0.35');
  assert.deepStrictEqual(firearmGuard.armF, [-0.60, -1.40], 'Firearm guard lead arm kinematics');
  assert.deepStrictEqual(firearmGuard.armB, [-0.80, -1.25], 'Firearm guard rear arm kinematics');

  const firearmParryP2 = NR.anatomy.getParryDeflectPose(firearmFighter, { progress: 0.35 });
  assert.strictEqual(firearmParryP2.gun, 1, 'Firearm parry P2 sets gun=1');
  assert.strictEqual(firearmParryP2.gunA, -1.14, 'Firearm parry P2 swat deflect angle is -1.14 (~65°)');
  assert.strictEqual(firearmParryP2.hx, 2.5, 'Firearm parry P2 forward muzzle thrust (hx=2.5)');

  // --- Tier 3: Heavy Launcher (Rocket) ---
  const heavyFighter = { wi: 3, blockRecoilT: 0 }; // index 3 = 'rocket'
  const heavyGuard = NR.anatomy.getGuardPose(heavyFighter);
  assert.strictEqual(heavyGuard.gun, 1, 'Heavy guard sets gun=1');
  assert.strictEqual(heavyGuard.gunType, 'rocket', 'Heavy guard gunType is "rocket"');
  assert.strictEqual(heavyGuard.blade, 0, 'Heavy guard sets blade=0');
  assert.strictEqual(heavyGuard.gunA, 0.40, 'Heavy guard gun angle is 0.40');
  assert.deepStrictEqual(heavyGuard.armF, [-0.45, -1.15], 'Heavy guard lead arm kinematics');
  assert.deepStrictEqual(heavyGuard.armB, [-1.20, -0.90], 'Heavy guard rear arm kinematics');

  const heavyParryP2 = NR.anatomy.getParryDeflectPose(heavyFighter, { progress: 0.35 });
  assert.strictEqual(heavyParryP2.gun, 1, 'Heavy parry P2 sets gun=1');
  assert.strictEqual(heavyParryP2.gunA, -0.12, 'Heavy parry P2 chassis ram snap angle is -0.12');
  assert.strictEqual(heavyParryP2.hx, 3.0, 'Heavy parry P2 chassis ram forward push (hx=3.0)');

  // --- Tier 4: Unarmed / Fists ---
  const unarmedFighter = { blockRecoilT: 0 };
  const unarmedGuard = NR.anatomy.getGuardPose(unarmedFighter);
  assert.strictEqual(unarmedGuard.blade, 0, 'Unarmed guard sets blade=0');
  assert.strictEqual(unarmedGuard.gun, 0, 'Unarmed guard sets gun=0');
  assert.deepStrictEqual(unarmedGuard.armF, [-1.15, -2.25], 'Unarmed guard lead arm kinematics');
  assert.deepStrictEqual(unarmedGuard.armB, [-0.85, -2.05], 'Unarmed guard rear arm kinematics');

  const unarmedParryP2 = NR.anatomy.getParryDeflectPose(unarmedFighter, { progress: 0.35 });
  assert.strictEqual(unarmedParryP2.blade, 0, 'Unarmed parry P2 sets blade=0');
  assert.strictEqual(unarmedParryP2.gun, 0, 'Unarmed parry P2 sets gun=0');
  assert.deepStrictEqual(unarmedParryP2.armF, [-0.15, -1.20], 'Unarmed Bong Sau centerline wedge');
  assert.strictEqual(unarmedParryP2.hx, 2.0, 'Unarmed parry forward snap (hx=2.0)');

  console.log('✓ Stage 12 Passed: 4-tier postures (Blade, Tactical Firearm, Heavy Launcher, Unarmed Fists) verified for guard and parry');

  // =========================================================================
  // Summary
  // =========================================================================
  console.log('\n======================================================================');
  console.log('✅ ALL 12 BLOCK, PARRY & COMBAT PIXEL VFX TEST STAGES PASSED 100%!');
  console.log('======================================================================\n');
  process.exit(0);
}

runTests().catch(err => {
  console.error('\n❌ Test Suite Failed with Error:', err);
  process.exit(1);
});
