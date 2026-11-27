/**
 * NEON RIFT - Fighting Style Mastery & Authentic Combos System (WP1)
 * 
 * Implements:
 * 1. window.NR.mastery data store with persistent localStorage ('neonrift.v1.mastery')
 * 2. Authentic Belt / Sash / Cord Rank Ladders for all 6 styles:
 *    - Muay Thai: White Prajied -> Yellow -> Blue -> Red -> Kru
 *    - Taekwondo: White Belt (10th Gup) -> Yellow -> Green -> Red -> Black Belt (1st Dan)
 *    - Kyokushin Karate: White Belt -> Orange -> Blue -> Brown -> Black Belt (Shodan)
 *    - Wing Chun: Siu Nim Tau -> Chum Kiu -> Biu Jee -> Muk Yan Jong -> Sifu
 *    - Capoeira: Corda Crua -> Corda Amarela -> Corda Laranja -> Corda Azul -> Mestre
 *    - Kenjutsu: Mudansha -> Shodan -> Sandan -> Godan -> Kensei
 * 3. XP Thresholds: R2 = 400 | R3 = 1,200 | R4 = 2,800 | R5 = 6,000
 * 4. Authentic Combos per Style with Directional / Dodge-Cancel Inputs:
 *    Tokens: J, FJ (Forward+J), BJ (Back+J), DJ (Down+J), UJ (Up+J), AJ (Air J), ADJ (Air Down+J), SJ (Dodge-Cancel J)
 * 5. Timed Input Buffer & Combo Recognizer (longest unlocked suffix match wins)
 * 6. Finisher Gating: Generic Ki Burst for Rank < 5, Style Finisher for Rank 5 or Casual PvP
 * 7. Combat-Only XP Hooks: Landed Hit (+2), Combo (+combo.xp), Finisher (+50), Enemy (+10/+25 elite), Boss (+200), PvP (+60 round, +150 match)
 * 8. Zero XP in Dojo mode (NR.game.mode === 'dojo') & 0.5x multiplier for Bot Duels and Casual PvP
 */

(function () {
  'use strict';

  window.NR = window.NR || {};
  const NR = window.NR;

  const STORAGE_KEY = 'neonrift.v1.mastery';
  const STYLES = ['muay_thai', 'taekwondo', 'karate', 'wing_chun', 'capoeira', 'kenjutsu'];

  // =========================================================================
  // 1. RANK LADDERS & THRESHOLDS (XP: 0 -> 400 -> 1,200 -> 2,800 -> 6,000)
  // =========================================================================

  const RANKS = {
    muay_thai: [
      { rank: 1, name: 'White Prajied', color: '#ffffff', xp: 0 },
      { rank: 2, name: 'Yellow Prajied', color: '#ffd700', xp: 400 },
      { rank: 3, name: 'Blue Prajied', color: '#0088ff', xp: 1200 },
      { rank: 4, name: 'Red Prajied', color: '#ff3344', xp: 2800 },
      { rank: 5, name: 'Kru', color: '#e0a920', xp: 6000 }
    ],
    taekwondo: [
      { rank: 1, name: 'White Belt (10th Gup)', color: '#ffffff', xp: 0 },
      { rank: 2, name: 'Yellow Belt', color: '#ffd700', xp: 400 },
      { rank: 3, name: 'Green Belt', color: '#22c55e', xp: 1200 },
      { rank: 4, name: 'Red Belt', color: '#ef4444', xp: 2800 },
      { rank: 5, name: 'Black Belt (1st Dan)', color: '#111118', xp: 6000 }
    ],
    karate: [
      { rank: 1, name: 'White Belt', color: '#ffffff', xp: 0 },
      { rank: 2, name: 'Orange Belt', color: '#f97316', xp: 400 },
      { rank: 3, name: 'Blue Belt', color: '#0088ff', xp: 1200 },
      { rank: 4, name: 'Brown Belt', color: '#92400e', xp: 2800 },
      { rank: 5, name: 'Black Belt (Shodan)', color: '#111118', xp: 6000 }
    ],
    wing_chun: [
      { rank: 1, name: 'Siu Nim Tau', color: '#cbd5e1', xp: 0 },
      { rank: 2, name: 'Chum Kiu', color: '#38bdf8', xp: 400 },
      { rank: 3, name: 'Biu Jee', color: '#818cf8', xp: 1200 },
      { rank: 4, name: 'Muk Yan Jong', color: '#c084fc', xp: 2800 },
      { rank: 5, name: 'Sifu', color: '#fbbf24', xp: 6000 }
    ],
    capoeira: [
      { rank: 1, name: 'Corda Crua', color: '#e2e8f0', xp: 0 },
      { rank: 2, name: 'Corda Amarela', color: '#facc15', xp: 400 },
      { rank: 3, name: 'Corda Laranja', color: '#fb923c', xp: 1200 },
      { rank: 4, name: 'Corda Azul', color: '#38bdf8', xp: 2800 },
      { rank: 5, name: 'Mestre', color: '#eab308', xp: 6000 }
    ],
    kenjutsu: [
      { rank: 1, name: 'Mudansha', color: '#94a3b8', xp: 0 },
      { rank: 2, name: 'Shodan', color: '#38bdf8', xp: 400 },
      { rank: 3, name: 'Sandan', color: '#a855f7', xp: 1200 },
      { rank: 4, name: 'Godan', color: '#ef4444', xp: 2800 },
      { rank: 5, name: 'Kensei', color: '#eab308', xp: 6000 }
    ]
  };

  function rankFromXp(xp) {
    if (xp >= 6000) return 5;
    if (xp >= 2800) return 4;
    if (xp >= 1200) return 3;
    if (xp >= 400) return 2;
    return 1;
  }

  // =========================================================================
  // 2. AUTHENTIC COMBO TABLES PER STYLE
  // =========================================================================

  const COMBOS = {
    // -----------------------------------------------------------------------
    // 1. MUAY THAI
    // -----------------------------------------------------------------------
    muay_thai: [
      // R1: Jab-Cross-Teep (J J J)
      {
        id: 'mt_teep_chain',
        name: 'JAB-CROSS-TEEP',
        inputs: ['J', 'J', 'J'],
        unlockRank: 1,
        xp: 15,
        hits: [
          { name: 'Lead Jab', anim: 'attack', arc: 'elbowSlash', dur: 16, hit: 3, link: 8, cd: 14, mul: 1.0, reach: 28, bh: 24, knock: 3.0, sfx: 'melee', kick: 2.2, ab: 0.6 },
          { name: 'Straight Cross', anim: 'attack2', arc: 'elbowSlash', dur: 17, hit: 3, link: 8, cd: 14, mul: 1.15, reach: 30, bh: 26, knock: 3.5, sfx: 'melee2', kick: 2.5, ab: 0.65 },
          { name: 'Lead Teep Push Kick', anim: 'attack', arc: 'kickTeep', dur: 18, hit: 4, link: 9, cd: 15, mul: 1.35, reach: 34, bh: 24, knock: 4.8, push: 2.6, sfx: 'sweep', kick: 2.8, ab: 0.7 }
        ]
      },
      // R2: Dutch Combo: Jab-Cross-Hook-Low Kick (J J J DJ)
      {
        id: 'mt_dutch',
        name: 'DUTCH COMBO',
        inputs: ['J', 'J', 'J', 'DJ'],
        unlockRank: 2,
        xp: 20,
        hits: [
          { name: 'Lead Jab', anim: 'attack', arc: 'elbowSlash', dur: 16, hit: 3, link: 8, cd: 14, mul: 1.0, reach: 28, bh: 24, knock: 3.0, sfx: 'melee', kick: 2.2, ab: 0.6 },
          { name: 'Straight Cross', anim: 'attack2', arc: 'elbowSlash', dur: 17, hit: 3, link: 8, cd: 14, mul: 1.15, reach: 30, bh: 26, knock: 3.5, sfx: 'melee2', kick: 2.5, ab: 0.65 },
          { name: 'Left Hook', anim: 'attack', arc: 'elbowSlash', dur: 18, hit: 3, link: 8, cd: 15, mul: 1.30, reach: 30, bh: 26, knock: 4.0, sfx: 'melee2', kick: 2.8, ab: 0.7 },
          { name: 'Heavy Low Shin Kick', anim: 'sweep', arc: 'slashLow', dur: 22, hit: 4, link: 10, cd: 18, mul: 1.70, reach: 38, bh: 18, dy: 7, knock: 5.8, trip: 1, sfx: 'sweep', kick: 3.4, ab: 0.85 }
        ]
      },
      // R3: Cross -> Slashing Elbow (FJ J)
      {
        id: 'mt_slashing_elbow',
        name: 'CROSS-SLASHING ELBOW',
        inputs: ['FJ', 'J'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Forward Lead Cross', anim: 'attack', arc: 'elbowSlash', dur: 17, hit: 3, link: 8, cd: 14, mul: 1.20, reach: 32, bh: 26, knock: 3.5, lunge: 2.2, sfx: 'melee', kick: 2.6, ab: 0.65 },
          { name: 'Slashing Diagonal Elbow', anim: 'attack2', arc: 'elbowSlash', dur: 18, hit: 3, link: 9, cd: 15, mul: 1.55, reach: 34, bh: 28, knock: 5.0, lunge: 3.2, sfx: 'melee2', kick: 3.2, ab: 0.8 }
        ]
      },
      // R3: Clinch Knee (UJ)
      {
        id: 'mt_clinch_knee',
        name: 'CLINCH KNEE',
        inputs: ['UJ'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Rising Spear Knee', anim: 'attack2', arc: 'spearKnee', dur: 19, hit: 4, link: 9, cd: 16, mul: 1.50, reach: 34, bh: 34, knock: 5.2, lift: -5.6, upknock: 1, air: 1, sfx: 'melee2', kick: 3.0, ab: 0.75 }
        ]
      },
      // R4: Spinning Back Elbow (J J BJ)
      {
        id: 'mt_back_elbow',
        name: 'SPINNING BACK ELBOW',
        inputs: ['J', 'J', 'BJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Lead Jab', anim: 'attack', arc: 'elbowSlash', dur: 16, hit: 3, link: 8, cd: 14, mul: 1.0, reach: 28, bh: 24, knock: 3.0, sfx: 'melee', kick: 2.2, ab: 0.6 },
          { name: 'Straight Cross', anim: 'attack2', arc: 'elbowSlash', dur: 17, hit: 3, link: 8, cd: 14, mul: 1.15, reach: 30, bh: 26, knock: 3.5, sfx: 'melee2', kick: 2.5, ab: 0.65 },
          { name: 'Spinning 360 Back Elbow', anim: 'spin', arc: 'elbowSlash', dur: 24, hit: 5, link: 12, cd: 20, mul: 1.95, reach: 40, bh: 30, knock: 7.2, lunge: 3.6, both: 1, big: 1, sfx: 'melee3', kick: 4.5, ab: 0.95 }
        ]
      },
      // R4: Flying Knee (SJ)
      {
        id: 'mt_flying_knee',
        name: 'FLYING KNEE',
        inputs: ['SJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Flying Clinch Knee Rush', anim: 'iai', arc: 'spearKnee', dur: 22, hit: 5, link: 11, cd: 18, mul: 1.70, reach: 48, bh: 26, knock: 6.2, lunge: 6.5, stop: 4, sfx: 'melee2', kick: 4.0, ab: 0.85 }
        ]
      },
      // R5: Teep-Elbow-Knee-Roundhouse Chain (J FJ UJ J)
      {
        id: 'mt_titan_chain',
        name: 'TITAN EXECUTION CHAIN',
        inputs: ['J', 'FJ', 'UJ', 'J'],
        unlockRank: 5,
        xp: 40,
        hits: [
          { name: 'Teep Push Kick', anim: 'attack', arc: 'kickTeep', dur: 16, hit: 3, link: 8, cd: 14, mul: 1.20, reach: 34, bh: 24, knock: 3.5, sfx: 'sweep', kick: 2.6, ab: 0.65 },
          { name: 'Slashing Elbow', anim: 'attack2', arc: 'elbowSlash', dur: 17, hit: 3, link: 8, cd: 14, mul: 1.35, reach: 32, bh: 26, knock: 4.2, lunge: 2.5, sfx: 'melee', kick: 3.0, ab: 0.7 },
          { name: 'Clinch Spear Knee', anim: 'attack2', arc: 'spearKnee', dur: 19, hit: 4, link: 9, cd: 16, mul: 1.60, reach: 34, bh: 30, knock: 5.5, lift: -4.5, sfx: 'melee2', kick: 3.6, ab: 0.8 },
          { name: '360° Shin Roundhouse Whip', anim: 'spin', arc: 'shinRoundhouse', dur: 28, hit: 6, link: 28, cd: 24, mul: 2.25, reach: 44, bh: 32, knock: 8.2, lunge: 4.5, big: 1, both: 1, sfx: 'melee3', kick: 5.5, ab: 1.05 }
        ]
      }
    ],

    // -----------------------------------------------------------------------
    // 2. TAEKWONDO
    // -----------------------------------------------------------------------
    taekwondo: [
      // R1: Ap Chagi -> Dollyo Chagi (J J)
      {
        id: 'tkd_ap_dollyo',
        name: 'AP CHAGI - DOLLYO CHAGI',
        inputs: ['J', 'J'],
        unlockRank: 1,
        xp: 15,
        hits: [
          { name: 'Ap Chagi Front Snap', anim: 'attack', arc: 'snapFrontKick', dur: 16, hit: 3, link: 6, cd: 14, mul: 1.10, reach: 38, bh: 24, knock: 3.2, sfx: 'sweep', kick: 2.4, ab: 0.6 },
          { name: 'Dollyo Chagi Crescent', anim: 'attack2', arc: 'crescentKick', dur: 17, hit: 3, link: 7, cd: 14, mul: 1.30, reach: 40, bh: 26, knock: 4.2, sfx: 'melee2', kick: 2.8, ab: 0.7 }
        ]
      },
      // R2: Cut Kick -> Dwi Chagi (J FJ)
      {
        id: 'tkd_cut_dwi',
        name: 'CUT KICK - DWI CHAGI',
        inputs: ['J', 'FJ'],
        unlockRank: 2,
        xp: 20,
        hits: [
          { name: 'Cut Kick', anim: 'attack', arc: 'snapFrontKick', dur: 16, hit: 3, link: 6, cd: 14, mul: 1.15, reach: 38, bh: 24, knock: 3.5, lunge: 2.6, sfx: 'sweep', kick: 2.6, ab: 0.65 },
          { name: 'Dwi Chagi Spinning Back Kick', anim: 'attack3', arc: 'dwiChagi', dur: 20, hit: 4, link: 8, cd: 16, mul: 1.70, reach: 44, bh: 28, knock: 6.5, lunge: 4.8, sfx: 'melee3', kick: 3.8, ab: 0.85 }
        ]
      },
      // R3: Dubal Dangsang (J J J)
      {
        id: 'tkd_dubal',
        name: 'DUBAL DANGSANG',
        inputs: ['J', 'J', 'J'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Low Snap Kick', anim: 'attack', arc: 'snapFrontKick', dur: 16, hit: 3, link: 6, cd: 14, mul: 1.05, reach: 38, bh: 22, knock: 3.0, sfx: 'sweep', kick: 2.4, ab: 0.6 },
          { name: 'High Crescent Kick', anim: 'attack2', arc: 'crescentKick', dur: 17, hit: 3, link: 7, cd: 14, mul: 1.25, reach: 40, bh: 26, knock: 4.0, sfx: 'melee2', kick: 2.8, ab: 0.7 },
          { name: 'Dubal Double Flying Kick', anim: 'spin', arc: 'tornado540', dur: 22, hit: 4, link: 9, cd: 18, mul: 1.75, reach: 44, bh: 30, knock: 6.2, lift: -3.8, lunge: 3.8, sfx: 'melee3', kick: 4.0, ab: 0.9 }
        ]
      },
      // R3: Naeryo Axe Kick (ADJ)
      {
        id: 'tkd_naeryo',
        name: 'NAERYO AXE KICK',
        inputs: ['ADJ'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Naeryo Axe Kick Dive', anim: 'dive', arc: 'slashDive', dur: 200, hit: 3, link: 999, cd: 24, mul: 1.65, reach: 34, bh: 42, knock: 5.8, dive: 1, sfx: 'dive', kick: 3.8, ab: 0.8 }
        ]
      },
      // R4: Dolgae Tornado (SJ)
      {
        id: 'tkd_dolgae',
        name: 'DOLGAE TORNADO',
        inputs: ['SJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Dolgae 360 Tornado Kick', anim: 'iai', arc: 'tornado540', dur: 22, hit: 4, link: 9, cd: 18, mul: 1.80, reach: 48, bh: 30, knock: 6.8, lunge: 6.2, stop: 4, big: 1, sfx: 'melee2', kick: 4.2, ab: 0.9 }
        ]
      },
      // R4: Dwi Huryeo Spin Hook (J J BJ)
      {
        id: 'tkd_dwi_huryeo',
        name: 'DWI HURYEO SPIN HOOK',
        inputs: ['J', 'J', 'BJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Front Snap Kick', anim: 'attack', arc: 'snapFrontKick', dur: 16, hit: 3, link: 6, cd: 14, mul: 1.05, reach: 38, bh: 24, knock: 3.0, sfx: 'sweep', kick: 2.4, ab: 0.6 },
          { name: 'In-Out Crescent', anim: 'attack2', arc: 'crescentKick', dur: 17, hit: 3, link: 7, cd: 14, mul: 1.25, reach: 40, bh: 26, knock: 3.8, sfx: 'melee2', kick: 2.8, ab: 0.7 },
          { name: 'Dwi Huryeo 360 Spin Hook Kick', anim: 'spin', arc: 'dwiChagi', dur: 26, hit: 5, link: 12, cd: 20, mul: 2.10, reach: 48, bh: 32, knock: 8.0, lunge: 4.2, big: 1, both: 1, sfx: 'melee3', kick: 4.8, ab: 1.0 }
        ]
      },
      // R5: 540 Kick Chain (J J FJ UJ)
      {
        id: 'tkd_540_chain',
        name: 'FLYING 540 TORNADO CHAIN',
        inputs: ['J', 'J', 'FJ', 'UJ'],
        unlockRank: 5,
        xp: 40,
        hits: [
          { name: 'Snapping Front Kick', anim: 'attack', arc: 'snapFrontKick', dur: 16, hit: 3, link: 6, cd: 14, mul: 1.10, reach: 38, bh: 24, knock: 3.2, sfx: 'sweep', kick: 2.4, ab: 0.6 },
          { name: 'In-to-Out Crescent Kick', anim: 'attack2', arc: 'crescentKick', dur: 17, hit: 3, link: 7, cd: 14, mul: 1.30, reach: 40, bh: 26, knock: 4.0, sfx: 'melee2', kick: 2.8, ab: 0.7 },
          { name: 'Dwi Chagi Back Kick', anim: 'attack3', arc: 'dwiChagi', dur: 20, hit: 4, link: 8, cd: 16, mul: 1.65, reach: 44, bh: 28, knock: 6.0, lunge: 3.8, sfx: 'melee3', kick: 3.8, ab: 0.85 },
          { name: 'Flying 540° Tornado Hook', anim: 'spin', arc: 'tornado540', dur: 28, hit: 5, link: 24, cd: 22, mul: 2.30, reach: 50, bh: 34, knock: 8.8, lift: -4.8, lunge: 5.2, big: 1, both: 1, sfx: 'melee3', kick: 5.5, ab: 1.1 }
        ]
      }
    ],

    // -----------------------------------------------------------------------
    // 3. KYOKUSHIN KARATE
    // -----------------------------------------------------------------------
    karate: [
      // R1: Oi-zuki -> Gyaku-zuki (J J)
      {
        id: 'kk_oi_gyaku',
        name: 'OI-ZUKI - GYAKU-ZUKI',
        inputs: ['J', 'J'],
        unlockRank: 1,
        xp: 15,
        hits: [
          { name: 'Oi-Zuki Stepping Punch', anim: 'attack', arc: 'oiZuki', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.25, reach: 32, bh: 26, knock: 4.2, push: 2.2, sfx: 'melee', kick: 2.8, ab: 0.7 },
          { name: 'Gyaku-Zuki Reverse Punch', anim: 'attack2', arc: 'oiZuki', dur: 19, hit: 4, link: 9, cd: 16, mul: 1.50, reach: 34, bh: 26, knock: 5.2, push: 2.6, sfx: 'melee2', kick: 3.2, ab: 0.75 }
        ]
      },
      // R2: Gyaku-zuki -> Gedan Mawashi (J J DJ)
      {
        id: 'kk_gyaku_gedan',
        name: 'GYAKU-ZUKI - GEDAN MAWASHI',
        inputs: ['J', 'J', 'DJ'],
        unlockRank: 2,
        xp: 20,
        hits: [
          { name: 'Oi-Zuki Punch', anim: 'attack', arc: 'oiZuki', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.25, reach: 32, bh: 26, knock: 4.2, sfx: 'melee', kick: 2.8, ab: 0.7 },
          { name: 'Gyaku-Zuki Punch', anim: 'attack2', arc: 'oiZuki', dur: 19, hit: 4, link: 9, cd: 16, mul: 1.45, reach: 34, bh: 26, knock: 5.0, sfx: 'melee2', kick: 3.2, ab: 0.75 },
          { name: 'Heavy Gedan Mawashi Low Kick', anim: 'sweep', arc: 'gedanKick', dur: 22, hit: 5, link: 10, cd: 18, mul: 1.90, reach: 40, bh: 20, dy: 8, knock: 7.0, trip: 1, sfx: 'sweep', kick: 3.8, ab: 0.9 }
        ]
      },
      // R3: Shuto Uchi - Mae Geri - Ushiro Geri (FJ J J)
      {
        id: 'kk_shuto_mae_ushiro',
        name: 'SHUTO UCHI - MAE GERI - USHIRO GERI',
        inputs: ['FJ', 'J', 'J'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Shuto Knife-Hand Chop', anim: 'attack', arc: 'shutoChop', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.35, reach: 34, bh: 28, knock: 4.5, lunge: 2.4, sfx: 'melee2', kick: 3.0, ab: 0.75 },
          { name: 'Mae Geri Thrust Kick', anim: 'attack2', arc: 'snapFrontKick', dur: 19, hit: 4, link: 9, cd: 16, mul: 1.55, reach: 36, bh: 26, knock: 5.5, sfx: 'sweep', kick: 3.4, ab: 0.8 },
          { name: 'Ushiro Geri Heel Blast', anim: 'attack3', arc: 'dwiChagi', dur: 24, hit: 5, link: 12, cd: 20, mul: 1.95, reach: 42, bh: 28, knock: 7.5, lunge: 3.8, big: 1, sfx: 'melee3', kick: 4.5, ab: 0.95 }
        ]
      },
      // R4: Ushiro Mawashi (J J BJ)
      {
        id: 'kk_ushiro_mawashi',
        name: 'USHIRO MAWASHI',
        inputs: ['J', 'J', 'BJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Oi-Zuki Punch', anim: 'attack', arc: 'oiZuki', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.25, reach: 32, bh: 26, knock: 4.2, sfx: 'melee', kick: 2.8, ab: 0.7 },
          { name: 'Gyaku-Zuki Punch', anim: 'attack2', arc: 'oiZuki', dur: 19, hit: 4, link: 9, cd: 16, mul: 1.45, reach: 34, bh: 26, knock: 5.0, sfx: 'melee2', kick: 3.2, ab: 0.75 },
          { name: 'Ushiro Mawashi Wheel Kick', anim: 'spin', arc: 'dwiChagi', dur: 28, hit: 6, link: 14, cd: 22, mul: 2.20, reach: 46, bh: 32, knock: 8.8, lunge: 4.0, big: 1, both: 1, sfx: 'melee3', kick: 5.2, ab: 1.05 }
        ]
      },
      // R4: Kakato Otoshi (ADJ)
      {
        id: 'kk_kakato_otoshi',
        name: 'KAKATO OTOSHI',
        inputs: ['ADJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Kakato Otoshi Axe Splitter', anim: 'dive', arc: 'slashDive', dur: 200, hit: 4, link: 999, cd: 24, mul: 1.75, reach: 32, bh: 42, knock: 6.8, dive: 1, sfx: 'dive', kick: 4.2, ab: 0.85 }
        ]
      },
      // R5: Morote Tsuki Chain (J J J FJ)
      {
        id: 'kk_morote_chain',
        name: 'MOROTE TSUKI CHAIN',
        inputs: ['J', 'J', 'J', 'FJ'],
        unlockRank: 5,
        xp: 40,
        hits: [
          { name: 'Oi-Zuki Stepping Punch', anim: 'attack', arc: 'oiZuki', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.25, reach: 32, bh: 26, knock: 4.2, sfx: 'melee', kick: 2.8, ab: 0.7 },
          { name: 'Shuto Knife-Hand Chop', anim: 'attack2', arc: 'shutoChop', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.40, reach: 34, bh: 28, knock: 4.8, sfx: 'melee2', kick: 3.2, ab: 0.75 },
          { name: 'Heavy Mawashi Low Kick', anim: 'sweep', arc: 'gedanKick', dur: 21, hit: 5, link: 10, cd: 17, mul: 1.75, reach: 38, bh: 26, knock: 6.0, sfx: 'sweep', kick: 3.8, ab: 0.85 },
          { name: 'Morote Seiken Twin-Palm Tsuki', anim: 'attack3', arc: 'moroteTsuki', dur: 30, hit: 6, link: 30, cd: 26, mul: 2.35, reach: 46, bh: 32, knock: 9.2, lunge: 4.8, stop: 6, big: 1, sfx: 'melee3', kick: 5.8, ab: 1.1 }
        ]
      }
    ],

    // -----------------------------------------------------------------------
    // 4. WING CHUN
    // -----------------------------------------------------------------------
    wing_chun: [
      // R1: Lin Wan Kuen chain punch (J J J)
      {
        id: 'wc_lin_wan_kuen',
        name: 'LIN WAN KUEN',
        inputs: ['J', 'J', 'J'],
        unlockRank: 1,
        xp: 15,
        hits: [
          { name: 'Lead Chain Punch', anim: 'attack', arc: 'chainPunch', dur: 14, hit: 2, link: 6, cd: 12, mul: 0.95, reach: 28, bh: 24, knock: 2.5, push: 1.0, sfx: 'melee', kick: 1.8, ab: 0.55 },
          { name: 'Centerline Punch 2', anim: 'attack2', arc: 'chainPunch', dur: 14, hit: 2, link: 6, cd: 12, mul: 1.05, reach: 30, bh: 24, knock: 2.8, push: 1.2, sfx: 'melee', kick: 2.0, ab: 0.6 },
          { name: 'Lin Wan Kuen 3x Burst', anim: 'attack', arc: 'chainPunch', dur: 16, hit: 3, link: 7, cd: 14, mul: 1.40, reach: 32, bh: 26, knock: 4.8, push: 2.0, sfx: 'melee2', kick: 2.6, ab: 0.7 }
        ]
      },
      // R2: Pak Sao Punch (FJ J)
      {
        id: 'wc_pak_sao',
        name: 'PAK SAO PUNCH',
        inputs: ['FJ', 'J'],
        unlockRank: 2,
        xp: 20,
        hits: [
          { name: 'Pak Sao Trap & Deflect', anim: 'attack', arc: 'pakSao', dur: 15, hit: 3, link: 7, cd: 13, mul: 1.15, reach: 30, bh: 26, knock: 3.2, lunge: 2.6, sfx: 'block', kick: 2.4, ab: 0.65 },
          { name: 'Straight Thrust Palm', anim: 'attack2', arc: 'chainPunch', dur: 16, hit: 3, link: 8, cd: 14, mul: 1.45, reach: 32, bh: 26, knock: 5.0, lunge: 2.8, sfx: 'melee2', kick: 3.0, ab: 0.75 }
        ]
      },
      // R2: Lap Sao Backfist (J BJ)
      {
        id: 'wc_lap_sao',
        name: 'LAP SAO BACKFIST',
        inputs: ['J', 'BJ'],
        unlockRank: 2,
        xp: 20,
        hits: [
          { name: 'Lead Centerline Strike', anim: 'attack', arc: 'chainPunch', dur: 14, hit: 2, link: 6, cd: 12, mul: 1.0, reach: 28, bh: 24, knock: 2.6, sfx: 'melee', kick: 2.0, ab: 0.6 },
          { name: 'Lap Sao Pulling Backfist', anim: 'attack2', arc: 'biuJee', dur: 18, hit: 3, link: 8, cd: 15, mul: 1.55, reach: 34, bh: 28, knock: 5.5, both: 1, sfx: 'melee2', kick: 3.2, ab: 0.8 }
        ]
      },
      // R3: Bong-Tan Counter (SJ)
      {
        id: 'wc_bong_tan',
        name: 'BONG-TAN COUNTER',
        inputs: ['SJ'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Bong-Tan Deflect & Strike', anim: 'iai', arc: 'pakSao', dur: 18, hit: 3, link: 8, cd: 15, mul: 1.60, reach: 36, bh: 28, knock: 5.8, lunge: 4.2, stop: 3, sfx: 'block', kick: 3.4, ab: 0.8 }
        ]
      },
      // R3: Jing Gerk (DJ)
      {
        id: 'wc_jing_gerk',
        name: 'JING GERK',
        inputs: ['DJ'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Jing Gerk Centerline Front Kick', anim: 'sweep', arc: 'slashLow', dur: 18, hit: 3, link: 8, cd: 15, mul: 1.35, reach: 36, bh: 20, dy: 6, knock: 5.0, trip: 1, sfx: 'sweep', kick: 2.8, ab: 0.7 }
        ]
      },
      // R4: Biu Jee Thrust (FJ FJ)
      {
        id: 'wc_biu_jee',
        name: 'BIU JEE THRUST',
        inputs: ['FJ', 'FJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Darting Finger Thrust', anim: 'attack', arc: 'biuJee', dur: 15, hit: 3, link: 7, cd: 13, mul: 1.30, reach: 38, bh: 26, knock: 4.0, lunge: 3.2, sfx: 'melee2', kick: 3.0, ab: 0.75 },
          { name: 'Biu Jee Piercing Overdrive', anim: 'attack3', arc: 'biuJee', dur: 20, hit: 4, link: 10, cd: 17, mul: 1.85, reach: 44, bh: 26, knock: 7.0, lunge: 4.8, big: 1, sfx: 'melee3', kick: 4.4, ab: 0.95 }
        ]
      },
      // R4: Kup Jarn Elbows (J J UJ)
      {
        id: 'wc_kup_jarn',
        name: 'KUP JARN ELBOWS',
        inputs: ['J', 'J', 'UJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Centerline Punch 1', anim: 'attack', arc: 'chainPunch', dur: 14, hit: 2, link: 6, cd: 12, mul: 0.95, reach: 28, bh: 24, knock: 2.5, sfx: 'melee', kick: 1.8, ab: 0.55 },
          { name: 'Centerline Punch 2', anim: 'attack2', arc: 'chainPunch', dur: 14, hit: 2, link: 6, cd: 12, mul: 1.05, reach: 30, bh: 24, knock: 2.8, sfx: 'melee', kick: 2.0, ab: 0.6 },
          { name: 'Kup Jarn Upward Elbow Smash', anim: 'attack2', arc: 'slashUp', dur: 22, hit: 4, link: 10, cd: 18, mul: 1.90, reach: 36, bh: 32, knock: 7.2, lift: -4.8, upknock: 1, sfx: 'melee3', kick: 4.2, ab: 0.9 }
        ]
      },
      // R5: Cun Jin One-Inch Chain (J J J J)
      {
        id: 'wc_cun_jin_chain',
        name: 'CUN JIN ONE-INCH CHAIN',
        inputs: ['J', 'J', 'J', 'J'],
        unlockRank: 5,
        xp: 40,
        hits: [
          { name: 'Pak Sao Trap & Palm', anim: 'attack', arc: 'pakSao', dur: 14, hit: 2, link: 6, cd: 12, mul: 1.05, reach: 30, bh: 24, knock: 3.0, sfx: 'melee', kick: 2.2, ab: 0.6 },
          { name: 'Biu Jee Darting Thrust', anim: 'attack2', arc: 'biuJee', dur: 15, hit: 3, link: 7, cd: 13, mul: 1.25, reach: 34, bh: 26, knock: 3.8, sfx: 'melee2', kick: 2.6, ab: 0.7 },
          { name: 'Lin Wan Kuen 3x Chain', anim: 'attack', arc: 'chainPunch', dur: 16, hit: 3, link: 7, cd: 14, mul: 1.50, reach: 34, bh: 26, knock: 4.8, sfx: 'melee2', kick: 3.2, ab: 0.8 },
          { name: 'One-Inch Kinetic Burst (Cun Jin)', anim: 'attack3', arc: 'cunJin', dur: 26, hit: 5, link: 26, cd: 24, mul: 2.35, reach: 40, bh: 30, knock: 9.0, lunge: 4.2, stop: 6, big: 1, sfx: 'melee3', kick: 5.5, ab: 1.1 }
        ]
      }
    ],

    // -----------------------------------------------------------------------
    // 5. CAPOEIRA
    // -----------------------------------------------------------------------
    capoeira: [
      // R1: Meia Lua de Frente -> Queixada (J J)
      {
        id: 'cap_meia_queixada',
        name: 'MEIA LUA DE FRENTE - QUEIXADA',
        inputs: ['J', 'J'],
        unlockRank: 1,
        xp: 15,
        hits: [
          { name: 'Meia Lua de Frente Low', anim: 'sweep', arc: 'marteloKick', dur: 17, hit: 3, link: 7, cd: 14, mul: 1.10, reach: 36, bh: 22, knock: 3.5, sfx: 'sweep', kick: 2.4, ab: 0.6 },
          { name: 'Queixada Spinning Crescent', anim: 'attack2', arc: 'armadaKick', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.35, reach: 38, bh: 26, knock: 4.4, sfx: 'melee2', kick: 2.8, ab: 0.7 }
        ]
      },
      // R2: Armada (J FJ)
      {
        id: 'cap_armada',
        name: 'ARMADA',
        inputs: ['J', 'FJ'],
        unlockRank: 2,
        xp: 20,
        hits: [
          { name: 'Low Crescent Feint', anim: 'sweep', arc: 'marteloKick', dur: 16, hit: 3, link: 7, cd: 14, mul: 1.05, reach: 34, bh: 20, knock: 3.0, sfx: 'sweep', kick: 2.4, ab: 0.6 },
          { name: 'Armada Spinning Jump Kick', anim: 'attack2', arc: 'armadaKick', dur: 19, hit: 4, link: 8, cd: 15, mul: 1.60, reach: 40, bh: 28, knock: 5.8, lunge: 3.8, sfx: 'melee2', kick: 3.2, ab: 0.8 }
        ]
      },
      // R2: Martelo (UJ)
      {
        id: 'cap_martelo',
        name: 'MARTELO',
        inputs: ['UJ'],
        unlockRank: 2,
        xp: 20,
        hits: [
          { name: 'Martelo High Snap Kick', anim: 'attack2', arc: 'marteloKick', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.45, reach: 38, bh: 34, knock: 5.2, lift: -5.2, upknock: 1, sfx: 'melee2', kick: 3.0, ab: 0.75 }
        ]
      },
      // R3: Rasteira (DJ)
      {
        id: 'cap_rasteira',
        name: 'RASTEIRA',
        inputs: ['DJ'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Rasteira Floor Slide Sweep', anim: 'sweep', arc: 'rasteiraSlide', dur: 20, hit: 4, link: 9, cd: 16, mul: 1.50, reach: 42, bh: 14, dy: 8, knock: 5.4, lunge: 4.4, trip: 1, lowProfile: true, sfx: 'sweep', kick: 3.2, ab: 0.8 }
        ]
      },
      // R3: Banda Sweep (J DJ)
      {
        id: 'cap_banda',
        name: 'BANDA SWEEP',
        inputs: ['J', 'DJ'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Ginga Feint Strike', anim: 'sweep', arc: 'marteloKick', dur: 16, hit: 3, link: 7, cd: 14, mul: 1.05, reach: 32, bh: 22, knock: 3.0, sfx: 'sweep', kick: 2.2, ab: 0.6 },
          { name: 'Banda Floor Hook Trip', anim: 'sweep', arc: 'rasteiraSlide', dur: 20, hit: 4, link: 9, cd: 16, mul: 1.60, reach: 44, bh: 16, dy: 8, knock: 6.0, trip: 1, lowProfile: true, sfx: 'sweep', kick: 3.4, ab: 0.85 }
        ]
      },
      // R4: Aú Batido (SJ)
      {
        id: 'cap_au_batido',
        name: 'AU BATIDO',
        inputs: ['SJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Aú Batido Handstand Spring Kick', anim: 'iai', arc: 'armadaKick', dur: 22, hit: 4, link: 9, cd: 18, mul: 1.85, reach: 46, bh: 32, knock: 7.0, lift: -4.2, lunge: 4.8, big: 1, sfx: 'melee3', kick: 4.2, ab: 0.95 }
        ]
      },
      // R4: Meia Lua de Compasso (J J J)
      {
        id: 'cap_compasso',
        name: 'MEIA LUA DE COMPASSO',
        inputs: ['J', 'J', 'J'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Martelo Low Crescent', anim: 'sweep', arc: 'marteloKick', dur: 16, hit: 3, link: 7, cd: 14, mul: 1.10, reach: 34, bh: 20, knock: 3.2, sfx: 'sweep', kick: 2.4, ab: 0.6 },
          { name: 'Armada Spinning Kick', anim: 'attack2', arc: 'armadaKick', dur: 17, hit: 3, link: 7, cd: 14, mul: 1.35, reach: 38, bh: 26, knock: 4.4, sfx: 'melee2', kick: 2.8, ab: 0.7 },
          { name: 'Meia Lua de Compasso 360° Handstand Scythe', anim: 'spin', arc: 'meiaLuaKick', dur: 28, hit: 6, link: 28, cd: 24, mul: 2.30, reach: 48, bh: 32, knock: 8.5, lunge: 3.8, big: 1, both: 1, lowProfile: true, sfx: 'melee4', kick: 5.5, ab: 1.05 }
        ]
      },
      // R5: Parafuso / Helicóptero (AJ)
      {
        id: 'cap_parafuso',
        name: 'PARAFUSO',
        inputs: ['AJ'],
        unlockRank: 5,
        xp: 40,
        hits: [
          { name: 'Parafuso Helicopter 360 Air Kick', anim: 'airslash', arc: 'meiaLuaKick', dur: 22, hit: 4, link: 8, cd: 16, mul: 1.90, reach: 46, bh: 32, knock: 6.8, both: 1, air: 1, big: 1, sfx: 'melee3', kick: 4.4, ab: 0.95 }
        ]
      }
    ],

    // -----------------------------------------------------------------------
    // 6. KENJUTSU
    // -----------------------------------------------------------------------
    kenjutsu: [
      // R1: Kesa-giri -> Gyaku-kesa (J J)
      {
        id: 'kj_kesa_gyaku',
        name: 'KESA-GIRI - GYAKU-KESA',
        inputs: ['J', 'J'],
        unlockRank: 1,
        xp: 15,
        hits: [
          { name: 'Kesa-giri Diagonal Cut', anim: 'attack', arc: 'slash', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.05, reach: 34, bh: 24, knock: 3.2, push: 1.2, sfx: 'melee', kick: 2.4, ab: 0.6 },
          { name: 'Gyaku-kesa Reverse Slash', anim: 'attack2', arc: 'slashUp', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.25, reach: 36, bh: 26, knock: 3.8, push: 1.5, sfx: 'melee2', kick: 2.8, ab: 0.7 }
        ]
      },
      // R2: Kiri-age -> Dō-giri (J J UJ)
      {
        id: 'kj_kiriage_dogiri',
        name: 'KIRI-AGE - DO-GIRI',
        inputs: ['J', 'J', 'UJ'],
        unlockRank: 2,
        xp: 20,
        hits: [
          { name: 'Kesa-giri First Cut', anim: 'attack', arc: 'slash', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.05, reach: 34, bh: 24, knock: 3.2, sfx: 'melee', kick: 2.4, ab: 0.6 },
          { name: 'Kiri-age Rising Blade', anim: 'attack2', arc: 'slashUp', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.25, reach: 36, bh: 30, knock: 4.2, lift: -4.8, upknock: 1, sfx: 'melee2', kick: 2.8, ab: 0.7 },
          { name: 'Dō-giri Horizontal Cleave', anim: 'attack3', arc: 'slashBig', dur: 22, hit: 5, link: 10, cd: 18, mul: 1.75, reach: 44, bh: 28, knock: 6.5, lunge: 3.6, big: 1, sfx: 'melee3', kick: 4.0, ab: 0.85 }
        ]
      },
      // R3: Tsuki Thrust (FJ)
      {
        id: 'kj_tsuki',
        name: 'TSUKI THRUST',
        inputs: ['FJ'],
        unlockRank: 3,
        xp: 25,
        hits: [
          { name: 'Tsuki Piercing Thrust', anim: 'iai', arc: 'slashThrust', dur: 20, hit: 4, link: 9, cd: 16, mul: 1.55, reach: 48, bh: 20, knock: 5.8, lunge: 5.2, sfx: 'iai', kick: 3.5, ab: 0.8 }
        ]
      },
      // R4: Iai-nuki Draw Cut (SJ)
      {
        id: 'kj_iai_nuki',
        name: 'IAI-NUKI DRAW CUT',
        inputs: ['SJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Iai-nuki Instant Draw Cut', anim: 'iai', arc: 'slashThrust', dur: 22, hit: 5, link: 11, cd: 18, mul: 1.90, reach: 52, bh: 22, knock: 6.8, lunge: 6.8, stop: 5, big: 1, sfx: 'iai', kick: 4.4, ab: 0.95 }
        ]
      },
      // R4: Kiri-otoshi (ADJ)
      {
        id: 'kj_kiri_otoshi',
        name: 'KIRI-OTOSHI',
        inputs: ['ADJ'],
        unlockRank: 4,
        xp: 35,
        hits: [
          { name: 'Kiri-otoshi Helm Splitter Dive', anim: 'dive', arc: 'slashDive', dur: 200, hit: 3, link: 999, cd: 24, mul: 1.70, reach: 30, bh: 42, knock: 6.0, dive: 1, sfx: 'dive', kick: 4.0, ab: 0.85 }
        ]
      },
      // R5: Full Tachi Chain (J J J J)
      {
        id: 'kj_full_tachi',
        name: 'FULL TACHI CHAIN',
        inputs: ['J', 'J', 'J', 'J'],
        unlockRank: 5,
        xp: 40,
        hits: [
          { name: 'Ichi no Tachi First Cut', anim: 'attack', arc: 'slash', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.05, reach: 34, bh: 24, knock: 3.2, sfx: 'melee', kick: 2.4, ab: 0.6 },
          { name: 'Ni no Tachi Rising Crescent', anim: 'attack2', arc: 'slashUp', dur: 18, hit: 4, link: 8, cd: 15, mul: 1.25, reach: 36, bh: 26, knock: 3.8, sfx: 'melee2', kick: 2.8, ab: 0.7 },
          { name: 'San no Tachi Vortex Spin', anim: 'spin', arc: 'slashSpin', dur: 21, hit: 5, link: 10, cd: 18, mul: 1.55, reach: 44, bh: 30, knock: 5.0, both: 1, sfx: 'melee4', kick: 3.6, ab: 0.85 },
          { name: 'Shi no Tachi Void Cleave', anim: 'attack3', arc: 'slashBig', dur: 28, hit: 7, link: 28, cd: 24, mul: 2.30, reach: 50, bh: 30, knock: 8.8, lunge: 4.8, big: 1, stop: 6, sfx: 'melee3', kick: 5.6, ab: 1.1 }
        ]
      }
    ]
  };

  // Normalize COMBOS across all 6 fighting styles: reduce attack recovery lockouts, faster dur, early link, strip camera kicks/aberrations
  for (const styleId in COMBOS) {
    for (const combo of COMBOS[styleId]) {
      for (const hit of combo.hits) {
        if (hit.dur > 15) hit.dur = 14;
        if (hit.hit > 3) hit.hit = 3;
        hit.link = hit.hit + 1; // Snappy cancel window right after hit frame!
        hit.cd = Math.min(hit.cd || 14, 2);
        hit.kick = 0;
        hit.ab = 0;
      }
    }
  }

  // =========================================================================
  // 3. PERSISTENCE & STORE MANAGEMENT
  // =========================================================================

  function defaultStore() {
    const s = {};
    for (const style of STYLES) {
      s[style] = { xp: 0, rank: 1, learned: [] };
    }
    return s;
  }

  function loadStore() {
    let data = null;
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) data = JSON.parse(raw);
      }
    } catch (e) {
      data = null;
    }
    if (!data || typeof data !== 'object') {
      data = defaultStore();
    }
    for (const style of STYLES) {
      if (!data[style] || typeof data[style] !== 'object') {
        data[style] = { xp: 0, rank: 1, learned: [] };
      }
      data[style].xp = typeof data[style].xp === 'number' && data[style].xp >= 0 ? data[style].xp : 0;
      data[style].rank = rankFromXp(data[style].xp);
      if (!Array.isArray(data[style].learned)) data[style].learned = [];
    }
    return data;
  }

  let memoryStore = loadStore();

  function saveStore(data) {
    memoryStore = data;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) {}
  }

  // Override mode (e.g. 'casual' for PvP unlocks)
  let overrideMode = null;

  // =========================================================================
  // 4. DAMAGE TARGETING HELPER (FOR KI BURST)
  // =========================================================================

  function damageTargetsInRadius(player, cx, cy, radius, damage, opts = {}) {
    // 1. Story Enemies
    if (NR.game && Array.isArray(NR.game.enemies)) {
      for (let i = 0; i < NR.game.enemies.length; i++) {
        const en = NR.game.enemies[i];
        if (en && !en.dead && !en.spawning) {
          const ex = en.x + en.w / 2;
          const ey = en.y + en.h / 2;
          const dist = Math.hypot(cx - ex, cy - ey);
          if (dist <= radius) {
            const finalDmg = damage * (1 - (dist / radius) * 0.35);
            en.hurt(finalDmg, ex < cx ? -1 : 1, opts);
            if (opts.upknock && en.vy !== undefined) en.vy = -6.0;
          }
        }
      }
    }

    // 2. Story Boss
    if (NR.game && NR.game.boss && !NR.game.boss.dead) {
      const boss = NR.game.boss;
      const bx = boss.x + boss.w / 2;
      const by = boss.y + boss.h / 2;
      const dist = Math.hypot(cx - bx, cy - by);
      if (dist <= radius + 30) {
        boss.hurt(damage * 0.75, bx < cx ? -1 : 1, opts);
      }
    }

    // 3. PvP Opponent
    if (NR.pvpArena && NR.pvpArena.remotePlayer && !NR.pvpArena.remotePlayer.dead) {
      const rp = NR.pvpArena.remotePlayer;
      const rx = rp.x + rp.w / 2;
      const ry = rp.y + rp.h / 2;
      const dist = Math.hypot(cx - rx, cy - ry);
      if (dist <= radius) {
        const finalDmg = damage * (1 - (dist / radius) * 0.3);
        rp.hurt(finalDmg, rx < cx ? -1 : 1);
        if (typeof NR.pvpArena.sendNetworkMessage === 'function') {
          NR.pvpArena.sendNetworkMessage({
            type: 'action',
            action: 'hit',
            dmg: Math.round(finalDmg),
            dir: rx < cx ? -1 : 1
          });
        }
      }
    }
  }

  // =========================================================================
  // 5. PUBLIC MASTERY API (window.NR.mastery)
  // =========================================================================

  const masteryApi = {
    RANKS,
    COMBOS,
    noXp: false,
    multiplier: 1,

    getRank(style) {
      const s = memoryStore[style];
      return s ? (s.rank || rankFromXp(s.xp || 0)) : 1;
    },

    getXp(style) {
      const s = memoryStore[style];
      return s ? (s.xp || 0) : 0;
    },

    progress(style) {
      const styleRanks = RANKS[style] || RANKS.muay_thai;
      const xp = this.getXp(style);
      const rank = this.getRank(style);
      const cur = styleRanks[rank - 1] || styleRanks[0];
      const nextRankObj = rank < 5 ? styleRanks[rank] : null;
      const prevXp = cur.xp;
      const nextXp = nextRankObj ? nextRankObj.xp : 6000;

      let pct = 100;
      if (nextRankObj) {
        const range = nextXp - prevXp;
        pct = Math.min(100, Math.max(0, Math.floor(((xp - prevXp) / range) * 100)));
      }

      return {
        rank,
        name: cur.name,
        color: cur.color,
        xp,
        next: nextXp,
        pct
      };
    },

    addXp(style, amount, reason) {
      // No XP in Dojo or when noXp flag is set
      if (this.noXp) return 0;
      if (NR.game && (NR.game.mode === 'dojo' || NR.game.isDojo)) return 0;
      if (!amount || amount <= 0) return 0;

      const store = loadStore();
      if (!store[style]) store[style] = { xp: 0, rank: 1, learned: [] };

      // Apply multipliers for bot duels and casual PvP (if not already scaled)
      let mult = (typeof this.multiplier === 'number') ? this.multiplier : 1;
      if (NR.pvpArena && NR.pvpArena.isBot && reason && !reason.includes('bot')) {
        mult *= 0.5;
      }
      if (NR.pvpArena && (NR.pvpArena.mode === 'casual' || overrideMode === 'casual') && reason && !reason.includes('casual')) {
        mult *= 0.5;
      }

      const finalAmount = Math.max(1, Math.round(amount * mult));
      const prevXp = store[style].xp || 0;
      const prevRank = store[style].rank || rankFromXp(prevXp);

      store[style].xp = prevXp + finalAmount;
      const newRank = rankFromXp(store[style].xp);
      store[style].rank = newRank;

      saveStore(store);

      // Rank Up Celebration
      if (newRank > prevRank) {
        const rankInfo = (RANKS[style] && RANKS[style][newRank - 1]) || { name: 'Master', color: '#ffbe00' };
        const styleName = (NR.fightingStyles && NR.fightingStyles[style] && NR.fightingStyles[style].name) || style;

        if (NR.ui) {
          if (typeof NR.ui.banner === 'function') {
            NR.ui.banner('RANK UP!', `${styleName.toUpperCase()} — ${rankInfo.name.toUpperCase()}`);
          }
          if (typeof NR.ui.toast === 'function') {
            NR.ui.toast('rank', 'RANK UP!', styleName.toUpperCase(), rankInfo.name);
          }
          if (newRank === 5 && typeof NR.ui.flash === 'function') {
            NR.ui.flash('ULTIMATE FINISHER UNLOCKED!');
          }
        }
        if (NR.audio && typeof NR.audio.play === 'function') {
          try { NR.audio.play('special'); } catch (e) {}
        }
        if (NR.post && typeof NR.post.hit === 'function') {
          try { NR.post.hit(0.35, '#ffffff'); } catch (e) {}
        }
      }

      return store[style].xp;
    },

    isUnlocked(style, comboId) {
      if (overrideMode === 'casual') return true;
      const currentRank = this.getRank(style);
      if (comboId === 'finisher' || comboId === 'ultimate') {
        return currentRank >= 5;
      }
      const list = COMBOS[style] || [];
      const found = list.find(c => c.id === comboId);
      if (!found) return true;
      return currentRank >= found.unlockRank;
    },

    unlockedCombos(style) {
      const list = COMBOS[style] || [];
      if (overrideMode === 'casual') return [...list];
      const currentRank = this.getRank(style);
      return list.filter(c => currentRank >= c.unlockRank);
    },

    combos(style) {
      return COMBOS[style] || [];
    },

    setOverride(mode) {
      overrideMode = mode; // 'casual' or null
    },

    getOverride() {
      return overrideMode;
    },

    reset() {
      saveStore(defaultStore());
    },

    learnCombo(style, comboId) {
      const store = loadStore();
      if (!store[style]) store[style] = { xp: 0, rank: 1, learned: [] };
      if (!Array.isArray(store[style].learned)) store[style].learned = [];
      if (!store[style].learned.includes(comboId)) {
        store[style].learned.push(comboId);
        saveStore(store);
      }
    },

    onPvpRound(won, isBot = false, isCasual = false) {
      if (!won) return;
      const style = (NR.custom && NR.custom.data && NR.custom.data.fightingStyle) || 'muay_thai';
      let xp = 60;
      if (isBot) xp = Math.round(xp * 0.5);
      if (isCasual) xp = Math.round(xp * 0.5);
      this.addXp(style, xp, isBot ? 'pvp_bot_round' : isCasual ? 'pvp_casual_round' : 'pvp_round');
    },

    onPvpMatch(won, isBot = false, isCasual = false) {
      if (!won) return;
      const style = (NR.custom && NR.custom.data && NR.custom.data.fightingStyle) || 'muay_thai';
      let xp = 150;
      if (isBot) xp = Math.round(xp * 0.5);
      if (isCasual) xp = Math.round(xp * 0.5);
      this.addXp(style, xp, isBot ? 'pvp_bot_match' : isCasual ? 'pvp_casual_match' : 'pvp_match');
    }
  };

  NR.mastery = masteryApi;

  // =========================================================================
  // 6. COMBO RECOGNIZER & BUFFER MATCHING
  // =========================================================================

  function matchComboSuffix(buffer, styleId) {
    if (!buffer || buffer.length === 0) return null;
    const styleCombos = COMBOS[styleId] || [];
    const currentRank = masteryApi.getRank(styleId);
    const isCasual = (overrideMode === 'casual');

    // Only consider unlocked combos
    const unlocked = styleCombos.filter(c => isCasual || currentRank >= c.unlockRank);
    if (unlocked.length === 0) return null;

    let bestMatch = null;
    let bestScore = -1;
    const maxLen = Math.min(buffer.length, 6);

    for (let L = 1; L <= maxLen; L++) {
      const sub = buffer.slice(buffer.length - L);
      for (let ci = 0; ci < unlocked.length; ci++) {
        const c = unlocked[ci];
        if (c.inputs.length < L) continue;
        let matches = true;
        for (let i = 0; i < L; i++) {
          if (c.inputs[i] !== sub[i]) {
            matches = false;
            break;
          }
        }
        if (matches) {
          const isComplete = (c.inputs.length === L);
          // Prioritize: match length (L), then completion, then higher rank, then xp
          const score = L * 1000 + (isComplete ? 500 : 0) + (c.unlockRank * 10) + (c.xp || 0);
          if (score > bestScore) {
            bestScore = score;
            bestMatch = {
              combo: c,
              step: L - 1,
              isComplete: isComplete,
              matchLen: L
            };
          }
        }
      }
    }

    return bestMatch;
  }

  // =========================================================================
  // 7. HOOK PLAYER COMBAT METHODS
  // =========================================================================

  function hookPlayerMastery(PlayerClass) {
    if (!PlayerClass || PlayerClass.__masteryHooked) return;
    PlayerClass.__masteryHooked = true;

    const prevStartAttack = PlayerClass.prototype.startAttack;
    const prevMelee = PlayerClass.prototype.melee;
    const prevSpecial = PlayerClass.prototype.special;
    const prevUpdate = PlayerClass.prototype.update;
    const prevDodge = PlayerClass.prototype.dodge;

    // Track dodge frames, maintain input buffer tolerance, and handle cancel windows on update
    PlayerClass.prototype.update = function () {
      if (this.state === 'dodge' || (this.dodgeT && this.dodgeT > 0)) {
        this._framesSinceDodge = 0;
      } else if (typeof this._framesSinceDodge === 'number') {
        this._framesSinceDodge++;
      }

      // Maintain input buffer tolerance (mbuf = 14 frames)
      if (NR.input && typeof NR.input.hit === 'function' && NR.input.hit('melee')) {
        this.mbuf = 14;
      }

      // Combat cancel windows & micro-movement during attacks
      if (this.state === 'attack' && this.atk) {
        const inp = NR.input;
        const hitThreshold = this.atk.hit || 2;
        const canCancel = (this.hitDone || this.at >= hitThreshold);

        // Instant Dodge-Cancel (S / down key) right after hit frame
        if (canCancel && inp && typeof inp.hit === 'function' && (inp.hit('down') || inp.hit('dodge'))) {
          this.state = 'dodge';
          this.dodgeT = 16;
          this.dodgeCd = 10;
          this.iframe = Math.max(this.iframe || 0, 18);
          this.vy = Math.min(this.vy, -1.4);
          this.vx = this.face * 4.2;
          this.at = 0;
          this.atk = null;
          this.hitDone = false;
          this._framesSinceDodge = 0;
          this._lastDodgeTime = Date.now();
          if (NR.audio && typeof NR.audio.play === 'function') NR.audio.play('dodge');
        }
        // Instant Jump-Cancel (W / jump key) right after hit frame
        else if (canCancel && inp && typeof inp.hit === 'function' && (inp.hit('jump') || inp.hit('up'))) {
          this.state = 'jump';
          this.vy = -5.4;
          this.jumps = this.onGround ? 1 : 2;
          this.onGround = false;
          this.coyote = 0;
          this.buf = 0;
          this._jumpCanceled = true;
          this.at = 0;
          this.atk = null;
          this.hitDone = false;
          if (NR.audio && typeof NR.audio.play === 'function') NR.audio.play('jump');
        }
        // Directional drift & micro-movement: do not lock horizontal movement
        else if (inp && typeof inp.axis === 'function') {
          const axis = inp.axis();
          if (axis) {
            this.vx += axis * (this.onGround ? 0.22 : 0.28);
            const maxSpd = 3.2 * ((this.stats && this.stats.speedMul) || 1.0);
            this.vx = Math.max(-maxSpd, Math.min(maxSpd, this.vx));
          }
        }
      }

      if (prevUpdate) return prevUpdate.apply(this, arguments);
    };

    // Track dodge trigger
    if (prevDodge) {
      PlayerClass.prototype.dodge = function () {
        this._framesSinceDodge = 0;
        this._lastDodgeTime = Date.now();
        return prevDodge.apply(this, arguments);
      };
    }

    // Wrap startAttack: Manage input buffer and apply matched combo moves
    PlayerClass.prototype.startAttack = function () {
      const customData = this.custom || (NR.custom && NR.custom.data) || {};
      const styleId = customData.fightingStyle || 'muay_thai';

      // 1. Maintain Timed Input Buffer (Window increased to 40 frames)
      const currentFrame = (NR.game && typeof NR.game.time === 'number') ? NR.game.time : Math.floor(Date.now() / 16.666);
      if (!this._inputBuffer) this._inputBuffer = [];
      if (typeof this._lastInputFrame === 'number' && (currentFrame - this._lastInputFrame) > 40) {
        this._inputBuffer = [];
      }
      this._lastInputFrame = currentFrame;

      // 2. Read Directional and State Inputs
      const inp = NR.input;
      const isAir = !this.onGround;
      const isDown = !!(inp && typeof inp.down === 'function' && inp.down('down'));
      const isUp = !!(inp && typeof inp.down === 'function' && inp.down('up'));
      const isLeft = !!(inp && typeof inp.down === 'function' && inp.down('left'));
      const isRight = !!(inp && typeof inp.down === 'function' && inp.down('right'));
      const face = this.face || 1;
      const isForward = (face > 0 && isRight) || (face < 0 && isLeft);
      const isBack = (face > 0 && isLeft) || (face < 0 && isRight);

      const isDodgeCancel = (
        this.state === 'dodge' ||
        (this.dodgeT && this.dodgeT > 0) ||
        (this.iaiT && this.iaiT > 0) ||
        (typeof this._framesSinceDodge === 'number' && this._framesSinceDodge <= 12) ||
        (this._lastDodgeTime && (Date.now() - this._lastDodgeTime <= 250))
      );

      // Determine Token
      let token = 'J';
      if (isAir) {
        token = isDown ? 'ADJ' : 'AJ';
      } else if (isDodgeCancel) {
        token = 'SJ';
      } else if (isDown) {
        token = 'DJ';
      } else if (isUp) {
        token = 'UJ';
      } else if (isForward) {
        token = 'FJ';
      } else if (isBack) {
        token = 'BJ';
      } else {
        token = 'J';
      }

      this._inputBuffer.push(token);
      if (this._inputBuffer.length > 14) this._inputBuffer.shift();

      // 3. Call previous startAttack (which sets basic chain, anim, cooldowns)
      if (prevStartAttack) {
        prevStartAttack.call(this);
      }

      // 4. Match Buffer Suffix Against Style's Unlocked Combos
      const match = matchComboSuffix(this._inputBuffer, styleId);

      if (match) {
        const move = match.combo.hits[match.step];
        if (move) {
          this.atk = move;
          this.mcd = move.cd || 2;
          this.comboT = move.dur + 40;

          // Preserve momentum & Forward lunging
          const forwardPush = this.face * (move.lunge || 2.2);
          if (Math.sign(this.vx) === Math.sign(this.face)) {
            this.vx = this.face * Math.max(Math.abs(this.vx) * 0.88, Math.abs(forwardPush));
          } else {
            this.vx = this.vx * 0.35 + forwardPush * 0.65;
          }

          if (move.lift) this.vy = move.lift;
          if (move.dive) {
            this.vx = this.face * Math.max(Math.abs(this.vx) * 0.6, 2.0);
            this.vy = -1.6;
          }
          this._activeMasteryCombo = {
            combo: match.combo,
            step: match.step,
            isFinishingHit: match.isComplete
          };
        }
      } else {
        // Locked combos or no match fall back to basic chain
        this._activeMasteryCombo = null;

        // If an iai / dodge cancel was triggered without an unlocked SJ combo, ensure fallback to basic attack
        if (token === 'SJ' && !masteryApi.isUnlocked(styleId, 'sj_combo')) {
          const style = (NR.fightingStyles && NR.fightingStyles[styleId]) || (NR.fightingStyles && NR.fightingStyles.muay_thai);
          if (style && style.combos && style.combos.g) {
            this.atk = style.combos.g[this.combo || 0] || style.combos.g[0];
          }
        }
      }
    };

    // Wrap melee: Award landed hit XP (+2) and combo completion XP (+combo.xp)
    PlayerClass.prototype.melee = function (atk) {
      const customData = this.custom || (NR.custom && NR.custom.data) || {};
      const styleId = customData.fightingStyle || 'muay_thai';
      const prevHits = this.comboHits || 0;

      // Safe fallback for mock/unbaked visual arcs
      if (NR.art) {
        if (!NR.art.slash) NR.art.slash = [];
        if (atk && atk.arc && !NR.art[atk.arc]) NR.art[atk.arc] = NR.art.slash;
      }

      if (prevMelee) {
        prevMelee.call(this, atk);
      }

      const newHits = this.comboHits || 0;
      let hitConnected = (newHits > prevHits) || !!this._hitConnected;
      this._hitConnected = false;

      // Check PvP remote player hit
      if (!hitConnected && NR.pvpArena && NR.pvpArena.remotePlayer) {
        const rp = NR.pvpArena.remotePlayer;
        if (rp._lastHitByMe) {
          hitConnected = true;
          rp._lastHitByMe = false;
        }
      }

      if (hitConnected) {
        // Combat XP: +2 for each landed hit
        masteryApi.addXp(styleId, 2, 'hit');

        // Check if a full named combo connected on its final hit
        if (this._activeMasteryCombo && this._activeMasteryCombo.isFinishingHit) {
          const combo = this._activeMasteryCombo.combo;
          // Award combo completion XP
          masteryApi.addXp(styleId, combo.xp, 'combo');
          masteryApi.learnCombo(styleId, combo.id);

          // Record last combo name for tests & HUD
          this._lastComboName = combo.name;

          // Intrusive center-screen text flash stripped during normal combat (kept only for Dojo)
          if (NR.game && NR.game.mode === 'dojo' && NR.ui && typeof NR.ui.flash === 'function') {
            NR.ui.flash(`${combo.name}!`);
          }

          // Subtle floating combat text keeps screen clean and readable
          if (NR.fx && typeof NR.fx.num === 'function') {
            const px = this.x + this.w / 2;
            const py = this.y - 10;
            NR.fx.num(px, py, combo.name, (NR.pal && NR.pal.ylL) || '#ffcc00', false);
          }

          // Clear buffer upon successful combo completion
          this._inputBuffer = [];
          this._activeMasteryCombo = null;
        }
      }
    };

    // Wrap special: Gate style finisher to Rank 5 (or casual), execute Ki Burst otherwise
    PlayerClass.prototype.special = function () {
      const customData = this.custom || (NR.custom && NR.custom.data) || {};
      const styleId = customData.fightingStyle || 'muay_thai';
      const rank = masteryApi.getRank(styleId);
      const isCasual = (overrideMode === 'casual');

      if (this.energy < 50) {
        if (NR.audio && typeof NR.audio.play === 'function') {
          try { NR.audio.play('locked'); } catch (e) {}
        }
        if (NR.ui && typeof NR.ui.flash === 'function') {
          NR.ui.flash('NEED 50 ENERGY');
        }
        return;
      }

      if (rank < 5 && !isCasual) {
        // Perform clean KI BURST without screen flashes or camera shake
        this.energy -= 50;

        if (NR.ui && typeof NR.ui.flash === 'function') {
          NR.ui.flash('KI BURST!');
        }
        if (NR.audio && typeof NR.audio.play === 'function') {
          try { NR.audio.play('special'); } catch (e) {}
        }

        const px = this.x + this.w / 2;
        const py = this.y + this.h / 2;
        const radius = 95;
        const baseDmg = 72 * ((this.stats && this.stats.dmgMul) || 1) * ((this.stats && this.stats.meleeMul) || 1);

        damageTargetsInRadius(this, px, py, radius, baseDmg, { knock: 5.0, aoe: true });

        if (NR.pvpArena && typeof NR.pvpArena.sendNetworkMessage === 'function') {
          NR.pvpArena.sendNetworkMessage({
            type: 'action',
            action: 'special',
            fightingStyle: styleId,
            finisherName: 'Ki Burst'
          });
        }

        masteryApi.addXp(styleId, 50, 'finisher');
      } else {
        // Rank 5 (or casual): Execute authentic signature fighting style finisher
        if (prevSpecial) {
          prevSpecial.call(this);
        }
        masteryApi.addXp(styleId, 50, 'finisher');
      }
    };
  }

  // =========================================================================
  // 8. HOOK ENEMY & BOSS KILL XP
  // =========================================================================

  function hookEnemyCombat(EnemyClass) {
    if (!EnemyClass || EnemyClass.__masteryHooked) return;
    EnemyClass.__masteryHooked = true;

    const prevReward = EnemyClass.prototype.reward;
    EnemyClass.prototype.reward = function () {
      const styleId = (NR.custom && NR.custom.data && NR.custom.data.fightingStyle) || 'muay_thai';
      const isElite = !!((this.d && this.d.elite) || this.elite);
      const xp = isElite ? 25 : 10;
      masteryApi.addXp(styleId, xp, isElite ? 'elite_kill' : 'enemy_kill');

      if (prevReward) return prevReward.apply(this, arguments);
    };
  }

  function hookBossCombat(BossClass) {
    if (!BossClass || BossClass.__masteryHooked) return;
    BossClass.__masteryHooked = true;

    const prevDie = BossClass.prototype.die;
    BossClass.prototype.die = function () {
      if (!this.dead) {
        const styleId = (NR.custom && NR.custom.data && NR.custom.data.fightingStyle) || 'muay_thai';
        masteryApi.addXp(styleId, 200, 'boss_kill');
      }
      if (prevDie) return prevDie.apply(this, arguments);
    };
  }

  // Hook all available engine entities
  function hookAll() {
    if (NR.Player) hookPlayerMastery(NR.Player);
    if (NR.Enemy) hookEnemyCombat(NR.Enemy);
    if (NR.Boss) hookBossCombat(NR.Boss);
    if (NR.bosses) {
      if (NR.bosses.SkySentinel) hookBossCombat(NR.bosses.SkySentinel);
      if (NR.bosses.ReactorTitan) hookBossCombat(NR.bosses.ReactorTitan);
      if (NR.bosses.RiftOverlord) hookBossCombat(NR.bosses.RiftOverlord);
    }
  }

  // Intercept NR.bosses registration
  NR.bosses = NR.bosses || {};
  const bossNames = ['SkySentinel', 'ReactorTitan', 'RiftOverlord'];
  for (const bName of bossNames) {
    let _stored = NR.bosses[bName] || null;
    if (_stored) hookBossCombat(_stored);
    try {
      Object.defineProperty(NR.bosses, bName, {
        configurable: true,
        enumerable: true,
        get() { return _stored; },
        set(val) {
          _stored = val;
          hookBossCombat(val);
        }
      });
    } catch (e) {}
  }

  masteryApi.hookAll = hookAll;
  hookAll();

  // Retry hooking in case entities load dynamically
  const hookInterval = setInterval(() => {
    hookAll();
  }, 20);
  const hookTimeout = setTimeout(() => clearInterval(hookInterval), 4000);
  if (hookInterval && typeof hookInterval.unref === 'function') hookInterval.unref();
  if (hookTimeout && typeof hookTimeout.unref === 'function') hookTimeout.unref();

})();
