# Project: Fantasy Pixel Tactics (PixelSRPG-Forge) Integration into Neon Rift

## Architecture
- **Rendering Pipeline**: HTML5 Canvas 2D at native retro 480×270 resolution (`NR.cfg.W=480, NR.cfg.H=270`), 16×16 tile grid (`NR.cfg.TILE=16`). Integer pixel coordinate rounding ensures 100% crisp pixel art rendering without blur.
- **Server & Networking**: Express 4 static server + Node.js WebSocket Server (`server.js`) handling real-time combat synchronization and lobby management.
- **Client Module Architecture**: Modular ESM scripts registered to global `window.NR`:
  - `assets/index-BoreHQCk.js` (Core engine, loop, tilemaps, player, enemies, audio, UI)
  - `assets/operative.js` (Customizer model & skin system)
  - `assets/pixelsrpg-world.js` (Milestone 2: Area 4 / Dungeon & Town tileset integration)
  - `assets/pixelsrpg-combat.js` (Milestone 3: Hero operative skins, new monster AI, weapon/skill icons)
  - `assets/pixelsrpg-ui-audio.js` (Milestone 4: UI window frames, icon buttons, audio cue expansions)
- **Asset Pipeline**: Curated assets placed in `assets/pixelsrpg/` and mirrored to `public/assets/pixelsrpg/` during `npm run build`.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Asset Extraction & Organization | Extract curated characters, monsters, tilesets, UI, weapons/skills, audio from `scratch/PixelSRPG-Forge` to `assets/pixelsrpg/` | M1 | ORIGINAL_REQUEST §R1 |
| 2 | Clean Asset Directory Structure | Organize `assets/pixelsrpg/{characters,monsters,tilesets,ui,weapons,skills,audio}` with manifest | M1 | ORIGINAL_REQUEST §R1 |
| 3 | Sandstone Dungeon & Crypt Tilesets | Integrate 16×16 dungeon wall, floor, spike, torch, chest tiles into `NR.levels.World` | M2 | ORIGINAL_REQUEST §R2 |
| 4 | CleanCity Town / Hub Environment | Integrate modern town/cyberpunk tilesets and decor for peaceful hub/shop area | M2 | ORIGINAL_REQUEST §R2 |
| 5 | Area 4 Level Generation | Add Area 4 ("Ancient Crypt / Sandstone Ruins") to `NR.levels.AREAS` with custom stage layout | M2 | ORIGINAL_REQUEST §R2 |
| 6 | Hero Operative Presets | Add Ninja Frog, Mask Dude, Pink Man, Virtual Guy operative skin options to `NR.custom` | M3 | ORIGINAL_REQUEST §R3 |
| 7 | Fantasy Monster Archetypes | Add Bat (flyer), Ghost (caster), Slime (bouncer), Plant (spitter), Skeleton (swordsman) to `NR.enemies.DEF` | M3 | ORIGINAL_REQUEST §R3 |
| 8 | Weapon & Skill Icon Integration | Map 728 weapon icons and 1,670 skill icons to active equipment and inventory UI | M3 | ORIGINAL_REQUEST §R3 |
| 9 | Combat Animation Integration | Bind attack, hit, hurt, and death animation frames into operative and monster state machines | M3 | ORIGINAL_REQUEST §R3 |
| 10 | UI Window & Frame Integration | Integrate 192×224 GUI window frames, dialogue boxes, and styled panel borders | M4 | ORIGINAL_REQUEST §R4 |
| 11 | HUD & Menu Icon Buttons | Add pixel art Play, Pause, Sound, Settings, Close button icons to screen headers and pause menu | M4 | ORIGINAL_REQUEST §R4 |
| 12 | Audio Cues & Soundscape Overhaul | Expand procedural Web Audio synthesizer cues and audio triggers for new combat actions, monsters, UI | M4 | ORIGINAL_REQUEST §R4 |
| 13 | Regression Verification (`npm test`) | Ensure 100% pass on all 16 existing automated test suites without regressions | M5 | ORIGINAL_REQUEST §R5 |
| 14 | In-Browser Gameplay Verification | Verify that environment tiles, characters, monsters, UI, and audio play cleanly in browser | M5 | ORIGINAL_REQUEST §R5 |
| 15 | Static Build & Vercel Production Deployment | Verify `npm run build` compilation and production deployment to https://neon-rift-bice.vercel.app | M5 | ORIGINAL_REQUEST §R5 |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Asset Ingestion & Organization | Curate and extract assets from `scratch/PixelSRPG-Forge` into `assets/pixelsrpg/` | none | DONE (4,231 assets, manifest verified) |
| M2 | Environment & Map Tile Integration | Implement `assets/pixelsrpg-world.js` with Area 4 (Dungeon) and Town hub tilesets | M1 | DONE (assets/pixelsrpg-world.js, Area 4 & 5, test_pixelsrpg_world.mjs verified) |
| M3 | Characters, Monsters & Combat Animations | Implement `assets/pixelsrpg-combat.js` with operative presets, 5 monsters, weapon/skill icons | M1 | READY |
| M4 | UI & Audio Feedback Integration | Implement `assets/pixelsrpg-ui-audio.js` with GUI frames, button icons, audio cue triggers | M1, M2, M3 | PLANNED |
| M5 | Verification & Vercel Deployment | Comprehensive test suite, browser gameplay QA, production build, live deployment verification | M1, M2, M3, M4 | PLANNED |

## Interface Contracts
### `assets/pixelsrpg/manifest.json` (M1)
- Exports inventory of all ingested PNGs, relative URLs, frame counts, and dimensions.

### `NR.levels` ↔ `NR.pixelsrpg.world` (M2)
- `NR.pixelsrpg.world.init()`: Registers Area 4 ("Ancient Crypt") and Area 5 ("CleanCity Outpost") into `NR.levels.AREAS`.
- `NR.pixelsrpg.world.drawTile(ctx, tileId, x, y)`: Custom renderer for dungeon and town decorative tiles.

### `NR.enemies` / `NR.custom` ↔ `NR.pixelsrpg.combat` (M3)
- `NR.pixelsrpg.combat.HEROES`: Array of hero skins (`ninja_frog`, `mask_dude`, `pink_man`, `virtual_guy`).
- `NR.pixelsrpg.combat.MONSTERS`: Definitions for `bat`, `ghost`, `slime`, `plant`, `skeleton` conforming to `NR.enemies.DEF` contract (`w`, `h`, `hp`, `speed`, `ai(e, p, dt, world)`, `draw(ctx, e, camX, camY)`).

### `NR.ui` / `NR.audio` ↔ `NR.pixelsrpg.ui_audio` (M4)
- `NR.pixelsrpg.ui.drawWindowFrame(ctx, x, y, w, h)`: Draws 9-slice or framed pixel window.
- `NR.pixelsrpg.ui.drawIconButton(ctx, iconName, x, y, state)`: Renders HUD button.
- `NR.audio.play(cueName)`: Handles newly registered cues (`dungeon_echo`, `monster_growl`, `spell_cast`, `chest_open`).

## Code Layout
- `assets/pixelsrpg/`: Ingested asset directory (characters, monsters, tilesets, ui, weapons, audio).
- `assets/pixelsrpg-world.js`: Environment and map tile logic.
- `assets/pixelsrpg-combat.js`: Character skins, monster AI and combat animations.
- `assets/pixelsrpg-ui-audio.js`: UI window/button components and audio triggers.
- `index.html`: Script inclusion tags for the new modular game files.
- `test_pixelsrpg_integration.mjs`: Automated integration test suite.
