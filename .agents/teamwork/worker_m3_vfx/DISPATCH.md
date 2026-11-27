# Task Assignment: worker_m3_vfx

## Working Directory
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m3_vfx\

## Identity
teamwork_worker

## Authoritative Request
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md

## Scope & Write Ownership
Exclusively owned files:
- `assets/pixel-vfx.js` (motion trails, starbursts, hit-stop helper, sparkles)
- `public/assets/pixel-vfx.js`
- `assets/dojo.js` (training dummy hit feedback, white flash, stun markers)
- `public/assets/dojo.js`
- `assets/fighters.js` (cyber fighter hit feedback, stun markers, white flash)
- `public/assets/fighters.js`
- `assets/katana-combat.js` (hit resolution connecting hit-stop, starbursts, and stun/flash)
- `public/assets/katana-combat.js`
- `test_combat_feedback_m3.mjs` (unit test verification script)

## Instructions
Implement Milestone M3: Combat Impact Feedback, Visual Effects & Combat Targets as specified in `PROJECT.md` and technical handoffs `explorer_pose_combat/handoff.md` and `explorer_integration_test/handoff.md`:
1. Weapon motion trails:
   - Implement quad ribbon trail system tracking weapon hilt and tip over the last 5 keyframes.
   - 3-tier color ramp: solid white-hot core -> neon edge (`#00f0ff` or `#ff007f`) -> dithered fading shadow.
   - Updates at 60 fps even during stepped 12 fps skeleton keyframe holds.
2. Slash starbursts & impact sparks:
   - Implement 8-spoke directional impact starburst (`spriteFusionImpact` / `spawnSlashStarburst`) with central white diamond star, kinetic flying shards, and ground-bouncing sparks.
3. Hit-stop freeze frames & knockback impulses:
   - Ensure sword hits set `NR.game.hitStop = Math.max(NR.game.hitStop || 0, hitStopFrames)` (4 to 8 frames), freezing entity physics while camera and VFX update at 60 fps.
   - Apply directional knockback impulse (`target.vx = dir * knockback`, `target.vy = upknock ? -lift : 0`).
4. Target silhouette white flash:
   - Set `target.flashT = 8` on hit. When `target.flashT > 0`, render target in solid `#ffffff` silhouette across `TrainingDummy` (`assets/dojo.js`), `CyberFighter` (`assets/fighters.js`), and enemies.
5. Overhead stun markers & knock-out indicators:
   - When `target.stun > 0`, render 3 orbiting amber pixel stars rotating overhead.
   - On knockouts, trigger slow-motion time dilation (`koSlowMo = 35`, 0.25x speed) and collapse/shatter.
6. Target support:
   - Verify full compatibility with player operative, indestructible training dummy (`TrainingDummy`), and combat targets / enemies.
7. Verification:
   - Mirror all asset changes to `public/assets/`.
   - Write `test_combat_feedback_m3.mjs` verifying all R3 requirements.
   - Run `node test_combat_feedback_m3.mjs` and full regression suite `npm test` ensuring 100% pass and 0 regressions.
8. Update `progress.md` with your liveness heartbeat and write your completion report to `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m3_vfx\handoff.md`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## 2026-10-31T15:39:07Z
From: 48c7ac50-6382-4bdb-ba12-e3169eeea775
Content:
**Context**: Milestone M3 Progress Check
**Content**: Status check on Milestone M3 deliverables:
- Motion trail ribbon system
- Slash starburst 8-spoke impact system
- Hit-stop freeze frames (`NR.game.hitStop`) and knockback impulses
- Target white silhouette flashes (`target.flashT = 8`) and overhead stun markers (`target.stun > 0`)
- Mirroring to `public/assets/` and `npm test` verification
**Action**: Continue implementation and update `progress.md`.


## 2026-10-31T16:01:32Z
From: 48c7ac50-6382-4bdb-ba12-e3169eeea775
Content:
**Context**: Milestone M3 Implementation Update
**Content**: Please share a quick update on current progress:
- Which files have been modified so far?
- Are you currently working on tests or mirroring to public/?
**Action**: Continue work and update `progress.md`.
