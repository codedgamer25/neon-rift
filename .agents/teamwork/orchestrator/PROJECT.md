# Project: 3D Skeleton Anatomy, 2D Pixel Projection & Acted Sword Combat

## Architecture
Neon Rift is a high-octane 2D retro-cyberpunk action web game running in a 480x270 integer pixel grid with a 60 FPS update loop. This expansion integrates a 3D bone skeleton model, 2D side-profile pixel projection rasterizer with directional cel-shading and 1px dark ink outlines, declarative timestamped 3D act poses for 4 core sword movements, and combat impact VFX with stepped 12 FPS keyframe holds decoupled from 60 FPS particles and hit-stop physics freezes.

### Module Boundaries & Data Flow
1. **`assets/skeleton.js` (Engine Module)**:
   - Contains the 14-bone hierarchical skeleton tree with fixed-length bone chains.
   - Computes 3D forward kinematics (pitch, yaw, roll) and Z-depth sorting (Painter's algorithm).
   - Rasterizes volumetric bone capsules onto an offscreen canvas with 3-tier directional cel-shading ($\vec{L} = \text{normalize}([-0.4, -0.8, 0.5])$).
   - Generates 1px dark ink outlines via 8-way dilation and composites to sprite.
   - Manages 12 FPS stepped keyframe holds ($S = 5$ ticks) decoupled from 60 FPS VFX updates.
2. **`assets/act-poses.js` (Declarative Pose System)**:
   - Declarative timestamped 3D pose lists with anticipation wind-up, snap strikes (`outExpo`), and follow-through.
   - Authors the 4 core movements: Dash Strike, 2-Hit Cleave/Slash Combo, Ground Pound / Overhead Slam, and 360° Spin.
3. **`assets/katana-combat.js` & `assets/operative.js` (Combat & Player State)**:
   - Maps player inputs to the 4 core moves.
   - Renders operative using `NR.skeleton.renderSteppedPose` during attacks.
   - Generates motion trails, slash VFX, and triggers hit checks.
4. **`assets/pixel-vfx.js`, `assets/dojo.js`, `assets/fighters.js` (Combat Impact & Targets)**:
   - Hit-stop freeze frames (`NR.game.hitStop`), camera shakes, and zero-GC particle systems.
   - Target silhouette white flashes (`target.flashT > 0`), overhead stun markers, and knock-out indicators on training dummies and combat targets.
5. **`test_skeleton_act_combat.mjs` & `package.json` (Verification)**:
   - Automated test suite validating all R1-R4 requirements, integrated into `npm test`.

---

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | 14-Bone 3D Skeleton Hierarchy | Pelvis, spine, chest, head, L/R shoulders, arms, hands, legs, feet, weapon mount with fixed bone lengths | M1 | ORIGINAL_REQUEST §R1 |
| 2 | 3D Spatial Rotation & Forward Kinematics | Pitch, yaw, roll rotations, 3D FK matrix transforms, perspective foreshortening | M1 | ORIGINAL_REQUEST §R1 |
| 3 | Z-Depth Sorting | Painter's algorithm depth sorting along Z axis, seamless front/back occlusion | M1 | ORIGINAL_REQUEST §R1 |
| 4 | 2D Side-Profile Pixel Projection & Cel-Shading | Volumetric capsule rasterization, 3-tier directional cel-shading light vector, 1px dark ink outline dilation | M1 | ORIGINAL_REQUEST §R1 |
| 5 | 12 FPS Stepped Pacing Decoupled from 60 FPS VFX | Stepped keyframe holds for skeleton (5 ticks/step) while particle VFX and trails update at 60 FPS | M1 | ORIGINAL_REQUEST §R1 |
| 6 | Declarative Act Pose Schema | Timestamped keyframe lists with joint Euler angles, root offsets, easing curves, active hitboxes | M2 | ORIGINAL_REQUEST §R2 |
| 7 | Dash Strike Movement | Low crouched coil, forward lunge with torso rotation, and trailing slash | M2 | ORIGINAL_REQUEST §R2 |
| 8 | 2-Hit Sword Combo | Downward diagonal cleave (kesa-giri) into upward rising slash (kiri-age anti-air juggle) | M2 | ORIGINAL_REQUEST §R2 |
| 9 | Ground Pound / Overhead Slam | Aerial two-handed weapon hold leaping downward into ground slam impact | M2 | ORIGINAL_REQUEST §R2 |
| 10 | 360° Spin Movement | Full yaw rotation around spine axis sweeping blade in circular perimeter | M2 | ORIGINAL_REQUEST §R2 |
| 11 | Weapon Motion Trails & Slash Starbursts | 5-keyframe quad ribbon trails and 8-spoke directional impact starbursts | M3 | ORIGINAL_REQUEST §R3 |
| 12 | Hit-Stop Freeze Frames & Knockback Impulses | Freeze entity physics for 4-8 frames via `u.hitStop` while camera and VFX run; directional velocity impulse | M3 | ORIGINAL_REQUEST §R3 |
| 13 | Target Silhouette White Flash & Stun/KO Markers | Pure `#ffffff` silhouette flash on hit, overhead rotating stun stars, 0.25x KO time dilation | M3 | ORIGINAL_REQUEST §R3 |
| 14 | Combat Targets & Training Dummies Integration | Unified hit reaction handling for `TrainingDummy`, `CyberFighter`, and regular enemies | M3 | ORIGINAL_REQUEST §R3 |
| 15 | Game Integration into Operative Controls | Bind Dash Strike, 2-Hit Combo, Ground Pound, and 360° Spin to operative inputs and combat state machine | M4 | ORIGINAL_REQUEST §R4 |
| 16 | Automated Test Suite Harmonization | Master test suite `test_skeleton_act_combat.mjs` verifying all features; 100% pass in `npm test` with 0 regressions | M4 | ORIGINAL_REQUEST §R4 |
| 17 | Production Build & Live Vercel Deployment | Build static assets to `public/`, deploy to Vercel (`https://neon-rift-bice.vercel.app`), verify 100% live HTTP 200 | M5 | ORIGINAL_REQUEST §R4 |

---

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | 3D Skeleton Anatomy & 2D Pixel Projection Engine | Implement `assets/skeleton.js` (14-bone tree, FK solver, Z-sort, cel-shader, 1px ink outline, 12 fps hold) | none | DONE |
| M2 | Declarative Act Pose Lists & 4 Core Sword Movements | Implement `assets/act-poses.js` (Dash Strike, 2-Hit Combo, Ground Pound, 360° Spin, controls binding) | M1 | DONE |
| M3 | Combat Impact Feedback, Visual Effects & Targets | Implement motion trails, starbursts, hit-stop, white flashes, stun markers across operative & dummies | M1, M2 | DONE |
| M4 | Game Integration, Automated Test Suite & Verification Gate | Integrate all modules, add `test_skeleton_act_combat.mjs`, run `npm test`, execute Reviewer/Challenger/Auditor gate | M1, M2, M3 | DONE |
| M5 | Production Vercel Build, Deployment & Live Verification | Build to `public/`, deploy to Vercel, run `test_live_deployment.mjs` | M4 | DONE |

---

## Interface Contracts

### `NR.skeleton` API (`assets/skeleton.js`)
- `NR.skeleton.BONE_DEFINITIONS`: Array of 14 bone descriptors `{ id, parent, offset: [x,y,z], length, radii: [r1, r2] }`.
- `NR.skeleton.solveFK(pose)`: Evaluates 3D bone start and end positions and world transforms for a given pose `{ root: [dx,dy,dz], joints: { [id]: { pitch, yaw, roll } } }`.
- `NR.skeleton.rasterizePose(ctx, solvedSkeleton, options)`: Sorts primitives along Z, computes directional cel-shading, rasterizes capsule quads/joints to offscreen canvas, applies 1px ink outline, and draws to target context.
- `NR.skeleton.getSteppedTick(at, holdTicks)`: Returns `Math.floor(at / holdTicks) * holdTicks` for 12 fps pacing ($S = 5$ ticks).

### `NR.actPoses` API (`assets/act-poses.js`)
- `NR.actPoses.MOVES`: Object containing the 4 core moves: `dashStrike`, `swordCombo`, `groundPound`, `spin360`.
- `NR.actPoses.evaluatePose(moveId, currentTick, totalDur)`: Evaluates interpolated 3D pose keyframe at `currentTick`.

### `NR.combat` & `NR.pixelVFX` API
- `NR.pixelVFX.impactFreeze(frames)`: Sets `NR.game.hitStop = Math.max(NR.game.hitStop || 0, frames)`.
- `target.hurt(damage, dir, options)`: Triggers white flash (`target.flashT = 8`), knockback impulse, damage numbers, and stun markers (`target.stun = 24`).

---

## Code Layout
- `assets/skeleton.js`: 3D skeleton model, FK math, Z depth-sort, 2D pixel projection rasterizer, 12 fps stepped pacing.
- `assets/act-poses.js`: Declarative timestamped 3D pose lists for the 4 core sword moves.
- `assets/katana-combat.js`: Player combat moveset, input mapping, attack state execution.
- `assets/operative.js`: Operative drawing hooks routing to 3D skeleton projection.
- `assets/pixel-vfx.js`: Motion trails, slash starbursts, ground shockwaves.
- `assets/dojo.js`: Training dummy combat reactions and drawing.
- `assets/fighters.js`: Cyber fighter combat reactions.
- `test_skeleton_act_combat.mjs`: Automated unit and integration test suite.
- `index.html` & `public/index.html`: Script module tags loading `skeleton.js` and `act-poses.js`.
- `public/assets/*`: Production static assets mirror.
