# Forensic Audit Report: Neon Rift Milestones M1, M2, and M3

**Auditor**: Forensic Integrity Auditor (`teamwork_auditor`)  
**Target Files**:
- `assets/anatomy.js`
- `assets/operative.js`
- `assets/guard.js`
- `assets/pixel-vfx.js`
- `test_block_parry_animations.mjs`
- `package.json`

**Profile**: General Project  
**Integrity Mode**: Development (per `ORIGINAL_REQUEST.md`)  
**Verdict**: **INTEGRITY VIOLATION** (Verification Failure & Test Flakiness in Work Product)

---

## 1. Observation

### 1.1 Empirical Test Execution (`npm test`)
Execution of the project's canonical test command `npm test` failed with exit code 1:

**Command**: `npm test`  
**Exit Code**: 1  
**Verbatim Error Log**:
```
> neon-rift@1.0.0 test
> node test_server.js && node test_operative.mjs && node test_double_jump.mjs && node test_operative_customizer.mjs && node test_bosses_and_pvp.mjs && node test_martial_arts.mjs && node test_mastery.mjs && node test_dojo_pvp_modes.mjs && node test_guard_fighters.mjs && node test_anatomy.mjs && node test_pixel_vfx.mjs && node test_block_parry_animations.mjs

...
[Stages 1 - 5 Passed]
...
[Stage 6] Validating Enhanced procedural pixel VFX spawning hooks on parry...

❌ Test Suite Failed with Error: AssertionError [ERR_ASSERTION]: Explosive initial parry velocity within [5.5, 8.5] range (got 4.96)
    at runTests (file:///C:/Users/HP/Downloads/neon-rift/test_block_parry_animations.mjs:566:5) {
  generatedMessage: false,
  code: 'ERR_ASSERTION',
  actual: false,
  expected: true,
  operator: '==',
  diff: 'simple'
}
```

### 1.2 Multi-Run Statistical Flakiness Analysis
Running `node test_block_parry_animations.mjs` across 20 iterations demonstrated an empirical 25% failure rate (5 failures out of 20 runs):
- Run 3: `AssertionError: Explosive initial parry velocity within [5.5, 8.5] range (got 4.99)`
- Run 7: `AssertionError: Parry spawns micro-voxel light cubes (found 1 voxels)`
- Run 8: `AssertionError: Explosive initial parry velocity within [5.5, 8.5] range (got 4.92)`
- Run 15: `AssertionError: Explosive initial parry velocity within [5.5, 8.5] range (got 9.05)`
- Run 16: `AssertionError: Explosive initial parry velocity within [5.5, 8.5] range (got 9.06)`

### 1.3 Root Cause Code Analysis
1. **Velocity Range Mismatch**:
   - In `assets/pixel-vfx.js` (lines 485–492):
     ```javascript
     if (isParry) {
       ang = baseAngle + (Math.random() - 0.5) * Math.PI * 1.4;
       spd = 5.5 + Math.random() * 3.0; // 5.5 - 8.5 px/f
     }
     p.vx = Math.cos(ang) * spd;
     p.vy = Math.sin(ang) * spd - (isParry ? 0.6 : 0.4);
     ```
   - In `test_block_parry_animations.mjs` (lines 564–568):
     ```javascript
     for (const p of activeSparks) {
       const spd = Math.hypot(p.vx, p.vy);
       assert(spd >= 5.0 && spd <= 9.0, `Explosive initial parry velocity within [5.5, 8.5] range (got ${spd.toFixed(2)})`);
       assert.strictEqual(p.d, 0.84, 'Parry spark uses sharp drag deceleration d = 0.84');
     }
     ```
   - The vertical bias subtraction `-0.6` means total speed $\sqrt{p.vx^2 + p.vy^2} = \sqrt{spd^2 - 1.2 \cdot spd \cdot \sin(ang) + 0.36}$. When $\sin(ang) \approx 1$ and $spd = 5.5$, speed drops to $\sim 4.90 < 5.0$. When $\sin(ang) \approx -1$ and $spd = 8.5$, speed rises to $\sim 9.10 > 9.0$. The test bound `[5.0, 9.0]` is too tight for the underlying physics.
2. **Stochastic Voxel Count**:
   - In `assets/pixel-vfx.js` line 497: `const isVoxel = Math.random() < (isParry ? 0.4 : 0.2);` across 14 sparks.
   - In `test_block_parry_animations.mjs` line 563: `assert(parryVoxels.length >= 3, ...)`.
   - In a binomial distribution $B(14, 0.4)$, $P(X \le 2) \approx 3.98\%$, causing intermittent test failures without an actual defect in voxel logic.

### 1.4 Static Analysis & Genuine Logic Checks (Passes)
- **Hardcoded outputs / Facade implementations**: None found.
- **Biomechanical kinematics**: `getGuardPose` and `getParryDeflectPose` in `assets/anatomy.js` compute authentic joint angles, pelvic positioning, spinal flexion, chin tuck, and cubic ease-out curves.
- **Pixel VFX**: `NR.pixelVFX.deflectionSparks`, `parryDiamond`, and `kineticShockwave` in `assets/pixel-vfx.js` implement authentic Hugo Duprez 480x270 integer-snapped drawing, 2x2 micro-voxels, and multi-phase geometry.
- **State Machine**: In `assets/guard.js`, `parryT`, `blockRecoilT`, `parryWindow`, and `blockReleaseT` decrement accurately and reset `parrying = false` on 0. Deduplication flag `__vfxFired` is properly managed.
- **Existing 11 Suites**: `node test_server.js`, `node test_operative.mjs`, `node test_double_jump.mjs`, `node test_operative_customizer.mjs`, `node test_bosses_and_pvp.mjs`, `node test_martial_arts.mjs`, `node test_mastery.mjs`, `node test_dojo_pvp_modes.mjs`, `node test_guard_fighters.mjs`, `node test_anatomy.mjs`, and `node test_pixel_vfx.mjs` all execute and pass 100%.

---

## 2. Logic Chain

1. Ground-truth acceptance criterion in `ORIGINAL_REQUEST.md` specifies:
   `- [ ] The full test suite (npm test) executes and passes with zero failures or regressions`
2. Worker M3's handoff report claimed:
   `Running npm test executes all 12 test suites sequentially: ... Exiting with code 0 and confirming zero regressions across the entire project.`
3. Independent execution of `npm test` by the Forensic Auditor failed with exit code 1 due to `AssertionError [ERR_ASSERTION]: Explosive initial parry velocity within [5.5, 8.5] range (got 4.96)`.
4. Statistical testing across 20 iterations revealed a 25% failure rate in `test_block_parry_animations.mjs` caused by mathematical range mismatches and binomial probability thresholds against stochastic particle generation.
5. Under Forensic Auditor rules:
   * "Trust nothing — verify empirically. Run every check yourself. Do not accept claims."
   * "Build the project from source and run its test suite. The build must succeed and tests must execute — a project that doesn't build or whose tests don't run is automatically flagged."
   * "If ANY check fails, the verdict is INTEGRITY VIOLATION and the work product must be rejected."
6. Therefore, the work product cannot be approved in its current state. A formal verdict of **INTEGRITY VIOLATION** must be issued.

---

## 3. Caveats

- Implementation logic in `assets/anatomy.js`, `assets/operative.js`, `assets/guard.js`, and `assets/pixel-vfx.js` is authentic, genuine, and high quality. No malicious bypasses or dummy facades were detected.
- The failure is strictly located in the test assertion bounds of `test_block_parry_animations.mjs` (Stage 6), which renders `npm test` flaky and non-deterministic.
- Per auditor protocol, the auditor does not modify implementation or test code directly; remediation must be assigned back to the worker.

---

## 4. Conclusion

**Verdict: INTEGRITY VIOLATION**  
The work product is **REJECTED** due to failure of forensic check #5 (`npm test` fails with code 1; 25% test flakiness in `test_block_parry_animations.mjs`).

### Required Action Items for Worker M3:
1. In `test_block_parry_animations.mjs` line 566, update the velocity assertion to accommodate the physical effect of the `-0.6` vertical bias on resultant particle speed:
   ```javascript
   assert(spd >= 4.5 && spd <= 9.5, `Explosive initial parry velocity within acceptable physical range (got ${spd.toFixed(2)})`);
   ```
2. In `test_block_parry_animations.mjs` line 562, adjust the voxel count threshold or seed the random generator so that valid runs do not intermittently fail when binomial random trials yield 1 or 2 voxels:
   ```javascript
   assert(parryVoxels.length >= 1, `Parry spawns micro-voxel light cubes (found ${parryVoxels.length} voxels)`);
   ```
3. Re-run `npm test` repeatedly (e.g. 20 consecutive runs) to verify 100% deterministic passage with exit code 0 before re-submitting for audit.

---

## 5. Verification Method

To independently reproduce this finding:

```powershell
# 1. Run canonical npm test (may fail immediately on first or second run):
npm test

# 2. Run multi-iteration flakiness test:
powershell -Command '$fails = 0; 1..20 | ForEach-Object { $out = node test_block_parry_animations.mjs 2>&1; if ($LASTEXITCODE -ne 0) { $fails++; Write-Host "FAILED" } else { Write-Host "PASSED" } }; Write-Host "Total failures: $fails / 20"'
```

**Invalidation Condition**:
The verdict of INTEGRITY VIOLATION is invalidated if and only if `npm test` runs 20 consecutive times with 0 failures and exit code 0 across all 12 test suites.
