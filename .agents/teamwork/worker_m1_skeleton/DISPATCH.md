# Task Assignment: worker_m1_skeleton

## Working Directory
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m1_skeleton\

## Identity
teamwork_worker

## Authoritative Request
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md

## Scope & Write Ownership
Exclusively owned files:
- `assets/skeleton.js`
- `public/assets/skeleton.js`
- `index.html` (add script tag for `skeleton.js`)
- `public/index.html` (add script tag for `skeleton.js`)
- Unit test verification script for skeleton

## Instructions
Implement Milestone M1: 3D Skeleton Anatomy & 2D Pixel Projection Engine as detailed in `PROJECT.md` and the explorer handoff `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_skeleton_3d\handoff.md`:
1. Implement `assets/skeleton.js`:
   - 14-bone hierarchy (pelvis root, spine, chest, head sphere, clavicle sockets, upper arms, forearms, hands, weapon mount, hip sockets, thighs, calves, feet) with strict fixed bone lengths.
   - 3D rotation (pitch, yaw, roll) and forward kinematics (FK) solver `solveFK(pose)` converting Euler angles to 3D joint and bone positions.
   - Z-depth sorting along the camera Z axis so limbs and weapon naturally pass in front of or behind the torso during 3D rotations and 360° yaw sweeps.
   - 2D orthographic side-profile pixel projection rasterizer with directional cel-shading light vector $\vec{L} = \text{normalize}([-0.4, -0.8, 0.5])$ into 3-tier palette (highlight, midtone, shadow) and 1px dark ink outline dilation.
   - Stepped 12 fps keyframe holds ($S = 5$ ticks hold at 60 fps) decoupled from 60 fps particle and trail effects.
   - Expose cleanly under `window.NR = window.NR || {}; window.NR.skeleton = ...` (and support Node ESM / CommonJS export for automated tests).
2. Sync `assets/skeleton.js` to `public/assets/skeleton.js`.
3. Add `<script type="module" crossorigin src="./assets/skeleton.js"></script>` to `index.html` and `public/index.html` (positioned after `pixel-vfx.js` and `anatomy.js`, before `katana-combat.js`).
4. Write a standalone test script to verify bone chain lengths, FK solving, 3D rotation, Z-sorting, and projection rasterization. Run tests and verify 100% pass.
5. Update `progress.md` with your liveness heartbeat and write your completion report to `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m1_skeleton\handoff.md`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.


## 2026-10-31T14:57:00Z
Received dispatch from parent 48c7ac50-6382-4bdb-ba12-e3169eeea775:
Implement Milestone M1: 3D Skeleton Anatomy & 2D Pixel Projection Engine in assets/skeleton.js and public/assets/skeleton.js, wire up index.html and public/index.html, write test verification.
