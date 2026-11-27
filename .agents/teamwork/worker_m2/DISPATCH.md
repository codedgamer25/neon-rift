# DISPATCH — worker_m2

## 2026-10-31T10:25:00Z
**Mission**: Milestone M2 (Katana Weapon, Anime Kenjutsu Moveset & In-Game Weapon Switching).
**Working Directory**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m2\
**Exclusive Write Ownership**: `assets/katana-combat.js`, `assets/martial-arts.js`, `index.html`, and `public/assets/` synchronization.
**Authoritative User Request**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md
**Project Master Specification**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\orchestrator\PROJECT.md
**Technical Blueprint**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_katana\handoff.md

### Requirements & Objectives:
Implement the complete Katana weapon system and anime kenjutsu moveset:
1. **Weapon Registration & Inventory**:
   - Register `katana` in `NR.weapons.list` and `NR.weapons.byId`:
     `{ id: 'katana', name: 'RAIKIRI KATANA', dmg: 38, cd: 18, reach: 42, desc: 'ANIME KENJUTSU · THE RAIKIRI SEQUENCE' }`.
   - Set `player.owned.katana = true` in player initialization / hook, ensuring `player.weapons()` includes the katana.
   - Support seamless in-game weapon switching (`player.swap(1)` / `KeyQ`, `ShiftLeft`, `Tab`, 1-5 keys) with **zero state loss** (preserving HP, shield, energy, velocity, position).
2. **Primary 5-Hit Combo ("The Raikiri Sequence")**:
   - Sequential input timing across all 5 hits:
     - H1 (Shunrai Quick-Draw): Fast horizontal draw slash with forward lunge (`lunge: 3.2`).
     - H2 (Kesa-Giri Diagonal Cleave): Downward diagonal cleave with forward momentum (`lunge: 2.8`).
     - H3 (Kiri-Age Rising Edge): Upward slash with vertical lift (`lift: -3.4`, vertical launch).
     - H4 (Senpū-Zan Vacuum Cyclone): Full 360-degree front and back spin slash (`both: 1`, large reach).
     - H5 (Ichimonji Tenkou Ground Splitter): Overhead guillotine slam that halts horizontal movement (`vx = 0`), spawns `NR.pixelVFX.floorCracks`, `shockwaveRipple`, and directional `dustPuff`.
3. **Special Directional and Aerial Skills**:
   - **Forward/Dash Special (Shunshin Iaijutsu)**: `Forward + J` / `Dash + J`: flash-step dash slash piercing through enemies (`vx = face * 7.5`, `iframe = 14`), queuing a 12-frame delayed sheathing vacuum detonation on passed targets.
   - **Down Ground Special (Chidori Nagashi)**: Grounded `Down + J`: blade plunge into floor discharging crawling electric tendrils along floor tiles up to 64px horizontally (`NR.pixelVFX.groundLightningArc`), dealing shock damage and stun to enemies in range.
   - **Up Special (Tenkū Hishō)**: `Up + J`: rising dragon helix upward anti-air launcher (`vy = -7.0`), launching airborne targets into juggle state.
   - **Aerial Down Special (Raikou Helm Breaker)**: Airborne `Down + J`: downward aerial dive plunge (`vy = 10.5`), spiking airborne targets downward and creating seismic floor crater shockwave on landing (`floorCracks` + `shockwaveRipple` + dual `dustPuff`).
   - **Overdrive/Finisher (Kusanagi: Chidori Blade)**: `KeyL` / `special` with `energy >= 50`: multi-strike lightning zigzag dash across screen with afterimages, concluding with blade sheathe and radial shockwave.
4. **HUD & Controls Display**:
   - Update canvas HUD (`NR.ui.hud`) to display active weapon name (`RAIKIRI KATANA`), weapon icon, and contextual Kenjutsu skill bindings.
   - Update `#hint` in `index.html` to reflect weapon swap and Katana controls.
5. **Non-Invasive Architecture**:
   - Implement cleanly in `assets/katana-combat.js` (loaded via `<script src="assets/katana-combat.js"></script>` in `index.html` after `martial-arts.js`) and/or `assets/martial-arts.js`.
   - Preserve all existing martial arts styles and masteries without breaking existing tests.
6. **Verification**:
   - Create a verification script `test_m2_katana.mjs` validating weapon registration, switching, H1-H5 combo transitions, 5 special skills triggers, and HUD integration.
   - Run:
     ```bash
     node test_m2_katana.mjs
     node test_m1_ground_vfx.mjs
     node test_martial_arts.mjs
     npm test
     ```
   - Record commands and results in `handoff.md`.

DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.
