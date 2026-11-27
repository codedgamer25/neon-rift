# E2E Test Infra: PixelSRPG-Forge Integration into Neon Rift

## Test Philosophy
- Opaque-box, requirement-driven testing ensuring visual and functional fidelity of imported assets, map environments, characters/monsters, UI frames, and audio cues.
- Methodology: Multi-tier verification covering Feature Coverage (Tier 1), Boundary & Corner Cases (Tier 2), Cross-Feature Interactions (Tier 3), Real-World Playthrough (Tier 4), and Adversarial Invariants (Tier 5).

## Feature Inventory Test Mapping
| # | Feature | Requirement | Tier 1 | Tier 2 | Tier 3 |
|---|---------|-------------|:------:|:------:|:------:|
| 1 | Asset Extraction & Organization | R1 | 5 tests | 5 tests | ✓ |
| 2 | Clean Asset Directory Structure | R1 | 5 tests | 5 tests | ✓ |
| 3 | Sandstone Dungeon & Crypt Tilesets | R2 | 5 tests | 5 tests | ✓ |
| 4 | CleanCity Town / Hub Environment | R2 | 5 tests | 5 tests | ✓ |
| 5 | Area 4 Level Generation | R2 | 5 tests | 5 tests | ✓ |
| 6 | Hero Operative Presets | R3 | 5 tests | 5 tests | ✓ |
| 7 | Fantasy Monster Archetypes | R3 | 5 tests | 5 tests | ✓ |
| 8 | Weapon & Skill Icon Integration | R3 | 5 tests | 5 tests | ✓ |
| 9 | Combat Animation Integration | R3 | 5 tests | 5 tests | ✓ |
| 10 | UI Window & Frame Integration | R4 | 5 tests | 5 tests | ✓ |
| 11 | HUD & Menu Icon Buttons | R4 | 5 tests | 5 tests | ✓ |
| 12 | Audio Cues & Soundscape Overhaul | R4 | 5 tests | 5 tests | ✓ |
| 13 | Regression Verification (`npm test`) | R5 | 16 suites | 16 suites | ✓ |
| 14 | In-Browser Gameplay Verification | R5 | ✓ | ✓ | ✓ |
| 15 | Static Build & Vercel Deployment | R5 | ✓ | ✓ | ✓ |

## Test Architecture
- Test Runner: Node.js ESM test scripts (`node test_pixelsrpg_integration.mjs`, `node test_live_deployment.mjs`).
- Pass/Fail semantics: Exit code 0 on complete pass, non-zero with assertion error traces on failure.
- Headless Canvas Mocking: Canvas 2D context tracking method calls (`drawImage`, `fillRect`, `strokeRect`, `arc`), validating non-empty draws, non-NaN coordinates, and integer rounding.

## Real-World Application Scenarios (Tier 4)
| # | Scenario | Features Exercised | Complexity |
|---|----------|--------------------|------------|
| 1 | Full Dungeon Playthrough | Area 4 generation, dungeon tile collision, monster spawns (bat/slime/skeleton), combat hits & audio | High |
| 2 | Operative Hero Selection & Combat | Choosing Ninja Frog/Mask Dude skin, attacking with weapons, triggering combat animations | High |
| 3 | Town Hub Exploration & UI Interaction | CleanCity town zone, opening pause menu with pixel UI frames, clicking icon buttons, audio triggers | Medium |
| 4 | Boss / Monster Wave Encounter | Fighting plant spitter & ghost caster in dungeon chamber with hit feedback and SFX | High |
| 5 | Complete Game Loop & Area Progression | Moving from Neon City -> Area 4 Dungeon -> Boss with health/XP HUD updates | High |
