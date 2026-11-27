# Implementation & Orchestration Plan: Fantasy Pixel Tactics (PixelSRPG-Forge) Integration into Neon Rift

## Objective
Import and integrate pixel game assets from Fantasy Pixel Tactics (PixelSRPG-Forge) into Neon Rift across:
1. Environment tilesets (maps, towns, dungeons)
2. Characters, monsters, weapons, combat animations
3. UI elements and sound effects/audio cues
4. Automated test regression verification, browser playthrough verification, and Vercel production deployment.

## Phase 0: Survey & Scope Mapping
Dispatch 3 Explorers in parallel:
- Explorer 1 (`survey_repo`): Clone/fetch/inspect the PixelSRPG-Forge repository (`https://github.com/Huu-Yuu/PixelSRPG-Forge`) to inventory all asset files (paths, dimensions, sprite sheets, audio, animations, UI, tilesets).
- Explorer 2 (`survey_codebase`): Survey Neon Rift codebase (renderer, tilemaps, operative, enemies, combat system, audio engine, UI) to identify exact integration touchpoints.
- Explorer 3 (`survey_tests_deploy`): Survey current test suites (`npm test`, 16 test files), test fixtures, and Vercel deployment setup.

## Phase 1: Milestone Execution Loop (M1 -> M2 -> M3 -> M4 -> M5)
For each milestone:
1. Explorer: Deep dive into milestone scope & design concrete implementation strategy.
2. Worker: Execute implementation (assets, code, tests).
3. Reviewer (2 in parallel): Code review, lint, test execution, regression check.
4. Challenger (2 in parallel): Adversarial stress testing, edge-case probing.
5. Forensic Auditor: Binary veto integrity check (authentic implementation, no mocks/stubs/cheating).
6. Gate: All must pass to advance.

## Milestone Breakdown
- **M1 (R1)**: Asset Ingestion & Directory Organization (`assets/pixelsrpg/...`)
- **M2 (R2)**: Environment & Map Tile Integration (dungeons, towns, battlefields)
- **M3 (R3)**: Characters, Monsters & Combat Animations (operative skins/classes, new monster types, attack/death/cast animations)
- **M4 (R4)**: UI & Audio Feedback Integration (health bars, buttons, menus, combat sound effects, hit/swing/spell SFX)
- **M5 (R5)**: Verification, Full Test Suite Pass, Playwright Browser Verification, Vercel Production Deployment.
