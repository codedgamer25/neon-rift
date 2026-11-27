# DISPATCH — explorer_katana

## 2026-10-31T09:53:00Z
**Mission**: Codebase Survey for R2 & R3 (Katana Weapon, Anime Kenjutsu Moveset & In-Game Weapon Switching).
**Working Directory**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_katana\
**Authoritative Request**: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md

### Objectives:
1. Investigate how weapons, attacks, combos, and skills are defined and executed in player combat (`combat.js`, `player.js`, `main.js`, or similar).
2. Detail the exact state machine for combos (H1-H5 Raikiri Sequence: Shunrai Quick-Draw, Kesa-Giri Diagonal Cleave, Kiri-Age Rising Edge, Senpū-Zan Vacuum Cyclone, Ichimonji Tenkou Ground Splitter): timings, lunges, hitboxes, recovery, and transition triggers.
3. Detail special skills: Shunshin Iaijutsu (dash pass-through with delayed vacuum damage), Chidori Nagashi (down ground shock discharge up to 64px), Tenkū Hishō (up anti-air launcher), Raikou Helm Breaker (aerial down plunge crater spike), Kusanagi: Chidori Blade (overdrive zigzag dash + radial shockwave).
4. Investigate input handling and controls mapping: how attacks/skills are mapped to keys/gamepad, how aerial vs ground states are detected.
5. Investigate weapon inventory / switching mechanisms: how current weapons are managed, how to implement seamless switching (e.g. toggle hotkey like 'Q' or 'Tab' or number keys) without resetting player state.
6. Investigate HUD and controls UI: where active weapon name and skill bindings are rendered, and how to update them cleanly.
7. Produce a comprehensive report in `handoff.md` with exact code locations, proposed data structures, and state transitions.

## 2026-10-31T09:53:25Z
From: 2fea1f01-c2d7-47ad-816e-53319575a666
Content:
You are explorer_katana, a teamwork_explorer.
Your working directory is: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_katana\
Read your dispatch file: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_katana\DISPATCH.md
Read the authoritative user request: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md

Investigate the codebase for Requirements R2 and R3 (Katana Weapon, Anime Kenjutsu Moveset & In-Game Weapon Switching):
- How weapons, attack combos, states, and hitboxes are structured in combat.js, player.js, etc.
- Primary 5-Hit Combo ("The Raikiri Sequence"): H1 Shunrai, H2 Kesa-Giri, H3 Kiri-Age, H4 Senpū-Zan, H5 Ichimonji Tenkou Ground Splitter.
- 5 Special Directional and Aerial Skills: Shunshin Iaijutsu (dash pass-through + delayed vacuum slice), Chidori Nagashi (down ground shock tendrils up to 64px), Tenkū Hishō (up anti-air launcher), Raikou Helm Breaker (aerial down plunge crater spike), Kusanagi: Chidori Blade (overdrive zigzag dash + radial shockwave).
- Weapon switching mechanism (hotkey/toggle between weapons without resetting player state).
- HUD and controls UI update for active weapon and katana skill bindings.

Produce a detailed report in c:\Users\HP\Downloads\neon-rift\.agents\teamwork\explorer_katana\handoff.md following the Handoff Protocol. Update progress.md with your liveness heartbeat. When finished, send a brief completion message to your parent.
