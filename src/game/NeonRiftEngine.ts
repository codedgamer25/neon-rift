import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { buildSectorArena, type BuiltArena } from './arenaBuilder';
import { gameAudio } from './audio';
import {
  ACTION_INPUT_BUFFER_SEC,
  AI_DIFFICULTY_PROFILES,
  AIR_JUGGLE_HANG_VY,
  AttackTokenPool,
  COMBAT_GODS_AIR_COMBO,
  COMBAT_GODS_GROUND_SLAM,
  COMBAT_GODS_METER_SPECIALS,
  COMBAT_GODS_SPECIALS,
  COMBAT_GODS_SWORD_SPECIALS,
  GROUND_SLAM_DIVE_VY,
  GROUNDED_ENEMY_GRAVITY,
  GUARD_BREAK_STUN_SEC,
  GUARD_RECOIL_DURATION_SEC,
  LAUNCHER_PLAYER_VY,
  MAX_AIR_DASHES,
  MAX_ENERGY,
  MAX_GUARD_METER,
  MICRO_WEAVE_DURATION,
  OPERATIVE_SKINS,
  SECTORS,
  SPECIAL_METER_COST,
  SWORD_WAVE_SPEC,
  ZZZ_POCKET_STANDOFF,
  advanceCounterChain,
  applyPlayerZzzDazeHit,
  applyZzzDazeHit,
  checkTimingBasedDisarm,
  classifyStrikeAnatomyZone,
  computeAirJuggleSuspension,
  computeAttackTelegraphProfile,
  computeBarrelBlast,
  computeBladeMotionWarp,
  computeCombatGodsHitstop,
  computeCounterParryDazeShred,
  computeDashGlideSpeed,
  computeDashThroughTrajectory,
  computeDirectionalKnockback,
  computeHandToHandMotionWarp,
  computeHitReactionAnatomy,
  computeHitstopReleaseTimeScale,
  computePlayerIncomingDaze,
  computeRhythmicHitstop,
  computeScoreRank,
  computeZzzComboContainment,
  consumeBufferedAction,
  consumeQte,
  consumeSwordWave,
  createActionInputBuffer,
  createDisarmedWeaponBody,
  createInitialAirborneState,
  createInitialComboState,
  createInitialCounterChainState,
  createInitialGuardDefenseState,
  createInitialMicroWeaveState,
  createInitialPgrState,
  createInitialRivalCombatState,
  createInitialSprintLocomotion,
  decideRivalCombatAction,
  executeDashCancel,
  getActiveStrikeLimbs,
  grantOrbOnBasicHit,
  isEnemyInCounterParryWindow,
  isMicroWeaveInvulnerable,
  normalizeAngle,
  openCounterChainWindow,
  pingSignalOrb,
  PLAYER_ZZZ_STAGGER_DURATION_SEC,
  queueBufferedAction,
  recordPlayerAttackForAiRead,
  resetAirborneStateOnLanding,
  resolveArenaWallBounce,
  resolveGuardDefenseHit,
  resolveRivalDefense,
  resolveSwordBladeClash,
  SPRINT_SKID_DURATION,
  stepActionInputBuffer,
  stepComboState,
  stepCounterChainWindow,
  stepDisarmedWeaponPhysics,
  stepGroundedEnemyKnockback,
  stepGuardDefenseState,
  stepMicroWeave,
  stepPgrState,
  stepPlayerDazeState,
  stepSprintLocomotion,
  testLimbCapsuleHit,
  triggerAttack,
  triggerMicroWeave,
  tryResolvePerfectSlip,
  tryTriggerAirDash,
  tryTriggerMeterSpecial,
  type ActionInputBuffer,
  type AirborneCombatState,
  type CombatGodsHitstopTier,
  type CounterChainState,
  type DisarmedWeaponBody,
  type DisarmTriggerReason,
  type GuardDefenseState,
  type HitAnatomyZone,
  type HitReactionAnatomyProfile,
  type LimbHitboxCapsule,
  type MicroWeaveState,
  type RivalCombatState,
  type SprintLocomotionState,
  type StrikeLimb,
  type TargetBodyCapsule,
  type Vec3,
  type ZzzDazeState,
} from './combatLogic';
import { LocomotionFx } from './locomotionFx';
import {
  applyAdditiveEnemyHitAnatomy,
  applyKatanaCombatPose,
  createRaikiriKatana,
  playActorAnim,
  setActorHitFlash,
  sharedModelCatalog,
  type KatanaPoseInput,
  type SpawnedActorModel,
} from './modelCatalog';
import type {
  AiDifficulty,
  AttackSpec,
  CombatStyle,
  ComboMachineState,
  EndRunSnapshot,
  EnemyArchetype,
  GameState,
  HudSnapshot,
  OperativeSkinId,
  PgrCombatState,
  QteSlot,
  SectorId,
  SpecialMoveKind,
  ZzzDamagePopup,
} from './types';
import { VfxPool } from './vfxPool';

interface WorldDamagePopup extends ZzzDamagePopup {
  wx: number;
  wy: number;
  wz: number;
  vy: number;
}

interface EnemyEntity {
  id: string;
  archetype: EnemyArchetype;
  isBoss: boolean;
  isDummy: boolean;
  model: SpawnedActorModel;
  shadow: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  telegraphMat: THREE.ShaderMaterial;
  laserLine: THREE.Line | null;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  radius: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  armorBrokenTimer: number;
  daze: number;
  maxDaze: number;
  staggerTimer: number;
  hitstopShakeTimer: number;
  telegraphFlash: 'gold' | 'red' | null;
  speed: number;
  damage: number;
  state: 'approach' | 'strafe' | 'windup' | 'attack' | 'recover' | 'stunned' | 'ko';
  stateTimer: number;
  attackCooldown: number;
  hitFlash: number;
  koTimer: number;
  hitThisSwingId: number;
  orbitDir: number;
  hoverHeight: number;
  phase: number;
  bossPatternIdx: number;
  telegraphLabel: string | null;
  wallBounceCount: number;
  rivalState?: RivalCombatState;
  prevLimbEnds?: Map<StrikeLimb, Vec3>;
  rivalWhooshBeatsFired?: number;
  prevYaw?: number;
  turnBank?: number;
  strideDustDist?: number;
  skidDustDist?: number;
  hitAnatomy?: {
    zone: HitAnatomyZone;
    sideSign: -1 | 0 | 1;
    force: number;
    localDirX: number;
    localDirZ: number;
    timer: number;
    duration: number;
    isKo: boolean;
  };
}

interface Projectile {
  active: boolean;
  fromPlayer: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  life: number;
  radius: number;
}

interface PlayerSwordWave {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  damage: number;
  life: number;
  maxLife: number;
  hitEnemyIds: Set<string>;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onEndRun: (snapshot: EndRunSnapshot) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const BEST_SCORE_KEY = 'neon_rift_3d_best_score_v1';

const ZZZ_SHIELD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// ZZZ Tactical Hex-Sigil Parry Crest Shader (transparent interior, crisp ink rim + chevron sigil)
const ZZZ_SHIELD_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    // Regular hexagon SDF
    float hexD = max(abs(p.x) * 0.8660254 + abs(p.y) * 0.5, abs(p.y));
    if (hexD > 0.96) discard;

    // Crisp outer hex ring with dark ink rim
    float outerRing = step(0.76, hexD) * (1.0 - step(0.94, hexD));
    float outerInk = step(0.90, hexD) + (1.0 - step(0.80, hexD)) * outerRing;

    // Secondary segmented inner hex ring rotating via angle
    float ang = atan(p.y, p.x);
    float segGap = step(0.25, abs(sin(ang * 3.0 + uTime * 3.5)));
    float innerHex = step(0.56, hexD) * (1.0 - step(0.65, hexD)) * segGap;

    // Central ZZZ V-chevron & cross-tick sigil
    float chevDist = abs(p.y + abs(p.x) * 0.65 - 0.12);
    float chev = step(chevDist, 0.065) * step(abs(p.x), 0.44);
    float crossD = pow(abs(p.x * 1.4), 0.52) + pow(abs(p.y * 1.4), 0.52);
    float centerStar = 1.0 - step(0.42, crossD);

    float shape = max(max(outerRing, innerHex), max(chev, centerStar));
    if (shape < 0.5) discard;

    vec3 inkCol = vec3(0.025, 0.035, 0.08);
    vec3 col = mix(uColor * 1.38, vec3(1.65), clamp(centerStar + chev * 0.7, 0.0, 1.0));
    col = mix(col, inkCol, clamp(outerInk * 0.85, 0.0, 1.0));

    gl_FragColor = vec4(col, clamp(uOpacity, 0.0, 0.92));
  }
`;

const ZZZ_WAVE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// ZZZ Ink-Bordered Crescent Projectile Blade Shader
const ZZZ_WAVE_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorEdge;

  void main() {
    float u = vUv.x;
    float v = vUv.y;
    float taper = pow(max(sin(clamp(u, 0.0, 1.0) * 3.14159265), 0.0), 0.48);
    float distFromRibbon = abs(v - 0.62) / max(0.08, 0.42 * taper);
    if (distFromRibbon > 1.0) discard;

    float inkEdge = step(0.76, distFromRibbon);
    float razorWhite = step(0.68, v) * step(distFromRibbon, 0.76);
    float streakCut = step(0.88, sin(v * 28.0 - uTime * 18.0));

    vec3 inkCol = vec3(0.025, 0.035, 0.075);
    vec3 col = mix(uColorEdge * 1.4, vec3(1.6), clamp(razorWhite + streakCut * 0.5, 0.0, 1.0));
    col = mix(col, inkCol, inkEdge);

    gl_FragColor = vec4(col, clamp(uOpacity, 0.0, 0.96));
  }
`;

const ZZZ_TELEGRAPH_RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Wuthering Waves + ZZZ Converging Stencil Ground Telegraph Ring
const ZZZ_TELEGRAPH_RING_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0 || r < 0.48) discard;

    float ang = atan(p.y, p.x);
    float seg = step(0.22, abs(sin(ang * 3.0 + uTime * 2.4)));
    float outerBand = step(0.76, r) * (1.0 - step(0.95, r)) * seg;
    float innerTick = step(0.84, cos(ang * 18.0 - uTime * 4.0)) * step(0.58, r) * (1.0 - step(0.74, r));
    float convR = mix(0.56, 0.96, 1.0 - fract(uTime * 1.65));
    float convBand = smoothstep(0.036, 0.008, abs(r - convR));

    if (outerBand < 0.5 && innerTick < 0.5 && convBand < 0.25) discard;

    float rim = step(0.90, r) + (1.0 - step(0.80, r)) * outerBand;
    vec3 col = mix(uColor * 1.30, vec3(0.03, 0.04, 0.08), clamp(rim * 0.58 - convBand * 0.45, 0.0, 1.0));
    col += uColor * convBand * 0.45;
    gl_FragColor = vec4(col, uOpacity);
  }
`;

export class NeonRiftEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly composer: EffectComposer | null = null;
  private readonly bloomPass: UnrealBloomPass | null = null;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly catalog = sharedModelCatalog;
  private readonly vfx = new VfxPool();
  private readonly locomotionFx = new LocomotionFx();
  private readonly tokenPool = new AttackTokenPool(2);
  private readonly shadowTex: THREE.CanvasTexture;
  private readonly shadowGeo: THREE.CircleGeometry;
  private readonly telegraphGeo: THREE.PlaneGeometry;

  private arena: BuiltArena | null = null;
  private playerModel: SpawnedActorModel | null = null;
  private playerShadow: THREE.Mesh;
  private guardShieldMesh: THREE.Mesh;
  private guardShieldMat: THREE.ShaderMaterial;

  private gameState: GameState = 'title';
  private sectorId: SectorId = 'neon_city';
  private skinId: OperativeSkinId = 'raikiri';
  private skinLoading = false;
  private skinLoadReqId = 0;
  private modelsReady = false;
  private loadingProgress = 0;
  private loadingLabel = 'Initializing 3D GLB assets…';

  // Player state
  private px = 0;
  private py = 0;
  private pz = 9;
  private pvx = 0;
  private pvy = 0;
  private pvz = 0;
  private pyaw = Math.PI; // Facing toward -Z landmark & enemies
  private prevYaw = Math.PI;
  private turnTilt = 0;
  private pHp = 120;
  private pMaxHp = 120;
  private pEnergy = 30;
  private grounded = true;
  private jumpsRemaining = 2;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private dashTimer = 0;
  private readonly dashDuration = 0.28;
  private dashDirX = 0;
  private dashDirZ = 1;
  private dashLocalX = 0;
  private dashLocalZ = 1;
  private dashCooldown = 0;
  private invulnTimer = 0;
  private playerHitFlash = 0;
  private squashX = 1;
  private squashY = 1;
  private isGuarding = false;
  private guardElapsed = 0;
  private parryFlashTimer = 0;
  private readonly parryPoseDuration = 0.32;

  // Fluid transition & reactive animation timers
  private zanshinTimer = 0;
  private readonly zanshinDuration = 0.68;
  private lastFinishedAttackId: string | undefined = undefined;
  private wasAttacking = false;
  private prevActiveAttackId: string | undefined = undefined;
  private landingTimer = 0;
  private readonly landingDuration = 0.28;
  private landingImpact = 0.75;
  private runStopTimer = 0;
  private readonly runStopDuration = SPRINT_SKID_DURATION;
  private prevHorizSpeed = 0;
  private sprintLocomotion: SprintLocomotionState = createInitialSprintLocomotion(Math.PI);
  private burstOffRatio = 0;
  private sprintTrailIntensity = 0;
  private isPeakSprinting = false;
  private skidDustCooldown = 0;
  private bankDustCooldown = 0;
  private airFlipTimer = 0;
  private readonly airFlipDuration = 0.38;
  private hitReactionTimer = 0;
  private readonly hitReactionDuration = 0.24;

  private comboState: ComboMachineState = createInitialComboState();
  private pgr: PgrCombatState = createInitialPgrState();
  private swingCounter = 0;
  private pendingFlurryBeats: Array<{ delay: number; fn: () => void }> = [];
  private readonly baseFov = 46;
  private fovPunch = 0;
  private lockedTargetId: string | null = null;
  private dodgeCounterWindow = 0;
  private chainAttackWindow = 0;
  private chainAttackTargetId: string | null = null;
  private combatStyle: CombatStyle = 'hand_to_hand';
  private counterWindow = 0;
  private wallBounceCount = 0;
  private dashCancelCount = 0;
  private playerKnockbackTimer = 0;
  private playerWallBounceCount = 0;
  private camKickX = 0;
  private camKickY = 0;
  private camKickZ = 0;
  private camRoll = 0;

  // Combat Gods Defensive Mechanics (reactive guard + pushback/guard-break, micro-weave slip, 3-hit counter chain)
  private guardDefense: GuardDefenseState = createInitialGuardDefenseState();
  private microWeave: MicroWeaveState = createInitialMicroWeaveState();
  private counterChain: CounterChainState = createInitialCounterChainState();
  private guardPushbackTimer = 0;
  private weaveDirX = 0;
  private weaveDirZ = 0;
  private guardBlockedHits = 0;
  private playerGuardHoldTimer = 0;
  private playerDaze: ZzzDazeState = { daze: 0, maxDaze: 100, staggerTimer: 0 };
  private playerDazeDecayDelay = 0;

  // Combat Gods Airborne Combat, Real-Time Meter Specials & Scalable AI Difficulty
  private aiDifficulty: AiDifficulty = 'combat_god';
  private airborne: AirborneCombatState = createInitialAirborneState();
  private specialsUsedCount = 0;
  private dashThroughTarget: {
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
    postYaw: number;
    piercedIds: Set<string>;
  } | null = null;

  // Combat Gods Swordplay Biomechanics, Sparking Blade Clashes & Dynamic 3D Disarmament Physics
  private playerArmed = true;
  private bladeClashCount = 0;
  private bladeClashCooldown = 0;
  private disarmCount = 0;
  private disarmedWeaponIdCounter = 0;
  private droppedWeapons: Array<{ body: DisarmedWeaponBody; mesh: THREE.Group }> = [];
  private readonly rivalBladeHiltWorld = new THREE.Vector3();
  private readonly rivalBladeTipWorld = new THREE.Vector3();

  // Bone-accurate hand/foot hitbox tracking & telemetry
  private playerAttackBeatsFired = 0;
  private playerPrevLimbEnds = new Map<StrikeLimb, Vec3>();
  private readonly boneVecA = new THREE.Vector3();
  private readonly boneVecB = new THREE.Vector3();
  private readonly boneDir = new THREE.Vector3();
  private telemetry = {
    playerAttacks: 0,
    playerWhooshes: 0,
    playerHits: 0,
    lastPlayerHitDist: 0,
    lastPlayerHitLimb: '' as string,
    rivalAttacks: 0,
    rivalWhooshes: 0,
    rivalHits: 0,
    lastRivalHitDist: 0,
    lastRivalHitLimb: '' as string,
  };
  private hitAnatomyStats = {
    totalLocalizedHits: 0,
    lastZone: '' as string,
    lastSideSign: 0,
    lastForce: 0,
    lastHeadPitch: 0,
    lastSpineLean: 0,
    lastSpineTwist: 0,
    lastComShift: 0,
    lastRagdollBlend: 0,
    zonesSeen: new Set<string>(),
  };
  private knockbackPhysicsStats = {
    groundedHitsCount: 0,
    skidDustEmitted: 0,
    maxTargetYOnStandardHit: 0,
    koCollapsesCount: 0,
    wallBouncesGroundedCount: 0,
  };

  // Combat & Wave metrics
  private wave = 1;
  private waveClearDelay = 0;
  private score = 0;
  private bestScore = 0;
  private comboCount = 0;
  private maxCombo = 0;
  private comboDecayTimer = 0;
  private lastMoveName = '';
  private lastMoveJp = '';
  private parryCount = 0;
  private kills = 0;
  private elapsedSec = 0;
  private hitstopTimer = 0;
  private hitstopReleaseTimer = 0;
  private hitstopReleaseDuration = 0;
  private hitstopReleaseStartScale = 1.0;
  private actionBuffer: ActionInputBuffer = createActionInputBuffer();
  private trauma = 0;
  private animeFlash = 0;
  private animeFlashColor = '#c254ff';
  private titlePetalTimer = 0;
  private announcement: string | null = null;
  private announcementTimer = 0;
  private defeatBeatTimer = 0;
  private pendingDefeat = false;

  // Dojo DPS tracker
  private dojoDamageEvents: Array<{ t: number; dmg: number }> = [];

  // ZZZ 3D-Projected Floating Comic Damage Popups & WIPEOUT Finisher Cam
  private damagePopups: WorldDamagePopup[] = [];
  private damagePopupIdCounter = 0;
  private wipeoutTimer = 0;
  private readonly projScratchVec = new THREE.Vector3();

  // Entities
  private enemies: EnemyEntity[] = [];
  private enemyIdCounter = 0;
  private readonly projectiles: Projectile[] = [];
  private readonly swordWaves3d: PlayerSwordWave[] = [];

  // Camera tracking (pre-allocated scratch vectors)
  private readonly camPos = new THREE.Vector3(0, 8.5, 19);
  private readonly camLook = new THREE.Vector3(0, 1.5, 0);
  private readonly desiredCamPos = new THREE.Vector3();
  private readonly desiredCamLook = new THREE.Vector3();
  private readonly scratchVec = new THREE.Vector3();
  private readonly bladeHiltWorld = new THREE.Vector3();
  private readonly bladeTipWorld = new THREE.Vector3();
  private readonly fistTrailA = new THREE.Vector3();
  private readonly fistTrailB = new THREE.Vector3();
  private readonly lightningStartWorld = new THREE.Vector3();
  private readonly lightningEndWorld = new THREE.Vector3();
  private titleOrbitAngle = 0.42;

  // Input tracking
  private readonly keysHeld = new Set<string>();
  private hudThrottleTimer = 0;

  // Loop management
  private disposed = false;
  private frameId = 0;
  private lastTimeMs = performance.now();
  private readonly resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    try {
      const saved = Number(window.localStorage.getItem(BEST_SCORE_KEY) || '0');
      if (Number.isFinite(saved) && saved > 0) this.bestScore = saved;
    } catch {
      // Ignore storage access errors in private iframes
    }

    // 1. Renderer setup with modern ACESFilmic pipeline & software-WebGL guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Camera & Studio RoomEnvironment reflections
    this.scene = new THREE.Scene();
    const initSector = SECTORS[this.sectorId];
    this.scene.background = new THREE.Color(initSector.skyHex);
    this.scene.fog = new THREE.FogExp2(initSector.fogHex, initSector.fogDensity);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.25, 280);
    this.camera.position.copy(this.camPos);

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.42,
        0.35,
        0.82,
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // 3. Warm/Cool 3-Point Studio Lighting Rig calibrated for ZZZ NPR cel-shading contrast
    this.hemiLight = new THREE.HemisphereLight(
      initSector.hemiSkyHex,
      initSector.hemiGroundHex,
      1.05,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(initSector.keyLightHex, 2.25);
    this.keyLight.position.set(16, 28, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    this.keyLight.shadow.camera.left = -28;
    this.keyLight.shadow.camera.right = 28;
    this.keyLight.shadow.camera.top = 28;
    this.keyLight.shadow.camera.bottom = -28;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x22e5ff, 1.45);
    this.rimLight.position.set(-18, 14, -22);
    this.scene.add(this.rimLight);

    // 4. Shared Contact Shadow & Telegraph Geometries
    this.shadowTex = createContactShadowTexture();
    this.shadowGeo = new THREE.CircleGeometry(1, 20);
    this.shadowGeo.rotateX(-Math.PI * 0.5);

    this.telegraphGeo = new THREE.PlaneGeometry(2.0, 2.0);
    this.telegraphGeo.rotateX(-Math.PI * 0.5);

    this.playerShadow = new THREE.Mesh(
      this.shadowGeo,
      new THREE.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    this.playerShadow.scale.setScalar(0.95);
    this.playerShadow.position.y = 0.015;
    this.scene.add(this.playerShadow);

    // ZZZ Tactical Chevron Defensive Assist Barrier Arc around player
    this.guardShieldMat = new THREE.ShaderMaterial({
      vertexShader: ZZZ_SHIELD_VERT,
      fragmentShader: ZZZ_SHIELD_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(0x22e5ff) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
    });
    this.guardShieldMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55),
      this.guardShieldMat,
    );
    this.guardShieldMesh.visible = false;
    this.scene.add(this.guardShieldMesh);

    // Pooled 3D Piercing ZZZ Ink-Bordered Crescent Sword Waves
    const swGeo = new THREE.RingGeometry(1.05, 2.4, 28, 1, -Math.PI * 0.44, Math.PI * 0.88);
    swGeo.rotateX(-Math.PI * 0.5);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: ZZZ_WAVE_VERT,
        fragmentShader: ZZZ_WAVE_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uColorEdge: { value: new THREE.Color(0xff2f7a) },
        },
        transparent: true,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(swGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.swordWaves3d.push({
        active: false,
        mesh,
        mat,
        x: 0,
        y: 1.2,
        z: 0,
        vx: 0,
        vz: 0,
        yaw: 0,
        damage: 62,
        life: 0,
        maxLife: 0.75,
        hitEnemyIds: new Set(),
      });
    }

    // 5. Pooled Projectiles
    const projGeo = new THREE.SphereGeometry(0.28, 10, 10);
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xff3fb4 });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        fromPlayer: false,
        mesh,
        mat,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        damage: 14,
        life: 0,
        radius: 0.42,
      });
    }

    this.scene.add(this.vfx.group);
    this.scene.add(this.locomotionFx.group);

    // 6. Bind listeners & ResizeObserver
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // 7. Load all 8 real GLB models asynchronously, then build showcase scene
    void this.initAssets();
    this.scheduleNextFrame();
  }

  private async initAssets(): Promise<void> {
    await this.catalog.loadAll((ratio, label) => {
      this.loadingProgress = ratio;
      this.loadingLabel = `Loaded ${label}`;
      this.emitHud();
    });
    if (this.disposed) return;

    this.modelsReady = true;
    this.loadingProgress = 1;
    this.loadingLabel = 'All 3D GLB assets ready';

    this.rebuildArena();
    this.rebuildPlayerModel();
    this.spawnTitleShowcaseDrones();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    const params = new URLSearchParams(window.location.search);
    const diffParam = params.get('difficulty') as AiDifficulty | null;
    if (diffParam && diffParam in AI_DIFFICULTY_PROFILES) {
      this.aiDifficulty = diffParam;
    }
    const sectorParam = params.get('sector') as SectorId | null;
    if (sectorParam && sectorParam in SECTORS) {
      this.sectorId = sectorParam;
    }
    if (params.get('autostart') === '1') {
      void this.startSector(this.sectorId);
    } else {
      this.setBodyState('title');
      this.emitHud();
    }

    // Silently prefetch the flagship anime VRM operative in the background
    void this.catalog.loadVrm('vita');

    // Expose deterministic debug hooks for automated browser verification
    const win = window as unknown as Record<string, unknown>;
    win.__DEBUG_SET_AI_DIFFICULTY__ = (diff: AiDifficulty) => {
      this.setAiDifficulty(diff);
      return this.aiDifficulty;
    };
    win.__DEBUG_SET_COMBAT_STYLE__ = (style: CombatStyle) => {
      if (style === 'weapon') {
        this.playerArmed = true;
      }
      this.combatStyle = style;
      this.emitHud();
      return this.combatStyle;
    };
    win.__DEBUG_TRIGGER_DISARM__ = (target: 'player' | 'rival' = 'rival', reason: DisarmTriggerReason = 'parry_counter_disarm') => {
      if (target === 'player') {
        return this.disarmPlayer(-Math.sin(this.pyaw), -Math.cos(this.pyaw), reason);
      }
      const rival = this.enemies.find((e) => e.state !== 'ko' && e.rivalState);
      if (rival) {
        return this.disarmRival(rival, Math.sin(this.pyaw), Math.cos(this.pyaw), reason);
      }
      return false;
    };
    win.__DEBUG_TRIGGER_BLADE_CLASH__ = () => {
      const rival = this.enemies.find((e) => e.state !== 'ko' && e.rivalState);
      if (!rival || !rival.rivalState) return false;
      this.playerArmed = true;
      this.combatStyle = 'weapon';
      rival.rivalState.isArmed = true;
      const dx = rival.x - this.px;
      const dz = rival.z - this.pz;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const dirX = dx / dist;
      const dirZ = dz / dist;
      // Place rival in blade clash reach if too far
      if (dist > 2.3) {
        rival.x = this.px + dirX * 1.95;
        rival.z = this.pz + dirZ * 1.95;
      }
      this.handleAttackInput('light');
      rival.rivalState.activeSpec = COMBAT_GODS_SWORD_SPECIALS.dash_strike;
      rival.rivalState.attackTimer = 0.08;
      this.bladeClashCooldown = 0;
      return this.tryResolveActiveBladeClash(rival);
    };
  }

  private setBodyState(state: GameState): void {
    this.gameState = state;
    document.body.dataset.state = state;
  }

  getSectorId(): SectorId {
    return this.sectorId;
  }

  getAiDifficulty(): AiDifficulty {
    return this.aiDifficulty;
  }

  setAiDifficulty(diff: AiDifficulty): void {
    if (!(diff in AI_DIFFICULTY_PROFILES)) return;
    this.aiDifficulty = diff;
    const profile = AI_DIFFICULTY_PROFILES[diff];
    if (this.gameState === 'playing') {
      this.showAnnouncement(`OPPONENT AI: ${profile.label}`, 1.4);
    }
    this.emitHud();
  }

  cycleAiDifficulty(): AiDifficulty {
    const order: AiDifficulty[] = ['rookie', 'challenger', 'master', 'combat_god'];
    const idx = order.indexOf(this.aiDifficulty);
    const next = order[(idx + 1) % order.length];
    this.setAiDifficulty(next);
    return next;
  }

  setSectorPreview(sectorId: SectorId): void {
    if (this.sectorId === sectorId) return;
    this.sectorId = sectorId;
    if (this.modelsReady) {
      this.rebuildArena();
      if (this.gameState === 'title') {
        this.spawnTitleShowcaseDrones();
      }
    }
    this.emitHud();
  }

  setOperativeSkin(skinId: OperativeSkinId): void {
    if (this.skinId === skinId && !this.skinLoading) return;
    this.skinId = skinId;
    const reqId = ++this.skinLoadReqId;
    const skin = OPERATIVE_SKINS[this.skinId];

    if (skin.isVrm && skin.vrmKey && !this.catalog.hasVrm(skin.vrmKey)) {
      this.skinLoading = true;
      this.emitHud();
      const vrmKey = skin.vrmKey;
      void this.catalog.loadVrm(vrmKey).then(() => {
        if (this.disposed || this.skinLoadReqId !== reqId) return;
        this.skinLoading = false;
        if (this.modelsReady) {
          this.rebuildPlayerModel();
          if (this.gameState === 'title') {
            this.vfx.spawnZzzShards(this.px, this.py + 0.9, this.pz, 12, skin.bladeColorHex, {
              speed: 2.8,
              radius: 1.4,
              scale: 0.78,
              life: 0.9,
              tickRatio: 0.4,
              inkRatio: 0.15,
              floatUp: true,
            });
          }
        }
        this.emitHud();
      });
      return;
    }

    this.skinLoading = false;
    if (this.modelsReady) {
      this.rebuildPlayerModel();
      if (this.gameState === 'title') {
        this.vfx.spawnZzzShards(this.px, this.py + 0.9, this.pz, 12, skin.bladeColorHex, {
          speed: 2.8,
          radius: 1.4,
          scale: 0.78,
          life: 0.9,
          tickRatio: 0.4,
          inkRatio: 0.15,
          floatUp: true,
        });
      }
    }
    this.emitHud();
  }

  toggleMute(): void {
    gameAudio.toggleMute();
    this.emitHud();
  }

  async startSector(sectorId?: SectorId): Promise<void> {
    gameAudio.unlock();
    if (sectorId) {
      this.sectorId = sectorId;
    }
    if (!this.modelsReady) return;

    const activeSkin = OPERATIVE_SKINS[this.skinId];
    if (activeSkin.isVrm && activeSkin.vrmKey && !this.catalog.hasVrm(activeSkin.vrmKey)) {
      const reqId = ++this.skinLoadReqId;
      this.skinLoading = true;
      this.emitHud();
      await this.catalog.loadVrm(activeSkin.vrmKey);
      if (this.disposed || this.skinLoadReqId !== reqId) return;
      this.skinLoading = false;
    }

    // Clear any focused button so Space/Enter never re-triggers UI
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    this.keysHeld.clear();
    this.rebuildArena();
    this.rebuildPlayerModel();
    this.clearEnemies();
    this.clearProjectiles();
    this.clearDroppedWeapons();
    this.vfx.clear();
    this.locomotionFx.clear();
    this.tokenPool.clear();

    const sector = SECTORS[this.sectorId];
    this.playerArmed = true;
    this.bladeClashCount = 0;
    this.bladeClashCooldown = 0;
    this.disarmCount = 0;
    if (sector.isDuel) {
      this.combatStyle = 'weapon';
    }
    this.px = 0;
    this.py = 0;
    this.pz = sector.isDuel ? 4.2 : sector.isPractice ? 3.8 : 5.4;
    this.pvx = 0;
    this.pvy = 0;
    this.pvz = 0;
    this.pyaw = Math.PI; // Face forward toward enemies & spire landmark
    this.prevYaw = Math.PI;
    this.turnTilt = 0;
    this.sprintLocomotion = createInitialSprintLocomotion(Math.PI);
    this.burstOffRatio = 0;
    this.sprintTrailIntensity = 0;
    this.isPeakSprinting = false;
    this.skidDustCooldown = 0;
    this.bankDustCooldown = 0;
    this.pMaxHp = 120;
    this.pHp = this.pMaxHp;
    this.pEnergy = sector.isPractice || sector.isDuel ? 100 : 45;
    this.grounded = true;
    this.jumpsRemaining = 2;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 0.6;
    this.playerHitFlash = 0;
    this.isGuarding = false;
    this.guardElapsed = 0;
    this.parryFlashTimer = 0;
    this.zanshinTimer = 0;
    this.lastFinishedAttackId = undefined;
    this.wasAttacking = false;
    this.prevActiveAttackId = undefined;
    this.landingTimer = 0;
    this.landingImpact = 0.75;
    this.runStopTimer = 0;
    this.prevHorizSpeed = 0;
    this.airFlipTimer = 0;
    this.hitReactionTimer = 0;
    this.comboState = createInitialComboState();
    this.pgr = createInitialPgrState(
      sector.isPractice
        ? ['blue', 'blue', 'blue', 'red', 'red', 'red', 'yellow', 'yellow']
        : ['blue', 'blue', 'blue', 'red', 'red', 'yellow'],
    );
    this.clearSwordWaves3D();
    this.pendingFlurryBeats = [];
    this.fovPunch = 0;
    this.lockedTargetId = null;
    this.dodgeCounterWindow = 0;
    this.chainAttackWindow = 0;
    this.chainAttackTargetId = null;
    this.counterWindow = 0;
    this.wallBounceCount = 0;
    this.dashCancelCount = 0;
    this.playerKnockbackTimer = 0;
    this.playerWallBounceCount = 0;
    this.camKickX = 0;
    this.camKickY = 0;
    this.camKickZ = 0;
    this.camRoll = 0;
    this.guardDefense = createInitialGuardDefenseState();
    this.microWeave = createInitialMicroWeaveState();
    this.counterChain = createInitialCounterChainState();
    this.guardPushbackTimer = 0;
    this.weaveDirX = 0;
    this.weaveDirZ = 0;
    this.guardBlockedHits = 0;
    this.airborne = createInitialAirborneState();
    this.specialsUsedCount = 0;
    this.dashThroughTarget = null;
    this.hitAnatomyStats.totalLocalizedHits = 0;
    this.hitAnatomyStats.lastZone = '';
    this.hitAnatomyStats.lastSideSign = 0;
    this.hitAnatomyStats.lastForce = 0;
    this.hitAnatomyStats.lastHeadPitch = 0;
    this.hitAnatomyStats.lastSpineLean = 0;
    this.hitAnatomyStats.lastSpineTwist = 0;
    this.hitAnatomyStats.lastComShift = 0;
    this.hitAnatomyStats.lastRagdollBlend = 0;
    this.hitAnatomyStats.zonesSeen.clear();
    this.knockbackPhysicsStats.groundedHitsCount = 0;
    this.knockbackPhysicsStats.skidDustEmitted = 0;
    this.knockbackPhysicsStats.maxTargetYOnStandardHit = 0;
    this.knockbackPhysicsStats.koCollapsesCount = 0;
    this.knockbackPhysicsStats.wallBouncesGroundedCount = 0;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();

    this.wave = 1;
    this.waveClearDelay = 0;
    this.score = 0;
    this.comboCount = 0;
    this.maxCombo = 0;
    this.comboDecayTimer = 0;
    this.lastMoveName = '';
    this.lastMoveJp = '';
    this.parryCount = 0;
    this.kills = 0;
    this.elapsedSec = 0;
    this.hitstopTimer = 0;
    this.hitstopReleaseTimer = 0;
    this.hitstopReleaseDuration = 0;
    this.hitstopReleaseStartScale = 1.0;
    this.actionBuffer = createActionInputBuffer();
    this.trauma = 0;
    this.animeFlash = 0;
    this.pendingDefeat = false;
    this.defeatBeatTimer = 0;
    this.playerDaze = { daze: 0, maxDaze: 100, staggerTimer: 0 };
    this.playerDazeDecayDelay = 0;
    this.dojoDamageEvents = [];
    this.damagePopups = [];
    this.wipeoutTimer = 0;

    // Snap gameplay camera cleanly behind player facing landmark & incoming wave
    this.camPos.set(this.px, this.py + 5.2, this.pz + 10.6);
    this.camLook.set(this.px, this.py + 1.8, this.pz - 6.5);

    this.setBodyState('playing');
    this.spawnWave(1);
    this.showAnnouncement(
      sector.isDuel
        ? '1V1 MARTIAL DUEL · KAZE-ZERO READY — FIGHT!'
        : sector.isPractice
          ? 'TRAINING DOJO · COMBAT GODS MARTIAL ARTS'
          : `${sector.code} · ${sector.name} — WAVE 1`,
      2.4,
    );
    this.emitHud();
  }

  toggleCombatStyle(): void {
    if (this.playerDaze.staggerTimer > 0) return;
    // If disarmed and a dropped blade is nearby on the floor, pressing [C] re-equips the fallen blade!
    if (!this.playerArmed) {
      if (this.tryPickupDroppedWeapon()) {
        return;
      }
      // Allow re-drawing backup blade on explicit [C] toggle in practice/duel
      this.playerArmed = true;
      this.combatStyle = 'weapon';
      gameAudio.playSlash(1);
      this.showAnnouncement('BLADE RE-EQUIPPED · SWORDPLAY ARTS [C]', 1.5);
      this.emitHud();
      return;
    }

    this.combatStyle = this.combatStyle === 'hand_to_hand' ? 'weapon' : 'hand_to_hand';
    this.comboState.activeAttack = null;
    this.comboState.step = 0;
    this.comboState.cooldownTimer = 0;
    this.comboState.bufferedKind = null;
    this.vfx.clearBladeTrail();
    if (this.combatStyle === 'hand_to_hand') {
      gameAudio.playDashCancel();
      this.showAnnouncement('STANCE: COMBAT GODS · BARE-HANDED ARTS [C]', 1.6);
    } else {
      gameAudio.playSlash(1);
      this.showAnnouncement('STANCE: COMBAT GODS · SWORDPLAY ARTS [C]', 1.6);
    }
    this.emitHud();
  }

  pauseGame(): void {
    if (this.gameState !== 'playing') return;
    this.keysHeld.clear();
    this.isGuarding = false;
    this.setBodyState('paused');
    this.emitHud();
  }

  resumeGame(): void {
    if (this.gameState !== 'paused') return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.keysHeld.clear();
    this.lastTimeMs = performance.now();
    this.setBodyState('playing');
    this.emitHud();
  }

  returnToTitle(): void {
    this.keysHeld.clear();
    this.isGuarding = false;
    this.pendingFlurryBeats = [];
    this.damagePopups = [];
    this.wipeoutTimer = 0;
    this.fovPunch = 0;
    this.animeFlash = 0;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.clearEnemies();
    this.clearProjectiles();
    this.clearDroppedWeapons();
    this.vfx.clear();
    this.px = 0;
    this.py = 0;
    this.pz = 0;
    this.pyaw = 0;
    if (this.modelsReady) {
      this.rebuildArena();
      this.rebuildPlayerModel();
      this.spawnTitleShowcaseDrones();
    }
    this.setBodyState('title');
    this.emitHud();
  }

  private showAnnouncement(text: string, duration = 2.2): void {
    this.announcement = text;
    this.announcementTimer = duration;
  }

  private rebuildArena(): void {
    if (this.arena) {
      this.scene.remove(this.arena.group);
      for (const d of this.arena.disposables) d.dispose();
      this.arena = null;
    }

    const sector = SECTORS[this.sectorId];
    this.scene.background = new THREE.Color(sector.skyHex);
    this.scene.fog = new THREE.FogExp2(sector.fogHex, sector.fogDensity);
    this.hemiLight.color.setHex(sector.hemiSkyHex);
    this.hemiLight.groundColor.setHex(sector.hemiGroundHex);
    this.keyLight.color.setHex(sector.keyLightHex);
    this.rimLight.color.set(sector.accentHex);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.arena = buildSectorArena(sector, this.catalog, maxAniso, this.isSoftwareGl);
    this.scene.add(this.arena.group);
  }

  private rebuildPlayerModel(): void {
    if (this.playerModel) {
      this.scene.remove(this.playerModel.root);
      this.playerModel = null;
    }

    const skin = OPERATIVE_SKINS[this.skinId];
    const bladeScale =
      skin.id === 'shibu'
        ? 1.0
        : skin.id === 'vanguard'
          ? 1.12
          : skin.id === 'automaton'
            ? 1.14
            : 1.04;
    if (skin.isVrm && skin.vrmKey && this.catalog.hasVrm(skin.vrmKey)) {
      this.playerModel = this.catalog.spawnVrmActor(skin.vrmKey, {
        targetHeight: skin.targetHeight,
        bladeColorHex: skin.bladeColorHex,
        bladeScale,
        weaponType: skin.weaponType,
        castShadow: !this.isSoftwareGl,
      });
    } else {
      const key =
        this.skinId === 'automaton'
          ? 'char_kensei_mech'
          : this.skinId === 'vanguard'
            ? 'char_vanguard'
            : 'char_raikiri';
      const armorPalette =
        this.skinId === 'raikiri'
          ? 'cyber_cyan'
          : this.skinId === 'vanguard'
            ? 'vanguard_crimson'
            : 'kensei_gold';

      this.playerModel = this.catalog.spawnActor(key, {
        targetHeight: skin.targetHeight,
        emissiveHex: skin.bladeColorHex,
        emissiveIntensity: 0.42,
        attachKatana: true,
        bladeColorHex: skin.bladeColorHex,
        bladeScale,
        weaponType: skin.weaponType,
        armorPalette,
        castShadow: !this.isSoftwareGl,
      });
    }

    this.playerModel.root.position.set(this.px, this.py, this.pz);
    this.playerModel.root.rotation.y = this.pyaw;
    playActorAnim(this.playerModel, ['idle', 'standing'], { fade: 0.05 });
    this.scene.add(this.playerModel.root);
  }

  private spawnTitleShowcaseDrones(): void {
    this.clearEnemies();
    this.px = 0;
    this.py = 0.24; // Stand cleanly atop center cyber hexTile dais
    this.pz = 0;
    this.pyaw = 0.34;
    if (this.playerModel) {
      this.playerModel.root.position.set(this.px, this.py, this.pz);
      this.playerModel.root.rotation.y = this.pyaw;
      playActorAnim(this.playerModel, ['idle', 'standing'], { fade: 0.05 });
    }
    if (this.sectorId === 'duel_1v1') {
      // Showcase a live 1v1 martial-arts standoff on the dais when previewing the 1V1 DUEL tab
      this.px = -0.75;
      this.pz = 0.85;
      this.pyaw = 2.45;
      if (this.playerModel) {
        this.playerModel.root.position.set(this.px, this.py, this.pz);
        this.playerModel.root.rotation.y = this.pyaw;
      }
      this.spawnEnemy('martial_rival', 1.55, -1.45, true);
      return;
    }
    // Spawn 2 ambient orbiting spirit sentinel drones in the skyline background for live world motion
    for (let i = 0; i < 2; i++) {
      const ang = i * Math.PI + 0.85;
      this.spawnEnemy('drone', Math.sin(ang) * 8.2, Math.cos(ang) * 8.2, true);
    }
  }

  private spawnWave(waveNum: number): void {
    const sector = SECTORS[this.sectorId];
    const waveDef = sector.waves[waveNum - 1];
    if (!waveDef) return;

    this.clearEnemies();
    this.tokenPool.clear();

    const entries: EnemyArchetype[] = [];
    for (const grp of waveDef.enemies) {
      for (let i = 0; i < grp.count; i++) {
        entries.push(grp.archetype);
      }
    }

    const total = entries.length;
    entries.forEach((arch, idx) => {
      if (arch === 'dojo_dummy') {
        this.spawnEnemy(arch, 0, -2.2);
        return;
      }
      if (arch === 'martial_rival') {
        this.spawnEnemy(arch, 0, -4.2);
        return;
      }
      if (arch.startsWith('boss_')) {
        this.spawnEnemy(arch, 0, -5.2);
        return;
      }
      // Spawn inside the enclosed ZZZ Hollow combat ring (5.2m - 7.4m from center)
      const spread = total === 1 ? 0 : ((idx / (total - 1)) - 0.5) * Math.PI * 0.58;
      const dist = 5.4 + (idx % 2) * 1.6;
      const sx = Math.sin(spread) * dist;
      const sz = -Math.cos(spread) * dist + 1.8;
      this.spawnEnemy(arch, sx, sz);
    });
  }

  private spawnEnemy(
    archetype: EnemyArchetype,
    x: number,
    z: number,
    isTitleAmbient = false,
  ): void {
    const id = `enemy_${++this.enemyIdCounter}`;
    let modelKey:
      | 'xbot'
      | 'robot'
      | 'soldier'
      | 'helmet'
      | 'brainstem'
      | 'char_raikiri'
      | 'char_kaze_rival'
      | 'char_shibu'
      | 'char_vanguard'
      | 'char_fumiriya'
      | 'char_kensei_mech'
      | 'char_spirit_drone' = 'char_kensei_mech';
    let targetHeight = 2.05;
    let tintHex = 0x3b1a22;
    let emissiveHex = 0xff4055;
    let hp = 95;
    let speed = 5.4;
    let damage = 14;
    let radius = 0.85;
    let hoverHeight = 0;
    let isBoss = false;
    let isDummy = false;
    let bossVariant: 'sentinel' | 'titan' | 'overlord' | undefined;

    switch (archetype) {
      case 'enforcer':
        modelKey = 'char_kensei_mech';
        targetHeight = 2.1;
        tintHex = 0x101320;
        emissiveHex = 0xff2f6d;
        hp = 105;
        speed = 5.8;
        damage = 16;
        radius = 0.95;
        break;
      case 'trooper':
        modelKey = 'char_kaze_rival';
        targetHeight = 1.95;
        tintHex = 0x121626;
        emissiveHex = 0xc8ff00;
        hp = 85;
        speed = 5.0;
        damage = 12;
        radius = 0.8;
        break;
      case 'drone':
        modelKey = 'char_spirit_drone';
        targetHeight = 1.05;
        tintHex = 0x10182b;
        emissiveHex = 0x00f0ff;
        hp = 75;
        speed = 6.2;
        damage = 11;
        radius = 0.9;
        hoverHeight = 2.4;
        break;
      case 'stalker':
        modelKey = 'char_kaze_rival';
        targetHeight = 2.2;
        tintHex = 0x140f26;
        emissiveHex = 0xc95cff;
        hp = 115;
        speed = 6.4;
        damage = 18;
        radius = 0.95;
        break;
      case 'boss_sentinel':
        modelKey = 'char_kensei_mech';
        targetHeight = 2.8;
        tintHex = 0x0e1424;
        emissiveHex = 0x00f0ff;
        hp = 440;
        speed = 7.4;
        damage = 22;
        radius = 1.85;
        hoverHeight = 0;
        isBoss = true;
        bossVariant = 'sentinel';
        break;
      case 'boss_titan':
        modelKey = 'char_kensei_mech';
        targetHeight = 3.2;
        tintHex = 0x14101c;
        emissiveHex = 0xff7b29;
        hp = 540;
        speed = 4.8;
        damage = 26;
        radius = 1.95;
        isBoss = true;
        bossVariant = 'titan';
        break;
      case 'boss_overlord':
        modelKey = 'char_kaze_rival';
        targetHeight = 2.5;
        tintHex = 0x120a24;
        emissiveHex = 0xc95cff;
        hp = 580;
        speed = 6.2;
        damage = 24;
        radius = 1.85;
        hoverHeight = 0;
        isBoss = true;
        bossVariant = 'overlord';
        break;
      case 'martial_rival':
        modelKey = 'char_kaze_rival';
        targetHeight = 2.02;
        tintHex = 0x260d18;
        emissiveHex = 0xff2f6d;
        hp = 920;
        speed = 7.8;
        damage = 28;
        radius = 0.85;
        isBoss = true;
        break;
      case 'dojo_dummy':
        modelKey = 'char_kensei_mech';
        targetHeight = 2.15;
        tintHex = 0x101c26;
        emissiveHex = 0xc8ff00;
        hp = 9999;
        speed = 0;
        damage = 0;
        radius = 1.0;
        isDummy = true;
        break;
    }

    const model = this.catalog.spawnActor(modelKey, {
      targetHeight,
      tintHex,
      emissiveHex,
      emissiveIntensity: isBoss ? 0.16 : 0.1,
      castShadow: !this.isSoftwareGl,
      bossVariant,
      attachKatana: archetype === 'martial_rival',
      bladeColorHex: 0xff2f6d,
      weaponType: 'raikiri_katana',
      skipEtherealHalo: archetype === 'martial_rival',
    });
    model.root.position.set(x, hoverHeight, z);
    playActorAnim(model, ['idle', 'standing', 'anim_0'], { fade: 0.05 });
    this.scene.add(model.root);

    const shadow = new THREE.Mesh(
      this.shadowGeo,
      new THREE.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        opacity: hoverHeight > 0 ? 0.45 : 0.72,
        depthWrite: false,
      }),
    );
    shadow.scale.setScalar(radius * 1.15);
    shadow.position.set(x, 0.015, z);
    this.scene.add(shadow);

    const telegraphMat = new THREE.ShaderMaterial({
      vertexShader: ZZZ_TELEGRAPH_RING_VERT,
      fragmentShader: ZZZ_TELEGRAPH_RING_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(0xff2455) },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const telegraphRing = new THREE.Mesh(this.telegraphGeo, telegraphMat);
    telegraphRing.position.set(x, 0.035, z);
    telegraphRing.visible = false;
    this.scene.add(telegraphRing);

    let laserLine: THREE.Line | null = null;
    if (archetype === 'trooper' || archetype === 'boss_sentinel') {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 1.3, 0),
        new THREE.Vector3(0, 1.3, 12),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0xff3fb4,
        transparent: true,
        opacity: 0.85,
      });
      laserLine = new THREE.Line(lineGeo, lineMat);
      laserLine.visible = false;
      this.scene.add(laserLine);
    }

    const maxArmor = isBoss
      ? archetype === 'boss_overlord'
        ? 210
        : archetype === 'boss_titan'
          ? 180
          : 150
      : archetype === 'enforcer'
        ? 55
        : isDummy
          ? 120
          : 0;

    const maxDaze = isBoss
      ? archetype === 'boss_overlord' || archetype === 'martial_rival'
        ? 220
        : archetype === 'boss_titan'
          ? 200
          : 180
      : archetype === 'enforcer' || archetype === 'stalker'
        ? 100
        : isDummy
          ? 120
          : 80;

    this.enemies.push({
      id,
      archetype,
      isBoss,
      isDummy,
      model,
      shadow,
      telegraphRing,
      telegraphMat,
      laserLine,
      x,
      y: hoverHeight,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      radius,
      hp,
      maxHp: hp,
      armor: maxArmor,
      maxArmor,
      armorBrokenTimer: 0,
      daze: 0,
      maxDaze,
      staggerTimer: 0,
      hitstopShakeTimer: 0,
      telegraphFlash: null,
      speed,
      damage,
      state: isTitleAmbient ? 'strafe' : 'approach',
      stateTimer: 0,
      attackCooldown: isTitleAmbient ? 999 : isDummy ? 1.6 : 0.85 + Math.random() * 0.7,
      hitFlash: 0,
      koTimer: 0,
      hitThisSwingId: -1,
      orbitDir: Math.random() > 0.5 ? 1 : -1,
      hoverHeight,
      phase: 1,
      bossPatternIdx: 0,
      telegraphLabel: null,
      wallBounceCount: 0,
      rivalState: archetype === 'martial_rival' ? createInitialRivalCombatState() : undefined,
    });

    if (!isTitleAmbient) {
      this.vfx.spawnShockwave(x, 0.06, z, 0.4, radius * 2.2, emissiveHex, 0.4);
    }
  }

  private clearEnemies(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.model.root);
      this.scene.remove(e.shadow);
      (e.shadow.material as THREE.Material).dispose();
      this.scene.remove(e.telegraphRing);
      e.telegraphMat.dispose();
      if (e.laserLine) {
        this.scene.remove(e.laserLine);
        e.laserLine.geometry.dispose();
        (e.laserLine.material as THREE.Material).dispose();
      }
    }
    this.enemies = [];
  }

  private clearProjectiles(): void {
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  private spawnProjectile(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    colorHex: number,
    fromPlayer = false,
  ): void {
    for (const p of this.projectiles) {
      if (!p.active) {
        p.active = true;
        p.fromPlayer = fromPlayer;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = vx;
        p.vy = vy;
        p.vz = vz;
        p.damage = damage;
        p.life = 3.2;
        p.mat.color.setHex(colorHex);
        p.mesh.position.set(x, y, z);
        p.mesh.visible = true;
        return;
      }
    }
  }

  /**
   * Instant Wuthering Waves attack-to-parry guard cancel: cancels active swing/dash/hitstop
   * into tight defensive guard facing the nearest threat.
   */
  public triggerParryGuard(): boolean {
    if (
      this.gameState !== 'playing' ||
      this.pendingDefeat ||
      this.guardDefense.guardBrokenTimer > 0 ||
      this.playerDaze.staggerTimer > 0
    ) {
      return false;
    }

    this.comboState.activeAttack = null;
    this.comboState.attackTimer = 0;
    this.comboState.bufferedKind = null;
    this.comboState.bufferedTimer = 0;
    this.pendingFlurryBeats = [];
    this.dashTimer = 0;
    this.microWeave.activeTimer = 0;
    this.hitstopTimer = 0;
    this.hitstopReleaseTimer = 0;
    this.hitstopReleaseStartScale = 1.0;

    let bestDist = 9.5;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const d = Math.hypot(dx, dz);
      if (d < bestDist && d > 0.2) {
        bestDist = d;
        this.pyaw = Math.atan2(dx, dz);
      }
    }

    this.isGuarding = true;
    this.guardElapsed = 0;
    this.emitHud();
    return true;
  }

  // =========================================================================
  // INPUT HANDLERS
  // =========================================================================
  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    // Prevent browser scroll on gameplay keys
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (this.gameState === 'title') {
      if ((code === 'Enter' || code === 'Space') && this.modelsReady) {
        this.startSector(this.sectorId);
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.gameState === 'playing') {
        this.pauseGame();
      } else if (this.gameState === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'KeyR' && (this.gameState === 'paused' || this.gameState === 'gameover')) {
      this.startSector(this.sectorId);
      return;
    }

    if (this.gameState !== 'playing') return;

    gameAudio.unlock();
    const firstPress = !this.keysHeld.has(code);
    this.keysHeld.add(code);

    if (!firstPress) return;

    if (code === 'Space') {
      this.jumpBufferTimer = 0.13;
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.tryDash();
    } else if (code === 'KeyJ') {
      this.handleAttackInput('light');
    } else if (code === 'KeyK') {
      if (this.grounded && (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) && this.combatStyle === 'hand_to_hand') {
        this.tryTriggerLauncher();
      } else {
        this.handleAttackInput('heavy');
      }
    } else if (code === 'KeyR') {
      this.tryTriggerLauncher();
    } else if (code === 'Digit1') {
      this.tryTriggerSpecialMove('flurry');
    } else if (code === 'Digit2' || code === 'KeyV') {
      this.tryTriggerSpecialMove('shockwave');
    } else if (code === 'Digit3' || code === 'KeyG') {
      this.tryTriggerSpecialMove('dash_through');
    } else if (code === 'KeyQ') {
      if (this.combatStyle === 'hand_to_hand') {
        this.tryTriggerSpecialMove('flurry');
      } else {
        this.handleAttackInput('overdrive');
      }
    } else if (code === 'KeyY') {
      this.cycleAiDifficulty();
    } else if (code === 'KeyL' || code === 'KeyF') {
      this.triggerParryGuard();
    } else if (code === 'KeyE' || code === 'KeyU') {
      this.tryMicroWeave();
    } else if (code === 'KeyZ') {
      if (!this.tryTriggerZzzChainOrAssist('vanguard')) {
        this.triggerQte('vanguard');
      }
    } else if (code === 'KeyX') {
      if (!this.tryTriggerZzzChainOrAssist('automaton')) {
        this.triggerQte('automaton');
      }
    } else if (code === 'KeyC') {
      this.toggleCombatStyle();
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keysHeld.delete(code);

    if (code === 'Space' && this.pvy > 4) {
      // Variable jump cut for crisp platforming control
      this.pvy *= 0.48;
    }
    if (code === 'KeyL' || code === 'KeyF') {
      if (!this.keysHeld.has('KeyL') && !this.keysHeld.has('KeyF')) {
        this.isGuarding = false;
      }
    }
  };

  private readonly handleMouseDown = (e: MouseEvent): void => {
    if (this.gameState !== 'playing') return;
    gameAudio.unlock();
    if (e.button === 0) {
      this.handleAttackInput('light');
    } else if (e.button === 2) {
      this.handleAttackInput('heavy');
    }
  };

  private readonly handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private readonly handleWindowBlur = (): void => {
    this.keysHeld.clear();
    this.isGuarding = false;
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.isGuarding = false;
    }
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  }

  /**
   * Triggers the Combat Gods Sky Uppercut Launcher (`rising_slash`), propelling both the fighter
   * and the struck target into mid-air juggle altitude!
   */
  public tryTriggerLauncher(): boolean {
    if (
      this.gameState !== 'playing' ||
      this.pendingDefeat ||
      this.guardDefense.guardBrokenTimer > 0 ||
      this.playerDaze.staggerTimer > 0
    ) {
      return false;
    }
    const active = this.comboState.activeAttack;
    if (
      this.hitstopTimer > 0 ||
      (active && this.comboState.attackTimer < active.duration * 0.45)
    ) {
      queueBufferedAction(this.actionBuffer, 'launcher', ACTION_INPUT_BUFFER_SEC);
      return false;
    }
    this.isGuarding = false;
    this.dashTimer = 0;
    this.microWeave.activeTimer = 0;
    const launcherSpec = COMBAT_GODS_SPECIALS.rising_slash;
    this.comboState.activeAttack = launcherSpec;
    this.comboState.attackTimer = 0;
    this.comboState.step = 0;
    this.comboState.comboWindowTimer = 1.15;
    this.comboState.cooldownTimer = 0;
    this.comboState.bufferedKind = null;
    this.comboState.bufferedTimer = 0;
    this.comboState.hasHitCurrentSwing = false;
    this.onAttackStarted(launcherSpec);
    this.emitHud();
    return true;
  }

  /**
   * Triggers one of the 3 real-time, cutscene-free Combat Meter Special Attacks:
   * - `flurry` (Mach Fist Barrage — 6-hit rapid flurry)
   * - `shockwave` (Titan Ki Shockwave — 360° radial guard-shattering blast)
   * - `dash_through` (Phantom Blink Pierce — high-speed dash-through strike that flips 180° behind target)
   */
  public tryTriggerSpecialMove(kind: SpecialMoveKind): boolean {
    if (
      this.gameState !== 'playing' ||
      this.pendingDefeat ||
      this.guardDefense.guardBrokenTimer > 0 ||
      this.playerDaze.staggerTimer > 0
    ) {
      return false;
    }
    if (this.hitstopTimer > 0 && this.pEnergy >= SPECIAL_METER_COST) {
      const bufKind =
        kind === 'flurry'
          ? 'special_flurry'
          : kind === 'shockwave'
            ? 'special_shockwave'
            : 'special_dash_through';
      queueBufferedAction(this.actionBuffer, bufKind, ACTION_INPUT_BUFFER_SEC);
      return false;
    }
    const res = tryTriggerMeterSpecial(this.comboState, kind, this.pEnergy);
    if (!res.triggered || !res.spec) {
      this.showAnnouncement(`NEED ${SPECIAL_METER_COST}% ENERGY FOR SPECIAL!`, 1.0);
      return false;
    }
    this.isGuarding = false;
    this.dashTimer = 0;
    this.microWeave.activeTimer = 0;
    this.pendingFlurryBeats = [];
    this.comboState = res.nextState;
    this.pEnergy = res.energyRemaining;
    this.specialsUsedCount += 1;
    this.onAttackStarted(res.spec);
    this.emitHud();
    return true;
  }

  private tryDash(): void {
    if (
      this.pendingDefeat ||
      this.guardDefense.guardBrokenTimer > 0 ||
      this.playerDaze.staggerTimer > 0
    )
      return;
    const isAirborneDash = !this.grounded && this.py > 0.15;
    // Snappy Combat Gods Dash-Cancel: allow cancelling attack recovery OR hitstop immediately!
    const isCancelCandidate =
      Boolean(this.comboState.activeAttack) ||
      this.comboState.cooldownTimer > 0 ||
      this.hitstopTimer > 0;
    if (!isAirborneDash && this.dashCooldown > (isCancelCandidate ? 0.14 : 0)) {
      queueBufferedAction(this.actionBuffer, 'dash', ACTION_INPUT_BUFFER_SEC);
      return;
    }
    if (isAirborneDash && !tryTriggerAirDash(this.airborne)) return;

    const moveDir = this.getMoveInputVector();

    // Close-quarters reactive slip (ground only): pressing Shift with lateral/back input right as a nearby opponent
    // strikes automatically executes a tight micro-weave inside the striking pocket!
    if (!isAirborneDash && !isCancelCandidate && moveDir.len > 0.1 && this.microWeave.cooldownTimer <= 0) {
      let closeThreat: EnemyEntity | null = null;
      let minDist = 3.6;
      for (const e of this.enemies) {
        if (e.state === 'ko') continue;
        const isStriking =
          e.state === 'windup' ||
          e.state === 'attack' ||
          Boolean(e.rivalState?.activeSpec);
        if (!isStriking) continue;
        const d = Math.hypot(e.x - this.px, e.z - this.pz);
        if (d < minDist) {
          minDist = d;
          closeThreat = e;
        }
      }
      if (closeThreat) {
        const lockYaw = Math.atan2(closeThreat.x - this.px, closeThreat.z - this.pz);
        const dotFwd = moveDir.x * Math.sin(lockYaw) + moveDir.z * Math.cos(lockYaw);
        if (dotFwd < 0.35) {
          this.tryMicroWeave();
          return;
        }
      }
    }

    const dashCancel = executeDashCancel(this.comboState);
    const wasDashCancel = dashCancel.wasCancel || this.hitstopTimer > 0 || isAirborneDash;
    const oldX = this.px;
    const oldZ = this.pz;

    let dirX = moveDir.len > 0.1 ? moveDir.x : Math.sin(this.pyaw);
    let dirZ = moveDir.len > 0.1 ? moveDir.z : Math.cos(this.pyaw);

    // Check if there is a nearby opponent so sideways/backward dodges keep eyes on the threat (real tai-sabaki)
    // and mid-air air-dashes home directly toward the juggled opponent!
    let lockYaw = this.pyaw;
    let bestThreatDist = 13.5;
    let bestTarget: EnemyEntity | null = null;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < bestThreatDist && dist > 0.3) {
        bestThreatDist = dist;
        lockYaw = Math.atan2(dx, dz);
        bestTarget = e;
      }
    }

    if (isAirborneDash && bestTarget && moveDir.len <= 0.15) {
      dirX = Math.sin(lockYaw);
      dirZ = Math.cos(lockYaw);
    }

    const fwdX = Math.sin(lockYaw);
    const fwdZ = Math.cos(lockYaw);
    const dotFwd = dirX * fwdX + dirZ * fwdZ;

    // Keep facing the threat on sideways/backward evades; pivot into forward dash-steps
    if (bestThreatDist < 13.5 && dotFwd < 0.45 && moveDir.len > 0.1) {
      this.pyaw = lockYaw;
      const leftX = Math.cos(lockYaw);
      const leftZ = -Math.sin(lockYaw);
      this.dashLocalX = dirX * leftX + dirZ * leftZ;
      this.dashLocalZ = dotFwd;
    } else {
      this.pyaw = Math.atan2(dirX, dirZ);
      this.dashLocalX = 0;
      this.dashLocalZ = 1;
    }

    this.dashDirX = dirX;
    this.dashDirZ = dirZ;
    this.dashTimer = isAirborneDash ? 0.22 : wasDashCancel ? this.dashDuration * 0.85 : this.dashDuration;
    this.dashCooldown = isAirborneDash ? 0.16 : wasDashCancel ? 0.26 : 0.42;
    this.invulnTimer = Math.max(this.invulnTimer, wasDashCancel ? 0.30 : 0.26);
    this.isGuarding = false;
    this.comboState.activeAttack = null;
    this.dashThroughTarget = null;
    this.squashX = 1.12;
    this.squashY = 0.88;

    const dashSpeed = isAirborneDash ? 20.5 : 21.5;
    this.pvx = dirX * dashSpeed;
    this.pvz = dirZ * dashSpeed;
    if (isAirborneDash) {
      // Mid-air gravity suspension burst + wind ribbon trail so air-dash extends mid-air juggle chains!
      this.pvy = Math.max(1.8, this.pvy * 0.3 + 2.2);
      this.locomotionFx.sampleSpeedTrails(this.px, this.py, this.pz, this.pyaw, 1.0, 0.04);
      this.lastMoveName = `AIR DASH · JUGGLE CHASE (${this.airborne.airDashesLeft}/${this.airborne.maxAirDashes})`;
      this.lastMoveJp = '空中瞬歩 · Mid-Air Cancel';
    }
    this.dodgeCounterWindow = wasDashCancel ? 0.72 : 0.65;

    if (wasDashCancel) {
      // Zero-latency hitstop & flurry cancel into Combat Gods sonic vanish-step!
      this.hitstopTimer = 0;
      this.hitstopReleaseTimer = 0;
      this.hitstopReleaseStartScale = 1.0;
      this.pendingFlurryBeats = [];
      this.dashCancelCount += 1;
      this.fovPunch = Math.max(this.fovPunch, 3.4);
      this.camRoll += (this.dashCancelCount % 2 === 0 ? 1 : -1) * 0.048;
      this.lastMoveName = 'DASH CANCEL · SONIC STEP';
      this.lastMoveJp = '瞬歩キャンセル · Zero-Frame Cancel';
      this.locomotionFx.emitDashCancelBurst(oldX, this.py + 0.96, oldZ, this.pyaw);
      this.locomotionFx.sampleSpeedTrails(this.px, this.py, this.pz, this.pyaw, 1.0, 0.04);
      gameAudio.playDashCancel();
      this.emitHud();
    } else {
      // Subtle grounded footwork dust puff on push-off
      this.locomotionFx.emitDustPuffs(
        this.px - dirX * 0.25,
        this.py + 0.06,
        this.pz - dirZ * 0.25,
        -dirX,
        -dirZ,
        5,
        { spread: 0.28, speed: 3.6, lift: 1.2, scale: 0.9, life: 0.26 },
      );
      gameAudio.playDash();
    }

    // Check if any enemy is currently winding up an attack (EXTREME EVASION -> COUNTER!)
    const hasIncomingAttack = this.enemies.some(
      (e) =>
        e.state !== 'ko' &&
        (e.state === 'windup' || e.state === 'attack') &&
        Math.hypot(e.x - this.px, e.z - this.pz) < 11.5,
    );
    if (hasIncomingAttack) {
      this.dodgeCounterWindow = 1.1;
      openCounterChainWindow(this.counterChain, 'slip');
      this.counterWindow = this.counterChain.windowTimer;
      if (this.hitstopReleaseTimer <= 0 || 0.16 >= this.hitstopReleaseTimer) {
        this.hitstopReleaseDuration = 0.16;
        this.hitstopReleaseTimer = 0.16;
        this.hitstopReleaseStartScale = 0.52;
      }
      this.vfx.spawnAfterimage(this.px, this.py, this.pz, this.pyaw, 0x7dd3fc, 0.24);
      this.fovPunch = -2.2;
      this.showAnnouncement('EXTREME EVASION! PRESS [J] FOR SHUNSHIN DODGE COUNTER!', 1.35);
    }
  }

  /**
   * Combat Gods Micro-Weave / Slip:
   * Ultra-snappy tight-pocket lateral slip or head-duck (0.21s) that keeps the fighter inside
   * melee range with eyes locked on the opponent, granting tight evasion i-frames and opening
   * an instant 3-hit Counter Chain on a Perfect Slip!
   */
  private tryMicroWeave(): void {
    if (
      this.pendingDefeat ||
      this.guardDefense.guardBrokenTimer > 0 ||
      this.playerDaze.staggerTimer > 0
    )
      return;

    const moveDir = this.getMoveInputVector();

    // Lock gaze onto nearest opponent so slips orbit smoothly around the strike centerline
    let lockYaw = this.pyaw;
    let bestDist = 14.0;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const d = Math.hypot(dx, dz);
      if (d < bestDist && d > 0.35) {
        bestDist = d;
        lockYaw = Math.atan2(dx, dz);
      }
    }

    const fwdX = Math.sin(lockYaw);
    const fwdZ = Math.cos(lockYaw);
    // Character-relative right vector (left is +cos, -sin in Three.js Y-up facing +Z at yaw=0)
    const rightX = -Math.cos(lockYaw);
    const rightZ = Math.sin(lockYaw);

    let weaveDir: -1 | 0 | 1 = 0;
    if (moveDir.len > 0.12) {
      const dotRight = moveDir.x * rightX + moveDir.z * rightZ;
      const dotFwd = moveDir.x * fwdX + moveDir.z * fwdZ;
      if (Math.abs(dotRight) > 0.25) {
        weaveDir = dotRight > 0 ? 1 : -1;
      } else if (dotFwd < -0.25) {
        weaveDir = 0; // Deep duck / pull-back slip
      } else {
        weaveDir = this.microWeave.totalWeaves % 2 === 0 ? 1 : -1;
      }
    } else {
      // Neutral tap alternates clean right-slip -> left-slip -> bob-duck rhythm
      const cycle = this.microWeave.totalWeaves % 3;
      weaveDir = cycle === 0 ? 1 : cycle === 1 ? -1 : 0;
    }

    if (this.hitstopTimer > 0 || !triggerMicroWeave(this.microWeave, weaveDir)) {
      queueBufferedAction(this.actionBuffer, 'weave', ACTION_INPUT_BUFFER_SEC);
      return;
    }

    // Cancel guard / light recovery cleanly into the slip
    this.isGuarding = false;
    this.guardElapsed = 0;
    this.dashTimer = 0;
    this.comboState.activeAttack = null;
    this.comboState.attackTimer = 0;
    this.pendingFlurryBeats = [];
    this.pyaw = lockYaw;

    // Compute world-space tight slip vector (lateral slip hugs the pocket; duck steps slightly back)
    if (weaveDir === 0) {
      this.weaveDirX = -fwdX;
      this.weaveDirZ = -fwdZ;
    } else {
      const rawX = rightX * weaveDir + fwdX * 0.16;
      const rawZ = rightZ * weaveDir + fwdZ * 0.16;
      const len = Math.max(0.01, Math.hypot(rawX, rawZ));
      this.weaveDirX = rawX / len;
      this.weaveDirZ = rawZ / len;
    }

    this.squashX = 1.1;
    this.squashY = 0.86;
    this.camRoll += weaveDir * 0.036;
    this.fovPunch = Math.min(this.fovPunch, -1.4);

    if (this.grounded) {
      this.locomotionFx.emitDustPuffs(
        this.px,
        this.py,
        this.pz,
        -this.weaveDirX,
        -this.weaveDirZ,
        4,
        { spread: 0.22, speed: 3.1, lift: 0.85, scale: 0.82, life: 0.24 },
      );
    }

    gameAudio.playDash();
    this.emitHud();
  }

  /**
   * Zenless Zone Zero DEFENSIVE ASSIST PARRY:
   * When an enemy is in their Gold Cross-Star attack windup (or active lunge), pressing [L]/[E] or QTE
   * teleports the operative directly into an enclosed blade-to-blade clash at 1.45m from the attacker,
   * cancelling the enemy attack, injecting heavy Daze (Stagger), and punching the camera into the clash.
   */
  private tryTriggerZzzDefensiveAssist(): boolean {
    if (this.gameState !== 'playing' || this.pendingDefeat) return false;

    let windupAttacker: EnemyEntity | null = null;
    let bestDist = 11.5;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      if (e.state === 'windup' || e.state === 'attack') {
        const d = Math.hypot(e.x - this.px, e.z - this.pz);
        if (d < bestDist) {
          bestDist = d;
          windupAttacker = e;
        }
      }
    }
    if (!windupAttacker) return false;

    const e = windupAttacker;
    this.lockedTargetId = e.id;
    const dx = this.px - e.x;
    const dz = this.pz - e.z;
    const dist = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / dist;
    const nz = dz / dist;
    const standoff = Math.max(ZZZ_POCKET_STANDOFF, e.radius + 0.68);

    // Snap operative into enclosed clash pocket right in front of the attacker
    const oldX = this.px;
    const oldZ = this.pz;
    this.px = e.x + nx * standoff;
    this.pz = e.z + nz * standoff;
    this.pvx = 0;
    this.pvz = 0;
    this.pyaw = Math.atan2(e.x - this.px, e.z - this.pz);

    this.vfx.spawnAfterimage(oldX, this.py, oldZ, this.pyaw, 0xffe838, 0.28);

    // Clash impact frame, Parry count, and Daze spike
    this.parryCount += 1;
    this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + 24);
    this.parryFlashTimer = this.parryPoseDuration;
    this.invulnTimer = Math.max(this.invulnTimer, 0.45);
    this.counterWindow = 0.85;
    this.applyWeightyHitstop('parry');
    this.trauma = Math.min(1, this.trauma + 0.46);
    this.camKickX += -nx * 0.42;
    this.camKickZ += -nz * 0.42;
    this.camRoll += (this.parryCount % 2 === 0 ? 1 : -1) * 0.075;
    this.fovPunch = 6.4;
    this.animeFlash = 0.92;
    this.animeFlashColor = '#ffe838';
    this.score += 320;
    this.lastMoveName =
      this.combatStyle === 'hand_to_hand'
        ? 'IRON PALM DEFLECT · COUNTER OPEN'
        : 'DEFENSIVE ASSIST · CLASH PARRY';
    this.lastMoveJp =
      this.combatStyle === 'hand_to_hand'
        ? '剛掌見切り · Real-Time Counter Window'
        : '極限支援 · Enclosed Blade Clash';
    this.showAnnouncement(
      this.combatStyle === 'hand_to_hand'
        ? 'PERFECT PARRY! PRESS [J] FOR TIGER COUNTER PALM!!'
        : 'DEFENSIVE ASSIST! HEAVY DAZE INFLICTED — PRESS [J] FOLLOW-UP!',
      1.6,
    );

    const clashX = (this.px + e.x) * 0.5;
    const clashZ = (this.pz + e.z) * 0.5;
    this.vfx.spawnHitImpact(clashX, this.py + 1.25, clashZ, 0xffe838, 2.35);
    this.vfx.spawnCutLine(clashX, this.py + 1.25, clashZ, this.pyaw, 0.72, 0xfff066, {
      length: 5.8,
      width: 0.36,
      life: 0.28,
    });
    this.vfx.spawnCutLine(clashX, this.py + 1.25, clashZ, this.pyaw, -0.72, 0xfff066, {
      length: 5.8,
      width: 0.36,
      life: 0.28,
    });
    this.vfx.spawnShockwave(clashX, 0.12, clashZ, 0.45, 5.2, 0xffe838, 0.38);
    this.vfx.spawnZzzShards(clashX, this.py + 1.2, clashZ, 18, 0xffe838, {
      speed: 8.8,
      spreadY: 4.5,
      radius: 0.9,
      scale: 1.08,
      life: 0.65,
      tickRatio: 0.45,
    });
    gameAudio.playParry();

    // Cancel enemy attack, stun in pocket, and deal Daze + counter damage
    e.telegraphRing.visible = false;
    if (e.laserLine) e.laserLine.visible = false;
    e.telegraphLabel = null;
    e.telegraphFlash = null;
    this.tokenPool.release(e.id);
    if (!e.isDummy) {
      e.state = 'stunned';
      e.stateTimer = Math.max(e.stateTimer, 1.65);
    }

    // Inject massive ZZZ Daze (48 Daze) + Assist Counter damage while keeping enemy enclosed
    const dazeRes = applyZzzDazeHit(e, 48);
    if (dazeRes.triggeredStagger) {
      this.onEnemyStaggerTriggered(e);
    }
    this.damageEnemy(e, 46, 0, 0);
    this.dodgeCounterWindow = 0.95; // Allow immediate Assist Follow-Up on [J]!
    this.emitHud();
    return true;
  }

  /**
   * Zenless Zone Zero CHAIN ATTACK / ASSIST INTERCEPT on [Z] / [X]:
   * - If an enemy is Staggered (`chainAttackWindow > 0`), triggers an enclosed ZZZ CHAIN ATTACK FINISHER
   *   even if no PGR QTE timer was active.
   * - Or if an enemy is winding up an attack, triggers a ZZZ Defensive Assist Parry.
   */
  private tryTriggerZzzChainOrAssist(slot: QteSlot): boolean {
    if (this.gameState !== 'playing' || this.pendingDefeat) return false;

    const staggeredTarget = this.enemies.find(
      (e) =>
        e.state !== 'ko' &&
        (e.id === this.chainAttackTargetId || e.staggerTimer > 0) &&
        Math.hypot(e.x - this.px, e.z - this.pz) < 13.5,
    );

    if (staggeredTarget && (this.chainAttackWindow > 0 || staggeredTarget.staggerTimer > 0)) {
      this.chainAttackWindow = 0;
      this.lockedTargetId = staggeredTarget.id;

      // Snap player directly into the staggered enemy's enclosed strike pocket
      const dx = this.px - staggeredTarget.x;
      const dz = this.pz - staggeredTarget.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const standoff = Math.max(ZZZ_POCKET_STANDOFF, staggeredTarget.radius + 0.72);
      this.px = staggeredTarget.x + (dx / dist) * standoff;
      this.pz = staggeredTarget.z + (dz / dist) * standoff;
      this.pvx = 0;
      this.pvz = 0;
      this.pyaw = Math.atan2(staggeredTarget.x - this.px, staggeredTarget.z - this.pz);

      const isVanguard = slot === 'vanguard';
      const chainHex = isVanguard ? 0xff4ab8 : 0xffd24a;
      this.animeFlash = 0.85;
      this.animeFlashColor = isVanguard ? '#ff4ab8' : '#ffd24a';
      this.fovPunch = 6.8;
      this.applyWeightyHitstop('heavy', { customFreezeSec: 0.058 });
      this.trauma = Math.min(1, this.trauma + 0.45);

      this.lastMoveName = isVanguard
        ? 'CHAIN ATTACK · SAKURA ECLIPSE'
        : 'CHAIN ATTACK · REACTOR CATACLYSM';
      this.lastMoveJp = '連携スキル · ZZZ Stagger Chain Finisher (150% DMG)';
      this.showAnnouncement(
        `${this.lastMoveName} — 150% STAGGER MULTIPLIER!`,
        2.0,
      );

      const tx = staggeredTarget.x;
      const tz = staggeredTarget.z;
      this.vfx.spawnHitImpact(tx, staggeredTarget.y + 1.25, tz, chainHex, 2.4);
      this.vfx.spawnSlashArc(tx, 1.25, tz, this.pyaw, chainHex, {
        scale: 1.85,
        tiltZ: 0.55,
        spinSpeed: 13.5,
        life: 0.34,
        dualLayer: true,
        auraHex: isVanguard ? 0x9c1874 : 0xb85800,
      });
      this.vfx.spawnSlashArc(tx, 1.25, tz, this.pyaw + 0.3, 0xffffff, {
        scale: 1.75,
        tiltZ: -0.55,
        spinSpeed: 13.5,
        life: 0.34,
        reverse: true,
        auraHex: chainHex,
      });
      this.vfx.spawnCutLine(tx, 1.28, tz, this.pyaw, 0.55, chainHex, {
        length: 6.8,
        width: 0.32,
        life: 0.3,
      });
      this.vfx.spawnCutLine(tx, 1.28, tz, this.pyaw, -0.55, 0xffffff, {
        length: 6.8,
        width: 0.3,
        life: 0.3,
      });
      this.vfx.spawnZzzShards(tx, 1.25, tz, 18, chainHex, {
        speed: 8.8,
        spreadY: 4.5,
        radius: 1.1,
        scale: 1.05,
        life: 0.65,
      });
      gameAudio.playQteStrike();

      const chainSpec: AttackSpec = {
        id: 'combo_4', // Keep enclosed inside pocket for follow-up combo!
        name: this.lastMoveName,
        jpName: this.lastMoveJp,
        damage: isVanguard ? 105 : 118,
        reach: 6.5,
        halfArcRad: Math.PI,
        duration: 0.32,
        activeStart: 0,
        activeEnd: 0.22,
        hitstop: 0.085,
        lungeSpeed: 0,
        knockback: 4,
        energyGain: 18,
        energyCost: 0,
        colorHex: chainHex,
        armorDamage: 65,
      };
      this.damageEnemy(staggeredTarget, chainSpec.damage, 0, 0, chainSpec);
      this.emitHud();
      return true;
    }

    return this.tryTriggerZzzDefensiveAssist();
  }

  private onEnemyStaggerTriggered(e: EnemyEntity): void {
    this.chainAttackWindow = 3.8;
    this.chainAttackTargetId = e.id;
    this.lockedTargetId = e.id;
    this.score += e.isBoss ? 450 : 180;
    this.animeFlash = 0.88;
    this.animeFlashColor = '#ff9d2e';
    this.fovPunch = 5.8;
    this.vfx.spawnShockwave(e.x, 0.14, e.z, 0.55, e.isBoss ? 7.4 : 4.6, 0xffa822, 0.45);
    this.vfx.spawnHitImpact(e.x, e.y + 1.25, e.z, 0xffe838, 2.2);
    this.vfx.spawnZzzShards(e.x, e.y + 1.2, e.z, 16, 0xffa822, {
      speed: 8.2,
      spreadY: 4.2,
      radius: 0.9,
      scale: 1.02,
      life: 0.62,
      tickRatio: 0.45,
    });
    this.showAnnouncement(
      e.isBoss
        ? `DAZE 100% · ${SECTORS[this.sectorId].bossName} STAGGERED (150% DMG) — PRESS [Z]/[X] CHAIN ATTACK!`
        : 'DAZE 100% · TARGET STAGGERED (150% DMG) — PRESS [Z]/[X] CHAIN ATTACK!',
      2.3,
    );
    gameAudio.playStaggerBreak();
    if (!e.isDummy) {
      e.state = 'stunned';
      e.stateTimer = Math.max(e.stateTimer, 3.2);
      e.telegraphRing.visible = false;
      if (e.laserLine) e.laserLine.visible = false;
      e.telegraphLabel = null;
      e.telegraphFlash = null;
      this.tokenPool.release(e.id);
    }
  }

  public pingOrbSlot(index: number): void {
    if (this.gameState !== 'playing' || this.pendingDefeat || this.playerDaze.staggerTimer > 0) return;
    gameAudio.unlock();
    const result = pingSignalOrb(this.pgr, index);
    if (!result) return;

    this.isGuarding = false;
    this.comboState.activeAttack = result.spec;
    this.comboState.attackTimer = 0;
    this.comboState.step = 0;
    this.comboState.cooldownTimer = 0;
    this.comboState.bufferedKind = null;
    this.comboState.bufferedTimer = 0;
    this.comboState.hasHitCurrentSwing = false;

    this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + result.spec.energyGain);
    gameAudio.playOrbPing(result.effectivePing);

    if (result.wasMatrixPing) {
      this.score += 180;
    }

    if (result.triggeredCorePassive) {
      this.showAnnouncement('CORE PASSIVE · SWORD WAVE MODE ×4 — PRESS [J] / CLICK!', 2.5);
      this.animeFlash = 0.64;
      this.animeFlashColor = '#ff2f6d';
      this.fovPunch = Math.max(this.fovPunch, 5.6);
      this.vfx.spawnShockwave(this.px, 0.12, this.pz, 0.45, 7.0, 0xff2f6d, 0.42);
      this.vfx.spawnZzzShards(this.px, this.py + 1.2, this.pz, 12, 0xff2f6d, {
        speed: 8.2,
        spreadY: 4.0,
        radius: 0.9,
        scale: 0.95,
        life: 0.55,
      });
      gameAudio.playOverdrive();
    } else if (result.effectivePing === 3 && this.pgr.coreStep === 1) {
      this.showAnnouncement(
        result.wasMatrixPing
          ? 'MATRIX 3-PING! BLADE WILL PRIMED (1/2) — ONE MORE 3-PING!'
          : '3-PING! BLADE WILL PRIMED (1/2) — CHAIN ONE MORE 3-PING!',
        1.9,
      );
    }

    this.onAttackStarted(result.spec);
    this.emitHud();
  }

  public triggerQte(slot: QteSlot): void {
    if (this.gameState !== 'playing' || this.pendingDefeat || this.playerDaze.staggerTimer > 0) return;
    gameAudio.unlock();
    if (!consumeQte(this.pgr, slot)) return;

    // Pick nearest hostile (or forward anchor)
    let target: EnemyEntity | null = null;
    let bestD = 18;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d < bestD) {
        bestD = d;
        target = e;
      }
    }

    const tx = target ? target.x : this.px + Math.sin(this.pyaw) * 3.8;
    const tz = target ? target.z : this.pz + Math.cos(this.pyaw) * 3.8;
    const isVanguard = slot === 'vanguard';
    const qteHex = isVanguard ? 0xff4ab8 : 0xffd24a;

    gameAudio.playQteStrike();
    this.animeFlash = 0.56;
    this.animeFlashColor = isVanguard ? '#ff4ab8' : '#ffd24a';
    this.fovPunch = Math.max(this.fovPunch, 4.4);
    this.trauma = Math.min(1, this.trauma + 0.28);

    this.lastMoveName = isVanguard ? 'QTE · VANGUARD-7 SAKURA BLITZ' : 'QTE · KENSEI-BOT SOLAR BREAKER';
    this.lastMoveJp = isVanguard ? '支援連撃 · Heal & Cross-Slash' : '重撃支援 · Armor Shatter & Stun';
    this.showAnnouncement(
      isVanguard ? 'QTE ASSIST · VANGUARD-7 (+14 HP)' : 'QTE ASSIST · KENSEI-BOT (ARMOR BREAK)',
      1.8,
    );

    if (isVanguard) {
      this.pHp = Math.min(this.pMaxHp, this.pHp + 14);
      this.vfx.spawnSlashArc(tx, 1.25, tz, this.pyaw, qteHex, {
        scale: 1.62,
        tiltZ: 0.65,
        spinSpeed: 11.5,
        life: 0.3,
        dualLayer: true,
        auraHex: 0x9c1874,
      });
      this.vfx.spawnSlashArc(tx, 1.25, tz, this.pyaw + 0.3, 0xff82d8, {
        scale: 1.62,
        tiltZ: -0.65,
        spinSpeed: 11.5,
        life: 0.3,
        reverse: true,
        auraHex: 0x9c1874,
      });
      this.vfx.spawnZzzShards(tx, 1.3, tz, 12, qteHex, {
        speed: 7.5,
        spreadY: 3.8,
        radius: 1.1,
        scale: 0.95,
        life: 0.58,
      });
    } else {
      this.vfx.spawnShockwave(tx, 0.12, tz, 0.5, 6.4, qteHex, 0.44);
      this.vfx.spawnSlashArc(tx, 1.15, tz, this.pyaw, qteHex, {
        scale: 1.76,
        tiltZ: 0.08,
        spinSpeed: 13,
        life: 0.32,
        dualLayer: true,
        auraHex: 0xb85800,
      });
      this.vfx.emitBurst(tx, 1.1, tz, 16, qteHex, {
        speed: 10.5,
        spreadY: 6.0,
        scale: 0.96,
        life: 0.38,
      });
    }

    this.vfx.spawnAfterimage(tx - Math.sin(this.pyaw) * 1.4, 0, tz - Math.cos(this.pyaw) * 1.4, this.pyaw, qteHex, 0.34);
    this.vfx.spawnCutLine(tx, 1.25, tz, this.pyaw, isVanguard ? 0.62 : 0.12, qteHex, {
      length: 5.8,
      width: 0.26,
      life: 0.28,
    });

    const qteSpec: AttackSpec = {
      id: isVanguard ? 'orb_red' : 'orb_yellow',
      name: this.lastMoveName,
      jpName: this.lastMoveJp,
      damage: isVanguard ? 86 : 96,
      reach: 6.5,
      halfArcRad: Math.PI,
      duration: 0.3,
      activeStart: 0,
      activeEnd: 0.2,
      hitstop: 0.055,
      lungeSpeed: 0,
      knockback: 12,
      energyGain: 12,
      energyCost: 0,
      colorHex: qteHex,
      armorDamage: isVanguard ? 45 : 95,
    };

    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const dist = Math.hypot(e.x - tx, e.z - tz);
      if (dist <= 6.2 + e.radius) {
        const dx = e.x - tx;
        const dz = e.z - tz;
        const inv = dist > 0.01 ? 1 / dist : 1;
        this.damageEnemy(e, qteSpec.damage, dx * inv * 10, dz * inv * 10, qteSpec);
        if (!isVanguard && !e.isDummy && e.hp > 0) {
          e.state = 'stunned';
          e.stateTimer = Math.max(e.stateTimer, 1.6);
        }
      }
    }
    this.emitHud();
  }

  private clearSwordWaves3D(): void {
    for (const w of this.swordWaves3d) {
      w.active = false;
      w.mesh.visible = false;
      w.hitEnemyIds.clear();
    }
  }

  private spawnSwordWave3D(
    _x: number,
    _y: number,
    _z: number,
    _yaw: number,
    _damage: number,
    _colorHex: number,
    _tiltZ = 0.08,
  ): void {
    // 3D sword wave VFX disabled for clean zero-VFX martial combat
  }

  private updateSwordWaves(dt: number): void {
    const sector = SECTORS[this.sectorId];
    const maxR = sector.arenaRadius + 2;
    for (const w of this.swordWaves3d) {
      if (!w.active) continue;
      w.life -= dt;
      w.x += w.vx * dt;
      w.z += w.vz * dt;
      const frac = Math.max(0, w.life / w.maxLife);
      w.mesh.position.set(w.x, w.y, w.z);
      const grow = 1 + (1 - frac) * 0.65;
      w.mesh.scale.set(1.15 * grow, 1, 1.35 * grow);
      w.mat.uniforms.uTime.value = this.elapsedSec;
      w.mat.uniforms.uOpacity.value = Math.min(1, frac * 1.45);

      // Piercing multi-enemy hit check
      for (const e of this.enemies) {
        if (e.state === 'ko' || w.hitEnemyIds.has(e.id)) continue;
        const d = Math.hypot(e.x - w.x, e.z - w.z);
        if (d < 2.25 + e.radius) {
          w.hitEnemyIds.add(e.id);
          const dirX = Math.sin(w.yaw);
          const dirZ = Math.cos(w.yaw);
          this.damageEnemy(e, w.damage, dirX * 9, dirZ * 9, SWORD_WAVE_SPEC);
        }
      }

      // Also detonate barrels in sword-wave path
      if (this.arena) {
        for (const b of this.arena.barrels) {
          if (!b.alive) continue;
          if (Math.hypot(b.x - w.x, b.z - w.z) < 2.4) {
            this.detonateBarrel(b);
          }
        }
      }

      if (w.life <= 0 || Math.hypot(w.x, w.z) > maxR) {
        w.active = false;
        w.mesh.visible = false;
      }
    }
  }

  private scheduleFlurryBeat(delay: number, fn: () => void): void {
    this.pendingFlurryBeats.push({ delay, fn });
  }

  private performFlashStepBlink(
    blinkDist: number,
    afterimageCount: number,
    colorHex: number,
  ): void {
    if (blinkDist <= 0.05) return;
    const sector = SECTORS[this.sectorId];
    const maxR = sector.arenaRadius - 1.1;
    const fx = Math.sin(this.pyaw);
    const fz = Math.cos(this.pyaw);

    const startX = this.px;
    const startY = this.py;
    const startZ = this.pz;

    // Clamp flash-step blink so we land cleanly in the locked target's enclosed melee pocket instead of blinking past them!
    let effectiveBlink = blinkDist;
    const locked = this.lockedTargetId
      ? this.enemies.find((e) => e.id === this.lockedTargetId && e.state !== 'ko')
      : null;
    if (locked) {
      const distToTarget = Math.hypot(locked.x - startX, locked.z - startZ);
      const standoff = Math.max(ZZZ_POCKET_STANDOFF, locked.radius + 0.65);
      effectiveBlink = Math.min(blinkDist, Math.max(0, distToTarget - standoff));
    }

    let endX = startX + fx * effectiveBlink;
    let endZ = startZ + fz * effectiveBlink;
    const r = Math.hypot(endX, endZ);
    if (r > maxR) {
      endX = (endX / r) * maxR;
      endZ = (endZ / r) * maxR;
    }

    const ghosts = Math.max(2, afterimageCount);
    for (let i = 0; i < ghosts; i++) {
      const frac = i / ghosts;
      this.vfx.spawnAfterimage(
        THREE.MathUtils.lerp(startX, endX, frac),
        startY,
        THREE.MathUtils.lerp(startZ, endZ, frac),
        this.pyaw,
        colorHex,
        0.34 - frac * 0.06,
      );
    }

    this.px = endX;
    this.pz = endZ;
  }

  private applyWeightyHitstop(
    tier: CombatGodsHitstopTier,
    opts?: { customFreezeSec?: number; withFovPunch?: boolean },
  ): void {
    const profile = computeRhythmicHitstop(tier);
    const freezeSec = Math.max(profile.freezeSec, opts?.customFreezeSec ?? 0);
    this.hitstopTimer = Math.max(this.hitstopTimer, freezeSec);
    if (this.hitstopReleaseTimer <= 0 || profile.releaseSlowMoSec >= this.hitstopReleaseTimer) {
      this.hitstopReleaseDuration = profile.releaseSlowMoSec;
      this.hitstopReleaseTimer = profile.releaseSlowMoSec;
      this.hitstopReleaseStartScale = profile.releaseStartScale;
    }
    if (opts?.withFovPunch) {
      this.fovPunch = Math.max(this.fovPunch, profile.fovPunch);
    }
  }

  private handleAttackInput(kind: 'light' | 'heavy' | 'overdrive'): void {
    if (
      this.pendingDefeat ||
      this.guardDefense.guardBrokenTimer > 0 ||
      this.playerDaze.staggerTimer > 0
    )
      return;
    this.isGuarding = false;

    // During weighty hitstop on an active swing, generously buffer the next combo input so hit-freeze feels crisp
    if (this.hitstopTimer > 0 && this.comboState.activeAttack && (kind === 'light' || kind === 'heavy')) {
      this.comboState.bufferedKind = kind;
      this.comboState.bufferedTimer = 0.32;
      return;
    }

    // 1. COMBAT GODS INSTANT 3-HIT COUNTER-ATTACK CHAIN:
    // After a Perfect Parry or Perfect Slip, pressing [J]/[K] fires an instant, zero-startup punish chain:
    // Step 1 (Deflect Snap Palm) -> Step 2 (2-hit Rib-Breaker Flurry) -> Step 3 (Wall-Send Dragon Launcher)!
    if (
      (kind === 'light' || kind === 'heavy') &&
      this.counterChain.windowTimer > 0 &&
      this.combatStyle === 'hand_to_hand'
    ) {
      const active = this.comboState.activeAttack;
      const inEarlyActive =
        active !== null && this.comboState.attackTimer < active.duration * 0.52;
      if (inEarlyActive && active.id.startsWith('counter_')) {
        // Buffer the next counter-chain follow-up seamlessly!
        this.comboState.bufferedKind = kind;
        this.comboState.bufferedTimer = 0.26;
        return;
      }

      const nextCounter = advanceCounterChain(this.counterChain);
      if (nextCounter) {
        this.counterWindow = this.counterChain.windowTimer;
        this.dodgeCounterWindow = 0;
        this.dashTimer = 0;
        this.microWeave.activeTimer = 0;
        this.comboState.activeAttack = nextCounter.spec;
        this.comboState.attackTimer = 0;
        this.comboState.step = nextCounter.step;
        this.comboState.comboWindowTimer = 0.9;
        this.comboState.cooldownTimer = 0;
        this.comboState.bufferedKind = null;
        this.comboState.bufferedTimer = 0;
        this.comboState.hasHitCurrentSwing = false;
        this.fovPunch = Math.max(this.fovPunch, nextCounter.isFinal ? 3.8 : 2.1);
        this.onAttackStarted(nextCounter.spec);
        this.emitHud();
        return;
      }
    }

    // 2. WUTHERING WAVES SHUNSHIN DODGE COUNTER: pressing [J] right after Dodge / Extreme Evasion
    // launches an explosive gap-closing intercept chaining directly into Step 3 (combo_3)!
    if (kind === 'light' && (this.dodgeCounterWindow > 0 || this.dashTimer > 0)) {
      this.dodgeCounterWindow = 0;
      this.dashTimer = 0;
      const skin = OPERATIVE_SKINS[this.skinId];
      if (this.combatStyle === 'hand_to_hand') {
        const dodgeCounterPalm: AttackSpec = {
          id: 'combo_2',
          name: 'SHUNSHIN DODGE COUNTER · FLASH PALM',
          jpName: '瞬身反撃 · Flash Palm Counter',
          damage: 44,
          reach: 2.35,
          halfArcRad: Math.PI * 0.52,
          duration: 0.42,
          activeStart: 0.055,
          activeEnd: 0.24,
          hitstop: 0.046,
          lungeSpeed: 15.5,
          knockback: 3.2,
          guardDamage: 36,
          isHandToHand: true,
          poseStyle: 'cg_counter_palm',
          energyGain: 14,
          energyCost: 0,
          colorHex: skin.bladeColorHex,
          afterimageCount: 3,
          armorDamage: 32,
        };
        this.comboState.activeAttack = dodgeCounterPalm;
        this.comboState.attackTimer = 0;
        this.comboState.step = 2; // Chains seamlessly into combo_3!
        this.comboState.comboWindowTimer = 1.05;
        this.comboState.cooldownTimer = 0;
        this.comboState.bufferedKind = null;
        this.comboState.bufferedTimer = 0;
        this.comboState.hasHitCurrentSwing = false;
        this.onAttackStarted(dodgeCounterPalm);
        this.emitHud();
        return;
      }

      const dodgeCounterSpec: AttackSpec = {
        id: 'combo_2',
        name: 'SHUNSHIN DODGE COUNTER · IAI FLASH',
        jpName: '瞬身反撃居合 · Instant Draw Counter',
        damage: 48,
        reach: 5.5,
        halfArcRad: Math.PI * 0.72,
        duration: 0.42,
        activeStart: 0.055,
        activeEnd: 0.24,
        hitstop: 0.046,
        lungeSpeed: 15.5,
        knockback: 3.2,
        guardDamage: 40,
        energyGain: 14,
        energyCost: 0,
        colorHex: skin.bladeColorHex,
        poseStyle: 'cg_sword_draw_cut',
        multiHits: 1,
        afterimageCount: 3,
        armorDamage: 32,
      };
      this.comboState.activeAttack = dodgeCounterSpec;
      this.comboState.attackTimer = 0;
      this.comboState.step = 2; // Chains seamlessly into combo_3 sakate vortex -> combo_4 -> combo_5 -> combo_6!
      this.comboState.comboWindowTimer = 1.1;
      this.comboState.cooldownTimer = 0;
      this.comboState.bufferedKind = null;
      this.comboState.bufferedTimer = 0;
      this.comboState.hasHitCurrentSwing = false;
      this.onAttackStarted(dodgeCounterSpec);
      this.emitHud();
      return;
    }

    // PGR Alpha Core Passive: while SWORD WAVE MODE is active (in weapon mode), launch 3D Sword Waves!
    if (kind === 'light' && this.combatStyle === 'weapon' && this.pgr.swordWaves > 0) {
      const cur = this.comboState.activeAttack;
      const isOrbSkill =
        cur?.id === 'orb_red' || cur?.id === 'orb_yellow' || cur?.id === 'orb_blue';
      const canFireNow =
        !cur ||
        this.comboState.attackTimer >= (isOrbSkill ? 0.14 : cur.duration * 0.35);

      if (canFireNow && consumeSwordWave(this.pgr)) {
        this.comboState.activeAttack = SWORD_WAVE_SPEC;
        this.comboState.attackTimer = 0;
        this.comboState.step = 0;
        this.comboState.cooldownTimer = 0;
        this.comboState.bufferedKind = null;
        this.comboState.bufferedTimer = 0;
        this.comboState.hasHitCurrentSwing = false;
        this.onAttackStarted(SWORD_WAVE_SPEC);
        this.emitHud();
        return;
      }
    }

    const res = triggerAttack(this.comboState, kind, {
      isAirborne: !this.grounded && this.py > 0.45,
      isDashing: this.dashTimer > 0,
      energy: this.pEnergy,
      skinId: this.skinId,
      combatStyle: this.combatStyle,
    });

    if (res.started) {
      this.pEnergy = Math.max(0, this.pEnergy - res.energySpent);
      this.onAttackStarted(res.started);
    }
  }

  private acquireLockedTarget(maxRange = 10.5): EnemyEntity | null {
    // Prefer preserving current locked target if alive and within range
    if (this.lockedTargetId) {
      const existing = this.enemies.find(
        (e) =>
          e.id === this.lockedTargetId &&
          e.state !== 'ko' &&
          Math.hypot(e.x - this.px, e.z - this.pz) <= maxRange,
      );
      if (existing) return existing;
    }

    let best: EnemyEntity | null = null;
    let bestScore = Infinity;
    const moveDir = this.getMoveInputVector();
    const aimX = moveDir.len > 0.15 ? moveDir.x : Math.sin(this.pyaw);
    const aimZ = moveDir.len > 0.15 ? moveDir.z : Math.cos(this.pyaw);

    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const d = Math.hypot(dx, dz);
      if (d > maxRange) continue;
      const dot = d > 0.01 ? (dx / d) * aimX + (dz / d) * aimZ : 1;
      // Weight distance and directional alignment so player locks onto the threat they're engaging
      const score = d - dot * 1.4 - (e.isBoss ? 1.2 : 0) - (e.staggerTimer > 0 ? 1.0 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }

    this.lockedTargetId = best ? best.id : null;
    return best;
  }

  private onAttackStarted(spec: AttackSpec): void {
    this.swingCounter += 1;
    this.playerAttackBeatsFired = 0;
    this.playerPrevLimbEnds.clear();
    this.zanshinTimer = 0;
    this.runStopTimer = 0;
    this.landingTimer = 0;
    this.lastMoveName = spec.name;
    this.lastMoveJp = spec.jpName;
    this.telemetry.playerAttacks += 1;
    this.dashThroughTarget = null;

    // Feed player attack into 1v1 Martial Rival Active Combo-Reading state machine
    for (const e of this.enemies) {
      if (e.state !== 'ko' && e.rivalState) {
        recordPlayerAttackForAiRead(e.rivalState, spec, this.aiDifficulty);
      }
    }

    const moveDir = this.getMoveInputVector();
    let baseYaw = this.pyaw;

    if (spec.isHandToHand) {
      // Subtle forward lunge / physical motion-warping (NO cross-arena teleporting!)
      const isBurstLunge =
        spec.id === 'dash_strike' ||
        spec.id === 'counter_strike' ||
        spec.id === 'combo_6' ||
        spec.id === 'overdrive' ||
        spec.id === 'rising_slash' ||
        spec.id === 'special_flurry' ||
        spec.id === 'special_dash_through';
      const lockedTarget = this.acquireLockedTarget(isBurstLunge ? 4.8 : 3.6);
      if (!lockedTarget && moveDir.len > 0.15) {
        baseYaw = Math.atan2(moveDir.x, moveDir.z);
      }

      if (spec.isDashThrough) {
        const sector = SECTORS[this.sectorId];
        const traj = computeDashThroughTrajectory(
          { x: this.px, z: this.pz },
          baseYaw,
          lockedTarget ? { x: lockedTarget.x, z: lockedTarget.z } : null,
          sector.arenaRadius,
        );
        this.pyaw = Math.atan2(traj.dirX, traj.dirZ);
        this.dashThroughTarget = {
          startX: this.px,
          startZ: this.pz,
          endX: traj.endX,
          endZ: traj.endZ,
          postYaw: traj.postYaw,
          piercedIds: new Set<string>(),
        };
        this.invulnTimer = Math.max(this.invulnTimer, spec.duration * 0.85);
        this.locomotionFx.sampleSpeedTrails(this.px, this.py, this.pz, this.pyaw, 1.0, 0.05);
      } else {
        const warp = computeHandToHandMotionWarp(
          { x: this.px, z: this.pz },
          baseYaw,
          lockedTarget
            ? {
                x: lockedTarget.x,
                z: lockedTarget.z,
                bodyRadius: this.getEnemyBodyRadius(lockedTarget),
              }
            : null,
          spec,
          0,
        );
        this.pyaw = warp.facingYaw;
        this.pvx = warp.vx;
        this.pvz = warp.vz;
      }
    } else {
      // Blade stance: subtle, grounded sword lunge / motion-warping (zero cross-arena teleport!)
      const isBurstLunge =
        spec.id === 'dash_strike' ||
        spec.id === 'counter_strike' ||
        spec.id === 'combo_5' ||
        spec.id === 'combo_6' ||
        spec.id === 'overdrive';
      const lockedTarget = this.acquireLockedTarget(isBurstLunge ? 4.5 : 3.6);
      if (!lockedTarget && moveDir.len > 0.15) {
        baseYaw = Math.atan2(moveDir.x, moveDir.z);
      }

      const bladeWarp = computeBladeMotionWarp(
        { x: this.px, z: this.pz },
        baseYaw,
        lockedTarget
          ? {
              x: lockedTarget.x,
              z: lockedTarget.z,
              bodyRadius: this.getEnemyBodyRadius(lockedTarget),
            }
          : null,
        spec,
        0,
      );
      this.pyaw = bladeWarp.facingYaw;
      this.pvx = bladeWarp.vx;
      this.pvz = bladeWarp.vz;
    }

    const fx = Math.sin(this.pyaw);
    const fz = Math.cos(this.pyaw);
    const yaw = this.pyaw;

    if (spec.isGroundSlam || (spec.id === 'helm_breaker' && !this.grounded) || spec.id === 'ground_slam') {
      this.airborne.groundSlamActive = true;
      this.pvy = GROUND_SLAM_DIVE_VY;
    } else if (spec.id === 'rising_slash') {
      this.pvy = spec.isHandToHand ? LAUNCHER_PLAYER_VY : 12.2;
      this.grounded = false;
      this.airborne.followJumpWindowTimer = 0.65;
    } else if (spec.isAerial) {
      this.pvy = Math.max(this.pvy, AIR_JUGGLE_HANG_VY * 0.85);
    }

    if (spec.id === 'special_shockwave') {
      this.locomotionFx.emitShockwaveBlast(this.px, this.py, this.pz, spec.reach, 'ki_shockwave');
      this.trauma = Math.min(1, this.trauma + 0.48);
      this.fovPunch = Math.max(this.fovPunch, 5.2);
      gameAudio.playWallBounce();
    }

    const skin = OPERATIVE_SKINS[this.skinId];
    const slashColor = spec.id === 'combo_1' ? skin.bladeColorHex : spec.colorHex;
    const electroAura = 0x4b18d6;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const isHeavyOrFinisher =
      spec.id === 'combo_4' ||
      spec.id === 'combo_5' ||
      spec.id === 'combo_6' ||
      spec.id === 'counter_strike' ||
      spec.id === 'helm_breaker' ||
      spec.id === 'dash_strike' ||
      spec.id === 'overdrive';

    // Real-time hand-to-hand camera punch feel on windup; swing whooshes fire on exact active strike frames in updatePlayer!
    if (spec.isHandToHand) {
      const pose = spec.poseStyle ?? 'cg_jab';
      if (spec.id === 'overdrive') {
        this.fovPunch = Math.max(this.fovPunch, 4.5);
      } else if (spec.wallSend || pose === 'cg_palm_cannon' || pose === 'cg_counter_palm') {
        this.fovPunch = Math.max(this.fovPunch, 4.2);
        this.camKickX += fx * 0.28;
        this.camKickZ += fz * 0.28;
      }
      return;
    }

    // Grounded kendo push-off footwork dust on heavy/lunge katana startups
    if (
      this.grounded &&
      (isHeavyOrFinisher || spec.id === 'rising_slash' || spec.id === 'spin_slash')
    ) {
      this.locomotionFx.emitDustPuffs(
        this.px - fx * 0.25,
        this.py,
        this.pz - fz * 0.25,
        -fx,
        -fz,
        spec.id === 'combo_6' || spec.id === 'counter_strike' ? 6 : 4,
        { spread: 0.32, speed: 3.4, lift: 1.15, scale: 0.96, life: 0.32 },
      );
    }

    // Combat Gods 6-Hit Grounded Swordplay VFX: razor-sharp iai draw cuts, horiz-to-diag scissors, sakate reverse spins, piercing lunges & guard breakers
    if (spec.id === 'combo_1') {
      // Hit 1 — 2H Kesa-Giri Diagonal Cut (HIGH-RIGHT -> LOW-LEFT, tiltZ -0.56, reverse false)
      gameAudio.playSlash(1);
      this.scheduleFlurryBeat(0.055, () => {
        if (this.pendingDefeat) return;
        const bx = Math.sin(this.pyaw);
        const bz = Math.cos(this.pyaw);
        const rx = Math.cos(this.pyaw);
        const rz = -Math.sin(this.pyaw);
        this.locomotionFx.spawnSlashArc(this.px + bx * 0.45, this.py + 1.18, this.pz + bz * 0.45, this.pyaw, slashColor, {
          scale: 0.98,
          tiltZ: -0.56,
          spinSpeed: 8.8,
          life: 0.19,
          reverse: false,
          auraHex: electroAura,
        });
        this.vfx.spawnSlashArc(this.px + bx * 0.62, this.py + 1.18, this.pz + bz * 0.62, this.pyaw, slashColor, {
          scale: 1.32,
          tiltZ: -0.56,
          spinSpeed: 8.8,
          life: 0.20,
          reverse: false,
          dualLayer: true,
          auraHex: electroAura,
        });
        this.vfx.spawnCutLine(this.px + bx * 1.9, this.py + 1.18, this.pz + bz * 1.9, this.pyaw, -0.56, slashColor, {
          length: 4.9,
          width: 0.17,
          life: 0.19,
        });
        this.lightningStartWorld.set(
          this.px + bx * 1.15 - rx * 1.55,
          this.py + 1.65,
          this.pz + bz * 1.15 - rz * 1.55,
        );
        this.lightningEndWorld.set(
          this.px + bx * 2.05 + rx * 1.55,
          this.py + 0.68,
          this.pz + bz * 2.05 + rz * 1.55,
        );
        this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xd47eff, {
          life: 0.16,
          width: 0.045,
          jaggedness: 0.34,
        });
        this.vfx.emitBurst(this.px + bx * 1.75, this.py + 1.15, this.pz + bz * 1.75, 6, slashColor, {
          speed: 6.5,
          spreadY: 1.8,
          scale: 0.68,
          life: 0.24,
          gravity: 4,
        });
        this.vfx.spawnZzzShards(this.px + bx * 1.5, this.py + 1.15, this.pz + bz * 1.5, 5, slashColor, {
          speed: 6.0,
          spreadY: 2.2,
          scale: 0.76,
          life: 0.44,
        });
      });
    } else if (spec.id === 'combo_2') {
      // Hit 2 — 1H Gyaku-Kesa Rising Reverse Cut (LOW-LEFT -> HIGH-RIGHT, tiltZ -0.56, reverse true)
      gameAudio.playSlash(2);
      this.scheduleFlurryBeat(0.050, () => {
        if (this.pendingDefeat) return;
        const bx = Math.sin(this.pyaw);
        const bz = Math.cos(this.pyaw);
        this.locomotionFx.spawnSlashArc(this.px + bx * 0.45, this.py + 1.20, this.pz + bz * 0.45, this.pyaw, slashColor, {
          scale: 0.98,
          tiltZ: -0.56,
          spinSpeed: 9.0,
          life: 0.19,
          reverse: true,
          auraHex: electroAura,
        });
        this.vfx.spawnSlashArc(this.px + bx * 0.64, this.py + 1.20, this.pz + bz * 0.64, this.pyaw, slashColor, {
          scale: 1.34,
          tiltZ: -0.56,
          spinSpeed: 9.0,
          life: 0.20,
          reverse: true,
          dualLayer: true,
          auraHex: electroAura,
        });
        this.vfx.spawnCutLine(this.px + bx * 1.9, this.py + 1.20, this.pz + bz * 1.9, this.pyaw, -0.56, slashColor, {
          length: 4.9,
          width: 0.17,
          life: 0.19,
        });
      });

      this.scheduleFlurryBeat(0.155, () => {
        if (this.pendingDefeat) return;
        this.swingCounter += 1;
        const bx = Math.sin(this.pyaw);
        const bz = Math.cos(this.pyaw);
        const rx = Math.cos(this.pyaw);
        const rz = -Math.sin(this.pyaw);
        const beat2Hex = 0xc974ff;
        this.vfx.spawnCutLine(this.px + bx * 2.0, this.py + 1.24, this.pz + bz * 2.0, this.pyaw, -0.56, beat2Hex, {
          length: 5.1,
          width: 0.19,
          life: 0.20,
        });
        this.lightningStartWorld.set(
          this.px + bx * 1.25 + rx * 1.35,
          this.py + 0.62,
          this.pz + bz * 1.25 + rz * 1.35,
        );
        this.lightningEndWorld.set(
          this.px + bx * 2.1 - rx * 1.35,
          this.py + 1.92,
          this.pz + bz * 2.1 - rz * 1.35,
        );
        this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xe8a8ff, {
          life: 0.16,
          width: 0.052,
          jaggedness: 0.34,
        });
        this.vfx.emitBurst(this.px + bx * 1.75, this.py + 1.26, this.pz + bz * 1.75, 7, beat2Hex, {
          speed: 7.0,
          spreadY: 2.8,
          scale: 0.72,
          life: 0.24,
          gravity: 3,
        });
        gameAudio.playSlash(3);
        this.resolvePlayerMeleeHits(spec);
      });
    } else if (spec.id === 'combo_3') {
      // Hit 3 — Heavy 2H Horizontal Yokogiri Waist Cleave (FAR-RIGHT -> FAR-LEFT, tiltZ -0.07, reverse false)
      gameAudio.playSlash(3);
      this.vfx.spawnAfterimage(this.px, this.py, this.pz, yaw, slashColor, 0.20);
      this.scheduleFlurryBeat(0.060, () => {
        if (this.pendingDefeat) return;
        const bx = Math.sin(this.pyaw);
        const bz = Math.cos(this.pyaw);
        this.locomotionFx.spawnSlashArc(this.px + bx * 0.45, this.py + 1.16, this.pz + bz * 0.45, this.pyaw, slashColor, {
          scale: 1.04,
          tiltZ: -0.07,
          spinSpeed: 9.4,
          life: 0.20,
          reverse: false,
          auraHex: electroAura,
        });
        this.vfx.spawnSlashArc(this.px + bx * 0.58, this.py + 1.16, this.pz + bz * 0.58, this.pyaw, slashColor, {
          scale: 1.44,
          tiltZ: -0.07,
          spinSpeed: 9.4,
          life: 0.21,
          reverse: false,
          dualLayer: true,
          auraHex: electroAura,
        });
        this.vfx.spawnCutLine(this.px + bx * 1.98, this.py + 1.16, this.pz + bz * 1.98, this.pyaw, -0.07, slashColor, {
          length: 5.2,
          width: 0.20,
          life: 0.20,
        });
        this.vfx.spawnZzzShards(this.px + bx * 1.5, this.py + 1.16, this.pz + bz * 1.5, 6, slashColor, {
          speed: 6.6,
          spreadY: 2.4,
          scale: 0.82,
          life: 0.44,
        });
      });

      this.scheduleFlurryBeat(0.165, () => {
        if (this.pendingDefeat) return;
        this.swingCounter += 1;
        const bx = Math.sin(this.pyaw);
        const bz = Math.cos(this.pyaw);
        const rx = Math.cos(this.pyaw);
        const rz = -Math.sin(this.pyaw);
        const beat2Hex = 0xd462ff;
        this.vfx.spawnAfterimage(this.px, this.py, this.pz, this.pyaw, beat2Hex, 0.20);
        this.vfx.spawnCutLine(this.px + bx * 2.02, this.py + 1.16, this.pz + bz * 2.02, this.pyaw, -0.07, beat2Hex, {
          length: 5.2,
          width: 0.20,
          life: 0.20,
        });
        this.lightningStartWorld.set(this.px + bx * 1.2 - rx * 1.55, this.py + 1.14, this.pz + bz * 1.2 - rz * 1.55);
        this.lightningEndWorld.set(this.px + bx * 1.95 + rx * 1.55, this.py + 1.18, this.pz + bz * 1.95 + rz * 1.55);
        this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xecb8ff, {
          life: 0.15,
          width: 0.055,
          jaggedness: 0.34,
        });
        this.vfx.emitBurst(this.px + bx * 1.8, this.py + 1.16, this.pz + bz * 1.8, 9, beat2Hex, {
          speed: 7.8,
          spreadY: 2.6,
          scale: 0.76,
          life: 0.24,
          gravity: 3,
        });
        gameAudio.playSlash(4);
        this.resolvePlayerMeleeHits(spec);
      });
    } else if (spec.id === 'combo_4') {
      // Hit 4 — Chambered Advancing Tsuki Piercing Thrust
      this.fovPunch = Math.max(this.fovPunch, 3.6);
      this.vfx.spawnAfterimage(this.px, this.py, this.pz, yaw, 0x38f8ff, 0.22);
      gameAudio.playSlash(4);
      this.scheduleFlurryBeat(0.065, () => {
        if (this.pendingDefeat) return;
        const bx = Math.sin(this.pyaw);
        const bz = Math.cos(this.pyaw);
        this.vfx.spawnShockwave(this.px + bx * 0.6, 0.08, this.pz + bz * 0.6, 0.35, 2.5, 0x38f8ff, 0.22);
        this.vfx.spawnCutLine(this.px + bx * 2.35, this.py + 1.18, this.pz + bz * 2.35, this.pyaw, 0.02, 0x7df9ff, {
          length: 6.4,
          width: 0.22,
          life: 0.24,
        });
        this.lightningStartWorld.set(this.px + bx * 0.55, this.py + 1.18, this.pz + bz * 0.55);
        this.lightningEndWorld.set(this.px + bx * 4.4, this.py + 1.2, this.pz + bz * 4.4);
        this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xa8faff, {
          life: 0.18,
          width: 0.068,
          jaggedness: 0.26,
        });
        this.vfx.emitBurst(this.px + bx * 2.6, this.py + 1.18, this.pz + bz * 2.6, 10, 0x38f8ff, {
          speed: 9.2,
          spreadY: 2.0,
          scale: 0.78,
          life: 0.24,
          gravity: 2,
        });
        this.vfx.spawnZzzShards(this.px + bx * 2.2, this.py + 1.18, this.pz + bz * 2.2, 8, 0x38f8ff, {
          speed: 7.4,
          spreadY: 2.2,
          scale: 0.84,
          life: 0.46,
        });
      });
    } else if (spec.id === 'combo_5') {
      // Hit 5 — Kiri-Age Rising Diagonal Sweep (LOW-LEFT -> HIGH-OVERHEAD, tiltZ -0.98, reverse true)
      this.fovPunch = Math.max(this.fovPunch, 3.8);
      this.vfx.spawnAfterimage(this.px, this.py, this.pz, yaw, slashColor, 0.22);
      gameAudio.playSlash(4);
      this.scheduleFlurryBeat(0.055, () => {
        if (this.pendingDefeat) return;
        const bx = Math.sin(this.pyaw);
        const bz = Math.cos(this.pyaw);
        this.locomotionFx.spawnSlashArc(this.px + bx * 0.48, this.py + 1.28, this.pz + bz * 0.48, this.pyaw, slashColor, {
          scale: 1.02,
          tiltZ: -0.98,
          spinSpeed: 10.4,
          life: 0.20,
          reverse: true,
          auraHex: electroAura,
        });
        this.vfx.spawnSlashArc(this.px + bx * 0.66, this.py + 1.30, this.pz + bz * 0.66, this.pyaw, slashColor, {
          scale: 1.42,
          tiltZ: -0.98,
          spinSpeed: 10.4,
          life: 0.21,
          reverse: true,
          dualLayer: true,
          auraHex: electroAura,
        });
        this.vfx.spawnCutLine(this.px + bx * 2.05, this.py + 1.30, this.pz + bz * 2.05, this.pyaw, -0.98, slashColor, {
          length: 5.4,
          width: 0.20,
          life: 0.21,
        });
      });

      this.scheduleFlurryBeat(0.155, () => {
        if (this.pendingDefeat) return;
        this.swingCounter += 1;
        this.performFlashStepBlink(0.55, 2, 0xe25cff);
        const bx = Math.sin(this.pyaw);
        const bz = Math.cos(this.pyaw);
        const rx = Math.cos(this.pyaw);
        const rz = -Math.sin(this.pyaw);
        this.vfx.spawnCutLine(this.px + bx * 2.15, this.py + 1.32, this.pz + bz * 2.15, this.pyaw, -0.98, 0xf2a4ff, {
          length: 5.8,
          width: 0.24,
          life: 0.22,
        });
        this.lightningStartWorld.set(this.px + bx * 1.25 + rx * 1.15, this.py + 0.55, this.pz + bz * 1.25 + rz * 1.15);
        this.lightningEndWorld.set(this.px + bx * 2.2 - rx * 1.15, this.py + 2.35, this.pz + bz * 2.2 - rz * 1.15);
        this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xf4c8ff, {
          life: 0.18,
          width: 0.068,
          jaggedness: 0.38,
        });
        this.vfx.spawnZzzShards(this.px + bx * 1.9, this.py + 1.28, this.pz + bz * 1.9, 9, 0xe25cff, {
          speed: 7.6,
          spreadY: 3.2,
          scale: 0.88,
          life: 0.5,
        });
        gameAudio.playSlash(5);
        this.resolvePlayerMeleeHits(spec);
      });
    } else if (spec.id === 'combo_6') {
      // Hit 6 — Heavy 2H Kabuto-Wari Overhead Guillotine Slam (TOP -> BOTTOM, tiltZ -1.43, reverse false)
      this.fovPunch = -2.2;
      this.vfx.emitBurst(this.px, this.py + 1.15, this.pz, 8, 0xffbe2e, {
        speed: 4.5,
        spreadY: 2.6,
        scale: 0.74,
        life: 0.22,
        gravity: 2,
      });
      gameAudio.playDash();

      this.scheduleFlurryBeat(0.145, () => {
        if (this.pendingDefeat) return;
        const bx = Math.sin(this.pyaw);
        const bz = Math.cos(this.pyaw);
        this.fovPunch = 6.0;
        this.trauma = Math.min(1, this.trauma + 0.34);
        this.animeFlash = 0.56;
        this.animeFlashColor = '#ffbe2e';
        this.vfx.spawnAfterimage(this.px, this.py, this.pz, this.pyaw, 0xffbe2e, 0.24);
        this.vfx.spawnZzzShards(this.px + bx * 1.9, this.py + 1.2, this.pz + bz * 1.9, 14, 0xffbe2e, {
          speed: 8.6,
          spreadY: 4.0,
          radius: 0.95,
          scale: 0.98,
          life: 0.56,
        });
        this.locomotionFx.spawnSlashArc(this.px + bx * 0.52, this.py + 1.26, this.pz + bz * 0.52, this.pyaw, 0xffbe2e, {
          scale: 1.05,
          tiltZ: -1.38,
          spinSpeed: 6.8,
          life: 0.23,
          reverse: false,
          auraHex: 0x7c1eff,
        });
        this.vfx.spawnSlashArc(this.px + bx * 0.72, this.py + 1.28, this.pz + bz * 0.72, this.pyaw, 0xffbe2e, {
          scale: 1.72,
          tiltZ: -1.43,
          spinSpeed: 11.4,
          life: 0.30,
          reverse: false,
          dualLayer: true,
          auraHex: 0x7c1eff,
        });
        this.vfx.spawnCutLine(this.px + bx * 2.35, this.py + 1.2, this.pz + bz * 2.35, this.pyaw, -1.43, 0xffe484, {
          length: 6.4,
          width: 0.28,
          life: 0.28,
        });
        this.vfx.spawnShockwave(this.px + bx * 2.0, 0.1, this.pz + bz * 2.0, 0.5, 4.4, 0xffbe2e, 0.34);
        this.lightningStartWorld.set(this.px + bx * 2.1, this.py + 2.8, this.pz + bz * 2.1);
        this.lightningEndWorld.set(this.px + bx * 2.45, this.py + 0.15, this.pz + bz * 2.45);
        this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xfff0a8, {
          life: 0.22,
          width: 0.088,
          jaggedness: 0.38,
        });
        this.vfx.emitBurst(this.px + bx * 2.25, this.py + 0.85, this.pz + bz * 2.25, 16, 0xffbe2e, {
          speed: 10.2,
          spreadY: 4.0,
          scale: 0.9,
          life: 0.3,
          gravity: 4,
        });
        gameAudio.playSlash(6);
      });
    } else if (spec.id === 'dash_strike') {
      // SHUKUCHI BATTO — Instant godspeed blink-draw
      this.performFlashStepBlink(spec.blinkDistance ?? 3.4, Math.min(3, spec.afterimageCount ?? 3), slashColor);
      this.fovPunch = Math.max(this.fovPunch, 5.0);
      this.animeFlash = 0.54;
      this.animeFlashColor = skin.accentHex;
      this.locomotionFx.spawnSlashArc(this.px + fx * 0.45, this.py + 1.15, this.pz + fz * 0.45, yaw, slashColor, {
        scale: 1.02,
        tiltZ: 0.06,
        spinSpeed: 6.8,
        life: 0.21,
        auraHex: electroAura,
      });
      this.vfx.spawnSlashArc(this.px + fx * 0.58, this.py + 1.15, this.pz + fz * 0.58, yaw, slashColor, {
        scale: 1.54,
        tiltZ: 0.06,
        spinSpeed: 10.4,
        life: 0.3,
        dualLayer: true,
        auraHex: electroAura,
      });
      this.vfx.spawnCutLine(this.px + fx * 1.5, this.py + 1.18, this.pz + fz * 1.5, yaw, 0.06, 0xe89eff, {
        length: 6.6,
        width: 0.26,
        life: 0.28,
      });
      this.lightningStartWorld.set(this.px - fx * 1.6 - rightX * 1.2, this.py + 1.2, this.pz - fz * 1.6 - rightZ * 1.2);
      this.lightningEndWorld.set(this.px + fx * 2.8 + rightX * 1.4, this.py + 1.1, this.pz + fz * 2.8 + rightZ * 1.4);
      this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xf2c2ff, {
        life: 0.2,
        width: 0.075,
        jaggedness: 0.4,
      });
      this.vfx.spawnShockwave(this.px, 0.08, this.pz, 0.35, 3.4, slashColor, 0.26);
      this.vfx.emitBurst(this.px + fx * 1.5, this.py + 1.15, this.pz + fz * 1.5, 10, slashColor, {
        speed: 8.2,
        spreadY: 2.6,
        scale: 0.8,
        life: 0.28,
        gravity: 3,
      });
      this.vfx.spawnZzzShards(this.px + fx * 1.0, this.py + 1.12, this.pz + fz * 1.0, 9, slashColor, {
        speed: 7.2,
        spreadY: 3.0,
        radius: 0.85,
        scale: 0.88,
        life: 0.52,
      });
      gameAudio.playDash();
      gameAudio.playSlash(4);
    } else if (spec.id === 'overdrive') {
      // HITEN OGI: NINE-DRAGON NOVA — Signature Overdrive Storm
      this.fovPunch = 6.8;
      this.trauma = Math.min(1, this.trauma + 0.48);
      this.animeFlash = 0.68;
      this.animeFlashColor = '#c254ff';
      this.invulnTimer = Math.max(this.invulnTimer, 0.55);
      this.vfx.spawnShockwave(this.px, 0.08, this.pz, 0.6, 8.8, 0xc254ff, 0.48);
      this.vfx.emitBurst(this.px, this.py + 1.15, this.pz, 22, 0xd86eff, {
        speed: 12.5,
        spreadY: 6.5,
        scale: 1.0,
        life: 0.44,
      });
      this.vfx.spawnZzzShards(this.px, this.py + 1.2, this.pz, 16, 0xd86eff, {
        speed: 9.0,
        spreadY: 4.5,
        radius: 1.2,
        scale: 1.02,
        life: 0.62,
      });

      const fireNovaBeat = (beatIdx: number) => {
        if (this.pendingDefeat) return;
        if (beatIdx > 0) this.swingCounter += 1;
        const baseAng = this.pyaw + beatIdx * 1.1;
        const beatColor = beatIdx === 0 ? 0xc254ff : beatIdx === 1 ? 0xe86cff : 0x9e6bff;

        this.vfx.spawnSlashArc(this.px, this.py + 1.22 + beatIdx * 0.12, this.pz, baseAng, beatColor, {
          scale: 1.78 + beatIdx * 0.14,
          tiltZ: (beatIdx - 1) * 0.42,
          spinSpeed: 14,
          life: 0.32,
          reverse: beatIdx % 2 === 1,
          dualLayer: true,
          auraHex: electroAura,
        });

        for (let k = 0; k < 2; k++) {
          const ang = baseAng + k * Math.PI;
          const ox = Math.sin(ang) * 2.0;
          const oz = Math.cos(ang) * 2.0;
          this.vfx.spawnCutLine(this.px + ox, this.py + 1.22 + k * 0.16, this.pz + oz, ang, (k === 0 ? -0.6 : 0.6), beatColor, {
            length: 6.2,
            width: 0.25,
            life: 0.3,
          });
          if (k === 0) {
            this.vfx.spawnAfterimage(this.px + ox * 0.85, this.py, this.pz + oz * 0.85, ang + Math.PI, beatColor, 0.28);
          }
          this.lightningStartWorld.set(this.px, this.py + 1.3, this.pz);
          this.lightningEndWorld.set(
            this.px + Math.sin(ang) * 5.0,
            this.py + 0.55 + k * 1.0,
            this.pz + Math.cos(ang) * 5.0,
          );
          this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xf2c2ff, {
            life: 0.22,
            width: 0.085,
            jaggedness: 0.44,
          });
        }

        if (beatIdx > 0) {
          gameAudio.playSlash(5);
          this.resolvePlayerMeleeHits(spec);
        }
      };

      fireNovaBeat(0);
      this.scheduleFlurryBeat(0.13, () => fireNovaBeat(1));
      this.scheduleFlurryBeat(0.26, () => fireNovaBeat(2));
      gameAudio.playOverdrive();
    } else if (spec.id === 'orb_red') {
      // PGR RED SIGNAL ORB — Crimson Flash forward multi-slash
      const ping = spec.pingCount ?? 1;
      const orbHex = 0xff2f6d;
      const orbAura = 0x7c0b33;
      this.fovPunch = Math.max(this.fovPunch, 2.6 + ping * 1.1);
      if (ping === 3) {
        this.animeFlash = 0.56;
        this.animeFlashColor = '#ff2f6d';
        this.performFlashStepBlink(2.2, 2, orbHex);
      } else {
        this.vfx.spawnAfterimage(this.px, this.py, this.pz, yaw, orbHex, 0.22);
      }
      this.vfx.spawnSlashArc(this.px + fx * 0.68, this.py + 1.2, this.pz + fz * 0.68, yaw, orbHex, {
        scale: 1.25 + ping * 0.16,
        tiltZ: -0.34,
        spinSpeed: 10.0 + ping * 1.2,
        life: 0.26,
        dualLayer: ping === 3,
        auraHex: orbAura,
      });
      if (ping >= 2) {
        this.vfx.spawnCutLine(this.px + fx * 2.0, this.py + 1.22, this.pz + fz * 2.0, yaw, -0.34, 0xff7098, {
          length: 4.8 + ping * 0.7,
          width: 0.2 + ping * 0.03,
          life: 0.24,
        });
      }
      this.vfx.emitBurst(this.px + fx * 1.75, this.py + 1.18, this.pz + fz * 1.75, 7 + ping * 3, orbHex, {
        speed: 7.5 + ping * 1.2,
        spreadY: 2.8,
        scale: 0.78,
        life: 0.28,
      });
      if (ping >= 2) {
        this.scheduleFlurryBeat(0.11, () => {
          if (this.pendingDefeat) return;
          this.swingCounter += 1;
          const bx = Math.sin(this.pyaw);
          const bz = Math.cos(this.pyaw);
          this.vfx.spawnAfterimage(this.px, this.py, this.pz, this.pyaw, orbHex, 0.2);
          this.vfx.spawnSlashArc(this.px + bx * 0.72, this.py + 1.24, this.pz + bz * 0.72, this.pyaw, 0xff5a8a, {
            scale: 1.36 + ping * 0.16,
            tiltZ: 0.42,
            spinSpeed: 11.8,
            life: 0.28,
            reverse: true,
            dualLayer: ping === 3,
            auraHex: orbAura,
          });
          this.vfx.spawnCutLine(this.px + bx * 2.15, this.py + 1.24, this.pz + bz * 2.15, this.pyaw, 0.42, 0xff94b5, {
            length: 5.6,
            width: 0.24,
            life: 0.24,
          });
          if (ping === 3) {
            this.vfx.spawnShockwave(this.px + bx * 1.7, 0.12, this.pz + bz * 1.7, 0.4, 4.6, orbHex, 0.34);
          }
          gameAudio.playSlash(4);
          this.resolvePlayerMeleeHits(spec);
        });
      }
      gameAudio.playSlash(2 + ping);
    } else if (spec.id === 'orb_yellow') {
      // PGR YELLOW SIGNAL ORB — Thunder Cyclone 360° armor-shredding whirl
      const ping = spec.pingCount ?? 1;
      const orbHex = 0xffd24a;
      const orbAura = 0x9e5400;
      this.fovPunch = Math.max(this.fovPunch, 2.5 + ping * 1.1);
      if (ping === 3) {
        this.animeFlash = 0.56;
        this.animeFlashColor = '#ffd24a';
      }
      this.vfx.spawnShockwave(this.px, 0.12, this.pz, 0.4, 3.4 + ping * 1.0, orbHex, 0.34);
      this.vfx.spawnSlashArc(this.px, this.py + 1.12, this.pz, yaw, orbHex, {
        scale: 1.38 + ping * 0.18,
        tiltZ: 0.06,
        spinSpeed: 12.8 + ping * 1.2,
        life: 0.28,
        dualLayer: ping === 3,
        auraHex: orbAura,
      });
      this.vfx.emitBurst(this.px, this.py + 1.15, this.pz, 8 + ping * 3, orbHex, {
        speed: 8.0 + ping * 1.2,
        spreadY: 3.2,
        scale: 0.82,
        life: 0.3,
      });
      for (let k = 0; k < Math.min(3, ping); k++) {
        const ang = yaw + (k / Math.max(1, Math.min(3, ping))) * Math.PI * 2;
        this.lightningStartWorld.set(this.px, this.py + 1.2, this.pz);
        this.lightningEndWorld.set(
          this.px + Math.sin(ang) * (2.6 + ping * 0.7),
          this.py + 0.85 + (k % 2) * 0.45,
          this.pz + Math.cos(ang) * (2.6 + ping * 0.7),
        );
        this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xfff099, {
          life: 0.18,
          width: 0.068,
          jaggedness: 0.38,
        });
      }
      if (ping >= 2) {
        this.scheduleFlurryBeat(0.13, () => {
          if (this.pendingDefeat) return;
          this.swingCounter += 1;
          this.vfx.spawnSlashArc(this.px, this.py + 1.3, this.pz, this.pyaw + Math.PI, 0xffe478, {
            scale: 1.48 + ping * 0.18,
            tiltZ: -0.18,
            spinSpeed: 14,
            life: 0.28,
            reverse: true,
            dualLayer: ping === 3,
            auraHex: orbAura,
          });
          gameAudio.playSlash(5);
          this.resolvePlayerMeleeHits(spec);
        });
      }
      gameAudio.playSlash(3 + Math.min(2, ping));
    } else if (spec.id === 'orb_blue') {
      // PGR BLUE SIGNAL ORB — Phase Blitz electro-blink + Speed/ATK Overclock buff
      const ping = spec.pingCount ?? 1;
      const orbHex = 0x22e5ff;
      const orbAura = 0x1538a8;
      this.performFlashStepBlink(spec.blinkDistance ?? 2.2 + ping * 0.9, Math.min(3, 1 + ping), orbHex);
      this.fovPunch = Math.max(this.fovPunch, 3.0 + ping * 1.1);
      if (ping === 3) {
        this.animeFlash = 0.54;
        this.animeFlashColor = '#22e5ff';
      }
      this.vfx.spawnShockwave(this.px, 0.1, this.pz, 0.35, 3.0 + ping * 0.85, orbHex, 0.3);
      this.vfx.spawnSlashArc(this.px + fx * 0.62, this.py + 1.18, this.pz + fz * 0.62, yaw, orbHex, {
        scale: 1.28 + ping * 0.16,
        tiltZ: 0.56,
        spinSpeed: 11.0,
        life: 0.26,
        dualLayer: ping === 3,
        auraHex: orbAura,
      });
      if (ping >= 2) {
        this.vfx.spawnCutLine(this.px + fx * 1.85, this.py + 1.2, this.pz + fz * 1.85, yaw, 0.56, 0x99f6ff, {
          length: 5.0 + ping * 0.7,
          width: 0.22,
          life: 0.24,
        });
      }
      this.vfx.spawnZzzShards(this.px, this.py + 1.1, this.pz, 5 + ping * 2, orbHex, {
        speed: 6.4,
        spreadY: 2.8,
        radius: 0.9,
        scale: 0.82,
        life: 0.5,
      });
      gameAudio.playDash();
      gameAudio.playSlash(2 + ping);
    } else if (spec.id === 'sword_wave') {
      // PGR ALPHA CORE PASSIVE — Piercing 3D Crescent Sword Wave
      const altSign = this.swingCounter % 2 === 0 ? 1 : -1;
      const tiltZ = altSign * 0.16;
      const waveHex = 0xff2f6d;
      const waveAura = 0x5c11c9;
      this.fovPunch = Math.max(this.fovPunch, 3.6);
      this.animeFlash = 0.36;
      this.animeFlashColor = '#ff2f6d';

      this.vfx.spawnAfterimage(this.px, this.py, this.pz, yaw, waveHex, 0.2);
      this.vfx.spawnSlashArc(this.px + fx * 0.72, this.py + 1.22, this.pz + fz * 0.72, yaw, waveHex, {
        scale: 1.48,
        tiltZ,
        spinSpeed: 11.8,
        life: 0.26,
        reverse: altSign < 0,
        dualLayer: true,
        auraHex: waveAura,
      });
      this.vfx.spawnCutLine(this.px + fx * 2.2, this.py + 1.22, this.pz + fz * 2.2, yaw, tiltZ, 0xff9ec2, {
        length: 5.8,
        width: 0.22,
        life: 0.24,
      });

      // Launch real 3D piercing Crescent Sword Wave projectile across the arena
      this.spawnSwordWave3D(
        this.px + fx * 1.25,
        this.py + 1.18,
        this.pz + fz * 1.25,
        yaw,
        Math.round(spec.damage * skin.damageMul),
        waveHex,
        tiltZ,
      );
      gameAudio.playSwordWave();
    } else {
      // HEAVEN SPLIT BREAKER (helm_breaker), TENGU RISING CUT (rising_slash), SAKATE VORTEX BREAKER (spin_slash), COUNTER THRUST (counter_strike)
      const tiltZ =
        spec.id === 'helm_breaker'
          ? 1.5
          : spec.id === 'rising_slash'
            ? 0.72
            : spec.id === 'counter_strike'
              ? 0.04
              : -0.18;
      this.vfx.spawnAfterimage(this.px, this.py, this.pz, yaw, slashColor, 0.22);
      if (spec.id === 'counter_strike') {
        this.fovPunch = Math.max(this.fovPunch, 4.4);
        this.vfx.spawnShockwave(this.px + fx * 0.55, 0.08, this.pz + fz * 0.55, 0.4, 3.2, slashColor, 0.26);
        this.vfx.spawnCutLine(this.px + fx * 2.4, this.py + 1.2, this.pz + fz * 2.4, yaw, 0.04, 0xfff3a8, {
          length: 6.6,
          width: 0.24,
          life: 0.26,
        });
        this.lightningStartWorld.set(this.px + fx * 0.6, this.py + 1.18, this.pz + fz * 0.6);
        this.lightningEndWorld.set(this.px + fx * 4.6, this.py + 1.2, this.pz + fz * 4.6);
        this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, 0xfff3a8, {
          life: 0.2,
          width: 0.075,
          jaggedness: 0.28,
        });
      } else {
        this.vfx.spawnSlashArc(this.px + fx * 0.62, this.py + 1.2, this.pz + fz * 0.62, yaw, slashColor, {
          scale: spec.isRadial ? 1.52 : 1.32,
          tiltZ,
          spinSpeed: spec.isRadial ? 12.6 : 8.4,
          life: Math.max(0.24, spec.duration * 0.85),
          dualLayer: isHeavyOrFinisher,
          auraHex: electroAura,
        });
        this.vfx.spawnCutLine(this.px + fx * 1.85, this.py + 1.25, this.pz + fz * 1.85, yaw, tiltZ, slashColor, {
          length: 5.2,
          width: 0.22,
          life: 0.24,
        });
      }
      if (spec.id === 'spin_slash') {
        this.scheduleFlurryBeat(0.165, () => {
          if (this.pendingDefeat) return;
          this.swingCounter += 1;
          const bx = Math.sin(this.pyaw);
          const bz = Math.cos(this.pyaw);
          this.vfx.spawnAfterimage(this.px, this.py, this.pz, this.pyaw, slashColor, 0.20);
          this.vfx.spawnSlashArc(this.px + bx * 0.45, this.py + 1.22, this.pz + bz * 0.45, this.pyaw, 0xff5ec8, {
            scale: 1.52,
            tiltZ: 0.24,
            spinSpeed: 9.6,
            life: 0.24,
            reverse: true,
            dualLayer: true,
            auraHex: electroAura,
          });
          this.vfx.spawnShockwave(this.px + bx * 0.85, 0.09, this.pz + bz * 0.85, 0.45, 3.2, 0xff3fb4, 0.24);
          gameAudio.playSlash(5);
          this.resolvePlayerMeleeHits(spec);
        });
      }
      gameAudio.playSlash(spec.id === 'helm_breaker' ? 6 : spec.id === 'counter_strike' ? 5 : Math.max(2, this.comboState.step));
    }
  }

  private getMoveInputVector(): { x: number; z: number; len: number } {
    let x = 0;
    let z = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) z -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) z += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) x -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) x += 1;
    const len = Math.hypot(x, z);
    if (len > 0) {
      x /= len;
      z /= len;
    }
    return { x, z, len };
  }

  // =========================================================================
  // MAIN SIMULATION & RENDER LOOP (Software-WebGL paced via afterDraw)
  // =========================================================================
  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = window.requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTimeMs) / 1000);
    this.lastTimeMs = now;
    const dt = Math.min(rawDt, 0.05);

    if (this.gameState === 'title') {
      this.updateTitleShowcase(dt);
    } else if (this.gameState === 'playing') {
      this.updateGameplay(dt);
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.scheduleNextFrame();
  }

  private updateTitleShowcase(dt: number): void {
    this.titleOrbitAngle += dt * 0.24;
    this.updateArenaAnimations(dt);

    if (this.playerModel) {
      const skin = OPERATIVE_SKINS[this.skinId];
      this.playerModel.mixer?.update(dt);
      applyKatanaCombatPose(this.playerModel, {
        mode: 'title',
        dt,
        time: this.titleOrbitAngle * 2.5,
        skinId: this.skinId,
        stanceProfile: skin.stanceProfile,
        combatStyle: this.sectorId === 'duel_1v1' ? 'weapon' : this.combatStyle,
      });
      this.playerModel.root.position.set(this.px, this.py, this.pz);
      this.playerShadow.position.set(this.px, 0.02, this.pz);
    }

    // Animate title showcase actors (either 1v1 Martial Rival faceoff or ambient hover-drones)
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.archetype === 'martial_rival') {
        e.model.mixer?.update(dt);
        e.y = 0.24;
        e.yaw = Math.atan2(this.px - e.x, this.pz - e.z);
        e.model.root.position.set(e.x, e.y, e.z);
        e.model.root.rotation.y = e.yaw;
        applyKatanaCombatPose(e.model, {
          mode: 'idle',
          dt,
          time: this.titleOrbitAngle * 2.5 + 1.1,
          combatStyle: this.sectorId === 'duel_1v1' ? 'weapon' : 'hand_to_hand',
        });
        e.shadow.position.set(e.x, 0.02, e.z);
        continue;
      }
      const ang = this.titleOrbitAngle * 1.4 + i * Math.PI;
      e.x = Math.sin(ang) * 9.8;
      e.z = Math.cos(ang) * 9.8;
      e.y = e.hoverHeight + Math.sin(this.titleOrbitAngle * 3 + i) * 0.35;
      e.model.root.position.set(e.x, e.y, e.z);
      e.model.root.rotation.y = ang + Math.PI * 0.5;
      e.shadow.position.set(e.x, 0.015, e.z);
    }

    // Offset camera so hero sits comfortably on the right half while title lockup has clear left negative space
    const camRadius = 6.2;
    this.camera.position.set(
      Math.sin(this.titleOrbitAngle) * camRadius - 1.4,
      2.65 + Math.sin(this.titleOrbitAngle * 0.6) * 0.25,
      Math.cos(this.titleOrbitAngle) * camRadius + 1.2,
    );
    this.camera.lookAt(-1.1, 1.45, 0);

    // Emit subtle floating ZZZ Hollow digital motes around the showcased operative
    this.titlePetalTimer += dt;
    if (this.titlePetalTimer >= 0.24) {
      this.titlePetalTimer = 0;
      const skin = OPERATIVE_SKINS[this.skinId];
      this.vfx.spawnZzzShards(this.px, this.py + 0.65, this.pz, 2, skin.bladeColorHex, {
        speed: 0.75,
        radius: 1.55,
        scale: 0.68,
        life: 1.5,
        tickRatio: 0.3,
        inkRatio: 0.1,
        floatUp: true,
      });
    }
    this.vfx.update(dt, this.camera.quaternion);
  }

  private updateArenaAnimations(dt: number): void {
    if (!this.arena) return;
    const t = performance.now() * 0.001;
    for (const p of this.arena.animatedProps) {
      p.obj.position.y = p.baseY + Math.sin(t * p.speed + p.phase) * 0.35;
      if (p.rotSpeed !== 0) {
        p.obj.rotation.z += p.rotSpeed * dt;
      }
    }
  }

  private updateGameplay(dt: number): void {
    this.elapsedSec += dt;
    this.updateArenaAnimations(dt);

    // Real-time action input buffer stays alive across weighty hitstop frames
    stepActionInputBuffer(this.actionBuffer, dt);

    // Weighty ZZZ-inspired hitstop: crisp freeze followed by smooth elastic slow-motion release
    let simDt = dt;
    if (this.hitstopTimer > 0) {
      simDt = 0;
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    } else if (this.hitstopReleaseTimer > 0) {
      const releaseScale = computeHitstopReleaseTimeScale(
        this.hitstopReleaseTimer,
        this.hitstopReleaseDuration,
        this.hitstopReleaseStartScale,
      );
      simDt = dt * releaseScale;
      this.hitstopReleaseTimer = Math.max(0, this.hitstopReleaseTimer - dt);
      if (this.hitstopReleaseTimer === 0) {
        this.hitstopReleaseStartScale = 1.0;
      }
    }

    if (this.announcementTimer > 0) {
      this.announcementTimer = Math.max(0, this.announcementTimer - dt);
      if (this.announcementTimer === 0) this.announcement = null;
    }

    if (this.parryFlashTimer > 0) {
      this.parryFlashTimer = Math.max(0, this.parryFlashTimer - dt);
    }

    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 1.9);
    }

    if (this.animeFlash > 0) {
      this.animeFlash = Math.max(0, this.animeFlash - dt * 3.4);
    }

    if (this.wipeoutTimer > 0) {
      this.wipeoutTimer = Math.max(0, this.wipeoutTimer - dt);
    }

    // Update 3D-Projected ZZZ Floating Comic Damage Popups
    if (this.damagePopups.length > 0) {
      for (let i = this.damagePopups.length - 1; i >= 0; i--) {
        const dp = this.damagePopups[i];
        dp.age += dt;
        if (dp.age >= dp.maxAge) {
          this.damagePopups.splice(i, 1);
          continue;
        }
        dp.wy += dp.vy * dt;
        dp.vy *= Math.exp(-5.2 * dt);
        this.projScratchVec.set(dp.wx, dp.wy, dp.wz).project(this.camera);
        if (this.projScratchVec.z < 1.0) {
          dp.screenX = THREE.MathUtils.clamp((this.projScratchVec.x * 0.5 + 0.5) * 100, 10, 90);
          dp.screenY = THREE.MathUtils.clamp((-this.projScratchVec.y * 0.5 + 0.5) * 100, 12, 84);
        }
      }
    }

    if (this.pendingDefeat) {
      this.defeatBeatTimer -= dt;
      this.vfx.update(dt, this.camera.quaternion);
      this.locomotionFx.update(dt, this.camera);
      this.updateCamera(dt);
      if (this.defeatBeatTimer <= 0) {
        this.finishRun(false);
      }
      return;
    }

    if (simDt > 0) {
      stepPgrState(this.pgr, simDt);
      if (this.bladeClashCooldown > 0) {
        this.bladeClashCooldown = Math.max(0, this.bladeClashCooldown - simDt);
      }

      // Advance scheduled multi-hit flurry beats & flash-step trails at full player speed
      if (this.pendingFlurryBeats.length > 0) {
        for (let i = this.pendingFlurryBeats.length - 1; i >= 0; i--) {
          const beat = this.pendingFlurryBeats[i];
          beat.delay -= simDt;
          if (beat.delay <= 0) {
            this.pendingFlurryBeats.splice(i, 1);
            beat.fn();
          }
        }
      }
      this.updatePlayer(simDt);
      this.updateSwordWaves(simDt);
      this.updateEnemies(simDt);
      this.updateDroppedWeapons(simDt);
      this.updateProjectiles(simDt);
      this.updateBarrels(simDt);
      this.checkWaveClear(simDt);
    }

    this.vfx.update(dt, this.camera.quaternion);
    this.locomotionFx.update(dt, this.camera);
    this.updateCamera(dt);

    // Throttle HUD emissions to <= 12Hz so React never causes frame stutter
    this.hudThrottleTimer += dt;
    if (this.hudThrottleTimer >= 0.085) {
      this.hudThrottleTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    const sector = SECTORS[this.sectorId];
    const skin = OPERATIVE_SKINS[this.skinId];

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.dodgeCounterWindow > 0) this.dodgeCounterWindow = Math.max(0, this.dodgeCounterWindow - dt);
    if (this.counterWindow > 0) this.counterWindow = Math.max(0, this.counterWindow - dt);
    if (this.chainAttackWindow > 0) {
      this.chainAttackWindow = Math.max(0, this.chainAttackWindow - dt);
      if (this.chainAttackWindow === 0) this.chainAttackTargetId = null;
    }
    if (this.playerHitFlash > 0) this.playerHitFlash = Math.max(0, this.playerHitFlash - dt * 5);
    if (this.zanshinTimer > 0) this.zanshinTimer = Math.max(0, this.zanshinTimer - dt);
    if (this.landingTimer > 0) this.landingTimer = Math.max(0, this.landingTimer - dt);
    if (this.runStopTimer > 0) this.runStopTimer = Math.max(0, this.runStopTimer - dt);
    if (this.airFlipTimer > 0) this.airFlipTimer = Math.max(0, this.airFlipTimer - dt);
    if (this.hitReactionTimer > 0) this.hitReactionTimer = Math.max(0, this.hitReactionTimer - dt);
    if (this.playerKnockbackTimer > 0) {
      this.playerKnockbackTimer = Math.max(0, this.playerKnockbackTimer - dt);
    }

    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer = Math.max(0, this.comboDecayTimer - dt);
      if (this.comboDecayTimer === 0) {
        this.comboCount = 0;
      }
    }

    // Passive energy trickle in Dojo
    if (sector.isPractice) {
      this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + dt * 14);
    }

    // Step Combat Gods defensive state machines (guard stamina, micro-weave slip, counter chain window, player Daze stun)
    const wasPlayerStaggered = this.playerDaze.staggerTimer > 0;
    this.playerDazeDecayDelay = stepPlayerDazeState(this.playerDaze, this.playerDazeDecayDelay, dt);
    if (wasPlayerStaggered && this.playerDaze.staggerTimer === 0) {
      this.emitHud();
    }

    const effectiveGuarding =
      this.isGuarding &&
      !this.comboState.activeAttack &&
      this.guardDefense.guardBrokenTimer <= 0 &&
      this.playerDaze.staggerTimer <= 0 &&
      this.microWeave.activeTimer <= 0;
    stepGuardDefenseState(this.guardDefense, effectiveGuarding, dt);
    const weaveTick = stepMicroWeave(this.microWeave, dt);
    stepCounterChainWindow(this.counterChain, dt);
    this.counterWindow = this.counterChain.windowTimer;
    if (this.guardPushbackTimer > 0) {
      this.guardPushbackTimer = Math.max(0, this.guardPushbackTimer - dt);
    }
    if (this.guardDefense.guardBrokenTimer > 0 || this.playerDaze.staggerTimer > 0) {
      this.isGuarding = false;
      this.jumpBufferTimer = 0;
    }

    // Flush any generously buffered dash / micro-weave / launcher / special as soon as legal
    if (this.hitstopTimer <= 0 && this.actionBuffer.kind && this.actionBuffer.timer > 0) {
      const k = this.actionBuffer.kind;
      const activeAtk = this.comboState.activeAttack;
      if (k === 'dash' && this.dashCooldown <= 0.14) {
        consumeBufferedAction(this.actionBuffer);
        this.tryDash();
      } else if (k === 'weave' && this.microWeave.cooldownTimer <= 0) {
        consumeBufferedAction(this.actionBuffer);
        this.tryMicroWeave();
      } else if (
        k === 'launcher' &&
        (!activeAtk || this.comboState.attackTimer >= activeAtk.duration * 0.45)
      ) {
        consumeBufferedAction(this.actionBuffer);
        this.tryTriggerLauncher();
      } else if (k === 'special_flurry' || k === 'special_shockwave' || k === 'special_dash_through') {
        consumeBufferedAction(this.actionBuffer);
        const moveKind =
          k === 'special_flurry'
            ? 'flurry'
            : k === 'special_shockwave'
              ? 'shockwave'
              : 'dash_through';
        this.tryTriggerSpecialMove(moveKind);
      }
    }

    // Step combo state machine & execute buffered inputs (upgrade buffered hits into Counter Chain when active!)
    const comboTick = stepComboState(this.comboState, dt, {
      isAirborne: !this.grounded && this.py > 0.45,
      isDashing: this.dashTimer > 0,
      energy: this.pEnergy,
      skinId: this.skinId,
      combatStyle: this.combatStyle,
    });
    if (comboTick.started) {
      if (
        this.combatStyle === 'hand_to_hand' &&
        this.counterChain.windowTimer > 0 &&
        (comboTick.started.id.startsWith('combo_') || comboTick.started.id === 'spin_slash')
      ) {
        const nextCounter = advanceCounterChain(this.counterChain);
        if (nextCounter) {
          this.counterWindow = this.counterChain.windowTimer;
          this.comboState.activeAttack = nextCounter.spec;
          this.comboState.attackTimer = 0;
          this.comboState.step = nextCounter.step;
          this.onAttackStarted(nextCounter.spec);
          this.emitHud();
        } else {
          this.pEnergy = Math.max(0, this.pEnergy - comboTick.energySpent);
          this.onAttackStarted(comboTick.started);
        }
      } else if (
        this.combatStyle === 'weapon' &&
        this.pgr.swordWaves > 0 &&
        comboTick.started.id.startsWith('combo_') &&
        consumeSwordWave(this.pgr)
      ) {
        this.comboState.activeAttack = SWORD_WAVE_SPEC;
        this.comboState.attackTimer = 0;
        this.comboState.step = 0;
        this.onAttackStarted(SWORD_WAVE_SPEC);
        this.emitHud();
      } else {
        this.pEnergy = Math.max(0, this.pEnergy - comboTick.energySpent);
        this.onAttackStarted(comboTick.started);
      }
    }

    // Detect clean combo completion (without chaining) -> trigger Zanshin / Chiburi recovery
    if (
      this.wasAttacking &&
      !this.comboState.activeAttack &&
      this.grounded &&
      this.dashTimer <= 0 &&
      !this.isGuarding &&
      !weaveTick.active &&
      this.guardDefense.guardBrokenTimer <= 0
    ) {
      this.zanshinTimer = this.zanshinDuration;
      this.lastFinishedAttackId = this.prevActiveAttackId;
    }
    this.wasAttacking = Boolean(this.comboState.activeAttack);
    this.prevActiveAttackId = this.comboState.activeAttack?.id;

    // Guard timer (tracks tight-window 0.18s parry elapsed time + sustained turtle detection)
    if (effectiveGuarding) {
      this.guardElapsed += dt;
      this.playerGuardHoldTimer += dt;
    } else {
      this.guardElapsed = 0;
      this.playerGuardHoldTimer = 0;
    }

    // Movement & velocity damping (Blue Signal Orb Phase Blitz grants +14% Overclock speed)
    const move = this.getMoveInputVector();
    const blueSpeedMul = this.pgr.blueBuffTimer > 0 ? 1.14 : 1.0;
    const baseSpeed = 8.2 * skin.speedMul * blueSpeedMul;

    let usedFreeSprintLocomotion = false;
    if (this.skidDustCooldown > 0) this.skidDustCooldown = Math.max(0, this.skidDustCooldown - dt);
    if (this.bankDustCooldown > 0) this.bankDustCooldown = Math.max(0, this.bankDustCooldown - dt);

    if (this.guardDefense.guardBrokenTimer > 0 || this.playerDaze.staggerTimer > 0) {
      // Guard-Broken / Daze Staggered: heavy backward slide with grounded heel skid dust & locked controls
      const gbDamp = Math.exp(-6.2 * dt);
      this.pvx *= gbDamp;
      this.pvz *= gbDamp;
      const slideSpd = Math.hypot(this.pvx, this.pvz);
      if (this.grounded && slideSpd > 2.4 && this.skidDustCooldown <= 0) {
        this.locomotionFx.emitDustPuffs(
          this.px,
          this.py,
          this.pz,
          this.pvx / slideSpd,
          this.pvz / slideSpd,
          3,
          { spread: 0.26, speed: 2.2, lift: 0.85, scale: 0.9, life: 0.28 },
        );
        this.skidDustCooldown = 0.08;
      }
      this.sprintLocomotion.sprintMomentum = 0;
      this.sprintLocomotion.burstOffTimer = 0;
      this.burstOffRatio = 0;
      this.sprintTrailIntensity = 0;
      this.isPeakSprinting = false;
    } else if (this.guardPushbackTimer > 0) {
      // Physical guard pushback slide: boots dig into the floor against heavy impact!
      const pbDamp = Math.exp(-8.8 * dt);
      this.pvx *= pbDamp;
      this.pvz *= pbDamp;
      const slideSpd = Math.hypot(this.pvx, this.pvz);
      if (this.grounded && slideSpd > 2.2 && this.skidDustCooldown <= 0) {
        this.locomotionFx.emitDustPuffs(
          this.px,
          this.py,
          this.pz,
          this.pvx / slideSpd,
          this.pvz / slideSpd,
          3,
          { spread: 0.24, speed: 2.1, lift: 0.72, scale: 0.82, life: 0.24 },
        );
        this.skidDustCooldown = 0.075;
      }
      this.sprintLocomotion.sprintMomentum = 0;
      this.sprintLocomotion.burstOffTimer = 0;
      this.burstOffRatio = 0;
      this.sprintTrailIntensity = 0;
      this.isPeakSprinting = false;
    } else if (weaveTick.active) {
      // Tight-pocket Combat Gods Micro-Weave: razor-sharp lateral slip or low duck off the strike line
      const slipArc = Math.sin(weaveTick.progress * Math.PI);
      const slipSpeed = this.microWeave.dir === 0 ? 2.4 * slipArc : 9.4 * slipArc;
      this.pvx = this.weaveDirX * slipSpeed;
      this.pvz = this.weaveDirZ * slipSpeed;
      this.sprintLocomotion.sprintMomentum = 0.25;
      this.sprintLocomotion.burstOffTimer = 0;
      this.burstOffRatio = 0;
      this.sprintTrailIntensity = 0;
      this.isPeakSprinting = false;
    } else if (this.dashTimer > 0) {
      const prevDash = this.dashTimer;
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const p = 1 - this.dashTimer / this.dashDuration;
      // Wuthering Waves Impulse-Glide curve: crisp burst decelerating smoothly into run stride
      const speedCurve = computeDashGlideSpeed(p, 21.5, baseSpeed);
      this.pvx = this.dashDirX * speedCurve;
      this.pvz = this.dashDirZ * speedCurve;
      if (p < 0.12 && this.grounded && this.bankDustCooldown <= 0) {
        this.locomotionFx.emitDustPuffs(this.px, this.py, this.pz, -this.dashDirX, -this.dashDirZ, 5, {
          spread: 0.32,
          speed: 3.8,
          lift: 1.35,
          scale: 1.05,
          life: 0.32,
        });
        this.bankDustCooldown = 0.08;
      }
      if (prevDash > 0 && this.dashTimer === 0) {
        // Subtle foot-plant absorption squash + dust kick when dodge finishes
        this.squashX = 1.07;
        this.squashY = 0.93;
      }
      this.sprintLocomotion.sprintMomentum = 0.45;
      this.sprintLocomotion.burstOffTimer = 0;
      this.burstOffRatio = 0;
      this.sprintTrailIntensity = 0;
      this.isPeakSprinting = false;
    } else if (this.comboState.activeAttack) {
      const atkSpec = this.comboState.activeAttack;
      if (atkSpec.isDashThrough && this.dashThroughTarget) {
        const dtTarget = this.dashThroughTarget;
        const p = Math.min(1, this.comboState.attackTimer / Math.max(0.01, atkSpec.duration));
        const glideT = Math.min(1, p / 0.68);
        const ease = 1 - Math.pow(1 - glideT, 2.6);
        this.px = THREE.MathUtils.lerp(dtTarget.startX, dtTarget.endX, ease);
        this.pz = THREE.MathUtils.lerp(dtTarget.startZ, dtTarget.endZ, ease);
        this.pvx = 0;
        this.pvz = 0;
        this.locomotionFx.sampleSpeedTrails(this.px, this.py, this.pz, this.pyaw, 1 - p * 0.5, dt);
        if (p >= 0.68) {
          this.pyaw = dtTarget.postYaw;
        }
      } else if (atkSpec.isHandToHand) {
        // Continuous physical forward lunge / motion-warping during startup & early strike frames
        const locked = this.lockedTargetId
          ? this.enemies.find((e) => e.id === this.lockedTargetId && e.state !== 'ko')
          : null;
        const warp = computeHandToHandMotionWarp(
          { x: this.px, z: this.pz },
          this.pyaw,
          locked
            ? {
                x: locked.x,
                z: locked.z,
                bodyRadius: this.getEnemyBodyRadius(locked),
              }
            : null,
          atkSpec,
          this.comboState.attackTimer,
        );
        if (warp.warping) {
          const yawDiff = normalizeAngle(warp.facingYaw - this.pyaw);
          this.pyaw += yawDiff * (1 - Math.exp(-18 * dt));
          this.pvx = warp.vx;
          this.pvz = warp.vz;
        } else if (warp.inContactRange) {
          this.pvx = 0;
          this.pvz = 0;
        } else {
          const damp = Math.exp(-11.5 * dt);
          this.pvx *= damp;
          this.pvz *= damp;
        }
      } else {
        // Continuous subtle sword lunge / motion-warping during startup & early strike frames
        const locked = this.lockedTargetId
          ? this.enemies.find((e) => e.id === this.lockedTargetId && e.state !== 'ko')
          : null;
        const bladeWarp = computeBladeMotionWarp(
          { x: this.px, z: this.pz },
          this.pyaw,
          locked
            ? {
                x: locked.x,
                z: locked.z,
                bodyRadius: this.getEnemyBodyRadius(locked),
              }
            : null,
          atkSpec,
          this.comboState.attackTimer,
        );
        if (bladeWarp.warping) {
          const yawDiff = normalizeAngle(bladeWarp.facingYaw - this.pyaw);
          this.pyaw += yawDiff * (1 - Math.exp(-18 * dt));
          this.pvx = bladeWarp.vx;
          this.pvz = bladeWarp.vz;
        } else if (bladeWarp.inContactRange) {
          this.pvx = 0;
          this.pvz = 0;
        } else {
          const damp = Math.exp(-11.5 * dt);
          this.pvx *= damp;
          this.pvz *= damp;
        }
      }
      this.sprintLocomotion.sprintMomentum = 0;
      this.sprintLocomotion.burstOffTimer = 0;
      this.burstOffRatio = 0;
      this.sprintTrailIntensity = 0;
      this.isPeakSprinting = false;
    } else if (this.playerKnockbackTimer > 0) {
      // Preserve directional knockback momentum from Rival heavy/wall-send strikes!
      const kbDamp = Math.exp(-2.8 * dt);
      this.pvx *= kbDamp;
      this.pvz *= kbDamp;
      this.sprintLocomotion.sprintMomentum = 0;
      this.sprintLocomotion.burstOffTimer = 0;
      this.burstOffRatio = 0;
      this.sprintTrailIntensity = 0;
      this.isPeakSprinting = false;
    } else {
      usedFreeSprintLocomotion = true;
      this.sprintLocomotion.vx = this.pvx;
      this.sprintLocomotion.vz = this.pvz;
      this.sprintLocomotion.yaw = this.pyaw;

      const loc = stepSprintLocomotion(this.sprintLocomotion, {
        inputX: move.x,
        inputZ: move.z,
        inputLen: move.len,
        baseSpeed,
        grounded: this.grounded,
        isGuarding: this.isGuarding,
        dt,
      });

      this.pvx = loc.vx;
      this.pvz = loc.vz;
      let nextYaw = loc.yaw;
      const lockCand = this.lockedTargetId
        ? this.enemies.find((e) => e.id === this.lockedTargetId && e.state !== 'ko')
        : null;
      if (lockCand && move.len > 0.1) {
        const ldx = lockCand.x - this.px;
        const ldz = lockCand.z - this.pz;
        const lDist = Math.hypot(ldx, ldz);
        if (lDist > 0.2 && (effectiveGuarding || lDist <= 5.8)) {
          const dotToward = (move.x * ldx + move.z * ldz) / (Math.max(1e-4, move.len) * lDist);
          if (effectiveGuarding || dotToward >= -0.2) {
            const targetYaw = Math.atan2(ldx, ldz);
            nextYaw = this.pyaw + normalizeAngle(targetYaw - this.pyaw) * (1 - Math.exp(-14.5 * dt));
          }
        }
      }
      this.pyaw = nextYaw;
      this.turnTilt = loc.bankAngle;
      this.burstOffRatio = loc.burstOffRatio;
      this.sprintTrailIntensity = loc.trailIntensity;
      this.isPeakSprinting = loc.isPeakSpeed;

      if (loc.triggeredBurstOff) {
        // Explosive Combat Gods launch burst: punchy dust spray behind heels + elastic launch stretch + subtle FOV kick
        this.locomotionFx.emitDustPuffs(
          this.px,
          this.py,
          this.pz,
          -Math.sin(this.pyaw),
          -Math.cos(this.pyaw),
          7,
          { spread: 0.34, speed: 4.3, lift: 1.55, scale: 1.18, life: 0.36 },
        );
        this.squashX = 0.87;
        this.squashY = 1.13;
        this.fovPunch = Math.max(this.fovPunch, 2.2);
      }

      if (loc.triggeredSkid) {
        const slideSpeed = Math.max(0.01, Math.hypot(this.pvx, this.pvz));
        const slideX = this.pvx / slideSpeed;
        const slideZ = this.pvz / slideSpeed;
        this.locomotionFx.emitDustPuffs(this.px, this.py, this.pz, slideX, slideZ, 6, {
          spread: 0.36,
          speed: 3.4,
          lift: 1.25,
          scale: 1.12,
          life: 0.38,
        });
        this.skidDustCooldown = 0.06;
        this.squashX = 1.12;
        this.squashY = 0.88;
      }

      if (loc.isSkidding) {
        this.runStopTimer = Math.max(this.runStopTimer, this.sprintLocomotion.skidTimer);
        this.zanshinTimer = 0;
        if (loc.skidProgress < 0.62 && this.skidDustCooldown <= 0) {
          const slideSpeed = Math.max(0.01, Math.hypot(this.pvx, this.pvz));
          this.locomotionFx.emitDustPuffs(
            this.px,
            this.py,
            this.pz,
            this.pvx / slideSpeed,
            this.pvz / slideSpeed,
            2,
            { spread: 0.28, speed: 2.2, lift: 1.0, scale: 0.92, life: 0.3 },
          );
          this.skidDustCooldown = 0.055;
        }
      }

      if (loc.emitFootDust) {
        this.locomotionFx.emitDustPuffs(
          this.px,
          this.py,
          this.pz,
          -Math.sin(this.pyaw),
          -Math.cos(this.pyaw),
          loc.isPeakSpeed ? 3 : 2,
          {
            spread: 0.24,
            speed: loc.isPeakSpeed ? 3.2 : 2.3,
            lift: 1.05,
            scale: loc.isPeakSpeed ? 0.96 : 0.78,
            life: 0.3,
          },
        );
      }

      // Sharp corner carve banking dust kick
      if (this.grounded && Math.abs(loc.bankAngle) > 0.36 && loc.horizSpeed > 7.5 && this.bankDustCooldown <= 0) {
        const rightX = Math.cos(this.pyaw);
        const rightZ = -Math.sin(this.pyaw);
        const sideSign = loc.bankAngle >= 0 ? 1 : -1;
        this.locomotionFx.emitDustPuffs(
          this.px,
          this.py,
          this.pz,
          rightX * sideSign - Math.sin(this.pyaw) * 0.5,
          rightZ * sideSign - Math.cos(this.pyaw) * 0.5,
          3,
          { spread: 0.28, speed: 3.1, lift: 1.15, scale: 0.95, life: 0.32 },
        );
        this.bankDustCooldown = 0.09;
      }
    }

    if (this.airborne.followJumpWindowTimer > 0) {
      this.airborne.followJumpWindowTimer = Math.max(0, this.airborne.followJumpWindowTimer - dt);
    }

    // Coyote time & jump buffer
    if (this.grounded) {
      this.coyoteTimer = 0.1;
      this.jumpsRemaining = 2;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      const canGroundJump = this.coyoteTimer > 0;
      const canDoubleJump = !canGroundJump && this.jumpsRemaining > 0;
      if (canGroundJump || canDoubleJump) {
        this.pvy = canGroundJump ? 12.6 : 11.4;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumpsRemaining = canGroundJump ? 1 : 0;
        this.zanshinTimer = 0;
        this.runStopTimer = 0;
        this.landingTimer = 0;
        if (!canGroundJump) {
          this.airFlipTimer = this.airFlipDuration;
        }
        this.squashX = 0.85;
        this.squashY = 1.18;
        this.vfx.emitBurst(this.px, this.py + 0.15, this.pz, 6, skin.bladeColorHex, {
          speed: 3.5,
          spreadY: 1.8,
          scale: 0.7,
          life: 0.25,
        });
        gameAudio.playJump();
      }
    }

    // Gravity & landing
    const wasAirborne = !this.grounded;
    const wasGroundSlam =
      this.airborne.groundSlamActive ||
      this.comboState.activeAttack?.isGroundSlam ||
      this.comboState.activeAttack?.id === 'ground_slam' ||
      this.comboState.activeAttack?.id === 'helm_breaker';
    this.pvy -= 30 * dt;
    const preLandVy = this.pvy;
    this.px += this.pvx * dt;
    this.py += this.pvy * dt;
    this.pz += this.pvz * dt;

    if (this.py <= 0) {
      this.py = 0;
      this.pvy = 0;
      this.grounded = true;
      if (wasAirborne) {
        resetAirborneStateOnLanding(this.airborne);
        this.airFlipTimer = 0;
        this.zanshinTimer = 0;
        this.runStopTimer = 0;
        this.landingImpact = THREE.MathUtils.clamp(Math.abs(preLandVy) / 18, 0.45, 1.0);
        this.landingTimer = this.landingDuration;
        this.squashX = 1.2;
        this.squashY = 0.8;
        if (wasGroundSlam) {
          this.airborne.groundSlamCount += 1;
          this.locomotionFx.emitShockwaveBlast(this.px, 0, this.pz, 3.45, 'ground_slam');
          this.trauma = Math.min(1, this.trauma + 0.52);
          this.fovPunch = Math.max(this.fovPunch, 5.2);
          this.applyWeightyHitstop('finisher');
          gameAudio.playWallBounce();
          // Radial ground-slam impact wave hits enemies within 3.45m and bounces them off the floor!
          const slamSpec = this.comboState.activeAttack ?? COMBAT_GODS_GROUND_SLAM;
          for (const e of this.enemies) {
            if (e.state === 'ko' || e.hitThisSwingId === this.swingCounter) continue;
            const dx = e.x - this.px;
            const dz = e.z - this.pz;
            const d = Math.hypot(dx, dz);
            if (d <= 3.45 + e.radius) {
              e.hitThisSwingId = this.swingCounter;
              const inv = d > 0.01 ? 1 / d : 1;
              this.telemetry.playerHits += 1;
              this.telemetry.lastPlayerHitDist = Number(d.toFixed(3));
              this.telemetry.lastPlayerHitLimb = 'rightFoot';
              this.damageEnemy(e, slamSpec.damage, dx * inv * slamSpec.knockback, dz * inv * slamSpec.knockback, slamSpec);
              if (e.hoverHeight <= 0) {
                e.vy = Math.max(e.vy, 7.6);
              }
            }
          }
        }
      }
    }

    // Circular combat arena perimeter — supports Combat Gods Player Wall-Bounces when launched by the 1v1 Rival!
    const maxR = sector.arenaRadius - 1.1;
    if (this.playerKnockbackTimer > 0 && this.dashTimer <= 0) {
      const pwb = resolveArenaWallBounce(
        { x: this.px, z: this.pz },
        { vx: this.pvx, vy: this.pvy, vz: this.pvz },
        maxR,
        this.playerWallBounceCount,
      );
      this.px = pwb.clampedX;
      this.pz = pwb.clampedZ;
      if (pwb.bounced) {
        this.pvx = pwb.vx;
        this.pvz = pwb.vz;
        this.pvy = Math.max(this.pvy, pwb.vy * 0.78);
        this.grounded = false;
        this.playerWallBounceCount += 1;
        this.playerHitFlash = 1.0;
        this.hitReactionTimer = this.hitReactionDuration;
        this.applyWeightyHitstop('wall_bounce', { customFreezeSec: pwb.hitstopSec });
        this.trauma = Math.min(1, this.trauma + 0.52);
        this.fovPunch = Math.max(this.fovPunch, 4.8);
        this.camKickX += pwb.normalX * 0.44;
        this.camKickY += 0.16;
        this.camKickZ += pwb.normalZ * 0.44;
        this.camRoll += (this.playerWallBounceCount % 2 === 0 ? 1 : -1) * 0.085;
        this.locomotionFx.emitWallBounceBurst(
          pwb.clampedX,
          Math.max(1.05, this.py + 1.0),
          pwb.clampedZ,
          pwb.normalX,
          pwb.normalZ,
        );
        if (!sector.isPractice) {
          const wallDmg = Math.min(12, Math.round(pwb.bonusDamage * 0.3));
          this.pHp = Math.max(1, this.pHp - wallDmg);
        }
        gameAudio.playWallBounce();
        this.emitHud();
      }
    } else {
      const distFromCenter = Math.hypot(this.px, this.pz);
      if (distFromCenter > maxR) {
        const ratio = maxR / distFromCenter;
        this.px *= ratio;
        this.pz *= ratio;
      }
      if (this.grounded && Math.hypot(this.pvx, this.pvz) < 4.5) {
        this.playerWallBounceCount = 0;
      }
    }

    // Solid body-to-body separation so player and opponent torsos never clip through each other (disabled during dash-through pierce!)
    if (this.dashTimer <= 0 && !this.comboState.activeAttack?.isDashThrough) {
      for (const e of this.enemies) {
        if (e.state === 'ko' || Math.abs(e.y - this.py) > 1.45) continue;
        const sdx = this.px - e.x;
        const sdz = this.pz - e.z;
        const sDist = Math.hypot(sdx, sdz);
        const minSep = 0.42 + this.getEnemyBodyRadius(e);
        if (sDist > 0.0001 && sDist < minSep) {
          const push = minSep - sDist;
          this.px += (sdx / sDist) * push;
          this.pz += (sdz / sDist) * push;
        }
      }
    }

    // Smooth squash-and-stretch recovery
    const sqDamp = 1 - Math.exp(-14 * dt);
    this.squashX = THREE.MathUtils.lerp(this.squashX, 1, sqDamp);
    this.squashY = THREE.MathUtils.lerp(this.squashY, 1, sqDamp);

    // Smooth turn-banking tilt for non-free states (free sprint uses stepSprintLocomotion bankAngle directly)
    const yawRate = dt > 0.002 ? normalizeAngle(this.pyaw - this.prevYaw) / dt : 0;
    this.prevYaw = this.pyaw;
    if (!usedFreeSprintLocomotion) {
      const targetTurnTilt = THREE.MathUtils.clamp(yawRate * 0.14, -1, 1);
      this.turnTilt = THREE.MathUtils.lerp(this.turnTilt, targetTurnTilt, 1 - Math.exp(-12 * dt));
    }

    // Update 3D GLB Player Model, Animations & Katana Swing Pose
    const horizSpeed = Math.hypot(this.pvx, this.pvz);

    // Sprint skid-brake detection & responsive cancels
    if (
      this.grounded &&
      !this.comboState.activeAttack &&
      this.dashTimer <= 0 &&
      !this.isGuarding &&
      this.prevHorizSpeed > 5.4 &&
      move.len < 0.12 &&
      this.runStopTimer <= 0 &&
      this.landingTimer <= 0
    ) {
      this.runStopTimer = this.runStopDuration;
      this.zanshinTimer = 0;
    }
    if (move.len > 0.18 && horizSpeed > 2.4) {
      this.zanshinTimer = 0;
      this.runStopTimer = 0;
    }
    if (this.dashTimer > 0 || this.isGuarding || !this.grounded) {
      this.zanshinTimer = 0;
      if (this.dashTimer > 0 || !this.grounded) {
        this.runStopTimer = 0;
      }
    }
    this.prevHorizSpeed = horizSpeed;

    if (this.playerModel) {
      const atk = this.comboState.activeAttack;
      const allowLandToRun = move.len > 0.18 && this.landingTimer < this.landingDuration * 0.65;
      const poseMode: KatanaPoseInput['mode'] =
        this.guardDefense.guardBrokenTimer > 0 || this.playerDaze.staggerTimer > 0
          ? 'guard_break'
          : atk
            ? 'attack'
            : weaveTick.active
              ? 'weave'
              : this.dashTimer > 0
                ? 'dash'
                : !this.grounded
                  ? 'air'
                  : this.parryFlashTimer > 0
                    ? 'parry'
                    : effectiveGuarding
                      ? 'guard'
                      : this.hitReactionTimer > 0
                        ? 'hit'
                        : this.landingTimer > 0 && !allowLandToRun
                          ? 'land'
                          : this.runStopTimer > 0 && move.len < 0.12
                            ? 'stop'
                            : horizSpeed > 1.0
                              ? 'run'
                              : this.zanshinTimer > 0
                                ? 'zanshin'
                                : 'idle';

      // Sample subtle peak-speed aerodynamic wind ribbons (active ONLY at peak sprint / burst-off speed)
      this.locomotionFx.sampleSpeedTrails(
        this.px,
        this.py,
        this.pz,
        this.pyaw,
        poseMode === 'run' ? this.sprintTrailIntensity : 0,
        dt,
      );

      if (poseMode === 'air') {
        playActorAnim(this.playerModel, ['jump', 'run', 'running'], { timeScale: 1.0, fade: 0.14 });
      } else if (poseMode === 'run' || (poseMode === 'attack' && horizSpeed > 1.4)) {
        if (horizSpeed > 4.2) {
          playActorAnim(this.playerModel, ['run', 'running'], {
            timeScale: Math.max(0.95, horizSpeed / 8.2),
            fade: 0.17,
          });
        } else if (horizSpeed > 0.6) {
          playActorAnim(this.playerModel, ['walk', 'walking', 'run'], {
            timeScale: Math.max(0.84, horizSpeed / 4.8),
            fade: 0.20,
          });
        } else {
          playActorAnim(this.playerModel, ['idle', 'standing'], { fade: 0.20 });
        }
      } else {
        // Keep clean idle leg base for dash, weave, parry, guard, guard_break, hit, land, stop, zanshin & standing swings
        playActorAnim(this.playerModel, ['idle', 'standing'], { fade: 0.16 });
      }

      this.playerModel.mixer?.update(dt);

      // Update root world transform BEFORE biomechanical bone kinematics so markers stay 100% synced
      this.playerModel.root.position.set(this.px, this.py, this.pz);
      this.playerModel.root.rotation.y = this.pyaw;
      // Whole-body dynamic corner-carving banking roll + snappy micro-weave slip tilt (smoothly damped across mode transitions)
      const weaveSin = weaveTick.active ? Math.sin(weaveTick.progress * Math.PI) : 0;
      const guardBreakRatio =
        this.guardDefense.guardBrokenTimer > 0
          ? 1 - this.guardDefense.guardBrokenTimer / GUARD_BREAK_STUN_SEC
          : this.playerDaze.staggerTimer > 0
            ? 1 - this.playerDaze.staggerTimer / PLAYER_ZZZ_STAGGER_DURATION_SEC
            : 0;
      const targetPlayerRollZ =
        poseMode === 'run'
          ? -this.turnTilt * 0.22
          : poseMode === 'stop'
            ? -this.turnTilt * 0.12
            : poseMode === 'weave'
              ? -this.microWeave.dir * 0.24 * weaveSin
              : poseMode === 'guard_break'
                ? Math.sin(guardBreakRatio * Math.PI) * 0.14
                : 0;
      this.playerModel.root.rotation.z = THREE.MathUtils.lerp(
        this.playerModel.root.rotation.z,
        targetPlayerRollZ,
        1 - Math.exp(-16 * dt),
      );
      this.playerModel.root.scale.set(this.squashX, this.squashY, this.squashX);

      // Drive anatomically grounded skeletal combat pose right after mixer update
      const dashProgress = this.dashTimer > 0 ? 1 - this.dashTimer / this.dashDuration : 0;
      const moveSpeedRatio = THREE.MathUtils.clamp(horizSpeed / 8.2, 0, 1.35);
      const subProgress =
        poseMode === 'guard_break'
          ? this.guardDefense.guardBrokenTimer > 0
            ? 1 - this.guardDefense.guardBrokenTimer / GUARD_BREAK_STUN_SEC
            : 1 - this.playerDaze.staggerTimer / PLAYER_ZZZ_STAGGER_DURATION_SEC
          : poseMode === 'parry'
            ? 1 - this.parryFlashTimer / this.parryPoseDuration
            : poseMode === 'hit'
              ? 1 - this.hitReactionTimer / this.hitReactionDuration
              : poseMode === 'land'
                ? 1 - this.landingTimer / this.landingDuration
                : poseMode === 'stop'
                  ? 1 - this.runStopTimer / this.runStopDuration
                  : poseMode === 'zanshin'
                    ? 1 - this.zanshinTimer / this.zanshinDuration
                    : 0;
      const airFlipProgress =
        this.airFlipTimer > 0 ? 1 - this.airFlipTimer / this.airFlipDuration : 0;

      const pFwdX = Math.sin(this.pyaw);
      const pFwdZ = Math.cos(this.pyaw);
      const pRightX = Math.cos(this.pyaw);
      const pRightZ = -Math.sin(this.pyaw);
      const moveNorm = Math.max(1, baseSpeed);
      const moveLocalX = THREE.MathUtils.clamp((this.pvx * pRightX + this.pvz * pRightZ) / moveNorm, -1.2, 1.2);
      const moveLocalZ = THREE.MathUtils.clamp((this.pvx * pFwdX + this.pvz * pFwdZ) / moveNorm, -1.2, 1.2);
      let targetLocalYaw = 0;
      let targetLocalPitch = 0;
      let lookTarget = this.lockedTargetId
        ? this.enemies.find((e) => e.id === this.lockedTargetId && e.state !== 'ko') ?? null
        : null;
      if (!lookTarget) {
        let bestD = 9.0;
        for (const cand of this.enemies) {
          if (cand.state === 'ko') continue;
          const cd = Math.hypot(cand.x - this.px, cand.z - this.pz);
          if (cd < bestD) {
            bestD = cd;
            lookTarget = cand;
          }
        }
      }
      if (lookTarget) {
        const rdx = lookTarget.x - this.px;
        const rdz = lookTarget.z - this.pz;
        const rdy = (lookTarget.y + 1.32) - (this.py + 1.32);
        const rh = Math.hypot(rdx, rdz);
        if (rh > 0.15) {
          targetLocalYaw = THREE.MathUtils.clamp(normalizeAngle(Math.atan2(rdx, rdz) - this.pyaw), -0.95, 0.95);
          targetLocalPitch = THREE.MathUtils.clamp(-Math.atan2(rdy, rh), -0.42, 0.42);
        }
      }

      applyKatanaCombatPose(this.playerModel, {
        mode: poseMode,
        dt,
        skinId: this.skinId,
        stanceProfile: skin.stanceProfile,
        combatStyle: this.combatStyle,
        poseStyle: atk?.poseStyle,
        attackId: atk?.id,
        lastAttackId: this.lastFinishedAttackId,
        attackProgress: atk ? Math.min(1, this.comboState.attackTimer / atk.duration) : 0,
        activeStartFrac: atk ? atk.activeStart / Math.max(0.01, atk.duration) : 0.2,
        activeEndFrac: atk ? atk.activeEnd / Math.max(0.01, atk.duration) : 0.58,
        subProgress,
        landingImpact: this.landingImpact,
        airFlipProgress,
        dashProgress,
        dashLocalX: this.dashLocalX,
        dashLocalZ: this.dashLocalZ,
        moveLocalX,
        moveLocalZ,
        targetLocalYaw,
        targetLocalPitch,
        moveSpeedRatio,
        burstOffRatio: poseMode === 'run' ? this.burstOffRatio : 0,
        turnTilt: this.turnTilt,
        guardRecoilRatio: THREE.MathUtils.clamp(
          this.guardDefense.guardRecoilTimer / GUARD_RECOIL_DURATION_SEC,
          0,
          1,
        ),
        weaveDir: this.microWeave.dir,
        weaveProgress: weaveTick.progress,
        verticalVel: this.pvy,
        time: this.elapsedSec,
      });

      setActorHitFlash(this.playerModel, this.playerHitFlash);
      // Update world matrices AFTER skeletal combat pose so bone-attached hand/foot hitboxes match rendered limbs!
      this.playerModel.root.updateMatrixWorld(true);
    }

    // Live 3D Bone-Swept Katana Slash Ribbon Trail (active during strike frames, brief follow-through & parry deflection!)
    const activeAtk = this.comboState.activeAttack;
    const playerInTrailFollow = Boolean(
      activeAtk &&
        !activeAtk.isHandToHand &&
        this.comboState.attackTimer >= Math.max(0, activeAtk.activeStart - 0.025) &&
        this.comboState.attackTimer <= Math.min(activeAtk.duration, activeAtk.activeEnd + 0.055),
    );
    const playerInParryTrail =
      this.parryFlashTimer > 0 &&
      1 - this.parryFlashTimer / Math.max(0.01, this.parryPoseDuration) <= 0.55;
    const playerBladeTrailActive = Boolean(
      this.playerArmed &&
        this.combatStyle === 'weapon' &&
        (playerInTrailFollow || playerInParryTrail),
    );
    if (this.playerModel?.katanaHiltMarker && this.playerModel?.katanaTipMarker) {
      this.playerModel.katanaHiltMarker.getWorldPosition(this.bladeHiltWorld);
      this.playerModel.katanaTipMarker.getWorldPosition(this.bladeTipWorld);
      this.locomotionFx.sampleBladeTrail(
        'player',
        this.bladeHiltWorld,
        this.bladeTipWorld,
        playerBladeTrailActive,
        skin.bladeColorHex,
        dt,
      );
    }

    // Frame-Accurate Bone-Attached Melee Hitbox Resolution & Strike-Frame SFX (runs strictly AFTER skeletal posing!)
    if (comboTick.isInActiveWindow && this.comboState.activeAttack) {
      const activeSpec = this.comboState.activeAttack;
      if (activeSpec.isHandToHand) {
        const totalBeats = Math.max(1, activeSpec.multiHits ?? 1);
        const span = Math.max(0.02, activeSpec.activeEnd - activeSpec.activeStart);
        const beatIdx = Math.min(
          totalBeats,
          Math.floor(((this.comboState.attackTimer - activeSpec.activeStart) / span) * totalBeats) + 1,
        );
        if (beatIdx > this.playerAttackBeatsFired) {
          if (this.playerAttackBeatsFired > 0) {
            this.swingCounter += 1;
          }
          const isLast = beatIdx === totalBeats;
          const baseStep =
            activeSpec.id === 'combo_1'
              ? 1
              : activeSpec.id === 'combo_2'
                ? 2
                : activeSpec.id === 'combo_3'
                  ? 3
                  : activeSpec.id === 'combo_4'
                    ? 4
                    : activeSpec.id === 'combo_5'
                      ? 5
                      : 6;
          const isHeavyBeat =
            isLast &&
            Boolean(
              activeSpec.wallSend ||
                (activeSpec.launchUp ?? 0) > 0 ||
                activeSpec.id === 'combo_4' ||
                activeSpec.id === 'combo_5' ||
                activeSpec.id === 'combo_6' ||
                activeSpec.id === 'counter_strike' ||
                activeSpec.id === 'counter_1' ||
                activeSpec.id === 'counter_3' ||
                activeSpec.id === 'helm_breaker' ||
                activeSpec.id === 'dash_strike' ||
                activeSpec.id === 'spin_slash' ||
                activeSpec.id === 'overdrive',
            );
          gameAudio.playMartialStrike(
            Math.min(6, baseStep + beatIdx - 1),
            isHeavyBeat,
            this.getMartialLimbSound(activeSpec.poseStyle),
          );
          this.telemetry.playerWhooshes += 1;
          this.playerAttackBeatsFired = beatIdx;
        }
      } else if (this.playerAttackBeatsFired === 0) {
        this.telemetry.playerWhooshes += 1;
        this.playerAttackBeatsFired = 1;
      }
      this.resolvePlayerMeleeHits(activeSpec);
    } else {
      // Outside strike frames: deactivate hand/foot/blade hitboxes and clear swept history
      this.playerPrevLimbEnds.clear();
    }

    this.playerShadow.position.set(this.px, 0.015, this.pz);
    const shadowScale = Math.max(0.45, 0.95 - this.py * 0.08);
    this.playerShadow.scale.setScalar(shadowScale);

    // Visual VFX removed: keep glowing guard hex-shield hidden (pure martial guard pose)
    this.guardShieldMesh.visible = false;
  }

  private getMartialLimbSound(poseStyle?: string): 'punch' | 'knee' | 'kick' {
    if (poseStyle === 'cg_spinkick' || poseStyle === 'cg_roundhouse' || poseStyle === 'cg_axekick') {
      return 'kick';
    }
    if (poseStyle === 'cg_knee') {
      return 'knee';
    }
    return 'punch';
  }

  private getEnemyBodyRadius(e: EnemyEntity): number {
    if (e.archetype === 'martial_rival' || e.archetype === 'trooper' || e.archetype === 'stalker') {
      return 0.42;
    }
    if (e.archetype === 'dojo_dummy') {
      return 0.48;
    }
    if (e.archetype === 'drone') {
      return 0.52;
    }
    return Math.min(0.88, Math.max(0.55, e.radius * 0.68));
  }

  private getEnemyBodyHeight(e: EnemyEntity): number {
    if (e.archetype === 'martial_rival' || e.archetype === 'trooper' || e.archetype === 'stalker') {
      return 1.88;
    }
    if (e.archetype === 'dojo_dummy') {
      return 2.05;
    }
    if (e.archetype === 'drone') {
      return 1.35;
    }
    if (e.isBoss) {
      return 2.75;
    }
    return 2.25;
  }

  private getTargetBodyCapsule(
    x: number,
    y: number,
    z: number,
    bodyRadius: number,
    bodyHeight: number,
  ): TargetBodyCapsule {
    return {
      base: { x, y: y + 0.25, z },
      top: { x, y: y + Math.max(0.9, bodyHeight - 0.12), z },
      radius: bodyRadius,
    };
  }

  /**
   * Extracts the live world-space 3D bone capsule attached directly to the actor's animated hand,
   * foot, or knee bone. Assumes `model.root.updateMatrixWorld(true)` was just called after posing.
   */
  private extractBoneLimbCapsule(
    model: SpawnedActorModel | null,
    limb: StrikeLimb,
    radius: number,
    actorX: number,
    actorY: number,
    actorZ: number,
    actorYaw: number,
  ): LimbHitboxCapsule {
    if (model) {
      const b = model.bones;
      let startBone: THREE.Object3D | null = null;
      let endBone: THREE.Object3D | null = null;
      let tipExtension = 0.11;

      if (limb === 'leftHand') {
        startBone = b.leftForeArm ?? b.leftArm;
        endBone = b.leftHand;
        tipExtension = 0.12;
      } else if (limb === 'rightHand') {
        startBone = b.rightForeArm ?? b.rightArm;
        endBone = b.rightHand;
        tipExtension = 0.12;
      } else if (limb === 'leftFoot') {
        startBone = b.leftLeg;
        endBone = b.leftToeBase ?? b.leftFoot;
        tipExtension = 0.13;
      } else if (limb === 'rightFoot') {
        startBone = b.rightLeg;
        endBone = b.rightToeBase ?? b.rightFoot;
        tipExtension = 0.13;
      } else if (limb === 'rightKnee') {
        startBone = b.rightUpLeg;
        endBone = b.rightLeg;
        tipExtension = 0.12;
      }

      if (startBone && endBone) {
        startBone.getWorldPosition(this.boneVecA);
        endBone.getWorldPosition(this.boneVecB);
        // Project slightly past wrist/ankle/knee joint to wrap knuckles, boot tip, or kneecap
        this.boneDir.subVectors(this.boneVecB, this.boneVecA);
        const segLen = this.boneDir.length();
        if (segLen > 0.001) {
          this.boneDir.multiplyScalar(1 / segLen);
          this.boneVecB.addScaledVector(this.boneDir, tipExtension);
          // Start capsule near mid-forearm/mid-shin so elbow/thigh never causes phantom behind-the-back hits
          this.boneVecA.lerp(this.boneVecB, 0.45);
        }
        return {
          limb,
          start: { x: this.boneVecA.x, y: this.boneVecA.y, z: this.boneVecA.z },
          end: { x: this.boneVecB.x, y: this.boneVecB.y, z: this.boneVecB.z },
          radius,
        };
      }
    }

    // Tight anatomical fallback (only if a non-humanoid rig lacks limb bones)
    const fx = Math.sin(actorYaw);
    const fz = Math.cos(actorYaw);
    const yOff = limb === 'rightFoot' || limb === 'leftFoot' ? 0.95 : limb === 'rightKnee' ? 0.9 : 1.28;
    return {
      limb,
      start: { x: actorX + fx * 0.25, y: actorY + yOff, z: actorZ + fz * 0.25 },
      end: { x: actorX + fx * 0.68, y: actorY + yOff, z: actorZ + fz * 0.68 },
      radius,
    };
  }

  private clearDroppedWeapons(): void {
    for (const w of this.droppedWeapons) {
      this.scene.remove(w.mesh);
    }
    this.droppedWeapons = [];
  }

  private spawnDroppedWeaponMesh(
    origin: Vec3,
    knockDirX: number,
    knockDirZ: number,
    owner: 'player' | 'rival',
    bladeColorHex: number,
    opts?: { horizontalSpeed?: number; verticalSpeed?: number; spinSpeed?: number },
  ): DisarmedWeaponBody {
    const katana = createRaikiriKatana(bladeColorHex, 1.05);
    const body = createDisarmedWeaponBody(
      ++this.disarmedWeaponIdCounter,
      origin,
      knockDirX,
      knockDirZ,
      owner,
      bladeColorHex,
      opts,
    );
    katana.group.position.set(body.x, body.y, body.z);
    katana.group.rotation.set(body.rotX, body.rotY, body.rotZ);
    this.scene.add(katana.group);
    this.droppedWeapons.push({ body, mesh: katana.group });
    return body;
  }

  private disarmPlayer(
    knockDirX: number,
    knockDirZ: number,
    reason: DisarmTriggerReason,
  ): boolean {
    if (!this.playerArmed) return false;
    this.playerArmed = false;
    this.combatStyle = 'hand_to_hand';
    this.disarmCount += 1;
    this.comboState.activeAttack = null;
    this.comboState.attackTimer = 0;
    this.comboState.step = 0;

    let origin: Vec3 = { x: this.px, y: this.py + 1.22, z: this.pz };
    if (this.playerModel?.katanaHiltMarker) {
      this.playerModel.katanaHiltMarker.getWorldPosition(this.bladeHiltWorld);
      origin = {
        x: this.bladeHiltWorld.x,
        y: Math.max(0.85, this.bladeHiltWorld.y),
        z: this.bladeHiltWorld.z,
      };
    }

    const skin = OPERATIVE_SKINS[this.skinId];
    this.spawnDroppedWeaponMesh(origin, knockDirX, knockDirZ, 'player', skin.bladeColorHex, {
      horizontalSpeed: reason === 'blade_clash_overpower' ? 6.8 : 5.8,
      verticalSpeed: 8.6,
      spinSpeed: 21.5,
    });
    this.locomotionFx.emitParrySparks(origin.x, origin.y, origin.z, knockDirX, knockDirZ, 30, 'parry');
    this.locomotionFx.emitDustPuffs(this.px, this.py, this.pz, knockDirX, knockDirZ, 6, {
      spread: 0.3,
      speed: 3.2,
      lift: 0.95,
      scale: 0.9,
      life: 0.28,
    });
    this.applyWeightyHitstop('parry', { customFreezeSec: 0.062 });
    this.trauma = Math.min(1, this.trauma + 0.44);
    this.fovPunch = Math.max(this.fovPunch, 4.2);
    this.lastMoveName = 'WEAPON DISARMED · BARE-HANDED TRANSITION';
    this.lastMoveJp = '刀弾き · 無刀流移行';
    this.showAnnouncement('DISARMED! SEAMLESS TRANSITION TO BARE-HANDED COMBAT!', 1.65);
    gameAudio.playParry();
    this.emitHud();
    return true;
  }

  private disarmRival(
    e: EnemyEntity,
    knockDirX: number,
    knockDirZ: number,
    reason: DisarmTriggerReason,
  ): boolean {
    const rs = e.rivalState;
    if (!rs || !rs.isArmed) return false;
    rs.isArmed = false;
    rs.disarmCount += 1;
    this.disarmCount += 1;
    rs.activeSpec = null;
    rs.attackTimer = 0;
    rs.guardTimer = 0;
    rs.hitReactionTimer = 0.34;
    e.hitFlash = 1.0;

    let origin: Vec3 = { x: e.x, y: e.y + 1.22, z: e.z };
    if (e.model.katanaHiltMarker) {
      e.model.katanaHiltMarker.getWorldPosition(this.rivalBladeHiltWorld);
      origin = {
        x: this.rivalBladeHiltWorld.x,
        y: Math.max(0.85, this.rivalBladeHiltWorld.y),
        z: this.rivalBladeHiltWorld.z,
      };
    }

    this.spawnDroppedWeaponMesh(origin, knockDirX, knockDirZ, 'rival', 0xff2f6d, {
      horizontalSpeed: reason === 'blade_clash_overpower' ? 7.2 : 6.1,
      verticalSpeed: 8.9,
      spinSpeed: 22.4,
    });
    this.locomotionFx.emitParrySparks(origin.x, origin.y, origin.z, knockDirX, knockDirZ, 32, 'parry');
    this.locomotionFx.emitDustPuffs(e.x, e.y, e.z, knockDirX, knockDirZ, 6, {
      spread: 0.32,
      speed: 3.4,
      lift: 1.0,
      scale: 0.94,
      life: 0.3,
    });
    e.vx = knockDirX * 7.8;
    e.vz = knockDirZ * 7.8;
    this.applyWeightyHitstop('parry', { customFreezeSec: 0.11 });
    this.trauma = Math.min(1, this.trauma + 0.46);
    this.fovPunch = Math.max(this.fovPunch, 4.6);
    this.score += 320;
    this.lastMoveName = 'DISARMING STRIKE · WEAPON KNOCKED LOOSE';
    this.lastMoveJp = '真剣白刃取り · 武装解除';
    this.showAnnouncement('RIVAL DISARMED! WEAPON KNOCKED LOOSE INTO BARE-HANDED DUEL!', 1.75);
    gameAudio.playParry();
    this.emitHud();
    return true;
  }

  private updateDroppedWeapons(dt: number): void {
    if (this.droppedWeapons.length === 0) return;
    const arenaRadius = SECTORS[this.sectorId].arenaRadius;
    for (const w of this.droppedWeapons) {
      stepDisarmedWeaponPhysics(w.body, dt, arenaRadius);
      w.mesh.position.set(w.body.x, w.body.y, w.body.z);
      w.mesh.rotation.set(w.body.rotX, w.body.rotY, w.body.rotZ);
      if (w.body.bouncedThisStep) {
        this.locomotionFx.emitParrySparks(w.body.x, w.body.y + 0.06, w.body.z, 0, 1, 8, 'block');
        if (w.body.bounceCount === 1) {
          gameAudio.playBlock();
        }
      }
    }
  }

  private tryPickupDroppedWeapon(): boolean {
    if (this.droppedWeapons.length === 0) return false;
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < this.droppedWeapons.length; i++) {
      const w = this.droppedWeapons[i];
      const d = Math.hypot(w.body.x - this.px, w.body.z - this.pz);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0 && bestDist <= 4.5) {
      const picked = this.droppedWeapons.splice(bestIdx, 1)[0];
      this.scene.remove(picked.mesh);
      this.playerArmed = true;
      this.combatStyle = 'weapon';
      this.locomotionFx.emitDustPuffs(this.px, this.py, this.pz, Math.sin(this.pyaw), Math.cos(this.pyaw), 4, {
        spread: 0.24,
        speed: 2.4,
        lift: 0.8,
        scale: 0.8,
        life: 0.24,
      });
      gameAudio.playSlash(1);
      this.showAnnouncement('FALLEN BLADE RECOVERED · SWORDPLAY ARTS!', 1.5);
      this.emitHud();
      return true;
    }
    return false;
  }

  private tryRivalPickupDroppedWeapon(e: EnemyEntity): boolean {
    const rs = e.rivalState;
    const minWait = this.aiDifficulty === 'combat_god' ? 0.65 : 1.6;
    if (!rs || rs.isArmed || rs.disarmElapsedSec < minWait || this.droppedWeapons.length === 0) {
      return false;
    }
    for (let i = 0; i < this.droppedWeapons.length; i++) {
      const w = this.droppedWeapons[i];
      if (!w.body.grounded) continue;
      const d = Math.hypot(w.body.x - e.x, w.body.z - e.z);
      if (d <= 2.8) {
        const picked = this.droppedWeapons.splice(i, 1)[0];
        this.scene.remove(picked.mesh);
        rs.isArmed = true;
        rs.disarmElapsedSec = 0;
        this.locomotionFx.emitDustPuffs(e.x, e.y, e.z, Math.sin(e.yaw), Math.cos(e.yaw), 4, {
          spread: 0.24,
          speed: 2.5,
          lift: 0.8,
          scale: 0.82,
          life: 0.24,
        });
        gameAudio.playSlash(2);
        this.showAnnouncement('RIVAL RECLAIMED BLADE!', 1.25);
        this.emitHud();
        return true;
      }
    }
    return false;
  }

  private extractBladeCapsule(
    model: SpawnedActorModel | null,
    actorX: number,
    actorY: number,
    actorZ: number,
    actorYaw: number,
    radius = 0.28,
  ): LimbHitboxCapsule {
    if (model?.katanaHiltMarker && model?.katanaTipMarker) {
      model.katanaHiltMarker.getWorldPosition(this.boneVecA);
      model.katanaTipMarker.getWorldPosition(this.boneVecB);
      return {
        limb: 'rightHand',
        start: { x: this.boneVecA.x, y: this.boneVecA.y, z: this.boneVecA.z },
        end: { x: this.boneVecB.x, y: this.boneVecB.y, z: this.boneVecB.z },
        radius,
      };
    }
    const fx = Math.sin(actorYaw);
    const fz = Math.cos(actorYaw);
    return {
      limb: 'rightHand',
      start: { x: actorX + fx * 0.35, y: actorY + 1.18, z: actorZ + fz * 0.35 },
      end: { x: actorX + fx * 1.48, y: actorY + 1.24, z: actorZ + fz * 1.48 },
      radius,
    };
  }

  private tryResolveActiveBladeClash(e: EnemyEntity): boolean {
    if (this.bladeClashCooldown > 0) return false;
    const rs = e.rivalState;
    if (!rs || e.state === 'ko' || e.state === 'stunned') return false;

    const playerArmed = this.playerArmed && this.combatStyle === 'weapon';
    const rivalArmed = rs.isArmed;
    if (!playerArmed || !rivalArmed) return false;

    const playerAtk = this.comboState.activeAttack;
    const rivalAtk = rs.activeSpec;
    const playerInSwing = Boolean(
      playerAtk &&
        this.comboState.attackTimer >= playerAtk.activeStart * 0.65 &&
        this.comboState.attackTimer <= playerAtk.activeEnd * 1.15,
    );
    const rivalInSwing = Boolean(
      rivalAtk &&
        rs.attackTimer >= rivalAtk.activeStart * 0.65 &&
        rs.attackTimer <= rivalAtk.activeEnd * 1.15,
    );

    const centerDist = Math.hypot(e.x - this.px, e.z - this.pz);
    let bladeDist = centerDist;
    let midX = (this.px + e.x) * 0.5;
    let midY = Math.max(this.py, e.y) + 1.22;
    let midZ = (this.pz + e.z) * 0.5;

    if (
      this.playerModel?.katanaHiltMarker &&
      this.playerModel?.katanaTipMarker &&
      e.model.katanaHiltMarker &&
      e.model.katanaTipMarker
    ) {
      this.playerModel.katanaHiltMarker.getWorldPosition(this.bladeHiltWorld);
      this.playerModel.katanaTipMarker.getWorldPosition(this.bladeTipWorld);
      e.model.katanaHiltMarker.getWorldPosition(this.rivalBladeHiltWorld);
      e.model.katanaTipMarker.getWorldPosition(this.rivalBladeTipWorld);

      const pMidX = (this.bladeHiltWorld.x + this.bladeTipWorld.x) * 0.5;
      const pMidY = (this.bladeHiltWorld.y + this.bladeTipWorld.y) * 0.5;
      const pMidZ = (this.bladeHiltWorld.z + this.bladeTipWorld.z) * 0.5;
      const rMidX = (this.rivalBladeHiltWorld.x + this.rivalBladeTipWorld.x) * 0.5;
      const rMidY = (this.rivalBladeHiltWorld.y + this.rivalBladeTipWorld.y) * 0.5;
      const rMidZ = (this.rivalBladeHiltWorld.z + this.rivalBladeTipWorld.z) * 0.5;

      const tipDist = Math.hypot(pMidX - rMidX, pMidY - rMidY, pMidZ - rMidZ);
      bladeDist = Math.min(centerDist, tipDist + 0.45);
      midX = (pMidX + rMidX) * 0.5;
      midY = Math.max(0.85, (pMidY + rMidY) * 0.5);
      midZ = (pMidZ + rMidZ) * 0.5;
    }

    const playerProgress = playerAtk
      ? Math.min(1, this.comboState.attackTimer / Math.max(0.01, playerAtk.duration))
      : 0;
    const rivalProgress = rivalAtk
      ? Math.min(1, rs.attackTimer / Math.max(0.01, rivalAtk.duration))
      : 0;

    const clash = resolveSwordBladeClash({
      playerArmed,
      playerAttacking: playerInSwing,
      playerAttackProgress: playerProgress,
      playerSpec: playerAtk,
      playerGuarding: this.isGuarding && this.guardDefense.guardBrokenTimer <= 0,
      playerGuardElapsed: this.guardElapsed,
      rivalArmed,
      rivalAttacking: rivalInSwing,
      rivalAttackProgress: rivalProgress,
      rivalSpec: rivalAtk,
      rivalGuarding: rs.guardTimer > 0 && rs.guardBrokenTimer <= 0,
      rivalGuardElapsed: rs.guardElapsed,
      distance: centerDist,
      bladeSegmentDist: bladeDist,
    });

    if (!clash.clashed) return false;

    this.bladeClashCooldown = 0.26;
    this.bladeClashCount += 1;
    rs.bladeClashCount += 1;

    const dx = e.x - this.px;
    const dz = e.z - this.pz;
    const d = Math.max(0.01, Math.hypot(dx, dz));
    const dirX = dx / d;
    const dirZ = dz / d;

    // Emit high-velocity white-hot metallic blade clash shock-ring, cross-flash, sparks & grounded boot skid dust!
    this.locomotionFx.emitCombatImpact(midX, midY, midZ, -dirX, -dirZ, 'parry', 0xfff0a8);
    this.locomotionFx.emitParrySparks(midX, midY, midZ, -dirX, -dirZ, clash.sparkCount, 'parry');
    this.locomotionFx.emitDustPuffs(this.px, this.py, this.pz, -dirX, -dirZ, 5, {
      spread: 0.28,
      speed: 3.1,
      lift: 0.9,
      scale: 0.88,
      life: 0.26,
    });
    this.locomotionFx.emitDustPuffs(e.x, e.y, e.z, dirX, dirZ, 5, {
      spread: 0.28,
      speed: 3.1,
      lift: 0.9,
      scale: 0.88,
      life: 0.26,
    });

    this.pvx = -dirX * clash.recoilSpeedPlayer;
    this.pvz = -dirZ * clash.recoilSpeedPlayer;
    this.guardPushbackTimer = 0.22;
    e.vx = dirX * clash.recoilSpeedRival;
    e.vz = dirZ * clash.recoilSpeedRival;

    this.applyWeightyHitstop('parry', { customFreezeSec: clash.hitstopSec });
    this.trauma = Math.min(1, this.trauma + 0.44);
    this.fovPunch = Math.max(this.fovPunch, 4.4);
    this.camRoll += (this.bladeClashCount % 2 === 0 ? 1 : -1) * 0.068;
    this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + 18);
    this.score += 260;
    gameAudio.playParry();

    const clashDaze = applyZzzDazeHit(e, 28);
    if (clashDaze.triggeredStagger) {
      this.onEnemyStaggerTriggered(e);
    }

    if (clash.disarmRival) {
      this.disarmRival(e, dirX, dirZ, 'blade_clash_overpower');
      return true;
    }
    if (clash.disarmPlayer) {
      this.disarmPlayer(-dirX, -dirZ, 'blade_clash_overpower');
      return true;
    }

    if (clash.winner === 'player') {
      openCounterChainWindow(this.counterChain, 'parry');
      this.counterWindow = this.counterChain.windowTimer;
      rs.activeSpec = null;
      rs.attackTimer = 0;
      rs.hitReactionTimer = 0.36;
      e.hitFlash = 0.9;
      this.lastMoveName = 'TIGHT BLADE DEFLECTION · COUNTER OPEN';
      this.lastMoveJp = '刃受け流し · 反撃自在';
      this.showAnnouncement('TIGHT BLADE DEFLECTION! PRESS [J] TO DISARM OR PUNISH!', 1.45);
    } else if (clash.winner === 'rival') {
      this.comboState.activeAttack = null;
      this.comboState.attackTimer = 0;
      this.hitReactionTimer = 0.24;
      rs.counterWindow = 0.85;
      this.lastMoveName = 'RIVAL BLADE DEFLECTION';
      this.lastMoveJp = '敵刃受け流し';
      this.showAnnouncement('RIVAL DEFLECTED YOUR BLADE! BRACE [L] OR SLIP [E]!', 1.35);
    } else {
      this.lastMoveName = 'SPARKING BLADE CLASH · TENOUCHI LOCK';
      this.lastMoveJp = '鍔迫り合い · 火花散る';
      this.showAnnouncement('SPARKING BLADE CLASH!', 1.3);
    }

    this.emitHud();
    return true;
  }

  private tryResolveActiveCounterParry(e: EnemyEntity): boolean {
    if (this.bladeClashCooldown > 0) return false;
    if (e.state === 'ko' || e.state === 'stunned' || e.staggerTimer > 0 || e.isDummy) return false;

    const playerAtk = this.comboState.activeAttack;
    if (!playerAtk) return false;
    const playerInActiveWindow =
      this.comboState.attackTimer >= playerAtk.activeStart * 0.6 &&
      this.comboState.attackTimer <= playerAtk.activeEnd * 1.1;
    if (!playerInActiveWindow) return false;

    if (this.playerArmed && this.combatStyle === 'weapon' && e.rivalState?.isArmed) {
      return false;
    }

    const dx = e.x - this.px;
    const dz = e.z - this.pz;
    const centerDist = Math.hypot(dx, dz);
    const maxRange = (this.combatStyle === 'weapon' ? 3.55 : 2.65) + e.radius * 0.55;
    if (centerDist > maxRange) return false;

    const rs = e.rivalState;
    const canCounterParry = isEnemyInCounterParryWindow({
      state: e.state,
      stateTimer: e.stateTimer,
      telegraphFlash: e.telegraphFlash,
      rivalSpec: rs?.activeSpec ?? null,
      rivalAttackTimer: rs?.attackTimer ?? 0,
      isStaggeredOrStunned: e.staggerTimer > 0,
    });
    if (!canCounterParry) return false;

    this.bladeClashCooldown = 0.28;
    this.bladeClashCount += 1;
    this.parryCount += 1;
    this.invulnTimer = Math.max(this.invulnTimer, 0.34);
    this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + 18);
    this.score += 300;

    e.telegraphRing.visible = false;
    if (e.laserLine) e.laserLine.visible = false;
    e.telegraphFlash = null;
    e.telegraphLabel = null;
    this.tokenPool.release(e.id);

    if (rs) {
      rs.activeSpec = null;
      rs.attackTimer = 0;
      rs.hitReactionTimer = 0.36;
      rs.decisionCooldown = Math.max(rs.decisionCooldown, 0.32);
      e.prevLimbEnds?.clear();
    } else {
      e.state = 'recover';
      e.stateTimer = 0.72;
    }

    const d = Math.max(0.01, centerDist);
    const dirX = dx / d;
    const dirZ = dz / d;
    this.pyaw = Math.atan2(dirX, dirZ);
    e.yaw = Math.atan2(-dirX, -dirZ);
    this.pvx = -dirX * 3.4;
    this.pvz = -dirZ * 3.4;
    this.guardPushbackTimer = 0.18;
    e.vx = dirX * 5.2;
    e.vz = dirZ * 5.2;
    e.hitFlash = 0.9;

    const midX = (this.px + e.x) * 0.5;
    const midY = Math.max(this.py, e.y) + 1.24;
    const midZ = (this.pz + e.z) * 0.5;
    this.locomotionFx.emitCombatImpact(midX, midY, midZ, -dirX, -dirZ, 'parry', 0xffe44d);
    this.locomotionFx.emitParrySparks(midX, midY, midZ, -dirX, -dirZ, 28, 'parry');
    this.locomotionFx.spawnShockRing(midX, midY, midZ, 0, 1, 0, 0.35, 2.2, 0xffd23f, 0.24, 0.9);
    gameAudio.playParry();

    const shred = computeCounterParryDazeShred({
      isBoss: e.isBoss,
      isRival: e.archetype === 'martial_rival',
      playerDamage: playerAtk.damage,
    });
    const dazeRes = applyZzzDazeHit(e, shred);
    this.applyWeightyHitstop('heavy', { customFreezeSec: 0.054 });
    this.trauma = Math.min(1, this.trauma + 0.42);
    this.fovPunch = Math.max(this.fovPunch, 4.2);

    if (dazeRes.triggeredStagger) {
      this.onEnemyStaggerTriggered(e);
      this.lastMoveName = 'COUNTER-PARRY · VIBRATION BROKEN!';
      this.showAnnouncement('COUNTER-PARRY · VIBRATION BROKEN!', 1.45);
    } else {
      this.lastMoveName = 'COUNTER-PARRY · GOLDEN HALO INTERCEPT';
      this.showAnnouncement('COUNTER-PARRY! VIBRATION SHREDDED!', 1.2);
    }

    this.emitHud();
    return true;
  }

  private resolvePlayerMeleeHits(spec: AttackSpec): void {
    const skin = OPERATIVE_SKINS[this.skinId];
    const dmg = Math.round(spec.damage * skin.damageMul);

    // 0. Check for real-time Sparking Blade Clash or Wuthering Waves Counter-Parry against parryable attacks!
    for (const e of this.enemies) {
      if (e.state === 'ko' || e.hitThisSwingId === this.swingCounter) continue;
      if (e.archetype === 'martial_rival' && this.tryResolveActiveBladeClash(e)) {
        e.hitThisSwingId = this.swingCounter;
        return;
      }
      if (this.tryResolveActiveCounterParry(e)) {
        e.hitThisSwingId = this.swingCounter;
        return;
      }
    }

    // Radial 360° shockwave / ground-slam blast hits all targets within reach
    if (spec.isRadial) {
      for (const e of this.enemies) {
        if (e.state === 'ko' || e.hitThisSwingId === this.swingCounter) continue;
        const dx = e.x - this.px;
        const dz = e.z - this.pz;
        const dist = Math.hypot(dx, dz);
        if (dist <= spec.reach + e.radius) {
          e.hitThisSwingId = this.swingCounter;
          const inv = dist > 0.01 ? 1 / dist : 1;
          this.telemetry.playerHits += 1;
          this.telemetry.lastPlayerHitDist = Number(dist.toFixed(3));
          this.telemetry.lastPlayerHitLimb = 'rightHand';
          this.damageEnemy(e, dmg, dx * inv * spec.knockback, dz * inv * spec.knockback, spec);
        }
      }
      return;
    }

    if (spec.isHandToHand) {
      // BONE-ACCURATE HAND & FOOT HITBOXES — active strictly during [activeStart, activeEnd]!
      const activeLimbs = getActiveStrikeLimbs(spec, this.comboState.attackTimer);
      if (activeLimbs.length === 0) {
        this.playerPrevLimbEnds.clear();
        return;
      }

      const capsules: Array<{ capsule: LimbHitboxCapsule; prevEnd: Vec3 | null }> = activeLimbs.map(
        (limbSpec) => {
          const capsule = this.extractBoneLimbCapsule(
            this.playerModel,
            limbSpec.limb,
            limbSpec.radius,
            this.px,
            this.py,
            this.pz,
            this.pyaw,
          );
          const prevEnd = this.playerPrevLimbEnds.get(limbSpec.limb) ?? null;
          return { capsule, prevEnd };
        },
      );

      // 1. Check exact 3D bone-capsule overlap against each enemy's physical body capsule
      for (const e of this.enemies) {
        if (e.state === 'ko' || e.hitThisSwingId === this.swingCounter) continue;
        const targetBody = this.getTargetBodyCapsule(
          e.x,
          e.y,
          e.z,
          this.getEnemyBodyRadius(e),
          this.getEnemyBodyHeight(e),
        );

        let hitLimb: StrikeLimb | null = null;
        let hitContact: Vec3 | undefined;
        for (const item of capsules) {
          const res = testLimbCapsuleHit(item.capsule, targetBody, item.prevEnd);
          if (res.hit) {
            hitLimb = item.capsule.limb;
            hitContact = res.contactPoint;
            break;
          }
        }

        if (hitLimb) {
          e.hitThisSwingId = this.swingCounter;
          const dx = e.x - this.px;
          const dz = e.z - this.pz;
          const dist = Math.max(0.01, Math.hypot(dx, dz));
          this.telemetry.playerHits += 1;
          this.telemetry.lastPlayerHitDist = Number(dist.toFixed(3));
          this.telemetry.lastPlayerHitLimb = hitLimb;
          this.damageEnemy(
            e,
            dmg,
            (dx / dist) * spec.knockback,
            (dz / dist) * spec.knockback,
            spec,
            hitContact,
          );
        }
      }

      // 2. Check interactive barrels using the exact same active limb capsules
      if (this.arena) {
        for (const b of this.arena.barrels) {
          if (!b.alive) continue;
          const barrelBody = this.getTargetBodyCapsule(b.x, 0, b.z, 0.52, 1.45);
          for (const item of capsules) {
            if (testLimbCapsuleHit(item.capsule, barrelBody, item.prevEnd).hit) {
              this.detonateBarrel(b);
              break;
            }
          }
        }
      }

      // Store current bone tip positions for swept sub-frame collision on the next frame
      for (const item of capsules) {
        this.playerPrevLimbEnds.set(item.capsule.limb, { ...item.capsule.end });
      }
      return;
    }

    // Blade stance: STRICT 3D bone-attached Katana Blade Capsule (hilt -> tip, zero phantom arc fallback!)
    const bladeCapsule = this.extractBladeCapsule(this.playerModel, this.px, this.py, this.pz, this.pyaw, 0.16);
    const prevBladeTip = this.playerPrevLimbEnds.get('rightHand') ?? null;

    for (const e of this.enemies) {
      if (e.state === 'ko' || e.hitThisSwingId === this.swingCounter) continue;
      if (Math.abs(e.y - this.py) > 2.8 && !spec.isRadial) continue;

      const targetBody = this.getTargetBodyCapsule(
        e.x,
        e.y,
        e.z,
        this.getEnemyBodyRadius(e),
        this.getEnemyBodyHeight(e),
      );
      const bladeHit = testLimbCapsuleHit(bladeCapsule, targetBody, prevBladeTip);
      if (bladeHit.hit) {
        e.hitThisSwingId = this.swingCounter;
        const dx = e.x - this.px;
        const dz = e.z - this.pz;
        const dist = Math.max(0.01, Math.hypot(dx, dz));
        this.telemetry.playerHits += 1;
        this.telemetry.lastPlayerHitDist = Number(dist.toFixed(3));
        this.telemetry.lastPlayerHitLimb = 'rightHand';
        this.damageEnemy(
          e,
          dmg,
          (dx / dist) * spec.knockback,
          (dz / dist) * spec.knockback,
          spec,
          bladeHit.contactPoint,
        );
      }
    }
    this.playerPrevLimbEnds.set('rightHand', { ...bladeCapsule.end });

    if (this.arena) {
      for (const b of this.arena.barrels) {
        if (!b.alive) continue;
        const barrelBody = this.getTargetBodyCapsule(b.x, 0, b.z, 0.52, 1.45);
        if (testLimbCapsuleHit(bladeCapsule, barrelBody, prevBladeTip).hit) {
          this.detonateBarrel(b);
        }
      }
    }
  }

  private spawnZzzDamagePopup(
    _wx: number,
    _wy: number,
    _wz: number,
    _amount: number,
    _opts?: {
      isCrit?: boolean;
      isStagger?: boolean;
      tag?: ZzzDamagePopup['tag'];
      color?: string;
    },
  ): void {
    // Comic floating damage popups disabled
  }

  private damageEnemy(
    e: EnemyEntity,
    dmg: number,
    knockX: number,
    knockZ: number,
    spec?: AttackSpec,
    contactPoint?: Vec3,
  ): void {
    // Lock onto the struck target so combo steps stay anchored in an enclosed duel
    this.lockedTargetId = e.id;

    // 1v1 Martial Rival symmetric Combat Gods defense: micro-weave slip, tight 0.18s Parry + sparks,
    // reactive Guard with physical pushback, and Guard-Break limit!
    let rivalBlocked = false;
    if (
      e.archetype === 'martial_rival' &&
      e.rivalState &&
      e.staggerTimer <= 0 &&
      e.state !== 'stunned'
    ) {
      const rs = e.rivalState;
      const toRivalX = e.x - this.px;
      const toRivalZ = e.z - this.pz;
      const toRivalDist = Math.max(0.01, Math.hypot(toRivalX, toRivalZ));
      const normalX = -toRivalX / toRivalDist;
      const normalZ = -toRivalZ / toRivalDist;
      const sparkX = contactPoint ? contactPoint.x : (this.px + e.x) * 0.5;
      const sparkY = contactPoint ? Math.max(0.9, contactPoint.y) : e.y + 1.25;
      const sparkZ = contactPoint ? contactPoint.z : (this.pz + e.z) * 0.5;

      // Rival Micro-Weave Perfect Slip evasion!
      if (rs.weaveTimer > 0.04) {
        rs.perfectSlipCount += 1;
        rs.consecutiveHitsTaken = 0;
        rs.energy = Math.min(MAX_ENERGY, rs.energy + 18);
        rs.counterWindow = 0.88;
        rs.decisionCooldown = 0;
        this.applyWeightyHitstop('light', { customFreezeSec: 0.044 });
        this.locomotionFx.emitDustPuffs(e.x, e.y, e.z, normalX, normalZ, 4, {
          spread: 0.25,
          speed: 3.4,
          lift: 0.9,
          scale: 0.85,
          life: 0.24,
        });
        gameAudio.playDashCancel();
        this.emitHud();
        return;
      }

      const isGod = this.aiDifficulty === 'combat_god';
      const isHeavyAttack = Boolean(
        spec &&
          (spec.wallSend ||
            (spec.launchUp ?? 0) > 0 ||
            spec.id === 'combo_5' ||
            spec.id === 'combo_6' ||
            spec.id === 'counter_3' ||
            spec.id === 'spin_slash' ||
            spec.id === 'helm_breaker' ||
            spec.id === 'overdrive'),
      );
      const rivalDef = resolveRivalDefense(rs, dmg, {
        isHeavy: isHeavyAttack,
        guardDamage:
          spec?.guardDamage !== undefined
            ? Math.max(spec.guardDamage, isGod ? (isHeavyAttack ? 20 : 10) : 0)
            : isGod
              ? isHeavyAttack
                ? 20
                : 10
              : undefined,
      });
      if (rivalDef.outcome === 'parry') {
        rs.parryCount += 1;
        rs.consecutiveHitsTaken = 0;
        rs.energy = Math.min(MAX_ENERGY, rs.energy + (isGod ? 26 : 20));
        rs.guardTimer = 0;
        rs.guardElapsed = 0;
        rs.parryFlashTimer = 0.28;
        rs.counterWindow = 0.95;
        rs.parryCooldown = isGod ? (e.phase >= 2 ? 0.22 : 0.3) : e.phase >= 2 ? 0.48 : 0.72;
        rs.decisionCooldown = 0;
        e.hitFlash = 0.6;
        this.applyWeightyHitstop('parry');
        this.trauma = Math.min(1, this.trauma + 0.36);
        this.camRoll += (rs.parryCount % 2 === 0 ? 1 : -1) * 0.07;
        this.hitReactionTimer = 0.26;
        this.comboState.activeAttack = null;
        this.comboState.attackTimer = 0;
        this.locomotionFx.emitParrySparks(sparkX, sparkY, sparkZ, normalX, normalZ, 26, 'parry');
        this.showAnnouncement('RIVAL PARRY! BRACE [L] OR SLIP [E]!', 1.25);
        gameAudio.playParry();
        this.emitHud();
        return;
      }
      if (rivalDef.outcome === 'guard_break') {
        rs.guardTimer = 0;
        rs.guardElapsed = 0;
        rs.activeSpec = null;
        rs.attackTimer = 0;
        rs.consecutiveHitsTaken = 0;
        e.state = 'stunned';
        e.stateTimer = rivalDef.guardBreakStunSec ?? GUARD_BREAK_STUN_SEC;
        e.hitFlash = 1.0;
        const pb = rivalDef.pushbackSpeed ?? 12.2;
        e.vx = -normalX * pb;
        e.vz = -normalZ * pb;
        this.applyWeightyHitstop('heavy', { customFreezeSec: rivalDef.hitstopSec });
        this.trauma = Math.min(1, this.trauma + 0.44);
        this.locomotionFx.emitParrySparks(sparkX, sparkY, sparkZ, normalX, normalZ, 26, 'guard_break');
        this.locomotionFx.emitDustPuffs(e.x, e.y, e.z, -normalX, -normalZ, 6, {
          spread: 0.3,
          speed: 3.4,
          lift: 1.0,
          scale: 0.95,
          life: 0.32,
        });
        this.showAnnouncement('RIVAL GUARD BROKEN! PUNISH NOW!', 1.35);
        gameAudio.playWallBounce();
        dmg = rivalDef.damageTaken;
        if (rs.isArmed) {
          this.disarmRival(e, -normalX, -normalZ, 'guard_break_disarm');
        }
      } else if (rivalDef.outcome === 'block') {
        rivalBlocked = true;
        rs.consecutiveHitsTaken = 0;
        rs.energy = Math.min(MAX_ENERGY, rs.energy + (isGod ? 12 : 8));
        dmg = rivalDef.damageTaken;
        const pb = rivalDef.pushbackSpeed ?? 7.2;
        e.vx = -normalX * pb;
        e.vz = -normalZ * pb;
        this.applyWeightyHitstop('light', { customFreezeSec: rivalDef.hitstopSec });
        this.locomotionFx.emitParrySparks(sparkX, sparkY, sparkZ, normalX, normalZ, 10, 'block');
        this.locomotionFx.emitDustPuffs(e.x, e.y, e.z, -normalX, -normalZ, 4, {
          spread: 0.24,
          speed: 2.5,
          lift: 0.75,
          scale: 0.8,
          life: 0.24,
        });
        gameAudio.playBlock();
      } else {
        rs.consecutiveHitsTaken += 1;
        rs.energy = Math.min(MAX_ENERGY, rs.energy + (isGod ? 13 : 9));
        const hasRivalPoise = Boolean(
          rs.activeSpec &&
            (e.phase >= 2 || isGod) &&
            (rs.activeSpec.wallSend ||
              rs.activeSpec.id.startsWith('special_') ||
              rs.activeSpec.id === 'combo_4' ||
              rs.activeSpec.id === 'combo_5' ||
              rs.activeSpec.id === 'combo_6' ||
              rs.activeSpec.id === 'counter_strike' ||
              (isGod && rs.activeSpec.id === 'dash_strike')) &&
            spec?.id !== 'overdrive' &&
            this.counterChain.windowTimer <= 0,
        );
        if (hasRivalPoise) {
          dmg = Math.round(dmg * (e.phase >= 2 ? 0.75 : 0.86));
        } else {
          rs.hitReactionTimer = e.staggerTimer > 0 ? 0.28 : isGod ? 0.14 : 0.17;
        }
        const wasRecoveryPunish = Boolean(
          rs.activeSpec && rs.attackTimer > rs.activeSpec.activeEnd,
        );
        if (rs.isArmed) {
          const isPlayerParryCounter =
            this.counterChain.windowTimer > 0 || Boolean(spec?.id?.startsWith('counter_'));
          const disarmCheck = checkTimingBasedDisarm({
            defenderArmed: rs.isArmed,
            isParryCounter: isPlayerParryCounter,
            isGuardBreak: false,
            isBladeClashOverpower: false,
            isRecoveryPunish: isGod ? false : wasRecoveryPunish,
            isHeavyOrCounterStrike: isGod
              ? isPlayerParryCounter
              : isHeavyAttack ||
                Boolean(spec?.id?.startsWith('special_')) ||
                spec?.id === 'dash_strike',
          });
          if (disarmCheck.disarmed && disarmCheck.reason) {
            this.disarmRival(e, -normalX, -normalZ, disarmCheck.reason);
          }
        }
        if (!hasRivalPoise && rs.activeSpec && rs.attackTimer < rs.activeSpec.activeStart) {
          rs.activeSpec = null;
          rs.attackTimer = 0;
        }
      }
    }

    // Accumulate ZZZ Daze (Stagger) gauge on every hit
    const rawDaze = rivalBlocked
      ? 4
      : spec
        ? spec.id === 'combo_5' || spec.id === 'combo_6' || spec.id === 'helm_breaker' || spec.id === 'overdrive'
          ? 34
          : spec.id === 'combo_3' || spec.id === 'combo_4' || spec.id === 'dash_strike'
            ? 18
            : 14
        : 16;
    const dazeOutcome = applyZzzDazeHit(e, rawDaze);
    if (dazeOutcome.triggeredStagger) {
      this.onEnemyStaggerTriggered(e);
    }

    // Apply Blue Signal Orb Overclock (+18%), Super-Armor Broken (+35%), and ZZZ Staggered (150% DMG) multipliers
    const blueDmgMul = this.pgr.blueBuffTimer > 0 ? 1.18 : 1.0;
    const armorBreakMul = e.armorBrokenTimer > 0 ? 1.35 : 1.0;
    const staggerMul = dazeOutcome.damageMultiplier;
    const finalDmg = Math.round(dmg * blueDmgMul * armorBreakMul * staggerMul);
    const isHeavy = !rivalBlocked && (finalDmg >= 42 || dazeOutcome.triggeredStagger);
    const isCrit =
      !rivalBlocked &&
      (isHeavy ||
        spec?.id === 'combo_3' ||
        spec?.id === 'combo_4' ||
        spec?.id === 'combo_5' ||
        spec?.id === 'combo_6' ||
        spec?.id === 'dash_strike' ||
        this.comboCount % 2 === 1);
    e.hitFlash = 1.0;
    e.hitstopShakeTimer = isHeavy ? 0.14 : 0.09;

    // Classify localized impact anatomy (jaw snap, gut crunch, hook shoulder twist, leg sweep)
    // and trigger natural CoM stagger steps / ragdoll-blended knockback!
    if (!rivalBlocked) {
      const willKo = !e.isDummy && e.hp - finalDmg <= 0;
      const classified = classifyStrikeAnatomyZone({
        specId: spec?.id,
        poseStyle: spec?.poseStyle,
        contactPoint,
        targetPos: { x: e.x, y: e.y, z: e.z },
        targetYaw: e.yaw,
        attackerPos: { x: this.px, y: this.py, z: this.pz },
        knockLateral: spec?.knockLateral,
        launchUp: spec?.isLauncher ? spec?.launchUp : 0,
        damage: finalDmg,
        isWallSend: Boolean(spec?.wallSend),
        isStaggered: e.staggerTimer > 0,
        isKo: willKo,
      });
      const hitDur = willKo ? 0.62 : isHeavy ? 0.42 : 0.28;
      e.hitAnatomy = {
        zone: classified.zone,
        sideSign: classified.sideSign,
        force: classified.impactForce,
        localDirX: classified.localDirX,
        localDirZ: classified.localDirZ,
        timer: hitDur,
        duration: hitDur,
        isKo: willKo,
      };
      if (e.archetype === 'martial_rival' && e.rivalState) {
        const isGod = this.aiDifficulty === 'combat_god';
        const rivalPoised = Boolean(
          (e.phase >= 2 || isGod) &&
            e.rivalState.activeSpec &&
            (e.rivalState.activeSpec.wallSend ||
              e.rivalState.activeSpec.id.startsWith('special_') ||
              e.rivalState.activeSpec.id === 'combo_4' ||
              e.rivalState.activeSpec.id === 'combo_5' ||
              e.rivalState.activeSpec.id === 'combo_6' ||
              e.rivalState.activeSpec.id === 'counter_strike' ||
              (isGod && e.rivalState.activeSpec.id === 'dash_strike')) &&
            spec?.id !== 'overdrive' &&
            this.counterChain.windowTimer <= 0,
        );
        if (!rivalPoised) {
          e.rivalState.hitReactionTimer = Math.max(
            e.rivalState.hitReactionTimer,
            isHeavy ? (isGod ? 0.28 : 0.36) : hitDur * (isGod ? 0.62 : 0.78),
          );
        }
      }
      const peakSample = computeHitReactionAnatomy({
        zone: classified.zone,
        sideSign: classified.sideSign,
        impactForce: classified.impactForce,
        progress: 0.18,
        localDirX: classified.localDirX,
        localDirZ: classified.localDirZ,
        isAirborne: e.y > 0.25,
        isKo: willKo,
        skidSpeed: Math.hypot(e.vx, e.vz),
      });
      this.hitAnatomyStats.totalLocalizedHits += 1;
      this.hitAnatomyStats.lastZone = classified.zone;
      this.hitAnatomyStats.lastSideSign = classified.sideSign;
      this.hitAnatomyStats.lastForce = Number(classified.impactForce.toFixed(3));
      this.hitAnatomyStats.lastHeadPitch = Number(peakSample.headPitch.toFixed(3));
      this.hitAnatomyStats.lastSpineLean = Number(peakSample.spineLean.toFixed(3));
      this.hitAnatomyStats.lastSpineTwist = Number(peakSample.spineTwist.toFixed(3));
      this.hitAnatomyStats.lastComShift = Number(
        Math.hypot(peakSample.comShiftX, peakSample.comShiftZ).toFixed(3),
      );
      this.hitAnatomyStats.lastRagdollBlend = Number(peakSample.ragdollBlend.toFixed(3));
      this.hitAnatomyStats.zonesSeen.add(classified.zone);
      if (!spec?.isLauncher && e.hoverHeight <= 0) {
        this.knockbackPhysicsStats.groundedHitsCount += 1;
      }
    }

    // Spawn ZZZ / Combat Gods 3D-Projected Comic Pop-Art Damage Number on every hit!
    const skin = OPERATIVE_SKINS[this.skinId];
    const tag: ZzzDamagePopup['tag'] = dazeOutcome.triggeredStagger
      ? 'STAGGER!!'
      : spec?.id === 'counter_strike'
        ? 'COUNTER!!'
        : spec?.name.startsWith('CHAIN ATTACK')
          ? 'CHAIN!!'
          : !spec && dmg === 46
            ? 'ASSIST!!'
            : isCrit
              ? 'CRIT!!'
              : null;
    this.spawnZzzDamagePopup(e.x, e.y, e.z, finalDmg * 12, {
      isCrit,
      isStagger: e.staggerTimer > 0,
      tag,
      color:
        tag === 'STAGGER!!'
          ? '#ff8c1a'
          : tag === 'COUNTER!!'
            ? '#ffe838'
            : tag === 'CHAIN!!'
              ? '#ff3fb4'
              : tag === 'ASSIST!!'
                ? '#ffe838'
                : isCrit
                  ? '#ffe838'
                  : skin.accentHex,
    });

    if (e.isDummy) {
      // Indestructible Dojo dummy records combo & DPS
      this.dojoDamageEvents.push({ t: this.elapsedSec, dmg: finalDmg });
      this.comboCount += 1;
      this.maxCombo = Math.max(this.maxCombo, this.comboCount);
      this.comboDecayTimer = 3.2;
      this.score += finalDmg * 2;
      playActorAnim(e.model, ['no', 'wave', 'idle'], { loop: false, timeScale: 1.5, fade: 0.05 });
    } else {
      e.hp = Math.max(0, e.hp - finalDmg);
      this.comboCount += 1;
      this.maxCombo = Math.max(this.maxCombo, this.comboCount);
      this.comboDecayTimer = 3.2;
      this.score += finalDmg * (1 + Math.min(this.comboCount, 20) * 0.1);
      if (this.score > this.bestScore) {
        this.bestScore = Math.round(this.score);
        try {
          window.localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
        } catch {
          // ignore
        }
      }
    }

    if (spec) {
      this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + spec.energyGain);
      // Basic attacks generate Signal Orbs in the PGR Match-3 queue!
      const isBasicSwordHit =
        spec.id === 'combo_1' ||
        spec.id === 'combo_2' ||
        spec.id === 'combo_3' ||
        spec.id === 'combo_4' ||
        spec.id === 'combo_5' ||
        spec.id === 'combo_6' ||
        spec.id === 'counter_strike' ||
        spec.id === 'dash_strike' ||
        spec.id === 'rising_slash' ||
        spec.id === 'helm_breaker' ||
        spec.id === 'spin_slash';
      if (isBasicSwordHit) {
        grantOrbOnBasicHit(this.pgr);
      }
    }

    // Super-Armor Shred & Armor Break (PGR yellow boss/elite shield bar)
    if (e.maxArmor > 0 && e.armorBrokenTimer <= 0 && e.hp > 0) {
      const armorDmg = spec?.armorDamage ?? (isHeavy ? 18 : 8);
      e.armor = Math.max(0, e.armor - armorDmg);
      if (e.armor <= 0) {
        e.armorBrokenTimer = 4.5;
        this.score += e.isBoss ? 320 : 120;
        this.animeFlash = 0.85;
        this.animeFlashColor = '#ffd24a';
        this.vfx.spawnShockwave(e.x, 0.14, e.z, 0.6, e.isBoss ? 8.2 : 4.8, 0xffd24a, 0.48);
        this.showAnnouncement(
          e.isBoss
            ? `${SECTORS[this.sectorId].bossName} · SUPER-ARMOR BROKEN (+35% DMG)!`
            : 'SUPER-ARMOR BROKEN (+35% DMG)!',
          1.9,
        );
        gameAudio.playParry();
        if (!e.isDummy) {
          e.state = 'stunned';
          e.stateTimer = Math.max(e.stateTimer, 1.8);
          e.telegraphRing.visible = false;
          e.telegraphLabel = null;
          e.telegraphFlash = null;
          this.tokenPool.release(e.id);
        }
      }
    }

    // DIRECTIONAL GROUNDED KNOCKBACK (skidding feet / stumble) + EXPLICIT LAUNCHER ONLY:
    // Standard strikes keep enemies weighted to the floor; only explicit `[R]` launchers launch upward.
    if (spec) {
      const isDirectionalKnockback =
        Boolean(spec.wallSend) ||
        Boolean(spec.isLauncher) ||
        spec.id === 'combo_5' ||
        spec.id === 'combo_6' ||
        spec.id === 'counter_strike' ||
        spec.id === 'counter_2' ||
        spec.id === 'counter_3' ||
        spec.isGroundSlam ||
        spec.isDashThrough ||
        spec.id.startsWith('special_') ||
        (spec.isHandToHand && (spec.id === 'spin_slash' || spec.id === 'helm_breaker' || spec.id === 'overdrive'));

      if (isDirectionalKnockback) {
        const moveDir = this.getMoveInputVector();
        const kbVec = computeDirectionalKnockback(this.pyaw, spec.knockback, {
          lateralBias: spec.knockLateral,
          launchUp: spec.isLauncher ? (spec.launchUp ?? 0) : 0,
          inputDir: moveDir.len > 0.15 ? { x: moveDir.x, z: moveDir.z } : null,
        });
        const kbMul = e.archetype === 'martial_rival' ? 0.92 : e.isBoss ? 0.58 : e.isDummy ? 0.65 : 1.0;
        e.vx = kbVec.vx * kbMul;
        e.vz = kbVec.vz * kbMul;
        if (e.hoverHeight <= 0) {
          if (spec.isLauncher && kbVec.vy > 0) {
            e.vy = Math.max(e.vy, kbVec.vy * (e.archetype === 'martial_rival' ? 0.92 : e.isBoss ? 0.45 : 1.0));
            this.airborne.followJumpWindowTimer = 0.68;
          } else {
            // Keep grounded targets planted under gravity on standard strikes
            if (e.y <= 0.05) {
              e.y = 0;
              e.vy = 0;
            } else if (spec.isGroundSlam || spec.id === 'air_combo_3') {
              e.vy = Math.min(e.vy, -18.5);
            } else {
              e.vy = Math.min(0, e.vy);
            }
          }
        }
        if (!e.isDummy && !e.isBoss && e.hp > 0) {
          e.attackCooldown = Math.max(e.attackCooldown, 0.52);
          if (e.archetype !== 'martial_rival' && (spec.knockback >= 11 || spec.wallSend)) {
            e.state = 'stunned';
            e.stateTimer = Math.max(e.stateTimer, 0.38);
          }
        }
      } else if (e.y > 0.35 && !spec.isGroundSlam) {
        // Mid-Air Juggle only when the target is ALREADY genuinely airborne from a launcher
        this.airborne.airComboHits += 1;
        this.airborne.totalAirJuggles += 1;
        const juggle = computeAirJuggleSuspension(this.py, this.pvy, e.y, e.vy, spec);
        if (!this.grounded) {
          this.pvy = juggle.attackerVy;
        }
        if (e.hoverHeight <= 0) {
          e.y = juggle.targetY;
          e.vy = juggle.targetVy;
        }
        const toEx = e.x - this.px;
        const toEz = e.z - this.pz;
        const toEd = Math.max(0.01, Math.hypot(toEx, toEz));
        e.vx = (toEx / toEd) * 1.4;
        e.vz = (toEz / toEd) * 1.4;
      } else {
        const contain = computeZzzComboContainment(
          { x: this.px, z: this.pz },
          this.pyaw,
          e,
          spec.id,
          spec.knockback,
        );
        const maxR = SECTORS[this.sectorId].arenaRadius - 1.2;
        e.x += contain.pullX;
        e.z += contain.pullZ;
        const r = Math.hypot(e.x, e.z);
        if (r > maxR) {
          e.x = (e.x / r) * maxR;
          e.z = (e.z / r) * maxR;
        }
        if (contain.isFinisherLaunch) {
          e.vx += contain.vx;
          e.vz += contain.vz;
        } else {
          // Lock enemy inside the combo pocket with micro-hitstun damping so they don't drift away mid-combo
          e.vx = contain.vx;
          e.vz = contain.vz;
          if (!e.isDummy && !e.isBoss && e.state !== 'windup' && e.state !== 'attack' && e.hp > 0) {
            e.attackCooldown = Math.max(e.attackCooldown, 0.36);
          }
        }
        if (e.hoverHeight <= 0 && e.y <= 0.05) {
          e.y = 0;
          e.vy = 0;
        }
      }
    } else {
      const kbMul = e.isBoss ? 0.28 : e.isDummy ? 0.15 : 0.65;
      e.vx += knockX * kbMul;
      e.vz += knockZ * kbMul;
      if (e.hoverHeight <= 0 && e.y <= 0.05) {
        e.y = 0;
        e.vy = 0;
      }
    }

    // Frame-accurate Combat Gods hitstop + ZZZ weighty elastic release & multi-axis camera kick
    const hitTier: CombatGodsHitstopTier =
      spec?.id === 'counter_strike'
        ? 'parry'
        : spec?.wallSend || spec?.id === 'combo_6' || spec?.id === 'overdrive'
          ? 'finisher'
          : (spec?.multiHits ?? 1) >= 4
            ? 'flurry'
            : isHeavy
              ? 'heavy'
              : 'light';
    this.applyWeightyHitstop(hitTier, {
      customFreezeSec: spec?.hitstop,
      withFovPunch: hitTier === 'heavy' || hitTier === 'finisher' || hitTier === 'parry',
    });
    this.trauma = Math.min(1, this.trauma + (hitTier === 'finisher' || hitTier === 'parry' ? 0.44 : isHeavy ? 0.34 : 0.17));

    const kickMag = hitTier === 'finisher' || hitTier === 'parry' ? 0.42 : isHeavy ? 0.28 : 0.14;
    this.camKickX += Math.sin(this.pyaw) * kickMag;
    this.camKickZ += Math.cos(this.pyaw) * kickMag;
    if (spec?.isLauncher) {
      this.camKickY += 0.24;
    } else if (spec?.isGroundSlam) {
      this.camKickY -= 0.3;
    }
    this.camRoll += (this.swingCounter % 2 === 0 ? 1 : -1) * (hitTier === 'finisher' ? 0.062 : isHeavy ? 0.042 : 0.022);

    const hitColor = spec?.colorHex ?? skin.bladeColorHex;
    // Crisp Combat Gods Contact Impact Choreography right at the exact 3D bone/blade contact point
    const impX = contactPoint ? contactPoint.x : e.x;
    const impY = contactPoint ? contactPoint.y : e.y + 1.15;
    const impZ = contactPoint ? contactPoint.z : e.z;
    this.locomotionFx.emitCombatImpact(
      impX,
      impY,
      impZ,
      Math.sin(this.pyaw),
      Math.cos(this.pyaw),
      hitTier,
      hitColor,
    );
    if (hitTier === 'finisher' || isHeavy) {
      this.locomotionFx.emitDustPuffs(
        e.x,
        Math.max(0, e.y),
        e.z,
        Math.sin(this.pyaw),
        Math.cos(this.pyaw),
        hitTier === 'finisher' ? 7 : 4,
        { spread: 0.32, speed: hitTier === 'finisher' ? 4.8 : 3.2, lift: 1.25, scale: 1.0, life: 0.3 },
      );
    }
    const cutTilt = ((this.swingCounter % 4) - 1.5) * 0.48;
    this.vfx.spawnCutLine(e.x, e.y + 1.18, e.z, this.pyaw, cutTilt, hitColor, {
      length: isHeavy ? 6.4 : 4.8,
      width: isHeavy ? 0.3 : 0.22,
      life: 0.24,
    });
    this.vfx.spawnZzzShards(e.x, e.y + 1.15, e.z, isHeavy ? 12 : 6, hitColor, {
      speed: isHeavy ? 8.8 : 6.4,
      spreadY: 3.8,
      radius: 0.7,
      scale: isHeavy ? 0.98 : 0.8,
      life: 0.5,
      tickRatio: 0.38,
      inkRatio: 0.35,
    });
    this.vfx.emitBurst(e.x, e.y + 1.1, e.z, isHeavy ? 14 : 7, hitColor, {
      speed: isHeavy ? 10.5 : 7.4,
      spreadY: 5.0,
      scale: isHeavy ? 0.92 : 0.72,
      life: 0.34,
    });
    if (isHeavy) {
      this.animeFlash = Math.max(this.animeFlash, 0.42);
      this.animeFlashColor = skin.accentHex;
      this.lightningStartWorld.set(this.px, this.py + 1.25, this.pz);
      this.lightningEndWorld.set(e.x, e.y + 1.15, e.z);
      this.vfx.spawnLightningArc(this.lightningStartWorld, this.lightningEndWorld, hitColor, {
        life: 0.16,
        width: 0.075,
        jaggedness: 0.32,
      });
    }
    if (spec?.isHandToHand) {
      const weight =
        hitTier === 'finisher' || hitTier === 'parry'
          ? 'finisher'
          : hitTier === 'flurry'
            ? 'flurry'
            : isHeavy
              ? 'heavy'
              : 'light';
      gameAudio.playMartialHit(weight, this.comboCount);
    } else {
      gameAudio.playHit(isHeavy);
    }

    // Boss phase progression (Rival awakens earlier at 62% HP with full meter surge)
    const phaseThreshold = e.archetype === 'martial_rival' ? 0.62 : 0.5;
    if (e.isBoss && e.phase === 1 && e.hp <= e.maxHp * phaseThreshold && e.hp > 0) {
      e.phase = 2;
      if (e.rivalState) {
        e.rivalState.energy = MAX_ENERGY;
        e.rivalState.parryCooldown = 0;
        e.rivalState.weaveCooldown = 0;
        e.rivalState.dashCooldown = 0;
        e.rivalState.specialCooldown = 0;
        e.rivalState.decisionCooldown = 0;
      }
      this.vfx.spawnShockwave(e.x, 0.1, e.z, 0.7, 7.5, 0xff3fb4, 0.46);
      this.showAnnouncement(`${SECTORS[this.sectorId].bossName} — PHASE II OVERDRIVE!`, 2.2);
      gameAudio.playOverdrive();
    }

    // KO transition (weighted ground skid + floor collapse before removal)
    if (!e.isDummy && e.hp <= 0 && e.state !== 'ko') {
      e.state = 'ko';
      e.koTimer = 0.62;
      this.knockbackPhysicsStats.koCollapsesCount += 1;
      e.telegraphRing.visible = false;
      if (e.laserLine) e.laserLine.visible = false;
      this.tokenPool.release(e.id);
      this.kills += 1;
      this.score += e.isBoss ? 1200 : 180;
      if (this.score > this.bestScore) {
        this.bestScore = Math.round(this.score);
        try {
          window.localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
        } catch {
          // ignore
        }
      }
      playActorAnim(e.model, ['death', 'sad_pose'], { loop: false, fade: 0.06 });
      this.vfx.spawnShockwave(e.x, 0.08, e.z, 0.45, e.isBoss ? 7.2 : 3.2, 0xff3fb4, 0.4);
      this.vfx.emitBurst(e.x, e.y + 1.0, e.z, e.isBoss ? 24 : 12, 0xff3fb4, {
        speed: 9.5,
        spreadY: 6.2,
        scale: 0.96,
        life: 0.48,
      });
      this.vfx.spawnZzzShards(e.x, e.y + 1.1, e.z, e.isBoss ? 16 : 8, 0xff2f6d, {
        speed: 7.4,
        spreadY: 4.2,
        radius: 0.85,
        scale: 0.96,
        life: 0.62,
      });

      // Final KO hitstop punch (no ZZZ WIPEOUT banner or freeze overlay)
      const remainingHostiles = this.enemies.filter((other) => other.state !== 'ko' && !other.isDummy).length;
      if (remainingHostiles === 0 && !SECTORS[this.sectorId].isPractice) {
        this.applyWeightyHitstop('finisher', { customFreezeSec: 0.12 });
        this.fovPunch = -4.0;
      }

      if (e.isBoss) {
        this.animeFlash = 1.0;
        this.animeFlashColor = '#ff54c8';
        gameAudio.playExplosion();
        this.trauma = Math.min(1, this.trauma + 0.65);
      }
      this.emitHud();
    }
  }

  private detonateBarrel(b: BuiltArena['barrels'][number]): void {
    b.alive = false;
    b.respawnTimer = 16;
    b.mesh.visible = false;

    this.vfx.spawnShockwave(b.x, 0.1, b.z, 0.6, 7.8, 0xff7b29, 0.45);
    this.vfx.emitBurst(b.x, 0.9, b.z, 34, 0xff7b29, {
      speed: 13,
      spreadY: 8.5,
      scale: 1.35,
      life: 0.55,
    });
    this.trauma = Math.min(1, this.trauma + 0.52);
    this.applyWeightyHitstop('heavy', { customFreezeSec: 0.08 });
    gameAudio.playExplosion();

    const aliveTargets = this.enemies
      .filter((e) => e.state !== 'ko')
      .map((e) => ({ id: e.id, pos: { x: e.x, z: e.z }, ref: e }));

    const blastHits = computeBarrelBlast({ x: b.x, z: b.z }, aliveTargets, 7.6, 110);
    for (const h of blastHits) {
      const found = aliveTargets.find((t) => t.id === h.id);
      if (found) {
        this.damageEnemy(found.ref, h.damage, h.dirX * 15, h.dirZ * 15);
      }
    }
  }

  private updateBarrels(dt: number): void {
    if (!this.arena) return;
    for (const b of this.arena.barrels) {
      if (!b.alive) {
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.alive = true;
          b.mesh.visible = true;
          this.vfx.spawnShockwave(b.x, 0.06, b.z, 0.3, 1.8, 0xff7b29, 0.35);
        }
      }
    }
  }

  // =========================================================================
  // ENEMY AI POLICIES (4 Distinct Archetypes + 3 Multi-Phase Bosses)
  // =========================================================================
  private updateEnemies(dt: number): void {
    const sector = SECTORS[this.sectorId];
    const maxR = sector.arenaRadius - 1.2;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt * 5.2);
      }

      if (e.state === 'ko') {
        e.koTimer -= dt;
        e.x += e.vx * dt;
        e.z += e.vz * dt;
        const koR = Math.hypot(e.x, e.z);
        if (koR > maxR) {
          e.x = (e.x / koR) * maxR;
          e.z = (e.z / koR) * maxR;
        }
        const koStep = stepGroundedEnemyKnockback({
          vx: e.vx,
          vy: e.vy,
          vz: e.vz,
          y: e.y,
          hoverHeight: e.hoverHeight,
          isStunnedOrHit: true,
          dt,
        });
        e.vx = koStep.vx;
        e.vz = koStep.vz;
        e.y = koStep.y;
        e.vy = koStep.vy;
        if (koStep.shouldEmitSkidDust) {
          e.skidDustDist = (e.skidDustDist ?? 0) + koStep.horizSpeed * dt;
          if (e.skidDustDist >= 0.45) {
            e.skidDustDist -= 0.45;
            this.locomotionFx.emitDustPuffs(
              e.x,
              0.02,
              e.z,
              -e.vx / Math.max(0.01, koStep.horizSpeed),
              -e.vz / Math.max(0.01, koStep.horizSpeed),
              2,
              { spread: 0.28, speed: 2.6, lift: 0.7, scale: 0.85, life: 0.28 },
            );
            this.knockbackPhysicsStats.skidDustEmitted += 2;
          }
        }
        const koProgress = Math.max(0, Math.min(1, (0.62 - e.koTimer) / 0.62));
        e.model.root.position.set(e.x, e.y, e.z);
        e.model.root.rotation.set(0, e.yaw, 0);
        e.model.mixer?.update(dt);
        if (e.hitAnatomy) {
          const koProfile = computeHitReactionAnatomy({
            zone: e.hitAnatomy.zone,
            sideSign: e.hitAnatomy.sideSign,
            impactForce: Math.max(1.1, e.hitAnatomy.force),
            progress: koProgress,
            localDirX: e.hitAnatomy.localDirX,
            localDirZ: e.hitAnatomy.localDirZ,
            isAirborne: e.y > 0.25,
            isKo: true,
            skidSpeed: koStep.horizSpeed,
          });
          if (e.archetype === 'martial_rival') {
            applyKatanaCombatPose(e.model, {
              mode: 'hit',
              dt,
              combatStyle: e.rivalState?.isArmed ? 'weapon' : 'hand_to_hand',
              subProgress: koProgress,
              hitReaction: {
                zone: e.hitAnatomy.zone,
                sideSign: e.hitAnatomy.sideSign,
                force: Math.max(1.1, e.hitAnatomy.force),
                localDirX: e.hitAnatomy.localDirX,
                localDirZ: e.hitAnatomy.localDirZ,
                isAirborne: e.y > 0.25,
                isKo: true,
                skidSpeed: koStep.horizSpeed,
              },
              time: this.elapsedSec,
            });
          } else {
            applyAdditiveEnemyHitAnatomy(e.model, koProfile);
          }
        } else {
          e.model.root.rotation.x = -Math.min(1.38, koProgress * 1.9);
        }
        setActorHitFlash(e.model, e.hitFlash);
        e.shadow.position.set(e.x, 0.015, e.z);

        if (e.koTimer <= 0) {
          this.scene.remove(e.model.root);
          this.scene.remove(e.shadow);
          (e.shadow.material as THREE.Material).dispose();
          this.scene.remove(e.telegraphRing);
          e.telegraphMat.dispose();
          if (e.laserLine) {
            this.scene.remove(e.laserLine);
            e.laserLine.geometry.dispose();
            (e.laserLine.material as THREE.Material).dispose();
          }
          this.enemies.splice(i, 1);
        }
        continue;
      }

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.max(0.001, Math.hypot(dx, dz));
      const dirX = dx / dist;
      const dirZ = dz / dist;
      const toPlayerYaw = Math.atan2(dx, dz);

      if (e.armorBrokenTimer > 0) {
        e.armorBrokenTimer = Math.max(0, e.armorBrokenTimer - dt);
        if (e.armorBrokenTimer === 0 && e.maxArmor > 0) {
          e.armor = e.maxArmor;
        }
      }

      if (e.staggerTimer > 0) {
        e.staggerTimer = Math.max(0, e.staggerTimer - dt);
        if (e.staggerTimer === 0) {
          e.daze = 0;
        }
      }

      if (e.hitstopShakeTimer > 0) {
        e.hitstopShakeTimer = Math.max(0, e.hitstopShakeTimer - dt);
      }

      if (e.isDummy) {
        // Dojo dummy stays weighted to the floor, skids realistically with dust, then settles back into the 2.2m pocket
        const dummyStep = stepGroundedEnemyKnockback({
          vx: e.vx,
          vy: e.vy,
          vz: e.vz,
          y: e.y,
          hoverHeight: 0,
          isStunnedOrHit: true,
          dt,
        });
        e.vx = dummyStep.vx;
        e.vz = dummyStep.vz;
        e.y = dummyStep.y;
        e.vy = dummyStep.vy;
        e.x = THREE.MathUtils.lerp(e.x + e.vx * dt, 0, 1 - Math.exp(-1.6 * dt));
        e.z = THREE.MathUtils.lerp(e.z + e.vz * dt, -2.2, 1 - Math.exp(-1.6 * dt));
        e.yaw = toPlayerYaw;

        if (dummyStep.shouldEmitSkidDust) {
          e.skidDustDist = (e.skidDustDist ?? 0) + dummyStep.horizSpeed * dt;
          if (e.skidDustDist >= 0.48) {
            e.skidDustDist -= 0.48;
            this.locomotionFx.emitDustPuffs(
              e.x,
              0.02,
              e.z,
              -e.vx / Math.max(0.01, dummyStep.horizSpeed),
              -e.vz / Math.max(0.01, dummyStep.horizSpeed),
              2,
              { spread: 0.26, speed: Math.min(4.0, dummyStep.horizSpeed * 0.28), lift: 0.85, scale: 0.85, life: 0.28 },
            );
            this.knockbackPhysicsStats.skidDustEmitted += 2;
          }
        } else {
          e.skidDustDist = 0;
        }
        if (!this.comboState.activeAttack?.isLauncher) {
          this.knockbackPhysicsStats.maxTargetYOnStandardHit = Math.max(
            this.knockbackPhysicsStats.maxTargetYOnStandardHit,
            e.y,
          );
        }

        if (e.state === 'windup') {
          e.stateTimer -= dt;
          e.telegraphFlash = 'gold';
          e.telegraphRing.visible = false;
          if (e.stateTimer <= 0) {
            e.state = 'approach';
            e.attackCooldown = 3.2;
            e.telegraphRing.visible = false;
            e.telegraphFlash = null;
            this.vfx.spawnShockwave(e.x, 0.12, e.z, 0.5, 5.2, 0x38f8b2, 0.45);
          }
        } else {
          e.telegraphRing.visible = false;
          e.telegraphFlash = null;
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            e.state = 'windup';
            e.stateTimer = 1.25;
            e.telegraphFlash = 'gold';
            this.locomotionFx.emitTelegraphCue(e.x, e.y + 1.45, e.z, 'parry_gold', {
              glintScale: 1.35,
              ringRadius: 1.35,
              life: 0.42,
            });
            gameAudio.playTelegraph();
          }
        }

        const shakeX = e.hitstopShakeTimer > 0 ? Math.sin(this.elapsedSec * 140) * 0.08 : 0;
        const shakeZ = e.hitstopShakeTimer > 0 ? Math.cos(this.elapsedSec * 125) * 0.08 : 0;
        e.model.root.position.set(e.x + shakeX, e.y, e.z + shakeZ);
        e.model.root.rotation.y = e.yaw;
        e.model.mixer?.update(dt);
        if (e.hitAnatomy && e.hitAnatomy.timer > 0) {
          e.hitAnatomy.timer = Math.max(0, e.hitAnatomy.timer - dt);
          const dummyProfile = computeHitReactionAnatomy({
            zone: e.hitAnatomy.zone,
            sideSign: e.hitAnatomy.sideSign,
            impactForce: e.hitAnatomy.force,
            progress: 1 - e.hitAnatomy.timer / Math.max(0.01, e.hitAnatomy.duration),
            localDirX: e.hitAnatomy.localDirX,
            localDirZ: e.hitAnatomy.localDirZ,
            isAirborne: e.y > 0.25,
            isKo: false,
            skidSpeed: dummyStep.horizSpeed,
          });
          applyAdditiveEnemyHitAnatomy(e.model, dummyProfile);
        } else {
          applyAdditiveEnemyHitAnatomy(e.model, null);
        }
        setActorHitFlash(e.model, e.hitFlash);
        e.shadow.position.set(e.x, 0.015, e.z);
        continue;
      }

      if (e.attackCooldown > 0) e.attackCooldown -= dt;

      if (e.archetype === 'martial_rival' && e.rivalState) {
        e.telegraphRing.visible = false;
        if (e.laserLine) e.laserLine.visible = false;
        this.updateMartialRival(e, dt, dx, dz, dist, dirX, dirZ, toPlayerYaw);
      } else if (e.state === 'stunned') {
        e.stateTimer -= dt;
        e.telegraphRing.visible = false;
        if (e.laserLine) e.laserLine.visible = false;
        e.telegraphLabel = null;
        e.telegraphFlash = null;
        if (e.stateTimer <= 0) {
          e.state = 'approach';
          e.attackCooldown = 0.75;
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        e.vx *= Math.exp(-10 * dt);
        e.vz *= Math.exp(-10 * dt);
        e.yaw = toPlayerYaw;
        // Visual VFX removed: keep glowing telegraph ring & laser line hidden
        e.telegraphRing.visible = false;
        if (e.laserLine) e.laserLine.visible = false;
        const isRedFlash = e.archetype === 'trooper' || e.archetype === 'drone';
        e.telegraphFlash = isRedFlash ? 'red' : 'gold';

        if (e.stateTimer <= 0) {
          e.telegraphFlash = null;
          this.executeEnemyAttack(e, dirX, dirZ, dist);
        }
      } else if (e.state === 'attack') {
        e.stateTimer -= dt;
        if (e.archetype === 'enforcer' || e.archetype === 'boss_titan' || e.archetype === 'boss_sentinel') {
          // Active lunge collision check
          if (dist < e.radius + 1.15 && Math.abs(e.y - this.py) < 2.6) {
            this.damagePlayer(e.damage, e);
            e.state = 'recover';
            e.stateTimer = 0.55;
            this.tokenPool.release(e.id);
          }
        }
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = e.isBoss ? (e.phase === 2 ? 0.55 : 0.8) : 0.65;
          e.telegraphLabel = null;
          e.telegraphFlash = null;
          this.tokenPool.release(e.id);
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        e.vx *= Math.exp(-8 * dt);
        e.vz *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'approach';
          e.attackCooldown = e.isBoss ? (e.phase === 2 ? 0.8 : 1.15) : 0.95 + Math.random() * 0.7;
        }
      } else {
        // Movement policies per archetype — tightened for ZZZ enclosed combat ring!
        e.telegraphRing.visible = false;
        if (e.laserLine) e.laserLine.visible = false;
        e.telegraphLabel = null;
        e.telegraphFlash = null;

        const diffYaw = normalizeAngle(toPlayerYaw - e.yaw);
        e.yaw += diffYaw * (1 - Math.exp(-8 * dt));

        if (e.archetype === 'trooper') {
          // Kiter / Ranged Striker: maintain tighter 5.5m - 8.2m enclosed ring
          let moveX = -dirZ * e.orbitDir * 0.7;
          let moveZ = dirX * e.orbitDir * 0.7;
          if (dist > 8.2) {
            moveX += dirX * 1.15;
            moveZ += dirZ * 1.15;
          } else if (dist < 4.8) {
            moveX -= dirX * 0.7;
            moveZ -= dirZ * 0.7;
          }
          const mLen = Math.max(0.01, Math.hypot(moveX, moveZ));
          e.vx = THREE.MathUtils.lerp(e.vx, (moveX / mLen) * e.speed, 1 - Math.exp(-6 * dt));
          e.vz = THREE.MathUtils.lerp(e.vz, (moveZ / mLen) * e.speed, 1 - Math.exp(-6 * dt));

          if (e.attackCooldown <= 0 && dist < 12.5 && this.tokenPool.acquire(e.id)) {
            const tele = computeAttackTelegraphProfile({ archetype: e.archetype, isBoss: e.isBoss });
            e.state = 'windup';
            e.stateTimer = tele.windupSec;
            e.telegraphFlash = 'red';
            this.locomotionFx.emitTelegraphCue(e.x, e.y + 1.4, e.z, tele.kind, {
              glintScale: tele.glintScale,
              ringRadius: tele.ringRadius,
              life: Math.min(0.4, tele.windupSec * 0.65),
            });
            gameAudio.playTelegraph();
          }
        } else if (e.archetype === 'drone' || e.archetype === 'boss_sentinel') {
          // Aerial Orbiter / Flanker — tighter enclosed orbit
          const targetRange = e.isBoss ? 6.8 : 5.6;
          const radial = dist > targetRange ? 0.85 : dist < targetRange - 2.0 ? -0.45 : 0;
          const mx = dirX * radial - dirZ * e.orbitDir * 0.85;
          const mz = dirZ * radial + dirX * e.orbitDir * 0.85;
          const mLen = Math.max(0.01, Math.hypot(mx, mz));
          e.vx = THREE.MathUtils.lerp(e.vx, (mx / mLen) * e.speed, 1 - Math.exp(-5 * dt));
          e.vz = THREE.MathUtils.lerp(e.vz, (mz / mLen) * e.speed, 1 - Math.exp(-5 * dt));

          if (e.attackCooldown <= 0 && this.tokenPool.acquire(e.id)) {
            const tele = computeAttackTelegraphProfile({ archetype: e.archetype, isBoss: e.isBoss });
            e.state = 'windup';
            e.stateTimer = tele.windupSec;
            e.telegraphFlash = tele.kind === 'evade_red' ? 'red' : 'gold';
            this.locomotionFx.emitTelegraphCue(
              e.x,
              e.y + (e.isBoss ? 2.1 : 1.35),
              e.z,
              tele.kind,
              {
                glintScale: tele.glintScale,
                ringRadius: tele.ringRadius,
                life: Math.min(0.42, tele.windupSec * 0.65),
              },
            );
            if (e.isBoss) {
              e.telegraphLabel =
                e.bossPatternIdx % 2 === 0 ? 'DIVE SWEEP INCOMING [L PARRY]' : 'MISSILE SALVO LOCK';
            }
            gameAudio.playTelegraph();
          }
        } else if (e.archetype === 'stalker' || e.archetype === 'boss_overlord') {
          // Phase Blinker / Assassin
          const mx = dirX * 0.78 - dirZ * e.orbitDir * 0.5;
          const mz = dirZ * 0.78 + dirX * e.orbitDir * 0.5;
          const mLen = Math.max(0.01, Math.hypot(mx, mz));
          e.vx = THREE.MathUtils.lerp(e.vx, (mx / mLen) * e.speed, 1 - Math.exp(-6 * dt));
          e.vz = THREE.MathUtils.lerp(e.vz, (mz / mLen) * e.speed, 1 - Math.exp(-6 * dt));

          if (e.attackCooldown <= 0 && this.tokenPool.acquire(e.id)) {
            const tele = computeAttackTelegraphProfile({ archetype: e.archetype, isBoss: e.isBoss });
            // Dimensional Blink right into the enclosed pocket (2.8m - 3.6m from player)
            const blinkAng = this.pyaw + Math.PI + (Math.random() - 0.5) * 0.9;
            const blinkDist = e.isBoss ? 3.8 : 2.8;
            e.x = THREE.MathUtils.clamp(this.px + Math.sin(blinkAng) * blinkDist, -maxR + 1.5, maxR - 1.5);
            e.z = THREE.MathUtils.clamp(this.pz + Math.cos(blinkAng) * blinkDist, -maxR + 1.5, maxR - 1.5);
            this.vfx.spawnShockwave(e.x, 0.08, e.z, 0.4, 3.2, 0xc95cff, 0.35);
            e.state = 'windup';
            e.stateTimer = tele.windupSec;
            e.telegraphFlash = 'gold';
            this.locomotionFx.emitTelegraphCue(
              e.x,
              e.y + (e.isBoss ? 2.1 : 1.45),
              e.z,
              tele.kind,
              {
                glintScale: tele.glintScale,
                ringRadius: tele.ringRadius,
                life: Math.min(0.42, tele.windupSec * 0.65),
              },
            );
            if (e.isBoss) {
              e.telegraphLabel =
                e.bossPatternIdx % 2 === 0 ? 'DIMENSIONAL BLINK CLEAVE [L PARRY]' : 'SPIRAL RIFT VOLLEY';
            }
            gameAudio.playTelegraph();
          }
        } else {
          // Enforcer & Reactor Titan: Melee Charger / Brawler closing directly into the melee pocket
          const engageDist = e.isBoss ? 5.2 : 3.6;
          e.vx = THREE.MathUtils.lerp(e.vx, dirX * e.speed, 1 - Math.exp(-7 * dt));
          e.vz = THREE.MathUtils.lerp(e.vz, dirZ * e.speed, 1 - Math.exp(-7 * dt));

          if (e.attackCooldown <= 0 && dist < engageDist + 2.8 && this.tokenPool.acquire(e.id)) {
            const tele = computeAttackTelegraphProfile({ archetype: e.archetype, isBoss: e.isBoss });
            e.state = 'windup';
            e.stateTimer = tele.windupSec;
            e.telegraphFlash = 'gold';
            this.locomotionFx.emitTelegraphCue(
              e.x,
              e.y + (e.isBoss ? 2.2 : 1.45),
              e.z,
              tele.kind,
              {
                glintScale: tele.glintScale,
                ringRadius: tele.ringRadius,
                life: Math.min(0.42, tele.windupSec * 0.65),
              },
            );
            if (e.isBoss) {
              e.telegraphLabel =
                e.bossPatternIdx % 2 === 0 ? 'SEISMIC STOMP SHOCKWAVE [L PARRY]' : 'MOLTEN CORE BARRAGE';
            }
            gameAudio.playTelegraph();
          }
        }
      }

      // Apply velocity + Combat Gods high-speed Arena Wall-Bounce resolution!
      e.x += e.vx * dt;
      e.z += e.vz * dt;
      const wb = resolveArenaWallBounce(
        { x: e.x, z: e.z },
        { vx: e.vx, vy: e.vy, vz: e.vz },
        maxR,
        e.wallBounceCount,
      );
      e.x = wb.clampedX;
      e.z = wb.clampedZ;
      if (wb.bounced) {
        e.vx = wb.vx;
        e.vz = wb.vz;
        if (e.hoverHeight <= 0) {
          e.vy = e.y > 0.25 ? wb.vy : 0;
        }
        e.wallBounceCount += 1;
        this.wallBounceCount += 1;
        this.knockbackPhysicsStats.wallBouncesGroundedCount += 1;
        e.hitFlash = 1.0;
        e.hitstopShakeTimer = 0.18;
        this.comboCount += 1;
        this.maxCombo = Math.max(this.maxCombo, this.comboCount);
        this.comboDecayTimer = 3.4;
        this.score += wb.bonusDamage * 14;

        if (!e.isDummy) {
          e.hp = Math.max(0, e.hp - wb.bonusDamage);
          e.state = 'stunned';
          e.stateTimer = Math.max(e.stateTimer, 1.0);
          e.telegraphRing.visible = false;
          e.telegraphLabel = null;
          e.telegraphFlash = null;
          this.tokenPool.release(e.id);
        } else {
          this.dojoDamageEvents.push({ t: this.elapsedSec, dmg: wb.bonusDamage });
        }

        const wbDaze = applyZzzDazeHit(e, wb.bonusDaze);
        if (wbDaze.triggeredStagger) {
          this.onEnemyStaggerTriggered(e);
        }

        this.applyWeightyHitstop('wall_bounce', { customFreezeSec: wb.hitstopSec });
        this.trauma = Math.min(1, this.trauma + 0.55);
        this.fovPunch = Math.max(this.fovPunch, 5.4);
        this.camKickX += wb.normalX * 0.45;
        this.camKickY += 0.18;
        this.camKickZ += wb.normalZ * 0.45;
        this.camRoll += (this.wallBounceCount % 2 === 0 ? 1 : -1) * 0.085;
        this.animeFlash = Math.max(this.animeFlash, 0.58);
        this.animeFlashColor = '#ffe838';
        this.lastMoveName = 'WALL BOUNCE · CRATER REBOUND';
        this.lastMoveJp = '壁激突バウンド · Rebound Combo Extender';

        this.locomotionFx.emitWallBounceBurst(
          wb.clampedX,
          Math.max(1.1, e.y + 1.05),
          wb.clampedZ,
          wb.normalX,
          wb.normalZ,
        );
        gameAudio.playWallBounce();

        if (!e.isDummy && e.hp <= 0) {
          e.state = 'ko';
          e.koTimer = 0.62;
          this.knockbackPhysicsStats.koCollapsesCount += 1;
          e.telegraphRing.visible = false;
          if (e.laserLine) e.laserLine.visible = false;
          this.kills += 1;
          this.score += e.isBoss ? 1200 : 280;
          this.tokenPool.release(e.id);
          playActorAnim(e.model, ['death', 'sad_pose'], { loop: false, fade: 0.06 });
          gameAudio.playExplosion();
        }
        this.emitHud();
      }

      // Soft separation between enemies so GLB meshes never clip inside each other
      for (let j = i - 1; j >= 0; j--) {
        const other = this.enemies[j];
        if (other.state === 'ko') continue;
        const sdx = e.x - other.x;
        const sdz = e.z - other.z;
        const sDist = Math.hypot(sdx, sdz);
        const minSep = e.radius + other.radius;
        if (sDist > 0.001 && sDist < minSep) {
          const push = (minSep - sDist) * 0.5;
          const nx = sdx / sDist;
          const nz = sdz / sDist;
          e.x += nx * push;
          e.z += nz * push;
          other.x -= nx * push;
          other.z -= nz * push;
        }
      }

      // Hover bobbing OR Weighted Grounded Knockback Gravity & Skidding-Foot Deceleration
      if (e.hoverHeight > 0) {
        const targetY = e.state === 'attack' && e.archetype === 'boss_sentinel' ? 1.15 : e.hoverHeight;
        e.y =
          THREE.MathUtils.lerp(e.y, targetY, 1 - Math.exp(-6 * dt)) +
          Math.sin(this.elapsedSec * 3.5 + i) * 0.015;
      } else {
        const isStunnedOrHit =
          e.state === 'stunned' ||
          Boolean(e.hitAnatomy && e.hitAnatomy.timer > 0) ||
          Boolean(e.rivalState && e.rivalState.hitReactionTimer > 0);
        const kbStep = stepGroundedEnemyKnockback({
          vx: e.vx,
          vy: e.vy,
          vz: e.vz,
          y: e.y,
          hoverHeight: e.hoverHeight,
          isStunnedOrHit,
          dt,
        });
        e.vx = kbStep.vx;
        e.vz = kbStep.vz;
        e.y = kbStep.y;
        e.vy = kbStep.vy;
        if (e.y <= 0 && kbStep.horizSpeed < 4.0) {
          e.wallBounceCount = 0;
        }
        if (kbStep.shouldEmitSkidDust) {
          e.skidDustDist = (e.skidDustDist ?? 0) + kbStep.horizSpeed * dt;
          if (e.skidDustDist >= 0.48) {
            e.skidDustDist -= 0.48;
            const sx = e.vx / Math.max(0.01, kbStep.horizSpeed);
            const sz = e.vz / Math.max(0.01, kbStep.horizSpeed);
            this.locomotionFx.emitDustPuffs(e.x, 0.02, e.z, -sx, -sz, 2, {
              spread: 0.26,
              speed: Math.min(4.2, kbStep.horizSpeed * 0.28),
              lift: 0.85,
              scale: 0.85,
              life: 0.28,
            });
            this.knockbackPhysicsStats.skidDustEmitted += 2;
          }
        } else {
          e.skidDustDist = 0;
        }
        if (!this.comboState.activeAttack?.isLauncher && !e.rivalState?.activeSpec?.isLauncher) {
          this.knockbackPhysicsStats.maxTargetYOnStandardHit = Math.max(
            this.knockbackPhysicsStats.maxTargetYOnStandardHit,
            e.y,
          );
        }
      }

      // Sync GLB animation & transform (with Combat Gods bare-handed skeletal posing for Martial Rival!)
      const spd = Math.hypot(e.vx, e.vz);
      const shakeX = e.hitstopShakeTimer > 0 ? Math.sin(this.elapsedSec * 145 + i) * 0.09 : 0;
      const shakeZ = e.hitstopShakeTimer > 0 ? Math.cos(this.elapsedSec * 130 + i) * 0.09 : 0;

      if (e.archetype === 'martial_rival' && e.rivalState) {
        const rs = e.rivalState;
        const rivalPoseMode: KatanaPoseInput['mode'] =
          rs.guardBrokenTimer > 0
            ? 'guard_break'
            : rs.activeSpec
              ? 'attack'
              : rs.weaveTimer > 0
                ? 'weave'
                : rs.dashTimer > 0
                  ? 'dash'
                  : e.y > 0.25
                    ? 'air'
                    : rs.parryFlashTimer > 0
                      ? 'parry'
                      : rs.guardTimer > 0
                        ? 'guard'
                        : rs.hitReactionTimer > 0 || e.state === 'stunned'
                          ? 'hit'
                          : spd > 1.2
                            ? 'run'
                            : 'idle';

        if (rivalPoseMode === 'run') {
          playActorAnim(e.model, ['run', 'running', 'walk'], {
            timeScale: Math.max(0.95, spd / 7.8),
            fade: 0.17,
          });
        } else {
          playActorAnim(e.model, ['idle', 'standing', 'anim_0'], { fade: 0.17 });
        }
        e.model.mixer?.update(dt);

        // Compute dynamic speed-weighted cornering bank & grounded stride dust for the 1v1 Martial Rival
        const rivalYawRate = dt > 0.002 ? normalizeAngle(e.yaw - (e.prevYaw ?? e.yaw)) / dt : 0;
        e.prevYaw = e.yaw;
        const rivalSpeedWeight = Math.min(1, spd / 7.5);
        const targetRivalBank = THREE.MathUtils.clamp(rivalYawRate * 0.16 * rivalSpeedWeight, -1, 1);
        e.turnBank = THREE.MathUtils.lerp(e.turnBank ?? 0, targetRivalBank, 1 - Math.exp(-13 * dt));

        if (e.y <= 0.05 && (rivalPoseMode === 'run' || rivalPoseMode === 'dash') && spd > 6.5) {
          e.strideDustDist = (e.strideDustDist ?? 0) + spd * dt;
          const threshold = rivalPoseMode === 'dash' ? 1.55 : 2.6;
          if (e.strideDustDist >= threshold) {
            e.strideDustDist -= threshold;
            this.locomotionFx.emitDustPuffs(
              e.x,
              e.y,
              e.z,
              -Math.sin(e.yaw),
              -Math.cos(e.yaw),
              rivalPoseMode === 'dash' ? 4 : 2,
              { spread: 0.25, speed: 2.8, lift: 1.05, scale: 0.88, life: 0.28 },
            );
          }
        } else {
          e.strideDustDist = 0;
        }

        e.model.root.position.set(e.x + shakeX, e.y, e.z + shakeZ);
        e.model.root.rotation.y = e.yaw;
        const targetRivalRollZ = rivalPoseMode === 'run' ? -(e.turnBank ?? 0) * 0.18 : 0;
        e.model.root.rotation.z = THREE.MathUtils.lerp(
          e.model.root.rotation.z,
          targetRivalRollZ,
          1 - Math.exp(-16 * dt),
        );

        if (e.hitAnatomy && e.hitAnatomy.timer > 0) {
          e.hitAnatomy.timer = Math.max(0, e.hitAnatomy.timer - dt);
        }
        const atkProgress = rs.activeSpec
          ? Math.min(1, rs.attackTimer / Math.max(0.01, rs.activeSpec.duration))
          : 0;
        const dashProgress =
          rs.dashTimer > 0 ? 1 - rs.dashTimer / Math.max(0.01, rs.dashDuration) : 0;
        const weaveProgress =
          rs.weaveTimer > 0 ? 1 - rs.weaveTimer / Math.max(0.01, rs.weaveDuration) : 0;
        const subProgress =
          rivalPoseMode === 'guard_break'
            ? 1 - Math.min(1, rs.guardBrokenTimer / GUARD_BREAK_STUN_SEC)
            : rivalPoseMode === 'parry'
              ? 1 - rs.parryFlashTimer / 0.28
              : rivalPoseMode === 'hit'
                ? e.hitAnatomy && e.hitAnatomy.timer > 0
                  ? 1 - e.hitAnatomy.timer / Math.max(0.01, e.hitAnatomy.duration)
                  : 1 - Math.min(1, rs.hitReactionTimer / 0.24)
                : 0;

        const rFwdX = Math.sin(e.yaw);
        const rFwdZ = Math.cos(e.yaw);
        const rRightX = Math.cos(e.yaw);
        const rRightZ = -Math.sin(e.yaw);
        const rMoveLocalX = THREE.MathUtils.clamp((e.vx * rRightX + e.vz * rRightZ) / 9.2, -1.2, 1.2);
        const rMoveLocalZ = THREE.MathUtils.clamp((e.vx * rFwdX + e.vz * rFwdZ) / 9.2, -1.2, 1.2);
        const pRelX = this.px - e.x;
        const pRelZ = this.pz - e.z;
        const pRelY = (this.py + 1.32) - (e.y + 1.32);
        const pRelH = Math.hypot(pRelX, pRelZ);
        const rTargetYaw = pRelH > 0.15 ? THREE.MathUtils.clamp(normalizeAngle(Math.atan2(pRelX, pRelZ) - e.yaw), -0.95, 0.95) : 0;
        const rTargetPitch = pRelH > 0.15 ? THREE.MathUtils.clamp(-Math.atan2(pRelY, pRelH), -0.42, 0.42) : 0;

        applyKatanaCombatPose(e.model, {
          mode: rivalPoseMode,
          dt,
          combatStyle: rs.isArmed ? 'weapon' : 'hand_to_hand',
          poseStyle: rs.activeSpec?.poseStyle,
          attackId: rs.activeSpec?.id,
          attackProgress: atkProgress,
          activeStartFrac: rs.activeSpec
            ? rs.activeSpec.activeStart / Math.max(0.01, rs.activeSpec.duration)
            : 0.2,
          activeEndFrac: rs.activeSpec
            ? rs.activeSpec.activeEnd / Math.max(0.01, rs.activeSpec.duration)
            : 0.58,
          subProgress,
          dashProgress,
          moveLocalX: rMoveLocalX,
          moveLocalZ: rMoveLocalZ,
          targetLocalYaw: rTargetYaw,
          targetLocalPitch: rTargetPitch,
          moveSpeedRatio: THREE.MathUtils.clamp(spd / 9.2, 0, 1.35),
          turnTilt: e.turnBank ?? 0,
          guardRecoilRatio: THREE.MathUtils.clamp(
            rs.guardRecoilTimer / GUARD_RECOIL_DURATION_SEC,
            0,
            1,
          ),
          weaveDir: rs.weaveDir,
          weaveProgress,
          verticalVel: e.vy,
          hitReaction:
            rivalPoseMode === 'hit' && e.hitAnatomy
              ? {
                  zone: e.hitAnatomy.zone,
                  sideSign: e.hitAnatomy.sideSign,
                  force: e.hitAnatomy.force,
                  localDirX: e.hitAnatomy.localDirX,
                  localDirZ: e.hitAnatomy.localDirZ,
                  isAirborne: e.y > 0.25,
                  isKo: e.hitAnatomy.isKo,
                  skidSpeed: spd,
                }
              : null,
          time: this.elapsedSec,
        });

        // Update world transforms right after skeletal pose, sample Rival 3D blade slash trail, then evaluate bone-attached hitboxes!
        e.model.root.updateMatrixWorld(true);
        const rivalTrailActive = Boolean(
          rs.isArmed &&
            ((rs.activeSpec &&
              rs.attackTimer >= Math.max(0, rs.activeSpec.activeStart - 0.02) &&
              rs.attackTimer <= Math.min(rs.activeSpec.duration, rs.activeSpec.activeEnd + 0.05)) ||
              (rs.parryFlashTimer > 0 && 1 - rs.parryFlashTimer / 0.28 <= 0.55)),
        );
        if (e.model.katanaHiltMarker && e.model.katanaTipMarker) {
          e.model.katanaHiltMarker.getWorldPosition(this.rivalBladeHiltWorld);
          e.model.katanaTipMarker.getWorldPosition(this.rivalBladeTipWorld);
          this.locomotionFx.sampleBladeTrail(
            'rival',
            this.rivalBladeHiltWorld,
            this.rivalBladeTipWorld,
            rivalTrailActive,
            0xff477e,
            dt,
          );
        }
        this.resolveRivalBoneMeleeHits(e);
      } else {
        if (e.state === 'windup' || e.state === 'attack') {
          playActorAnim(e.model, ['punch', 'running', 'run', 'anim_0'], { timeScale: 1.35, fade: 0.08 });
        } else if (spd > 2.5) {
          playActorAnim(e.model, ['running', 'run', 'walking', 'walk', 'anim_0'], { timeScale: 1.0, fade: 0.12 });
        } else {
          playActorAnim(e.model, ['idle', 'standing', 'anim_0'], { fade: 0.14 });
        }
        e.model.mixer?.update(dt);
        e.model.root.position.set(e.x + shakeX, e.y, e.z + shakeZ);
        e.model.root.rotation.y = e.yaw;
        e.model.root.rotation.x = THREE.MathUtils.lerp(
          e.model.root.rotation.x,
          e.state === 'windup' ? -0.18 : e.state === 'attack' ? 0.14 : 0,
          1 - Math.exp(-12 * dt),
        );
        if (e.hitAnatomy && e.hitAnatomy.timer > 0) {
          e.hitAnatomy.timer = Math.max(0, e.hitAnatomy.timer - dt);
          const enemyProfile = computeHitReactionAnatomy({
            zone: e.hitAnatomy.zone,
            sideSign: e.hitAnatomy.sideSign,
            impactForce: e.hitAnatomy.force,
            progress: 1 - e.hitAnatomy.timer / Math.max(0.01, e.hitAnatomy.duration),
            localDirX: e.hitAnatomy.localDirX,
            localDirZ: e.hitAnatomy.localDirZ,
            isAirborne: e.y > 0.25,
            isKo: e.hitAnatomy.isKo,
            skidSpeed: spd,
          });
          applyAdditiveEnemyHitAnatomy(e.model, enemyProfile);
        } else {
          applyAdditiveEnemyHitAnatomy(e.model, null);
        }
      }

      setActorHitFlash(e.model, e.hitFlash);
      e.shadow.position.set(e.x, 0.015, e.z);
    }
  }

  /**
   * Real-time 1v1 Combat Gods Martial Rival controller:
   * Uses the exact same 6-hit martial combo chain, multi-hit flurries, mid-combo dash-cancels,
   * tight 0.18s parries + Tiger Counter Palm, directional knockback, and arena wall-bounces as the player!
   */
  private updateMartialRival(
    e: EnemyEntity,
    dt: number,
    dx: number,
    dz: number,
    dist: number,
    dirX: number,
    dirZ: number,
    toPlayerYaw: number,
  ): void {
    const rs = e.rivalState;
    if (!rs) return;

    if (rs.parryCooldown > 0) rs.parryCooldown = Math.max(0, rs.parryCooldown - dt);
    if (rs.parryFlashTimer > 0) rs.parryFlashTimer = Math.max(0, rs.parryFlashTimer - dt);
    if (rs.counterWindow > 0) rs.counterWindow = Math.max(0, rs.counterWindow - dt);
    if (rs.dashCooldown > 0) rs.dashCooldown = Math.max(0, rs.dashCooldown - dt);
    if (rs.hitReactionTimer > 0) {
      rs.hitReactionTimer = Math.max(0, rs.hitReactionTimer - dt);
      if (rs.hitReactionTimer === 0) {
        rs.consecutiveHitsTaken = 0;
      }
    }
    if (rs.decisionCooldown > 0) rs.decisionCooldown = Math.max(0, rs.decisionCooldown - dt);
    if (rs.guardRecoilTimer > 0) rs.guardRecoilTimer = Math.max(0, rs.guardRecoilTimer - dt);
    if (rs.weaveCooldown > 0) rs.weaveCooldown = Math.max(0, rs.weaveCooldown - dt);
    if (rs.specialCooldown > 0) rs.specialCooldown = Math.max(0, rs.specialCooldown - dt);
    if (rs.comboBreakerCooldown > 0) {
      rs.comboBreakerCooldown = Math.max(0, rs.comboBreakerCooldown - dt);
    }
    if (!rs.isArmed) {
      rs.disarmElapsedSec += dt;
      this.tryRivalPickupDroppedWeapon(e);
    } else {
      rs.disarmElapsedSec = 0;
    }

    const isGod = this.aiDifficulty === 'combat_god';

    // Active focus Combat Meter regeneration so Rival relentlessly threatens real-time specials
    const meterRegen = isGod
      ? e.phase >= 2
        ? 22.0
        : 14.5
      : e.phase >= 2
        ? 11.0
        : 7.5;
    rs.energy = Math.min(MAX_ENERGY, rs.energy + meterRegen * dt);

    if (rs.guardBrokenTimer > 0) {
      rs.guardBrokenTimer = Math.max(0, rs.guardBrokenTimer - dt);
      if (rs.guardBrokenTimer === 0) {
        rs.guardMeter = rs.maxGuardMeter * (isGod ? 0.88 : 0.75);
      }
    } else if (rs.guardTimer <= 0) {
      if (rs.guardRegenDelay > 0) {
        rs.guardRegenDelay = Math.max(0, rs.guardRegenDelay - dt);
      } else if (rs.guardMeter < rs.maxGuardMeter) {
        rs.guardMeter = Math.min(rs.maxGuardMeter, rs.guardMeter + (isGod ? 54 : 32) * dt);
      }
    }

    // If stunned by a Player Perfect Parry, Guard-Break, or Wall-Bounce, wait out stun cleanly
    if (e.state === 'stunned') {
      e.stateTimer -= dt;
      rs.activeSpec = null;
      rs.guardTimer = 0;
      rs.dashTimer = 0;
      rs.weaveTimer = 0;
      rs.dashFollowupQueued = false;
      e.telegraphFlash = null;
      e.telegraphLabel = null;
      e.vx *= Math.exp(-6.5 * dt);
      e.vz *= Math.exp(-6.5 * dt);
      if (e.stateTimer <= 0) {
        e.state = 'approach';
        rs.consecutiveHitsTaken = 0;
        rs.decisionCooldown = isGod ? 0.04 : 0.14;
      }
      return;
    }

    // Active Martial Guard (first 0.18s = tight Perfect Parry window!)
    if (rs.guardTimer > 0) {
      rs.guardTimer = Math.max(0, rs.guardTimer - dt);
      rs.guardElapsed += dt;
      e.yaw = toPlayerYaw;
      e.vx *= Math.exp(-8.5 * dt);
      e.vz *= Math.exp(-8.5 * dt);
      e.telegraphFlash = null;
      e.telegraphLabel = 'MARTIAL GUARD';
      return;
    }

    // Snappy Rival Micro-Weave slip (stays inside strike pocket, eyes locked on player!)
    if (rs.weaveTimer > 0) {
      rs.weaveTimer = Math.max(0, rs.weaveTimer - dt);
      const wp = 1 - rs.weaveTimer / Math.max(0.01, rs.weaveDuration);
      const slipArc = Math.sin(wp * Math.PI);
      const sideX = -dirZ * rs.weaveDir;
      const sideZ = dirX * rs.weaveDir;
      e.yaw = toPlayerYaw;
      const slipSpd = isGod ? 11.2 : 9.4;
      e.vx = sideX * slipSpd * slipArc;
      e.vz = sideZ * slipSpd * slipArc;
      e.telegraphFlash = null;
      e.telegraphLabel = null;
      return;
    }

    // Snappy Dash / Dash-Cancel burst (zero dead frames!)
    if (rs.dashTimer > 0) {
      rs.dashTimer = Math.max(0, rs.dashTimer - dt);
      e.yaw = toPlayerYaw;
      const dashSpd = isGod ? 27.5 : 23.5;
      e.vx = rs.dashDirX * dashSpd;
      e.vz = rs.dashDirZ * dashSpd;
      e.telegraphFlash = null;
      if (rs.dashTimer === 0) {
        e.vx *= 0.35;
        e.vz *= 0.35;
      }
      return;
    }

    const playerRecoveryVulnerable = Boolean(
      (this.comboState.activeAttack &&
        this.comboState.attackTimer > this.comboState.activeAttack.activeEnd) ||
        this.zanshinTimer > 0.04 ||
        this.comboState.cooldownTimer > 0.04,
    );

    const startRivalAttack = (decision: ReturnType<typeof decideRivalCombatAction>): void => {
      if (!decision.spec) return;
      if (
        decision.action === 'special_flurry' ||
        decision.action === 'special_shockwave' ||
        decision.action === 'special_dash_through'
      ) {
        rs.energy = Math.max(0, rs.energy - SPECIAL_METER_COST);
        rs.specialCooldown = isGod ? (e.phase >= 2 ? 0.85 : 1.35) : e.phase >= 2 ? 1.9 : 2.9;
        rs.specialUsedCount += 1;
      }
      rs.activeSpec = decision.spec;
      rs.attackTimer = 0;
      rs.flurryHitsDone = 0;
      rs.hasHitCurrentBeat = false;
      rs.counterWindow = 0;
      rs.dashFollowupQueued = false;
      rs.consecutiveHitsTaken = 0;
      rs.comboStep = decision.nextComboStep ?? 0;
      e.rivalWhooshBeatsFired = 0;
      e.prevLimbEnds?.clear();
      e.yaw = toPlayerYaw;
      e.state = 'attack';
      this.telemetry.rivalAttacks += 1;

      const isRivalHeavyOrSpecial = Boolean(
        decision.spec.wallSend ||
          (decision.spec.launchUp ?? 0) > 0 ||
          (decision.spec.multiHits ?? 1) >= 4 ||
          decision.action === 'heavy_roundhouse' ||
          decision.action === 'dash_strike' ||
          decision.action === 'launcher_uppercut' ||
          decision.action === 'ground_slam' ||
          decision.action === 'special_flurry' ||
          decision.action === 'special_shockwave' ||
          decision.action === 'special_dash_through',
      );
      if (isRivalHeavyOrSpecial || decision.spec.id === 'combo_1') {
        const tele = computeAttackTelegraphProfile({
          archetype: 'martial_rival',
          isHeavyOrSpecial: isRivalHeavyOrSpecial,
        });
        this.locomotionFx.emitTelegraphCue(e.x, e.y + 1.32, e.z, tele.kind, {
          glintScale: tele.glintScale,
          ringRadius: tele.ringRadius,
          life: tele.windupSec,
        });
        if (tele.playAudioCue) {
          gameAudio.playTelegraph();
        }
      }

      if (decision.action === 'launcher_uppercut' && !this.grounded) {
        e.vy = Math.max(e.vy, 8.2);
      } else if (decision.action === 'ground_slam') {
        e.vy = -19.5;
      } else if (decision.action === 'special_shockwave') {
        this.locomotionFx.emitShockwaveBlast(e.x, e.y, e.z, 4.3, 'ki_shockwave');
        if (decision.wasComboBreaker && dist <= 4.6) {
          this.pvx = dirX * 11.5;
          this.pvz = dirZ * 11.5;
          this.playerKnockbackTimer = Math.max(this.playerKnockbackTimer, 0.24);
          this.comboState.activeAttack = null;
          this.comboState.attackTimer = 0;
          this.showAnnouncement('RIVAL COMBO BREAKER!', 0.95);
        }
        gameAudio.playOverdrive();
      } else if (decision.action === 'special_dash_through') {
        const traj = computeDashThroughTrajectory(
          { x: e.x, z: e.z },
          toPlayerYaw,
          { x: this.px, z: this.pz },
          SECTORS[this.sectorId].arenaRadius,
        );
        rs.dashDirX = (traj.endX - e.x) / Math.max(0.01, Math.hypot(traj.endX - e.x, traj.endZ - e.z));
        rs.dashDirZ = (traj.endZ - e.z) / Math.max(0.01, Math.hypot(traj.endX - e.x, traj.endZ - e.z));
        gameAudio.playDashCancel();
      }
    };

    // Active Combat Gods martial-arts strike execution & multi-hit beat resolution
    if (rs.activeSpec) {
      const spec = rs.activeSpec;
      rs.attackTimer += dt;
      const diffYaw = normalizeAngle(toPlayerYaw - e.yaw);
      e.yaw += diffYaw * (1 - Math.exp(-(isGod ? 16 : 12) * dt));

      if (spec.isDashThrough && rs.attackTimer >= 0.04 && rs.attackTimer <= spec.activeEnd) {
        const sliceSpeed = isGod ? 22.0 : 19.0;
        e.vx = rs.dashDirX * sliceSpeed;
        e.vz = rs.dashDirZ * sliceSpeed;
      } else {
        const warp = computeHandToHandMotionWarp(
          { x: e.x, z: e.z },
          e.yaw,
          { x: this.px, z: this.pz, bodyRadius: 0.42 },
          spec,
          rs.attackTimer,
        );
        if (warp.warping) {
          e.vx = warp.vx;
          e.vz = warp.vz;
        } else if (warp.inContactRange) {
          e.vx = 0;
          e.vz = 0;
        } else {
          e.vx *= Math.exp(-11.5 * dt);
          e.vz *= Math.exp(-11.5 * dt);
        }
      }

      e.telegraphFlash = rs.attackTimer <= spec.activeEnd ? 'gold' : null;
      e.telegraphLabel = `${spec.name} [L PARRY]`;

      const cancelDecision = decideRivalCombatAction(rs, {
        dist,
        playerAttacking: Boolean(this.comboState.activeAttack),
        playerRecoveryVulnerable,
        playerGuarding: this.isGuarding,
        playerGuardHoldSec: this.playerGuardHoldTimer,
        playerStunned: this.hitReactionTimer > 0 || this.guardDefense.guardBrokenTimer > 0,
        playerAirborne: !this.grounded,
        rivalAirborne: e.y > 0.35,
        phase: e.phase,
        difficulty: this.aiDifficulty,
      });
      if (cancelDecision.action === 'parry_guard') {
        rs.activeSpec = null;
        rs.attackTimer = 0;
        e.prevLimbEnds?.clear();
        rs.guardTimer = isGod ? 0.22 : 0.25;
        rs.guardElapsed = 0;
        rs.parryCooldown = isGod ? (e.phase >= 2 ? 0.22 : 0.3) : e.phase >= 2 ? 0.48 : 0.72;
        e.yaw = toPlayerYaw;
        return;
      }
      if (cancelDecision.action === 'micro_weave') {
        rs.activeSpec = null;
        rs.attackTimer = 0;
        e.prevLimbEnds?.clear();
        rs.weaveTimer = MICRO_WEAVE_DURATION;
        rs.weaveDuration = MICRO_WEAVE_DURATION;
        rs.weaveDir = rs.strafeSign >= 0 ? 1 : -1;
        rs.weaveCooldown = isGod ? (e.phase >= 2 ? 0.26 : 0.34) : e.phase >= 2 ? 0.56 : 0.82;
        rs.strafeSign *= -1;
        e.yaw = toPlayerYaw;
        gameAudio.playDash();
        return;
      }
      if (cancelDecision.action === 'dash_cancel') {
        rs.activeSpec = null;
        rs.attackTimer = 0;
        e.prevLimbEnds?.clear();
        rs.dashTimer = 0.15;
        rs.dashDuration = 0.15;
        rs.dashCooldown = isGod ? (e.phase >= 2 ? 0.2 : 0.28) : e.phase >= 2 ? 0.45 : 0.68;
        rs.dashCancelCount += 1;
        rs.dashFollowupQueued = isGod;
        const sideX = -dirZ * rs.strafeSign;
        const sideZ = dirX * rs.strafeSign;
        const rawDx = dirX * 0.62 + sideX * 0.78;
        const rawDz = dirZ * 0.62 + sideZ * 0.78;
        const dLen = Math.max(0.01, Math.hypot(rawDx, rawDz));
        rs.dashDirX = rawDx / dLen;
        rs.dashDirZ = rawDz / dLen;
        rs.strafeSign *= -1;
        rs.decisionCooldown = 0;
        e.telegraphFlash = null;
        e.telegraphLabel = 'DASH CANCEL!';
        gameAudio.playDashCancel();
        return;
      }

      if (rs.attackTimer >= spec.duration) {
        rs.activeSpec = null;
        rs.attackTimer = 0;
        e.state = 'approach';
        e.prevLimbEnds?.clear();
        e.telegraphFlash = null;
        e.telegraphLabel = null;
        const diffProfile = AI_DIFFICULTY_PROFILES[this.aiDifficulty];
        rs.decisionCooldown =
          rs.comboStep === 0
            ? (isGod ? 0.12 : 0.34 * diffProfile.decisionCooldownScale)
            : (isGod ? 0.02 : 0.09 * diffProfile.decisionCooldownScale);
      }
      return;
    }

    // Neutral decision, Combo-Breaker Check & aggressive martial-arts footwork
    e.telegraphFlash = null;
    e.telegraphLabel = null;
    const diffYaw = normalizeAngle(toPlayerYaw - e.yaw);
    e.yaw += diffYaw * (1 - Math.exp(-(isGod ? 16 : 13) * dt));

    const decision = decideRivalCombatAction(rs, {
      dist,
      playerAttacking: Boolean(this.comboState.activeAttack),
      playerRecoveryVulnerable,
      playerGuarding: this.isGuarding,
      playerGuardHoldSec: this.playerGuardHoldTimer,
      playerStunned: this.hitReactionTimer > 0 || this.guardDefense.guardBrokenTimer > 0,
      playerAirborne: !this.grounded,
      rivalAirborne: e.y > 0.35,
      phase: e.phase,
      difficulty: this.aiDifficulty,
    });

    if (decision.wasComboBreaker) {
      rs.hitReactionTimer = 0;
      rs.consecutiveHitsTaken = 0;
      rs.comboBreakerCooldown = isGod ? (e.phase >= 2 ? 0.95 : 1.4) : e.phase >= 2 ? 2.1 : 3.0;
      rs.comboBreakerCount += 1;
      rs.decisionCooldown = 0;
      this.locomotionFx.emitDustPuffs(e.x, e.y, e.z, -dirX, -dirZ, 5, {
        spread: 0.3,
        speed: 3.4,
        lift: 0.9,
        scale: 0.9,
        life: 0.25,
      });
    }

    if (decision.action === 'parry_guard') {
      rs.guardTimer = isGod ? 0.22 : 0.25;
      rs.guardElapsed = 0;
      rs.parryCooldown = isGod ? (e.phase >= 2 ? 0.22 : 0.3) : e.phase >= 2 ? 0.48 : 0.72;
      rs.consecutiveHitsTaken = 0;
      e.yaw = toPlayerYaw;
      return;
    }

    if (decision.action === 'micro_weave') {
      rs.weaveTimer = MICRO_WEAVE_DURATION;
      rs.weaveDuration = MICRO_WEAVE_DURATION;
      rs.weaveDir = rs.strafeSign >= 0 ? 1 : -1;
      rs.weaveCooldown = isGod ? (e.phase >= 2 ? 0.26 : 0.34) : e.phase >= 2 ? 0.56 : 0.82;
      rs.consecutiveHitsTaken = 0;
      rs.strafeSign *= -1;
      e.yaw = toPlayerYaw;
      this.locomotionFx.emitDustPuffs(e.x, e.y, e.z, -dirX, -dirZ, 3, {
        spread: 0.2,
        speed: 2.6,
        lift: 0.75,
        scale: 0.75,
        life: 0.22,
      });
      gameAudio.playDash();
      return;
    }

    if (decision.action === 'dash_cancel') {
      rs.dashTimer = 0.15;
      rs.dashDuration = 0.15;
      rs.dashCooldown = isGod ? (e.phase >= 2 ? 0.2 : 0.28) : e.phase >= 2 ? 0.45 : 0.68;
      rs.dashCancelCount += 1;
      rs.dashFollowupQueued = true;
      const sideX = -dirZ * rs.strafeSign;
      const sideZ = dirX * rs.strafeSign;
      const rawDx = dirX * 0.52 + sideX * 0.86;
      const rawDz = dirZ * 0.52 + sideZ * 0.86;
      const dLen = Math.max(0.01, Math.hypot(rawDx, rawDz));
      rs.dashDirX = rawDx / dLen;
      rs.dashDirZ = rawDz / dLen;
      rs.strafeSign *= -1;
      gameAudio.playDashCancel();
      return;
    }

    if (decision.action === 'dash_close') {
      rs.dashTimer = 0.15;
      rs.dashDuration = 0.15;
      rs.dashCooldown = isGod ? (e.phase >= 2 ? 0.2 : 0.28) : e.phase >= 2 ? 0.44 : 0.66;
      rs.dashDirX = dirX;
      rs.dashDirZ = dirZ;
      rs.dashFollowupQueued = true;
      gameAudio.playDashCancel();
      return;
    }

    if (
      decision.spec &&
      (decision.action === 'combo_hit' ||
        decision.action === 'heavy_roundhouse' ||
        decision.action === 'counter_palm' ||
        decision.action === 'dash_strike' ||
        decision.action === 'launcher_uppercut' ||
        decision.action === 'air_juggle_hit' ||
        decision.action === 'ground_slam' ||
        decision.action === 'special_flurry' ||
        decision.action === 'special_shockwave' ||
        decision.action === 'special_dash_through')
    ) {
      startRivalAttack(decision);
      return;
    }

    // If disarmed and a dropped blade lies nearby, aggressively angle footwork toward reclaiming it
    let targetDirX = dirX;
    let targetDirZ = dirZ;
    if (!rs.isArmed && rs.disarmElapsedSec >= (isGod ? 0.65 : 1.6) && this.droppedWeapons.length > 0) {
      const drop = this.droppedWeapons.find((w) => w.body.grounded);
      if (drop) {
        const wx = drop.body.x - e.x;
        const wz = drop.body.z - e.z;
        const wd = Math.hypot(wx, wz);
        if (wd > 0.25 && wd < 9.5) {
          targetDirX = wx / wd;
          targetDirZ = wz / wd;
        }
      }
    }

    // Smooth martial-arts footwork circling into crisp close-quarters striking distance (~1.55m)
    const radial = dist > 1.85 ? 1.0 : dist < 1.15 ? -0.35 : 0.24;
    const strafe = dist < 4.5 ? 0.58 * rs.strafeSign : 0.2 * rs.strafeSign;
    const mx = targetDirX * radial - targetDirZ * strafe;
    const mz = targetDirZ * radial + targetDirX * strafe;
    const mLen = Math.max(0.01, Math.hypot(mx, mz));
    const moveSpd = e.speed * (e.phase >= 2 ? (isGod ? 1.18 : 1.12) : isGod ? 1.08 : 1.02);
    if (rs.hitReactionTimer <= 0) {
      e.vx = THREE.MathUtils.lerp(e.vx, (mx / mLen) * moveSpd, 1 - Math.exp(-12.5 * dt));
      e.vz = THREE.MathUtils.lerp(e.vz, (mz / mLen) * moveSpd, 1 - Math.exp(-12.5 * dt));
    } else {
      e.vx *= Math.exp(-7 * dt);
      e.vz *= Math.exp(-7 * dt);
    }
  }

  /**
   * Evaluates tight, bone-accurate hand/foot/knee/blade hitboxes for the 1v1 Martial Rival
   * strictly AFTER `applyKatanaCombatPose` and ONLY during active strike frames.
   */
  private resolveRivalBoneMeleeHits(e: EnemyEntity): void {
    const rs = e.rivalState;
    if (!rs || !rs.activeSpec || e.state === 'ko' || e.state === 'stunned') {
      e.prevLimbEnds?.clear();
      return;
    }

    // Check for real-time Sparking Blade Clash or Wuthering Waves Counter-Parry when strikes intercept!
    if (this.tryResolveActiveBladeClash(e) || this.tryResolveActiveCounterParry(e)) {
      return;
    }

    const spec = rs.activeSpec;
    const activeLimbs = getActiveStrikeLimbs(spec, rs.attackTimer);
    if (activeLimbs.length === 0) {
      e.prevLimbEnds?.clear();
      return;
    }

    if (!e.prevLimbEnds) {
      e.prevLimbEnds = new Map<StrikeLimb, Vec3>();
    }

    const totalBeats = Math.max(1, spec.multiHits ?? 1);
    const windowSpan = Math.max(0.02, spec.activeEnd - spec.activeStart);
    const beatIndex = Math.min(
      totalBeats,
      Math.floor(((rs.attackTimer - spec.activeStart) / windowSpan) * totalBeats) + 1,
    );

    // Sync Rival air-whoosh / sword-slash SFX to the exact active strike frame for every beat
    if (beatIndex > (e.rivalWhooshBeatsFired ?? 0)) {
      e.rivalWhooshBeatsFired = beatIndex;
      const stepNum = Math.max(1, rs.comboStep === 0 ? 6 : rs.comboStep);
      const isHeavyBeat =
        beatIndex === totalBeats &&
        Boolean(
          spec.wallSend ||
            (spec.launchUp ?? 0) > 0 ||
            spec.id === 'combo_4' ||
            spec.id === 'combo_5' ||
            spec.id === 'combo_6' ||
            spec.id === 'counter_strike' ||
            spec.id === 'dash_strike' ||
            spec.id === 'spin_slash',
        );
      if (rs.isArmed) {
        gameAudio.playSlash(Math.min(6, stepNum));
      } else {
        gameAudio.playMartialStrike(
          Math.min(6, stepNum + beatIndex - 1),
          isHeavyBeat,
          this.getMartialLimbSound(spec.poseStyle),
        );
      }
      this.telemetry.rivalWhooshes += 1;
    }

    const capsules: Array<{ capsule: LimbHitboxCapsule; prevEnd: Vec3 | null }> = activeLimbs.map(
      (limbSpec) => {
        const capsule = this.extractBoneLimbCapsule(
          e.model,
          limbSpec.limb,
          limbSpec.radius,
          e.x,
          e.y,
          e.z,
          e.yaw,
        );
        const prevEnd = e.prevLimbEnds?.get(limbSpec.limb) ?? null;
        return { capsule, prevEnd };
      },
    );

    if (rs.isArmed) {
      const bladeCapsule = this.extractBladeCapsule(e.model, e.x, e.y, e.z, e.yaw, 0.17);
      capsules.unshift({
        capsule: bladeCapsule,
        prevEnd: e.prevLimbEnds?.get('rightHand') ?? null,
      });
    }

    if (beatIndex > rs.flurryHitsDone) {
      const playerBody = this.getTargetBodyCapsule(this.px, this.py, this.pz, 0.42, 1.9);
      let hitLimb: StrikeLimb | null = null;
      let hitContact: Vec3 | undefined;
      const radialDist = Math.hypot(this.px - e.x, this.pz - e.z);
      if (spec.isRadial && radialDist <= spec.reach + 0.5 && Math.abs(this.py - e.y) <= 2.4) {
        hitLimb = 'rightFoot';
        hitContact = {
          x: (this.px + e.x) * 0.5,
          y: this.py + 1.15,
          z: (this.pz + e.z) * 0.5,
        };
      } else {
        for (const item of capsules) {
          const res = testLimbCapsuleHit(item.capsule, playerBody, item.prevEnd);
          if (res.hit) {
            hitLimb = item.capsule.limb;
            hitContact = res.contactPoint;
            break;
          }
        }
      }

      if (hitLimb) {
        rs.flurryHitsDone = beatIndex;
        const isFinalBeat = beatIndex === totalBeats;
        const dist = Math.hypot(this.px - e.x, this.pz - e.z);
        this.telemetry.rivalHits += 1;
        this.telemetry.lastRivalHitDist = Number(dist.toFixed(3));
        this.telemetry.lastRivalHitLimb = hitLimb;

        const isGod = this.aiDifficulty === 'combat_god';
        const diffProfile = AI_DIFFICULTY_PROFILES[this.aiDifficulty];
        const baseScale = isGod
          ? e.phase >= 2
            ? 0.78
            : 0.62
          : e.phase >= 2
            ? 0.56
            : 0.45;
        const scaledDmg = Math.max(
          isGod ? 9 : 7,
          Math.round(
            (spec.damage * baseScale * diffProfile.aggressionScale) /
              Math.max(1, totalBeats * 0.72),
          ),
        );
        const avoided = this.damagePlayer(
          scaledDmg,
          e,
          undefined,
          isFinalBeat ? spec : { ...spec, wallSend: false, launchUp: 0 },
          hitContact,
        );
        if (!avoided) {
          rs.energy = Math.min(MAX_ENERGY, rs.energy + (isGod ? 16 : 11));
        }
      }
    }

    for (const item of capsules) {
      e.prevLimbEnds.set(item.capsule.limb, { ...item.capsule.end });
    }
  }

  private executeEnemyAttack(e: EnemyEntity, dirX: number, dirZ: number, dist: number): void {
    e.telegraphRing.visible = false;
    if (e.laserLine) e.laserLine.visible = false;
    e.state = 'attack';
    e.bossPatternIdx += 1;

    if (e.archetype === 'trooper') {
      e.stateTimer = 0.25;
      this.spawnProjectile(e.x, 1.35, e.z, dirX * 17, 0, dirZ * 17, e.damage, 0xff3fb4);
      gameAudio.playSlash(2);
    } else if (e.archetype === 'drone') {
      e.stateTimer = 0.25;
      for (const offset of [-0.14, 0.14]) {
        const ang = Math.atan2(dirX, dirZ) + offset;
        this.spawnProjectile(
          e.x,
          e.y + 0.5,
          e.z,
          Math.sin(ang) * 14.5,
          -1.4,
          Math.cos(ang) * 14.5,
          e.damage,
          0x22e5ff,
        );
      }
      gameAudio.playSlash(3);
    } else if (e.archetype === 'stalker') {
      e.stateTimer = 0.26;
      e.vx = dirX * 14;
      e.vz = dirZ * 14;
      if (dist < 4.5) {
        this.damagePlayer(e.damage, e);
      }
      this.vfx.spawnSlashArc(e.x, 1.1, e.z, e.yaw, 0xc95cff, { scale: 1.5 });
      gameAudio.playSlash(4);
    } else if (e.archetype === 'boss_sentinel') {
      if (e.bossPatternIdx % 2 === 1) {
        // Dive Sweep
        e.stateTimer = 0.45;
        e.vx = dirX * 22;
        e.vz = dirZ * 22;
        this.vfx.spawnShockwave(e.x, 0.1, e.z, 0.8, 5.2, 0x22e5ff, 0.4);
      } else {
        // Multi-angle Missile Volley
        e.stateTimer = 0.32;
        const count = e.phase === 2 ? 7 : 5;
        const baseAng = Math.atan2(dirX, dirZ);
        for (let k = 0; k < count; k++) {
          const spread = (k - (count - 1) / 2) * 0.22;
          const a = baseAng + spread;
          this.spawnProjectile(
            e.x,
            e.y + 0.4,
            e.z,
            Math.sin(a) * 15,
            -0.9,
            Math.cos(a) * 15,
            e.damage * 0.75,
            0xff3fb4,
          );
        }
      }
      gameAudio.playOverdrive();
    } else if (e.archetype === 'boss_titan') {
      if (e.bossPatternIdx % 2 === 1) {
        // Seismic Stomp radial shockwave
        e.stateTimer = 0.35;
        this.vfx.spawnShockwave(e.x, 0.1, e.z, 1.0, 9.2, 0xff7b29, 0.48);
        this.trauma = Math.min(1, this.trauma + 0.45);
        gameAudio.playExplosion();
        if (dist < 8.5 && this.py < 1.2) {
          this.damagePlayer(e.damage, e);
        }
      } else {
        // Molten Core Barrage
        e.stateTimer = 0.35;
        const count = e.phase === 2 ? 6 : 4;
        const baseAng = Math.atan2(dirX, dirZ);
        for (let k = 0; k < count; k++) {
          const a = baseAng + (k - (count - 1) / 2) * 0.24;
          this.spawnProjectile(
            e.x,
            1.6,
            e.z,
            Math.sin(a) * 15.5,
            0,
            Math.cos(a) * 15.5,
            e.damage * 0.8,
            0xff7b29,
          );
        }
        gameAudio.playHit(true);
      }
    } else if (e.archetype === 'boss_overlord') {
      if (e.bossPatternIdx % 2 === 1) {
        // Dimensional Blink Cleave
        e.stateTimer = 0.35;
        this.vfx.spawnSlashArc(e.x, 1.4, e.z, e.yaw, 0xc95cff, { scale: 2.6, spinSpeed: 14 });
        if (dist < 6.4) {
          this.damagePlayer(e.damage, e);
        }
        gameAudio.playOverdrive();
      } else {
        // Spiral Bullet Hell
        e.stateTimer = 0.35;
        const arms = e.phase === 2 ? 10 : 8;
        const rot = this.elapsedSec * 2;
        for (let k = 0; k < arms; k++) {
          const a = rot + (k / arms) * Math.PI * 2;
          this.spawnProjectile(
            e.x,
            1.5,
            e.z,
            Math.sin(a) * 12.5,
            0,
            Math.cos(a) * 12.5,
            e.damage * 0.72,
            0xc95cff,
          );
        }
        gameAudio.playSlash(5);
      }
    } else {
      // Enforcer heavy punch lunge
      e.stateTimer = 0.36;
      e.vx = dirX * 17.5;
      e.vz = dirZ * 17.5;
      gameAudio.playSlash(2);
    }
  }

  private updateProjectiles(dt: number): void {
    const maxR = SECTORS[this.sectorId].arenaRadius + 6;
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.75) {
        p.y = 0.75;
        p.vy = 0;
      }
      p.mesh.position.set(p.x, p.y, p.z);

      if (p.life <= 0 || Math.hypot(p.x, p.z) > maxR) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      if (p.fromPlayer) {
        // Reflected projectile hits enemies or barrels!
        for (const e of this.enemies) {
          if (e.state === 'ko') continue;
          if (Math.hypot(e.x - p.x, e.z - p.z) < e.radius + p.radius) {
            this.damageEnemy(e, p.damage, p.vx * 0.35, p.vz * 0.35);
            p.active = false;
            p.mesh.visible = false;
            break;
          }
        }
        if (p.active && this.arena) {
          for (const b of this.arena.barrels) {
            if (b.alive && Math.hypot(b.x - p.x, b.z - p.z) < 1.1) {
              this.detonateBarrel(b);
              p.active = false;
              p.mesh.visible = false;
              break;
            }
          }
        }
      } else {
        // Enemy projectile vs player
        if (
          Math.hypot(this.px - p.x, this.pz - p.z) < 0.9 + p.radius &&
          Math.abs(this.py + 1.0 - p.y) < 1.45
        ) {
          const reflected = this.damagePlayer(p.damage, null, p);
          if (!reflected) {
            p.active = false;
            p.mesh.visible = false;
          }
        }
      }
    }
  }

  private damagePlayer(
    rawDamage: number,
    attacker: EnemyEntity | null,
    projectile?: Projectile,
    attackerSpec?: AttackSpec,
    contactPoint?: Vec3,
  ): boolean {
    if (this.invulnTimer > 0 || this.pendingDefeat) return false;

    // 1. COMBAT GODS MICRO-WEAVE / PERFECT SLIP: seamlessly evade the strike inside pocket range
    // and open the instant 3-hit Counter-Attack Chain!
    if (isMicroWeaveInvulnerable(this.microWeave)) {
      if (tryResolvePerfectSlip(this.microWeave)) {
        openCounterChainWindow(this.counterChain, 'slip');
        this.counterWindow = this.counterChain.windowTimer;
        this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + 14);
        this.guardDefense.guardMeter = Math.min(
          this.guardDefense.maxGuardMeter,
          this.guardDefense.guardMeter + 22,
        );
        this.applyWeightyHitstop('light');
        this.fovPunch = -2.2;
        this.score += 180;
        this.lastMoveName = 'PERFECT SLIP · COUNTER OPEN';
        this.lastMoveJp = '見切り回避 · Pocket Slip';
        this.locomotionFx.emitDustPuffs(
          this.px,
          this.py,
          this.pz,
          -this.weaveDirX,
          -this.weaveDirZ,
          5,
          { spread: 0.28, speed: 3.6, lift: 0.95, scale: 0.9, life: 0.26 },
        );
        if (this.combatStyle === 'hand_to_hand') {
          this.showAnnouncement('PERFECT SLIP! PRESS [J] FOR 3-HIT COUNTER CHAIN!', 1.2);
        }
        gameAudio.playDashCancel();
        this.emitHud();
      }
      return false;
    }

    const isHeavyIncoming = Boolean(
      attackerSpec &&
        (attackerSpec.wallSend ||
          (attackerSpec.launchUp ?? 0) > 0 ||
          attackerSpec.id === 'combo_5' ||
          attackerSpec.id === 'combo_6' ||
          attackerSpec.id === 'counter_strike' ||
          attackerSpec.id === 'spin_slash'),
    );
    const effectiveGuard =
      this.isGuarding &&
      !this.comboState.activeAttack &&
      this.guardDefense.guardBrokenTimer <= 0 &&
      this.playerDaze.staggerTimer <= 0;
    const result = resolveGuardDefenseHit(
      this.guardDefense,
      rawDamage,
      effectiveGuard,
      this.guardElapsed,
      { isHeavy: isHeavyIncoming, guardDamage: attackerSpec?.guardDamage },
    );

    // Compute exact 3D impact clash point & outward normal toward attacker for razor-sharp metallic sparks
    let awayX = -Math.sin(this.pyaw);
    let awayZ = -Math.cos(this.pyaw);
    let sparkX = contactPoint ? contactPoint.x : this.px + Math.sin(this.pyaw) * 0.42;
    let sparkY = contactPoint ? Math.max(0.85, contactPoint.y) : this.py + 1.25;
    let sparkZ = contactPoint ? contactPoint.z : this.pz + Math.cos(this.pyaw) * 0.42;
    if (attacker) {
      const dx = this.px - attacker.x;
      const dz = this.pz - attacker.z;
      const d = Math.max(0.01, Math.hypot(dx, dz));
      awayX = dx / d;
      awayZ = dz / d;
      if (!contactPoint) {
        sparkX = (this.px + attacker.x) * 0.5;
        sparkZ = (this.pz + attacker.z) * 0.5;
      }
    } else if (projectile) {
      const pSpd = Math.max(0.01, Math.hypot(projectile.vx, projectile.vz));
      awayX = projectile.vx / pSpd;
      awayZ = projectile.vz / pSpd;
      sparkX = projectile.x;
      sparkY = projectile.y;
      sparkZ = projectile.z;
    }

    if (result.outcome === 'parry') {
      this.parryCount += 1;
      this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + result.energyGained);
      this.parryFlashTimer = this.parryPoseDuration;
      openCounterChainWindow(this.counterChain, 'parry');
      this.counterWindow = this.counterChain.windowTimer;
      this.zanshinTimer = 0;
      this.runStopTimer = 0;
      this.applyWeightyHitstop('parry', { customFreezeSec: result.hitstopSec });
      this.trauma = Math.min(1, this.trauma + 0.36);
      this.camRoll += (this.parryCount % 2 === 0 ? 1 : -1) * 0.072;
      this.score += 250;
      this.lastMoveName = 'PERFECT PARRY · COUNTER CHAIN OPEN';
      this.lastMoveJp = '見切り · Deflect Counter';
      if (this.combatStyle === 'hand_to_hand') {
        this.showAnnouncement('PERFECT PARRY! PRESS [J] FOR 3-HIT COUNTER CHAIN!', 1.35);
      }

      // Razor-sharp metallic white-gold parry shock-ring, cross-flash & sparks bursting at exact contact point!
      this.locomotionFx.emitCombatImpact(sparkX, sparkY, sparkZ, -awayX, -awayZ, 'parry', 0xfff0a8);
      this.locomotionFx.emitParrySparks(sparkX, sparkY, sparkZ, -awayX, -awayZ, 24, 'parry');

      this.fovPunch = Math.max(this.fovPunch, 4.6);
      gameAudio.playParry();

      if (attacker && !attacker.isDummy) {
        attacker.state = 'stunned';
        attacker.stateTimer = result.stunAttackerSec;
        attacker.hitFlash = 1;
        attacker.vx = -awayX * 5.2;
        attacker.vz = -awayZ * 5.2;
        if (attacker.rivalState) {
          attacker.rivalState.activeSpec = null;
          attacker.rivalState.attackTimer = 0;
          attacker.rivalState.hitReactionTimer = result.stunAttackerSec;
        }
        if (attacker.maxArmor > 0 && attacker.armorBrokenTimer <= 0) {
          attacker.armor = Math.max(0, attacker.armor - 45);
          if (attacker.armor <= 0) {
            attacker.armorBrokenTimer = 4.5;
            attacker.stateTimer = Math.max(attacker.stateTimer, 2.0);
          }
        }
        this.tokenPool.release(attacker.id);
      }

      if (projectile && result.reflectProjectile) {
        projectile.fromPlayer = true;
        projectile.vx = -projectile.vx * 1.6;
        projectile.vz = -projectile.vz * 1.6;
        projectile.damage = Math.round(rawDamage * 2.8);
        projectile.life = 2.5;
        projectile.mat.color.setHex(0xfff066);
        this.emitHud();
        return true;
      }

      this.emitHud();
      return false;
    }

    const dazeDifficultyScale =
      attacker?.archetype === 'martial_rival'
        ? this.aiDifficulty === 'combat_god'
          ? 1.18
          : this.aiDifficulty === 'master'
            ? 1.0
            : 0.78
        : 0.85;
    const rawPlayerDaze = computePlayerIncomingDaze(
      attackerSpec,
      result.outcome === 'block',
      dazeDifficultyScale,
    );
    const playerDazeRes = applyPlayerZzzDazeHit(this.playerDaze, rawPlayerDaze);
    if (playerDazeRes.dazeAdded > 0) {
      this.playerDazeDecayDelay = 2.2;
    }
    const finalDamageTaken = Math.round(result.damageTaken * playerDazeRes.damageMultiplier);

    if (result.outcome === 'guard_break') {
      // GUARD BROKEN! Blow arms open, apply heavy backward pushback + ember-white fracture sparks!
      this.isGuarding = false;
      this.guardElapsed = 0;
      this.comboState.activeAttack = null;
      this.comboState.attackTimer = 0;
      this.pendingFlurryBeats = [];
      this.pHp = Math.max(0, this.pHp - finalDamageTaken);
      this.invulnTimer = this.playerDaze.staggerTimer > 0 ? 0.04 : 0.22;
      this.playerHitFlash = 0.85;
      this.hitReactionTimer = 0.32;
      this.comboCount = 0;
      const pbSpeed = result.pushbackSpeed ?? 12.5;
      this.pvx = awayX * pbSpeed;
      this.pvz = awayZ * pbSpeed;
      this.guardPushbackTimer = 0.34;
      this.applyWeightyHitstop('heavy', { customFreezeSec: result.hitstopSec });
      this.trauma = Math.min(1, this.trauma + 0.56);
      this.camKickX += awayX * 0.34;
      this.camKickZ += awayZ * 0.34;
      this.camRoll += (this.guardDefense.guardBreakCount % 2 === 0 ? 1 : -1) * 0.085;
      this.lastMoveName = 'GUARD BROKEN · STAGGERED';
      this.lastMoveJp = 'ガードブレイク';
      this.showAnnouncement('GUARD BROKEN!', 1.15);
      this.locomotionFx.emitParrySparks(sparkX, sparkY, sparkZ, -awayX, -awayZ, 28, 'guard_break');
      this.locomotionFx.emitDustPuffs(this.px, this.py, this.pz, awayX, awayZ, 7, {
        spread: 0.34,
        speed: 3.6,
        lift: 1.1,
        scale: 1.0,
        life: 0.34,
      });
      gameAudio.playWallBounce();
      if (this.playerArmed && this.combatStyle === 'weapon') {
        this.disarmPlayer(awayX, awayZ, 'guard_break_disarm');
      }
    } else if (result.outcome === 'block') {
      // REACTIVE GUARD ABSORPTION: physical pushback slide + boot skid dust + steel graze sparks!
      this.guardBlockedHits += 1;
      this.pHp = Math.max(0, this.pHp - finalDamageTaken);
      this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + result.energyGained);
      this.invulnTimer = attackerSpec?.isHandToHand ? 0.1 : 0.22;
      const pbSpeed = result.pushbackSpeed ?? 7.2;
      this.pvx = awayX * pbSpeed;
      this.pvz = awayZ * pbSpeed;
      this.guardPushbackTimer = isHeavyIncoming ? 0.26 : 0.2;
      this.applyWeightyHitstop('light', { customFreezeSec: result.hitstopSec });
      this.trauma = Math.min(1, this.trauma + (isHeavyIncoming ? 0.22 : 0.12));
      this.camKickX += awayX * (isHeavyIncoming ? 0.18 : 0.09);
      this.camKickZ += awayZ * (isHeavyIncoming ? 0.18 : 0.09);
      this.locomotionFx.emitParrySparks(sparkX, sparkY, sparkZ, -awayX, -awayZ, 11, 'block');
      this.locomotionFx.emitDustPuffs(this.px, this.py, this.pz, awayX, awayZ, 5, {
        spread: 0.26,
        speed: 2.8,
        lift: 0.85,
        scale: 0.86,
        life: 0.26,
      });
      gameAudio.playBlock();
    } else {
      const playerWasInRecovery = Boolean(
        this.comboState.activeAttack &&
          this.comboState.attackTimer > this.comboState.activeAttack.activeEnd,
      );
      if (this.playerArmed && this.combatStyle === 'weapon') {
        const disarmCheck = checkTimingBasedDisarm({
          defenderArmed: true,
          isParryCounter: attackerSpec?.id === 'counter_strike',
          isGuardBreak: false,
          isBladeClashOverpower: false,
          isRecoveryPunish: playerWasInRecovery,
          isHeavyOrCounterStrike: isHeavyIncoming,
        });
        if (disarmCheck.disarmed && disarmCheck.reason) {
          this.disarmPlayer(awayX, awayZ, disarmCheck.reason);
        }
      }
      this.pHp = Math.max(0, this.pHp - finalDamageTaken);
      this.pEnergy = Math.min(MAX_ENERGY, this.pEnergy + result.energyGained);
      const isRivalFlurry = Boolean(attackerSpec?.isHandToHand && (attackerSpec.multiHits ?? 1) > 1);
      this.invulnTimer =
        this.playerDaze.staggerTimer > 0
          ? 0.04
          : isRivalFlurry
            ? 0.08
            : attackerSpec?.isHandToHand
              ? 0.16
              : 0.55;
      this.playerHitFlash = 1.0;
      this.hitReactionTimer = this.hitReactionDuration;
      this.zanshinTimer = 0;
      this.comboCount = 0;
      this.trauma = Math.min(1, this.trauma + (attackerSpec?.wallSend ? 0.54 : 0.42));

      if (attacker && attackerSpec?.isHandToHand) {
        const isBigRivalHit = Boolean(
          attackerSpec.wallSend ||
            (attackerSpec.launchUp ?? 0) > 0 ||
            attackerSpec.id === 'combo_6' ||
            attackerSpec.id === 'counter_strike' ||
            attackerSpec.id === 'spin_slash',
        );
        const tier: CombatGodsHitstopTier =
          attackerSpec.wallSend || attackerSpec.id === 'counter_strike'
            ? 'finisher'
            : isRivalFlurry
              ? 'flurry'
              : isBigRivalHit
                ? 'heavy'
                : 'light';
        this.applyWeightyHitstop(tier);
        const kick = isBigRivalHit ? 0.36 : 0.16;
        this.camKickX += Math.sin(attacker.yaw) * kick;
        this.camKickZ += Math.cos(attacker.yaw) * kick;
        this.camRoll += (Math.random() > 0.5 ? 1 : -1) * (isBigRivalHit ? 0.055 : 0.025);
        this.locomotionFx.emitCombatImpact(
          sparkX,
          sparkY,
          sparkZ,
          awayX,
          awayZ,
          tier,
          0xff6b8b,
        );

        if (isBigRivalHit) {
          const kb = computeDirectionalKnockback(attacker.yaw, attackerSpec.knockback * 0.9, {
            lateralBias: attackerSpec.knockLateral,
            launchUp: attackerSpec.isLauncher && attackerSpec.launchUp ? attackerSpec.launchUp * 0.78 : 0,
          });
          this.pvx = kb.vx;
          this.pvz = kb.vz;
          if (attackerSpec.isLauncher && kb.vy > 0) {
            this.pvy = Math.max(this.pvy, kb.vy);
            this.grounded = false;
          }
          this.playerKnockbackTimer = 0.56;
          this.comboState.activeAttack = null;
        }
        gameAudio.playMartialHit(tier, Math.max(1, attacker.rivalState?.comboStep ?? 1));
      } else {
        this.applyWeightyHitstop('light', { customFreezeSec: result.hitstopSec });
        this.locomotionFx.emitCombatImpact(sparkX, sparkY, sparkZ, awayX, awayZ, 'light', 0xff6b8b);
        gameAudio.playPlayerHurt();
      }
    }

    if (playerDazeRes.triggeredStagger) {
      this.isGuarding = false;
      this.guardElapsed = 0;
      this.comboState.activeAttack = null;
      this.comboState.attackTimer = 0;
      this.pendingFlurryBeats = [];
      this.hitReactionTimer = 0.45;
      this.animeFlash = 0.72;
      this.animeFlashColor = '#ff2f6d';
      this.fovPunch = Math.max(this.fovPunch, 4.8);
      this.vfx.spawnShockwave(this.px, 0.14, this.pz, 0.55, 5.2, 0xff2f6d, 0.42);
      this.vfx.spawnZzzShards(this.px, this.py + 1.2, this.pz, 14, 0xff2f6d, {
        speed: 7.4,
        spreadY: 3.8,
        radius: 0.85,
        scale: 0.96,
        life: 0.58,
        tickRatio: 0.42,
      });
      this.lastMoveName = 'DAZE 100% · STAGGERED (150% DMG)';
      this.lastMoveJp = 'ブレイク · Combo Stunned';
      this.showAnnouncement('DAZE 100% · YOU ARE STAGGERED (150% DMG)!', 2.0);
      gameAudio.playStaggerBreak();
    }

    if (this.pHp <= 0 && !SECTORS[this.sectorId].isPractice) {
      this.pendingDefeat = true;
      this.defeatBeatTimer = 0.55;
      this.keysHeld.clear();
      this.isGuarding = false;
      if (this.playerModel) {
        playActorAnim(this.playerModel, ['death', 'sad_pose'], { loop: false, fade: 0.06 });
      }
      gameAudio.playFanfare(false);
    }

    this.emitHud();
    return false;
  }

  private checkWaveClear(dt: number): void {
    const sector = SECTORS[this.sectorId];
    if (sector.isPractice) return;

    const living = this.enemies.filter((e) => e.state !== 'ko').length;
    if (living > 0) return;

    if (this.waveClearDelay <= 0) {
      this.waveClearDelay = 1.35;
      if (this.wave < sector.waves.length) {
        const nextWave = this.wave + 1;
        const isBossNext = nextWave === sector.waves.length;
        this.showAnnouncement(
          isBossNext
            ? `WARNING · ${sector.bossName} DETECTED`
            : `WAVE ${this.wave} CLEARED — INCOMING WAVE ${nextWave}`,
          2.2,
        );
        // Heal a portion of HP between waves
        this.pHp = Math.min(this.pMaxHp, this.pHp + 28);
        this.emitHud();
      } else {
        this.showAnnouncement(`${sector.name} SECURED!`, 2.0);
        gameAudio.playFanfare(true);
        this.emitHud();
      }
      return;
    }

    this.waveClearDelay -= dt;
    if (this.waveClearDelay <= 0) {
      if (this.wave < sector.waves.length) {
        this.wave += 1;
        this.spawnWave(this.wave);
        this.emitHud();
      } else {
        this.finishRun(true);
      }
    }
  }

  private finishRun(victory: boolean): void {
    const sector = SECTORS[this.sectorId];
    const boss = this.enemies.find((e) => e.isBoss);
    const bossHpPercent = boss ? Math.round((boss.hp / boss.maxHp) * 100) : null;
    const finalScore = Math.round(this.score + (victory ? this.pHp * 10 : 0));
    if (finalScore > this.bestScore) {
      this.bestScore = finalScore;
      try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }

    this.setBodyState('gameover');
    this.emitHud();
    this.callbacks.onEndRun({
      victory,
      sectorName: sector.name,
      score: finalScore,
      bestScore: this.bestScore,
      kills: this.kills,
      maxCombo: this.maxCombo,
      parryCount: this.parryCount,
      elapsedSec: Math.round(this.elapsedSec),
      waveReached: this.wave,
      totalWaves: sector.waves.length,
      bossHpPercent,
      rank: computeScoreRank({
        victory,
        score: finalScore,
        maxCombo: this.maxCombo,
        parryCount: this.parryCount,
        elapsedSec: this.elapsedSec,
      }),
    });
  }

  private updateCamera(dt: number): void {
    // ZZZ ENCLOSED COMBAT POCKET CAMERA:
    // Frame the intimate combat pocket between the operative and the locked/nearest target,
    // with dynamic step-in zoom during combo chains, Defensive Assists, and finishers.
    const locked =
      (this.lockedTargetId &&
        this.enemies.find((e) => e.id === this.lockedTargetId && e.state !== 'ko')) ||
      this.enemies.find((e) => e.isBoss && e.state !== 'ko') ||
      this.enemies.find((e) => e.state !== 'ko');

    let focusX = this.px;
    let focusZ = this.pz - 1.4;
    if (locked) {
      focusX = THREE.MathUtils.lerp(this.px, locked.x, 0.38);
      focusZ = THREE.MathUtils.lerp(this.pz, locked.z, 0.38);
    }

    const activeId = this.comboState.activeAttack?.id;
    const isFinisherZoom =
      activeId === 'combo_5' ||
      activeId === 'combo_6' ||
      activeId === 'counter_strike' ||
      activeId === 'overdrive' ||
      this.parryFlashTimer > 0 ||
      this.chainAttackWindow > 3.2;
    const isComboPocket = Boolean(activeId);

    const camHeight = isFinisherZoom ? 3.25 : isComboPocket ? 3.65 : 4.15;
    const camBack = isFinisherZoom ? 6.4 : isComboPocket ? 7.25 : 8.15;

    this.desiredCamPos.set(focusX * 0.92, this.py + camHeight, focusZ + camBack);
    this.desiredCamLook.set(focusX, this.py + 1.35, focusZ - 2.1);

    const kPos = 1 - Math.exp(-8.6 * dt);
    const kLook = 1 - Math.exp(-11.2 * dt);
    this.camPos.lerp(this.desiredCamPos, kPos);
    this.camLook.lerp(this.desiredCamLook, kLook);

    // Dynamic anime FOV kick + subtle peak-speed velocity FOV widening
    const targetFovOffset = this.isPeakSprinting ? 2.4 * this.sprintTrailIntensity : 0;
    if (Math.abs(this.fovPunch - targetFovOffset) > 0.02) {
      this.fovPunch = THREE.MathUtils.lerp(this.fovPunch, targetFovOffset, 1 - Math.exp(-9.5 * dt));
      if (Math.abs(this.fovPunch - targetFovOffset) <= 0.02) this.fovPunch = targetFovOffset;
      this.camera.fov = this.baseFov + this.fovPunch;
      this.camera.updateProjectionMatrix();
    }

    // Exponential damping for Combat Gods directional camera kick (X/Y/Z) & Dutch-angle impact roll
    const kickDecay = Math.exp(-15.5 * dt);
    this.camKickX *= kickDecay;
    this.camKickY *= kickDecay;
    this.camKickZ *= kickDecay;
    this.camRoll *= Math.exp(-13.5 * dt);
    if (Math.abs(this.camKickX) < 0.002) this.camKickX = 0;
    if (Math.abs(this.camKickY) < 0.002) this.camKickY = 0;
    if (Math.abs(this.camKickZ) < 0.002) this.camKickZ = 0;
    if (Math.abs(this.camRoll) < 0.0005) this.camRoll = 0;

    // Multi-axis trauma-squared impact camera shake + directional impulse + Dutch roll
    const shake = this.trauma * this.trauma;
    const sx = (Math.random() * 2 - 1) * 0.46 * shake + this.camKickX;
    const sy = (Math.random() * 2 - 1) * 0.34 * shake + this.camKickY;
    const sz = (Math.random() * 2 - 1) * 0.24 * shake + this.camKickZ;

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z + sz);
    this.scratchVec.set(this.camLook.x + sx * 0.42, this.camLook.y + sy * 0.42, this.camLook.z + sz * 0.2);
    this.camera.lookAt(this.scratchVec);
    this.camera.rotation.z += this.camRoll + (Math.random() * 2 - 1) * 0.036 * shake;
  }

  private getArchetypeDisplayName(archetype: EnemyArchetype): string {
    switch (archetype) {
      case 'enforcer':
        return 'ENFORCER';
      case 'trooper':
        return 'STRIKER';
      case 'drone':
        return 'RECON DRONE';
      case 'stalker':
        return 'STALKER';
      case 'dojo_dummy':
        return 'TRAINING DUMMY';
      default:
        return SECTORS[this.sectorId].bossName;
    }
  }

  private emitHud(): void {
    const sector = SECTORS[this.sectorId];
    const boss = this.enemies.find((e) => e.isBoss && e.state !== 'ko');
    const living = this.enemies.filter((e) => e.state !== 'ko' && !e.isDummy).length;

    const locked =
      (this.lockedTargetId &&
        this.enemies.find((e) => e.id === this.lockedTargetId && e.state !== 'ko')) ||
      boss ||
      this.enemies.find((e) => e.state !== 'ko') ||
      null;

    const hasIncomingGoldWindup = this.enemies.some(
      (e) =>
        e.state !== 'ko' &&
        (e.state === 'windup' || e.telegraphFlash === 'gold') &&
        Math.hypot(e.x - this.px, e.z - this.pz) < 11.5,
    );

    const zzzActionPrompt: HudSnapshot['zzzActionPrompt'] =
      this.counterWindow > 0 && this.combatStyle === 'hand_to_hand'
        ? 'counter_strike'
        : this.chainAttackWindow > 0 || (locked && locked.staggerTimer > 0)
          ? 'chain_attack'
          : hasIncomingGoldWindup
            ? 'defensive_assist'
            : this.dodgeCounterWindow > 0
              ? 'dodge_counter'
              : null;

    // Rolling 3-second Dojo DPS calculation
    let dojoDps = 0;
    if (sector.isPractice) {
      const cutoff = this.elapsedSec - 3.0;
      this.dojoDamageEvents = this.dojoDamageEvents.filter((ev) => ev.t >= cutoff);
      const total = this.dojoDamageEvents.reduce((sum, ev) => sum + ev.dmg, 0);
      dojoDps = Math.round(total / 3.0);
    }

    this.callbacks.onHudUpdate({
      gameState: this.gameState,
      sectorId: this.sectorId,
      skinId: this.skinId,
      hp: Math.round(this.pHp),
      maxHp: this.pMaxHp,
      energy: Math.round(this.pEnergy),
      maxEnergy: MAX_ENERGY,
      wave: this.wave,
      totalWaves: sector.waves.length,
      enemiesRemaining: living,
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      comboCount: this.comboCount,
      maxCombo: this.maxCombo,
      lastMoveName: this.lastMoveName,
      lastMoveJp: this.lastMoveJp,
      parryCount: this.parryCount,
      kills: this.kills,
      elapsedSec: Math.round(this.elapsedSec),
      isGuarding: this.isGuarding,
      isParryFlash: this.parryFlashTimer > 0,
      isDojo: Boolean(sector.isPractice),
      isDuel: Boolean(sector.isDuel),
      dojoDps,
      boss: boss
        ? {
            name: sector.bossName,
            title: sector.bossTitle,
            hp: Math.round(boss.hp),
            maxHp: boss.maxHp,
            armor: Math.round(boss.armor),
            maxArmor: boss.maxArmor,
            armorBroken: boss.armorBrokenTimer > 0,
            daze: Math.round(boss.daze),
            maxDaze: boss.maxDaze,
            staggered: boss.staggerTimer > 0,
            staggerTimer: Number(boss.staggerTimer.toFixed(1)),
            phase: boss.phase,
            telegraphLabel: boss.telegraphLabel,
          }
        : null,
      lockedTarget: locked
        ? {
            id: locked.id,
            name: locked.isBoss ? sector.bossName : this.getArchetypeDisplayName(locked.archetype),
            hp: Math.round(locked.hp),
            maxHp: locked.maxHp,
            daze: Math.round(locked.daze),
            maxDaze: locked.maxDaze,
            staggered: locked.staggerTimer > 0,
            staggerTimer: Number(locked.staggerTimer.toFixed(1)),
            isBoss: locked.isBoss,
            telegraphFlash: locked.telegraphFlash,
          }
        : null,
      zzzActionPrompt: null,
      announcement: this.announcement,
      muted: gameAudio.isMuted(),
      loadingProgress: this.loadingProgress,
      loadingLabel: this.loadingLabel,
      modelsReady: this.modelsReady,
      skinLoading: this.skinLoading,
      animeFlash: 0,
      animeFlashColor: this.animeFlashColor,
      signalOrbs: [],
      dodgeGauge: Math.round(this.pgr.dodgeGauge),
      maxDodgeGauge: this.pgr.maxDodgeGauge,
      matrixActive: this.pgr.matrixTimer > 0,
      matrixTimer: Number(this.pgr.matrixTimer.toFixed(2)),
      matrixDuration: this.pgr.matrixDuration,
      matrixCooldown: Number(this.pgr.matrixCooldown.toFixed(1)),
      matrixPingAvailable: this.pgr.matrixPingAvailable,
      coreStep: this.pgr.coreStep,
      swordWaves: 0,
      maxSwordWaves: this.pgr.maxSwordWaves,
      blueBuffActive: this.pgr.blueBuffTimer > 0,
      qteRedReady: false,
      qteRedTimer: 0,
      qteYellowReady: false,
      qteYellowTimer: 0,
      wipeoutActive: false,
      combatStyle: this.combatStyle,
      wallBounceCount: this.wallBounceCount,
      dashCancelCount: this.dashCancelCount,
      counterWindowActive: this.counterChain.windowTimer > 0,
      guardMeter: Math.round(this.guardDefense.guardMeter),
      maxGuardMeter: MAX_GUARD_METER,
      guardBroken: this.guardDefense.guardBrokenTimer > 0,
      playerDaze: Math.round(this.playerDaze.daze),
      playerMaxDaze: this.playerDaze.maxDaze,
      playerStaggered: this.playerDaze.staggerTimer > 0,
      playerStaggerTimer: Number(this.playerDaze.staggerTimer.toFixed(1)),
      counterChainStep: this.counterChain.step,
      isWeaving: this.microWeave.activeTimer > 0,
      perfectSlipFlash: this.microWeave.perfectSlipFlashTimer > 0,
      perfectSlipCount: this.microWeave.perfectSlipCount,
      guardBreakCount: this.guardDefense.guardBreakCount,
      aiDifficulty: this.aiDifficulty,
      isAirborne: !this.grounded,
      airJuggleCount: this.airborne.totalAirJuggles,
      airDashesLeft: this.airborne.airDashesLeft,
      specialsUsedCount: this.specialsUsedCount,
      groundSlamCount: this.airborne.groundSlamCount,
      playerArmed: this.playerArmed,
      rivalArmed: locked?.rivalState?.isArmed ?? true,
      bladeClashCount: this.bladeClashCount,
      disarmCount: this.disarmCount,
      droppedWeaponsCount: this.droppedWeapons.length,
      damagePopups: [],
    });

    const primaryTarget = locked;
    const playerHorizSpeed = Math.hypot(this.pvx, this.pvz);
    (window as unknown as Record<string, unknown>).__COMBAT_TELEMETRY__ = {
      gameState: this.gameState,
      sectorId: this.sectorId,
      aiDifficulty: this.aiDifficulty,
      playerPos: { x: Number(this.px.toFixed(3)), y: Number(this.py.toFixed(3)), z: Number(this.pz.toFixed(3)) },
      targetPos: primaryTarget
        ? {
            x: Number(primaryTarget.x.toFixed(3)),
            y: Number(primaryTarget.y.toFixed(3)),
            z: Number(primaryTarget.z.toFixed(3)),
          }
        : null,
      distToTarget: primaryTarget
        ? Number(Math.hypot(primaryTarget.x - this.px, primaryTarget.z - this.pz).toFixed(3))
        : null,
      ...this.telemetry,
      biomechanics: this.playerModel?.poseState.lastBiomechanics ?? null,
      swordBiomechanics: this.playerModel?.poseState.lastSwordBiomechanics ?? null,
      jointConstraints: this.playerModel?.poseState.lastJointConstraints ?? null,
      swordplay: {
        playerArmed: this.playerArmed,
        rivalArmed: primaryTarget?.rivalState?.isArmed ?? true,
        combatStyle: this.combatStyle,
        bladeClashCount: this.bladeClashCount,
        disarmCount: this.disarmCount,
        droppedWeaponsCount: this.droppedWeapons.length,
        droppedWeapons: this.droppedWeapons.map((w) => ({
          id: w.body.id,
          owner: w.body.owner,
          x: Number(w.body.x.toFixed(3)),
          y: Number(w.body.y.toFixed(3)),
          z: Number(w.body.z.toFixed(3)),
          grounded: w.body.grounded,
          bounceCount: w.body.bounceCount,
          canPickup: w.body.canPickup,
        })),
      },
      airborne: {
        isAirborne: !this.grounded,
        playerY: Number(this.py.toFixed(3)),
        targetY: primaryTarget ? Number(primaryTarget.y.toFixed(3)) : 0,
        airComboHits: this.airborne.airComboHits,
        totalAirJuggles: this.airborne.totalAirJuggles,
        airDashesLeft: this.airborne.airDashesLeft,
        maxAirDashes: this.airborne.maxAirDashes,
        groundSlamCount: this.airborne.groundSlamCount,
        specialsUsedCount: this.specialsUsedCount,
      },
      locomotion: {
        horizSpeed: Number(playerHorizSpeed.toFixed(3)),
        speedRatio: Number(THREE.MathUtils.clamp(playerHorizSpeed / 10.6, 0, 1.35).toFixed(3)),
        burstOffRatio: Number(this.burstOffRatio.toFixed(3)),
        isSkidding: this.runStopTimer > 0,
        isPeakSpeed: this.isPeakSprinting,
        bankAngle: Number(this.turnTilt.toFixed(3)),
        trailIntensity: Number(this.sprintTrailIntensity.toFixed(3)),
        dustSpawned: this.locomotionFx.totalDustSpawned,
      },
      defense: {
        guardMeter: Number(this.guardDefense.guardMeter.toFixed(1)),
        maxGuardMeter: this.guardDefense.maxGuardMeter,
        guardBroken: this.guardDefense.guardBrokenTimer > 0,
        isGuarding: this.isGuarding,
        guardRecoilActive: this.guardDefense.guardRecoilTimer > 0,
        guardBlockedHits: this.guardBlockedHits,
        guardBreakCount: this.guardDefense.guardBreakCount,
        parryCount: this.parryCount,
        perfectSlipCount: this.microWeave.perfectSlipCount,
        totalWeaves: this.microWeave.totalWeaves,
        isWeaving: this.microWeave.activeTimer > 0,
        weaveDir: this.microWeave.dir,
        counterChainWindow: Number(this.counterChain.windowTimer.toFixed(2)),
        counterChainStep: this.counterChain.step,
        activeAttackId: this.comboState.activeAttack?.id ?? null,
        sparksSpawned: this.locomotionFx.totalSparksSpawned,
        impactRingsSpawned: this.locomotionFx.totalImpactRingsSpawned,
        impactFlashesSpawned: this.locomotionFx.totalImpactFlashesSpawned,
        bladeTrailsSampled: this.locomotionFx.totalBladeTrailsSampled,
        wallBounceBursts: this.locomotionFx.totalWallBounceBursts,
        rivalAttacking: Boolean(
          primaryTarget &&
            (primaryTarget.state === 'windup' ||
              primaryTarget.state === 'attack' ||
              primaryTarget.rivalState?.activeSpec),
        ),
        rivalGuardMeter: primaryTarget?.rivalState
          ? Number(primaryTarget.rivalState.guardMeter.toFixed(1))
          : null,
      },
      pacing: {
        hitstopTimer: Number(this.hitstopTimer.toFixed(3)),
        hitstopReleaseActive: this.hitstopReleaseTimer > 0,
        zanshinActive: this.zanshinTimer > 0,
        zanshinTimer: Number(this.zanshinTimer.toFixed(3)),
        comboStep: this.comboState.step,
        comboWindowTimer: Number(this.comboState.comboWindowTimer.toFixed(3)),
        bufferedAttackKind: this.comboState.bufferedKind,
        actionBufferKind: this.actionBuffer.kind,
        isCrossfading: Boolean(
          this.playerModel &&
            this.playerModel.poseState.transitionAge < this.playerModel.poseState.transitionDuration,
        ),
        telegraphsEmitted: this.locomotionFx.totalTelegraphsEmitted,
      },
      hitAnatomy: {
        totalLocalizedHits: this.hitAnatomyStats.totalLocalizedHits,
        lastZone: this.hitAnatomyStats.lastZone,
        lastSideSign: this.hitAnatomyStats.lastSideSign,
        lastForce: this.hitAnatomyStats.lastForce,
        lastHeadPitch: this.hitAnatomyStats.lastHeadPitch,
        lastSpineLean: this.hitAnatomyStats.lastSpineLean,
        lastSpineTwist: this.hitAnatomyStats.lastSpineTwist,
        lastComShift: this.hitAnatomyStats.lastComShift,
        lastRagdollBlend: this.hitAnatomyStats.lastRagdollBlend,
        zonesSeen: Array.from(this.hitAnatomyStats.zonesSeen),
        liveTargetReaction: primaryTarget?.model.poseState.lastHitReaction ?? null,
      },
      knockbackPhysics: {
        groundedHitsCount: this.knockbackPhysicsStats.groundedHitsCount,
        skidDustEmitted: this.knockbackPhysicsStats.skidDustEmitted,
        maxTargetYOnStandardHit: Number(this.knockbackPhysicsStats.maxTargetYOnStandardHit.toFixed(3)),
        koCollapsesCount: this.knockbackPhysicsStats.koCollapsesCount,
        wallBouncesGroundedCount: this.knockbackPhysicsStats.wallBouncesGroundedCount,
        targetY: primaryTarget ? Number(primaryTarget.y.toFixed(3)) : 0,
        targetVy: primaryTarget ? Number(primaryTarget.vy.toFixed(3)) : 0,
        targetHorizSpeed: primaryTarget
          ? Number(Math.hypot(primaryTarget.vx, primaryTarget.vz).toFixed(3))
          : 0,
      },
      rivalAi: primaryTarget?.rivalState
        ? {
            hp: Math.round(primaryTarget.hp),
            maxHp: Math.round(primaryTarget.maxHp),
            phase: primaryTarget.phase,
            energy: Math.round(primaryTarget.rivalState.energy),
            parryCount: primaryTarget.rivalState.parryCount,
            perfectSlipCount: primaryTarget.rivalState.perfectSlipCount,
            dashCancelCount: primaryTarget.rivalState.dashCancelCount,
            comboReadsTriggered: primaryTarget.rivalState.comboReadsTriggered,
            punishCount: primaryTarget.rivalState.punishCount,
            specialUsedCount: primaryTarget.rivalState.specialUsedCount,
            comboBreakerCount: primaryTarget.rivalState.comboBreakerCount,
            consecutiveHitsTaken: primaryTarget.rivalState.consecutiveHitsTaken,
            readConfidence: Number(primaryTarget.rivalState.readConfidence.toFixed(2)),
            isArmed: primaryTarget.rivalState.isArmed,
            disarmCount: primaryTarget.rivalState.disarmCount,
            playerHp: Math.round(this.pHp),
            playerMaxHp: this.pMaxHp,
          }
        : null,
      audioStats: gameAudio.getLoadedStats(),
    };
  }

  dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);

    this.clearEnemies();
    this.clearDroppedWeapons();
    if (this.arena) {
      for (const d of this.arena.disposables) d.dispose();
    }
    this.vfx.dispose();
    this.locomotionFx.dispose();
    this.shadowTex.dispose();
    this.shadowGeo.dispose();
    this.telegraphGeo.dispose();
    this.guardShieldMesh.geometry.dispose();
    this.guardShieldMat.dispose();
    for (const w of this.swordWaves3d) {
      w.mesh.geometry.dispose();
      w.mat.dispose();
    }
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
