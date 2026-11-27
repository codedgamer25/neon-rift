# DISPATCH — worker_m3

## 2026-10-31T10:48:00Z
**Mission**: Milestone M3 (Automated Test Suite Harmonization & Verification).
**Working Directory**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m3\
**Exclusive Write Ownership**: `test_katana_combat_and_vfx.mjs`, `package.json`
**Authoritative User Request**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md
**Project Master Specification**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\orchestrator\PROJECT.md
**Technical Blueprint**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_combat_test\handoff.md

### Requirements & Objectives:
1. **Create `test_katana_combat_and_vfx.mjs`**:
   Implement a comprehensive 7-stage automated test suite covering all Katana combat mechanics and ground visual effects:
   - **Stage 1 (Setup)**: Headless mock DOM and canvas 2D context tracking all `drawCalls` (`fillRect`, `strokeRect`, `drawImage`, etc.). Sequentially load `assets/index-BoreHQCk.js`, `assets/operative.js`, `assets/martial-arts.js`, `assets/pixel-vfx.js`, and `assets/katana-combat.js`.
   - **Stage 2 (Katana Weapon Registration)**: Assert `NR.weapons.byId.katana` exists, has `name === 'RAIKIRI KATANA'`, `dmg >= 35`, `reach >= 36`, and appears in `NR.weapons.list`.
   - **Stage 3 (Weapon Switching & Zero State Loss)**: Assert `player.owned.katana === true`, `player.swap(1)` cycles to katana and back to ranged weapons, preserving HP, shield, energy, velocity, and position. Verify `KeyQ`, `ShiftLeft`, `Tab`, and number keys 1-5.
   - **Stage 4 (Primary 5-Hit Combo - The Raikiri Sequence)**: Sequentially trigger `player.startAttack()` across H1 through H5:
     - H1 (Shunrai Quick-Draw, lunge > 0)
     - H2 (Kesa-Giri Diagonal Cleave, forward momentum)
     - H3 (Kiri-Age Rising Edge, vertical lift < 0, upknock)
     - H4 (Senpū-Zan Vacuum Cyclone, full 360° spin, both: 1, large reach)
     - H5 (Ichimonji Tenkou Ground Splitter, vx === 0, stop, spawns floor cracks, elliptical shockwave, and dust plumes)
     - Validate link timing windows and state transitions.
   - **Stage 5 (Special Directional & Aerial Skills)**:
     - Forward/Dash Special (*Shunshin Iaijutsu*): high forward velocity (`vx >= 7.0`), iframe, queues 12-frame delayed vacuum detonation.
     - Down Ground Special (*Chidori Nagashi*): blade plunge into floor, discharges crawling electric tendrils up to 64px horizontally along floor tiles, deals shock damage and stun.
     - Up Special (*Tenkū Hishō*): anti-air launcher (`vy <= -6.0`), launches target into juggle state.
     - Aerial Down Special (*Raikou Helm Breaker*): downward aerial dive plunge (`vy >= 8.0`), spikes targets down, landing triggers seismic crater shockwave.
     - Overdrive (*Kusanagi: Chidori Blade*): requires 50 energy, multi-strike lightning zigzag dash across screen, concludes with radial shockwave.
   - **Stage 6 (Ground VFX Event Generation & Pixel Integrity)**:
     - Assert `NR.pixelVFX.pools.floorCracks` and `pools.groundLightning` exist with 32 items.
     - Assert directional `dustPuff` ejected opposite to lunge direction.
     - Assert `floorCracks` decals snap to floor elevation, exhibit 3-phase shading, and Bayer 4x4 matrix dither dissipation.
     - Assert `groundLightningArc` tracks floor elevation up to 64px and emits upward shock tendrils.
     - Assert `shockwaveRipple` has strict `0.65y` vertical aspect ratio and Bayer 4x4 dithered rim.
     - Assert 100% of mock canvas draw calls use strict integer coordinates (`Number.isInteger(call.x)` and `Number.isInteger(call.y)`).
   - **Stage 7 (HUD & Controls Display)**:
     - Assert `NR.ui.hud` renders `RAIKIRI KATANA` and active Kenjutsu skill bindings hint without throwing errors.
2. **Update `package.json`**:
   - Add `node test_katana_combat_and_vfx.mjs` to the `"test"` script.
   - Add `"test:katana": "node test_katana_combat_and_vfx.mjs"`.
3. **Run Full Verification**:
   - Execute `node test_katana_combat_and_vfx.mjs` and `npm test`.
   - Ensure 100% passing across all 14 test suites with zero errors.
   - Record commands and output in `handoff.md`.

DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.
