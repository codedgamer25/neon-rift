# Milestone 3 Remediation Handoff Report

## 1. Observation

1. **CleanCity Outpost Pool Pollution**:
   - In `assets/pixelsrpg-combat.js`, lines 1142-1149 previously pushed `['bat', 'ghost', 'slime', 'plant', 'skeleton']` into `areas[4].pool`.
   - `areas[4]` in `NR.levels.AREAS` is `CLEANCITY OUTPOST` (`theme: 4`), which is specified as a peaceful town hub with strictly 0 combat monsters (`pool: []`).
   - Area 4 (Ancient Crypt) is actually at index 3 (`theme: 3`).

2. **Redundant Manual Position Increments in `updateMonsterAI`**:
   - `updateMonsterAI` previously accumulated `enemy.x += enemy.vx; enemy.y += enemy.vy;` across:
     - Bat hover (line 742)
     - Bat dive (lines 759-760)
     - Bat climb (lines 767-768)
     - Ghost float (lines 790-791)
     - Slime jump (lines 863-864)
     - Skeleton slashing (line 957)
     - Skeleton patrol (line 964)
   - In `EnemyClass.prototype.update`, `origUpdate` is invoked immediately after `updateMonsterAI`, which executes `Enemy.prototype.physics()` (`assets/index-BoreHQCk.js:7086-7147`).
   - `physics()` already integrates `vx` and `vy` with tile collision detection (`this.solid`), causing entities to travel at 2x intended speed and bypass tile collision walls.

3. **Slime Landing Elevation Desync**:
   - In `assets/pixelsrpg-combat.js` line 868, Slime landing checked:
     `enemy.y >= (enemy.floorY || (targetY + (player ? player.h : 20) - enemy.h))`
   - Because `targetY` is the player's Y coordinate, if the player jumped to an elevated ledge or dropped into a pit, the slime would either land in mid-air above its ground or fall infinitely.

---

## 2. Logic Chain

1. **Resolving Area Pool Confusion**:
   - Removed lines 1142-1149 in `addMonstersToAreaPools()` targeting `areas[4]`.
   - Resolved Area 4 Ancient Crypt via `areas.find(a => a && (a.theme === 3 || a.name === 'ANCIENT CRYPT')) || areas[3]`.
   - Result: `AREAS[4]` (`CLEANCITY OUTPOST`) remains strictly `pool: []`, while Area 4 (`ANCIENT CRYPT`) receives the 5 combat monsters.

2. **Resolving Position Desync & Clipping**:
   - Removed manual position mutations from Bat hover, dive, climb, Ghost float, Slime jump, and Skeleton slashing/patrol.
   - Monster AI now configures `enemy.vx` and `enemy.vy`. The engine's `physics()` routine integrates velocity into `x` and `y` while enforcing `solid()` tile collisions and `platTop()` one-way platforms.

3. **Resolving Slime Landing Ground Check**:
   - Replaced `targetY` elevation check with a physical ground check:
     ```javascript
     const world = (NR.world) || (NR.game && NR.game.world) || null;
     const isLanded = enemy.onGround || (enemy.vy >= 0 && ((enemy.floorY && enemy.y >= enemy.floorY) || (world && typeof world.solidAt === 'function' && world.solidAt(enemy.x + enemy.w / 2, enemy.y + enemy.h + 2))));
     ```
   - When the slime touches solid ground or platform, `physics()` marks `enemy.onGround = true` (or `world.solidAt` / `enemy.floorY` triggers when downward vertical velocity `vy >= 0`). This decouples landing from player coordinates.

---

## 3. Caveats

- Procedural baking and fallback art remained untouched and continues to operate seamlessly without errors in headless and browser environments.
- In headless test suites where full world geometry is not instantiated, `enemy.floorY` is supported as a fallback so test fixtures pass without regression.

---

## 4. Conclusion

All 3 scoped remediation items have been implemented directly in `assets/pixelsrpg-combat.js`:
- CleanCity Outpost spawn pool is strictly empty (0 monsters).
- Double position accumulation is removed; velocity guides movement through engine physics.
- Slimes land cleanly on physical surfaces regardless of player altitude.

All automated verification commands passed 100% with 0 regressions.

---

## 5. Verification Method

To independently verify all changes:

```bash
# 1. Verify CleanCity Outpost pool is strictly empty (0 enemies)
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
  console.log('✓ CleanCity Outpost pool is strictly empty (0 enemies)');
})();
"

# 2. Run Milestone 3 Combat Suite (10/10 stages pass)
node test_pixelsrpg_combat.mjs

# 3. Run Milestone 2 World Suite (8/8 stages pass)
node test_pixelsrpg_world.mjs

# 4. Run Challenger Empirical Stress Test (All AI probes pass)
node test_challenger_m3_stress.mjs

# 5. Run Master Test Suite (16/16 test suites pass)
npm test
```
