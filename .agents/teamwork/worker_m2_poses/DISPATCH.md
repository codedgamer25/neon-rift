# Task Assignment: worker_m2_poses

## Working Directory
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m2_poses\

## Identity
teamwork_worker

## Authoritative Request
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md

## Scope & Write Ownership
Exclusively owned files:
- `assets/act-poses.js`
- `public/assets/act-poses.js`
- `index.html` (script tag for `act-poses.js`)
- `public/index.html` (script tag for `act-poses.js`)
- `assets/operative.js` (integration of 3D skeleton pose evaluation during attack states)
- `assets/katana-combat.js` (binding of the 4 core movements to player controls and attack state machine)
- `test_act_poses_m2.mjs` (unit test verification script)

## Instructions
Implement Milestone M2: Declarative Act Pose Lists & 4 Core Sword Movements as specified in `PROJECT.md` and technical handoffs `explorer_pose_combat/handoff.md` and `explorer_skeleton_3d/handoff.md`:
1. Implement `assets/act-poses.js`:
   - Typed/structured declarative schema for timestamped 3D pose keyframes (`ActPoseKeyframe`: ticks, local joint pitch/yaw/roll for 14 bones, root offset $[dx, dy, dz]$, hold ticks for 12 fps stepped pacing, active hitbox intervals, VFX trigger hooks).
   - Implement the 4 core movements:
     1. **Dash Strike**: Low crouched coil (anticipation hold, root drop +8px, saya grip), explosive snap lunge ($vx = face * 9.5$), chest yaw rotation (+65°), trailing slash arc, decelerating follow-through.
     2. **Sword Combo (2-Hit Sequence)**: Hit 1 downward diagonal cleave (`kesa-giri`, overhead windup to downward cleave) linking into Hit 2 coiled upward rising slash (`kiri-age`, crouch lift, $vy = -4.5$, anti-air launch).
     3. **Ground Pound / Overhead Slam**: Aerial jump, two-handed vertical overhead blade hold, apex pause, terminal dive plunge ($vy = 12.0$), seismic ground impact.
     4. **360° Spin**: Counter-twist coil (yaw -80°), full 360° yaw spin around spine axis (0° -> 90° -> 180° -> 270° -> 360°) sweeping blade in circular perimeter with radial knockback.
   - Interpolator / evaluator `evaluatePose(moveId, currentTick, totalDur)` providing stepped 12 fps keyframe poses or `outExpo` snap strikes.
   - Export to `window.NR.actPoses` with Node ESM/CommonJS support.
2. Mirror `assets/act-poses.js` to `public/assets/act-poses.js` and inject script tags into `index.html` and `public/index.html` (after `skeleton.js`, before `katana-combat.js`).
3. Integrate with `assets/operative.js` and `assets/katana-combat.js`:
   - In `assets/operative.js`, hook `state === 'attack'` to query `NR.actPoses.evaluatePose` and render via `NR.skeleton.renderSteppedPose` or `NR.skeleton.rasterizePose`.
   - In `assets/katana-combat.js`, map the 4 movements into player input states and combo progression.
4. Verify with standalone `test_act_poses_m2.mjs` and run full regression suite `npm test`.
5. Update `progress.md` with your liveness heartbeat and write your completion report to `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m2_poses\handoff.md`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.


## 2026-10-31T15:08:20Z
You are worker_m2_poses (teamwork_worker).
Your working directory is: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m2_poses\
Read your task dispatch at c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m2_poses\DISPATCH.md, the master specification at c:\Users\HP\Downloads\neon-rift\.agents\teamwork\orchestrator\PROJECT.md, and the authoritative user request at c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md. Also read the technical specifications in c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_pose_combat\handoff.md and c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_skeleton_3d\handoff.md.

Scope & Write Ownership:
- assets/act-poses.js
- public/assets/act-poses.js
- index.html (add script tag for act-poses.js)
- public/index.html (add script tag for act-poses.js)
- assets/operative.js (integrate 3D skeleton pose evaluation during attack states)
- assets/katana-combat.js (bind the 4 core movements to player controls and attack state machine)
- test_act_poses_m2.mjs (unit test verification script)


## 2026-10-31T15:18:38Z
**Context**: Milestone M2 Progress Check
**Content**: Please provide a status update on Milestone M2 deliverables:
1. `assets/act-poses.js` (and mirror in `public/assets/act-poses.js`)
2. Integration into `assets/operative.js` and `assets/katana-combat.js`
3. Script tags in `index.html` and `public/index.html`
4. Test verification (`test_act_poses_m2.mjs` and `npm test`)
**Action**: Report current progress and update your `progress.md`.
