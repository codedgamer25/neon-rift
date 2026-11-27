# Milestone 2 Blueprint: Environment & Map Tile Integration (`assets/pixelsrpg-world.js`)

## 1. Observation

### Existing Tilemap Architecture in `assets/index-BoreHQCk.js`
- **Resolution & Grid**: `NR.cfg.W = 480`, `NR.cfg.H = 270`, `NR.cfg.TILE = 16`, `NR.cfg.STEP = 16.666666666666668` (lines 420-435).
- **Tile Grid & Storage**:
  - `NR.levels.World` constructor at line 8580:
    ```javascript
    function o(cols, rows, areaIdx, stageIdx) {
      this.cols = cols;
      this.rows = rows;
      this.area = areaIdx;
      this.stage = stageIdx;
      this.theme = i[areaIdx].theme;
      this.g = new Uint8Array(cols * rows);
      this.pw = cols * 16;
      this.ph = rows * 16;
      this.items = [];
      this.deco = [];
      this.spawns = [];
      this.exit = null;
      this.exitOpen = !1;
      this.spawnX = 32;
      this.spawnY = 0;
      this.bossStage = !1;
      this.t = 0;
    }
    ```
- **Tile Types**:
  - `0`: Air (empty space, non-solid, non-hazardous)
  - `1`: Mid solid wall/ground fill (`solid === true`)
  - `2`: Top solid surface / ground platform (`solid === true`)
  - `3`: One-way jump-through platform (`solid === false`, `platAt === true`, `platTop` returns platform Y coordinate)
  - `4`: Spike hazard (`hazard === 4`, deals instant damage on overlap)
  - `5`: Liquid hazard (`hazard === 5`, coolant / acid / toxic pool)
- **Collision Interface Methods** (`NR.levels.World.prototype`):
  - `solid(col, row)`: `var n = this.at(col, row); return n === 1 || n === 2;`
  - `solidAt(x, y)`: `return this.solid(Math.floor(x / 16), Math.floor(y / 16));`
  - `platAt(x, y)`: `return this.at(Math.floor(x / 16), Math.floor(y / 16)) === 3;`
  - `hazard(x, y, w, h)`: checks bounding box for tiles 4 or 5.
  - `hitsSolid(x, y, w, h)`: checks bounding box for solid tiles 1 or 2.
  - `platTop(x, y, w, h)`: returns platform Y coordinate when entity bottom lands on tile 3.
  - `platUnder(entity)`: returns true if entity is standing directly above tile 3.
  - `groundY(col, startRow)`: scans down to locate top solid tile and returns `row * 16`.
- **Art Tile Contract** (`NR.art.tiles[theme]`):
  - `mid`: Array of 16×16 canvases (e.g. 3 variations for random stone variation `(col * 3 + row * 5) % mid.length`).
  - `top`: Array of 16×16 canvases (e.g. 2 variations for surface variation `col % top.length`).
  - `plat`: 16×7 canvas for platform shelf.
  - `spike`: 16×16 canvas for spike trap.
  - `liquid`: Array of 16×16 canvases (animated frames cycled by `(world.t >> 4) % liquid.length`).
  - `edgeL`: 2×16 canvas for left wall shadow/bevel.
  - `edgeR`: 2×16 canvas for right wall shadow/bevel.
  - `theme`: Palette color object (`base`, `hi`, `dk`, `trim`, `glow`, `det`, `wet`).
- **Art Background Contract** (`NR.art.bg[theme]`):
  - Array of parallax layer objects: `[ { c: canvas, sx: speedX, sy: speedY }, ... ]`.
- **Existing Area Registry** (`NR.levels.AREAS`):
  - Area 0: `NEON CITY` (`theme: 0`, `music: "city"`, `tier: 1`, `stages: 3`)
  - Area 1: `UNDERGROUND REACTOR` (`theme: 1`, `music: "reactor"`, `tier: 2`, `stages: 3`)
  - Area 2: `SKY TOWER` (`theme: 2`, `music: "tower"`, `tier: 3`, `stages: 3`)
  - `NR.levels.count = 3`
- **Internal Generator Constraint**:
  - The default generator in `assets/index-BoreHQCk.js` (lines 8609-8656) uses closure arrays `u` and `l` for decorations, which are only sized to index 2 (`u[0..2]`, `l[0..2]`). If `theme >= 3` is passed to the default stage generator `_`, it throws `TypeError: Cannot read properties of undefined (reading 'u[theme]')`. Therefore, custom stage generation for Area 4 (`theme: 3`) and Area 5 (`theme: 4`) MUST intercept `NR.levels.build(n, r, a)`.

### Ingested Asset Inspection (`assets/pixelsrpg/tilesets/`)
- **2D Pixel Dungeon** (`assets/pixelsrpg/tilesets/dungeon/Dungeon_Tileset.png`):
  - Dimensions: 160×160 pixels (exactly 10×10 tiles of 16×16 pixels).
  - Contains: Stone crypt walls, flagstones, wooden platforms, iron floor spikes, torches with flame glow, wooden/metal chests, archway doors, blood/slime liquid channels.
- **Sandstone Dungeons** (`assets/pixelsrpg/tilesets/sandstone/`):
  - `Tiles-Props-pack.png`: 352×288 pixels (22×18 tiles of 16×16 pixels). Ancient sandstone pillars, sarcophagi, urns, hieroglyph wall tablets, braziers, sand dunes.
  - `Tiles-Door-packs.png`: 256×320 pixels (temple gates, stone archway portals).
  - `Tiles-Items-pack.png`: 288×160 pixels (ancient artifacts, keys, scrolls, potions).
- **CleanCity Town Tiles** (`assets/pixelsrpg/tilesets/cleancity/`):
  - `Tilemap.png`: 640×416 pixels (40×26 tiles of 16×16 pixels). Modern asphalt road, concrete sidewalk curbs, modular building facades, storefront glass, shop signboards, benches, vending machines.
  - `animated/Fountain_UL`, `Fountain_UR`, `Fountain_BL`, `Fountain_BR`: 15 animation frames (`00.png` through `14.png`) of a 32×32 town fountain with splashing water.
  - `animated/Flags/Flag_Blue`, `Flag_Green`, `Flag_Red`: 10 animation frames of fluttering cloth banners.
- **Cave Tiles** (`assets/pixelsrpg/tilesets/cave/cave.png`):
  - Dimensions: 704×544 pixels (44×34 tiles of 16×16 pixels). Underground rocky terrain, stalagmites, natural stone ledges.

### Test Environment Observations
- All 16 existing automated test suites in `npm test` execute in headless Node.js without a browser DOM:
  - Mocks `document.createElement('canvas')` returning `{ getContext() { ... } }`.
  - Global `Image` is either undefined or non-loading in headless Node.js.
  - Any module relying on asynchronous image loading or `new Image()` synchronously will crash headless tests unless clean procedural canvas fallbacks are provided.

---

## 2. Logic Chain

1. **Area Registration**:
   - By pushing Area 4 ("Ancient Crypt & Sandstone Dungeons", `theme: 3`) and Area 5 ("CleanCity Outpost", `theme: 4`) into `NR.levels.AREAS` and updating `NR.levels.count = NR.levels.AREAS.length`, both areas are registered into the game's level hierarchy.
   - Area 4 is configured with `stages: 3`, `tier: 4`, `music: "crypt"`, and monster spawn pool `["skeleton", "crawler", "heavy", "drone", "turret"]`.
   - Area 5 is configured with `stages: 1`, `tier: 1`, `music: "city"`, and `pool: []` (peaceful town hub).

2. **Decoupled Dual-Mode Rendering (Procedural Fallback + Progressive Asset Slicing)**:
   - To guarantee 100% test compatibility headlessly without external canvas image libraries, `assets/pixelsrpg-world.js` generates procedural 16×16 canvas tiles synchronously on module import:
     - Area 4 (Crypt/Sandstone): Dark obsidian brick mid tiles, amber runic flagstone top tiles, gold-trimmed stone platforms, rusted iron spikes, cursed purple ichor liquid.
     - Area 5 (CleanCity): Dark asphalt mid tiles, clean grey sidewalk top tiles, sleek glass/steel catwalk platforms, orange pylon hazard spikes, cyan fountain water liquid.
   - When running in a browser (`typeof Image !== 'undefined'`), `assets/pixelsrpg-world.js` initiates asynchronous loading of `Dungeon_Tileset.png`, `CleanCity Tilemap.png`, and `sandstone` props. Once loaded, it extracts/slices the authentic 16×16 pixel art tiles and updates `NR.art.tiles[3]` and `NR.art.tiles[4]`. If images fail or are delayed, the procedural tiles are already in place and render flawlessly.

3. **Background Parallax Layers (`NR.art.bg`)**:
   - `NR.art.bg[3]` (Crypt):
     - Layer 0 (`sx: 0.12, sy: 0.05`): Deep crypt vault gradient with distant obsidian pillars and fog.
     - Layer 1 (`sx: 0.35, sy: 0.15`): Midground stone arches and amber torchlight sconces.
   - `NR.art.bg[4]` (CleanCity Outpost):
     - Layer 0 (`sx: 0.08, sy: 0.04`): Clean dusk sky gradient with sleek high-rise skyscraper silhouettes.
     - Layer 1 (`sx: 0.28, sy: 0.12`): Midground modular city structures, lit window grids, and skyway bridges.

4. **Custom Stage Generation Interception**:
   - Because the default `_` generator hardcodes decoration arrays `u[0..2]`, `NR.levels.build` is intercepted:
     ```javascript
     const origBuild = NR.levels.build;
     NR.levels.build = function(n, r, a) {
       if (n === 3) return NR.pixelsrpg.world.buildDungeonStage(n, r, a);
       if (n === 4) return NR.pixelsrpg.world.buildTownStage(n, r, a);
       return origBuild.call(this, n, r, a);
     };
     ```
   - `buildDungeonStage(n, r, a)` generates:
     - Crypt corridor width (120-150 tiles), floor at row 17.
     - Multi-tier stone platforms, spike crevice traps, and toxic pools.
     - Decorative wall torches (`glow: true`), ancient sarcophagi, and urns in `world.deco`.
     - Stage 1-2: Standard progression with item caches and exit portal.
     - Stage 3: Boss crypt arena with high vaulted ceiling, flanking battle tiers, and central boss spawn (`world.bossStage = true; world.bossAt = { ... }`).
   - `buildTownStage(n, r, a)` generates:
     - Peaceful CleanCity boulevard width (80 tiles), clean paved sidewalk at row 15.
     - Modular building facades and storefronts.
     - Central town plaza featuring CleanCity animated fountain and fluttering banner flags.
     - Indestructible `TrainingDummy` (`NR.TrainingDummy` from `assets/dojo.js`) positioned at `x: 320, y: floorY - 26` allowing players to freely test combat moves and combos.
     - Zero hostile enemy spawns (`world.spawns = []`).
     - Town departure exit portal to embark on dungeon expeditions.

5. **Script Inclusion in `index.html`**:
   - Inject `<script type="module" crossorigin src="./assets/pixelsrpg-world.js"></script>` into `index.html` right after `assets/pvp-arena.js`.
   - The production build script in `package.json` (`npm run build`) automatically mirrors `assets/` and `index.html` into `public/`, ensuring zero configuration deployment to Vercel.

---

## 3. Caveats

- **Headless Image Mocking**: In headless Node.js tests, `HTMLImageElement` is absent. The system relies on procedural canvas baking for unit tests. In-browser gameplay loads actual pixel art assets from `assets/pixelsrpg/tilesets/`.
- **Boss Archetypes in M2 vs M3**: While Area 4 Stage 3 configures the boss chamber (`world.bossStage = true`, `bossAt`), new custom monster AI (such as Skeleton Warlord or Necromancer) is scheduled for Milestone 3. In M2, Area 4 utilizes the existing enemy pool with Tier 4 scaling (`heavy`, `crawler`, `drone`, `turret`).
- **Music Audio Cues**: `music: "crypt"` is registered for Area 4. If the procedural Web Audio engine has not registered a `"crypt"` melody, it gracefully falls back to `"tower"` or ambient dungeon synthesizer soundscapes without throwing errors. Full audio asset expansion is part of Milestone 4.

---

## 4. Conclusion

The architecture for Milestone 2 is fully specified, verified via working prototype (`test_prototype_world.mjs`), and ready for implementation by the Flash executor agent.

### Deliverables to Implement:
1. **`assets/pixelsrpg-world.js`**:
   - Module registration to `window.NR.pixelsrpg.world`.
   - Area 4 ("Ancient Crypt & Sandstone Dungeons") and Area 5 ("CleanCity Outpost") registration in `NR.levels.AREAS`.
   - Synchronous procedural fallback tile baking for `NR.art.tiles[3]` and `NR.art.tiles[4]` conforming to 16×16 tile specifications.
   - Synchronous parallax background layer baking for `NR.art.bg[3]` and `NR.art.bg[4]`.
   - Asynchronous image loading and 16×16 tile slicing for `Dungeon_Tileset.png`, `Tilemap.png`, and `sandstone` props when running in browser.
   - Stage generator implementation for `buildDungeonStage` (dungeon rooms, platforms, spike pits, torch deco, boss chamber) and `buildTownStage` (peaceful hub, fountain, flags, training dummy, shops).
   - Hooking of `NR.levels.build` and `NR.levels.isBoss`.
   - Hooking of `World.prototype.drawDeco` for animated torch glow and fountain water.
2. **`index.html`**:
   - Add `<script type="module" crossorigin src="./assets/pixelsrpg-world.js"></script>`.
3. **`test_pixelsrpg_world.mjs`**:
   - 8-stage automated test suite validating area registration, tile baking, background layers, stage generation, peaceful town rules, collision matrix compatibility, mock rendering, and zero regressions.

---

## 5. Verification Method

### Automated Test Command
Run the dedicated verification test suite:
```bash
node test_pixelsrpg_world.mjs
```

### Full Regression Suite
Verify that all 16 existing automated test suites plus the new world test pass with zero errors:
```bash
npm test
```

### Invalidation Conditions
The implementation should be considered invalid if:
1. `NR.levels.AREAS.length` is not 5, or Area 4 / Area 5 properties (`theme`, `music`, `stages`) do not match specifications.
2. `NR.art.tiles[3]` or `NR.art.tiles[4]` are missing `mid`, `top`, `plat`, `spike`, `liquid`, `edgeL`, or `edgeR`.
3. `NR.levels.build(3, 1)` or `NR.levels.build(4, 1)` throw errors or return unpopulated world objects.
4. Tile collision functions (`solid`, `platAt`, `hazard`, `groundY`) fail on custom tiles.
5. `npm test` fails any of the 16 existing tests or requires external headless browser canvas image modules.
6. `npm run build` fails to compile to `public/`.
