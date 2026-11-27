/**
 * NEON RIFT - Anatomical & Biomechanical Combat Engine (assets/anatomy.js)
 * 
 * Inspired by Raichi vs Anne Biomechanical Fight Analysis
 * 
 * Implements:
 * 1. Kinetic Chain & Opposite-Shoulder Counter-Torque:
 *    - Rear-Foot Drive & Knee Flexion: Back heel lifts/pivots and rear leg extends on crosses/heavy strikes
 *      while lead leg braces as a firm post.
 *    - Pelvis-to-Thorax Whip: Hip displacement leads shoulder rotation with dynamic torso lean into punches/kicks.
 *    - Opposite-Shoulder Counter-Torque & Deltoid Chin-Tuck: Opposite arm pulls sharply backward for rotational torque,
 *      chin tucks protected behind lead deltoid.
 *    - Peek-a-boo Pendulum Weave: Figure-eight head/torso bobbing during stance/movement.
 * 2. Anatomical Hit Reactions:
 *    - Body / Liver Shot Reaction (bodyCrunch = 28): Torso crunches forward (spinal flexion +18°), pulls guard/elbows down,
 *      exposes head (+25% damage vulnerability on next high strike!).
 *    - Straight Head Shot Reaction (headSnap = 14): Snaps head & upper torso backward (-16° cervical extension).
 *    - Temple Whiplash & Equilibrium Stagger (templeWhiplash = 25): Heavy hooks/overhands whip head laterally, buckle knees,
 *      cause stumble stagger with floating 'WHIPLASH' / 'STAGGER' label.
 * 3. Head Slips, Deep Level-Change Ducks & Intercepting Counters:
 *    - Slip / Level-Change Duck (I + S): Drops head & upper-body hurtbox by 40% (slipT = 16),
 *      evading high punches and high projectiles.
 *    - Intercepting Counter Cross: Hitting attacker during tell or attack startup deals 1.4x damage,
 *      halts forward velocity (vx = 0), snaps head back (headSnap = 14), displays floating 'COUNTER!' label.
 * 4. Atonic Ragdoll Collapse & Slow-Motion KO Camera:
 *    - Atonic KO Collapse: 40-frame realistic 3-phase collapse (impact head snap, limp arms, knee buckle, torso fold).
 *    - Slow-Motion KO Camera (koSlowMo = 35): Smooth 0.25x time dilation on final blow / boss / finisher knockout.
 */

(function () {
  'use strict';

  // Ensure window and NR namespaces exist
  const root = typeof window !== 'undefined' ? window : global;
  root.NR = root.NR || {};
  const NR = root.NR;

  // Constants
  const BODY_CRUNCH_DURATION = 28;
  const HEAD_SNAP_DURATION = 14;
  const TEMPLE_WHIPLASH_DURATION = 25;
  const SLIP_DURATION = 16;
  const KO_COLLAPSE_DURATION = 40;
  const KO_SLOWMO_DURATION = 35;
  const BODY_CRUNCH_VULN_MUL = 1.25;
  const COUNTER_DAMAGE_MUL = 1.4;

  // Linear interpolation helpers
  function lerpVal(a, b, t) {
    if (a == null && b == null) return 0;
    if (a == null) return b;
    if (b == null) return a;
    return a + (b - a) * t;
  }

  function lerpAngle(a, b, t) {
    if (a == null && b == null) return 0;
    if (a == null) return b;
    if (b == null) return a;
    let diff = (b - a) % (Math.PI * 2);
    if (diff < -Math.PI) diff += Math.PI * 2;
    if (diff > Math.PI) diff -= Math.PI * 2;
    return a + diff * t;
  }

  // Anatomy System Definition
  const anatomySystem = {
    // State & Constants
    constants: {
      BODY_CRUNCH_DURATION,
      HEAD_SNAP_DURATION,
      TEMPLE_WHIPLASH_DURATION,
      SLIP_DURATION,
      KO_COLLAPSE_DURATION,
      KO_SLOWMO_DURATION,
      BODY_CRUNCH_VULN_MUL,
      COUNTER_DAMAGE_MUL
    },
    _koSlowMo: 0,
    slowMoTickCount: 0,

    get koSlowMo() {
      return this._koSlowMo || 0;
    },
    set koSlowMo(v) {
      this._koSlowMo = Math.max(0, Math.round(v || 0));
    },

    // =========================================================================
    // 1. COMBATANT ANATOMY STATE MANAGEMENT
    // =========================================================================

    initCombatant: function (c) {
      if (!c) return null;
      if (!c.anat) {
        c.anat = {
          headSnap: 0,
          headSnapMax: HEAD_SNAP_DURATION,
          bodyCrunch: 0,
          bodyCrunchMax: BODY_CRUNCH_DURATION,
          templeWhiplash: 0,
          templeWhiplashMax: TEMPLE_WHIPLASH_DURATION,
          koCollapse: 0,
          koCollapseMax: KO_COLLAPSE_DURATION,
          koActive: false,
          slipT: 0,
          slipMax: SLIP_DURATION,
          pendulumT: 0,
          isSlipping: false
        };
      }
      return c.anat;
    },

    updateCombatant: function (c) {
      if (!c) return;
      const anat = this.initCombatant(c);

      anat.pendulumT = (anat.pendulumT || 0) + 1;

      if (anat.headSnap > 0) anat.headSnap--;
      if (anat.bodyCrunch > 0) anat.bodyCrunch--;
      if (anat.templeWhiplash > 0) anat.templeWhiplash--;
      if (anat.slipT > 0) {
        anat.slipT--;
        anat.isSlipping = true;
      } else {
        anat.isSlipping = false;
      }

      if (anat.koActive) {
        if (anat.koCollapse < anat.koCollapseMax) {
          anat.koCollapse++;
        }
      }
    },

    // =========================================================================
    // 2. BIOMECHANICS & KINETIC CHAIN ENGINE
    // =========================================================================

    /**
     * Calculates the full kinetic chain deformation for any humanoid strike.
     * Incorporates rear-foot drive, pelvis-to-thorax whip, opposite-shoulder counter-torque,
     * and deltoid chin tuck.
     */
    calculateKineticChain: function (basePose, opts = {}) {
      if (!basePose) return null;
      const progress = opts.progress != null ? opts.progress : (opts.at || 0) / Math.max(1, opts.dur || 12);
      const clampedProgress = Math.max(0, Math.min(1, progress));
      const isHeavy = !!opts.isHeavy;

      // Clone base pose shallowly
      const pose = {
        hx: basePose.hx || 0,
        hy: basePose.hy || 0,
        ta: basePose.ta == null ? -Math.PI / 2 : basePose.ta,
        ha: basePose.ha || 0,
        tail: basePose.tail == null ? 2.9 : basePose.tail,
        armF: [basePose.armF ? basePose.armF[0] : 0, basePose.armF ? basePose.armF[1] : 0],
        armB: [basePose.armB ? basePose.armB[0] : 0, basePose.armB ? basePose.armB[1] : 0],
        legF: [basePose.legF ? basePose.legF[0] : 0, basePose.legF ? basePose.legF[1] : 0],
        legB: [basePose.legB ? basePose.legB[0] : 0, basePose.legB ? basePose.legB[1] : 0],
        bladeA: basePose.bladeA,
        bladeLen: basePose.bladeLen,
        bladeFront: basePose.bladeFront,
        blade: basePose.blade,
        gun: basePose.gun,
        gunA: basePose.gunA
      };

      const drive = Math.sin(clampedProgress * Math.PI);

      // 1. Pelvis-to-Thorax Whip (Hip-Shoulder Separation)
      // Pelvis leads thorax rotation earlier in the kinetic sequence
      const hipLead = Math.sin(Math.min(1, clampedProgress * 1.35) * Math.PI);
      const hipShift = (isHeavy ? 2.8 : 2.0) * hipLead;
      pose.hx += hipShift;

      // Dynamic forward torso lean into strike
      const torsoLean = (isHeavy ? 0.28 : 0.20) * drive;
      pose.ta += torsoLean;

      // 2. Opposite-Shoulder Counter-Torque & Deltoid Chin-Tuck
      // Rear shoulder/elbow pulls backward sharply for rotational counter-torque
      const counterTorque = (isHeavy ? 0.85 : 0.65) * drive;
      pose.armB[0] -= counterTorque;
      pose.armB[1] += (isHeavy ? 0.50 : 0.38) * drive;

      // Striking shoulder rises and chin tucks behind deltoid
      const chinTuck = (isHeavy ? 0.22 : 0.16) * drive;
      pose.ha -= chinTuck;
      pose.armF[0] += 0.10 * drive;

      // 3. Rear-Foot Drive & Knee Flexion
      // Rear leg extends rearward (back heel lifts/pivots and drives off floor)
      pose.legB[0] += (isHeavy ? 0.45 : 0.32) * drive;
      pose.legB[1] -= (isHeavy ? 0.30 : 0.20) * drive; // knee straightens/extends

      // Lead leg braces as firm post (knee flexes slightly to absorb and anchor)
      pose.legF[0] -= 0.15 * drive;
      pose.legF[1] += 0.18 * drive;

      return pose;
    },

    /**
     * Subtle figure-eight Peek-a-boo pendulum bobbing during combat stance and movement.
     */
    getPendulumWeave: function (t) {
      t = t || 0;
      // Figure-8 Lissajous curve: frequency ratio 1:2
      const wx = Math.sin(t * 0.12) * 1.5;
      const wy = Math.sin(t * 0.24) * 0.8;
      const wAngle = Math.cos(t * 0.12) * 0.08;
      const wHead = -Math.cos(t * 0.12) * 0.06;
      return { wx, wy, wAngle, wHead };
    },

    /**
     * Level-change duck / boxer slip pose.
     * Lowers hips 6px, flexes knees deeply, leans forward into guard.
     */
    getSlipPose: function (frame) {
      return {
        hx: 0,
        hy: 6, // Low level-change duck
        ta: -Math.PI / 2 + 0.20, // Lean forward slightly
        ha: -0.15, // Chin tucked in tight behind shoulder
        tail: 2.5,
        armF: [-1.4, -1.8], // Guard pulled tight to cheek
        armB: [-1.2, -1.6],
        legF: [1.8, 0.9], // Deep knee flexion
        legB: [1.9, 0.9],
        bladeFront: false,
        blade: 0,
        gun: 0
      };
    },

    /**
     * Cyber-Ronin Telegraphed Shunrai Iai Low Crouch Pose:
     * Low center of gravity, hand resting on hilt, rear hand stabilizing scabbard,
     * windswept haori coat tail, and high-intensity blade glint node.
     */
    getIaiCrouchPose: function (t) {
      return {
        hx: -2.0,
        hy: 4.5,
        ta: -Math.PI / 2 + 0.38,
        ha: -0.22,
        tail: 3.2,
        armF: [-0.95, -1.25],
        armB: [-1.45, -0.90],
        legF: [1.85, 1.10],
        legB: [2.15, 0.75],
        blade: 0,
        bladeFront: false,
        glintT: 1
      };
    },

    /**
     * Dedicated Kenjutsu Chūdan/Jōdan Guard Pose:
     * Two-handed defensive blade posture with 15px plasma katana angled forward.
     */
    getKenjutsuGuardPose: function (t) {
      return {
        hx: 0.0,
        hy: 0.5,
        ta: -Math.PI / 2 + 0.06,
        ha: 0.08,
        tail: 2.7,
        armF: [-1.20, -1.90],
        armB: [-1.05, -1.75],
        legF: [1.35, 0.50],
        legB: [1.75, 0.55],
        blade: 1,
        bladeFront: true,
        bladeA: -Math.PI / 3.5,
        bladeLen: 15
      };
    },

    /**
     * Procedural Biomechanical Guard / Block Posture:
     * - Lowered center of gravity (hy: +1.5)
     * - Pelvic backward protection (hx: -1.0)
     * - Forward spinal flexion (ta: -Math.PI / 2 + 0.18 rad)
     * - Deltoid chin tuck (ha: 0.16 rad)
     * - Lead forearm head shield (armF: [-1.15, -2.25])
     * - Rear arm liver/chin shield (armB: [-0.85, -2.05])
     * - Braced leg stance (legF: [1.25, 0.55], legB: [1.80, 0.60])
     * - Damped block impact recoil when fighter.blockRecoilT > 0
     */
    getGuardPose: function (fighter, opts = {}) {
      fighter = fighter || {};
      opts = opts || {};
      const recoilT = (typeof fighter.blockRecoilT === 'number')
        ? fighter.blockRecoilT
        : ((typeof opts.blockRecoilT === 'number') ? opts.blockRecoilT : 0);
      const maxRecoil = fighter.blockRecoilMax || opts.blockRecoilMax || 6;
      const recoilDecay = recoilT > 0 ? (recoilT / maxRecoil) : 0;

      // Determine weapon
      const wpnObj = (fighter && typeof fighter.weapon === 'function')
        ? fighter.weapon()
        : ((fighter && fighter.weapon) || (opts && opts.weapon) || {});
      const wpnId = (typeof wpnObj === 'string' ? wpnObj : (wpnObj && wpnObj.id))
        || (fighter && fighter.wi != null && ['pistol', 'laser', 'shotgun', 'rocket'][fighter.wi])
        || (fighter && fighter.currentWeapon)
        || (opts && opts.weaponId)
        || (opts && typeof opts.weapon === 'string' ? opts.weapon : null)
        || 'fists';
      const isKenjutsu = !!(fighter && fighter.custom && fighter.custom.fightingStyle === 'kenjutsu')
        || !!(fighter && (fighter.kind === 'ronin' || fighter.style === 'kenjutsu'));
      const isBlade = wpnId === 'blade' || isKenjutsu;
      const isHeavy = wpnId === 'rocket';
      const isFirearm = wpnId === 'pistol' || wpnId === 'laser' || wpnId === 'shotgun';

      const ha = 0.16 + (recoilDecay * 0.10);
      let hx, hy, ta, armF, armB, blade, bladeFront, bladeA, bladeLen, gun, gunA, gunType;

      if (isBlade) {
        // Tier 1: Blade / Katana
        blade = 1;
        bladeFront = true;
        bladeA = -Math.PI / 4;
        bladeLen = 14;
        gun = 0;
        armF = [-0.95 + recoilDecay * 0.15, -1.85 - recoilDecay * 0.15];
        armB = [-1.15 + recoilDecay * 0.15, -1.95 - recoilDecay * 0.15];
        ta = -Math.PI / 2 + 0.12 - recoilDecay * 0.08;
        hx = -1.2 - recoilDecay * 1.5;
        hy = 1.8 + recoilDecay * 0.8;
      } else if (isFirearm) {
        // Tier 2: Tactical Firearms
        gun = 1;
        gunA = -0.35;
        gunType = wpnId;
        blade = 0;
        bladeFront = false;
        armF = [-0.60 + recoilDecay * 0.15, -1.40 - recoilDecay * 0.15];
        armB = [-0.80 + recoilDecay * 0.15, -1.25 - recoilDecay * 0.15];
        ta = -Math.PI / 2 + 0.08 - recoilDecay * 0.06;
        hx = -0.5 - recoilDecay * 1.0;
        hy = 1.2 + recoilDecay * 0.6;
      } else if (isHeavy) {
        // Tier 3: Heavy Launcher
        gun = 1;
        gunA = 0.40;
        gunType = 'rocket';
        blade = 0;
        bladeFront = false;
        armF = [-0.45 + recoilDecay * 0.15, -1.15 - recoilDecay * 0.15];
        armB = [-1.20 + recoilDecay * 0.15, -0.90 - recoilDecay * 0.15];
        ta = -Math.PI / 2 + 0.28 - recoilDecay * 0.08;
        hx = -2.0 - recoilDecay * 1.8;
        hy = 2.8 + recoilDecay * 0.8;
      } else {
        // Tier 4: Unarmed / Fists
        blade = 0;
        bladeFront = false;
        gun = 0;
        armF = [-1.15 + recoilDecay * 0.20, -2.25 - recoilDecay * 0.15];
        armB = [-0.85 + recoilDecay * 0.20, -2.05 - recoilDecay * 0.15];
        ta = -Math.PI / 2 + 0.18 - recoilDecay * 0.08;
        hx = -1.0 - recoilDecay * 1.8;
        hy = 1.5 + recoilDecay * 0.8;
      }

      const res = {
        hx,
        hy,
        ta,
        ha,
        tail: 2.6,
        armF,
        armB,
        legF: [1.25, 0.55],
        legB: [1.80, 0.60],
        bladeFront: !!bladeFront,
        blade: blade || 0,
        gun: gun || 0,
        recoilDecay
      };
      if (bladeA !== undefined) res.bladeA = bladeA;
      if (bladeLen !== undefined) res.bladeLen = bladeLen;
      if (gunA !== undefined) res.gunA = gunA;
      if (gunType !== undefined) res.gunType = gunType;
      return res;
    },

    /**
     * Dedicated Parry Deflection / Rebound Sequence (12 frames, 3 phases):
     * - Phase 1 (f0-3): Sudden forward deflection pop with opposite-shoulder counter-torque
     *   (armF thrust forward/up, armB drawn back, hips snap forward +2px, spine arched forward).
     * - Phase 2 (f3-6): Tense deflection impact hold.
     * - Phase 3 (f7-12): Snappy cubic ease-out rebound back into counter-attack readiness.
     */
    getParryDeflectPose: function (fighter, opts = {}) {
      opts = opts || {};
      let totalFrames = 12;
      let progress = 0;

      if (typeof fighter === 'number') {
        totalFrames = (typeof opts === 'number') ? opts : ((opts && opts.totalFrames) || 12);
        if (opts && typeof opts.progress === 'number') {
          progress = Math.max(0, Math.min(1, opts.progress));
        } else if (opts && opts.countdown === true) {
          progress = Math.max(0, Math.min(1, 1 - (fighter / totalFrames)));
        } else if (opts && opts.countdown === false) {
          progress = Math.max(0, Math.min(1, fighter / totalFrames));
        } else if (opts && opts.isParryT === true) {
          progress = Math.max(0, Math.min(1, 1 - (fighter / totalFrames)));
        } else {
          // If a direct number 0..12 is passed
          progress = Math.max(0, Math.min(1, fighter / totalFrames));
        }
      } else if (fighter && typeof fighter === 'object') {
        totalFrames = fighter.parryMax || (opts && opts.totalFrames) || 12;
        if (typeof opts.progress === 'number') {
          progress = Math.max(0, Math.min(1, opts.progress));
        } else if (typeof opts.frame === 'number') {
          progress = Math.max(0, Math.min(1, opts.frame / totalFrames));
        } else if (typeof fighter.frame === 'number') {
          progress = Math.max(0, Math.min(1, fighter.frame / totalFrames));
        } else {
          const parryT = typeof fighter.parryT === 'number' ? fighter.parryT : 12;
          progress = Math.max(0, Math.min(1, 1 - (parryT / totalFrames)));
        }
      } else {
        progress = 0;
      }

      totalFrames = Math.max(1, totalFrames);

      // Determine weapon
      const fighterObj = (fighter && typeof fighter === 'object') ? fighter : (opts && typeof opts.fighter === 'object' ? opts.fighter : null);
      const wpnObj = (fighterObj && typeof fighterObj.weapon === 'function')
        ? fighterObj.weapon()
        : ((fighterObj && fighterObj.weapon) || (opts && opts.weapon) || {});
      const wpnId = (typeof wpnObj === 'string' ? wpnObj : (wpnObj && wpnObj.id))
        || (fighterObj && fighterObj.wi != null && ['pistol', 'laser', 'shotgun', 'rocket'][fighterObj.wi])
        || (fighterObj && fighterObj.currentWeapon)
        || (opts && opts.weaponId)
        || (opts && typeof opts.weapon === 'string' ? opts.weapon : null)
        || 'fists';
      const isKenjutsu = !!(fighterObj && fighterObj.custom && fighterObj.custom.fightingStyle === 'kenjutsu');
      const isBlade = wpnId === 'blade' || isKenjutsu;
      const isHeavy = wpnId === 'rocket';
      const isFirearm = wpnId === 'pistol' || wpnId === 'laser' || wpnId === 'shotgun';

      let hx, hy, ta, ha, armF, armB, legF, legB;
      let blade = 0, bladeFront = false, bladeA, bladeLen, gun = 0, gunA, gunType;
      let phase = 1;

      if (isBlade) {
        blade = 1;
        bladeFront = true;
        bladeLen = 14;
        gun = 0;
        if (progress < 0.25) {
          phase = 1;
          const t = progress / 0.25;
          const ease = 1 - Math.pow(1 - t, 2);
          hx = 2.0 * ease;
          hy = 0.5 * ease;
          ta = -Math.PI / 2 + 0.18 * ease;
          ha = -0.10 * ease;
          armF = [lerpAngle(-0.95, -0.25, ease), lerpAngle(-1.85, -1.30, ease)];
          armB = [lerpAngle(-1.15, -1.45, ease), lerpAngle(-1.95, -0.90, ease)];
          legF = [lerpVal(1.25, 1.15, ease), lerpVal(0.55, 0.50, ease)];
          legB = [lerpVal(1.80, 1.95, ease), lerpVal(0.60, 0.35, ease)];
          bladeA = lerpAngle(-Math.PI / 4, -Math.PI / 2 + 0.15, ease);
        } else if (progress <= 0.50) {
          phase = 2;
          const osc = Math.sin((progress - 0.25) / 0.25 * Math.PI * 4) * 0.04;
          hx = 2.0;
          hy = 0.5;
          ta = -Math.PI / 2 + 0.18;
          ha = -0.10;
          armF = [-0.25, -1.30 + osc * 0.5];
          armB = [-1.45, -0.90];
          legF = [1.15, 0.50];
          legB = [1.95, 0.35];
          bladeA = -Math.PI / 2 + 0.15 + osc;
        } else {
          phase = 3;
          const t = (progress - 0.50) / 0.50;
          const ease = 1 - Math.pow(1 - t, 3);
          hx = lerpVal(2.0, 0.0, ease);
          hy = lerpVal(0.5, 0.0, ease);
          ta = lerpAngle(-Math.PI / 2 + 0.18, -Math.PI / 2 + 0.08, ease);
          ha = lerpAngle(-0.10, 0.05, ease);
          armF = [lerpAngle(-0.25, -0.80, ease), lerpAngle(-1.30, -1.75, ease)];
          armB = [lerpAngle(-1.45, -1.15, ease), lerpAngle(-0.90, -1.80, ease)];
          legF = [lerpVal(1.15, 1.25, ease), lerpVal(0.50, 0.55, ease)];
          legB = [lerpVal(1.95, 1.80, ease), lerpVal(0.35, 0.60, ease)];
          bladeA = lerpAngle(-Math.PI / 2 + 0.15, -Math.PI / 4, ease);
        }
      } else if (isFirearm) {
        gun = 1;
        gunType = wpnId;
        blade = 0;
        bladeFront = false;
        if (progress < 0.25) {
          phase = 1;
          const t = progress / 0.25;
          const ease = 1 - Math.pow(1 - t, 2);
          hx = 2.5 * ease;
          hy = 0.4 * ease;
          ta = -Math.PI / 2 + 0.14 * ease;
          ha = -0.08 * ease;
          armF = [lerpAngle(-0.60, -0.10, ease), lerpAngle(-1.40, -1.10, ease)];
          armB = [lerpAngle(-0.80, -1.30, ease), lerpAngle(-1.25, -0.85, ease)];
          legF = [lerpVal(1.25, 1.15, ease), lerpVal(0.55, 0.50, ease)];
          legB = [lerpVal(1.80, 1.95, ease), lerpVal(0.60, 0.35, ease)];
          gunA = lerpAngle(-0.35, -1.14, ease);
        } else if (progress <= 0.50) {
          phase = 2;
          hx = 2.5;
          hy = 0.4;
          ta = -Math.PI / 2 + 0.14;
          ha = -0.08;
          armF = [-0.10, -1.10];
          armB = [-1.30, -0.85];
          legF = [1.15, 0.50];
          legB = [1.95, 0.35];
          gunA = -1.14;
        } else {
          phase = 3;
          const t = (progress - 0.50) / 0.50;
          const ease = 1 - Math.pow(1 - t, 3);
          hx = lerpVal(2.5, 0.0, ease);
          hy = lerpVal(0.4, 0.0, ease);
          ta = lerpAngle(-Math.PI / 2 + 0.14, -Math.PI / 2 + 0.06, ease);
          ha = lerpAngle(-0.08, 0.04, ease);
          armF = [lerpAngle(-0.10, -0.55, ease), lerpAngle(-1.10, -1.35, ease)];
          armB = [lerpAngle(-1.30, -0.85, ease), lerpAngle(-0.85, -1.30, ease)];
          legF = [lerpVal(1.15, 1.25, ease), lerpVal(0.50, 0.55, ease)];
          legB = [lerpVal(1.95, 1.80, ease), lerpVal(0.35, 0.60, ease)];
          gunA = lerpAngle(-1.14, -0.35, ease);
        }
      } else if (isHeavy) {
        gun = 1;
        gunType = 'rocket';
        blade = 0;
        bladeFront = false;
        if (progress < 0.25) {
          phase = 1;
          const t = progress / 0.25;
          const ease = 1 - Math.pow(1 - t, 2);
          hx = 3.0 * ease;
          hy = 0.6 * ease;
          ta = -Math.PI / 2 + 0.24 * ease;
          ha = -0.05 * ease;
          armF = [lerpAngle(-0.45, 0.05, ease), lerpAngle(-1.15, -0.95, ease)];
          armB = [lerpAngle(-1.20, -1.50, ease), lerpAngle(-0.90, -0.70, ease)];
          legF = [lerpVal(1.25, 1.10, ease), lerpVal(0.55, 0.45, ease)];
          legB = [lerpVal(1.80, 2.05, ease), lerpVal(0.60, 0.30, ease)];
          gunA = lerpAngle(0.40, -0.12, ease);
        } else if (progress <= 0.50) {
          phase = 2;
          hx = 3.0;
          hy = 0.6;
          ta = -Math.PI / 2 + 0.24;
          ha = -0.05;
          armF = [0.05, -0.95];
          armB = [-1.50, -0.70];
          legF = [1.10, 0.45];
          legB = [2.05, 0.30];
          gunA = -0.12;
        } else {
          phase = 3;
          const t = (progress - 0.50) / 0.50;
          const ease = 1 - Math.pow(1 - t, 3);
          hx = lerpVal(3.0, 0.0, ease);
          hy = lerpVal(0.6, 0.0, ease);
          ta = lerpAngle(-Math.PI / 2 + 0.24, -Math.PI / 2 + 0.12, ease);
          ha = lerpAngle(-0.05, 0.05, ease);
          armF = [lerpAngle(0.05, -0.40, ease), lerpAngle(-0.95, -1.15, ease)];
          armB = [lerpAngle(-1.50, -1.20, ease), lerpAngle(-0.70, -1.00, ease)];
          legF = [lerpVal(1.10, 1.25, ease), lerpVal(0.45, 0.55, ease)];
          legB = [lerpVal(2.05, 1.80, ease), lerpVal(0.30, 0.60, ease)];
          gunA = lerpAngle(-0.12, 0.40, ease);
        }
      } else {
        // Tier 4: Unarmed / Fists
        blade = 0;
        bladeFront = false;
        gun = 0;
        if (progress < 0.25) {
          phase = 1;
          const t = progress / 0.25;
          const ease = 1 - Math.pow(1 - t, 2);
          hx = 2.0 * ease;
          hy = 0.5 * ease;
          ta = -Math.PI / 2 + 0.22 * ease;
          ha = -0.10 * ease;
          armF = [lerpAngle(-1.15, -0.15, ease), lerpAngle(-2.25, -1.20, ease)];
          armB = [lerpAngle(-0.85, -1.55, ease), lerpAngle(-2.05, -0.75, ease)];
          legF = [lerpVal(1.25, 1.15, ease), lerpVal(0.55, 0.50, ease)];
          legB = [lerpVal(1.80, 1.95, ease), lerpVal(0.60, 0.35, ease)];
        } else if (progress <= 0.50) {
          phase = 2;
          hx = 2.0;
          hy = 0.5;
          ta = -Math.PI / 2 + 0.22;
          ha = -0.10;
          armF = [-0.15, -1.20];
          armB = [-1.55, -0.75];
          legF = [1.15, 0.50];
          legB = [1.95, 0.35];
        } else {
          phase = 3;
          const t = (progress - 0.50) / 0.50;
          const ease = 1 - Math.pow(1 - t, 3);
          hx = lerpVal(2.0, 0.0, ease);
          hy = lerpVal(0.5, 0.0, ease);
          ta = lerpAngle(-Math.PI / 2 + 0.22, -Math.PI / 2 + 0.08, ease);
          ha = lerpAngle(-0.10, 0.05, ease);
          armF = [lerpAngle(-0.15, -0.70, ease), lerpAngle(-1.20, -1.80, ease)];
          armB = [lerpAngle(-1.55, -1.10, ease), lerpAngle(-0.75, -1.60, ease)];
          legF = [lerpVal(1.15, 1.25, ease), lerpVal(0.50, 0.55, ease)];
          legB = [lerpVal(1.95, 1.80, ease), lerpVal(0.35, 0.60, ease)];
        }
      }

      const res = {
        hx,
        hy,
        ta,
        ha,
        tail: 2.8,
        armF,
        armB,
        legF,
        legB,
        bladeFront: !!bladeFront,
        blade: blade || 0,
        gun: gun || 0,
        phase,
        progress
      };
      if (bladeA !== undefined) res.bladeA = bladeA;
      if (bladeLen !== undefined) res.bladeLen = bladeLen;
      if (gunA !== undefined) res.gunA = gunA;
      if (gunType !== undefined) res.gunType = gunType;
      return res;
    },

    /**
     * Realistic 3-Phase Atonic Ragdoll Collapse over 40 frames:
     * - Phase 1 (1-12): Impact cervical snap backward, arms go limp and drop.
     * - Phase 2 (13-26): Knees buckle first, hips drop towards floor.
     * - Phase 3 (27-40): Torso folds forward onto the mat into prone/supine collapse.
     */
    getCollapsePose: function (frame, totalFrames = KO_COLLAPSE_DURATION) {
      frame = Math.max(1, Math.min(totalFrames, frame));

      if (frame <= 12) {
        // Phase 1 (1-12): Head snaps back, arms go limp
        const t = frame / 12;
        return {
          hx: -1 * t,
          hy: 3 * t,
          ta: -Math.PI / 2 - 0.25 * t,
          ha: -0.45 * t,
          tail: 2.0,
          armF: [-0.8 + 2.0 * t, -1.4 + 1.6 * t],
          armB: [-1.1 + 2.3 * t, -1.2 + 1.4 * t],
          legF: [1.5, 0.3],
          legB: [1.6, 0.3],
          blade: 0, gun: 0
        };
      } else if (frame <= 26) {
        // Phase 2 (13-26): Knees buckle first, hips dropping
        const t = (frame - 12) / 14;
        return {
          hx: -1.0 - 0.5 * t,
          hy: 3 + 6 * t,
          ta: (-Math.PI / 2 - 0.25) + (-1.0 - (-Math.PI / 2 - 0.25)) * t,
          ha: -0.45 + 0.25 * t,
          tail: 1.8,
          armF: [1.2 + 0.2 * t, 0.2],
          armB: [1.2 + 0.2 * t, 0.2],
          legF: [1.5 + 0.4 * t, 0.3 + 0.9 * t],
          legB: [1.6 + 0.3 * t, 0.3 + 0.9 * t],
          blade: 0, gun: 0
        };
      } else {
        // Phase 3 (27-40): Torso folds forward onto the mat
        const t = (frame - 26) / 14;
        return {
          hx: -1.5 - 0.5 * t,
          hy: 9 + 5 * t,
          ta: -1.0 + 1.25 * t,
          ha: -0.20 + 0.55 * t,
          tail: 1.5,
          armF: [1.4 + 0.1 * t, 0.2 + 0.4 * t],
          armB: [1.4 + 0.1 * t, 0.2 + 0.4 * t],
          legF: [1.9 + 0.2 * t, 1.2 + 0.2 * t],
          legB: [1.9 + 0.2 * t, 1.2 + 0.2 * t],
          blade: 0, gun: 0
        };
      }
    },

    /**
     * Enhances any standard pose with the combatant's active anatomical state:
     * hit reactions (crunch, snap, whiplash), slips, atonic collapse, or pendulum weave.
     */
    enhancePose: function (basePose, fighter) {
      if (!basePose) return null;
      if (!fighter) return basePose;
      const anat = fighter.anat || (this.initCombatant ? this.initCombatant(fighter) : null);
      if (!anat) return basePose;

      // 1. Atonic KO Collapse
      if (anat.koActive || anat.koCollapse > 0) {
        return this.getCollapsePose(anat.koCollapse || 1, anat.koCollapseMax || KO_COLLAPSE_DURATION);
      }

      // 2. Slip / Level-Change Duck
      if (anat.slipT > 0) {
        return this.getSlipPose(anat.slipT);
      }

      // Clone base pose
      const pose = {
        hx: basePose.hx || 0,
        hy: basePose.hy || 0,
        ta: basePose.ta == null ? -Math.PI / 2 : basePose.ta,
        ha: basePose.ha || 0,
        tail: basePose.tail == null ? 2.9 : basePose.tail,
        armF: [basePose.armF ? basePose.armF[0] : 0, basePose.armF ? basePose.armF[1] : 0],
        armB: [basePose.armB ? basePose.armB[0] : 0, basePose.armB ? basePose.armB[1] : 0],
        legF: [basePose.legF ? basePose.legF[0] : 0, basePose.legF ? basePose.legF[1] : 0],
        legB: [basePose.legB ? basePose.legB[0] : 0, basePose.legB ? basePose.legB[1] : 0],
        bladeA: basePose.bladeA,
        bladeLen: basePose.bladeLen,
        bladeFront: basePose.bladeFront,
        blade: basePose.blade,
        gun: basePose.gun,
        gunA: basePose.gunA
      };

      // 3. Anatomical Hit Reactions
      // Body crunch: spinal flexion +18° (+0.314 rad) & guard dropped
      if (anat.bodyCrunch > 0) {
        const w = anat.bodyCrunch / (anat.bodyCrunchMax || BODY_CRUNCH_DURATION);
        pose.ta += 0.314 * w;
        pose.armF[0] += 0.45 * w;
        pose.armB[0] += 0.45 * w;
        pose.ha += 0.12 * w;
      }

      // Straight head snap: cervical extension -16° (-0.279 rad)
      if (anat.headSnap > 0) {
        const w = anat.headSnap / (anat.headSnapMax || HEAD_SNAP_DURATION);
        pose.ha -= 0.279 * w;
        pose.ta -= 0.10 * w;
        pose.armF[0] -= 0.18 * w;
        pose.armB[0] -= 0.18 * w;
      }

      // Temple whiplash: lateral head roll & knee buckle
      if (anat.templeWhiplash > 0) {
        const w = anat.templeWhiplash / (anat.templeWhiplashMax || TEMPLE_WHIPLASH_DURATION);
        pose.ha += Math.sin(anat.templeWhiplash * 0.7) * 0.28;
        pose.legF[1] += 0.35 * w;
        pose.legB[1] += 0.35 * w;
        pose.hy += 2.5 * w;
        pose.armF[0] = -2.1;
        pose.armF[1] = -1.2;
      }

      // 4. Peek-a-boo Pendulum Weave in Stance / Movement
      if (anat.bodyCrunch <= 0 && anat.headSnap <= 0 && anat.templeWhiplash <= 0 &&
          (fighter.state === 'idle' || fighter.state === 'run' || fighter.state === 'guard' || !fighter.state)) {
        const weave = this.getPendulumWeave(anat.pendulumT || 0);
        pose.hx += weave.wx;
        pose.hy += weave.wy;
        pose.ta += weave.wAngle;
        pose.ha += weave.wHead;
      }

      return pose;
    },

    // =========================================================================
    // 3. COMBAT INTERCEPTION, SLIPS, VULNERABILITY & HIT RESOLUTION
    // =========================================================================

    /**
     * Unified anatomical hit resolution.
     * Handles:
     * - Head slips & level-change evasion (returns 'evaded')
     * - Intercepting counters on attacking opponents (1.4x dmg, vx=0, headSnap, 'COUNTER!')
     * - Body crunch vulnerability (+25% damage on follow-up head strikes)
     * - Hit reactions: bodyCrunch (28f), headSnap (14f), templeWhiplash (25f, 'WHIPLASH')
     * - Knockout triggers & Slow-Motion camera
     */
    applyHit: function (target, dmg, opts = {}, fallbackFn = null) {
      if (!target) return 'hit';
      this.initCombatant(target);
      if (opts.attacker) this.initCombatant(opts.attacker);

      dmg = Math.max(1, Math.round(dmg));

      // 1. HEAD SLIP / LEVEL-CHANGE DUCK EVASION
      if (target.anat && target.anat.slipT > 0) {
        const isHighOrStraight = opts.high || opts.straight || opts.target === 'head' ||
                                (opts.projectile && opts.projectile.isHigh !== false);
        if (isHighOrStraight) {
          // Whistles harmlessly over fighter's ducked head!
          if (NR.fx && typeof NR.fx.num === 'function') {
            try {
              NR.fx.num(target.x + (target.w || 16) / 2, target.y - 8, 'SLIP', '#00f0ff', false);
            } catch (e) {}
          }
          if (NR.audio && typeof NR.audio.play === 'function') {
            try { NR.audio.play('whoosh'); } catch (e) {}
          }
          return 'evaded';
        }
      }

      // 2. INTERCEPTING COUNTER CROSS
      // Hitting an attacker during their wind-up tell or attack startup/lunge
      let interceptMult = 1.0;
      const isTargetAttacking = (target.tellT > 0) || (target.aiState === 'tell') ||
                                (target.state === 'attack' && (target.at || 0) <= 6);
      if (isTargetAttacking) {
        interceptMult = COUNTER_DAMAGE_MUL;
        target.vx = 0; // Halt attacker's forward momentum completely
        target.anat.headSnap = HEAD_SNAP_DURATION; // Snap their head back
        opts.unblockable = true; // Blows directly through any guard
        opts.interceptCounter = true;

        if (NR.fx && typeof NR.fx.num === 'function') {
          try {
            NR.fx.num(target.x + (target.w || 16) / 2, target.y - 12, 'COUNTER!', '#00f0ff', true);
          } catch (e) {}
        }
        if (NR.cam && typeof NR.cam.kick === 'function') {
          try { NR.cam.kick(5); } catch (e) {}
        }
      }

      // 3. BODY CRUNCH VULNERABILITY (+25% DAMAGE)
      // If target's torso is crunched forward and guard pulled down, follow-up head strikes deal +25%
      let bodyCrunchMult = 1.0;
      if (target.anat && target.anat.bodyCrunch > 0) {
        const isHeadStrike = opts.target === 'head' || opts.high || opts.heavy || opts.whiplash;
        if (isHeadStrike) {
          bodyCrunchMult = BODY_CRUNCH_VULN_MUL;
        }
      }

      const effectiveDmg = Math.round(dmg * interceptMult * bodyCrunchMult);

      // Apply direct damage without block/parry interception
      let result = 'hit';
      if (typeof fallbackFn === 'function') {
        result = fallbackFn(target, effectiveDmg, opts) || 'hit';
      } else if (NR.guard && typeof NR.guard.__origApplyHit === 'function') {
        result = NR.guard.__origApplyHit(target, effectiveDmg, opts) || 'hit';
      }

      // 4. HIT REACTION POST-PROCESSING
      if (result === 'hit' || result === 'broken') {
        const isBodyShot = opts.target === 'body' || opts.target === 'low' || opts.body;
        const isWhiplashShot = opts.heavy || opts.finisher || opts.whiplash || opts.target === 'temple';
        const isHeadShot = opts.target === 'head' || opts.straight || (!opts.target && !opts.heavy);

        if (isBodyShot) {
          // Body/liver shot forces spinal flexion (+18°) and pulls guard down for 28 frames
          target.anat.bodyCrunch = BODY_CRUNCH_DURATION;
        } else if (isWhiplashShot) {
          // Heavy hook/finisher to temple whips head laterally, buckles knees, stagger (25 frames)
          target.anat.templeWhiplash = TEMPLE_WHIPLASH_DURATION;
          if (NR.fx && typeof NR.fx.num === 'function') {
            try {
              NR.fx.num(target.x + (target.w || 16) / 2, target.y - 10, 'WHIPLASH', '#ffbe00', true);
            } catch (e) {}
          }
        } else if (isHeadShot) {
          // Straight head shot snaps head and upper torso backward (-16°) for 14 frames
          target.anat.headSnap = HEAD_SNAP_DURATION;
        }

        // Check if lethal / knockout blow
        if ((target.hp != null && (target.hp - effectiveDmg <= 0)) || target.hp <= 0) {
          this.onCombatantDown(target, opts.attacker, opts);
        }
      }

      return result;
    },

    // =========================================================================
    // 4. SLOW-MOTION KNOCKOUT TIME DILATION & ATONIC COLLAPSE
    // =========================================================================

    /**
     * Trigger smooth Slow-Motion KO Time Dilation (~0.25x speed for ~35 real frames).
     */
    triggerKoSlowMo: function (durationFrames = KO_SLOWMO_DURATION) {
      this._koSlowMo = Math.max(this._koSlowMo || 0, durationFrames);
      if (NR.cam && typeof NR.cam.kick === 'function') {
        try { NR.cam.kick(8); } catch (e) {}
      }
    },

    /**
     * Advance slow-motion KO time dilation.
     */
    stepSlowMo: function () {
      if (this._koSlowMo > 0) {
        this._koSlowMo--;
        return { active: true, scale: 0.25, remaining: this._koSlowMo };
      }
      return { active: false, scale: 1.0, remaining: 0 };
    },

    /**
     * Called when a combatant is knocked down to 0 HP.
     * Initiates Atonic KO Collapse and triggers Slow-Motion time dilation on notable knockouts.
     */
    onCombatantDown: function (target, killer, opts = {}) {
      if (!target) return;
      this.initCombatant(target);
      target.anat.koActive = true;
      target.anat.koCollapse = 1;

      // Slow-motion KO camera on final round PvP, boss kill, player death, or heavy/finisher strike
      const isNotableKill = opts.finisher || opts.heavy || target.isOpponent ||
                            target.kind === 'boss' || target.isPvP || target.isPlayer;
      if (isNotableKill) {
        this.triggerKoSlowMo(KO_SLOWMO_DURATION);
      }
    },

    // =========================================================================
    // 5. HOOKS INTO CORE ENGINE, RENDERER, GUARD & COMBATANTS
    // =========================================================================

    hookGuard: function () {
      if (!NR.guard || NR.guard.__origApplyHit) return;
      const orig = NR.guard.applyHit;
      NR.guard.__origApplyHit = orig;

      const self = this;
      NR.guard.applyHit = function (target, dmg, opts) {
        return self.applyHit(target, dmg, opts, orig);
      };
    },

    hookRenderer: function () {
      if (!NR.custom) return;

      // Wrap getInterpolatedPose
      if (NR.custom.getInterpolatedPose && !NR.custom.__origGetInterpolatedPose) {
        const origGetPose = NR.custom.getInterpolatedPose;
        NR.custom.__origGetInterpolatedPose = origGetPose;
        const self = this;

        NR.custom.getInterpolatedPose = function (anim, at, dur) {
          const basePose = origGetPose.apply(this, arguments);
          if (!basePose) return basePose;
          return self.calculateKineticChain(basePose, { at, dur, anim });
        };
      }

      // Wrap renderPose
      if (NR.custom.renderPose && !NR.custom.__origRenderPose) {
        const origRenderPose = NR.custom.renderPose;
        NR.custom.__origRenderPose = origRenderPose;
        const self = this;

        NR.custom.renderPose = function (ctx, pose, custom, theme, entity) {
          const targetEntity = entity || (custom && custom.__entity);
          const enhanced = self.enhancePose(pose, targetEntity);
          return origRenderPose.call(this, ctx, enhanced || pose, custom, theme);
        };
      }
    },

    hookEngineTick: function () {
      if (!NR.engine || NR.engine.__origTick) return;
      const origTick = NR.engine.tick;
      NR.engine.__origTick = origTick;

      const self = this;
      NR.engine.tick = function () {
        if (self.koSlowMo > 0) {
          self.stepSlowMo();
          // Skip 3 out of 4 frames to achieve ~0.25x slow motion
          self.slowMoTickCount = (self.slowMoTickCount || 0) + 1;
          if (self.slowMoTickCount % 4 !== 0) {
            if (NR.input && typeof NR.input.endFrame === 'function') NR.input.endFrame();
            return;
          }
        }
        if (origTick) origTick.apply(this, arguments);
      };
    },

    hookPlayer: function (PlayerClass) {
      if (!PlayerClass || PlayerClass.__anatomyHooked) return;
      PlayerClass.__anatomyHooked = true;

      const origUpdate = PlayerClass.prototype.update;
      const origHurt = PlayerClass.prototype.hurt;
      const origDraw = PlayerClass.prototype.draw;
      const self = this;

      PlayerClass.prototype.update = function () {
        self.initCombatant(this);

        // Check Boxer Slip / Level-Change Duck (decoupled from block key)
        const downHeld = (NR.input && typeof NR.input.down === 'function' && NR.input.down('down')) ||
                         (NR.input && typeof NR.input.key === 'function' && (NR.input.key('KeyS') || NR.input.key('ArrowDown')));

        if (downHeld && !this.dead && (this.guardBreakT || 0) <= 0 && (this.staggerT || 0) <= 0) {
          if (this.anat.slipT <= 0 && (this.state === 'dodge' || this.state === 'crouch' || downHeld)) {
            this.anat.slipT = SLIP_DURATION;
            this.anat.isSlipping = true;
          }
        }

        // Update anatomical timers
        self.updateCombatant(this);

        // Dynamic hurtbox drop during slip (drop height by 40%)
        if (this.anat.slipT > 0) {
          this.anat.isSlipping = true;
          this.origH = this.origH || this.h || 24;
          this.h = Math.round(this.origH * 0.6); // 40% reduction
        } else if (this.origH) {
          this.h = this.origH;
          this.anat.isSlipping = false;
        }

        if (origUpdate) origUpdate.apply(this, arguments);
      };

      PlayerClass.prototype.hurt = function (dmg, dir, opts) {
        opts = opts || {};
        opts.dir = dir;
        self.initCombatant(this);

        // Let anatomy handle slip evasion and intercept counter
        if (this.anat.slipT > 0) {
          const isHighOrStraight = opts.high || opts.straight || opts.target === 'head' ||
                                  (opts.projectile && opts.projectile.isHigh !== false);
          if (isHighOrStraight) {
            if (NR.fx && typeof NR.fx.num === 'function') {
              try { NR.fx.num(this.x + this.w / 2, this.y - 8, 'SLIP', '#00f0ff', false); } catch (e) {}
            }
            return false;
          }
        }

        const ignoreIframe = typeof opts === 'boolean' ? opts : !!(opts && opts.ignoreIframe);
        return origHurt ? origHurt.call(this, dmg, dir, ignoreIframe) : false;
      };

      PlayerClass.prototype.draw = function (ctx, camX, camY) {
        const custom = this.custom || (NR.custom && NR.custom.data) || {};
        const colors = (NR.custom && typeof NR.custom.getColorTheme === 'function')
          ? NR.custom.getColorTheme(custom.primaryColor, custom.secondaryColor, custom.glowColor, custom.suit, custom)
          : ((NR.custom && NR.custom.colors) || {});

        // 1. Draw Atonic Collapse pose if active
        if (this.anat && (this.anat.koActive || this.anat.koCollapse > 0) && NR.custom && NR.custom.renderPose) {
          const collapsePose = self.getCollapsePose(this.anat.koCollapse, KO_COLLAPSE_DURATION);
          const screenX = Math.round(this.x + this.w / 2 - camX);
          const screenY = Math.round(this.y + this.h - camY);

          ctx.save();
          ctx.translate(screenX, screenY);
          if (this.face < 0) ctx.scale(-1, 1);
          ctx.translate(-21, -33);
          NR.custom.renderPose(ctx, collapsePose, custom, colors);
          ctx.restore();
          return;
        }

        // 2. Draw Slip / Duck pose if active
        if (this.anat && this.anat.slipT > 0 && NR.custom && NR.custom.renderPose) {
          const slipPose = self.getSlipPose(this.anat.slipT);
          const screenX = Math.round(this.x + this.w / 2 - camX);
          const screenY = Math.round(this.y + this.h - camY);

          ctx.save();
          ctx.translate(screenX, screenY);
          if (this.face < 0) ctx.scale(-1, 1);
          ctx.translate(-21, -33);
          NR.custom.renderPose(ctx, slipPose, custom, colors);
          ctx.restore();
          return;
        }

        if (origDraw) origDraw.apply(this, arguments);
      };
    },

    hookEnemy: function (EnemyClass) {
      if (!EnemyClass || EnemyClass.__anatomyHooked) return;
      EnemyClass.__anatomyHooked = true;

      const origUpdate = EnemyClass.prototype.update;
      const self = this;

      EnemyClass.prototype.update = function () {
        if (['brawler', 'striker', 'duelist'].includes(this.kind)) {
          self.initCombatant(this);
          self.updateCombatant(this);

          // If atonic collapse active, increment collapse and halt velocity
          if (this.anat.koActive) {
            this.vx *= 0.5;
            if (this.anat.koCollapse >= KO_COLLAPSE_DURATION) {
              this.dead = true;
            }
          }
        }

        if (origUpdate) origUpdate.apply(this, arguments);
      };
    },

    hookPvP: function () {
      if (!NR.pvpArena) return;
      const arena = NR.pvpArena;
      const RemoteClass = arena.RemoteOpponent;
      const self = this;

      if (RemoteClass && !RemoteClass.__anatomyHooked) {
        RemoteClass.__anatomyHooked = true;
        const origUpdate = RemoteClass.prototype.update;

        RemoteClass.prototype.update = function () {
          self.initCombatant(this);
          self.updateCombatant(this);

          if (this.anat.koActive) {
            this.vx *= 0.5;
            if (this.anat.koCollapse >= KO_COLLAPSE_DURATION) {
              this.die();
            }
          }

          if (origUpdate) origUpdate.apply(this, arguments);
        };
      }
    },

    hookAll: function () {
      this.hookGuard();
      this.hookRenderer();
      this.hookEngineTick();
      if (NR.Player) this.hookPlayer(NR.Player);
      if (NR.Enemy) this.hookEnemy(NR.Enemy);
      this.hookPvP();
    }
  };

  // Expose on NR.anatomy
  NR.anatomy = anatomySystem;

  // Initialize hooks immediately and poll briefly for asynchronously loaded modules
  anatomySystem.hookAll();
  const hookInterval = setInterval(() => anatomySystem.hookAll(), 25);
  const hookTimeout = setTimeout(() => clearInterval(hookInterval), 4000);
  if (hookInterval && typeof hookInterval.unref === 'function') hookInterval.unref();
  if (hookTimeout && typeof hookTimeout.unref === 'function') hookTimeout.unref();

})();
