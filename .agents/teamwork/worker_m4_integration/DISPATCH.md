# Task Assignment: worker_m4_integration

## Working Directory
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m4_integration\

## Identity
teamwork_worker

## Authoritative Request
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md

## Scope & Write Ownership
Exclusively owned files:
- `test_skeleton_act_combat.mjs`
- `package.json`
- Any minor harmonization needed across `index.html` and `public/` assets

## Instructions
Harmonize the test suite and finalize game integration:
1. Author master automated test suite `test_skeleton_act_combat.mjs` with 7 stages verifying all R1-R4 requirements:
   - Stage 1: 14-Bone Hierarchy & Forward Kinematics (pelvis, spine, chest, head, shoulders, arms, hands, legs, feet, weapon mount, fixed bone length invariance).
   - Stage 2: 3D Rotation (Pitch, Yaw, Roll) & Z-Depth Sorting (Painter's algorithm across 360° yaw spin).
   - Stage 3: 2D Side-Profile Pixel Projection Rasterizer (directional cel-shading light vector normalize([-0.4, -0.8, 0.5]) & 1px dark ink outline dilation).
   - Stage 4: 12 FPS Stepped Keyframe Holds & 60 FPS Particle VFX Decoupling.
   - Stage 5: Declarative Act Pose Lists for the 4 Sword Movements (Dash Strike, 2-Hit Combo cleave/rising slash, Ground Pound slam, 360° Spin).
   - Stage 6: Player Controls & Combat Impact Feedback (hit-stop freeze frames, knockback impulses, target solid white silhouette flash `flashT`, overhead stun markers, dummy & fighter reception).
   - Stage 7: Full System Verification across Operative, Dojo, and Fighters.
2. In `package.json`:
   - Add script `"test:skeleton": "node test_skeleton_act_combat.mjs"`.
   - Update script `"test"` to include `&& node test_skeleton_act_combat.mjs`.
3. Verify that `npm test` runs all test suites (now 16 suites) with 100% pass and 0 errors.
4. Ensure `assets/` and `public/assets/` are in complete sync (`index.html` and `public/index.html`, `skeleton.js`, `act-poses.js`, `pixel-vfx.js`, `katana-combat.js`, `dojo.js`, `fighters.js`, `operative.js`).
5. Update `progress.md` with your liveness heartbeat and write your completion report to `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m4_integration\handoff.md`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.


## 2026-10-31T16:10:08Z
[Message] timestamp=2026-10-31T16:10:08Z sender=48c7ac50-6382-4bdb-ba12-e3169eeea775 priority=MESSAGE_PRIORITY_HIGH content=You are worker_m4_integration (teamwork_worker).
Your working directory is: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m4_integration\
Read your task dispatch at c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m4_integration\DISPATCH.md, the master specification at c:\Users\HP\Downloads\neon-rift\.agents\teamwork\orchestrator\PROJECT.md, and the authoritative user request at c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md. Also review the milestone handoffs:
- c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m1_skeleton\handoff.md
- c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m2_poses\handoff.md
- c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m3_vfx\handoff.md

Scope & Write Ownership:
- test_skeleton_act_combat.mjs
- package.json
- Assets synchronization checks between assets/ and public/assets/

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Key Deliverables:
1. Create test_skeleton_act_combat.mjs with 7 thorough test stages validating:
   - Stage 1: 14-Bone Hierarchy & Forward Kinematics (invariance of bone lengths).
   - Stage 2: 3D Rotation (Pitch, Yaw, Roll) & Z-Depth Sorting across 360° yaw spin.
   - Stage 3: 2D Pixel Projection Rasterizer (directional cel-shading light vector normalize([-0.4, -0.8, 0.5]) & 1px dark ink outlines).
   - Stage 4: 12 FPS Stepped Pacing & 60 FPS Particle VFX Decoupling.
   - Stage 5: Declarative Act Pose Lists for the 4 Sword Movements (Dash Strike, 2-Hit Combo, Ground Pound, 360° Spin).
   - Stage 6: Player Controls & Combat Impact Feedback (hit-stop freeze frames, knockback impulses, target solid white flash, stun markers, dummy & fighter reception).
   - Stage 7: Full System Verification.
2. Update package.json to include "test:skeleton" and append it to "test".
3. Verify that npm test executes cleanly with 100% pass across all 16 test suites.
4. Verify that public/assets/ and public/index.html are perfectly synchronized with assets/ and index.html.
5. Update progress.md and write completion report to c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m4_integration\handoff.md. Send a completion message when done.


## 2026-10-31T16:21:28Z
[Message] timestamp=2026-10-31T16:21:28Z sender=48c7ac50-6382-4bdb-ba12-e3169eeea775 priority=MESSAGE_PRIORITY_HIGH content=**Context**: Milestone M4 Integration Progress Check
**Content**: Status update request:
- How is authoring of `test_skeleton_act_combat.mjs` progressing?
- Have the 7 validation stages been drafted and verified?
- Any blockers on package.json registration or `npm test` runs?
**Action**: Continue work and update `progress.md`.
