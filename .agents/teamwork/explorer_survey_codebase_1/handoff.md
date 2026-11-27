# Handoff Report — Neon Rift Codebase Survey & Asset Integration Mapping

**Agent**: `explorer_survey_codebase_1`  
**Date**: 2026-10-31T20:53:00Z  
**Target Milestone**: Survey & Integration Blueprint (PixelSRPG-Forge -> Neon Rift)

---

## 1. Observation

### 1.1 Architecture & Entry Points
- **`package.json`**:
  - Name: `"neon-rift"`, version: `"1.0.0"`.
  - Dependencies: `"express": "^4.21.2"`, `"ws": "^8.18.0"`.
  - Build script (line 8): `node -e "const fs=require('fs'); if (!process.env.VERCEL) { require('child_process').execSync('vercel build --prod', { stdio: 'inherit' }); } else { fs.mkdirSync('public', { recursive: true }); fs.copyFileSync('index.html', 'public/index.html'); fs.cpSync('assets', 'public/assets', { recursive: true }); console.log('Static production build compiled to public/'); }"`
  - Test command (line 9): runs 16 node scripts in sequence: `test_server.js`, `test_operative.mjs`, `test_double_jump.mjs`, `test_operative_customizer.mjs`, `test_bosses_and_pvp.mjs`, `test_martial_arts.mjs`, `test_mastery.mjs`, `test_dojo_pvp_modes.mjs`, `test_guard_fighters.mjs`, `test_anatomy.mjs`, `test_pixel_vfx.mjs`, `test_combat_overhaul.mjs`, `test_spritefusion_vfx.mjs`, `test_katana_combat_and_vfx.mjs`, `test_katana_enemies_ai.mjs`, `test_skeleton_act_combat.mjs`.
  - Verification run via `run_command`: All 16 tests executed synchronously/asynchronously and exited with code 0 (`ALL TESTS PASSED SUCCESSFULLY!`).
- **`server.js`**:
  - Line 10: `app.use(express.static(path.join(__dirname)));`
  - Express server serving static root directory on port `PORT || 3000`.
  - WebSocketServer (`wss`) handling `/health` stats and real-time message relays: `quick_match`, `join_queue`, `create_room`, `join_room`, `leave_room`, `sync_state`, `action`, `round_end`, `rematch`.
- **`index.html`**:
  - Line 30: Canvas viewport `<canvas id="game" width="480" height="270"></canvas>` (Retro 16:9 native pixel resolution).
  - Lines 12–26: Script imports loading modular ES modules attaching to global namespace `window.NR`:
    - `assets/index-BoreHQCk.js` (core bundle: engine loop, font, config, palette, renderer, tilemap, player, enemy definitions, audio, ui, screens, game state).
    - `assets/operative.js` (customizer model, character creator screen `e.screens.operative`, styles, palettes, auras).
    - `assets/martial-arts.js`, `assets/mastery.js` (fighting styles, mastery progression).
    - `assets/guard.js`, `assets/fighters.js` (guard, block, parry mechanics, humanoid street fighter AI).
    - `assets/anatomy.js`, `assets/skeleton.js`, `assets/act-poses.js` (14-bone 3D FK kinematics, cel-shaded 2D pixel projection rasterizer, declarative sword act poses).
    - `assets/pixel-vfx.js` (Hugo Duprez / Sprite Fusion pixel art VFX engine: particles, afterimages, slash crescents, ripples, black hole, debris).
    - `assets/katana-combat.js` (Raikiri Katana weapon, 5-hit combo, 5 anime kenjutsu special skills, ground VFX integration).
    - `assets/dojo.js` (Practice arena screen `dojo`, training dummy, input strip).
    - `assets/bosses.js` (Sector bosses: Sky Sentinel, Reactor Titan, Rift Overlord).
    - `assets/pvp-arena.js` (1v1 duel arena, WebSocket sync, cyber-bot AI).

### 1.2 Tilemap & Environment Rendering
- **Grid Configuration**: `NR.cfg.TILE = 16` (`assets/index-BoreHQCk.js:229`), native resolution 480x270 (`NR.cfg.W = 480`, `NR.cfg.H = 270`).
- **World & Map Structure**: `NR.levels.World` class (`assets/index-BoreHQCk.js:8231–8348`):
  - Stores tile grid in `Uint8Array` of size `cols * rows` (`this.g = new Uint8Array(e * t)`).
  - Tile IDs:
    - `0`: Air / empty space.
    - `1`: Solid block / wall (`mid`).
    - `2`: Solid top surface / floor (`top`).
    - `3`: One-way jump-through platform (`plat`).
    - `4`: Spikes hazard (`spike`, damages player and knocks back).
    - `5`: Liquid hazard (`liquid`, 2-frame animated acid/plasma/water).
- **Environment Themes**: `i` array in `assets/index-BoreHQCk.js:3041–3069`:
  - Theme 0: Neon City (magenta trim `#ff45c8`, base `#241a44`).
  - Theme 1: Underground Reactor (green trim `#22c55e`, base `#1d2b2c`).
  - Theme 2: Sky Tower (cyan trim `#57f7ff`, base `#2b2447`).
- **Tile Rendering**: `World.prototype.draw(ctx, camX, camY)` (`lines 8500–8536`):
  - Iterates through visible viewport bounding box (`u` to `d` columns, `f` to `p` rows).
  - Renders `a.mid`, `a.top`, `a.plat`, `a.spike`, `a.liquid`, with `edgeL` and `edgeR` boundary sprites.
- **Level Generation**:
  - `NR.levels.AREAS`: Defines Area 1 (Neon City), Area 2 (Underground Reactor), Area 3 (Sky Tower), each with 3 stages.
  - Linear procedural generation `_` (lines 8674–8741) creates varied platforms, drop shafts, hazard pits, props (`NR.art.deco`), coin/health/energy pickups, enemy spawns, and exit rift.
  - Boss arena generator `v` (lines 8742–8790) generates enclosed combat arenas (`bossStage = true`, 42 cols x 20 rows).

### 1.3 Characters, Monsters & Animation Systems
- **Operative System (`assets/operative.js`)**:
  - `NR.custom`: Profiles stored in `localStorage['neonrift.v1.custom']`.
  - Properties: `suit` (`ninja`, `operative`, `exo`, `ronin`, `fighter`), `visor` (`visor`, `oni`, `goggles`, `hood`, `cyber_eye`, `fighter`), `skinTone`, `hairStyle`, `hairColor`, `eyeColor`, `clothingColor`, `fightingStyle`, `martialGear`, `primaryColor`, `secondaryColor`, `aura` (`none`, `glitch`, `sparks`, `void`, `fire`), `stats` (`speed`, `blade`, `shield` - max 10 total points), `callSign`, `title`.
  - In-game operative rendering in `NR.Player.prototype.draw` layers body sprites, custom suit primitives, visor highlights, and aura emissions.
- **Enemies (`NR.enemies.DEF` in `index-BoreHQCk.js` & `fighters.js`)**:
  - Base cybernetic archetypes: `drone` (flying scout), `runner` (ground dasher), `sniper` (ranged beam shooter), `heavy` (elite high-HP tank), `turret` (fixed tri-shot), `flyer` (evasive flyer), `shieldbot` (frontal shield bearer), `crawler` (fast low runner), `mine` (proximity explosive), `bomber` (aerial drop bomber).
  - Street fighters (`assets/fighters.js`): `brawler` (Muay Thai/Karate), `striker` (Taekwondo/Capoeira), `duelist` (Wing Chun/Kenjutsu).
  - AI State machine: spacing, tactical advance, telegraph glint tells (10–18f), combos, guard block, parry, posture meter (0–100), guard break stun, and retreat.
- **Bosses (`assets/bosses.js`)**:
  - Sector 1: `Sky Sentinel` (sinusoidal hover, dive sweep lasers, missile salvos).
  - Sector 2: `Reactor Titan` (seismic stomp shockwaves, coolant vent spray, molten core beam, ceiling slag drops).
  - Sector 3: `Rift Overlord` (dimensional blink, gravitational void rifts, spiral bullet hell).

### 1.4 Weapons, Combat & VFX Systems
- **Weapons Catalog (`NR.weapons`)**:
  - Ranged: `pistol` (13 dmg, cd 12), `laser` (9 dmg, cd 6, piercing beam), `shotgun` (8 dmg x 5 pellets, cd 34), `rocket` (26 dmg, cd 52, 44px splash radius).
  - Melee: `blade` (Plasma Blade: 34 dmg, cd 22, 4-hit combo); `katana` (`RAIKIRI KATANA`: 38 dmg, cd 18, reach 42, 5-hit Raikiri Sequence + 5 special skills).
- **Combat Mechanics**:
  - Hitboxes: Rectangular AABB hit tests and directional sweep arcs (`slash`, `slashUp`, `slashSpin`, `slashBig`).
  - Feedback: Hit-stop global freeze frames (`NR.game.hitStop` 4–8f), screen shake (`NR.cam.shake`), white silhouette flash, damage floating numbers (`NR.fx.num`), knockback velocity impulses (`vx`, `vy`).
- **Pixel VFX Engine (`assets/pixel-vfx.js`)**:
  - Zero-GC object pools for particles (sparks, dust puffs, voxel shatter), afterimages (palette-decaying clones), slash crescents, ripples (splash crowns & expanding puddle lines), black holes, and multi-stage pixel explosions.
  - Strict integer-pixel snapping (`Math.round`) ensuring 100% crisp retro rendering without blurry anti-aliasing artifacts.

### 1.5 Audio Playback System (`assets/index-BoreHQCk.js:3867–4865`)
- **Engine**: Pure Web Audio API (`window.AudioContext || window.webkitAudioContext`).
- **Architecture**:
  - Master, Music, and SFX gain buses (`n`, `i`, `a`) routed through a custom WaveShaper saturation curve (`tanh` soft-clipping) and biquad lowpass filter (3400 Hz) + convolver reverb buffer (`C(0.85, 2.6)`).
  - Sound effects dictionary `F`: 27 procedural chiptune cues: `hit`, `melee`, `melee2`, `melee3`, `melee4`, `sweep`, `iai`, `dive`, `slam`, `shoot`, `laser`, `shotgun`, `rocket`, `boom`, `block`, `hurt`, `kill`, `coin`, `xp`, `pickup`, `levelup`, `special`, `ui`, `uiSel`, `uiBack`, `locked`, `warn`, `thunder`, `bossroar`, `gameover`, `victory`, `rift`.
  - Music tracker dictionary `I`: 5 procedural multi-channel chiptune tracks: `menu`, `city`, `reactor`, `tower`, `boss` with tracker patterns for bass, arpeggio, lead melody, kick, snare, and hi-hat.
  - Public interface: `NR.audio.play(cueName)`, `NR.audio.music(trackName)`, `NR.audio.stopMusic()`, `NR.audio.applyVolume()`.

### 1.6 UI Systems
- **Canvas HUD (`assets/index-BoreHQCk.js:8823–9318`)**:
  - Player stats: Health bar (red with white damage ghosting), Shield bar (cyan top bar), Energy bar (cyan/yellow), XP bar + Level number (`LV X`).
  - World info: Area title banner, stage counter (`STAGE X/Y` or `BOSS`).
  - Run stats: Coins, Score, Time.
  - Active Weapon slot: Bottom-left panel with weapon icon, weapon name, and switch prompt `[Q]`.
  - Buff badges: Damage, Triple-shot, Speed, Shield duration bars.
  - Combo counter: `COMBO xN` with decay progress bar.
  - Boss health bar: Dual-tier colored bar with phase markers and boss name.
- **Screens & Navigation (`NR.screens`)**:
  - State machine managed by `NR.game.state` and `NR.game.go(state)`:
    `boot` -> `title` -> `menu` -> `play` / `operative` / `dojo` / `pvp` -> `pause` / `levelup` / `gameover` / `win`.
  - Cyberpunk Canvas UI components (`NR.ui`): `panel`, `button`, `card`, `bar`, `rect`, `scrim`, `flash`, `toast`.

### 1.7 Existing Asset Paths & Serving
- Root `assets/`: Holds the active JavaScript modules and CSS file (`index-CcDoT_f2.css`).
- Local asset repository in `scratch/PixelSRPG-Forge/`:
  - Discovered existing complete clone of Huu-Yuu/PixelSRPG-Forge with categories:
    - `Buildings_建筑场景/Tiles-SandstoneDungeons.zip` (Sandstone Dungeons tiles, props, doors, characters).
    - `Characters_角色人物/monster.zip` (AngryPig, Bat, Bee, BlueBird, Bunny, Chameleon, Chicken, Duck, FatBird, Ghost, etc.).
    - `Asset_Packs_素材套图/2D Pixel Dungeon Asset Pack.zip` (Dungeon Tileset, Dungeon Characters, animated Skeletons, Skulls, Vampires).
    - `Terrain_地形地块/cave.png` (Cave rock & ground tiles).
    - `UI_Elements_界面元素/IconsPropsMonsters.zip` (Boxes, Checkpoints, UI backgrounds).
    - `Weapons_武器装备/weapons-MapleStory.zip` (30+ swords, daggers, axes, bows, staves).
    - `Skill_Icons_技能图标/` (Skill icons preview and archive).
    - `Interior_Decoration_室内装饰/Interior_1.png`, `Interior_2.png`.
- Dev Serving: `server.js` serves root `__dirname` statically. Requests to `/assets/*` serve files directly from `assets/`.
- Production Build: `package.json` `"build"` copies `index.html` -> `public/index.html` and `assets` -> `public/assets`. `vercel.json` applies immutable caching for `/assets/*`.

---

## 2. Logic Chain

1. **Canvas & Resolution Compatibility**:
   - The game renders to a native `<canvas id="game" width="480" height="270">` with 16x16 pixel tiles (`NR.cfg.TILE = 16`).
   - The tilesets in PixelSRPG-Forge (e.g. `2D Pixel Dungeon Asset Pack/character and tileset/Dungeon_Tileset.png` and `Buildings_建筑场景/Tiles-SandstoneDungeons`) are 16x16 pixel tilesets.
   - Therefore, the PixelSRPG-Forge tilesets map directly to the engine's 16px tile grid with zero resizing or distortion.

2. **Environment & Map Integration (R2)**:
   - `NR.levels.World` requires tile matrices specifying solid blocks (`mid`), top ground surfaces (`top`), platforms (`plat`), hazard spikes (`spike`), and hazard liquids (`liquid`).
   - `NR.levels.AREAS` defines area metadata, stage counts, and spawn pools.
   - By creating a new module `assets/fantasy-tiles.js` (or extending `NR.art.tiles` and `NR.levels.AREAS`), we can register a 4th area (`AREA 4: ANCIENT DUNGEON` / `RUINED CITADEL` / `FORGOTTEN CATACOMBS`) or enhance existing areas with authentic dungeon sandstone/stone tiles and props (torches, dungeon doors, banners, stone pillars) extracted from PixelSRPG-Forge.
   - The procedural level generator `_` and boss generator `v` dynamically instantiate maps from `NR.levels.AREAS`, so adding or enhancing areas immediately integrates into playable browser runs without disrupting core physics.

3. **Characters, Monsters & Combat Animations (R3)**:
   - The enemy system uses `NR.enemies.DEF` for stat schemas and hitbox sizing (`hw`, `hh`, `air`, `spd`, `hp`, `dmg`), and `NR.art.enemy` / `Enemy.prototype.draw` for rendering.
   - Monsters from `Characters_角色人物/monster.zip` (e.g., `Bat`, `Ghost`, `Skeleton`, `Vampire`) feature frame-by-frame sprite sequences (`Idle`, `Flying`, `Hit`, `Attack`).
   - By creating `assets/fantasy-monsters.js` (or expanding `assets/fighters.js`), we can define monster archetypes:
     - `bat`: evasive flying enemy using bat frames.
     - `ghost`: ethereal enemy that phases/blinks.
     - `skeleton`: melee swordsman with bone slashes and guard blocks.
     - `vampire`: elite caster with dark projectiles.
   - Operative customization in `assets/operative.js` exposes `SUIT_STYLES`, `VISOR_STYLES`, and `PRESETS`. We can add Fantasy SRPG hero presets (`PALADIN`, `DUNGEON KNIGHT`, `SHADOW ROGUE`, `MYSTIC MAGE`) and fantasy weapon selections (`dungeon_blade`, `excalibur`, `warhammer`) to `NR.weapons`.

4. **UI & Audio Feedback Integration (R4)**:
   - UI: `NR.art.icon` and `NR.art.wpn` draw 16x16 / 20x10 icons in the HUD and dialogue toasts. PixelSRPG-Forge provides skill/weapon icons in `Skill_Icons_技能图标` and `Weapons_武器装备`. These can be baked or loaded as sprites into `NR.art.icon` and `NR.art.wpn`.
   - Audio: `NR.audio.play(cue)` checks dictionary `F` of synthesized cues. We can expand `NR.audio.play` to check for loaded audio samples (WAV/MP3/OGG) or add synthesized fantasy cues (`sword_parry`, `spell_cast`, `dungeon_gate`, `potion_pickup`), guaranteeing seamless audio feedback without breaking existing Web Audio graphs.

5. **Regression & Deployment Invariance (R5)**:
   - All 16 automated tests in `npm test` execute headlessly using a mock DOM (`makeMockCanvas`, `document.createElement`, mock `localStorage`).
   - As long as new modules safely check `typeof window !== 'undefined'` and attach to `window.NR`, all 16 existing tests will continue to pass 100%.
   - In `index.html`, scripts load via standard `<script type="module" src="./assets/...">` tags. Adding new module script tags and copying assets into `assets/` ensures that `npm run build` copies everything to `public/assets/` for clean Vercel deployment.

---

## 3. Caveats

- **PixelSRPG-Forge Asset Packaging**:
  - In `scratch/PixelSRPG-Forge/`, assets are stored inside `.zip` files (e.g., `monster.zip`, `2D Pixel Dungeon Asset Pack.zip`, `Tiles-SandstoneDungeons.zip`, `weapons-MapleStory.zip`).
  - Before client-side code can load them directly via `<img>` or `fetch()`, targeted spritesheets/PNGs must be extracted or baked into `assets/` so they are served by the web server and copied to `public/assets/` during the build step.
- **Headless Node Test Environment**:
  - Node.js running `npm test` does not have native Image decoding or DOM canvas. Any new modules imported during tests must maintain fallback stubs (e.g., checking `if (typeof document !== 'undefined')` or providing `{ width: 16, height: 16 }` mock bounds) so headless testing remains 100% green.

---

## 4. Conclusion

The Neon Rift game engine architecture is robust, highly modular, and cleanly decoupled:
1. **Core Canvas Engine**: Native 480x270 retro canvas, 16x16 tile grid, 60 FPS physics loop with decoupled animations.
2. **Global Namespace Contract**: Everything attaches predictably to `window.NR` (`cfg`, `pal`, `art`, `util`, `paint`, `font`, `input`, `cam`, `fx`, `pixelVFX`, `weapons`, `audio`, `ui`, `screens`, `levels`, `enemies`, `game`).
3. **Environment Touchpoints**: `NR.art.tiles` (tile textures), `NR.levels.AREAS` (area configs and spawn pools), `NR.art.deco` (props), `NR.levels.World` (tile grid with solid/platform/hazard flags).
4. **Character & Monster Touchpoints**: `NR.custom` (operative customizer suits/presets), `NR.enemies.DEF` (enemy definitions), `NR.art.enemy` (enemy draw callbacks), `NR.weapons.byId` (weapons catalog).
5. **UI & Audio Touchpoints**: `NR.ui` (panel/button/bar), `NR.art.icon` (HUD icons), `NR.audio.play` / `NR.audio.music` (soundscape cues).
6. **Local Asset Availability**: The required PixelSRPG-Forge repository is already available locally in `scratch/PixelSRPG-Forge/`, providing ready-to-extract 16x16 dungeon tilesets, monster spritesheets, weapon icons, and UI props.

---

## 5. Verification Method

To independently verify the survey observations:
1. **Run full automated test suite**:
   ```bash
   npm test
   ```
   *Expected result*: All 16 test suites pass with code 0.
2. **Verify server & endpoints**:
   ```bash
   node test_server.js
   ```
   *Expected result*: HTTP `/health` returns `{ status: 'ok' }`, WebSocket matchmaking and custom room relays succeed.
3. **Inspect file structures**:
   - Inspect `index.html` lines 12–30 for script load order and canvas setup.
   - Inspect `assets/index-BoreHQCk.js` lines 229 (`cfg.TILE`), 3040–3180 (`bakeTiles`), 4773–4865 (`NR.audio`), 5355–5430 (`NR.weapons`), 6915–7000 (`NR.enemies.DEF`), 8231–8820 (`NR.levels.World` & `NR.levels.AREAS`), 8825–9318 (`NR.ui` & HUD).
   - Inspect `scratch/PixelSRPG-Forge/` for asset packages.
4. **Invalidation conditions**:
   - Any modification that breaks headless execution in Node (`npm test`).
   - Any asset resolution mismatch that deviates from the 16x16 pixel grid.
