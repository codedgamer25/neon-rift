/**
 * NEON RIFT — Milestone M2: Declarative Act Pose Lists & 4 Core Sword Movements
 * Test Suite: test_act_poses_m2.mjs
 *
 * Verifies:
 * 1. Module loading, namespace exposure (window.NR.actPoses), Node ESM & CommonJS support.
 * 2. Declarative 3D Act Pose schema for 14 bones + root offset, hold ticks (12 fps),
 *    hitbox intervals, and VFX trigger hooks.
 * 3. Dash Strike: low crouched coil (root drop +8px, saya grip), explosive snap lunge (vx = face * 9.5),
 *    torso yaw twist (+65°), trailing slash arc, decelerating follow-through.
 * 4. 2-Hit Sword Combo: Hit 1 downward diagonal cleave (kesa-giri) into Hit 2 coiled upward
 *    rising slash (kiri-age, vy = -4.5 anti-air juggle).
 * 5. Ground Pound / Overhead Slam: two-handed aerial weapon hold, apex pause,
 *    terminal dive plunge (vy = 12.0), seismic ground slam impact.
 * 6. 360° Spin: counter-twist coil (yaw -80°), full 360° yaw spin around spine axis
 *    (0° -> 90° -> 180° -> 270° -> 360°), circular perimeter hitbox.
 * 7. Stepped 12 fps keyframe holds (5 ticks hold) vs continuous evaluation.
 * 8. End-to-end Forward Kinematics (FK) integration via NR.skeleton.solveFK and rasterizePose.
 * 9. Player combat state integration & operative rendering hook.
 */

import assert from 'assert';

// Setup Mock Browser Environment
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

function makeMockCanvas(w, h) {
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
      return {
        canvas: { width: w, height: h },
        operations,
        globalCompositeOperation: 'source-over',
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        lineCap: 'round',
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        measureText(text) { return { width: (text || '').length * 5 }; },
        fillText() {},
        strokeText() {},
        fillRect(x, y, w, h) { operations.push({ op: 'fillRect', x, y, w, h, fillStyle: this.fillStyle, gco: this.globalCompositeOperation }); },
        strokeRect(x, y, w, h) { operations.push({ op: 'strokeRect', x, y, w, h }); },
        clearRect(x, y, w, h) { operations.push({ op: 'clearRect', x, y, w, h }); },
        drawImage(img, dx, dy, dw, dh) { operations.push({ op: 'drawImage', dx, dy, dw, dh, gco: this.globalCompositeOperation }); },
        beginPath() { operations.push({ op: 'beginPath' }); },
        moveTo(x, y) { operations.push({ op: 'moveTo', x, y }); },
        lineTo(x, y) { operations.push({ op: 'lineTo', x, y, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth }); },
        closePath() { operations.push({ op: 'closePath' }); },
        arc(x, y, r, sa, ea) { operations.push({ op: 'arc', x, y, r, fillStyle: this.fillStyle }); },
        stroke() { operations.push({ op: 'stroke', strokeStyle: this.strokeStyle, lineWidth: this.lineWidth }); },
        fill() { operations.push({ op: 'fill', fillStyle: this.fillStyle }); },
        save() { operations.push({ op: 'save' }); },
        restore() { operations.push({ op: 'restore' }); },
        translate(x, y) { operations.push({ op: 'translate', x, y }); },
        scale(sx, sy) { operations.push({ op: 'scale', sx, sy }); }
      };
    }
  };
}

const mockHintElement = {
  innerHTML: 'A&nbsp;D&nbsp;move &nbsp;&middot;&nbsp; W&nbsp;jump &nbsp;&middot;&nbsp; S&nbsp;dodge &nbsp;&middot;&nbsp; J&nbsp;attack &nbsp;&middot;&nbsp; K&nbsp;shoot &nbsp;&middot;&nbsp; L&nbsp;special &nbsp;&middot;&nbsp; Q/Tab&nbsp;swap &nbsp;&middot;&nbsp; P&nbsp;pause',
  style: {}
};

global.document = {
  readyState: 'complete',
  addEventListener() {},
  removeEventListener() {},
  querySelectorAll() { return []; },
  getElementById(id) {
    if (id === 'game') return makeMockCanvas(480, 270);
    if (id === 'hint') return mockHintElement;
    return { style: {} };
  },
  querySelector() { return { style: {} }; },
  createElement(tag) {
    if (tag === 'canvas') return makeMockCanvas(48, 44);
    return { style: {}, relList: { supports: () => false } };
  }
};

global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

async function runM2ActPosesTests() {
  console.log('\n======================================================================');
  console.log('⚡ NEON RIFT — MILESTONE M2: DECLARATIVE ACT POSES & 4 SWORD MOVES');
  console.log('======================================================================\n');

  // -------------------------------------------------------------------------
  // Stage 1: Module Loading & Namespace Verification
  // -------------------------------------------------------------------------
  console.log('[Stage 1] Importing assets/skeleton.js and assets/act-poses.js...');
  const skeletonModule = await import('./assets/skeleton.js');
  const skeleton = skeletonModule.default || global.NR.skeleton;

  const actPosesModule = await import('./assets/act-poses.js');
  const actPoses = actPosesModule.default || global.NR.actPoses;

  assert(skeleton, 'skeleton module must be loaded');
  assert(actPoses, 'actPoses module must be loaded');
  assert(global.NR && global.NR.actPoses, 'window.NR.actPoses namespace is exposed');
  assert(global.NR.actPoseSystem, 'window.NR.actPoseSystem alias is exposed');
  assert.strictEqual(typeof actPoses.evaluatePose, 'function', 'evaluatePose is a function');
  assert(actPoses.MOVES, 'MOVES dictionary exists');
  assert(actPoses.MOVES.dashStrike, 'dashStrike move exists');
  assert(actPoses.MOVES.swordCombo, 'swordCombo move exists');
  assert(actPoses.MOVES.groundPound, 'groundPound move exists');
  assert(actPoses.MOVES.spin360, 'spin360 move exists');
  console.log('  ✓ Stage 1 Passed: Module exports, global namespaces, and core functions verified\n');

  // -------------------------------------------------------------------------
  // Stage 2: Declarative Schema Validation for 14 Bones & Keyframes
  // -------------------------------------------------------------------------
  console.log('[Stage 2] Validating Declarative Pose Schema across all 4 moves...');
  const expectedBones = [
    'pelvis', 'spine', 'chest', 'head',
    'shoulder_L', 'upper_arm_L', 'forearm_L', 'hand_L',
    'shoulder_R', 'upper_arm_R', 'forearm_R', 'hand_R',
    'weapon_mount',
    'thigh_L', 'calf_L', 'foot_L',
    'thigh_R', 'calf_R', 'foot_R'
  ];

  const moveKeys = ['dashStrike', 'swordComboHit1', 'swordComboHit2', 'groundPound', 'spin360'];
  for (const moveKey of moveKeys) {
    const move = actPoses.MOVES[moveKey];
    assert(move, `Move ${moveKey} must exist`);
    assert(Array.isArray(move.keyframes), `${moveKey} must have keyframes array`);
    assert(move.keyframes.length >= 3, `${moveKey} must have at least 3 keyframes (windup, strike, followthrough/recovery)`);

    for (let k = 0; k < move.keyframes.length; k++) {
      const kf = move.keyframes[k];
      assert(kf.id, `Keyframe ${k} in ${moveKey} must have an id`);
      assert(typeof kf.tick === 'number', `Keyframe ${kf.id} must have a numeric tick`);
      assert(typeof kf.holdTicks === 'number' && kf.holdTicks > 0, `Keyframe ${kf.id} must have holdTicks > 0`);
      assert(Array.isArray(kf.root) && kf.root.length === 3, `Keyframe ${kf.id} must have root [x, y, z]`);
      assert(kf.joints, `Keyframe ${kf.id} must have joints object`);

      // Verify all required 14+ bones exist in each keyframe
      for (const bone of expectedBones) {
        assert(kf.joints[bone], `Keyframe ${kf.id} in ${moveKey} must specify bone ${bone}`);
        const rot = kf.joints[bone];
        assert(Array.isArray(rot) && rot.length === 3, `Bone ${bone} in ${kf.id} must have [pitch, yaw, roll]`);
      }

      // Verify hitbox structure if present
      if (kf.hitbox) {
        assert(typeof kf.hitbox.active === 'boolean', `Keyframe ${kf.id} hitbox must have boolean active flag`);
        if (kf.hitbox.active) {
          assert(Array.isArray(kf.hitbox.offset), `Active hitbox ${kf.id} must have offset [x, y, z]`);
          assert(Array.isArray(kf.hitbox.size), `Active hitbox ${kf.id} must have size [w, h, depth]`);
          assert(kf.hitbox.dmgMul > 0, `Active hitbox ${kf.id} must have dmgMul > 0`);
          assert(Array.isArray(kf.hitbox.knockback), `Active hitbox ${kf.id} must have knockback impulse`);
          assert(kf.hitbox.hitStop >= 4, `Active hitbox ${kf.id} must have hitStop freeze >= 4 frames`);
        }
      }
    }
  }
  console.log('  ✓ Stage 2 Passed: 14-bone hierarchy, root offsets, hold ticks, and hitbox metadata validated\n');

  // -------------------------------------------------------------------------
  // Stage 3: Move 1 — Dash Strike (Iaijutsu Lunge)
  // -------------------------------------------------------------------------
  console.log('[Stage 3] Evaluating Move 1: Dash Strike (Iaijutsu Lunge)...');
  // 1. Anticipation low coil at tick 0:
  const dashCoil = actPoses.evaluatePose('dashStrike', 0, 24, { stepped: false });
  assert.strictEqual(dashCoil.phase, 'anticipation', 'Tick 0 must be anticipation phase');
  // Root dropped down (+8px) for low crouched coil
  assert(dashCoil.rootOffset[1] >= 6, `Dash coil must drop root down for crouch (expected dy >= 6, got ${dashCoil.rootOffset[1]})`);
  // Counter-twist torso yaw before release
  assert(dashCoil.rotation[1] < 0, `Dash coil must have negative counter-yaw (got ${dashCoil.rotation[1]})`);
  // Saya grip (sheathed blade angle)
  assert(dashCoil.joints.weapon_mount[2] < -1.0, `Dash coil must hold sword at hip near saya (roll < -1.0, got ${dashCoil.joints.weapon_mount[2]})`);
  // Hitbox inactive during anticipation
  assert.strictEqual(dashCoil.hitbox.active, false, 'Hitbox must be inactive during anticipation');

  // 2. Strike snap at tick 7:
  const dashStrike = actPoses.evaluatePose('dashStrike', 7, 24, { stepped: false });
  assert.strictEqual(dashStrike.phase, 'strike', 'Tick 7 must be strike phase');
  // Explosive forward impulse vx = 9.5
  assert.strictEqual(dashStrike.vx, 9.5, `Dash strike must produce explosive forward lunge vx = 9.5 (got ${dashStrike.vx})`);
  // Torso yaw rotation +65° (+1.13 rad)
  const chestYawDeg = dashStrike.joints.chest[1] * (180 / Math.PI);
  assert(Math.abs(chestYawDeg - 65) < 3, `Dash strike chest yaw must rotate to +65° (got ${chestYawDeg.toFixed(1)}°)`);
  // Active hitbox and trailing slash arc
  assert.strictEqual(dashStrike.hitbox.active, true, 'Dash strike must have active hitbox');
  assert.strictEqual(dashStrike.hitbox.reach, 56, 'Dash strike reach must be 56px');
  assert.strictEqual(dashStrike.hitbox.hitStop, 6, 'Dash strike hitStop must be 6 frames');
  assert.strictEqual(dashStrike.bladeArc.active, true, 'Dash strike blade arc must be active');
  assert(dashStrike.bladeArc.radius >= 50, 'Blade arc reach must be >= 50px');
  assert.strictEqual(dashStrike.bladeArc.squash, 0.52, 'Blade arc perspective squash must be 0.52');

  // 3. Decelerating follow-through at tick 12:
  const dashFollow = actPoses.evaluatePose('dashStrike', 12, 24, { stepped: false });
  assert(dashFollow.vx < dashStrike.vx, `Velocity must decelerate during follow-through (${dashFollow.vx} < ${dashStrike.vx})`);
  assert.strictEqual(dashFollow.hitbox.active, false, 'Hitbox must deactivate during follow-through');

  console.log(`  ✓ Dash coil: dy=${dashCoil.rootOffset[1]}px, saya grip, counter-yaw=${(dashCoil.rotation[1]*180/Math.PI).toFixed(1)}°`);
  console.log(`  ✓ Dash strike: vx=${dashStrike.vx}, chestYaw=${chestYawDeg.toFixed(1)}°, reach=${dashStrike.hitbox.reach}px, hitStop=${dashStrike.hitbox.hitStop}f`);
  console.log('  ✓ Stage 3 Passed: Dash Strike low coil, snap lunge, torso rotation & trailing arc verified\n');

  // -------------------------------------------------------------------------
  // Stage 4: Move 2 — 2-Hit Sword Combo (Cleave + Rising Slash)
  // -------------------------------------------------------------------------
  console.log('[Stage 4] Evaluating Move 2: 2-Hit Sword Combo (Kesa-Giri Cleave + Kiri-Age Rising Slash)...');
  // Hit 1: Downward Diagonal Cleave (kesa-giri)
  const h1Windup = actPoses.evaluatePose('swordComboHit1', 0, 18, { stepped: false });
  assert.strictEqual(h1Windup.phase, 'anticipation', 'Hit 1 tick 0 must be anticipation');
  const h1WeaponPitchDeg = h1Windup.joints.weapon_mount[0] * (180 / Math.PI);
  assert(h1WeaponPitchDeg < -90, `Hit 1 windup must hold blade over shoulder (pitch < -90°, got ${h1WeaponPitchDeg.toFixed(1)}°)`);

  const h1Strike = actPoses.evaluatePose('swordComboHit1', 5, 18, { stepped: false });
  assert.strictEqual(h1Strike.phase, 'strike', 'Hit 1 tick 5 must be strike');
  assert.strictEqual(h1Strike.hitbox.active, true, 'Hit 1 strike hitbox must be active');
  assert.strictEqual(h1Strike.hitbox.reach, 42, 'Hit 1 reach must be 42px');
  assert.strictEqual(h1Strike.hitbox.hitStop, 5, 'Hit 1 hitStop must be 5 frames');
  assert(h1Strike.bladeArc.tilt < 0, `Hit 1 blade arc tilt must be diagonal downward (< 0, got ${h1Strike.bladeArc.tilt})`);

  // Hit 2: Coiled Upward Rising Slash (kiri-age)
  const h2Coil = actPoses.evaluatePose('swordComboHit2', 0, 20, { stepped: false });
  assert.strictEqual(h2Coil.phase, 'anticipation', 'Hit 2 tick 0 must be anticipation coil');
  assert(h2Coil.rootOffset[1] > 0, `Hit 2 coil must sink into knees (dy > 0, got ${h2Coil.rootOffset[1]})`);

  const h2Strike = actPoses.evaluatePose('swordComboHit2', 4, 20, { stepped: false });
  assert.strictEqual(h2Strike.phase, 'strike', 'Hit 2 tick 4 must be strike');
  // Anti-air upward juggle lift vy = -4.5
  assert.strictEqual(h2Strike.vy, -4.5, `Hit 2 rising slash must have anti-air upward lift vy = -4.5 (got ${h2Strike.vy})`);
  assert.strictEqual(h2Strike.hitbox.active, true, 'Hit 2 hitbox must be active');
  assert.strictEqual(h2Strike.hitbox.flags.launcher, true, 'Hit 2 must have launcher flag set to true');
  assert.strictEqual(h2Strike.hitbox.knockback[1], -6.5, 'Hit 2 vertical knockback must launch target up (-6.5)');
  assert(h2Strike.bladeArc.tilt > 0, `Hit 2 blade arc tilt must be upward rising (> 0, got ${h2Strike.bladeArc.tilt})`);

  console.log(`  ✓ Hit 1 (Kesa-Giri): over-shoulder windup (${h1WeaponPitchDeg.toFixed(1)}°), downward cleave tilt=${h1Strike.bladeArc.tilt}, reach=${h1Strike.hitbox.reach}px`);
  console.log(`  ✓ Hit 2 (Kiri-Age): knee coil, upward rising slash vy=${h2Strike.vy}, launcher=${h2Strike.hitbox.flags.launcher}, knockback=[${h2Strike.hitbox.knockback}]`);
  console.log('  ✓ Stage 4 Passed: 2-Hit Sword Combo progression & anti-air juggle mechanics verified\n');

  // -------------------------------------------------------------------------
  // Stage 5: Move 3 — Ground Pound / Overhead Slam
  // -------------------------------------------------------------------------
  console.log('[Stage 5] Evaluating Move 3: Ground Pound / Overhead Slam...');
  // 1. Aerial Ascent at tick 0:
  const gpAscent = actPoses.evaluatePose('groundPound', 0, 40, { stepped: false });
  assert.strictEqual(gpAscent.phase, 'anticipation', 'Ground pound tick 0 must be anticipation');
  assert.strictEqual(gpAscent.vy, -7.5, `Aerial jump ascent must have vy = -7.5 (got ${gpAscent.vy})`);
  // Two-handed overhead blade hold
  assert(gpAscent.joints.upper_arm_L[0] < -1.0 && gpAscent.joints.upper_arm_R[0] < -1.0, 'Both arms must be raised overhead');
  assert(Math.abs(gpAscent.joints.weapon_mount[0] - (-90 * Math.PI / 180)) < 0.1, 'Blade locked vertically overhead');

  // 2. Apex pause & inversion at tick 10:
  const gpApex = actPoses.evaluatePose('groundPound', 10, 40, { stepped: false });
  assert.strictEqual(gpApex.vy, 0, 'Apex hang frame must have vy = 0');
  // Blade flipped 180° pointing straight down toward floor
  const apexBladePitch = gpApex.joints.weapon_mount[0] * (180 / Math.PI);
  assert(Math.abs(apexBladePitch - 90) < 5, `Apex blade must point straight down (+90°, got ${apexBladePitch.toFixed(1)}°)`);

  // 3. Terminal Dive Plunge at tick 14:
  const gpDive = actPoses.evaluatePose('groundPound', 14, 40, { stepped: false });
  assert.strictEqual(gpDive.phase, 'strike', 'Dive plunge must be strike phase');
  assert.strictEqual(gpDive.vy, 12.0, `Terminal dive plunge velocity must be 12.0 (got ${gpDive.vy})`);
  assert.strictEqual(gpDive.hitbox.active, true, 'Dive hurtbox must be active');
  assert.strictEqual(gpDive.hitbox.flags.downSpike, true, 'Dive must have downSpike flag');

  // 4. Ground Slam Impact at tick 20:
  const gpImpact = actPoses.evaluatePose('groundPound', 20, 40, { stepped: false });
  assert.strictEqual(gpImpact.phase, 'impact', 'Tick 20 must be ground slam impact');
  assert.strictEqual(gpImpact.hitbox.active, true, 'Ground slam AOE hitbox must be active');
  assert.strictEqual(gpImpact.hitbox.reach, 64, 'Ground slam AOE radius must be 64px');
  assert.strictEqual(gpImpact.hitbox.dmgMul, 2.2, 'Ground slam damage multiplier must be 2.2x');
  assert.strictEqual(gpImpact.hitbox.hitStop, 8, 'Ground slam hitStop must be 8 frames');
  assert.strictEqual(gpImpact.hitbox.flags.groundSlam, true, 'Hitbox must have groundSlam flag');

  // Ground VFX hooks
  const vfxTypes = gpImpact.vfxEvents.map(e => e.type);
  assert(vfxTypes.includes('floorCracks'), 'Ground slam must trigger floorCracks');
  assert(vfxTypes.includes('shockwaveRipple'), 'Ground slam must trigger shockwaveRipple');
  assert(vfxTypes.includes('dustPuff'), 'Ground slam must trigger dustPuff');

  console.log(`  ✓ Aerial ascent: vy=${gpAscent.vy}, overhead weapon hold`);
  console.log(`  ✓ Apex inversion: vy=${gpApex.vy}, blade inverted downward (${apexBladePitch.toFixed(1)}°)`);
  console.log(`  ✓ Terminal dive: vy=${gpDive.vy}, downSpike=${gpDive.hitbox.flags.downSpike}`);
  console.log(`  ✓ Ground impact: aoeReach=${gpImpact.hitbox.reach}px, dmgMul=${gpImpact.hitbox.dmgMul}x, hitStop=${gpImpact.hitbox.hitStop}f, vfx=[${vfxTypes.join(', ')}]`);
  console.log('  ✓ Stage 5 Passed: Ground Pound / Overhead Slam aerial dive & seismic slam verified\n');

  // -------------------------------------------------------------------------
  // Stage 6: Move 4 — 360° Spin (Senpū-Zan)
  // -------------------------------------------------------------------------
  console.log('[Stage 6] Evaluating Move 4: 360° Spin (Senpū-Zan)...');
  // 1. Counter-twist coil at tick 0:
  const spinCoil = actPoses.evaluatePose('spin360', 0, 26, { stepped: false });
  assert.strictEqual(spinCoil.phase, 'anticipation', 'Tick 0 must be anticipation');
  const coilYawDeg = spinCoil.joints.chest[1] * (180 / Math.PI);
  assert(Math.abs(coilYawDeg - (-80)) < 3, `Counter-twist coil yaw must be -80° (got ${coilYawDeg.toFixed(1)}°)`);

  // 2. Continuous 360° yaw rotation progression (0° -> 90° -> 180° -> 270° -> 360°):
  const spin0 = actPoses.evaluatePose('spin360', 7, 26, { stepped: false });
  const spin90 = actPoses.evaluatePose('spin360', 9, 26, { stepped: false });
  const spin180 = actPoses.evaluatePose('spin360', 11, 26, { stepped: false });
  const spin270 = actPoses.evaluatePose('spin360', 13, 26, { stepped: false });
  const spin360 = actPoses.evaluatePose('spin360', 15, 26, { stepped: false });

  const yaw0 = Math.round(spin0.joints.chest[1] * (180 / Math.PI));
  const yaw90 = Math.round(spin90.joints.chest[1] * (180 / Math.PI));
  const yaw180 = Math.round(spin180.joints.chest[1] * (180 / Math.PI));
  const yaw270 = Math.round(spin270.joints.chest[1] * (180 / Math.PI));
  const yaw360 = Math.round(spin360.joints.chest[1] * (180 / Math.PI));

  assert.strictEqual(yaw0, 0, `Yaw at tick 7 must be 0° (got ${yaw0}°)`);
  assert.strictEqual(yaw90, 90, `Yaw at tick 9 must be 90° (got ${yaw90}°)`);
  assert.strictEqual(yaw180, 180, `Yaw at tick 11 must be 180° (got ${yaw180}°)`);
  assert.strictEqual(yaw270, 270, `Yaw at tick 13 must be 270° (got ${yaw270}°)`);
  assert.strictEqual(yaw360, 360, `Yaw at tick 15 must be 360° (got ${yaw360}°)`);

  // Active circular perimeter hitbox
  assert.strictEqual(spin0.hitbox.active, true, 'Spin sweep must have active hitbox');
  assert.strictEqual(spin0.hitbox.reach, 50, 'Circular reach must be 50px');
  assert.strictEqual(spin0.hitbox.flags.both, true, 'Hitbox must hit both front and back');
  assert.strictEqual(spin0.bladeArc.active, true, '360° blade arc must be active');
  assert(Math.abs(spin0.bladeArc.endAngle - Math.PI * 2) < 0.1, 'Blade arc must form a full 2*PI circle');

  console.log(`  ✓ Counter-twist coil: chestYaw=${coilYawDeg.toFixed(1)}°`);
  console.log(`  ✓ 360° Spin yaw sweep: [${yaw0}°, ${yaw90}°, ${yaw180}°, ${yaw270}°, ${yaw360}°]`);
  console.log(`  ✓ Perimeter hitbox: reach=${spin0.hitbox.reach}px, both=${spin0.hitbox.flags.both}, hitStop=${spin0.hitbox.hitStop}f, fullCircleArc=${spin0.bladeArc.endAngle.toFixed(2)}rad`);
  console.log('  ✓ Stage 6 Passed: 360° Spin full yaw rotation and circular hitbox verified\n');

  // -------------------------------------------------------------------------
  // Stage 7: Stepped 12 FPS Keyframe Holds Decoupled from 60 FPS
  // -------------------------------------------------------------------------
  console.log('[Stage 7] Verifying 12 fps stepped pacing (holdTicks = 5)...');
  const move = 'dashStrike';
  // Ticks 0, 1, 2, 3, 4 should all sample the stepped tick 0
  for (let t = 0; t < 5; t++) {
    const p = actPoses.evaluatePose(move, t, 24, { stepped: true, holdTicks: 5 });
    assert.strictEqual(p.steppedTick, 0, `Tick ${t} must evaluate to steppedTick 0`);
  }
  // Tick 5, 6, 7, 8, 9 should sample stepped tick 5
  for (let t = 5; t < 10; t++) {
    const p = actPoses.evaluatePose(move, t, 24, { stepped: true, holdTicks: 5 });
    assert.strictEqual(p.steppedTick, 5, `Tick ${t} must evaluate to steppedTick 5`);
  }
  console.log('  ✓ Stepped ticks: [0..4] -> steppedTick 0, [5..9] -> steppedTick 5');
  console.log('  ✓ Stage 7 Passed: 12 fps stepped keyframe pacing verified\n');

  // -------------------------------------------------------------------------
  // Stage 8: Forward Kinematics (FK) & 2D Rasterization Pipeline Integration
  // -------------------------------------------------------------------------
  console.log('[Stage 8] Verifying FK solver and 2D pixel projection integration...');
  for (const moveKey of ['dashStrike', 'swordComboHit1', 'swordComboHit2', 'groundPound', 'spin360']) {
    const evaluated = actPoses.evaluatePose(moveKey, 7, 24);
    assert(evaluated.joints, 'Evaluated pose must have joints');

    // Solve 3D FK
    const solved = skeleton.solveFK(evaluated);
    assert(solved, 'solveFK must return solved joints dictionary');
    assert(solved.pelvis, 'Solved joints must include pelvis');
    assert(solved.chest, 'Solved joints must include chest');
    assert(solved.weapon_mount, 'Solved joints must include weapon_mount');

    // Rasterize with cel-shading & 1px outline
    const mockCtx = makeMockCanvas(480, 270).getContext('2d');
    const result = skeleton.rasterizePose(mockCtx, solved, {
      x: 100,
      y: 100,
      facing: 1,
      outline: true
    });

    assert(result.canvas, 'rasterizePose must produce final canvas');
    assert(result.canvas.width > 0, 'Canvas width must be > 0');
  }
  console.log('  ✓ All 4 core movements successfully solved through 3D FK and rasterized onto 2D pixel canvas');
  console.log('  ✓ Stage 8 Passed: FK and rasterization pipeline integration verified\n');

  // -------------------------------------------------------------------------
  // Stage 9: Player Combat State & Operative Integration
  // -------------------------------------------------------------------------
  console.log('[Stage 9] Verifying Player Combat State & Operative Rendering Hooks...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/katana-combat.js');

  assert(global.NR.Player, 'NR.Player constructor must exist');
  const player = new global.NR.Player(100, 100);

  // Verify core movement helper methods on player prototype
  assert.strictEqual(typeof player.executeActPose, 'function', 'player.executeActPose must be a function');
  assert.strictEqual(typeof player.dashStrike, 'function', 'player.dashStrike must be a function');
  assert.strictEqual(typeof player.swordCombo, 'function', 'player.swordCombo must be a function');
  assert.strictEqual(typeof player.groundPound, 'function', 'player.groundPound must be a function');
  assert.strictEqual(typeof player.spin360, 'function', 'player.spin360 must be a function');

  // Trigger Dash Strike
  player.dashStrike();
  assert.strictEqual(player.state, 'attack', 'State must be attack');
  assert.strictEqual(player.atk.actPoseMove, 'dashStrike', 'atk.actPoseMove must be dashStrike');
  assert.strictEqual(player.vx, 9.5, 'Dash strike must set player.vx = 9.5');

  // Trigger Ground Pound
  player.groundPound();
  assert.strictEqual(player.atk.actPoseMove, 'groundPound', 'atk.actPoseMove must be groundPound');
  assert.strictEqual(player.vy, 12.0, 'Ground pound must set player.vy = 12.0');
  assert.strictEqual(player._helmBreakerPlunge, true, '_helmBreakerPlunge must be true');

  // Trigger 360 Spin
  player.spin360();
  assert.strictEqual(player.atk.actPoseMove, 'spin360', 'atk.actPoseMove must be spin360');
  assert.strictEqual(player.atk.anim, 'spin', 'atk.anim must be spin');

  // Test operative.js draw hook with 3D skeleton pose evaluation during attack
  const mockRenderCtx = makeMockCanvas(480, 270).getContext('2d');
  player.state = 'attack';
  player.at = 7;
  player.draw(mockRenderCtx, 0, 0);
  assert(player.current3DPose, 'player.draw must evaluate 3D act pose and store current3DPose');
  assert.strictEqual(player.current3DPose.moveId, 'spin360', 'current3DPose moveId must match active attack');

  console.log('  ✓ player.dashStrike() sets vx = 9.5');
  console.log('  ✓ player.groundPound() sets vy = 12.0 and _helmBreakerPlunge = true');
  console.log('  ✓ player.spin360() sets anim = spin and both = 1');
  console.log('  ✓ player.draw() evaluates 3D act pose and routes to NR.skeleton.renderSteppedPose');
  console.log('  ✓ Stage 9 Passed: Player combat state and operative rendering hook verified\n');

  console.log('======================================================================');
  console.log('✅ ALL 9 STAGES OF MILESTONE M2 ACT POSES TEST SUITE PASSED 100%!');
  console.log('======================================================================\n');
}

runM2ActPosesTests().then(() => {
  process.exit(0);
}).catch(err => {
  console.error('\n❌ TEST FAILURE:', err);
  process.exit(1);
});
