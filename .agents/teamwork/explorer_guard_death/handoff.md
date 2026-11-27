# Handoff Report: Guard/Parry Removal & Death Respawn Freeze Diagnosis

**Explorer**: Combat Mechanics and Game Loop Explorer  
**Working Directory**: `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_guard_death\`  
**Workspace Root**: `c:\Users\HP\Downloads\neon-rift`  
**Date**: 2026-10-30T19:38:00Z  

---

## 1. Observation

### 1.1 Complete Inventory of Guard, Parry, Block & Deflection Mechanics

#### A. HTML, Keybindings & User Interface
- **`index.html` Line 16**:
  ```html
  <script type="module" crossorigin src="./assets/guard.js"></script>
  ```
- **`index.html` Line 38**:
  ```html
  <div id="hint">A&nbsp;D&nbsp;move &nbsp;&middot;&nbsp; W&nbsp;jump &nbsp;&middot;&nbsp; S&nbsp;dodge &nbsp;&middot;&nbsp; J&nbsp;attack &nbsp;&middot;&nbsp; K&nbsp;shoot &nbsp;&middot;&nbsp; L&nbsp;special &nbsp;&middot;&nbsp; I&nbsp;block/parry &nbsp;&middot;&nbsp; P&nbsp;pause</div>
  ```
  Contains literal `&nbsp;&middot;&nbsp; I&nbsp;block/parry`.
- **`assets/guard.js` Lines 59–97**:
  - `KeyI` keybinding in `NR.input.key('KeyI')`
  - Gamepad button index 4 (`LB`) in `pollGamepadLB()`
  - Touch screen virtual shield button `{ id: 'shield', code: 'KeyI', tx: 'GRD', col: 'cy', combat: 1 }` in `ensureShieldTouchPad()` (lines 158–179).
- **`assets/guard.js` Lines 817–881 (`hookUiHud`)**:
  - Thin player posture bar drawn directly beneath HP bar at `(x: 18, y: 18, w: 104, h: 2)`.
  - Floating enemy posture meters drawn directly above enemy heads at `(ex - 10, ey - 10, w: 20, h: 2)` whenever `posture > 0` or `isGuarding`.

#### B. Dedicated Module: `assets/guard.js` (902 lines)
- Hooks `NR.input`: `NR.input.down`, `NR.input.hit`, `NR.input.released`, `NR.input.endFrame` (lines 102–156).
- Hooks `NR.Player`:
  - `PlayerClass.prototype.isBlocking = function () { return this.state === 'block' || (this.parryWindow > 0); }` (lines 648–650).
  - `PlayerClass.prototype.update` (lines 652–737): handles block hold, parry window (0–6 frames), block release lockout (4 frames), and continuous energy drain (0.35/frame) leading to Exhaustion Guard Break.
  - `PlayerClass.prototype.hurt` (lines 739–799): intercepts damage via `guardSystem.applyHit()`, calculates chip damage (20% regular, 50% explosive), triggers Guard Break stun on 100 posture, or executes 0-damage Perfect Parry with 40-frame attacker stagger and 45-frame counter window.
- Hooks `NR.custom.renderPose` (lines 803–811).
- Hooks `NR.ui.hud` (lines 817–881).
- Exposes `NR.guard`:
  - `NR.guard.applyHit(target, dmg, opts)`
  - `NR.guard.triggerHitstop(frames)`
  - `NR.guard.updateCombatant(c)`
  - `NR.guard.ensureShieldTouchPad()`
  - `NR.guard.poses` (`block`, `parry`, `stagger`, `guardBroken`).

#### C. Biomechanical Anatomy Hooks: `assets/anatomy.js`
- Lines 242–264: `getGuardPose(fighter, opts)` defines procedural forearm shield, head tuck, and liver guard.
- Lines 280–320: `getParryDeflectPose(fighter, opts)` defines 3-phase kinematic curve (interception, contact deflection, riposte chamber).
- Lines 690–696: In `enhancePose()`, routes to `getGuardPose` on `state === 'block' || guarding`, or `getParryDeflectPose` on `parrying || parryT > 0`.
- Lines 828–837: In `applyHit()`, delegates to `NR.guard.applyHit(target, effectiveDmg, opts)`.
- Lines 916–925: `hookGuard()` wraps `NR.guard.applyHit`.
- Lines 989–1002: In `PlayerClass.prototype.update`, boxer slip check triggered by `blockHeld` (`this.isBlocking()` or `state === 'block'` or `input.down('block')`).
- Lines 1060–1076: In `PlayerClass.prototype.draw`, renders `getParryDeflectPose`.
- Lines 1093–1110: In `PlayerClass.prototype.draw`, renders `getGuardPose`.
- Line 1191: Calls `this.hookGuard()` in `hookAll()`.

#### D. Operative Character Renderer: `assets/operative.js`
- Lines 1593–1646: Checks `(this.parryT > 0 || this.state === 'block' || this.guarding)` and queries `NR.anatomy.getParryDeflectPose`, `NR.anatomy.getGuardPose`, `NR.guard.poses.parry`, and `NR.guard.poses.block` to draw procedural poses.

#### E. Enemy & PvP Combatant AI: `assets/fighters.js`
- Lines 18, 23, 24, 27: Notes on guard and parry mechanics.
- Lines 251–252: `fighter.aiState = 'guard'`, `fighter.guardChance = fighter.tier >= 3 ? 0.65 : ...`.
- Lines 275–277: Calls `NR.guard.updateCombatant(fighter)`.
- Lines 280–282: Resets `fighter.guarding = false` on Guard Break / Stagger.
- Lines 331–348: Street Fighter AI enters `aiState = 'guard'`, sets `guarding = true`, and area 3 parries with `parryWindow = 6`.
- Lines 600–650: In `EnemyClass.prototype.draw`, renders guard and parry poses if `this.guarding` or `this.parrying`.
- Lines 680–720: Remote PvP synchronization transmits `block`, `parry`, `guardBreak`, `posture` in `sync_state`.

#### F. Martial Arts Perks: `assets/martial-arts.js`
- Lines 1918–1923: Wing Chun Perk: "Centerline Auto-Parry" (first 3 frames of attack negates damage and plays `block` SFX).

#### G. Procedural Pixel VFX Hooks: `assets/pixel-vfx.js`
- Lines 732–745: `impactFreeze(frames)` bridges into `NR.guard.triggerHitstop`.
- Lines 2297–2345: `hookGuard()` wraps `NR.guard.applyHit` and spawns `deflectionSparks`, `parryDiamond`, `kineticShockwave`, `impactFreeze`, and `screenShake` on parry, block, and guard break.

#### H. Automated Test Suite References
- `test_block_parry_animations.mjs`: 12 stages testing block activation, parry timing (frames 0–6), biomechanical poses, recoil twitch, and guard VFX. Included in `package.json:8`.
- `test_guard_fighters.mjs`: Tests 2–8 testing posture buildup, chip damage, guard break, perfect parry, and projectile reflection. Included in `package.json:8`.
- `test_martial_arts.mjs`: Line 239 asserts Wing Chun Centerline Auto-Parry.
- `test_pixel_vfx.mjs`: Steps 5 & 9 assert `parryDiamond` and `NR.guard.applyHit` parry hooks.
- `test_spritefusion_vfx.mjs`: Stage 7 asserts `outcome === 'blocked'` in combat event hooks.

---

### 1.2 Player Death Flow & Freezing Respawn Investigation

#### A. Triggering Player Death
1. Player takes lethal damage in `m.prototype.hurt` (`assets/index-BoreHQCk.js:6627`, `guard.js:775`, `martial-arts.js:1939`) or falls into pit (`assets/index-BoreHQCk.js:7109`, `6329`).
2. `m.prototype.die()` is called on `Player`:
   ```javascript
   this.hp = 0;
   this.dead = true;
   this.dieT = 0;
   this.state = 'die';
   this.vy = -4.5;
   this.vx = -this.face * 1.6;
   e.audio.play('gameover');
   e.cam.kick(10);
   e.post.hit(0.55, n.rdD);
   e.fx.spark(this.x + this.w / 2, this.y + this.h / 2, 34, n.rd, 4, 34);
   e.game.onDeath && e.game.onDeath();
   ```
3. `e.game.onDeath()` (`assets/index-BoreHQCk.js:11077–11079`):
   ```javascript
   u.onDeath = function () {
     u.dying = 110;
   };
   ```
4. `assets/anatomy.js:861` & `898–910` (`onCombatantDown`):
   ```javascript
   target.anat.koActive = true;
   target.anat.koCollapse = 1;
   this.triggerKoSlowMo(KO_SLOWMO_DURATION); // Sets this._koSlowMo = 35
   ```

#### B. Game Loop Processing During Death
In `assets/index-BoreHQCk.js` `function y()` (the game loop during `u.state === 'play'`):
```javascript
function y() {
  var t = u.player, n = u.world;
  if (!t || !n) { u.go('menu'); return; }
  if (e.input.hit('pause')) { e.audio.play('uiBack'); u.go('pause'); return; }
  if (u.hitStop > 0)
    return (u.hitStop--, e.cam.update(), e.fx.update(), e.ui.update(), false);
  if (
    (t.dead || u.time++,
    t.update(),
    e.enemies.update(),
    u.boss && u.boss.update(),
    e.weapons.update(),
    n.update(t),
    m(),
    g(),
    e.cam.follow(t.x + t.w / 2, t.y + t.h / 2, t.face, t.vy),
    e.cam.update(),
    e.fx.update(),
    e.ui.update(),
    v(),
    u.exitFlag)
  ) {
    (u.exitFlag = 0, p());
    return;
  }
  if (u.dying > 0) {
    --u.dying === 0 && f(false);
    return;
  }
  u.pendingUp > 0 && !e.ui.busy() && (u.pendingUp--, u.go('levelup'));
}
```
- During the 110 frames of `u.dying`, `t.update()` runs `this.dieT++`, `this.animate()`, and `this.moveY()`.
- After 110 frames, `--u.dying === 0` calls `f(false)`, which sets `u.go('gameover')`.
- The game transitions to `u.state = 'gameover'`.
- There is NO direct in-game respawn flow; the game requires the player to navigate the Game Over menu to click `RESTART` (which calls `u.restart()` -> `u.newRun()`).

#### C. Freezing Defect Mechanism
Direct inspection and runtime simulation revealed four distinct root causes of the freeze on death/respawn:
1. **Unchecked `u.hitStop` & `u.dying` in Engine Update**:
   Lines 11167–11168: `if (u.hitStop > 0) return (u.hitStop--, ..., false);` and lines 11188–11191: `if (u.dying > 0) { --u.dying === 0 && f(false); return; }`.
   If a death respawn is initiated while `u.hitStop > 0` or `u.dying > 0`, the game loop either returns early or prematurely calls `f(false)` and re-triggers Game Over.
2. **`assets/anatomy.js` Slow-Motion Throttling Trap**:
   Lines 963–974:
   ```javascript
   NR.engine.tick = function () {
     if (self.koSlowMo > 0) {
       self.stepSlowMo();
       self.slowMoTickCount = (self.slowMoTickCount || 0) + 1;
       if (self.slowMoTickCount % 4 !== 0) {
         if (NR.input && typeof NR.input.endFrame === 'function') NR.input.endFrame();
         return; // Drops 75% of frames!
       }
     }
     if (origTick) origTick.apply(this, arguments);
   };
   ```
   `self._koSlowMo` is set to 35 upon lethal hit. If the player respawns, `_koSlowMo` is never cleared, leaving `engine.tick` skipping 3 out of every 4 frames (giving the appearance of a severe stutter or freeze).
3. **Anatomical Atonic Collapse Ragdoll Lock**:
   `assets/anatomy.js:901` sets `target.anat.koActive = true` and `target.anat.koCollapse = 1`.
   `Player.prototype.reset` (`assets/index-BoreHQCk.js:6854–6881`) resets player coordinates and basic stats, but does NOT reset `this.anat`.
   On respawn, `this.anat.koActive` remains `true`.
   In `PlayerClass.prototype.draw` (`assets/anatomy.js:1046–1058`), because `this.anat.koActive` is true, the renderer draws the collapsed ragdoll pose and returns early (`return;`), completely bypassing operative drawing and making the player invisible or frozen on the floor.
4. **Lack of Dedicated `Player.prototype.respawn` and `NR.game.respawn` APIs**:
   The engine only exposed `u.newRun()` (which generates a brand new procedural seed, re-populates enemies, and resets scores). There was no in-game respawn method that restores player health, resets flags, relocates player to level spawn, and cleanly resumes the existing level loop.

---

## 2. Logic Chain

1. **Guard/Parry Removal Must Be Total and Cohesive**:
   - Leaving any orphan key listener (`KeyI`), pad in `NR.touch.pads`, or hint in `index.html` creates dead controls.
   - Leaving references to `NR.guard.applyHit` in `anatomy.js` or `pixel-vfx.js` without a clean shim or clean removal will throw `TypeError: NR.guard.applyHit is not a function`.
   - In `assets/guard.js`: The safest and cleanest architectural choice is:
     a) Remove `<script ... src="./assets/guard.js"></script>` from `index.html`.
     b) Provide a lightweight, zero-overhead compatibility shim inside `assets/anatomy.js` or `assets/pixel-vfx.js` so that `NR.guard` exists as a pass-through (`applyHit(target, dmg) => 'hit'`) without any blocking, parrying, stamina drain, or posture meters.
     c) Cleanly remove all guard/parry pose rendering from `operative.js` and `anatomy.js`.
     d) Cleanly remove `KeyI` from `index.html` hint text.
     e) Update enemy AI in `fighters.js` to eliminate `aiState = 'guard'` and make enemies offensive platformer combatants.

2. **Root Cause Analysis of the Death/Respawn Freeze**:
   - The game loop freezes during death respawn because:
     * `u.dying` and `u.hitStop` are not cleared.
     * `NR.anatomy._koSlowMo` is not cleared, dropping 75% of engine ticks.
     * `player.anat.koActive` and `player.anat.koCollapse` are not cleared, locking the player into a collapsed dead pose.
     * No dedicated `respawn()` method exists to reset combatant state without triggering a full level re-seed or getting trapped in `u.dying`.
   - Therefore, introducing a dedicated `Player.prototype.respawn(spawnX, spawnY)` and `NR.game.respawn()` method that explicitly resets:
     * `player.dead = false`, `player.state = 'idle'`, `player.hp = player.stats.maxHp`, `player.dieT = 0`, `player.iframe = 60`
     * `player.anat.koActive = false`, `player.anat.koCollapse = 0`
     * `NR.anatomy._koSlowMo = 0`
     * `NR.game.dying = 0`, `NR.game.hitStop = 0`
     * Relocates camera and player to level spawn coordinates
     guarantees that death immediately transitions into an active, 60 FPS playable state without freeze or lockup.

3. **Test Suite Harmonization**:
   - `test_block_parry_animations.mjs` asserts exclusively on guard/parry mechanics. Keeping it in `npm test` will cause CI failure once guard/parry are removed.
   - Replacing `test_block_parry_animations.mjs` in `package.json` with a dedicated `test_combat_overhaul.mjs` suite that verifies:
     a) Absence of block/parry keybindings and postures.
     b) Direct hit reception without chip damage or parry windows.
     c) Clean death sequence and non-freezing respawn flow.
     guarantees that `npm test` passes 100% with zero failures.

---

## 3. Caveats

1. **Wing Chun Martial Arts Perk**:
   - In `assets/martial-arts.js:1918–1923`, Wing Chun has "Centerline Auto-Parry". To strictly fulfill "completely remove guard and parry mechanics", this perk must be converted into an evasive strike or counter hit (e.g., 20% evasion or uninterrupted strike) rather than a parry/block.
2. **Dojo Dummy Practice Mode**:
   - In `assets/dojo.js`, the dummy has modes `NONE -> BLOCK -> PARRY -> FIGHT_BACK`. When guard and parry are removed, the dummy modes should be simplified to `STAND` (stationary target) and `FIGHT_BACK` (aggressive sparring), removing the `BLOCK` and `PARRY` dummy states.
3. **Multiplayer PvP Sync Contract**:
   - In `assets/pvp-arena.js` and `assets/fighters.js`, `sync_state` transmitted `block`, `parry`, and `posture`. To ensure backwards compatibility with any active WebSocket relay, these fields can either be omitted or transmitted as `0` / `false`.

---

## 4. Conclusion & Actionable Fix Strategy

### Step 1: Remove Guard & Parry Across Files
| File | Action Required |
|---|---|
| `index.html` | 1. Remove line 16 (`<script ... src="./assets/guard.js"></script>`).<br>2. Remove `&nbsp;&middot;&nbsp; I&nbsp;block/parry` from line 38 hint line. |
| `assets/guard.js` | Convert into a lightweight shim or remove and shim via `anatomy.js`: `NR.guard = { applyHit: (target, dmg, opts) => 'hit', updateCombatant: () => {}, poses: {} }`. |
| `assets/operative.js` | Remove lines 1593–1646 (branch rendering block/parry procedural poses). |
| `assets/anatomy.js` | 1. Remove guard/parry pose checks in `enhancePose()` (lines 690–696).<br>2. Remove parry and guard branches in `PlayerClass.prototype.draw` (lines 1060–1076, 1093–1110).<br>3. Decouple boxer slip from block key in `PlayerClass.prototype.update` (line 996).<br>4. Update `applyHit()` (lines 828–837) to directly process damage without calling guard block/parry. |
| `assets/fighters.js` | 1. Remove `aiState = 'guard'` and `guardChance` from enemy AI (lines 251–252, 331–348).<br>2. Remove guard/parry draw checks in `EnemyClass.prototype.draw` (lines 600–650). |
| `assets/martial-arts.js`| Replace Wing Chun Auto-Parry (lines 1918–1923) with Evasive Flow or Counter Stride. |
| `assets/pixel-vfx.js` | Remove `hookGuard()` (lines 2297–2345) and simplify `impactFreeze()` (lines 732–745). |
| `assets/dojo.js` | Remove `BLOCK` and `PARRY` dummy modes, leaving `STAND` and `FIGHT_BACK`. |

### Step 2: Implement Clean Non-Freezing Death Respawn
1. **In `assets/operative.js` (or `assets/index-BoreHQCk.js`)**, implement `PlayerClass.prototype.respawn`:
   ```javascript
   PlayerClass.prototype.respawn = function (spawnX, spawnY) {
     this.dead = false;
     this.state = 'idle';
     this.anim = 'idle';
     this.frame = 0;
     this.ft = 0;
     this.hp = this.stats.maxHp;
     this.shield = this.stats.maxShield;
     this.energy = this.maxEnergy;
     this.vx = 0;
     this.vy = 0;
     this.dieT = 0;
     this.iframe = 60;
     this.hurtT = 0;
     this.dodgeT = 0;
     this.atk = null;
     this.mbuf = 0;
     this.mcd = 0;
     this.combo = 0;
     this.x = (spawnX !== undefined) ? spawnX : (NR.world ? NR.world.spawnX : 100);
     this.y = (spawnY !== undefined) ? spawnY : (NR.world ? NR.world.spawnY : 100);
     if (this.anat) {
       this.anat.koActive = false;
       this.anat.koCollapse = 0;
       this.anat.headSnap = 0;
       this.anat.bodyCrunch = 0;
       this.anat.templeWhiplash = 0;
       this.anat.slipT = 0;
       this.anat.isSlipping = false;
     }
   };
   ```

2. **In `assets/index-BoreHQCk.js`**, implement `u.respawn` (or hook `NR.game.respawn`):
   ```javascript
   u.respawn = function () {
     u.dying = 0;
     u.hitStop = 0;
     u.exitFlag = 0;
     if (NR.anatomy) {
       NR.anatomy._koSlowMo = 0;
       NR.anatomy.koSlowMo = 0;
     }
     if (e.weapons && e.weapons.clear) e.weapons.clear();
     if (e.fx && e.fx.clear) e.fx.clear();
     const spawnX = (u.world && u.world.spawnX) || 100;
     const spawnY = (u.world && u.world.spawnY) || 100;
     if (u.player) {
       u.player.respawn(spawnX, spawnY);
     }
     if (e.cam && e.cam.reset) {
       e.cam.reset(spawnX - 240, spawnY - 135, (u.world && u.world.pw) || 960, (u.world && u.world.ph) || 540);
       e.cam.focus(spawnX + 40, spawnY);
     }
     u.go('play');
   };
   ```

3. **In `PlayerClass.prototype.die`**, hook to initiate clean respawn after visual explosion:
   ```javascript
   // Upon player death:
   e.cam.kick(10);
   e.post.hit(0.55, n.rdD);
   // Trigger clean respawn sequence (e.g. after 60 frames or on user interaction) without freezing the engine loop
   ```

### Step 3: Test Suite Modernization
1. Create `test_combat_overhaul.mjs` verifying:
   - Absence of guard/parry keybindings (`KeyI` unhandled).
   - Direct damage applied without blocking chip or parry reflection.
   - Clean player death sequence and non-freezing respawn flow (120+ frames executed without lockup).
2. In `package.json:8`, replace `node test_block_parry_animations.mjs` with `node test_combat_overhaul.mjs`.
3. Update `test_guard_fighters.mjs`, `test_martial_arts.mjs`, `test_pixel_vfx.mjs`, and `test_spritefusion_vfx.mjs` to remove expectations of `'blocked'` and `'parried'`.

---

## 5. Verification Method

1. **Automated Test Verification**:
   Execute:
   ```bash
   npm test
   ```
   Must pass 100% across all suites with 0 failures.

2. **Negative Invariant Verification (Guard/Parry Clean Removal)**:
   Run:
   ```bash
   node -e "
   const fs = require('fs');
   const indexHtml = fs.readFileSync('index.html', 'utf8');
   assert(!indexHtml.includes('block/parry'), 'index.html contains no block/parry hints');
   assert(!indexHtml.includes('assets/guard.js'), 'index.html does not load assets/guard.js');
   "
   ```

3. **Death Respawn Non-Freezing Verification**:
   Simulate 150 consecutive engine ticks through lethal damage into respawn:
   ```bash
   node -e "
   import('./test_combat_overhaul.mjs').then(() => console.log('✓ Combat Overhaul & Respawn verified!'));
   "
   ```
   Verify:
   - Player HP is restored to 100.
   - `player.dead` is `false`.
   - `u.dying` is `0`.
   - `NR.anatomy.koSlowMo` is `0`.
   - `NR.game.hitStop` is `0`.
   - Game loop continues updating at 60 FPS without error or stall.
