## 2026-10-31T21:48:37Z
You are an Explorer subagent in the Project Orchestrator team (Milestone 3, Iteration 2).
Your working directory is: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_m3_2\
Original request path: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md
Gate status: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\orchestrator_pixelsrpg\GATE_STATUS.md
Reviewer feedback: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\reviewer_m3_2\handoff.md
Implementation: c:\Users\HP\Downloads\neon-rift\assets\pixelsrpg-combat.js
Test suite: c:\Users\HP\Downloads\neon-rift\test_pixelsrpg_combat.mjs

Your objective: Formulate the exact, precise fix strategy for the 3 issues identified by reviewer_m3_2:
1. `assets/pixelsrpg-combat.js` lines 1142-1149: Remove the block adding combat monsters to `areas[4]`. `areas[4]` is Area 5 (CleanCity Outpost town hub), which must remain peaceful with 0 enemies. Area 4 (Ancient Crypt) is `areas[3]` (or `areas.find(a => a.theme === 3)`). Verify that only Area 4 receives the combat monsters.
2. Direct position mutation in `updateMonsterAI`: Identify all occurrences where `enemy.x += enemy.vx; enemy.y += enemy.vy;` is directly performed inside `updateMonsterAI` when `origUpdate` already executes physics, causing 2x speed desync and wall clipping. Specify how to let the engine's physics handle velocity integration or guard it.
3. Slime landing check (line 868): Change the target check from `enemy.y >= player.y` to proper ground collision detection (`enemy.onGround` or `world.solidAt(enemy.x, enemy.y + enemy.h)`).
4. Verify that `test_pixelsrpg_combat.mjs`, `test_pixelsrpg_world.mjs`, and `npm test` continue to pass 100%.

Write your concrete fix specification to c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_m3_2\handoff.md and message the orchestrator.
