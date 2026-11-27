## 2026-10-31T21:54:29Z
You are a Worker subagent in the Project Orchestrator team.
Your working directory is: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m3_3\
Original request path: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md
Reviewer feedback: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\reviewer_m3_2\handoff.md
Target file: c:\Users\HP\Downloads\neon-rift\assets\pixelsrpg-combat.js

Write ownership: You exclusively own `assets/pixelsrpg-combat.js`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Your objective: Apply the 3 scoped remediation fixes to `assets/pixelsrpg-combat.js`:
1. Fix Area Pool Confusion (lines 1142-1149):
   - In `addMonstersToAreaPools()`: REMOVE the block that pushes monsters into `areas[4].pool`. `areas[4]` is Area 5 (CleanCity Outpost town hub), which must have 0 combat monsters (`pool: []`).
   - Ensure monsters are ONLY added to Area 4 (theme 3, Ancient Crypt), which is located at `areas.find(a => a.theme === 3)` or `areas[3]`.
2. Fix Redundant Position Mutation in `updateMonsterAI`:
   - Remove manual `enemy.x += enemy.vx; enemy.y += enemy.vy;` increments inside monster AI states (e.g. Bat dive, Slime jump) that duplicate the engine's built-in physics position updates, eliminating 2x speed desync and wall-clipping. Let `enemy.vx` and `enemy.vy` guide motion while engine physics integrates position and performs tile collisions.
3. Fix Slime Landing Ground Check (around line 868):
   - Replace the check `enemy.y >= (enemy.floorY || (targetY + (player ? player.h : 20) - enemy.h))` with a proper ground collision check: `enemy.onGround || (world && typeof world.solidAt === 'function' && world.solidAt(enemy.x + enemy.w / 2, enemy.y + enemy.h + 2))`, so slimes land cleanly on whatever platform or floor they hit rather than targeting player elevation.
4. Run verification:
   - `node test_pixelsrpg_combat.mjs` (ensure all 10 stages pass).
   - `node test_pixelsrpg_world.mjs` (ensure all 8 stages pass).
   - `npm test` (ensure all 16 existing test suites pass with 0 regressions).
5. Document your edits and test outputs in `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m3_3\handoff.md` and message the orchestrator when finished.
