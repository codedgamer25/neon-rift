## 2026-10-31T20:41:59Z
You are a Worker subagent in the Project Orchestrator team.
Your working directory is: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m2_1\
Original request path: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md
Project plan: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\orchestrator_pixelsrpg\PROJECT.md
Explorer blueprint: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_m2_1\handoff.md
Prototype reference: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_m2_1\test_prototype_world.mjs

Write ownership: You exclusively own `assets/pixelsrpg-world.js`, `test_pixelsrpg_world.mjs`, and adding the script tag to `index.html`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Your objective for Milestone 2:
1. Implement `c:\Users\HP\Downloads\neon-rift\assets\pixelsrpg-world.js` according to the architecture in `explorer_m2_1/handoff.md`:
   - Register Area 4 ("Ancient Crypt & Sandstone Dungeons", theme 3) and Area 5 ("CleanCity Outpost", theme 4) into `NR.levels.AREAS`.
   - Implement dual-mode tileset rendering:
     - Immediate procedural canvas tiles for headless test compatibility (crypt bricks, runic stone, spikes, acid, and city asphalt/sidewalk/fountain).
     - Browser progressive asset loader slicing authentic 16x16 tiles from `assets/pixelsrpg/tilesets/dungeon/Dungeon_Tileset.png` and `assets/pixelsrpg/tilesets/cleancity/Tilemap.png`.
   - Intercept `NR.levels.build(n, r, a)` to provide custom stage generation for Area 4 (procedural crypt chambers, platforms, torches, chests, and exit rift) and Area 5 (CleanCity town hub with sidewalk, streetlamps, fountain, and shopfronts).
   - Hook into `NR.levels.World.prototype.draw` to render custom pixel art tiles and decor props.
2. Update `c:\Users\HP\Downloads\neon-rift\index.html` to include `<script src="assets/pixelsrpg-world.js"></script>` right after `assets/operative.js`.
3. Create `c:\Users\HP\Downloads\neon-rift\test_pixelsrpg_world.mjs` verifying:
   - Area 4 & Area 5 registration and properties in `NR.levels.AREAS`.
   - Custom stage generation for Area 4 and Area 5 without errors.
   - Tile collision matrix consistency (`solid`, `solidAt`, `platAt`, `hazard`).
   - Custom decorative tile drawing (`draw`, `drawBg`, `drawDeco`).
   - Browser Image asset loader initialization.
4. Run `node test_pixelsrpg_world.mjs` and ensure all tests pass.
5. Run `npm test` and verify that all 16 existing automated test suites continue to pass 100% without any regressions.
6. Document your implementation, test commands, and passing outputs in `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_m2_1\handoff.md`.
7. When finished, send a message to the orchestrator with your results.
