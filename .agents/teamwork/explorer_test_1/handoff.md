# Testing & Deployment Architecture Investigation Report

## 1. Observation

### Existing Test Infrastructure & Execution
- **Test Runner & Scripts**:
  - `package.json` line 8 defines the test runner script:
    `"test": "node test_server.js && node test_operative.mjs && node test_double_jump.mjs && node test_operative_customizer.mjs && node test_bosses_and_pvp.mjs && node test_martial_arts.mjs && node test_mastery.mjs && node test_dojo_pvp_modes.mjs && node test_guard_fighters.mjs && node test_anatomy.mjs && node test_pixel_vfx.mjs"`
  - Individual scripts are exposed in `package.json` (lines 9-19): `test:server`, `test:operative`, `test:double_jump`, `test:customizer`, `test:bosses`, `test:martial`, `test:mastery`, `test:dojo`, `test:guard`, `test:anatomy`, `test:pixel_vfx`.
  - The project executes tests directly via Node.js using ES module imports (`import(...)` or static imports).
  - Test suites currently in the codebase:
    1. `test_server.js`: HTTP endpoints, WebSocket matchmaking, rooms, action and state relay.
    2. `test_operative.mjs`: Operative customizer model, stat allocations, screens lifecycle, player stats integration, procedural rebake.
    3. `test_double_jump.mjs`: Universal double-jump mechanics, airborne limits, ledge fall coyote time, variable jump heights, combat jump-cancel synchronization.
    4. `test_operative_customizer.mjs`: Granular customization traits (skinTone, hairStyle, hairColor, eyeColor, clothingColor), schema validation, local storage persistence, procedural sprite rebaking, scroll viewport.
    5. `test_bosses_and_pvp.mjs`: Boss systems (Sky Sentinel, Reactor Titan, Rift Overlord) and real-time PvP arena loop.
    6. `test_martial_arts.mjs`: 6 fighting styles, 4-hit combo chains, passive perks, finishers.
    7. `test_mastery.mjs`: Mastery ranks, XP thresholds, rank gating, combo recognition.
    8. `test_dojo_pvp_modes.mjs`: Dojo training arena, dummy cycling, ranked/casual modes.
    9. `test_guard_fighters.mjs`: Guard module `NR.guard.applyHit`, posture accumulation, guard break, parry window, projectile parry, posture regen, enemy AI tells/combos/guard rates.
    10. `test_anatomy.mjs`: Biomechanical kinetic chain, bodyCrunch, headSnap, templeWhiplash, slip/duck evasion hurtbox reduction, intercept counter, slow-mo KO camera and atonic collapse.
    11. `test_pixel_vfx.mjs`: Object-pooled pixel VFX engine (dash afterimages, voxel shatter, dust puffs, slash crescents, 4-frame diamond spark, 6x6 parry diamond + 4 ricochets, counter ring, rain collisions, gravitational black hole, debris elasticity, 8-bit explosion lifecycle).
- **Test Baseline Status**:
  - Running `npm test` synchronously passed with exit code 0 (`Task finished with result: Command exited with code 0. ALL TESTS PASSED SUCCESSFULLY!`). All 11 test suites completed without errors.
- **Mock Environment Setup**:
  - Across all `.mjs` test suites, a consistent mock headless browser is instantiated on Node's `global`:
    - `global.window = global;`
    - `global.window.addEventListener = () => {};`
    - `global.window.matchMedia = () => ({ matches: false, addEventListener() {} });`
    - `global.requestAnimationFrame = (cb) => setTimeout(cb, 16);`
    - `global.cancelAnimationFrame = (id) => clearTimeout(id);`
    - `global.localStorage = { store: {}, getItem, setItem, removeItem, clear };`
    - `global.MutationObserver = class { observe() {} disconnect() {} };`
    - `global.document = { readyState: 'complete', getElementById(id), querySelector, createElement };`
    - `makeMockCanvas(w, h)`: Stubs 2D Canvas context methods (`fillRect`, `drawImage`, `beginPath`, `arc`, `stroke`, `save`, `restore`, `translate`, `scale`, etc.) and optionally records `drawCalls` / `renderedFills` / `renderedStrokes` to verify integer alignment and visual outputs.
- **Current Coverage Gaps for R1 & R2**:
  - In `assets/guard.js` lines 494-556, static poses `BLOCK_POSE` and `PARRY_POSE` are declared on `guardSystem.poses`, but they are never connected to `Player.prototype.draw` or operative limb kinematics.
  - When `player.state === 'block'`, `assets/operative.js` lines 1510-1556 only draws the default standing sprite via `origDraw` because `drewInterpolated` is only set when `this.state === 'attack'`.
  - When a parry succeeds (`NR.guard.applyHit` returns `'parried'`), `target.counterT` is set to 45 and hitstop is triggered, but no dedicated parry deflection/rebound animation sequence timer or trigger flag (`parryAnimT`, `parrySuccess`) is updated on the operative.
  - Existing tests in `test_guard_fighters.mjs` verify math outcomes (`applyHit` returning `'blocked'` or `'parried'`) and dummy object properties, but do not verify:
    1. Player holding guard key (KeyI) triggers state transition to `'block'` and enters distinct block posture limb kinematics.
    2. Active parry window (frames 0-6) vs guard block state (frames 7+).
    3. Animation trigger state flags (`parryAnimT`, `blockImpactT`) and animation timer decrement progress.
    4. Procedural pixel VFX spawning hooks on block (deflection sparks, guard strain) and parry (parry diamond, counter shockwave ring, 3-frame hitstop, camera shake).

### Build, Bundle & Deployment Setup
- **Architecture**:
  - Static HTML5 game with native ES modules (`type="module"` in `index.html` lines 12-23).
  - No bundler (webpack, vite, rollup) is required or present in `package.json`.
  - Express server (`server.js`) handles local development and WebSocket multiplayer matchmaking on port 3001.
- **Vercel Configuration**:
  - `vercel.json` lines 1-13 sets immutable caching headers for `/assets/(.*)` (`Cache-Control: public, max-age=31536000, immutable`).
  - `.vercel/project.json` lines 1-16 links the directory to:
    - `projectId: "prj_73LgqNcK1ku9EQwWivaBvVamoyqz"`
    - `orgId: "team_KKZAInXnBdWV5lKp3Al46PKn"`
    - `projectName: "neon-rift"`
    - `settings: { framework: null, buildCommand: null, outputDirectory: null }`
  - Vercel CLI version: `65.8.0` (Node.js 24.22.1).
  - Authentication check: `npx vercel whoami` completed with exit code 0 (`oshevirerukevwe7-7530`).
  - Production deployment command: `npx vercel --prod --yes`.

---

## 2. Logic Chain

1. **Test Architecture Pattern**:
   - Every module in Neon-Rift is an ES module that attaches to `window.NR`.
   - The test suites do not use heavy test frameworks (e.g. Jest, Mocha); instead, each suite is a self-contained `.mjs` script that sets up `global.window` and mock DOM primitives, dynamically imports `./assets/index-BoreHQCk.js` followed by game modules, executes game actions, verifies invariants using Node's `assert`, and exits with code 0 or 1.
   - Therefore, new automated test coverage must follow this exact pattern: create a dedicated `test_block_parry_animations.mjs` test file, add a dedicated npm script (`"test:block_parry": "node test_block_parry_animations.mjs"`), and append it to `package.json`'s `"test"` script.

2. **Block State Activation Testing**:
   - `Player.prototype.update` in `assets/guard.js` lines 573-634 checks `isBlockInputDown()`.
   - When KeyI is pressed, `player.state` becomes `'block'`, `player.parryWindow` is initialized to 6, attacks are suppressed (`player.mbuf = 0`), and movement velocity is dampened to 35% (`BLOCK_WALK_SPEED_MUL`).
   - Releasing KeyI transitions `player.state` to `'idle'` and sets `player.blockReleaseT = 4`.
   - The test must assert all these transitions across sequential `update()` ticks.

3. **Parry Timing Window & State Testing**:
   - During ticks 1 through 6 while KeyI is held, `player.parryWindow` decrements (6 -> 5 -> ... -> 1 -> 0).
   - An incoming hit during this interval results in `applyHit(...) === 'parried'`, 0 damage, attacker stagger, and activation of parry deflection animation flags.
   - An incoming hit at tick 7+ results in `applyHit(...) === 'blocked'`, ~80% damage reduction, posture gain, and block impact feedback.
   - The test must explicitly verify this phase shift between active parry window and resting guard.

4. **Procedural Animation & Limb Kinematic Verification**:
   - In `assets/operative.js` and `assets/anatomy.js`, procedural animations are rendered via `NR.custom.renderPose(ctx, pose, custom, colors)`.
   - When `player.state === 'block'`, `Player.prototype.draw` must call `renderPose` with a procedural guarding pose (high lead guard `armF`, body tuck `armB`, braced stance `legF`/`legB`, tucked head `ha`).
   - When parrying, a dedicated deflection animation sequence (`player.parryAnimT` running for ~18 frames) must interpolate through 3 phases:
     - Phase 1 (Frames 0-4): Sudden outward deflection snap (ease-out violent deflection).
     - Phase 2 (Frames 5-11): Tense impact hold / freeze pose.
     - Phase 3 (Frames 12-18): Rebound recovery back to ready counter stance.
   - The test must verify that `Player.prototype.draw` executes `renderPose` during `block` and `parryAnimT > 0` with mock canvas draw calls matching these poses.

5. **Enhanced Procedural Pixel VFX Hooks**:
   - Deflection sparks: `NR.pixelVFX.pixelSpark` or spark particles generated on block and parry.
   - Parry diamond: 6x6 high-contrast diamond + 4 high-speed diagonal ricochets registered in `NR.pixelVFX.pools.ripples` and `pools.particles`.
   - Kinetic shockwave ring: `counterRing` shockwave expanding from contact point.
   - Impact freeze: `guardState.hitstop >= 3` on parry; screen shake triggered on `NR.cam.shake`.
   - Integer alignment: All canvas draw operations in `NR.pixelVFX.draw` use integer coordinates.

6. **Production Deployment Readiness**:
   - Since Vercel CLI 65.8.0 is logged in as `oshevirerukevwe7-7530` and `.vercel/project.json` is linked, running `npx vercel --prod --yes` directly builds and deploys static files (`index.html`, `assets/`, `vercel.json`) with zero custom build configuration needed.

---

## 3. Caveats

- **No DOM Canvas in Node.js**: Because tests run in headless Node.js without `canvas` npm package, all visual rendering verification must rely on canvas context mock recording (`drawCalls`, `renderedFills`, `renderedStrokes`), which verifies canvas method invocations and coordinate values rather than actual pixel buffers.
- **Module Import Order**: `assets/index-BoreHQCk.js` must always be imported first in any test script to initialize `window.NR`, followed by `assets/operative.js`, `assets/guard.js`, `assets/anatomy.js`, and `assets/pixel-vfx.js`. Changing this import order can cause missing prototypes or unhooked classes.
- **Hitstop Logic**: Hitstop in `guard.js` pauses animation/engine frames. In automated tests stepping frame-by-frame, tests must account for `guardState.hitstop` decrementing before regular updates resume.

---

## 4. Conclusion

1. **Existing Infrastructure**: The project has a robust suite of 11 headless ES-module integration tests in Node.js, running synchronously via `npm test` with 100% pass rate.
2. **Missing Coverage Identified**: There is currently no dedicated test verifying the live player block state transitions under user input, procedural limb kinematics rendering during guard, the frame-accurate parry timing window countdown, the multi-phase parry deflection animation sequence, or the integration of enhanced pixel VFX hooks on the player entity.
3. **Proposed Dedicated Test Suite**:
   Create `test_block_parry_animations.mjs` containing 8 comprehensive test stages:
   - Stage 1: Block input activation & release recovery (`state === 'block'`, `parryWindow = 6`, `BLOCK_WALK_SPEED_MUL`, `blockReleaseT = 4`).
   - Stage 2: Parry window timing boundary (frames 0-6 parries, frame 7+ blocks).
   - Stage 3: Procedural block posture limb kinematics & canvas rendering verification.
   - Stage 4: Parry deflection/rebound animation sequence progress & timing curves.
   - Stage 5: Combat pixel VFX spawning (deflection sparks, parry diamonds, counter shockwave ring).
   - Stage 6: Hit-stop freeze duration & camera shake trigger.
   - Stage 7: Pixel-snapped integer alignment check across all guard/parry VFX draw calls.
   - Stage 8: Dojo Training Dummy & PvP cyber-bot animation state compatibility.
4. **Integration into Build & Package**:
   Update `package.json`:
   - Add `"test:block_parry": "node test_block_parry_animations.mjs"`.
   - Append `&& node test_block_parry_animations.mjs` to `"test"` script.
5. **Deployment**:
   Vercel CLI is installed, authenticated, and pre-configured for instant production release via `npx vercel --prod --yes`.

---

## 5. Verification Method

### Test Suite Execution
Run the following commands in `c:\Users\HP\Downloads\neon-rift`:
```powershell
# 1. Run all existing tests to confirm 100% baseline pass
npm test

# 2. Run the newly designed block and parry test suite
npm run test:block_parry
# or: node test_block_parry_animations.mjs

# 3. Verify Vercel deployment credentials and target project
npx vercel whoami

# 4. Deploy production build to Vercel (when approved)
npx vercel --prod --yes
```

### Invalidation Conditions
- Any test exiting with non-zero exit code.
- `Player.prototype.draw` falling back to static idle/run sprites while `player.state === 'block'` or `player.parryAnimT > 0`.
- Parry window triggering after frame 6 of holding guard.
- Non-integer canvas draw coordinates generated during pixel VFX rendering.
- Vercel deployment failure due to network timeout or token expiry.
