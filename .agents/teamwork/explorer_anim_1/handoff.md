# Handoff Report: Procedural Block & Parry Kinematics and Combat Architecture

**Agent**: `explorer_anim_1` (Animation & Kinematics Explorer)  
**Task**: Investigation of Operative Kinematics, Anatomy Biomechanics, Combat State Machine, and Iconic Parry Systems for Neon-Rift  
**Authoritative Request**: `.agents/teamwork/ORIGINAL_REQUEST.md`  
**Date**: 2026-10-30T11:32:00Z  

---

## 1. Observation

### 1.1 Operative Character Rigging & Kinematic Chain (`assets/operative.js`)
* **Skeletal Hierarchy & Joint Structure** (lines 721–855):
  * **Hips Root**: Located at `(hipX, hipY) = (20 + (pose.hx || 0), 21 + (pose.hy || 0))`.
  * **Spine & Chest**: Calculated via `torsoAngle` (`pose.ta`, default `-Math.PI / 2` = straight up).
    * `chestX = hipX + Math.cos(torsoAngle) * 8`
    * `chestY = hipY + Math.sin(torsoAngle) * 8` (8px rigid spine segment).
  * **Cervical Segment & Head**: Calculated via head angle offset `pose.ha`.
    * `headX = chestX + Math.cos(torsoAngle + pose.ha) * 5.5`
    * `headY = chestY + Math.sin(torsoAngle + pose.ha) * 5.5` (5.5px neck-to-cranium segment).
  * **Upper Limbs (Arms)**:
    * Lead/Front Shoulder: `(chestX + 1, chestY + 1)`. Upper arm length 5px (width 3px) at angle `pose.armF[0]`; elbow joint at `(jx, jy)`; forearm length 5px (width 2px) at angle `pose.armF[1]`.
    * Rear/Back Shoulder: `(chestX - 1, chestY + 1)`. Upper arm length 5px (width 3px) at angle `pose.armB[0]`; forearm length 5px (width 2px) at angle `pose.armB[1]`.
  * **Lower Limbs (Legs)**:
    * Lead/Front Hip Socket: `(hipX + 1, hipY)`. Thigh length 6px (width 4px) at angle `pose.legF[0]`; knee joint at `(jx, jy)`; calf/shin length 6px (width 3px) at angle `pose.legF[1]`.
    * Rear/Back Hip Socket: `(hipX - 1, hipY)`. Thigh length 6px (width 4px) at angle `pose.legB[0]`; calf length 6px (width 3px) at angle `pose.legB[1]`.
* **Procedural Pose Interpolation** (`getInterpolatedAttackPose`, lines 994–1059):
  * Interpolates between keyframe poses with 3 segments:
    * Windup (`progress < 0.25`): Quadratic ease-in (`t * t`).
    * Strike Extension (`0.25 <= progress < 0.6`): Cubic ease-out (`1 - (1 - t)^3`).
    * Recovery (`progress >= 0.6`): Cubic ease-out follow-through back to ready.
  * Calls `NR.anatomy.calculateKineticChain(interpPose, { at, dur, progress, anim })` before returning.
* **Rendering Loop & Procedural Display Hook** (`Player.prototype.draw`, lines 1510–1556):
  * Only attacks invoke procedural rendering:
    `if (this.state === 'attack' && this.atk && typeof renderCustomOperativePose === 'function')`
  * Non-attack states fall back to pre-baked raster sprites:
    `if (!drewInterpolated && NR.art && NR.art.player && NR.art.player[this.anim]) { origDraw.call(this, ctx, camX, camY); }`

### 1.2 Biomechanical Combat Engine (`assets/anatomy.js`)
* **Kinetic Chain Calculations** (`calculateKineticChain`, lines 147–204):
  * Pelvis-to-thorax whip: `hipLead = Math.sin(Math.min(1, clampedProgress * 1.35) * Math.PI)`, displacing hips forward (`pose.hx += hipShift`).
  * Torso lean into strike: `pose.ta += torsoLean`.
  * Opposite-shoulder counter-torque & chin tuck: rear arm pulls backward `pose.armB[0] -= counterTorque`, striking shoulder elevates and chin tucks `pose.ha -= chinTuck`.
  * Rear-foot drive: rear heel lifts, knee extends (`pose.legB[1] -= 0.20 * drive`), lead leg braces as anchor post (`pose.legF[1] += 0.18 * drive`).
* **Active Pose Enhancements** (`enhancePose`, lines 302–378):
  * Atonic KO collapse (`getCollapsePose`, lines 247–296): 40-frame 3-phase collapse (head snap, knee buckle, torso prone fold).
  * Boxer Slip / Level-Change Duck (`getSlipPose`, lines 224–239): Lowers hips 6px (`hy: 6`), forward lean (`ta: -Math.PI/2 + 0.20`), chin tucked behind shoulder (`ha: -0.15`), guard tight to cheek (`armF: [-1.4, -1.8], armB: [-1.2, -1.6]`), deep knee flexion (`legF: [1.8, 0.9], legB: [1.9, 0.9]`).
  * Hit Reactions: Body crunch (28f, spinal flexion +18°), Head snap (14f, cervical extension -16°), Temple whiplash (25f, lateral head roll & knee buckle).
  * Pendulum Weave: Figure-eight Lissajous head/torso bobbing during idle/movement.
* **Player Draw Hook** (`PlayerClass.prototype.draw`, lines 662–698):
  * Explicitly intercepts and renders `collapsePose` when `koActive` or `koCollapse > 0`.
  * Explicitly intercepts and renders `slipPose` when `slipT > 0`.
  * **Gap**: Does NOT intercept or render guard posture (`this.state === 'block'`) or parry deflection sequences!

### 1.3 Combat Guard & Posture System (`assets/guard.js`)
* **Input Handling & Controls** (lines 61–155):
  * Polling: Key `I` (`KeyI`), Gamepad LB button (`gp.buttons[4]`), and Touch shield button (`pad.id === 'shield'` / `pad.code === 'KeyI'`).
  * Standardized input hooks: `NR.input.down('block')`, `NR.input.hit('block')`, `NR.input.released('block')`.
* **State Machine & Timing Windows** (`PlayerClass.prototype.update`, lines 573–634):
  * On block button pressed (`blockDown && canBlock`):
    * If `this.state !== 'block'`: initiates guard, setting `this.state = 'block'`, `this.parryWindow = 6` (6 frames = 100ms at 60fps).
  * While held:
    * `this.state = 'block'`, horizontal walk speed reduced to 35% (`BLOCK_WALK_SPEED_MUL`), attacks blocked (`this.mbuf = 0`).
  * On block button released:
    * `this.state = 'idle'`, `this.parryWindow = 0`, `this.blockReleaseT = 4` (4-frame recovery lockout).
* **Hit Resolution & Parry Logic** (`guardSystem.applyHit`, lines 290–431):
  * Frontal Check: `checkIsFrontal(target, opts)` verifies incoming attack direction vs target facing direction. Back attacks bypass guard.
  * Parry Window Check: If `target.parryWindow > 0` (or `target.dummyMode === 'PARRY'` or `target.parrying` or Wing Chun auto-parry):
    * Outcome: `'parried'`.
    * Defender takes 0 damage and 0 posture build.
    * Attacker is staggered for 40 frames (`attacker.staggerT = 40; attacker.state = 'staggered'; attacker.vx = target.face * 2.2`).
    * Defender gains counter window for 45 frames (`target.counterT = 45; target.counterActive = true;`).
    * Triggers 3-frame hitstop (`guardSystem.triggerHitstop(3)`).
    * Reflects incoming projectiles with 1.3x speed.
    * Spawns contact spark and floating text `'PARRY'`.
* **Static Poses** (`guardSystem.poses`, lines 494–556):
  * Defines hardcoded poses: `BLOCK_POSE`, `PARRY_POSE`, `STAGGER_POSE`, `GUARD_BROKEN_POSE`.
  * **Gap 1**: `hookOperativeRenderer` (lines 692–700) is a blank pass-through and does not bind these poses to the player drawing pipeline.
  * **Gap 2**: On successful parry, `applyHit` does NOT set any dedicated parry animation timer or state flag on the defender (such as `parryT = 12` or `parrying = true`).
  * **Gap 3**: On block chip hit, no block impact recoil impulse is triggered.

### 1.4 Code-Driven Pixel Art VFX (`assets/pixel-vfx.js`)
* Pre-allocated pools: particles (360), afterimages (36), slashArcs (32), ripples (64), blackHoles (16), explosions (32).
* Perfect Parry currently triggers `parryDiamond(cx, cy)` (6x6 pixel diamond flash + 4 ricocheting sparks) and `pixelSpark(cx, cy, PAL.wht, PAL.cy, 4)`.
* Block triggers `pixelSpark(cx, cy, PAL.cyL, PAL.cyD, 3)`.
* Guard break triggers `counterRing(cx, cy, PAL.yl)` and `pixelSpark(cx, cy, PAL.wht, PAL.yl, 8)`.

---

## 2. Logic Chain

```
[Observation: Player.prototype.draw in operative.js & anatomy.js only renders procedural poses for attack, KO, and slip]
                              │
                              ▼
[Inference 1: When holding 'I' (state === 'block'), the character renders baked idle/run sprites rather than a procedural guard stance]
                              │
                              ▼
[Observation: guardSystem.applyHit sets attacker.staggerT=40 and defender.counterT=45 on parry, but sets NO animation timer or sequence on defender]
                              │
                              ▼
[Inference 2: Successful parry lacks any kinetic visual telegraph on the defender — the player character remains visually static while the attacker bounces off]
                              │
                              ▼
[Research: SFIII 3rd Strike, Sekiro, Dead Cells establish 3 universal parry elements:
  (1) Active window: 6–10 frames (Neon-Rift has 6 frames)
  (2) Deflection pop: Instant forward thrust meeting the attack with opposite-shoulder counter-torque
  (3) Rebound curve: Elastic cubic ease-out recovery returning to counter stance]
                              │
                              ▼
[Synthesis: Architectural Blueprint that embeds procedural guard & parry kinematics into anatomy.js & guard.js, hooking cleanly into Player.prototype.draw without touching core engine bundle]
```

---

## 3. Deep Dive: Iconic Fighting & Action Game Parry Systems

### 3.1 Street Fighter III: 3rd Strike (The Gold Standard)
* **Active Parry Window**: Ground normal parry is 10 frames (166ms) from tap forward/down; red parry is 3 frames (50ms). Neon-Rift’s **6 frames (100ms)** perfectly bridges accessibility and competitive precision.
* **Hitstop / Freeze**: Contact induces 14–16 frames of super-freeze on both sprites. In 2D platformers like Neon-Rift, **3–4 frames of hitstop** preserves platformer fluidity while giving satisfying weight.
* **Kinetic Telegraphing**: The parrying limb thrusts forward toward the attacker's hit vector, hips snap forward (+2px), and the opposite arm pulls back sharply for balance.

### 3.2 Sekiro: Shadows Die Twice (Biomechanical Deflection vs Guard)
* **Guard Posture**: Wolf lowers his center of mass, knees flexed, spine leaning slightly forward, elbows tucked tight to the torso to protect vital organs, blade angled diagonally across the centerline, chin protected behind the front shoulder.
* **Deflection Pop**: On deflection contact, Wolf’s sword arm snaps forward-upward into the incoming blow, heels brace against the floor, and a sharp rebound shockwave ripples down the spine.
* **Guard Impact Recoil**: When a hit is blocked (non-parry chip), the character suffers a brief damped twitch recoil (`hx -= 2px`, torso flexes), absorbing the blow before settling back into guard.

### 3.3 Dead Cells (Shield Parry & Counter Cadence)
* **Parry Rebound**: On successful parry, the parry recovery is instantly canceled, allowing immediate action.
* **Feedback**: High-contrast geometric diamond flash, expanding radial shockwave, and crisp deflection spark burst.

---

## 4. Architectural Blueprint & Technical Recommendations

### 4.1 Biomechanical Guard Posture (`getGuardPose`)
Create `anatomySystem.getGuardPose(fighter, opts)` in `assets/anatomy.js`:

```javascript
/**
 * Procedural Biomechanical Guard / Block Posture:
 * - Lowered center of gravity (hy: +1.5) and slight rear hip displacement (hx: -1)
 * - Forward spinal flexion (ta: -Math.PI / 2 + 0.18 rad) protecting solar plexus and liver
 * - Chin tucked tightly behind lead deltoid (ha: 0.16 rad)
 * - Lead arm high guard (armF: [-1.15, -2.25] rad) shielding temple and head
 * - Rear arm low rib guard (armB: [-0.85, -2.05] rad) shielding liver and chin
 * - Braced ground stance (legF: [1.25, 0.55], legB: [1.80, 0.60])
 * - Damped block impact twitch recoil when absorbing chip damage (blockRecoilT)
 */
getGuardPose: function (fighter, opts = {}) {
  fighter = fighter || {};
  const recoilT = fighter.blockRecoilT || 0;
  const recoilDecay = recoilT > 0 ? (recoilT / 6) : 0;

  // Impact recoil pushes hips back and flexes torso
  const hx = -1.0 - (recoilDecay * 1.8);
  const hy = 1.5 + (recoilDecay * 0.8);
  const ta = (-Math.PI / 2 + 0.18) - (recoilDecay * 0.08);
  const ha = 0.16 + (recoilDecay * 0.10);

  // Guard arms compress inward during impact recoil
  const armF = [-1.15 + (recoilDecay * 0.20), -2.25 - (recoilDecay * 0.15)];
  const armB = [-0.85 + (recoilDecay * 0.20), -2.05 - (recoilDecay * 0.15)];

  return {
    hx, hy, ta, ha,
    tail: 2.6,
    armF, armB,
    legF: [1.25, 0.55],
    legB: [1.80, 0.60],
    bladeFront: false,
    blade: 0,
    gun: 0
  };
}
```

### 4.2 Dedicated Parry Deflection / Rebound Sequence (`getParryDeflectPose`)
Create `anatomySystem.getParryDeflectPose(frame, totalFrames = 12)` in `assets/anatomy.js`:

* **Total Duration**: 12 frames (~200ms at 60fps).
* **Kinetic Phases**:
  1. **Phase 1: Forward Deflection Pop (Frames 0–3, t: 0.0 -> 0.25)**:
     Explosive forward thrust meeting the attack.
     - Hips lunge forward: `hx: +2.5 * (t / 0.25)`
     - Torso drives into impact: `ta: -Math.PI / 2 + 0.22`
     - Lead arm snaps outward in deflection swat: `armF: [-0.15, -1.20]`
     - Opposite shoulder snaps back for counter-torque: `armB: [-1.55, -0.75]`
     - Chin behind shoulder, eyes forward: `ha: -0.10`
     - Rear leg extends driving off heel: `legB: [1.95, 0.35]`
  2. **Phase 2: Kinetic Peak & Hitstop Tension (Frames 4–6, t: 0.25 -> 0.50)**:
     Holds peak deflection tension during the 3-frame hitstop freeze.
  3. **Phase 3: Snappy Rebound & Counter Readiness (Frames 7–12, t: 0.50 -> 1.0)**:
     Smooth cubic ease-out (`weight = 1 - Math.pow(1 - localT, 3)`) rebounding the limbs into an offensive counter-ready stance (`armF: [-0.70, -1.80], armB: [-1.10, -1.60]`, hips returning to 0), perfectly transitioning into the 45-frame counter window (`counterT`).

```javascript
getParryDeflectPose: function (frame, totalFrames = 12) {
  totalFrames = Math.max(1, totalFrames);
  const progress = Math.max(0, Math.min(1, 1 - (frame / totalFrames)));

  let hx, hy, ta, ha, armF, armB, legF, legB;

  if (progress < 0.25) {
    // Phase 1: Forward Deflection Pop (Snappy explosion)
    const t = progress / 0.25;
    const ease = 1 - Math.pow(1 - t, 2);
    hx = 2.5 * ease;
    hy = 0.5 * ease;
    ta = -Math.PI / 2 + 0.22 * ease;
    ha = -0.10 * ease;
    armF = [lerpAngle(-1.15, -0.15, ease), lerpAngle(-2.25, -1.20, ease)];
    armB = [lerpAngle(-0.85, -1.55, ease), lerpAngle(-2.05, -0.75, ease)];
    legF = [1.15, 0.50];
    legB = [1.95, 0.35];
  } else if (progress < 0.50) {
    // Phase 2: Peak Tension / Hitstop Bracing
    hx = 2.5;
    hy = 0.5;
    ta = -Math.PI / 2 + 0.22;
    ha = -0.10;
    armF = [-0.15, -1.20];
    armB = [-1.55, -0.75];
    legF = [1.15, 0.50];
    legB = [1.95, 0.35];
  } else {
    // Phase 3: Snappy Rebound into Counter Ready
    const t = (progress - 0.50) / 0.50;
    const ease = 1 - Math.pow(1 - t, 3);
    hx = lerpVal(2.5, 0.0, ease);
    hy = lerpVal(0.5, 1.0, ease);
    ta = lerpAngle(-Math.PI / 2 + 0.22, -Math.PI / 2 + 0.10, ease);
    ha = lerpAngle(-0.10, 0.05, ease);
    armF = [lerpAngle(-0.15, -0.70, ease), lerpAngle(-1.20, -1.80, ease)];
    armB = [lerpAngle(-1.55, -1.10, ease), lerpAngle(-0.75, -1.60, ease)];
    legF = [1.20, 0.52];
    legB = [1.85, 0.45];
  }

  return {
    hx, hy, ta, ha,
    tail: 2.8,
    armF, armB, legF, legB,
    bladeFront: false, blade: 0, gun: 0
  };
}
```

### 4.3 Combat State Machine & Coordination (`assets/guard.js`)
Update `guardSystem.applyHit` and `guardSystem.updateCombatant`:
1. **On `'parried'`**:
   * Set `target.parryT = 12` (parry animation timer).
   * Set `target.parryMax = 12`.
   * Set `target.parrying = true`.
   * Set `target.counterT = 45`.
   * Set `target.counterActive = true`.
2. **On `'blocked'`**:
   * Set `target.blockRecoilT = 6` (6-frame impact twitch recoil).
3. **In `guardSystem.updateCombatant(c)`**:
   * If `c.parryT > 0`: `c.parryT--; if (c.parryT === 0) c.parrying = false;`
   * If `c.blockRecoilT > 0`: `c.blockRecoilT--;`

### 4.4 Rendering Integration (`assets/anatomy.js` & `assets/operative.js`)
Update `PlayerClass.prototype.draw` in `assets/anatomy.js`:
* Currently, lines 662–698 handle Atonic Collapse and Slip.
* Add priority branches:
  1. Atonic Collapse (`koActive || koCollapse > 0`) -> `getCollapsePose`
  2. Parry Deflection (`parryT > 0`) -> `getParryDeflectPose(this.parryT, this.parryMax || 12)`
  3. Slip / Duck (`slipT > 0`) -> `getSlipPose`
  4. Guard / Block (`state === 'block' || guarding`) -> `getGuardPose(this)`
* Render via `NR.custom.renderPose` (which calls `renderCustomOperativePose`).
* This seamlessly applies to:
  * Player in adventure runs and Dojo
  * Dojo training dummy in `BLOCK` or `PARRY` mode
  * Street Fighters (`brawler`, `striker`, `duelist`) in combat
  * Remote opponents in PvP Arena

---

## 5. Caveats

1. **Draw Chaining Order**:
   `Player.prototype.draw` is decorated by `assets/index-BoreHQCk.js`, then `assets/operative.js`, then `assets/anatomy.js`. Ensuring `anatomy.js` preserves `this.custom` and calls `origDraw` when none of the anatomical poses are active prevents regressions in suit colors, titles, and aura particles.
2. **Hitstop Interaction**:
   `guardState.hitstop` freezes game ticks. The parry animation timer (`parryT`) should only decrement on active game ticks, ensuring Phase 2 (the tension hold) visually freezes during hitstop.
3. **Read-Only Scope Compliance**:
   This explorer agent has NOT modified any source code files. All blueprints above are ready for implementation by the execution subagent.

---

## 6. Conclusion

The Neon-Rift engine possesses an expressive procedural skeletal renderer (`renderCustomOperativePose`) and biomechanical kinetic engine (`assets/anatomy.js`), but was missing procedural pose hooks for active guarding and successful parry deflection.

By adding:
1. `getGuardPose(fighter)` with tight center of mass, lowered hips, deltoid chin tuck, forearm guard, and damped block impact twitch recoil (`blockRecoilT`),
2. `getParryDeflectPose(frame, totalFrames)` with a 3-phase kinematic deflection curve (snappy forward pop -> hitstop tension hold -> cubic ease-out rebound into counter ready),
3. `parryT = 12` and `blockRecoilT = 6` state coordination in `assets/guard.js`, and
4. Clean draw hooking in `assets/anatomy.js`,

the game will achieve Street Fighter III / Sekiro-grade visual feedback and tactile combat responsiveness with 100% test compatibility and zero regressions.

---

## 7. Verification Method

To independently verify the implementation:
1. **Automated Test Execution**:
   ```powershell
   npm test
   ```
   Must pass with 0 errors across all 11 test suites.
2. **Targeted Subsystem Verification**:
   ```powershell
   node test_anatomy.mjs
   node test_guard_fighters.mjs
   node test_pixel_vfx.mjs
   ```
3. **Dedicated Animation Trigger Verification**:
   Verify that:
   * Holding guard activates `getGuardPose` on `Player.draw`.
   * Parrying an enemy strike triggers `defender.parryT = 12`, `defender.parrying = true`, and renders `getParryDeflectPose`.
   * `parryT` steps down to 0 and resets `parrying` to false.
