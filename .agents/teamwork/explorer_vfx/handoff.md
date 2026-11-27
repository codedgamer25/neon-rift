# Handoff Report — Requirement R1 (Combat Ground Visual Effects System)

**Agent**: `explorer_vfx`  
**Milestone**: Requirement R1 (Combat Ground Visual Effects System)  
**Date**: 2026-10-31  

---

## 1. Observation

Direct observations from codebase inspection of `neon-rift`:

### 1.1 Architecture of `assets/pixel-vfx.js`
- **Location**: `c:\Users\HP\Downloads\neon-rift\assets\pixel-vfx.js` (2,525 lines, 86,624 bytes).
- **Global Namespace**: Attached to `window.NR.pixelVFX` (lines 48, 2515).
- **Core Principles**:
  - Integer-snapped pixel coordinates (`Math.round`) targeting native 480x270 canvas (lines 7, 52-54).
  - High-performance pre-allocated object pools (`pools`, lines 213-260).
  - Hugo Duprez / Sprite Fusion algorithms:
    - Bayer 4x4 matrix dither: `BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]` (line 91).
    - `bayer(x, y)` evaluates `(BAYER[((Math.floor(y) & 3) << 2) | (Math.floor(x) & 3)] + 0.5) / 16` (lines 93-95).
    - Easing functions: `outExpo(t)`, `outBack(t)`, `smooth(a, b, x)`, `clamp(v, a, b)` (lines 97-115).
  - Palette fallback constants: `PAL.wht`, `PAL.cyL`, `PAL.cy`, `PAL.cyD`, `PAL.mg`, `PAL.yl`, `PAL.gry`, `PAL.gry2`, `PAL.gry3`, `PAL.ink` (lines 57-77).

### 1.2 Ground Collision and Elevation Tracking
- **Solid Detection**:
  - In `assets/pixel-vfx.js` lines 446-461:
    ```javascript
    function isSolidAt(worldX, worldY) {
      const world = NR.world || (NR.game && NR.game.world);
      if (!world) return worldY >= 240;
      const col = Math.floor(worldX / TILE);
      const row = Math.floor(worldY / TILE);
      if (typeof world.solid === 'function') {
        if (world.solid(col, row)) return true;
      } else if (typeof world.at === 'function') {
        const tile = world.at(col, row);
        if (tile === 1 || tile === 2 || tile > 0) return true;
      }
      const ph = world.ph || world.floorY || 240;
      return worldY >= ph;
    }
    ```
  - In `assets/index-BoreHQCk.js` lines 8252-8316:
    - `o.prototype.solid = function (e, t) { var n = this.at(e, t); return n === 1 || n === 2; }`
    - `o.prototype.solidAt = function (e, t) { return this.solid(Math.floor(e / 16), Math.floor(t / 16)); }`
    - `o.prototype.groundY = function (e, t) { for (var n = Math.max(0, t | 0); n < this.rows; n++) if (this.solid(e, n)) return n * 16; return this.ph; }`
  - Tiles are standard 16x16 pixels (`TILE = 16`). Platforms use tile ID 3 (`platAt`).

### 1.3 Perspective Squashing and Camera Coordinate System
- **Camera Offset**: In `assets/index-BoreHQCk.js` lines 4875-4927, camera provides integer offsets `e.cam.ox()` and `e.cam.oy()`.
- **Perspective Tilt Ratio**: In `assets/pixel-vfx.js` lines 1733, 1740:
  `const yRatio = 0.65;`
  `const ry = Math.round(sy + Math.sin(th) * (rad * yRatio));`
  Ground rings and ripples render on the 2D floor plane using an exact `0.65y` vertical aspect ratio.

### 1.4 Existing Dust Plumes (`dustPuff`)
- In `assets/pixel-vfx.js` lines 596-616:
  ```javascript
  dustPuff: function (x, y, facing, vx) {
    if (!this.enabled) return;
    facing = facing >= 0 ? 1 : -1;
    const dir = -(Math.sign(vx || facing || 1));
    const count = 5;
    for (let i = 0; i < count; i++) {
      const p = allocFromPool(pools.particles);
      p.active = true;
      p.type = 'dust';
      p.x = Math.round(x + (Math.random() - 0.5) * 4);
      p.y = Math.round(y);
      p.vx = dir * (0.6 + Math.random() * 1.4);
      p.vy = -0.2 - Math.random() * 0.5;
      p.g = 0.04;
      p.d = 0.92;
      p.sz = 3;
      p.col = i % 2 === 0 ? PAL.gry2 : PAL.gry;
      p.life = p.maxLife = 9 + Math.floor(Math.random() * 4);
    }
  }
  ```
- Hooked in `hookPlayer` (lines 2227, 2243, 2252, 2261) for dodge, double jump, and landing. Not yet called on forward lunges or heavy slams.

### 1.5 Existing Shockwave (`kineticShockwave`)
- In `assets/pixel-vfx.js` lines 774-787:
  ```javascript
  kineticShockwave: function (x, y, maxRadius, maxLife, col1, col2) {
    if (!this.enabled) return;
    const r = allocFromPool(pools.ripples);
    r.active = true;
    r.type = 'shockwave';
    r.x = Math.round(x);
    r.y = Math.round(y);
    r.maxRadius = maxRadius || 28;
    r.radius = 4;
    r.life = maxLife || 8;
    r.maxLife = maxLife || 8;
    r.col = getColor(col1, PAL.wht);
    r.col2 = getColor(col2, PAL.cy);
  }
  ```
- Render loop (lines 1736-1749) uses `rad * 0.65`, but currently uses simple angle stepping rather than evaluating `bayer(rx, ry)` on the expanding outer rim.

### 1.6 Player Movement and Combat Hookpoints
- **Landing**: `Player.prototype.land(t)` in `assets/index-BoreHQCk.js` lines 6337-6355 and `assets/pixel-vfx.js` lines 2259-2263. High velocity landing has `this.vy > 7.6`.
- **Dive Landing / Aerial Plunge**: `Player.prototype.slam()` in `assets/index-BoreHQCk.js` lines 6472-6500. Called when `atk.dive` hits ground (line 6218).
- **Attack Execution**: `Player.prototype.startAttack()` in `assets/index-BoreHQCk.js` lines 6356-6393 and `assets/martial-arts.js` lines 1769-1823. Computes `forwardPush = this.face * (atk.lunge || 2.2)` and applies `this.vx`.
- **Melee Hit Contact**: `Player.prototype.melee(atk)` in `assets/pixel-vfx.js` lines 2267-2313.

---

## 2. Logic Chain

From these observations, we deduce the required architecture and implementation path:

### Step 1: Pre-Allocated Pools & Zero GC Requirement
- `neon-rift` strictly mandates zero garbage collection stutter at 60 FPS (lines 9, 213-236).
- `floorCracks` and `groundLightningArc` require persistent multi-frame lifecycles (cracks linger for ~60-90 frames; crawling lightning travels for ~24-36 frames).
- Therefore, add two dedicated pre-allocated object pools inside `pools`:
  1. `pools.floorCracks = new Array(32)`
  2. `pools.groundLightning = new Array(32)`
  These integrate seamlessly into `pixelVFX.clear()` (line 472) which iterates `Object.keys(pools)`.

### Step 2: Directional Ground Dust Plumes (`dustPuff`)
- Current `dustPuff` already inverts direction via `dir = -(Math.sign(vx || facing || 1))` (line 599).
- To support heavy slams and varying lunge intensities, extend the parameters: `dustPuff(x, y, facing, vx, count = 5, speed = 1.0)`.
- Hooking `PlayerClass.prototype.startAttack` in `hookPlayer`:
  - When `atk.lunge > 0`: eject dust plume behind the player `dustPuff(playerX, playerY + playerH, playerFace, playerFace * atk.lunge, 6)`.
- On heavy slams (H5 Ground Splitter or `player.slam()`):
  - Eject dual lateral dust plumes expanding outward in opposite directions:
    `dustPuff(impactX, impactY, 1, 1, 8, 1.8)`
    `dustPuff(impactX, impactY, -1, -1, 8, 1.8)`

### Step 3: Stone & Neon Floor Crack Decals (`floorCracks`)
- Specification: "Stone and neon floor crack decals (`floorCracks`) triggered on heavy overhead slams and aerial plunge landings, rendering a glowing energy core fading into a fissured floor trench."
- **Data Model**:
  ```javascript
  {
    active: false,
    x: 0,
    y: 0,
    width: 44, // 32px to 56px trench length
    life: 0,
    maxLife: 90,
    coreCol: PAL.wht,
    glowCol: PAL.cy,
    stoneCol: PAL.gry3,
    fissures: [] // Array of { dx, dy, length, branchAngle }
  }
  ```
- **Floor Snapping**:
  - Floor decals must not float in air; they must snap to the nearest floor surface using `isSolidAt(x, y)` and `world.groundY(col, row)`.
- **Procedural Fissure Generation**:
  - At allocation, generate deterministic points along the crack trench spanning `[-width/2, +width/2]`, jittering vertical offset by `dy = -1..+1` px.
  - Generate 3-5 jagged diagonal branch cracks splintering outward into the stone at angles `±35°` to `±55°`.
- **3-Phase Visual Shading**:
  - *Phase 1 (Hot Core, 0–20% of life)*: Center trench drawn in `PAL.wht` (white-hot core) with 1px outer rim in `glowCol` (`PAL.cy`).
  - *Phase 2 (Cooling Neon Fissure, 20–70% of life)*: White core dims to `glowCol`; dark stone fissures (`stoneCol` `PAL.gry3` / `PAL.ink`) frame the fractured terrain.
  - *Phase 3 (Bayer Dissipation, 70–100% of life)*: Decal fades out via `bayer(px, py)` ordered dither matrix (`(1 - progress) * 1.5 > bayer(px, py)`), popping pixels cleanly out of existence.

### Step 4: Crawling Electric Ground Arcs (`groundLightningArc`)
- Specification: "Crawling electric ground arcs (`groundLightningArc`) that track floor elevation and emit multi-hit shock tendrils."
- **Data Model**:
  ```javascript
  {
    active: false,
    originX: 0,
    originY: 0,
    x: 0,
    y: 0,
    dir: 0, // 0 = bidirectional (both left and right), 1 = right, -1 = left
    range: 64, // Crawls up to 64px horizontally per R2 Chidori Nagashi spec
    currentDist: 0,
    crawlSpeed: 4.0, // px per frame
    life: 0,
    maxLife: 32,
    coreCol: PAL.wht,
    glowCol: PAL.cy,
    segments: [], // [{ x, y, floorY, age, tendrils }]
    tickTimer: 0
  }
  ```
- **Floor Elevation Tracking**:
  - In each update tick, as `currentDist` advances, sample ground elevation at `wx = originX + dir * currentDist`:
    ```javascript
    function resolveFloorElevation(wx, baseFloorY) {
      const world = NR.world || (NR.game && NR.game.world);
      if (world && typeof world.groundY === 'function') {
        const col = Math.floor(wx / TILE);
        const row = Math.max(0, Math.floor((baseFloorY - 8) / TILE));
        return world.groundY(col, row);
      }
      for (let dy = -16; dy <= 32; dy += 2) {
        if (isSolidAt(wx, baseFloorY + dy)) return baseFloorY + dy;
      }
      return baseFloorY;
    }
    ```
  - This allows the arc to step up and down platforms and stairs seamlessly.
- **Procedural Lightning Bolt & Shock Tendrils**:
  - Segment path connects consecutive sample points with jagged perpendicular displacements (±2 to ±3 px) for an 8-bit lightning aesthetic.
  - Upward shock tendrils: emit vertical spikes (length 6-14px) pointing upward into the air.
  - Multi-hit shock: in `update()`, check active enemies in `[originX - currentDist, originX + currentDist]` within 16px of floor; deliver shock damage / spark feedback.

### Step 5: Perspective-Squashed Elliptical Shockwaves (`shockwaveRipple`)
- Specification: "Perspective-squashed elliptical shockwave ripples (`0.65y` vertical aspect) with Bayer 4x4 dithered rims expanding outward on ground impact."
- **Math & Dithering**:
  - Non-linear cubic ease-out expansion: `progress = 1 - (r.life / r.maxLife)`, `rad = 4 + (r.maxRadius - 4) * (1 - Math.pow(1 - progress, 3))`.
  - Elliptical coordinate check:
    For perimeter pixels `px = sx + Math.cos(th) * rad`, `py = sy + Math.sin(th) * (rad * 0.65)`.
    Dither threshold: `threshold = Math.max(0, 1 - progress * 1.1)`.
    If `threshold > bayer(px, py)`: draw 2x1 integer pixel block.
  - Color transition: `progress < 0.35 ? coreCol : glowCol`.

### Step 6: Hook Architecture (Transparent Scene Integration)
- Hook into `hookPlayer(PlayerClass)` in `assets/pixel-vfx.js`:
  1. Wrap `PlayerClass.prototype.slam`:
     - Spawns `floorCracks(a, o, 52, 90, PAL.wht, PAL.cy)`
     - Spawns `shockwaveRipple(a, o, 38, 12, PAL.wht, PAL.cy, 0.65)`
     - Spawns dual `dustPuff(a, o, 1, 1, 8, 1.8)` and `dustPuff(a, o, -1, -1, 8, 1.8)`
  2. Wrap `PlayerClass.prototype.land`:
     - If `this.vy > 7.6`: trigger `shockwaveRipple` and heavy dust plumes.
  3. Wrap `PlayerClass.prototype.startAttack`:
     - If `atk.lunge > 0`: spawn backward directional `dustPuff`.
  4. Wrap `PlayerClass.prototype.melee`:
     - If `atk.groundSlam` or `atk.isGroundSplitter` or H5 finisher:
       Spawn `floorCracks` and `shockwaveRipple` at hit point.
     - If `atk.crawlLightning` or Chidori Nagashi:
       Spawn `groundLightningArc` with 64px horizontal floor tracking.

---

## 3. Caveats

1. **Minified Engine Bundle (`assets/index-BoreHQCk.js`)**:
   - The core engine is minified. Direct edits to `index-BoreHQCk.js` are error-prone and risk breaking bundle integrity.
   - All ground VFX must hook transparently through `assets/pixel-vfx.js` via prototype wrapping (`Player.prototype`, `NR.fx`, etc.), which is already established by `hookAll()`.
2. **Double Build Directory (`public/assets`)**:
   - Note that `package.json` build copies `assets/` to `public/assets/`. Any changes must be made in `assets/pixel-vfx.js` (and rebuilt or synchronized) to persist.
3. **Integer Snap Invariant**:
   - All tests in `test_pixel_vfx.mjs` and `test_spritefusion_vfx.mjs` strictly assert that every canvas draw call (`fillRect`) uses integer `x`, `y`, `width`, `height`. Every formula must wrap coordinates in `Math.round()`.

---

## 4. Conclusion

Requirement R1 is fully analyzed, scoped, and architecturally defined:
1. **Directional Ground Dust Plumes (`dustPuff`)**: Extend `dustPuff(x, y, facing, vx, count, speed)` to support lunge momentum ejection and dual lateral bursts on heavy slams.
2. **Stone and Neon Floor Crack Decals (`floorCracks`)**: Implement new `pools.floorCracks` (32 items) with floor elevation snapping, procedural jagged fractures, superheated core fading to cooling neon, and Bayer 4x4 matrix dither dissipation.
3. **Crawling Electric Ground Arcs (`groundLightningArc`)**: Implement new `pools.groundLightning` (32 items) tracking floor geometry up to 64px with vertical shock tendrils and multi-hit shock damage checks.
4. **Perspective-Squashed Elliptical Shockwaves (`shockwaveRipple`)**: Enhance shockwaves with strict `0.65y` vertical aspect ratio and Hugo Duprez Bayer 4x4 dithered rim falloff.
5. **Scene Integration**: Wire all effects through `assets/pixel-vfx.js` `hookPlayer` (`slam`, `land`, `startAttack`, `melee`), leaving the engine bundle clean and modular.

---

## 5. Verification Method

To verify the implementation of Requirement R1:

1. **Automated Unit Tests**:
   - Run existing suite to verify zero regression:
     ```bash
     node test_pixel_vfx.mjs
     node test_spritefusion_vfx.mjs
     node test_combat_overhaul.mjs
     ```
   - Extend `test_pixel_vfx.mjs` with new assertions for:
     - `NR.pixelVFX.pools.floorCracks` allocation and 3-stage lifecycle.
     - `NR.pixelVFX.pools.groundLightning` allocation, 64px crawl, and floor elevation tracking.
     - `NR.pixelVFX.dustPuff` directional ejection opposite to forward lunges (`vx > 0 -> p.vx < 0`).
     - `NR.pixelVFX.shockwaveRipple` perspective squashing (`0.65y`) and Bayer 4x4 dithered perimeter.
     - Strict integer coordinates (`Number.isInteger`) on all mock canvas draw calls.
2. **Full Project Test Suite**:
   ```bash
   npm test
   ```
3. **Invalidation Conditions**:
   - Any floating-point canvas coordinates (`Number.isInteger` failures).
   - Any memory allocations in the 60 FPS update or draw loops.
   - Ground decals floating in air rather than snapping to solid floor tiles.
   - Shockwaves rendering as non-squashed circles (must be `0.65y`).
