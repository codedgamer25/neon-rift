# pixelfx skill local copy
See C:\Users\HP\.gemini\config\skills\pixelfx\SKILL.md

Pixel art effects as code. Hugo Duprez methodology: code is clay, trust your eyes, feed your references.
Key concepts:
- Color buffer (opaque, dithered or translucent) and light buffer (additive glow).
- Bayer 4x4 matrix for dither dissipation and dithered rims.
- Strict integer coordinates (`Math.round`).
- Ramps: dark to bright. White-hot energy core (`PAL.wht`) with neon glow border, fading neon glow core framed by dark fractured stone, Bayer 4x4 matrix dither dissipation.
- Directional effects, perspective-squashed ground shockwaves, procedural cracks snapping to floor.
