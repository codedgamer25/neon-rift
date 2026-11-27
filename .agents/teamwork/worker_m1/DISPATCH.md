# DISPATCH — worker_m1

## 2026-10-31T10:07:00Z
**Mission**: Milestone M1 (Implement Combat Ground Visual Effects System).
**Working Directory**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m1\
**Exclusive Write Ownership**: `assets/pixel-vfx.js`, `public/assets/pixel-vfx.js`
**Authoritative User Request**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md
**Project Master Specification**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\orchestrator\PROJECT.md
**Technical Blueprint**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_vfx\handoff.md
**Domain Skill**: C:\Users\HP\.gemini\config\skills\pixelfx\SKILL.md

### Requirements & Objectives:
Implement procedural combat ground visual effects in `assets/pixel-vfx.js` (and sync to `public/assets/pixel-vfx.js`):
1. **Pre-allocated Object Pools**: Add `pools.floorCracks = new Array(32)` and `pools.groundLightning = new Array(32)`. Ensure zero garbage collection allocations at 60 FPS and that `pixelVFX.clear()` properly resets them.
2. **Directional Ground Dust Plumes (`dustPuff`)**:
   - Extend `dustPuff(x, y, facing, vx, count = 5, speed = 1.0)`.
   - Eject opposite to lunge direction on forward dashes and strikes (`dir = -(Math.sign(vx || facing || 1))`).
   - Spawn dual lateral bursts on heavy overhead slams and plunge landings.
3. **Stone & Neon Floor Crack Decals (`floorCracks`)**:
   - Signature: `floorCracks: function(x, y, width = 48, maxLife = 90, coreCol, glowCol)`.
   - Snap Y position to floor elevation using `isSolidAt(x, y)` / `world.groundY()`.
   - Generate procedural trench and 3-5 jagged diagonal branch fissures.
   - 3-Phase Shading:
     - Phase 1 (0-20% life): Superheated white-hot energy core (`PAL.wht`) with neon glow border (`PAL.cy`).
     - Phase 2 (20-70% life): Fading neon glow core framed by dark fractured stone fissure trenches (`PAL.gry3`/`PAL.ink`).
     - Phase 3 (70-100% life): Bayer 4x4 matrix dither dissipation (`bayer(px, py)` threshold fade).
4. **Crawling Electric Ground Arcs (`groundLightningArc`)**:
   - Signature: `groundLightningArc: function(x, y, dir = 0, range = 64, coreCol, glowCol)`.
   - Dynamically crawl along floor elevation up to 64px horizontally (supporting both left, right, and bidirectional expansion).
   - Sample floor elevation per step to crawl up/down platforms and floor variations seamlessly.
   - Emit upward shock tendrils (6-14px height) with jagged perpendicular displacements.
   - Multi-hit shock damage checks on active targets in range.
5. **Perspective-Squashed Elliptical Shockwaves (`shockwaveRipple`)**:
   - Signature: `shockwaveRipple: function(x, y, maxRadius = 38, maxLife = 12, col1, col2, aspect = 0.65)`.
   - Non-linear cubic ease-out expansion with strict `0.65y` vertical aspect ratio.
   - Expanding outer perimeter evaluated against Hugo Duprez Bayer 4x4 dither matrix for a pixel-perfect dithered rim.
6. **Scene & Player Integration (`hookPlayer`)**:
   - In `assets/pixel-vfx.js`, hook `Player.prototype.startAttack`, `Player.prototype.melee`, `Player.prototype.slam`, and `Player.prototype.land` to trigger corresponding ground VFX on lunges, heavy slams, and plunge landings.
7. **Verification**:
   - Verify all mock canvas draw calls use strict integer coordinates (`Math.round`).
   - Run tests:
     ```bash
     node test_pixel_vfx.mjs
     node test_spritefusion_vfx.mjs
     npm test
     ```
   - Record commands and output in `handoff.md`.

DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.
