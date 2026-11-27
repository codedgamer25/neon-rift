# Technical Blueprint & Handoff Report: Milestone 3 (R3: Characters, Monsters & Combat Animations)

## 1. Observation

### Codebase & Architecture Inspection
1. **Character Customizer Model & Presets (`assets/operative.js`)**:
   - Lines 34-39:
     ```javascript
     const SUIT_STYLES = ['ninja', 'operative', 'exo', 'ronin', 'fighter'];
     const VISOR_STYLES = ['visor', 'oni', 'goggles', 'hood', 'cyber_eye', 'fighter'];
     const FIGHTING_STYLES = ['muay_thai', 'taekwondo', 'karate', 'wing_chun', 'capoeira', 'kenjutsu'];
     const MARTIAL_GEARS = ['wraps', 'knuckles', 'thrusters', 'sash', 'gi_vest', 'none'];
     const AURA_TYPES = ['none', 'glitch', 'sparks', 'void', 'fire'];
     ```
   - Lines 506-523: `customModel` exports `suits: SUIT_STYLES`, `presets: PRESETS`, `PRESETS: PRESETS`.
   - Lines 579-605 (`validate`): Reverts `suit` to `'operative'` if not in `SUIT_STYLES`.
   - Lines 705: Attached globally via `NR.custom = customModel`.
   - Lines 1577-1713: `OriginalPlayer.prototype.draw` wraps player rendering, delegating to `renderCustomOperativePose`, `NR.skeleton.renderSteppedPose`, or fallback `origDraw.call(this, ctx, camX, camY)`.

2. **Core Enemy Architecture (`assets/index-BoreHQCk.js` & `assets/fighters.js`)**:
   - `assets/index-BoreHQCk.js` lines 6993-7039: `NR.enemies.DEF` defines enemy archetypes (`hp`, `dmg`, `xp`, `coin`, `score`, `spd`, `hw`, `hh`, `air`, `elite`).
   - Lines 7040-7080: `Enemy` constructor initializes `this.kind = t`, `this.w = o.hw || s.w`, `this.h = o.hh || s.h`, `this.maxHp`, `this.hp`, `this.dmg`, `this.dieT`, `this.spawning`.
   - Lines 7216: In `Enemy.prototype.update`:
     `(!n.dead && s[this.kind] && s[this.kind].call(this, n, c, a, o, r, i), this.physics(), this.touch(n), this.animate());`
   - `assets/fighters.js` lines 165-245 & 1047-1160: Shows the standard pattern for registering new enemy definitions in `NR.enemies.DEF`, creating fallback mock art in `NR.art.enemy`, populating `NR.enemies.kinds`, and hooking `Enemy.prototype.update`, `Enemy.prototype.hurt`, and `Enemy.prototype.draw`.
   - `assets/pixelsrpg-world.js` line 46: Area 4 Ancient Crypt enemy spawn pool is defined as `pool: ["crawler", "heavy", "drone", "turret"]`.

3. **Curated PixelSRPG Character & Monster Assets (`assets/pixelsrpg/`)**:
   - `assets/pixelsrpg/characters/`: Contains 4 hero folders with uniform 32×32 animation sheets:
     - `ninja_frog`: `Idle` (11f, 352×32), `Run` (12f, 384×32), `Jump` (1f, 32×32), `Double Jump` (6f, 192×32), `Fall` (1f, 32×32), `Hit` (7f, 224×32), `Wall Jump` (5f, 160×32).
     - `mask_dude`: `Idle` (11f), `Run` (12f), `Jump` (1f), `Double Jump` (6f), `Fall` (1f), `Hit` (7f), `Wall Jump` (5f).
     - `pink_man`: `Idle` (11f), `Run` (12f), `Jump` (1f), `Double Jump` (6f), `Fall` (1f), `Hit` (7f), `Wall Jump` (5f).
     - `virtual_guy`: `Idle` (11f), `Run` (12f), `Jump` (1f), `Double Jump` (6f), `Fall` (1f), `Hit` (7f), `Wall Jump` (5f).
     - `vfx`: `Appearing (96x96).png` (7f, 672×96), `Desappearing (96x96).png` (7f, 672×96).
   - `assets/pixelsrpg/monsters/`: Contains 21 monster folders including:
     - `bat`: `Idle (46x30)`, `Flying (46x30)`, `Ceiling In (46x30)`, `Ceiling Out (46x30)`, `Hit (46x30)`.
     - `ghost`: `Idle (44x30)`, `Appear (44x30)`, `Desappear (44x30)`, `Hit (44x30)`, `Gost Particles (48x16)`.
     - `slime`: `Idle-Run (44x30)`, `Hit (44x30)`, `Particles (62x16)`.
     - `plant`: `Idle (44x42)`, `Attack (44x42)`, `Hit (44x42)`, `Bullet.png`, `Bullet Pieces.png`.
     - `skull` / `skeletons`: `Hit (52x54)`, `Idle 1 (52x54)`, `Idle 2 (52x54)`, `Hit Wall (52x54)`.

4. **Weapons & Skill Icons**:
   - `assets/pixelsrpg/weapons/`: 728 weapon icons (`001.png` - `727.png`), ~32×32 or 35×35.
   - `assets/pixelsrpg/skills/`: 1,670 skill icons (`0001.png` - `1670.png`), 32×32.
   - `assets/index-BoreHQCk.js` lines 2710-2716 & 9151: Active weapon icons are indexed in `NR.art.wpn[m.id]` and rendered directly in the HUD via `s.drawImage(f.wpn[m.id], ...)`.
   - `assets/index-BoreHQCk.js` lines 5533-5536: Weapons are registered in `NR.weapons.list` and `NR.weapons.byId`.

5. **Test Baseline**:
   - Executed `npm test`: 16 out of 16 existing test suites pass with 0 errors (100% green baseline).

---

## 2. Logic Chain

1. **Seamless Hero Customization Integration**:
   - By appending `'ninja_frog'`, `'mask_dude'`, `'pink_man'`, and `'virtual_guy'` to `NR.custom.suits` and `SUIT_STYLES`, `customModel.validate()` will accept them without resetting to default.
   - Adding corresponding preset objects into `NR.custom.presets` and `NR.custom.PRESETS` enables 1-click selection in the operative customizer menu and PvP duel rosters.
   - In `Player.prototype.draw`, when `this.custom && ['ninja_frog', 'mask_dude', 'pink_man', 'virtual_guy'].includes(this.custom.suit)`, the renderer checks the player's locomotion and action states (`idle`, `run`, `jump`, `fall`, `double_jump`, `wall_jump`, `hurt`/`hit`, `attack`, `die`) and renders the corresponding 32×32 sprite with integer-rounded camera coordinates and horizontal flipping for facing direction.

2. **Monster Archetype Registration & AI Hooking**:
   - Registering `bat`, `ghost`, `slime`, `slime_small`, `plant`, `skeleton` in `NR.enemies.DEF` with distinct mechanical parameters (`hw`, `hh`, `hp`, `dmg`, `spd`, `air`, `score`, `xp`) establishes their hitbox, health, and tier scaling in the engine.
   - Creating initial mock baked art in `NR.art.enemy[kind]` ensures that `new Enemy(kind, x, y)` never crashes in headless test runners or before network images load.
   - In `Enemy.prototype.update`, intercepting these 5 kinds executes their distinctive AI routines:
     - **Bat**: Ceiling perch / dive-bomb swoop towards player with high-speed quadratic recovery arc.
     - **Ghost**: Sinusoidal floating, disappearing fade-out, repositioning teleport behind player, appearing fade-in, and void orb projectile fire.
     - **Slime**: Squash windup, high parabolic hop towards player, impact shockwave, and splitting into 2 `slime_small` entities upon death.
     - **Plant**: Rooted sentry, sensing horizontal range, jaw unhinge tell, and 3-round burst of parabolic acid seeds.
     - **Skeleton**: Shield guard stance with 75% frontal damage mitigation, metallic clink spark VFX, followed by a lunging counter-slash.
   - Appending `["bat", "ghost", "slime", "plant", "skeleton"]` to `NR.levels.AREAS[4].pool` populates the Sandstone Crypt dungeon with authentic fantasy monsters.

3. **Dual-Mode Rendering Architecture (Headless + Browser)**:
   - *Mode A: Procedural Canvas Fallback*: Immediately creates 100% crisp procedural canvas sprites for each hero and monster. This guarantees instant headless execution in Node.js test environments (`test_pixelsrpg_combat.mjs`, `npm test`) with zero network dependencies.
   - *Mode B: Progressive Browser Sprite Slicing*: When running in a browser with DOM `Image`, asynchronously loads PNG sprite sheets from `assets/pixelsrpg/characters/` and `assets/pixelsrpg/monsters/`, slices each frame onto an offscreen canvas matching the sheet's `frameWidth` and `frameHeight`, and seamlessly hot-swaps the runtime animation frames.

4. **Weapons & Skill Icons**:
   - `NR.art.wpn` entries are mapped to authentic 32×32 PixelSRPG weapon icons (`weapons/001.png`, `weapons/065.png`, `weapons/069.png`, `weapons/078.png`, `weapons/080.png`).
   - Fantasy weapons (`katana`, `warhammer`, `staff`, `bow`) are registered in `NR.weapons.byId` and `NR.weapons.list`.
   - Skill icons from `assets/pixelsrpg/skills/` are cataloged and linked to martial arts fighting styles (`muay_thai`, `taekwondo`, `karate`, `wing_chun`, `capoeira`, `kenjutsu`) through `NR.pixelsrpg.combat.getSkillIcon(styleId)`.

5. **Combat VFX & Juice Hooks**:
   - White hit flashes (`flashT = 8`), hurt frame triggering, and particle bursts on both player and monsters.
   - Appearing/Desappearing 96×96 VFX hooked into spawn and death states.
   - Strict `Math.round()` on all render offsets and draw operations to eliminate pixel jitter and blur.

6. **Safety & Zero-Regression**:
   - All 16 existing test suites in `npm test` are maintained intact.
   - The new module `assets/pixelsrpg-combat.js` is self-contained, idempotent, and non-destructive to existing enemy types or operative customizer styles.
   - `index.html` receives `<script type="module" crossorigin src="./assets/pixelsrpg-combat.js"></script>` right after `assets/pixelsrpg-world.js`.

---

## 3. Caveats

1. **Headless Canvas Mocking**: In Node.js testing, the mock canvas context does not decode real PNG buffers. Procedural fallback baking is essential and must accurately populate sprite dimensions (`w`, `h`), anchor points (`ox`, `oy`), and frames array (`f`).
2. **Animation Frame Timing**: Heroes have different frame counts per action (e.g. Idle 11f, Run 12f, Double Jump 6f, Hit 7f). The animation ticker must calculate `frame = Math.floor(tick / speed) % frameCount` dynamically per action rather than assuming fixed 4-frame cycles.
3. **Slime Splitting Entity Limit**: To prevent infinite recursion, `slime_small` entities must have `isMini: true` and cannot split again upon death.

---

## 4. Conclusion & Concrete Blueprint

### Module Architecture: `assets/pixelsrpg-combat.js`
The implementation must be structured into 7 modular sections:

```
assets/pixelsrpg-combat.js
├── 1. Namespace & Dual-Mode Canvas Utilities (createCanvas, bakeFrame, sliceSheet)
├── 2. Hero Operative Presets & Sprite System (ninja_frog, mask_dude, pink_man, virtual_guy)
├── 3. Player Prototype Draw & Animation Hook (locomotion, double jump, wall jump, hit, attack)
├── 4. Monster Archetypes & AI State Machines (bat, ghost, slime, plant, skeleton)
├── 5. Area 4 Spawn Pool & Enemy Kinds Registration
├── 6. Weapon & Skill Icon Catalog (NR.art.wpn & NR.pixelsrpg.combat.skills)
└── 7. Browser Progressive Asset Loader & Auto-Init Loop
```

#### Detailed Specification:

1. **Hero Operative Presets in `NR.custom`**:
   - Add suits to `NR.custom.suits`:
     `['ninja_frog', 'mask_dude', 'pink_man', 'virtual_guy']`
   - Add presets to `NR.custom.presets` and `NR.custom.PRESETS`:
     - **Ninja Frog**: `suit: 'ninja_frog'`, `skinTone: '#10b981'`, `hairColor: '#047857'`, `clothingColor: '#fde047'`, `primaryColor: '#10b981'`, `secondaryColor: '#fde047'`, `glowColor: '#34d399'`, `fightingStyle: 'wing_chun'`, `martialGear: 'wraps'`, `callSign: 'FROG-01'`, `title: 'RIFT SHINOBI'`.
     - **Mask Dude**: `suit: 'mask_dude'`, `skinTone: '#f9fafb'`, `hairColor: '#111827'`, `clothingColor: '#1f2937'`, `primaryColor: '#ffffff'`, `secondaryColor: '#1f2937'`, `glowColor: '#ff007f'`, `fightingStyle: 'kenjutsu'`, `martialGear: 'sash'`, `callSign: 'MASK-07'`, `title: 'VOID ASSASSIN'`.
     - **Pink Man**: `suit: 'pink_man'`, `skinTone: '#ec4899'`, `hairColor: '#be185d'`, `clothingColor: '#831843'`, `primaryColor: '#ec4899'`, `secondaryColor: '#be185d'`, `glowColor: '#f472b6'`, `fightingStyle: 'taekwondo'`, `martialGear: 'thrusters'`, `callSign: 'PINK-44'`, `title: 'NEON STRIKER'`.
     - **Virtual Guy**: `suit: 'virtual_guy'`, `skinTone: '#e4b467'`, `hairColor: '#1e3a8a'`, `clothingColor: '#3b82f6'`, `primaryColor: '#00f0ff'`, `secondaryColor: '#3b82f6'`, `glowColor: '#fbbf24'`, `fightingStyle: 'karate'`, `martialGear: 'knuckles'`, `callSign: 'VR-99'`, `title: 'CYBER OPERATIVE'`.

2. **Monster Archetypes in `NR.enemies.DEF`**:
   - `bat`: `hp: 26, dmg: 12, xp: 12, coin: 2, score: 90, spd: 2.2, air: 1, hw: 16, hh: 12, isMonster: true`
   - `ghost`: `hp: 34, dmg: 16, xp: 18, coin: 2, score: 120, spd: 1.2, air: 1, hw: 16, hh: 18, isMonster: true`
   - `slime`: `hp: 38, dmg: 14, xp: 14, coin: 2, score: 85, spd: 1.8, air: 0, hw: 16, hh: 14, isMonster: true`
   - `slime_small`: `hp: 14, dmg: 7, xp: 6, coin: 1, score: 40, spd: 2.2, air: 0, hw: 10, hh: 8, isMonster: true, isMini: true`
   - `plant`: `hp: 45, dmg: 15, xp: 15, coin: 2, score: 95, spd: 0, air: 0, fixed: 1, hw: 18, hh: 24, isMonster: true`
   - `skeleton`: `hp: 65, dmg: 18, xp: 25, coin: 3, score: 160, spd: 1.5, air: 0, hw: 16, hh: 22, isMonster: true, isSkeleton: true`

3. **Monster AI Implementations**:
   - Hooked inside `Enemy.prototype.update`:
     - **Bat AI**: Swoop dive-bomb state machine (`hover` -> `dive` -> `climb` -> `cooldown`).
     - **Ghost AI**: Teleport fade-out, position swap behind player, fade-in, homing projectile shot.
     - **Slime AI**: Squash preparation, jumping trajectory (`vy = -4.8, vx = face * 2.6`), ground landing damage, on-death split creating 2 `slime_small`.
     - **Plant AI**: Line-of-sight check, mouth opening tell, 3-seed parabolic spit burst.
     - **Skeleton AI**: Shield guarding state with 75% damage reduction, parry spark VFX, lunging 2-hit counter slash.

4. **Area 4 Dungeon Spawn Pool**:
   - Update `NR.levels.AREAS[4].pool` to:
     `["crawler", "heavy", "drone", "bat", "ghost", "slime", "plant", "skeleton"]`

5. **Weapon & Skill Icons**:
   - Integrate 32×32 icons into `NR.art.wpn` for `pistol`, `laser`, `shotgun`, `rocket`, `blade`.
   - Register `katana`, `warhammer`, `staff`, `bow` in `NR.weapons.byId` and `NR.weapons.list`.
   - Register skill icons for `muay_thai`, `taekwondo`, `karate`, `wing_chun`, `capoeira`, `kenjutsu` in `NR.pixelsrpg.combat.skills`.

6. **Script Tag in `index.html`**:
   - Add `<script type="module" crossorigin src="./assets/pixelsrpg-combat.js"></script>` immediately following line 14 (`pixelsrpg-world.js`).

---

## 5. Verification Method

### Test Plan: `test_pixelsrpg_combat.mjs`
A dedicated automated test suite verifying 10 comprehensive stages:

1. **Stage 1**: Module existence and API export validation (`NR.pixelsrpg.combat`).
2. **Stage 2**: Hero Operative presets and suit validation (`ninja_frog`, `mask_dude`, `pink_man`, `virtual_guy` in `NR.custom.suits` and `NR.custom.presets`).
3. **Stage 3**: Hero Operative sprite animation frames and procedural fallback rendering.
4. **Stage 4**: Monster definitions in `NR.enemies.DEF` (`bat`, `ghost`, `slime`, `plant`, `skeleton`).
5. **Stage 5**: Bat AI ceiling perch & swoop dive-bomb physics.
6. **Stage 6**: Ghost AI hover, teleportation fade, and void projectile attack.
7. **Stage 7**: Slime AI hopping trajectory, squash & stretch, and splitting into mini-slimes on death.
8. **Stage 8**: Plant AI stationary sentry behavior, jaw unhinge tell, and parabolic acid spit.
9. **Stage 9**: Skeleton AI shield guarding, 75% frontal damage mitigation, clink VFX, and counter-slash.
10. **Stage 10**: Weapon icons in `NR.art.wpn`, fantasy weapon registrations in `NR.weapons.byId`, and skill icon mappings.

### Verification Execution Commands:
```bash
# 1. Run Milestone 3 Combat Test Suite
node test_pixelsrpg_combat.mjs

# 2. Run Milestone 2 World Test Suite (regression check)
node test_pixelsrpg_world.mjs

# 3. Run full master test suite (all 16 existing tests)
npm test

# 4. Verify static build compilation
npm run build
```

### Invalidation Conditions:
- Any failure in `npm test` across the 16 existing test suites.
- Missing hero suits or preset validation errors in `NR.custom`.
- Unhandled enemy kinds throwing `TypeError` during enemy instantiation or simulation.
- Non-integer coordinate draw calls causing sprite blur or sub-pixel seam tearing.
