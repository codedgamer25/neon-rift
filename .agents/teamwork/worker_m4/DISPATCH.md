## 2026-10-30T20:15:23Z
You are Worker M4: Automated Test Harmonization & Verification Worker.
Working directory: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m4\
Workspace root: c:\Users\HP\Downloads\neon-rift
Authoritative user request: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md
Survey findings: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_tests_deploy\handoff.md
Master project specification: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\orchestrator\PROJECT.md
Worker M2 handoff: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m2\handoff.md
Worker M3 handoff: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m3\handoff.md

You MUST read c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md and c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_tests_deploy\handoff.md before starting work.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Write Ownership (Exclusive):
- `package.json`
- `test_combat_overhaul.mjs`
- `test_guard_fighters.mjs`
- `test_martial_arts.mjs`
- `test_anatomy.mjs`
- `test_spritefusion_vfx.mjs`
- `test_live_deployment.mjs`

Your Mission (Milestone M4):
1. Build script in `package.json`:
   - Add `"build": "vercel build --prod"` to `scripts`.
2. Replace obsolete test in `package.json`:
   - In `scripts.test`, replace `node test_block_parry_animations.mjs` with `node test_combat_overhaul.mjs`.
   - Update `scripts.test:combat_overhaul` (replacing `test:block_parry`).
3. Create `test_combat_overhaul.mjs`:
   Implement a thorough, genuine test suite verifying:
   - **Test 1: Guard & Parry Removal**:
     * Assert `KeyI` is not mapped in `NR.input` or has no block action.
     * Assert `index.html` controls hint does NOT contain `block/parry`.
     * Assert Player has no blocking or parrying postures/states.
     * Assert `player.hurt()` directly applies intended damage without 'blocked' or 'parried' states.
   - **Test 2: Legacy Slash Arc Clutter Elimination & Procedural Pixel VFX**:
     * Assert `e.art.slash` is NOT spawned into `e.fx` during `player.melee()`.
     * Assert `NR.pixelVFX.pools.sfSlashes` activates on melee strikes.
     * Assert all procedural pixel draw calls use integer coordinates (`Math.round`).
   - **Test 3: Non-Freezing Death Sequence & Respawn Flow**:
     * Simulate lethal player damage (`player.die()`).
     * Assert `player.dead === true` and `u.dying === 110`.
     * Simulate 115 engine ticks through death countdown: verify `u.respawn()` is called cleanly.
     * Assert `u.dying === 0`, `u.hitStop === 0`, `NR.anatomy._koSlowMo === 0`.
     * Assert `player.dead === false`, `player.hp === player.stats.maxHp`.
     * Assert the engine update loop continues running at 60 FPS without early returns or stalling.
4. Harmonize Existing Test Suites:
   - `test_guard_fighters.mjs`:
     * Update tests 2–8 so they don't expect parry/block chip reduction or posture; keep all humanoid enemy AI, styles, combos (tests 9–16) asserting active aggressive combat.
   - `test_martial_arts.mjs`:
     * Update Wing Chun test (line 239) to assert on Centerline Evasive Flow rather than Auto-Parry.
   - `test_anatomy.mjs`:
     * Update Slip/Duck test (line 244) so it triggers via down/dodge rather than holding block key.
   - `test_spritefusion_vfx.mjs`:
     * Update Stage 7's combat hook to assert on direct hit impacts.
   - `test_live_deployment.mjs`:
     * Ensure test endpoints reflect existing production assets cleanly.
5. Verify:
   - Run `npm test` and verify that ALL 13 test suites execute and pass with exit code 0.
   - Run `npm run build` and verify that the production build succeeds with exit code 0.
6. Write your handoff report to `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m4\handoff.md`.
7. Notify the orchestrator via send_message when your handoff.md is ready.
