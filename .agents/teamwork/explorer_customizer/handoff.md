# Handoff Report: Operative Customizer & Human Martial Fighter Investigation

## 1. Observation

### 1.1 Architecture & Codebase Entry Points
- **Customizer Model & UI**: Located in `assets/operative.js` (lines 1–2781). Hooked into `window.NR` as `NR.custom` (line 512).
- **Storage**: Key `'neonrift.v1.custom'` in `localStorage` (`assets/operative.js:21, 359, 383`).
- **Screen Registration**: Registered into `NR.screens.map.operative` via `createOperativeScreen()` (`assets/operative.js:2288`).
- **Main Menu Integration**: `assets/operative.js:2300` adds the `'OPERATIVE ARMORY'` tile navigating to `NR.game.go('operative')`.
- **Existing Default Configuration** (`assets/operative.js:111–127`):
  ```javascript
  const DEFAULT_CUSTOM = {
    suit: 'operative',
    visor: 'visor',
    fightingStyle: 'muay_thai',
    martialGear: 'wraps',
    primaryColor: '#00f0ff',
    secondaryColor: '#ff007f',
    glowColor: '#00f0ff',
    aura: 'none',
    stats: { speed: 3, blade: 4, shield: 3 },
    callSign: 'OPERATIVE-7',
    title: 'CYBER SHINOBI'
  };
  ```
- **Existing Suits & Visors**:
  - `SUIT_STYLES = ['ninja', 'operative', 'exo', 'ronin']` (`assets/operative.js:34`).
  - `VISOR_STYLES = ['visor', 'oni', 'goggles', 'hood', 'cyber_eye']` (`assets/operative.js:35`).

### 1.2 Sprite Generation & Procedural Pixel Drawing System
- **Pixel Pipeline**: 100% procedural canvas drawing using `NR.paint` primitives (`assets/operative.js:468–508` and `assets/index-BoreHQCk.js:1780–1808`):
  - Canvas frame dimensions: `40px x 34px`, anchor `{ ox: 21, oy: 33 }`.
  - Poses defined in `NR.art.player.pose`: `idle`, `run`, `attack`, `attack2`, `attack3`, `spin`, `sweep`, `airslash`, `dive`, `hurt`, `die`, `dodge`.
  - `NR.custom.rebake()` loops through all poses, calls `renderCustomOperativePose(ctx, poseData, customModel.data, theme)`, outlines with `paint.outline(canvas, theme.priD, 1)`, and stores frames into `NR.art.player[anim]`.
- **Anatomical Skeleton & Body Anchor Points** (`assets/operative.js:521–630`):
  - Hip: `(hipX, hipY) = (20 + (pose.hx || 0), 21 + (pose.hy || 0))`
  - Torso angle: `torsoAngle = pose.ta == null ? -Math.PI / 2 : pose.ta`
  - Chest: `(chestX, chestY) = (hipX + Math.cos(torsoAngle) * 8, hipY + Math.sin(torsoAngle) * 8)`
  - Head: `(headX, headY) = (chestX + Math.cos(torsoAngle + (pose.ha || 0)) * 5.5, chestY + Math.sin(torsoAngle + (pose.ha || 0)) * 5.5)`
  - Limbs rendered using `paint.limb`:
    - Back Arm: upper arm length 5, forearm length 5, width 3 / 2.
    - Back Leg: thigh length 6, calf length 6, width 4 / 3.
    - Front Leg: thigh length 6, calf length 6, width 4 / 3.
    - Front Arm: upper arm length 5, forearm length 5, width 3 / 2.
  - Torso: `drawSuitTorso(ctx, rx, ry, ax, ay, suit, theme)` (`assets/operative.js:883–928`).
  - Head: `drawCustomHead(ctx, rx, ry, angle, visor, theme)` (`assets/operative.js:931–1015`).
  - Cape/Scarf: `drawSuitCape(ctx, hipX, hipY, tail, suit, theme)` (`assets/operative.js:530`).

### 1.3 Reference Character Inspection Results
Inspected image at `C:/Users/HP/.gemini/antigravity/brain/9a719cdd-56ff-434c-ae74-8975ced8cd1f/.user_uploaded/media_1793343407038_93b8521a.png`:
- Dimensions: 384x384 (4x upscale of 96x96 sprite sheet containing a 2x2 grid of 48x48 character frames).
- **Exact Extracted Palette**:
  - **Skin Tone**: Warm Peach `#e4b467` / `#e6b568`, shadow `#b37b52`, deep shadow/crease `#7b4a47`.
  - **Hair Color**: Dark Brown `#3a312d` / `#382e2d`, shadow `#151519`, highlight `#614931`.
  - **Hair Style**: Tousled / spiky martial artist hair with upward-angled locks and forehead fringe.
  - **Eye Color**: Olive / Emerald Green irises `#748603` / `#768508` / `#233608` with white reflection `#ffffff` at pixel coordinates `x=96..111, y=64..71`.
  - **Shorts / Clothing Color**: Earth brown martial shorts `#614931` / `#4e3f29` with waistband.
  - **Torso**: 100% bare athletic torso with pectoral / abdominal shading, no suit armor or cape.

### 1.4 Customizer UI & Screen Layout
- Screen dimension: `480 x 270`.
- Left Pod (`assets/operative.js:1666–1858`):
  - Holographic pod: `podX = 12, podY = 32, podW = 166, podH = 224`.
  - Live animated preview rendered at 2.4x scale (`ctx.scale(2.4, 2.4)`).
  - State machine toggles `idle` -> `slash` (4-hit martial combo) -> `dash`.
- Right Menu Panel (`assets/operative.js:1860–2124`):
  - Panel bounds: `menuX = 186, menuY = 32, menuW = 282, menuH = 224`.
  - Currently contains 15 rows hardcoded without scrolling (`totalRows = 15`).
  - Total vertical space available inside panel is 224px. Adding new rows without a scroll offset causes options to overflow the bottom of the screen.

### 1.5 Test Baseline Verification
- Current test suite in `package.json`:
  `node test_server.js && node test_operative.mjs && node test_bosses_and_pvp.mjs && node test_martial_arts.mjs && node test_mastery.mjs && node test_dojo_pvp_modes.mjs && node test_guard_fighters.mjs && node test_anatomy.mjs`
- Baseline run confirmed: All 8 test suites passed 100% with exit code 0.
- `test_operative.mjs` verifies `custom.load()`, `custom.save()`, stat point allocation limits (0..5, max 10), screen lifecycle (`enter`, `update`, `draw`), `Player` attribute application (`speedMul`, `meleeMul`, `bladeReach`, `maxShield`), and `custom.rebake()`.

---

## 2. Logic Chain

1. **Preset & Archetype Architecture**:
   - The original request requires adding a selectable preset matching the reference human fighter (bare torso, brown martial shorts, tousled spiky dark-brown hair, green eyes, warm peach skin) while keeping existing default sprites intact.
   - We define a `PRESETS` array in `customModel`:
     1. `CYBER OPERATIVE` (default suit: `'operative'`, visor: `'visor'`, etc.)
     2. `HUMAN FIGHTER` (reference human fighter: suit: `'fighter'`, visor: `'fighter'`, skinTone: `'#e4b467'`, hairStyle: `'tousled'`, hairColor: `'#3a312d'`, eyeColor: `'#748603'`, clothingColor: `'#614931'`)
     3. `SHADOW NINJA` (suit: `'ninja'`, visor: `'hood'`)
     4. `EXO TITAN` (suit: `'exo'`, visor: `'oni'`)
     5. `RONIN BLADE` (suit: `'ronin'`, visor: `'cyber_eye'`)
   - We extend `SUIT_STYLES = ['operative', 'ninja', 'exo', 'ronin', 'fighter']` and `VISOR_STYLES = ['visor', 'oni', 'goggles', 'hood', 'cyber_eye', 'fighter']`.
   - When the user selects the `HUMAN FIGHTER` preset, `customModel.data` is populated with the reference attributes, saved, rebaked, and displayed immediately in the live animated preview.

2. **Granular Customization Options**:
   - For the fighter archetype, granular controls are exposed in the customization screen:
     - `SKIN TONE`: Palette includes `#e4b467` (Warm Peach - Reference), `#f5cb98` (Fair), `#d99757` (Golden Tan), `#9c613b` (Deep Bronze), `#5a3825` (Cocoa), `#8c9a6b` (Cyber Olive).
     - `HAIR STYLE`: `['tousled', 'spiky', 'ponytail', 'crew', 'bald']` (`tousled` matches reference).
     - `HAIR COLOR`: Palette includes `#3a312d` (Dark Brown - Reference), `#181518` (Raven Black), `#6b4226` (Chestnut), `#e6be58` (Blonde), `#a82424` (Crimson), `#e0e4f0` (Silver), `#00f0ff` (Cyan Neon).
     - `EYE COLOR`: Palette includes `#748603` (Emerald Green - Reference), `#00ff88` (Vivid Green), `#ffbe00` (Amber Gold), `#00c0ff` (Sky Blue), `#ff2a4b` (Crimson), `#b038ff` (Violet), `#ffffff` (White).
     - `SHORTS COLOR`: Palette includes `#614931` (Martial Brown - Reference), `#1a1a24` (Shadow Black), `#8a1824` (Crimson), `#1a2640` (Navy), `#223820` (Forest Green), `#e8e4f4` (White), `#0088aa` (Cyber Cyan).

3. **Procedural Rendering Implementation for Fighter**:
   - In `renderCustomOperativePose(ctx, pose, custom, theme)`:
     - When `custom.suit === 'fighter'`:
       - **drawSuitCape**: Skipped (bare back, no trenchcoat/cape).
       - **Back Arm**: Rendered with shaded bare skin (`adjustColor(skinTone, -0.25)`).
       - **Back Leg**: Thigh rendered with brown shorts (`adjustColor(clothingColor, -0.25)`), knee & calf in shaded skin (`adjustColor(skinTone, -0.25)`).
       - **Torso (`drawSuitTorso`)**: Renders athletic bare chest with pectoral definition and abdominal six-pack shading in `skinToneD`, with brown martial shorts waistband at hips.
       - **Front Leg**: Thigh rendered in `clothingColor`, hem highlight, knee & calf in bare `skinTone`.
       - **Front Arm**: Rendered in bare `skinTone` with bicep highlight in `skinToneL`.
       - **Head & Face (`drawCustomHead`)**:
         - Head base and jaw rendered in `skinTone`.
         - Eyes rendered with `#ffffff` sclera, `eyeColor` iris, dark pupil, and glint.
         - Hair rendered according to `hairStyle` and `hairColor`:
           - `tousled`: Layered upward spikes on crown and back, with fine bangs across forehead.
           - `spiky`: Sharp angular anime spikes.
           - `ponytail`: Slicked back with hair tie and trailing tuft.
           - `crew`: Short clean buzz following skull contour.
           - `bald`: Smooth scalp with subtle shading.
       - **Martial Gear**: If `wraps` is selected, forearm and ankle wraps overlay in white/neon without obscuring the bare torso.

4. **UI Dynamic Row List & Viewport Scrolling**:
   - Dynamic rows list:
     - Row 0: `PRESET` (`OPERATIVE`, `HUMAN FIGHTER`, `NINJA`, `EXO`, `RONIN`, `CUSTOM`).
     - If preset/suit is `fighter`: Rows 1–6 display `ARCHETYPE`, `SKIN TONE`, `HAIR STYLE`, `HAIR COLOR`, `EYE COLOR`, `SHORTS COLOR`.
     - If preset/suit is operative: Rows 1–5 display `SUIT STYLE`, `VISOR / HEAD`, `PRIMARY NEON`, `SECONDARY NEON`, `AURA TRAIL`.
     - Followed by `FIGHTING STYLE`, `MOVE LIST`, `MARTIAL GEAR`, `STATS (Speed, Blade, Shield)`, `CALL-SIGN`, `TITLE`, `SAVE & DEPLOY`, `BACK`.
   - Scroll Viewport:
     - Implement `scrollOffset` with `maxVisible = 13` rows.
     - Automatically scroll when navigating via `Up` / `Down` arrows or clicking, ensuring row selection is always visible and perfectly contained within `menuH = 224`.

5. **Double Jump Integration (R2)**:
   - In `assets/operative.js`, `hookPlayer()` already intercepts `NR.Player`.
   - By enhancing `Player.prototype.land` and `Player.prototype.tick` (or jumping logic):
     - `this.jumpCount = 0` on ground / `land()`.
     - Initial ground jump increments `this.jumpCount = 1`.
     - While airborne (`!this.onGround && this.coyote <= 0`), if `inp.hit('jump')` and `this.jumpCount === 1`:
       - Trigger double jump: reset vertical velocity `this.vy = -5.8` (or engine jump impulse `i`), play audio `e.audio.play('jump')`, emit jump particles `e.fx.dir` / `e.fx.spark`, and set `this.jumpCount = 2`.
       - Subsequent jump presses while airborne are ignored (`this.jumpCount >= 2`), enforcing exactly 2 jumps per airborne sequence.
     - Resetting on landing (`land()`) re-arms the double jump for the next jump.
     - Because all modes (Platforming levels, Dojo, PvP local player) instantiate `NR.Player`, this mechanic is 100% universal across all modes.

---

## 3. Caveats

- **Existing Tests**: Existing tests in `test_operative.mjs` verify `suit: 'operative'` by default. The default in `DEFAULT_CUSTOM` must remain `suit: 'operative'` and `visor: 'visor'` so existing suites pass without modification.
- **Anatomy & Guard Hooks**: `assets/anatomy.js` and `assets/guard.js` hook `NR.custom.renderPose`. By updating `renderCustomOperativePose` directly, anatomical KO collapses, guard poses, and slips will automatically inherit the human fighter appearance without needing changes to `assets/anatomy.js` or `assets/guard.js`.
- **PvP Network Packet**: `assets/pvp-arena.js` transmits `custom: { suit, visor, primaryColor, secondaryColor, ... }`. Including `skinTone, hairStyle, hairColor, eyeColor, clothingColor` in the custom model ensures full synchronization in multiplayer arena matches.

---

## 4. Conclusion & Implementation Strategy

### Recommended Implementation Steps:
1. **Extend `assets/operative.js` Data Model**:
   - Add `PRESETS` array with `HUMAN FIGHTER` and cyber presets.
   - Add `skinTone`, `hairStyle`, `hairColor`, `eyeColor`, `clothingColor` to `DEFAULT_CUSTOM`, `customModel.validate()`, and storage load/save.
   - Add `'fighter'` to `SUIT_STYLES` and `VISOR_STYLES`.
2. **Implement Procedural Fighter Rendering**:
   - Update `drawSuitCape` to skip for `'fighter'`.
   - Update `drawSuitTorso` to render muscular bare torso and brown shorts when `suit === 'fighter'`.
   - Update `drawCustomHead` to render peach face, expressive green eyes, and styled hair (tousled/spiky).
   - Update arm and leg limbs to render bare skin and shorts for `'fighter'`.
3. **Enhance Operative Screen (`createOperativeScreen`)**:
   - Add `PRESET` selector row.
   - Conditionally display granular customization rows for `HUMAN FIGHTER` (`SKIN TONE`, `HAIR STYLE`, `HAIR COLOR`, `EYE COLOR`, `SHORTS COLOR`).
   - Implement vertical scroll viewport so the menu stays strictly within bounds.
4. **Implement Universal Double Jump**:
   - In `hookPlayer()`, attach `jumpCount` state machine to `Player.prototype.tick` and `Player.prototype.land`.
   - Allow exactly one mid-air jump when airborne after the initial jump.
5. **Add Automated Test Coverage**:
   - Add unit tests in `test_operative.mjs` (or a dedicated test file) asserting `human_fighter` preset selection, granular customization updates, persistence, rebake, and double-jump state transitions (0 -> 1 -> 2 -> exhausted until land).
   - Ensure all 8 test suites pass cleanly under `npm test`.

---

## 5. Verification Method

To independently verify the implementation:
1. **Run Full Test Suite**:
   ```bash
   npm test
   ```
   All test suites (including `test_operative.mjs`) must pass with 0 errors.

2. **Run Operative Test Directly**:
   ```bash
   node test_operative.mjs
   ```

3. **Verify Custom Operative in Browser**:
   - Open `index.html` in browser.
   - Navigate to Main Menu -> `OPERATIVE ARMORY`.
   - Verify `PRESET` row displays `HUMAN FIGHTER`.
   - Verify live animated preview displays bare torso, brown martial shorts, tousled dark-brown hair, and green eyes.
   - Adjust skin tone, hair style, hair color, eye color, and shorts color; verify live preview updates immediately.
   - Save & Deploy; verify character appears in game with bare torso fighter sprite.
   - Jump while airborne; verify double jump triggers with jump sound and particle FX.
