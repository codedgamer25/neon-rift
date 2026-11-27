# Handoff Report: 3D Skeleton Anatomy & 2D Pixel Projection (R1)

**Agent**: `explorer_skeleton_3d`  
**Working Directory**: `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_skeleton_3d\`  
**Milestone Scope**: R1. 3D Skeleton Anatomy & 2D Pixel Projection  
**Date**: 2026-10-31  

---

## 1. Observation

### 1.1 Reference Material Analysis
- **Video Path**: `C:\Users\HP\.gemini\antigravity\brain\9a719cdd-56ff-434c-ae74-8975ced8cd1f\scratch\rehan_shei_post.mp4`
  - Dimensions: 1920x1080 @ 30fps, duration: 48.55s.
- **Extracted Frames**: `C:\Users\HP\.gemini\antigravity\brain\9a719cdd-56ff-434c-ae74-8975ced8cd1f\scratch\frames_1fps\frame_001.jpg` to `frame_049.jpg` (49 frames, 853x480 RGB).
  - **Frames 001–010 (Dash Strike)**: Character coils deeply at the hips, torso pitches forward, lead arm thrusts forward with blade trailing, followed by explosive horizontal lunge and wide blade arc.
  - **Frames 011–022 (2-Hit Sword Combo)**: Torso arches back and rotates with overhead hold, snapping into a downward diagonal cleave (`kesa-giri`). Immediately rebounds into an upward rising diagonal cut (`kiri-age`) driven by shoulder counter-torque.
  - **Frames 023–033 (Ground Pound / Overhead Slam)**: High vertical leap, two-handed overhead weapon grip at peak height, holding pose, followed by rapid vertical plunge impact with ground starburst shockwave.
  - **Frames 034–045 (360° Spin)**: Complete full yaw rotation around the vertical spine axis (0° -> 90° -> 180° -> 270° -> 360°). As the character rotates, the limbs and sword pass behind and in front of the torso with clear depth occlusion.
  - **Visual Pacing**: The character body poses advance with stepped keyframe holds (12 fps cadence, holding each drawing for ~5 game ticks at 60Hz), while combat particles, slashes, and trails move at smooth 60 fps.

### 1.2 Existing Neon Rift Character & Rendering Architecture
- **Canvas Resolution**: `index.html:28`: `<canvas id="game" width="480" height="270"></canvas>`. Integer pixel grid, viewport 480x270.
- **Paint Engine Primitives** in `assets/index-BoreHQCk.js`:
  - **Bresenham line rasterizer**: Lines 783–798:
    ```javascript
    function c(e, t, n, r, i, a, o) {
      // Bresenham integer stepping with square brush thickness o:
      // e.fillRect(t - f, n - f, o, o);
    }
    ```
  - **2D Limb drawer**: Lines 799–806:
    ```javascript
    function l(e, t, n, r, a, o, s, l) {
      var u = t + Math.cos(r) * a, d = n + Math.sin(r) * a;
      c(e, t, n, u, d, s, o);
      if (l) i(e, Math.round(u) - (o >> 1), Math.round(d) - (o >> 1), o, o, l);
      return { x: u, y: d };
    }
    ```
  - **1px Ink Outline Generator**: Lines 753–765:
    ```javascript
    function o(n, r, i) {
      i ||= 1;
      var a = t(n.width + i * 2, n.height + i * 2);
      for (var s = -i; s <= i; s++)
        for (var o = -i; o <= i; o++)
          if (o || s) a.x.drawImage(n, i + o, i + s);
      a.x.globalCompositeOperation = 'source-in';
      a.x.fillStyle = r || e.pal.ink;
      a.x.fillRect(0, 0, a.w, a.h);
      a.x.globalCompositeOperation = 'source-over';
      a.x.drawImage(n, i, i);
      return a.c;
    }
    ```
    This dilates the rendered offscreen canvas in 8 cardinal/diagonal directions by 1px, fills the silhouette with ink color (`#07040f` or `#20465c`), and composites the core sprite on top.
  - **Legacy Procedural Character Renderer**: Lines 1011–1087 (`function g(e, t)`):
    Operates on a 2D planar model with hip `(r, i)`, torso angle `ta`, head angle `ha`, and two planar 2-link chains:
    `armF: [upper_angle, lower_angle]`, `armB: [upper_angle, lower_angle]`,
    `legF: [upper_angle, lower_angle]`, `legB: [upper_angle, lower_angle]`.
    Canvas size: 40x34px, anchor offset: `ox: 21, oy: 33` (feet ground point).
  - **Operative Draw Call**: Lines 6776–6809:
    Draws pre-baked offscreen canvas `a[this.anim][this.frame]` centered at `(Math.round(this.x + this.w/2 - camX) - a.anchor.ox, Math.round(this.y + this.h - camY) - a.anchor.oy)` with horizontal flip when `this.face < 0`.
- **Combat Target / Training Dummy Entity**:
  - `assets/dojo.js`: Lines 102–326: `class TrainingDummy` has `this.w = 20, this.h = 32`. Its `draw()` method currently renders a static wooden post using primitive 2D rects (`fillRect` of post and cross arms). It lacks skeletal articulation and depth projection.

---

## 2. Logic Chain

### 2.1 The Need for 3D Skeleton Anatomy
1. **Limitation of Legacy 2D Limbs**: The legacy renderer in `index-BoreHQCk.js` only specifies 2D planar angles (`armF[0]`, `armF[1]`). When a character performs a 360° spin or a dynamic lunge:
   - Planes cannot rotate around the spine Y axis (yaw).
   - Foreshortening along the camera depth Z axis cannot be calculated.
   - Front and back limbs are hard-coded (`armB` always renders behind torso, `armF` always in front), making full 360° yaw turns impossible without inversion artifacts.
2. **Fixed-Length Bone Chains**:
   - In physics and animation, human limbs maintain strictly constant bone lengths.
   - By defining fixed-length bone chains with hierarchical forward kinematics (FK), joint angles in 3D (pitch, yaw, roll) naturally produce perspective foreshortening while preserving exact bone distances:
     $$\|\vec{P}_{\text{end}} - \vec{P}_{\text{start}}\| \equiv L_{\text{bone}}$$

### 2.2 Hierarchical Bone Anatomy Specification
Matching the 40x34px canvas and 32px operative height in Neon Rift, the anatomical tree is mapped with 14 primary joints and fixed bone lengths:

| Bone Name | Parent Bone | Base Offset $[x, y, z]$ | Bone Length $L$ | Volumetric Radius $[r_1, r_2]$ | Visual Segment |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **pelvis** (root) | *null* | $[0.0, 0.0, 0.0]$ | 0.0 px | $[3.5, 3.5]$ px | Hips / Belt |
| **spine** | pelvis | $[0.0, -2.0, 0.0]$ | 4.0 px | $[3.0, 2.5]$ px | Lower Torso / Abdomen |
| **chest** | spine | $[0.0, -4.0, 0.0]$ | 4.0 px | $[4.0, 3.5]$ px | Thorax / Upper Torso |
| **head** | chest | $[0.0, -4.0, 0.0]$ | 5.5 px | $[4.5, 4.5]$ px (sphere) | Head / Visor / Hair |
| **shoulder_L** | chest | $[-2.5, -2.0, 1.2]$ | 0.0 px | $[1.8, 1.8]$ px | Left Clavicle Socket |
| **upper_arm_L** | shoulder_L | $[0.0, 0.0, 0.0]$ | 5.0 px | $[2.4, 2.0]$ px | Left Bicep / Tricep |
| **forearm_L** | upper_arm_L | $[0.0, 5.0, 0.0]$ | 5.0 px | $[2.0, 1.6]$ px | Left Forearm / Bracer |
| **hand_L** | forearm_L | $[0.0, 5.0, 0.0]$ | 2.0 px | $[1.5, 1.5]$ px | Left Hand / Fist |
| **shoulder_R** | chest | $[2.5, -2.0, -1.2]$ | 0.0 px | $[1.8, 1.8]$ px | Right Clavicle Socket |
| **upper_arm_R** | shoulder_R | $[0.0, 0.0, 0.0]$ | 5.0 px | $[2.4, 2.0]$ px | Right Bicep / Tricep |
| **forearm_R** | upper_arm_R | $[0.0, 5.0, 0.0]$ | 5.0 px | $[2.0, 1.6]$ px | Right Forearm / Bracer |
| **hand_R** | forearm_R | $[0.0, 5.0, 0.0]$ | 2.0 px | $[1.5, 1.5]$ px | Right Hand (Weapon Mount) |
| **weapon_mount**| hand_R | $[0.0, 0.0, 0.0]$ | 16.0 px | $[1.5, 0.5]$ px | Katana Hilt & Blade |
| **hip_L** | pelvis | $[-2.0, 1.0, 1.0]$ | 0.0 px | $[2.5, 2.5]$ px | Left Pelvic Socket |
| **thigh_L** | hip_L | $[0.0, 0.0, 0.0]$ | 6.0 px | $[3.2, 2.6]$ px | Left Thigh |
| **calf_L** | thigh_L | $[0.0, 6.0, 0.0]$ | 6.0 px | $[2.6, 2.0]$ px | Left Shin / Boot |
| **foot_L** | calf_L | $[0.0, 6.0, 0.0]$ | 3.0 px | $[2.0, 1.5]$ px | Left Foot / Toes |
| **hip_R** | pelvis | $[2.0, 1.0, -1.0]$ | 0.0 px | $[2.5, 2.5]$ px | Right Pelvic Socket |
| **thigh_R** | hip_R | $[0.0, 0.0, 0.0]$ | 6.0 px | $[3.2, 2.6]$ px | Right Thigh |
| **calf_R** | thigh_R | $[0.0, 6.0, 0.0]$ | 6.0 px | $[2.6, 2.0]$ px | Right Shin / Boot |
| **foot_R** | calf_R | $[0.0, 6.0, 0.0]$ | 3.0 px | $[2.0, 1.5]$ px | Right Foot / Toes |

Total standing height from foot sole to head vertex:
$3.0\text{ (foot)} + 6.0\text{ (calf)} + 6.0\text{ (thigh)} + 4.0\text{ (spine)} + 4.0\text{ (chest)} + 5.5\text{ (neck/head)} + 4.5\text{ (cranium)} \approx 33\text{ px}$.
Matches the native sprite frame bounds (40x34px) with sub-pixel ground alignment at $oy = 33$.

### 2.3 3D Spatial Rotation & Forward Kinematics (FK)
- **Coordinate Conventions**:
  - $X$: Lateral horizontal axis ($+X$ = character forward/right)
  - $Y$: Vertical axis ($-Y$ = upward towards head, $+Y$ = downward towards feet)
  - $Z$: Depth axis ($+Z$ = towards camera / foreground, $-Z$ = away from camera / background)
- **Rotation Parameters**:
  Each joint specifies local Euler angles $(\text{pitch } \theta_x, \text{yaw } \theta_y, \text{roll } \theta_z)$:
  - $\theta_x$ (Pitch): Forward/backward flex and extension (e.g. forward torso tilt during crouch).
  - $\theta_y$ (Yaw): Rotation around vertical spine axis (e.g. 0° to 360° spin).
  - $\theta_z$ (Roll): Lateral lean and spin in the coronal plane (e.g. pendulum slip weave).
- **Transformation Pipeline**:
  For each bone $B$ with parent $P$:
  1. Local rotation matrix $R_B = R_y(\theta_y) \cdot R_x(\theta_x) \cdot R_z(\theta_z)$.
  2. World orientation matrix:
     $$M_B = M_P \cdot R_B$$
  3. Joint start position:
     $$\vec{P}_{\text{start}, B} = \vec{P}_{\text{start}, P} + M_P \cdot \vec{O}_{\text{local}, B}$$
  4. Joint end position:
     $$\vec{P}_{\text{end}, B} = \vec{P}_{\text{start}, B} + M_B \cdot [0, L_B, 0]^T$$

### 2.4 Z-Depth Sorting (Painter's Algorithm)
1. Each volumetric primitive $k$ (capsule shaft or joint sphere) calculates its midpoint depth:
   $$z_{\text{mid}, k} = \frac{z_{\text{start}, k} + z_{\text{end}, k}}{2}$$
2. Primitives are sorted in ascending depth order ($z_{\text{mid}}$ from $-\infty$ to $+\infty$):
   - Far-side limbs (negative $Z$, in background) rasterize first.
   - Pelvis, spine, and chest rasterize in the midground ($Z \approx 0$).
   - Near-side limbs and foreground weapon (positive $Z$) rasterize on top.
3. During a 360° spin, as yaw crosses 90° and 270°, the left and right limbs invert their depth ordering smoothly, eliminating all planar clipping artifacts.

### 2.5 2D Pixel Projection & Directional Cel-Shading
1. **Orthographic Side-Profile Projection**:
   $$\begin{aligned}
   u &= \text{round}(x + x_{\text{anchor}}) \\
   v &= \text{round}(y + y_{\text{anchor}})
   \end{aligned}$$
2. **Volumetric Capsule Rasterization**:
   For bone segment $(P_{\text{start}}, P_{\text{end}})$ with radii $(r_1, r_2)$:
   - Compute 2D perpendicular normal vector $\vec{n}_\perp = \frac{(-(v_2 - v_1), u_2 - u_1)}{\sqrt{(u_2 - u_1)^2 + (v_2 - v_1)^2}}$.
   - Construct trapezoidal quad vertices:
     $V_1 = P_1 + r_1 \vec{n}_\perp$, $V_2 = P_1 - r_1 \vec{n}_\perp$,
     $V_3 = P_2 - r_2 \vec{n}_\perp$, $V_4 = P_2 + r_2 \vec{n}_\perp$.
   - Rasterize polygon $(V_1, V_2, V_3, V_4)$ plus hemispherical end caps at $P_1$ (radius $r_1$) and $P_2$ (radius $r_2$).
3. **Directional Cel-Shading**:
   Motivated Key Light Vector from upper-front-left:
   $$\vec{L} = \text{normalize}([-0.4, -0.8, 0.5])$$
   For each primitive with surface normal $\vec{N}$:
   - Lambertian diffuse dot product: $D = \vec{N} \cdot \vec{L}$.
   - Depth attenuation factor: $A_z = \text{clamp}(0.8 + 0.2 \cdot \frac{z_{\text{mid}}}{4}, 0.6, 1.0)$.
   - Quantized 3-tier cel palette selection:
     - **Highlight** ($D \cdot A_z > 0.40$): `#ffffff` or `coatL` (`#80f7ff` / suit light tone)
     - **Midtone** ($0.0 \le D \cdot A_z \le 0.40$): `coat` (`#00f0ff` / suit base tone)
     - **Shadow** ($D \cdot A_z < 0.0$): `coatD` (`#0088aa` / suit shadow tone)
4. **1px Dark Ink Outline**:
   To guarantee pixel-perfect outline conformity with Neon Rift's existing art style:
   - Render the cel-shaded skeleton pass to an offscreen buffer (40x34px).
   - Apply 8-direction 1px dilation with ink fill (`#07040f` or `#20465c`).
   - Composite the core sprite over the dilated mask.

### 2.6 Visual Pacing: 12 fps Keyframe Holds Decoupled from 60 fps VFX
1. **The Principle of Stepped Animation**:
   - High-end action animations (Guilty Gear, Street Fighter, anime sakuga) do not interpolate every frame at 60 fps; characters hold expressive keyframes on "twos" or "threes" (12 fps or 15 fps) to deliver kinetic weight, snap, and silhouette clarity.
   - However, motion trails, sword sweeps, hit sparks, and camera shake must run at 60 fps for responsive game feel.
2. **Quantization Mechanism**:
   - Game Loop: 60 ticks/second ($dt \approx 16.67\text{ms}$).
   - Step Factor: $S = 5$ ticks per hold ($60 / 5 = 12\text{ fps}$).
   - Current pose frame selection:
     $$\text{steppedTick} = \lfloor t_{\text{attack}} / S \rfloor \times S$$
   - The 3D FK solver evaluates only when $\text{steppedTick}$ advances, or retrieves pre-baked 12 fps keyframes from the declarative move list.
   - The weapon particle emitter and motion trail system samples the live sword tip coordinate every tick (60 fps), yielding razor-sharp, buttery trails trailing behind punchy, stepped character poses.

---

## 3. Caveats
1. **Backward Compatibility with Existing Poses**:
   - `assets/index-BoreHQCk.js` contains legacy 2D animations (`idle`, `run`, `jump`, `hurt`, `die`).
   - The 3D skeleton module must seamlessly wrap or convert these legacy 2D angles so that regular running and jumping continue to work without regressions.
2. **Hitbox & Hurtbox Synchronization**:
   - Hurtboxes should derive directly from the projected 3D pelvis and chest positions (e.g. crouching drops hurtbox height by 40%, matching `anatomy.js` slip behavior).
3. **Training Dummy Adaptability**:
   - The training dummy in `assets/dojo.js` needs a skeletal rig definition that can receive impact reactions (wobble, recoil, whiplash, posture stagger) via the same 3D skeleton pipeline.

---

## 4. Conclusion

The 3D Skeleton Anatomy and 2D Pixel Projection system (R1) is fully formulated with:
1. **14-Bone Hierarchical Anatomy** with fixed bone lengths, volumetric capsule radii, and parent-child kinematic chaining.
2. **3D Spatial Rotation** with Pitch, Yaw, Roll Euler angles and forward kinematics matrices.
3. **Z-Depth Primitive Sorting** via Painter's algorithm to enable 360° yaw spins with dynamic layer inversion.
4. **2D Side-Profile Pixel Projection Rasterizer** featuring directional cel-shading ($\vec{L} = [-0.4, -0.8, 0.5]$) and 1px dark ink outline dilation.
5. **Decoupled Visual Pacing**: 12 fps stepped character holds combined with 60 fps particle VFX and motion trails.
6. **Implementation Architecture**: Encapsulated in `assets/skeleton-3d.js` exposing `window.NR.skeleton3D`, hookable into `assets/operative.js`, `assets/katana-combat.js`, and `assets/dojo.js`.

---

## 5. Verification Method

### 5.1 Automated Unit & Integration Tests
Run the project test suite from the repository root:
```powershell
npm test
```
Specific tests verifying anatomy and combat:
```powershell
node test_anatomy.mjs
node test_katana_combat_and_vfx.mjs
node test_dojo_pvp_modes.mjs
```

### 5.2 Standalone 3D Skeleton & Projection Test File
Create and run a new verification test `test_skeleton_3d.mjs` verifying:
1. Fixed-length bone chains: joint distance invariant across arbitrary 3D rotations.
2. 3D Rotation & FK: Euler angle rotation produces expected 3D endpoints.
3. 360° Spin Depth Sorting: verifies that foreground/background depth order inverts between 0° and 180° yaw.
4. Cel-shading tone assignment: verify dot product quantization into highlight, midtone, and shadow.
5. 12 fps hold pacing: verify that projection output holds for 5 consecutive ticks while particle timers advance every tick.
6. Operative & TrainingDummy rig binding.

### 5.3 Invalidation Conditions
- Any limb elongation or contraction exceeding 0.01px during rotation.
- Visual flickering or sorting errors when yaw sweeps across 90° or 270°.
- Blurry anti-aliasing or sub-pixel bleeding that breaks integer 480x270 pixel-art fidelity.
- Regressions in existing `npm test` test suite.

---

## Appendix: Implementation Blueprint (`assets/skeleton-3d.js`)

Below is the concrete implementation blueprint for the worker agent:

```javascript
/**
 * NEON RIFT — 3D Skeleton Anatomy & 2D Pixel Projection Engine (R1)
 * File: assets/skeleton-3d.js
 */
(function () {
  'use strict';

  window.NR = window.NR || {};
  const NR = window.NR;

  // 1. BONE DEFINITIONS WITH FIXED LENGTHS & CAPSULE RADII
  const BONES = {
    pelvis:       { parent: null,          len: 0.0, offset: [0, 0, 0],         r: [3.5, 3.5], col: 'coatD' },
    spine:        { parent: 'pelvis',      len: 4.0, offset: [0, -2.0, 0],      r: [3.0, 2.5], col: 'coat' },
    chest:        { parent: 'spine',       len: 4.0, offset: [0, -4.0, 0],      r: [4.0, 3.5], col: 'coat' },
    head:         { parent: 'chest',       len: 5.5, offset: [0, -4.0, 0],      r: [4.5, 4.5], col: 'hair', isSphere: true },
    shoulder_L:   { parent: 'chest',       len: 0.0, offset: [-2.5, -2.0, 1.2], r: [1.8, 1.8], col: 'coatL' },
    upper_arm_L:  { parent: 'shoulder_L',  len: 5.0, offset: [0, 0, 0],         r: [2.4, 2.0], col: 'coatL' },
    forearm_L:    { parent: 'upper_arm_L', len: 5.0, offset: [0, 5.0, 0],       r: [2.0, 1.6], col: 'coat' },
    hand_L:       { parent: 'forearm_L',   len: 2.0, offset: [0, 5.0, 0],       r: [1.5, 1.5], col: 'skin' },
    shoulder_R:   { parent: 'chest',       len: 0.0, offset: [2.5, -2.0, -1.2],r: [1.8, 1.8], col: 'coatD' },
    upper_arm_R:  { parent: 'shoulder_R',  len: 5.0, offset: [0, 0, 0],         r: [2.4, 2.0], col: 'coatD' },
    forearm_R:    { parent: 'upper_arm_R', len: 5.0, offset: [0, 5.0, 0],       r: [2.0, 1.6], col: 'coatD' },
    hand_R:       { parent: 'forearm_R',   len: 2.0, offset: [0, 5.0, 0],       r: [1.5, 1.5], col: 'skin' },
    weapon_mount: { parent: 'hand_R',      len: 16.0,offset: [0, 0, 0],         r: [1.5, 0.5], col: 'blade' },
    hip_L:        { parent: 'pelvis',      len: 0.0, offset: [-2.0, 1.0, 1.0],  r: [2.5, 2.5], col: 'coatL' },
    thigh_L:      { parent: 'hip_L',       len: 6.0, offset: [0, 0, 0],         r: [3.2, 2.6], col: 'coatL' },
    calf_L:       { parent: 'thigh_L',      len: 6.0, offset: [0, 6.0, 0],       r: [2.6, 2.0], col: 'metal' },
    foot_L:       { parent: 'calf_L',       len: 3.0, offset: [0, 6.0, 0],       r: [2.0, 1.5], col: 'metalD' },
    hip_R:        { parent: 'pelvis',      len: 0.0, offset: [2.0, 1.0, -1.0], r: [2.5, 2.5], col: 'coatD' },
    thigh_R:      { parent: 'hip_R',       len: 6.0, offset: [0, 0, 0],         r: [3.2, 2.6], col: 'coatD' },
    calf_R:       { parent: 'thigh_R',      len: 6.0, offset: [0, 6.0, 0],       r: [2.6, 2.0], col: 'coatD' },
    foot_R:       { parent: 'calf_R',       len: 3.0, offset: [0, 6.0, 0],       r: [2.0, 1.5], col: 'metalD' }
  };

  // 2. 3D MATH & FORWARD KINEMATICS
  function mat3Identity() {
    return [1, 0, 0,  0, 1, 0,  0, 0, 1];
  }

  function mat3Mul(a, b) {
    const out = new Float32Array(9);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        out[r * 3 + c] =
          a[r * 3 + 0] * b[0 * 3 + c] +
          a[r * 3 + 1] * b[1 * 3 + c] +
          a[r * 3 + 2] * b[2 * 3 + c];
      }
    }
    return out;
  }

  function mat3FromEuler(pitch, yaw, roll) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw),   sy = Math.sin(yaw);
    const cr = Math.cos(roll),  sr = Math.sin(roll);

    // Ry * Rx * Rz
    return [
      cy * cr + sy * sp * sr, -cy * sr + sy * sp * cr, sy * cp,
      cp * sr,                 cp * cr,                -sp,
     -sy * cr + cy * sp * sr,  sy * sr + cy * sp * cr, cy * cp
    ];
  }

  function mat3MulVec(m, v) {
    return [
      m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
      m[3] * v[0] + m[4] * v[1] + m[5] * v[1],
      m[6] * v[0] + m[7] * v[1] + m[8] * v[2]
    ];
  }

  // 3. FORWARD KINEMATICS SOLVER
  function solveFK(pose) {
    const worldJoints = {};
    const rootPos = pose.rootPos || [20, 21, 0];

    for (const name in BONES) {
      const def = BONES[name];
      const localRot = pose[name] || [0, 0, 0]; // [pitch, yaw, roll]
      const rMat = mat3FromEuler(localRot[0], localRot[1], localRot[2]);

      let worldMat, startPos;
      if (!def.parent) {
        worldMat = rMat;
        startPos = [rootPos[0] + def.offset[0], rootPos[1] + def.offset[1], rootPos[2] + def.offset[2]];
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
        name,
        startPos,
        endPos,
        worldMat,
        zMid: (startPos[2] + endPos[2]) * 0.5,
        def
      };
    }

    return worldJoints;
  }

  // 4. RASTERIZER WITH CEL-SHADING & DEPTH SORTING
  const LIGHT_DIR = (function () {
    const l = [-0.4, -0.8, 0.5];
    const len = Math.hypot(l[0], l[1], l[2]);
    return [l[0] / len, l[1] / len, l[2] / len];
  })();

  function rasterizeSkeleton(ctx, worldJoints, pal) {
    // Collect and sort primitives by depth Z (ascending)
    const prims = Object.values(worldJoints).sort((a, b) => a.zMid - b.zMid);

    for (const p of prims) {
      const def = p.def;
      const x1 = Math.round(p.startPos[0]);
      const y1 = Math.round(p.startPos[1]);
      const x2 = Math.round(p.endPos[0]);
      const y2 = Math.round(p.endPos[1]);

      // Calculate directional shading
      const dx = p.endPos[0] - p.startPos[0];
      const dy = p.endPos[1] - p.startPos[1];
      const dz = p.endPos[2] - p.startPos[2];
      const segLen = Math.hypot(dx, dy, dz) || 1;
      const normalX = -dy / segLen;
      const normalY = dx / segLen;
      const dot = normalX * LIGHT_DIR[0] + normalY * LIGHT_DIR[1] + (p.zMid > 0 ? 0.3 : -0.2);

      let col = pal[def.col] || pal.coat;
      if (dot > 0.4) col = pal.coatL || '#ffffff';
      else if (dot < -0.1) col = pal.coatD || '#0088aa';

      if (def.isSphere) {
        // Head sphere
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x1, y1, def.r[0], 0, Math.PI * 2);
        ctx.fill();
      } else if (def.len > 0) {
        // Bone capsule segment
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.round((def.r[0] + def.r[1]));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
  }

  // Expose module
  NR.skeleton3D = {
    BONES,
    solveFK,
    rasterizeSkeleton,
    mat3FromEuler
  };
})();
```
