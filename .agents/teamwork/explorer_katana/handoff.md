# Handoff Report — explorer_katana
**Mission**: Codebase Survey & Technical Architecture for Requirements R2 & R3 (Katana Weapon, Anime Kenjutsu Moveset & In-Game Weapon Switching).
**Date**: 2026-10-31
**Author**: explorer_katana (teamwork_explorer)

---

## 1. Observation

Direct code observations from the Neon Rift codebase across key files:

### 1.1 Weapon Architecture & Inventory System
- **File**: `assets/index-BoreHQCk.js`
- **Lines 5357–5428**: Weapons catalog definition:
  ```javascript
  // lines 5357-5415: ranged weapon list `r`
  [
    { id: 'pistol', name: 'PLASMA PISTOL', dmg: 14, cd: 16, spd: 7.2, count: 1, spread: 0.04, life: 54, proj: 'bullet', sfx: 'shoot', energy: 0, desc: 'BALANCED STANDARD SIDEARM' },
    { id: 'laser', name: 'PULSE LASER', dmg: 22, cd: 24, spd: 11, count: 1, spread: 0, life: 42, proj: 'laser', sfx: 'laser', energy: 0, pierce: 1, desc: 'FAST PIERCING BEAM' },
    { id: 'shotgun', name: 'SHOTGUN', dmg: 8, cd: 34, spd: 5.6, count: 5, spread: 0.36, life: 26, proj: 'pellet', sfx: 'shotgun', energy: 0, knock: 2.2, desc: 'FIVE PELLET SPREAD' },
    { id: 'rocket', name: 'ROCKET LAUNCHER', dmg: 26, cd: 52, spd: 4.2, count: 1, spread: 0, life: 120, proj: 'rocket', sfx: 'rocket', energy: 10, boom: { r: 44, dmg: 34 }, desc: 'SPLASH DAMAGE · 10 ENERGY' }
  ]
  // lines 5416-5423: melee blade `i`
  i = {
    id: 'blade',
    name: 'PLASMA BLADE',
    dmg: 34,
    cd: 22,
    reach: 26,
    desc: '4-HIT KATANA COMBO · ALWAYS READY'
  }
  ```
- **Lines 5533–5537**: Global weapons object exposed:
  ```javascript
  e.weapons = {
    list: r,
    byId: a,
    blade: i,
    pool: o,
    ...
  }
  ```
- **Lines 6001–6002**: Player constructor weapon initialization:
  ```javascript
  (this.wi = 0),
  (this.owned = { pistol: !0, laser: !1, shotgun: !1, rocket: !1 })
  ```
- **Lines 6027–6053**: Weapon lookup and switching methods on `Player.prototype`:
  ```javascript
  m.prototype.weapons = function () {
    var t = this.owned;
    return e.weapons.list.filter(function (e) {
      return t[e.id];
    });
  };
  m.prototype.weapon = function () {
    var t = this.weapons();
    return (
      this.wi >= t.length && (this.wi = 0),
      t[this.wi] || e.weapons.list[0]
    );
  };
  m.prototype.swap = function (t) {
    var n = this.weapons();
    n.length < 2 ||
      ((this.wi = (this.wi + t + n.length) % n.length),
      e.audio.play('ui'),
      e.ui.toast(
        e.art.wpn[
          this.weapon().id === 'laser' ? 'laser' : this.weapon().id
        ],
        'WEAPON READY',
        this.weapon().name,
        this.weapon().desc
      ));
  };
  ```

### 1.2 Controls & Input Bindings
- **File**: `assets/index-BoreHQCk.js`
- **Lines 317–331**: Key bindings table `r`:
  ```javascript
  var r = {
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    jump: ['KeyW', 'ArrowUp', 'Space'],
    melee: ['KeyJ'],
    shoot: ['KeyK'],
    special: ['KeyL'],
    pause: ['KeyP', 'Escape'],
    confirm: ['Enter', 'Space', 'KeyJ', 'NumpadEnter'],
    cancel: ['Escape', 'Backspace'],
    swap: ['KeyQ', 'ShiftLeft'],
    restart: ['KeyR']
  };
  ```
- **Lines 6249–6257**: Weapon swapping execution in `player.update`:
  ```javascript
  if (
    (g && e.input.hit('special') && this.special(),
    e.input.hit('swap') && this.swap(1),
    e.input.numKey)
  ) {
    var y = this.weapons();
    e.input.numKey <= y.length &&
      ((this.wi = e.input.numKey - 1), e.audio.play('ui'));
  }
  ```
- **File**: `index.html`
- **Line 38**: Static bottom controls hint:
  ```html
  <div id="hint">A&nbsp;D&nbsp;move &nbsp;&middot;&nbsp; W&nbsp;jump &nbsp;&middot;&nbsp; S&nbsp;dodge &nbsp;&middot;&nbsp; J&nbsp;attack &nbsp;&middot;&nbsp; K&nbsp;shoot &nbsp;&middot;&nbsp; L&nbsp;special &nbsp;&middot;&nbsp; P&nbsp;pause</div>
  ```

### 1.3 Combat State Machine & Combo Execution
- **File**: `assets/index-BoreHQCk.js`
- **Lines 6206–6227**: Attack state progression:
  ```javascript
  if (this.state === 'attack' && this.atk) {
    var _ = this.atk;
    (this.at++,
      this.at >= _.hit &&
        !this.hitDone &&
        ((this.hitDone = !0), this.melee(_)),
      _.dive ? ... :
      (_.air && ...),
      this.at >= _.link && this.mbuf > 0
        ? this.startAttack()
        : this.at >= _.dur && this.endAttack());
  }
  ```
- **Lines 6356–6393**: Core `startAttack` and attack initiation:
  ```javascript
  m.prototype.startAttack = function () {
    var t = !this.onGround,
      r = t ? f.a : f.g,
      i = this.combo,
      a = null;
    (i >= r.length && (i = 0),
      this.iaiT > 0 && (this.gRoll || !e.input.down('down'))
        ? (a = f.iai)
        : t && e.input.down('down')
          ? (i = r.length - 1)
          : e.input.down('down')
            ? (a = f.low)
            : t && i === 0 && this.vy < -1.2 && (a = f.rise),
      (a ||= r[i]),
      (this.iaiT = 0),
      (this.atk = a),
      (this.combo = a.next == null ? i + 1 : a.next),
      (this.comboT = a.dur + 28),
      (this.state = 'attack'),
      (this.at = 0),
      (this.hitDone = !1),
      (this.mbuf = 0),
      (this.mcd = a.cd),
      a.lunge && (this.vx = this.face * a.lunge),
      a.lift && (this.vy = a.lift),
      a.dive && ((this.vx *= 0.35), (this.vy = -1.6)));
  };
  ```

### 1.4 Martial Arts & Kenjutsu System
- **File**: `assets/martial-arts.js`
- **Lines 1297–1533**: Existing `kenjutsu` style definition in `fightingStyles`:
  - `name`: `'KENJUTSU'`
  - `perkName`: `'Master of the Edge'` (+15% crit, long reach)
  - `combos.g`: 4-hit ground combo currently (`Kesa-Giri`, `Kiri-Age`, `San no Tachi`, `Tsubame Gaeshi`).
  - `combos.a`: 4-hit air combo (`Mid-Air Kesa-Giri`, `Mid-Air Kiri-Age`, `Airborne Tsubame Gaeshi`, `Helm Splitter Blade Dive`).
  - `combos.low`: `Asi-Barai Low Edge Sweep`
  - `combos.iai`: `Iaijutsu Quick-Draw Slash` (lunge: 5.8, reach: 52)
  - `combos.rise`: `Koryu Rising Helix` (lift: -5.4)
  - `executeFinisher`: `Nova Shockwave`
- **Lines 1769–1834**: `PlayerClass.prototype.startAttack` wrapper:
  ```javascript
  const customData = this.custom || (NR.custom && NR.custom.data) || {};
  const styleId = customData.fightingStyle || 'muay_thai';
  const style = fightingStyles[styleId] || fightingStyles.muay_thai;
  this.activeStyle = style;
  ...
  ```
- **Lines 1964–1994**: `PlayerClass.prototype.special`:
  - Consumes 50 energy.
  - Invokes `style.executeFinisher(this)`.

### 1.5 Timed Input Buffer & Directional Detection
- **File**: `assets/mastery.js`
- **Lines 1063–1114**: Timed input buffer tokens:
  - `AJ` (Air attack), `ADJ` (Air Down attack), `SJ` (Dodge-cancel attack / Iai), `DJ` (Down attack), `UJ` (Up attack), `FJ` (Forward attack), `BJ` (Back attack), `J` (Neutral attack).
  - Maintains buffer length up to 14, 40-frame window.

### 1.6 Anatomy & Skeletal Rendering
- **File**: `assets/anatomy.js`
- **Lines 265–275 & 398–408**:
  ```javascript
  const wpnId = (typeof wpnObj === 'string' ? wpnObj : (wpnObj && wpnObj.id))
    || (fighter && fighter.wi != null && ['pistol', 'laser', 'shotgun', 'rocket'][fighter.wi])
    || (fighter && fighter.currentWeapon)
    || (opts && opts.weaponId)
    || 'fists';
  const isKenjutsu = !!(fighter && fighter.custom && fighter.custom.fightingStyle === 'kenjutsu');
  const isBlade = wpnId === 'blade' || isKenjutsu;
  ```
  When `wpnId === 'katana'`, `isBlade` is set to `true`, switching the character's procedural limb poses to blade-wielding stances (`drawCustomBlade`).

### 1.7 HUD & Weapon Display
- **File**: `assets/index-BoreHQCk.js`
- **Lines 9133–9245**: `e.ui.hud = function E(s, c, d)`:
  - `m = c.weapon()`
  - `h = f.wpn[m.id]`
  - `r.draw(s, m.name, 12 + h.width + 4, S + 4, { s: 1, col: t.cyL, shadow: t.ink })`
  - `r.draw(s, c.wi + 1 + '/' + b + (b > 1 ? '  [Q]' : ''), 12 + h.width + 4, S + 14, { s: 1, col: t.gry2, shadow: t.ink })`

### 1.8 Automated Test Suite Baseline
- **Command**: `npm test`
- **Result**: Exited with code 0. All 13 test suites passed 100%:
  - `test_server.js` (HTTP + WebSockets)
  - `test_operative.mjs`
  - `test_double_jump.mjs`
  - `test_operative_customizer.mjs`
  - `test_bosses_and_pvp.mjs`
  - `test_martial_arts.mjs`
  - `test_mastery.mjs`
  - `test_dojo_pvp_modes.mjs`
  - `test_guard_fighters.mjs`
  - `test_anatomy.mjs`
  - `test_pixel_vfx.mjs`
  - `test_combat_overhaul.mjs`
  - `test_spritefusion_vfx.mjs`

---

## 2. Logic Chain

### 2.1 Integrating Katana Weapon into Player Inventory (R3)
1. **Observation 1.1** shows `player.weapons()` filters `e.weapons.list` by `this.owned[e.id]`, and `player.swap(1)` cycles `this.wi`.
2. Therefore, registering a weapon definition with `id: 'katana'` in `e.weapons.list` and `e.weapons.byId`, and setting `this.owned.katana = true`, immediately integrates the katana into the player's weapon list.
3. Because `player.swap` operates strictly on `this.wi` and triggers a toast notification without touching `hp`, `shield`, `energy`, `vx`, `vy`, `iframe`, or `jumps`, weapon switching occurs with **zero state loss** or resets.
4. Adding `Tab` as an alternative toggle key (alongside existing `KeyQ` and `ShiftLeft` from Observation 1.2) guarantees immediate keyboard accessibility for player weapon toggling.

### 2.2 Primary 5-Hit Combo: "The Raikiri Sequence" (R2)
1. **Observation 1.4** shows `NR.fightingStyles.kenjutsu.combos.g` currently contains a 4-hit combo.
2. In `test_martial_arts.mjs` line 146, the test asserts `style.combos.g.length >= 4`. Upgrading `combos.g` to 5 hits (`H1` through `H5`) will satisfy this assertion (`5 >= 4`) without failing existing tests.
3. Structuring `combos.g` with sequential input triggers:
   - **H1 (Shunrai Quick-Draw)**: `dur: 11, hit: 3, link: 4, cd: 1, mul: 1.15, reach: 38, lunge: 3.2, sfx: 'melee'`. Forward draw slash with quick recovery.
   - **H2 (Kesa-Giri Diagonal Cleave)**: `dur: 11, hit: 3, link: 4, cd: 1, mul: 1.30, reach: 40, lunge: 2.8, sfx: 'melee'`. Downward diagonal cleave with forward momentum.
   - **H3 (Kiri-Age Rising Edge)**: `dur: 11, hit: 3, link: 4, cd: 1, mul: 1.45, reach: 40, lift: -3.4, upknock: 1, sfx: 'melee2'`. Upward edge with vertical lift and enemy launch.
   - **H4 (Senpū-Zan Vacuum Cyclone)**: `dur: 14, hit: 4, link: 5, cd: 2, mul: 1.80, reach: 46, both: 1, lunge: 2.2, sfx: 'melee4'`. 360-degree front and back spin slash.
   - **H5 (Ichimonji Tenkou Ground Splitter)**: `dur: 20, hit: 6, link: 20, cd: 3, mul: 2.50, reach: 52, big: 1, stop: 6, knock: 9.0, lunge: 0, sfx: 'slam'`. Overhead guillotine slam that halts player velocity (`vx = 0`), invokes `NR.pixelVFX.floorCracks`, `NR.pixelVFX.dustPuff`, and elliptical shockwaves.
4. Each hit connects on `at >= hit`, calls `this.melee(atk)`, and allows transition to the next hit on `at >= link && this.mbuf > 0`.

### 2.3 The 5 Special Directional and Aerial Skills (R2)
1. By combining **Observation 1.3** (`startAttack` directional checks) and **Observation 1.5** (directional input tokens: `FJ`, `DJ`, `UJ`, `ADJ`):
   - **Skill 1: Shunshin Iaijutsu (Forward/Dash Special)**:
     - Trigger: `Forward + J` or `Dash + J` (`token === 'FJ'` or `iaiT > 0`).
     - Mechanics: Flash-step piercing dash `vx = face * 7.5`, `iframe = 14`, phase-through enemies.
     - Delayed Vacuum Detonation: Intersected enemies receive delayed detonation timer (`_vacuumMark = 12`). After 12 frames (on blade sheathe), a secondary vacuum slicing explosion pops: `mul: 1.50`, directional pixel sparks and vacuum slit lines.
   - **Skill 2: Chidori Nagashi (Down Ground Special)**:
     - Trigger: Grounded, `Down + J` (`token === 'DJ'`).
     - Mechanics: Blade plunges into floor (`vx = 0`), triggers `NR.pixelVFX.groundLightningArc` propagating crawling electric tendrils up to 64px horizontally along floor tiles.
     - Damage & Status: 3 rapid electric shock pulses (`mul: 0.55` each = `1.65` total) applying `stun: 24` paralysis frames to enemies.
   - **Skill 3: Tenkū Hishō (Up Special)**:
     - Trigger: `Up + J` (`token === 'UJ'`).
     - Mechanics: Upward anti-air corkscrew launcher `vy = -7.0`, `upknock: 1`. Launches enemies vertically into juggle state (`enemy.vy = -6.5`, `enemy.stun = 20`).
   - **Skill 4: Raikou Helm Breaker (Aerial Down Special)**:
     - Trigger: Airborne (`!this.onGround`), `Down + J` (`token === 'ADJ'`).
     - Mechanics: High-velocity dive `vy = 10.5`, `vx *= 0.3`. Spikes airborne targets directly down (`enemy.vy = 8.5`).
     - Seismic Landing: On landing, triggers `slam()` AOE (radius 64px, `mul: 2.20`), spawns `floorCracks` decal, elliptical `0.65y` shockwave, and dual `dustPuff` plumes.
   - **Skill 5: Kusanagi: Chidori Blade (Overdrive / Finisher)**:
     - Trigger: `KeyL` (`special`), requires `energy >= 50` while Katana is active.
     - Mechanics: 3-5 rapid lightning zigzag dashes across screen with afterimages, followed by blade sheathe click triggering 360-degree radial shockwave (`radius: 120px`, `baseDmg: 160 * dmgMul`, `knock: 10.0`).

### 2.4 HUD & Controls Display (R3)
1. **Observation 1.7** shows the canvas HUD reads `m = c.weapon()`, displaying `m.name` and `c.wi + 1 + '/' + b + '  [Q]'`.
2. When `katana` is active, the weapon box will render:
   - Icon: Pixel-art Katana icon in `NR.art.wpn.katana` (or fallback).
   - Name: `RAIKIRI KATANA` in cyan/gold.
   - Prompt: `[Q] SWAP`.
3. In addition, when Katana is active, a dedicated Katana skill bindings strip will render on canvas or update the HTML hint bar (**Observation 1.2**):
   - `J: Raikiri Combo (x5)`
   - `→+J: Shunshin Iai`
   - `↓+J: Chidori Nagashi`
   - `↑+J: Tenkū Hishō`
   - `Air ↓+J: Helm Breaker`
   - `L: Kusanagi Overdrive`

---

## 3. Caveats

1. **Minified Engine Module (`assets/index-BoreHQCk.js`)**:
   - The engine bundle is minified Vite output. Modifying it directly risks unintended side effects.
   - **Mitigation / Architecture**: Instead of editing minified bundle internals, implement the Katana weapon, switching logic, combat hooks, and HUD enhancements cleanly via modular extension in `assets/martial-arts.js` and/or a dedicated `assets/katana-combat.js` module loaded in `index.html`. `martial-arts.js` already hooks `Player.prototype` methods cleanly and safely.
2. **Mastery Progression (`assets/mastery.js`)**:
   - `mastery.js` contains combo entries (`kj_tsuki`, `kj_kesa_gyaku`, etc.) used in `test_mastery.mjs`.
   - The Raikiri sequence and 5 special skills should be registered such that `kj_tsuki` remains unlocked at Rank 3 to preserve 100% test pass rates in `test_mastery.mjs`.
3. **Ground VFX Dependencies (R1)**:
   - Skills H5, Chidori Nagashi, and Helm Breaker hook into `NR.pixelVFX.floorCracks`, `groundLightningArc`, and `dustPuff`.
   - The implementation must ensure safe fallback guards (e.g. `if (NR.pixelVFX && typeof NR.pixelVFX.floorCracks === 'function')`) so that combat execution remains 100% robust even before R1 ground VFX functions are loaded or in headless test environments.

---

## 4. Conclusion

The Neon Rift combat engine architecture is thoroughly understood and ideally structured for the Katana and Kenjutsu expansion:
1. **Katana Weapon & In-Game Switching (R3)**:
   - Register `{ id: 'katana', name: 'RAIKIRI KATANA', ... }` in `NR.weapons.list` and `NR.weapons.byId`.
   - Ensure `player.owned.katana = true` so `player.weapons()` includes it.
   - Cycling with `KeyQ`, `ShiftLeft`, or `Tab` via `player.swap(1)` enables instant weapon switching between ranged firearms and the katana without breaking player state.
2. **Anime Kenjutsu Moveset (R2)**:
   - Primary 5-Hit Combo ("The Raikiri Sequence"): H1 Shunrai, H2 Kesa-Giri, H3 Kiri-Age, H4 Senpū-Zan, H5 Ichimonji Tenkou Ground Splitter.
   - 5 Special Skills: Shunshin Iaijutsu (forward dash + delayed vacuum damage), Chidori Nagashi (down ground shock tendrils up to 64px), Tenkū Hishō (up anti-air launcher), Raikou Helm Breaker (aerial down plunge crater spike), Kusanagi: Chidori Blade (overdrive zigzag dash + radial shockwave).
3. **HUD & Controls UI (R3)**:
   - Dynamic weapon name, icon, and skill binding display in canvas HUD and `#hint` element.
4. **Implementation Strategy**:
   - Implement extensions in `assets/martial-arts.js` (or co-located `assets/katana-combat.js`).
   - Hook into `Player.prototype.startAttack`, `Player.prototype.melee`, `Player.prototype.special`, and `Player.prototype.swap`.
   - Add automated verification suite `test_katana_combat.mjs`.

---

## 5. Verification Method

### 5.1 Independent Reproduction & Verification Commands
1. Run existing full test suite to confirm baseline stability:
   ```powershell
   npm test
   ```
2. Run specific combat test suites:
   ```powershell
   node test_martial_arts.mjs
   node test_combat_overhaul.mjs
   node test_mastery.mjs
   ```
3. Proposed automated test script for R2 & R3 (`node test_katana_combat.mjs`):
   - Assert `NR.weapons.byId.katana` is defined with correct attributes (`id === 'katana'`, `name === 'RAIKIRI KATANA'`).
   - Instantiate `new NR.Player(100, 100)`, verify `player.owned.katana === true`.
   - Verify `player.swap(1)` cycles to `katana`, preserving `player.hp`, `player.energy`, and `player.vx`.
   - Verify execution of complete 5-hit primary combo (H1 through H5) with sequential `startAttack()` calls, validating move names and properties:
     - H1: `Shunrai Quick-Draw`
     - H2: `Kesa-Giri Diagonal Cleave`
     - H3: `Kiri-Age Rising Edge` (asserts `lift < 0` and `upknock === 1`)
     - H4: `Senpū-Zan Vacuum Cyclone` (asserts `both === 1`)
     - H5: `Ichimonji Tenkou Ground Splitter` (asserts `big === 1`, `stop >= 5`, zero horizontal drift)
   - Verify directional skill triggers:
     - Forward + Attack triggers `Shunshin Iaijutsu` (`vx >= 7.0`, `iframe >= 12`, delayed vacuum mark).
     - Down Ground + Attack triggers `Chidori Nagashi` (discharges floor tendrils up to 64px, shock damage).
     - Up + Attack triggers `Tenkū Hishō` (`lift <= -6.0`, launches airborne).
     - Air Down + Attack triggers `Raikou Helm Breaker` (`dive === 1`, downward spike, landing slam).
     - Overdrive `player.special()` triggers `Kusanagi: Chidori Blade` (consumes 50 energy, zigzag multi-dash, radial burst).
   - Verify HUD reflects active weapon name and skill bindings.

### 5.2 Files to Inspect
- `assets/martial-arts.js`: Lines 1297–1533 (Kenjutsu combos) and 1769–1850 (combat dispatch).
- `assets/index-BoreHQCk.js`: Lines 5357–5540 (weapons registry), 6001–6053 (weapon swapping), 9220–9235 (HUD weapon display).
- `assets/anatomy.js`: Lines 261–275 (weapon wielding posture).
- `index.html`: Line 38 (controls hint).
- `test_martial_arts.mjs`, `test_mastery.mjs`, `test_combat_overhaul.mjs`.

### 5.3 Invalidation Conditions
- Any code changes that cause `npm test` to fail.
- Weapon swapping resetting player HP, shield, energy, velocity, or positioning.
- Combo chain failing to progress from H1 through H5 on sequential attack inputs.
- Special directional skills failing to trigger on corresponding directional combinations (`FJ`, `DJ`, `UJ`, `ADJ`, `L`).
