# DISPATCH — explorer_vfx

## 2026-10-31T09:53:00Z
**Mission**: Codebase Survey for R1 (Combat Ground Visual Effects System).
**Working Directory**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_vfx\
**Authoritative Request**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md

### Objectives:
1. Thoroughly investigate `assets/pixel-vfx.js` and how visual effects are registered, instantiated, updated, and rendered in the game loop and scene.
2. Investigate how floor / elevation / ground collision works (tile coordinates, floor Y, camera perspective).
3. Investigate how existing VFX (like blood, sparks, impacts, slash arcs) are structured, their pooling/lifecycle, and pixel snapping.
4. Survey specific requirements for:
   - Directional ground dust plumes (`dustPuff`) ejected opposite to lunge direction on dashes and heavy strikes.
   - Stone and neon floor crack decals (`floorCracks`) rendering a glowing energy core fading into a fissured floor trench.
   - Crawling electric ground arcs (`groundLightningArc`) that track floor elevation and emit multi-hit shock tendrils.
   - Perspective-squashed elliptical shockwave ripples (`0.65y` vertical aspect) with Bayer 4x4 dithered rims expanding outward on ground impact.
5. Identify all touchpoints in game scene files (`main.js`, `combat.js`, `player.js`, etc.) where ground VFX must be triggered and rendered.
6. Produce a comprehensive report in `handoff.md` with file paths, line references, code snippets, and implementation recommendations.
