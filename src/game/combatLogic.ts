import type {
  AiDifficulty,
  AttackKind,
  AttackSpec,
  CombatStyle,
  ComboMachineState,
  DefensiveResult,
  OperativeSkinConfig,
  OperativeSkinId,
  OrbPingResult,
  PgrCombatState,
  QteSlot,
  SectorConfig,
  SectorId,
  SignalOrb,
  SignalOrbColor,
  SpecialMoveKind,
  Vec2,
} from './types';

export const PERFECT_PARRY_WINDOW_SEC = 0.18;
export const COMBO_CHAIN_WINDOW_SEC = 1.05;
export const INPUT_BUFFER_WINDOW_SEC = 0.32;
export const MAX_ENERGY = 100;
export const OVERDRIVE_COST = 50;

// Punishing: Gray Raven Combat Constants
export const MAX_SIGNAL_ORBS = 8;
export const HITS_PER_SIGNAL_ORB = 2;
export const MAX_DODGE_GAUGE = 100;
export const DODGE_COST = 25;
export const DODGE_REGEN_PER_SEC = 24;
export const MATRIX_DURATION_SEC = 3.5;
export const MATRIX_COOLDOWN_SEC = 12.0;
export const MAX_SWORD_WAVES = 4;
export const QTE_WINDOW_SEC = 6.0;
export const BLUE_BUFF_DURATION_SEC = 6.5;

export const OPERATIVE_SKINS: Record<OperativeSkinId, OperativeSkinConfig> = {
  vita: {
    id: 'vita',
    name: 'VITA-09',
    role: '★5 Cyber Android · Aegis',
    rarity: '★★★★★',
    modelFile: 'Vita.vrm',
    isVrm: true,
    vrmKey: 'vita',
    weaponType: 'cyber_tachi',
    weaponLabel: 'Uchiha-ryū Cyber Tachi',
    stanceProfile: 'aegis',
    targetHeight: 1.9,
    anatomyScale: { width: 0.96, depth: 0.96 },
    accentHex: '#22e5ff',
    bladeColorHex: 0x22e5ff,
    speedMul: 1.09,
    damageMul: 1.04,
  },
  shibu: {
    id: 'shibu',
    name: 'SHIBU-X',
    role: '★5 Shadow Shinobi · Kusanagi',
    rarity: '★★★★★',
    modelFile: 'Darkness_Shibu.vrm',
    isVrm: true,
    vrmKey: 'shibu',
    weaponType: 'phantom_twin',
    weaponLabel: 'Uchiha Kusanagi Chokutō',
    stanceProfile: 'phantom',
    targetHeight: 1.84,
    anatomyScale: { width: 0.94, depth: 0.94 },
    accentHex: '#ff3068',
    bladeColorHex: 0xff3068,
    speedMul: 1.07,
    damageMul: 1.12,
  },
  fumiriya: {
    id: 'fumiriya',
    name: 'FUMIRIYA',
    role: '★5 Dawn Valkyrie · Seraph',
    rarity: '★★★★★',
    modelFile: 'Sakurada_Fumiriya.vrm',
    isVrm: true,
    vrmKey: 'fumiriya',
    weaponType: 'seraph_halberd',
    weaponLabel: 'Seraphic Dawn Halberd',
    stanceProfile: 'valkyrie',
    targetHeight: 1.96,
    anatomyScale: { width: 1.0, depth: 0.98 },
    accentHex: '#ff84d8',
    bladeColorHex: 0xff84d8,
    speedMul: 1.01,
    damageMul: 1.12,
  },
  raikiri: {
    id: 'raikiri',
    name: 'RAIKIRI-01',
    role: '★5 Electro Shogun · Godspeed',
    rarity: '★★★★★',
    modelFile: 'char_raikiri.glb',
    weaponType: 'raikiri_katana',
    weaponLabel: 'Raikiri Electro Katana',
    stanceProfile: 'iaido',
    targetHeight: 1.92,
    anatomyScale: { width: 1.0, depth: 1.0 },
    accentHex: '#c254ff',
    bladeColorHex: 0xc254ff,
    speedMul: 1.06,
    damageMul: 1.0,
  },
  vanguard: {
    id: 'vanguard',
    name: 'VANGUARD-7',
    role: '★5 Sakura Valkyrie · Crimson',
    rarity: '★★★★★',
    modelFile: 'char_vanguard.glb',
    weaponType: 'sakura_odachi',
    weaponLabel: 'Sakura Odachi Greatsword',
    stanceProfile: 'greatsword',
    targetHeight: 1.98,
    anatomyScale: { width: 1.07, depth: 1.04 },
    accentHex: '#ff4ab8',
    bladeColorHex: 0xff4ab8,
    speedMul: 0.98,
    damageMul: 1.15,
  },
  automaton: {
    id: 'automaton',
    name: 'KENSEI-BOT',
    role: '★5 Solar Shogun · Breaker',
    rarity: '★★★★★',
    modelFile: 'char_kensei_mech.glb',
    weaponType: 'solar_kanabo',
    weaponLabel: 'Solar Reactor Kanabo',
    stanceProfile: 'colossus',
    targetHeight: 2.04,
    anatomyScale: { width: 1.15, depth: 1.1 },
    accentHex: '#ffd24a',
    bladeColorHex: 0xffd24a,
    speedMul: 0.94,
    damageMul: 1.22,
  },
};

export const SECTORS: Record<SectorId, SectorConfig> = {
  neon_city: {
    id: 'neon_city',
    code: 'SEC-01',
    name: 'METRO ARENA',
    subtitle: 'Misty Twilight Emerald Grove',
    bossName: 'IRON WARDEN',
    bossTitle: 'HEAVY COMBAT AUTOMATON',
    bossArchetype: 'boss_sentinel',
    skyHex: 0x0e212b,
    fogHex: 0x2d605d,
    fogDensity: 0.0058,
    accentHex: '#22e5ff',
    secondaryHex: '#ff3fb4',
    keyLightHex: 0xdff5ea,
    hemiSkyHex: 0x5c9ea1,
    hemiGroundHex: 0x102116,
    arenaRadius: 15,
    waves: [
      {
        enemies: [
          { archetype: 'enforcer', count: 2 },
          { archetype: 'trooper', count: 1 },
        ],
      },
      {
        enemies: [
          { archetype: 'enforcer', count: 2 },
          { archetype: 'trooper', count: 2 },
          { archetype: 'drone', count: 2 },
        ],
      },
      {
        enemies: [{ archetype: 'boss_sentinel', count: 1 }],
      },
    ],
  },
  reactor: {
    id: 'reactor',
    code: 'SEC-02',
    name: 'REACTOR CORE',
    subtitle: 'Autumn Sunset Maple Grove',
    bossName: 'FORGE TITAN',
    bossTitle: 'HEAVY SIEGE UNIT',
    bossArchetype: 'boss_titan',
    skyHex: 0x29192e,
    fogHex: 0xc76436,
    fogDensity: 0.0055,
    accentHex: '#ff7b29',
    secondaryHex: '#ffd147',
    keyLightHex: 0xffc07a,
    hemiSkyHex: 0xcf7e55,
    hemiGroundHex: 0x24190c,
    arenaRadius: 15,
    waves: [
      {
        enemies: [
          { archetype: 'enforcer', count: 3 },
          { archetype: 'drone', count: 2 },
        ],
      },
      {
        enemies: [
          { archetype: 'enforcer', count: 2 },
          { archetype: 'trooper', count: 2 },
          { archetype: 'stalker', count: 2 },
        ],
      },
      {
        enemies: [{ archetype: 'boss_titan', count: 1 }],
      },
    ],
  },
  sky_tower: {
    id: 'sky_tower',
    code: 'SEC-03',
    name: 'APEX TOWER',
    subtitle: 'Moonlit Spirit Cedar Grove',
    bossName: 'APEX OVERLORD',
    bossTitle: 'ELITE DUELIST UNIT',
    bossArchetype: 'boss_overlord',
    skyHex: 0x0c112b,
    fogHex: 0x2e3b75,
    fogDensity: 0.006,
    accentHex: '#c95cff',
    secondaryHex: '#22e5ff',
    keyLightHex: 0xc2d4ff,
    hemiSkyHex: 0x5c6cb5,
    hemiGroundHex: 0x0e1a1b,
    arenaRadius: 15.5,
    waves: [
      {
        enemies: [
          { archetype: 'stalker', count: 2 },
          { archetype: 'drone', count: 2 },
          { archetype: 'trooper', count: 1 },
        ],
      },
      {
        enemies: [
          { archetype: 'enforcer', count: 2 },
          { archetype: 'stalker', count: 2 },
          { archetype: 'drone', count: 2 },
        ],
      },
      {
        enemies: [{ archetype: 'boss_overlord', count: 1 }],
      },
    ],
  },
  duel_1v1: {
    id: 'duel_1v1',
    code: '1V1-CG',
    name: '1V1 MARTIAL DUEL',
    subtitle: 'Sunlit Ancient Shrine Glade',
    bossName: 'KAZE-ZERO · MARTIAL RIVAL',
    bossTitle: 'COMBAT GODS HAND-TO-HAND MASTER',
    bossArchetype: 'martial_rival',
    skyHex: 0x1d457d,
    fogHex: 0xd69f61,
    fogDensity: 0.0048,
    accentHex: '#ff2f6d',
    secondaryHex: '#ffe838',
    keyLightHex: 0xffe0b2,
    hemiSkyHex: 0x80b2e6,
    hemiGroundHex: 0x172b12,
    arenaRadius: 13.5,
    waves: [
      {
        enemies: [{ archetype: 'martial_rival', count: 1 }],
      },
    ],
    isDuel: true,
  },
  dojo: {
    id: 'dojo',
    code: 'DOJO-01',
    name: 'TRAINING DOJO',
    subtitle: 'Sunlit Blossom Courtyard',
    bossName: 'TRAINING DUMMY',
    bossTitle: 'INDESTRUCTIBLE CALIBRATION RIG',
    bossArchetype: null,
    skyHex: 0x1d457d,
    fogHex: 0xd69f61,
    fogDensity: 0.0048,
    accentHex: '#38f8b2',
    secondaryHex: '#22e5ff',
    keyLightHex: 0xffe0b2,
    hemiSkyHex: 0x80b2e6,
    hemiGroundHex: 0x172b12,
    arenaRadius: 14,
    waves: [
      {
        enemies: [{ archetype: 'dojo_dummy', count: 1 }],
      },
    ],
    isPractice: true,
  },
};

export const COMBAT_GODS_SWORD_COMBO: readonly AttackSpec[] = [
  {
    id: 'combo_1',
    name: 'IAI DRAW: FIRST CUT',
    jpName: '居合抜刀・初太刀 · Swift Draw-Slash',
    damage: 22,
    reach: 4.5,
    halfArcRad: Math.PI * 0.54,
    duration: 0.42,
    activeStart: 0.085,
    activeEnd: 0.24,
    hitstop: 0.036,
    lungeSpeed: 11.0,
    knockback: 2.4,
    energyGain: 9,
    energyCost: 0,
    colorHex: 0xc254ff,
    poseStyle: 'cg_sword_draw_cut',
    afterimageCount: 2,
    armorDamage: 12,
  },
  {
    id: 'combo_2',
    name: 'KESA-GYAKU SCISSOR',
    jpName: '水平斜斬・二連 · Horizontal-to-Diagonal',
    damage: 17,
    reach: 4.7,
    halfArcRad: Math.PI * 0.58,
    duration: 0.46,
    activeStart: 0.085,
    activeEnd: 0.295,
    hitstop: 0.038,
    lungeSpeed: 10.5,
    knockback: 2.6,
    energyGain: 7,
    energyCost: 0,
    colorHex: 0xb048ff,
    poseStyle: 'cg_sword_horiz_diag',
    multiHits: 2,
    afterimageCount: 2,
    armorDamage: 12,
  },
  {
    id: 'combo_3',
    name: 'TWIN FANG CROSS',
    jpName: '双牙十字斬 · Twin-Fang Cross Cleave',
    damage: 20,
    reach: 4.9,
    halfArcRad: Math.PI * 0.68,
    duration: 0.48,
    activeStart: 0.095,
    activeEnd: 0.31,
    hitstop: 0.044,
    lungeSpeed: 11.2,
    knockback: 3.0,
    energyGain: 9,
    energyCost: 0,
    colorHex: 0xd462ff,
    poseStyle: 'cg_sword_sakate_spin',
    isRadial: false,
    multiHits: 2,
    afterimageCount: 3,
    armorDamage: 16,
  },
  {
    id: 'combo_4',
    name: 'FLASH LUNGE THRUST',
    jpName: '踏込貫通突刺 · Piercing Lunge Thrust',
    damage: 34,
    reach: 5.3,
    halfArcRad: Math.PI * 0.38,
    duration: 0.44,
    activeStart: 0.095,
    activeEnd: 0.265,
    hitstop: 0.052,
    lungeSpeed: 15.0,
    knockback: 3.6,
    guardDamage: 32,
    energyGain: 11,
    energyCost: 0,
    colorHex: 0x38f8ff,
    poseStyle: 'cg_sword_lunge_thrust',
    afterimageCount: 2,
    armorDamage: 22,
  },
  {
    id: 'combo_5',
    name: 'GALE DRAW CROSS',
    jpName: '疾風抜刀交差 · Rapid Draw-Cross',
    damage: 22,
    reach: 5.0,
    halfArcRad: Math.PI * 0.62,
    duration: 0.50,
    activeStart: 0.085,
    activeEnd: 0.325,
    hitstop: 0.046,
    lungeSpeed: 11.8,
    knockback: 3.2,
    energyGain: 9,
    energyCost: 0,
    colorHex: 0xe25cff,
    poseStyle: 'cg_sword_iaido_flurry',
    multiHits: 2,
    afterimageCount: 3,
    armorDamage: 18,
  },
  {
    id: 'combo_6',
    name: 'SUNDER GUARD BREAKER',
    jpName: '破鎧一閃・断 · Heavy Guard-Breaker',
    damage: 68,
    reach: 5.7,
    halfArcRad: Math.PI * 0.72,
    duration: 0.60,
    activeStart: 0.165,
    activeEnd: 0.39,
    hitstop: 0.078,
    lungeSpeed: 13.5,
    knockback: 16.0,
    guardDamage: 100,
    wallSend: true,
    energyGain: 22,
    energyCost: 0,
    colorHex: 0xffbe2e,
    poseStyle: 'cg_sword_guard_breaker',
    afterimageCount: 4,
    armorDamage: 48,
  },
];

export const COMBAT_GODS_SWORD_SPECIALS: Record<
  'dash_strike' | 'rising_slash' | 'helm_breaker' | 'spin_slash' | 'counter_strike' | 'overdrive',
  AttackSpec
> = {
  dash_strike: {
    id: 'dash_strike',
    name: 'SHUNSHIN IAI DRAW',
    jpName: '瞬身居合抜刀 · Flash-Step Draw',
    damage: 48,
    reach: 5.8,
    halfArcRad: Math.PI * 0.54,
    duration: 0.4,
    activeStart: 0.065,
    activeEnd: 0.27,
    hitstop: 0.088,
    lungeSpeed: 26.0,
    knockback: 11.5,
    guardDamage: 42,
    energyGain: 14,
    energyCost: 0,
    colorHex: 0xc254ff,
    poseStyle: 'cg_sword_draw_cut',
    afterimageCount: 4,
    blinkDistance: 3.1,
    armorDamage: 24,
  },
  rising_slash: {
    id: 'rising_slash',
    name: 'TENGU RISING CUT',
    jpName: '天狗昇斬 · Rising Diagonal Launcher',
    damage: 42,
    reach: 4.8,
    halfArcRad: Math.PI * 0.7,
    duration: 0.44,
    activeStart: 0.085,
    activeEnd: 0.29,
    hitstop: 0.076,
    lungeSpeed: 9.5,
    knockback: 7.5,
    launchUp: 11.5,
    isLauncher: true,
    guardDamage: 30,
    energyGain: 12,
    energyCost: 0,
    colorHex: 0x38f8b2,
    poseStyle: 'cg_sword_horiz_diag',
    afterimageCount: 2,
    armorDamage: 20,
  },
  helm_breaker: {
    id: 'helm_breaker',
    name: 'HEAVEN SPLIT BREAKER',
    jpName: '天断破鎧斬 · Guard-Breaking Cleave',
    damage: 68,
    reach: 5.9,
    halfArcRad: Math.PI,
    duration: 0.54,
    activeStart: 0.135,
    activeEnd: 0.38,
    hitstop: 0.114,
    lungeSpeed: 13.5,
    knockback: 16.0,
    guardDamage: 100,
    wallSend: true,
    energyGain: 18,
    energyCost: 0,
    colorHex: 0xffbe2e,
    poseStyle: 'cg_sword_guard_breaker',
    isAerial: true,
    isRadial: true,
    afterimageCount: 3,
    armorDamage: 48,
  },
  spin_slash: {
    id: 'spin_slash',
    name: 'CRIMSON CROSS BREAKER',
    jpName: '紅蓮十字破 · Grounded Cross Breaker',
    damage: 28,
    reach: 5.3,
    halfArcRad: Math.PI * 0.74,
    duration: 0.44,
    activeStart: 0.075,
    activeEnd: 0.32,
    hitstop: 0.082,
    lungeSpeed: 14.5,
    knockback: 12.5,
    guardDamage: 78,
    energyGain: 15,
    energyCost: 0,
    colorHex: 0xff3fb4,
    poseStyle: 'cg_sword_sakate_spin',
    isRadial: false,
    multiHits: 2,
    afterimageCount: 3,
    armorDamage: 34,
  },
  counter_strike: {
    id: 'counter_strike',
    name: 'COUNTER THRUST: SEVER',
    jpName: '反撃貫通・断 · Counter Piercing Thrust',
    damage: 54,
    reach: 5.4,
    halfArcRad: Math.PI * 0.52,
    duration: 0.36,
    activeStart: 0.045,
    activeEnd: 0.24,
    hitstop: 0.105,
    lungeSpeed: 23.0,
    knockback: 15.5,
    wallSend: true,
    guardDamage: 65,
    energyGain: 22,
    energyCost: 0,
    colorHex: 0xffe838,
    poseStyle: 'cg_sword_lunge_thrust',
    afterimageCount: 3,
    armorDamage: 32,
  },
  overdrive: {
    id: 'overdrive',
    name: 'COMBAT GOD: SEVERING TEMPEST',
    jpName: '剣神奥義・絶 · Grounded Blade Storm',
    damage: 46,
    reach: 9.2,
    halfArcRad: Math.PI,
    duration: 0.7,
    activeStart: 0.1,
    activeEnd: 0.52,
    hitstop: 0.088,
    lungeSpeed: 18.0,
    knockback: 20.0,
    guardDamage: 100,
    wallSend: true,
    energyGain: 0,
    energyCost: OVERDRIVE_COST,
    colorHex: 0x45ffff,
    poseStyle: 'cg_sword_iaido_flurry',
    isRadial: true,
    multiHits: 3,
    afterimageCount: 5,
    armorDamage: 45,
  },
};

export const COMBAT_GODS_HAND_COMBO: readonly AttackSpec[] = [
  {
    id: 'combo_1',
    name: 'SNAP JAB · 1-2',
    jpName: '瞬打連撃 · Kinetic Lead Jab-Cross',
    damage: 19,
    reach: 1.65,
    halfArcRad: Math.PI * 0.42,
    duration: 0.40,
    activeStart: 0.08,
    activeEnd: 0.25,
    hitstop: 0.036,
    lungeSpeed: 10.5,
    knockback: 2.4,
    knockLateral: 0.18,
    isHandToHand: true,
    poseStyle: 'cg_jab',
    multiHits: 2,
    energyGain: 7,
    energyCost: 0,
    colorHex: 0x00f0ff,
    afterimageCount: 1,
    armorDamage: 10,
  },
  {
    id: 'combo_2',
    name: 'TORNADO LIVER HOOK',
    jpName: '旋回鉤拳 · Whip-Torso Heavy Hook',
    damage: 27,
    reach: 1.72,
    halfArcRad: Math.PI * 0.48,
    duration: 0.44,
    activeStart: 0.095,
    activeEnd: 0.27,
    hitstop: 0.044,
    lungeSpeed: 10.2,
    knockback: 2.8,
    knockLateral: -0.45,
    isHandToHand: true,
    poseStyle: 'cg_hook',
    energyGain: 9,
    energyCost: 0,
    colorHex: 0xc8ff00,
    afterimageCount: 2,
    armorDamage: 14,
  },
  {
    id: 'combo_3',
    name: 'MACH FIST FLURRY',
    jpName: '百烈神拳 · 4-Beat Rapid Barrage',
    damage: 14,
    reach: 1.72,
    halfArcRad: Math.PI * 0.45,
    duration: 0.52,
    activeStart: 0.085,
    activeEnd: 0.36,
    hitstop: 0.028,
    lungeSpeed: 9.8,
    knockback: 2.6,
    isHandToHand: true,
    poseStyle: 'cg_flurry',
    multiHits: 4,
    energyGain: 5,
    energyCost: 0,
    colorHex: 0xffe838,
    afterimageCount: 3,
    armorDamage: 9,
  },
  {
    id: 'combo_4',
    name: 'RISING DRAGON KNEE',
    jpName: '昇龍膝蹴 · Heavy Solar Switch-Knee',
    damage: 34,
    reach: 1.6,
    halfArcRad: Math.PI * 0.45,
    duration: 0.46,
    activeStart: 0.10,
    activeEnd: 0.29,
    hitstop: 0.052,
    lungeSpeed: 11.5,
    knockback: 3.2,
    isHandToHand: true,
    poseStyle: 'cg_knee',
    energyGain: 12,
    energyCost: 0,
    colorHex: 0xff7b29,
    afterimageCount: 2,
    armorDamage: 20,
  },
  {
    id: 'combo_5',
    name: 'HURRICANE HEEL KICK',
    jpName: '烈風踵落 · 360° Spinning Back-Kick',
    damage: 32,
    reach: 1.95,
    halfArcRad: Math.PI * 0.72,
    duration: 0.52,
    activeStart: 0.105,
    activeEnd: 0.35,
    hitstop: 0.050,
    lungeSpeed: 11.5,
    knockback: 3.6,
    knockLateral: 0.32,
    isHandToHand: true,
    poseStyle: 'cg_spinkick',
    multiHits: 2,
    isRadial: true,
    energyGain: 11,
    energyCost: 0,
    colorHex: 0xff2f6d,
    afterimageCount: 3,
    armorDamage: 22,
  },
  {
    id: 'combo_6',
    name: 'GODS PALM CANNON',
    jpName: '神威寸勁 · Wall-Shatter One-Inch Blast',
    damage: 86,
    reach: 1.85,
    halfArcRad: Math.PI * 0.48,
    duration: 0.60,
    activeStart: 0.165,
    activeEnd: 0.40,
    hitstop: 0.082,
    lungeSpeed: 14.0,
    knockback: 22.5,
    wallSend: true,
    isHandToHand: true,
    poseStyle: 'cg_palm_cannon',
    energyGain: 22,
    energyCost: 0,
    colorHex: 0xffe838,
    afterimageCount: 4,
    blinkDistance: 1.4,
    armorDamage: 42,
  },
];

export const COMBAT_GODS_SPECIALS: Record<
  'dash_strike' | 'rising_slash' | 'helm_breaker' | 'spin_slash' | 'counter_strike' | 'overdrive',
  AttackSpec
> = {
  dash_strike: {
    id: 'dash_strike',
    name: 'VANISH SNAP KNEE',
    jpName: '縮地膝弾 · Dash-Cancel Flash Knee',
    damage: 48,
    reach: 1.75,
    halfArcRad: Math.PI * 0.45,
    duration: 0.36,
    activeStart: 0.065,
    activeEnd: 0.245,
    hitstop: 0.094,
    lungeSpeed: 20.0,
    knockback: 21.5,
    wallSend: true,
    isHandToHand: true,
    poseStyle: 'cg_knee',
    energyGain: 13,
    energyCost: 0,
    colorHex: 0x00f0ff,
    afterimageCount: 4,
    blinkDistance: 1.6,
    armorDamage: 26,
  },
  rising_slash: {
    id: 'rising_slash',
    name: 'SKY UPPERCUT LAUNCHER',
    jpName: '天翔剛拳 · Rising Dragon Launch',
    damage: 46,
    reach: 1.75,
    halfArcRad: Math.PI * 0.52,
    duration: 0.42,
    activeStart: 0.08,
    activeEnd: 0.27,
    hitstop: 0.088,
    lungeSpeed: 14.0,
    knockback: 4.5,
    launchUp: 11.4,
    isHandToHand: true,
    isLauncher: true,
    poseStyle: 'cg_knee',
    energyGain: 14,
    energyCost: 0,
    colorHex: 0xc8ff00,
    afterimageCount: 2,
    armorDamage: 24,
  },
  helm_breaker: {
    id: 'helm_breaker',
    name: 'METEOR GROUND-SLAM',
    jpName: '流星踵斬 · Diving Crater Finisher',
    damage: 76,
    reach: 3.3,
    halfArcRad: Math.PI,
    duration: 0.52,
    activeStart: 0.09,
    activeEnd: 0.38,
    hitstop: 0.118,
    lungeSpeed: 15.5,
    knockback: 23.0,
    wallSend: true,
    isHandToHand: true,
    isGroundSlam: true,
    poseStyle: 'cg_ground_slam',
    isAerial: true,
    isRadial: true,
    energyGain: 16,
    energyCost: 0,
    colorHex: 0xff7b29,
    afterimageCount: 3,
    armorDamage: 42,
  },
  spin_slash: {
    id: 'spin_slash',
    name: 'WALL-BREAKER ROUNDHOUSE',
    jpName: '壁砕廻蹴 · Heavy Wall-Bounce Kick',
    damage: 62,
    reach: 1.98,
    halfArcRad: Math.PI * 0.62,
    duration: 0.46,
    activeStart: 0.105,
    activeEnd: 0.305,
    hitstop: 0.112,
    lungeSpeed: 15.5,
    knockback: 25.5,
    knockLateral: 0.22,
    wallSend: true,
    isHandToHand: true,
    poseStyle: 'cg_roundhouse',
    energyGain: 15,
    energyCost: 0,
    colorHex: 0xff2f6d,
    afterimageCount: 3,
    armorDamage: 34,
  },
  counter_strike: {
    id: 'counter_strike',
    name: 'TIGER COUNTER PALM',
    jpName: '虎咆返し · Tight-Parry Shockwave Palm',
    damage: 78,
    reach: 1.85,
    halfArcRad: Math.PI * 0.52,
    duration: 0.4,
    activeStart: 0.045,
    activeEnd: 0.25,
    hitstop: 0.132,
    lungeSpeed: 19.0,
    knockback: 27.0,
    wallSend: true,
    isHandToHand: true,
    poseStyle: 'cg_counter_palm',
    energyGain: 20,
    energyCost: 0,
    colorHex: 0xffe838,
    afterimageCount: 4,
    blinkDistance: 1.5,
    armorDamage: 46,
  },
  overdrive: {
    id: 'overdrive',
    name: 'ZERO-FRAME BARRAGE',
    jpName: '闘神無影乱舞 · Real-Time Omni Blitz',
    damage: 28,
    reach: 1.9,
    halfArcRad: Math.PI * 0.65,
    duration: 0.68,
    activeStart: 0.085,
    activeEnd: 0.53,
    hitstop: 0.082,
    lungeSpeed: 17.5,
    knockback: 26.5,
    wallSend: true,
    isHandToHand: true,
    poseStyle: 'cg_flurry',
    isRadial: true,
    multiHits: 6,
    energyGain: 0,
    energyCost: OVERDRIVE_COST,
    colorHex: 0xffe838,
    afterimageCount: 6,
    blinkDistance: 1.6,
    armorDamage: 18,
  },
};

/**
 * Combat Gods Instant 3-Hit Counter-Attack Punish Chain:
 * Triggered immediately with zero startup lag after a Tight-Window Perfect Parry or Perfect Micro-Weave/Slip.
 * Step 1: Blinding redirect palm -> Step 2: 2-hit clinch elbow & knee -> Step 3: Wall-send Dragon Counter Launcher!
 */
export const COMBAT_GODS_COUNTER_CHAIN: readonly AttackSpec[] = [
  {
    id: 'counter_1',
    name: 'COUNTER I · DEFLECT SNAP PALM',
    jpName: '反撃壱 · Instant Redirect Palm',
    damage: 34,
    reach: 1.8,
    halfArcRad: Math.PI * 0.56,
    duration: 0.28,
    activeStart: 0.028,
    activeEnd: 0.175,
    hitstop: 0.064,
    lungeSpeed: 19.0,
    knockback: 5.5,
    isHandToHand: true,
    poseStyle: 'cg_counter_palm',
    energyGain: 12,
    energyCost: 0,
    colorHex: 0xffe838,
    afterimageCount: 2,
    armorDamage: 24,
  },
  {
    id: 'counter_2',
    name: 'COUNTER II · RIB-BREAKER FLURRY',
    jpName: '反撃弐 · Twin Clinch Strike',
    damage: 40,
    reach: 1.75,
    halfArcRad: Math.PI * 0.54,
    duration: 0.34,
    activeStart: 0.055,
    activeEnd: 0.235,
    hitstop: 0.068,
    lungeSpeed: 16.5,
    knockback: 7.5,
    multiHits: 2,
    isHandToHand: true,
    poseStyle: 'cg_flurry',
    energyGain: 14,
    energyCost: 0,
    colorHex: 0x00f0ff,
    afterimageCount: 3,
    armorDamage: 28,
  },
  {
    id: 'counter_3',
    name: 'COUNTER III · DRAGON LAUNCHER',
    jpName: '反撃参 · Wall-Shatter Counter Finisher',
    damage: 68,
    reach: 2.0,
    halfArcRad: Math.PI * 0.68,
    duration: 0.46,
    activeStart: 0.08,
    activeEnd: 0.3,
    hitstop: 0.125,
    lungeSpeed: 19.5,
    knockback: 25.5,
    wallSend: true,
    isHandToHand: true,
    poseStyle: 'cg_spinkick',
    energyGain: 20,
    energyCost: 0,
    colorHex: 0xffe838,
    afterimageCount: 4,
    armorDamage: 40,
  },
];

/**
 * Combat Gods 3-Hit Mid-Air Juggle Chain:
 * Executed when pressing Light Attack [J] while airborne. Suspends both fighter and juggled target
 * in the mid-air strike pocket before spiking them downward on the 3rd hit!
 */
export const COMBAT_GODS_AIR_COMBO: readonly AttackSpec[] = [
  {
    id: 'air_combo_1',
    name: 'AIR I · SKY SNAP JAB-CROSS',
    jpName: '空連壱 · Mid-Air Twin Snap',
    damage: 24,
    reach: 1.75,
    halfArcRad: Math.PI * 0.56,
    duration: 0.3,
    activeStart: 0.055,
    activeEnd: 0.21,
    hitstop: 0.062,
    lungeSpeed: 13.5,
    knockback: 2.8,
    launchUp: 5.2,
    multiHits: 2,
    isHandToHand: true,
    isAerial: true,
    poseStyle: 'cg_air_flurry',
    energyGain: 9,
    energyCost: 0,
    colorHex: 0x38bdf8,
    afterimageCount: 2,
    armorDamage: 16,
  },
  {
    id: 'air_combo_2',
    name: 'AIR II · CYCLONE BICYCLE KICK',
    jpName: '空連弐 · Aerial Whip Knee & Hook',
    damage: 32,
    reach: 1.85,
    halfArcRad: Math.PI * 0.62,
    duration: 0.34,
    activeStart: 0.065,
    activeEnd: 0.24,
    hitstop: 0.072,
    lungeSpeed: 14.5,
    knockback: 3.4,
    launchUp: 5.8,
    multiHits: 2,
    isHandToHand: true,
    isAerial: true,
    poseStyle: 'cg_air_kick',
    energyGain: 11,
    energyCost: 0,
    colorHex: 0x00f0ff,
    afterimageCount: 3,
    armorDamage: 20,
  },
  {
    id: 'air_combo_3',
    name: 'AIR III · METEOR HEEL SPIKE',
    jpName: '空連参 · Aerial Crater Spike',
    damage: 58,
    reach: 1.95,
    halfArcRad: Math.PI * 0.68,
    duration: 0.42,
    activeStart: 0.085,
    activeEnd: 0.285,
    hitstop: 0.115,
    lungeSpeed: 16.0,
    knockback: 21.0,
    launchUp: -14.0,
    wallSend: true,
    isHandToHand: true,
    isAerial: true,
    poseStyle: 'cg_axekick',
    energyGain: 16,
    energyCost: 0,
    colorHex: 0xff7b29,
    afterimageCount: 3,
    armorDamage: 32,
  },
];

export const COMBAT_GODS_GROUND_SLAM: AttackSpec = {
  id: 'ground_slam',
  name: 'METEOR GROUND-SLAM',
  jpName: '隕石落撃 · Diving Crater Finisher',
  damage: 78,
  reach: 3.4,
  halfArcRad: Math.PI,
  duration: 0.52,
  activeStart: 0.08,
  activeEnd: 0.4,
  hitstop: 0.122,
  lungeSpeed: 16.5,
  knockback: 23.5,
  wallSend: true,
  isHandToHand: true,
  isAerial: true,
  isRadial: true,
  isGroundSlam: true,
  poseStyle: 'cg_ground_slam',
  energyGain: 16,
  energyCost: 0,
  colorHex: 0xff7b29,
  afterimageCount: 4,
  armorDamage: 45,
};

export const SPECIAL_METER_COST = 35;

/**
 * Real-Time, Cutscene-Free Combat Meter Special Attacks (35 Energy each):
 * - `flurry` ([1] / [Q]): Rapid 6-hit Mach Fist Barrage with continuous forward pressure
 * - `shockwave` ([2] / [V]): 360° Titan Ki Shockwave that shatters guards & wall-sends enemies
 * - `dash_through` ([3] / [G]): High-velocity Phantom Blink Pierce that slices straight through the opponent to behind their back!
 */
export const COMBAT_GODS_METER_SPECIALS: Record<SpecialMoveKind, AttackSpec> = {
  flurry: {
    id: 'special_flurry',
    name: 'SPECIAL I · MACH FIST BARRAGE',
    jpName: '闘神乱舞 · 6-Hit Rapid Flurry',
    damage: 24,
    reach: 1.9,
    halfArcRad: Math.PI * 0.65,
    duration: 0.58,
    activeStart: 0.075,
    activeEnd: 0.46,
    hitstop: 0.078,
    lungeSpeed: 18.5,
    knockback: 24.5,
    wallSend: true,
    isHandToHand: true,
    poseStyle: 'cg_flurry',
    multiHits: 6,
    energyGain: 0,
    energyCost: SPECIAL_METER_COST,
    colorHex: 0xffe838,
    afterimageCount: 5,
    armorDamage: 32,
  },
  shockwave: {
    id: 'special_shockwave',
    name: 'SPECIAL II · TITAN KI SHOCKWAVE',
    jpName: '覇気震脚 · Radial Guard-Shatter Blast',
    damage: 66,
    reach: 3.85,
    halfArcRad: Math.PI,
    duration: 0.46,
    activeStart: 0.095,
    activeEnd: 0.285,
    hitstop: 0.125,
    lungeSpeed: 4.0,
    knockback: 25.5,
    wallSend: true,
    guardDamage: 100,
    isHandToHand: true,
    isRadial: true,
    poseStyle: 'cg_shockwave',
    energyGain: 0,
    energyCost: SPECIAL_METER_COST,
    colorHex: 0xff7b29,
    afterimageCount: 3,
    armorDamage: 55,
  },
  dash_through: {
    id: 'special_dash_through',
    name: 'SPECIAL III · PHANTOM BLINK PIERCE',
    jpName: '閃光貫通 · Dash-Through Backslice',
    damage: 64,
    reach: 2.5,
    halfArcRad: Math.PI * 0.75,
    duration: 0.38,
    activeStart: 0.055,
    activeEnd: 0.255,
    hitstop: 0.118,
    lungeSpeed: 28.0,
    knockback: 18.5,
    wallSend: true,
    isHandToHand: true,
    isDashThrough: true,
    blinkDistance: 3.4,
    poseStyle: 'cg_dash_through',
    energyGain: 0,
    energyCost: SPECIAL_METER_COST,
    colorHex: 0x00f0ff,
    afterimageCount: 5,
    armorDamage: 42,
  },
};

export function getCombatGodsCombo(): readonly AttackSpec[] {
  return COMBAT_GODS_HAND_COMBO;
}

export function getCombatGodsAirCombo(): readonly AttackSpec[] {
  return COMBAT_GODS_AIR_COMBO;
}

const swordComboCache: Partial<Record<OperativeSkinId, readonly AttackSpec[]>> = {};

export function getOperativeCombo(
  skinId: OperativeSkinId = 'raikiri',
  combatStyle: CombatStyle = 'weapon',
): readonly AttackSpec[] {
  if (combatStyle === 'hand_to_hand') {
    return COMBAT_GODS_HAND_COMBO;
  }
  const cached = swordComboCache[skinId];
  if (cached) return cached;

  const skin = OPERATIVE_SKINS[skinId];
  if (!skin || skinId === 'raikiri') {
    swordComboCache[skinId] = COMBAT_GODS_SWORD_COMBO;
    return COMBAT_GODS_SWORD_COMBO;
  }

  const reachBonus =
    skinId === 'fumiriya' ? 0.75 : skinId === 'vanguard' || skinId === 'automaton' ? 0.4 : 0;
  const armorBonus = skinId === 'automaton' ? 14 : skinId === 'vanguard' ? 8 : 0;
  const built = COMBAT_GODS_SWORD_COMBO.map((step) => ({
    ...step,
    colorHex: step.id === 'combo_6' ? step.colorHex : skin.bladeColorHex,
    reach: step.reach + reachBonus,
    armorDamage: (step.armorDamage ?? 12) + armorBonus,
  }));
  swordComboCache[skinId] = built;
  return built;
}

export function getOperativeSpecial(
  skinId: OperativeSkinId = 'raikiri',
  kind: 'dash_strike' | 'rising_slash' | 'helm_breaker' | 'spin_slash' | 'counter_strike' | 'overdrive',
  combatStyle: CombatStyle = 'weapon',
): AttackSpec {
  if (combatStyle === 'hand_to_hand') {
    return COMBAT_GODS_SPECIALS[kind];
  }
  const base = COMBAT_GODS_SWORD_SPECIALS[kind];
  const skin = OPERATIVE_SKINS[skinId];
  if (!skin || skinId === 'raikiri') return base;

  return {
    ...base,
    colorHex: kind === 'overdrive' || kind === 'dash_strike' ? skin.bladeColorHex : base.colorHex,
    reach:
      skinId === 'fumiriya'
        ? base.reach + 0.75
        : skinId === 'vanguard' || skinId === 'automaton'
          ? base.reach + 0.4
          : base.reach,
    armorDamage:
      skinId === 'automaton'
        ? (base.armorDamage ?? 16) + 14
        : skinId === 'vanguard'
          ? (base.armorDamage ?? 12) + 8
          : base.armorDamage,
  };
}

export function createInitialComboState(): ComboMachineState {
  return {
    step: 0,
    activeAttack: null,
    attackTimer: 0,
    comboWindowTimer: 0,
    cooldownTimer: 0,
    bufferedKind: null,
    bufferedTimer: 0,
    hasHitCurrentSwing: false,
  };
}

export function triggerAttack(
  state: ComboMachineState,
  kind: 'light' | 'heavy' | 'overdrive',
  opts: {
    isAirborne: boolean;
    isDashing: boolean;
    energy: number;
    skinId?: OperativeSkinId;
    combatStyle?: CombatStyle;
  },
): { started: AttackSpec | null; energySpent: number } {
  const style = opts.combatStyle ?? 'weapon';
  // Deliberate ZZZ rhythmic cancel ratio: lets the strike connect & flash its stylish follow-through before chaining
  const cancelRatio = style === 'hand_to_hand' ? 0.68 : 0.7;

  // If currently in an attack, generously buffer the input for the rhythm-cancel window
  if (state.activeAttack && state.attackTimer < state.activeAttack.duration * cancelRatio) {
    state.bufferedKind = kind;
    state.bufferedTimer = INPUT_BUFFER_WINDOW_SEC;
    return { started: null, energySpent: 0 };
  }

  if (state.cooldownTimer > 0 && !state.activeAttack) {
    state.bufferedKind = kind;
    state.bufferedTimer = INPUT_BUFFER_WINDOW_SEC;
    return { started: null, energySpent: 0 };
  }

  const skinId = opts.skinId ?? 'raikiri';
  let spec: AttackSpec;
  if (kind === 'overdrive') {
    const minCost = style === 'hand_to_hand' ? SPECIAL_METER_COST : OVERDRIVE_COST;
    if (opts.energy < minCost) {
      return { started: null, energySpent: 0 };
    }
    spec =
      style === 'hand_to_hand'
        ? COMBAT_GODS_METER_SPECIALS.flurry
        : getOperativeSpecial(skinId, 'overdrive', style);
    state.step = 0;
  } else if (kind === 'heavy') {
    if (opts.isAirborne) {
      spec =
        style === 'hand_to_hand'
          ? COMBAT_GODS_GROUND_SLAM
          : getOperativeSpecial(skinId, 'helm_breaker', style);
    } else if (opts.isDashing) {
      spec = getOperativeSpecial(skinId, 'dash_strike', style);
    } else if (style === 'hand_to_hand') {
      // Ground heavy in Hand-to-Hand throws the Wall-Breaker Roundhouse launcher!
      spec = getOperativeSpecial(skinId, 'spin_slash', style);
    } else if (state.step >= 2) {
      spec = getOperativeSpecial(skinId, 'spin_slash', style);
    } else {
      spec = getOperativeSpecial(skinId, 'dash_strike', style);
    }
    state.step = 0;
  } else {
    // Light attack: if airborne in Hand-to-Hand mode, execute 3-Hit Combat Gods Mid-Air Juggle Chain!
    const chain =
      opts.isAirborne && style === 'hand_to_hand'
        ? COMBAT_GODS_AIR_COMBO
        : getOperativeCombo(skinId, style);
    const nextStep =
      state.comboWindowTimer > 0 || state.activeAttack ? (state.step % chain.length) + 1 : 1;
    state.step = nextStep;
    spec = chain[nextStep - 1];
  }

  state.activeAttack = spec;
  state.attackTimer = 0;
  state.comboWindowTimer = COMBO_CHAIN_WINDOW_SEC + spec.duration;
  state.cooldownTimer = 0;
  state.bufferedKind = null;
  state.bufferedTimer = 0;
  state.hasHitCurrentSwing = false;

  return { started: spec, energySpent: spec.energyCost };
}

export function stepComboState(
  state: ComboMachineState,
  dt: number,
  opts: {
    isAirborne: boolean;
    isDashing: boolean;
    energy: number;
    skinId?: OperativeSkinId;
    combatStyle?: CombatStyle;
  },
): { started: AttackSpec | null; energySpent: number; isInActiveWindow: boolean } {
  const style = opts.combatStyle ?? 'weapon';
  const cancelRatio = style === 'hand_to_hand' ? 0.68 : 0.7;
  const chainLen =
    opts.isAirborne && style === 'hand_to_hand'
      ? COMBAT_GODS_AIR_COMBO.length
      : getOperativeCombo(opts.skinId ?? 'raikiri', style).length;

  if (state.bufferedTimer > 0) {
    state.bufferedTimer = Math.max(0, state.bufferedTimer - dt);
    if (state.bufferedTimer === 0) {
      state.bufferedKind = null;
    }
  }

  if (state.cooldownTimer > 0) {
    state.cooldownTimer = Math.max(0, state.cooldownTimer - dt);
  }

  if (state.comboWindowTimer > 0) {
    state.comboWindowTimer = Math.max(0, state.comboWindowTimer - dt);
    if (state.comboWindowTimer === 0 && !state.activeAttack) {
      state.step = 0;
    }
  }

  if (state.activeAttack) {
    state.attackTimer += dt;
    // Allow rhythmic early cancel into buffered combo during stylish follow-through tail
    if (
      state.bufferedKind &&
      state.attackTimer >= state.activeAttack.duration * cancelRatio
    ) {
      const nextKind = state.bufferedKind;
      const res = triggerAttack(state, nextKind, opts);
      if (res.started) {
        return {
          started: res.started,
          energySpent: res.energySpent,
          isInActiveWindow: false,
        };
      }
    }

    if (state.attackTimer >= state.activeAttack.duration) {
      const finishedStep = state.step;
      state.activeAttack = null;
      state.attackTimer = 0;
      if (finishedStep >= chainLen) {
        state.cooldownTimer = style === 'hand_to_hand' ? 0.22 : 0.26;
        state.step = 0;
      }
    }
  } else if (state.bufferedKind && state.cooldownTimer <= 0) {
    const nextKind = state.bufferedKind;
    const res = triggerAttack(state, nextKind, opts);
    if (res.started) {
      return {
        started: res.started,
        energySpent: res.energySpent,
        isInActiveWindow: false,
      };
    }
  }

  const active = state.activeAttack;
  const isInActiveWindow = Boolean(
    active &&
      state.attackTimer >= active.activeStart &&
      state.attackTimer <= active.activeEnd,
  );

  return { started: null, energySpent: 0, isInActiveWindow };
}

export function resolveDefensiveHit(
  incomingDamage: number,
  isGuarding: boolean,
  guardElapsedSec: number,
): DefensiveResult {
  if (!isGuarding) {
    return {
      outcome: 'hit',
      damageTaken: Math.max(1, Math.round(incomingDamage)),
      energyGained: 4,
      reflectProjectile: false,
      stunAttackerSec: 0,
      hitstopSec: 0.045,
    };
  }

  if (guardElapsedSec <= PERFECT_PARRY_WINDOW_SEC) {
    return {
      outcome: 'parry',
      damageTaken: 0,
      energyGained: 24,
      reflectProjectile: true,
      stunAttackerSec: 1.4,
      hitstopSec: 0.075,
    };
  }

  return {
    outcome: 'block',
    damageTaken: Math.max(1, Math.round(incomingDamage * 0.28)),
    energyGained: 8,
    reflectProjectile: false,
    stunAttackerSec: 0.2,
    hitstopSec: 0.035,
  };
}

export function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function computeArcHit(
  attackerPos: Vec2,
  attackerYaw: number,
  targetPos: Vec2,
  reach: number,
  halfArcRad: number,
  targetRadius = 0.7,
): { hit: boolean; distance: number } {
  const dx = targetPos.x - attackerPos.x;
  const dz = targetPos.z - attackerPos.z;
  const dist = Math.hypot(dx, dz);
  if (dist > reach + targetRadius) {
    return { hit: false, distance: dist };
  }
  if (halfArcRad >= Math.PI - 0.01 || dist < 0.85) {
    return { hit: true, distance: dist };
  }
  // Forward vector in Three.js for yaw around Y is (sin(yaw), cos(yaw))
  const angleToTarget = Math.atan2(dx, dz);
  const diff = Math.abs(normalizeAngle(angleToTarget - attackerYaw));
  return { hit: diff <= halfArcRad, distance: dist };
}

export function computeBarrelBlast<T extends { id: string; pos: Vec2 }>(
  barrelPos: Vec2,
  targets: readonly T[],
  blastRadius = 7.2,
  maxDamage = 95,
): Array<{ id: string; damage: number; dirX: number; dirZ: number; distance: number }> {
  const hits: Array<{ id: string; damage: number; dirX: number; dirZ: number; distance: number }> = [];
  for (const t of targets) {
    const dx = t.pos.x - barrelPos.x;
    const dz = t.pos.z - barrelPos.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= blastRadius) {
      const falloff = 1 - (distance / blastRadius) * 0.55;
      const damage = Math.max(18, Math.round(maxDamage * falloff));
      const inv = distance > 0.001 ? 1 / distance : 1;
      hits.push({
        id: t.id,
        damage,
        dirX: distance > 0.001 ? dx * inv : 1,
        dirZ: distance > 0.001 ? dz * inv : 0,
        distance,
      });
    }
  }
  return hits;
}

export class AttackTokenPool {
  private readonly maxTokens: number;
  private readonly holders = new Set<string>();

  constructor(maxTokens = 2) {
    this.maxTokens = Math.max(1, maxTokens);
  }

  acquire(enemyId: string): boolean {
    if (this.holders.has(enemyId)) return true;
    if (this.holders.size >= this.maxTokens) return false;
    this.holders.add(enemyId);
    return true;
  }

  release(enemyId: string): void {
    this.holders.delete(enemyId);
  }

  clear(): void {
    this.holders.clear();
  }

  activeCount(): number {
    return this.holders.size;
  }
}

export function computeScoreRank(params: {
  victory: boolean;
  score: number;
  maxCombo: number;
  parryCount: number;
  elapsedSec: number;
}): 'S' | 'A' | 'B' | 'C' {
  if (!params.victory) return 'C';
  let pts = 0;
  if (params.score >= 3500) pts += 2;
  else if (params.score >= 1800) pts += 1;
  if (params.maxCombo >= 12) pts += 2;
  else if (params.maxCombo >= 6) pts += 1;
  if (params.parryCount >= 2) pts += 1;
  if (params.elapsedSec <= 95) pts += 1;

  if (pts >= 5) return 'S';
  if (pts >= 3) return 'A';
  if (pts >= 2) return 'B';
  return 'C';
}

// =========================================================================
// PUNISHING: GRAY RAVEN — SIGNAL ORBS, MATRIX, CORE PASSIVE & QTE LOGIC
// =========================================================================

const ORB_COLORS: readonly SignalOrbColor[] = ['red', 'yellow', 'blue'];

export const SWORD_WAVE_SPEC: AttackSpec = {
  id: 'sword_wave',
  name: 'BLADE WILL · SWORD WAVE',
  jpName: '剣意・紅蓮波 · Piercing Crescent Wave',
  damage: 62,
  reach: 5.2,
  halfArcRad: Math.PI * 0.52,
  duration: 0.29,
  activeStart: 0.04,
  activeEnd: 0.2,
  hitstop: 0.045,
  lungeSpeed: 10.5,
  knockback: 8.5,
  energyGain: 10,
  energyCost: 0,
  colorHex: 0xff2f6d,
  afterimageCount: 2,
  armorDamage: 30,
};

export function createInitialPgrState(
  seedColors: readonly SignalOrbColor[] = ['blue', 'blue', 'blue', 'red', 'red', 'yellow'],
): PgrCombatState {
  const orbs: SignalOrb[] = [];
  let nextOrbId = 1;
  for (let i = 0; i < Math.min(seedColors.length, MAX_SIGNAL_ORBS); i++) {
    orbs.push({ id: nextOrbId++, color: seedColors[i] });
  }
  return {
    orbs,
    nextOrbId,
    hitsTowardNextOrb: 0,
    dodgeGauge: MAX_DODGE_GAUGE,
    maxDodgeGauge: MAX_DODGE_GAUGE,
    matrixTimer: 0,
    matrixDuration: MATRIX_DURATION_SEC,
    matrixCooldown: 0,
    matrixPingAvailable: false,
    coreStep: 0,
    lastThreePingColor: null,
    swordWaves: 0,
    maxSwordWaves: MAX_SWORD_WAVES,
    blueBuffTimer: 0,
    qteRedTimer: 0,
    qteYellowTimer: 0,
  };
}

export function pushSignalOrb(
  pgr: PgrCombatState,
  color?: SignalOrbColor,
  rng: () => number = Math.random,
): SignalOrb | null {
  if (pgr.orbs.length >= MAX_SIGNAL_ORBS) return null;
  const picked = color ?? ORB_COLORS[Math.floor(rng() * ORB_COLORS.length) % ORB_COLORS.length];
  const orb: SignalOrb = { id: pgr.nextOrbId++, color: picked };
  pgr.orbs.push(orb);
  return orb;
}

export function grantOrbOnBasicHit(
  pgr: PgrCombatState,
  rng: () => number = Math.random,
): SignalOrb | null {
  pgr.hitsTowardNextOrb += 1;
  if (pgr.hitsTowardNextOrb >= HITS_PER_SIGNAL_ORB) {
    pgr.hitsTowardNextOrb = 0;
    return pushSignalOrb(pgr, undefined, rng);
  }
  return null;
}

/**
 * Finds the contiguous cluster of identical-color Signal Orbs around `index`,
 * capped at 3 orbs (matching Punishing: Gray Raven's 1-Ping / 2-Ping / 3-Ping rules).
 */
export function findOrbCluster(
  orbs: readonly SignalOrb[],
  index: number,
): { start: number; end: number; count: 1 | 2 | 3 } | null {
  if (index < 0 || index >= orbs.length) return null;
  const targetColor = orbs[index].color;

  let left = index;
  while (left > 0 && orbs[left - 1].color === targetColor) {
    left -= 1;
  }
  let right = index;
  while (right < orbs.length - 1 && orbs[right + 1].color === targetColor) {
    right += 1;
  }

  // Cap consumed run to at most 3 orbs centered around the tapped index
  let start = left;
  let end = right;
  while (end - start + 1 > 3) {
    const distRight = end - index;
    const distLeft = index - start;
    if (distRight >= distLeft) {
      end -= 1;
    } else {
      start += 1;
    }
  }
  const count = Math.min(3, Math.max(1, end - start + 1)) as 1 | 2 | 3;
  return { start, end, count };
}

export function buildOrbSkillSpec(color: SignalOrbColor, pingCount: 1 | 2 | 3): AttackSpec {
  const dmgMul = pingCount === 3 ? 2.35 : pingCount === 2 ? 1.55 : 1.0;
  const energyGain = pingCount === 3 ? 28 : pingCount === 2 ? 18 : 10;
  const armorDamage = pingCount === 3 ? 45 : pingCount === 2 ? 25 : 12;

  if (color === 'red') {
    return {
      id: 'orb_red',
      name: pingCount === 3 ? 'RED 3-PING · CRIMSON FLASH' : `RED ${pingCount}-PING · CRIMSON CUT`,
      jpName: pingCount === 3 ? '紅蓮三連 · Dimensional Surge' : '紅蓮閃 · Crimson Pierce',
      damage: Math.round(34 * dmgMul),
      reach: 6.2 + pingCount * 0.45,
      halfArcRad: Math.PI * 0.62,
      duration: 0.4,
      activeStart: 0.05,
      activeEnd: 0.3,
      hitstop: pingCount === 3 ? 0.068 : 0.042,
      lungeSpeed: 22 + pingCount * 3.5,
      knockback: 11 + pingCount * 3,
      energyGain,
      energyCost: 0,
      colorHex: 0xff2b5e,
      multiHits: pingCount === 3 ? 3 : pingCount === 2 ? 2 : 1,
      afterimageCount: 2 + pingCount,
      blinkDistance: pingCount >= 2 ? 2.4 : 1.2,
      pingCount,
      orbColor: 'red',
      armorDamage,
    };
  }

  if (color === 'yellow') {
    return {
      id: 'orb_yellow',
      name: pingCount === 3 ? 'YELLOW 3-PING · THUNDER CYCLONE' : `YELLOW ${pingCount}-PING · VOLT SPIN`,
      jpName: pingCount === 3 ? '雷鳴三連 · Tempest Breaker' : '雷鳴斬 · Lightning Whirl',
      damage: Math.round(30 * dmgMul),
      reach: 5.8 + pingCount * 0.6,
      halfArcRad: Math.PI,
      duration: 0.42,
      activeStart: 0.05,
      activeEnd: 0.32,
      hitstop: pingCount === 3 ? 0.062 : 0.04,
      lungeSpeed: 12,
      knockback: 12 + pingCount * 3.5,
      energyGain,
      energyCost: 0,
      colorHex: 0xffd23f,
      isRadial: true,
      multiHits: pingCount === 3 ? 3 : 2,
      afterimageCount: 2 + pingCount,
      pingCount,
      orbColor: 'yellow',
      armorDamage: Math.round(armorDamage * 1.35),
    };
  }

  // Blue orb: Phase Blitz electro-blink + Speed/ATK surge + primes Sword Wave Core Passive
  return {
    id: 'orb_blue',
    name: pingCount === 3 ? 'BLUE 3-PING · PHASE BLITZ' : `BLUE ${pingCount}-PING · AETHER STEP`,
    jpName: pingCount === 3 ? '蒼雷三連 · Blade Will Prime' : '蒼雷歩 · Electro Blink',
    damage: Math.round(28 * dmgMul),
    reach: 5.8 + pingCount * 0.4,
    halfArcRad: Math.PI * 0.68,
    duration: 0.36,
    activeStart: 0.04,
    activeEnd: 0.26,
    hitstop: pingCount === 3 ? 0.058 : 0.036,
    lungeSpeed: 24,
    knockback: 9 + pingCount * 2,
    energyGain,
    energyCost: 0,
    colorHex: 0x22e5ff,
    multiHits: pingCount === 3 ? 2 : 1,
    afterimageCount: 3 + pingCount,
    blinkDistance: 2.8 + pingCount * 0.5,
    pingCount,
    orbColor: 'blue',
    armorDamage,
  };
}

/**
 * Executes a Punishing: Gray Raven Signal Orb Ping:
 * - Normally consumes 1..3 contiguous same-color orbs around `index`.
 * - During active MATRIX with `matrixPingAvailable`, tapping ANY single orb upgrades it into a guaranteed 3-PING!
 * - Executes Alpha Core Passive: 2× 3-Pings (e.g. Blue 3-Ping -> Any 3-Ping) ignites SWORD WAVE MODE (+4 Sword Waves & +2 bonus orbs).
 * - Red 3-Ping activates VANGUARD-7 QTE; Yellow 3-Ping activates KENSEI-BOT QTE.
 */
export function pingSignalOrb(
  pgr: PgrCombatState,
  index: number,
  rng: () => number = Math.random,
): OrbPingResult | null {
  if (index < 0 || index >= pgr.orbs.length) return null;

  const targetColor = pgr.orbs[index].color;
  const wasMatrixPing = pgr.matrixTimer > 0 && pgr.matrixPingAvailable;
  let consumedCount = 1;
  let effectivePing: 1 | 2 | 3 = 1;

  if (wasMatrixPing) {
    // True PGR Matrix-Ping: spending a single flashing orb counts as a full 3-Ping!
    pgr.orbs.splice(index, 1);
    consumedCount = 1;
    effectivePing = 3;
    pgr.matrixPingAvailable = false;
  } else {
    const cluster = findOrbCluster(pgr.orbs, index);
    if (!cluster) return null;
    consumedCount = cluster.count;
    effectivePing = cluster.count;
    pgr.orbs.splice(cluster.start, cluster.count);
  }

  if (targetColor === 'blue') {
    pgr.blueBuffTimer = Math.max(pgr.blueBuffTimer, BLUE_BUFF_DURATION_SEC);
  }

  let triggeredCorePassive = false;
  let activatedQte: QteSlot | null = null;

  if (effectivePing === 3) {
    // QTE Support triggers on 3-Pings
    if (targetColor === 'red') {
      pgr.qteRedTimer = QTE_WINDOW_SEC;
      activatedQte = 'vanguard';
    } else if (targetColor === 'yellow') {
      pgr.qteYellowTimer = QTE_WINDOW_SEC;
      activatedQte = 'automaton';
    }

    // Core Passive (Alpha: Crimson Abyss / Crimson Weave — Blade Will / Sword Wave Mode)
    if (pgr.coreStep >= 1) {
      pgr.coreStep = 0;
      pgr.lastThreePingColor = null;
      pgr.swordWaves = pgr.maxSwordWaves;
      triggeredCorePassive = true;
      // Refund 2 fresh orbs on Core Passive ignition so combat momentum stays explosive
      pushSignalOrb(pgr, undefined, rng);
      pushSignalOrb(pgr, undefined, rng);
    } else {
      pgr.coreStep = 1;
      pgr.lastThreePingColor = targetColor;
    }
  }

  const spec = buildOrbSkillSpec(targetColor, effectivePing);
  return {
    color: targetColor,
    consumedCount,
    effectivePing,
    wasMatrixPing,
    spec,
    triggeredCorePassive,
    activatedQte,
  };
}

export function consumeSwordWave(pgr: PgrCombatState): boolean {
  if (pgr.swordWaves <= 0) return false;
  pgr.swordWaves -= 1;
  return true;
}

export function tryConsumeDodge(pgr: PgrCombatState): boolean {
  if (pgr.dodgeGauge < DODGE_COST) return false;
  pgr.dodgeGauge = Math.max(0, pgr.dodgeGauge - DODGE_COST);
  return true;
}

export function tryTriggerMatrix(pgr: PgrCombatState): boolean {
  if (pgr.matrixCooldown > 0) return false;
  pgr.matrixTimer = pgr.matrixDuration;
  pgr.matrixCooldown = MATRIX_COOLDOWN_SEC;
  pgr.matrixPingAvailable = true;
  // EX-Dodge refunds dodge cost & grants a bonus orb if room exists
  pgr.dodgeGauge = Math.min(pgr.maxDodgeGauge, pgr.dodgeGauge + DODGE_COST);
  return true;
}

export function consumeQte(pgr: PgrCombatState, slot: QteSlot): boolean {
  if (slot === 'vanguard') {
    if (pgr.qteRedTimer <= 0) return false;
    pgr.qteRedTimer = 0;
    return true;
  }
  if (pgr.qteYellowTimer <= 0) return false;
  pgr.qteYellowTimer = 0;
  return true;
}

export function stepPgrState(pgr: PgrCombatState, dt: number): void {
  if (pgr.dodgeGauge < pgr.maxDodgeGauge) {
    pgr.dodgeGauge = Math.min(pgr.maxDodgeGauge, pgr.dodgeGauge + DODGE_REGEN_PER_SEC * dt);
  }
  if (pgr.matrixTimer > 0) {
    pgr.matrixTimer = Math.max(0, pgr.matrixTimer - dt);
    if (pgr.matrixTimer === 0) {
      pgr.matrixPingAvailable = false;
    }
  }
  if (pgr.matrixCooldown > 0) {
    pgr.matrixCooldown = Math.max(0, pgr.matrixCooldown - dt);
  }
  if (pgr.blueBuffTimer > 0) {
    pgr.blueBuffTimer = Math.max(0, pgr.blueBuffTimer - dt);
  }
  if (pgr.qteRedTimer > 0) {
    pgr.qteRedTimer = Math.max(0, pgr.qteRedTimer - dt);
  }
  if (pgr.qteYellowTimer > 0) {
    pgr.qteYellowTimer = Math.max(0, pgr.qteYellowTimer - dt);
  }
}

export type ZzzAttackWeight = 'agile' | 'iai' | 'heavy';

export interface ZzzKinematicsSample {
  /** Signed slash phase: < 0 = anticipation coil, 0..1 = forward arc, > 1.0 = smear overshoot */
  phase: number;
  /** Normalized 0..1 hip/torso arc progress (leads ahead of weapon during explosive strike burst) */
  uTorso: number;
  /** Normalized 0..1 blade/arm arc progress (with clamped overshoot clamped softly for Bezier sweep) */
  uWeapon: number;
  /** 0..1 extra anticipation / impact knee-drop & spinal compression factor */
  coilWeight: number;
  /** 0..1 zanshin recoil settle factor after impact overshoot */
  recoilHold: number;
}

/**
 * Zenless Zone Zero non-linear keyframe timing curve:
 * 1) Compressed anticipation coil (deep hip drop + counter-rotation)
 * 2) Explosive 2-3 frame strike burst with brief smear overshoot (> 1.0) & hip-led kinetic chain
 * 3) Crisp recoil settle into deliberate Zanshin posture
 */
export function sampleZzzAttackKinematics(
  progress: number,
  weight: ZzzAttackWeight = 'agile',
): ZzzKinematicsSample {
  const c = Math.max(0, Math.min(1, progress));
  const coilEnd = weight === 'heavy' ? 0.24 : weight === 'iai' ? 0.2 : 0.14;
  const strikeEnd = weight === 'heavy' ? 0.5 : weight === 'iai' ? 0.42 : 0.38;
  const minPhase = weight === 'heavy' ? -0.42 : weight === 'iai' ? -0.4 : -0.34;
  const peakPhase = weight === 'iai' ? 1.09 : weight === 'agile' ? 1.08 : 1.07;
  const settlePhase = weight === 'heavy' ? 0.92 : weight === 'iai' ? 0.95 : 0.94;
  const power = weight === 'heavy' ? 3.6 : 4.35;

  let phase = 0;
  let torsoPhase = 0;
  let coilWeight = 0;
  let recoilHold = 0;

  if (c < coilEnd) {
    const t = c / coilEnd;
    // Fast-in snappy drop into compressed crouch coil
    const coilEase = Math.sin(t * Math.PI * 0.5);
    phase = minPhase * coilEase;
    // Torso winds slightly ahead into coil
    torsoPhase = minPhase * Math.pow(t, 0.72);
    coilWeight = coilEase;
  } else if (c < strikeEnd) {
    const t = (c - coilEnd) / (strikeEnd - coilEnd);
    const snap = 1 - Math.pow(1 - t, power);
    // Hips & torso whip ahead of the weapon on launch frames for true ZZZ kinetic lag
    const torsoSnap = 1 - Math.pow(1 - Math.min(1, t * 1.18), power);
    phase = minPhase + (peakPhase - minPhase) * snap;
    torsoPhase = minPhase + (peakPhase - minPhase) * torsoSnap;
    coilWeight = 1 - t * 0.45;
  } else {
    const t = (c - strikeEnd) / (1 - strikeEnd);
    const settleEase = 1 - Math.pow(1 - t, 2.2);
    phase = peakPhase + (settlePhase - peakPhase) * settleEase;
    torsoPhase = phase;
    coilWeight = Math.max(0, 0.55 * (1 - t * 1.4));
    recoilHold = Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.5);
  }

  const span = peakPhase - minPhase;
  const uWeapon = Math.max(0, Math.min(1, (phase - minPhase) / span));
  const uTorso = Math.max(0, Math.min(1, (torsoPhase - minPhase) / span));

  return {
    phase,
    uTorso,
    uWeapon,
    coilWeight,
    recoilHold,
  };
}

// ============================================================================
// ZENLESS ZONE ZERO ENCLOSED COMBAT POCKET, VACUUM CONTAINMENT & DAZE SYSTEM
// ============================================================================

export const ZZZ_POCKET_STANDOFF = 1.48;
export const ZZZ_MAX_GAP_CLOSE_DIST = 9.8;
export const ZZZ_STAGGER_DURATION_SEC = 4.2;
export const ZZZ_STAGGER_DAMAGE_MULTIPLIER = 1.5;

export interface ZzzPocketStepResult {
  /** Instant gap-closing snap displacement (m) to bring distant locked targets into the strike pocket */
  snapX: number;
  snapZ: number;
  /** Controlled forward step velocity (m/s) that settles cleanly at the pocket standoff without passing through */
  velX: number;
  velZ: number;
  /** Exact yaw facing the locked target (or preserved yaw if no target) */
  facingYaw: number;
  /** True when the operative is locked inside the target's enclosed melee pocket */
  inPocket: boolean;
}

/**
 * Computes Zenless Zone Zero's magnetic melee gap-closer and enclosed strike-pocket clamping.
 * - If a locked target is within ~9.8m, magnetically snaps/steps the operative toward the target's
 *   melee standoff pocket (`target.radius + 1.15m`, ~1.55m–2.1m) so every combo slash connects.
 * - If the operative is already inside the pocket (`dist <= standoff`), prevents forward velocity
 *   from sliding past or clipping through the target, keeping both combatants locked face-to-face.
 */
export function computeZzzPocketStep(
  attacker: Vec2,
  attackerYaw: number,
  target: { x: number; z: number; radius: number } | null,
  lungeSpeed: number,
  stepDuration: number,
  maxSnapDist = 3.8,
): ZzzPocketStepResult {
  if (!target) {
    const fx = Math.sin(attackerYaw);
    const fz = Math.cos(attackerYaw);
    return {
      snapX: 0,
      snapZ: 0,
      velX: fx * lungeSpeed * 0.55,
      velZ: fz * lungeSpeed * 0.55,
      facingYaw: attackerYaw,
      inPocket: false,
    };
  }

  const dx = target.x - attacker.x;
  const dz = target.z - attacker.z;
  const dist = Math.hypot(dx, dz);
  const facingYaw = dist > 0.001 ? Math.atan2(dx, dz) : attackerYaw;
  const dirX = dist > 0.001 ? dx / dist : Math.sin(attackerYaw);
  const dirZ = dist > 0.001 ? dz / dist : Math.cos(attackerYaw);

  const standoff = Math.max(ZZZ_POCKET_STANDOFF, target.radius + 0.72);
  if (dist > ZZZ_MAX_GAP_CLOSE_DIST) {
    return {
      snapX: 0,
      snapZ: 0,
      velX: dirX * lungeSpeed * 0.75,
      velZ: dirZ * lungeSpeed * 0.75,
      facingYaw,
      inPocket: false,
    };
  }

  const gap = dist - standoff;
  if (gap <= 0.12) {
    // Already inside the enclosed strike pocket: zero forward overshoot velocity!
    // If slightly too close, gently nudge back to ideal blade standoff.
    const pushBack = gap < -0.18 ? Math.max(-0.35, gap * 0.5) : 0;
    return {
      snapX: dirX * pushBack,
      snapZ: dirZ * pushBack,
      velX: 0,
      velZ: 0,
      facingYaw,
      inPocket: true,
    };
  }

  // Close most of the gap immediately via magnetic step-in, and glide the final ~0.65m over the active window
  const snapAmt = Math.min(maxSnapDist, Math.max(0, gap - 0.55));
  const remGap = Math.max(0, gap - snapAmt);
  const activeTime = Math.max(0.12, stepDuration * 0.45);
  const stepVel = Math.min(lungeSpeed, remGap / activeTime);

  return {
    snapX: dirX * snapAmt,
    snapZ: dirZ * snapAmt,
    velX: dirX * stepVel,
    velZ: dirZ * stepVel,
    facingYaw,
    inPocket: remGap <= 0.75,
  };
}

export interface ZzzContainmentResult {
  /** Target velocity X that corrals or launches the enemy */
  vx: number;
  /** Target velocity Z that corrals or launches the enemy */
  vz: number;
  /** Direct position corralling pull X (m) to keep enemies enclosed inside the blade pocket */
  pullX: number;
  /** Direct position corralling pull Z (m) to keep enemies enclosed inside the blade pocket */
  pullZ: number;
  /** True if this attack is a combo finisher that breaks containment and launches outward */
  isFinisherLaunch: boolean;
}

/**
 * Zenless Zone Zero Enclosed Combo Containment (Hits 1–4 Corral vs Hit 5 Finisher Launch):
 * - In ZZZ, basic combo hits 1..4 (`combo_1`..`combo_4`, `spin_slash`, `rising_slash`) NEVER knock
 *   enemies out of melee reach. Instead, they create a magnetic "strike pocket" ~1.65m in front of
 *   the operative, corralling hit enemies toward the blade focal point with micro-hitstun so every
 *   subsequent hit of the 5-hit combo connects cleanly in an enclosed flurry.
 * - Only finisher attacks (`combo_5`, `helm_breaker`, `dash_strike`, `overdrive`) unleash full outward
 *   launch knockback.
 */
export function computeZzzComboContainment(
  attacker: Vec2,
  attackerYaw: number,
  enemy: { x: number; z: number; radius: number; isBoss?: boolean; isDummy?: boolean },
  attackId: string | undefined,
  rawKnockback: number,
): ZzzContainmentResult {
  const fx = Math.sin(attackerYaw);
  const fz = Math.cos(attackerYaw);
  const isFinisher =
    attackId === 'combo_6' ||
    attackId === 'helm_breaker' ||
    attackId === 'dash_strike' ||
    attackId === 'overdrive';

  const dx = enemy.x - attacker.x;
  const dz = enemy.z - attacker.z;
  const dist = Math.max(0.001, Math.hypot(dx, dz));
  const outDirX = dx / dist;
  const outDirZ = dz / dist;

  if (isFinisher) {
    const kbScale = enemy.isBoss ? 0.28 : enemy.isDummy ? 0.14 : 0.72;
    return {
      vx: outDirX * rawKnockback * kbScale,
      vz: outDirZ * rawKnockback * kbScale,
      pullX: 0,
      pullZ: 0,
      isFinisherLaunch: true,
    };
  }

  // Enclosed Strike Pocket focal point directly in front of operative's blade
  const pocketDist = Math.max(1.58, enemy.radius + 0.78);
  const pocketX = attacker.x + fx * pocketDist;
  const pocketZ = attacker.z + fz * pocketDist;

  const toPocketX = pocketX - enemy.x;
  const toPocketZ = pocketZ - enemy.z;
  const pocketGap = Math.hypot(toPocketX, toPocketZ);

  const corralWeight = enemy.isBoss ? 0.22 : enemy.isDummy ? 0.18 : 0.58;
  const maxPull = enemy.isBoss ? 0.18 : 0.62;
  const pullMag = pocketGap > 0.01 ? Math.min(maxPull, pocketGap * corralWeight) : 0;
  const pullX = pocketGap > 0.01 ? (toPocketX / pocketGap) * pullMag : 0;
  const pullZ = pocketGap > 0.01 ? (toPocketZ / pocketGap) * pullMag : 0;

  // Gentle inward/damped pocket velocity instead of outward radial blast
  const pocketVelScale = enemy.isBoss ? 0.6 : enemy.isDummy ? 0.2 : 2.4;
  return {
    vx: pocketGap > 0.05 ? (toPocketX / pocketGap) * Math.min(3.2, pocketGap * pocketVelScale) : 0,
    vz: pocketGap > 0.05 ? (toPocketZ / pocketGap) * Math.min(3.2, pocketGap * pocketVelScale) : 0,
    pullX,
    pullZ,
    isFinisherLaunch: false,
  };
}

export interface ZzzDazeState {
  daze: number;
  maxDaze: number;
  staggerTimer: number;
}

export interface ZzzDazeHitOutcome {
  dazeAdded: number;
  triggeredStagger: boolean;
  isStaggered: boolean;
  damageMultiplier: number;
}

/**
 * Accumulates Zenless Zone Zero Daze (Stagger) gauge on an enemy:
 * - Basic combo hits, heavy finishers, and Defensive Assist Parries inject Daze.
 * - Reaching `maxDaze` (100%) triggers STAGGERED state for `ZZZ_STAGGER_DURATION_SEC` (4.2s),
 *   granting `1.5x` (150%) Stagger Damage Multiplier and opening a ZZZ Chain Attack window.
 */
export function applyZzzDazeHit(
  target: ZzzDazeState,
  dazeAmount: number,
): ZzzDazeHitOutcome {
  if (target.staggerTimer > 0) {
    return {
      dazeAdded: 0,
      triggeredStagger: false,
      isStaggered: true,
      damageMultiplier: ZZZ_STAGGER_DAMAGE_MULTIPLIER,
    };
  }

  const add = Math.max(0, dazeAmount);
  target.daze = Math.min(target.maxDaze, target.daze + add);
  if (target.daze >= target.maxDaze) {
    target.daze = target.maxDaze;
    target.staggerTimer = ZZZ_STAGGER_DURATION_SEC;
    return {
      dazeAdded: add,
      triggeredStagger: true,
      isStaggered: true,
      damageMultiplier: ZZZ_STAGGER_DAMAGE_MULTIPLIER,
    };
  }

  return {
    dazeAdded: add,
    triggeredStagger: false,
    isStaggered: false,
    damageMultiplier: 1.0,
  };
}

export const PLAYER_ZZZ_STAGGER_DURATION_SEC = 2.8;

/**
 * Computes how much Daze (Combo-Stun) an enemy strike builds on the player,
 * mirroring the way the player's combos build Daze to stagger enemies.
 */
export function computePlayerIncomingDaze(
  spec?: AttackSpec,
  blocked = false,
  difficultyScale = 1.0,
): number {
  const scale = Math.max(0.5, difficultyScale);
  if (blocked) {
    return Math.round(8 * scale);
  }
  if (!spec) {
    return Math.round(24 * scale);
  }
  const beats = Math.max(1, spec.multiHits ?? 1);
  const isHeavyOrSpecial = Boolean(
    spec.wallSend ||
      (spec.launchUp ?? 0) > 0 ||
      spec.id === 'combo_5' ||
      spec.id === 'combo_6' ||
      spec.id === 'counter_strike' ||
      spec.id === 'spin_slash' ||
      spec.id === 'ground_slam' ||
      spec.id === 'rising_slash' ||
      spec.id.startsWith('special_'),
  );
  if (isHeavyOrSpecial) {
    return Math.max(15, Math.round((48 * scale) / Math.max(1, beats * 0.55)));
  }
  if (
    spec.id === 'combo_3' ||
    spec.id === 'combo_4' ||
    spec.id === 'dash_strike' ||
    spec.id.startsWith('air_combo_')
  ) {
    return Math.max(13, Math.round((36 * scale) / Math.max(1, beats * 0.65)));
  }
  return Math.max(12, Math.round((28 * scale) / Math.max(1, beats * 0.7)));
}

/**
 * Accumulates Daze on the player from enemy combo hits. Reaching `maxDaze` (100%)
 * triggers STAGGERED stun for `PLAYER_ZZZ_STAGGER_DURATION_SEC` and 1.5x Stagger Damage.
 */
export function applyPlayerZzzDazeHit(
  target: ZzzDazeState,
  dazeAmount: number,
): ZzzDazeHitOutcome {
  if (target.staggerTimer > 0) {
    return {
      dazeAdded: 0,
      triggeredStagger: false,
      isStaggered: true,
      damageMultiplier: ZZZ_STAGGER_DAMAGE_MULTIPLIER,
    };
  }

  const add = Math.max(0, dazeAmount);
  target.daze = Math.min(target.maxDaze, target.daze + add);
  if (target.daze >= target.maxDaze) {
    target.daze = target.maxDaze;
    target.staggerTimer = PLAYER_ZZZ_STAGGER_DURATION_SEC;
    return {
      dazeAdded: add,
      triggeredStagger: true,
      isStaggered: true,
      damageMultiplier: ZZZ_STAGGER_DAMAGE_MULTIPLIER,
    };
  }

  return {
    dazeAdded: add,
    triggeredStagger: false,
    isStaggered: false,
    damageMultiplier: 1.0,
  };
}

/**
 * Steps player Daze stagger countdown and slow out-of-pressure Daze recovery.
 */
export function stepPlayerDazeState(
  state: ZzzDazeState,
  decayDelayTimer: number,
  dt: number,
): number {
  const step = Math.max(0, dt);
  if (state.staggerTimer > 0) {
    state.staggerTimer = Math.max(0, state.staggerTimer - step);
    if (state.staggerTimer === 0) {
      state.daze = 0;
    }
    return 0;
  }
  if (decayDelayTimer > 0) {
    return Math.max(0, decayDelayTimer - step);
  }
  if (state.daze > 0) {
    state.daze = Math.max(0, state.daze - 12 * step);
  }
  return 0;
}

// ============================================================================
// COMBAT GODS REAL-TIME KINETIC COMBAT SYSTEMS:
// Frame-Accurate Hitstop, Snappy Dash-Cancels, Directional Knockback & Wall-Bounces
// ============================================================================

export type CombatGodsHitstopTier =
  | 'flurry'
  | 'light'
  | 'heavy'
  | 'finisher'
  | 'wall_bounce'
  | 'parry';

/**
 * Returns exact 60 FPS frame-quantized hitstop durations (in seconds) for crisp Combat Gods impact feel:
 * - flurry: 2 frames (0.033s)
 * - light: 3 frames (0.050s)
 * - heavy: 5 frames (0.083s)
 * - wall_bounce: 6 frames (0.100s)
 * - finisher / parry: 7 frames (0.117s)
 */
export function computeCombatGodsHitstop(tier: CombatGodsHitstopTier): number {
  const FRAME_60 = 1 / 60;
  switch (tier) {
    case 'flurry':
      return Number((2 * FRAME_60).toFixed(4));
    case 'light':
      return Number((3 * FRAME_60).toFixed(4));
    case 'heavy':
      return Number((5 * FRAME_60).toFixed(4));
    case 'wall_bounce':
      return Number((6 * FRAME_60).toFixed(4));
    case 'finisher':
    case 'parry':
      return Number((7 * FRAME_60).toFixed(4));
  }
}

export interface DashCancelResult {
  wasCancel: boolean;
  cancelledAttackId: AttackKind | null;
  preservedStep: number;
}

/**
 * Snappy real-time Dash-Cancel:
 * Immediately aborts any active attack recovery or post-finisher cooldown while preserving
 * the player's current combo step and refreshing `comboWindowTimer` so high-speed dash-cancel
 * chains flow seamlessly with zero dead frames.
 */
export function executeDashCancel(state: ComboMachineState): DashCancelResult {
  const wasActive = Boolean(state.activeAttack || state.cooldownTimer > 0);
  const cancelledAttackId = state.activeAttack?.id ?? null;

  state.activeAttack = null;
  state.attackTimer = 0;
  state.cooldownTimer = 0;
  state.bufferedKind = null;
  state.bufferedTimer = 0;
  state.hasHitCurrentSwing = false;

  if (wasActive) {
    state.comboWindowTimer = Math.max(state.comboWindowTimer, COMBO_CHAIN_WINDOW_SEC);
  }

  return {
    wasCancel: wasActive,
    cancelledAttackId,
    preservedStep: state.step,
  };
}

export interface DirectionalKnockbackVector {
  vx: number;
  vy: number;
  vz: number;
}

/**
 * Computes directional knockback combining attacker facing, optional lateral hook whip,
 * player directional influence (`inputDir`), and vertical launch velocity (`launchUp`).
 */
export function computeDirectionalKnockback(
  attackerYaw: number,
  baseKnockback: number,
  opts?: {
    lateralBias?: number;
    launchUp?: number;
    inputDir?: Vec2 | null;
  },
): DirectionalKnockbackVector {
  const fx = Math.sin(attackerYaw);
  const fz = Math.cos(attackerYaw);
  const rx = Math.cos(attackerYaw);
  const rz = -Math.sin(attackerYaw);

  const lateral = opts?.lateralBias ?? 0;
  let dirX = fx + rx * lateral;
  let dirZ = fz + rz * lateral;

  if (opts?.inputDir) {
    const ilen = Math.hypot(opts.inputDir.x, opts.inputDir.z);
    if (ilen > 0.15) {
      dirX += (opts.inputDir.x / ilen) * 0.45;
      dirZ += (opts.inputDir.z / ilen) * 0.45;
    }
  }

  const len = Math.max(0.001, Math.hypot(dirX, dirZ));
  return {
    vx: (dirX / len) * baseKnockback,
    vy: opts?.launchUp ?? 0,
    vz: (dirZ / len) * baseKnockback,
  };
}

export const WALL_BOUNCE_MIN_SPEED = 10.5;
export const WALL_BOUNCE_RESTITUTION = 0.68;
export const WALL_BOUNCE_MAX_PER_LAUNCH = 2;

export interface WallBounceResult {
  bounced: boolean;
  clampedX: number;
  clampedZ: number;
  normalX: number;
  normalZ: number;
  vx: number;
  vy: number;
  vz: number;
  bonusDamage: number;
  bonusDaze: number;
  hitstopSec: number;
}

/**
 * Resolves circular arena perimeter Wall-Bounce physics for launched/knocked-back enemies:
 * - If an enemy hits the arena wall (`r >= maxRadius`) moving outward at >= `WALL_BOUNCE_MIN_SPEED`,
 *   they violently bounce back off the wall toward the arena interior with upward juggle pop (`vy`),
 *   bonus wall-splat impact damage, bonus Daze, and 6-frame hitstop.
 */
export function resolveArenaWallBounce(
  pos: Vec2,
  vel: { vx: number; vy: number; vz: number },
  maxRadius: number,
  bouncesUsed: number,
): WallBounceResult {
  const r = Math.hypot(pos.x, pos.z);
  if (r <= maxRadius || r < 0.0001) {
    return {
      bounced: false,
      clampedX: pos.x,
      clampedZ: pos.z,
      normalX: 0,
      normalZ: 0,
      vx: vel.vx,
      vy: vel.vy,
      vz: vel.vz,
      bonusDamage: 0,
      bonusDaze: 0,
      hitstopSec: 0,
    };
  }

  // Outward radial unit vector -> inward wall normal is (-outX, -outZ)
  const outX = pos.x / r;
  const outZ = pos.z / r;
  const nx = -outX;
  const nz = -outZ;
  const clampedX = outX * maxRadius;
  const clampedZ = outZ * maxRadius;

  // Outward impact speed along radial direction
  const outwardSpeed = vel.vx * outX + vel.vz * outZ;
  const totalSpeed = Math.hypot(vel.vx, vel.vz);

  if (
    outwardSpeed >= WALL_BOUNCE_MIN_SPEED * 0.65 &&
    totalSpeed >= WALL_BOUNCE_MIN_SPEED &&
    bouncesUsed < WALL_BOUNCE_MAX_PER_LAUNCH
  ) {
    // Reflect velocity across inward wall normal: v' = v - 2*(v·n)*n
    const dotN = vel.vx * nx + vel.vz * nz; // negative when hitting wall
    const refX = (vel.vx - 2 * dotN * nx) * WALL_BOUNCE_RESTITUTION;
    const refZ = (vel.vz - 2 * dotN * nz) * WALL_BOUNCE_RESTITUTION;
    const bonusDamage = Math.round(24 + Math.min(36, totalSpeed * 1.15));

    return {
      bounced: true,
      clampedX,
      clampedZ,
      normalX: nx,
      normalZ: nz,
      vx: refX,
      // Keep wall-bounce rebounds weighted to the ground instead of launching skyward
      vy: vel.vy > 0.25 ? vel.vy * 0.35 : 0,
      vz: refZ,
      bonusDamage,
      bonusDaze: 35,
      hitstopSec: computeCombatGodsHitstop('wall_bounce'),
    };
  }

  return {
    bounced: false,
    clampedX,
    clampedZ,
    normalX: nx,
    normalZ: nz,
    vx: vel.vx * 0.25,
    vy: vel.vy,
    vz: vel.vz * 0.25,
    bonusDamage: 0,
    bonusDaze: 0,
    hitstopSec: 0,
  };
}

// =========================================================================
// 1V1 COMBAT GODS MARTIAL RIVAL AI (SYMMETRIC HAND-TO-HAND KIT)
// =========================================================================

export interface AiDifficultyProfile {
  id: AiDifficulty;
  label: string;
  level: 1 | 2 | 3 | 4;
  parryChance: number;
  weaveChance: number;
  dashCancelChance: number;
  /** Number of consecutive light combo hits or repeated moves before AI actively reads & counters */
  comboReadThreshold: number;
  /** Probability AI immediately punishes a reckless whiff or high-recovery move */
  punishWhiffChance: number;
  /** Probability AI spends Combat Meter on a real-time special or launcher when in range */
  specialAttackChance: number;
  decisionCooldownScale: number;
  aggressionScale: number;
}

export const AI_DIFFICULTY_PROFILES: Record<AiDifficulty, AiDifficultyProfile> = {
  rookie: {
    id: 'rookie',
    label: 'ROOKIE · LV.1',
    level: 1,
    parryChance: 0.16,
    weaveChance: 0.12,
    dashCancelChance: 0.14,
    comboReadThreshold: 5,
    punishWhiffChance: 0.25,
    specialAttackChance: 0.18,
    decisionCooldownScale: 1.35,
    aggressionScale: 0.72,
  },
  challenger: {
    id: 'challenger',
    label: 'CHALLENGER · LV.2',
    level: 2,
    parryChance: 0.42,
    weaveChance: 0.34,
    dashCancelChance: 0.38,
    comboReadThreshold: 4,
    punishWhiffChance: 0.58,
    specialAttackChance: 0.42,
    decisionCooldownScale: 0.88,
    aggressionScale: 1.05,
  },
  master: {
    id: 'master',
    label: 'MASTER · LV.3',
    level: 3,
    parryChance: 0.72,
    weaveChance: 0.62,
    dashCancelChance: 0.72,
    comboReadThreshold: 2,
    punishWhiffChance: 0.9,
    specialAttackChance: 0.74,
    decisionCooldownScale: 0.42,
    aggressionScale: 1.32,
  },
  combat_god: {
    id: 'combat_god',
    label: 'COMBAT GOD · LV.4',
    level: 4,
    parryChance: 0.93,
    weaveChance: 0.88,
    dashCancelChance: 0.92,
    comboReadThreshold: 1,
    punishWhiffChance: 0.99,
    specialAttackChance: 0.92,
    decisionCooldownScale: 0.16,
    aggressionScale: 1.62,
  },
};

export interface RivalCombatState {
  comboStep: number; // 0..6 matching COMBAT_GODS_HAND_COMBO
  airComboStep: number; // 0..3 matching COMBAT_GODS_AIR_COMBO
  activeSpec: AttackSpec | null;
  attackTimer: number;
  flurryHitsDone: number;
  hasHitCurrentBeat: boolean;
  guardTimer: number;
  guardElapsed: number;
  guardMeter: number;
  maxGuardMeter: number;
  guardRegenDelay: number;
  guardBrokenTimer: number;
  guardRecoilTimer: number;
  weaveTimer: number;
  weaveDuration: number;
  weaveDir: -1 | 0 | 1;
  weaveCooldown: number;
  perfectSlipCount: number;
  parryCooldown: number;
  parryFlashTimer: number;
  counterWindow: number;
  dashTimer: number;
  dashDuration: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirZ: number;
  dashFollowupQueued: boolean;
  hitReactionTimer: number;
  decisionCooldown: number;
  dashCancelCount: number;
  parryCount: number;
  strafeSign: number;
  /** Combat Meter (0..100) for Rival real-time special attacks */
  energy: number;
  specialCooldown: number;
  specialUsedCount: number;
  airJuggleCount: number;
  /** Active Combo-Reading & Reckless-Attack Punish telemetry */
  consecutivePlayerSwings: number;
  lastPlayerAttackId: AttackKind | null;
  repeatAttackCount: number;
  readConfidence: number; // 0..1
  comboReadsTriggered: number;
  punishCount: number;
  /** Anti-stunlock Combo-Breaker tracking */
  consecutiveHitsTaken: number;
  comboBreakerCooldown: number;
  comboBreakerCount: number;
  /** True when armed with a blade; false when disarmed into bare-handed combat */
  isArmed: boolean;
  disarmCount: number;
  disarmElapsedSec: number;
  bladeClashCount: number;
}

export function createInitialRivalCombatState(): RivalCombatState {
  return {
    comboStep: 0,
    airComboStep: 0,
    activeSpec: null,
    attackTimer: 0,
    flurryHitsDone: 0,
    hasHitCurrentBeat: false,
    guardTimer: 0,
    guardElapsed: 0,
    guardMeter: 185,
    maxGuardMeter: 185,
    guardRegenDelay: 0,
    guardBrokenTimer: 0,
    guardRecoilTimer: 0,
    weaveTimer: 0,
    weaveDuration: MICRO_WEAVE_DURATION,
    weaveDir: 1,
    weaveCooldown: 0.12,
    perfectSlipCount: 0,
    parryCooldown: 0.12,
    parryFlashTimer: 0,
    counterWindow: 0,
    dashTimer: 0,
    dashDuration: 0.16,
    dashCooldown: 0.1,
    dashDirX: 0,
    dashDirZ: 1,
    dashFollowupQueued: false,
    hitReactionTimer: 0,
    decisionCooldown: 0.06,
    dashCancelCount: 0,
    parryCount: 0,
    strafeSign: 1,
    energy: MAX_ENERGY,
    specialCooldown: 0.15,
    specialUsedCount: 0,
    airJuggleCount: 0,
    consecutivePlayerSwings: 0,
    lastPlayerAttackId: null,
    repeatAttackCount: 0,
    readConfidence: 0,
    comboReadsTriggered: 0,
    punishCount: 0,
    consecutiveHitsTaken: 0,
    comboBreakerCooldown: 0,
    comboBreakerCount: 0,
    isArmed: true,
    disarmCount: 0,
    disarmElapsedSec: 0,
    bladeClashCount: 0,
  };
}

/**
 * Records a player attack swing into the Rival's Active Combo-Reading state machine.
 * - Predictable mashing (long consecutive chains without reset) or spamming the same move
 *   rapidly increases `readConfidence` according to `AiDifficulty`.
 * - Reckless raw heavy/special attacks without setup spike `readConfidence` immediately.
 */
export function recordPlayerAttackForAiRead(
  rival: RivalCombatState,
  spec: AttackSpec,
  difficulty: AiDifficulty = 'master',
): number {
  const profile = AI_DIFFICULTY_PROFILES[difficulty];
  rival.consecutivePlayerSwings += 1;
  if (rival.lastPlayerAttackId === spec.id) {
    rival.repeatAttackCount += 1;
  } else {
    rival.repeatAttackCount = 0;
    rival.lastPlayerAttackId = spec.id;
  }

  const isRecklessHeavy =
    (spec.id === 'spin_slash' ||
      spec.id === 'combo_5' ||
      spec.id === 'combo_6' ||
      spec.id === 'special_shockwave' ||
      spec.id === 'special_flurry' ||
      spec.id === 'special_dash_through' ||
      spec.id === 'dash_strike' ||
      spec.id === 'rising_slash' ||
      spec.id === 'helm_breaker') &&
    rival.hitReactionTimer <= 0 &&
    rival.guardBrokenTimer <= 0;

  let delta = (difficulty === 'combat_god' ? 0.34 : 0.22) * profile.aggressionScale;
  if (rival.consecutivePlayerSwings >= profile.comboReadThreshold) {
    delta += 0.42 * profile.aggressionScale;
  }
  if (rival.repeatAttackCount >= (profile.level === 1 ? 2 : 1)) {
    delta += 0.38 * profile.aggressionScale;
  }
  if (isRecklessHeavy) {
    delta += 0.52 * profile.aggressionScale;
  }

  rival.readConfidence = Math.min(1, rival.readConfidence + delta);
  return rival.readConfidence;
}

/**
 * Evaluates whether the Martial Rival's raised martial guard scores a tight 0.18s
 * Perfect Parry, a reactive block with physical pushback, or suffers a Guard-Break!
 */
export function resolveRivalDefense(
  rival: RivalCombatState,
  rawDamage: number,
  opts?: { isHeavy?: boolean; guardDamage?: number },
): DefensiveResult {
  if (rival.guardBrokenTimer > 0) {
    return resolveDefensiveHit(rawDamage, false, 0);
  }
  const guardProxy: GuardDefenseState = {
    guardMeter: rival.guardMeter,
    maxGuardMeter: rival.maxGuardMeter,
    regenDelayTimer: rival.guardRegenDelay,
    guardBrokenTimer: rival.guardBrokenTimer,
    guardRecoilTimer: rival.guardRecoilTimer,
    guardBreakCount: 0,
  };
  const res = resolveGuardDefenseHit(
    guardProxy,
    rawDamage,
    rival.guardTimer > 0,
    rival.guardElapsed,
    opts,
  );
  rival.guardMeter = guardProxy.guardMeter;
  rival.guardRegenDelay = guardProxy.regenDelayTimer;
  rival.guardBrokenTimer = guardProxy.guardBrokenTimer;
  rival.guardRecoilTimer = guardProxy.guardRecoilTimer;
  return res;
}

export interface RivalDecisionContext {
  dist: number;
  playerAttacking: boolean;
  playerStunned: boolean;
  phase: number;
  difficulty?: AiDifficulty;
  /** True when player whiffed or is in late recovery frames of an attack */
  playerRecoveryVulnerable?: boolean;
  /** True when player is actively holding guard */
  playerGuarding?: boolean;
  /** Seconds player has continuously held guard */
  playerGuardHoldSec?: number;
  /** True when player is airborne (juggled or jumping) */
  playerAirborne?: boolean;
  /** True when Rival itself is airborne */
  rivalAirborne?: boolean;
  rng?: () => number;
}

export type RivalActionKind =
  | 'none'
  | 'parry_guard'
  | 'micro_weave'
  | 'counter_palm'
  | 'dash_cancel'
  | 'dash_close'
  | 'dash_strike'
  | 'combo_hit'
  | 'heavy_roundhouse'
  | 'launcher_uppercut'
  | 'air_juggle_hit'
  | 'ground_slam'
  | 'special_flurry'
  | 'special_shockwave'
  | 'special_dash_through';

export interface RivalDecision {
  action: RivalActionKind;
  spec?: AttackSpec;
  nextComboStep?: number;
  wasComboRead?: boolean;
  wasPunish?: boolean;
  wasComboBreaker?: boolean;
}

/**
 * Pure real-time Combat Gods decision logic for the 1v1 Martial Rival with Scalable AI Difficulty:
 * - Scales parry rate, micro-weave evasion, dash-cancels, combo-reading threshold, and punish accuracy across
 *   `rookie` -> `challenger` -> `master` -> `combat_god`.
 * - Anti-Stunlock Combo-Breaker: escapes sustained mash strings via Shockwave Repulse, Parry Guard, or Micro-Weave Slip.
 * - Actively reads predictable player combo chains or repeated strikes (`readConfidence`) to parry or micro-dodge!
 * - Punishes passive guarding with Guard-Shattering Ki Shockwaves, Phantom Blink Cross-Ups, and Flank Dashes.
 * - Immediately punishes reckless whiffed or unsafe attacks (`playerRecoveryVulnerable`) with grounded blitzes!
 */
export function decideRivalCombatAction(
  rival: RivalCombatState,
  ctx: RivalDecisionContext,
): RivalDecision {
  const rng = ctx.rng ?? Math.random;
  const difficulty = ctx.difficulty ?? 'master';
  const profile = AI_DIFFICULTY_PROFILES[difficulty];
  const isGod = difficulty === 'combat_god';
  const phaseBoost = ctx.phase >= 2 ? (isGod ? 1.35 : 1.22) : 1.0;

  // Cannot act while guard-broken, guarding, weaving, or mid-dash
  if (
    rival.guardBrokenTimer > 0 ||
    rival.guardTimer > 0 ||
    rival.weaveTimer > 0 ||
    rival.dashTimer > 0
  ) {
    return { action: 'none' };
  }

  // -1. Anti-Stunlock Combo-Breaker Escape when eating consecutive hits without a turn
  if (rival.hitReactionTimer > 0) {
    const baseThreshold = isGod
      ? 2
      : difficulty === 'master'
        ? 2
        : difficulty === 'challenger'
          ? 4
          : 5;
    const breakThreshold =
      isGod && ctx.phase >= 2
        ? 1
        : ctx.phase >= 2
          ? Math.max(2, baseThreshold - 1)
          : baseThreshold;
    if (
      rival.consecutiveHitsTaken >= breakThreshold &&
      rival.comboBreakerCooldown <= 0 &&
      ctx.dist <= 4.6
    ) {
      if (
        rival.energy >= SPECIAL_METER_COST &&
        rival.specialCooldown <= 0 &&
        (isGod || rng() < 0.65 * phaseBoost)
      ) {
        return {
          action: 'special_shockwave',
          spec: COMBAT_GODS_METER_SPECIALS.shockwave,
          nextComboStep: 0,
          wasComboBreaker: true,
        };
      }
      if (rival.parryCooldown <= 0 && rng() < (isGod ? 0.78 : 0.58)) {
        return {
          action: 'parry_guard',
          wasComboBreaker: true,
        };
      }
      return {
        action: 'micro_weave',
        wasComboBreaker: true,
      };
    }
    return { action: 'none' };
  }

  // 0. Mid-Air Juggle Chain & Ground-Slam Finisher when Rival is airborne!
  if (ctx.rivalAirborne && !rival.activeSpec) {
    if (rival.airComboStep < 2 && ctx.dist <= 3.5) {
      const spec = COMBAT_GODS_AIR_COMBO[rival.airComboStep];
      rival.airComboStep += 1;
      rival.airJuggleCount += 1;
      return {
        action: 'air_juggle_hit',
        spec,
        nextComboStep: 0,
      };
    }
    rival.airComboStep = 0;
    return {
      action: 'ground_slam',
      spec: COMBAT_GODS_GROUND_SLAM,
      nextComboStep: 0,
    };
  }

  const activeCombo = rival.isArmed ? COMBAT_GODS_SWORD_COMBO : COMBAT_GODS_HAND_COMBO;
  const activeSpecials = rival.isArmed ? COMBAT_GODS_SWORD_SPECIALS : COMBAT_GODS_SPECIALS;

  // 1. Immediate Vanish Snap Strike right after a gap-closing snap dash
  if (rival.dashFollowupQueued && !rival.activeSpec && ctx.dist <= 4.35) {
    if (
      isGod &&
      rival.energy >= SPECIAL_METER_COST &&
      rival.specialCooldown <= 0 &&
      ctx.playerGuarding
    ) {
      return {
        action: 'special_dash_through',
        spec: COMBAT_GODS_METER_SPECIALS.dash_through,
        nextComboStep: 0,
      };
    }
    return {
      action: 'dash_strike',
      spec: activeSpecials.dash_strike,
      nextComboStep: Math.max(1, rival.comboStep),
    };
  }

  // 2. Real-time Punish right after a Rival Perfect Parry or Perfect Slip!
  if (rival.counterWindow > 0 && !rival.activeSpec && ctx.dist <= 4.4) {
    rival.punishCount += 1;
    if (
      rival.energy >= SPECIAL_METER_COST &&
      rival.specialCooldown <= 0 &&
      rng() < profile.specialAttackChance
    ) {
      const useFlurry = isGod && ctx.dist <= 2.9 && rng() < 0.52;
      return {
        action: useFlurry ? 'special_flurry' : 'special_dash_through',
        spec: useFlurry
          ? COMBAT_GODS_METER_SPECIALS.flurry
          : COMBAT_GODS_METER_SPECIALS.dash_through,
        nextComboStep: 0,
        wasPunish: true,
      };
    }
    return {
      action: 'counter_palm',
      spec: activeSpecials.counter_strike,
      nextComboStep: 0,
      wasPunish: true,
    };
  }

  // 3. Startup Feint-Cancel, Defensive Recovery Cancel & Snappy Mid-Combo Dash-Cancel
  if (rival.activeSpec) {
    const dur = Math.max(0.01, rival.activeSpec.duration);
    const progress = rival.attackTimer / dur;
    const isInStartup = rival.attackTimer < rival.activeSpec.activeStart;
    const canFeintStartup =
      isGod && isInStartup && progress >= 0.08 && ctx.playerAttacking && ctx.dist <= 4.0;
    const canAbortRecovery =
      progress >= (isGod ? 0.46 : 0.56) &&
      ctx.playerAttacking &&
      ctx.dist <= (isGod ? 4.0 : 3.7) &&
      profile.level >= 2;

    if (canFeintStartup || canAbortRecovery) {
      if (
        rival.parryCooldown <= 0 &&
        rng() < Math.min(isGod ? 0.96 : 0.92, profile.parryChance * phaseBoost)
      ) {
        return { action: 'parry_guard' };
      }
      if (
        rival.weaveCooldown <= 0 &&
        rng() < Math.min(isGod ? 0.94 : 0.88, profile.weaveChance * phaseBoost)
      ) {
        return { action: 'micro_weave' };
      }
    }

    const canCancel =
      progress >= (isGod ? 0.5 : 0.58) &&
      rival.dashCooldown <= 0 &&
      (isGod
        ? rival.comboStep >= 1 && rival.comboStep <= 5
        : rival.comboStep === 2 || rival.comboStep === 3 || rival.comboStep === 4) &&
      ctx.dist <= 3.9;
    if (canCancel && rng() < Math.min(isGod ? 0.97 : 0.94, profile.dashCancelChance * phaseBoost)) {
      return {
        action: 'dash_cancel',
        nextComboStep: rival.comboStep,
      };
    }
    return { action: 'none' };
  }

  // 4. ACTIVE COMBO READING & REACTIVE DEFENSE:
  const reactRange = isGod ? 4.15 : 3.7;
  if (ctx.playerAttacking && ctx.dist <= reactRange) {
    const isPatternRead =
      rival.readConfidence >= (isGod ? 0.35 : 0.5) ||
      rival.consecutivePlayerSwings >= profile.comboReadThreshold ||
      rival.repeatAttackCount >= 1;
    const effectiveParryChance = Math.min(
      isGod ? 0.98 : 0.96,
      profile.parryChance * phaseBoost + (isPatternRead ? 0.32 : 0),
    );
    const effectiveWeaveChance = Math.min(
      isGod ? 0.96 : 0.94,
      profile.weaveChance * phaseBoost + (isPatternRead ? 0.3 : 0),
    );

    if (rival.parryCooldown <= 0 && rng() < effectiveParryChance) {
      if (isPatternRead) {
        rival.comboReadsTriggered += 1;
        rival.readConfidence = Math.max(0, rival.readConfidence - 0.25);
      }
      return { action: 'parry_guard', wasComboRead: isPatternRead };
    }
    if (rival.weaveCooldown <= 0 && rng() < effectiveWeaveChance) {
      if (isPatternRead) {
        rival.comboReadsTriggered += 1;
        rival.readConfidence = Math.max(0, rival.readConfidence - 0.25);
      }
      return { action: 'micro_weave', wasComboRead: isPatternRead };
    }
  }

  // 5. RECKLESS ATTACK / WHIFF / STUN PUNISH (strictly grounded unless player is airborne):
  if ((ctx.playerRecoveryVulnerable || (isGod && ctx.playerStunned)) && ctx.dist <= 4.65) {
    if (rng() < Math.min(0.99, profile.punishWhiffChance * phaseBoost)) {
      rival.punishCount += 1;
      rival.readConfidence = Math.max(0, rival.readConfidence - 0.15);
      if (
        rival.energy >= SPECIAL_METER_COST &&
        rival.specialCooldown <= 0 &&
        rng() < profile.specialAttackChance
      ) {
        const useDashThrough = ctx.dist > 2.25 || rng() < 0.48;
        return {
          action: useDashThrough ? 'special_dash_through' : 'special_flurry',
          spec: useDashThrough
            ? COMBAT_GODS_METER_SPECIALS.dash_through
            : COMBAT_GODS_METER_SPECIALS.flurry,
          nextComboStep: 0,
          wasPunish: true,
        };
      }
      if (ctx.playerAirborne) {
        return {
          action: 'launcher_uppercut',
          spec: activeSpecials.rising_slash,
          nextComboStep: 0,
          wasPunish: true,
        };
      }
      if (ctx.dist > 2.2) {
        return {
          action: 'dash_strike',
          spec: activeSpecials.dash_strike,
          nextComboStep: 2,
          wasPunish: true,
        };
      }
      return {
        action: 'combo_hit',
        spec: activeCombo[4],
        nextComboStep: 5,
        wasPunish: true,
      };
    }
  }

  if (rival.decisionCooldown > 0) {
    return { action: 'none' };
  }

  // 5b. ANTI-TURTLE GUARD SHATTER & CROSS-UP MIXUPS when Player holds block
  if (ctx.playerGuarding && ctx.dist <= 4.35 && profile.level >= 2) {
    const holdSec = ctx.playerGuardHoldSec ?? 0;
    const turtleThreshold = isGod ? 0.15 : 0.32;
    if (
      rival.energy >= SPECIAL_METER_COST &&
      rival.specialCooldown <= 0 &&
      (holdSec >= turtleThreshold || rng() < profile.specialAttackChance * 0.96)
    ) {
      const shatterGuard = rng() < 0.62;
      return {
        action: shatterGuard ? 'special_shockwave' : 'special_dash_through',
        spec: shatterGuard
          ? COMBAT_GODS_METER_SPECIALS.shockwave
          : COMBAT_GODS_METER_SPECIALS.dash_through,
        nextComboStep: 0,
      };
    }
    if (
      rival.isArmed &&
      (holdSec >= turtleThreshold || rng() < (isGod ? 0.82 : 0.62))
    ) {
      return {
        action: 'combo_hit',
        spec: activeCombo[5],
        nextComboStep: 0,
      };
    }
    if (rival.dashCooldown <= 0 && ctx.dist <= 3.8 && rng() < (isGod ? 0.88 : 0.68)) {
      return {
        action: 'dash_cancel',
        nextComboStep: Math.max(1, rival.comboStep),
      };
    }
  }

  // 6. Follow-up Air Juggle ONLY when Player is already launched airborne!
  if (ctx.playerAirborne && ctx.dist <= 3.1 && profile.level >= 2) {
    return {
      action: 'launcher_uppercut',
      spec: activeSpecials.rising_slash,
      nextComboStep: 0,
    };
  }

  // 7. High-speed Gap-Closing Dash (or Phantom Blink Pierce) when outside strike pocket
  const closePocket = isGod ? 2.85 : 3.15;
  if (ctx.dist > closePocket && ctx.dist <= 14.0) {
    if (
      ctx.dist <= (isGod ? 6.2 : 4.6) &&
      rival.energy >= SPECIAL_METER_COST &&
      rival.specialCooldown <= 0 &&
      rng() < profile.specialAttackChance * (isGod ? 0.85 : 0.72)
    ) {
      return {
        action: 'special_dash_through',
        spec: COMBAT_GODS_METER_SPECIALS.dash_through,
        nextComboStep: 0,
      };
    }
    if (rival.dashCooldown <= 0) {
      return { action: 'dash_close' };
    }
  }

  // 8. Close-range Combat Gods Real-Time Specials, Spinning Vortex, or 6-Hit Grounded Chain
  if (ctx.dist <= 3.25) {
    if (
      rival.energy >= SPECIAL_METER_COST &&
      rival.specialCooldown <= 0 &&
      rng() < profile.specialAttackChance * (ctx.phase >= 2 ? 0.92 : isGod ? 0.84 : 0.68)
    ) {
      const roll = rng();
      if (roll < 0.34) {
        return {
          action: 'special_shockwave',
          spec: COMBAT_GODS_METER_SPECIALS.shockwave,
          nextComboStep: 0,
        };
      }
      if (roll < 0.72) {
        return {
          action: 'special_flurry',
          spec: COMBAT_GODS_METER_SPECIALS.flurry,
          nextComboStep: 0,
        };
      }
      return {
        action: 'special_dash_through',
        spec: COMBAT_GODS_METER_SPECIALS.dash_through,
        nextComboStep: 0,
      };
    }

    if (rival.comboStep >= 3 && rng() < (isGod ? 0.36 : 0.28)) {
      return {
        action: 'heavy_roundhouse',
        spec: activeSpecials.spin_slash,
        nextComboStep: 0,
      };
    }

    const nextIdx = rival.comboStep % activeCombo.length;
    const spec = activeCombo[nextIdx];
    const nextStep = nextIdx + 1 >= activeCombo.length ? 0 : nextIdx + 1;
    return {
      action: 'combo_hit',
      spec,
      nextComboStep: nextStep,
    };
  }

  return { action: 'none' };
}

// ============================================================================
// BONE-ACCURATE HAND & FOOT HITBOXES + PHYSICAL MOTION-WARPING (ZERO PHANTOM RANGE)
// ============================================================================

export type StrikeLimb = 'leftHand' | 'rightHand' | 'leftFoot' | 'rightFoot' | 'rightKnee';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ActiveStrikeLimbSpec {
  limb: StrikeLimb;
  /** Tight anatomical hitbox radius around the fist/palm/foot/knee bone (meters) */
  radius: number;
}

export interface LimbHitboxCapsule {
  limb: StrikeLimb;
  start: Vec3;
  end: Vec3;
  radius: number;
}

export interface TargetBodyCapsule {
  base: Vec3;
  top: Vec3;
  radius: number;
}

export interface LimbHitResult {
  hit: boolean;
  distance: number;
  contactPoint: Vec3;
}

export interface MotionWarpResult {
  vx: number;
  vz: number;
  facingYaw: number;
  warping: boolean;
  inContactRange: boolean;
  idealDist: number;
  minSeparation: number;
}

/**
 * Returns the exact striking hand/foot/knee bone(s) active ONLY during the strike window
 * (`spec.activeStart <= attackTimer <= spec.activeEnd`). Outside strike frames returns `[]`.
 */
export function getActiveStrikeLimbs(
  spec: AttackSpec,
  attackTimer: number,
): ActiveStrikeLimbSpec[] {
  if (attackTimer < spec.activeStart || attackTimer > spec.activeEnd) {
    return [];
  }

  const p = Math.max(0, Math.min(1, attackTimer / Math.max(0.01, spec.duration)));
  const pose = spec.poseStyle ?? 'cg_jab';

  switch (pose) {
    case 'cg_jab': {
      // Beat 1: lead left jab; Beat 2: rear right straight cross
      if (p < 0.44) {
        return [{ limb: 'leftHand', radius: 0.22 }];
      }
      if (p < 0.5) {
        return [
          { limb: 'leftHand', radius: 0.22 },
          { limb: 'rightHand', radius: 0.22 },
        ];
      }
      return [{ limb: 'rightHand', radius: 0.22 }];
    }
    case 'cg_hook':
    case 'cg_palm_cannon':
    case 'cg_dash_through':
      return [{ limb: 'rightHand', radius: 0.25 }];
    case 'cg_counter_palm':
    case 'cg_shockwave':
      return [
        { limb: 'rightHand', radius: 0.26 },
        { limb: 'leftHand', radius: 0.26 },
      ];
    case 'cg_flurry':
    case 'cg_air_flurry': {
      const osc = Math.sin(p * Math.PI * 8);
      if (osc > 0.15) return [{ limb: 'rightHand', radius: 0.23 }];
      if (osc < -0.15) return [{ limb: 'leftHand', radius: 0.23 }];
      return [
        { limb: 'rightHand', radius: 0.23 },
        { limb: 'leftHand', radius: 0.23 },
      ];
    }
    case 'cg_knee':
      return [{ limb: 'rightKnee', radius: 0.25 }];
    case 'cg_air_kick':
      return p < 0.5
        ? [{ limb: 'rightKnee', radius: 0.25 }]
        : [{ limb: 'rightFoot', radius: 0.26 }];
    case 'cg_spinkick':
    case 'cg_roundhouse':
    case 'cg_axekick':
    case 'cg_ground_slam':
      return [{ limb: 'rightFoot', radius: 0.26 }];
    default:
      return [{ limb: 'rightHand', radius: 0.22 }];
  }
}

/**
 * Analytical shortest distance & midpoint between two 3D line segments (A0->A1) and (B0->B1).
 */
export function closestSegmentToSegment3D(
  a0: Vec3,
  a1: Vec3,
  b0: Vec3,
  b1: Vec3,
): { distance: number; pointA: Vec3; pointB: Vec3 } {
  const ux = a1.x - a0.x;
  const uy = a1.y - a0.y;
  const uz = a1.z - a0.z;

  const vx = b1.x - b0.x;
  const vy = b1.y - b0.y;
  const vz = b1.z - b0.z;

  const wx = a0.x - b0.x;
  const wy = a0.y - b0.y;
  const wz = a0.z - b0.z;

  const a = ux * ux + uy * uy + uz * uz;
  const b = ux * vx + uy * vy + uz * vz;
  const c = vx * vx + vy * vy + vz * vz;
  const d = ux * wx + uy * wy + uz * wz;
  const e = vx * wx + vy * wy + vz * wz;
  const D = a * c - b * b;

  let sN = 0;
  let sD = D;
  let tN = 0;
  let tD = D;
  const EPS = 1e-7;

  if (D < EPS) {
    sN = 0;
    sD = 1;
    tN = e;
    tD = c;
  } else {
    sN = b * e - c * d;
    tN = a * e - b * d;
    if (sN < 0) {
      sN = 0;
      tN = e;
      tD = c;
    } else if (sN > sD) {
      sN = sD;
      tN = e + b;
      tD = c;
    }
  }

  if (tN < 0) {
    tN = 0;
    if (-d < 0) {
      sN = 0;
    } else if (-d > a) {
      sN = sD;
    } else {
      sN = -d;
      sD = a;
    }
  } else if (tN > tD) {
    tN = tD;
    if (-d + b < 0) {
      sN = 0;
    } else if (-d + b > a) {
      sN = sD;
    } else {
      sN = -d + b;
      sD = a;
    }
  }

  const sc = Math.abs(sN) < EPS || Math.abs(sD) < EPS ? 0 : sN / sD;
  const tc = Math.abs(tN) < EPS || Math.abs(tD) < EPS ? 0 : tN / tD;

  const pointA: Vec3 = {
    x: a0.x + sc * ux,
    y: a0.y + sc * uy,
    z: a0.z + sc * uz,
  };
  const pointB: Vec3 = {
    x: b0.x + tc * vx,
    y: b0.y + tc * vy,
    z: b0.z + tc * vz,
  };

  const dx = pointA.x - pointB.x;
  const dy = pointA.y - pointB.y;
  const dz = pointA.z - pointB.z;
  return {
    distance: Math.hypot(dx, dy, dz),
    pointA,
    pointB,
  };
}

/**
 * Tests tight 3D bone-capsule overlap between an active hand/foot/knee segment (plus optional
 * sub-frame swept trajectory from the previous frame's bone tip) and an opponent's 3D body capsule.
 * Eliminates phantom range completely: hits register ONLY when the limb physically contacts the body.
 */
export function testLimbCapsuleHit(
  limb: LimbHitboxCapsule,
  target: TargetBodyCapsule,
  prevLimbEnd?: Vec3 | null,
): LimbHitResult {
  const threshold = limb.radius + target.radius;
  const direct = closestSegmentToSegment3D(limb.start, limb.end, target.base, target.top);
  let bestDist = direct.distance;
  let bestA = direct.pointA;
  let bestB = direct.pointB;

  if (prevLimbEnd) {
    const swept = closestSegmentToSegment3D(prevLimbEnd, limb.end, target.base, target.top);
    if (swept.distance < bestDist) {
      bestDist = swept.distance;
      bestA = swept.pointA;
      bestB = swept.pointB;
    }
  }

  return {
    hit: bestDist <= threshold,
    distance: bestDist,
    contactPoint: {
      x: (bestA.x + bestB.x) * 0.5,
      y: (bestA.y + bestB.y) * 0.5,
      z: (bestA.z + bestB.z) * 0.5,
    },
  };
}

/**
 * Computes subtle, physically grounded forward lunge / motion-warping velocity so hand-to-hand
 * punches, knees, and kicks glide naturally into real body-contact range (~0.92m–1.16m)
 * instead of whiffing short or hitting via phantom range.
 *
 * - Only engages warp when a target is within natural lunge reach (`~3.35m` standard, `~4.35m`
 *   for dash-strike / counter / palm cannon). Distant targets are never warped to!
 * - Smoothly decelerates to zero at `idealDist` and never pushes past `minSeparation`.
 * - Outside startup/early active frames, tapers cleanly so recovery feels grounded.
 */
export function computeHandToHandMotionWarp(
  attacker: Vec2,
  attackerYaw: number,
  target: { x: number; z: number; bodyRadius: number } | null,
  spec: AttackSpec,
  attackTimer: number,
): MotionWarpResult {
  const pose = spec.poseStyle ?? 'cg_jab';
  const isKick =
    pose === 'cg_spinkick' || pose === 'cg_roundhouse' || pose === 'cg_axekick';
  const isKnee = pose === 'cg_knee';
  const isBurstLunge =
    spec.id === 'dash_strike' ||
    spec.id === 'counter_strike' ||
    spec.id === 'combo_6' ||
    spec.id === 'overdrive';

  const bodyR = target ? target.bodyRadius : 0.4;
  // Exact physical strike contact distance so extended fist/knee/foot lands squarely on target torso
  const idealDist = isKick
    ? bodyR + 0.74
    : isKnee
      ? bodyR + 0.52
      : bodyR + 0.58;
  const minSeparation = bodyR + 0.44;
  const maxWarpDist = isBurstLunge ? 4.35 : 3.35;
  const warpWindowEnd = Math.min(spec.activeEnd, spec.activeStart + 0.085);

  const inWarpWindow = attackTimer <= warpWindowEnd;

  if (!target) {
    const fx = Math.sin(attackerYaw);
    const fz = Math.cos(attackerYaw);
    // Subtle grounded forward boxing step when punching open air
    const stepSpeed = inWarpWindow ? Math.min(6.2, spec.lungeSpeed * 0.36) : 0;
    return {
      vx: fx * stepSpeed,
      vz: fz * stepSpeed,
      facingYaw: attackerYaw,
      warping: false,
      inContactRange: false,
      idealDist,
      minSeparation,
    };
  }

  const dx = target.x - attacker.x;
  const dz = target.z - attacker.z;
  const dist = Math.hypot(dx, dz);
  const facingYaw = dist > 0.001 ? Math.atan2(dx, dz) : attackerYaw;
  const dirX = dist > 0.001 ? dx / dist : Math.sin(attackerYaw);
  const dirZ = dist > 0.001 ? dz / dist : Math.cos(attackerYaw);

  // Too far for motion-warping: take only a subtle forward step and whiff cleanly (no teleport)
  if (dist > maxWarpDist) {
    const stepSpeed = inWarpWindow ? Math.min(6.4, spec.lungeSpeed * 0.38) : 0;
    return {
      vx: dirX * stepSpeed,
      vz: dirZ * stepSpeed,
      facingYaw,
      warping: false,
      inContactRange: false,
      idealDist,
      minSeparation,
    };
  }

  const gap = dist - idealDist;
  if (gap <= 0.06) {
    // Already in physical contact range — zero forward slide so bodies never clip
    return {
      vx: 0,
      vz: 0,
      facingYaw,
      warping: false,
      inContactRange: true,
      idealDist,
      minSeparation,
    };
  }

  if (!inWarpWindow) {
    return {
      vx: 0,
      vz: 0,
      facingYaw,
      warping: false,
      inContactRange: gap <= 0.22,
      idealDist,
      minSeparation,
    };
  }

  // Smoothly warp across remaining startup/early-strike time into physical fist/foot contact range
  const remTime = Math.max(0.055, warpWindowEnd - attackTimer);
  const maxLungeSpeed = isBurstLunge ? 20.5 : 15.5;
  const desiredSpeed = Math.min(maxLungeSpeed, Math.max(4.5, gap / remTime));

  return {
    vx: dirX * desiredSpeed,
    vz: dirZ * desiredSpeed,
    facingYaw,
    warping: true,
    inContactRange: false,
    idealDist,
    minSeparation,
  };
}

/**
 * Subtle, grounded Combat Gods Swordplay Motion-Warping:
 * - Closes a short gap (up to 3.5m on regular slashes, 4.4m on lunge/dash strikes) into exact
 *   katana monouchi (cutting edge) contact distance (`bodyRadius + 1.02m`).
 * - Eliminates phantom range & cross-arena teleporting: if target is farther than `maxWarpDist`,
 *   executes only a grounded forward kendo lunge step and whiffs cleanly if blade never touches.
 */
export function computeBladeMotionWarp(
  attacker: Vec2,
  attackerYaw: number,
  target: { x: number; z: number; bodyRadius: number } | null,
  spec: AttackSpec,
  attackTimer: number,
): MotionWarpResult {
  const isBurstLunge =
    spec.id === 'dash_strike' ||
    spec.id === 'counter_strike' ||
    spec.id === 'counter_1' ||
    spec.id === 'counter_3' ||
    spec.id === 'combo_5' ||
    spec.id === 'combo_6' ||
    spec.id === 'overdrive' ||
    spec.id === 'special_dash_through';

  const bodyR = target ? target.bodyRadius : 0.42;
  const idealDist = bodyR + 1.02;
  const minSeparation = bodyR + 0.52;
  const maxWarpDist = isBurstLunge ? 4.4 : 3.5;
  const warpWindowEnd = Math.min(spec.activeEnd, spec.activeStart + 0.09);
  const inWarpWindow = attackTimer <= warpWindowEnd;

  if (!target) {
    const fx = Math.sin(attackerYaw);
    const fz = Math.cos(attackerYaw);
    const stepSpeed = inWarpWindow ? Math.min(6.8, Math.max(3.6, spec.lungeSpeed * 0.42)) : 0;
    return {
      vx: fx * stepSpeed,
      vz: fz * stepSpeed,
      facingYaw: attackerYaw,
      warping: false,
      inContactRange: false,
      idealDist,
      minSeparation,
    };
  }

  const dx = target.x - attacker.x;
  const dz = target.z - attacker.z;
  const dist = Math.hypot(dx, dz);
  const facingYaw = dist > 0.001 ? Math.atan2(dx, dz) : attackerYaw;
  const dirX = dist > 0.001 ? dx / dist : Math.sin(attackerYaw);
  const dirZ = dist > 0.001 ? dz / dist : Math.cos(attackerYaw);

  if (dist > maxWarpDist) {
    const stepSpeed = inWarpWindow ? Math.min(6.8, Math.max(3.6, spec.lungeSpeed * 0.42)) : 0;
    return {
      vx: dirX * stepSpeed,
      vz: dirZ * stepSpeed,
      facingYaw,
      warping: false,
      inContactRange: false,
      idealDist,
      minSeparation,
    };
  }

  const gap = dist - idealDist;
  if (gap <= 0.08) {
    return {
      vx: 0,
      vz: 0,
      facingYaw,
      warping: false,
      inContactRange: true,
      idealDist,
      minSeparation,
    };
  }

  if (!inWarpWindow) {
    return {
      vx: 0,
      vz: 0,
      facingYaw,
      warping: false,
      inContactRange: gap <= 0.25,
      idealDist,
      minSeparation,
    };
  }

  const remTime = Math.max(0.055, warpWindowEnd - attackTimer);
  const maxLungeSpeed = isBurstLunge ? 21.0 : 15.8;
  const desiredSpeed = Math.min(maxLungeSpeed, Math.max(4.6, gap / remTime));

  return {
    vx: dirX * desiredSpeed,
    vz: dirZ * desiredSpeed,
    facingYaw,
    warping: true,
    inContactRange: false,
    idealDist,
    minSeparation,
  };
}

export interface SfxPitchResult {
  pitch: number;
  nextSign: 1 | -1;
}

/**
 * Computes subtle, anti-repetition pitch scaling for rapid martial-arts combos:
 * - Gently escalates pitch across consecutive combo steps (`+3.5%` per step, capped at `+28%`)
 * - Alternates jitter polarity (`+1 / -1`) with randomized magnitude inside `[0.35 * spread, spread]`
 *   so back-to-back punches in a fast barrage never trigger identical robotic pitches.
 */
export function computeSfxPitchScale(
  comboStep: number,
  spread = 0.08,
  lastSign: 1 | -1 = 1,
  rng: () => number = Math.random,
): SfxPitchResult {
  const clampedStep = Math.max(0, Math.min(8, comboStep));
  const stepLift = clampedStep * 0.035;
  const nextSign: 1 | -1 = lastSign === 1 ? -1 : 1;
  const mag = spread * (0.35 + rng() * 0.65);
  const pitch = Math.max(0.76, Math.min(1.42, 1 + stepLift + nextSign * mag));
  return {
    pitch: Number(pitch.toFixed(4)),
    nextSign,
  };
}

export interface SprintLocomotionState {
  vx: number;
  vz: number;
  yaw: number;
  sprintMomentum: number; // 0..1 sustained high-velocity ramp
  burstOffTimer: number; // >0 during explosive sprint launch
  skidTimer: number; // >0 during snappy heel-dig braking slide
  skidDuration: number;
  bankAngle: number; // -1..+1 dynamic cornering body bank
  strideDustPhase: number; // accumulates stride distance for footfall dust puffs
  trailIntensity: number; // 0..1 subtle peak-speed motion trail blend
}

export interface SprintLocomotionInput {
  inputX: number;
  inputZ: number;
  inputLen: number;
  baseSpeed: number;
  grounded: boolean;
  isGuarding: boolean;
  dt: number;
}

export interface SprintLocomotionStepResult {
  vx: number;
  vz: number;
  yaw: number;
  horizSpeed: number;
  speedRatio: number; // 0..1.35 normalized for skeletal run animation
  burstOffRatio: number; // 0..1 active explosive burst-off strength
  isSkidding: boolean;
  skidProgress: number; // 0..1
  isPeakSpeed: boolean;
  bankAngle: number; // -1..+1 signed dynamic cornering lean
  trailIntensity: number; // 0..1
  triggeredBurstOff: boolean;
  triggeredSkid: boolean;
  emitFootDust: boolean;
}

export function computeDashGlideSpeed(
  progress: number,
  peakSpeed = 21.5,
  endSpeed = 7.6,
): number {
  const p = Math.max(0, Math.min(1, progress));
  if (p < 0.15) {
    return peakSpeed * (0.96 + 0.08 * (p / 0.15));
  }
  const glideT = (p - 0.15) / 0.85;
  return endSpeed + (peakSpeed * 1.04 - endSpeed) * Math.pow(1 - glideT, 1.85);
}

export const SPRINT_BURST_DURATION = 0.24;
export const SPRINT_SKID_DURATION = 0.24;
export const SPRINT_PEAK_SPEED_MUL = 1.15;
export const SPRINT_BURST_SPEED_MUL = 1.22;

export function createInitialSprintLocomotion(initialYaw = Math.PI): SprintLocomotionState {
  return {
    vx: 0,
    vz: 0,
    yaw: initialYaw,
    sprintMomentum: 0,
    burstOffTimer: 0,
    skidTimer: 0,
    skidDuration: SPRINT_SKID_DURATION,
    bankAngle: 0,
    strideDustPhase: 0,
    trailIntensity: 0,
  };
}

/**
 * Pure Wuthering Waves / Combat Gods grounded running kinematics:
 * - Fluid burst-off acceleration when launching from standstill or snapping a 180° hairpin cut
 * - Smooth sustained ramp to poised sprint velocity (~1.15x baseSpeed) with subtle trail activation
 * - Grounded heel-dig stop-plant braking when releasing input at speed
 * - Centripetal speed-weighted body banking on turns
 */
export function stepSprintLocomotion(
  state: SprintLocomotionState,
  input: SprintLocomotionInput,
): SprintLocomotionStepResult {
  const dt = Math.max(0.001, Math.min(0.05, input.dt));
  const prevSpeed = Math.hypot(state.vx, state.vz);
  const prevYaw = state.yaw;
  const hasInput = input.inputLen > 0.12;

  let triggeredBurstOff = false;
  let triggeredSkid = false;
  let emitFootDust = false;

  if (state.burstOffTimer > 0) {
    state.burstOffTimer = Math.max(0, state.burstOffTimer - dt);
  }
  if (state.skidTimer > 0) {
    state.skidTimer = Math.max(0, state.skidTimer - dt);
  }

  if (input.isGuarding) {
    state.sprintMomentum = Math.max(0, state.sprintMomentum - dt * 5.0);
    state.burstOffTimer = 0;
    state.skidTimer = 0;
    const guardSpeed = input.baseSpeed * 0.36;
    const t = 1 - Math.exp(-15 * dt);
    state.vx += (input.inputX * guardSpeed - state.vx) * t;
    state.vz += (input.inputZ * guardSpeed - state.vz) * t;
    if (hasInput) {
      const desiredYaw = Math.atan2(input.inputX, input.inputZ);
      state.yaw = normalizeAngle(state.yaw + normalizeAngle(desiredYaw - state.yaw) * (1 - Math.exp(-14 * dt)));
    }
  } else if (hasInput) {
    const dirX = input.inputX / Math.max(0.001, input.inputLen);
    const dirZ = input.inputZ / Math.max(0.001, input.inputLen);
    const velDot =
      prevSpeed > 0.8 ? (state.vx * dirX + state.vz * dirZ) / prevSpeed : 1;

    // 1. Hairpin 180° sharp cut at high speed -> controlled plant-cut + responsive re-launch
    if (input.grounded && prevSpeed > input.baseSpeed * 0.62 && velDot < -0.45 && state.burstOffTimer <= 0.04) {
      triggeredSkid = true;
      triggeredBurstOff = true;
      state.burstOffTimer = SPRINT_BURST_DURATION;
      state.skidTimer = 0;
      state.sprintMomentum = Math.max(state.sprintMomentum, 0.72);
      state.vx = dirX * input.baseSpeed * 1.06;
      state.vz = dirZ * input.baseSpeed * 1.06;
    } else if (input.grounded && prevSpeed < 2.2 && state.burstOffTimer <= 0) {
      // 2. Smooth athletic push-off from standstill
      triggeredBurstOff = true;
      state.burstOffTimer = SPRINT_BURST_DURATION;
      state.skidTimer = 0;
      state.sprintMomentum = Math.max(state.sprintMomentum, 0.45);
      state.vx = dirX * Math.max(prevSpeed, input.baseSpeed * 0.92);
      state.vz = dirZ * Math.max(prevSpeed, input.baseSpeed * 0.92);
    } else {
      state.skidTimer = 0;
    }

    // Ramp sustained sprint momentum smoothly to poised peak velocity
    state.sprintMomentum = Math.min(1, state.sprintMomentum + dt * (input.grounded ? 2.4 : 0.9));
    const burstCurve = state.burstOffTimer > 0 ? state.burstOffTimer / SPRINT_BURST_DURATION : 0;
    const speedMul =
      1.0 +
      (SPRINT_PEAK_SPEED_MUL - 1.0) * state.sprintMomentum +
      (SPRINT_BURST_SPEED_MUL - SPRINT_PEAK_SPEED_MUL) * burstCurve;

    const targetVx = dirX * input.baseSpeed * speedMul;
    const targetVz = dirZ * input.baseSpeed * speedMul;
    const accel = input.grounded ? (state.burstOffTimer > 0 ? 19 : 14) : 8.5;
    const blend = 1 - Math.exp(-accel * dt);
    state.vx += (targetVx - state.vx) * blend;
    state.vz += (targetVz - state.vz) * blend;

    // Fluid directional arc turn
    const desiredYaw = Math.atan2(dirX, dirZ);
    const yawDiff = normalizeAngle(desiredYaw - state.yaw);
    const turnRate = state.burstOffTimer > 0 ? 17 : 14;
    state.yaw = normalizeAngle(state.yaw + yawDiff * (1 - Math.exp(-turnRate * dt)));
  } else {
    // Input released: trigger composed braking stop-plant when moving fast on ground
    if (input.grounded && prevSpeed > Math.max(4.6, input.baseSpeed * 0.56) && state.skidTimer <= 0) {
      state.skidTimer = SPRINT_SKID_DURATION;
      state.skidDuration = SPRINT_SKID_DURATION;
      triggeredSkid = true;
    }
    state.sprintMomentum = Math.max(0, state.sprintMomentum - dt * 4.5);
    state.burstOffTimer = 0;

    // Controlled stop-plant deceleration vs low-speed settle
    const brakeDamp = input.grounded ? (state.skidTimer > 0 ? 10.4 : 18.5) : 3.5;
    const decay = Math.exp(-brakeDamp * dt);
    state.vx *= decay;
    state.vz *= decay;
    if (Math.hypot(state.vx, state.vz) < 0.14) {
      state.vx = 0;
      state.vz = 0;
    }
  }

  const horizSpeed = Math.hypot(state.vx, state.vz);
  const speedRatio = Math.max(0, Math.min(1.35, horizSpeed / Math.max(1, input.baseSpeed)));
  const burstOffRatio = state.burstOffTimer / SPRINT_BURST_DURATION;
  const isSkidding = state.skidTimer > 0 && !hasInput && input.grounded;
  const skidProgress = isSkidding ? 1 - state.skidTimer / Math.max(0.01, state.skidDuration) : 0;

  // Dynamic speed-weighted centripetal body banking on turns
  const yawRate = normalizeAngle(state.yaw - prevYaw) / dt;
  const speedWeight = Math.min(1, horizSpeed / Math.max(1, input.baseSpeed * 0.72));
  const targetBank = Math.max(-1, Math.min(1, yawRate * 0.20 * speedWeight));
  state.bankAngle += (targetBank - state.bankAngle) * (1 - Math.exp(-14 * dt));
  if (Math.abs(state.bankAngle) < 0.004 && Math.abs(targetBank) < 0.004) {
    state.bankAngle = 0;
  }

  // Peak-speed & motion trail activation threshold
  const isPeakSpeed = input.grounded && !input.isGuarding && (speedRatio >= 1.04 || burstOffRatio > 0.25);
  const targetTrail = isPeakSpeed
    ? Math.min(1, Math.max(burstOffRatio * 0.9, (speedRatio - 0.94) / 0.18))
    : 0;
  state.trailIntensity += (targetTrail - state.trailIntensity) * (1 - Math.exp(-(targetTrail > state.trailIntensity ? 14 : 18) * dt));
  if (state.trailIntensity < 0.01) state.trailIntensity = 0;

  // Stride-synced ground dust puff cadence during aggressive sprinting
  if (input.grounded && hasInput && !input.isGuarding && horizSpeed > input.baseSpeed * 0.78) {
    state.strideDustPhase += horizSpeed * dt;
    if (state.strideDustPhase >= 2.35) {
      state.strideDustPhase -= 2.35;
      emitFootDust = true;
    }
  } else {
    state.strideDustPhase = 0;
  }

  return {
    vx: state.vx,
    vz: state.vz,
    yaw: state.yaw,
    horizSpeed,
    speedRatio,
    burstOffRatio,
    isSkidding,
    skidProgress,
    isPeakSpeed,
    bankAngle: state.bankAngle,
    trailIntensity: state.trailIntensity,
    triggeredBurstOff,
    triggeredSkid,
    emitFootDust,
  };
}

// ============================================================================
// COMBAT GODS DEFENSIVE MECHANICS:
// Reactive Guard with Pushback & Guard-Break, Tight-Window Parry,
// Instant 3-Hit Counter-Attack Chains & Snappy Micro-Weaves / Slips
// ============================================================================

export const MAX_GUARD_METER = 100;
export const GUARD_REGEN_PER_SEC = 28;
export const GUARD_REGEN_DELAY_SEC = 0.72;
export const GUARD_BREAK_STUN_SEC = 1.25;
export const GUARD_RECOIL_DURATION_SEC = 0.2;

export const MICRO_WEAVE_DURATION = 0.21;
export const MICRO_WEAVE_IFRAME_END = 0.17;
export const MICRO_WEAVE_COOLDOWN = 0.24;
export const COUNTER_CHAIN_WINDOW_SEC = 1.35;

export interface GuardDefenseState {
  guardMeter: number;
  maxGuardMeter: number;
  regenDelayTimer: number;
  guardBrokenTimer: number;
  guardRecoilTimer: number;
  guardBreakCount: number;
}

export function createInitialGuardDefenseState(): GuardDefenseState {
  return {
    guardMeter: MAX_GUARD_METER,
    maxGuardMeter: MAX_GUARD_METER,
    regenDelayTimer: 0,
    guardBrokenTimer: 0,
    guardRecoilTimer: 0,
    guardBreakCount: 0,
  };
}

/**
 * Steps guard integrity regeneration, reactive block recoil, and guard-break stagger recovery.
 */
export function stepGuardDefenseState(
  state: GuardDefenseState,
  isGuarding: boolean,
  dt: number,
): { recoveredFromBreak: boolean } {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  let recoveredFromBreak = false;

  if (state.guardRecoilTimer > 0) {
    state.guardRecoilTimer = Math.max(0, state.guardRecoilTimer - safeDt);
  }

  if (state.guardBrokenTimer > 0) {
    state.guardBrokenTimer = Math.max(0, state.guardBrokenTimer - safeDt);
    if (state.guardBrokenTimer === 0) {
      state.guardMeter = state.maxGuardMeter;
      state.regenDelayTimer = 0;
      recoveredFromBreak = true;
    }
    return { recoveredFromBreak };
  }

  if (state.regenDelayTimer > 0) {
    state.regenDelayTimer = Math.max(0, state.regenDelayTimer - safeDt);
  }

  // Guard recovers smoothly once not actively holding guard and recovery delay expires
  if (!isGuarding && state.regenDelayTimer <= 0 && state.guardMeter < state.maxGuardMeter) {
    state.guardMeter = Math.min(
      state.maxGuardMeter,
      state.guardMeter + GUARD_REGEN_PER_SEC * safeDt,
    );
  }

  return { recoveredFromBreak };
}

/**
 * Resolves an incoming strike against a Combat Gods reactive guard stance:
 * - Tight window (<= 0.18s): PERFECT PARRY -> zero damage, restores +28 guard, crisp hitstop, stuns attacker!
 * - Sustained guard (> 0.18s): REACTIVE BLOCK -> physical pushback slide, chip damage, drains guardMeter.
 * - Guard integrity hits 0: GUARD BREAK -> shatters guard, violent pushback, 1.25s wide-open stagger!
 */
export function resolveGuardDefenseHit(
  state: GuardDefenseState,
  incomingDamage: number,
  isGuarding: boolean,
  guardElapsedSec: number,
  opts?: { isHeavy?: boolean; guardDamage?: number },
): DefensiveResult {
  if (!isGuarding || state.guardBrokenTimer > 0) {
    return {
      outcome: 'hit',
      damageTaken: Math.max(1, Math.round(incomingDamage)),
      energyGained: 4,
      reflectProjectile: false,
      stunAttackerSec: 0,
      hitstopSec: 0.045,
      guardDamage: 0,
      guardRestored: 0,
      pushbackSpeed: 0,
    };
  }

  // 1. Tight-window Perfect Parry (<= 0.18s)
  if (guardElapsedSec <= PERFECT_PARRY_WINDOW_SEC) {
    const restored = 28;
    state.guardMeter = Math.min(state.maxGuardMeter, state.guardMeter + restored);
    state.regenDelayTimer = 0;
    state.guardRecoilTimer = 0;
    return {
      outcome: 'parry',
      damageTaken: 0,
      energyGained: 24,
      reflectProjectile: true,
      stunAttackerSec: 1.45,
      hitstopSec: computeCombatGodsHitstop('parry'),
      guardDamage: 0,
      guardRestored: restored,
      pushbackSpeed: 0,
    };
  }

  // 2. Reactive Guard Block: compute guard integrity drain & physical pushback speed
  const isHeavy = Boolean(opts?.isHeavy || incomingDamage >= 22);
  const guardDamage = Math.round(
    opts?.guardDamage ?? Math.max(14, incomingDamage * (isHeavy ? 1.85 : 1.35)),
  );
  state.guardMeter = Math.max(0, state.guardMeter - guardDamage);
  state.regenDelayTimer = GUARD_REGEN_DELAY_SEC;

  // 3. Guard-Break Limit reached!
  if (state.guardMeter <= 0) {
    state.guardMeter = 0;
    state.guardBrokenTimer = GUARD_BREAK_STUN_SEC;
    state.guardRecoilTimer = 0;
    state.guardBreakCount += 1;
    return {
      outcome: 'guard_break',
      damageTaken: Math.max(2, Math.round(incomingDamage * 0.65)),
      energyGained: 6,
      reflectProjectile: false,
      stunAttackerSec: 0,
      hitstopSec: computeCombatGodsHitstop('heavy'),
      guardDamage,
      guardRestored: 0,
      pushbackSpeed: isHeavy ? 14.5 : 11.2,
      guardBreakStunSec: GUARD_BREAK_STUN_SEC,
    };
  }

  // Standard reactive block with physical pushback slide & shoulder recoil
  state.guardRecoilTimer = GUARD_RECOIL_DURATION_SEC;
  const pushbackSpeed = Math.min(11.8, Math.max(5.4, (isHeavy ? 9.6 : 6.2) + incomingDamage * 0.1));
  return {
    outcome: 'block',
    damageTaken: Math.max(1, Math.round(incomingDamage * 0.2)),
    energyGained: 9,
    reflectProjectile: false,
    stunAttackerSec: 0.16,
    hitstopSec: isHeavy ? 0.05 : 0.036,
    guardDamage,
    guardRestored: 0,
    pushbackSpeed,
  };
}

export interface MicroWeaveState {
  activeTimer: number;
  duration: number;
  cooldownTimer: number;
  /** -1 = slip left, 0 = bob/duck under high strike, +1 = slip right */
  dir: -1 | 0 | 1;
  perfectSlipTriggered: boolean;
  perfectSlipFlashTimer: number;
  perfectSlipCount: number;
  totalWeaves: number;
}

export function createInitialMicroWeaveState(): MicroWeaveState {
  return {
    activeTimer: 0,
    duration: MICRO_WEAVE_DURATION,
    cooldownTimer: 0,
    dir: 1,
    perfectSlipTriggered: false,
    perfectSlipFlashTimer: 0,
    perfectSlipCount: 0,
    totalWeaves: 0,
  };
}

export function triggerMicroWeave(
  state: MicroWeaveState,
  dir: -1 | 0 | 1,
): boolean {
  if (state.activeTimer > 0 || state.cooldownTimer > 0) {
    return false;
  }
  state.activeTimer = MICRO_WEAVE_DURATION;
  state.duration = MICRO_WEAVE_DURATION;
  state.cooldownTimer = MICRO_WEAVE_COOLDOWN;
  state.dir = dir;
  state.perfectSlipTriggered = false;
  state.totalWeaves += 1;
  return true;
}

export function isMicroWeaveInvulnerable(state: MicroWeaveState): boolean {
  if (state.activeTimer <= 0) return false;
  const elapsed = state.duration - state.activeTimer;
  return elapsed <= MICRO_WEAVE_IFRAME_END;
}

export function stepMicroWeave(
  state: MicroWeaveState,
  dt: number,
): { active: boolean; progress: number; isInvulnerable: boolean } {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  if (state.activeTimer > 0) {
    state.activeTimer = Math.max(0, state.activeTimer - safeDt);
  }
  if (state.cooldownTimer > 0) {
    state.cooldownTimer = Math.max(0, state.cooldownTimer - safeDt);
  }
  if (state.perfectSlipFlashTimer > 0) {
    state.perfectSlipFlashTimer = Math.max(0, state.perfectSlipFlashTimer - safeDt);
  }
  const active = state.activeTimer > 0;
  const progress = active ? 1 - state.activeTimer / Math.max(0.01, state.duration) : 0;
  return {
    active,
    progress,
    isInvulnerable: isMicroWeaveInvulnerable(state),
  };
}

/**
 * Triggers a Perfect Slip when an incoming strike intersects the fighter's tight micro-weave i-frame window.
 * Can only trigger once per weave execution.
 */
export function tryResolvePerfectSlip(state: MicroWeaveState): boolean {
  if (!isMicroWeaveInvulnerable(state) || state.perfectSlipTriggered) {
    return false;
  }
  state.perfectSlipTriggered = true;
  state.perfectSlipFlashTimer = 0.36;
  state.perfectSlipCount += 1;
  return true;
}

export interface CounterChainState {
  windowTimer: number;
  /** 0 = ready for step 1, 1 = step 1 fired (ready for step 2), 2 = step 2 fired (ready for step 3) */
  step: number;
  source: 'parry' | 'slip' | null;
}

export function createInitialCounterChainState(): CounterChainState {
  return {
    windowTimer: 0,
    step: 0,
    source: null,
  };
}

export function openCounterChainWindow(
  state: CounterChainState,
  source: 'parry' | 'slip',
): void {
  state.windowTimer = COUNTER_CHAIN_WINDOW_SEC;
  state.step = 0;
  state.source = source;
}

export function stepCounterChainWindow(state: CounterChainState, dt: number): void {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  if (state.windowTimer > 0) {
    state.windowTimer = Math.max(0, state.windowTimer - safeDt);
    if (state.windowTimer === 0) {
      state.step = 0;
      state.source = null;
    }
  }
}

/**
 * Advances the Instant 3-Hit Counter-Attack Chain (`counter_1 -> counter_2 -> counter_3`).
 * Returns the next `AttackSpec` and step number (1..3), or `null` if the window is closed/completed.
 */
export function advanceCounterChain(
  state: CounterChainState,
): { spec: AttackSpec; step: number; isFinal: boolean } | null {
  if (state.windowTimer <= 0 || state.step >= COMBAT_GODS_COUNTER_CHAIN.length) {
    return null;
  }
  const spec = COMBAT_GODS_COUNTER_CHAIN[state.step];
  state.step += 1;
  const isFinal = state.step >= COMBAT_GODS_COUNTER_CHAIN.length;
  // Refresh chain window for follow-up punish hits; close cleanly after step 3 finisher
  state.windowTimer = isFinal ? 0 : Math.max(0.68, spec.duration + 0.42);
  if (isFinal) {
    state.source = null;
  }
  return { spec, step: state.step, isFinal };
}

// ============================================================================
// COMBAT GODS AIRBORNE COMBAT & REAL-TIME METER SPECIALS
// Launchers, Mid-Air Juggle Chains, Air-Dashes, Ground-Slam Finishers,
// and Cutscene-Free Combat Meter Specials (Flurry, Shockwave, Dash-Through)
// ============================================================================

export const MAX_AIR_DASHES = 2;
export const LAUNCHER_PLAYER_VY = 10.8;
export const AIR_JUGGLE_HANG_VY = 2.8;
export const GROUND_SLAM_DIVE_VY = -24.5;

export interface AirborneCombatState {
  airDashesLeft: number;
  maxAirDashes: number;
  airComboHits: number;
  totalAirJuggles: number;
  groundSlamActive: boolean;
  groundSlamCount: number;
  followJumpWindowTimer: number;
  launchedTargetId: number | null;
}

export function createInitialAirborneState(): AirborneCombatState {
  return {
    airDashesLeft: MAX_AIR_DASHES,
    maxAirDashes: MAX_AIR_DASHES,
    airComboHits: 0,
    totalAirJuggles: 0,
    groundSlamActive: false,
    groundSlamCount: 0,
    followJumpWindowTimer: 0,
    launchedTargetId: null,
  };
}

export function resetAirborneStateOnLanding(state: AirborneCombatState): void {
  state.airDashesLeft = state.maxAirDashes;
  state.airComboHits = 0;
  state.groundSlamActive = false;
}

export function tryTriggerAirDash(state: AirborneCombatState): boolean {
  if (state.airDashesLeft <= 0) {
    return false;
  }
  state.airDashesLeft -= 1;
  state.groundSlamActive = false;
  return true;
}

/**
 * Synchronizes attacker and juggled target altitude & upward hang impulse during mid-air juggle hits
 * so bone-accurate hand/foot hitboxes physically connect across multi-hit aerial chains.
 */
export function computeAirJuggleSuspension(
  attackerY: number,
  attackerVy: number,
  targetY: number,
  targetVy: number,
  spec: AttackSpec,
): { attackerVy: number; targetVy: number; targetY: number } {
  if (spec.isGroundSlam || spec.id === 'air_combo_3') {
    return {
      attackerVy: spec.isGroundSlam ? GROUND_SLAM_DIVE_VY : Math.max(attackerVy, 1.4),
      targetVy: -18.5,
      targetY: Math.max(0.2, targetY),
    };
  }
  const hangVy = Math.max(AIR_JUGGLE_HANG_VY, spec.launchUp ?? AIR_JUGGLE_HANG_VY);
  // Gently pull juggled target toward attacker's vertical strike elevation so consecutive hits stay locked
  const syncedTargetY = targetY + (Math.max(0.8, attackerY) - targetY) * 0.48;
  return {
    attackerVy: Math.max(attackerVy, hangVy * 0.88),
    targetVy: Math.max(targetVy * 0.25 + hangVy, hangVy),
    targetY: Math.max(0.5, syncedTargetY),
  };
}

/**
 * Triggers one of the 3 cutscene-free Combat Meter Special Attacks in real time if meter >= SPECIAL_METER_COST.
 * Immediately cancels basic attack recovery so specials weave seamlessly into ground or air combos.
 */
export function tryTriggerMeterSpecial(
  comboState: ComboMachineState,
  kind: SpecialMoveKind,
  currentEnergy: number,
): {
  triggered: boolean;
  nextState: ComboMachineState;
  spec: AttackSpec | null;
  energyRemaining: number;
} {
  const spec = COMBAT_GODS_METER_SPECIALS[kind];
  const cost = spec.energyCost ?? SPECIAL_METER_COST;
  if (currentEnergy < cost) {
    return {
      triggered: false,
      nextState: comboState,
      spec: null,
      energyRemaining: currentEnergy,
    };
  }
  const nextState: ComboMachineState = {
    ...comboState,
    activeAttack: spec,
    attackTimer: 0,
    cooldownTimer: 0,
    bufferedKind: null,
    bufferedTimer: 0,
    hasHitCurrentSwing: false,
  };
  return {
    triggered: true,
    nextState,
    spec,
    energyRemaining: Math.max(0, currentEnergy - cost),
  };
}

/**
 * Computes the high-speed Dash-Through Strike endpoint (slicing cleanly through the target
 * to 1.45m behind their back) and snaps the fighter's yaw 180° around to face the target for immediate follow-up.
 */
export function computeDashThroughTrajectory(
  attackerPos: Vec2,
  attackerYaw: number,
  targetPos: Vec2 | null,
  arenaRadius: number,
): { endX: number; endZ: number; postYaw: number; dirX: number; dirZ: number } {
  let dirX = Math.sin(attackerYaw);
  let dirZ = Math.cos(attackerYaw);
  let travelDist = 3.6;

  if (targetPos) {
    const dx = targetPos.x - attackerPos.x;
    const dz = targetPos.z - attackerPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.05) {
      dirX = dx / dist;
      dirZ = dz / dist;
      travelDist = Math.min(4.8, dist + 1.45);
    }
  }

  let endX = attackerPos.x + dirX * travelDist;
  let endZ = attackerPos.z + dirZ * travelDist;
  const r = Math.hypot(endX, endZ);
  const maxR = Math.max(2, arenaRadius - 0.85);
  if (r > maxR) {
    endX = (endX / r) * maxR;
    endZ = (endZ / r) * maxR;
  }

  // Flip yaw 180° to face back toward the pierced opponent
  const postYaw = targetPos
    ? Math.atan2(targetPos.x - endX, targetPos.z - endZ)
    : normalizeAngle(attackerYaw + Math.PI);

  return { endX, endZ, postYaw, dirX, dirZ };
}

// ============================================================================
// COMBAT GODS BIOMECHANICS & ANATOMICAL KINETIC CHAIN ENGINE
// Ground-Up Force Transmission (Foot Pivot -> Hip Whip -> Torso -> Shoulder -> Fist/Foot),
// CoM Weight Transfer, Clear Anticipation Coil, Full-Body Follow-Through & Joint ROM Constraints
// ============================================================================

export type StrikeBiomechArchetype =
  | 'jab_cross'
  | 'hook_whip'
  | 'flurry_barrage'
  | 'palm_thrust'
  | 'rising_knee'
  | 'roundhouse_spin'
  | 'axe_slam'
  | 'ground_slam'
  | 'blade_slash';

export type KineticPhaseName = 'anticipation' | 'drive' | 'follow_through' | 'recovery';

export interface GroundUpKineticProfile {
  phase: KineticPhaseName;
  /** [0..1] coiled elastic loading during anticipation frames before strike release */
  anticipationCoil: number;
  /** [0..1] rear-foot ball-of-foot heel lift & internal pivot driving ground reaction force */
  footPivotDrive: number;
  /** [0..1] pelvic angular whip (leads thoracic torso by proximal-to-distal phase lag) */
  hipRotationDrive: number;
  /** [0..1] thoracic spine & shoulder girdle whip */
  torsoRotationDrive: number;
  /** [0..1] distal limb extension snap at peak strike frames */
  distalExtensionSnap: number;
  /** [0..1] full-body follow-through commitment after impact frames */
  followThroughMomentum: number;
  /** [-0.5..+1.0] Center of Mass (CoM) weight shift (- = loaded on rear leg, + = driven onto lead leg) */
  weightTransferCoM: number;
  /** Signed pelvis-ahead-of-torso angular lead (rad) creating authentic X-factor torque */
  pelvisWhipLeadRad: number;
  /** Rear heel lift pitch (rad) as ball of rear foot pushes and pivots against the ground */
  rearHeelLiftRad: number;
  /** Rear foot/hip internal pivot yaw (rad) transmitting ground reaction torque up the leg */
  rearFootPivotYawRad: number;
  /** Lead foot pivot yaw (rad) opening the front hip during hooks & roundhouse kicks */
  leadFootPivotYawRad: number;
  /** Physical root forward CoM shift (meters in local +Z) from weight transfer */
  comForwardShiftM: number;
  /** Physical root lateral CoM shift (meters in local +X) from hip load & pivot */
  comLateralShiftM: number;
  /** Physical root vertical drop (meters) from grounded knee compression */
  comVerticalDropM: number;
}

/**
 * Computes the 4-phase ground-up biomechanical kinetic chain for any strike at normalized progress `p` [0..1]:
 * 1. Anticipation (`0 -> activeStartFrac`): CoM loads onto rear leg, hips/torso counter-coil, limbs chamber tightly.
 * 2. Ground-Up Drive (`activeStartFrac -> activeEndFrac`): Proximal-to-distal sequential whip
 *    (Rear Foot Pivot -> Pelvis Whip -> Thoracic Spine -> Scapula Protraction -> Fist/Foot Snap).
 * 3. Full-Body Follow-Through (`activeEndFrac -> activeEndFrac + 0.22`): Angular momentum carries shoulder & CoM
 *    through the target plane onto a braced lead leg while the off-hand chambers in tight hikite counterbalance.
 * 4. Recovery (`> activeEndFrac + 0.22`): Smooth deceleration and return to balanced combat stance.
 */
export function computeGroundUpKineticChain(
  progress: number,
  activeStartFrac = 0.2,
  activeEndFrac = 0.58,
  archetype: StrikeBiomechArchetype = 'jab_cross',
): GroundUpKineticProfile {
  const p = Math.max(0, Math.min(1, progress));
  const aStart = Math.max(0.08, Math.min(0.45, activeStartFrac));
  const aEnd = Math.max(aStart + 0.14, Math.min(0.86, activeEndFrac));
  const ftEnd = Math.min(0.95, aEnd + 0.22);

  let phase: KineticPhaseName = 'anticipation';
  let anticipationCoil = 0;
  let footPivotDrive = 0;
  let hipRotationDrive = 0;
  let torsoRotationDrive = 0;
  let distalExtensionSnap = 0;
  let followThroughMomentum = 0;

  if (p < aStart) {
    // PHASE 1: Clear Anticipation Frames — spring-loaded counter-rotation & rear-leg weight loading
    phase = 'anticipation';
    const t = p / aStart;
    // Smooth ease-in coil peaking right before strike initiation
    anticipationCoil = Math.sin(t * Math.PI * 0.5);
    // Foot begins gripping & pre-loading the floor in the final 25% of anticipation
    footPivotDrive = t > 0.72 ? Math.pow((t - 0.72) / 0.28, 2) * 0.22 : 0;
    hipRotationDrive = t > 0.82 ? Math.pow((t - 0.82) / 0.18, 2) * 0.14 : 0;
    torsoRotationDrive = 0;
    distalExtensionSnap = 0;
  } else if (p <= aEnd) {
    // PHASE 2: Ground-Up Kinetic Whip — proximal-to-distal sequential firing!
    phase = 'drive';
    const rawT = (p - aStart) / Math.max(0.05, aEnd - aStart);
    anticipationCoil = Math.max(0, 1 - rawT * 3.2);

    // 1. Footwork & rear heel pivot fire FIRST (steepest exponent)
    footPivotDrive = Math.min(1, 0.22 + 0.78 * (1 - Math.pow(1 - Math.min(1, rawT * 1.35), 3.4)));
    // 2. Hips whip SECOND (leading torso by ~18% of drive window)
    hipRotationDrive = Math.min(1, 0.14 + 0.86 * (1 - Math.pow(1 - Math.min(1, rawT * 1.22), 3.1)));
    // 3. Thoracic torso & shoulders whip THIRD
    const torsoDelayedT = Math.max(0, Math.min(1, (rawT - 0.08) / 0.92));
    torsoRotationDrive = 1 - Math.pow(1 - torsoDelayedT, 2.8);
    // 4. Distal arm/leg snaps LAST at peak kinetic velocity
    const distalDelayedT = Math.max(0, Math.min(1, (rawT - 0.14) / 0.86));
    distalExtensionSnap = 1 - Math.pow(1 - distalDelayedT, 3.6);
    followThroughMomentum = rawT > 0.75 ? ((rawT - 0.75) / 0.25) * 0.45 : 0;
  } else if (p <= ftEnd) {
    // PHASE 3: Full-Body Follow-Through — structural commitment & over-rotation settling into braced lead leg
    phase = 'follow_through';
    const ftT = (p - aEnd) / Math.max(0.05, ftEnd - aEnd);
    const settleArc = Math.sin(ftT * Math.PI);
    anticipationCoil = 0;
    footPivotDrive = 1 - ftT * 0.15;
    hipRotationDrive = 1 + settleArc * 0.08 - ftT * 0.12;
    torsoRotationDrive = 1 + settleArc * 0.12 - ftT * 0.1;
    distalExtensionSnap = 1 - ftT * 0.22;
    followThroughMomentum = 0.45 + 0.55 * Math.sin(Math.min(1, ftT * 1.3) * Math.PI * 0.5);
  } else {
    // PHASE 4: Balanced Recovery — smooth recoil back to grounded fighting guard
    phase = 'recovery';
    const recT = (p - ftEnd) / Math.max(0.04, 1 - ftEnd);
    const easeBack = 1 - recT * recT * (3 - 2 * recT);
    anticipationCoil = 0;
    footPivotDrive = 0.85 * easeBack;
    hipRotationDrive = 0.88 * easeBack;
    torsoRotationDrive = 0.9 * easeBack;
    distalExtensionSnap = 0.78 * easeBack;
    followThroughMomentum = easeBack * 0.65;
  }

  // Archetype biomechanical multipliers
  const isHeavyTorque =
    archetype === 'hook_whip' ||
    archetype === 'palm_thrust' ||
    archetype === 'roundhouse_spin' ||
    archetype === 'blade_slash';
  const isAerialOrVertical =
    archetype === 'rising_knee' || archetype === 'axe_slam' || archetype === 'ground_slam';

  const torqueScale = isHeavyTorque ? 1.24 : archetype === 'flurry_barrage' ? 0.88 : 1.0;

  // Weight transfer Center-of-Mass (CoM): negative = loaded on rear foot during anticipation,
  // positive = driven forward over lead knee during drive & follow-through
  const weightTransferCoM = Math.max(
    -0.55,
    Math.min(
      1.0,
      -0.44 * anticipationCoil +
        0.72 * hipRotationDrive +
        0.24 * followThroughMomentum,
    ),
  );

  // X-Factor pelvis-ahead-of-chest angular lead (peaks during early drive when hips fire before chest;
  // reverses slightly into negative during anticipation coil)
  const pelvisWhipLeadRad =
    ((hipRotationDrive - torsoRotationDrive) * 0.54 - anticipationCoil * 0.18) * torqueScale;

  // Grounded footwork & pivoting mechanics:
  // Rear heel lifts onto ball of foot and pivots internally as rear hip drives through
  const rearHeelLiftRad = isAerialOrVertical
    ? 0.18 * footPivotDrive
    : Math.min(0.62, (0.46 * footPivotDrive + 0.12 * followThroughMomentum) * torqueScale);
  const rearFootPivotYawRad = isAerialOrVertical
    ? 0.12 * footPivotDrive
    : Math.min(0.68, (0.52 * footPivotDrive - 0.22 * anticipationCoil) * torqueScale);
  const leadFootPivotYawRad =
    archetype === 'hook_whip' || archetype === 'roundhouse_spin'
      ? Math.min(0.58, 0.44 * hipRotationDrive)
      : Math.min(0.28, 0.18 * hipRotationDrive);

  // Physical CoM displacement in meters (applied to visual root so weight shift is unmistakably visible)
  const comForwardShiftM = isAerialOrVertical
    ? 0.04 * weightTransferCoM
    : (0.145 * weightTransferCoM) * torqueScale;
  const comLateralShiftM =
    archetype === 'hook_whip'
      ? (-0.055 * anticipationCoil + 0.065 * torsoRotationDrive)
      : (-0.032 * anticipationCoil + 0.038 * hipRotationDrive);
  const comVerticalDropM =
    0.046 * anticipationCoil +
    0.054 * Math.max(0, hipRotationDrive) +
    0.028 * followThroughMomentum;

  return {
    phase,
    anticipationCoil,
    footPivotDrive,
    hipRotationDrive,
    torsoRotationDrive,
    distalExtensionSnap,
    followThroughMomentum,
    weightTransferCoM,
    pelvisWhipLeadRad,
    rearHeelLiftRad,
    rearFootPivotYawRad,
    leadFootPivotYawRad,
    comForwardShiftM,
    comLateralShiftM,
    comVerticalDropM,
  };
}

export interface RawAnatomicalJointInput {
  /** Upper-arm to forearm bend angle or knee flexion (rad) */
  rightElbowFlexionRad: number;
  leftElbowFlexionRad: number;
  rightKneeFlexionRad: number;
  leftKneeFlexionRad: number;
  rightAnklePitchRad: number;
  leftAnklePitchRad: number;
  /** Pelvis yaw and thoracic spine twist (rad) */
  pelvisYawRad: number;
  thoraxTwistRad: number;
  spineForwardLeanRad: number;
  spineLateralRollRad: number;
  /** Neck & head counter-rotation (rad) */
  neckYawRad: number;
  neckPitchRad: number;
  /** Clavicle protraction & elevation (rad) */
  rightClavicleProtractionRad: number;
  rightClavicleLiftRad: number;
  leftClavicleProtractionRad: number;
  leftClavicleLiftRad: number;
}

export interface ConstrainedAnatomicalJoints extends RawAnatomicalJointInput {
  /** Count of joints that were clamped to prevent hyperextension or unnatural twist */
  clampedJointCount: number;
  /** True if all joints satisfy physiological human ROM limits */
  isAnatomicallyValid: boolean;
}

export const ANATOMICAL_ROM_LIMITS = {
  // Elbows & knees are uniaxial hinges: never allow < 0.06 rad (~3.4°) so limbs never lock/hyperextend backwards
  ELBOW_MIN_FLEX_RAD: 0.06,
  ELBOW_MAX_FLEX_RAD: 2.48,
  KNEE_MIN_FLEX_RAD: 0.05,
  KNEE_MAX_FLEX_RAD: 2.45,
  ANKLE_MIN_PITCH_RAD: -0.78, // Dorsiflexion limit
  ANKLE_MAX_PITCH_RAD: 0.68,  // Plantarflexion limit
  MAX_PELVIS_THORAX_SEP_RAD: 0.65, // Max X-factor separation (~37°) before lumbar shear
  SPINE_MIN_LEAN_RAD: -0.44,  // Max thoracic extension (arch back)
  SPINE_MAX_LEAN_RAD: 0.76,   // Max forward combat lean
  SPINE_MAX_ROLL_RAD: 0.48,   // Max lateral ribcage tilt
  NECK_MAX_YAW_RAD: 0.82,     // Max cervical rotation (~47°)
  NECK_MIN_PITCH_RAD: -0.62,
  NECK_MAX_PITCH_RAD: 0.48,
  CLAVICLE_MIN_PROTRACT_RAD: -0.28,
  CLAVICLE_MAX_PROTRACT_RAD: 0.42,
  CLAVICLE_MIN_LIFT_RAD: -0.14,
  CLAVICLE_MAX_LIFT_RAD: 0.36,
} as const;

/**
 * Enforces physiological human Range-of-Motion (ROM) and hinge constraints across elbows, knees,
 * ankles, pelvis-thorax X-factor separation, clavicles, and cervical spine so characters never
 * hyperextend limbs or shear their torso during high-speed Combat Gods choreography.
 */
export function enforceAnatomicalJointConstraints(
  raw: RawAnatomicalJointInput,
): ConstrainedAnatomicalJoints {
  let clampedJointCount = 0;
  const clampTrack = (val: number, min: number, max: number): number => {
    if (val < min) {
      clampedJointCount += 1;
      return min;
    }
    if (val > max) {
      clampedJointCount += 1;
      return max;
    }
    return val;
  };

  const rightElbowFlexionRad = clampTrack(
    raw.rightElbowFlexionRad,
    ANATOMICAL_ROM_LIMITS.ELBOW_MIN_FLEX_RAD,
    ANATOMICAL_ROM_LIMITS.ELBOW_MAX_FLEX_RAD,
  );
  const leftElbowFlexionRad = clampTrack(
    raw.leftElbowFlexionRad,
    ANATOMICAL_ROM_LIMITS.ELBOW_MIN_FLEX_RAD,
    ANATOMICAL_ROM_LIMITS.ELBOW_MAX_FLEX_RAD,
  );
  const rightKneeFlexionRad = clampTrack(
    raw.rightKneeFlexionRad,
    ANATOMICAL_ROM_LIMITS.KNEE_MIN_FLEX_RAD,
    ANATOMICAL_ROM_LIMITS.KNEE_MAX_FLEX_RAD,
  );
  const leftKneeFlexionRad = clampTrack(
    raw.leftKneeFlexionRad,
    ANATOMICAL_ROM_LIMITS.KNEE_MIN_FLEX_RAD,
    ANATOMICAL_ROM_LIMITS.KNEE_MAX_FLEX_RAD,
  );
  const rightAnklePitchRad = clampTrack(
    raw.rightAnklePitchRad,
    ANATOMICAL_ROM_LIMITS.ANKLE_MIN_PITCH_RAD,
    ANATOMICAL_ROM_LIMITS.ANKLE_MAX_PITCH_RAD,
  );
  const leftAnklePitchRad = clampTrack(
    raw.leftAnklePitchRad,
    ANATOMICAL_ROM_LIMITS.ANKLE_MIN_PITCH_RAD,
    ANATOMICAL_ROM_LIMITS.ANKLE_MAX_PITCH_RAD,
  );

  // Enforce pelvis-to-thorax X-factor separation ceiling so lumbar spine never shears
  const pelvisYawRad = raw.pelvisYawRad;
  const sep = raw.thoraxTwistRad - pelvisYawRad;
  let thoraxTwistRad = raw.thoraxTwistRad;
  if (Math.abs(sep) > ANATOMICAL_ROM_LIMITS.MAX_PELVIS_THORAX_SEP_RAD) {
    clampedJointCount += 1;
    thoraxTwistRad =
      pelvisYawRad +
      Math.sign(sep) * ANATOMICAL_ROM_LIMITS.MAX_PELVIS_THORAX_SEP_RAD;
  }

  const spineForwardLeanRad = clampTrack(
    raw.spineForwardLeanRad,
    ANATOMICAL_ROM_LIMITS.SPINE_MIN_LEAN_RAD,
    ANATOMICAL_ROM_LIMITS.SPINE_MAX_LEAN_RAD,
  );
  const spineLateralRollRad = clampTrack(
    raw.spineLateralRollRad,
    -ANATOMICAL_ROM_LIMITS.SPINE_MAX_ROLL_RAD,
    ANATOMICAL_ROM_LIMITS.SPINE_MAX_ROLL_RAD,
  );
  const neckYawRad = clampTrack(
    raw.neckYawRad,
    -ANATOMICAL_ROM_LIMITS.NECK_MAX_YAW_RAD,
    ANATOMICAL_ROM_LIMITS.NECK_MAX_YAW_RAD,
  );
  const neckPitchRad = clampTrack(
    raw.neckPitchRad,
    ANATOMICAL_ROM_LIMITS.NECK_MIN_PITCH_RAD,
    ANATOMICAL_ROM_LIMITS.NECK_MAX_PITCH_RAD,
  );
  const rightClavicleProtractionRad = clampTrack(
    raw.rightClavicleProtractionRad,
    ANATOMICAL_ROM_LIMITS.CLAVICLE_MIN_PROTRACT_RAD,
    ANATOMICAL_ROM_LIMITS.CLAVICLE_MAX_PROTRACT_RAD,
  );
  const rightClavicleLiftRad = clampTrack(
    raw.rightClavicleLiftRad,
    ANATOMICAL_ROM_LIMITS.CLAVICLE_MIN_LIFT_RAD,
    ANATOMICAL_ROM_LIMITS.CLAVICLE_MAX_LIFT_RAD,
  );
  const leftClavicleProtractionRad = clampTrack(
    raw.leftClavicleProtractionRad,
    ANATOMICAL_ROM_LIMITS.CLAVICLE_MIN_PROTRACT_RAD,
    ANATOMICAL_ROM_LIMITS.CLAVICLE_MAX_PROTRACT_RAD,
  );
  const leftClavicleLiftRad = clampTrack(
    raw.leftClavicleLiftRad,
    ANATOMICAL_ROM_LIMITS.CLAVICLE_MIN_LIFT_RAD,
    ANATOMICAL_ROM_LIMITS.CLAVICLE_MAX_LIFT_RAD,
  );

  return {
    rightElbowFlexionRad,
    leftElbowFlexionRad,
    rightKneeFlexionRad,
    leftKneeFlexionRad,
    rightAnklePitchRad,
    leftAnklePitchRad,
    pelvisYawRad,
    thoraxTwistRad,
    spineForwardLeanRad,
    spineLateralRollRad,
    neckYawRad,
    neckPitchRad,
    rightClavicleProtractionRad,
    rightClavicleLiftRad,
    leftClavicleProtractionRad,
    leftClavicleLiftRad,
    clampedJointCount,
    isAnatomicallyValid: true,
  };
}

// ============================================================================
// COMBAT GODS SWORDPLAY BIOMECHANICS, SPARKING BLADE CLASHES &
// TIMING-BASED DYNAMIC PHYSICS DISARMAMENT
// ============================================================================

export type SwordSlashDirection =
  | 'diagonal_kesa_down_left'
  | 'rising_gyaku_up_right'
  | 'horizontal_suihei_whip'
  | 'cross_scissoring_cleave'
  | 'iaido_draw_thrust'
  | 'vertical_shomen_split'
  | 'spinning_vortex_cleave';

export interface SwordBiomechProfile {
  slashDirection: SwordSlashDirection;
  phase: KineticPhaseName;
  /** Cutting-edge alignment angle along the slash velocity plane (rad; < 0.08 rad during active cutting frames = razor-true tachikaze alignment) */
  edgeAlignmentDeviationRad: number;
  /** True when blade bevel (`ha`) is locked within razor cutting alignment tolerance */
  isEdgeAligned: boolean;
  /** Ulnar-to-radial wrist & forearm snap angle (rad): cocks back negative in anticipation, snaps positive across active frames */
  wristSnapAngleRad: number;
  /** Forearm pronation/supination roll (rad) locking the blade bevel into the cut vector */
  forearmPronationRad: number;
  /** Hip-to-shoulder thoracic torque (rad) driving the sword swing from the ground up */
  hipToShoulderTorqueRad: number;
  /** Grounded front-knee lunge drop & rear-foot ball push stride depth (meters) */
  lungeStrideDepthM: number;
  /** Snappy rear-foot internal pivot yaw driving rotational hip power (rad) */
  pivotTorqueYawRad: number;
  /** Grip mode & transition blend: 0 = one-handed agile/iaido, 1 = full two-handed lower-tsuka clasp */
  twoHandedGripBlend: number;
  /** True during sakate reverse-grip spin cuts */
  isReverseGrip: boolean;
  /** Lateral torso roll & off-arm counterbalance spread during high-speed spinning slashes */
  spinCounterBalanceRollRad: number;
  /** Natural forward recoil & Zanshin compression settle after heavy cleaves [0..1] */
  heavyRecoveryRecoil: number;
  /** Two-handed tenouchi grip leverage: lead hand fulcrum push [0..1] vs rear hand pommel pull [0..1] */
  tenouchiPushPullLeverage: number;
  /** Tip-to-hilt angular velocity amplification factor (peaks > 2.1x during wrist snap) */
  tipVelocityMultiplier: number;
}

/**
 * Maps an attack ID or combo step to its directional Combat Gods sword slash plane.
 */
export function resolveSwordSlashDirection(attackId?: string, step = 1): SwordSlashDirection {
  switch (attackId) {
    case 'combo_1':
    case 'dash_strike':
    case 'cg_sword_draw_cut':
      return 'horizontal_suihei_whip';
    case 'combo_2':
    case 'rising_slash':
    case 'cg_sword_horiz_diag':
      return 'rising_gyaku_up_right';
    case 'combo_3':
    case 'spin_slash':
    case 'cg_sword_sakate_spin':
      return 'spinning_vortex_cleave';
    case 'combo_4':
    case 'counter_strike':
    case 'cg_sword_lunge_thrust':
    case 'special_dash_through':
      return 'iaido_draw_thrust';
    case 'combo_5':
    case 'overdrive':
    case 'cg_sword_iaido_flurry':
      return 'cross_scissoring_cleave';
    case 'combo_6':
    case 'helm_breaker':
    case 'ground_slam':
    case 'cg_sword_guard_breaker':
      return 'vertical_shomen_split';
    default: {
      const dirs: SwordSlashDirection[] = [
        'horizontal_suihei_whip',
        'rising_gyaku_up_right',
        'spinning_vortex_cleave',
        'iaido_draw_thrust',
        'cross_scissoring_cleave',
        'vertical_shomen_split',
      ];
      return dirs[Math.abs(step - 1) % dirs.length];
    }
  }
}

/**
 * Computes realistic Combat Gods sword biomechanics at normalized swing progress `p` [0..1]:
 * - **Edge Alignment (`ha-suji`)**: Locks the blade cutting edge strictly along the directional cut vector
 *   during active strike frames (`edgeAlignmentDeviationRad < 0.06 rad`), eliminating flat-blade slaps.
 * - **Wrist/Forearm Snapping (*Tenouchi*)**: Cocks the wrist into radial/dorsal flexion during anticipation
 *   (`-0.38 rad`), then violently snaps ulnarly (`+0.54 rad`) across `[activeStartFrac, activeEndFrac]`
 *   while the lead hand pushes the tsuba guard and the rear hand squeezes/pulls the kashira pommel.
 * - **Two-Handed / One-Handed Grip Transitions**: Smoothly bridges one-handed draw/reverse-grip cuts
 *   into two-handed lower-tsuka overhead guard-breakers.
 * - **Grounded Footwork, Spin Counterbalance & Heavy Recovery Recoil**: Drives rear-foot ball pivots,
 *   spin lean counterbalance, and grounded Zanshin recoil settling after heavy finishers.
 */
export function computeSwordSlashBiomechanics(
  progress: number,
  activeStartFrac = 0.16,
  activeEndFrac = 0.56,
  slashDirection: SwordSlashDirection = 'horizontal_suihei_whip',
): SwordBiomechProfile {
  const kinetic = computeGroundUpKineticChain(
    progress,
    activeStartFrac,
    activeEndFrac,
    'blade_slash',
  );
  const p = Math.max(0, Math.min(1, progress));
  const aStart = Math.max(0.08, Math.min(0.45, activeStartFrac));
  const aEnd = Math.max(aStart + 0.14, Math.min(0.86, activeEndFrac));

  const planeTargetPronation: Record<SwordSlashDirection, number> = {
    diagonal_kesa_down_left: 0.42,
    rising_gyaku_up_right: -0.58,
    horizontal_suihei_whip: 0.78,
    cross_scissoring_cleave: -0.46,
    iaido_draw_thrust: 0.24,
    vertical_shomen_split: 0.08,
    spinning_vortex_cleave: 0.84,
  };
  const targetPronation = planeTargetPronation[slashDirection];

  let wristSnapAngleRad = 0;
  let edgeAlignmentDeviationRad = 0.28;
  let tenouchiPushPullLeverage = 0;

  if (p < aStart) {
    const t = p / aStart;
    wristSnapAngleRad = -0.38 * Math.sin(t * Math.PI * 0.5);
    edgeAlignmentDeviationRad = 0.34 * (1 - t * 0.75);
    tenouchiPushPullLeverage = 0.25 * t;
  } else if (p <= aEnd) {
    const rawT = (p - aStart) / Math.max(0.05, aEnd - aStart);
    const snapCurve = 1 - Math.pow(1 - rawT, 3.8);
    wristSnapAngleRad = -0.38 + 0.92 * snapCurve;
    edgeAlignmentDeviationRad = 0.015 + 0.028 * Math.abs(0.5 - rawT);
    tenouchiPushPullLeverage = Math.min(1, 0.35 + 0.65 * snapCurve);
  } else {
    const ftT = (p - aEnd) / Math.max(0.05, 1 - aEnd);
    wristSnapAngleRad = 0.54 * (1 - ftT * 0.65);
    edgeAlignmentDeviationRad = 0.04 + 0.18 * ftT;
    tenouchiPushPullLeverage = Math.max(0.15, 1 - ftT * 0.85);
  }

  const forearmPronationRad =
    targetPronation * (0.35 * kinetic.anticipationCoil + 0.65 * kinetic.distalExtensionSnap);

  const isHeavyCut =
    slashDirection === 'vertical_shomen_split' || slashDirection === 'spinning_vortex_cleave';
  const hipToShoulderTorqueRad =
    (kinetic.hipRotationDrive * 0.64 +
      kinetic.torsoRotationDrive * 0.52 +
      Math.abs(kinetic.pelvisWhipLeadRad) * 0.45) *
    (isHeavyCut ? 1.25 : 1.0);

  const lungeStrideDepthM =
    Math.max(0, kinetic.comForwardShiftM) +
    kinetic.footPivotDrive * 0.11 +
    (slashDirection === 'iaido_draw_thrust' ? 0.09 * kinetic.distalExtensionSnap : 0);

  const pivotTorqueYawRad =
    Math.max(Math.abs(kinetic.rearFootPivotYawRad), Math.abs(kinetic.leadFootPivotYawRad));

  const twoHandedGripBlend =
    slashDirection === 'vertical_shomen_split'
      ? 0.96
      : slashDirection === 'spinning_vortex_cleave'
        ? 0.88
        : slashDirection === 'cross_scissoring_cleave' && p > 0.72
          ? (p - 0.72) / 0.28 * 0.65
          : 0;

  const isReverseGrip = false;
  const spinCounterBalanceRollRad = 0;

  const heavyRecoveryRecoil =
    p > aEnd
      ? (isHeavyCut ? 1.0 : 0.45) *
        Math.sin(Math.min(1, (p - aEnd) / Math.max(0.05, 1 - aEnd)) * Math.PI)
      : 0;

  const tipVelocityMultiplier =
    1.0 + 1.45 * Math.max(0, tenouchiPushPullLeverage) * kinetic.distalExtensionSnap;

  return {
    slashDirection,
    phase: kinetic.phase,
    edgeAlignmentDeviationRad,
    isEdgeAligned: edgeAlignmentDeviationRad <= 0.08,
    wristSnapAngleRad,
    forearmPronationRad,
    hipToShoulderTorqueRad,
    lungeStrideDepthM,
    pivotTorqueYawRad,
    twoHandedGripBlend,
    isReverseGrip,
    spinCounterBalanceRollRad,
    heavyRecoveryRecoil,
    tenouchiPushPullLeverage,
    tipVelocityMultiplier,
  };
}

export interface BladeClashInput {
  playerArmed: boolean;
  playerAttacking: boolean;
  playerAttackProgress: number;
  playerSpec: AttackSpec | null;
  playerGuardElapsed: number;
  playerGuarding: boolean;
  rivalArmed: boolean;
  rivalAttacking: boolean;
  rivalAttackProgress: number;
  rivalSpec: AttackSpec | null;
  rivalGuardElapsed: number;
  rivalGuarding: boolean;
  /** 3D distance between fighter centers or closest point between blade segments (meters) */
  distance: number;
  /** Optional closest 3D distance between the two live blade segments (meters) */
  bladeSegmentDist?: number;
}

export interface BladeClashResult {
  clashed: boolean;
  outcome: 'mutual_blade_clash' | 'tight_blade_deflection' | 'overpower_clash_disarm' | 'none';
  winner: 'player' | 'rival' | 'neutral';
  recoilSpeedPlayer: number;
  recoilSpeedRival: number;
  hitstopSec: number;
  sparkCount: number;
  disarmPlayer: boolean;
  disarmRival: boolean;
}

/**
 * Resolves high-speed Combat Gods Sparking Blade Clashes & Tight Deflections between two armed fighters:
 * - **Mutual Blade Clash**: When both armed fighters swing within blade intersection reach (`distance <= 2.95m`
 *   or `bladeSegmentDist <= 1.25m`) and both are in their active/late-startup slash arc (`progress in [0.08..0.78]`),
 *   their blades collide in a shower of white-hot sparks (`sparkCount: 34`), mutual physical recoil, and crisp hitstop!
 * - **Overpower Clash Disarm**: If one fighter swings a high-torque heavy/special slash (`damage >= 34` or `spin_slash`/`helm_breaker`)
 *   against a light slash during the final third of its swing, the heavier blade overpowers the clash and can disarm the opponent!
 * - **Tight Blade Deflection**: When an armed defender raises their blade within the tight `0.18s` deflection window against
 *   an incoming armed slash, the blade deflects the strike cleanly with directional sparks and opens a disarmament window.
 */
export function resolveSwordBladeClash(input: BladeClashInput): BladeClashResult {
  const noClash: BladeClashResult = {
    clashed: false,
    outcome: 'none',
    winner: 'neutral',
    recoilSpeedPlayer: 0,
    recoilSpeedRival: 0,
    hitstopSec: 0,
    sparkCount: 0,
    disarmPlayer: false,
    disarmRival: false,
  };

  if (!input.playerArmed || !input.rivalArmed) {
    return noClash;
  }

  const inBladeRange =
    (input.bladeSegmentDist !== undefined && input.bladeSegmentDist <= 1.35) ||
    input.distance <= 2.95;
  if (!inBladeRange) {
    return noClash;
  }

  const pActive =
    input.playerAttacking &&
    Boolean(input.playerSpec) &&
    input.playerAttackProgress >= 0.08 &&
    input.playerAttackProgress <= 0.82;
  const rActive =
    input.rivalAttacking &&
    Boolean(input.rivalSpec) &&
    input.rivalAttackProgress >= 0.08 &&
    input.rivalAttackProgress <= 0.82;

  // Case 1: Both blades are swinging through overlapping active arcs -> SPARKING BLADE CLASH!
  if (pActive && rActive && input.playerSpec && input.rivalSpec) {
    const isHeavyBladeMove = (spec: AttackSpec) =>
      Boolean(
        spec.wallSend ||
          spec.id === 'spin_slash' ||
          spec.id === 'helm_breaker' ||
          spec.id === 'combo_5' ||
          spec.id === 'combo_6' ||
          spec.id === 'overdrive',
      );
    const pIsHeavy = isHeavyBladeMove(input.playerSpec);
    const rIsHeavy = isHeavyBladeMove(input.rivalSpec);

    const pPower = input.playerSpec.damage * (pIsHeavy ? 1.45 : 1.0);
    const rPower = input.rivalSpec.damage * (rIsHeavy ? 1.45 : 1.0);

    const powerRatio = pPower / Math.max(1, rPower);
    if (pIsHeavy && powerRatio >= 1.55) {
      return {
        clashed: true,
        outcome: 'overpower_clash_disarm',
        winner: 'player',
        recoilSpeedPlayer: 4.2,
        recoilSpeedRival: 11.8,
        hitstopSec: 0.11,
        sparkCount: 38,
        disarmPlayer: false,
        disarmRival: true,
      };
    }
    if (rIsHeavy && input.playerSpec.id !== 'combo_1' && powerRatio <= 1 / 1.55) {
      return {
        clashed: true,
        outcome: 'overpower_clash_disarm',
        winner: 'rival',
        recoilSpeedPlayer: 11.8,
        recoilSpeedRival: 4.2,
        hitstopSec: 0.11,
        sparkCount: 38,
        disarmPlayer: true,
        disarmRival: false,
      };
    }

    return {
      clashed: true,
      outcome: 'mutual_blade_clash',
      winner: 'neutral',
      recoilSpeedPlayer: 8.4,
      recoilSpeedRival: 8.4,
      hitstopSec: 0.095,
      sparkCount: 32,
      disarmPlayer: false,
      disarmRival: false,
    };
  }

  // Case 2: Tight Blade Deflection (Player deflects Rival's slash within 0.18s window)
  if (
    rActive &&
    input.playerGuarding &&
    input.playerGuardElapsed <= 0.18
  ) {
    return {
      clashed: true,
      outcome: 'tight_blade_deflection',
      winner: 'player',
      recoilSpeedPlayer: 2.4,
      recoilSpeedRival: 9.6,
      hitstopSec: 0.095,
      sparkCount: 30,
      disarmPlayer: false,
      disarmRival: false,
    };
  }

  // Case 3: Tight Blade Deflection (Rival deflects Player's slash within 0.18s window)
  if (
    pActive &&
    input.rivalGuarding &&
    input.rivalGuardElapsed <= 0.18
  ) {
    return {
      clashed: true,
      outcome: 'tight_blade_deflection',
      winner: 'rival',
      recoilSpeedPlayer: 9.6,
      recoilSpeedRival: 2.4,
      hitstopSec: 0.095,
      sparkCount: 30,
      disarmPlayer: false,
      disarmRival: false,
    };
  }

  return noClash;
}

export interface CounterParryCheckInput {
  state: string;
  stateTimer: number;
  telegraphFlash: 'gold' | 'red' | null;
  rivalSpec?: AttackSpec | null;
  rivalAttackTimer?: number;
  isStaggeredOrStunned?: boolean;
}

/**
 * Determines whether an enemy is inside a Wuthering Waves active-attack Counter-Parry window
 * (converging golden halo flash / late parryable windup or active melee lunge).
 */
export function isEnemyInCounterParryWindow(input: CounterParryCheckInput): boolean {
  if (input.isStaggeredOrStunned || input.state === 'ko' || input.state === 'stunned') {
    return false;
  }
  if (input.telegraphFlash === 'red') {
    return false;
  }

  if (input.rivalSpec) {
    const t = input.rivalAttackTimer ?? 0;
    const winStart = Math.max(0.025, input.rivalSpec.activeStart * 0.5);
    const winEnd = input.rivalSpec.activeEnd * 1.05;
    return t >= winStart && t <= winEnd;
  }

  if (input.state === 'windup' && input.telegraphFlash === 'gold') {
    return input.stateTimer <= 0.18;
  }
  if (input.state === 'attack') {
    return true;
  }
  return false;
}

/**
 * Computes Vibration/Daze shredded when landing an active-attack Counter-Parry.
 */
export function computeCounterParryDazeShred(opts: {
  isBoss: boolean;
  isRival: boolean;
  playerDamage: number;
}): number {
  const heavyBonus = opts.playerDamage >= 34 ? 8 : 0;
  if (opts.isRival) return 34 + heavyBonus;
  if (opts.isBoss) return 36 + heavyBonus;
  return 46 + heavyBonus;
}

export type DisarmTriggerReason =
  | 'parry_counter_disarm'
  | 'blade_clash_overpower'
  | 'guard_break_disarm'
  | 'recovery_punish_disarm';

export interface TimingDisarmCheckInput {
  defenderArmed: boolean;
  /** True if attacker is striking immediately out of a Perfect Parry / Tight Deflection counter window */
  isParryCounter: boolean;
  /** True if this hit shattered the defender's guard meter (Guard-Break) */
  isGuardBreak: boolean;
  /** True if a blade clash overpowered the defender's grip */
  isBladeClashOverpower: boolean;
  /** True if defender was caught during the vulnerable late-recovery/whiff window of a heavy weapon swing */
  isRecoveryPunish: boolean;
  /** True if the incoming strike is a heavy/special/counter blow capable of jarring the hilt loose */
  isHeavyOrCounterStrike: boolean;
}

export interface TimingDisarmResult {
  disarmed: boolean;
  reason: DisarmTriggerReason | null;
  launchHorizontalSpeed: number;
  launchVerticalSpeed: number;
  spinSpeedRadPerSec: number;
}

/**
 * Evaluates timing-based Combat Gods disarmament mechanics:
 * Knocks an armed fighter's weapon physically loose when:
 * 1. Hit by a **Parry/Deflection Counter** right after their blade was deflected (`parry_counter_disarm`).
 * 2. Overpowered in a **High-Torque Blade Clash** (`blade_clash_overpower`).
 * 3. Their guard is shattered by a **Guard-Break** (`guard_break_disarm`).
 * 4. Punished by a heavy/counter strike during the exposed recovery frames of a whiffed heavy swing (`recovery_punish_disarm`).
 */
export function checkTimingBasedDisarm(input: TimingDisarmCheckInput): TimingDisarmResult {
  if (!input.defenderArmed) {
    return {
      disarmed: false,
      reason: null,
      launchHorizontalSpeed: 0,
      launchVerticalSpeed: 0,
      spinSpeedRadPerSec: 0,
    };
  }

  let reason: DisarmTriggerReason | null = null;
  if (input.isBladeClashOverpower) {
    reason = 'blade_clash_overpower';
  } else if (input.isParryCounter) {
    reason = 'parry_counter_disarm';
  } else if (input.isGuardBreak) {
    reason = 'guard_break_disarm';
  } else if (input.isRecoveryPunish && input.isHeavyOrCounterStrike) {
    reason = 'recovery_punish_disarm';
  }

  if (!reason) {
    return {
      disarmed: false,
      reason: null,
      launchHorizontalSpeed: 0,
      launchVerticalSpeed: 0,
      spinSpeedRadPerSec: 0,
    };
  }

  return {
    disarmed: true,
    reason,
    launchHorizontalSpeed: reason === 'blade_clash_overpower' ? 6.8 : 5.6,
    launchVerticalSpeed: reason === 'parry_counter_disarm' ? 8.8 : 7.6,
    spinSpeedRadPerSec: 17.5,
  };
}

export interface DisarmedWeaponBody {
  id: number;
  owner: 'player' | 'rival';
  bladeColorHex: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  wx: number;
  wy: number;
  wz: number;
  bounceCount: number;
  bouncedThisStep: boolean;
  grounded: boolean;
  ageSec: number;
  canPickup: boolean;
}

/**
 * Spawns a dynamic 3D rigid-body physics state for a disarmed weapon knocked loose from a fighter's hand.
 */
export function createDisarmedWeaponBody(
  id: number,
  origin: Vec3,
  knockDirX: number,
  knockDirZ: number,
  owner: 'player' | 'rival',
  bladeColorHex: number,
  opts?: { horizontalSpeed?: number; verticalSpeed?: number; spinSpeed?: number },
): DisarmedWeaponBody {
  const len = Math.max(0.001, Math.hypot(knockDirX, knockDirZ));
  const nx = knockDirX / len;
  const nz = knockDirZ / len;
  // Add a slight lateral tangent impulse so the blade spirals away from the clash point
  const tx = -nz * 0.35;
  const tz = nx * 0.35;
  const hSpeed = opts?.horizontalSpeed ?? 5.8;
  const vSpeed = opts?.verticalSpeed ?? 8.2;
  const spin = opts?.spinSpeed ?? 17.2;

  return {
    id,
    owner,
    bladeColorHex,
    x: origin.x,
    y: Math.max(0.85, origin.y),
    z: origin.z,
    vx: (nx + tx) * hSpeed,
    vy: vSpeed,
    vz: (nz + tz) * hSpeed,
    rotX: 0.35,
    rotY: Math.atan2(nx, nz),
    rotZ: 0.2,
    wx: spin,
    wy: spin * 0.42,
    wz: spin * 0.68,
    bounceCount: 0,
    bouncedThisStep: false,
    grounded: false,
    ageSec: 0,
    canPickup: false,
  };
}

/**
 * Steps 3D rigid-body projectile, tumbling spin, floor bounce restitution, surface sliding friction,
 * and arena wall containment for a disarmed weapon knocked loose in combat.
 */
export function stepDisarmedWeaponPhysics(
  body: DisarmedWeaponBody,
  dt: number,
  arenaRadius = 18,
): DisarmedWeaponBody {
  const stepDt = Math.max(0, Math.min(0.05, dt));
  body.ageSec += stepDt;
  body.bouncedThisStep = false;
  if (body.ageSec >= 0.55) {
    body.canPickup = true;
  }

  const floorY = 0.06;
  const gravity = -24.5;

  if (!body.grounded) {
    body.vy += gravity * stepDt;
    body.x += body.vx * stepDt;
    body.y += body.vy * stepDt;
    body.z += body.vz * stepDt;

    body.rotX += body.wx * stepDt;
    body.rotY += body.wy * stepDt;
    body.rotZ += body.wz * stepDt;

    // Arena boundary bounce
    const r = Math.hypot(body.x, body.z);
    const maxR = Math.max(2, arenaRadius - 0.65);
    if (r > maxR && r > 0.001) {
      const nx = body.x / r;
      const nz = body.z / r;
      body.x = nx * maxR;
      body.z = nz * maxR;
      const dot = body.vx * nx + body.vz * nz;
      if (dot > 0) {
        body.vx = (body.vx - 2 * dot * nx) * 0.58;
        body.vz = (body.vz - 2 * dot * nz) * 0.58;
      }
    }

    // Floor impact & metallic bounce restitution
    if (body.y <= floorY) {
      body.y = floorY;
      if (Math.abs(body.vy) > 1.35 && body.bounceCount < 3) {
        body.vy = -body.vy * 0.46;
        body.vx *= 0.66;
        body.vz *= 0.66;
        body.wx *= 0.58;
        body.wy *= 0.64;
        body.wz *= 0.55;
        body.bounceCount += 1;
        body.bouncedThisStep = true;
      } else {
        body.vy = 0;
        body.grounded = true;
        body.bouncedThisStep = body.bounceCount === 0;
        body.bounceCount += 1;
        // Settle blade flat onto the arena floor
        body.rotX = Math.PI * 0.5;
        body.rotZ = 0.08;
        body.wx = 0;
        body.wz = 0;
      }
    }
  } else {
    // Grounded sliding friction deceleration
    const slideFriction = Math.exp(-9.5 * stepDt);
    body.vx *= slideFriction;
    body.vz *= slideFriction;
    body.wy *= Math.exp(-8.0 * stepDt);
    body.x += body.vx * stepDt;
    body.z += body.vz * stepDt;
    body.rotY += body.wy * stepDt;
    body.rotX = Math.PI * 0.5;
    if (Math.hypot(body.vx, body.vz) < 0.05) {
      body.vx = 0;
      body.vz = 0;
      body.wy = 0;
    }
  }

  return body;
}

// ============================================================================
// ZENLESS ZONE ZERO RHYTHMIC PACING, GENEROUS ACTION BUFFER, WEIGHTY HITSTOP
// ELASTIC RELEASE, SMOOTH POSE CROSSFADE & CLEAR ATTACK TELEGRAPH PROFILES
// ============================================================================

export interface RhythmicHitstopProfile {
  /** Full impact freeze duration (seconds) where target vibrates and contact flash holds */
  freezeSec: number;
  /** Elastic slow-motion release tail (seconds) right after freeze unlocks */
  releaseSlowMoSec: number;
  /** Initial simulation timeScale right as hitstop unlocks (smoothly ramps back to 1.0) */
  releaseStartScale: number;
  /** Subtle camera FOV punch magnitude on impact */
  fovPunch: number;
}

/**
 * Returns Zenless Zone Zero-inspired weighty hitstop + elastic release timing:
 * Each impact freezes briefly for crisp tactile weight, then eases out through a short
 * elastic slow-motion tail so heavy blows & finishers feel deliberate and impactful.
 */
export function computeRhythmicHitstop(tier: CombatGodsHitstopTier): RhythmicHitstopProfile {
  switch (tier) {
    case 'flurry':
      return { freezeSec: 0.024, releaseSlowMoSec: 0.030, releaseStartScale: 0.64, fovPunch: 0.9 };
    case 'light':
      return { freezeSec: 0.036, releaseSlowMoSec: 0.040, releaseStartScale: 0.56, fovPunch: 1.5 };
    case 'heavy':
      return { freezeSec: 0.056, releaseSlowMoSec: 0.058, releaseStartScale: 0.44, fovPunch: 2.7 };
    case 'wall_bounce':
      return { freezeSec: 0.068, releaseSlowMoSec: 0.070, releaseStartScale: 0.38, fovPunch: 3.8 };
    case 'finisher':
    case 'parry':
      return { freezeSec: 0.080, releaseSlowMoSec: 0.082, releaseStartScale: 0.34, fovPunch: 4.4 };
  }
}

/**
 * Evaluates the current simulation time-scale during the elastic release tail after weighty hitstop.
 * Ramps smoothly via quadratic ease-out from `startScale` back to `1.0` so recovery never jolts.
 */
export function computeHitstopReleaseTimeScale(
  remainingReleaseSec: number,
  totalReleaseSec: number,
  startScale: number,
): number {
  if (remainingReleaseSec <= 0 || totalReleaseSec <= 0.0001) return 1.0;
  const elapsedFrac = Math.max(0, Math.min(1, 1 - remainingReleaseSec / totalReleaseSec));
  const eased = 1 - Math.pow(1 - elapsedFrac, 2.2);
  return startScale + (1 - startScale) * eased;
}

export type BufferedActionKind =
  | 'dash'
  | 'weave'
  | 'launcher'
  | 'special_flurry'
  | 'special_shockwave'
  | 'special_dash_through';

export const ACTION_INPUT_BUFFER_SEC = 0.28;

export interface ActionInputBuffer {
  kind: BufferedActionKind | null;
  timer: number;
}

export function createActionInputBuffer(): ActionInputBuffer {
  return { kind: null, timer: 0 };
}

export function queueBufferedAction(
  buf: ActionInputBuffer,
  kind: BufferedActionKind,
  windowSec = ACTION_INPUT_BUFFER_SEC,
): void {
  buf.kind = kind;
  buf.timer = Math.max(0.05, windowSec);
}

export function stepActionInputBuffer(buf: ActionInputBuffer, dt: number): void {
  if (buf.timer > 0) {
    buf.timer = Math.max(0, buf.timer - Math.max(0, dt));
    if (buf.timer === 0) {
      buf.kind = null;
    }
  }
}

export function consumeBufferedAction(buf: ActionInputBuffer): BufferedActionKind | null {
  if (!buf.kind || buf.timer <= 0) return null;
  const k = buf.kind;
  buf.kind = null;
  buf.timer = 0;
  return k;
}

export interface PoseBlendRates {
  upperRate: number;
  legRate: number;
  rootRate: number;
  comRate: number;
  isCrossfading: boolean;
}

export interface SpringStepResult {
  value: number;
  velocity: number;
}

/**
 * C2-continuous quintic Hermite curve (`6t^5 - 15t^4 + 10t^3`) with zero velocity AND zero
 * acceleration at both endpoints so pose crossfades glide effortlessly with zero jerk.
 */
export function smootherStep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c * (c * (c * 6 - 15) + 10);
}

/**
 * Sub-stepped second-order damped spring solver for C1-continuous, velocity-preserving
 * skeletal root height, weight-shift CoM, and secondary follow-through motion.
 */
export function stepDampedSpringScalar(
  value: number,
  velocity: number,
  target: number,
  frequencyHz: number,
  dampingRatio: number,
  dt: number,
): SpringStepResult {
  const clampedDt = Math.max(0.0005, Math.min(0.06, dt));
  const omega = Math.max(0.5, frequencyHz * Math.PI * 2);
  const zeta = Math.max(0.45, Math.min(2.0, dampingRatio));
  const subSteps = clampedDt > 0.018 ? 2 : 1;
  const h = clampedDt / subSteps;

  let x = value;
  let v = velocity;
  for (let i = 0; i < subSteps; i++) {
    const accel = (target - x) * (omega * omega) - 2 * zeta * omega * v;
    v += accel * h;
    x += v * h;
  }

  if (Math.abs(target - x) < 1e-5 && Math.abs(v) < 1e-4) {
    x = target;
    v = 0;
  }
  return { value: x, velocity: v };
}

/**
 * Shortest-arc second-order damped angular spring for continuous yaw, turn bank, and grip spin.
 */
export function stepDampedSpringAngle(
  angle: number,
  velocity: number,
  targetAngle: number,
  frequencyHz: number,
  dampingRatio: number,
  dt: number,
): SpringStepResult {
  const diff = Math.atan2(Math.sin(targetAngle - angle), Math.cos(targetAngle - angle));
  const stepped = stepDampedSpringScalar(0, velocity, diff, frequencyHz, dampingRatio, dt);
  return {
    value: angle + stepped.value,
    velocity: stepped.velocity,
  };
}

/**
 * Computes silky-smooth, phase-aware quaternion slerp & root blend rates so consecutive combo steps
 * (`combo_1 -> combo_2`), `attack -> zanshin -> idle`, and defensive weaves never pop in 1 frame:
 * - Crossfade window (`transitionAge < transitionDuration`): soft C2-eased entry rates (`9.5..14.5/s`)
 *   smoothly ramping up into active drive frames (`27/s`) for crisp strike snap without jerky transitions.
 * - Stylish follow-through (`follow_through` / `zanshin`): graceful `9.5..14.5/s` settle rates.
 */
export function computePoseBlendRates(opts: {
  mode: string;
  modeAge: number;
  transitionAge: number;
  transitionDuration: number;
  kineticPhase?: KineticPhaseName | null;
  isSpinning?: boolean;
}): PoseBlendRates {
  const { mode, modeAge, transitionAge, transitionDuration, kineticPhase, isSpinning } = opts;
  const hasTransition = transitionDuration > 0.001 && transitionAge < transitionDuration;
  const blendT = hasTransition ? Math.max(0, Math.min(1, transitionAge / transitionDuration)) : 1;
  const smoothT = smootherStep01(blendT);

  if (mode === 'attack') {
    if (kineticPhase === 'drive') {
      // Responsive strike release easing smoothly out of crossfade
      return {
        upperRate: 13.0 + 13.5 * smoothT,
        legRate: 11.5 + 10.5 * smoothT,
        rootRate: isSpinning ? 24 : 13.0 + 11.5 * smoothT,
        comRate: 12.5 + 10.5 * smoothT,
        isCrossfading: hasTransition,
      };
    }
    if (kineticPhase === 'anticipation') {
      // Smoothly coil from previous strike's follow-through into next strike's anticipation windup
      return {
        upperRate: 8.5 + 7.0 * smoothT,
        legRate: 8.5 + 6.5 * smoothT,
        rootRate: 9.5 + 6.5 * smoothT,
        comRate: 9.5 + 6.0 * smoothT,
        isCrossfading: hasTransition,
      };
    }
    // Follow-through & recovery settle: deliberate, weighty, stylish glide
    return {
      upperRate: 9.5 + 4.0 * smoothT,
      legRate: 9.5 + 4.0 * smoothT,
      rootRate: 10.0 + 4.5 * smoothT,
      comRate: 10.0 + 4.0 * smoothT,
      isCrossfading: hasTransition,
    };
  }

  if (mode === 'zanshin') {
    // Stylish post-combo hold & return to neutral guard
    return {
      upperRate: 8.0 + 4.5 * smoothT,
      legRate: 8.5 + 4.0 * smoothT,
      rootRate: 8.5 + 4.5 * smoothT,
      comRate: 8.0 + 4.0 * smoothT,
      isCrossfading: hasTransition,
    };
  }

  if (mode === 'stop') {
    return {
      upperRate: 9.5 + 4.5 * smoothT,
      legRate: 10.5 + 5.0 * smoothT,
      rootRate: 10.0 + 4.5 * smoothT,
      comRate: 10.0 + 4.5 * smoothT,
      isCrossfading: hasTransition,
    };
  }

  if (mode === 'parry' || mode === 'dash' || mode === 'weave' || mode === 'hit') {
    return {
      upperRate: 16.5 + 10.5 * smoothT,
      legRate: 15.0 + 10.0 * smoothT,
      rootRate: 16.5 + 10.5 * smoothT,
      comRate: 16.5 + 8.5 * smoothT,
      isCrossfading: hasTransition,
    };
  }

  // Idle / run / guard / land
  const isEarlyMode = modeAge < 0.28;
  return {
    upperRate: isEarlyMode ? 10.5 + 6.5 * smoothT : 16.5,
    legRate: isEarlyMode ? 11.5 + 6.0 * smoothT : 18.0,
    rootRate: isEarlyMode ? 11.0 + 5.5 * smoothT : 15.5,
    comRate: 13.5,
    isCrossfading: hasTransition,
  };
}

export interface AttackTelegraphProfile {
  kind: 'parry_gold' | 'evade_red';
  windupSec: number;
  glintScale: number;
  ringRadius: number;
  playAudioCue: boolean;
}

/**
 * Computes clear, readable attack telegraph timings and cue properties for enemies and the 1v1 Martial Rival
 * so incoming heavy/parryable and evade-only attacks are unmistakably readable in real-time combat.
 */
export function computeAttackTelegraphProfile(opts: {
  archetype:
    | 'enforcer'
    | 'trooper'
    | 'drone'
    | 'stalker'
    | 'boss_sentinel'
    | 'boss_titan'
    | 'boss_overlord'
    | 'martial_rival'
    | 'dojo_dummy';
  isHeavyOrSpecial?: boolean;
  isBoss?: boolean;
}): AttackTelegraphProfile {
  const { archetype, isHeavyOrSpecial, isBoss } = opts;

  if (archetype === 'trooper' || archetype === 'drone') {
    return {
      kind: 'evade_red',
      windupSec: archetype === 'trooper' ? 0.66 : 0.6,
      glintScale: 0.95,
      ringRadius: 1.15,
      playAudioCue: true,
    };
  }

  if (archetype === 'martial_rival') {
    return {
      kind: 'parry_gold',
      windupSec: isHeavyOrSpecial ? 0.36 : 0.24,
      glintScale: isHeavyOrSpecial ? 1.25 : 0.85,
      ringRadius: isHeavyOrSpecial ? 1.35 : 0.95,
      playAudioCue: Boolean(isHeavyOrSpecial),
    };
  }

  if (isBoss || archetype === 'boss_sentinel' || archetype === 'boss_titan' || archetype === 'boss_overlord') {
    return {
      kind: 'parry_gold',
      windupSec: archetype === 'boss_titan' ? 0.78 : 0.72,
      glintScale: 1.45,
      ringRadius: 1.75,
      playAudioCue: true,
    };
  }

  return {
    kind: 'parry_gold',
    windupSec: archetype === 'stalker' ? 0.68 : 0.62,
    glintScale: 1.12,
    ringRadius: 1.25,
    playAudioCue: true,
  };
}

// ============================================================================
// REALISTIC ENEMY HIT-REACTION ANATOMY (Localized Recoil, CoM Stagger & Ragdoll Blend)
// ============================================================================

export type HitAnatomyZone = 'jaw_head' | 'gut_solar' | 'shoulder_hook' | 'legs_sweep';

export interface ClassifyStrikeAnatomyInput {
  specId?: string | null;
  poseStyle?: string | null;
  contactPoint?: Vec3 | null;
  targetPos: { x: number; y: number; z: number };
  targetYaw: number;
  attackerPos: { x: number; y: number; z: number };
  knockLateral?: number;
  launchUp?: number;
  damage?: number;
  isWallSend?: boolean;
  isStaggered?: boolean;
  isKo?: boolean;
}

export interface ClassifiedStrikeAnatomy {
  zone: HitAnatomyZone;
  /** -1 = struck on enemy's right side, +1 = struck on enemy's left side, 0 = centered */
  sideSign: -1 | 0 | 1;
  /** Normalized impact force ~0.25..1.6 */
  impactForce: number;
  /** Strike push direction in enemy root space (+X = left, +Z = forward) */
  localDirX: number;
  localDirZ: number;
}

export function classifyStrikeAnatomyZone(
  input: ClassifyStrikeAnatomyInput,
): ClassifiedStrikeAnatomy {
  const {
    specId,
    poseStyle,
    contactPoint,
    targetPos,
    targetYaw,
    attackerPos,
    knockLateral = 0,
    launchUp = 0,
    damage = 20,
    isWallSend = false,
    isStaggered = false,
    isKo = false,
  } = input;

  // Transform world attack direction (attacker -> target) into enemy root-local axes
  const dx = targetPos.x - attackerPos.x;
  const dz = targetPos.z - attackerPos.z;
  const dist = Math.hypot(dx, dz);
  const wx = dist > 0.001 ? dx / dist : Math.sin(targetYaw);
  const wz = dist > 0.001 ? dz / dist : Math.cos(targetYaw);

  const fwdX = Math.sin(targetYaw);
  const fwdZ = Math.cos(targetYaw);
  const leftX = Math.cos(targetYaw);
  const leftZ = -Math.sin(targetYaw);

  const localDirX = wx * leftX + wz * leftZ;
  const localDirZ = wx * fwdX + wz * fwdZ;

  // Determine lateral strike side (-1 = enemy's right side struck, +1 = enemy's left side struck)
  let sideSign: -1 | 0 | 1 = 0;
  if (Math.abs(knockLateral) > 0.08) {
    sideSign = knockLateral > 0 ? 1 : -1;
  } else if (contactPoint) {
    const cx = contactPoint.x - targetPos.x;
    const cz = contactPoint.z - targetPos.z;
    const localContactX = cx * leftX + cz * leftZ;
    if (Math.abs(localContactX) > 0.08) {
      sideSign = localContactX > 0 ? 1 : -1;
    }
  }
  if (sideSign === 0 && Math.abs(localDirX) > 0.22) {
    // If attack pushes toward enemy's right (-X), it impacted enemy's left (+1) side
    sideSign = localDirX < 0 ? 1 : -1;
  }
  if (sideSign === 0 && (poseStyle === 'cg_hook' || specId === 'combo_2')) {
    sideSign = -1;
  }

  const relY = contactPoint ? contactPoint.y - targetPos.y : undefined;

  let zone: HitAnatomyZone = 'jaw_head';
  if (
    poseStyle === 'cg_hook' ||
    poseStyle === 'cg_sword_horiz_diag' ||
    poseStyle === 'cg_sword_sakate_spin' ||
    specId === 'combo_2'
  ) {
    zone = 'shoulder_hook';
  } else if (
    poseStyle === 'cg_palm_cannon' ||
    poseStyle === 'cg_sword_lunge_thrust' ||
    poseStyle === 'cg_sword_guard_breaker' ||
    specId === 'combo_6' ||
    specId === 'combo_3' ||
    specId === 'counter_2' ||
    specId === 'dash_strike' ||
    specId === 'special_shockwave'
  ) {
    zone = 'gut_solar';
  } else if (
    poseStyle === 'cg_jab' ||
    poseStyle === 'cg_flurry' ||
    poseStyle === 'cg_knee' ||
    poseStyle === 'cg_spinkick' ||
    poseStyle === 'cg_roundhouse' ||
    poseStyle === 'cg_sword_draw_cut' ||
    poseStyle === 'cg_sword_iaido_flurry' ||
    specId === 'combo_1' ||
    specId === 'combo_4' ||
    specId === 'combo_5' ||
    specId === 'rising_slash' ||
    specId === 'counter_3' ||
    specId === 'heavy_roundhouse'
  ) {
    zone = relY !== undefined && relY < 0.78 ? 'legs_sweep' : 'jaw_head';
  } else if (relY !== undefined) {
    if (relY < 0.78) {
      zone = 'legs_sweep';
    } else if (relY < 1.28) {
      zone = Math.abs(localDirX) > 0.48 ? 'shoulder_hook' : 'gut_solar';
    } else {
      zone = 'jaw_head';
    }
  }

  const baseForce = Math.min(1.0, Math.max(0.28, damage / 42));
  const forceBoost =
    (isWallSend ? 0.35 : 0) +
    (launchUp > 3 ? 0.22 : 0) +
    (isStaggered ? 0.16 : 0) +
    (isKo ? 0.42 : 0);
  const impactForce = Math.max(0.25, Math.min(1.6, baseForce + forceBoost));

  return {
    zone,
    sideSign,
    impactForce,
    localDirX: Math.max(-1, Math.min(1, localDirX)),
    localDirZ: Math.max(-1, Math.min(1, localDirZ)),
  };
}

export interface HitReactionAnatomyInput {
  zone: HitAnatomyZone;
  sideSign: -1 | 0 | 1;
  impactForce: number;
  /** Normalized elapsed reaction progress [0..1] */
  progress: number;
  localDirX: number;
  localDirZ: number;
  isAirborne?: boolean;
  isKo?: boolean;
  /** Current grounded slide speed (m/s) used to drive skidding heel-dig & stumble step frequency */
  skidSpeed?: number;
}

export interface HitReactionAnatomyProfile {
  zone: HitAnatomyZone;
  /** Fast-attack whiplash -> damped recovery envelope [0..1] */
  impulseEnvelope: number;
  /** Head X pitch: negative = snapped upward/backward (jaw strike), positive = chin tucked (gut fold) */
  headPitch: number;
  /** Head Y yaw: lateral head whip away from strike side */
  headYaw: number;
  /** Head Z roll: ear-to-shoulder lateral snap */
  headRoll: number;
  neckPitch: number;
  /** Spine X pitch: positive = inward gut fold, negative = chest/upper-back arch back */
  spineLean: number;
  /** Spine Y twist: shoulder & thorax torque on hooks/angled blows */
  spineTwist: number;
  spineRoll: number;
  pelvisYaw: number;
  pelvisPitch: number;
  leftShoulderTwist: number;
  rightShoulderTwist: number;
  /** 0..1 arms spread/flailing outward on heavy knockback / KO */
  armFlail: number;
  /** 0..1 arms curling inward toward abdomen on solar-plexus fold */
  armClutchInward: number;
  /** Center-of-gravity root shift (meters) */
  comShiftX: number;
  comShiftZ: number;
  stanceDrop: number;
  lungeFactor: number;
  staggerStepLunge: number;
  /** Alternating left/right stumbling step wave [-1..+1] during grounded knockback skids */
  stumbleStridePhase: number;
  /** Heel-dig bracing intensity [0..1] during grounded knockback slides */
  skidIntensity: number;
  /** Vertical pelvis drop onto the arena floor (meters) during KO collapse */
  floorCollapseDrop: number;
  hipDrop: number;
  /** 0..1 ragdoll-blended knockback looseness for heavy launches / KO collapses */
  ragdollBlend: number;
  knockbackTiltX: number;
  knockbackTiltZ: number;
}

export const GROUNDED_ENEMY_GRAVITY = 42.0;

export interface GroundedEnemyKnockbackStepInput {
  vx: number;
  vy: number;
  vz: number;
  y: number;
  hoverHeight: number;
  isStunnedOrHit: boolean;
  dt: number;
}

export interface GroundedEnemyKnockbackStepResult {
  vx: number;
  vy: number;
  vz: number;
  y: number;
  horizSpeed: number;
  isSkidding: boolean;
  skidIntensity: number;
  shouldEmitSkidDust: boolean;
  gravityApplied: boolean;
}

/**
 * Steps weighted vertical gravity and grounded horizontal foot-skid friction for struck enemies
 * so knockback stays planted on the floor instead of floating or flying through the air.
 */
export function stepGroundedEnemyKnockback(
  input: GroundedEnemyKnockbackStepInput,
): GroundedEnemyKnockbackStepResult {
  const dt = Math.max(0, Math.min(0.05, input.dt));
  if (input.hoverHeight > 0) {
    const horizSpeed = Math.hypot(input.vx, input.vz);
    return {
      vx: input.vx,
      vy: input.vy,
      vz: input.vz,
      y: input.y,
      horizSpeed,
      isSkidding: false,
      skidIntensity: 0,
      shouldEmitSkidDust: false,
      gravityApplied: false,
    };
  }

  let nextY = input.y;
  let nextVy = input.vy;
  let gravityApplied = false;
  if (nextY > 0 || nextVy !== 0) {
    gravityApplied = true;
    nextY += nextVy * dt;
    nextVy -= GROUNDED_ENEMY_GRAVITY * dt;
    if (nextY <= 0) {
      nextY = 0;
      nextVy = 0;
    }
  } else {
    nextY = 0;
    nextVy = 0;
  }

  let nextVx = input.vx;
  let nextVz = input.vz;
  let horizSpeed = Math.hypot(nextVx, nextVz);
  let isSkidding = false;
  let skidIntensity = 0;
  let shouldEmitSkidDust = false;

  if (nextY <= 0.05 && input.isStunnedOrHit && horizSpeed > 0.01) {
    // Grounded heel-dig skid friction: rapid burst slide settles firmly into stumbling stop
    const frictionRate = horizSpeed > 7.0 ? 5.8 : 9.8;
    const damp = Math.exp(-frictionRate * dt);
    nextVx *= damp;
    nextVz *= damp;
    horizSpeed = Math.hypot(nextVx, nextVz);
    if (horizSpeed < 0.14) {
      nextVx = 0;
      nextVz = 0;
      horizSpeed = 0;
    }
    if (horizSpeed > 1.8) {
      isSkidding = true;
      skidIntensity = Math.min(1, (horizSpeed - 1.8) / 14.0);
      shouldEmitSkidDust = horizSpeed > 2.8;
    }
  }

  return {
    vx: nextVx,
    vy: nextVy,
    vz: nextVz,
    y: nextY,
    horizSpeed,
    isSkidding,
    skidIntensity,
    shouldEmitSkidDust,
    gravityApplied,
  };
}

/**
 * Pure biomechanical solver for localized enemy hit-reaction anatomy:
 * - Jaw/head strikes whip the cervical spine & head backward with sharp chin-up extension.
 * - Gut/solar-plexus blows fold the lumbar/thoracic spine inward, pull the pelvis back, and hunch shoulders/arms over the abdomen.
 * - Hooks & angled blows drive rapid shoulder/thorax rotation opposite the struck side with counter-balanced lateral head snap.
 * - Shifts Center-of-Gravity into grounded skidding feet / stumbling backward steps and collapses smoothly to the floor on KO.
 */
export function computeHitReactionAnatomy(
  input: HitReactionAnatomyInput,
): HitReactionAnatomyProfile {
  const p = Math.max(0, Math.min(1, input.progress));
  const f = Math.max(0.25, Math.min(1.6, input.impactForce));
  const fNorm = Math.min(1.25, f);
  const side = input.sideSign === 0 ? -1 : input.sideSign;
  const skidIntensity =
    !input.isAirborne && !input.isKo
      ? Math.max(0, Math.min(1, ((input.skidSpeed ?? 0) - 1.8) / 14.0))
      : 0;

  // Fast 18% whiplash impulse curve: rapid ballistic snap followed by damped oscillation/recovery
  const peakT = 0.18;
  let impulseEnvelope: number;
  if (input.isKo) {
    impulseEnvelope = p < peakT ? Math.sin((p / peakT) * Math.PI * 0.5) : 0.92 + 0.08 * Math.sin(p * Math.PI);
  } else if (p < peakT) {
    impulseEnvelope = Math.sin((p / peakT) * Math.PI * 0.5);
  } else {
    const recP = (p - peakT) / (1 - peakT);
    impulseEnvelope = Math.pow(Math.max(0, 1 - recP), 1.45) * (1 + 0.14 * Math.sin(recP * Math.PI * 2.0));
  }
  impulseEnvelope = Math.max(0, Math.min(1.1, impulseEnvelope));

  // Secondary stagger-step wave so grounded targets step backward to catch their CoM
  const staggerWave = Math.sin(Math.min(1, p * 1.35) * Math.PI);
  const comDirZ = Math.abs(input.localDirZ) > 0.15 ? input.localDirZ : -1;
  const comDirX = input.localDirX;

  let headPitch = 0;
  let headYaw = 0;
  let headRoll = 0;
  let neckPitch = 0;
  let spineLean = 0;
  let spineTwist = 0;
  let spineRoll = 0;
  let pelvisYaw = 0;
  let pelvisPitch = 0;
  let leftShoulderTwist = 0;
  let rightShoulderTwist = 0;
  let armFlail = 0;
  let armClutchInward = 0;
  let stanceDrop = 0.04;
  let hipDrop = 0;

  if (input.zone === 'jaw_head') {
    // Violent backward head whiplash + chin-up cervical extension + upper chest arch
    headPitch = -(0.46 + 0.16 * fNorm) * impulseEnvelope;
    neckPitch = -(0.34 + 0.12 * fNorm) * impulseEnvelope;
    headYaw = -side * (0.28 + 0.16 * fNorm) * impulseEnvelope;
    headRoll = side * 0.24 * impulseEnvelope;
    spineLean = -(0.22 + 0.14 * fNorm) * impulseEnvelope;
    spineTwist = -side * 0.22 * impulseEnvelope;
    spineRoll = side * 0.12 * impulseEnvelope;
    pelvisYaw = -side * 0.08 * staggerWave;
    pelvisPitch = -0.06 * impulseEnvelope;
    armFlail = Math.min(1, 0.36 * fNorm * impulseEnvelope);
    stanceDrop = (0.04 + 0.075 * fNorm) * staggerWave;
  } else if (input.zone === 'gut_solar') {
    // Deep inward lumbar/thoracic crunch over solar plexus, pelvis pulled back, arms hunched in
    spineLean = (0.48 + 0.22 * fNorm) * impulseEnvelope;
    pelvisPitch = -(0.16 + 0.08 * fNorm) * impulseEnvelope;
    headPitch = (0.26 + 0.12 * fNorm) * impulseEnvelope;
    neckPitch = (0.22 + 0.10 * fNorm) * impulseEnvelope;
    headYaw = -side * 0.10 * impulseEnvelope;
    spineTwist = -side * 0.14 * impulseEnvelope;
    spineRoll = side * 0.08 * impulseEnvelope;
    leftShoulderTwist = 0.28 * impulseEnvelope;
    rightShoulderTwist = -0.28 * impulseEnvelope;
    armClutchInward = Math.min(1, 0.96 * impulseEnvelope);
    armFlail = 0.12 * fNorm * impulseEnvelope;
    stanceDrop = (0.08 + 0.125 * fNorm) * staggerWave;
    hipDrop = 0.085 * fNorm * impulseEnvelope;
  } else if (input.zone === 'shoulder_hook') {
    // Sharp shoulder & thorax twist away from hook impact + lateral cheek/jaw snap
    const twistDir = -side;
    spineTwist = twistDir * (0.46 + 0.18 * fNorm) * impulseEnvelope;
    pelvisYaw = twistDir * 0.20 * impulseEnvelope;
    spineLean = (comDirZ < 0 ? -0.10 : 0.14) * impulseEnvelope;
    spineRoll = -twistDir * (0.22 + 0.10 * fNorm) * impulseEnvelope;
    headYaw = twistDir * (0.48 + 0.16 * fNorm) * impulseEnvelope;
    headRoll = -twistDir * 0.32 * impulseEnvelope;
    headPitch = -0.16 * impulseEnvelope;
    neckPitch = -0.10 * impulseEnvelope;
    // Struck shoulder snaps backward while opposite shoulder counters forward
    if (side < 0) {
      rightShoulderTwist = -0.38 * impulseEnvelope;
      leftShoulderTwist = 0.24 * impulseEnvelope;
    } else {
      leftShoulderTwist = 0.38 * impulseEnvelope;
      rightShoulderTwist = -0.24 * impulseEnvelope;
    }
    armFlail = Math.min(1, 0.45 * fNorm * impulseEnvelope);
    stanceDrop = (0.055 + 0.095 * fNorm) * staggerWave;
  } else {
    // 'legs_sweep': knee buckle, hip drop, forward torso counterbalance pitch
    spineLean = 0.34 * fNorm * impulseEnvelope;
    headPitch = -0.18 * impulseEnvelope;
    neckPitch = -0.12 * impulseEnvelope;
    spineRoll = side * 0.22 * impulseEnvelope;
    spineTwist = -side * 0.18 * impulseEnvelope;
    armFlail = Math.min(1, 0.65 * fNorm * impulseEnvelope);
    stanceDrop = (0.12 + 0.15 * fNorm) * Math.max(staggerWave, impulseEnvelope);
    hipDrop = 0.12 * fNorm * impulseEnvelope;
  }

  // Deepen grounded knee flexion & heel-dig brace when skidding backward across the floor
  if (skidIntensity > 0.02) {
    stanceDrop += 0.065 * skidIntensity * staggerWave;
    hipDrop += 0.045 * skidIntensity * staggerWave;
  }

  // Ragdoll-blended knockback ramps cleanly on heavy impacts and KO floor collapses
  const forceExcess = Math.max(0, f - 0.85) / 0.75;
  const ragdollBlend = Math.max(
    0,
    Math.min(
      1,
      (input.isKo ? 0.9 : (input.isAirborne ? 0.48 : 0.0) + forceExcess * 0.62) *
        (input.isKo ? Math.min(1, 0.45 + p * 0.75) : impulseEnvelope),
    ),
  );

  if (ragdollBlend > 0.05) {
    armFlail = Math.max(armFlail, ragdollBlend * 0.92);
    armClutchInward *= Math.max(0, 1 - ragdollBlend * 0.75);
    spineLean = spineLean * (1 - ragdollBlend * 0.45) - 0.32 * ragdollBlend;
    headPitch -= 0.20 * ragdollBlend;
  }

  const comMag = (0.065 + 0.075 * fNorm + 0.045 * skidIntensity) * staggerWave;
  const comShiftX = comDirX * comMag;
  const comShiftZ = comDirZ * comMag;

  // Alternating stumbling backward step stride onto heels to fight knockback momentum
  const stepFreq = 1.35 + skidIntensity * 2.15;
  const stumbleStridePhase = input.isKo
    ? 0.35
    : Math.sin(Math.min(1, p * 1.15) * Math.PI * stepFreq) * Math.max(0.35, staggerWave);
  const stepCycle = Math.cos(Math.min(1, p * 1.4) * Math.PI);
  const staggerStepLunge =
    -(0.35 + 0.42 * fNorm + 0.24 * skidIntensity) * staggerWave * (0.75 + 0.25 * stepCycle);
  const lungeFactor = staggerStepLunge;

  // On KO, knees buckle and pelvis drops cleanly onto the arena floor along the blow vector
  const koEase = input.isKo ? Math.min(1, Math.pow(p * 1.35, 0.85)) : 0;
  const floorCollapseDrop = input.isKo ? 0.56 * koEase : 0;

  // Root knockback tilt matches push direction: +comDirZ pitches top (+Y) along Z, -comDirX along X
  const knockbackTiltX = input.isKo
    ? comDirZ * 1.18 * koEase
    : comDirZ * (0.22 * fNorm * ragdollBlend + 0.12 * skidIntensity * staggerWave);
  const knockbackTiltZ = -comDirX * (0.24 * fNorm * ragdollBlend + (input.isKo ? 0.22 * koEase : 0));

  return {
    zone: input.zone,
    impulseEnvelope,
    headPitch,
    headYaw,
    headRoll,
    neckPitch,
    spineLean,
    spineTwist,
    spineRoll,
    pelvisYaw,
    pelvisPitch,
    leftShoulderTwist,
    rightShoulderTwist,
    armFlail,
    armClutchInward,
    comShiftX,
    comShiftZ,
    stanceDrop,
    lungeFactor,
    staggerStepLunge,
    stumbleStridePhase,
    skidIntensity,
    floorCollapseDrop,
    hipDrop,
    ragdollBlend,
    knockbackTiltX,
    knockbackTiltZ,
  };
}

export type MartialHandShape =
  | 'fist'
  | 'open_palm'
  | 'spear_hand'
  | 'blade_grip'
  | 'parry_knife'
  | 'saya_clasp'
  | 'relaxed';

export interface MartialHandWristDetailInput {
  mode: 'title' | 'idle' | 'run' | 'air' | 'dash' | 'attack' | 'zanshin' | 'land' | 'stop' | 'guard' | 'parry' | 'weave' | 'hit' | 'guard_break';
  isHandToHand: boolean;
  poseStyle?: string;
  attackProgress?: number;
  activeStartFrac?: number;
  activeEndFrac?: number;
  isSakateGrip?: boolean;
}

export interface MartialHandWristDetail {
  rightHandShape: MartialHandShape;
  leftHandShape: MartialHandShape;
  rightCurl: number;
  leftCurl: number;
  rightFingerSplay: number;
  leftFingerSplay: number;
  rightForearmPronationRad: number;
  leftForearmPronationRad: number;
  rightWristPitchRad: number;
  leftWristPitchRad: number;
}

/**
 * Extracts the combo step index (1..6) from an attack ID or pose style so swordplay
 * biomechanics apply accurate directional edge alignment per combo swing.
 */
export function parseComboStepFromAttackId(attackId?: string, poseStyle?: string): number {
  if (attackId) {
    const match = /(\d+)/.exec(attackId);
    if (match) {
      return Math.max(1, Math.min(6, Number(match[1])));
    }
  }
  if (poseStyle === 'cg_sword_horiz_diag') {
    return 2;
  }
  if (poseStyle === 'cg_sword_sakate_spin') {
    return 3;
  }
  if (poseStyle === 'cg_sword_lunge_thrust') {
    return 4;
  }
  if (poseStyle === 'cg_sword_iaido_flurry') {
    return 5;
  }
  if (poseStyle === 'cg_sword_guard_breaker') {
    return 6;
  }
  return 1;
}

/**
 * Computes fine-grained hand/finger articulation, corkscrew forearm pronation,
 * and wrist dorsiflexion/alignment for every fighting animation phase.
 */
export function computeMartialHandWristDetail(
  input: MartialHandWristDetailInput,
): MartialHandWristDetail {
  const p = Math.max(0, Math.min(1, input.attackProgress ?? 0.5));
  const aStart = Math.max(0.06, Math.min(0.45, input.activeStartFrac ?? 0.18));
  const aEnd = Math.max(aStart + 0.12, Math.min(0.88, input.activeEndFrac ?? 0.58));
  const style = input.poseStyle ?? 'cg_jab';

  if (!input.isHandToHand) {
    const rightCurl = input.isSakateGrip ? 0.76 : 0.7;
    if (input.mode === 'parry') {
      return {
        rightHandShape: 'blade_grip',
        leftHandShape: 'parry_knife',
        rightCurl,
        leftCurl: 0.24,
        rightFingerSplay: 0,
        leftFingerSplay: 0.25,
        rightForearmPronationRad: 0,
        leftForearmPronationRad: -0.35,
        rightWristPitchRad: 0,
        leftWristPitchRad: -0.32,
      };
    }
    return {
      rightHandShape: 'blade_grip',
      leftHandShape: 'relaxed',
      rightCurl,
      leftCurl: 0.48,
      rightFingerSplay: 0,
      leftFingerSplay: 0.08,
      rightForearmPronationRad: 0,
      leftForearmPronationRad: 0,
      rightWristPitchRad: 0,
      leftWristPitchRad: 0,
    };
  }

  // Non-attack bare-handed modes
  if (input.mode === 'parry') {
    return {
      rightHandShape: 'parry_knife',
      leftHandShape: 'fist',
      rightCurl: 0.22,
      leftCurl: 0.96,
      rightFingerSplay: 0.18,
      leftFingerSplay: 0,
      rightForearmPronationRad: -0.58,
      leftForearmPronationRad: 0.35,
      rightWristPitchRad: -0.42,
      leftWristPitchRad: 0.08,
    };
  }

  if (input.mode === 'guard' || input.mode === 'weave' || input.mode === 'idle') {
    return {
      rightHandShape: 'fist',
      leftHandShape: 'fist',
      rightCurl: 0.96,
      leftCurl: 0.96,
      rightFingerSplay: 0,
      leftFingerSplay: 0,
      rightForearmPronationRad: 0.28,
      leftForearmPronationRad: -0.28,
      rightWristPitchRad: 0.08,
      leftWristPitchRad: 0.08,
    };
  }

  if (input.mode !== 'attack') {
    const open = input.mode === 'hit' || input.mode === 'guard_break';
    return {
      rightHandShape: open ? 'open_palm' : 'fist',
      leftHandShape: open ? 'open_palm' : 'fist',
      rightCurl: open ? 0.22 : 0.88,
      leftCurl: open ? 0.22 : 0.88,
      rightFingerSplay: open ? 0.42 : 0,
      leftFingerSplay: open ? 0.42 : 0,
      rightForearmPronationRad: 0,
      leftForearmPronationRad: 0,
      rightWristPitchRad: 0,
      leftWristPitchRad: 0,
    };
  }

  // Smooth strike-drive envelope (0 at anticipation start -> 1 across active strike -> tapers slightly on recovery)
  const strikeSnap =
    p < aStart
      ? 0.15 * (p / aStart)
      : p <= aEnd
        ? 0.15 + 0.85 * (1 - Math.pow(1 - (p - aStart) / Math.max(0.04, aEnd - aStart), 3))
        : 1 - 0.35 * ((p - aEnd) / Math.max(0.04, 1 - aEnd));

  switch (style) {
    case 'cg_palm_cannon':
    case 'cg_counter_palm':
    case 'cg_shockwave': {
      // Coil as tight fists during chamber, then flare into crisp dorsiflexed strike-palms on release!
      const palmOpen = p >= aStart * 0.72 ? Math.min(1, (p - aStart * 0.72) / 0.18) : 0;
      const isBothPalms = style === 'cg_counter_palm' || style === 'cg_shockwave';
      const curlOpen = 0.96 * (1 - palmOpen) + 0.08 * palmOpen;
      return {
        rightHandShape: palmOpen > 0.35 ? 'open_palm' : 'fist',
        leftHandShape: isBothPalms && palmOpen > 0.35 ? 'open_palm' : 'fist',
        rightCurl: curlOpen,
        leftCurl: isBothPalms ? curlOpen : 0.98,
        rightFingerSplay: 0.48 * palmOpen,
        leftFingerSplay: isBothPalms ? 0.48 * palmOpen : 0,
        rightForearmPronationRad: -0.24 + 0.74 * strikeSnap,
        leftForearmPronationRad: isBothPalms ? 0.24 - 0.74 * strikeSnap : -0.32,
        rightWristPitchRad: -0.78 * palmOpen,
        leftWristPitchRad: isBothPalms ? -0.78 * palmOpen : 0.08,
      };
    }

    case 'cg_dash_through': {
      // Razor-flat spear-hand (Nukite) piercing forward with zero finger splay
      const pierceOpen = p >= aStart * 0.65 ? Math.min(1, (p - aStart * 0.65) / 0.16) : 0;
      return {
        rightHandShape: pierceOpen > 0.35 ? 'spear_hand' : 'fist',
        leftHandShape: 'fist',
        rightCurl: 0.94 * (1 - pierceOpen) + 0.05 * pierceOpen,
        leftCurl: 0.9,
        rightFingerSplay: 0.02,
        leftFingerSplay: 0.05,
        rightForearmPronationRad: 0.85 * strikeSnap,
        leftForearmPronationRad: 0,
        rightWristPitchRad: 0.04,
        leftWristPitchRad: 0.04,
      };
    }

    case 'cg_jab': {
      // Beat 1 lead left corkscrew jab -> Beat 2 rear right corkscrew cross
      const beat1Snap = Math.sin(Math.min(1, p / 0.48) * Math.PI);
      const beat2Snap = Math.sin(Math.max(0, Math.min(1, (p - 0.34) / 0.54)) * Math.PI);
      return {
        rightHandShape: 'fist',
        leftHandShape: 'fist',
        rightCurl: 0.98,
        leftCurl: 0.98,
        rightFingerSplay: 0,
        leftFingerSplay: 0,
        rightForearmPronationRad: -0.22 + 1.38 * beat2Snap,
        leftForearmPronationRad: 0.22 - 1.32 * beat1Snap,
        rightWristPitchRad: 0.09,
        leftWristPitchRad: 0.09,
      };
    }

    case 'cg_hook':
      return {
        rightHandShape: 'fist',
        leftHandShape: 'fist',
        rightCurl: 0.98,
        leftCurl: 0.98,
        rightFingerSplay: 0,
        leftFingerSplay: 0,
        rightForearmPronationRad: 0.96 * strikeSnap,
        leftForearmPronationRad: -0.25,
        rightWristPitchRad: 0.1,
        leftWristPitchRad: 0.08,
      };

    case 'cg_flurry':
    case 'cg_air_flurry': {
      const osc = Math.sin(p * Math.PI * (style === 'cg_air_flurry' ? 6 : 8));
      const rDrive = Math.max(0, osc);
      const lDrive = Math.max(0, -osc);
      return {
        rightHandShape: 'fist',
        leftHandShape: 'fist',
        rightCurl: 0.98,
        leftCurl: 0.98,
        rightFingerSplay: 0,
        leftFingerSplay: 0,
        rightForearmPronationRad: -0.15 + 1.25 * rDrive,
        leftForearmPronationRad: 0.15 - 1.25 * lDrive,
        rightWristPitchRad: 0.09,
        leftWristPitchRad: 0.09,
      };
    }

    default:
      return {
        rightHandShape: 'fist',
        leftHandShape: 'fist',
        rightCurl: 0.97,
        leftCurl: 0.97,
        rightFingerSplay: 0,
        leftFingerSplay: 0,
        rightForearmPronationRad: 0.25 * strikeSnap,
        leftForearmPronationRad: -0.25 * strikeSnap,
        rightWristPitchRad: 0.07,
        leftWristPitchRad: 0.07,
      };
  }
}




