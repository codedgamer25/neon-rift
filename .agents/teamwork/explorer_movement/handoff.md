# Movement Physics & Universal Double-Jump Investigation Report

## 1. Observation

### 1.1 Core Engine Architecture & Player Physics (`assets/index-BoreHQCk.js`)
- **Player Constructor `m` (`assets/index-BoreHQCk.js:5950-6014`)**:
  ```javascript
  5950: function m(e, t) {
  5951:   ((this.x = e),
  5952:     (this.y = t),
  5953:     (this.w = 12),
  5954:     (this.h = 24),
  5955:     (this.vx = 0),
  5956:     (this.vy = 0),
  5957:     (this.face = 1),
  5958:     (this.onGround = !1),
  5959:     (this.coyote = 0),
  5960:     (this.buf = 0),
  5961:     (this.state = `idle`),
  ...
  6014: }
  ```
  Exposed to global namespace at line 6852: `e.Player = m;`.

- **Physics & Jump Constants (`assets/index-BoreHQCk.js:5705-5715`)**:
  ```javascript
  5705: var t = e.util,
  5706:   n = e.pal,
  5707:   r = 0.56,  // Gravity
  5708:   i = -8.7,  // Initial jump velocity
  5709:   a = 2.7,   // Base movement speed
  5710:   o = 0.55,  // Ground acceleration
  5711:   s = 0.34,  // Air acceleration
  5712:   c = 0.42,  // Ground friction / deceleration
  5713:   l = 9.4,   // Terminal fall velocity
  5714:   u = 6.3,   // Dodge speed
  5715:   d = 15,    // Dodge duration
  ```

- **Jump Input & Grounded State Check (`assets/index-BoreHQCk.js:6086-6107`)**:
  ```javascript
  6086: e.input.hit(`jump`) && (this.buf = 8),
  6087: this.buf > 0 && this.buf--,
  6088: this.coyote > 0 && this.coyote--,
  6089: this.buf > 0 &&
  6090:   (this.onGround || this.coyote > 0) &&
  6091:   this.dodgeT <= 0 &&
  6092:   ((this.vy = i),
  6093:   (this.buf = 0),
  6094:   (this.coyote = 0),
  6095:   (this.onGround = !1),
  6096:   e.audio.play(`jump`),
  6097:   e.fx.dir(
  6098:     this.x + this.w / 2,
  6099:     this.y + this.h,
  6100:     Math.PI / 2,
  6101:     1.3,
  6102:     6,
  6103:     n.cyD,
  6104:     1.6,
  6105:     12,
  6106:   )),
  6107: !e.input.down(`jump`) && this.vy < -3.2 && (this.vy = -3.2),
  ```

- **Airborne Gravity & Hold-to-Jump Floater (`assets/index-BoreHQCk.js:6169-6172`)**:
  ```javascript
  6169: : (this.vy = Math.min(
  6170:     l,
  6171:     this.vy + r * (this.vy < 0 && e.input.down(`jump`) ? 0.86 : 1),
  6172:   )),
  ```

- **Vertical Sweeping, Ledge Fall-Off, & Landing (`assets/index-BoreHQCk.js:6274-6325`)**:
  ```javascript
  6274: (m.prototype.moveY = function () {
  ...
  6281:   if (((this.onGround = !1), !t)) {
  6282:     this.y += this.vy;
  6283:     return;
  6284:   }
  6285:   for (i = 0; i < n; i++) {
  6286:     if (t.hitsSolid(this.x, this.y + r, this.w, this.h)) {
  6287:       (r > 0
  6288:         ? ((this.y = Math.floor((this.y + this.h + r) / 16) * 16 - this.h),
  6289:           this.land(a))
  6290:         : (this.y = Math.floor((this.y + r) / 16) * 16 + 16),
  6291:         (this.vy = 0));
  6292:       break;
  6293:     }
  6294:     if (r > 0 && this.dropT <= 0 && (o = t.platTop(this.x, this.y + this.h, this.w, r)) != null) {
  6295:       ((this.y = o - this.h), (this.vy = 0), this.land(a));
  6296:       break;
  6297:     }
  6298:     this.y += r;
  6299:   }
  6305:   (a && !this.onGround && this.vy >= 0 && (this.coyote = 7),
  6306:     this.y > (t.ph || 1e9) + 60 && !this.dead && this.hurt(999, 0, !0));
  6307: }),
  6308: (m.prototype.land = function (t) {
  6309:   ((this.onGround = !0),
  6310:     (this.coyote = 0),
  ...
  ```

- **Player Reset (`assets/index-BoreHQCk.js:6826-6851`)**:
  ```javascript
  6826: (m.prototype.reset = function (e, t) {
  6827:   ((this.x = e),
  6828:     (this.y = t),
  6829:     (this.vx = this.vy = 0),
  6830:     (this.face = 1),
  6831:     (this.hp = this.stats.maxHp),
  ...
  ```

- **Animation Evaluation (`assets/index-BoreHQCk.js:6730-6748`)**:
  ```javascript
  6730: : this.onGround
  6731:   ? this.shootT > 0
  6732:     ? `shoot`
  6733:     : Math.abs(this.vx) > 0.45
  6734:       ? `run`
  6735:       : `idle`
  6736:   : `jump`),
  ...
  6747: : n === `jump`
  6748:   ? (this.frame = this.vy < -2 ? 0 : this.vy < 2 ? 1 : 2)
  ```

### 1.2 Cross-Mode Player Lifecycle

1. **Exploration / Platforming Levels**:
   - Player instance created in main game loop as `NR.game.player = new NR.Player(x, y)`.
   - Update loop invokes `NR.game.player.update()` directly every tick.
2. **Dojo Training Mode (`assets/dojo.js:457-465, 616-620`)**:
   - Practice arena setup instantiates:
     ```javascript
     459: if (NR.Player) {
     460:   player = new NR.Player(playerX, playerY);
     461:   player.face = 1;
     462:   player.isDojo = true;
     463:   if (NR.game) NR.game.player = player;
     464: }
     ```
   - Update loop in `dojoScreen.updatePractice`:
     ```javascript
     617: if (p) {
     618:   p.update();
     ```
   - Therefore, Dojo mode directly executes `NR.Player.prototype.update()`.
3. **PvP Arena Duel Mode (`assets/pvp-arena.js:548-553, 1031-1036`)**:
   - Match initiation instantiates:
     ```javascript
     548: this.localPlayer = new NR.Player(localSpawn.x, localSpawn.y);
     549: this.localPlayer.isPvP = true;
     550: this.localPlayer.isDuel = true;
     551: this.localPlayer.face = this.playerNum === 1 ? 1 : -1;
     552: if (NR.game) NR.game.player = this.localPlayer;
     ```
   - Match active combat loop in `PvPArenaDuel.update`:
     ```javascript
     1031: const lp = this.localPlayer;
     ...
     1035: lp.update();
     ```
   - Round reset in `startRound` (`assets/pvp-arena.js:933-936`):
     ```javascript
     933: if (this.localPlayer) {
     934:   this.localPlayer.reset(localSpawn.x, localSpawn.y);
     935:   this.localPlayer.face = this.playerNum === 1 ? 1 : -1;
     936: }
     ```
   - State synchronization (`assets/pvp-arena.js:1089-1100`):
     Transmits `{ x, y, vx, vy, face, hp, shield, energy, state, anim, frame, dodgeT, block }` at 60Hz. Opponent interpolates coordinates using `vy` and `y`.
4. **WebSocket Server (`server.js`)**:
   - `server.js` functions solely as a message and state relay (`relayToOpponent` at line 109).
   - Zero physics, position, or collision calculations happen on the server.

### 1.3 Combat & Subclass Hook Systems

- **Operative Customizer Hook (`assets/operative.js:1068-1081`)**:
  Subclasses `NR.Player` via `CustomPlayer`, inheriting `OriginalPlayer.prototype`. Any prototype methods or properties added to `m.prototype` in `assets/index-BoreHQCk.js` are fully preserved.
- **Martial Arts & Mastery Jump-Cancels (`assets/martial-arts.js:1741-1751`, `assets/mastery.js:1025-1035`)**:
  ```javascript
  // Instant Jump-Cancel (W / jump key) right after hit frame
  else if (canCancel && inp && typeof inp.hit === 'function' && (inp.hit('jump') || inp.hit('up'))) {
    this.state = 'jump';
    this.vy = -5.4;
    this.onGround = false;
    this.coyote = 0;
    this.at = 0;
    this.atk = null;
    this.hitDone = false;
    playSound('jump');
  }
  ```
- **Guard & Anatomy Hooks (`assets/guard.js:558-610`, `assets/anatomy.js:660-698`)**:
  Wrap `PlayerClass.prototype.update` to handle block inputs, slip/duck hurtbox reduction, and KO collapse poses. Neither modifies vertical velocity or airborne jump logic.

---

## 2. Logic Chain

1. **Unified Player Hierarchy**:
   From Observations 1.1, 1.2, and 1.3, every player in the game—across Exploration levels, Dojo mode, and PvP Arena—is an instance of `NR.Player` whose prototype methods derive from `m.prototype` in `assets/index-BoreHQCk.js`. Therefore, adding double-jump capabilities to `m.prototype` guarantees immediate, uniform availability in all game modes without duplicate implementations.

2. **Existing Single Jump Bottleneck**:
   From Observation 1.1 line 6090:
   `this.buf > 0 && (this.onGround || this.coyote > 0) && this.dodgeT <= 0`
   When airborne after a jump or ledge fall, `this.onGround` is `false` and `this.coyote` drops to `0`. If a player presses jump again, `this.buf` is set to 8, but condition 6090 evaluates to `false`. The buffer expires after 8 frames with zero velocity change.

3. **State Transition Design**:
   To satisfy Requirement R2 and Acceptance Criteria:
   - Introduce `this.jumps = 0;` and `this.maxJumps = 2;` in constructor `m` (`assets/index-BoreHQCk.js:5958`).
   - On ground jump (when `this.onGround || this.coyote > 0`), set `this.jumps = 1`.
   - On mid-air jump (when `!this.onGround && this.coyote <= 0 && this.jumps < (this.maxJumps || 2)`):
     - Reset vertical velocity upward: `this.vy = i` (`-8.7`). This provides a crisp mid-air leap that cancels falling downward momentum.
     - Increment jump counter: `this.jumps = 2`.
     - Consume buffer: `this.buf = 0`.
     - Play jump sound: `e.audio.play('jump')`.
     - Emit air jump visual feedback: `e.fx.dir(this.x + this.w / 2, this.y + this.h, Math.PI / 2, 1.6, 8, n.cy, 2, 14)` (bright cyan thruster burst).
   - On subsequent airborne presses: `this.jumps` is 2, satisfying `(this.jumps < 2) === false`. The 3rd jump is strictly ignored until landing.
   - On landing (`m.prototype.land` at line 6309): set `this.jumps = 0;`.
   - On player reset (`m.prototype.reset` at line 6826): set `this.jumps = 0;`.

4. **Ledge Fall-Off Recovery Handling**:
   From Observation 1.1 line 6305: when walking off a ledge without jumping, `this.coyote = 7`.
   - If player hits jump during the 7 coyote frames: triggers first jump (`this.jumps = 1`), leaving double-jump available.
   - If player lets coyote expire and hits jump while falling: `this.jumps` was 0. Evaluating `this.jumps < 2` triggers the air jump and sets `this.jumps = 2`. This gives the player a single recovery jump before hitting the floor, preventing accidental infinite jumps.

5. **Combat Jump-Cancel Consistency**:
   From Observation 1.3, `assets/martial-arts.js:1742` and `assets/mastery.js:1026` allow jump-canceling attacks right after hit frames.
   - Synchronizing `this.jumps = this.onGround ? 1 : 2` inside the jump-cancel handler guarantees that air-canceling an attack consumes the mid-air jump slot and prevents infinite air-attack flight loops.

6. **Preservation of Other Mechanics**:
   - **Variable Jump Height**: Line 6107 (`!e.input.down('jump') && this.vy < -3.2 && (this.vy = -3.2)`) and line 6171 (`vy < 0 && down('jump') ? 0.86 : 1`) apply universally to any jump upwards, so releasing jump during double jump yields a short hop, while holding jump produces a full apex float.
   - **Air Dodge**: Line 6125 sets `this.dodgeT = d` and `this.vy = Math.min(this.vy, -1.4)`. Checking `this.dodgeT <= 0` for both ground and double jump preserves i-frames and prevents dodge interruption.
   - **Platform Drop-Through**: Line 6111 sets `this.dropT = 15; this.onGround = false`. Double jumping while falling through a one-way platform functions cleanly as the air jump slot.

---

## 3. Caveats

1. **No Existing Wall-Jump in Codebase**:
   An exhaustive search of the codebase showed no wall-jump mechanics currently exist (`"wall jump"` returned 0 matches across the repository). The double-jump mechanic operates entirely independently of wall collisions.
2. **PvP Bot AI vs Remote Human Player**:
   In PvP Arena, `RemoteOpponent` has a simple simulated AI (`updateBotAI`) when no second client is connected. The double-jump mechanic applies directly to `this.localPlayer` in PvP and to human-vs-human networked matches.
3. **Double-Jump FX Palette Reference**:
   `n.cy` and `n.cyD` palette tokens exist in `assets/index-BoreHQCk.js:5706`. Using `n.cy` for the double-jump particle burst matches the cyberpunk cyan neon theme.

---

## 4. Conclusion & Implementation Strategy

### 4.1 Recommended Code Changes

#### A. Core Engine (`assets/index-BoreHQCk.js`)

1. **In `function m(e, t)` constructor (line 5958)**:
   ```javascript
   // Before:
   (this.face = 1),
   (this.onGround = !1),
   (this.coyote = 0),
   (this.buf = 0),

   // After:
   (this.face = 1),
   (this.onGround = !1),
   (this.jumps = 0),
   (this.maxJumps = 2),
   (this.coyote = 0),
   (this.buf = 0),
   ```

2. **In `m.prototype.update` jump execution block (lines 6089-6106)**:
   ```javascript
   // Before:
   e.input.hit(`jump`) && (this.buf = 8),
   this.buf > 0 && this.buf--,
   this.coyote > 0 && this.coyote--,
   this.buf > 0 &&
     (this.onGround || this.coyote > 0) &&
     this.dodgeT <= 0 &&
     ((this.vy = i),
     (this.buf = 0),
     (this.coyote = 0),
     (this.onGround = !1),
     e.audio.play(`jump`),
     e.fx.dir(
       this.x + this.w / 2,
       this.y + this.h,
       Math.PI / 2,
       1.3,
       6,
       n.cyD,
       1.6,
       12,
     )),

   // After:
   e.input.hit(`jump`) && (this.buf = 8),
   this.buf > 0 && this.buf--,
   this.coyote > 0 && this.coyote--,
   this.buf > 0 &&
     this.dodgeT <= 0 &&
     (this.onGround || this.coyote > 0
       ? ((this.vy = i),
         (this.buf = 0),
         (this.coyote = 0),
         (this.onGround = !1),
         (this.jumps = 1),
         e.audio.play(`jump`),
         e.fx.dir(
           this.x + this.w / 2,
           this.y + this.h,
           Math.PI / 2,
           1.3,
           6,
           n.cyD,
           1.6,
           12,
         ))
       : (this.jumps || 0) < (this.maxJumps || 2) &&
         ((this.vy = i),
         (this.buf = 0),
         (this.coyote = 0),
         (this.onGround = !1),
         (this.jumps = 2),
         e.audio.play(`jump`),
         e.fx.dir(
           this.x + this.w / 2,
           this.y + this.h,
           Math.PI / 2,
           1.6,
           8,
           n.cy,
           2,
           14,
         ))),
   ```

3. **In `m.prototype.land` (line 6309)**:
   ```javascript
   // Before:
   (m.prototype.land = function (t) {
     ((this.onGround = !0),
       (this.coyote = 0),

   // After:
   (m.prototype.land = function (t) {
     ((this.onGround = !0),
       (this.jumps = 0),
       (this.coyote = 0),
   ```

4. **In `m.prototype.reset` (line 6826)**:
   ```javascript
   // Before:
   (m.prototype.reset = function (e, t) {
     ((this.x = e),
       (this.y = t),
       (this.vx = this.vy = 0),

   // After:
   (m.prototype.reset = function (e, t) {
     ((this.x = e),
       (this.y = t),
       (this.jumps = 0),
       (this.onGround = !1),
       (this.coyote = 0),
       (this.buf = 0),
       (this.vx = this.vy = 0),
   ```

#### B. Combat Jump-Cancel Synchronization (`assets/martial-arts.js` & `assets/mastery.js`)
In `assets/martial-arts.js:1742` and `assets/mastery.js:1026`:
```javascript
// Synchronize jump counter during combat jump cancel
else if (canCancel && inp && typeof inp.hit === 'function' && (inp.hit('jump') || inp.hit('up'))) {
  if (this.onGround || (this.jumps || 0) < 2) {
    this.state = 'jump';
    this.vy = -5.4;
    this.jumps = this.onGround ? 1 : 2;
    this.onGround = false;
    this.coyote = 0;
    this.at = 0;
    this.atk = null;
    this.hitDone = false;
    playSound('jump');
  }
}
```

#### C. Dedicated Double-Jump Test Suite (`test_double_jump.mjs`)
Create a new automated test suite `test_double_jump.mjs` verifying:
1. `NR.Player` constructor defaults: `jumps === 0`, `maxJumps === 2`.
2. First Jump from Ground: `onGround: true -> jump 1: onGround: false, jumps: 1, vy === -8.7`.
3. Second Mid-Air Jump: In air (`vy = 3.0`), pressing jump triggers `jumps === 2, vy === -8.7`.
4. Third Jump Blocked (Exhaustion): In air (`jumps === 2`), pressing jump does not trigger an upward velocity reset.
5. Landing Reset: Calling `land()` resets `jumps === 0`, allowing fresh jumps.
6. Ledge Fall-Off Recovery: Falling off ledge without jumping allows single air-jump recovery.
7. Dojo Mode Verification: `NR.screens.map.dojo.startPractice('muay_thai')` player double jumps properly.
8. PvP Arena Verification: `NR.pvpArena.startMatch(...)` local player double jumps properly.
9. Append `node test_double_jump.mjs` to `package.json` `"test"` script.

---

## 5. Verification Method

### 5.1 Test Execution Commands
Run the complete regression and verification suite via:
```bash
npm test
```
Or run the dedicated suite directly:
```bash
node test_double_jump.mjs
```

### 5.2 Independent Verification Criteria
1. **Grounded State**: `player.onGround === true` $\implies$ `player.jumps === 0`.
2. **First Jump**: `NR.input.hit('jump')` $\implies$ `player.jumps === 1`, `player.vy < -8.0`, `player.onGround === false`.
3. **Double Jump**: Airborne $\implies$ `NR.input.hit('jump')` $\implies$ `player.jumps === 2`, `player.vy < -8.0`.
4. **Third Jump**: Airborne with `player.jumps === 2` $\implies$ `NR.input.hit('jump')` $\implies$ `player.jumps === 2`, `player.vy` does NOT reset to upward launch.
5. **Landing**: `player.land()` $\implies$ `player.onGround === true`, `player.jumps === 0`.
6. **Cross-Mode**: Passes identically for `NR.game.player`, `dojoScreen.player`, and `NR.pvpArena.localPlayer`.
7. **Zero Regressions**: All 8 existing test suites (`test_server.js`, `test_operative.mjs`, `test_bosses_and_pvp.mjs`, `test_martial_arts.mjs`, `test_mastery.mjs`, `test_dojo_pvp_modes.mjs`, `test_guard_fighters.mjs`, `test_anatomy.mjs`) exit with code 0.
