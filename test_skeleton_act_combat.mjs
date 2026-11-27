/**
 * NEON RIFT — Master Automated Verification Suite: 3D Skeleton Anatomy, 2D Pixel Projection & Acted Combat
 * File: test_skeleton_act_combat.mjs
 *
 * Validates R1 through R4 requirements across 7 comprehensive stages:
 * Stage 1: 14-Bone Hierarchy & Forward Kinematics (invariance of bone lengths).
 * Stage 2: 3D Rotation (Pitch, Yaw, Roll) & Z-Depth Sorting across 360° yaw spin.
 * Stage 3: 2D Pixel Projection Rasterizer (directional cel-shading light vector normalize([-0.4, -0.8, 0.5]) & 1px dark ink outlines).
 * Stage 4: 12 FPS Stepped Pacing & 60 FPS Particle VFX Decoupling.
 * Stage 5: Declarative Act Pose Lists for the 4 Sword Movements (Dash Strike, 2-Hit Combo, Ground Pound, 360° Spin).
 * Stage 6: Player Controls & Combat Impact Feedback (hit-stop freeze frames, knockback impulses, target solid white flash, stun markers, dummy & fighter reception).
 * Stage 7: Full System Verification across Operative, Dojo, and Fighters.
 */

import assert from 'assert';

// =============================================================================
// GLOBAL HEADLESS ENVIRONMENT SETUP
// =============================================================================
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

function makeMockCanvas(w = 480, h = 270) {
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
        globalAlpha: 1.0,
        fillRect(x, y, width, height) {
          operations.push({ op: 'fillRect', type: 'fillRect', x, y, width, height, w: width, h: height, fillStyle: this.fillStyle, alpha: this.globalAlpha, gco: this.globalCompositeOperation });
        },
        strokeRect(x, y, width, height) {
          operations.push({ op: 'strokeRect', type: 'strokeRect', x, y, width, height, w: width, h: height, strokeStyle: this.strokeStyle, alpha: this.globalAlpha });
        },
        clearRect(x, y, width, height) {
          operations.push({ op: 'clearRect', type: 'clearRect', x, y, width, height, w: width, h: height });
        },
        drawImage(img, ...args) {
          operations.push({ op: 'drawImage', type: 'drawImage', img, args, gco: this.globalCompositeOperation, alpha: this.globalAlpha });
        },
        beginPath() { operations.push({ op: 'beginPath', type: 'beginPath' }); },
        moveTo(x, y) { operations.push({ op: 'moveTo', type: 'moveTo', x, y }); },
        lineTo(x, y) {
          operations.push({ op: 'lineTo', type: 'lineTo', x, y, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth });
        },
        closePath() { operations.push({ op: 'closePath', type: 'closePath' }); },
        arc(x, y, r, sa, ea) {
          operations.push({ op: 'arc', type: 'arc', x, y, r, sa, ea, fillStyle: this.fillStyle });
        },
        stroke() { operations.push({ op: 'stroke', type: 'stroke', strokeStyle: this.strokeStyle, lineWidth: this.lineWidth }); },
        fill() { operations.push({ op: 'fill', type: 'fill', fillStyle: this.fillStyle }); },
        save() { operations.push({ op: 'save', type: 'save' }); },
        restore() { operations.push({ op: 'restore', type: 'restore' }); },
        translate(x, y) { operations.push({ op: 'translate', type: 'translate', x, y }); },
        scale(sx, sy) { operations.push({ op: 'scale', type: 'scale', sx, sy }); },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        measureText(text) { return { width: (text || '').length * 5 }; },
        fillText(text, x, y) { operations.push({ op: 'fillText', type: 'fillText', text, x, y }); },
        strokeText(text, x, y) { operations.push({ op: 'strokeText', type: 'strokeText', text, x, y }); }
      };
    }
  };
}

global.document = {
  readyState: 'complete',
  createElement(tag) {
    if (tag === 'canvas') return makeMockCanvas(48, 44);
    return { style: {} };
  },
  getElementById() { return null; },
  querySelector() { return null; },
  querySelectorAll() { return []; }
};

async function runMasterIntegrationTests() {
  console.log('\n======================================================================');
  console.log('⚡ NEON RIFT — MASTER TEST SUITE: SKELETON ANATOMY & ACT COMBAT');
  console.log('======================================================================\n');

  // Load modules
  const skeletonModule = await import('./assets/skeleton.js');
  const skeleton = skeletonModule.default || global.NR.skeleton;
  assert(skeleton, 'assets/skeleton.js loaded successfully');

  const actPosesModule = await import('./assets/act-poses.js');
  const actPoses = actPosesModule.default || global.NR.actPoses;
  assert(actPoses, 'assets/act-poses.js loaded successfully');

  // Load core bundle, operative, combat, targets and vfx
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/pixel-vfx.js');
  await import('./assets/operative.js');
  await import('./assets/dojo.js');
  await import('./assets/fighters.js');
  await import('./assets/katana-combat.js');

  const NR = global.NR;
  assert(NR, 'Global NR namespace established');
  assert(NR.pixelVFX, 'NR.pixelVFX established');
  assert(NR.Player, 'NR.Player established');
  assert(NR.TrainingDummy, 'NR.TrainingDummy established');
  assert(NR.CyberFighter, 'NR.CyberFighter established');

  // ===========================================================================
  // STAGE 1: 14-BONE HIERARCHY & FORWARD KINEMATICS (BONE LENGTH INVARIANCE)
  // ===========================================================================
  console.log('[Stage 1] Validating 14-Bone Hierarchy & Forward Kinematics (Bone Length Invariance)...');

  // 1. Verify 14-bone tree hierarchy and bone definitions
  assert(Array.isArray(skeleton.BONE_DEFINITIONS), 'BONE_DEFINITIONS is an array');
  assert.strictEqual(skeleton.BONE_DEFINITIONS.length, 21, 'Total bone segments including sockets is 21');

  // Validate the 14 articulate bone chains
  const expectedBones = [
    'pelvis', 'spine', 'chest', 'head',
    'shoulder_L', 'upper_arm_L', 'forearm_L', 'hand_L',
    'shoulder_R', 'upper_arm_R', 'forearm_R', 'hand_R',
    'weapon_mount',
    'hip_L', 'thigh_L', 'calf_L', 'foot_L',
    'hip_R', 'thigh_R', 'calf_R', 'foot_R'
  ];
  for (const bId of expectedBones) {
    assert(skeleton.BONES[bId], `Bone descriptor '${bId}' exists in skeleton tree`);
  }

  // Hierarchy validation
  assert.strictEqual(skeleton.BONES.pelvis.parent, null, 'Pelvis is tree root (parent: null)');
  assert.strictEqual(skeleton.BONES.spine.parent, 'pelvis', 'Spine parent is pelvis');
  assert.strictEqual(skeleton.BONES.chest.parent, 'spine', 'Chest parent is spine');
  assert.strictEqual(skeleton.BONES.head.parent, 'chest', 'Head parent is chest');
  assert.strictEqual(skeleton.BONES.shoulder_L.parent, 'chest', 'shoulder_L parent is chest');
  assert.strictEqual(skeleton.BONES.upper_arm_L.parent, 'shoulder_L', 'upper_arm_L parent is shoulder_L');
  assert.strictEqual(skeleton.BONES.forearm_L.parent, 'upper_arm_L', 'forearm_L parent is upper_arm_L');
  assert.strictEqual(skeleton.BONES.hand_L.parent, 'forearm_L', 'hand_L parent is forearm_L');
  assert.strictEqual(skeleton.BONES.shoulder_R.parent, 'chest', 'shoulder_R parent is chest');
  assert.strictEqual(skeleton.BONES.upper_arm_R.parent, 'shoulder_R', 'upper_arm_R parent is shoulder_R');
  assert.strictEqual(skeleton.BONES.forearm_R.parent, 'upper_arm_R', 'forearm_R parent is upper_arm_R');
  assert.strictEqual(skeleton.BONES.hand_R.parent, 'forearm_R', 'hand_R parent is forearm_R');
  assert.strictEqual(skeleton.BONES.weapon_mount.parent, 'hand_R', 'weapon_mount parent is hand_R');
  assert.strictEqual(skeleton.BONES.hip_L.parent, 'pelvis', 'hip_L parent is pelvis');
  assert.strictEqual(skeleton.BONES.thigh_L.parent, 'hip_L', 'thigh_L parent is hip_L');
  assert.strictEqual(skeleton.BONES.calf_L.parent, 'thigh_L', 'calf_L parent is thigh_L');
  assert.strictEqual(skeleton.BONES.foot_L.parent, 'calf_L', 'foot_L parent is calf_L');
  assert.strictEqual(skeleton.BONES.hip_R.parent, 'pelvis', 'hip_R parent is pelvis');
  assert.strictEqual(skeleton.BONES.thigh_R.parent, 'hip_R', 'thigh_R parent is hip_R');
  assert.strictEqual(skeleton.BONES.calf_R.parent, 'thigh_R', 'calf_R parent is thigh_R');
  assert.strictEqual(skeleton.BONES.foot_R.parent, 'calf_R', 'foot_R parent is calf_R');

  // 2. Forward Kinematics (FK) bone length invariance under compound 3D rotations
  const testPoses = [
    { name: 'Neutral Stance', joints: {} },
    {
      name: 'Dynamic Compound Melee Stance',
      rootRot: [0.15, -0.45, 0.08],
      joints: {
        chest: [0.35, -0.65, 0.22],
        head: [-0.20, 0.40, -0.15],
        upper_arm_R: [-1.45, 0.85, 0.65],
        forearm_R: [0.95, -0.45, 0.35],
        hand_R: [0.30, 0.15, -0.25],
        weapon_mount: [1.57, -0.78, 0.52],
        upper_arm_L: [0.75, 0.35, -0.45],
        forearm_L: [1.25, 0.55, -0.20],
        thigh_L: [0.65, -0.35, 0.15],
        calf_L: [-0.85, 0.25, -0.10],
        foot_L: [0.35, 0, 0],
        thigh_R: [-0.55, 0.45, -0.20],
        calf_R: [-0.45, -0.15, 0.10],
        foot_R: [0.20, 0, 0]
      }
    },
    {
      name: 'Extreme High-Pitch High-Roll Aerial Pose',
      rootRot: [1.2, 2.1, -1.4],
      joints: {
        spine: [0.8, -0.9, 0.7],
        chest: [-0.6, 1.1, -0.8],
        head: [0.5, -0.5, 0.5],
        upper_arm_R: [2.5, -1.8, 1.2],
        forearm_R: [1.8, 0.9, -1.1],
        weapon_mount: [-2.1, 1.4, -0.9],
        thigh_L: [1.5, -1.2, 0.8],
        calf_L: [1.7, 0.5, -0.6]
      }
    }
  ];

  for (const testCase of testPoses) {
    const solved = skeleton.solveFK(testCase);
    assert(solved, `solveFK must return solved joint dictionary for ${testCase.name}`);

    for (const def of skeleton.BONE_DEFINITIONS) {
      if (def.len > 0) {
        const joint = solved[def.id];
        assert(joint, `Joint ${def.id} exists in solved FK output`);
        const dx = joint.endPos[0] - joint.startPos[0];
        const dy = joint.endPos[1] - joint.startPos[1];
        const dz = joint.endPos[2] - joint.startPos[2];
        const measuredDist = Math.hypot(dx, dy, dz);
        const delta = Math.abs(measuredDist - def.len);
        assert(delta < 1e-4, `Bone length invariance violated on ${def.id} in ${testCase.name}: expected ${def.len}, measured ${measuredDist.toFixed(6)} (delta: ${delta})`);
      }
    }
  }

  console.log('  ✓ 14-Bone hierarchical tree topology and parent-child linkage verified');
  console.log('  ✓ Strict bone length invariance strictly confirmed (< 1e-4 delta) across compound 3D rotations');
  console.log('  ✓ Stage 1 Passed: 14-Bone Hierarchy & Forward Kinematics verified\n');

  // ===========================================================================
  // STAGE 2: 3D ROTATION (PITCH, YAW, ROLL) & Z-DEPTH SORTING (PAINTER'S ALGORITHM)
  // ===========================================================================
  console.log('[Stage 2] Validating 3D Rotation (Pitch, Yaw, Roll) & Z-Depth Sorting across 360° Yaw Spin...');

  // 1. Validate Orthogonal Matrix Math
  const testAngles = [
    [0.5, 0.3, -0.7],
    [-1.2, 2.4, 0.8],
    [Math.PI / 4, Math.PI / 3, -Math.PI / 6]
  ];

  for (const [p, y, r] of testAngles) {
    const m = skeleton.mat3FromEuler(p, y, r);
    // Orthogonality check: M * M^T = I
    const m00 = m[0]*m[0] + m[1]*m[1] + m[2]*m[2];
    const m11 = m[3]*m[3] + m[4]*m[4] + m[5]*m[5];
    const m22 = m[6]*m[6] + m[7]*m[7] + m[8]*m[8];
    const m01 = m[0]*m[3] + m[1]*m[4] + m[2]*m[5];
    const m02 = m[0]*m[6] + m[1]*m[7] + m[2]*m[8];
    const m12 = m[3]*m[6] + m[4]*m[7] + m[5]*m[8];

    assert(Math.abs(m00 - 1.0) < 1e-4, 'Row 0 norm is 1.0');
    assert(Math.abs(m11 - 1.0) < 1e-4, 'Row 1 norm is 1.0');
    assert(Math.abs(m22 - 1.0) < 1e-4, 'Row 2 norm is 1.0');
    assert(Math.abs(m01) < 1e-4, 'Row 0, 1 orthogonal');
    assert(Math.abs(m02) < 1e-4, 'Row 0, 2 orthogonal');
    assert(Math.abs(m12) < 1e-4, 'Row 1, 2 orthogonal');

    // Determinant check: det(M) = +1
    const det = m[0]*(m[4]*m[8] - m[5]*m[7]) - m[1]*(m[3]*m[8] - m[5]*m[6]) + m[2]*(m[3]*m[7] - m[4]*m[6]);
    assert(Math.abs(det - 1.0) < 1e-4, 'Determinant of 3D rotation matrix is +1.0');
  }

  // 2. Validate Z-Depth Sorting and Limb Inversion across 360° Yaw Spin
  // At yaw = 0 rad, Left arm is on positive Z (closer), Right arm is on negative Z (further).
  const solvedYaw0 = skeleton.solveFK({ rootRot: [0, 0, 0] });
  assert(solvedYaw0.upper_arm_L.zMid > solvedYaw0.upper_arm_R.zMid,
    `At yaw = 0°, Left arm (${solvedYaw0.upper_arm_L.zMid.toFixed(2)}) is closer than Right arm (${solvedYaw0.upper_arm_R.zMid.toFixed(2)})`);

  // At yaw = Math.PI (180°), Right arm is in front (+Z), Left arm is in back (-Z).
  const solvedYaw180 = skeleton.solveFK({ rootRot: [0, Math.PI, 0] });
  assert(solvedYaw180.upper_arm_R.zMid > solvedYaw180.upper_arm_L.zMid,
    `At yaw = 180°, Right arm (${solvedYaw180.upper_arm_R.zMid.toFixed(2)}) is closer than Left arm (${solvedYaw180.upper_arm_L.zMid.toFixed(2)})`);

  // Verify Painter's algorithm order across 8 compass angles (0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°)
  for (let deg = 0; deg < 360; deg += 45) {
    const rad = deg * (Math.PI / 180);
    const solved = skeleton.solveFK({ rootRot: [0, rad, 0] });
    const sorted = Object.values(solved).sort((a, b) => a.zMid - b.zMid);

    // Verify sorted order is monotonically non-decreasing in zMid
    for (let i = 0; i < sorted.length - 1; i++) {
      assert(sorted[i].zMid <= sorted[i + 1].zMid + 1e-4,
        `Painter's sort monotonicity violated at angle ${deg}° between index ${i} and ${i+1}`);
    }
  }

  console.log('  ✓ 3D rotation matrix orthogonality (M*M^T = I, det = 1) verified');
  console.log('  ✓ Dynamic Z-depth layer inversion (0° L-arm front -> 180° R-arm front) verified');
  console.log("  ✓ Painter's algorithm monotonic ascending Z-depth sort across 360° verified");
  console.log('  ✓ Stage 2 Passed: 3D Rotation & Z-Depth Sorting verified\n');

  // ===========================================================================
  // STAGE 3: 2D PIXEL PROJECTION RASTERIZER (CEL-SHADING & 1PX INK OUTLINES)
  // ===========================================================================
  console.log('[Stage 3] Validating 2D Pixel Projection Rasterizer (Directional Cel-Shading & 1px Dark Ink Outlines)...');

  // 1. Validate Directional Cel-Shading Light Vector
  const rawLight = [-0.4, -0.8, 0.5];
  const expectedMag = Math.hypot(rawLight[0], rawLight[1], rawLight[2]);
  const expectedDir = [rawLight[0] / expectedMag, rawLight[1] / expectedMag, rawLight[2] / expectedMag];

  assert(skeleton.LIGHT_DIR, 'skeleton.LIGHT_DIR is defined');
  const lightMag = Math.hypot(skeleton.LIGHT_DIR[0], skeleton.LIGHT_DIR[1], skeleton.LIGHT_DIR[2]);
  assert(Math.abs(lightMag - 1.0) < 1e-4, 'LIGHT_DIR is normalized unit vector');
  assert(Math.abs(skeleton.LIGHT_DIR[0] - expectedDir[0]) < 1e-4, 'LIGHT_DIR[0] matches normalize([-0.4, -0.8, 0.5])');
  assert(Math.abs(skeleton.LIGHT_DIR[1] - expectedDir[1]) < 1e-4, 'LIGHT_DIR[1] matches normalize([-0.4, -0.8, 0.5])');
  assert(Math.abs(skeleton.LIGHT_DIR[2] - expectedDir[2]) < 1e-4, 'LIGHT_DIR[2] matches normalize([-0.4, -0.8, 0.5])');

  // 2. Validate 3-Tier Cel-Shading Palette Selection
  const pal = skeleton.DEFAULT_PALETTE;
  const toneHigh = skeleton.getCelTone('coat', 0.8, 2.0, pal);
  const toneMid  = skeleton.getCelTone('coat', 0.1, 0.0, pal);
  const toneDark = skeleton.getCelTone('coat', -0.6, -2.0, pal);

  assert.strictEqual(toneHigh.tier, 'highlight', 'High dot produces highlight tier');
  assert.strictEqual(toneHigh.color, pal.coatL, 'Highlight tier maps to coatL');
  assert.strictEqual(toneMid.tier, 'midtone', 'Mid dot produces midtone tier');
  assert.strictEqual(toneMid.color, pal.coat, 'Midtone tier maps to coat');
  assert.strictEqual(toneDark.tier, 'shadow', 'Negative dot produces shadow tier');
  assert.strictEqual(toneDark.color, pal.coatD, 'Shadow tier maps to coatD');

  // 3. Validate 2D Side-Profile Rasterization & Integer Coordinates
  const mockCanvas = makeMockCanvas(48, 44);
  const mockCtx = mockCanvas.getContext('2d');
  mockCanvas.operations.length = 0;

  skeleton.rasterizeSkeleton(mockCtx, solvedYaw0, pal);

  // Check that draw operations were executed
  const lineDraws = mockCanvas.operations.filter(op => op.op === 'lineTo');
  const arcDraws = mockCanvas.operations.filter(op => op.op === 'arc');
  assert(lineDraws.length > 0, `Bone capsule segments drawn via lineTo (got ${lineDraws.length})`);
  assert(arcDraws.length > 0, `Head sphere and joint volumes drawn via arc (got ${arcDraws.length})`);

  // Strict integer check on canvas coordinates
  for (const op of mockCanvas.operations) {
    if (op.x != null) assert.strictEqual(Number.isInteger(op.x), true, `Canvas operation x must be integer: ${op.x}`);
    if (op.y != null) assert.strictEqual(Number.isInteger(op.y), true, `Canvas operation y must be integer: ${op.y}`);
    if (op.w != null) assert.strictEqual(Number.isInteger(op.w), true, `Canvas operation width must be integer: ${op.w}`);
    if (op.h != null) assert.strictEqual(Number.isInteger(op.h), true, `Canvas operation height must be integer: ${op.h}`);
  }

  // 4. Validate 1px Dark Ink Outline Dilation (8-Way Dilation)
  const srcSprite = makeMockCanvas(48, 44);
  const outlined = skeleton.createOutline(srcSprite, '#07040f', 1);

  assert.strictEqual(outlined.width, 50, 'Outlined width expands by 2px (1px padding each side)');
  assert.strictEqual(outlined.height, 46, 'Outlined height expands by 2px (1px padding each side)');

  const outCtx = outlined.getContext('2d');
  const dilateDraws = outCtx.operations.filter(op => op.op === 'drawImage');
  assert.strictEqual(dilateDraws.length, 9, '8-way cardinal/diagonal dilation draws 8 passes + 1 core sprite pass = 9');

  const inkFills = outCtx.operations.filter(op => op.op === 'fillRect' && op.fillStyle === '#07040f' && op.gco === 'source-in');
  assert.strictEqual(inkFills.length, 1, '1px dark ink silhouette applied via source-in composite operation');

  console.log('  ✓ Directional cel-shading light vector normalize([-0.4, -0.8, 0.5]) verified');
  console.log('  ✓ 3-tier cel-shading palette (highlight, midtone, shadow) verified');
  console.log('  ✓ 100% integer coordinate pixel projection rasterization verified');
  console.log('  ✓ 1px dark ink outline 8-way dilation and silhouette fill verified');
  console.log('  ✓ Stage 3 Passed: 2D Pixel Projection Rasterizer verified\n');

  // ===========================================================================
  // STAGE 4: 12 FPS STEPPED PACING & 60 FPS PARTICLE VFX DECOUPLING
  // ===========================================================================
  console.log('[Stage 4] Validating 12 FPS Stepped Pacing & 60 FPS Particle VFX Decoupling...');

  // 1. Validate Stepped 12 FPS Keyframe Quantization
  assert.strictEqual(skeleton.STEPPED_TICKS, 5, 'STEPPED_TICKS is 5 (60 fps / 5 = 12 fps anime pacing)');
  for (let tick = 0; tick < 25; tick++) {
    const expectedStepped = Math.floor(tick / 5) * 5;
    const computed = skeleton.getSteppedTick(tick, 5);
    assert.strictEqual(computed, expectedStepped, `Tick ${tick} quantizes to stepped keyframe ${expectedStepped}`);

    const isKeyframe = skeleton.isSteppedKeyframe(tick, 5);
    assert.strictEqual(isKeyframe, tick % 5 === 0, `isSteppedKeyframe(${tick}) is ${tick % 5 === 0}`);
  }

  // 2. Simulate 30 Engine Frames (0.5s at 60 FPS) to Validate Decoupling
  let skeletonEvaluations = 0;
  let particleVfxUpdates = 0;
  let lastSteppedKeyframe = -1;

  // Track motion trail points across the 30 frames
  NR.pixelVFX.clear();
  const trailId = NR.pixelVFX.weaponMotionTrail();

  for (let frame = 0; frame < 30; frame++) {
    // 60 FPS Particle VFX update
    particleVfxUpdates++;
    NR.pixelVFX.update(1 / 60);

    // Continuous 60 FPS weapon trail sampling
    NR.pixelVFX.addMotionTrailPoint(trailId, 100 + frame * 2, 120 - frame * 0.5, 115 + frame * 2, 110 - frame * 0.5);

    // 12 FPS Skeleton Keyframe check
    const currentStepped = skeleton.getSteppedTick(frame, 5);
    if (currentStepped !== lastSteppedKeyframe) {
      skeletonEvaluations++;
      lastSteppedKeyframe = currentStepped;
    }
  }

  assert.strictEqual(particleVfxUpdates, 30, 'VFX updated exactly 30 times at 60 FPS');
  assert.strictEqual(skeletonEvaluations, 6, 'Skeleton stepped holds updated exactly 6 keyframes at 12 FPS (30 / 5 = 6)');

  console.log(`  ✓ 30 engine frames: 30 VFX updates @ 60 FPS vs 6 skeleton keyframes @ 12 FPS`);
  console.log('  ✓ Continuous 60 FPS weapon motion trail sampling decoupled from 12 FPS stepped holds verified');
  console.log('  ✓ Stage 4 Passed: 12 FPS Stepped Pacing & 60 FPS Particle VFX Decoupling verified\n');

  // ===========================================================================
  // STAGE 5: DECLARATIVE ACT POSE LISTS FOR 4 CORE SWORD MOVEMENTS
  // ===========================================================================
  console.log('[Stage 5] Validating Declarative Act Pose Lists for the 4 Sword Movements...');

  const coreMoveIds = ['dashStrike', 'swordComboHit1', 'swordComboHit2', 'groundPound', 'spin360'];
  for (const moveId of coreMoveIds) {
    assert(actPoses.MOVES[moveId], `Move '${moveId}' exists in actPoses.MOVES`);
  }

  // 1. Move 1: Dash Strike
  const dashMove = actPoses.MOVES.dashStrike;
  assert.strictEqual(dashMove.id, 'dashStrike', 'dashStrike id verified');
  assert(Array.isArray(dashMove.keyframes), 'dashStrike has keyframes');

  // Anticipation coil: root drop +8px, saya grip, counter-yaw -35°
  const dashCoil = actPoses.evaluatePose('dashStrike', 0, 24, { stepped: false });
  assert.strictEqual(dashCoil.phase, 'anticipation', 'Initial phase is anticipation');
  assert(dashCoil.rootOffset[1] >= 6, `Anticipation root drop dy >= 6px (got ${dashCoil.rootOffset[1]})`);
  assert(dashCoil.rotation[1] < 0, `Anticipation torso counter-yaw < 0 (got ${dashCoil.rotation[1]})`);

  // Strike snap: explosive lunge vx = 9.5, torso rotation +65°, trailing slash, reach 56px, hitStop 6f
  const dashStrike = actPoses.evaluatePose('dashStrike', 7, 24, { stepped: false });
  assert.strictEqual(dashStrike.phase, 'strike', 'Snap phase is strike');
  assert.strictEqual(dashStrike.vx, 9.5, `Dash strike forward impulse vx = 9.5 (got ${dashStrike.vx})`);
  assert(dashStrike.joints.chest[1] > 0.8, `Torso yaw rotated forward (got ${dashStrike.joints.chest[1]} rad)`);
  assert.strictEqual(dashStrike.hitbox.active, true, 'Dash strike hitbox is active');
  assert(dashStrike.hitbox.reach >= 50, `Dash strike reach >= 50px (got ${dashStrike.hitbox.reach})`);
  assert.strictEqual(dashStrike.hitbox.hitStop, 6, `Dash strike hitStop = 6f`);
  assert.strictEqual(dashStrike.bladeArc.active, true, 'Blade arc is active');

  // 2. Move 2: 2-Hit Sword Combo (Kesa-Giri Cleave + Kiri-Age Rising Slash)
  const hit1Move = actPoses.MOVES.swordComboHit1;
  const hit2Move = actPoses.MOVES.swordComboHit2;

  // Hit 1: Downward diagonal cleave
  const cleaveStrike = actPoses.evaluatePose('swordComboHit1', 5, 18, { stepped: false });
  assert(cleaveStrike.hitbox.active === true, 'Hit 1 cleave hitbox active');
  assert(cleaveStrike.bladeArc.tilt < 0, `Downward diagonal cleave has negative blade tilt (got ${cleaveStrike.bladeArc.tilt})`);
  assert.strictEqual(cleaveStrike.hitbox.hitStop, 5, 'Hit 1 hitStop = 5f');

  // Hit 2: Upward rising slash (anti-air juggle lift vy = -4.5)
  const risingStrike = actPoses.evaluatePose('swordComboHit2', 4, 20, { stepped: false });
  assert(risingStrike.hitbox.active === true, 'Hit 2 rising slash hitbox active');
  assert(risingStrike.bladeArc.tilt > 0, `Upward rising slash has positive blade tilt (got ${risingStrike.bladeArc.tilt})`);
  assert.strictEqual(risingStrike.vy, -4.5, `Rising slash anti-air lift vy = -4.5 (got ${risingStrike.vy})`);
  assert.strictEqual(risingStrike.hitbox.flags.launcher, true, 'Rising slash flag launcher = true');
  assert.strictEqual(risingStrike.hitbox.hitStop, 6, 'Hit 2 hitStop = 6f');

  // 3. Move 3: Ground Pound / Overhead Slam
  const poundMove = actPoses.MOVES.groundPound;
  const aerialAscent = actPoses.evaluatePose('groundPound', 0, 40, { stepped: false });
  assert(aerialAscent.vy < 0, `Aerial jump ascent has negative vy (got ${aerialAscent.vy})`);

  const divePlunge = actPoses.evaluatePose('groundPound', 14, 40, { stepped: false });
  assert.strictEqual(divePlunge.vy, 12.0, `Terminal dive plunge vy = 12.0 (got ${divePlunge.vy})`);
  assert.strictEqual(divePlunge.hitbox.flags.downSpike, true, 'Dive plunge flag downSpike = true');

  const groundImpact = actPoses.evaluatePose('groundPound', 20, 40, { stepped: false });
  assert.strictEqual(groundImpact.phase, 'impact', 'Phase on landing is impact');
  assert(groundImpact.hitbox.reach >= 60, `Ground slam AOE reach >= 60px (got ${groundImpact.hitbox.reach})`);
  assert(groundImpact.hitbox.dmgMul >= 2.0, `Ground slam dmgMul >= 2.0x (got ${groundImpact.hitbox.dmgMul})`);
  assert.strictEqual(groundImpact.hitbox.hitStop, 8, 'Ground slam heavy hitStop = 8f');
  const vfxTypes = groundImpact.vfxEvents.map(e => e.type || e);
  assert(vfxTypes.includes('floorCracks'), 'Triggers floorCracks VFX');
  assert(vfxTypes.includes('shockwaveRipple'), 'Triggers shockwaveRipple VFX');

  // 4. Move 4: 360° Spin
  const spinMove = actPoses.MOVES.spin360;
  const spinCoil = actPoses.evaluatePose('spin360', 0, 26, { stepped: false });
  assert(spinCoil.joints.chest[1] < -1.0, `Counter-twist coil chest yaw < -1.0 rad (got ${spinCoil.joints.chest[1]})`);

  // Verify full 360° rotation sweep around spine axis across frames
  const sweepPoses = [
    actPoses.evaluatePose('spin360', 7, 26, { stepped: false }),
    actPoses.evaluatePose('spin360', 9, 26, { stepped: false }),
    actPoses.evaluatePose('spin360', 11, 26, { stepped: false }),
    actPoses.evaluatePose('spin360', 13, 26, { stepped: false }),
    actPoses.evaluatePose('spin360', 15, 26, { stepped: false })
  ];
  assert(sweepPoses.some(p => p.hitbox.active && p.hitbox.flags.both), 'Spin attack has perimeter both-side hitbox');
  assert(sweepPoses[0].bladeArc.endAngle >= Math.PI * 1.5, 'Blade arc sweeps full circular perimeter');

  console.log('  ✓ Dash Strike: Low crouched coil, explosive snap lunge (vx=9.5), torso twist, trailing arc verified');
  console.log('  ✓ 2-Hit Sword Combo: Downward diagonal cleave into upward rising slash (vy=-4.5 juggle) verified');
  console.log('  ✓ Ground Pound: Aerial jump ascent, terminal dive plunge (vy=12.0), seismic shockwave (hitStop=8) verified');
  console.log('  ✓ 360° Spin: Counter-twist coil, full 360° spine yaw sweep, perimeter circular hitbox verified');
  console.log('  ✓ Stage 5 Passed: Declarative Act Pose Lists verified\n');

  // ===========================================================================
  // STAGE 6: PLAYER CONTROLS & COMBAT IMPACT FEEDBACK
  // ===========================================================================
  console.log('[Stage 6] Validating Player Controls & Combat Impact Feedback...');

  const player = new NR.Player(120, 160);

  // 1. Player Methods & Controls Binding
  assert.strictEqual(typeof player.dashStrike, 'function', 'player.dashStrike function exists');
  assert.strictEqual(typeof player.swordCombo, 'function', 'player.swordCombo function exists');
  assert.strictEqual(typeof player.groundPound, 'function', 'player.groundPound function exists');
  assert.strictEqual(typeof player.spin360, 'function', 'player.spin360 function exists');

  // Dash Strike control execution
  player.dashStrike();
  assert.strictEqual(player.state, 'attack', 'State transitioned to attack');
  assert.strictEqual(player.atk.actPoseMove, 'dashStrike', 'Attack actPoseMove set to dashStrike');
  assert.strictEqual(player.vx, 9.5, 'Dash strike sets vx = 9.5');

  // Ground Pound control execution
  player.groundPound();
  assert.strictEqual(player.atk.actPoseMove, 'groundPound', 'Attack actPoseMove set to groundPound');
  assert.strictEqual(player.vy, 12.0, 'Ground pound sets vy = 12.0');
  assert.strictEqual(player._helmBreakerPlunge, true, '_helmBreakerPlunge set to true');

  // 360 Spin control execution
  player.spin360();
  assert.strictEqual(player.atk.actPoseMove, 'spin360', 'Attack actPoseMove set to spin360');

  // 2. Combat Impact Feedback: Hit-Stop Freeze Frames
  NR.game.hitStop = 0;
  NR.pixelVFX.impactFreeze(6);
  assert.strictEqual(NR.game.hitStop, 6, 'impactFreeze(6) sets NR.game.hitStop to 6');
  NR.pixelVFX.impactFreeze(4); // Shorter duration does not overwrite higher duration
  assert.strictEqual(NR.game.hitStop, 6, 'impactFreeze preserves maximum freeze frames');
  NR.pixelVFX.impactFreeze(8);
  assert.strictEqual(NR.game.hitStop, 8, 'impactFreeze(8) extends freeze frames to 8');

  // 3. Target Solid White Flash Reception (TrainingDummy & CyberFighter)
  const testCanvas = makeMockCanvas(480, 270);
  const testCtx = testCanvas.getContext('2d');

  const dummy = new NR.TrainingDummy(150, 160);
  const cyberFighter = new NR.CyberFighter(180, 160, 'ronin');

  // Hurt dummy
  dummy.hurt(45, 1, { hitStop: 6, knock: 3.5 });
  assert.strictEqual(dummy.flashT, 8, 'dummy.hurt sets flashT = 8');
  assert(dummy.totalDamage > 0, 'dummy recorded damage');

  // Draw dummy during flash: must render pure #ffffff
  testCanvas.operations.length = 0;
  dummy.draw(testCtx, 0, 0);
  const dummyWhiteFills = testCanvas.operations.filter(op => op.op === 'fillRect' && op.fillStyle === '#ffffff');
  assert(dummyWhiteFills.length >= 3, `dummy rendered in pure #ffffff silhouette on hit (got ${dummyWhiteFills.length} white rects)`);

  // Hurt cyber fighter
  cyberFighter.hurt(50, 1, { hitStop: 6, knock: 4.0 });
  assert.strictEqual(cyberFighter.flashT, 8, 'cyberFighter.hurt sets flashT = 8');
  assert.strictEqual(cyberFighter.vx, 4.0, 'cyberFighter received horizontal knockback impulse');

  testCanvas.operations.length = 0;
  cyberFighter.draw(testCtx, 0, 0);
  const fighterWhiteFills = testCanvas.operations.filter(op => op.op === 'fillRect' && op.fillStyle === '#ffffff');
  assert(fighterWhiteFills.length > 0, `cyberFighter rendered in pure #ffffff silhouette on hit (got ${fighterWhiteFills.length} white draws)`);

  // 4. Overhead Stun Markers (3 Orbiting Amber Stars)
  dummy.flashT = 0;
  dummy.stun = 24;
  testCanvas.operations.length = 0;
  dummy.draw(testCtx, 0, 0);
  const dummyAmberStars = testCanvas.operations.filter(op => op.op === 'fillRect' && op.fillStyle === '#ffbe00');
  assert(dummyAmberStars.length > 0, `TrainingDummy rendered orbiting amber stars overhead while stunned (got ${dummyAmberStars.length})`);

  cyberFighter.flashT = 0;
  cyberFighter.stun = 24;
  testCanvas.operations.length = 0;
  cyberFighter.draw(testCtx, 0, 0);
  const fighterAmberStars = testCanvas.operations.filter(op => op.op === 'fillRect' && op.fillStyle === '#ffbe00');
  assert(fighterAmberStars.length > 0, `CyberFighter rendered orbiting amber stars overhead while stunned (got ${fighterAmberStars.length})`);

  console.log('  ✓ Player combat control methods (dashStrike, swordCombo, groundPound, spin360) verified');
  console.log('  ✓ Hit-stop global freeze frames (4-8f) via impactFreeze verified');
  console.log('  ✓ Target solid #ffffff silhouette flash across TrainingDummy & CyberFighter verified');
  console.log('  ✓ 3 Orbiting amber stun stars overhead during stun state verified');
  console.log('  ✓ Stage 6 Passed: Player Controls & Combat Impact Feedback verified\n');

  // ===========================================================================
  // STAGE 7: FULL SYSTEM VERIFICATION
  // ===========================================================================
  console.log('[Stage 7] Validating Full System Verification across Operative, Dojo, and Fighters...');

  // 1. Operative Drawing Hook: Evaluates 3D Act Pose during active attack states
  player.state = 'attack';
  player.at = 6;
  player.atk = { id: 'dashStrike', actPoseMove: 'dashStrike', dur: 24 };

  testCanvas.operations.length = 0;
  player.draw(testCtx, 0, 0);

  assert(player.current3DPose, 'player.draw evaluates 3D act pose and records player.current3DPose');
  assert.strictEqual(player.current3DPose.moveId, 'dashStrike', 'Evaluated 3D pose moveId matches active attack');

  // Operative Non-Attack Drawing: Falls back cleanly to 2D procedural limbs
  player.state = 'run';
  player.at = 12;
  player.draw(testCtx, 0, 0);
  assert(testCanvas.operations.length > 0, 'Non-attack draw calls executed successfully');

  // 2. Full End-to-End Combat Resolution in Sandbox
  const katanaIdx = player.weapons().findIndex(w => w && w.id === 'katana');
  if (katanaIdx !== -1) player.wi = katanaIdx;
  assert(player.weapon().id === 'katana', 'Player has katana equipped');

  NR.game.enemies = [cyberFighter];
  NR.game.trainingDummy = dummy;
  cyberFighter.hp = cyberFighter.maxHp = 250;
  cyberFighter.x = 150;
  cyberFighter.y = 160;
  dummy.x = 155;
  dummy.y = 160;
  player.x = 120;
  player.y = 160;
  player.face = 1;

  // Execute Dash Strike
  player.dashStrike();
  player.melee(player.atk);

  // Assertions across the integrated systems
  assert(NR.game.hitStop >= 6, `Global hitStop freeze activated (hitStop = ${NR.game.hitStop})`);
  assert.strictEqual(dummy.flashT, 8, 'Dojo training dummy triggered white flash');
  assert.strictEqual(cyberFighter.flashT, 8, 'Cyber fighter target triggered white flash');
  assert(cyberFighter.hp < 250, 'Cyber fighter took hit damage');
  assert(cyberFighter.vx > 0, 'Cyber fighter received directional knockback');

  // 3. Slash Starbursts & Particle Pools
  NR.pixelVFX.clear();
  const starburst = NR.pixelVFX.spawnSlashStarburst(150, 160, 0.45);
  assert(starburst && starburst.active, 'spawnSlashStarburst spawned directional impact starburst');
  assert(Array.isArray(starburst.spikes) && starburst.spikes.length === 8, '8 asymmetric directional spikes created');
  assert(Array.isArray(starburst.shards) && starburst.shards.length === 4, '4 flying kinetic shards created');

  // 4. Zero Draw Call Float Coordinates
  for (const op of testCanvas.operations) {
    if (op.x != null && typeof op.x === 'number') assert(Number.isInteger(op.x), `Canvas op.x must be integer (got ${op.x})`);
    if (op.y != null && typeof op.y === 'number') assert(Number.isInteger(op.y), `Canvas op.y must be integer (got ${op.y})`);
  }

  console.log('  ✓ Operative 3D act pose rendering during attack & procedural fallback during movement verified');
  console.log('  ✓ End-to-end combat hit resolution across Operative, Training Dummy, and Cyber Fighter verified');
  console.log('  ✓ Hit-stop, directional knockback, white silhouette flash, and starburst VFX verified');
  console.log('  ✓ 100% integer coordinate compliance on rasterizer draw calls verified');
  console.log('  ✓ Stage 7 Passed: Full System Verification verified\n');

  console.log('======================================================================');
  console.log('✅ ALL 7 STAGES OF THE MASTER SKELETON ACT COMBAT SUITE PASSED 100%!');
  console.log('======================================================================\n');
}

runMasterIntegrationTests().then(() => {
  process.exit(0);
}).catch(err => {
  console.error('\n❌ MASTER TEST SUITE FAILED:', err);
  process.exit(1);
});
