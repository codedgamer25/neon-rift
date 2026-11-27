## 2026-10-30T19:18:58Z
You are the PixelFX and Visual Effects Explorer.
Working directory: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_pixelfx_vfx\
Workspace root: c:\Users\HP\Downloads\neon-rift
Authoritative user request: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md

You MUST read c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md before starting work.

Your mission:
1. Examine the PixelFX skill reference and source:
   - Source URL: https://raw.githubusercontent.com/patch-gg/pixelfx/main/skills/pixelfx/SKILL.md
   - GitHub repo: https://github.com/patch-gg/pixelfx
   - Target install locations:
     Global: C:\Users\HP\.gemini\config\skills\pixelfx\SKILL.md
     Project: c:\Users\HP\Downloads\neon-rift\.agents\skills\pixelfx\SKILL.md
   Inspect what files/directories exist at these locations, what tools can fetch this URL (e.g. read_url_content or curl/powershell), and what exact content needs to be saved.
2. Investigate the codebase for visual effects in Neon-Rift:
   - Locate where combat visual effects, slash arcs, projectiles, impacts, character death VFX, and environment juice are implemented (e.g. in assets/, src/, or scripts/).
   - Specifically locate where the legacy slash arc is rendered (search for slash, arc, melee, attack animation, sword, trail, etc.). Explain how to completely eliminate legacy slash arc clutter and replace it with clean, procedural pixel VFX conforming to PixelFX library techniques.
   - Catalog existing VFX modules, particle systems, sprite/canvas rendering routines, and identify the exact files and functions that need updating.
3. Write a comprehensive, concrete handoff report to `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_pixelfx_vfx\handoff.md` detailing:
   - PixelFX installation strategy and file contents/format.
   - Legacy slash arc clutter locations and exact elimination plan.
   - Procedural pixel art VFX upgrade architecture (combat, projectiles, impacts, death, juice) based on PixelFX.
   - Recommended file modifications and interfaces.
4. Notify the orchestrator via send_message when your handoff.md is ready.
