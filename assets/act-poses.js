/**
 * NEON RIFT — Declarative Act Pose Lists & 4 Core Sword Movements (Milestone M2)
 * File: assets/act-poses.js
 *
 * Implements:
 * 1. Declarative timestamped 3D pose list schema for the 14 bones + root offset,
 *    hold ticks (12 fps stepped pacing), active hitbox intervals, and VFX trigger hooks.
 * 2. The 4 Core Movements:
 *    - Dash Strike: Low crouched coil (anticipation hold, root drop +8px, saya grip),
 *      explosive snap lunge (vx = face * 9.5), chest yaw twist (+65°), trailing slash arc.
 *    - 2-Hit Sword Combo: Hit 1 downward diagonal cleave (kesa-giri) linking into
 *      Hit 2 coiled upward rising slash (kiri-age, vy = -4.5 anti-air juggle).
 *    - Ground Pound / Overhead Slam: Two-handed aerial weapon hold leaping downward into
 *      terminal dive plunge (vy = 12.0) and seismic ground slam impact.
 *    - 360° Spin: Full yaw rotation around spine axis (0° -> 90° -> 180° -> 270° -> 360°)
 *      sweeping blade in circular perimeter with radial knockback.
 * 3. Pose evaluator evaluatePose(moveId, currentTick, totalDur) providing stepped 12 fps
 *    keyframe holds or outExpo snap strike transitions.
 * 4. Dual exposure under window.NR.actPoses and Node ESM/CommonJS support.
 */

(function () {
  'use strict';

  // Environment detection
  const root = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : {});
  root.NR = root.NR || {};
  const NR = root.NR;

  const STEPPED_TICKS = 5; // 60 fps / 5 = 12 fps stepped pacing
  const DEG2RAD = Math.PI / 180;

  // Easing functions
  function easeOutExpo(x) {
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
  }

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpAngle(a, b, t) {
    if (a == null && b == null) return 0;
    if (a == null) return b;
    if (b == null) return a;
    let diff = (b - a) % (Math.PI * 2);
    if (diff < -Math.PI) diff += Math.PI * 2;
    if (diff > Math.PI) diff -= Math.PI * 2;
    return a + diff * t;
  }

  function lerpRot3D(r1, r2, t) {
    r1 = r1 || [0, 0, 0];
    r2 = r2 || [0, 0, 0];
    const a1 = Array.isArray(r1) ? r1 : [r1.pitch || r1.x || 0, r1.yaw || r1.y || 0, r1.roll || r1.z || 0];
    const a2 = Array.isArray(r2) ? r2 : [r2.pitch || r2.x || 0, r2.yaw || r2.y || 0, r2.roll || r2.z || 0];
    return [
      lerpAngle(a1[0], a2[0], t),
      lerpAngle(a1[1], a2[1], t),
      lerpAngle(a1[2], a2[2], t)
    ];
  }

  // Neutral standing 14-bone joint map
  const NEUTRAL_JOINTS = {
    pelvis:       [0, 0, 0],
    spine:        [0, 0, 0],
    chest:        [0, 0, 0],
    head:         [0, 0, 0],
    shoulder_L:   [0, 0, 0],
    upper_arm_L:  [0.2, 0, -0.3],
    forearm_L:    [0.3, 0, -0.2],
    hand_L:       [0, 0, 0],
    shoulder_R:   [0, 0, 0],
    upper_arm_R:  [-0.2, 0, 0.3],
    forearm_R:    [0.4, 0, 0.2],
    hand_R:       [0, 0, 0],
    weapon_mount: [0.6, 0, -0.1],
    hip_L:        [0, 0, 0],
    thigh_L:      [0.1, 0, -0.1],
    calf_L:       [0.1, 0, 0],
    foot_L:       [0, 0, 0],
    hip_R:        [0, 0, 0],
    thigh_R:      [-0.1, 0, 0.1],
    calf_R:       [0.1, 0, 0],
    foot_R:       [0, 0, 0]
  };

  // Helper to clone joints dictionary
  function cloneJoints(source = NEUTRAL_JOINTS) {
    const copy = {};
    for (const k in source) {
      const v = source[k];
      copy[k] = Array.isArray(v) ? [v[0], v[1], v[2]] : [v.pitch || 0, v.yaw || 0, v.roll || 0];
    }
    return copy;
  }

  // =========================================================================
  // 1. DECLARATIVE 4 CORE SWORD MOVEMENTS
  // =========================================================================

  // MOVE 1: DASH STRIKE (Iaijutsu Lunge)
  // Total duration: 24 frames (~0.40s)
  const DASH_STRIKE_KEYFRAMES = [
    // 0: Anticipation - Low Crouched Coil
    {
      id: 'dash_coil',
      tick: 0,
      t: 0.0,
      holdTicks: 5,
      phase: 'anticipation',
      transition: 'hold',
      root: [-4, 8, 0],
      rotation: [0, -35 * DEG2RAD, 0], // Torso counter-yaw -35°
      vx: 0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [0.35, -35 * DEG2RAD, 0],
        spine:        [0.26, -35 * DEG2RAD, 0],
        chest:        [0.20, -35 * DEG2RAD, 0],
        head:         [-0.17, 30 * DEG2RAD, 0], // Eyes locked forward
        // Two-hand waist hold on saya
        shoulder_L:   [0, -20 * DEG2RAD, 0],
        upper_arm_L:  [0.5, -30 * DEG2RAD, -0.5],
        forearm_L:    [0.9, -15 * DEG2RAD, -0.4],
        hand_L:       [0.2, 0, 0],
        shoulder_R:   [0, -25 * DEG2RAD, 0],
        upper_arm_R:  [0.4, -35 * DEG2RAD, 0.4],
        forearm_R:    [0.85, -20 * DEG2RAD, 0.3],
        hand_R:       [0.3, 0, 0],
        weapon_mount: [0.15, -35 * DEG2RAD, -1.4], // Sheathed blade at hip
        // Deep crouch leg flexion
        thigh_L:      [0.8, -15 * DEG2RAD, -0.2],
        calf_L:       [-0.9, 0, 0],
        foot_L:       [0.1, 0, 0],
        thigh_R:      [0.9, -20 * DEG2RAD, 0.2],
        calf_R:       [-1.0, 0, 0],
        foot_R:       [0.1, 0, 0]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: [
        { type: 'glint', params: { x: -2, y: 4, name: 'iaiGlint' } },
        { type: 'dustPuff', params: { vx: -1.5, dir: -1 } }
      ]
    },

    // 7: Strike - Explosive Snap Lunge
    {
      id: 'dash_strike',
      tick: 7,
      t: 7 / 24,
      holdTicks: 4,
      phase: 'strike',
      transition: 'outExpo',
      root: [18, 2, 0],
      rotation: [0, 65 * DEG2RAD, 0], // Violent chest yaw +65°
      vx: 9.5, // Explosive forward impulse
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [0.10, 45 * DEG2RAD, 0],
        spine:        [0.05, 55 * DEG2RAD, 0],
        chest:        [0.0, 65 * DEG2RAD, 0], // Torso yaw twist +65°
        head:         [0.0, -25 * DEG2RAD, 0],
        // Lead arm snap draw extension
        shoulder_L:   [0, 20 * DEG2RAD, 0],
        upper_arm_L:  [-0.6, 20 * DEG2RAD, -0.6],
        forearm_L:    [-0.4, 10 * DEG2RAD, -0.4],
        hand_L:       [0, 0, 0],
        shoulder_R:   [0, 50 * DEG2RAD, 0],
        upper_arm_R:  [-0.1, 65 * DEG2RAD, 0.8],
        forearm_R:    [0.05, 65 * DEG2RAD, 0.6],
        hand_R:       [0, 0, 0],
        weapon_mount: [-0.2, 65 * DEG2RAD, 0.8], // Extended trailing horizontal blade
        // Extended stride
        thigh_L:      [0.6, 10 * DEG2RAD, -0.1],
        calf_L:       [-0.4, 0, 0],
        foot_L:       [0, 0, 0],
        thigh_R:      [-0.5, 20 * DEG2RAD, 0.1],
        calf_R:       [0.3, 0, 0],
        foot_R:       [0.2, 0, 0]
      },
      hitbox: {
        active: true,
        offset: [28, -6, 0],
        size: [56, 24, 20],
        reach: 56,
        dmgMul: 1.4,
        knockback: [6.5, -1.2],
        hitStop: 6,
        flags: { lunge: 9.5 }
      },
      bladeArc: {
        active: true,
        startAngle: -0.4,
        endAngle: 0.35,
        radius: 52,
        width: 7,
        tilt: 0.15,
        squash: 0.52,
        colCore: '#ffffff',
        colEdge: '#00f0ff'
      },
      vfxEvents: [
        { type: 'slashArc', params: { radius: 52, squash: 0.52, col: '#00f0ff' } },
        { type: 'afterimage', params: { count: 3 } }
      ]
    },

    // 12: Follow-Through - Decelerating Overshoot
    {
      id: 'dash_follow',
      tick: 12,
      t: 12 / 24,
      holdTicks: 5,
      phase: 'followThrough',
      transition: 'smooth',
      root: [24, 0, 0],
      rotation: [0, 80 * DEG2RAD, 0], // Overshoot to +80°
      vx: 3.2,
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [0.05, 60 * DEG2RAD, 0],
        spine:        [0.02, 70 * DEG2RAD, 0],
        chest:        [0.0, 80 * DEG2RAD, 0],
        head:         [0.0, -35 * DEG2RAD, 0],
        shoulder_R:   [0, 70 * DEG2RAD, 0],
        upper_arm_R:  [-0.3, 80 * DEG2RAD, 1.0],
        forearm_R:    [-0.1, 80 * DEG2RAD, 0.7],
        weapon_mount: [-0.4, 80 * DEG2RAD, 1.1],
        thigh_L:      [0.4, 15 * DEG2RAD, 0],
        calf_L:       [-0.2, 0, 0],
        thigh_R:      [-0.4, 20 * DEG2RAD, 0],
        calf_R:       [0.2, 0, 0]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: [
        { type: 'sparks', params: { count: 5 } }
      ]
    },

    // 18: Recovery - Reseat to Combat Neutral
    {
      id: 'dash_recover',
      tick: 18,
      t: 18 / 24,
      holdTicks: 6,
      phase: 'recovery',
      transition: 'smooth',
      root: [10, 0, 0],
      rotation: [0, 15 * DEG2RAD, 0],
      vx: 0.5,
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [0, 10 * DEG2RAD, 0],
        spine:        [0, 10 * DEG2RAD, 0],
        chest:        [0, 15 * DEG2RAD, 0],
        head:         [0, 0, 0],
        weapon_mount: [0.5, 10 * DEG2RAD, -0.2]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    }
  ];

  // MOVE 2: 2-HIT SWORD COMBO (Kesa-Giri Cleave + Kiri-Age Rising Slash)
  // Hit 1: Downward Diagonal Cleave (18 frames)
  const SWORD_COMBO_HIT1_KEYFRAMES = [
    // 0: Anticipation - High Overhead Wind-Up
    {
      id: 'combo_h1_windup',
      tick: 0,
      t: 0.0,
      holdTicks: 5,
      phase: 'anticipation',
      transition: 'hold',
      root: [0, -3, 0],
      rotation: [-15 * DEG2RAD, -35 * DEG2RAD, 0],
      vx: 0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [0, -25 * DEG2RAD, 0],
        spine:        [-10 * DEG2RAD, -30 * DEG2RAD, 0],
        chest:        [-15 * DEG2RAD, -35 * DEG2RAD, 0],
        head:         [5 * DEG2RAD, 25 * DEG2RAD, 0],
        // Overhead blade hold
        shoulder_R:   [0, -20 * DEG2RAD, 0],
        upper_arm_R:  [-1.2, -30 * DEG2RAD, 0.4],
        forearm_R:    [-0.9, -20 * DEG2RAD, 0.3],
        weapon_mount: [-115 * DEG2RAD, -35 * DEG2RAD, 0.2],
        thigh_L:      [0.2, 0, 0],
        calf_L:       [-0.2, 0, 0],
        thigh_R:      [-0.1, 0, 0],
        calf_R:       [0.1, 0, 0]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: [{ type: 'glint', params: { name: 'tipGlint' } }]
    },

    // 5: Strike - Downward Diagonal Cleave (Kesa-Giri)
    {
      id: 'combo_h1_cleave',
      tick: 5,
      t: 5 / 18,
      holdTicks: 4,
      phase: 'strike',
      transition: 'outExpo',
      root: [8, 4, 0],
      rotation: [30 * DEG2RAD, 45 * DEG2RAD, 0],
      vx: 2.8,
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [15 * DEG2RAD, 35 * DEG2RAD, 0],
        spine:        [25 * DEG2RAD, 40 * DEG2RAD, 0],
        chest:        [30 * DEG2RAD, 45 * DEG2RAD, 0],
        head:         [-10 * DEG2RAD, -15 * DEG2RAD, 0],
        shoulder_R:   [0, 40 * DEG2RAD, 0],
        upper_arm_R:  [0.7, 45 * DEG2RAD, 0.5],
        forearm_R:    [0.9, 45 * DEG2RAD, 0.2],
        weapon_mount: [-45 * DEG2RAD, 45 * DEG2RAD, -0.6], // Cleaving diagonally downward
        thigh_L:      [0.5, 10 * DEG2RAD, 0],
        calf_L:       [-0.4, 0, 0],
        thigh_R:      [-0.3, 10 * DEG2RAD, 0],
        calf_R:       [0.2, 0, 0]
      },
      hitbox: {
        active: true,
        offset: [20, 0, 0],
        size: [42, 36, 20],
        reach: 42,
        dmgMul: 1.25,
        knockback: [4.0, 1.5],
        hitStop: 5,
        flags: { cleave: true }
      },
      bladeArc: {
        active: true,
        startAngle: -1.8,
        endAngle: 0.5,
        radius: 44,
        width: 6,
        tilt: -0.78,
        squash: 0.65,
        colCore: '#ffffff',
        colEdge: '#00f0ff'
      },
      vfxEvents: [{ type: 'slashArc', params: { radius: 44, tilt: -0.78 } }]
    },

    // 10: Follow-Through
    {
      id: 'combo_h1_follow',
      tick: 10,
      t: 10 / 18,
      holdTicks: 4,
      phase: 'followThrough',
      transition: 'smooth',
      root: [10, 5, 0],
      rotation: [35 * DEG2RAD, 50 * DEG2RAD, 0],
      vx: 0.8,
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [20 * DEG2RAD, 40 * DEG2RAD, 0],
        chest:        [35 * DEG2RAD, 50 * DEG2RAD, 0],
        weapon_mount: [-55 * DEG2RAD, 50 * DEG2RAD, -0.8]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    },

    // 14: Combo Link / Recovery
    {
      id: 'combo_h1_link',
      tick: 14,
      t: 14 / 18,
      holdTicks: 4,
      phase: 'recovery',
      transition: 'smooth',
      root: [6, 4, 0],
      rotation: [20 * DEG2RAD, 20 * DEG2RAD, 0],
      vx: 0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        chest: [20 * DEG2RAD, 20 * DEG2RAD, 0],
        weapon_mount: [-20 * DEG2RAD, 20 * DEG2RAD, -0.4]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    }
  ];

  // Hit 2: Coiled Upward Rising Slash (Kiri-Age, 20 frames)
  const SWORD_COMBO_HIT2_KEYFRAMES = [
    // 0: Anticipation - Low Knee Coil
    {
      id: 'combo_h2_coil',
      tick: 0,
      t: 0.0,
      holdTicks: 4,
      phase: 'anticipation',
      transition: 'hold',
      root: [2, 6, 0],
      rotation: [20 * DEG2RAD, -40 * DEG2RAD, 0],
      vx: 0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [15 * DEG2RAD, -30 * DEG2RAD, 0],
        chest:        [20 * DEG2RAD, -40 * DEG2RAD, 0],
        head:         [-10 * DEG2RAD, 35 * DEG2RAD, 0],
        weapon_mount: [-20 * DEG2RAD, -40 * DEG2RAD, -0.2], // Low hip hold
        thigh_L:      [0.7, -10 * DEG2RAD, 0],
        calf_L:       [-0.8, 0, 0],
        thigh_R:      [0.6, -15 * DEG2RAD, 0],
        calf_R:       [-0.7, 0, 0]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    },

    // 4: Strike - Upward Rising Slash (Kiri-Age anti-air launcher)
    {
      id: 'combo_h2_slash',
      tick: 4,
      t: 4 / 20,
      holdTicks: 5,
      phase: 'strike',
      transition: 'outExpo',
      root: [6, -6, 0],
      rotation: [-25 * DEG2RAD, 50 * DEG2RAD, 0],
      vx: 2.2,
      vy: -4.5, // Anti-air launch lift!
      joints: {
        ...cloneJoints(),
        pelvis:       [-15 * DEG2RAD, 40 * DEG2RAD, 0],
        spine:        [-20 * DEG2RAD, 45 * DEG2RAD, 0],
        chest:        [-25 * DEG2RAD, 50 * DEG2RAD, 0],
        head:         [15 * DEG2RAD, -20 * DEG2RAD, 0],
        shoulder_R:   [0, 45 * DEG2RAD, 0],
        upper_arm_R:  [-1.1, 50 * DEG2RAD, 0.4],
        forearm_R:    [-0.8, 50 * DEG2RAD, 0.2],
        weapon_mount: [75 * DEG2RAD, 50 * DEG2RAD, 0.5], // Rising vertical +75°
        thigh_L:      [-0.2, 10 * DEG2RAD, 0],
        calf_L:       [0.1, 0, 0],
        thigh_R:      [0.3, 10 * DEG2RAD, 0],
        calf_R:       [-0.2, 0, 0]
      },
      hitbox: {
        active: true,
        offset: [22, -12, 0],
        size: [44, 48, 20],
        reach: 44,
        dmgMul: 1.55,
        knockback: [4.8, -6.5],
        hitStop: 6,
        flags: { launcher: true, upknock: true }
      },
      bladeArc: {
        active: true,
        startAngle: 1.2,
        endAngle: -1.4,
        radius: 46,
        width: 6,
        tilt: 1.05,
        squash: 0.6,
        colCore: '#ffffff',
        colEdge: '#00f0ff'
      },
      vfxEvents: [
        { type: 'slashArc', params: { radius: 46, tilt: 1.05 } },
        { type: 'dustPuff', params: { vy: -1.0 } }
      ]
    },

    // 10: Follow-Through - Apex Hang
    {
      id: 'combo_h2_apex',
      tick: 10,
      t: 10 / 20,
      holdTicks: 5,
      phase: 'followThrough',
      transition: 'smooth',
      root: [6, -8, 0],
      rotation: [-20 * DEG2RAD, 55 * DEG2RAD, 0],
      vx: 0.8,
      vy: 0,
      joints: {
        ...cloneJoints(),
        chest:        [-20 * DEG2RAD, 55 * DEG2RAD, 0],
        weapon_mount: [85 * DEG2RAD, 55 * DEG2RAD, 0.6]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    },

    // 16: Recovery - Landing
    {
      id: 'combo_h2_land',
      tick: 16,
      t: 16 / 20,
      holdTicks: 4,
      phase: 'recovery',
      transition: 'smooth',
      root: [0, 0, 0],
      rotation: [0, 0, 0],
      vx: 0,
      vy: 0,
      joints: cloneJoints(),
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    }
  ];

  // Combined 2-Hit Sword Combo sequence (total: 38 frames)
  const SWORD_COMBO_KEYFRAMES = [
    ...SWORD_COMBO_HIT1_KEYFRAMES.map(k => ({ ...k, t: (k.tick) / 38 })),
    ...SWORD_COMBO_HIT2_KEYFRAMES.map(k => ({ ...k, tick: k.tick + 18, t: (k.tick + 18) / 38 }))
  ];

  // MOVE 3: GROUND POUND / OVERHEAD SLAM
  // Total duration: 40 frames
  const GROUND_POUND_KEYFRAMES = [
    // 0: Anticipation - Aerial Jump & Overhead Hold
    {
      id: 'ground_pound_jump',
      tick: 0,
      t: 0.0,
      holdTicks: 5,
      phase: 'anticipation',
      transition: 'hold',
      root: [0, -12, 0],
      rotation: [-20 * DEG2RAD, 0, 0], // Torso arched back -20°
      vx: 0,
      vy: -7.5,
      joints: {
        ...cloneJoints(),
        pelvis:       [-10 * DEG2RAD, 0, 0],
        spine:        [-15 * DEG2RAD, 0, 0],
        chest:        [-20 * DEG2RAD, 0, 0],
        head:         [15 * DEG2RAD, 0, 0],
        // Two-handed overhead blade hold
        shoulder_L:   [0, 0, 0],
        upper_arm_L:  [-1.4, 0, -0.4],
        forearm_L:    [-1.2, 0, -0.3],
        hand_L:       [0, 0, 0],
        shoulder_R:   [0, 0, 0],
        upper_arm_R:  [-1.4, 0, 0.4],
        forearm_R:    [-1.2, 0, 0.3],
        hand_R:       [0, 0, 0],
        weapon_mount: [-90 * DEG2RAD, 0, 0], // Locked vertically overhead
        // Legs tucked in jump
        thigh_L:      [0.8, 0, -0.2],
        calf_L:       [-1.2, 0, 0],
        thigh_R:      [0.8, 0, 0.2],
        calf_R:       [-1.2, 0, 0]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: [{ type: 'dustPuff', params: { vy: -1.5 } }]
    },

    // 10: Anticipation - Apex Hang & Inversion
    {
      id: 'ground_pound_apex',
      tick: 10,
      t: 10 / 40,
      holdTicks: 4,
      phase: 'anticipation',
      transition: 'hold',
      root: [0, -16, 0],
      rotation: [0, 0, 0],
      vx: 0,
      vy: 0, // Apex hang
      joints: {
        ...cloneJoints(),
        chest:        [0, 0, 0],
        weapon_mount: [90 * DEG2RAD, 0, 0] // Blade inverted 180° pointing straight down!
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: [{ type: 'glint', params: { name: 'apexCharge' } }]
    },

    // 14: Strike - Terminal Dive Plunge
    {
      id: 'ground_pound_dive',
      tick: 14,
      t: 14 / 40,
      holdTicks: 4,
      phase: 'strike',
      transition: 'outExpo',
      root: [0, -4, 0],
      rotation: [0, 0, 0],
      vx: 0,
      vy: 12.0, // Terminal plunge vy = 12.0!
      joints: {
        ...cloneJoints(),
        pelvis:       [0, 0, 0],
        chest:        [0, 0, 0],
        weapon_mount: [90 * DEG2RAD, 0, 0], // Plunging blade straight down
        thigh_L:      [-0.4, 0, 0],
        calf_L:       [0.2, 0, 0],
        thigh_R:      [-0.4, 0, 0],
        calf_R:       [0.2, 0, 0]
      },
      hitbox: {
        active: true,
        offset: [0, 10, 0],
        size: [28, 38, 20],
        reach: 28,
        dmgMul: 1.6,
        knockback: [0, 8.5],
        hitStop: 4,
        flags: { downSpike: true }
      },
      bladeArc: { active: false },
      vfxEvents: [{ type: 'speedLines', params: { dir: [0, 1] } }]
    },

    // 20: Impact - Ground Slam Impact & Seismic AOE Shockwave
    {
      id: 'ground_pound_impact',
      tick: 20,
      t: 20 / 40,
      holdTicks: 6,
      phase: 'impact',
      transition: 'outExpo',
      root: [0, 10, 0], // Floor contact crouch
      rotation: [25 * DEG2RAD, 0, 0],
      vx: 0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [30 * DEG2RAD, 0, 0],
        spine:        [25 * DEG2RAD, 0, 0],
        chest:        [20 * DEG2RAD, 0, 0],
        // Both arms driving weapon deep into floor
        shoulder_L:   [0, 0, 0],
        upper_arm_L:  [1.1, 0, -0.2],
        forearm_L:    [0.9, 0, 0],
        shoulder_R:   [0, 0, 0],
        upper_arm_R:  [1.1, 0, 0.2],
        forearm_R:    [0.9, 0, 0],
        weapon_mount: [90 * DEG2RAD, 0, 0], // Embedded in floor
        thigh_L:      [0.9, 0, -0.2],
        calf_L:       [-1.0, 0, 0],
        thigh_R:      [0.9, 0, 0.2],
        calf_R:       [-1.0, 0, 0]
      },
      hitbox: {
        active: true,
        offset: [0, 4, 0],
        size: [128, 32, 64],
        reach: 64,
        dmgMul: 2.2,
        knockback: [8.5, -4.5],
        hitStop: 8,
        flags: { groundSlam: true, aoeRadius: 64 }
      },
      bladeArc: { active: false },
      vfxEvents: [
        { type: 'floorCracks', params: { radius: 48, dur: 90 } },
        { type: 'shockwaveRipple', params: { radius: 42, squash: 0.65, col1: '#ffffff', col2: '#00f0ff' } },
        { type: 'dustPuff', params: { dir: 1, count: 8 } },
        { type: 'dustPuff', params: { dir: -1, count: 8 } },
        { type: 'camKick', params: { mag: 4.5 } }
      ]
    },

    // 28: Recovery - Extricate Blade from Floor
    {
      id: 'ground_pound_extricate',
      tick: 28,
      t: 28 / 40,
      holdTicks: 6,
      phase: 'recovery',
      transition: 'smooth',
      root: [0, 4, 0],
      rotation: [10 * DEG2RAD, 0, 0],
      vx: 0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        chest:        [10 * DEG2RAD, 0, 0],
        weapon_mount: [45 * DEG2RAD, 0, 0]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    },

    // 36: Recovery - Restored to Neutral
    {
      id: 'ground_pound_ready',
      tick: 36,
      t: 36 / 40,
      holdTicks: 4,
      phase: 'recovery',
      transition: 'smooth',
      root: [0, 0, 0],
      rotation: [0, 0, 0],
      vx: 0,
      vy: 0,
      joints: cloneJoints(),
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    }
  ];

  // MOVE 4: 360° SPIN (Senpū-Zan / Cyclone Cleave)
  // Total duration: 26 frames (~0.43s)
  const SPIN_360_KEYFRAMES = [
    // 0: Anticipation - Counter-Twist Coil
    {
      id: 'spin_coil',
      tick: 0,
      t: 0.0,
      holdTicks: 5,
      phase: 'anticipation',
      transition: 'hold',
      root: [0, 4, 0],
      rotation: [0, -80 * DEG2RAD, 0], // Counter-twist yaw -80°
      vx: 0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        pelvis:       [0, -50 * DEG2RAD, 0],
        spine:        [0, -65 * DEG2RAD, 0],
        chest:        [0, -80 * DEG2RAD, 0],
        head:         [0, 60 * DEG2RAD, 0],
        shoulder_R:   [0, -70 * DEG2RAD, 0],
        upper_arm_R:  [0.6, -80 * DEG2RAD, 0.4],
        forearm_R:    [0.9, -60 * DEG2RAD, 0.2],
        weapon_mount: [0, -80 * DEG2RAD, -1.2], // Held tight across opposite hip
        thigh_L:      [0.4, -20 * DEG2RAD, 0],
        calf_L:       [-0.5, 0, 0],
        thigh_R:      [0.5, -30 * DEG2RAD, 0],
        calf_R:       [-0.6, 0, 0]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: [{ type: 'dustSwirl', params: { radius: 14 } }]
    },

    // 7: Strike - Full 360° Yaw Rotation (sweeping through 0° -> 90° -> 180° -> 270° -> 360°)
    {
      id: 'spin_sweep_0',
      tick: 7,
      t: 7 / 26,
      holdTicks: 2,
      phase: 'strike',
      transition: 'smooth',
      root: [2, 2, 0],
      rotation: [0, 0 * DEG2RAD, 0],
      vx: 1.0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        chest:        [0, 0 * DEG2RAD, 0],
        weapon_mount: [0, 0 * DEG2RAD, 0]
      },
      hitbox: {
        active: true,
        offset: [0, -2, 0],
        size: [100, 32, 100],
        reach: 50,
        dmgMul: 1.8,
        knockback: [7.0, -2.0],
        hitStop: 6,
        flags: { aoeRadius: 50, both: true }
      },
      bladeArc: {
        active: true,
        startAngle: 0,
        endAngle: Math.PI * 2,
        radius: 50,
        width: 8,
        tilt: 0,
        squash: 0.5,
        colCore: '#ffffff',
        colEdge: '#00f0ff'
      },
      vfxEvents: [{ type: 'slashDisc', params: { radius: 50, is360: true } }]
    },

    // 9: Strike - Quarter Turn (90°)
    {
      id: 'spin_sweep_90',
      tick: 9,
      t: 9 / 26,
      holdTicks: 2,
      phase: 'strike',
      transition: 'smooth',
      root: [3, 2, 0],
      rotation: [0, 90 * DEG2RAD, 0],
      vx: 1.0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        chest:        [0, 90 * DEG2RAD, 0],
        weapon_mount: [0, 90 * DEG2RAD, 0]
      },
      hitbox: {
        active: true,
        offset: [0, -2, 0],
        size: [100, 32, 100],
        reach: 50,
        dmgMul: 1.8,
        knockback: [7.0, -2.0],
        hitStop: 6,
        flags: { aoeRadius: 50, both: true }
      },
      bladeArc: {
        active: true,
        startAngle: 0,
        endAngle: Math.PI * 2,
        radius: 50,
        width: 8,
        tilt: 0,
        squash: 0.5,
        colCore: '#ffffff',
        colEdge: '#00f0ff'
      },
      vfxEvents: []
    },

    // 11: Strike - Half Turn (180° back to camera)
    {
      id: 'spin_sweep_180',
      tick: 11,
      t: 11 / 26,
      holdTicks: 2,
      phase: 'strike',
      transition: 'smooth',
      root: [4, 2, 0],
      rotation: [0, 180 * DEG2RAD, 0],
      vx: 0.8,
      vy: 0,
      joints: {
        ...cloneJoints(),
        chest:        [0, 180 * DEG2RAD, 0],
        weapon_mount: [0, 180 * DEG2RAD, 0]
      },
      hitbox: {
        active: true,
        offset: [0, -2, 0],
        size: [100, 32, 100],
        reach: 50,
        dmgMul: 1.8,
        knockback: [7.0, -2.0],
        hitStop: 6,
        flags: { aoeRadius: 50, both: true }
      },
      bladeArc: {
        active: true,
        startAngle: 0,
        endAngle: Math.PI * 2,
        radius: 50,
        width: 8,
        tilt: 0,
        squash: 0.5,
        colCore: '#ffffff',
        colEdge: '#00f0ff'
      },
      vfxEvents: []
    },

    // 13: Strike - Three-Quarter Turn (270°)
    {
      id: 'spin_sweep_270',
      tick: 13,
      t: 13 / 26,
      holdTicks: 2,
      phase: 'strike',
      transition: 'smooth',
      root: [3, 2, 0],
      rotation: [0, 270 * DEG2RAD, 0],
      vx: 0.5,
      vy: 0,
      joints: {
        ...cloneJoints(),
        chest:        [0, 270 * DEG2RAD, 0],
        weapon_mount: [0, 270 * DEG2RAD, 0]
      },
      hitbox: {
        active: true,
        offset: [0, -2, 0],
        size: [100, 32, 100],
        reach: 50,
        dmgMul: 1.8,
        knockback: [7.0, -2.0],
        hitStop: 6,
        flags: { aoeRadius: 50, both: true }
      },
      bladeArc: {
        active: true,
        startAngle: 0,
        endAngle: Math.PI * 2,
        radius: 50,
        width: 8,
        tilt: 0,
        squash: 0.5,
        colCore: '#ffffff',
        colEdge: '#00f0ff'
      },
      vfxEvents: []
    },

    // 15: Strike - Full Complete Turn (360°)
    {
      id: 'spin_sweep_360',
      tick: 15,
      t: 15 / 26,
      holdTicks: 2,
      phase: 'strike',
      transition: 'smooth',
      root: [2, 1, 0],
      rotation: [0, 360 * DEG2RAD, 0],
      vx: 0.2,
      vy: 0,
      joints: {
        ...cloneJoints(),
        chest:        [0, 360 * DEG2RAD, 0],
        weapon_mount: [0, 360 * DEG2RAD, 0]
      },
      hitbox: {
        active: true,
        offset: [0, -2, 0],
        size: [100, 32, 100],
        reach: 50,
        dmgMul: 1.8,
        knockback: [7.0, -2.0],
        hitStop: 6,
        flags: { aoeRadius: 50, both: true }
      },
      bladeArc: {
        active: true,
        startAngle: 0,
        endAngle: Math.PI * 2,
        radius: 50,
        width: 8,
        tilt: 0,
        squash: 0.5,
        colCore: '#ffffff',
        colEdge: '#00f0ff'
      },
      vfxEvents: []
    },

    // 18: Follow-Through - Centrifugal Overshoot
    {
      id: 'spin_overshoot',
      tick: 18,
      t: 18 / 26,
      holdTicks: 4,
      phase: 'followThrough',
      transition: 'smooth',
      root: [2, 0, 0],
      rotation: [0, 380 * DEG2RAD, 0], // Overshoot to 380°
      vx: 0,
      vy: 0,
      joints: {
        ...cloneJoints(),
        chest:        [0, 380 * DEG2RAD, 0],
        weapon_mount: [0, 380 * DEG2RAD, 0.4]
      },
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    },

    // 22: Recovery - Center Reset
    {
      id: 'spin_reset',
      tick: 22,
      t: 22 / 26,
      holdTicks: 4,
      phase: 'recovery',
      transition: 'smooth',
      root: [0, 0, 0],
      rotation: [0, 0, 0],
      vx: 0,
      vy: 0,
      joints: cloneJoints(),
      hitbox: { active: false },
      bladeArc: { active: false },
      vfxEvents: []
    }
  ];

  // Master Move Registry
  const MOVES = {
    dashStrike: {
      id: 'dashStrike',
      name: 'Dash Strike',
      dur: 24,
      keyframes: DASH_STRIKE_KEYFRAMES
    },
    swordCombo: {
      id: 'swordCombo',
      name: '2-Hit Sword Combo',
      dur: 38,
      keyframes: SWORD_COMBO_KEYFRAMES
    },
    swordComboHit1: {
      id: 'swordComboHit1',
      name: 'Sword Combo Hit 1 (Kesa-Giri Cleave)',
      dur: 18,
      keyframes: SWORD_COMBO_HIT1_KEYFRAMES
    },
    swordComboHit2: {
      id: 'swordComboHit2',
      name: 'Sword Combo Hit 2 (Kiri-Age Rising Slash)',
      dur: 20,
      keyframes: SWORD_COMBO_HIT2_KEYFRAMES
    },
    groundPound: {
      id: 'groundPound',
      name: 'Ground Pound / Overhead Slam',
      dur: 40,
      keyframes: GROUND_POUND_KEYFRAMES
    },
    spin360: {
      id: 'spin360',
      name: '360° Spin (Senpū-Zan)',
      dur: 26,
      keyframes: SPIN_360_KEYFRAMES
    }
  };

  // Add lowercase/snake_case aliases
  MOVES.dash_strike = MOVES.dashStrike;
  MOVES.sword_combo = MOVES.swordCombo;
  MOVES.sword_combo_hit1 = MOVES.swordComboHit1;
  MOVES.sword_combo_hit2 = MOVES.swordComboHit2;
  MOVES.ground_pound = MOVES.groundPound;
  MOVES.spin_360 = MOVES.spin360;

  // =========================================================================
  // 2. POSE EVALUATOR & INTERPOLATOR
  // =========================================================================

  /**
   * Evaluates a 3D act pose for a given move at currentTick.
   *
   * @param {string|Object} moveIdOrMove Move identifier or Move object
   * @param {number} currentTick Current frame tick in the move (0 .. totalDur)
   * @param {number} totalDur Optional total duration override
   * @param {Object} options Configuration options (e.g. { stepped: true, holdTicks: 5 })
   * @returns {Object} Solved pose descriptor ready for NR.skeleton.solveFK
   */
  function evaluatePose(moveIdOrMove, currentTick = 0, totalDur = null, options = {}) {
    const move = typeof moveIdOrMove === 'string'
      ? (MOVES[moveIdOrMove] || MOVES[moveIdOrMove.toLowerCase()] || MOVES.dashStrike)
      : (moveIdOrMove && moveIdOrMove.keyframes ? moveIdOrMove : MOVES.dashStrike);

    const dur = Math.max(1, totalDur || move.dur || 24);
    const keyframes = move.keyframes;
    if (!keyframes || !keyframes.length) {
      return {
        root: [24, 21, 0],
        rotation: [0, 0, 0],
        joints: cloneJoints(),
        hitbox: { active: false },
        bladeArc: { active: false },
        vfxEvents: []
      };
    }

    // Stepped keyframe pacing: by default step every holdTicks frames (12 fps pacing at 60 fps)
    const holdTicks = options.holdTicks || STEPPED_TICKS;
    const isStepped = options.stepped !== false; // default true for 12 fps visual pacing
    const sampleTick = isStepped ? Math.floor(currentTick / holdTicks) * holdTicks : currentTick;
    const clampedTick = Math.max(0, Math.min(dur, sampleTick));

    // Locate active keyframe interval [kfA, kfB]
    let kfA = keyframes[0];
    let kfB = keyframes[keyframes.length - 1];

    for (let i = 0; i < keyframes.length; i++) {
      if (keyframes[i].tick <= clampedTick) {
        kfA = keyframes[i];
      }
      if (keyframes[i].tick >= clampedTick) {
        kfB = keyframes[i];
        break;
      }
    }

    let intervalWeight = 0;
    if (kfB.tick > kfA.tick) {
      const rawProgress = (clampedTick - kfA.tick) / (kfB.tick - kfA.tick);
      if (kfA.transition === 'outExpo' || kfB.transition === 'outExpo') {
        intervalWeight = easeOutExpo(rawProgress);
      } else if (kfA.transition === 'hold') {
        intervalWeight = rawProgress >= 1.0 ? 1.0 : 0.0;
      } else if (kfA.transition === 'snap') {
        intervalWeight = rawProgress > 0.1 ? 1.0 : 0.0;
      } else {
        intervalWeight = easeOutCubic(rawProgress);
      }
    } else {
      intervalWeight = 0;
    }

    // Interpolate root translation
    const rootA = kfA.root || [0, 0, 0];
    const rootB = kfB.root || [0, 0, 0];
    const baseRootX = options.baseX != null ? options.baseX : 24;
    const baseRootY = options.baseY != null ? options.baseY : 21;
    const baseRootZ = options.baseZ != null ? options.baseZ : 0;

    const rootPos = [
      baseRootX + lerp(rootA[0], rootB[0], intervalWeight),
      baseRootY + lerp(rootA[1], rootB[1], intervalWeight),
      baseRootZ + lerp(rootA[2], rootB[2], intervalWeight)
    ];

    // Interpolate full-body root rotation
    const rotRot = lerpRot3D(kfA.rotation, kfB.rotation, intervalWeight);

    // Interpolate joint Euler rotations
    const joints = {};
    const jA = kfA.joints || NEUTRAL_JOINTS;
    const jB = kfB.joints || NEUTRAL_JOINTS;

    for (const jointName in NEUTRAL_JOINTS) {
      const rotA = jA[jointName] || NEUTRAL_JOINTS[jointName];
      const rotB = jB[jointName] || NEUTRAL_JOINTS[jointName];
      joints[jointName] = lerpRot3D(rotA, rotB, intervalWeight);
    }

    // Add camelCase alias getters for joints so tests and callers can use either naming style
    const camelAliases = {
      lShoulder: 'shoulder_L',
      rShoulder: 'shoulder_R',
      lUpperArm: 'upper_arm_L',
      rUpperArm: 'upper_arm_R',
      lForearm: 'forearm_L',
      rForearm: 'forearm_R',
      lHand: 'hand_L',
      rHand: 'hand_R',
      weaponMount: 'weapon_mount',
      lThigh: 'thigh_L',
      rThigh: 'thigh_R',
      lShin: 'calf_L',
      lCalf: 'calf_L',
      rShin: 'calf_R',
      rCalf: 'calf_R',
      lFoot: 'foot_L',
      rFoot: 'foot_R'
    };

    for (const [alias, canonical] of Object.entries(camelAliases)) {
      if (joints[canonical]) {
        joints[alias] = joints[canonical];
      }
    }

    // Hitbox status: active if within an active keyframe's interval
    const activeKeyframe = intervalWeight > 0.5 ? kfB : kfA;
    const hitbox = activeKeyframe.hitbox && activeKeyframe.hitbox.active
      ? { ...activeKeyframe.hitbox }
      : { active: false };

    // Blade arc status
    const bladeArc = activeKeyframe.bladeArc && activeKeyframe.bladeArc.active
      ? { ...activeKeyframe.bladeArc }
      : { active: false };

    // VFX events for the current tick
    const vfxEvents = [];
    if (kfA.tick === currentTick && kfA.vfxEvents) {
      vfxEvents.push(...kfA.vfxEvents);
    } else if (kfB.tick === currentTick && kfB.vfxEvents) {
      vfxEvents.push(...kfB.vfxEvents);
    }

    // Kinematic recommended velocity
    const vx = lerp(kfA.vx || 0, kfB.vx || 0, intervalWeight);
    const vy = lerp(kfA.vy || 0, kfB.vy || 0, intervalWeight);

    return {
      moveId: move.id,
      tick: currentTick,
      steppedTick: clampedTick,
      progress: currentTick / dur,
      phase: activeKeyframe.phase || 'strike',
      root: rootPos,
      rootPos,
      rootOffset: [rootPos[0] - baseRootX, rootPos[1] - baseRootY, rootPos[2] - baseRootZ],
      rotation: rotRot,
      rootRot: rotRot,
      joints,
      hitbox,
      bladeArc,
      vfxEvents,
      vx,
      vy,
      keyframeId: activeKeyframe.id
    };
  }

  /**
   * Maps existing katana attack objects to act pose move identifiers.
   */
  function mapAttackToMoveId(atk) {
    if (!atk) return null;
    if (atk.actPoseMove) return atk.actPoseMove;
    if (atk.moveId) return atk.moveId;

    const id = atk.id || '';
    if (id === 'shunshin_iaijutsu' || id.includes('shunshin') || id === 'dashStrike' || id === 'h1_shunrai') {
      return 'dashStrike';
    }
    if (id === 'h2_kesagiri') {
      return 'swordComboHit1';
    }
    if (id === 'h3_kiriage' || id === 'tenku_hisho' || id.includes('tenku')) {
      return 'swordComboHit2';
    }
    if (id === 'raikou_helm_breaker' || id.includes('helm') || id === 'groundPound' || id === 'h5_ichimonji') {
      return 'groundPound';
    }
    if (id === 'h4_senpuzan' || id.includes('spin') || id === 'spin360') {
      return 'spin360';
    }
    return null;
  }

  // =========================================================================
  // 3. MODULE EXPOSURE & API DEFINITION
  // =========================================================================

  const actPoses = {
    MOVES,
    DASH_STRIKE_KEYFRAMES,
    SWORD_COMBO_KEYFRAMES,
    SWORD_COMBO_HIT1_KEYFRAMES,
    SWORD_COMBO_HIT2_KEYFRAMES,
    GROUND_POUND_KEYFRAMES,
    SPIN_360_KEYFRAMES,
    STEPPED_TICKS,
    evaluatePose,
    mapAttackToMoveId,
    cloneJoints,
    easeOutExpo,
    easeOutCubic,
    lerp,
    lerpAngle
  };

  // Dual exposure
  NR.actPoses = actPoses;
  NR.actPoseSystem = actPoses;

  // Node CommonJS & ESM interop
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = actPoses;
  }
})();
