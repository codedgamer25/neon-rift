# Milestone 3 Review & Adversarial Critic Report

## Review Summary

**Verdict**: **REQUEST_CHANGES**

**Integrity Audit**: **PASS** (Zero integrity violations. No dummy facades or hardcoded mocks detected; genuine procedural canvas generators, real AI state transitions, and authentic physics math are implemented).

However, rigorous adversarial stress-testing identified **1 Critical Regression** and **2 Major Functional Flaws** in `assets/pixelsrpg-combat.js` that must be corrected before Milestone 3 can be approved.

---

## 1. Observation

1. **CleanCity Outpost Spawn Pool Pollution (Critical Regression)**:
   - In `assets/pixelsrpg-combat.js`, lines 1143-1149:
     ```javascript
     // Also check index 4 directly if available
     if (areas[4] && Array.isArray(areas[4].pool)) {
       ['bat', 'ghost', 'slime', 'plant', 'skeleton'].forEach(k => {
         if (!areas[4].pool.includes(k)) {
           areas[4].pool.push(k);
         }
       });
     }
     ```
   - In `assets/pixelsrpg-world.js`, lines 135-144, Area 5 (`theme: 4`, index 4 in `NR.levels.AREAS`) is `CLEANCITY OUTPOST`, defined strictly as a peaceful town hub with an empty enemy pool:
     ```javascript
     const outpostArea = {
       name: "CLEANCITY OUTPOST",
       theme: 4,
       music: "city",
       tier: 1,
       stages: 1,
       pool: [] // Peaceful town hub, no monsters
     };
     ```
   - In `test_pixelsrpg_world.mjs`, line 169:
     ```javascript
     assert(Array.isArray(area5.pool) && area5.pool.length === 0, 'Area 5 has strictly empty enemy pool (peaceful hub)');
     ```
   - When `pixelsrpg-combat.js` executes, `NR.levels.AREAS[4].pool` is mutated from `[]` to `["bat", "ghost", "slime", "plant", "skeleton"]`, corrupting the peaceful town hub.

2. **Double Position Integration & Wall Collision Clipping (Major)**:
   - In `assets/pixelsrpg-combat.js`, `updateMonsterAI` manually accumulates velocity into position:
     - Line 760 (Bat dive): `enemy.x += enemy.vx; enemy.y += enemy.vy;`
     - Line 767 (Bat climb): `enemy.x += enemy.vx; enemy.y += enemy.vy;`
     - Line 790-791 (Ghost float): `enemy.x += enemy.vx; enemy.y += enemy.vy;`
     - Line 863-864 (Slime jump): `enemy.x += enemy.vx; enemy.y += enemy.vy;`
     - Line 957 (Skeleton slashing): `enemy.x += enemy.vx;`
     - Line 964 (Skeleton patrol): `enemy.x += enemy.vx;`
   - Immediately following `updateMonsterAI`, `EnemyClass.prototype.update` (line 994-996) calls `origUpdate`:
     ```javascript
     if (origUpdate) {
       origUpdate.apply(this, arguments);
     }
     ```
   - In `assets/index-BoreHQCk.js`, lines 7086-7147, `Enemy.prototype.physics` (invoked by `origUpdate`) ALSO accumulates `this.vx` and `this.vy` into `this.x` and `this.y` with collision detection.
   - Result: All active monsters move at 2x intended speed, and the manual `x += vx` in `updateMonsterAI` bypasses tile collision checks (`this.solid`), causing slimes and skeletons to clip through solid dungeon geometry.

3. **Slime Midair Freeze on Vertical Ledges (Major)**:
   - In `assets/pixelsrpg-combat.js`, line 868:
     ```javascript
     // Ground landing check
     if (enemy.vy > 0 && enemy.y >= (enemy.floorY || (targetY + (player ? player.h : 20) - enemy.h))) {
       enemy.slimeState = 'idle';
       enemy.jumpCd = 45 + Math.floor(Math.random() * 25);
       enemy.squash = 0.7; // Squash upon impact
       enemy.vx = 0;
       ...
     }
     ```
   - `targetY` is defined as `player ? player.y : enemy.y` (line 724).
   - If the player jumps to an elevated ledge or platform above the slime, `targetY` is higher than the slime's floor. The slime triggers landing in mid-air above its ground level.
   - Conversely, if the player drops into a pit or lower floor below the slime, `targetY` is far below, causing the slime to fall indefinitely because it never satisfies `y >= targetY`.

4. **Progressive Browser Asset Loader Coverage (Minor)**:
   - In `assets/pixelsrpg-combat.js`, lines 1389-1403, `loadCombatAssets()` only attempts to load `Idle (32x32).png` and `Run (32x32).png` for hero characters.
   - It ignores `Jump (32x32).png`, `Fall (32x32).png`, `Double Jump (32x32).png`, `Wall Jump (32x32).png`, and `Hit (32x32).png`, and loads 0 monster spritesheets from `assets/pixelsrpg/monsters/`, leaving monsters permanently on procedural fallbacks in the browser.

5. **Test Results Observed**:
   - `npm test`: 16/16 test suites pass (100%).
   - `node test_pixelsrpg_world.mjs`: 8/8 stages pass when run in isolation.
   - `node test_pixelsrpg_combat.mjs`: 10/10 stages pass when run in isolation.

---

## 2. Logic Chain

1. **CleanCity Outpost Invalidation**:
   - Observation 1.1 reveals lines 1143-1149 in `assets/pixelsrpg-combat.js` directly pushing monster keys into `areas[4].pool`.
   - Observation 1.2 confirms `areas[4]` is `CLEANCITY OUTPOST` (`theme: 4`).
   - The Crypt area was already correctly resolved by `theme === 3 || name === 'ANCIENT CRYPT'` on lines 1133-1140 (which corresponds to `areas[3]`).
   - Checking `areas[4]` was an index-confusion bug assuming 1-based indexing for "Area 4".
   - This directly breaks Milestone 2's peaceful town hub contract and will cause combat monsters to spawn in CleanCity Outpost.

2. **Monster Movement Desync & Clipping**:
   - Observation 2 demonstrates that both `updateMonsterAI` and `origUpdate.physics()` integrate `vx` and `vy`.
   - Because `updateMonsterAI` applies position directly before collision checks, enemies move twice per frame and skip standard `solid()` obstacle boundaries.
   - In contrast, reference enemy implementations in `assets/fighters.js` only set `this.vx` and `this.vy`, delegating position accumulation and obstacle collisions to the engine's `physics()`.

3. **Slime State Logic**:
   - Observation 3 shows `enemy.slimeState` relying on player coordinates (`targetY`) for ground collision instead of the engine's built-in `enemy.onGround` property.
   - `this.physics()` already sets `this.onGround = true` whenever an entity lands on solid ground or a platform (`platTop`). Relying on `targetY` causes mid-air freezes whenever the player is on a different vertical elevation.

---

## 3. Caveats

- Procedural baking (`bakeAllHeroSprites`, `bakeAllMonsterArt`) is extremely well-crafted, robust, and operates with zero crashes in headless Node environments while maintaining authentic pixel aesthetic.
- The hero preset validation hook in `NR.custom.suits` and `Player.prototype.draw` works reliably and does not regress existing operative customization.
- Frontal shield mitigation (75% frontal / 100% flank) and counter-slash on Skeleton AI functions accurately.
- Slime on-death split with `isMini: true` successfully prevents recursion.

---

## 4. Conclusion

**Verdict: REQUEST_CHANGES**

Milestone 3 cannot be approved until the following three changes are made in `assets/pixelsrpg-combat.js`:

1. **Fix `addMonstersToAreaPools()`**:
   - Remove lines 1142-1149 in `assets/pixelsrpg-combat.js` that check `areas[4]`. `areas[3]` (Crypt) is already populated on line 1133-1140. `areas[4]` (CleanCity Outpost) must remain strictly empty.
2. **Fix Movement Physics Integration**:
   - In `updateMonsterAI`, remove redundant direct position mutations (`enemy.x += enemy.vx; enemy.y += enemy.vy;`) for ground enemies (`slime`, `skeleton`) and dive/climb states (`bat`). Set `enemy.vx` and `enemy.vy` and let `origUpdate`'s `this.physics()` handle integer tile-accurate movement and collision.
3. **Fix Slime Landing Check**:
   - In line 868 of `assets/pixelsrpg-combat.js`, replace the `enemy.y >= targetY` check with `(enemy.onGround || (enemy.floorY && enemy.y >= enemy.floorY))`.

---

## 5. Verification Method

To independently reproduce and verify resolution of these findings:

```bash
# 1. Verify CleanCity Outpost pool remains empty when combat module is loaded
node -e "
(async () => {
  global.window = global;
  global.document = { readyState: 'complete', addEventListener() {}, querySelectorAll() { return []; }, getElementById() { return null; } };
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');
  await import('./assets/pixelsrpg-combat.js');
  const c = window.NR.levels.AREAS.find(a => a.name === 'CLEANCITY OUTPOST');
  if (c.pool.length !== 0) throw new Error('CleanCity pool polluted with ' + JSON.stringify(c.pool));
  console.log('✓ CleanCity Outpost pool is strictly empty (0 enemies)');
})();
"

# 2. Run Milestone 3 Combat Suite
node test_pixelsrpg_combat.mjs

# 3. Run Milestone 2 World Suite
node test_pixelsrpg_world.mjs

# 4. Run Master Test Suite
npm test
```

### Invalidation Conditions:
- `NR.levels.AREAS[4].pool.length > 0` after importing `assets/pixelsrpg-combat.js`.
- Slimes clipping through platforms or failing to land when player is on a higher elevation.
- Any test failures in `test_pixelsrpg_combat.mjs`, `test_pixelsrpg_world.mjs`, or `npm test`.
