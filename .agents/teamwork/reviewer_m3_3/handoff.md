# Milestone 3 (Iteration 2) Review & Adversarial Critic Report

## Review Summary

**Verdict**: **APPROVE**

**Integrity Audit**: **PASS**
- Zero hardcoded mock results or facades detected.
- Zero integrity shortcuts or bypasses.
- All dynamic state machines, physics integration routines, procedural generators, and area pools operate genuinely.

All 3 critical and major defects identified in the previous review (`reviewer_m3_2`) have been fully and properly remediated in `assets/pixelsrpg-combat.js`.

---

## 1. Observation

1. **CleanCity Outpost Spawn Pool Isolation**:
   - In `assets/pixelsrpg-combat.js`, lines 1118-1131:
     ```javascript
     function addMonstersToAreaPools() {
       if (!NR.levels || !Array.isArray(NR.levels.AREAS)) return;
       const areas = NR.levels.AREAS;

       // Crypt Area (Area 4, Theme 3, 0-indexed index 3)
       const crypt = areas.find(a => a && (a.theme === 3 || a.name === 'ANCIENT CRYPT')) || areas[3];
       if (crypt && Array.isArray(crypt.pool)) {
         ['bat', 'ghost', 'slime', 'plant', 'skeleton'].forEach(k => {
           if (!crypt.pool.includes(k)) {
             crypt.pool.push(k);
           }
         });
       }
     }
     ```
   - Lines 1142-1149 (which previously pushed monsters into `areas[4].pool`) have been completely excised.
   - Verified that `NR.levels.AREAS[4]` (`CLEANCITY OUTPOST`, `theme: 4`) maintains strictly `pool: []`.

2. **Elimination of Redundant Position Mutations**:
   - In `assets/pixelsrpg-combat.js`:
     - Bat Hover (lines 739-743): Configures `enemy.vy = Math.sin(t * 0.12) * 0.6; enemy.vx *= 0.85;`. No `x += vx` or `y += vy`.
     - Bat Dive (lines 752-762): Sets `enemy.vx = enemy.face * 3.8; enemy.vy = 4.2;`. Former manual position increment on line 760 removed.
     - Bat Climb (lines 763-769): Sets `enemy.vy = -3.6; enemy.vx *= 0.7;`. Former manual position increment on line 767 removed.
     - Ghost Float (lines 781-789): Sets `enemy.vy = Math.sin(t * 0.08) * 0.8; enemy.vx = Math.sign(dx) * 0.6;`. Former manual position increments on lines 790-791 removed.
     - Slime Jump (lines 848-854): Sets `enemy.vy = -4.8; enemy.vx = enemy.face * 2.4;`. Former manual position increments on lines 863-864 removed.
     - Skeleton Slashing (lines 947-951): Handles timing and hurt checks without manual `enemy.x += enemy.vx`.
     - Skeleton Patrol (lines 952-961): Sets `enemy.vx = enemy.face * 1.3` (or `enemy.face * 3.4`). Former manual position increment on line 964 removed.
   - Position updates are now handled strictly downstream by `origUpdate` invoking `Enemy.prototype.physics()` (`assets/index-BoreHQCk.js:7086-7147`), enforcing solid tile collisions (`this.solid`) and one-way platform rules (`platTop`).

3. **Decoupled Slime Landing Ground Check**:
   - In `assets/pixelsrpg-combat.js`, lines 855-868:
     ```javascript
     } else if (enemy.slimeState === 'jump') {
       // Ground landing check
       const world = (NR.world) || (NR.game && NR.game.world) || null;
       const isLanded = enemy.onGround || (enemy.vy >= 0 && ((enemy.floorY && enemy.y >= enemy.floorY) || (world && typeof world.solidAt === 'function' && world.solidAt(enemy.x + enemy.w / 2, enemy.y + enemy.h + 2))));

       if (isLanded) {
         enemy.slimeState = 'idle';
         enemy.jumpCd = 45 + Math.floor(Math.random() * 25);
         enemy.squash = 0.7; // Squash upon impact
         enemy.vx = 0;
         if (dist < 28 && player && typeof player.hurt === 'function') {
           player.hurt(enemy.dmg, enemy.face);
         }
       }
     }
     ```
   - `targetY` / `player.y` is completely removed from the landing decision.
   - Landing triggers reliably on `enemy.onGround` (set by `physics()`), or upon downward velocity (`vy >= 0`) contacting ground via `world.solidAt` or `enemy.floorY`.

4. **Empirical Verification Results**:
   - CleanCity Outpost pool isolation check:
     `✓ CleanCity Outpost pool is strictly empty (0 enemies): []`
     `✓ Ancient Crypt pool has monsters: ["crawler","heavy","drone","turret","bat","ghost","slime","plant","skeleton"]`
   - `node test_pixelsrpg_combat.mjs`: All 10/10 stages passed (100%).
   - `node test_pixelsrpg_world.mjs`: All 8/8 stages passed (100%).
   - `node test_challenger_m3_stress.mjs`: All 6 stress probes passed (Bat AI, Ghost AI, Slime AI & Split, Plant AI, Skeleton Shield 75% deflection, Operative Draw 7-state render).
   - `npm test`: All 16/16 test suites passed with 0 failures (100%).

5. **Minor Non-Blocking Findings**:
   - **Finding 5.1 (Build Artifact Drift)**: `public/assets/pixelsrpg-combat.js` still contains the unpatched `areas[4]` code from iteration 1. While `server.js` serves directly from the workspace root (`assets/pixelsrpg-combat.js`), static production builds (e.g. Vercel) compile from `assets/` to `public/assets/` via `npm run build`. Recommendation: Run `npm run build` or copy `assets/pixelsrpg-combat.js` to `public/assets/` upon release.
   - **Finding 5.2 (NaN Defensive Sanitization)**: In `drawPixelHero` (lines 421-422), passing `NaN` or `undefined` for `camX`/`camY` propagates to `ctx.translate`. Safe fallbacks (`(camX || 0)`) can be added in future polish iterations.

---

## 2. Logic Chain

1. **Town Hub Integrity**:
   - Observation 1 proves that `addMonstersToAreaPools()` only injects combat monsters into the Ancient Crypt area (`theme === 3 || name === 'ANCIENT CRYPT'` / index 3).
   - Invalidation condition `NR.levels.AREAS[4].pool.length > 0` was tested and disproven: `c.pool.length === 0`.
   - Milestone 2 town hub peaceful specifications remain completely inviolate.

2. **Physics & Collision Synchronization**:
   - Observation 2 demonstrates that all manual `x += vx` and `y += vy` calls were eliminated across Bat, Ghost, Slime, and Skeleton state logic.
   - Because `origUpdate` delegates to `this.physics()`, monsters now move at their intended single-rate velocity and obey obstacle and floor bounds.
   - In `test_challenger_m3_stress.mjs`, Bat recovery altitude stabilized within single-frame physics margins (delta = 3.6px), and Slime leaping maintained consistent post-physics trajectory.

3. **Altitude-Independent Slime Behavior**:
   - Observation 3 proves that Slime state transition depends entirely on `isLanded` (`onGround`, `solidAt`, or `floorY`).
   - Because player altitude (`targetY`) is absent from `isLanded`, players standing on high platforms or falling into pits no longer induce artificial mid-air freezes or infinite falls for slimes.

---

## 3. Caveats

- `public/assets/pixelsrpg-combat.js` is a static export directory; runtime Node tests and the live dev server consume `assets/pixelsrpg-combat.js`.
- Headless testing of world collision relies on `world.solidAt` or fallback `floorY`; full in-engine browser rendering handles this via `Enemy.prototype.physics`.

---

## 4. Conclusion

**Verdict: APPROVE**

The implementation in `assets/pixelsrpg-combat.js` satisfies all requirements for Milestone 3 Iteration 2 with high engineering fidelity, robust test coverage, and authentic retro pixel mechanics. All regressions and collision flaws from the previous iteration have been resolved cleanly.

---

## 5. Verification Method

To independently reproduce the review verification:

```bash
# 1. Verify CleanCity Outpost pool remains strictly empty (0 enemies)
node -e "
(async () => {
  global.window = global;
  const ctx = { fillRect() {}, clearRect() {}, strokeRect() {}, drawImage() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, arc() {}, stroke() {}, fill() {}, save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, createLinearGradient() { return { addColorStop() {} }; }, createRadialGradient() { return { addColorStop() {} }; }, measureText() { return { width: 0 }; }, fillText() {} };
  global.document = { readyState: 'complete', addEventListener() {}, querySelectorAll() { return []; }, querySelector() { return { style: {} }; }, getElementById() { return null; }, createElement() { return { getContext() { return ctx; }, relList: { supports() { return true; } }, style: {} }; } };
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');
  await import('./assets/pixelsrpg-combat.js');
  const c = window.NR.levels.AREAS.find(a => a.name === 'CLEANCITY OUTPOST');
  if (c.pool.length !== 0) throw new Error('CleanCity pool polluted with ' + JSON.stringify(c.pool));
  console.log('✓ CleanCity Outpost pool is strictly empty (0 enemies):', JSON.stringify(c.pool));
  const crypt = window.NR.levels.AREAS.find(a => a.theme === 3 || a.name === 'ANCIENT CRYPT');
  console.log('✓ Ancient Crypt pool has monsters:', JSON.stringify(crypt.pool));
})();
"

# 2. Run Milestone 3 Combat Suite
node test_pixelsrpg_combat.mjs

# 3. Run Milestone 2 World Suite
node test_pixelsrpg_world.mjs

# 4. Run Empirical Adversarial Stress Test Harness
node test_challenger_m3_stress.mjs

# 5. Run Master Test Suite (16/16 suites)
npm test
```

### Invalidation Conditions:
- `NR.levels.AREAS[4].pool.length > 0` after importing `assets/pixelsrpg-combat.js`.
- Any manual `enemy.x += enemy.vx` or `enemy.y += enemy.vy` present in `assets/pixelsrpg-combat.js` `updateMonsterAI`.
- Any failure in `test_pixelsrpg_combat.mjs`, `test_pixelsrpg_world.mjs`, or `npm test`.
