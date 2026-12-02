export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type SectorId = 'neon_city' | 'reactor' | 'sky_tower' | 'duel_1v1' | 'dojo';

export type OperativeSkinId =
  | 'vita'
  | 'shibu'
  | 'fumiriya'
  | 'raikiri'
  | 'vanguard'
  | 'automaton';

export type SignalOrbColor = 'red' | 'yellow' | 'blue';

export interface SignalOrb {
  id: number;
  color: SignalOrbColor;
}

export type QteSlot = 'vanguard' | 'automaton';

export type EnemyArchetype =
  | 'enforcer'
  | 'trooper'
  | 'drone'
  | 'stalker'
  | 'boss_sentinel'
  | 'boss_titan'
  | 'boss_overlord'
  | 'martial_rival'
  | 'dojo_dummy';

export type CombatStyle = 'hand_to_hand' | 'weapon';

export type AiDifficulty = 'rookie' | 'challenger' | 'master' | 'combat_god';

export type SpecialMoveKind = 'flurry' | 'shockwave' | 'dash_through';

export type AttackKind =
  | 'combo_1'
  | 'combo_2'
  | 'combo_3'
  | 'combo_4'
  | 'combo_5'
  | 'combo_6'
  | 'air_combo_1'
  | 'air_combo_2'
  | 'air_combo_3'
  | 'ground_slam'
  | 'special_flurry'
  | 'special_shockwave'
  | 'special_dash_through'
  | 'dash_strike'
  | 'rising_slash'
  | 'helm_breaker'
  | 'spin_slash'
  | 'counter_strike'
  | 'counter_1'
  | 'counter_2'
  | 'counter_3'
  | 'overdrive'
  | 'orb_red'
  | 'orb_yellow'
  | 'orb_blue'
  | 'sword_wave';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type WeaponType =
  | 'cyber_tachi'
  | 'phantom_twin'
  | 'seraph_halberd'
  | 'raikiri_katana'
  | 'sakura_odachi'
  | 'solar_kanabo';

export type StanceProfileId =
  | 'aegis'
  | 'phantom'
  | 'valkyrie'
  | 'iaido'
  | 'greatsword'
  | 'colossus';

export interface AttackSpec {
  id: AttackKind;
  name: string;
  jpName: string;
  damage: number;
  reach: number;
  halfArcRad: number;
  duration: number;
  activeStart: number;
  activeEnd: number;
  hitstop: number;
  lungeSpeed: number;
  knockback: number;
  /** Optional upward launch velocity (m/s) for air juggles / rising knees */
  launchUp?: number;
  /** Optional lateral directional bias (-1 left hook, +1 right hook, 0 straight) */
  knockLateral?: number;
  /** If true, sends target at full directional speed to trigger arena wall-bounces */
  wallSend?: boolean;
  /** If true, strike is a Combat Gods bare-handed martial arts move */
  isHandToHand?: boolean;
  /** If true, strike launches target and propels/primes attacker for mid-air juggle follow-up */
  isLauncher?: boolean;
  /** If true, diving ground-slam finisher that detonates a radial shockwave crater on touchdown */
  isGroundSlam?: boolean;
  /** If true, high-velocity dash-through strike that slices through opponent to behind their back */
  isDashThrough?: boolean;
  /** Optional extra guard-meter damage when blocked (e.g. Shockwave Blast shatters guard) */
  guardDamage?: number;
  energyGain: number;
  energyCost: number;
  colorHex: number;
  poseStyle?: string;
  isAerial?: boolean;
  isRadial?: boolean;
  multiHits?: number;
  afterimageCount?: number;
  blinkDistance?: number;
  pingCount?: 1 | 2 | 3;
  orbColor?: SignalOrbColor;
  armorDamage?: number;
}

export interface PgrCombatState {
  orbs: SignalOrb[];
  nextOrbId: number;
  hitsTowardNextOrb: number;
  dodgeGauge: number;
  maxDodgeGauge: number;
  matrixTimer: number;
  matrixDuration: number;
  matrixCooldown: number;
  matrixPingAvailable: boolean;
  coreStep: number; // 0 = neutral, 1 = primed (next 3-Ping activates Sword Wave Mode)
  lastThreePingColor: SignalOrbColor | null;
  swordWaves: number;
  maxSwordWaves: number;
  blueBuffTimer: number;
  qteRedTimer: number;
  qteYellowTimer: number;
}

export interface OrbPingResult {
  color: SignalOrbColor;
  consumedCount: number;
  effectivePing: 1 | 2 | 3;
  wasMatrixPing: boolean;
  spec: AttackSpec;
  triggeredCorePassive: boolean;
  activatedQte: QteSlot | null;
}

export interface SectorConfig {
  id: SectorId;
  code: string;
  name: string;
  subtitle: string;
  bossName: string;
  bossTitle: string;
  bossArchetype: EnemyArchetype | null;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  accentHex: string;
  secondaryHex: string;
  keyLightHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  arenaRadius: number;
  waves: Array<{
    enemies: Array<{ archetype: EnemyArchetype; count: number }>;
  }>;
  isPractice?: boolean;
  isDuel?: boolean;
}

export interface OperativeSkinConfig {
  id: OperativeSkinId;
  name: string;
  role: string;
  rarity: string;
  modelFile: string;
  isVrm?: boolean;
  vrmKey?: 'vita' | 'shibu' | 'fumiriya';
  weaponType: WeaponType;
  weaponLabel: string;
  stanceProfile: StanceProfileId;
  targetHeight: number;
  anatomyScale: { width: number; depth: number };
  accentHex: string;
  bladeColorHex: number;
  speedMul: number;
  damageMul: number;
}

export interface ComboMachineState {
  step: number; // 0 = none, 1..6 = Combo Sequence
  activeAttack: AttackSpec | null;
  attackTimer: number;
  comboWindowTimer: number;
  cooldownTimer: number;
  bufferedKind: 'light' | 'heavy' | 'overdrive' | null;
  bufferedTimer: number;
  hasHitCurrentSwing: boolean;
}

export interface DefensiveResult {
  outcome: 'parry' | 'block' | 'guard_break' | 'hit';
  damageTaken: number;
  energyGained: number;
  reflectProjectile: boolean;
  stunAttackerSec: number;
  hitstopSec: number;
  guardDamage?: number;
  guardRestored?: number;
  pushbackSpeed?: number;
  guardBreakStunSec?: number;
}

export interface BossHudInfo {
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  armorBroken: boolean;
  daze?: number;
  maxDaze?: number;
  staggered?: boolean;
  staggerTimer?: number;
  phase: number;
  telegraphLabel: string | null;
}

export interface LockedTargetHudInfo {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  daze: number;
  maxDaze: number;
  staggered: boolean;
  staggerTimer: number;
  isBoss: boolean;
  telegraphFlash: 'gold' | 'red' | null;
}

export interface ZzzDamagePopup {
  id: number;
  amount: number;
  screenX: number; // percentage 0..100
  screenY: number; // percentage 0..100
  isCrit: boolean;
  isStagger: boolean;
  tag:
    | 'CRIT!!'
    | 'ASSIST!!'
    | 'STAGGER!!'
    | 'CHAIN!!'
    | 'WALL BOUNCE!!'
    | 'COUNTER!!'
    | 'DASH CANCEL!!'
    | 'RIVAL PARRY!!'
    | 'RIVAL CANCEL!!'
    | null;
  color: string;
  age: number;
  maxAge: number;
}

export interface HudSnapshot {
  gameState: GameState;
  sectorId: SectorId;
  skinId: OperativeSkinId;
  combatStyle: CombatStyle;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  wave: number;
  totalWaves: number;
  enemiesRemaining: number;
  score: number;
  bestScore: number;
  comboCount: number;
  maxCombo: number;
  lastMoveName: string;
  lastMoveJp: string;
  parryCount: number;
  wallBounceCount: number;
  dashCancelCount: number;
  counterWindowActive: boolean;
  kills: number;
  elapsedSec: number;
  isGuarding: boolean;
  isParryFlash: boolean;
  guardMeter?: number;
  maxGuardMeter?: number;
  guardBroken?: boolean;
  playerDaze?: number;
  playerMaxDaze?: number;
  playerStaggered?: boolean;
  playerStaggerTimer?: number;
  counterChainStep?: number;
  isWeaving?: boolean;
  perfectSlipFlash?: boolean;
  perfectSlipCount?: number;
  guardBreakCount?: number;
  aiDifficulty?: AiDifficulty;
  isAirborne?: boolean;
  airJuggleCount?: number;
  airDashesLeft?: number;
  specialsUsedCount?: number;
  groundSlamCount?: number;
  playerArmed?: boolean;
  rivalArmed?: boolean;
  bladeClashCount?: number;
  disarmCount?: number;
  droppedWeaponsCount?: number;
  animeFlash: number;
  animeFlashColor: string;
  isDojo: boolean;
  isDuel?: boolean;
  dojoDps: number;
  boss: BossHudInfo | null;
  lockedTarget?: LockedTargetHudInfo | null;
  zzzActionPrompt?: 'defensive_assist' | 'dodge_counter' | 'chain_attack' | 'counter_strike' | null;
  damagePopups?: ZzzDamagePopup[];
  wipeoutActive?: boolean;
  announcement: string | null;
  muted: boolean;
  loadingProgress: number;
  loadingLabel: string;
  modelsReady: boolean;
  skinLoading: boolean;
  // Punishing: Gray Raven Combat Systems
  signalOrbs: SignalOrb[];
  dodgeGauge: number;
  maxDodgeGauge: number;
  matrixActive: boolean;
  matrixTimer: number;
  matrixDuration: number;
  matrixCooldown: number;
  matrixPingAvailable: boolean;
  coreStep: number;
  swordWaves: number;
  maxSwordWaves: number;
  blueBuffActive: boolean;
  qteRedReady: boolean;
  qteRedTimer: number;
  qteYellowReady: boolean;
  qteYellowTimer: number;
}

export interface EndRunSnapshot {
  victory: boolean;
  sectorName: string;
  score: number;
  bestScore: number;
  kills: number;
  maxCombo: number;
  parryCount: number;
  elapsedSec: number;
  waveReached: number;
  totalWaves: number;
  bossHpPercent: number | null;
  rank: 'S' | 'A' | 'B' | 'C';
}
