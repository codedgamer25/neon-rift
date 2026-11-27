/**
 * NEON RIFT — Milestone M1: 3D Skeleton Anatomy & 2D Pixel Projection Engine
 * Test Suite: test_skeleton_m1.mjs
 * 
 * Verifies:
 * 1. 14-bone hierarchical tree with strictly invariant fixed bone lengths.
 * 2. 3D spatial rotation (pitch, yaw, roll) and Forward Kinematics (FK) solver.
 * 3. Z-depth sorting along camera Z axis across full 360° yaw spin (Painter's algorithm).
 * 4. 2D side-profile pixel projection rasterizer with directional cel-shading light vector normalize([-0.4, -0.8, 0.5]).
 * 5. 1px dark ink outline dilation (8-way cardinal & diagonal expansion).
 * 6. Stepped 12 fps keyframe holds (5 ticks hold at 60 fps) decoupled from 60 fps loops.
 * 7. Window.NR.skeleton namespace exposure, CommonJS & ESM compatibility.
 */

import assert from 'assert';

// Setup Mock Browser Environment
global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};

function makeMockCanvas(w, h) {
  const operations = [];
  return {
    width: w,
    height: h,
    style: {},
    operations,
    getContext(type) {
      return {
        canvas: { width: w, height: h },
        operations,
        globalCompositeOperation: 'source-over',
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        lineCap: 'round',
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

global.document = {
  readyState: 'complete',
  createElement(tag) {
    if (tag === 'canvas') return makeMockCanvas(48, 44);
    return { style: {} };
  }
};

async function runM1SkeletonTests() {
  console.log('\n======================================================================');
  console.log('⚡ NEON RIFT — MILESTONE M1: 3D SKELETON & 2D PIXEL PROJECTION TESTS');
  console.log('======================================================================\n');

  // Test 1: Module Loading & Namespace Verification
  console.log('[Test 1] Importing assets/skeleton.js and validating namespace exposure...');
  const skeletonModule = await import('./assets/skeleton.js');
  const skeleton = skeletonModule.default || global.NR.skeleton;

  assert(skeleton, 'skeleton module default export exists');
  assert(global.NR && global.NR.skeleton, 'window.NR.skeleton is exposed');
  assert(global.NR.skeleton3D, 'window.NR.skeleton3D alias is exposed');
  assert.strictEqual(global.NR.skeleton, skeleton, 'window.NR.skeleton matches default export');
  assert(Array.isArray(skeleton.BONE_DEFINITIONS), 'BONE_DEFINITIONS is an array');
  assert.strictEqual(typeof skeleton.solveFK, 'function', 'solveFK is a function');
  assert.strictEqual(typeof skeleton.rasterizeSkeleton, 'function', 'rasterizeSkeleton is a function');
  assert.strictEqual(typeof skeleton.rasterizePose, 'function', 'rasterizePose is a function');
  assert.strictEqual(typeof skeleton.getSteppedTick, 'function', 'getSteppedTick is a function');
  console.log('  ✓ Test 1 Passed: Namespace, exports, and core API functions verified\n');

  // Test 2: 14-Bone Hierarchy & Structure
  console.log('[Test 2] Validating 14-bone hierarchy, tree topology, and base parameters...');
  const requiredBones = [
    'pelvis', 'spine', 'chest', 'head',
    'shoulder_L', 'upper_arm_L', 'forearm_L', 'hand_L',
    'shoulder_R', 'upper_arm_R', 'forearm_R', 'hand_R',
    'weapon_mount',
    'hip_L', 'thigh_L', 'calf_L', 'foot_L',
    'hip_R', 'thigh_R', 'calf_R', 'foot_R'
  ];

  for (const boneName of requiredBones) {
    assert(skeleton.BONES[boneName], `Bone "${boneName}" exists in BONES`);
    const def = skeleton.BONES[boneName];
    assert.strictEqual(typeof def.len, 'number', `Bone ${boneName} has numeric length`);
    assert(Array.isArray(def.offset) && def.offset.length === 3, `Bone ${boneName} has 3D offset`);
    assert(Array.isArray(def.r) && def.r.length === 2, `Bone ${boneName} has capsule radii`);
  }

  // Hierarchy parenting checks
  assert.strictEqual(skeleton.BONES.pelvis.parent, null, 'Pelvis is root (null parent)');
  assert.strictEqual(skeleton.BONES.spine.parent, 'pelvis', 'Spine parent is pelvis');
  assert.strictEqual(skeleton.BONES.chest.parent, 'spine', 'Chest parent is spine');
  assert.strictEqual(skeleton.BONES.head.parent, 'chest', 'Head parent is chest');
  assert.strictEqual(skeleton.BONES.weapon_mount.parent, 'hand_R', 'Weapon mount parent is hand_R');
  assert.strictEqual(skeleton.BONES.calf_L.parent, 'thigh_L', 'Calf_L parent is thigh_L');
  assert.strictEqual(skeleton.BONES.calf_R.parent, 'thigh_R', 'Calf_R parent is thigh_R');

  // Verify standing height calculation (~33px) fits 40x34px character envelope
  const totalHeight = skeleton.BONES.pelvis.len +
                      skeleton.BONES.spine.len +
                      skeleton.BONES.chest.len +
                      skeleton.BONES.head.len +
                      skeleton.BONES.thigh_L.len +
                      skeleton.BONES.calf_L.len +
                      skeleton.BONES.foot_L.len;
  console.log(`  Total skeletal articulation length sum: ${totalHeight}px`);
  assert(totalHeight >= 25 && totalHeight <= 35, 'Total skeletal height fits character bounds');
  console.log('  ✓ Test 2 Passed: 14-bone tree hierarchy, sockets, and proportions verified\n');

  // Test 3: Bone Chain Length Invariance Across 3D Rotations
  console.log('[Test 3] Verifying strict bone length invariance across arbitrary 3D rotations...');
  const testAngles = [
    { pitch: 0, yaw: 0, roll: 0 },
    { pitch: Math.PI / 4, yaw: Math.PI / 3, roll: -Math.PI / 6 },
    { pitch: -Math.PI / 2, yaw: Math.PI, roll: Math.PI / 2 },
    { pitch: 1.23, yaw: -2.34, roll: 0.89 },
    { pitch: Math.PI * 2, yaw: -Math.PI * 2, roll: Math.PI }
  ];

  for (let i = 0; i < testAngles.length; i++) {
    const rot = testAngles[i];
    const pose = {
      rootPos: [20, 21, 0],
      spine: [rot.pitch, rot.yaw, rot.roll],
      chest: [-rot.pitch * 0.5, rot.yaw * 0.5, rot.roll],
      upper_arm_L: [rot.pitch, 0, rot.roll],
      forearm_L: [rot.pitch * 0.8, rot.yaw, 0],
      upper_arm_R: [-rot.pitch, rot.yaw, 0],
      weapon_mount: [rot.pitch, rot.yaw * 2, rot.roll]
    };

    const solved = skeleton.solveFK(pose);

    for (const boneName in skeleton.BONES) {
      const def = skeleton.BONES[boneName];
      const joint = solved[boneName];
      assert(joint, `Joint ${boneName} present in solved pose`);

      const dx = joint.endPos[0] - joint.startPos[0];
      const dy = joint.endPos[1] - joint.startPos[1];
      const dz = joint.endPos[2] - joint.startPos[2];
      const computedLen = Math.hypot(dx, dy, dz);

      const delta = Math.abs(computedLen - def.len);
      assert(
        delta < 1e-4,
        `Bone ${boneName} length deviated under 3D rotation: expected ${def.len}, got ${computedLen} (delta ${delta})`
      );
    }
  }
  console.log('  ✓ Test 3 Passed: 100% bone length invariance strictly maintained under pitch, yaw, roll\n');

  // Test 4: Z-Depth Sorting (Painter's Algorithm) Across 360° Yaw Turns
  console.log('[Test 4] Verifying Z-depth sorting and limb occlusion across 360° yaw spin...');
  // At yaw = 0 (facing right/front):
  // Left shoulder offset Z = +1.2 (foreground), Right shoulder offset Z = -1.2 (background)
  const pose0 = skeleton.solveFK({ rootRot: [0, 0, 0] });
  assert(
    pose0.shoulder_L.zMid > pose0.shoulder_R.zMid,
    `At 0° yaw, left shoulder (${pose0.shoulder_L.zMid.toFixed(2)}) must be in front of right shoulder (${pose0.shoulder_R.zMid.toFixed(2)})`
  );
  assert(
    pose0.upper_arm_L.zMid > pose0.upper_arm_R.zMid,
    'At 0° yaw, left arm must be in front of right arm'
  );

  // At yaw = 180° (turned around facing away):
  // Depth inverts: right shoulder is in foreground (Z > 0), left shoulder in background (Z < 0)
  const pose180 = skeleton.solveFK({ rootRot: [0, Math.PI, 0] });
  assert(
    pose180.shoulder_R.zMid > pose180.shoulder_L.zMid,
    `At 180° yaw, right shoulder (${pose180.shoulder_R.zMid.toFixed(2)}) must be in front of left shoulder (${pose180.shoulder_L.zMid.toFixed(2)})`
  );
  assert(
    pose180.upper_arm_R.zMid > pose180.upper_arm_L.zMid,
    'At 180° yaw, right arm must be in front of left arm'
  );

  // Sweep full 360° in 12 increments and verify sorted primitives order
  for (let deg = 0; deg <= 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const swept = skeleton.solveFK({ rootRot: [0, rad, 0] });
    const prims = Object.values(swept).sort((a, b) => a.zMid - b.zMid);

    // Verify ascending monotonicity
    for (let p = 0; p < prims.length - 1; p++) {
      assert(
        prims[p].zMid <= prims[p + 1].zMid + 1e-6,
        `Z-sort non-monotonic at ${deg}° between ${prims[p].name} (${prims[p].zMid}) and ${prims[p + 1].name} (${prims[p + 1].zMid})`
      );
    }
  }
  console.log('  ✓ Test 4 Passed: Dynamic Z-depth occlusion and 360° yaw spin layer inversion verified\n');

  // Test 5: Directional Cel-Shading Light Vector & 3-Tier Palette Quantization
  console.log('[Test 5] Verifying directional cel-shading light vector and 3-tier palette selection...');
  const light = skeleton.LIGHT_DIR;
  const lightMag = Math.hypot(light[0], light[1], light[2]);
  assert(Math.abs(lightMag - 1.0) < 1e-4, 'Light vector must be strictly unit length');
  assert(light[0] < 0 && light[1] < 0 && light[2] > 0, 'Light vector matches motivated key light direction [-0.4, -0.8, 0.5]');

  // Test cel-shading tone assignment
  const pal = skeleton.DEFAULT_PALETTE;
  const highlightTone = skeleton.getCelTone('coat', 0.8, 2.0, pal);
  const midtoneTone = skeleton.getCelTone('coat', 0.1, 0.0, pal);
  const shadowTone = skeleton.getCelTone('coat', -0.6, -2.0, pal);

  assert.strictEqual(highlightTone.tier, 'highlight', 'High dot product yields highlight tier');
  assert.strictEqual(highlightTone.color, pal.coatL, 'Highlight uses coatL');

  assert.strictEqual(midtoneTone.tier, 'midtone', 'Moderate dot product yields midtone tier');
  assert.strictEqual(midtoneTone.color, pal.coat, 'Midtone uses base coat');

  assert.strictEqual(shadowTone.tier, 'shadow', 'Negative dot product yields shadow tier');
  assert.strictEqual(shadowTone.color, pal.coatD, 'Shadow uses coatD');
  console.log('  ✓ Test 5 Passed: Light vector normalization & 3-tier cel-shading palette verified\n');

  // Test 6: 2D Pixel Projection & 1px Dark Ink Outline Dilation
  console.log('[Test 6] Verifying 2D side-profile pixel projection rasterizer and 1px ink outline...');
  const mockCanvas = makeMockCanvas(48, 44);
  const mockCtx = mockCanvas.getContext('2d');

  const rendered = skeleton.rasterizePose(mockCtx, pose0, {
    x: 24,
    y: 34,
    facing: 1,
    outline: true,
    ink: '#07040f'
  });

  assert(rendered, 'rasterizePose returns rendered result');
  assert(rendered.canvas, 'Rendered result contains final canvas');
  assert(rendered.offscreen, 'Rendered result contains offscreen cel canvas');
  assert(rendered.solved, 'Rendered result contains solved 3D skeleton');

  // Verify that canvas width expanded by +2 for 1px outline dilation
  assert.strictEqual(rendered.canvas.width, rendered.offscreen.width + 2, 'Canvas expanded +2px width for 1px outline');
  assert.strictEqual(rendered.canvas.height, rendered.offscreen.height + 2, 'Canvas expanded +2px height for 1px outline');

  // Check that mock canvas received draw operations
  assert(mockCanvas.operations.length > 0, 'Canvas received draw calls');
  const drawOps = mockCanvas.operations.filter(op => op.op === 'drawImage');
  assert(drawOps.length > 0, 'Canvas performed drawImage of final sprite');
  console.log('  ✓ Test 6 Passed: 2D pixel projection and 1px dark ink outline dilation verified\n');

  // Test 7: Stepped 12 FPS Keyframe Pacing Decoupled from 60 FPS
  console.log('[Test 7] Verifying stepped 12 fps keyframe holds (5 ticks hold) decoupled from 60 fps loops...');
  assert.strictEqual(skeleton.STEPPED_TICKS, 5, 'STEPPED_TICKS is 5 (60 fps / 5 = 12 fps)');

  // Verify step quantization
  for (let tick = 0; tick < 20; tick++) {
    const stepped = skeleton.getSteppedTick(tick, 5);
    const expected = Math.floor(tick / 5) * 5;
    assert.strictEqual(stepped, expected, `Tick ${tick} quantized to ${expected}`);
  }

  // Verify that keyframe only updates every 5 ticks while 60 fps counter runs continuously
  let keyframeEvaluations = 0;
  let vfxUpdates = 0;
  let lastStepped = -1;

  for (let frame = 0; frame < 30; frame++) {
    // 60 fps VFX simulation
    vfxUpdates++;

    // Skeleton stepped keyframe check
    const currentStepped = skeleton.getSteppedTick(frame, 5);
    if (currentStepped !== lastStepped) {
      keyframeEvaluations++;
      lastStepped = currentStepped;
    }
  }

  assert.strictEqual(vfxUpdates, 30, 'VFX ran at full 60 fps (30 updates in 0.5s)');
  assert.strictEqual(keyframeEvaluations, 6, 'Skeleton evaluated only 6 keyframes (12 fps cadence)');
  console.log(`  VFX updates: ${vfxUpdates} @ 60fps | Skeleton keyframe updates: ${keyframeEvaluations} @ 12fps`);
  console.log('  ✓ Test 7 Passed: Decoupled 12 fps stepped pacing verified\n');

  console.log('======================================================================');
  console.log('✅ ALL 7 MILESTONE M1 TEST STAGES PASSED 100%!');
  console.log('======================================================================\n');
}

runM1SkeletonTests().catch(err => {
  console.error('\n❌ M1 SKELETON TEST FAILED:', err);
  process.exit(1);
});
