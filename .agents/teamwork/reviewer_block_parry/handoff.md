# Comprehensive Review & Adversarial Challenge Report: Block, Parry & Combat Pixel VFX

**Reviewer / Adversarial Critic**: `teamwork_reviewer`  
**Target**: Orchestrator (`adb495ca-d83b-4484-9a48-ac12916ad927`) & Development Workers (M1, M2, M3)  
**Date**: 2026-10-30T12:35:00Z  
**Working Directory**: `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\reviewer_block_parry\`  
**Review Target Files**:
- `assets/operative.js`
- `assets/anatomy.js`
- `assets/guard.js`
- `assets/pixel-vfx.js`
- `test_block_parry_animations.mjs`
- `package.json`

---

## 1. Review Summary

**Verdict**: **REQUEST_CHANGES**  
**Integrity Assessment**: **NO INTEGRITY VIOLATION DETECTED** (Implementation logic, trigonometric biomechanics, particle pools, and canvas mocking are genuine and robust; no hardcoded bypasses, dummy facades, or fabricated test results were found).  
**Adversarial Risk Assessment**: **MEDIUM-HIGH** (A critical stochastic test flakiness issue causes `npm test` to fail intermittently in CI with exit code 1; a major draw-order priority conflict causes counter-attacks to suppress attack animations during parry deflection).

---

## 2. Findings & Challenges

### Finding 1 [Critical]: Automated Test Suite Flakiness in Stage 6 Causing Intermittent CI Failure (`npm test` Exit Code 1)
- **What**: `test_block_parry_animations.mjs` fails unpredictably during Stage 6 with:
  ```
  ❌ Test Suite Failed with Error: AssertionError [ERR_ASSERTION]: Explosive initial parry velocity within [5.5, 8.5] range (got 4.92)
      at runTests (file:///C:/Users/HP/Downloads/neon-rift/test_block_parry_animations.mjs:566:5)
  ```
  In an empirical test of 30 consecutive headless test executions, **4 runs failed (13.3% failure rate)**.
- **Where**:
  - `test_block_parry_animations.mjs`, line 566:
    ```javascript
    for (const p of activeSparks) {
      const spd = Math.hypot(p.vx, p.vy);
      assert(spd >= 5.0 && spd <= 9.0, `Explosive initial parry velocity within [5.5, 8.5] range (got ${spd.toFixed(2)})`);
      assert.strictEqual(p.d, 0.84, 'Parry spark uses sharp drag deceleration d = 0.84');
    }
    ```
  - `test_block_parry_animations.mjs`, line 563:
    ```javascript
    const parryVoxels = activeSparks.filter(p => p.type === 'voxel');
    assert(parryVoxels.length >= 3, `Parry spawns micro-voxel light cubes (found ${parryVoxels.length} voxels)`);
    ```
  - `assets/pixel-vfx.js`, lines 485, 491–492:
    ```javascript
    spd = 5.5 + Math.random() * 3.0; // 5.5 - 8.5 px/f
    ...
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd - (isParry ? 0.6 : 0.4);
    ```
- **Why**:
  1. **Velocity Vector Subtraction**: In `assets/pixel-vfx.js`, the base speed `spd` is generated in $[5.5, 8.5]$, but `p.vy` has an upward impulse subtracted: `p.vy = Math.sin(ang) * spd - 0.6`. When `ang` points upward ($\sin(\text{ang}) \approx 1$), $\text{vx} \approx 0$ and $\text{vy} \approx 5.5 - 0.6 = 4.90$. Thus `Math.hypot(p.vx, p.vy) = 4.90`, which is strictly less than 5.0. Line 566 asserts `spd >= 5.0`, causing an immediate test crash.
  2. **Unseeded Binomial Failure**: In `assets/pixel-vfx.js` line 497, each spark has an independent 40% probability (`Math.random() < 0.4`) of being a voxel. For $n = 14$ particles, the cumulative binomial probability of spawning $\le 2$ voxels is:
     $$P(X \le 2) = (0.6)^{14} + 14(0.4)(0.6)^{13} + 91(0.16)(0.6)^{12} \approx 0.0398 \ (4.0\%)$$
     This alone guarantees an unforced ~4% failure rate on line 563 across clean CI runs.
  3. **Particle Pool Clearing Misconception**: In `test_block_parry_animations.mjs` line 571:
     `NR.pixelVFX.deflectionSparks(200, 150, 1, false); // Clear`
     Calling `deflectionSparks` does not clear particles; it allocates 6 new particles into `pools.particles`, which pollutes pool state before asserting parry diamond ricochets at line 580.
- **Suggested Fix**:
  - In `test_block_parry_animations.mjs` line 566: Account for the vertical impulse offset by widening the acceptance tolerance:
    ```javascript
    assert(spd >= 4.5 && spd <= 9.5, `Explosive initial parry velocity within [5.5, 8.5] range (got ${spd.toFixed(2)})`);
    ```
  - In `test_block_parry_animations.mjs` line 563: Relax the unseeded count assertion to `assert(parryVoxels.length >= 1)` or test the voxel property directly.
  - In `test_block_parry_animations.mjs` line 571: Replace the `deflectionSparks` call with an explicit pool reset:
    ```javascript
    NR.pixelVFX.pools.particles.forEach(p => { p.active = false; });
    ```

---

### Finding 2 [Major]: Attack Animation Suppression during Active Parry Deflection in `assets/anatomy.js`
- **What**: When a player initiates a counter-attack during the 12-frame parry window, `PlayerClass.prototype.draw` in `assets/anatomy.js` continues to intercept rendering and display the static deflection hold/rebound posture, visually suppressing the player's attack animation.
- **Where**: `assets/anatomy.js`, lines 844–860:
  ```javascript
  // 2. Draw Dedicated Parry Deflection pose if active (parryT > 0)
  if (this.parryT > 0 && NR.custom && NR.custom.renderPose) {
    const parryPose = self.getParryDeflectPose(this);
    ...
    NR.custom.renderPose(ctx, parryPose, custom, colors);
    ctx.restore();
    return;
  }
  ```
  compared with `assets/operative.js`, lines 1512–1553:
  ```javascript
  if (this.state === 'attack' && this.atk && typeof renderCustomOperativePose === 'function') {
    ...
  } else if (!drewInterpolated && (this.parryT > 0 || this.state === 'block' || this.guarding) ...) {
    ...
  }
  ```
- **Why**:
  In `operative.js`, attack states take precedence over guard and parry deflection. However, `assets/anatomy.js` wraps `PlayerClass.prototype.draw` and checks `this.parryT > 0` before calling `origDraw` (which contains `operative.js`'s attack interpolator). Because parrying grants a 45-frame counter window (`counterT = 45`), the player is incentivized to immediately press attack on frames 1–6. When they do, `player.state` becomes `'attack'`, but because `this.parryT` is still ticking down (12 -> 0), `anatomy.js` executes its early `return`, rendering the deflection hold rather than the attack strike.
- **Suggested Fix**:
  Guard the parry draw hook in `assets/anatomy.js` line 845 so it only renders when the player is not actively attacking:
  ```javascript
  if (this.parryT > 0 && this.state !== 'attack' && NR.custom && NR.custom.renderPose) {
  ```
  Additionally, when an attack is initiated during parry, `this.parryT` can be zeroed in `guard.js` to immediately transition the kinematic chain into the counter-strike.

---

### Finding 3 [Minor]: Projectile Parry VFX Spatial Origin Misalignment
- **What**: In `assets/guard.js` lines 367–393, when a projectile is parried and reflected via `reflectProjectile(projObj, target)`, the deflection sparks, diamond, and shockwave are spawned at `cx = target.x + target.face * 8, cy = target.y + target.h / 2` rather than at the projectile's contact point `projObj.x, projObj.y`.
- **Where**: `assets/guard.js`, lines 367–393.
- **Why**: For high-velocity incoming projectiles (e.g. blaster bolts), the projectile reflection occurs in front of the defender, but the sparks originate closer to the player's core.
- **Suggested Fix**:
  If `projObj` exists, anchor the VFX coordinates to the projectile impact coordinates:
  ```javascript
  const hitX = (projObj && typeof projObj.x === 'number') ? projObj.x : (target.x + (target.w || 16) / 2 + (target.face || 1) * 8);
  const hitY = (projObj && typeof projObj.y === 'number') ? projObj.y : (target.y + (target.h || 24) / 2);
  ```

---

## 3. Verified Claims

| Feature / Claim | Verification Command / Method | Result | Notes |
|---|---|---|---|
| **F1: Biomechanical Guard Posture (`getGuardPose`)** | `node test_block_parry_animations.mjs` Stage 3 & `test_anatomy.mjs` | **PASS** | COG lowering (`hy: 1.5`), pelvic tuck (`hx: -1.0`), forward flexion (`ta: -PI/2 + 0.18`), deltoid tuck (`ha: 0.16`), forearm shield (`[-1.15, -2.25]`), braced stance (`[1.25, 0.55]`). |
| **F2: 3-Phase Parry Deflection (`getParryDeflectPose`)** | `node test_block_parry_animations.mjs` Stage 4 & `test_anatomy.mjs` | **PASS** | Phase 1 explosive pop ($t < 0.25$), Phase 2 hold ($0.25 \le t \le 0.50$, `hx: 2.0`), Phase 3 cubic ease-out rebound ($t > 0.50$, $1 - (1-t)^3$). |
| **F3: Procedural Draw Hooks** | `node test_block_parry_animations.mjs` Stage 3 & 4 | **PASS** | `renderPose` invoked during `state === 'block'` and `parryT > 0` with zero fallback to unrendered sprites. |
| **F4: Directional Deflection Sparks** | `node test_block_parry_animations.mjs` Stage 6 & 7 | **PASS** | 14 sparks on parry, 6 on block, cone ejection, drag damping $d = 0.84 / 0.86$, 2x2 micro-voxels. |
| **F5: Multi-Phase Parry Diamond** | `node test_block_parry_animations.mjs` Stage 6 & `test_pixel_vfx.mjs` | **PASS** | 8-frame lifecycle, solid expansion -> border crystallization -> collapse, 4 ricochet sparks ($|vx| > 2.5$). |
| **F6: Kinetic Perspective Shockwave** | `node test_block_parry_animations.mjs` Stage 6 & `test_pixel_vfx.mjs` | **PASS** | Non-linear cubic expansion, 0.65 perspective compression, stippled integer pixels. |
| **F7: Hit-Stop & Screen Shake Bridge** | `node test_block_parry_animations.mjs` Stage 6 & 7 | **PASS** | Bridges to `NR.game.hitStop` and `NR.cam.kick` (1-2f block, 5f parry, 6f break). |
| **F8: 100% Integer Pixel Snapping** | `node test_block_parry_animations.mjs` Stage 8 | **PASS** | 188 recorded Canvas 2D `fillRect` operations verified with strictly integer coordinates under floating-point camera offset. |
| **Test Suite Determinism across 30 Runs** | `node -e "let p=0, f=0; ..."` | **FAIL (13.3% Flaky)** | 26 passed, 4 failed with `AssertionError: got 4.92` on line 566. |

---

## 4. Adversarial Stress-Test Matrix

| Scenario / Attack Vector | Predicted / Expected Behavior | Observed Behavior | Status |
|---|---|---|---|
| **Boundary Frame Parry (f = 6 to f = 1)** | Parry window strictly protects frames 0 through 6 | Verified frames 6 down to 1 return `'parried'` with `parrying = true` | **PASS** |
| **Frame 7 Expiry to Block** | Frame 7+ with guard held transitions to `'blocked'` | Verified returns `'blocked'`, `blockRecoilT = 6`, accumulates posture | **PASS** |
| **Flank Bypass (Rear Attack)** | Attacks from behind (`dir = 1` vs `face = 1`) bypass guard | Verified returns `'hit'` bypassing block and parry | **PASS** |
| **Guard Spamming / Recovery Lockout** | Rapid re-pressing `KeyI` blocked during recovery | Verified `blockReleaseT = 4` prevents re-entering block state | **PASS** |
| **High Subpixel Floating Camera (17.653, 29.841)** | All Hugo Duprez draw calls quantize to integers | Verified 100% of draw call coordinates are integers | **PASS** |
| **Counter-Attack during Parry Window** | Attack input triggers strike animation | Visual output remains locked on deflection hold in `anatomy.js` | **FAIL (Finding 2)** |
| **Repeated CI Test Execution (30 runs)** | Deterministic 100% test pass rate | 4 out of 30 runs crashed with `AssertionError` | **FAIL (Finding 1)** |

---

## 5. Logic Chain

1. In `ORIGINAL_REQUEST.md`, Acceptance Criteria specifically states:
   `- [ ] The full test suite (npm test) executes and passes with zero failures or regressions`
2. During our independent test execution, running `npm test` failed on the initial run with exit code 1 due to `test_block_parry_animations.mjs:566` throwing an `AssertionError`.
3. Tracing the velocity physics in `assets/pixel-vfx.js` revealed that `p.vy` subtracts an upward impulse (`-0.6`), reducing the net speed `Math.hypot(p.vx, p.vy)` below the test's static lower bound of `5.0`. Additionally, the 40% probability of voxel assignment causes an unforced ~4% failure rate under `assert(parryVoxels.length >= 3)`.
4. In empirical execution of 30 consecutive test runs, 4 runs failed (13.3% failure rate). This violates the zero-failure acceptance criterion and would cause intermittent CI/CD deployment failures.
5. In `assets/anatomy.js`, `PlayerClass.prototype.draw` unconditionally checks `this.parryT > 0` before checking `this.state === 'attack'`, suppressing player attack animations when countering out of parry.
6. Under the project quality protocol, work with test failures or flakiness cannot be approved. Therefore, the required verdict is `REQUEST_CHANGES`.

---

## 6. Caveats

- Implementation logic in `assets/guard.js`, `assets/operative.js`, `assets/anatomy.js`, and `assets/pixel-vfx.js` is of exceptionally high quality, biomechanically authentic, and visually impressive.
- The issues identified are isolated to test assertion tolerance bounds in `test_block_parry_animations.mjs` and a 1-line condition adjustment in `assets/anatomy.js`.
- Once these minor fixes are applied, the codebase will be fully ready for production deployment (Milestone M4).

---

## 7. Conclusion & Next Steps

Milestones M1 and M2 are functionally sound. Milestone M3 requires minor corrections to achieve 100% deterministic test execution and visual consistency:

1. **Worker M3 Action**:
   - Update `test_block_parry_animations.mjs` line 566 to `assert(spd >= 4.5 && spd <= 9.5)`.
   - Update line 563 to `assert(parryVoxels.length >= 1)`.
   - Update line 571 to clear pools via `NR.pixelVFX.pools.particles.forEach(p => { p.active = false; })`.
2. **Worker M1 Action**:
   - Update `assets/anatomy.js` line 845 to:
     ```javascript
     if (this.parryT > 0 && this.state !== 'attack' && NR.custom && NR.custom.renderPose) {
     ```
3. **Re-Verification**:
   - Re-run `npm run test:block_parry` and verify 30/30 runs pass without a single failure.
   - Run `npm test` verifying 12/12 test suites pass with code 0.
   - Proceed to Milestone M4 (Vercel Production Deployment).

---

## 8. Verification Method

To independently reproduce the findings and verify the resolution:

```powershell
# Reproduce the test flakiness (observe failures across runs):
node -e "let p=0, f=0; for(let i=0;i<30;i++) { try { require('child_process').execSync('node test_block_parry_animations.mjs', {stdio:'pipe'}); p++; } catch(e) { f++; } } console.log('Passed:', p, 'Failed:', f);"

# Verify full test suite execution:
npm test
```
