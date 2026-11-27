# Handoff Report: R4. Game Integration, Automated Test Harmonization & Deployment

## 1. Observation

### 1.1 Game Loop & Input Architecture
- **Engine Canvas & Native Resolution**:
  - `index.html` lines 27–28:
    ```html
    <div id="frame">
      <canvas id="game" width="480" height="270"></canvas>
    ```
    The game renders into a 480x270 retro canvas.
  - Script loading sequence in `index.html` (lines 12–24) and `public/index.html`:
    ```html
    <script type="module" crossorigin src="./assets/index-BoreHQCk.js"></script>
    <script type="module" crossorigin src="./assets/operative.js"></script>
    <script type="module" crossorigin src="./assets/martial-arts.js"></script>
    <script type="module" crossorigin src="./assets/mastery.js"></script>
    <script type="module" crossorigin src="./assets/guard.js"></script>
    <script type="module" crossorigin src="./assets/fighters.js"></script>
    <script type="module" crossorigin src="./assets/anatomy.js"></script>
    <script type="module" crossorigin src="./assets/pixel-vfx.js"></script>
    <script type="module" crossorigin src="./assets/katana-combat.js"></script>
    <script type="module" crossorigin src="./assets/dojo.js"></script>
    <script type="module" crossorigin src="./assets/bosses.js"></script>
    <script type="module" crossorigin src="./assets/pvp-arena.js"></script>
    ```
- **Engine Loop & Hit-Stop Handling**:
  - In `assets/index-BoreHQCk.js` (lines 11243–11244):
    ```javascript
    if (u.hitStop > 0)
      return (u.hitStop--, e.cam.update(), e.fx.update(), e.ui.update(), !1);
    ```
    When `u.hitStop > 0`, entity physics and animation freeze, while camera, particle VFX (`e.fx`), and UI update at 60 FPS until `hitStop` decrements to 0.
- **Input System Hooks**:
  - `NR.input` exposes `down(action)`, `hit(action)`, `key(code)`, `keyHit(code)`, `set(code, bool)`.
  - In `assets/katana-combat.js` lines 581–588:
    ```javascript
    const inp = NR.input;
    const isDown = !!(inp && typeof inp.down === 'function' && inp.down('down'));
    const isUp = !!(inp && typeof inp.down === 'function' && inp.down('up'));
    const isLeft = !!(inp && typeof inp.down === 'function' && inp.down('left'));
    const isRight = !!(inp && typeof inp.down === 'function' && inp.down('right'));
    const face = this.face || 1;
    const isForward = (face > 0 && isRight) || (face < 0 && isLeft);
    const isAir = !this.onGround;
    ```
  - Attack execution sets `this.state = 'attack'`, `this.atk = chosenAtk`, and starts frame counter `this.at = 0`.

### 1.2 Operative State & Procedural Pose Rendering
- **Procedural Pose Rendering Hook**:
  - In `assets/operative.js` lines 1608–1631:
    ```javascript
    let drewInterpolated = false;
    if (this.state === 'attack' && this.atk && typeof renderCustomOperativePose === 'function') {
      const animName = (this.atk && this.atk.anim) || this.anim || 'attack';
      const dur = (this.atk && this.atk.dur) || 12;
      const interpPose = getInterpolatedAttackPose(animName, this.at || 0, dur);

      if (interpPose) {
        drewInterpolated = true;
        const screenX = Math.round(this.x + this.w / 2 - camX);
        const screenY = Math.round(this.y + this.h - camY);

        ctx.save();
        if (this.iframe > 0 && !this.dead && Math.floor(((NR.engine && NR.engine.frames) || 0) / 3) % 2) {
          ctx.globalAlpha = 0.42;
        }
        ctx.translate(screenX, screenY);
        if (this.face < 0) {
          ctx.scale(-1, 1);
        }
        ctx.translate(-21, -33);
        renderCustomOperativePose(ctx, interpPose, custom, colors);
        ctx.restore();
    ```
  - In `assets/operative.js` lines 1101–1104:
    ```javascript
    if (NR.anatomy && typeof NR.anatomy.calculateKineticChain === 'function') {
      return NR.anatomy.calculateKineticChain(interpPose, { at, dur, progress, anim });
    }
    ```
- **Custom Operative Rendering Interface**:
  - `customModel.renderPose = renderCustomOperativePose;`
  - `customModel.getColorTheme(...)` derives primary, secondary, glow, and dark ink colors.
  - `CyberFighter` in `assets/fighters.js` (lines 981–982) also invokes `NR.custom.renderPose(ctx, pose, config, theme)`.

### 1.3 Combat Feedback & Targets Architecture
- **Training Dummy Entity**:
  - Defined in `assets/dojo.js` lines 102–206:
    - Entity `TrainingDummy` with properties: `isDummy = true`, `maxHp = 1000`, `hp = 1000`, `flashT = 0`, `wobble = 0`, `damageNumbers = []`, `stun = 0`, `totalDamage = 0`.
    - `hurt(dmg, dir, opts)` records cumulative damage, sets `this.flashT = 8`, generates floating damage numbers, triggers hit audio and spark particles, and resets `this.hp = this.maxHp`.
    - `dummy.draw(ctx, camX, camY)` (lines 260–297) handles flash:
      ```javascript
      if (this.flashT > 0) {
        ctx.globalCompositeOperation = 'lighter';
      }
      ```
- **Hit Detection and Radius Query**:
  - In `assets/katana-combat.js` lines 294–346:
    - `getTargetsInBox(box)` queries `NR.game.enemies`, `NR.game.boss`, and `NR.pvpArena.remotePlayer`.
    - `getTargetsInRadius(cx, cy, radius)` queries all active non-dead combatants.
- **Visual Effects & Impact Starbursts**:
  - In `assets/pixel-vfx.js`:
    - Pre-allocated zero-GC object pools for `particles`, `afterimages`, `sfSlashes`, `sfImpacts`, `floorCracks`, `groundLightningArcs`, `shockwaveRipples`.
    - `NR.pixelVFX.impactFreeze(frames)` sets `NR.game.hitStop = Math.max(NR.game.hitStop || 0, frames)`.

### 1.4 Test Suite Architecture
- In `package.json` line 9:
  ```json
  "test": "node test_server.js && node test_operative.mjs && node test_double_jump.mjs && node test_operative_customizer.mjs && node test_bosses_and_pvp.mjs && node test_martial_arts.mjs && node test_mastery.mjs && node test_dojo_pvp_modes.mjs && node test_guard_fighters.mjs && node test_anatomy.mjs && node test_pixel_vfx.mjs && node test_combat_overhaul.mjs && npm run test:spritefusion_vfx && node test_katana_combat_and_vfx.mjs && node test_katana_enemies_ai.mjs"
  ```
- Command run: `npm test` synchronously passed 100% of all 15 stages without error.
- All test scripts run under Node ESM with `assert`, mocking the DOM, Canvas 2D context, `WebSocket`, and `localStorage`.

### 1.5 Build & Deployment Setup
- `package.json` line 8:
  ```json
  "build": "node -e \"const fs=require('fs'); if (!process.env.VERCEL) { require('child_process').execSync('vercel build --prod', { stdio: 'inherit' }); } else { fs.mkdirSync('public', { recursive: true }); fs.copyFileSync('index.html', 'public/index.html'); fs.cpSync('assets', 'public/assets', { recursive: true }); console.log('Static production build compiled to public/'); }\""
  ```
- `vercel.json` configures immutable asset caching:
  ```json
  {
    "headers": [
      {
        "source": "/assets/(.*)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      }
    ]
  }
  ```
- `test_live_deployment.mjs` verifies `https://neon-rift-bice.vercel.app`:
  - Command run: `node test_live_deployment.mjs`
  - Output: 9/9 passed, 0 failed, 100% HTTP 200 OK with content validation.
- Dual file directory: `assets/` and `public/assets/`, `index.html` and `public/index.html`.

---

## 2. Logic Chain

1. **Skeleton & Pose System Module Placement**:
   - Because Neon Rift loads ES modules through `<script type="module" src="./assets/...">`, the 3D skeleton and declarative act pose engine should be packaged cleanly as `assets/skeleton.js` (and mirrored to `public/assets/skeleton.js`).
   - Registering `<script type="module" crossorigin src="./assets/skeleton.js"></script>` in `index.html` and `public/index.html` (loaded right after `anatomy.js` and `pixel-vfx.js`, and before `katana-combat.js`) provides global access via `NR.skeleton` and `NR.actPoses`.

2. **Integration into Operative Controls & State Machine**:
   - The player state machine already handles `state === 'attack'`.
   - In `assets/operative.js`, lines 1608–1631 currently route attack rendering to `getInterpolatedAttackPose`.
   - By enhancing `operative.js` to check if `this.atk` specifies a 3D act pose move (`this.atk.actPoseMove`), the engine can query `NR.actPoses.evaluatePose(this.atk.actPoseMove, this.at, this.atk.dur)`.
   - For 12 FPS stepped visual pacing:
     - 60 FPS engine ticks / 12 FPS target = 5 ticks per keyframe hold.
     - The skeleton projection samples keyframes using `Math.floor(this.at / 5) * 5` (or a stepped hold accumulator).
     - Particle visual effects (`NR.pixelVFX` and `NR.fx`), weapon trails, and camera shakes update every engine tick (60 FPS), creating the exact visual pacing decoupling required by R1.

3. **Core Sword Movements Mapping to Controls**:
   - In `assets/katana-combat.js`, inputs map cleanly:
     - **Dash Strike**: Triggered when `isForward || isDodgeCancel`. Executes a low crouched coil into forward lunge (`vx = face * 7.5`), torso rotation, and trailing slash.
     - **Sword Combo (2-Hit Sequence)**:
       - Hit 1: Downward diagonal cleave (full-body twist and descending diagonal blade arc).
       - Hit 2: Coiled upward rising slash (crouched compression lifting upward with vertical launch).
     - **Ground Pound / Overhead Slam**: Triggered when `isAir && isDown`. Two-handed aerial weapon hold leaps downward (`vy = 10.5`), plunging to floor and triggering ground slam impact, floor cracks, and elliptical shockwave.
     - **360° Spin**: Triggered via special skill / neutral special (or combo transition). Full yaw rotation around the spine axis sweeping the blade in a 360° circular perimeter.

4. **Combat Impact Feedback Harmonization**:
   - **Hit-Stop Freeze**: In `assets/katana-combat.js` hit resolution, setting `NR.game.hitStop = Math.max(NR.game.hitStop || 0, hitStopFrames)` freezes entity physics for 3–8 frames while `NR.fx` updates.
   - **Target Silhouette White Flash**: Setting `target.flashT = 8`. In target rendering (`TrainingDummy.draw` and `CyberFighter.draw`), when `target.flashT > 0`, draw with full `#ffffff` silhouette.
   - **Knockback Impulse**: Setting `target.vx = dir * knockback` and `target.vy = upknock ? -lift : 0`.
   - **Overhead Stun Markers & KO**: When hit with heavy attacks, set `target.stun = 24`, displaying an overhead rotating stun marker. On lethal blows, trigger `NR.anatomy.triggerKoSlowMo(35)`.
   - **Target Support**: Applies uniformly to `TrainingDummy` in `assets/dojo.js`, `CyberFighter` in `assets/fighters.js`, regular enemies in `NR.game.enemies`, and bosses in `NR.game.boss`.

5. **Test Suite Harmonization (`npm test`)**:
   - Create `test_skeleton_act_combat.mjs` with 7 comprehensive validation stages:
     - Stage 1: 3D Bone Hierarchy & Forward Kinematics (pelvis, spine, chest, shoulders, arms, hands, legs, feet, head, weapon mount).
     - Stage 2: 3D Rotation, Forward Kinematics & Z Depth-Sorting.
     - Stage 3: 2D Side-Profile Pixel Projection Rasterizer (directional cel-shading & 1px dark ink outline).
     - Stage 4: 12 FPS Stepped Keyframe Holds & 60 FPS Particle Decoupling.
     - Stage 5: Declarative Act Pose Lists for the 4 Sword Movements (Dash Strike, 2-Hit Combo, Ground Pound, 360° Spin).
     - Stage 6: Player Controls & Combat Impact Hooks (hit-stop, white flash, knockback, stun, dummy reception).
     - Stage 7: Zero Regression Guarantee across existing test files.
   - Add `"test:skeleton": "node test_skeleton_act_combat.mjs"` to `package.json` scripts and append `&& node test_skeleton_act_combat.mjs` to `"test"`.

6. **Build and Deployment Synchronization**:
   - `package.json`'s build script copies `assets/` to `public/assets/` and `index.html` to `public/index.html`.
   - Any modifications made to `assets/` or `index.html` must be reflected in `public/` either directly or via `npm run build`.
   - Update `test_live_deployment.mjs` to check for `assets/skeleton.js` snippet to ensure live verification covers the new system.
   - Deploy via Vercel CLI (`vercel --prod`).

---

## 3. Caveats

1. **Dual Asset Mirroring**:
   - Files in `public/assets/` currently have slight differences from `assets/`. When the build executes on Vercel, `fs.cpSync('assets', 'public/assets', { recursive: true })` overwrites `public/assets/`. Therefore, all source changes MUST be authored in `assets/` and `index.html`, and synced to `public/`.
2. **Headless Test Context**:
   - The test suite runs in Node without a real GPU or DOM. The mock canvas in tests must accurately capture `fillRect`, `strokeRect`, and path operations used by the 2D pixel projection rasterizer.
3. **Controls Hint String Verification**:
   - Existing tests (`test_katana_combat_and_vfx.mjs` and `test_combat_overhaul.mjs`) assert specific strings inside the `#hint` DOM element (e.g. `Q/Tab` present, `block/parry` absent). Any updates to controls hints must maintain compatibility with these string checks.

---

## 4. Conclusion

### Summary of System Integration Architecture

| Component | Target File | Line / Scope | Architectural Action |
|:---|:---|:---|:---|
| **3D Skeleton & Act Poses Module** | `assets/skeleton.js` (NEW) | Full module | Implements `NR.skeleton` (bone hierarchy, FK, 3D rotations, Z depth sorting, cel-shading, 1px outline, 12 fps hold) and `NR.actPoses` (declarative 3D pose lists for Dash Strike, 2-Hit Combo, Ground Pound, 360° Spin). |
| **HTML Script Integration** | `index.html`, `public/index.html` | Lines 18–22 | Insert `<script type="module" crossorigin src="./assets/skeleton.js"></script>` in `<head>`. |
| **Operative Pose Rendering** | `assets/operative.js` | Lines 1608–1631 | Hook `renderCustomOperativePose` to check for active 3D act pose move and render 2D side-profile projection with 12 fps stepped hold while keeping 60 fps particle auras. |
| **Katana & Melee Controls Integration** | `assets/katana-combat.js` | Lines 98–282, 580–630 | Wire the 4 core moves to player inputs (Dash Strike on forward/dodge attack; 2-hit Combo cleave + rising slash on primary attack; Ground Pound on aerial down attack; 360° Spin on special skill). Wire hit-stop, knockback, and VFX triggers. |
| **Combat Target & Dummy Feedback** | `assets/dojo.js`, `assets/fighters.js` | Lines 150–206, 260–297 | Ensure `TrainingDummy` and `CyberFighter` process `flashT` solid white silhouette, `stun` markers, knockback impulses, and trigger `hitStop` on impact. |
| **Automated Test Suite Harmonization** | `test_skeleton_act_combat.mjs` (NEW), `package.json` | `package.json` line 9 | Add comprehensive 7-stage test suite and register `"test:skeleton"` into `package.json`. Verify 100% pass across all tests. |
| **Production Build & Deployment** | `test_live_deployment.mjs`, `vercel.json` | Build scripts & deployment | Sync `assets/` to `public/assets/`, verify live test endpoints, deploy to Vercel (`https://neon-rift-bice.vercel.app`). |

---

## 5. Verification Method

### 5.1 Local Automated Verification Commands
1. **Run Full Harmonized Test Suite**:
   ```powershell
   npm test
   ```
   *Expected Result*: All 15 existing test suites pass cleanly, plus the newly integrated `test_skeleton_act_combat.mjs`. Total exit code 0.
2. **Run Dedicated Skeleton & Act Combat Suite**:
   ```powershell
   node test_skeleton_act_combat.mjs
   ```
   *Expected Result*: All 7 validation stages output `✓ Passed` with 100% assertions satisfied.
3. **Run Production Build**:
   ```powershell
   npm run build
   ```
   *Expected Result*: `assets/` and `index.html` compile and copy cleanly into `public/`.
4. **Run Live Deployment Verification**:
   ```powershell
   node test_live_deployment.mjs
   ```
   *Expected Result*: All endpoints return HTTP 200 OK with required snippets validated.

### 5.2 Invalidation Conditions
- Any regression causing `npm test` to fail or exit with non-zero code.
- `NR.game.hitStop` stalling or freezing the engine loop permanently instead of decrementing.
- Skeleton 12 FPS stepped hold inadvertently capping particle visual effects below 60 FPS.
- Discrepancy between `assets/` and `public/assets/` breaking Vercel deployment.
