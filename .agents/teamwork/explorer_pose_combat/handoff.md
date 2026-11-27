# Technical Handoff Report: Declarative Act Pose Lists, 4 Sword Moves & Combat Impact VFX (R2 & R3)

**Author**: explorer_pose_combat (teamwork_explorer)  
**Date**: 2026-10-31  
**Scope**: Requirements R2 & R3 — Declarative Timestamped 3D Pose Lists, 4 Core Sword Movements & Combat Impact VFX Pipeline  
**Target Path**: `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_pose_combat\handoff.md`  

---

## 1. Observations

### 1.1 Existing Combat Engine Architecture
Direct codebase inspection revealed the existing combat and animation mechanisms:

1. **Katana Combat & Moveset Definition (`assets/katana-combat.js:98-204`)**:
   - `RAIKIRI_COMBO` currently uses 2D animation frames (`attack`, `attack2`, `spin`) with scalar metrics:
     ```javascript
     // Line 102: H1 Shunrai
     { id: 'h1_shunrai', anim: 'attack', arc: 'slashDown', dur: 11, hit: 3, link: 4, mul: 1.15, reach: 38, knock: 3.6, lunge: 3.2 }
     // Line 163: H4 Senpū-Zan
     { id: 'h4_senpuzan', anim: 'spin', arc: 'slashSpin', dur: 14, hit: 4, link: 5, mul: 1.80, reach: 46, knock: 6.5, lunge: 2.2, both: 1 }
     // Line 184: H5 Ichimonji Tenkou Ground Splitter
     { id: 'h5_ichimonji', anim: 'attack', arc: 'slashBig', dur: 22, hit: 6, link: 22, mul: 2.50, reach: 52, knock: 9.0, lunge: 0, stop: 6, big: 1 }
     ```
   - Special moves defined in `KATANA_SKILLS` (`assets/katana-combat.js:207-282`) include `shunshin` (forward dash + vacuum detonation), `chidori` (floor tendrils), `tenku` (rising anti-air), and `helmBreaker` (aerial dive + landing crater).
   - Combat hit checks are performed via `getTargetsInBox` (`assets/katana-combat.js:294-322`) and `getTargetsInRadius` (`assets/katana-combat.js:324-346`).

2. **Hit-Stop Freeze Frame Logic in Game Loop (`assets/index-BoreHQCk.js:11243-11244`)**:
   - The engine contains an existing global freeze frame mechanism:
     ```javascript
     if (u.hitStop > 0)
       return (u.hitStop--, e.cam.update(), e.fx.update(), e.ui.update(), !1);
     ```
   - When `u.hitStop > 0` (where `u = e.game`), character and enemy movement, state machines, and physics updates are halted. Crucially, `e.cam`, `e.fx`, and `e.ui` continue running at full 60 fps. This allows particles and screen shakes to animate during character freeze frames.
   - In `assets/pixel-vfx.js:1042-1051`, `impactFreeze` interfaces directly with this engine property:
     ```javascript
     impactFreeze: function (frames) {
       frames = Math.round(frames || 0);
       if (frames <= 0) return;
       if (NR.game) NR.game.hitStop = Math.max(NR.game.hitStop || 0, frames);
     }
     ```

3. **Procedural Pixel Art VFX Pipeline (`assets/pixel-vfx.js` & `scratch/slash_extracted/slash.ts`, `scratch/impact_extracted/impact.ts`)**:
   - `assets/pixel-vfx.js:1288-1372` implements `spriteFusionSlash` (from Hugo Duprez's SpriteFusion engine):
     - Uses parametric crescent width: `w = W * Math.pow(Math.sin(Math.PI * Math.pow(v, 2.2)), 0.6)`.
     - Dual-layer: inner white-hot core (`col1 = #ffffff`) + outer luminous edge (`col2 = #00f0ff` or `#ff007f`).
     - Tip glint starburst: 4 cardinal rays + 4 diagonal rays with center white pixel (`scratch/slash_extracted/slash.ts:141-155`).
   - `assets/pixel-vfx.js:1382-1468` implements `spriteFusionImpact`:
     - 8 procedural asymmetric spikes along reflection normal $B$.
     - Frame 1: sharp 8-ray white-hot starburst (`core = #ffffff`, inner, body, rim).
     - Frame 2: expanding tapered star.
     - Frame 3+: 4 kinetic shards + expanding shock ring + bouncing sparks.
   - Floor cracking and shockwaves in `assets/pixel-vfx.js:890-1000`: `floorCracks` (branching lines, 90 frames), `shockwaveRipple` (horizontal 0.65 squash ellipse), `dustPuff` (ground dust ejected opposite to movement direction).

4. **Anatomical Hit Reactions & Biomechanics (`assets/anatomy.js:93-240`)**:
   - `calculateKineticChain` (`assets/anatomy.js:135-182` / `test_anatomy.mjs:154-182`) establishes kinetic chain principles:
     - Pelvis-to-thorax whip: hip displacement leads shoulder rotation with dynamic forward torso lean.
     - Opposite-shoulder counter-torque: rear arm pulls backward to balance rotational torque.
     - Deltoid chin-tuck: chin tucks protected behind lead shoulder.
     - Rear-foot drive: rear leg extends back, knee straightens, while lead leg braces firmly.
   - Hit reactions:
     - `bodyCrunch = 28`: spinal flexion +18° (+0.314 rad), guard drops down.
     - `headSnap = 14`: cervical backward extension -16° (-0.279 rad).
     - `templeWhiplash = 25`: lateral whiplash + knee buckle.
     - `koSlowMo = 35`: 0.25x time dilation on knockout + 3-phase atonic collapse.

5. **Combat Targets & Indestructible Training Dummy (`assets/dojo.js:102-280`)**:
   - `TrainingDummy` class has `x, y, w = 20, h = 32, hp = 1000, maxHp = 1000, flashT, wobble`.
   - Method `hurt(dmg, dir, opts)`:
     - Sets `this.flashT = 8`, `this.wobble = (dir || 1) * 6`.
     - Spawns floating damage numbers with crit colors.
     - Never permanently dies (`return false;`), resets HP for continuous sandbox training.
   - Supports 4 modes: `'NONE'`, `'BLOCK'`, `'PARRY'`, `'FIGHT BACK'`.

6. **Automated Verification Suite (`package.json:9`)**:
   - `npm test` executes 15 distinct test suites: `test_server.js`, `test_operative.mjs`, `test_double_jump.mjs`, `test_operative_customizer.mjs`, `test_bosses_and_pvp.mjs`, `test_martial_arts.mjs`, `test_mastery.mjs`, `test_dojo_pvp_modes.mjs`, `test_guard_fighters.mjs`, `test_anatomy.mjs`, `test_pixel_vfx.mjs`, `test_combat_overhaul.mjs`, `test:spritefusion_vfx`, `test_katana_combat_and_vfx.mjs`, `test_katana_enemies_ai.mjs`.
   - All proposed interfaces must maintain total compatibility with these test suites.

---

## 2. Logic Chain

1. **Alignment with 3D Skeleton Hierarchy (R1)**:
   - From peer explorer (`explorer_skeleton_3d`), the 3D skeleton comprises 10 fixed-length bone segments:
     - Root: `pelvis` (anchor at hips, [x, y, z])
     - Trunk: `spine`, `chest`, `head`
     - Upper Body: `lShoulder -> lUpperArm -> lForearm -> lHand`, `rShoulder -> rUpperArm -> rForearm -> rHand -> weaponMount`
     - Lower Body: `lThigh -> lShin -> lFoot`, `rThigh -> rShin -> rFoot`
   - Therefore, a declarative act pose must specify 3D Euler rotation angles $(\text{pitch}, \text{yaw}, \text{roll})$ for each joint, plus root offset $[dx, dy, dz]$ in character-space.

2. **Declarative Act Pose List vs. Continuous Physics**:
   - Fighting games and reference animations derive their punchy feel from deliberate pose staging:
     - Anticipation (wind-up / coil): slow, high-tension pose hold.
     - Strike Snap: instantaneous 1–2 frame transition to the impact frame (`outExpo` easing).
     - Follow-through / Overshoot: weapon and torso whip past the contact plane.
     - Recovery: smooth return to neutral combat idle.
   - Stepped visual pacing requires holding poses for 5 engine ticks (giving a 12 fps stepped projection look at 60 fps engine rate).
   - Therefore, movement moves should be represented as declarative arrays of timestamped keyframe objects with explicit hold ticks, transition curves, active hitbox intervals, and VFX trigger hooks.

3. **Biomechanics of the 4 Core Movements**:
   - **Dash Strike**: Requires low crouched coil ($\text{pelvis } dy = +8\text{px}$, deep knee flexion, scabbard grip), followed by an explosive forward lunge ($vx = \text{facing} \times 9.5\text{px/f}$) with violent chest/torso yaw rotation driving a horizontal trailing blade arc.
   - **2-Hit Sword Combo**:
     - *Hit 1 (Downward Cleave)*: High overhead wind-up, forward step, torso forward flexion ($\text{pitch} = +30^\circ$, $\text{yaw} = +45^\circ$) swinging blade diagonally down across target torso with slight downward pin.
     - *Hit 2 (Coiled Rising Slash)*: Sinks low into knees from Hit 1's follow-through, then springs upward ($vy = -4.5\text{px/f}$) with upward spinal extension ($\text{pitch} = -25^\circ$) launching the target into an anti-air juggle state.
   - **Ground Pound / Overhead Slam**: Aerial two-handed weapon grip held overhead during apex hang, inverts into vertical downward plunge ($vy = +12.0\text{px/f}$), impacting the floor with massive 64px radius seismic shockwave, floor cracks, and outward launch knockback.
   - **360° Spin**: Counter-twist coil ($\text{yaw} = -80^\circ$), followed by a full $360^\circ$ continuous yaw sweep around the spine axis across 8 frames ($45^\circ/\text{frame}$), creating a cylindrical perimeter hitbox with radial outward knockback.

4. **Combat Impact Feedback Architecture**:
   - **Hit-Stop Freeze Frame**: By hooking into `NR.game.hitStop`, character poses freeze for 4–8 frames upon hit confirmation. The visual contrast between frozen combatant pixels and actively animating 60 fps particle VFX produces the signature arcade hit impact.
   - **Target Silhouette White Flash**: When `target.flashT > 0`, the pixel projection rasterizer overrides all projected limb/clothing colors to solid `#ffffff`. This creates an instant high-contrast flash on contact.
   - **Slash Starbursts & Weapon Trails**: The weapon tip coordinates in 3D are recorded across frames. On strike, a quad ribbon connecting hilt to tip is rasterized with a 3-tier brightness ramp (white core $\to$ neon edge $\to$ dithered shadow). On contact, an 8-spoke directional starburst (`spriteFusionImpact`) erupts from the contact point.
   - **Stun Markers & Knock-Out Indicators**: Posture breaks or heavy slams trigger `target.stun = 30`, displaying 3 orbiting golden pixel stars above the head. Fatal blows activate `NR.anatomy.triggerKoSlowMo(35)` and atonic ragdoll collapse with 22-particle voxel shatter.

---

## 3. Caveats

1. **Coordinate System Convention**:
   - In Neon Rift's 2D game world, $X$ is horizontal travel (facing $+1$ right, $-1$ left), $Y$ is vertical (positive down toward floor, negative up toward sky). In 3D bone projection, $Z$ represents perpendicular depth into/out of the screen (used for depth sorting and shoulder/arm yaw).
2. **Animation vs. Kinematics Interplay**:
   - Stepped holds (12 fps) apply to the rasterized skeleton pixels. Physics velocity integration and hit collision checks still execute every frame at 60 fps to ensure responsive, jitter-free collision detection.
3. **Multi-Target Scaling**:
   - Hit-stop durations should not multiply cumulatively when slicing multiple targets in a single swing; the maximum hit-stop of any contacted target should be applied to prevent game pacing stalls.

---

## 4. Conclusion & Complete Technical Specification

### 4.1 Declarative Timestamped 3D Pose List Schema

Every combat move is declared as an immutable sequence of keyframe pose objects conformant to the following schema:

```typescript
interface Transform3D {
  pitch: number; // Rotation around X-axis (flexion/extension, radians)
  yaw: number;   // Rotation around Y-axis (twist/rotation, radians)
  roll: number;  // Rotation around Z-axis (lateral abduction/tilt, radians)
}

interface ActPoseKeyframe {
  id: string;               // Keyframe identifier (e.g. 'dash_coil', 'dash_strike')
  t: number;                // Normalized progress [0.0 ... 1.0]
  frame: number;            // Local frame index within move duration
  holdTicks: number;        // Stepped keyframe hold duration (e.g. 3-5 ticks for 12 fps pacing)
  phase: 'anticipation' | 'strike' | 'impact' | 'followThrough' | 'recovery';
  transition: 'snap' | 'hold' | 'smooth' | 'outExpo' | 'outBack';
  
  // Root displacement in character space
  root: {
    x: number;              // Horizontal translation offset (pixels)
    y: number;              // Vertical translation offset (pixels, + = down)
    z: number;              // Depth translation offset (pixels)
    pitch: number;          // Full-body forward/backward tilt
    yaw: number;            // Full-body facing rotation (radians)
    roll: number;           // Full-body lateral lean
  };
  
  // Joint local Euler angles (pitch, yaw, roll in radians)
  joints: {
    pelvis: Transform3D;
    spine: Transform3D;
    chest: Transform3D;
    head: Transform3D;
    lShoulder: Transform3D;
    lUpperArm: Transform3D;
    lForearm: Transform3D;
    lHand: Transform3D;
    rShoulder: Transform3D;
    rUpperArm: Transform3D;
    rForearm: Transform3D;
    rHand: Transform3D;
    lThigh: Transform3D;
    lShin: Transform3D;
    lFoot: Transform3D;
    rThigh: Transform3D;
    rShin: Transform3D;
    rFoot: Transform3D;
    weaponMount: Transform3D & {
      grip: 'oneHand' | 'twoHand';
      offset: [number, number, number]; // [x, y, z] relative to dominant hand
    };
  };

  // Trailing Blade Arc definition for this keyframe
  bladeArc?: {
    active: boolean;
    startAngle: number;     // Starting angle in screen space (radians)
    endAngle: number;       // Ending angle in screen space (radians)
    radius: number;         // Arc reach radius (pixels)
    width: number;          // Crescent width (pixels)
    tilt: number;           // 3D tilt of the slash plane
    squash: number;         // Vertical squash factor (0.5 - 0.7 for perspective)
    colCore: string;        // Inner white-hot core color
    colEdge: string;        // Outer luminous edge color
  };

  // Combat collision hitbox active in this keyframe window
  hitbox?: {
    active: boolean;
    offset: [number, number, number]; // [x, y, z] relative to character center
    size: [number, number, number];   // [w, h, depth]
    dmgMul: number;         // Move damage multiplier against base attack
    knockback: [number, number]; // [horizontal_impulse, vertical_impulse]
    hitStop: number;        // Freeze frame duration on contact (frames)
    flags?: {
      launcher?: boolean;   // Launches target into anti-air juggle
      downSpike?: boolean;  // Spikes airborne target straight down
      groundSlam?: boolean; // Radial ground impact shockwave
      aoeRadius?: number;   // Circular AOE radius
    };
  };

  // Procedural VFX triggers on entering this keyframe
  vfxEvents?: Array<{
    type: 'slashArc' | 'starburst' | 'dustPuff' | 'floorCracks' | 'glint' | 'afterimage';
    params: Record<string, any>;
  }>;
}
```

---

### 4.2 The 4 Core Sword Movements Specification

#### Move 1: Dash Strike (Iaijutsu Lunge)
- **Concept**: Low crouched coil into an explosive forward lunge with violent torso rotation driving a trailing horizontal slash.
- **Total Duration**: 24 engine frames (~0.40s).
- **Keyframe Sequence**:

| Frame (Tick) | Phase | Root Offset `[x,y,z]` | Torso Yaw | Weapon Grip | Hitbox | VFX Hooks |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **0 – 6** | `anticipation` (Low Coil) | `[-4, +8, 0]` | `-35°` (-0.61 rad) | Two-hand waist hold on saya | Inactive | Scabbard glint starburst at hilt (`iaiGlint`); rear dust puff `dustPuff(facing, -1)` |
| **7 – 10** | `strike` (Snap Lunge) | `[+18, +2, 0]` | `+65°` (+1.13 rad) | Right-hand snap draw | **ACTIVE**: Reach 56px, H 24px, Dmg 1.4x, Knock `[6.5, -1.2]`, HitStop 6f | Horizontal cyan-white slash crescent (`radius: 52px, squash: 0.52`); 3 afterimage silhouette clones |
| **11 – 16** | `followThrough` (Overshoot) | `[+24, 0, 0]` | `+80°` (+1.40 rad) | Full extension backward | Inactive | Trailing spark motes dissolving; front knee braces into firm post |
| **17 – 24** | `recovery` (Reseat) | `[+20, 0, 0] -> [0,0,0]` | `+80° -> 0°` | Returns to ready stance | Inactive | Torso untwists to combat neutral; cancel window opens at frame 20 |

- **Kinematic Impulse**: At frame 7, player receives an explosive forward impulse: $vx = \text{facing} \times 9.5\text{px/f}$. At frame 11, velocity decelerates with friction damping $d = 0.86$.

---

#### Move 2: 2-Hit Sword Combo (Cleave + Rising Slash)
- **Concept**: Downward diagonal cleave flowing seamlessly into a low-coiled upward rising anti-air launcher.
- **Total Duration**: 18 frames (Hit 1) + 20 frames (Hit 2). Total sequence = 38 frames.

##### Hit 1: Downward Diagonal Cleave (Kesa-Giri)
| Frame (Tick) | Phase | Root Offset `[x,y,z]` | Torso Pitch / Yaw | Weapon Pitch | Hitbox | VFX Hooks |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **0 – 4** | `anticipation` (High Wind-Up) | `[0, -3, 0]` | Pitch `-15°`, Yaw `-35°` | Over-shoulder `-115°` | Inactive | Blade tip glint; slight back-step |
| **5 – 8** | `strike` (Diagonal Cleave) | `[+8, +4, 0]` | Pitch `+30°`, Yaw `+45°` | Slashes down `-45°` | **ACTIVE**: Reach 42px, H 36px, Dmg 1.25x, Knock `[4.0, +1.5]`, HitStop 5f | Diagonal downward slash crescent (`radius: 44px, tilt: -0.78 rad`); floor spark on tip passing floor |
| **9 – 13** | `followThrough` | `[+10, +5, 0]` | Pitch `+35°`, Yaw `+50°` | Embedded near floor | Inactive | Trailing sparks; blade edge halts near floor |
| **14 – 18** | `recovery / comboLink` | Transitioning | Neutralizing | Sinks into knee bend | Inactive | **Combo input window**: pressing attack initiates Hit 2 immediately |

##### Hit 2: Coiled Upward Rising Slash (Kiri-Age)
| Frame (Tick) | Phase | Root Offset `[x,y,z]` | Torso Pitch / Yaw | Weapon Pitch | Hitbox | VFX Hooks |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **0 – 3** | `anticipation` (Low Coil) | `[+2, +6, 0]` | Pitch `+20°`, Yaw `-40°` | Low hip hold `-20°` | Inactive | Deep knee flexion; kinetic coil |
| **4 – 8** | `strike` (Rising Slash) | `[+6, -6, 0]` | Pitch `-25°`, Yaw `+50°` | Rising vertical `+75°` | **ACTIVE**: Reach 44px, H 48px, Dmg 1.55x, Knock `[4.8, -6.5]`, HitStop 6f, `launcher: true` | Upward rising slash crescent (`radius: 46px, tilt: +1.05 rad`); upward ground dust puff |
| **9 – 14** | `followThrough` (Apex Hang) | `[+6, -8, 0]` | Pitch `-20°`, Yaw `+55°` | High skyward extension | Inactive | Airborne apex hang; launches enemy into juggle flight |
| **15 – 20** | `recovery` (Landing) | Sinks to `[0, 0, 0]` | Restores to `0°, 0°` | Lowers to chūdan guard | Inactive | Player lands, regains neutral movement |

---

#### Move 3: Ground Pound / Overhead Slam
- **Concept**: Two-handed aerial weapon hold leaping downward into a catastrophic ground slam impact.
- **Total Duration**: 10f jump + 4f apex hang + downward dive + 20f impact recovery.
- **Keyframe Sequence**:

| Frame (Tick) | Phase | Root State | Joint & Blade Angles | Hitbox | VFX Hooks |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0 – 9** | `anticipation` (Aerial Ascent) | $vy = -7.5\text{px/f}$, legs tucked | Torso arched back ($-20^\circ$), two-handed grip locking blade vertically overhead | Inactive | Upward ground jump dust puffs; aerial charge glint |
| **10 – 13** | `anticipation` (Apex Inversion) | $vy \approx 0$ (hang frames) | Two-handed grip pivots $180^\circ$: blade points directly downward | Inactive | Micro-freeze anticipation hold |
| **14 – Dive** | `strike` (Terminal Dive) | $vy = +12.0\text{px/f}$, $vx = 0$ | Torso straight down, blade driving down between hands | **ACTIVE**: Vertical dive hurtbox, Dmg 1.6x, DownSpike `[0, +8.5]` | Vertical air compression lines; trailing speed streaks |
| **Landing** | `impact` (Ground Slam) | Contact with solid floor, $dy = +10\text{px}$ crouch | Deep crouch, both arms driving blade into the floor | **ACTIVE (AOE)**: Radius 64px, Dmg 2.2x, Radial Knock `[dx*8.5, -4.5]`, HitStop 8f | 1. `floorCracks` (48px radius)<br>2. `shockwaveRipple` (42px radius, 0.65 squash)<br>3. Dual `dustPuff` (left & right)<br>4. 14 bouncing debris particles<br>5. `cam.kick(4.5)` |
| **+1 – +20** | `recovery` (Extricate Blade) | Sinks into ground, then rises | Pulls embedded katana from floor, rises to neutral | Inactive | Smoke motes drifting upward; full control returned at frame 16 |

---

#### Move 4: 360° Spin (Senpū-Zan / Cyclone Cleave)
- **Concept**: Full $360^\circ$ continuous cylindrical yaw rotation around the spine axis sweeping the blade in a circular perimeter.
- **Total Duration**: 26 engine frames (~0.43s).
- **Keyframe Sequence**:

| Frame (Tick) | Phase | Root Offset | Spine / Chest Yaw | Blade Angle / Radius | Hitbox | VFX Hooks |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0 – 6** | `anticipation` (Counter-Twist) | `[0, +4, 0]` | Yaw `-80°` (-1.40 rad) | Blade held tight across opposite hip | Inactive | Circular floor dust swirl ($r = 14\text{px}$); low coil |
| **7 – 14** | `strike` (360° Spin Sweep) | `[+4, +2, 0]` | Yaw rotates `-80° -> +280°` ($45^\circ/\text{frame}$) | Blade extended horizontally at full radius ($r = 48\text{px}$) | **ACTIVE**: Full 360° circle $r = 50\text{px}$, Dmg 1.8x, Radial Knock `[cos(θ)*7.0, -2.0]`, HitStop 6f | Full circular 360° slash disc with dual-tone edge (white core, cyan outer edge); tangential spark ejection |
| **15 – 19** | `followThrough` (Centrifugal Overshoot) | `[+2, 0, 0]` | Yaw overshoots to `+380°` | Blade finishes circle, momentum checks | Inactive | Decelerating spin; foot plants firmly on floor |
| **20 – 26** | `recovery` (Center Reset) | `[0, 0, 0]` | Yaw resets to `0°` | Returns to ready stance | Inactive | Full control returned at frame 22 |

---

### 4.3 Combat Impact Feedback & Visual Effects Pipeline

```
                                  [WEAPON HIT REGISTERED]
                                             │
             ┌───────────────────────────────┼───────────────────────────────┐
             ▼                               ▼                               ▼
    [GLOBAL HIT-STOP]              [TARGET REACTION]                 [VFX GENERATION]
  NR.game.hitStop = 4..8f        target.flashT = 6..8f           spriteFusionImpact(x, y)
             │                   (Render Pure #ffffff)             (8-Spoke Starburst)
   Game Loop Logic Pauses                    │                               │
(Player/Enemies/Physics Hold)    target.wobble = dir * 6            spriteFusionSlash()
             │                               │                     (Dual-Layer Crescent)
    VFX & Camera Kick                        ▼                               │
 Continue Updating at 60fps      Heavy Hit / Posture Break?                  ▼
                                     ├── YES: target.stun = 30     [WEAPON MOTION TRAIL]
                                     │        (Orbiting Stars)      Last 5 Keyframes Ribbon
                                     └── LETHAL: KO Collapse       (White -> Neon -> Dither)
                                         koSlowMo = 35f (0.25x)
                                         + Voxel Shatter (22p)
```

1. **Weapon Motion Trails**:
   - Maintains a ring buffer of the blade's 3D tip and hilt world coordinates:
     $\text{TrailPoint}_k = \{ \text{tip: } [x, y, z], \text{hilt: } [x, y, z], \text{age: } 0 \dots 5 \}$.
   - Quad ribbon rasterization: Connects $[\text{hilt}_k, \text{tip}_k]$ to $[\text{hilt}_{k-1}, \text{tip}_{k-1}]$.
   - Shading:
     - Age 0–1 (Head): Solid `#ffffff` (white-hot plasma).
     - Age 2–3 (Mid): Palette neon (`#00f0ff` or `#ff007f`).
     - Age 4–5 (Tail): Shadow shade (`#149fc9`) dithered using the 4x4 Bayer matrix to transparency.

2. **Slash Starbursts**:
   - Triggered at the exact coordinates of blade-to-hurtbox intersection.
   - Built on Hugo Duprez's 8-spoke impact model:
     - 8 asymmetric radial spikes oriented along the reflection normal angle $B$.
     - Frame 1: Sharp 8-point white-hot diamond star (solid `#ffffff` core, 18px ray length).
     - Frame 2: Expanding tapered star with colored rim.
     - Frame 3–5: 4 kinetic shards flying with orbital curvature + expanding 1px shock ring + 8 bouncing sparks.

3. **Hit-Stop Freeze Frames**:
   - Connects to existing engine `NR.game.hitStop`:
     - Light Combo: 4 frames.
     - Dash Strike & 360° Spin: 6 frames.
     - Ground Slam & Finisher: 8 frames.
   - During hit-stop, player and enemy animations remain frozen on their contact pose while particle VFX continue running at 60 fps.

4. **Target Silhouette White Flash**:
   - In target entity: sets `this.flashT = 6` (or 8 for heavy hits).
   - In the 2D projection rasterizer:
     ```javascript
     if (combatant.flashT > 0) {
       // Render all projected bone capsules and character pixels as solid #ffffff
       ctx.fillStyle = '#ffffff';
     }
     ```

5. **Overhead Stun Markers**:
   - When target posture breaks or heavy hit lands: `target.stun = 30`.
   - Render: 3 golden pixel stars (`#ffbe00`) rotating in an elliptical orbit above the head:
     $$\begin{aligned}
     x_i &= \text{target.cx} + \cos\left(\theta + \frac{2\pi i}{3}\right) \times 8 \\
     y_i &= \text{target.y} - 14 + \sin\left(\theta + \frac{2\pi i}{3}\right) \times 3
     \end{aligned}$$
     where $\theta = t \times 0.18\text{ rad/f}$.

6. **Knock-Out Indicators & Slow-Motion Collapse**:
   - Lethal blow triggers:
     1. `NR.anatomy.triggerKoSlowMo(35)` (smooth 0.25x time dilation).
     2. Floating high-contrast `'K.O.'` banner with double-width pixel font.
     3. 3-phase atonic collapse:
        - Phase 1 (f0–10): Cervical whiplash backward extension (-16°).
        - Phase 2 (f11–24): Limp arm drop & knee buckle.
        - Phase 3 (f25–40): Torso folds forward onto floor with 22-particle voxel collapse (`pixelVFX.voxelCollapse`).

---

### 4.4 Target & Training Dummy Support

The combat system natively integrates with:
1. **Player Operative (`NR.Player`)**:
   - Full 4-move input state machine:
     - `J`: 2-Hit Combo (Cleave $\to$ Rising Slash).
     - `→ + J` (or dodge cancel): Dash Strike.
     - `Air ↓ + J` (or `S + J` in air): Ground Pound / Overhead Slam.
     - `↑ + J` (or special combo link): 360° Spin.
   - Directional buffers and cancel windows ensure fluid gameplay.
2. **Indestructible Training Dummy (`NR.TrainingDummy` in `assets/dojo.js`)**:
   - Receives hits via `dummy.hurt(dmg, dir, opts)`:
     - Displays floating damage numbers.
     - Flashes solid white silhouette (`this.flashT = 8`).
     - Experiences physical wobble (`this.wobble = dir * 6`).
     - Takes stun markers (`this.staggerT = 30`).
     - Resets HP to 1000 without dying, enabling limitless combat practice.
3. **Enemy Combatants (`NR.Enemy` in `assets/fighters.js` & `assets/index-BoreHQCk.js`)**:
   - Street fighters, bosses, and bots respond to knockback vectors, anti-air launchers, downward spikes, and KO collapse.

---

## 5. Verification Method

### 5.1 Automated Test Verification
Run the standard Neon Rift verification suite to ensure zero regressions:
```bash
npm test
```
Specific tests covering combat and VFX:
1. `node test_katana_combat_and_vfx.mjs`:
   - Validates weapon registration, weapon swap with zero state loss, combo progression, and VFX generation.
2. `node test_anatomy.mjs`:
   - Validates kinetic chain calculations, body crunch, head snap, whiplash, and KO slow-motion.
3. `node test_combat_overhaul.mjs`:
   - Validates procedural slash arcs, integer grid coordinates, and non-freezing death sequence.
4. `node test_dojo_pvp_modes.mjs`:
   - Validates training dummy modes, hit reception, damage numbers, and wobble.

### 5.2 Browser Playthrough & Visual Inspection
1. Start the local server:
   ```bash
   node server.js
   ```
2. Open `http://localhost:3000` in browser (or production build at `https://neon-rift-bice.vercel.app`).
3. In Dojo / Combat:
   - Execute **Dash Strike** (`→ + J`): verify crouched coil, forward lunge with torso rotation, trailing cyan slash crescent, and trailing afterimages.
   - Execute **2-Hit Combo** (`J -> J`): verify downward diagonal cleave followed by coiled rising slash, and verify target is launched into the air.
   - Execute **Ground Pound** (jump into air, press `↓ + J`): verify apex hang, vertical downward dive, floor crater cracks (`floorCracks`), horizontal shockwave ripple, and dual dust puffs.
   - Execute **360° Spin** (`↑ + J` or spin attack): verify full 360° yaw spin around spine axis with circular perimeter hitbox and radial knockback.
   - Hit **Training Dummy**: verify 6-frame hit-stop freeze, solid white silhouette flash, floating damage numbers, and 3 orbiting golden stun stars upon posture break.

### 5.3 Invalidation Conditions
- Any move failing to exhibit distinct anticipation, snap strike, and follow-through phases.
- Hit-stop freezing the particle VFX loop or camera instead of just character entities.
- Target not flashing solid white silhouette on hit.
- Failure of any existing test in `npm test`.
