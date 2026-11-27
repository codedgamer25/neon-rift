/**
 * NEON RIFT — 3D Skeleton Anatomy & 2D Pixel Projection Engine (assets/skeleton.js)
 * 
 * Implements:
 * 1. 14-bone hierarchical skeleton tree with strictly invariant fixed bone lengths:
 *    - pelvis (root), spine, chest, head sphere, L/R clavicle sockets, upper arms,
 *      forearms, hands, weapon mount, pelvic sockets, thighs, calves, feet.
 * 2. 3D spatial rotation (pitch, yaw, roll) with orthogonal Forward Kinematics (FK) solver.
 * 3. Z-depth sorting (Painter's algorithm via primitive midpoint depth) allowing seamless
 *    limb and weapon occlusion during 3D movements and 360° yaw rotations.
 * 4. 2D side-profile pixel projection rasterizer with directional cel-shading light vector
 *    normalize([-0.4, -0.8, 0.5]) into a 3-tier palette (highlight, midtone, shadow).
 * 5. 1px dark ink outline dilation (8-way cardinal/diagonal dilation with silhouette fill).
 * 6. Stepped 12 fps keyframe holds (5 ticks hold at 60 fps) decoupled from 60 fps VFX.
 * 7. Dual namespace exposure (window.NR.skeleton & window.NR.skeleton3D) with Node ESM & CommonJS compatibility.
 */

(function () {
  'use strict';

  // Environment detection
  const root = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : {});
  root.NR = root.NR || {};
  const NR = root.NR;

  // 1. BONE DEFINITIONS WITH STRICT FIXED LENGTHS & CAPSULE RADII
  const BONES = {
    pelvis:       { id: 'pelvis',       parent: null,          len: 0.0,  length: 0.0,  offset: [0, 0, 0],         r: [3.5, 3.5], radii: [3.5, 3.5], col: 'coatD', color: 'coatD' },
    spine:        { id: 'spine',        parent: 'pelvis',      len: 4.0,  length: 4.0,  offset: [0, -2.0, 0],      r: [3.0, 2.5], radii: [3.0, 2.5], col: 'coat',  color: 'coat' },
    chest:        { id: 'chest',        parent: 'spine',       len: 4.0,  length: 4.0,  offset: [0, -4.0, 0],      r: [4.0, 3.5], radii: [4.0, 3.5], col: 'coat',  color: 'coat' },
    head:         { id: 'head',         parent: 'chest',       len: 5.5,  length: 5.5,  offset: [0, -4.0, 0],      r: [4.5, 4.5], radii: [4.5, 4.5], col: 'hair',  color: 'hair', isSphere: true },
    shoulder_L:   { id: 'shoulder_L',   parent: 'chest',       len: 0.0,  length: 0.0,  offset: [-2.5, -2.0, 1.2], r: [1.8, 1.8], radii: [1.8, 1.8], col: 'coatL', color: 'coatL' },
    upper_arm_L:  { id: 'upper_arm_L',  parent: 'shoulder_L',  len: 5.0,  length: 5.0,  offset: [0, 0, 0],         r: [2.4, 2.0], radii: [2.4, 2.0], col: 'coatL', color: 'coatL' },
    forearm_L:    { id: 'forearm_L',    parent: 'upper_arm_L', len: 5.0,  length: 5.0,  offset: [0, 5.0, 0],       r: [2.0, 1.6], radii: [2.0, 1.6], col: 'coat',  color: 'coat' },
    hand_L:       { id: 'hand_L',       parent: 'forearm_L',   len: 2.0,  length: 2.0,  offset: [0, 5.0, 0],       r: [1.5, 1.5], radii: [1.5, 1.5], col: 'skin',  color: 'skin' },
    shoulder_R:   { id: 'shoulder_R',   parent: 'chest',       len: 0.0,  length: 0.0,  offset: [2.5, -2.0, -1.2], r: [1.8, 1.8], radii: [1.8, 1.8], col: 'coatD', color: 'coatD' },
    upper_arm_R:  { id: 'upper_arm_R',  parent: 'shoulder_R',  len: 5.0,  length: 5.0,  offset: [0, 0, 0],         r: [2.4, 2.0], radii: [2.4, 2.0], col: 'coatD', color: 'coatD' },
    forearm_R:    { id: 'forearm_R',    parent: 'upper_arm_R', len: 5.0,  length: 5.0,  offset: [0, 5.0, 0],       r: [2.0, 1.6], radii: [2.0, 1.6], col: 'coatD', color: 'coatD' },
    hand_R:       { id: 'hand_R',       parent: 'forearm_R',   len: 2.0,  length: 2.0,  offset: [0, 5.0, 0],       r: [1.5, 1.5], radii: [1.5, 1.5], col: 'skin',  color: 'skin' },
    weapon_mount: { id: 'weapon_mount', parent: 'hand_R',      len: 16.0, length: 16.0, offset: [0, 0, 0],         r: [1.5, 0.5], radii: [1.5, 0.5], col: 'blade', color: 'blade', isWeapon: true },
    hip_L:        { id: 'hip_L',        parent: 'pelvis',      len: 0.0,  length: 0.0,  offset: [-2.0, 1.0, 1.0],  r: [2.5, 2.5], radii: [2.5, 2.5], col: 'coatL', color: 'coatL' },
    thigh_L:      { id: 'thigh_L',      parent: 'hip_L',       len: 6.0,  length: 6.0,  offset: [0, 0, 0],         r: [3.2, 2.6], radii: [3.2, 2.6], col: 'coatL', color: 'coatL' },
    calf_L:       { id: 'calf_L',       parent: 'thigh_L',     len: 6.0,  length: 6.0,  offset: [0, 6.0, 0],       r: [2.6, 2.0], radii: [2.6, 2.0], col: 'metal', color: 'metal' },
    foot_L:       { id: 'foot_L',       parent: 'calf_L',      len: 3.0,  length: 3.0,  offset: [0, 6.0, 0],       r: [2.0, 1.5], radii: [2.0, 1.5], col: 'metalD',color: 'metalD' },
    hip_R:        { id: 'hip_R',        parent: 'pelvis',      len: 0.0,  length: 0.0,  offset: [2.0, 1.0, -1.0],  r: [2.5, 2.5], radii: [2.5, 2.5], col: 'coatD', color: 'coatD' },
    thigh_R:      { id: 'thigh_R',      parent: 'hip_R',       len: 6.0,  length: 6.0,  offset: [0, 0, 0],         r: [3.2, 2.6], radii: [3.2, 2.6], col: 'coatD', color: 'coatD' },
    calf_R:       { id: 'calf_R',       parent: 'thigh_R',     len: 6.0,  length: 6.0,  offset: [0, 6.0, 0],       r: [2.6, 2.0], radii: [2.6, 2.0], col: 'coatD', color: 'coatD' },
    foot_R:       { id: 'foot_R',       parent: 'calf_R',      len: 3.0,  length: 3.0,  offset: [0, 6.0, 0],       r: [2.0, 1.5], radii: [2.0, 1.5], col: 'metalD',color: 'metalD' }
  };

  const BONE_DEFINITIONS = Object.values(BONES);

  // Default Retro Cyberpunk Palette
  const DEFAULT_PALETTE = {
    coat: '#00f0ff',
    coatL: '#80f7ff',
    coatD: '#0088aa',
    hair: '#ff007f',
    hairL: '#ff66b2',
    hairD: '#aa0055',
    skin: '#ffe0bd',
    skinL: '#ffffff',
    skinD: '#d4a373',
    blade: '#00f0ff',
    bladeL: '#ffffff',
    bladeD: '#0088aa',
    metal: '#708090',
    metalL: '#a0b0c0',
    metalD: '#405060',
    ink: '#07040f',
    wht: '#ffffff'
  };

  // 2. 3D MATRIX MATH & FORWARD KINEMATICS
  function mat3Identity() {
    return [
      1, 0, 0,
      0, 1, 0,
      0, 0, 1
    ];
  }

  function mat3Mul(a, b) {
    const out = new Float32Array(9);
    for (let r = 0; r < 3; r++) {
      const r3 = r * 3;
      for (let c = 0; c < 3; c++) {
        out[r3 + c] =
          a[r3 + 0] * b[0 + c] +
          a[r3 + 1] * b[3 + c] +
          a[r3 + 2] * b[6 + c];
      }
    }
    return out;
  }

  function mat3FromEuler(pitch = 0, yaw = 0, roll = 0) {
    const cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0);
    const cy = Math.cos(yaw || 0),   sy = Math.sin(yaw || 0);
    const cr = Math.cos(roll || 0),  sr = Math.sin(roll || 0);

    // Ry(yaw) * Rx(pitch) * Rz(roll)
    return [
      cy * cr + sy * sp * sr, -cy * sr + sy * sp * cr, sy * cp,
      cp * sr,                 cp * cr,                -sp,
     -sy * cr + cy * sp * sr,  sy * sr + cy * sp * cr, cy * cp
    ];
  }

  function mat3MulVec(m, v) {
    return [
      m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
      m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
      m[6] * v[0] + m[7] * v[1] + m[8] * v[2]
    ];
  }

  /**
   * Forward Kinematics (FK) Solver:
   * Traverses the hierarchical tree and computes 3D world transforms and start/end coordinates.
   * Bone lengths are strictly invariant across any combination of 3D rotations.
   */
  function solveFK(pose = {}) {
    const worldJoints = {};

    let rootPos = pose.root || pose.rootPos || [24, 21, 0];
    if (!Array.isArray(rootPos)) {
      rootPos = [
        rootPos.x != null ? rootPos.x : 24,
        rootPos.y != null ? rootPos.y : 21,
        rootPos.z != null ? rootPos.z : 0
      ];
    }

    let rootRot = pose.rootRot || pose.rotation || pose.rot || [0, 0, 0];
    if (!Array.isArray(rootRot)) {
      rootRot = [
        rootRot.pitch || rootRot.x || 0,
        rootRot.yaw || rootRot.y || 0,
        rootRot.roll || rootRot.z || 0
      ];
    }
    const rootMat = mat3FromEuler(rootRot[0], rootRot[1], rootRot[2]);

    for (const def of BONE_DEFINITIONS) {
      const name = def.id;
      let localRot = [0, 0, 0];
      if (pose.joints && pose.joints[name] !== undefined) {
        localRot = pose.joints[name];
      } else if (pose[name] !== undefined) {
        localRot = pose[name];
      }
      if (!Array.isArray(localRot)) {
        localRot = [
          localRot.pitch || localRot.x || 0,
          localRot.yaw || localRot.y || 0,
          localRot.roll || localRot.z || 0
        ];
      }

      const rMat = mat3FromEuler(localRot[0], localRot[1], localRot[2]);

      let worldMat, startPos;
      if (!def.parent) {
        worldMat = mat3Mul(rootMat, rMat);
        const rotatedOffset = mat3MulVec(rootMat, def.offset);
        startPos = [
          rootPos[0] + rotatedOffset[0],
          rootPos[1] + rotatedOffset[1],
          rootPos[2] + rotatedOffset[2]
        ];
      } else {
        const parentJoint = worldJoints[def.parent];
        worldMat = mat3Mul(parentJoint.worldMat, rMat);
        const rotatedOffset = mat3MulVec(parentJoint.worldMat, def.offset);
        startPos = [
          parentJoint.endPos[0] + rotatedOffset[0],
          parentJoint.endPos[1] + rotatedOffset[1],
          parentJoint.endPos[2] + rotatedOffset[2]
        ];
      }

      const rotatedLen = mat3MulVec(worldMat, [0, def.len, 0]);
      const endPos = [
        startPos[0] + rotatedLen[0],
        startPos[1] + rotatedLen[1],
        startPos[2] + rotatedLen[2]
      ];

      worldJoints[name] = {
        id: name,
        name,
        startPos,
        endPos,
        worldMat,
        zMid: def.isSphere ? startPos[2] : (startPos[2] + endPos[2]) * 0.5,
        length: def.len,
        len: def.len,
        def
      };
    }

    return worldJoints;
  }

  // 3. DIRECTIONAL CEL-SHADING LIGHT VECTOR
  const RAW_LIGHT = [-0.4, -0.8, 0.5];
  const LIGHT_MAG = Math.hypot(RAW_LIGHT[0], RAW_LIGHT[1], RAW_LIGHT[2]);
  const LIGHT_DIR = [RAW_LIGHT[0] / LIGHT_MAG, RAW_LIGHT[1] / LIGHT_MAG, RAW_LIGHT[2] / LIGHT_MAG];

  function getCelTone(colorKey, dot, zMid, pal) {
    const Az = Math.max(0.6, Math.min(1.0, 0.8 + 0.2 * (zMid / 4)));
    const score = dot * Az;

    // 3-Tier Cel-Shading Palette Selection
    if (score > 0.35) {
      return {
        tier: 'highlight',
        score,
        color: pal[colorKey + 'L'] || pal.wht || '#ffffff'
      };
    }
    if (score >= -0.1) {
      return {
        tier: 'midtone',
        score,
        color: pal[colorKey] || pal.coat || '#00f0ff'
      };
    }
    return {
      tier: 'shadow',
      score,
      color: pal[colorKey + 'D'] || pal.coatD || '#0088aa'
    };
  }

  // 4. 2D PIXEL PROJECTION & RASTERIZER WITH Z-DEPTH SORTING
  function rasterizeSkeleton(ctx, worldJoints, pal = DEFAULT_PALETTE, options = {}) {
    // Z-Depth sorting via Painter's algorithm (ascending zMid: background drawn first, foreground on top)
    const prims = Object.values(worldJoints).sort((a, b) => {
      if (Math.abs(a.zMid - b.zMid) > 1e-4) {
        return a.zMid - b.zMid;
      }
      return a.def.id.localeCompare(b.def.id);
    });

    for (const p of prims) {
      const def = p.def;
      const x1 = Math.round(p.startPos[0]);
      const y1 = Math.round(p.startPos[1]);
      const x2 = Math.round(p.endPos[0]);
      const y2 = Math.round(p.endPos[1]);

      // Directional shading calculation
      let dot = 0;
      if (def.isSphere) {
        // Sphere normal motivated toward light and camera
        dot = 0.3 * LIGHT_DIR[0] + (-0.7) * LIGHT_DIR[1] + 0.65 * LIGHT_DIR[2];
      } else {
        const dx = p.endPos[0] - p.startPos[0];
        const dy = p.endPos[1] - p.startPos[1];
        const segLen2D = Math.hypot(dx, dy) || 1;
        const nx2D = -dy / segLen2D;
        const ny2D = dx / segLen2D;
        const nz = 0.5;
        const nLen = Math.hypot(nx2D, ny2D, nz);
        dot = (nx2D / nLen) * LIGHT_DIR[0] + (ny2D / nLen) * LIGHT_DIR[1] + (nz / nLen) * LIGHT_DIR[2];
      }

      const cel = getCelTone(def.col, dot, p.zMid, pal);

      if (def.isSphere) {
        // Head / Cranium Sphere
        ctx.fillStyle = cel.color;
        ctx.beginPath();
        ctx.arc(x1, y1, def.r[0], 0, Math.PI * 2);
        ctx.fill();

        // Cyber Visor accent
        ctx.fillStyle = pal.bladeL || pal.wht || '#ffffff';
        ctx.fillRect(x1 - 2, y1 - 1, 4, 2);
      } else if (def.isWeapon) {
        // Katana Blade Segment
        ctx.strokeStyle = cel.color;
        ctx.lineWidth = Math.max(1, Math.round(def.r[0]));
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Sharp reflective edge highlight
        ctx.strokeStyle = pal.wht || '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Hilt guard (Tsuba)
        ctx.fillStyle = pal.metal || '#708090';
        ctx.fillRect(x1 - 1, y1 - 1, 3, 3);
      } else if (def.len > 0) {
        // Volumetric Bone Capsule
        ctx.strokeStyle = cel.color;
        const width = Math.max(1, Math.round(def.r[0] + def.r[1]));
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Joint sphere volume for prominent limbs
        if (def.r[0] > 1.8) {
          ctx.fillStyle = cel.color;
          ctx.beginPath();
          ctx.arc(x1, y1, def.r[0] * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // 5. 1PX DARK INK OUTLINE DILATION
  function makeCanvas(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    // Headless mock canvas fallback
    return {
      width: w,
      height: h,
      style: {},
      getContext: () => ({
        canvas: { width: w, height: h },
        fillRect() {}, strokeRect() {}, clearRect() {}, drawImage() {},
        beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, arc() {},
        stroke() {}, fill() {}, save() {}, restore() {}, translate() {}, scale() {},
        globalCompositeOperation: 'source-over',
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        lineCap: 'round'
      })
    };
  }

  function createOutline(srcCanvas, inkColor = '#07040f', thickness = 1) {
    const w = srcCanvas.width + thickness * 2;
    const h = srcCanvas.height + thickness * 2;
    const outCanvas = makeCanvas(w, h);
    const octx = outCanvas.getContext('2d');

    // 8-way dilation across cardinal and diagonal axes
    for (let dy = -thickness; dy <= thickness; dy++) {
      for (let dx = -thickness; dx <= thickness; dx++) {
        if (dx !== 0 || dy !== 0) {
          octx.drawImage(srcCanvas, thickness + dx, thickness + dy);
        }
      }
    }

    // Fill dilated mask with ink
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = inkColor;
    octx.fillRect(0, 0, w, h);

    // Composite core sprite on top
    octx.globalCompositeOperation = 'source-over';
    octx.drawImage(srcCanvas, thickness, thickness);

    return outCanvas;
  }

  /**
   * High-Level Pose Rasterization:
   * Takes solved skeleton or pose data, renders cel-shaded pass, dilates 1px ink outline,
   * and composites to target context or offscreen sprite.
   */
  function rasterizePose(ctx, solvedSkeletonOrPose, options = {}) {
    const pal = options.palette || options.pal || DEFAULT_PALETTE;
    const width = options.width || 48;
    const height = options.height || 44;
    const ox = options.ox != null ? options.ox : 24;
    const oy = options.oy != null ? options.oy : 34;

    let solved = solvedSkeletonOrPose;
    if (!solved || !solved.pelvis) {
      solved = solveFK(solvedSkeletonOrPose || {});
    }

    const offscreen = makeCanvas(width, height);
    const octx = offscreen.getContext('2d');
    rasterizeSkeleton(octx, solved, pal, options);

    let finalCanvas = offscreen;
    let finalOx = ox;
    let finalOy = oy;

    if (options.outline !== false) {
      const inkColor = options.ink || pal.ink || '#07040f';
      finalCanvas = createOutline(offscreen, inkColor, 1);
      finalOx += 1;
      finalOy += 1;
    }

    if (ctx) {
      const x = options.x != null ? options.x : 0;
      const y = options.y != null ? options.y : 0;
      const facing = options.facing != null ? options.facing : 1;

      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      if (facing < 0) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(finalCanvas, -finalOx, -finalOy);
      ctx.restore();
    }

    return {
      canvas: finalCanvas,
      offscreen,
      solved,
      width: finalCanvas.width,
      height: finalCanvas.height
    };
  }

  // 6. STEPPED 12 FPS KEYFRAME HOLDS DECOUPLED FROM 60 FPS
  const STEPPED_TICKS = 5; // 60 fps / 5 = 12 fps
  const FRAME_RATE = 12;

  function getSteppedTick(at, holdTicks = STEPPED_TICKS) {
    return Math.floor((at || 0) / holdTicks) * holdTicks;
  }

  function isSteppedKeyframe(at, holdTicks = STEPPED_TICKS) {
    return ((at || 0) % holdTicks) === 0;
  }

  // Cached stepped pose renderer
  const poseCache = new Map();

  function renderSteppedPose(ctx, poseEvaluator, currentTick, options = {}) {
    const holdTicks = options.holdTicks || STEPPED_TICKS;
    const steppedTick = getSteppedTick(currentTick, holdTicks);
    const cacheKey = (options.moveId || 'pose') + '_' + steppedTick + '_' + (options.facing || 1);

    let cached = poseCache.get(cacheKey);
    if (!cached || options.noCache) {
      const pose = typeof poseEvaluator === 'function' ? poseEvaluator(steppedTick) : poseEvaluator;
      cached = rasterizePose(null, pose, options);
      if (!options.noCache) {
        poseCache.set(cacheKey, cached);
        if (poseCache.size > 200) {
          const firstKey = poseCache.keys().next().value;
          poseCache.delete(firstKey);
        }
      }
    }

    if (ctx && cached && cached.canvas) {
      const x = options.x != null ? options.x : 0;
      const y = options.y != null ? options.y : 0;
      const facing = options.facing != null ? options.facing : 1;
      const ox = (options.ox != null ? options.ox : 24) + (options.outline !== false ? 1 : 0);
      const oy = (options.oy != null ? options.oy : 34) + (options.outline !== false ? 1 : 0);

      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      if (facing < 0) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(cached.canvas, -ox, -oy);
      ctx.restore();
    }

    return cached;
  }

  // 7. MODULE EXPOSURE & API DEFINITION
  const skeleton = {
    BONE_DEFINITIONS,
    BONES,
    DEFAULT_PALETTE,
    LIGHT_DIR,
    STEPPED_TICKS,
    FRAME_RATE,
    solveFK,
    rasterizeSkeleton,
    rasterizePose,
    renderSteppedPose,
    getSteppedTick,
    isSteppedKeyframe,
    createOutline,
    getCelTone,
    mat3Identity,
    mat3Mul,
    mat3FromEuler,
    mat3MulVec
  };

  // Expose globally on NR
  NR.skeleton = skeleton;
  NR.skeleton3D = skeleton;

  // Node CommonJS / ESM interop
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = skeleton;
  }
})();
