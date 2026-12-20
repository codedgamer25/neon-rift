import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {
  MToonMaterial,
  VRM,
  VRMHumanBoneName,
  VRMLoaderPlugin,
  VRMUtils,
} from '@pixiv/three-vrm';
import {
  ANATOMICAL_ROM_LIMITS,
  computeGroundUpKineticChain,
  computeHitReactionAnatomy,
  computeMartialHandWristDetail,
  computePoseBlendRates,
  computeSwordSlashBiomechanics,
  enforceAnatomicalJointConstraints,
  parseComboStepFromAttackId,
  resolveSwordSlashDirection,
  sampleZzzAttackKinematics,
  smootherStep01,
  stepDampedSpringAngle,
  stepDampedSpringScalar,
  type ConstrainedAnatomicalJoints,
  type GroundUpKineticProfile,
  type HitAnatomyZone,
  type HitReactionAnatomyProfile,
  type StrikeBiomechArchetype,
  type SwordBiomechProfile,
  type ZzzAttackWeight,
} from './combatLogic';
import type { CombatStyle, OperativeSkinId, StanceProfileId, WeaponType } from './types';

import xbotUrl from '../assets/models/Xbot.glb?url';
import soldierUrl from '../assets/models/Soldier.glb?url';
import robotUrl from '../assets/models/RobotExpressive.glb?url';
import helmetUrl from '../assets/models/DamagedHelmet.glb?url';
import brainstemUrl from '../assets/models/BrainStem.glb?url';
import barrelUrl from '../assets/models/ExplodingBarrel.glb?url';
import hextileUrl from '../assets/models/hexTile.glb?url';
import targetUrl from '../assets/models/target.glb?url';

export type VrmKey = 'vita' | 'shibu' | 'fumiriya';

const VRM_PATHS: Record<VrmKey, string> = {
  vita: '/assets/models/vrm/Vita.vrm',
  shibu: '/assets/models/vrm/Darkness_Shibu.vrm',
  fumiriya: '/assets/models/vrm/Sakurada_Fumiriya.vrm',
};

export type WeaponModelKey =
  | 'katana_boruto'
  | 'katana_sasuke'
  | 'mistsplitter'
  | 'halberd'
  | 'greatsword'
  | 'kanabo_mace';

const WEAPON_PATHS: Record<WeaponModelKey, string> = {
  katana_boruto: '/models/weapons/katana_boruto.glb',
  katana_sasuke: '/models/weapons/katana_sasuke.glb',
  mistsplitter: '/models/weapons/mistsplitter.glb',
  halberd: '/models/weapons/halberd.glb',
  greatsword: '/models/weapons/greatsword.glb',
  kanabo_mace: '/models/weapons/kanabo_mace.glb',
};

const WEAPON_LABELS: Record<WeaponModelKey, string> = {
  katana_boruto: 'Uchiha-ryū Cyber Tachi (katana_boruto.glb)',
  katana_sasuke: 'Uchiha Kusanagi Chokutō (katana_sasuke.glb)',
  mistsplitter: 'Electro Reforged Blade (mistsplitter.glb)',
  halberd: 'Seraphic Dawn Polearm (halberd.glb)',
  greatsword: 'Valkyrie Greatsword (greatsword.glb)',
  kanabo_mace: 'Iron Reactor Kanabo Mace (kanabo_mace.glb)',
};

const WEAPON_TYPE_TO_KEY: Record<WeaponType, WeaponModelKey> = {
  cyber_tachi: 'katana_boruto',
  phantom_twin: 'katana_sasuke',
  raikiri_katana: 'mistsplitter',
  seraph_halberd: 'halberd',
  sakura_odachi: 'greatsword',
  solar_kanabo: 'kanabo_mace',
};

interface WeaponAlignSpec {
  /** Raw unit axis that maps to canonical +X (blade thickness) */
  rawToX: readonly [number, number, number];
  /** Raw unit axis that maps to canonical +Y (pommel -> tip) */
  rawToY: readonly [number, number, number];
  /** Raw unit axis that maps to canonical +Z (cutting edge / forward belly) */
  rawToZ: readonly [number, number, number];
  /** Raw grip pivot (normalized mesh local space) placed at palm (0,0,0) */
  rawGrip: readonly [number, number, number];
  /** Final length (meters) from pommel to tip at bladeScale=1 */
  targetLength: number;
}

const WEAPON_ALIGN_SPECS: Record<WeaponModelKey, WeaponAlignSpec> = {
  katana_boruto: {
    rawToX: [0, 0, 1],
    rawToY: [1, 0, 0],
    rawToZ: [0, 1, 0],
    rawGrip: [-0.34, 0.055, 0],
    targetLength: 1.24,
  },
  katana_sasuke: {
    rawToX: [0, -1, 0],
    rawToY: [1, 0, 0],
    rawToZ: [0, 0, 1],
    rawGrip: [-0.38, 0.022, 0],
    targetLength: 1.18,
  },
  mistsplitter: {
    rawToX: [0, 1, 0],
    rawToY: [-1, 0, 0],
    rawToZ: [0, 0, 1],
    rawGrip: [0.42, 0.016, 0],
    targetLength: 1.28,
  },
  halberd: {
    rawToX: [0, 1, 0],
    rawToY: [0, 0, 1],
    rawToZ: [1, 0, 0],
    rawGrip: [0, 0.03, -0.08],
    targetLength: 2.08,
  },
  greatsword: {
    rawToX: [-1, 0, 0],
    rawToY: [0, 0, 1],
    rawToZ: [0, 1, 0],
    rawGrip: [0, 0.073, -0.36],
    targetLength: 1.58,
  },
  kanabo_mace: {
    rawToX: [1, 0, 0],
    rawToY: [0, 1, 0],
    rawToZ: [0, 0, 1],
    rawGrip: [0, 0.06, 0],
    targetLength: 1.30,
  },
};

const VRM_FALLBACK_URLS: Record<VrmKey, string> = {
  vita: 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Vita.vrm',
  shibu: 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Darkness_Shibu.vrm',
  fumiriya: 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sakurada_Fumiriya.vrm',
};

export type ModelKey =
  | 'xbot'
  | 'soldier'
  | 'robot'
  | 'helmet'
  | 'brainstem'
  | 'char_raikiri'
  | 'char_kaze_rival'
  | 'char_shibu'
  | 'char_vanguard'
  | 'char_fumiriya'
  | 'char_kensei_mech'
  | 'char_spirit_drone'
  | 'barrel'
  | 'hextile'
  | 'target';

const MODEL_PATHS: Record<ModelKey, string> = {
  xbot: xbotUrl,
  soldier: soldierUrl,
  robot: robotUrl,
  helmet: helmetUrl,
  brainstem: brainstemUrl,
  char_raikiri: '/assets/models/characters/char_raikiri.glb',
  char_kaze_rival: '/assets/models/characters/char_kaze_rival.glb',
  char_shibu: '/assets/models/characters/char_shibu.glb',
  char_vanguard: '/assets/models/characters/char_vanguard.glb',
  char_fumiriya: '/assets/models/characters/char_fumiriya.glb',
  char_kensei_mech: '/assets/models/characters/char_kensei_mech.glb',
  char_spirit_drone: '/assets/models/characters/char_spirit_drone.glb',
  barrel: barrelUrl,
  hextile: hextileUrl,
  target: targetUrl,
};

const MODEL_FALLBACK_URLS: Record<ModelKey, string> = {
  xbot: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb',
  soldier: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb',
  robot: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/RobotExpressive/RobotExpressive.glb',
  helmet: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb',
  brainstem: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/BrainStem/glTF-Binary/BrainStem.glb',
  char_raikiri: soldierUrl,
  char_kaze_rival: soldierUrl,
  char_shibu: soldierUrl,
  char_vanguard: soldierUrl,
  char_fumiriya: soldierUrl,
  char_kensei_mech: robotUrl,
  char_spirit_drone: helmetUrl,
  barrel: 'https://raw.githubusercontent.com/BabylonJS/Assets/master/meshes/ExplodingBarrel.glb',
  hextile: 'https://raw.githubusercontent.com/BabylonJS/Assets/master/meshes/hexTile.glb',
  target: 'https://raw.githubusercontent.com/BabylonJS/Assets/master/meshes/target.glb',
};

const MODEL_LABELS: Record<ModelKey, string> = {
  xbot: 'Cyber-Ronin Rig (Xbot.glb)',
  soldier: 'Vanguard Operative Rig (Soldier.glb)',
  robot: 'Enforcer & Titan Mech (RobotExpressive.glb)',
  helmet: 'Sky Sentinel Chassis (DamagedHelmet.glb)',
  brainstem: 'Rift Overlord Construct (BrainStem.glb)',
  char_raikiri: 'Raikiri-01 Bespoke Rig (char_raikiri.glb)',
  char_kaze_rival: 'Kaze-Zero Rival Rig (char_kaze_rival.glb)',
  char_shibu: 'Shibu-X Bespoke Rig (char_shibu.glb)',
  char_vanguard: 'Vanguard-7 Bespoke Rig (char_vanguard.glb)',
  char_fumiriya: 'Fumiriya Bespoke Rig (char_fumiriya.glb)',
  char_kensei_mech: 'Kensei Samurai Mech (char_kensei_mech.glb)',
  char_spirit_drone: 'Spirit Sentinel Drone (char_spirit_drone.glb)',
  barrel: 'Hazard Barrels (ExplodingBarrel.glb)',
  hextile: 'Cyber Hex Platforms (hexTile.glb)',
  target: 'Tactical Beacons (target.glb)',
};

export interface ActorRigBones {
  hips: THREE.Object3D | null;
  spine: THREE.Object3D | null;
  spine1: THREE.Object3D | null;
  spine2: THREE.Object3D | null;
  neck: THREE.Object3D | null;
  head: THREE.Object3D | null;
  rightShoulder: THREE.Object3D | null;
  rightArm: THREE.Object3D | null;
  rightForeArm: THREE.Object3D | null;
  rightHand: THREE.Object3D | null;
  leftShoulder: THREE.Object3D | null;
  leftArm: THREE.Object3D | null;
  leftForeArm: THREE.Object3D | null;
  leftHand: THREE.Object3D | null;
  leftUpLeg: THREE.Object3D | null;
  leftLeg: THREE.Object3D | null;
  leftFoot: THREE.Object3D | null;
  leftToeBase: THREE.Object3D | null;
  rightUpLeg: THREE.Object3D | null;
  rightLeg: THREE.Object3D | null;
  rightFoot: THREE.Object3D | null;
  rightToeBase: THREE.Object3D | null;
  rightFingers: THREE.Object3D[];
  rightThumb: THREE.Object3D[];
  leftFingers: THREE.Object3D[];
  leftThumb: THREE.Object3D[];
}

export interface JSecSpringBone {
  bone: THREE.Object3D;
  restQuat: THREE.Quaternion;
  angleX: number;
  velX: number;
  angleZ: number;
  velZ: number;
  isHair: boolean;
  depth: number;
}

export interface ActorPoseBlendState {
  initialized: boolean;
  prevMode: string;
  prevAttackKey: string;
  modeAge: number;
  transitionAge: number;
  transitionDuration: number;
  wasSpinning: boolean;
  smoothedVisualY: number;
  visualYVel: number;
  smoothedBodyYaw: number;
  bodyYawVel: number;
  smoothedGripFlip: number;
  gripFlipVel: number;
  smoothedComX: number;
  comXVel: number;
  smoothedComZ: number;
  comZVel: number;
  smoothedFootFix: number;
  smoothedRCurl: number;
  smoothedLCurl: number;
  prevWorldPos: THREE.Vector3;
  prevWorldYaw: number;
  worldTrackInit: boolean;
  blinkTimer: number;
  blinkPhase: number;
  prevBladeTarget: THREE.Vector3;
  hasPrevBladeTarget: boolean;
  stridePhase: number;
  smoothedRunFreq: number;
  scarfPhase: number;
  scarfFreq: number;
  scarfLift: number;
  scarfAmp: number;
  boneList: THREE.Object3D[];
  prevQuats: THREE.Quaternion[];
  isLegBone: boolean[];
  isDistalArmBone: boolean[];
  lastBiomechanics?: GroundUpKineticProfile | null;
  lastSwordBiomechanics?: SwordBiomechProfile | null;
  lastJointConstraints?: ConstrainedAnatomicalJoints | null;
  lastHitReaction?: HitReactionAnatomyProfile | null;
}

export interface SpawnedActorModel {
  root: THREE.Group;
  visual: THREE.Object3D;
  baseVisualY: number;
  rigKind: 'xbot' | 'soldier' | 'robot' | 'vrm' | 'other';
  bones: ActorRigBones;
  poseState: ActorPoseBlendState;
  vrm: VRM | null;
  springBones: JSecSpringBone[];
  faceMorphMesh: THREE.Mesh | null;
  faceBsBlink: number;
  faceBsAngry: number;
  faceBsShout: number;
  restFootMinY: number;
  hasRestFootMin: boolean;
  restPoseBones: THREE.Object3D[];
  restPoseQuats: THREE.Quaternion[];
  mixer: THREE.AnimationMixer | null;
  actions: Map<string, THREE.AnimationAction>;
  currentAction: string | null;
  materials: Array<THREE.MeshStandardMaterial | THREE.MeshToonMaterial>;
  baseEmissive: THREE.Color[];
  baseEmissiveIntensity: number[];
  weaponAnchor: THREE.Object3D | null;
  katana: THREE.Group | null;
  katanaHiltMarker: THREE.Object3D | null;
  katanaLowerGripMarker: THREE.Object3D | null;
  katanaMidGripMarker: THREE.Object3D | null;
  katanaTipMarker: THREE.Object3D | null;
  leftWeaponAnchor: THREE.Object3D | null;
  leftKatana: THREE.Group | null;
  leftKatanaHiltMarker: THREE.Object3D | null;
  leftKatanaTipMarker: THREE.Object3D | null;
  saya: THREE.Group | null;
  sayaGripMarker: THREE.Object3D | null;
  sayaBasePos: THREE.Vector3;
  sayaBaseRot: THREE.Euler;
  scarfChains: THREE.Object3D[][];
  haloGroup: THREE.Object3D | null;
}

export interface KatanaPoseInput {
  mode:
    | 'title'
    | 'idle'
    | 'run'
    | 'air'
    | 'guard'
    | 'guard_break'
    | 'parry'
    | 'weave'
    | 'hit'
    | 'land'
    | 'stop'
    | 'zanshin'
    | 'dash'
    | 'attack';
  dt?: number;
  skinId?: OperativeSkinId;
  stanceProfile?: StanceProfileId;
  combatStyle?: CombatStyle;
  poseStyle?: string;
  attackId?: string;
  lastAttackId?: string;
  attackProgress?: number; // 0..1
  activeStartFrac?: number; // normalized active hitbox start [0..1]
  activeEndFrac?: number;   // normalized active hitbox end [0..1]
  subProgress?: number; // 0..1 for parry, hit, land, stop, zanshin, guard_break
  guardRecoilRatio?: number; // 0..1 reactive guard impact absorption flex
  weaveDir?: -1 | 0 | 1; // -1 slip left, 0 head duck, +1 slip right
  weaveProgress?: number; // 0..1 snappy micro-weave arc
  landingImpact?: number; // 0.4..1.0 fall absorption intensity
  airFlipProgress?: number; // 0..1 double-jump 360° aerial tuck spin
  dashProgress?: number; // 0..1
  dashLocalX?: number; // +1 left sidestep, -1 right sidestep
  dashLocalZ?: number; // +1 forward dash, -1 backstep
  moveLocalX?: number; // +1 left strafe, -1 right strafe
  moveLocalZ?: number; // +1 forward move, -1 backpedal
  targetLocalYaw?: number; // radians relative to facing (+ left, - right)
  targetLocalPitch?: number; // radians relative to horizon (+ down, - up)
  moveSpeedRatio?: number; // 0..1.35 normalized run velocity
  burstOffRatio?: number; // 0..1 explosive burst-off sprint launch intensity
  turnTilt?: number; // -1..+1 angular turn banking
  verticalVel?: number; // vertical m/s for jump ascent vs descent
  hitReaction?: {
    zone: HitAnatomyZone;
    sideSign: -1 | 0 | 1;
    force: number;
    localDirX: number;
    localDirZ: number;
    isAirborne?: boolean;
    isKo?: boolean;
    skidSpeed?: number;
  } | null;
  time: number;
}

function normalizeBoneName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function collectRigBones(root: THREE.Object3D): ActorRigBones {
  const byNorm = new Map<string, THREE.Object3D>();
  const rightFingers: THREE.Object3D[] = [];
  const rightThumb: THREE.Object3D[] = [];
  const leftFingers: THREE.Object3D[] = [];
  const leftThumb: THREE.Object3D[] = [];

  root.traverse((obj) => {
    if (!obj.name) return;
    const norm = normalizeBoneName(obj.name);
    const isRealBone = (obj as THREE.Bone).isBone === true || obj.type === 'Bone';
    const existing = byNorm.get(norm);
    // Prioritize actual Bone nodes so identically-named meshes (e.g. RobotExpressive Foot.L) never shadow skeleton bones
    if (!existing || (isRealBone && (existing as THREE.Bone).isBone !== true)) {
      byNorm.set(norm, obj);
    }

    if (
      norm.includes('righthandindex') ||
      norm.includes('righthandmiddle') ||
      norm.includes('righthandring') ||
      norm.includes('righthandpinky') ||
      norm.startsWith('jbiprindex') ||
      norm.startsWith('jbiprmiddle') ||
      norm.startsWith('jbiprring') ||
      norm.startsWith('jbiprlittle')
    ) {
      if (norm.endsWith('1') || norm.endsWith('2') || norm.endsWith('3')) {
        rightFingers.push(obj);
      }
    } else if (norm === 'indexr' || norm === 'index2r') {
      rightFingers.push(obj);
    } else if (
      norm === 'mixamorigrighthandthumb1' ||
      norm === 'mixamorigrighthandthumb2' ||
      norm === 'righthandthumb1' ||
      norm === 'righthandthumb2' ||
      norm === 'thumbr' ||
      norm === 'thumb2r' ||
      norm === 'jbiprthumb1' ||
      norm === 'jbiprthumb2' ||
      norm === 'jbiprthumb3'
    ) {
      rightThumb.push(obj);
    }

    if (
      norm.includes('lefthandindex') ||
      norm.includes('lefthandmiddle') ||
      norm.includes('lefthandring') ||
      norm.includes('lefthandpinky') ||
      norm.startsWith('jbiplindex') ||
      norm.startsWith('jbiplmiddle') ||
      norm.startsWith('jbiplring') ||
      norm.startsWith('jbipllittle')
    ) {
      if (norm.endsWith('1') || norm.endsWith('2') || norm.endsWith('3')) {
        leftFingers.push(obj);
      }
    } else if (norm === 'indexl' || norm === 'index2l') {
      leftFingers.push(obj);
    } else if (
      norm === 'mixamoriglefthandthumb1' ||
      norm === 'mixamoriglefthandthumb2' ||
      norm === 'lefthandthumb1' ||
      norm === 'lefthandthumb2' ||
      norm === 'thumbl' ||
      norm === 'thumb2l' ||
      norm === 'jbiplthumb1' ||
      norm === 'jbiplthumb2' ||
      norm === 'jbiplthumb3'
    ) {
      leftThumb.push(obj);
    }
  });

  const pick = (...candidates: string[]): THREE.Object3D | null => {
    for (const c of candidates) {
      const found = byNorm.get(normalizeBoneName(c));
      if (found) return found;
    }
    return null;
  };

  return {
    hips: pick('J_Bip_C_Hips', 'mixamorigHips', 'Hips'),
    spine: pick('J_Bip_C_Spine', 'mixamorigSpine', 'Torso', 'Spine'),
    spine1: pick('J_Bip_C_Chest', 'mixamorigSpine1', 'Spine1'),
    spine2: pick('J_Bip_C_UpperChest', 'mixamorigSpine2', 'Spine2'),
    neck: pick('J_Bip_C_Neck', 'mixamorigNeck', 'Neck'),
    head: pick('J_Bip_C_Head', 'mixamorigHead', 'Head'),
    rightShoulder: pick('J_Bip_R_Shoulder', 'mixamorigRightShoulder', 'RightShoulder', 'ShoulderR'),
    rightArm: pick('J_Bip_R_UpperArm', 'mixamorigRightArm', 'RightUpperArm', 'UpperArmR'),
    rightForeArm: pick('J_Bip_R_LowerArm', 'mixamorigRightForeArm', 'RightLowerArm', 'LowerArmR'),
    rightHand: pick('J_Bip_R_Hand', 'mixamorigRightHand', 'RightHand', 'Palm2R', 'HandR'),
    leftShoulder: pick('J_Bip_L_Shoulder', 'mixamorigLeftShoulder', 'LeftShoulder', 'ShoulderL'),
    leftArm: pick('J_Bip_L_UpperArm', 'mixamorigLeftArm', 'LeftUpperArm', 'UpperArmL'),
    leftForeArm: pick('J_Bip_L_LowerArm', 'mixamorigLeftForeArm', 'LeftLowerArm', 'LowerArmL'),
    leftHand: pick('J_Bip_L_Hand', 'mixamorigLeftHand', 'LeftHand', 'Palm2L', 'HandL'),
    leftUpLeg: pick('J_Bip_L_UpperLeg', 'mixamorigLeftUpLeg', 'LeftUpperLeg', 'UpperLegL'),
    leftLeg: pick('J_Bip_L_LowerLeg', 'mixamorigLeftLeg', 'LeftLowerLeg', 'LowerLegL'),
    leftFoot: pick('J_Bip_L_Foot', 'mixamorigLeftFoot', 'LeftFoot', 'FootL'),
    leftToeBase: pick('J_Bip_L_ToeBase', 'mixamorigLeftToeBase', 'LeftToes', 'ToeL'),
    rightUpLeg: pick('J_Bip_R_UpperLeg', 'mixamorigRightUpLeg', 'RightUpperLeg', 'UpperLegR'),
    rightLeg: pick('J_Bip_R_LowerLeg', 'mixamorigRightLeg', 'RightLowerLeg', 'LowerLegR'),
    rightFoot: pick('J_Bip_R_Foot', 'mixamorigRightFoot', 'RightFoot', 'FootR'),
    rightToeBase: pick('J_Bip_R_ToeBase', 'mixamorigRightToeBase', 'RightToes', 'ToeR'),
    rightFingers,
    rightThumb,
    leftFingers,
    leftThumb,
  };
}

// =========================================================================
// ANIME GACHA CEL-SHADING, STEPPED RIM-LIGHT & SKINNED INK OUTLINE HELPERS
// =========================================================================

let sharedAnimeGradientMap: THREE.DataTexture | null = null;

function getAnimeToonGradientMap(): THREE.DataTexture {
  if (sharedAnimeGradientMap) return sharedAnimeGradientMap;
  // Crisp anti-aliased ZZZ 3-band cel ramp (deep shadow 82 -> clean midtone 184 -> lit highlight 255)
  const width = 64;
  const data = new Uint8Array(width);
  for (let i = 0; i < width; i++) {
    const t = i / (width - 1);
    let val = 82;
    if (t >= 0.34 && t < 0.42) {
      const k = (t - 0.34) / 0.08;
      val = Math.round(82 + (184 - 82) * k);
    } else if (t >= 0.42 && t < 0.78) {
      val = 184;
    } else if (t >= 0.78 && t < 0.86) {
      const k = (t - 0.78) / 0.08;
      val = Math.round(184 + (255 - 184) * k);
    } else if (t >= 0.86) {
      val = 255;
    }
    data[i] = val;
  }
  const tex = new THREE.DataTexture(data, width, 1, THREE.RedFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedAnimeGradientMap = tex;
  return tex;
}

function createAnimeToonMaterial(opts: {
  color: number;
  emissive?: number;
  emissiveIntensity?: number;
  map?: THREE.Texture | null;
  rimColor?: number;
  rimStrength?: number;
  shadowTint?: number;
  specStrength?: number;
  side?: THREE.Side;
}): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: opts.color,
    gradientMap: getAnimeToonGradientMap(),
    map: opts.map ?? null,
    emissive: new THREE.Color(opts.emissive ?? 0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
  });

  const rimStrength = opts.rimStrength ?? 0.65;
  const rimColor = new THREE.Color(opts.rimColor ?? 0x2ef2ff);
  const shadowTint = new THREE.Color(opts.shadowTint ?? 0x675ba6);
  const specStrength = opts.specStrength ?? 0.34;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uAnimeRimColor = { value: rimColor };
    shader.uniforms.uAnimeRimStrength = { value: rimStrength };
    shader.uniforms.uZzzShadowTint = { value: shadowTint };
    shader.uniforms.uZzzSpecStrength = { value: specStrength };
    shader.fragmentShader =
      `uniform vec3 uAnimeRimColor;\nuniform float uAnimeRimStrength;\nuniform vec3 uZzzShadowTint;\nuniform float uZzzSpecStrength;\n` +
      shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 zzzN = normalize(vNormal);
      vec3 zzzV = normalize(vViewPosition);
      float zzzAlbedoLum = max(0.06, dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)));
      float zzzLightLum = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.299, 0.587, 0.114));
      float zzzShadowMask = 1.0 - smoothstep(0.32, 0.68, zzzLightLum / zzzAlbedoLum);
      vec3 zzzCoolShadow = diffuseColor.rgb * uZzzShadowTint * 0.62;
      outgoingLight = mix(outgoingLight, max(outgoingLight, zzzCoolShadow), zzzShadowMask * 0.72);

      // ZZZ stylized crisp anisotropic specular cut across upper torso, hair & armor ridges
      vec3 zzzHalf = normalize(normalize(vec3(0.38, 0.76, 0.52)) + zzzV);
      float zzzSpec = smoothstep(0.90, 0.945, max(0.0, dot(zzzN, zzzHalf)));
      outgoingLight += mix(vec3(1.0), uAnimeRimColor, 0.32) * zzzSpec * uZzzSpecStrength * (1.0 - zzzShadowMask * 0.75);

      // Key-light biased ZZZ directional Fresnel rim highlight
      float zzzNdv = clamp(dot(zzzN, zzzV), 0.0, 1.0);
      float zzzRimMask = smoothstep(0.58, 0.76, 1.0 - zzzNdv);
      float zzzRimBias = smoothstep(-0.32, 0.62, zzzN.y * 0.58 - zzzN.x * 0.32 + 0.34);
      outgoingLight += uAnimeRimColor * zzzRimMask * zzzRimBias * uAnimeRimStrength;

      #include <opaque_fragment>
      `,
    );
  };
  mat.customProgramCacheKey = () => `zzz_npr_cel_v2`;
  return mat;
}

function createAnimeOutlineMaterial(
  outlineLocalThickness: number,
  inkColorHex = 0x0a091c,
): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({
    color: 0x000000,
    emissive: new THREE.Color(inkColorHex),
    emissiveIntensity: 1.0,
    side: THREE.BackSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOutlineWidth = { value: outlineLocalThickness };
    shader.vertexShader =
      `uniform float uOutlineWidth;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `vec3 transformed = vec3( position ) + normalize( objectNormal ) * uOutlineWidth;`,
    );
  };
  mat.customProgramCacheKey = () => `anime_ink_outline_lambert_v2`;
  return mat;
}

const _tmpWorldScale = new THREE.Vector3();

function attachInkOutline(
  mesh: THREE.Mesh,
  worldThickness = 0.013,
  inkColorHex = 0x090818,
): void {
  if (!mesh.parent || !mesh.geometry) return;
  mesh.updateWorldMatrix(true, false);
  mesh.getWorldScale(_tmpWorldScale);
  const avgScale = Math.max(
    0.0005,
    (Math.abs(_tmpWorldScale.x) + Math.abs(_tmpWorldScale.y) + Math.abs(_tmpWorldScale.z)) / 3,
  );
  const localThickness = worldThickness / avgScale;
  const outlineMat = createAnimeOutlineMaterial(localThickness, inkColorHex);

  let outlineMesh: THREE.Mesh;
  if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
    const skinned = mesh as THREE.SkinnedMesh;
    const skOutline = new THREE.SkinnedMesh(skinned.geometry, outlineMat);
    skOutline.bind(skinned.skeleton, skinned.bindMatrix);
    outlineMesh = skOutline;
  } else {
    outlineMesh = new THREE.Mesh(mesh.geometry, outlineMat);
  }

  outlineMesh.name = `${mesh.name}_AnimeOutline`;
  outlineMesh.position.copy(mesh.position);
  outlineMesh.quaternion.copy(mesh.quaternion);
  outlineMesh.scale.copy(mesh.scale);
  outlineMesh.castShadow = false;
  outlineMesh.receiveShadow = false;
  outlineMesh.frustumCulled = false;
  outlineMesh.userData.isAnimeOutline = true;
  mesh.parent.add(outlineMesh);
}

/**
 * Creates a sculpted, cel-shaded anime Raikiri Katana with dark ink outlines,
 * luminous stepped energy edge, pommel tassel, and world-space trail markers.
 * Local space: origin = center of palm grip; +Y = along blade toward tip; +Z = cutting edge (ha).
 */
export function createRaikiriKatana(
  bladeColorHex = 0x2ef2ff,
  bladeScale = 1.0,
): {
  group: THREE.Group;
  hiltMarker: THREE.Object3D;
  lowerGripMarker: THREE.Object3D;
  tipMarker: THREE.Object3D;
} {
  const group = new THREE.Group();
  group.name = 'RaikiriKatana';
  group.scale.setScalar(bladeScale);

  // Cel-shaded diamond-wrapped tsuka hilt
  const hiltMat = createAnimeToonMaterial({
    color: 0x1a1e36,
    rimColor: bladeColorHex,
    rimStrength: 0.35,
  });
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.022, 0.3, 8), hiltMat);
  hilt.position.set(0, -0.04, 0);
  group.add(hilt);

  // Glowing anime wrap rings along hilt
  const wrapMat = new THREE.MeshBasicMaterial({ color: bladeColorHex });
  for (let i = 0; i < 4; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0045, 6, 12), wrapMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0, -0.14 + i * 0.065, 0);
    group.add(band);
  }

  // Royal gold pommel (kashira) & anime tassel cord
  const goldMat = createAnimeToonMaterial({
    color: 0xffd76a,
    emissive: 0x6b4700,
    emissiveIntensity: 0.25,
    rimColor: 0xffffff,
    rimStrength: 0.5,
  });
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.04, 8), goldMat);
  pommel.position.set(0, -0.2, 0);
  group.add(pommel);

  const tassel = new THREE.Mesh(
    new THREE.ConeGeometry(0.026, 0.16, 6),
    createAnimeToonMaterial({
      color: bladeColorHex,
      emissive: bladeColorHex,
      emissiveIntensity: 0.75,
      rimColor: 0xffffff,
      rimStrength: 0.6,
    }),
  );
  tassel.position.set(0, -0.29, -0.02);
  tassel.rotation.x = Math.PI + 0.22;
  group.add(tassel);

  // Stylized hexagonal anime handguard (tsuba)
  const guardMat = createAnimeToonMaterial({
    color: 0x252c48,
    emissive: bladeColorHex,
    emissiveIntensity: 0.65,
    rimColor: 0xffffff,
    rimStrength: 0.6,
  });
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.02, 6), guardMat);
  guard.position.set(0, 0.12, 0);
  group.add(guard);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.048, 0.042), goldMat);
  collar.position.set(0, 0.145, 0);
  group.add(collar);

  // Subtly curved cel-shaded anime katana blade + blazing stepped energy edge
  const steelMat = createAnimeToonMaterial({
    color: 0xf4f8ff,
    emissive: 0x2a3c5e,
    emissiveIntensity: 0.22,
    rimColor: 0xffffff,
    rimStrength: 0.9,
  });
  const edgeMat = new THREE.MeshBasicMaterial({ color: bladeColorHex });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x090818, side: THREE.BackSide });

  const segments = [
    { y: 0.34, z: 0.0, rotX: 0.0, len: 0.39 },
    { y: 0.72, z: -0.015, rotX: -0.065, len: 0.39 },
    { y: 1.09, z: -0.048, rotX: -0.125, len: 0.37 },
  ];

  for (const seg of segments) {
    const segGroup = new THREE.Group();
    segGroup.position.set(0, seg.y, seg.z);
    segGroup.rotation.x = seg.rotX;

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.016, seg.len, 0.032), steelMat);
    spine.position.set(0, 0, -0.008);
    segGroup.add(spine);

    const spineInk = new THREE.Mesh(new THREE.BoxGeometry(0.024, seg.len + 0.01, 0.04), inkMat);
    spineInk.position.set(0, 0, -0.008);
    segGroup.add(spineInk);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.012, seg.len + 0.015, 0.028), edgeMat);
    edge.position.set(0, 0, 0.016);
    segGroup.add(edge);

    group.add(segGroup);
  }

  // Razor kissaki point
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.18, 4), edgeMat);
  tip.position.set(0, 1.34, -0.084);
  tip.rotation.set(-0.16, Math.PI * 0.25, 0);
  group.add(tip);

  // Markers for live 3D anime ribbon trail sampling & two-handed lower-tsuka grip IK
  const hiltMarker = new THREE.Object3D();
  hiltMarker.position.set(0, 0.16, 0.018);
  group.add(hiltMarker);

  const lowerGripMarker = new THREE.Object3D();
  lowerGripMarker.position.set(0, -0.11, 0.01);
  group.add(lowerGripMarker);

  const tipMarker = new THREE.Object3D();
  tipMarker.position.set(0, 1.42, -0.085);
  group.add(tipMarker);

  return { group, hiltMarker, lowerGripMarker, tipMarker };
}

export interface BuiltOperativeWeapon {
  group: THREE.Group;
  hiltMarker: THREE.Object3D;
  lowerGripMarker: THREE.Object3D;
  tipMarker: THREE.Object3D;
  leftGroup?: THREE.Group;
  leftHiltMarker?: THREE.Object3D;
  leftTipMarker?: THREE.Object3D;
}

/**
 * Creates one of 6 bespoke cel-shaded operative weapons tailored to each character's fighting style.
 * Local space: origin = center of right palm grip; +Y = along blade/shaft toward tip; +Z = cutting edge.
 */
export function createOperativeWeapon(
  weaponType: WeaponType,
  bladeColorHex = 0x2ef2ff,
  bladeScale = 1.0,
): BuiltOperativeWeapon {
  if (weaponType === 'raikiri_katana') {
    return createRaikiriKatana(bladeColorHex, bladeScale);
  }

  const group = new THREE.Group();
  group.name = `Weapon_${weaponType}`;
  group.scale.setScalar(bladeScale);

  const inkMat = new THREE.MeshBasicMaterial({ color: 0x090818, side: THREE.BackSide });
  const edgeMat = new THREE.MeshBasicMaterial({ color: bladeColorHex });
  const steelMat = createAnimeToonMaterial({
    color: 0xf4f8ff,
    emissive: 0x2a3c5e,
    emissiveIntensity: 0.24,
    rimColor: 0xffffff,
    rimStrength: 0.9,
  });
  const darkMetalMat = createAnimeToonMaterial({
    color: 0x1b2138,
    emissive: bladeColorHex,
    emissiveIntensity: 0.28,
    rimColor: bladeColorHex,
    rimStrength: 0.55,
  });
  const goldMat = createAnimeToonMaterial({
    color: 0xffd76a,
    emissive: 0x6b4700,
    emissiveIntensity: 0.3,
    rimColor: 0xffffff,
    rimStrength: 0.6,
  });

  const hiltMarker = new THREE.Object3D();
  const lowerGripMarker = new THREE.Object3D();
  const tipMarker = new THREE.Object3D();

  if (weaponType === 'cyber_tachi') {
    // VITA-09: Long sleek angular Cyber-Tachi with twin swept wing-guard & floating cyan plasma rail
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.34, 0.036), darkMetalMat);
    hilt.position.set(0, -0.05, 0);
    group.add(hilt);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), edgeMat);
    pommel.scale.set(0.7, 1.4, 0.9);
    pommel.position.set(0, -0.25, 0);
    group.add(pommel);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.045, 0.12), darkMetalMat);
      wing.position.set(side * 0.026, 0.14, 0.01);
      wing.rotation.set(0.35, 0, side * -0.35);
      group.add(wing);
    }
    const coreGuard = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.095), edgeMat);
    coreGuard.position.set(0, 0.125, 0.005);
    group.add(coreGuard);

    // Split plasma-channel cyber blade
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.016, 1.24, 0.038), darkMetalMat);
    spine.position.set(0, 0.77, -0.012);
    group.add(spine);
    const spineInk = new THREE.Mesh(new THREE.BoxGeometry(0.024, 1.26, 0.048), inkMat);
    spineInk.position.copy(spine.position);
    group.add(spineInk);

    const plasmaEdge = new THREE.Mesh(new THREE.BoxGeometry(0.011, 1.3, 0.034), edgeMat);
    plasmaEdge.position.set(0, 0.80, 0.022);
    group.add(plasmaEdge);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.22, 4), edgeMat);
    tip.position.set(0, 1.54, 0.01);
    tip.rotation.set(0.08, Math.PI * 0.25, 0);
    group.add(tip);

    hiltMarker.position.set(0, 0.16, 0.022);
    lowerGripMarker.position.set(0, -0.14, 0.01);
    tipMarker.position.set(0, 1.64, 0.015);
    group.add(hiltMarker, lowerGripMarker, tipMarker);
    return { group, hiltMarker, lowerGripMarker, tipMarker };
  }

  if (weaponType === 'phantom_twin') {
    // SHIBU-X: Sleek Crimson Assassin Kodachi + Offhand Shadow Tanto Dagger!
    const buildPhantomBlade = (len: number, isOffhand: boolean) => {
      const g = new THREE.Group();
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.24, 8), darkMetalMat);
      hilt.position.set(0, -0.02, 0);
      g.add(hilt);

      // Swept crescent demon-fang tsuba
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.02, 0.115), edgeMat);
      guard.position.set(0, 0.11, 0.01);
      guard.rotation.x = 0.22;
      g.add(guard);

      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.014, len, 0.03), darkMetalMat);
      spine.position.set(0, 0.13 + len * 0.5, -0.008);
      spine.rotation.x = -0.05;
      g.add(spine);
      const spineInk = new THREE.Mesh(new THREE.BoxGeometry(0.022, len + 0.012, 0.04), inkMat);
      spineInk.position.copy(spine.position);
      spineInk.rotation.copy(spine.rotation);
      g.add(spineInk);

      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.01, len + 0.02, 0.026), edgeMat);
      edge.position.set(0, 0.14 + len * 0.5, 0.015);
      edge.rotation.x = -0.05;
      g.add(edge);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.16, 4), edgeMat);
      tip.position.set(0, 0.18 + len + 0.06, -0.02);
      tip.rotation.set(-0.12, Math.PI * 0.25, 0);
      g.add(tip);

      const hM = new THREE.Object3D();
      hM.position.set(0, 0.13, 0.016);
      const lM = new THREE.Object3D();
      lM.position.set(0, -0.09, 0.01);
      const tM = new THREE.Object3D();
      tM.position.set(0, 0.22 + len + 0.1, -0.02);
      g.add(hM, lM, tM);
      if (isOffhand) g.scale.setScalar(bladeScale);
      return { g, hM, lM, tM };
    };

    const main = buildPhantomBlade(0.86, false);
    group.add(main.g);
    const offhand = buildPhantomBlade(0.60, true);
    return {
      group,
      hiltMarker: main.hM,
      lowerGripMarker: main.lM,
      tipMarker: main.tM,
      leftGroup: offhand.g,
      leftHiltMarker: offhand.hM,
      leftTipMarker: offhand.tM,
    };
  }

  if (weaponType === 'seraph_halberd') {
    // FUMIRIYA: Ornate Seraphic Dawn Halberd / Winged Naginata Polearm
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 1.72, 10), goldMat);
    shaft.position.set(0, 0.36, 0);
    group.add(shaft);
    const shaftInk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.027, 1.74, 10), inkMat);
    shaftInk.position.copy(shaft.position);
    group.add(shaftInk);

    // Velvet grip bands along shaft
    for (const gy of [-0.36, 0.0, 0.55]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.16, 10), darkMetalMat);
      band.position.set(0, gy, 0);
      group.add(band);
    }

    // Bottom spear butt cap
    const buttCap = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.16, 6), edgeMat);
    buttCap.position.set(0, -0.56, 0);
    buttCap.rotation.x = Math.PI;
    group.add(buttCap);

    // Winged Seraphic collar guard at halberd head
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.18, 0.055), goldMat);
      wing.position.set(side * 0.055, 1.24, 0);
      wing.rotation.z = side * -0.62;
      group.add(wing);
    }
    const coreRing = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), edgeMat);
    coreRing.position.set(0, 1.24, 0.02);
    group.add(coreRing);

    // Crescent Dawn Halberd Axe-Blade (+Z cutting side)
    const crescent = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.42, 0.16), steelMat);
    crescent.position.set(0, 1.44, 0.075);
    crescent.rotation.x = 0.08;
    group.add(crescent);
    const crescentInk = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.44, 0.175), inkMat);
    crescentInk.position.copy(crescent.position);
    crescentInk.rotation.copy(crescent.rotation);
    group.add(crescentInk);

    const axeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.45, 0.046), edgeMat);
    axeEdge.position.set(0, 1.44, 0.155);
    axeEdge.rotation.x = 0.08;
    group.add(axeEdge);

    // Tall Seraphic Spearhead Point
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.42, 4), edgeMat);
    spear.position.set(0, 1.78, 0);
    spear.rotation.y = Math.PI * 0.25;
    group.add(spear);

    hiltMarker.position.set(0, 0.18, 0.02);
    lowerGripMarker.position.set(0, -0.22, 0.01); // Ergonomic shoulder-width polearm shaft grip
    tipMarker.position.set(0, 1.98, 0.04);
    group.add(hiltMarker, lowerGripMarker, tipMarker);
    return { group, hiltMarker, lowerGripMarker, tipMarker };
  }

  if (weaponType === 'sakura_odachi') {
    // VANGUARD-7: Broad Heavy Sakura Odachi Greatsword
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.46, 8), darkMetalMat);
    hilt.position.set(0, -0.1, 0);
    group.add(hilt);

    const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.055, 8), goldMat);
    pommel.position.set(0, -0.35, 0);
    group.add(pommel);

    // Twin sakura crossguard wings
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.22), goldMat);
    guard.position.set(0, 0.14, 0);
    group.add(guard);
    const guardInk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.044, 0.235), inkMat);
    guardInk.position.copy(guard.position);
    group.add(guardInk);

    // Broad greatsword blade
    const segs = [
      { y: 0.48, z: 0.0, rotX: 0.0, len: 0.66 },
      { y: 1.08, z: -0.024, rotX: -0.065, len: 0.62 },
    ];
    for (const seg of segs) {
      const sg = new THREE.Group();
      sg.position.set(0, seg.y, seg.z);
      sg.rotation.x = seg.rotX;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.024, seg.len, 0.088), steelMat);
      body.position.set(0, 0, -0.01);
      sg.add(body);
      const bInk = new THREE.Mesh(new THREE.BoxGeometry(0.034, seg.len + 0.014, 0.102), inkMat);
      bInk.position.copy(body.position);
      sg.add(bInk);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.016, seg.len + 0.016, 0.044), edgeMat);
      edge.position.set(0, 0, 0.042);
      sg.add(edge);
      group.add(sg);
    }

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.26, 4), edgeMat);
    tip.position.set(0, 1.48, -0.065);
    tip.rotation.set(-0.12, Math.PI * 0.25, 0);
    group.add(tip);

    hiltMarker.position.set(0, 0.18, 0.03);
    lowerGripMarker.position.set(0, -0.22, 0.012);
    tipMarker.position.set(0, 1.60, -0.06);
    group.add(hiltMarker, lowerGripMarker, tipMarker);
    return { group, hiltMarker, lowerGripMarker, tipMarker };
  }

  // KENSEI-BOT ('solar_kanabo'): Colossal Solar Reactor Kanabo Great-Mace
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.44, 8), darkMetalMat);
  handle.position.set(0, -0.06, 0);
  group.add(handle);

  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.05, 8), goldMat);
  guard.position.set(0, 0.17, 0);
  group.add(guard);

  const clubBody = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.052, 1.18, 8), darkMetalMat);
  clubBody.position.set(0, 0.78, 0);
  group.add(clubBody);
  const clubInk = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.062, 1.2, 8), inkMat);
  clubInk.position.copy(clubBody.position);
  group.add(clubInk);

  // Glowing reactor rings & impact studs along the Kanabo head
  for (let i = 0; i < 4; i++) {
    const ry = 0.36 + i * 0.26;
    const rRadius = 0.065 + i * 0.012;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rRadius, 0.012, 6, 12), edgeMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, ry, 0);
    group.add(ring);

    for (let s = 0; s < 4; s++) {
      const ang = (s * Math.PI) / 2 + (i % 2) * 0.4;
      const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), goldMat);
      stud.position.set(Math.cos(ang) * (rRadius + 0.018), ry + 0.1, Math.sin(ang) * (rRadius + 0.018));
      group.add(stud);
    }
  }

  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), edgeMat);
  crown.scale.set(0.95, 1.4, 0.95);
  crown.position.set(0, 1.44, 0);
  group.add(crown);

  hiltMarker.position.set(0, 0.2, 0.025);
  lowerGripMarker.position.set(0, -0.18, 0.012);
  tipMarker.position.set(0, 1.54, 0);
  group.add(hiltMarker, lowerGripMarker, tipMarker);
  return { group, hiltMarker, lowerGripMarker, tipMarker };
}

/**
 * Creates a cel-shaded cyber-katana scabbard (saya) or weapon holster tailored per weapon type.
 */
function createKatanaScabbard(
  accentHex: number,
  weaponType: WeaponType = 'raikiri_katana',
): { group: THREE.Group; gripMarker: THREE.Object3D } {
  const saya = new THREE.Group();
  saya.name = 'KatanaSaya';
  const gripMarker = new THREE.Object3D();
  gripMarker.name = 'SayaGripMarker';

  const bodyMat = createAnimeToonMaterial({
    color: 0x1e2542,
    rimColor: accentHex,
    rimStrength: 0.62,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: accentHex });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x060913, side: THREE.BackSide });

  if (weaponType === 'phantom_twin') {
    // Sasuke Uchiha single sleek horizontal lower-back Chokuto scabbard (saya) + crimson sageo collar
    const len = 0.96;
    const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, len, 10), bodyMat);
    saya.add(sheath);
    const sheathInk = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, len + 0.016, 10), inkMat);
    saya.add(sheathInk);

    const koiguchi = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.026, 0.06, 10), glowMat);
    koiguchi.position.y = len * 0.47;
    saya.add(koiguchi);

    const sageoRing = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.008, 6, 12), glowMat);
    sageoRing.rotation.x = Math.PI * 0.5;
    sageoRing.position.y = len * 0.28;
    saya.add(sageoRing);

    const kojiri = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.017, 0.05, 10), glowMat);
    kojiri.position.y = -len * 0.48;
    saya.add(kojiri);

    gripMarker.position.set(0, len * 0.44, 0.02);
    saya.add(gripMarker);
    return { group: saya, gripMarker };
  }

  if (weaponType === 'seraph_halberd') {
    // Angelic dorsal wing-mount crest instead of a sword scabbard
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.56, 0.14), bodyMat);
      wing.position.set(side * 0.22, 0.08, -0.02);
      wing.rotation.set(0.18, side * -0.24, side * -0.52);
      saya.add(wing);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.5, 0.045), glowMat);
      trim.position.set(side * 0.23, 0.08, 0.03);
      trim.rotation.copy(wing.rotation);
      saya.add(trim);
    }
    gripMarker.position.set(0, 0.08, 0.02);
    saya.add(gripMarker);
    return { group: saya, gripMarker };
  }

  const len = weaponType === 'sakura_odachi' ? 1.24 : weaponType === 'cyber_tachi' ? 1.14 : 1.06;
  const width = weaponType === 'sakura_odachi' ? 0.054 : 0.04;
  const sheath = new THREE.Mesh(new THREE.BoxGeometry(width, len, 0.058), bodyMat);
  saya.add(sheath);
  const sheathInk = new THREE.Mesh(new THREE.BoxGeometry(width + 0.014, len + 0.02, 0.072), inkMat);
  saya.add(sheathInk);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.01, 0.07, 0.07), glowMat);
  mouth.position.set(0, len * 0.47, 0);
  saya.add(mouth);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.016, len * 0.74, 0.064), glowMat);
  stripe.position.set(0, -0.02, 0);
  saya.add(stripe);

  gripMarker.position.set(0.015, len * 0.43, 0.02);
  saya.add(gripMarker);
  return { group: saya, gripMarker };
}

/**
 * Creates 5-Star Gacha Hero flowing dual scarf / haori energy ribbons
 * (two articulated 4-segment tapered cel-shaded tails with bold ink borders).
 */
function createGachaScarfRibbons(
  primaryHex: number,
  accentHex: number,
): { group: THREE.Group; chains: THREE.Object3D[][] } {
  const group = new THREE.Group();
  group.name = 'GachaScarfRibbons';

  const collarMat = createAnimeToonMaterial({
    color: primaryHex,
    emissive: accentHex,
    emissiveIntensity: 0.25,
    rimColor: 0xffffff,
    rimStrength: 0.75,
  });
  const ribbonMat = createAnimeToonMaterial({
    color: primaryHex,
    emissive: accentHex,
    emissiveIntensity: 0.45,
    rimColor: 0xffffff,
    rimStrength: 0.85,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshBasicMaterial({ color: accentHex, side: THREE.DoubleSide });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x090818, side: THREE.BackSide });

  // Stylized anime neck scarf wrap collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.048, 8, 18), collarMat);
  collar.rotation.x = Math.PI * 0.52;
  collar.position.set(0, 0.04, 0.02);
  group.add(collar);
  const collarInk = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.058, 8, 18), inkMat);
  collarInk.rotation.copy(collar.rotation);
  collarInk.position.copy(collar.position);
  group.add(collarInk);

  const chains: THREE.Object3D[][] = [];
  for (const side of [-1, 1]) {
    const chain: THREE.Object3D[] = [];
    let parent: THREE.Object3D = group;
    const widths = [0.16, 0.145, 0.115, 0.075];
    const segLen = 0.28;

    for (let s = 0; s < widths.length; s++) {
      const pivot = new THREE.Group();
      if (s === 0) {
        pivot.position.set(side * 0.12, 0.02, -0.14);
        pivot.rotation.set(0.32, side * 0.16, side * 0.14);
      } else {
        pivot.position.set(0, -segLen * 0.92, -0.02);
      }

      const w = widths[s];
      const segMesh = new THREE.Mesh(new THREE.BoxGeometry(w, segLen, 0.018), ribbonMat);
      segMesh.position.set(0, -segLen * 0.5, 0);
      pivot.add(segMesh);

      const segInk = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, segLen + 0.014, 0.026), inkMat);
      segInk.position.set(0, -segLen * 0.5, 0);
      pivot.add(segInk);

      // Glowing anime energy trim stripe down the center of each ribbon tail
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, segLen + 0.005, 0.022), trimMat);
      stripe.position.set(0, -segLen * 0.5, 0);
      pivot.add(stripe);

      parent.add(pivot);
      chain.push(pivot);
      parent = pivot;
    }
    chains.push(chain);
  }

  return { group, chains };
}

/**
 * Creates a floating, rotating 5-Star Gacha Celestial Halo Sigil behind the shoulders
 * (thin luminous ring + 4 cardinal anime diamond stars).
 */
function createGachaHaloSigil(accentHex: number, secondaryHex: number): THREE.Group {
  const halo = new THREE.Group();
  halo.name = 'GachaHaloSigil';

  const ringMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.85,
  });
  const starMat = new THREE.MeshBasicMaterial({
    color: secondaryHex,
    transparent: true,
    opacity: 0.95,
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.012, 6, 32), ringMat);
  halo.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.008, 6, 6), starMat);
  halo.add(innerRing);

  // 4 iconic 5-star gacha diamond glints on cardinal compass points
  const diamondGeo = new THREE.OctahedronGeometry(0.055, 0);
  diamondGeo.scale(0.45, 1.45, 0.45);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const star = new THREE.Mesh(diamondGeo, i % 2 === 0 ? starMat : ringMat);
    star.position.set(Math.cos(ang) * 0.46, Math.sin(ang) * 0.46, 0);
    star.rotation.z = ang - Math.PI * 0.5;
    halo.add(star);
  }

  return halo;
}

/**
 * Creates sculpted anime gacha headpiece crests (Cyber-Kitsune ear-fins for RAIKIRI-01,
 * Sakura Valkyrie wing-crown for VANGUARD-7) with cel-shading and dark ink outlines.
 */
function createGachaHeadCrest(
  palette: 'cyber_cyan' | 'vanguard_crimson' | 'kensei_gold',
  accentHex: number,
): THREE.Group {
  const crest = new THREE.Group();
  crest.name = 'GachaHeadCrest';

  const shellHex =
    palette === 'vanguard_crimson' ? 0xfff0f7 : palette === 'kensei_gold' ? 0xffd75e : 0xedf6ff;
  const hairHex =
    palette === 'vanguard_crimson' ? 0xff5eb4 : palette === 'kensei_gold' ? 0xffd75e : 0xdbeeff;
  const shellMat = createAnimeToonMaterial({
    color: shellHex,
    emissive: accentHex,
    emissiveIntensity: 0.22,
    rimColor: 0xffffff,
    rimStrength: 0.85,
  });
  const hairMat = createAnimeToonMaterial({
    color: hairHex,
    emissive: accentHex,
    emissiveIntensity: 0.3,
    rimColor: 0xffffff,
    rimStrength: 0.9,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: accentHex });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x090818, side: THREE.BackSide });

  // 1. Sleek Anime Cyber-Samurai Glowing Visor Mask clearly seated across the eyes
  const visorGeo = new THREE.CylinderGeometry(0.156, 0.148, 0.064, 16, 1, true, -Math.PI * 0.34, Math.PI * 0.68);
  const visor = new THREE.Mesh(visorGeo, glowMat);
  visor.position.set(0, 0.02, 0.036);
  crest.add(visor);

  const visorFrameGeo = new THREE.CylinderGeometry(0.162, 0.154, 0.08, 16, 1, true, -Math.PI * 0.37, Math.PI * 0.74);
  const visorFrame = new THREE.Mesh(visorFrameGeo, inkMat);
  visorFrame.position.copy(visor.position);
  crest.add(visorFrame);

  // 2. Sculpted Cel-Shaded Swept Anime Hair Spikes (back-swept crown + side bangs)
  const spikeSpecs: Array<[number, number, number, number, number, number, number, number]> = [
    // [x, y, z, rx, ry, rz, radius, height]
    [0, 0.14, -0.05, -0.78, 0, 0, 0.065, 0.32],
    [-0.075, 0.125, -0.06, -0.82, -0.25, 0.34, 0.056, 0.29],
    [0.075, 0.125, -0.06, -0.82, 0.25, -0.34, 0.056, 0.29],
    [-0.105, 0.06, -0.07, -1.02, -0.35, 0.48, 0.048, 0.26],
    [0.105, 0.06, -0.07, -1.02, 0.35, -0.48, 0.048, 0.26],
    // Side anime framing bangs
    [-0.115, 0.02, 0.055, 0.45, 0.18, 0.24, 0.036, 0.2],
    [0.115, 0.02, 0.055, 0.45, -0.18, -0.24, 0.036, 0.2],
  ];
  for (const [sx, sy, sz, rx, ry, rz, rad, h] of spikeSpecs) {
    const spGeo = new THREE.ConeGeometry(rad, h, 5);
    spGeo.scale(0.82, 1.0, 1.12);
    const sp = new THREE.Mesh(spGeo, hairMat);
    sp.position.set(sx, sy, sz);
    sp.rotation.set(rx, ry, rz);
    crest.add(sp);

    const spInk = new THREE.Mesh(spGeo, inkMat);
    spInk.position.copy(sp.position);
    spInk.rotation.copy(sp.rotation);
    spInk.scale.set(1.2, 1.06, 1.2);
    crest.add(spInk);
  }

  // 3. Swept Cyber-Kitsune Ear-Fins / Sakura Valkyrie Wing-Crown
  for (const side of [-1, 1]) {
    const finGroup = new THREE.Group();
    if (palette === 'vanguard_crimson') {
      finGroup.position.set(side * 0.145, 0.09, -0.02);
      finGroup.rotation.set(-0.35, side * -0.25, side * -0.68);
    } else {
      finGroup.position.set(side * 0.115, 0.145, -0.01);
      finGroup.rotation.set(-0.28, side * -0.18, side * -0.34);
    }

    const finGeo = new THREE.ConeGeometry(0.054, 0.3, 4);
    finGeo.scale(0.52, 1.0, 1.15);
    const fin = new THREE.Mesh(finGeo, shellMat);
    fin.position.set(0, 0.13, 0);
    finGroup.add(fin);

    const finInk = new THREE.Mesh(finGeo, inkMat);
    finInk.position.copy(fin.position);
    finInk.scale.set(1.24, 1.08, 1.24);
    finGroup.add(finInk);

    const innerGlow = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.2, 4), glowMat);
    innerGlow.position.set(0, 0.11, 0.025);
    finGroup.add(innerGlow);

    crest.add(finGroup);
  }

  // 4. Luminous 4-point forehead gacha star emblem
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), glowMat);
  gem.scale.set(0.65, 1.25, 0.45);
  gem.position.set(0, 0.085, 0.15);
  crest.add(gem);

  return crest;
}

/**
 * Creates sleek cel-shaded anime cyber-samurai shoulder pauldrons with ink contours & glowing energy strips.
 */
function createGachaPauldrons(primaryHex: number, accentHex: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'GachaPauldrons';

  const armorMat = createAnimeToonMaterial({
    color: primaryHex,
    emissive: accentHex,
    emissiveIntensity: 0.24,
    rimColor: 0xffffff,
    rimStrength: 0.9,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: accentHex });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x090818, side: THREE.BackSide });

  for (const side of [-1, 1]) {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * 0.27, 0.04, 0.0);
    pGroup.rotation.set(0.08, 0, side * -0.46);

    const plateGeo = new THREE.BoxGeometry(0.24, 0.055, 0.22);
    const plate = new THREE.Mesh(plateGeo, armorMat);
    pGroup.add(plate);

    const plateInk = new THREE.Mesh(new THREE.BoxGeometry(0.262, 0.072, 0.242), inkMat);
    pGroup.add(plateInk);

    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.022, 0.045), glowMat);
    vent.position.set(0, 0.026, 0.04);
    pGroup.add(vent);

    group.add(pGroup);
  }

  // High-contrast cel-shaded anime cyber-cuirass chestplate & glowing core diamond
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.08), armorMat);
  chestPlate.position.set(0, -0.14, 0.135);
  chestPlate.rotation.x = 0.08;
  group.add(chestPlate);

  const chestInk = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.262, 0.098), inkMat);
  chestInk.position.copy(chestPlate.position);
  chestInk.rotation.copy(chestPlate.rotation);
  group.add(chestInk);

  const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), glowMat);
  coreGem.scale.set(0.85, 1.3, 0.45);
  coreGem.position.set(0, -0.13, 0.185);
  group.add(coreGem);

  // Stylized samurai waist obi-sash band for iconic gacha torso silhouette contrast
  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.12, 14), armorMat);
  obi.position.set(0, -0.37, 0.01);
  group.add(obi);

  const obiInk = new THREE.Mesh(new THREE.CylinderGeometry(0.208, 0.218, 0.136, 14), inkMat);
  obiInk.position.copy(obi.position);
  group.add(obiInk);

  const obiTrim = new THREE.Mesh(new THREE.TorusGeometry(0.202, 0.014, 6, 18), glowMat);
  obiTrim.rotation.x = Math.PI * 0.5;
  obiTrim.position.set(0, -0.37, 0.01);
  group.add(obiTrim);

  return group;
}

export class ModelCatalog {
  private readonly loader = new GLTFLoader();
  private readonly vrmLoader = new GLTFLoader();
  private readonly cache = new Map<ModelKey, GLTF>();
  private readonly weaponCache = new Map<WeaponModelKey, GLTF>();
  private readonly vrmCache = new Map<VrmKey, VRM>();
  private readonly vrmLoadPromises = new Map<VrmKey, Promise<VRM | null>>();
  private readonly vrmRestPoses = new Map<VrmKey, { bones: THREE.Object3D[]; quats: THREE.Quaternion[] }>();
  private readonly vrmAttachments = new Map<VrmKey, THREE.Object3D[]>();
  private loadPromise: Promise<void> | null = null;
  private completedCount = 0;
  private lastLabel = 'Initializing 3D GLB assets…';
  private readonly progressListeners = new Set<(ratio: number, label: string) => void>();

  constructor() {
    this.vrmLoader.register((parser) => new VRMLoaderPlugin(parser));
  }

  private loadGlbUrl(url: string): Promise<GLTF> {
    return new Promise<GLTF>((resolve, reject) => {
      this.loader.load(url, resolve, undefined, reject);
    });
  }

  private loadVrmUrl(url: string): Promise<GLTF> {
    return new Promise<GLTF>((resolve, reject) => {
      this.vrmLoader.load(url, resolve, undefined, reject);
    });
  }

  hasVrm(key: VrmKey): boolean {
    return this.vrmCache.has(key);
  }

  async loadVrm(key: VrmKey): Promise<VRM | null> {
    const cached = this.vrmCache.get(key);
    if (cached) return cached;

    const pending = this.vrmLoadPromises.get(key);
    if (pending) return pending;

    const task = (async (): Promise<VRM | null> => {
      let gltf: GLTF | null = null;
      try {
        gltf = await this.loadVrmUrl(VRM_PATHS[key]);
      } catch (localErr) {
        try {
          gltf = await this.loadVrmUrl(VRM_FALLBACK_URLS[key]);
        } catch (fallbackErr) {
          console.warn(`[ModelCatalog] Failed to load VRM ${key}:`, localErr, fallbackErr);
          return null;
        }
      }

      const vrm = (gltf.userData as { vrm?: VRM } | undefined)?.vrm;
      if (!vrm) return null;

      VRMUtils.rotateVRM0(vrm);
      vrm.scene.updateMatrixWorld(true);

      // Capture clean bind-pose quaternions for every bone before any combat posing
      const restBones: THREE.Object3D[] = [];
      const restQuats: THREE.Quaternion[] = [];
      vrm.scene.traverse((obj) => {
        if ((obj as THREE.Bone).isBone || obj.type === 'Bone' || obj.name.startsWith('J_Bip_')) {
          restBones.push(obj);
          restQuats.push(obj.quaternion.clone());
        }
      });

      this.vrmRestPoses.set(key, { bones: restBones, quats: restQuats });
      this.vrmAttachments.set(key, []);
      this.vrmCache.set(key, vrm);
      return vrm;
    })();

    this.vrmLoadPromises.set(key, task);
    const result = await task;
    if (!result) {
      this.vrmLoadPromises.delete(key);
    }
    return result;
  }

  async loadAll(
    onProgress?: (ratio: number, label: string) => void,
  ): Promise<void> {
    const keys = Object.keys(MODEL_PATHS) as ModelKey[];
    const weaponKeys = Object.keys(WEAPON_PATHS) as WeaponModelKey[];
    const totalCount = keys.length + weaponKeys.length;

    if (onProgress) {
      if (this.completedCount >= totalCount && this.loadPromise) {
        onProgress(1, 'All 3D GLB assets ready');
      } else {
        this.progressListeners.add(onProgress);
        if (this.completedCount > 0) {
          onProgress(this.completedCount / totalCount, this.lastLabel);
        }
      }
    }

    if (this.loadPromise) {
      await this.loadPromise;
      if (onProgress) this.progressListeners.delete(onProgress);
      return;
    }

    this.completedCount = 0;

    const modelTasks = keys.map(async (key) => {
      const localUrl = MODEL_PATHS[key];
      try {
        const gltf = await this.loadGlbUrl(localUrl);
        this.cache.set(key, gltf);
      } catch (localErr) {
        const fallbackUrl = MODEL_FALLBACK_URLS[key];
        try {
          const gltf = await this.loadGlbUrl(fallbackUrl);
          this.cache.set(key, gltf);
        } catch (fallbackErr) {
          console.warn(
            `[ModelCatalog] Failed to load ${key} (${localUrl} & fallback):`,
            localErr,
            fallbackErr,
          );
        }
      } finally {
        this.completedCount += 1;
        this.lastLabel = MODEL_LABELS[key];
        const ratio = this.completedCount / totalCount;
        for (const listener of this.progressListeners) {
          listener(ratio, this.lastLabel);
        }
      }
    });

    const weaponTasks = weaponKeys.map(async (wKey) => {
      const wUrl = WEAPON_PATHS[wKey];
      try {
        const gltf = await this.loadGlbUrl(wUrl);
        this.weaponCache.set(wKey, gltf);
      } catch (err) {
        console.warn(`[ModelCatalog] Failed to load custom weapon GLB ${wKey} (${wUrl}):`, err);
      } finally {
        this.completedCount += 1;
        this.lastLabel = WEAPON_LABELS[wKey];
        const ratio = this.completedCount / totalCount;
        for (const listener of this.progressListeners) {
          listener(ratio, this.lastLabel);
        }
      }
    });

    this.loadPromise = Promise.all([...modelTasks, ...weaponTasks]).then(() => {
      this.progressListeners.clear();
    });

    await this.loadPromise;
  }

  has(key: ModelKey): boolean {
    return this.cache.has(key);
  }

  /**
   * Builds a custom high-fidelity GLB operative weapon aligned cleanly into canonical hand coordinates:
   * - Grip pivot (primary right palm) at (0, 0, 0)
   * - Blade/shaft pointing along +Y, cutting edge / curve belly facing +Z, flat thickness on X
   * - Exact hiltMarker, lowerGripMarker (for two-handed clasps), and tipMarker (for blade trail ribbons)
   */
  buildOperativeWeapon(
    weaponType: WeaponType,
    bladeColorHex: number,
    bladeScale = 1.0,
  ): {
    group: THREE.Group;
    hiltMarker: THREE.Object3D;
    lowerGripMarker: THREE.Object3D;
    midGripMarker: THREE.Object3D;
    tipMarker: THREE.Object3D;
    leftGroup?: THREE.Group;
    leftHiltMarker?: THREE.Object3D;
    leftTipMarker?: THREE.Object3D;
  } {
    const wKey = WEAPON_TYPE_TO_KEY[weaponType] ?? 'mistsplitter';
    const gltf = this.weaponCache.get(wKey);
    if (!gltf) {
      const fb = createOperativeWeapon(weaponType, bladeColorHex, bladeScale);
      const midGripMarker = new THREE.Object3D();
      midGripMarker.position.set(0, weaponType === 'seraph_halberd' ? 0.34 * bladeScale : 0.04 * bladeScale, 0);
      fb.group.add(midGripMarker);
      return { ...fb, midGripMarker };
    }

    const spec = WEAPON_ALIGN_SPECS[wKey];
    const group = new THREE.Group();
    group.name = `CustomWeapon_${wKey}`;

    const clone = gltf.scene.clone(true);
    const accentColor = new THREE.Color(bladeColorHex);
    const weaponMeshes: THREE.Mesh[] = [];

    clone.traverse((child) => {
      if ((child as THREE.Light).isLight || (child as THREE.Camera).isCamera) {
        child.visible = false;
        return;
      }
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.frustumCulled = false;
        mesh.castShadow = true;
        weaponMeshes.push(mesh);
        const srcMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const clonedMats = srcMats.map((m) => {
          if (!m) return m;
          const cm = m.clone();
          if ((cm as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const std = cm as THREE.MeshStandardMaterial;
            std.envMapIntensity = 1.65;
            if (std.metalness > 0.3) {
              std.roughness = Math.min(std.roughness, 0.38);
            }
            if (std.emissiveIntensity < 0.28) {
              std.emissive.lerp(accentColor, 0.16);
              std.emissiveIntensity = Math.max(std.emissiveIntensity, 0.14);
            }
          }
          return cm;
        });
        mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
      }
    });

    // Align raw mesh basis -> canonical hand frame (+X thickness, +Y tip, +Z edge)
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(...spec.rawToX),
      new THREE.Vector3(...spec.rawToY),
      new THREE.Vector3(...spec.rawToZ),
    );
    const rotQuat = new THREE.Quaternion().setFromRotationMatrix(basis.transpose());

    const pivotHolder = new THREE.Group();
    pivotHolder.add(clone);
    clone.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(clone);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const rawMaxSpan = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
    const finalScale = (spec.targetLength / rawMaxSpan) * bladeScale;

    clone.quaternion.copy(rotQuat);
    clone.scale.setScalar(finalScale);
    const gripOffset = new THREE.Vector3(...spec.rawGrip)
      .applyQuaternion(rotQuat)
      .multiplyScalar(finalScale);
    clone.position.copy(gripOffset).negate();

    pivotHolder.updateMatrixWorld(true);
    const orientedBox = new THREE.Box3().setFromObject(pivotHolder);
    group.add(pivotHolder);

    // Subtle crisp comic ink rim around solid weapon silhouettes (ZZZ stylized gear read)
    for (const wMesh of weaponMeshes) {
      const m0 = Array.isArray(wMesh.material) ? wMesh.material[0] : wMesh.material;
      if (m0 && !(m0 as THREE.MeshStandardMaterial).transparent) {
        attachInkOutline(wMesh, 0.0045, 0x060913);
      }
    }

    const hiltMarker = new THREE.Object3D();
    hiltMarker.position.set(0, 0, 0);
    group.add(hiltMarker);

    const lowerGripMarker = new THREE.Object3D();
    const minY = Number.isFinite(orientedBox.min.y) ? orientedBox.min.y : -0.18;
    lowerGripMarker.position.set(0, Math.max(minY + 0.035, -0.16 * bladeScale), 0);
    group.add(lowerGripMarker);

    const midGripMarker = new THREE.Object3D();
    const maxY = Number.isFinite(orientedBox.max.y) ? orientedBox.max.y : spec.targetLength * 0.82;
    midGripMarker.position.set(
      0,
      weaponType === 'seraph_halberd' ? Math.max(minY + 0.14, -0.34 * bladeScale) : 0.03 * bladeScale,
      0,
    );
    group.add(midGripMarker);

    const tipMarker = new THREE.Object3D();
    tipMarker.position.set(0, Math.max(0.45, maxY - 0.025), 0);
    group.add(tipMarker);

    return {
      group,
      hiltMarker,
      lowerGripMarker,
      midGripMarker,
      tipMarker,
    };
  }

  spawnProp(
    key: 'barrel' | 'hextile' | 'target',
    targetSize: number,
    castShadow: boolean,
    accentHex?: string,
  ): THREE.Group {
    const root = new THREE.Group();
    const gltf = this.cache.get(key);
    if (!gltf) {
      return root;
    }

    const clone = gltf.scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);

    const refDim =
      key === 'hextile'
        ? Math.max(size.x, size.z, 0.001)
        : Math.max(size.y, 0.001);
    const scale = targetSize / refDim;
    clone.scale.setScalar(scale);

    clone.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(clone);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    clone.position.x -= scaledCenter.x;
    clone.position.z -= scaledCenter.z;
    clone.position.y -= scaledBox.min.y;

    const accentColor = accentHex ? new THREE.Color(accentHex) : new THREE.Color(0x22e5ff);

    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const mats = Array.isArray(mesh.material)
            ? mesh.material.map((m) => m.clone())
            : [mesh.material.clone()];
          for (let i = 0; i < mats.length; i++) {
            const mat = mats[i];
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.envMapIntensity = 1.1;
              if (key === 'hextile') {
                const n = (mat.name + ' ' + mesh.name).toLowerCase();
                if (n.includes('rim') || n.includes('border') || i > 0) {
                  mat.color.setHex(0x16243d);
                  mat.emissive.copy(accentColor);
                  mat.emissiveIntensity = 0.55;
                  mat.roughness = 0.3;
                  mat.metalness = 0.8;
                } else {
                  mat.color.setHex(0x151a2e);
                  mat.emissive.copy(accentColor);
                  mat.emissiveIntensity = 0.14;
                  mat.roughness = 0.42;
                  mat.metalness = 0.68;
                }
              }
            }
          }
          mesh.material = Array.isArray(mesh.material) ? mats : mats[0];
        }
      }
    });

    root.add(clone);
    return root;
  }

  spawnActor(
    key:
      | 'xbot'
      | 'soldier'
      | 'robot'
      | 'helmet'
      | 'brainstem'
      | 'char_raikiri'
      | 'char_kaze_rival'
      | 'char_shibu'
      | 'char_vanguard'
      | 'char_fumiriya'
      | 'char_kensei_mech'
      | 'char_spirit_drone',
    opts: {
      targetHeight: number;
      tintHex?: number;
      emissiveHex?: number;
      emissiveIntensity?: number;
      attachKatana?: boolean;
      weaponType?: WeaponType;
      bladeColorHex?: number;
      bladeScale?: number;
      armorPalette?: 'cyber_cyan' | 'vanguard_crimson' | 'kensei_gold';
      castShadow: boolean;
      bossVariant?: 'sentinel' | 'titan' | 'overlord';
      skipEtherealHalo?: boolean;
    },
  ): SpawnedActorModel {
    const root = new THREE.Group();
    const gltf = this.cache.get(key);
    const emptyBones: ActorRigBones = {
      hips: null,
      spine: null,
      spine1: null,
      spine2: null,
      neck: null,
      head: null,
      rightShoulder: null,
      rightArm: null,
      rightForeArm: null,
      rightHand: null,
      leftShoulder: null,
      leftArm: null,
      leftForeArm: null,
      leftHand: null,
      leftUpLeg: null,
      leftLeg: null,
      leftFoot: null,
      leftToeBase: null,
      rightUpLeg: null,
      rightLeg: null,
      rightFoot: null,
      rightToeBase: null,
      rightFingers: [],
      rightThumb: [],
      leftFingers: [],
      leftThumb: [],
    };

    const createEmptyPoseState = (): ActorPoseBlendState => ({
      initialized: false,
      prevMode: 'idle',
      prevAttackKey: '',
      modeAge: 0,
      transitionAge: 0,
      transitionDuration: 0.16,
      wasSpinning: false,
      smoothedVisualY: 0,
      visualYVel: 0,
      smoothedBodyYaw: 0,
      bodyYawVel: 0,
      smoothedGripFlip: 0,
      gripFlipVel: 0,
      smoothedComX: 0,
      comXVel: 0,
      smoothedComZ: 0,
      comZVel: 0,
      smoothedFootFix: 0,
      smoothedRCurl: 0.94,
      smoothedLCurl: 0.36,
      prevWorldPos: new THREE.Vector3(),
      prevWorldYaw: 0,
      worldTrackInit: false,
      blinkTimer: 2.2 + Math.random() * 1.8,
      blinkPhase: -1,
      prevBladeTarget: new THREE.Vector3(0, 0, 1),
      hasPrevBladeTarget: false,
      stridePhase: 0,
      smoothedRunFreq: 8.4,
      scarfPhase: 0,
      scarfFreq: 4.2,
      scarfLift: 0.28,
      scarfAmp: 0.14,
      boneList: [],
      prevQuats: [],
      isLegBone: [],
      isDistalArmBone: [],
    });

    if (!gltf) {
      const fallback = new THREE.Group();
      root.add(fallback);
      return {
        root,
        visual: fallback,
        baseVisualY: 0,
        rigKind: 'other',
        bones: emptyBones,
        poseState: createEmptyPoseState(),
        vrm: null,
        springBones: [],
        faceMorphMesh: null,
        faceBsBlink: -1,
        faceBsAngry: -1,
        faceBsShout: -1,
        restFootMinY: 0,
        hasRestFootMin: false,
        restPoseBones: [],
        restPoseQuats: [],
        mixer: null,
        actions: new Map(),
        currentAction: null,
        materials: [],
        baseEmissive: [],
        baseEmissiveIntensity: [],
        weaponAnchor: null,
        katana: null,
        katanaHiltMarker: null,
        katanaLowerGripMarker: null,
        katanaMidGripMarker: null,
        katanaTipMarker: null,
        leftWeaponAnchor: null,
        leftKatana: null,
        leftKatanaHiltMarker: null,
        leftKatanaTipMarker: null,
        saya: null,
        sayaGripMarker: null,
        sayaBasePos: new THREE.Vector3(),
        sayaBaseRot: new THREE.Euler(),
        scarfChains: [],
        haloGroup: null,
      };
    }

    const clone = SkeletonUtils.clone(gltf.scene);

    // Normalize facing direction so every model faces +Z
    const isVrmChar =
      key === 'char_raikiri' ||
      key === 'char_kaze_rival' ||
      key === 'char_shibu' ||
      key === 'char_vanguard' ||
      key === 'char_fumiriya';
    const orientationHolder = new THREE.Group();
    orientationHolder.add(clone);
    if (key === 'soldier' || isVrmChar) {
      clone.rotation.y = Math.PI;
    }

    orientationHolder.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(orientationHolder);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const h = Math.max(rawSize.y, 0.001);
    const scale = opts.targetHeight / h;
    orientationHolder.scale.setScalar(scale);

    orientationHolder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(orientationHolder);
    const center = new THREE.Vector3();
    box.getCenter(center);
    orientationHolder.position.x -= center.x;
    orientationHolder.position.z -= center.z;
    orientationHolder.position.y -= box.min.y;

    const materials: Array<THREE.MeshStandardMaterial | THREE.MeshToonMaterial> = [];
    const baseEmissive: THREE.Color[] = [];
    const baseEmissiveIntensity: number[] = [];

    const tintColor = opts.tintHex !== undefined ? new THREE.Color(opts.tintHex) : null;
    const accentHex = opts.bladeColorHex ?? opts.emissiveHex ?? 0x2ef2ff;

    // Collect actor meshes first so we can safely convert to Anime Cel-Shading & attach skinned ink outlines
    const actorMeshes: THREE.Mesh[] = [];
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        actorMeshes.push(obj as THREE.Mesh);
      }
    });

    for (const mesh of actorMeshes) {
      mesh.castShadow = opts.castShadow;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const srcMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const celMats = srcMats.map((m) => {
        const std = m as THREE.MeshStandardMaterial;
        const nameLower = ((std.name || '') + ' ' + mesh.name).toLowerCase();

        let colorHex = 0xe8f3ff;
        let emissiveHex = 0x101830;
        let emissiveInt = 0.14;
        let rimColorHex = accentHex;
        let rimStrength = 0.72;
        let preserveMap: THREE.Texture | null = null;
        let matSide: THREE.Side = THREE.FrontSide;
        let alphaTestVal = 0;
        let isTransparentOverlay = false;

        if (isVrmChar) {
          preserveMap = std.map ?? null;
          colorHex = preserveMap
            ? 0xffffff
            : std.color
              ? std.color.getHex()
              : 0xe8f0ff;
          emissiveHex = accentHex;
          emissiveInt = nameLower.includes('armortrim') ? 0.25 : 0.06;
          rimColorHex = accentHex;
          const isFaceSkin = nameLower.includes('face_00_skin') || nameLower.includes('body_00_skin');
          rimStrength = isFaceSkin ? 0.22 : 0.56;
          isTransparentOverlay =
            nameLower.includes('faceeyeline') ||
            nameLower.includes('faceeyelash') ||
            nameLower.includes('facebrow') ||
            nameLower.includes('eyehighlight') ||
            nameLower.includes('eyeextra');
          if (isTransparentOverlay) {
            matSide = THREE.DoubleSide;
            rimStrength = 0;
            emissiveInt = 0;
          } else if (
            nameLower.includes('hair') ||
            nameLower.includes('tops') ||
            nameLower.includes('bottoms') ||
            nameLower.includes('shoes') ||
            nameLower.includes('accessory') ||
            nameLower.includes('body_00_skin')
          ) {
            matSide = THREE.DoubleSide;
            alphaTestVal = 0.45;
          }
        } else if (key === 'char_kensei_mech') {
          if (nameLower.includes('coreglow')) {
            colorHex = accentHex;
            emissiveHex = accentHex;
            emissiveInt = 2.2;
            rimColorHex = 0xffffff;
            rimStrength = 0.85;
          } else if (nameLower.includes('trimgold')) {
            colorHex = accentHex;
            emissiveHex = accentHex;
            emissiveInt = 0.22;
            rimColorHex = 0xffffff;
            rimStrength = 0.86;
          } else if (nameLower.includes('armordark')) {
            colorHex = opts.attachKatana ? 0x1c2238 : 0x181c2b;
            emissiveHex = accentHex;
            emissiveInt = 0.14;
            rimColorHex = accentHex;
            rimStrength = 0.72;
          } else {
            colorHex = opts.attachKatana ? 0xf2eee4 : opts.emissiveHex === 0x38f8b2 ? 0xd8eae4 : 0x2c3246;
            emissiveHex = accentHex;
            emissiveInt = 0.16;
            rimColorHex = accentHex;
            rimStrength = 0.88;
          }
        } else if (key === 'char_spirit_drone') {
          if (nameLower.includes('core')) {
            colorHex = 0xffffff;
            emissiveHex = accentHex;
            emissiveInt = 2.4;
            rimColorHex = 0xffffff;
            rimStrength = 0.9;
          } else if (nameLower.includes('trim')) {
            colorHex = accentHex;
            emissiveHex = accentHex;
            emissiveInt = 0.32;
            rimColorHex = 0xffffff;
            rimStrength = 0.86;
          } else {
            colorHex = 0x1e2438;
            emissiveHex = accentHex;
            emissiveInt = 0.22;
            rimColorHex = accentHex;
            rimStrength = 0.85;
          }
        } else if (key === 'soldier') {
          const isVisor = nameLower.includes('visor');
          if (isVisor) {
            colorHex = 0xffffff;
            emissiveHex = accentHex;
            emissiveInt = 2.6;
            rimColorHex = 0xffffff;
            rimStrength = 1.0;
          } else if (opts.armorPalette === 'cyber_cyan') {
            // ★5 RAIKIRI-01 (Electro Shogun): Porcelain Lavender-White Cel Suit with Royal Indigo Shadow & Electro Rim
            colorHex = 0xeee8ff;
            emissiveHex = 0x24104a;
            emissiveInt = 0.12;
            rimColorHex = 0xc254ff;
            rimStrength = 0.96;
            preserveMap = null;
          } else if (opts.armorPalette === 'vanguard_crimson') {
            // ★5 VANGUARD-7 (Sakura Valkyrie): Crisp Cel-Shaded Sakura-Pearl Suit with Rose Shadow Contrast
            colorHex = 0xffdcee;
            emissiveHex = 0x4a0f32;
            emissiveInt = 0.1;
            rimColorHex = 0xff5ac8;
            rimStrength = 0.96;
            preserveMap = null;
          } else {
            // ZZZ Hollow Ethereal Raider Trooper: Pitch-Black Obsidian Shell (`0x181b28`) + Glowing Magenta/Lime Ether Core
            colorHex = 0x1e2235;
            emissiveHex = 0x260824;
            emissiveInt = 0.24;
            rimColorHex = 0xff2f7a;
            rimStrength = 0.92;
            preserveMap = null;
          }
        } else if (key === 'robot' && opts.attachKatana) {
          // ★5 KENSEI-BOT (Solar Shogun): Royal Sun-Gold & Porcelain-White Cel-Shaded Mecha Samurai
          if (nameLower.includes('main')) {
            colorHex = 0xffd54f;
            emissiveHex = 0x5c3600;
            emissiveInt = 0.26;
            rimColorHex = 0xfff6b8;
            rimStrength = 0.88;
          } else if (nameLower.includes('grey')) {
            colorHex = 0xeaf2ff;
            emissiveHex = 0x1c2844;
            emissiveInt = 0.18;
            rimColorHex = 0xffd24a;
            rimStrength = 0.75;
          } else {
            colorHex = 0x1c2238;
            emissiveHex = accentHex;
            emissiveInt = 0.75;
            rimColorHex = 0xffffff;
            rimStrength = 0.85;
          }
        } else if (key === 'robot') {
          // ZZZ Hollow Ethereal Enforcer / Boss Titan / Training Dojo Dummy:
          // Deep Obsidian Armor + Blazing Ether Core Joints & Sharp Cel Rim
          const isDojoDummy = opts.emissiveHex === 0x38f8b2;
          if (nameLower.includes('main')) {
            colorHex = isDojoDummy
              ? 0x223842
              : opts.bossVariant === 'titan'
                ? 0x24161a
                : 0x1c1e2e;
            emissiveHex = accentHex;
            emissiveInt = 0.22;
            rimColorHex = isDojoDummy ? 0xc8ff00 : accentHex;
            rimStrength = 0.94;
          } else if (nameLower.includes('grey')) {
            colorHex = isDojoDummy ? 0xc8ff00 : 0x2c3046;
            emissiveHex = isDojoDummy ? 0x38f8b2 : accentHex;
            emissiveInt = isDojoDummy ? 0.55 : 0.35;
            rimColorHex = 0xffffff;
            rimStrength = 0.78;
          } else {
            colorHex = 0x101320;
            emissiveHex = accentHex;
            emissiveInt = 1.15;
            rimColorHex = 0xffffff;
            rimStrength = 0.88;
          }
        } else {
          // ZZZ Hollow Ethereal Drones & Dullahan Stalkers: Dark Obsidian + Electric Ether Highlight
          const baseCol = new THREE.Color(0x1b1f32);
          if (tintColor) {
            baseCol.lerp(tintColor, 0.45);
          }
          colorHex = baseCol.getHex();
          emissiveHex = accentHex;
          emissiveInt = 0.38;
          rimColorHex = accentHex;
          rimStrength = 0.94;
          preserveMap = std.map ?? null;
        }

        const toonMat = createAnimeToonMaterial({
          color: colorHex,
          emissive: emissiveHex,
          emissiveIntensity: emissiveInt,
          map: preserveMap,
          rimColor: rimColorHex,
          rimStrength,
          side: matSide,
        });
        if (isTransparentOverlay) {
          toonMat.transparent = true;
          toonMat.depthWrite = false;
        } else if (alphaTestVal > 0) {
          toonMat.alphaTest = alphaTestVal;
        }

        materials.push(toonMat);
        baseEmissive.push(toonMat.emissive.clone());
        baseEmissiveIntensity.push(toonMat.emissiveIntensity);
        return toonMat;
      });

      mesh.material = Array.isArray(mesh.material) ? celMats : celMats[0];
    }

    root.add(orientationHolder);

    // Build AnimationMixer & initialize frame 0 of Idle BEFORE world-space bone.attach()
    // so hand, head & spine world transforms match the true animated rig anatomy!
    let mixer: THREE.AnimationMixer | null = null;
    const actions = new Map<string, THREE.AnimationAction>();
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(clone);
      for (let i = 0; i < gltf.animations.length; i++) {
        const clip = gltf.animations[i];
        const name = (clip.name || `anim_${i}`).toLowerCase();
        actions.set(name, mixer.clipAction(clip));
      }
      const idleClip = actions.get('idle') ?? actions.get('standing') ?? actions.values().next().value;
      if (idleClip) {
        idleClip.play();
        mixer.update(0);
      }
    }

    root.updateMatrixWorld(true);

    // Attach crisp skinned inverted-hull anime ink lineart outlines around solid opaque actor meshes!
    const isCustomVrmChar =
      key === 'char_raikiri' ||
      key === 'char_kaze_rival' ||
      key === 'char_shibu' ||
      key === 'char_vanguard' ||
      key === 'char_fumiriya';
    const isCustomChar = key.startsWith('char_');
    const outlineThickness = opts.bossVariant ? 0.024 : opts.attachKatana ? 0.014 : 0.017;
    for (const mesh of actorMeshes) {
      const mLow = mesh.name.toLowerCase();
      if (mLow.includes('visor') || mLow.includes('face') || mLow.includes('eye') || mLow.includes('core')) continue;
      if (isCustomVrmChar && (mLow.includes('hair') || mLow.includes('top') || mLow.includes('bottom') || mLow.includes('shoe'))) continue;
      attachInkOutline(mesh, outlineThickness, 0x05070f);
    }

    const bones = collectRigBones(clone);
    const rigKind: SpawnedActorModel['rigKind'] = isCustomVrmChar
      ? 'vrm'
      : key === 'char_kensei_mech'
        ? 'robot'
        : key === 'xbot' || key === 'soldier' || key === 'robot'
          ? key
          : 'other';

    let scarfChains: THREE.Object3D[][] = [];
    let haloGroup: THREE.Object3D | null = null;
    let saya: THREE.Group | null = null;
    let sayaGripMarker: THREE.Object3D | null = null;
    const sayaBasePos = new THREE.Vector3();
    const sayaBaseRot = new THREE.Euler();

    // Mount 5-Star Gacha Anime Hero Accessories ONLY on legacy placeholder rigs (char_* GLBs have bespoke Blender armor/saya/crests!)
    const torsoAnchor = bones.spine2 ?? bones.spine;
    const weaponType: WeaponType = opts.weaponType ?? 'raikiri_katana';
    if (opts.attachKatana && torsoAnchor && !isCustomChar) {
      // 1. Dynamic Katana Scabbard (saya) + cyber-samurai pauldrons for humanoid operatives
      if (key === 'soldier' || key === 'xbot') {
        const builtSaya = createKatanaScabbard(accentHex, weaponType);
        saya = builtSaya.group;
        sayaGripMarker = builtSaya.gripMarker;

        const isHipIaido = weaponType === 'cyber_tachi' || weaponType === 'raikiri_katana';
        const sayaAnchor = isHipIaido
          ? (bones.hips ?? bones.spine ?? torsoAnchor)
          : weaponType === 'phantom_twin'
            ? (bones.spine ?? bones.hips ?? torsoAnchor)
            : torsoAnchor;
        if (weaponType === 'phantom_twin') {
          saya.position.set(0.02, opts.targetHeight * 0.54, -0.16);
          saya.rotation.set(0.07, -0.06, 1.38);
        } else if (isHipIaido) {
          // Left-hip waist iaido scabbard angled clear of armor so left palm naturally thumbs the koiguchi mouth
          saya.position.set(0.25, opts.targetHeight * 0.52, 0.01);
          saya.rotation.set(1.12, -0.18, 0.18);
        } else {
          saya.position.set(0.02, opts.targetHeight * 0.68, -0.2);
          saya.rotation.set(0.06, 0, -0.58);
        }
        root.add(saya);
        root.updateMatrixWorld(true);
        sayaAnchor.attach(saya);
        sayaBasePos.copy(saya.position);
        sayaBaseRot.copy(saya.rotation);

        const pauldronHex = opts.armorPalette === 'vanguard_crimson' ? 0xff4ea8 : 0x1e1445;
        const pauldrons = createGachaPauldrons(pauldronHex, accentHex);
        if (opts.armorPalette === 'vanguard_crimson') {
          pauldrons.scale.set(1.14, 1.06, 1.12);
        }
        pauldrons.position.set(0, opts.targetHeight * 0.77, 0.0);
        root.add(pauldrons);
        root.updateMatrixWorld(true);
        torsoAnchor.attach(pauldrons);
      }

      // 2. Flowing Multi-Segment Anime Scarf / Dual Haori Ribbons
      const scarfPrimary =
        opts.armorPalette === 'vanguard_crimson'
          ? 0xff52a8
          : opts.armorPalette === 'kensei_gold'
            ? 0xfff2c2
            : 0x251754;
      const scarf = createGachaScarfRibbons(scarfPrimary, accentHex);
      scarf.group.position.set(0, opts.targetHeight * (key === 'robot' ? 0.52 : 0.77), key === 'robot' ? -0.14 : -0.02);
      root.add(scarf.group);
      root.updateMatrixWorld(true);
      torsoAnchor.attach(scarf.group);
      scarfChains = scarf.chains;

      // 3. Floating Rotating 5-Star Celestial Halo Sigil behind the shoulders
      const haloSecondary =
        opts.armorPalette === 'vanguard_crimson'
          ? 0xffde7a
          : opts.armorPalette === 'kensei_gold'
            ? 0xffffff
            : 0x7b35ff;
      haloGroup = createGachaHaloSigil(accentHex, haloSecondary);
      haloGroup.position.set(0, opts.targetHeight * (key === 'robot' ? 0.72 : 0.79), key === 'robot' ? -0.44 : -0.34);
      root.add(haloGroup);
      root.updateMatrixWorld(true);
      torsoAnchor.attach(haloGroup);
    } else if (
      opts.attachKatana &&
      isCustomChar &&
      bones.hips &&
      (weaponType === 'raikiri_katana' || weaponType === 'cyber_tachi')
    ) {
      // Invisible koiguchi grip anchor matching the baked Blender scabbard mouth relative to hips for left-hand 2-bone IK
      const hs = THREE.MathUtils.clamp(opts.targetHeight / 1.85, 0.78, 1.18);
      const hipsPos = new THREE.Vector3();
      root.updateMatrixWorld(true);
      bones.hips.getWorldPosition(hipsPos);
      sayaGripMarker = new THREE.Object3D();
      sayaGripMarker.name = 'CustomCharSayaKoiguchiMarker';
      sayaGripMarker.position.set(
        hipsPos.x + 0.155 * hs,
        hipsPos.y + 0.055 * hs,
        hipsPos.z + 0.145 * hs,
      );
      root.add(sayaGripMarker);
      root.updateMatrixWorld(true);
      bones.hips.attach(sayaGripMarker);
    }

    // 4. Sculpted Anime Gacha Headpiece (Kitsune Ear-Fins / Valkyrie Wing-Crown / Shogun V-Crest) — legacy rigs only
    if (opts.attachKatana && bones.head && !isCustomChar) {
      if (key === 'robot') {
        const crestMat = createAnimeToonMaterial({
          color: 0xffd74a,
          emissive: accentHex,
          emissiveIntensity: 0.9,
          rimColor: 0xffffff,
          rimStrength: 0.9,
        });
        const inkMat = new THREE.MeshBasicMaterial({ color: 0x090818, side: THREE.BackSide });
        const crest = new THREE.Group();
        for (const side of [-1, 1]) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.34, 0.05), crestMat);
          fin.position.set(side * 0.14, 0.08, 0);
          fin.rotation.set(-0.22, 0, side * -0.58);
          crest.add(fin);

          const finInk = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.355, 0.062), inkMat);
          finInk.position.copy(fin.position);
          finInk.rotation.copy(fin.rotation);
          crest.add(finInk);
        }
        crest.position.set(0, opts.targetHeight * 0.94, 0.21);
        root.add(crest);
        root.updateMatrixWorld(true);
        bones.head.attach(crest);
      } else {
        const headCrest = createGachaHeadCrest(opts.armorPalette ?? 'cyber_cyan', accentHex);
        headCrest.position.set(0, opts.targetHeight * 0.91, 0.02);
        root.add(headCrest);
        root.updateMatrixWorld(true);
        bones.head.attach(headCrest);
      }
    }

    // Socket the operative's signature custom GLB weapon into their REAL RightHand bone
    let weaponAnchor: THREE.Object3D | null = null;
    let katana: THREE.Group | null = null;
    let katanaHiltMarker: THREE.Object3D | null = null;
    let katanaLowerGripMarker: THREE.Object3D | null = null;
    let katanaMidGripMarker: THREE.Object3D | null = null;
    let katanaTipMarker: THREE.Object3D | null = null;
    let leftWeaponAnchor: THREE.Object3D | null = null;
    let leftKatana: THREE.Group | null = null;
    let leftKatanaHiltMarker: THREE.Object3D | null = null;
    let leftKatanaTipMarker: THREE.Object3D | null = null;

    if (opts.attachKatana) {
      const bladeScale = opts.bladeScale ?? (key === 'robot' ? 1.12 : 1.0);
      const built = this.buildOperativeWeapon(weaponType, accentHex, bladeScale);
      katana = built.group;
      katanaHiltMarker = built.hiltMarker;
      katanaLowerGripMarker = built.lowerGripMarker;
      katanaMidGripMarker = built.midGripMarker;
      katanaTipMarker = built.tipMarker;

      const gripSocket = new THREE.Group();
      gripSocket.name = 'KatanaHandSocket';
      gripSocket.add(katana);

      if (bones.rightHand) {
        const handWorldPos = new THREE.Vector3();
        bones.rightHand.getWorldPosition(handWorldPos);

        // Seat hilt solidly inside the closed right palm with natural forward-upward edge alignment
        gripSocket.position.copy(handWorldPos);
        if (key === 'soldier') {
          gripSocket.position.x -= 0.024;
          gripSocket.position.y -= 0.014;
          gripSocket.position.z += 0.046;
          gripSocket.rotation.set(Math.PI * 0.36, 0.14, 0.22);
        } else if (key === 'robot') {
          gripSocket.position.x -= 0.036;
          gripSocket.position.y += 0.018;
          gripSocket.position.z += 0.075;
          gripSocket.rotation.set(Math.PI * 0.34, 0.16, 0.26);
        } else {
          const midBone = bones.rightHand.getObjectByName('J_Bip_R_Middle1');
          if (midBone) {
            const midPos = new THREE.Vector3();
            midBone.getWorldPosition(midPos);
            gripSocket.position.lerpVectors(handWorldPos, midPos, 0.82);
            gripSocket.position.y -= 0.022;
            gripSocket.position.z += 0.004;
          } else {
            gripSocket.position.x -= 0.02;
            gripSocket.position.y -= 0.015;
            gripSocket.position.z += 0.04;
          }
          if (isVrmChar) {
            gripSocket.rotation.set(Math.PI * 0.44, 0.06, -0.14);
          } else {
            gripSocket.rotation.set(Math.PI * 0.36, 0.14, 0.22);
          }
        }

        root.add(gripSocket);
        root.updateMatrixWorld(true);
        bones.rightHand.attach(gripSocket);
        weaponAnchor = gripSocket;
      } else {
        gripSocket.position.set(-0.28, opts.targetHeight * 0.48, 0.14);
        gripSocket.rotation.set(Math.PI * 0.45, 0, 0);
        root.add(gripSocket);
        weaponAnchor = gripSocket;
      }

      if (built.leftGroup && bones.leftHand) {
        leftKatana = built.leftGroup;
        leftKatanaHiltMarker = built.leftHiltMarker ?? null;
        leftKatanaTipMarker = built.leftTipMarker ?? null;
        const leftSocket = new THREE.Group();
        leftSocket.name = 'LeftHandWeaponSocket';
        leftSocket.add(leftKatana);
        const lHandPos = new THREE.Vector3();
        bones.leftHand.getWorldPosition(lHandPos);
        leftSocket.position.set(lHandPos.x + 0.024, lHandPos.y - 0.014, lHandPos.z + 0.044);
        leftSocket.rotation.set(Math.PI * 0.36, -0.14, -0.22);
        root.add(leftSocket);
        root.updateMatrixWorld(true);
        bones.leftHand.attach(leftSocket);
        leftWeaponAnchor = leftSocket;
      }
    }

    // Add distinct boss hardware augmentations around the GLB cores
    if (opts.bossVariant === 'sentinel') {
      const wingMat = new THREE.MeshStandardMaterial({
        color: 0x1e2438,
        roughness: 0.25,
        metalness: 0.88,
        emissive: new THREE.Color(0x22e5ff),
        emissiveIntensity: 0.7,
      });
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.85), wingMat);
        wing.position.set(side * 1.9, opts.targetHeight * 0.55, -0.2);
        wing.rotation.z = side * -0.18;
        wing.rotation.y = side * 0.22;
        root.add(wing);

        const thruster = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.42, 0.7, 10),
          new THREE.MeshStandardMaterial({
            color: 0xff3fb4,
            emissive: new THREE.Color(0xff3fb4),
            emissiveIntensity: 1.8,
            roughness: 0.2,
          }),
        );
        thruster.position.set(side * 1.55, opts.targetHeight * 0.42, -0.65);
        thruster.rotation.x = Math.PI * 0.5;
        root.add(thruster);
      }
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.06, 8, 32),
        new THREE.MeshStandardMaterial({
          color: 0x22e5ff,
          emissive: new THREE.Color(0x22e5ff),
          emissiveIntensity: 1.6,
          roughness: 0.2,
        }),
      );
      halo.position.set(0, opts.targetHeight * 0.52, 0);
      halo.rotation.x = Math.PI * 0.5;
      root.add(halo);
    } else if (opts.bossVariant === 'titan') {
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xff7b29,
        emissive: new THREE.Color(0xff6014),
        emissiveIntensity: 2.2,
        roughness: 0.18,
      });
      const chestRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 10, 24), coreMat);
      chestRing.position.set(0, opts.targetHeight * 0.58, 0.72);
      root.add(chestRing);
    } else if (opts.bossVariant === 'overlord') {
      const crownRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.08, 8, 36),
        new THREE.MeshStandardMaterial({
          color: 0xc95cff,
          emissive: new THREE.Color(0xc95cff),
          emissiveIntensity: 2.0,
          roughness: 0.15,
        }),
      );
      crownRing.position.set(0, opts.targetHeight * 0.65, 0);
      crownRing.rotation.x = Math.PI * 0.35;
      root.add(crownRing);
    }

    const springBones: JSecSpringBone[] = [];
    let faceMorphMesh: THREE.Mesh | null = null;
    let faceBsBlink = -1;
    let faceBsAngry = -1;
    let faceBsShout = -1;
    clone.traverse((obj) => {
      if (obj.name && obj.name.startsWith('J_Sec_') && !obj.name.includes('Bust')) {
        let depth = 0;
        let p = obj.parent;
        while (p && p.name && p.name.startsWith('J_Sec_')) {
          depth += 1;
          p = p.parent;
        }
        springBones.push({
          bone: obj,
          restQuat: obj.quaternion.clone(),
          angleX: 0,
          velX: 0,
          angleZ: 0,
          velZ: 0,
          isHair: obj.name.includes('Hair'),
          depth,
        });
      }
      if (!faceMorphMesh && (obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const dict = m.morphTargetDictionary;
        if (dict && m.morphTargetInfluences) {
          const bBlink = dict.Blink ?? -1;
          const bAngry = dict.Angry ?? -1;
          const bShout = dict.BattleShout ?? -1;
          if (bBlink >= 0 || bAngry >= 0 || bShout >= 0) {
            faceMorphMesh = m;
            faceBsBlink = bBlink;
            faceBsAngry = bAngry;
            faceBsShout = bShout;
          }
        }
      }
    });

    root.updateMatrixWorld(true);
    let restFootMinY = 0;
    let hasRestFootMin = false;
    {
      const tmpV = new THREE.Vector3();
      const invR = root.matrixWorld.clone().invert();
      let minFy = Infinity;
      for (const fb of [bones.leftFoot, bones.rightFoot, bones.leftToeBase, bones.rightToeBase]) {
        if (fb) {
          fb.getWorldPosition(tmpV);
          tmpV.applyMatrix4(invR);
          if (tmpV.y < minFy) minFy = tmpV.y;
          hasRestFootMin = true;
        }
      }
      if (hasRestFootMin) {
        restFootMinY = minFy;
      }
    }

    const restPoseBones: THREE.Object3D[] = [];
    const restPoseQuats: THREE.Quaternion[] = [];
    if (!mixer) {
      clone.traverse((obj) => {
        if ((obj as THREE.Bone).isBone === true || obj.type === 'Bone') {
          restPoseBones.push(obj);
          restPoseQuats.push(obj.quaternion.clone());
        }
      });
    }

    return {
      root,
      visual: orientationHolder,
      baseVisualY: orientationHolder.position.y,
      rigKind,
      bones,
      poseState: {
        initialized: false,
        prevMode: 'idle',
        prevAttackKey: '',
        modeAge: 0,
        transitionAge: 0,
        transitionDuration: 0.16,
        wasSpinning: false,
        smoothedVisualY: orientationHolder.position.y,
        visualYVel: 0,
        smoothedBodyYaw: 0,
        bodyYawVel: 0,
        smoothedGripFlip: 0,
        gripFlipVel: 0,
        smoothedComX: 0,
        comXVel: 0,
        smoothedComZ: 0,
        comZVel: 0,
        smoothedFootFix: 0,
        smoothedRCurl: 0.94,
        smoothedLCurl: 0.36,
        prevWorldPos: new THREE.Vector3(),
        prevWorldYaw: 0,
        worldTrackInit: false,
        blinkTimer: 2.2 + Math.random() * 1.8,
        blinkPhase: -1,
        prevBladeTarget: new THREE.Vector3(0, 0, 1),
        hasPrevBladeTarget: false,
        stridePhase: 0,
        smoothedRunFreq: 8.4,
        scarfPhase: 0,
        scarfFreq: 4.2,
        scarfLift: 0.28,
        scarfAmp: 0.14,
        boneList: [],
        prevQuats: [],
        isLegBone: [],
        isDistalArmBone: [],
      },
      vrm: null,
      springBones,
      faceMorphMesh,
      faceBsBlink,
      faceBsAngry,
      faceBsShout,
      restFootMinY,
      hasRestFootMin,
      restPoseBones,
      restPoseQuats,
      mixer,
      actions,
      currentAction: actions.has('idle') ? 'idle' : actions.has('standing') ? 'standing' : null,
      materials,
      baseEmissive,
      baseEmissiveIntensity,
      weaponAnchor,
      katana,
      katanaHiltMarker,
      katanaLowerGripMarker,
      katanaMidGripMarker,
      katanaTipMarker,
      leftWeaponAnchor,
      leftKatana,
      leftKatanaHiltMarker,
      leftKatanaTipMarker,
      saya,
      sayaGripMarker,
      sayaBasePos,
      sayaBaseRot,
      scarfChains,
      haloGroup,
    };
  }

  spawnVrmActor(
    key: VrmKey,
    opts: {
      targetHeight: number;
      weaponType?: WeaponType;
      bladeColorHex: number;
      bladeScale?: number;
      castShadow: boolean;
    },
  ): SpawnedActorModel {
    const vrm = this.vrmCache.get(key);
    if (!vrm) {
      return this.spawnActor('soldier', {
        targetHeight: opts.targetHeight,
        weaponType: opts.weaponType,
        bladeColorHex: opts.bladeColorHex,
        bladeScale: opts.bladeScale,
        attachKatana: true,
        armorPalette: 'cyber_cyan',
        castShadow: opts.castShadow,
      });
    }

    // Remove previous runtime attachments cleanly if re-spawning cached VRM
    const prevAttachments = this.vrmAttachments.get(key) ?? [];
    for (const att of prevAttachments) {
      att.removeFromParent();
    }
    prevAttachments.length = 0;

    // Reset bind pose & spring bones before grounding/mounting
    const rest = this.vrmRestPoses.get(key);
    if (rest) {
      for (let i = 0; i < rest.bones.length; i++) {
        rest.bones[i].quaternion.copy(rest.quats[i]);
      }
    }
    vrm.scene.position.set(0, 0, 0);
    vrm.scene.scale.setScalar(1);
    vrm.springBoneManager?.reset();

    const root = new THREE.Group();
    const orientationHolder = new THREE.Group();
    orientationHolder.add(vrm.scene);

    orientationHolder.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(orientationHolder);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const scale = opts.targetHeight / Math.max(rawSize.y, 0.001);
    orientationHolder.scale.setScalar(scale);

    orientationHolder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(orientationHolder);
    const center = new THREE.Vector3();
    box.getCenter(center);
    orientationHolder.position.x -= center.x;
    orientationHolder.position.z -= center.z;
    orientationHolder.position.y -= box.min.y;
    root.add(orientationHolder);

    const materials: Array<THREE.MeshStandardMaterial | THREE.MeshToonMaterial> = [];
    const baseEmissive: THREE.Color[] = [];
    const baseEmissiveIntensity: number[] = [];
    const vrmAccent = new THREE.Color(opts.bladeColorHex);
    const vrmRimColor = vrmAccent.clone().lerp(new THREE.Color(0xffffff), 0.35);
    const vrmCoolShadow = new THREE.Color(0x6b5fa6);
    const vrmSkinShadow = new THREE.Color(0xd2a8be);

    vrm.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = opts.castShadow;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        const meshLower = mesh.name.toLowerCase();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (m instanceof MToonMaterial) {
            const matLower = ((m.name || '') + ' ' + meshLower).toLowerCase();
            if (m.isOutline) {
              m.outlineColorFactor.setHex(0x060913);
              m.outlineLightingMixFactor = 0.18;
            } else {
              const isFaceOrSkin =
                matLower.includes('face') ||
                matLower.includes('skin') ||
                matLower.includes('eye') ||
                matLower.includes('mouth') ||
                matLower.includes('brow') ||
                matLower.includes('lash');
              m.shadingToonyFactor = Math.max(m.shadingToonyFactor, isFaceOrSkin ? 0.88 : 0.94);
              m.shadingShiftFactor = Math.min(m.shadingShiftFactor, isFaceOrSkin ? -0.02 : -0.06);
              if (m.shadeColorFactor) {
                const lum = m.shadeColorFactor.r * 0.3 + m.shadeColorFactor.g * 0.59 + m.shadeColorFactor.b * 0.11;
                if (lum > 0.72) {
                  m.shadeColorFactor.lerp(isFaceOrSkin ? vrmSkinShadow : vrmCoolShadow, isFaceOrSkin ? 0.36 : 0.45);
                } else {
                  m.shadeColorFactor.lerp(isFaceOrSkin ? vrmSkinShadow : vrmCoolShadow, 0.22);
                }
              }
              m.parametricRimColorFactor.copy(isFaceOrSkin ? vrmRimColor.clone().multiplyScalar(0.35) : vrmRimColor);
              m.parametricRimFresnelPowerFactor = isFaceOrSkin ? 4.8 : 3.6;
              m.parametricRimLiftFactor = isFaceOrSkin ? 0.04 : 0.11;
              m.rimLightingMixFactor = 0.85;
            }
          }
          if (m && 'emissive' in m) {
            const mat = m as THREE.MeshStandardMaterial;
            materials.push(mat);
            baseEmissive.push(mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000));
            baseEmissiveIntensity.push(mat.emissiveIntensity ?? 1.0);
          }
        }
      }
    });

    const getRaw = (name: VRMHumanBoneName): THREE.Object3D | null =>
      vrm.humanoid.getRawBoneNode(name) ?? null;

    const collectFingerNodes = (names: VRMHumanBoneName[]): THREE.Object3D[] => {
      const out: THREE.Object3D[] = [];
      for (const n of names) {
        const node = getRaw(n);
        if (node && !out.includes(node)) out.push(node);
      }
      return out;
    };

    const bones: ActorRigBones = {
      hips: getRaw(VRMHumanBoneName.Hips),
      spine: getRaw(VRMHumanBoneName.Spine),
      spine1: getRaw(VRMHumanBoneName.Chest),
      spine2: getRaw(VRMHumanBoneName.UpperChest) ?? getRaw(VRMHumanBoneName.Chest),
      neck: getRaw(VRMHumanBoneName.Neck),
      head: getRaw(VRMHumanBoneName.Head),
      rightShoulder: getRaw(VRMHumanBoneName.RightShoulder),
      rightArm: getRaw(VRMHumanBoneName.RightUpperArm),
      rightForeArm: getRaw(VRMHumanBoneName.RightLowerArm),
      rightHand: getRaw(VRMHumanBoneName.RightHand),
      leftShoulder: getRaw(VRMHumanBoneName.LeftShoulder),
      leftArm: getRaw(VRMHumanBoneName.LeftUpperArm),
      leftForeArm: getRaw(VRMHumanBoneName.LeftLowerArm),
      leftHand: getRaw(VRMHumanBoneName.LeftHand),
      leftUpLeg: getRaw(VRMHumanBoneName.LeftUpperLeg),
      leftLeg: getRaw(VRMHumanBoneName.LeftLowerLeg),
      leftFoot: getRaw(VRMHumanBoneName.LeftFoot),
      leftToeBase: getRaw(VRMHumanBoneName.LeftToes),
      rightUpLeg: getRaw(VRMHumanBoneName.RightUpperLeg),
      rightLeg: getRaw(VRMHumanBoneName.RightLowerLeg),
      rightFoot: getRaw(VRMHumanBoneName.RightFoot),
      rightToeBase: getRaw(VRMHumanBoneName.RightToes),
      rightFingers: collectFingerNodes([
        VRMHumanBoneName.RightIndexProximal,
        VRMHumanBoneName.RightIndexIntermediate,
        VRMHumanBoneName.RightIndexDistal,
        VRMHumanBoneName.RightMiddleProximal,
        VRMHumanBoneName.RightMiddleIntermediate,
        VRMHumanBoneName.RightMiddleDistal,
        VRMHumanBoneName.RightRingProximal,
        VRMHumanBoneName.RightRingIntermediate,
        VRMHumanBoneName.RightRingDistal,
        VRMHumanBoneName.RightLittleProximal,
        VRMHumanBoneName.RightLittleIntermediate,
        VRMHumanBoneName.RightLittleDistal,
      ]),
      rightThumb: collectFingerNodes([
        VRMHumanBoneName.RightThumbMetacarpal,
        VRMHumanBoneName.RightThumbProximal,
        VRMHumanBoneName.RightThumbDistal,
      ]),
      leftFingers: collectFingerNodes([
        VRMHumanBoneName.LeftIndexProximal,
        VRMHumanBoneName.LeftIndexIntermediate,
        VRMHumanBoneName.LeftIndexDistal,
        VRMHumanBoneName.LeftMiddleProximal,
        VRMHumanBoneName.LeftMiddleIntermediate,
        VRMHumanBoneName.LeftMiddleDistal,
        VRMHumanBoneName.LeftRingProximal,
        VRMHumanBoneName.LeftRingIntermediate,
        VRMHumanBoneName.LeftRingDistal,
        VRMHumanBoneName.LeftLittleProximal,
        VRMHumanBoneName.LeftLittleIntermediate,
        VRMHumanBoneName.LeftLittleDistal,
      ]),
      leftThumb: collectFingerNodes([
        VRMHumanBoneName.LeftThumbMetacarpal,
        VRMHumanBoneName.LeftThumbProximal,
        VRMHumanBoneName.LeftThumbDistal,
      ]),
    };

    root.updateMatrixWorld(true);

    // Mount Weapon Scabbard / Dorsal Wings + 5-star Celestial Halo Sigil (preserving anime VRM hair, face & outfit!)
    const weaponType: WeaponType =
      opts.weaponType ??
      (key === 'vita' ? 'cyber_tachi' : key === 'shibu' ? 'phantom_twin' : 'seraph_halberd');
    const torsoAnchor = bones.spine2 ?? bones.spine;
    let haloGroup: THREE.Object3D | null = null;
    let saya: THREE.Group | null = null;
    let sayaGripMarker: THREE.Object3D | null = null;
    const sayaBasePos = new THREE.Vector3();
    const sayaBaseRot = new THREE.Euler();
    if (torsoAnchor) {
      const builtSaya = createKatanaScabbard(opts.bladeColorHex, weaponType);
      saya = builtSaya.group;
      sayaGripMarker = builtSaya.gripMarker;
      const isHipIaido = weaponType === 'cyber_tachi' || weaponType === 'raikiri_katana';
      const sayaAnchor = isHipIaido
        ? (bones.hips ?? bones.spine ?? torsoAnchor)
        : weaponType === 'phantom_twin'
          ? (bones.spine ?? bones.hips ?? torsoAnchor)
          : torsoAnchor;
      if (weaponType === 'phantom_twin') {
        // Horizontal lower-back Chokuto scabbard (Sasuke Uchiha authentic back-saya placement)
        saya.position.set(0.02, opts.targetHeight * 0.54, -0.155);
        saya.rotation.set(0.07, -0.06, 1.38);
      } else if (isHipIaido) {
        // Authentic left-hip iaido scabbard angled forward so left hand can grip/thumb the mouth during draws
        saya.position.set(0.21, opts.targetHeight * 0.50, 0.0);
        saya.rotation.set(1.12, -0.18, 0.18);
      } else {
        saya.position.set(0, opts.targetHeight * 0.64, -0.22);
        saya.rotation.set(0.08, 0, 0);
      }
      root.add(saya);
      root.updateMatrixWorld(true);
      sayaAnchor.attach(saya);
      sayaBasePos.copy(saya.position);
      sayaBaseRot.copy(saya.rotation);
      prevAttachments.push(saya);

      haloGroup = createGachaHaloSigil(opts.bladeColorHex, 0xffffff);
      haloGroup.scale.setScalar(0.84);
      haloGroup.position.set(0, opts.targetHeight * 0.80, -0.32);
      root.add(haloGroup);
      root.updateMatrixWorld(true);
      torsoAnchor.attach(haloGroup);
      prevAttachments.push(haloGroup);
    }

    // Mount bespoke signature custom GLB weapon cleanly inside VRM RightHand palm
    const built = this.buildOperativeWeapon(weaponType, opts.bladeColorHex, opts.bladeScale ?? 1.0);
    const gripSocket = new THREE.Group();
    gripSocket.name = 'KatanaHandSocket';
    gripSocket.add(built.group);

    if (bones.rightHand) {
      const handWorldPos = new THREE.Vector3();
      bones.rightHand.getWorldPosition(handWorldPos);
      // In VRM T-pose facing +Z: seat grip cleanly inside palm hollow via J_Bip_R_Middle1
      const midBone = bones.rightHand.getObjectByName('J_Bip_R_Middle1');
      if (midBone) {
        const midPos = new THREE.Vector3();
        midBone.getWorldPosition(midPos);
        gripSocket.position.lerpVectors(handWorldPos, midPos, 0.82);
        gripSocket.position.y -= 0.022;
        gripSocket.position.z += 0.004;
      } else {
        gripSocket.position.set(handWorldPos.x - 0.056, handWorldPos.y - 0.014, handWorldPos.z + 0.022);
      }
      gripSocket.rotation.set(Math.PI * 0.44, 0.06, -0.14);
      root.add(gripSocket);
      root.updateMatrixWorld(true);
      bones.rightHand.attach(gripSocket);
      prevAttachments.push(gripSocket);
    } else {
      root.add(gripSocket);
      prevAttachments.push(gripSocket);
    }

    let leftWeaponAnchor: THREE.Object3D | null = null;
    let leftKatana: THREE.Group | null = null;
    let leftKatanaHiltMarker: THREE.Object3D | null = null;
    let leftKatanaTipMarker: THREE.Object3D | null = null;
    if (built.leftGroup && bones.leftHand) {
      leftKatana = built.leftGroup;
      leftKatanaHiltMarker = built.leftHiltMarker ?? null;
      leftKatanaTipMarker = built.leftTipMarker ?? null;
      const leftSocket = new THREE.Group();
      leftSocket.name = 'LeftHandWeaponSocket';
      leftSocket.add(leftKatana);
      const lHandPos = new THREE.Vector3();
      bones.leftHand.getWorldPosition(lHandPos);
      // Mirror of RightHand in VRM T-pose: fingers extend toward +X, palm faces -Y, thumb sits on +Z
      leftSocket.position.set(lHandPos.x + 0.056, lHandPos.y - 0.014, lHandPos.z + 0.022);
      leftSocket.rotation.set(Math.PI * 0.44, -0.06, 0.14);
      root.add(leftSocket);
      root.updateMatrixWorld(true);
      bones.leftHand.attach(leftSocket);
      prevAttachments.push(leftSocket);
      leftWeaponAnchor = leftSocket;
    }

    root.updateMatrixWorld(true);
    let restFootMinY = 0;
    let hasRestFootMin = false;
    {
      const tmpV = new THREE.Vector3();
      const invR = root.matrixWorld.clone().invert();
      let minFy = Infinity;
      for (const fb of [bones.leftFoot, bones.rightFoot, bones.leftToeBase, bones.rightToeBase]) {
        if (fb) {
          fb.getWorldPosition(tmpV);
          tmpV.applyMatrix4(invR);
          if (tmpV.y < minFy) minFy = tmpV.y;
          hasRestFootMin = true;
        }
      }
      if (hasRestFootMin) {
        restFootMinY = minFy;
      }
    }

    return {
      root,
      visual: orientationHolder,
      baseVisualY: orientationHolder.position.y,
      rigKind: 'vrm',
      bones,
      poseState: {
        initialized: false,
        prevMode: 'idle',
        prevAttackKey: '',
        modeAge: 0,
        transitionAge: 0,
        transitionDuration: 0.16,
        wasSpinning: false,
        smoothedVisualY: orientationHolder.position.y,
        visualYVel: 0,
        smoothedBodyYaw: 0,
        bodyYawVel: 0,
        smoothedGripFlip: 0,
        gripFlipVel: 0,
        smoothedComX: 0,
        comXVel: 0,
        smoothedComZ: 0,
        comZVel: 0,
        smoothedFootFix: 0,
        smoothedRCurl: 0.94,
        smoothedLCurl: 0.36,
        prevWorldPos: new THREE.Vector3(),
        prevWorldYaw: 0,
        worldTrackInit: false,
        blinkTimer: 2.2 + Math.random() * 1.8,
        blinkPhase: -1,
        prevBladeTarget: new THREE.Vector3(0, 0, 1),
        hasPrevBladeTarget: false,
        stridePhase: 0,
        smoothedRunFreq: 8.4,
        scarfPhase: 0,
        scarfFreq: 4.2,
        scarfLift: 0.28,
        scarfAmp: 0.14,
        boneList: [],
        prevQuats: [],
        isLegBone: [],
        isDistalArmBone: [],
      },
      vrm,
      springBones: [],
      faceMorphMesh: null,
      faceBsBlink: -1,
      faceBsAngry: -1,
      faceBsShout: -1,
      restFootMinY,
      hasRestFootMin,
      restPoseBones: rest ? rest.bones : [],
      restPoseQuats: rest ? rest.quats : [],
      mixer: null,
      actions: new Map(),
      currentAction: null,
      materials,
      baseEmissive,
      baseEmissiveIntensity,
      weaponAnchor: gripSocket,
      katana: built.group,
      katanaHiltMarker: built.hiltMarker,
      katanaLowerGripMarker: built.lowerGripMarker,
      katanaMidGripMarker: built.midGripMarker,
      katanaTipMarker: built.tipMarker,
      leftWeaponAnchor,
      leftKatana,
      leftKatanaHiltMarker,
      leftKatanaTipMarker,
      saya,
      sayaGripMarker,
      sayaBasePos,
      sayaBaseRot,
      scarfChains: [],
      haloGroup,
    };
  }
}

// Scratch objects for zero-GC biomechanical skeletal combat posing
const _rootWorldQuat = new THREE.Quaternion();
const _invRootWorldQuat = new THREE.Quaternion();
const _rootWorldPos = new THREE.Vector3();
const _parentWorldQuat = new THREE.Quaternion();
const _parentInRootQuat = new THREE.Quaternion();
const _invParentInRootQuat = new THREE.Quaternion();
const _deltaEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _deltaQuat = new THREE.Quaternion();
const _localDeltaQuat = new THREE.Quaternion();
const _swingQuat = new THREE.Quaternion();
const _rollQuat = new THREE.Quaternion();
const _identityQuat = new THREE.Quaternion();
const _segOrigin = new THREE.Vector3();
const _segEnd = new THREE.Vector3();
const _lGripWorld = new THREE.Vector3();
const _segMid = new THREE.Vector3();
const _curSegDir = new THREE.Vector3();
const _curForeDir = new THREE.Vector3();
const _tgtSegDir = new THREE.Vector3();
const _curPerp = new THREE.Vector3();
const _tgtPerp = new THREE.Vector3();
const _crossTmp = new THREE.Vector3();
const _ikShoulderPos = new THREE.Vector3();
const _ikTargetPos = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikBendPerp = new THREE.Vector3();
const _ikElbowPos = new THREE.Vector3();
const _rUpperTarget = new THREE.Vector3();
const _rForearmTarget = new THREE.Vector3();
const _rElbowPole = new THREE.Vector3();
const _bladeTarget = new THREE.Vector3();
const _lUpperTarget = new THREE.Vector3();
const _lForearmTarget = new THREE.Vector3();
const _lElbowPole = new THREE.Vector3();
const _leftBladeTarget = new THREE.Vector3();
const _swingVel = new THREE.Vector3();
const _edgeInRoot = new THREE.Vector3();
const _edgePerp = new THREE.Vector3();
const _katanaWorldQ = new THREE.Quaternion();
const _springSwingQ = new THREE.Quaternion();
const _springEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const _footTmp = new THREE.Vector3();
const _invRootMat = new THREE.Matrix4();
const _fingerEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const _fingerQuat = new THREE.Quaternion();

function addBoneLocalDelta(bone: THREE.Object3D | null, rx: number, ry: number, rz: number): void {
  if (!bone) return;
  _fingerEuler.set(rx, ry, rz, 'XYZ');
  _fingerQuat.setFromEuler(_fingerEuler);
  bone.quaternion.multiply(_fingerQuat);
}

/**
 * Applies a rotation expressed in character-root anatomical space (+Z forward, +Y up, +X left, -X right)
 * onto any bone regardless of the GLB rig's internal Mixamo/Blender bone axis conventions.
 */
function addRootSpaceQuat(bone: THREE.Object3D | null, deltaInRoot: THREE.Quaternion): void {
  if (!bone || !bone.parent) return;
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_parentWorldQuat);
  _parentInRootQuat.multiplyQuaternions(_invRootWorldQuat, _parentWorldQuat);
  _invParentInRootQuat.copy(_parentInRootQuat).invert();
  _localDeltaQuat.copy(_invParentInRootQuat).multiply(deltaInRoot).multiply(_parentInRootQuat);
  bone.quaternion.premultiply(_localDeltaQuat);
  bone.updateMatrix();
  bone.matrixWorld.multiplyMatrices(bone.parent.matrixWorld, bone.matrix);
}

function addRootSpaceBoneDelta(
  bone: THREE.Object3D | null,
  rx: number,
  ry: number,
  rz: number,
): void {
  if (!bone || !bone.parent) return;
  if (Math.abs(rx) + Math.abs(ry) + Math.abs(rz) < 0.0005) return;
  _deltaEuler.set(rx, ry, rz, 'YXZ');
  _deltaQuat.setFromEuler(_deltaEuler);
  addRootSpaceQuat(bone, _deltaQuat);
}

/**
 * Orients `bone` in character-root space so the vector from `originObj` to `endObj`
 * points cleanly along `targetDirInRoot` (completely independent of any rig's base idle arm pose!).
 */
function orientSegmentOnBoneInRoot(
  bone: THREE.Object3D | null,
  originObj: THREE.Object3D | null,
  endObj: THREE.Object3D | null,
  targetDirInRoot: THREE.Vector3,
  blend = 1.0,
): void {
  if (!bone || !bone.parent || !originObj || !endObj) return;
  originObj.getWorldPosition(_segOrigin);
  endObj.getWorldPosition(_segEnd);
  _curSegDir.subVectors(_segEnd, _segOrigin).applyQuaternion(_invRootWorldQuat);
  if (_curSegDir.lengthSq() < 1e-6) return;
  _curSegDir.normalize();

  _tgtSegDir.copy(targetDirInRoot);
  if (_tgtSegDir.lengthSq() < 1e-6) return;
  _tgtSegDir.normalize();

  const dot = _curSegDir.dot(_tgtSegDir);
  if (dot < -0.999) {
    _crossTmp.set(0, 1, 0);
    if (Math.abs(_curSegDir.y) > 0.9) _crossTmp.set(1, 0, 0);
    _crossTmp.cross(_curSegDir).normalize();
    _swingQuat.setFromAxisAngle(_crossTmp, Math.PI);
  } else {
    _swingQuat.setFromUnitVectors(_curSegDir, _tgtSegDir);
  }

  if (blend < 0.999) {
    _swingQuat.slerp(_identityQuat, 1 - blend);
  }
  addRootSpaceQuat(bone, _swingQuat);
  bone.updateMatrixWorld(true);
}

/**
 * Aligns the humeral axial roll of `upperBone` around `upperDirInRoot` so the elbow hinge bends
 * naturally toward `desiredForeDirInRoot` (or `fallbackPoleInRoot` when the arm is nearly extended),
 * preventing inverted or "chicken-wing" elbows inherited from Idle/Run/Jump clips.
 */
function alignHumeralPoleInRoot(
  upperBone: THREE.Object3D | null,
  elbowObj: THREE.Object3D | null,
  handObj: THREE.Object3D | null,
  upperDirInRoot: THREE.Vector3,
  desiredForeDirInRoot: THREE.Vector3,
  fallbackPoleInRoot: THREE.Vector3,
  blend = 0.85,
  rigKind = 'soldier',
): void {
  if (!upperBone || !upperBone.parent || !elbowObj || !handObj) return;
  elbowObj.getWorldPosition(_segMid);
  handObj.getWorldPosition(_segEnd);
  _curForeDir.subVectors(_segEnd, _segMid).applyQuaternion(_invRootWorldQuat);
  if (_curForeDir.lengthSq() < 1e-6) return;
  _curForeDir.normalize();

  _curPerp.copy(_curForeDir).addScaledVector(upperDirInRoot, -_curForeDir.dot(upperDirInRoot));
  if (_curPerp.lengthSq() < 0.015) {
    // Straight T-pose arm: derive anterior elbow hinge axis from posed upper-arm local Z axis in root space
    upperBone.getWorldQuaternion(_parentWorldQuat);
    _parentInRootQuat.multiplyQuaternions(_invRootWorldQuat, _parentWorldQuat);
    _curPerp.set(0, 0, rigKind === 'vrm' ? -1 : 1).applyQuaternion(_parentInRootQuat);
    _curPerp.addScaledVector(upperDirInRoot, -_curPerp.dot(upperDirInRoot));
    if (_curPerp.lengthSq() < 1e-4) return;
  }
  _curPerp.normalize();

  _tgtPerp.copy(desiredForeDirInRoot).addScaledVector(upperDirInRoot, -desiredForeDirInRoot.dot(upperDirInRoot));
  if (_tgtPerp.lengthSq() < 0.02) {
    _tgtPerp.copy(fallbackPoleInRoot).addScaledVector(upperDirInRoot, -fallbackPoleInRoot.dot(upperDirInRoot));
  }
  if (_tgtPerp.lengthSq() < 1e-4) return;
  _tgtPerp.normalize();

  const cosA = THREE.MathUtils.clamp(_curPerp.dot(_tgtPerp), -1, 1);
  const sinA = _crossTmp.crossVectors(_curPerp, _tgtPerp).dot(upperDirInRoot);
  const rollAngle = Math.atan2(sinA, cosA) * blend;
  if (Math.abs(rollAngle) < 0.005) return;
  _rollQuat.setFromAxisAngle(upperDirInRoot, rollAngle);
  addRootSpaceQuat(upperBone, _rollQuat);
  upperBone.updateMatrixWorld(true);
}

/**
 * Computes exact 2-bone analytical IK directions in character-root space so `handObj` reaches
 * `targetWorldPos` (e.g., lower katana tsuka handle during two-handed Parry Guard & Helm Breaker).
 */
function solveTwoBoneArmDirectionsInRoot(
  shoulderObj: THREE.Object3D | null,
  elbowObj: THREE.Object3D | null,
  handObj: THREE.Object3D | null,
  targetWorldPos: THREE.Vector3,
  poleDirInRoot: THREE.Vector3,
  outUpperDir: THREE.Vector3,
  outForeDir: THREE.Vector3,
): boolean {
  if (!shoulderObj || !elbowObj || !handObj) return false;
  shoulderObj.getWorldPosition(_segOrigin);
  elbowObj.getWorldPosition(_segMid);
  handObj.getWorldPosition(_segEnd);

  const l1 = _segOrigin.distanceTo(_segMid);
  const l2 = _segMid.distanceTo(_segEnd);
  if (l1 < 0.05 || l2 < 0.05) return false;

  _ikShoulderPos.copy(_segOrigin).sub(_rootWorldPos).applyQuaternion(_invRootWorldQuat);
  _ikTargetPos.copy(targetWorldPos).sub(_rootWorldPos).applyQuaternion(_invRootWorldQuat);

  _ikDir.subVectors(_ikTargetPos, _ikShoulderPos);
  const rawDist = _ikDir.length();
  if (rawDist < 1e-4) return false;
  _ikDir.divideScalar(rawDist);

  // Clamp reach slightly inside full extension so the elbow always maintains natural athletic bend
  const minReach = Math.abs(l1 - l2) + 0.04;
  const maxReach = (l1 + l2) * 0.975;
  const d = THREE.MathUtils.clamp(rawDist, minReach, maxReach);

  // Bend direction perpendicular to shoulder->target line, biased toward outward/downward elbow pole
  _ikPole.copy(poleDirInRoot).normalize();
  _ikBendPerp.copy(_ikPole).addScaledVector(_ikDir, -_ikPole.dot(_ikDir));
  if (_ikBendPerp.lengthSq() < 1e-4) {
    _ikBendPerp.set(0.6, -0.6, 0).addScaledVector(_ikDir, -0.6 * _ikDir.y);
  }
  _ikBendPerp.normalize();

  const cosAlpha = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  _ikElbowPos
    .copy(_ikShoulderPos)
    .addScaledVector(_ikDir, l1 * cosAlpha)
    .addScaledVector(_ikBendPerp, l1 * sinAlpha);

  // Target wrist slightly adjusted to clamped target point
  _ikTargetPos.copy(_ikShoulderPos).addScaledVector(_ikDir, d);

  outUpperDir.subVectors(_ikElbowPos, _ikShoulderPos).normalize();
  outForeDir.subVectors(_ikTargetPos, _ikElbowPos).normalize();
  return true;
}

/**
 * Smooth quadratic Bezier arc in direction space so limbs & katana sweep OUTWARD in front of
 * the character's torso (never cutting straight through the chest!).
 */
function setArcDir(
  out: THREE.Vector3,
  sx: number,
  sy: number,
  sz: number,
  mx: number,
  my: number,
  mz: number,
  ex: number,
  ey: number,
  ez: number,
  t: number,
): void {
  const c = Math.max(0, Math.min(1, t));
  const inv = 1 - c;
  const w0 = inv * inv;
  const w1 = 2 * inv * c;
  const w2 = c * c;
  out.set(w0 * sx + w1 * mx + w2 * ex, w0 * sy + w1 * my + w2 * ey, w0 * sz + w1 * mz + w2 * ez);
  if (out.lengthSq() < 1e-6) {
    out.set(0, 0, 1);
  } else {
    out.normalize();
  }
}

/**
 * Applies anatomically authentic ZZZ / Kenjutsu swordsmanship, weapon/scabbard interactions & sprint
 * biomechanics directly on top of the GLB/VRM rig right after `mixer.update(dt)`:
 * - ZZZ 3-phase timing curves (`sampleZzzAttackKinematics`): compressed coil -> hip-led burst -> zanshin settle
 * - Multi-target 2-bone left-hand IK (lower tsuka, halberd mid-shaft, left-hip saya thumbing, Chidori forearm brace)
 * - Dynamic hip-mounted scabbard pitch/yaw recoil & dorsal lower-back saya handling
 * - Grounded Zenkutsu-dachi leg lunges, pelvic twist lead, clavicle protraction & expressive finger poses
 */
export function applyKatanaCombatPose(
  actor: SpawnedActorModel,
  input: KatanaPoseInput,
): void {
  const { bones, visual } = actor;

  // For VRM / static-bind models without an AnimationMixer clip, reset bones to bind pose
  // cleanly every frame before applying skeletal combat kinematics & slerp smoothing
  if (!actor.mixer && actor.restPoseBones.length > 0) {
    for (let i = 0; i < actor.restPoseBones.length; i++) {
      actor.restPoseBones[i].quaternion.copy(actor.restPoseQuats[i]);
    }
  }

  // Reset root-relative visual transform cleanly every frame
  visual.position.set(0, actor.baseVisualY, 0);
  visual.rotation.order = 'YXZ';
  visual.rotation.set(0, 0, 0);

  if (!bones.rightArm && !bones.spine) return;

  const stance = input.stanceProfile ?? 'iaido';
  const isHandToHand = input.combatStyle === 'hand_to_hand';
  const poseStyle = input.poseStyle;
  const hasOffhandWeapon = !isHandToHand && Boolean(actor.leftKatana);
  // Show/hide melee weapons & scabbard seamlessly when switching between Combat Gods Hand-to-Hand and Blade Arts
  if (actor.katana) {
    actor.katana.visible = !isHandToHand;
  }
  if (actor.leftKatana) {
    actor.leftKatana.visible = !isHandToHand;
  }
  if (actor.saya) {
    actor.saya.visible = !isHandToHand;
  }
  // Default Sasuke Uchiha (phantom) stance to authentic sakate reverse grip (PI rad flip around handle)
  let gripFlipTarget = !isHandToHand && stance === 'phantom' ? Math.PI : 0;
  let kickPose: {
    rightHip: number;
    rightKnee: number;
    leftHip: number;
    leftKnee: number;
    hipRoll: number;
    rightHipYaw?: number;
    rightHipRoll?: number;
    rightAnklePitch?: number;
    rightToePitch?: number;
    leftAnklePitch?: number;
  } | null = null;

  // Subtle anatomical posture differences per operative (applied safely in root space without stretching bones)
  const hipStanceSplay =
    stance === 'colossus'
      ? 0.095
      : stance === 'greatsword'
        ? 0.065
        : stance === 'phantom'
          ? 0.045
          : stance === 'valkyrie'
            ? 0.042
            : stance === 'aegis'
              ? 0.042
              : 0.028;
  const shoulderRollPosture =
    stance === 'colossus'
      ? 0.1
      : stance === 'phantom'
        ? 0.06
        : stance === 'valkyrie'
          ? -0.06
          : stance === 'aegis'
            ? -0.02
            : 0.0;
  const shoulderHunchLift =
    stance === 'colossus'
      ? 0.065
      : stance === 'valkyrie'
        ? -0.035
        : stance === 'phantom'
          ? 0.03
          : 0.0;

  // Whole-body footwork & martial stance (+Z forward, +Y up, +X left, -X right)
  let stanceDrop = 0;  // Geometric knee-bend drop (keeps soles planted flush on floor)
  let hoverLift = 0;   // Aerial lift only for Rising Slash / Overdrive / back-hop / halberd vault
  let bodyYaw = 0;     // Grounded footwork turn (+Y turns left)
  let lungeFactor = 0; // +1 = left-foot-forward martial lunge, -1 = right-foot-forward
  let sideStep = 0;    // +1 = left lateral dodge step, -1 = right lateral dodge step

  // Torso kinetic chain (+X lean forward, +Y twist left, +Z bank right)
  let spineTwist = 0;
  let spineLean = 0;
  let spineRoll = 0;

  // Default Chudan ready targets (overridden cleanly per stance/attack)
  _rUpperTarget.set(-0.34, -0.78, 0.52).normalize();
  _rForearmTarget.set(0.14, 0.08, 0.98).normalize();
  _bladeTarget.set(-0.18, 0.62, 0.76).normalize();
  _lUpperTarget.set(0.36, -0.78, 0.51).normalize();
  _lForearmTarget.set(-0.28, 0.14, 0.95).normalize();
  _leftBladeTarget.set(0.36, 0.44, 0.82).normalize();
  _rElbowPole.set(-0.65, -0.7, -0.25).normalize();
  _lElbowPole.set(0.65, -0.7, -0.25).normalize();

  let clavYaw = 0;
  let clavLift = 0;
  let lClavYaw = 0;
  let poseLeftArm = true;
  let twoHandLowerHiltBlend = 0;
  let twoHandMidShaftBlend = 0;
  let leftHandSayaBlend = 0;
  let leftHandForearmBraceBlend = 0;
  let sayaRecoilPitch = 0;
  let sayaRecoilYaw = 0;
  let hipDropBias = 0;
  let pelvisTwistLead = 0;
  let comForwardShift = 0;
  let comLateralShift = 0;
  let rearHeelLift = 0;
  let rearFootPivotYaw = 0;
  let leadFootPivotYaw = 0;
  let stanceWidth = 0;
  let kneeCoil = 0;
  let hipsPitchBias = 0;
  let hipsRollBias = 0;
  let leadTurnout = 0;
  let rearTurnout = 0;
  let headTiltBias = 0;
  let leftCurlAmount = hasOffhandWeapon ? 0.78 : 0.36;
  let activeHitReaction: HitReactionAnatomyProfile | null = null;

  const dt = Math.max(0.001, Math.min(0.06, input.dt ?? 0.016));
  const ps = actor.poseState;
  const speedRatio = Math.max(0, Math.min(1.35, input.moveSpeedRatio ?? 1.0));
  const burstOff = Math.max(0, Math.min(1, input.burstOffRatio ?? 0));
  const turnTilt = Math.max(-1, Math.min(1, input.turnTilt ?? 0));
  const breathe = Math.sin(input.time * 2.2) * 0.024 + Math.sin(input.time * 1.1 + 0.6) * 0.010;
  const breathPhase = input.time * 1.95;
  const breathWave = Math.pow(0.5 - 0.5 * Math.cos(breathPhase), 1.45) * 2.0 - 1.0;
  const clavBreath = Math.sin(breathPhase - 0.40) * 0.032;
  const armBreath = Math.sin(breathPhase - 0.85) * 0.028;
  const bladeBreath = Math.sin(breathPhase - 1.25) * 0.036;
  const wd = Math.sin(input.time * 0.82) * 0.65 + Math.sin(input.time * 0.47 + 1.3) * 0.35;
  const subP = Math.max(0, Math.min(1, input.subProgress ?? 0.5));
  const airFlipP = Math.max(0, Math.min(1, input.airFlipProgress ?? 0));

  // Integrate continuous monotonic stride phase so speed changes never stutter leg/arm cycles
  const runFreqScale = stance === 'colossus' ? 0.88 : stance === 'greatsword' ? 0.94 : stance === 'phantom' ? 1.1 : 1.02;
  const targetRunFreq = THREE.MathUtils.lerp(7.2, 11.2, Math.min(1, THREE.MathUtils.smoothstep(speedRatio, 0.22, 0.85) + burstOff * 0.25)) * runFreqScale;
  if (input.mode === 'run') {
    ps.smoothedRunFreq = THREE.MathUtils.lerp(ps.smoothedRunFreq, targetRunFreq, 1 - Math.exp(-10 * dt));
    ps.stridePhase += dt * ps.smoothedRunFreq;
  } else {
    ps.smoothedRunFreq = THREE.MathUtils.lerp(ps.smoothedRunFreq, 7.2 * runFreqScale, 1 - Math.exp(-6 * dt));
  }

  if (input.mode === 'title') {
    if (stance === 'aegis') {
      // VITA-09: Bladed one-handed low-draw Gedan poise with left hand at hip saya
      bodyYaw = -0.66 + wd * 0.04;
      spineTwist = -0.26 + wd * 0.03;
      spineLean = 0.15 - breathWave * 0.022;
      spineRoll = 0.065 - wd * 0.018;
      hipsPitchBias = 0.05;
      hipsRollBias = -0.055 + wd * 0.018;
      headTiltBias = -0.06;
      comLateralShift = -0.028 + wd * 0.020;
      lungeFactor = 0.68 + wd * 0.05;
      stanceWidth = 0.16;
      kneeCoil = 0.26;
      leadTurnout = 0.12;
      rearTurnout = 0.44;
      stanceDrop = 0.105;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.36, -0.82 + armBreath, 0.44).normalize();
      _rForearmTarget.set(-0.20, -0.28 + armBreath, 0.94).normalize();
      _rElbowPole.set(-0.76, -0.56, -0.32).normalize();
      _bladeTarget.set(-0.42, -0.14 + bladeBreath, 0.90).normalize();
      _lUpperTarget.set(0.36, -0.78, 0.50).normalize();
      _lForearmTarget.set(-0.12, -0.08, 0.99).normalize();
      _lElbowPole.set(0.78, -0.44, -0.44).normalize();
      leftHandSayaBlend = 0.92;
      sayaRecoilPitch = -0.10;
      leftCurlAmount = 0.48;
    } else if (stance === 'phantom') {
      // SHIBU-X: Predatory low crouched reverse-grip shinobi stance
      gripFlipTarget = Math.PI;
      bodyYaw = 0.48 + wd * 0.045;
      spineTwist = 0.32 + wd * 0.03;
      spineLean = 0.32 - breathWave * 0.028;
      spineRoll = -0.075 + wd * 0.02;
      hipsPitchBias = 0.11;
      hipsRollBias = 0.065 - wd * 0.02;
      headTiltBias = 0.075;
      comLateralShift = 0.032 + wd * 0.022;
      lungeFactor = 0.80 + wd * 0.06;
      stanceWidth = 0.20;
      kneeCoil = 0.36 + wd * 0.03;
      leadTurnout = 0.14;
      rearTurnout = 0.46;
      rearHeelLift = 0.22;
      stanceDrop = 0.165;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.36, -0.80 + armBreath, 0.48).normalize();
      _rForearmTarget.set(-0.26, -0.34 + armBreath, 0.90).normalize();
      _rElbowPole.set(-0.78, -0.44, -0.44).normalize();
      _bladeTarget.set(-0.40, -0.24 + bladeBreath, -0.88).normalize();
      _lUpperTarget.set(0.34, -0.56 + armBreath, 0.75).normalize();
      _lForearmTarget.set(-0.18, 0.12 + armBreath, 0.98).normalize();
      _lElbowPole.set(0.76, -0.58, -0.28).normalize();
      leftCurlAmount = 0.18;
    } else if (stance === 'valkyrie') {
      // FUMIRIYA: Poised wide diagonal halberd lancer stance
      bodyYaw = -0.42 + wd * 0.04;
      spineTwist = -0.20 + wd * 0.025;
      spineLean = 0.11 - breathWave * 0.022;
      spineRoll = 0.065 - wd * 0.016;
      hipsRollBias = -0.055 + wd * 0.018;
      headTiltBias = -0.05;
      comLateralShift = -0.024 + wd * 0.018;
      lungeFactor = 0.64 + wd * 0.05;
      stanceWidth = 0.16;
      kneeCoil = 0.26;
      leadTurnout = 0.12;
      rearTurnout = 0.40;
      stanceDrop = 0.095;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.26, -0.74 + armBreath, 0.62).normalize();
      _rForearmTarget.set(0.28, 0.08 + armBreath, 0.95).normalize();
      _rElbowPole.set(-0.74, -0.60, -0.30).normalize();
      _bladeTarget.set(-0.28, 0.68 + bladeBreath, 0.68).normalize();
      _lUpperTarget.set(0.32, -0.68, 0.66).normalize();
      _lForearmTarget.set(-0.34, 0.12, 0.93).normalize();
      _lElbowPole.set(0.74, -0.60, -0.30).normalize();
      twoHandLowerHiltBlend = 0.96;
      twoHandMidShaftBlend = 0.52;
      leftCurlAmount = 0.88;
    } else if (stance === 'greatsword') {
      // VANGUARD-7: Heavy two-handed Waki / Odachi stance with both hands cleanly seated on hilt
      bodyYaw = -0.46 + wd * 0.04;
      spineTwist = -0.24 + wd * 0.03;
      spineLean = 0.17 - breathWave * 0.026;
      spineRoll = 0.072 - wd * 0.018;
      hipsPitchBias = 0.08;
      hipsRollBias = -0.06 + wd * 0.02;
      headTiltBias = -0.06;
      comLateralShift = -0.028 + wd * 0.024;
      lungeFactor = 0.70 + wd * 0.06;
      stanceWidth = 0.18;
      kneeCoil = 0.30 + wd * 0.03;
      leadTurnout = 0.14;
      rearTurnout = 0.44;
      stanceDrop = 0.118;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.22, -0.74 + armBreath, 0.63).normalize();
      _rForearmTarget.set(0.38, 0.04 + armBreath, 0.92).normalize();
      _rElbowPole.set(-0.74, -0.60, -0.30).normalize();
      _bladeTarget.set(-0.42, 0.64 + bladeBreath, 0.64).normalize();
      _lUpperTarget.set(0.30, -0.68, 0.66).normalize();
      _lForearmTarget.set(-0.38, 0.06, 0.92).normalize();
      _lElbowPole.set(0.72, -0.62, -0.30).normalize();
      twoHandLowerHiltBlend = 0.98;
      leftCurlAmount = 0.90;
    } else if (stance === 'colossus') {
      // KENSEI-BOT: Broad grounded Oni-Mech titan stance with right-shoulder Kanabo carry
      bodyYaw = -0.36 + wd * 0.035;
      spineTwist = -0.22 + wd * 0.025;
      spineLean = 0.15 - breathWave * 0.024;
      spineRoll = 0.06 - wd * 0.016;
      hipsRollBias = -0.05 + wd * 0.018;
      comLateralShift = -0.022 + wd * 0.020;
      lungeFactor = 0.58 + wd * 0.04;
      stanceWidth = 0.20;
      kneeCoil = 0.28;
      leadTurnout = 0.14;
      rearTurnout = 0.36;
      stanceDrop = 0.105;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.62, 0.22 + armBreath, 0.75).normalize();
      _rForearmTarget.set(0.18, 0.74 + armBreath * 0.6, -0.65).normalize();
      _bladeTarget.set(-0.28, 0.44 + bladeBreath, -0.85).normalize();
      _lUpperTarget.set(0.48, -0.68 + armBreath, 0.55).normalize();
      _lForearmTarget.set(-0.24, 0.18, 0.95).normalize();
      leftCurlAmount = 0.92;
    } else {
      // RAIKIRI-01: Composed low-diagonal Iaido showcase with left hand resting on hip saya koiguchi
      bodyYaw = -0.46 + wd * 0.04;
      spineTwist = -0.22 + wd * 0.03;
      spineLean = 0.09 - breathWave * 0.022;
      spineRoll = 0.075 - wd * 0.018;
      hipsPitchBias = 0.04;
      hipsRollBias = -0.065 + wd * 0.018;
      headTiltBias = -0.055;
      comLateralShift = -0.032 + wd * 0.020;
      lungeFactor = 0.54 + wd * 0.05;
      stanceWidth = 0.15;
      kneeCoil = 0.18;
      leadTurnout = 0.12;
      rearTurnout = 0.38;
      stanceDrop = 0.075;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.34, -0.86 + armBreath, 0.38).normalize();
      _rForearmTarget.set(-0.18, -0.42 + armBreath, 0.89).normalize();
      _rElbowPole.set(-0.76, -0.56, -0.32).normalize();
      _bladeTarget.set(-0.44, -0.26 + bladeBreath, 0.86).normalize();
      _lUpperTarget.set(0.36, -0.78, 0.50).normalize();
      _lForearmTarget.set(-0.12, -0.08, 0.99).normalize();
      _lElbowPole.set(0.78, -0.44, -0.44).normalize();
      leftHandSayaBlend = 0.94;
      sayaRecoilPitch = -0.14;
      leftCurlAmount = 0.46;
    }
  } else if (input.mode === 'idle') {
    if (isHandToHand) {
      // Asymmetric coiled Combat Gods martial guard: fists staggered, rhythmic boxer bounce & live heel pulse
      const bounceWave = Math.sin(input.time * 3.6);
      const boxerBounce = (Math.sqrt(bounceWave * bounceWave + 0.12) - Math.sqrt(0.12)) * 0.022;
      const swayCos = Math.cos(input.time * 1.8) * 0.024;
      bodyYaw = -0.50 + wd * 0.05;
      spineTwist = -0.26 + wd * 0.035;
      spineLean = 0.20 - breathWave * 0.022;
      spineRoll = 0.065 + swayCos * 0.4;
      hipsPitchBias = 0.08;
      hipsRollBias = -0.055 + wd * 0.02;
      headTiltBias = -0.06;
      comLateralShift = -0.022 + wd * 0.024;
      lungeFactor = 0.74 + wd * 0.05;
      stanceWidth = 0.18;
      kneeCoil = 0.32;
      leadTurnout = 0.12;
      rearTurnout = 0.44;
      stanceDrop = 0.12 + boxerBounce;
      rearHeelLift = 0.18 + boxerBounce * 2.4;
      clavLift = Math.max(0, clavBreath * 0.9);
      _rUpperTarget.set(-0.34, -0.56 + armBreath + swayCos * 0.5, 0.76).normalize();
      _rForearmTarget.set(0.30, 0.68 + swayCos * 0.4, 0.67).normalize();
      _rElbowPole.set(-0.72, -0.64, -0.26).normalize();
      _lUpperTarget.set(0.26, -0.44 + armBreath - swayCos * 0.5, 0.86).normalize();
      _lForearmTarget.set(-0.18, 0.42 - swayCos * 0.4, 0.89).normalize();
      _lElbowPole.set(0.72, -0.64, -0.26).normalize();
      leftCurlAmount = 0.96;
    } else if (stance === 'aegis') {
      bodyYaw = -0.66 + wd * 0.04;
      spineTwist = -0.26 + wd * 0.03;
      spineLean = 0.15 - breathWave * 0.022;
      spineRoll = 0.065 - wd * 0.018;
      hipsPitchBias = 0.05;
      hipsRollBias = -0.055 + wd * 0.018;
      headTiltBias = -0.06;
      comLateralShift = -0.028 + wd * 0.020;
      lungeFactor = 0.68 + wd * 0.05;
      stanceWidth = 0.16;
      kneeCoil = 0.26;
      leadTurnout = 0.12;
      rearTurnout = 0.44;
      stanceDrop = 0.105;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.36, -0.82 + armBreath, 0.44).normalize();
      _rForearmTarget.set(-0.20, -0.28 + armBreath, 0.94).normalize();
      _rElbowPole.set(-0.76, -0.56, -0.32).normalize();
      _bladeTarget.set(-0.42, -0.14 + bladeBreath, 0.90).normalize();
      _lUpperTarget.set(0.36, -0.78, 0.50).normalize();
      _lForearmTarget.set(-0.12, -0.08, 0.99).normalize();
      _lElbowPole.set(0.78, -0.44, -0.44).normalize();
      leftHandSayaBlend = 0.92;
      sayaRecoilPitch = -0.08 + breathWave * 0.02;
      leftCurlAmount = 0.48;
    } else if (stance === 'phantom') {
      gripFlipTarget = Math.PI;
      bodyYaw = 0.48 + wd * 0.045;
      spineTwist = 0.32 + wd * 0.03;
      spineLean = 0.32 - breathWave * 0.028;
      spineRoll = -0.075 + wd * 0.02;
      hipsPitchBias = 0.11;
      hipsRollBias = 0.065 - wd * 0.02;
      headTiltBias = 0.075;
      comLateralShift = 0.032 + wd * 0.022;
      lungeFactor = 0.80 + wd * 0.06;
      stanceWidth = 0.20;
      kneeCoil = 0.36 + wd * 0.03;
      leadTurnout = 0.14;
      rearTurnout = 0.46;
      rearHeelLift = 0.22;
      stanceDrop = 0.165;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.36, -0.80 + armBreath, 0.48).normalize();
      _rForearmTarget.set(-0.26, -0.34 + armBreath, 0.90).normalize();
      _rElbowPole.set(-0.78, -0.44, -0.44).normalize();
      _bladeTarget.set(-0.40, -0.24 + bladeBreath, -0.88).normalize();
      _lUpperTarget.set(0.34, -0.56 + armBreath, 0.75).normalize();
      _lForearmTarget.set(-0.18, 0.12 + armBreath, 0.98).normalize();
      _lElbowPole.set(0.76, -0.58, -0.28).normalize();
      leftCurlAmount = 0.18;
    } else if (stance === 'valkyrie') {
      bodyYaw = -0.42 + wd * 0.04;
      spineTwist = -0.20 + wd * 0.025;
      spineLean = 0.11 - breathWave * 0.022;
      spineRoll = 0.065 - wd * 0.016;
      hipsRollBias = -0.055 + wd * 0.018;
      headTiltBias = -0.05;
      comLateralShift = -0.024 + wd * 0.018;
      lungeFactor = 0.64 + wd * 0.05;
      stanceWidth = 0.16;
      kneeCoil = 0.26;
      leadTurnout = 0.12;
      rearTurnout = 0.40;
      stanceDrop = 0.095;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.26, -0.74 + armBreath, 0.62).normalize();
      _rForearmTarget.set(0.28, 0.08 + armBreath, 0.95).normalize();
      _rElbowPole.set(-0.74, -0.60, -0.30).normalize();
      _bladeTarget.set(-0.28, 0.68 + bladeBreath, 0.68).normalize();
      _lUpperTarget.set(0.32, -0.68, 0.66).normalize();
      _lForearmTarget.set(-0.34, 0.12, 0.93).normalize();
      _lElbowPole.set(0.74, -0.60, -0.30).normalize();
      twoHandLowerHiltBlend = 0.96;
      twoHandMidShaftBlend = 0.52;
      leftCurlAmount = 0.88;
    } else if (stance === 'greatsword') {
      bodyYaw = -0.46 + wd * 0.04;
      spineTwist = -0.24 + wd * 0.03;
      spineLean = 0.17 - breathWave * 0.026;
      spineRoll = 0.072 - wd * 0.018;
      hipsPitchBias = 0.08;
      hipsRollBias = -0.06 + wd * 0.02;
      headTiltBias = -0.06;
      comLateralShift = -0.028 + wd * 0.024;
      lungeFactor = 0.70 + wd * 0.06;
      stanceWidth = 0.18;
      kneeCoil = 0.30 + wd * 0.03;
      leadTurnout = 0.14;
      rearTurnout = 0.44;
      stanceDrop = 0.118;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.22, -0.74 + armBreath, 0.63).normalize();
      _rForearmTarget.set(0.38, 0.04 + armBreath, 0.92).normalize();
      _rElbowPole.set(-0.74, -0.60, -0.30).normalize();
      _bladeTarget.set(-0.42, 0.64 + bladeBreath, 0.64).normalize();
      _lUpperTarget.set(0.30, -0.68, 0.66).normalize();
      _lForearmTarget.set(-0.38, 0.06, 0.92).normalize();
      _lElbowPole.set(0.72, -0.62, -0.30).normalize();
      twoHandLowerHiltBlend = 0.98;
      leftCurlAmount = 0.90;
    } else if (stance === 'colossus') {
      bodyYaw = -0.36 + wd * 0.035;
      spineTwist = -0.22 + wd * 0.025;
      spineLean = 0.15 - breathWave * 0.024;
      spineRoll = 0.06 - wd * 0.016;
      hipsRollBias = -0.05 + wd * 0.018;
      comLateralShift = -0.022 + wd * 0.020;
      lungeFactor = 0.58 + wd * 0.04;
      stanceWidth = 0.20;
      kneeCoil = 0.28;
      leadTurnout = 0.14;
      rearTurnout = 0.36;
      stanceDrop = 0.105;
      clavLift = clavBreath;
      _rUpperTarget.set(-0.60, 0.18 + armBreath, 0.78).normalize();
      _rForearmTarget.set(0.16, 0.72 + armBreath * 0.6, -0.67).normalize();
      _bladeTarget.set(-0.26, 0.42 + bladeBreath, -0.87).normalize();
      _lUpperTarget.set(0.48, -0.68 + armBreath, 0.55).normalize();
      _lForearmTarget.set(-0.24, 0.18, 0.95).normalize();
      leftCurlAmount = 0.92;
    } else {
      // Coiled bladed 2H Chudan-no-Kamae (Sekiro / Wuthering Waves readiness)
      bodyYaw = -0.56 + wd * 0.045;
      spineTwist = -0.24 + wd * 0.035;
      spineLean = 0.21 - breathWave * 0.026;
      spineRoll = 0.068 - wd * 0.020;
      hipsPitchBias = 0.08;
      hipsRollBias = -0.055 + wd * 0.022;
      headTiltBias = -0.065;
      comLateralShift = -0.025 + wd * 0.026;
      lungeFactor = 0.72 + wd * 0.065;
      stanceWidth = 0.16;
      kneeCoil = 0.30 + wd * 0.03;
      leadTurnout = 0.12;
      rearTurnout = 0.42;
      rearHeelLift = 0.16 + Math.max(0, wd) * 0.05;
      stanceDrop = 0.125;
      clavLift = clavBreath;
      clavYaw = 0.06;
      _rUpperTarget.set(-0.28, -0.76 + armBreath, 0.58).normalize();
      _rForearmTarget.set(0.34, 0.02 + armBreath * 0.8, 0.94).normalize();
      _rElbowPole.set(-0.76, -0.58, -0.28).normalize();
      _bladeTarget.set(-0.18 + bladeBreath * 0.35, 0.40 + bladeBreath, 0.90).normalize();
      _lUpperTarget.set(0.30, -0.72 + armBreath, 0.62).normalize();
      _lForearmTarget.set(-0.34, 0.04 + armBreath * 0.8, 0.94).normalize();
      _lElbowPole.set(0.76, -0.58, -0.28).normalize();
      twoHandLowerHiltBlend = 0.96;
      leftCurlAmount = 0.86;
    }
  } else if (input.mode === 'zanshin') {
    if (isHandToHand) {
      // Stylish Zenless Zone Zero–inspired martial arts follow-through settle before returning to guard
      const hold =
        subP < 0.44
          ? 1 - smootherStep01(subP / 0.44) * 0.14
          : 0.86 * (1 - smootherStep01((subP - 0.44) / 0.56));
      const settlePulse = subP > 0.14 && subP < 0.68 ? Math.sin(((subP - 0.14) / 0.54) * Math.PI) : 0;
      const endedPalmCannon =
        input.lastAttackId === 'combo_6' ||
        input.lastAttackId === 'combo_3' ||
        input.lastAttackId === 'counter_1' ||
        input.lastAttackId === 'special_shockwave';
      const endedKickFinisher =
        input.lastAttackId === 'combo_4' ||
        input.lastAttackId === 'combo_5' ||
        input.lastAttackId === 'heavy_roundhouse';
      const endedUppercut =
        input.lastAttackId === 'rising_slash' || input.lastAttackId === 'counter_3';

      if (endedPalmCannon) {
        // Rooted Taiji/Karate double-palm exhale hold -> crisp draw-back into high boxing guard
        lungeFactor = THREE.MathUtils.lerp(0.32, 0.72, hold);
        stanceDrop = THREE.MathUtils.lerp(0.048, 0.105, hold);
        bodyYaw = THREE.MathUtils.lerp(-0.22, 0.34, hold);
        spineTwist = THREE.MathUtils.lerp(-0.14, 0.36, hold);
        spineLean = THREE.MathUtils.lerp(0.08, 0.20, hold) + breathe * 0.35;
        spineRoll = -0.05 * hold;
        comForwardShift = 0.08 * hold;
        _rUpperTarget.set(THREE.MathUtils.lerp(-0.34, 0.16, hold), THREE.MathUtils.lerp(-0.36, -0.08, hold) + breathe * 0.4, 0.88).normalize();
        _rForearmTarget.set(THREE.MathUtils.lerp(-0.18, 0.08, hold), THREE.MathUtils.lerp(0.38, 0.06, hold), 0.94).normalize();
        _lUpperTarget.set(THREE.MathUtils.lerp(0.36, 0.32, hold), THREE.MathUtils.lerp(-0.32, -0.44, hold) + breathe * 0.4, 0.82).normalize();
        _lForearmTarget.set(0.18, THREE.MathUtils.lerp(0.42, 0.16, hold), 0.90).normalize();
        leftCurlAmount = THREE.MathUtils.lerp(0.84, 0.18, hold);
      } else if (endedKickFinisher) {
        // Post-kick balanced pivot drop -> snappy shoulder-roll & guard snap
        lungeFactor = THREE.MathUtils.lerp(0.34, -0.56, hold);
        stanceDrop = THREE.MathUtils.lerp(0.045, 0.086, hold);
        bodyYaw = THREE.MathUtils.lerp(-0.22, -0.46 + settlePulse * 0.12, hold);
        spineTwist = THREE.MathUtils.lerp(-0.14, -0.34, hold);
        spineLean = THREE.MathUtils.lerp(0.08, 0.12, hold) + breathe * 0.35;
        spineRoll = 0.09 * hold;
        comLateralShift = 0.05 * hold;
        _rUpperTarget.set(-0.44, -0.34 + settlePulse * 0.12 + breathe * 0.4, 0.78).normalize();
        _rForearmTarget.set(-0.24, 0.54, 0.80).normalize();
        _lUpperTarget.set(0.48, -0.42 + breathe * 0.4, 0.72).normalize();
        _lForearmTarget.set(0.26, 0.56, 0.78).normalize();
        leftCurlAmount = 0.88;
      } else if (endedUppercut) {
        // Rising dragon-fist cool-down: coiled uppercut hold easing smoothly down into ready stance
        lungeFactor = THREE.MathUtils.lerp(0.34, 0.60, hold);
        stanceDrop = THREE.MathUtils.lerp(0.042, 0.072, hold);
        bodyYaw = THREE.MathUtils.lerp(-0.22, 0.28, hold);
        spineTwist = THREE.MathUtils.lerp(-0.14, 0.30, hold);
        spineLean = THREE.MathUtils.lerp(0.08, -0.04, hold) + breathe * 0.35;
        _rUpperTarget.set(THREE.MathUtils.lerp(-0.34, -0.18, hold), THREE.MathUtils.lerp(-0.36, 0.34 - settlePulse * 0.14, hold), 0.82).normalize();
        _rForearmTarget.set(-0.22, THREE.MathUtils.lerp(0.56, 0.82, hold), THREE.MathUtils.lerp(0.78, 0.50, hold)).normalize();
        _lUpperTarget.set(0.38, -0.38 + breathe * 0.4, 0.82).normalize();
        _lForearmTarget.set(0.20, 0.52, 0.82).normalize();
        leftCurlAmount = 0.88;
      } else {
        // Crisp jab/hook shoulder-roll recoil -> rhythmic boxing guard reset
        lungeFactor = THREE.MathUtils.lerp(0.34, 0.48, hold);
        stanceDrop = THREE.MathUtils.lerp(0.045, 0.074, hold);
        bodyYaw = THREE.MathUtils.lerp(-0.22, -0.36 + settlePulse * 0.1, hold);
        spineTwist = THREE.MathUtils.lerp(-0.14, -0.24, hold);
        spineLean = THREE.MathUtils.lerp(0.08, 0.14, hold) + breathe * 0.35;
        spineRoll = 0.06 * hold;
        _rUpperTarget.set(-0.36, -0.36 + breathe * 0.4, 0.84).normalize();
        _rForearmTarget.set(-0.26, 0.62, 0.74).normalize();
        _lUpperTarget.set(0.38, -0.32 + breathe * 0.4, 0.86).normalize();
        _lForearmTarget.set(0.22, 0.64, 0.72).normalize();
        leftCurlAmount = 0.9;
      }
    } else {
      // Direction-matched zanshin easing smoothly from each katana combo endpoint back into 2H Chudan
      stanceWidth = 0.13;
      kneeCoil = 0.18;
      leadTurnout = 0.10;
      rearTurnout = 0.30;
      hipsPitchBias = 0.05;
      const hold =
        subP < 0.42
          ? 1 - smootherStep01(subP / 0.42) * 0.18
          : 0.82 * (1 - smootherStep01((subP - 0.42) / 0.58));
      const chiburiFlick = subP > 0.18 && subP < 0.62 ? Math.sin(((subP - 0.18) / 0.44) * Math.PI) : 0;
      const endLeft = input.lastAttackId === 'combo_1' || input.lastAttackId === 'combo_3' || input.lastAttackId === 'spin_slash';
      const endHighR = input.lastAttackId === 'combo_2' || input.lastAttackId === 'rising_slash';
      const endThrust = input.lastAttackId === 'combo_4' || input.lastAttackId === 'counter_strike';
      const endJodan = input.lastAttackId === 'combo_5';
      const endHeavy = input.lastAttackId === 'combo_6' || input.lastAttackId === 'helm_breaker' || input.lastAttackId === 'counter_3';
      const recoilSettle = endHeavy ? Math.sin(Math.min(1, subP * 1.45) * Math.PI) * 0.04 : 0;

      lungeFactor = THREE.MathUtils.lerp(
        0.34,
        endHeavy ? 0.84 : endThrust ? 0.86 : endHighR || endJodan ? 0.30 : 0.78,
        hold,
      );
      stanceDrop =
        THREE.MathUtils.lerp(
          0.056,
          endHeavy ? 0.150 : endThrust ? 0.132 : endHighR || endJodan ? 0.068 : 0.112,
          hold,
        ) + recoilSettle;
      bodyYaw = THREE.MathUtils.lerp(
        -0.30,
        endLeft ? 0.40 : endHighR ? -0.40 : endThrust ? 0.24 : endJodan ? -0.24 : endHeavy ? 0.16 : 0.30,
        hold,
      );
      spineTwist = THREE.MathUtils.lerp(
        -0.18,
        endLeft ? 0.42 : endHighR ? -0.42 : endThrust ? 0.28 : endJodan ? -0.24 : endHeavy ? 0.20 : 0.30,
        hold,
      );
      spineLean = THREE.MathUtils.lerp(
        0.10,
        endHeavy ? 0.30 : endThrust ? 0.26 : endJodan ? -0.06 : endHighR ? 0.08 : 0.20,
        hold,
      );
      spineRoll = THREE.MathUtils.lerp(0.0, endLeft ? -0.08 : endHighR ? 0.09 : 0.0, hold);

      if (endLeft) {
        _rUpperTarget.set(THREE.MathUtils.lerp(-0.42, 0.46, hold), THREE.MathUtils.lerp(-0.58, -0.34 + chiburiFlick * 0.14, hold), THREE.MathUtils.lerp(0.68, 0.78, hold)).normalize();
        _rForearmTarget.set(THREE.MathUtils.lerp(-0.08, 0.66 - chiburiFlick * 0.22, hold), THREE.MathUtils.lerp(0.06, -0.22 + chiburiFlick * 0.12, hold), THREE.MathUtils.lerp(0.99, 0.66, hold)).normalize();
        _bladeTarget.set(THREE.MathUtils.lerp(-0.10, 0.76 - chiburiFlick * 0.26, hold), THREE.MathUtils.lerp(0.44, -0.22 + chiburiFlick * 0.16, hold), THREE.MathUtils.lerp(0.89, 0.61, hold)).normalize();
        _lUpperTarget.set(0.42, -0.54, 0.73).normalize();
        _lForearmTarget.set(THREE.MathUtils.lerp(-0.28, 0.12, hold), THREE.MathUtils.lerp(0.12, -0.18, hold), 0.96).normalize();
        if (subP < 0.45 && !hasOffhandWeapon) {
          twoHandLowerHiltBlend = (1 - subP / 0.45) * 0.56;
          leftCurlAmount = 0.70;
        }
      } else if (endHighR) {
        _rUpperTarget.set(THREE.MathUtils.lerp(-0.42, -0.62, hold), THREE.MathUtils.lerp(-0.58, 0.40 + chiburiFlick * 0.10, hold), THREE.MathUtils.lerp(0.68, 0.62, hold)).normalize();
        _rForearmTarget.set(THREE.MathUtils.lerp(-0.08, -0.62 - chiburiFlick * 0.16, hold), THREE.MathUtils.lerp(0.06, 0.46 + chiburiFlick * 0.10, hold), THREE.MathUtils.lerp(0.99, 0.56, hold)).normalize();
        _bladeTarget.set(THREE.MathUtils.lerp(-0.10, -0.72 - chiburiFlick * 0.18, hold), THREE.MathUtils.lerp(0.44, 0.44 + chiburiFlick * 0.12, hold), THREE.MathUtils.lerp(0.89, 0.53, hold)).normalize();
        _lUpperTarget.set(0.48, -0.54, THREE.MathUtils.lerp(0.68, -0.32, hold)).normalize();
        _lForearmTarget.set(THREE.MathUtils.lerp(-0.28, 0.34, hold), -0.16, THREE.MathUtils.lerp(0.95, -0.52, hold)).normalize();
        leftCurlAmount = 0.48;
      } else if (endThrust) {
        _rUpperTarget.set(THREE.MathUtils.lerp(-0.42, -0.06, hold), THREE.MathUtils.lerp(-0.58, -0.04, hold), THREE.MathUtils.lerp(0.68, 0.995, hold)).normalize();
        _rForearmTarget.set(THREE.MathUtils.lerp(-0.08, 0.0, hold), THREE.MathUtils.lerp(0.06, 0.04, hold), 0.999).normalize();
        _bladeTarget.set(THREE.MathUtils.lerp(-0.10, 0.0, hold), THREE.MathUtils.lerp(0.44, 0.08, hold), THREE.MathUtils.lerp(0.89, 0.99, hold)).normalize();
        _lUpperTarget.set(0.34, -0.46, 0.82).normalize();
        _lForearmTarget.set(-0.54, 0.12, 0.83).normalize();
        leftHandForearmBraceBlend = hasOffhandWeapon ? 0 : 0.72 * hold;
        leftCurlAmount = 0.70;
      } else if (endJodan) {
        _rUpperTarget.set(THREE.MathUtils.lerp(-0.42, -0.26, hold), THREE.MathUtils.lerp(-0.58, 0.72, hold), THREE.MathUtils.lerp(0.68, 0.60, hold)).normalize();
        _rForearmTarget.set(THREE.MathUtils.lerp(-0.08, -0.12, hold), THREE.MathUtils.lerp(0.06, 0.80, hold), THREE.MathUtils.lerp(0.99, 0.56, hold)).normalize();
        _bladeTarget.set(THREE.MathUtils.lerp(-0.10, -0.18, hold), THREE.MathUtils.lerp(0.44, 0.78, hold), THREE.MathUtils.lerp(0.89, 0.60, hold)).normalize();
        _lUpperTarget.set(0.30, THREE.MathUtils.lerp(-0.56, 0.62, hold), THREE.MathUtils.lerp(0.76, 0.70, hold)).normalize();
        _lForearmTarget.set(-0.18, THREE.MathUtils.lerp(0.12, 0.76, hold), THREE.MathUtils.lerp(0.96, 0.62, hold)).normalize();
        twoHandLowerHiltBlend = hasOffhandWeapon ? 0 : 0.85 * hold;
        leftCurlAmount = 0.84;
      } else if (endHeavy) {
        _rUpperTarget.set(THREE.MathUtils.lerp(-0.42, -0.08, hold), THREE.MathUtils.lerp(-0.58, -0.54, hold), THREE.MathUtils.lerp(0.68, 0.82, hold)).normalize();
        _rForearmTarget.set(THREE.MathUtils.lerp(-0.08, 0.10, hold), THREE.MathUtils.lerp(0.06, -0.60, hold), THREE.MathUtils.lerp(0.99, 0.78, hold)).normalize();
        _bladeTarget.set(THREE.MathUtils.lerp(-0.10, 0.08, hold), THREE.MathUtils.lerp(0.44, -0.52, hold), THREE.MathUtils.lerp(0.89, 0.85, hold)).normalize();
        _lUpperTarget.set(0.28, -0.52, 0.80).normalize();
        _lForearmTarget.set(-0.12, THREE.MathUtils.lerp(0.12, -0.52, hold), THREE.MathUtils.lerp(0.96, 0.84, hold)).normalize();
        if (subP < 0.45 && !hasOffhandWeapon) {
          twoHandLowerHiltBlend = (1 - subP / 0.45) * 0.85;
          leftCurlAmount = 0.78;
        }
      } else {
        _rUpperTarget.set(THREE.MathUtils.lerp(-0.42, -0.44, hold), THREE.MathUtils.lerp(-0.58, -0.38 + chiburiFlick * 0.14, hold), THREE.MathUtils.lerp(0.68, 0.76, hold)).normalize();
        _rForearmTarget.set(THREE.MathUtils.lerp(-0.08, 0.20 - chiburiFlick * 0.24, hold), THREE.MathUtils.lerp(0.06, 0.04 + chiburiFlick * 0.10, hold), THREE.MathUtils.lerp(0.99, 0.88, hold)).normalize();
        _bladeTarget.set(THREE.MathUtils.lerp(-0.10, 0.16 - chiburiFlick * 0.36, hold), THREE.MathUtils.lerp(0.44, 0.28 + chiburiFlick * 0.14, hold), THREE.MathUtils.lerp(0.89, 0.78, hold)).normalize();
        _lUpperTarget.set(0.40, -0.58, 0.68).normalize();
        _lForearmTarget.set(-0.24, 0.14, 0.96).normalize();
      }
      _leftBladeTarget.set(0.44, 0.32, 0.84).normalize();
      if (!endHeavy && !endJodan && !endThrust) {
        leftHandSayaBlend = THREE.MathUtils.smoothstep(subP, 0.50, 0.95) * 0.68;
        sayaRecoilPitch = -0.14 * leftHandSayaBlend;
        leftCurlAmount = THREE.MathUtils.lerp(leftCurlAmount, 0.58, leftHandSayaBlend);
      }
    }
  } else if (input.mode === 'land') {
    const impact = Math.max(0.4, Math.min(1.0, input.landingImpact ?? 0.75));
    const absorb = Math.sin(Math.min(1, subP * 1.1) * Math.PI);
    lungeFactor = THREE.MathUtils.lerp(0.64, 0.34, subP);
    stanceDrop = 0.04 + 0.135 * impact * absorb;
    bodyYaw = THREE.MathUtils.lerp(-0.14, -0.22, subP);
    spineTwist = -0.18 * absorb;
    spineLean = 0.08 + 0.24 * impact * absorb;
    spineRoll = 0.06 * absorb;
    _rUpperTarget.set(-0.56, -0.58, 0.58).normalize();
    _rForearmTarget.set(-0.24, -0.06, 0.97).normalize();
    _bladeTarget.set(-0.58, 0.26, 0.77).normalize();
    _lUpperTarget.set(0.58, -0.44, 0.68).normalize();
    _lForearmTarget.set(0.28, 0.18, 0.94).normalize();
    _leftBladeTarget.set(0.58, 0.22, 0.78).normalize();
    leftCurlAmount = hasOffhandWeapon ? 0.78 : 0.48;
  } else if (input.mode === 'stop') {
    // Wuthering Waves composed braking stop-plant: grounded front-foot brace settling upright smoothly
    const brake = Math.sin(Math.min(1, subP * 1.15) * Math.PI);
    const easeOut = smootherStep01(subP);
    lungeFactor = THREE.MathUtils.lerp(0.84, 0.36, easeOut);
    stanceDrop = 0.044 + 0.070 * brake;
    bodyYaw = THREE.MathUtils.lerp(-0.34, -0.18, easeOut);
    spineTwist = THREE.MathUtils.lerp(0.22, -0.12, easeOut);
    spineLean = THREE.MathUtils.lerp(-0.12, 0.08, easeOut);
    spineRoll = -turnTilt * 0.16 * (1 - easeOut) + 0.07 * brake;
    pelvisTwistLead = 0.12 * brake;
    if (isHandToHand) {
      // Lead arm braced low-tight across chest, rear arm flung wide-back for aggressive skid counterbalance
      _rUpperTarget.set(-0.62, -0.34, THREE.MathUtils.lerp(-0.71, 0.28, subP)).normalize();
      _rForearmTarget.set(-0.44, -0.16, THREE.MathUtils.lerp(-0.88, 0.65, subP)).normalize();
      _rElbowPole.set(-0.78, 0.22, -0.58).normalize();
      _lUpperTarget.set(0.42, -0.46, 0.78).normalize();
      _lForearmTarget.set(-0.52, 0.18, 0.83).normalize();
      _lElbowPole.set(0.72, -0.52, -0.44).normalize();
      leftCurlAmount = 0.92;
    } else {
      _rUpperTarget.set(-0.52, -0.62, THREE.MathUtils.lerp(-0.36, 0.48, subP)).normalize();
      _rForearmTarget.set(-0.26, -0.12, THREE.MathUtils.lerp(-0.52, 0.9, subP)).normalize();
      _bladeTarget.set(-0.42, 0.28, THREE.MathUtils.lerp(-0.45, 0.85, subP)).normalize();
      _lUpperTarget.set(0.46, -0.58, 0.68).normalize();
      _lForearmTarget.set(-0.26, 0.22, 0.94).normalize();
      _leftBladeTarget.set(0.45, 0.36, 0.82).normalize();
      leftCurlAmount = hasOffhandWeapon ? 0.78 : 0.62;
    }
  } else if (input.mode === 'parry') {
    const snap = 1 - Math.pow(1 - Math.min(1, subP / 0.30), 3);
    const settle = subP > 0.44 ? (subP - 0.44) / 0.56 : 0;
    lungeFactor = THREE.MathUtils.lerp(0.62, 0.92, snap) - settle * 0.24;
    stanceDrop = 0.095 * (1 - settle * 0.38);
    bodyYaw = THREE.MathUtils.lerp(-0.24, 0.40, snap) - settle * 0.16;
    spineTwist = THREE.MathUtils.lerp(-0.28, 0.46, snap) - settle * 0.18;
    spineLean = THREE.MathUtils.lerp(0.18, 0.06, snap);
    spineRoll = -0.15 * snap;
    clavYaw = THREE.MathUtils.lerp(-0.16, 0.28, snap);
    clavLift = 0.18 * snap;
    if (isHandToHand) {
      // Combat Gods iron-forearm / palm cross-deflection: sweeps incoming fist cleanly off-line while coiling rear hand for instant counter!
      setArcDir(_rUpperTarget, -0.42, -0.34, 0.84, -0.16, 0.08, 0.98, 0.42, 0.26, 0.87, snap);
      setArcDir(_rForearmTarget, -0.10, 0.36, 0.93, 0.28, 0.52, 0.81, 0.62, 0.46, 0.63, snap);
      _rElbowPole.set(-0.68, -0.44, -0.58).normalize();
      setArcDir(_lUpperTarget, 0.42, -0.36, 0.83, 0.62, -0.42, 0.66, 0.68, -0.46, -0.57, snap);
      setArcDir(_lForearmTarget, -0.46, 0.44, 0.77, 0.18, 0.08, 0.98, 0.44, -0.22, -0.87, snap);
      _lElbowPole.set(0.74, -0.32, -0.59).normalize();
      leftCurlAmount = 0.96;
    } else {
      setArcDir(_rUpperTarget, -0.34, -0.36, 0.87, 0.08, 0.14, 0.98, 0.46, 0.32, 0.83, snap);
      setArcDir(_rForearmTarget, 0.12, 0.26, 0.96, 0.36, 0.48, 0.80, 0.64, 0.52, 0.56, snap);
      setArcDir(_bladeTarget, -0.64, 0.54, 0.55, 0.08, 0.72, 0.69, 0.68, 0.58, 0.45, snap);
      setArcDir(_lUpperTarget, 0.36, -0.34, 0.87, 0.64, -0.44, 0.63, 0.68, -0.48, -0.55, snap);
      setArcDir(_lForearmTarget, -0.42, 0.42, 0.80, 0.24, 0.04, 0.97, 0.56, -0.26, -0.78, snap);
      _leftBladeTarget.set(0.62, 0.52, 0.58).normalize();
      leftCurlAmount = hasOffhandWeapon ? 0.82 : 0.62;
    }
  } else if (input.mode === 'weave') {
    // Combat Gods snappy micro-weave / slip: explosive duck & lateral head-slip off centerline with coiled peek-a-boo counter fists!
    const wp = Math.max(0, Math.min(1, input.weaveProgress ?? subP));
    const dir = input.weaveDir ?? 1;
    // Asymmetric lightning-in, spring-out slip curve
    const slipArc = wp < 0.36 ? Math.sin((wp / 0.36) * Math.PI * 0.5) : Math.cos(((wp - 0.36) / 0.64) * Math.PI * 0.5);
    const isDuck = dir === 0;
    sideStep = isDuck ? 0 : dir * 0.82 * slipArc;
    lungeFactor = isDuck ? 0.68 * slipArc : 0.48 + 0.34 * slipArc;
    stanceDrop = (isDuck ? 0.21 : 0.145) * slipArc + 0.045;
    bodyYaw = isDuck ? -0.18 * slipArc : dir * 0.42 * slipArc;
    spineTwist = isDuck ? 0.16 * slipArc : -dir * 0.48 * slipArc;
    spineLean = (isDuck ? 0.56 : 0.38) * slipArc + 0.12;
    spineRoll = isDuck ? 0.08 * slipArc : -dir * 0.44 * slipArc;
    pelvisTwistLead = isDuck ? 0 : dir * 0.24 * slipArc;
    // Tight high peek-a-boo boxing guard protecting chin & jaw while coiled to fire Counter Step 1
    _rUpperTarget.set(-0.34, -0.42, 0.84).normalize();
    _rForearmTarget.set(0.34, 0.66, 0.67).normalize();
    _rElbowPole.set(-0.76, -0.58, -0.28).normalize();
    _lUpperTarget.set(0.36, -0.44, 0.82).normalize();
    _lForearmTarget.set(-0.32, 0.68, 0.66).normalize();
    _lElbowPole.set(0.76, -0.58, -0.28).normalize();
    leftCurlAmount = 0.96;
  } else if (input.mode === 'guard_break') {
    // Shattered Guard-Break stagger: arms violently blown wide open, chest exposed, torso arched back on heels!
    const shock = Math.sin(Math.min(1, subP * 1.15) * Math.PI);
    const wobble = Math.sin(subP * Math.PI * 3.0) * (1 - subP) * 0.14;
    lungeFactor = THREE.MathUtils.lerp(-0.48, 0.18, subP);
    stanceDrop = 0.06 + 0.09 * shock;
    bodyYaw = -0.32 * shock + wobble;
    spineTwist = -0.38 * shock + wobble;
    spineLean = -0.34 * shock + 0.04;
    spineRoll = 0.22 * shock + wobble;
    _rUpperTarget.set(-0.88, -0.06, -0.47).normalize();
    _rForearmTarget.set(-0.72, 0.28, -0.63).normalize();
    _rElbowPole.set(-0.52, -0.42, -0.74).normalize();
    _lUpperTarget.set(0.88, -0.04, -0.47).normalize();
    _lForearmTarget.set(0.70, 0.30, -0.65).normalize();
    _lElbowPole.set(0.52, -0.42, -0.74).normalize();
    leftCurlAmount = 0.28;
  } else if (input.mode === 'hit') {
    const hr = input.hitReaction;
    const hitProfile = computeHitReactionAnatomy({
      zone: hr?.zone ?? 'jaw_head',
      sideSign: hr?.sideSign ?? -1,
      impactForce: hr?.force ?? 0.68,
      progress: subP,
      localDirX: hr?.localDirX ?? 0,
      localDirZ: hr?.localDirZ ?? -1,
      isAirborne: hr?.isAirborne,
      isKo: hr?.isKo,
      skidSpeed: hr?.skidSpeed,
    });
    activeHitReaction = hitProfile;
    lungeFactor = hitProfile.lungeFactor;
    stanceDrop = hitProfile.stanceDrop + hitProfile.floorCollapseDrop * 0.72;
    hipDropBias = hitProfile.hipDrop;
    comLateralShift = hitProfile.comShiftX;
    comForwardShift = hitProfile.comShiftZ;
    pelvisTwistLead = hitProfile.pelvisYaw;
    bodyYaw = -0.18 + hitProfile.pelvisYaw * 0.45;
    spineTwist = hitProfile.spineTwist;
    spineLean = hitProfile.spineLean;
    spineRoll = hitProfile.spineRoll;
    clavYaw = hitProfile.rightShoulderTwist;
    lClavYaw = hitProfile.leftShoulderTwist;

    const flail = hitProfile.armFlail;
    const clutch = hitProfile.armClutchInward;
    if (hitProfile.zone === 'gut_solar' && hitProfile.ragdollBlend < 0.45) {
      // Folded inward over solar plexus: shoulders rolled forward, forearms clutched across abdomen
      _rUpperTarget.set(-0.22 + clutch * 0.14, -0.58, 0.78).normalize();
      _rForearmTarget.set(0.68, 0.22, 0.70).normalize();
      _rElbowPole.set(-0.78, -0.44, -0.44).normalize();
      _lUpperTarget.set(0.22 - clutch * 0.14, -0.56, 0.80).normalize();
      _lForearmTarget.set(-0.68, 0.24, 0.69).normalize();
      _lElbowPole.set(0.78, -0.44, -0.44).normalize();
    } else if (hitProfile.zone === 'shoulder_hook') {
      // Asymmetric shoulder-hook torque recoil: struck arm flung outward, opposite arm compensating
      const hookSide = hr?.sideSign === 1 ? 1 : -1;
      _rUpperTarget.set(-0.66 - flail * 0.22, -0.22 + hookSide * 0.28, -0.28 * hookSide + 0.35).normalize();
      _rForearmTarget.set(-0.42, 0.32 + flail * 0.2, 0.56 - flail * 0.4).normalize();
      _lUpperTarget.set(0.66 + flail * 0.22, -0.22 - hookSide * 0.28, 0.28 * hookSide + 0.35).normalize();
      _lForearmTarget.set(0.42, 0.32 + flail * 0.2, 0.56 - flail * 0.4).normalize();
    } else {
      // Jaw whiplash / ragdoll-blended knockback: arms blown loose & upward/outward
      _rUpperTarget.set(-0.74 - flail * 0.18, -0.18 + flail * 0.36, 0.48 - flail * 0.68).normalize();
      _rForearmTarget.set(-0.48, 0.46, 0.62 - flail * 0.72).normalize();
      _lUpperTarget.set(0.74 + flail * 0.18, -0.16 + flail * 0.36, 0.48 - flail * 0.68).normalize();
      _lForearmTarget.set(0.48, 0.46, 0.62 - flail * 0.72).normalize();
    }
    _bladeTarget.set(-0.62, 0.44, 0.65).normalize();
    _leftBladeTarget.set(0.58, 0.44, 0.68).normalize();
    leftCurlAmount = hasOffhandWeapon ? 0.75 : Math.max(0.18, 0.65 - flail * 0.45);
  } else if (input.mode === 'run') {
    const sprintBlend = THREE.MathUtils.smoothstep(speedRatio, 0.22, 0.82);
    const peakBlend = THREE.MathUtils.smoothstep(speedRatio, 0.86, 1.18);
    const stride = ps.stridePhase;
    const swing = Math.sin(stride);
    const bounceCos = Math.cos(stride);
    const bounce = Math.sqrt(bounceCos * bounceCos + 0.10) - Math.sqrt(0.10);

    // Wuthering Waves poised upright-athletic forward lean
    const baseRunLean =
      stance === 'phantom'
        ? 0.34
        : stance === 'aegis'
          ? 0.28
          : stance === 'valkyrie'
            ? 0.22
            : stance === 'colossus'
              ? 0.26
              : 0.28;

    const mlx = THREE.MathUtils.clamp(input.moveLocalX ?? 0, -1, 1);
    const mlz = THREE.MathUtils.clamp(input.moveLocalZ ?? 1, -1, 1);
    const backpedalAmt = THREE.MathUtils.smoothstep(-mlz, 0.15, 0.85);
    const strafeLeanScale = THREE.MathUtils.lerp(1.0, 0.36, backpedalAmt);
    const rawRunLean =
      THREE.MathUtils.lerp(stance === 'phantom' ? 0.18 : 0.11, baseRunLean, sprintBlend) +
      peakBlend * 0.06 +
      burstOff * 0.08;

    bodyYaw =
      THREE.MathUtils.lerp(-0.14, -0.03, sprintBlend) +
      turnTilt * (0.24 + 0.12 * sprintBlend) +
      mlx * 0.14 * sprintBlend;
    spineTwist = -0.08 + swing * (0.09 + 0.14 * sprintBlend) * (1 - peakBlend * 0.35);
    spineLean = rawRunLean * strafeLeanScale - backpedalAmt * 0.05;
    spineRoll =
      -turnTilt * (0.28 + 0.24 * sprintBlend) -
      mlx * 0.16 * sprintBlend -
      swing * 0.055 * sprintBlend;
    sideStep = mlx * 0.22 * sprintBlend;
    stanceDrop =
      (stance === 'phantom' ? 0.056 : stance === 'colossus' ? 0.048 : 0.042) +
      0.048 * sprintBlend +
      0.028 * peakBlend +
      0.032 * burstOff +
      bounce * 0.020;
    pelvisTwistLead = swing * (0.14 + 0.06 * peakBlend) * sprintBlend;
    sayaRecoilPitch = 0.28 * sprintBlend + 0.12 * peakBlend + swing * 0.08 * sprintBlend;
    sayaRecoilYaw = -turnTilt * 0.22;
    poseLeftArm = true;

    if (isHandToHand) {
      // Combat Gods bare-handed high-velocity sprint:
      // Explosive clenched-fist martial pumping during acceleration -> sharp swept-low aerodynamic arms at peak/burst speed!
      const sweepFactor = Math.min(1, peakBlend * 0.85 + burstOff * 0.92);
      const pumpAmp = THREE.MathUtils.lerp(0.68, 1.05, sprintBlend) * (1 - sweepFactor * 0.62);
      const rPump = -swing * pumpAmp;
      const lPump = swing * pumpAmp;

      // Right arm: aggressive pump blending into sharp swept-back aerodynamic trail
      const rUpperX = THREE.MathUtils.lerp(-0.44 + Math.max(0, rPump) * 0.08, -0.58, sweepFactor);
      const rUpperY = THREE.MathUtils.lerp(-0.62 + Math.abs(rPump) * 0.12, -0.34 - burstOff * 0.08, sweepFactor);
      const rUpperZ = THREE.MathUtils.lerp(0.14 + rPump * 0.72, -0.74 - burstOff * 0.1, sweepFactor);
      _rUpperTarget.set(rUpperX, rUpperY, rUpperZ).normalize();

      const rForeX = THREE.MathUtils.lerp(0.18 + Math.max(0, rPump) * 0.12, -0.44, sweepFactor);
      const rForeY = THREE.MathUtils.lerp(0.28 + Math.max(0, rPump) * 0.42, -0.22, sweepFactor);
      const rForeZ = THREE.MathUtils.lerp(0.84 + rPump * 0.18, -0.87, sweepFactor);
      _rForearmTarget.set(rForeX, rForeY, rForeZ).normalize();
      _rElbowPole.set(-0.76, THREE.MathUtils.lerp(-0.34, 0.36, sweepFactor), -0.56).normalize();

      // Left arm: mirror dynamic pump -> swept-low trail with subtle corner-banking counterbalance
      const lUpperX = THREE.MathUtils.lerp(0.44 - Math.max(0, lPump) * 0.08, 0.58, sweepFactor);
      const lUpperY = THREE.MathUtils.lerp(-0.62 + Math.abs(lPump) * 0.12, -0.34 - burstOff * 0.08, sweepFactor);
      const lUpperZ = THREE.MathUtils.lerp(0.14 + lPump * 0.72, -0.74 - burstOff * 0.1, sweepFactor);
      _lUpperTarget.set(lUpperX, lUpperY, lUpperZ).normalize();

      const lForeX = THREE.MathUtils.lerp(-0.18 - Math.max(0, lPump) * 0.12, 0.44, sweepFactor);
      const lForeY = THREE.MathUtils.lerp(0.28 + Math.max(0, lPump) * 0.42, -0.22, sweepFactor);
      const lForeZ = THREE.MathUtils.lerp(0.84 + lPump * 0.18, -0.87, sweepFactor);
      _lForearmTarget.set(lForeX, lForeY, lForeZ).normalize();
      _lElbowPole.set(0.76, THREE.MathUtils.lerp(-0.34, 0.36, sweepFactor), -0.56).normalize();
      leftCurlAmount = 0.94;
    } else {
      if (stance === 'colossus') {
        // Heavy Kanabo carried low/wide on right side while pumping thick left arm
        _rUpperTarget.set(-0.56, -0.62, THREE.MathUtils.lerp(0.24, -0.44, sprintBlend) - 0.1 * swing).normalize();
        _rForearmTarget.set(-0.34, -0.18, THREE.MathUtils.lerp(0.45, -0.82, sprintBlend)).normalize();
        _bladeTarget.set(-0.46, 0.16, THREE.MathUtils.lerp(0.35, -0.85, sprintBlend)).normalize();
      } else if (stance === 'valkyrie') {
        // Halberd angled cleanly back-right along flank so it clears torso cleanly
        _rUpperTarget.set(-0.54, -0.64, THREE.MathUtils.lerp(0.22, -0.48, sprintBlend)).normalize();
        _rForearmTarget.set(-0.34, -0.12, THREE.MathUtils.lerp(0.42, -0.9, sprintBlend)).normalize();
        _bladeTarget.set(-0.44, 0.22, THREE.MathUtils.lerp(0.34, -0.88, sprintBlend)).normalize();
      } else if (stance === 'phantom') {
        // SHIBU-X (Sasuke): Sleek shinobi dash sprint with right Chokuto trailed reverse-grip safely away from torso
        _rUpperTarget.set(-0.54, -0.60, THREE.MathUtils.lerp(0.20, -0.58, sprintBlend) - 0.08 * swing * sprintBlend).normalize();
        _rForearmTarget.set(-0.38, -0.42, THREE.MathUtils.lerp(0.50, -0.86, sprintBlend)).normalize();
        _bladeTarget.set(-0.56, 0.16, -0.84).normalize();
      } else {
        _rUpperTarget.set(
          THREE.MathUtils.lerp(-0.44, -0.60, sprintBlend),
          THREE.MathUtils.lerp(-0.72, -0.56, sprintBlend) + 0.06 * swing,
          THREE.MathUtils.lerp(0.24, -0.58, sprintBlend) - 0.10 * swing * sprintBlend,
        ).normalize();
        _rForearmTarget.set(
          THREE.MathUtils.lerp(-0.08, -0.48, sprintBlend),
          THREE.MathUtils.lerp(-0.08, -0.22, sprintBlend) + 0.08 * swing,
          THREE.MathUtils.lerp(0.55, -0.88, sprintBlend),
        ).normalize();
        _bladeTarget.set(
          THREE.MathUtils.lerp(-0.32, -0.56, sprintBlend),
          THREE.MathUtils.lerp(0.42, 0.06, sprintBlend) + 0.08 * swing,
          THREE.MathUtils.lerp(0.48, -0.84, sprintBlend),
        ).normalize();
      }
      _rElbowPole.set(-0.72, 0.34, -0.60).normalize();

      if (stance === 'phantom' || peakBlend > 0.45) {
        // Swept aerodynamic trailing left arm counterbalance at peak velocity
        const trailAmt = stance === 'phantom' ? sprintBlend : peakBlend;
        _lUpperTarget.set(0.56, -0.56 + 0.04 * swing, THREE.MathUtils.lerp(0.18, -0.64, trailAmt)).normalize();
        _lForearmTarget.set(0.40, -0.18, THREE.MathUtils.lerp(0.36, -0.88, trailAmt)).normalize();
        _lElbowPole.set(0.72, 0.32, -0.60).normalize();
        leftCurlAmount = 0.55;
      } else {
        const armAmp = THREE.MathUtils.lerp(0.46, 1.06, sprintBlend);
        const lSwing = swing * armAmp;
        _lUpperTarget.set(
          0.44 - Math.max(0, lSwing) * 0.08,
          -0.72 + Math.abs(lSwing) * 0.1,
          0.18 + lSwing * 0.66,
        ).normalize();
        _lForearmTarget.set(
          -0.14 - Math.max(0, lSwing) * 0.12,
          0.24 + Math.max(0, lSwing) * 0.48,
          0.86 + lSwing * 0.14,
        ).normalize();
        _lElbowPole.set(0.74, -0.4, -0.54).normalize();
        leftCurlAmount = stance === 'colossus' ? 0.9 : THREE.MathUtils.lerp(0.34, 0.48, sprintBlend);
      }
    }
  } else if (input.mode === 'air') {
    const vy = input.verticalVel ?? 0;
    if (airFlipP > 0.01 && airFlipP < 0.99) {
      const tuckArc = Math.sin(airFlipP * Math.PI);
      bodyYaw = airFlipP * Math.PI * 2.0;
      lungeFactor = 0.65 * tuckArc;
      spineTwist = 0.28 * tuckArc;
      spineLean = 0.28 * tuckArc;
      spineRoll = 0.16 * tuckArc;
      _rUpperTarget.set(-0.54, -0.18, -0.82).normalize();
      _rForearmTarget.set(-0.32, 0.22, -0.92).normalize();
      _bladeTarget.set(-0.46, 0.38, -0.80).normalize();
      _lUpperTarget.set(0.54, 0.12, 0.83).normalize();
      _lForearmTarget.set(-0.22, 0.56, 0.80).normalize();
      _leftBladeTarget.set(0.46, 0.42, -0.78).normalize();
      leftCurlAmount = hasOffhandWeapon ? 0.8 : 0.58;
    } else if (vy > 1.5) {
      lungeFactor = 0.52;
      spineTwist = -0.18;
      spineLean = 0.14;
      _rUpperTarget.set(-0.48, -0.25, -0.84).normalize();
      _rForearmTarget.set(-0.28, 0.15, -0.95).normalize();
      _bladeTarget.set(-0.42, 0.34, -0.84).normalize();
      _lUpperTarget.set(0.46, 0.14, 0.88).normalize();
      _lForearmTarget.set(-0.24, 0.68, 0.69).normalize();
      _leftBladeTarget.set(0.46, 0.48, 0.74).normalize();
      leftCurlAmount = hasOffhandWeapon ? 0.8 : 0.5;
    } else {
      lungeFactor = 0.28;
      spineTwist = -0.14;
      spineLean = 0.12;
      _rUpperTarget.set(-0.52, 0.38, 0.76).normalize();
      _rForearmTarget.set(-0.22, 0.62, 0.75).normalize();
      _bladeTarget.set(-0.42, 0.72, 0.55).normalize();
      _lUpperTarget.set(0.58, -0.28, 0.76).normalize();
      _lForearmTarget.set(0.38, 0.22, 0.90).normalize();
      _leftBladeTarget.set(0.56, 0.36, 0.74).normalize();
      leftCurlAmount = hasOffhandWeapon ? 0.8 : 0.44;
    }
  } else if (input.mode === 'dash') {
    const p = Math.max(0, Math.min(1, input.dashProgress ?? 0.5));
    const dlx = input.dashLocalX ?? 0;
    const dlz = input.dashLocalZ ?? 1;
    const arc = Math.sin(p * Math.PI);
    const burst = p < 0.22 ? p / 0.22 : 1 - (p - 0.22) / 0.78;
    sayaRecoilPitch = 0.32 * arc;
    sayaRecoilYaw = -dlx * 0.2 * arc;

    if (Math.abs(dlx) > 0.48 && Math.abs(dlx) >= Math.abs(dlz)) {
      const dir = dlx >= 0 ? 1 : -1;
      sideStep = dir * arc;
      lungeFactor = THREE.MathUtils.lerp(0.32, 0.74 * dir, arc);
      stanceDrop = 0.056 + 0.115 * arc;
      hoverLift = 0.025 * Math.sin(Math.min(1, p * 1.4) * Math.PI);
      bodyYaw = dir * 0.26 * arc;
      spineTwist = -dir * 0.22 * arc;
      spineLean = 0.18 + 0.16 * arc;
      spineRoll = -dir * 0.26 * arc;
      _rUpperTarget.set(-0.36, -0.62, 0.70).normalize();
      _rForearmTarget.set(0.28, 0.04, 0.96).normalize();
      _bladeTarget.set(-0.42, 0.42, 0.80).normalize();
      _lUpperTarget.set(0.44 + dir * 0.18 * arc, -0.52, 0.73).normalize();
      _lForearmTarget.set(-0.24, 0.28, 0.93).normalize();
      _leftBladeTarget.set(0.48, 0.38, 0.79).normalize();
      leftCurlAmount = hasOffhandWeapon ? 0.8 : 0.46;
    } else if (dlz < -0.35) {
      const landDip = p > 0.55 ? Math.sin(((p - 0.55) / 0.45) * Math.PI) : 0;
      lungeFactor = THREE.MathUtils.lerp(0.35, -0.82, Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.5));
      hoverLift = 0.08 * Math.sin(Math.min(1, p / 0.65) * Math.PI);
      stanceDrop = 0.05 + 0.06 * burst + 0.12 * landDip;
      bodyYaw = -0.18;
      spineTwist = -0.16;
      spineLean = 0.24 - 0.08 * p;
      _rUpperTarget.set(-0.28, -0.45, 0.85).normalize();
      _rForearmTarget.set(0.48, 0.26, 0.84).normalize();
      _bladeTarget.set(-0.52, 0.52, 0.68).normalize();
      _lUpperTarget.set(0.34, -0.42, 0.84).normalize();
      _lForearmTarget.set(-0.35, 0.34, 0.87).normalize();
      _leftBladeTarget.set(0.52, 0.48, 0.71).normalize();
      leftCurlAmount = hasOffhandWeapon ? 0.8 : 0.52;
    } else {
      // ZZZ forward crouch-dash compression & low shoulder drive
      const stride = p < 0.2 ? -0.3 + (p / 0.2) * 1.2 : THREE.MathUtils.lerp(0.92, 0.48, (p - 0.2) / 0.8);
      lungeFactor = stride;
      stanceDrop = 0.068 + 0.130 * arc;
      bodyYaw = THREE.MathUtils.lerp(-0.28, -0.14, p);
      spineTwist = THREE.MathUtils.lerp(-0.38, -0.18, p);
      spineLean = 0.22 + 0.32 * arc;
      _rUpperTarget.set(-0.44, -0.68, THREE.MathUtils.lerp(-0.54, 0.22, p)).normalize();
      _rForearmTarget.set(-0.22, -0.22, THREE.MathUtils.lerp(-0.92, 0.65, p)).normalize();
      _bladeTarget.set(-0.30, -0.06, THREE.MathUtils.lerp(-0.94, 0.72, p)).normalize();
      _lUpperTarget.set(0.34, -0.42, 0.84).normalize();
      _lForearmTarget.set(-0.20, 0.34, 0.92).normalize();
      _leftBladeTarget.set(0.48, 0.34, 0.81).normalize();
      leftCurlAmount = hasOffhandWeapon ? 0.8 : 0.44;
    }
  } else if (input.mode === 'guard') {
    const recoil = Math.max(0, Math.min(1, input.guardRecoilRatio ?? 0));
    const impactFlex = Math.sin(recoil * Math.PI);
    stanceWidth = 0.18;
    kneeCoil = 0.32;
    hipsPitchBias = 0.09;
    hipsRollBias = -0.04;
    rearTurnout = 0.44;
    headTiltBias = -0.05;
    if (isHandToHand) {
      // Combat Gods Reactive High Martial Shell Guard: locked forearms shielding jaw/ribs, deep rooted stance + impact absorption recoil!
      bodyYaw = -0.22 - 0.12 * impactFlex;
      spineTwist = -0.14 - 0.14 * impactFlex;
      spineLean = 0.16 - 0.18 * impactFlex;
      spineRoll = 0.09 * impactFlex;
      lungeFactor = 0.68 + 0.26 * impactFlex;
      stanceDrop = 0.092 + 0.075 * impactFlex;
      clavLift = 0.14 + 0.10 * impactFlex;
      _rUpperTarget.set(-0.28, -0.30 + 0.08 * impactFlex, 0.91).normalize();
      _rForearmTarget.set(0.32 + 0.12 * impactFlex, 0.68, 0.65).normalize();
      _rElbowPole.set(-0.72, -0.64, -0.26).normalize();
      _lUpperTarget.set(0.28, -0.32 + 0.08 * impactFlex, 0.90).normalize();
      _lForearmTarget.set(-0.34 - 0.12 * impactFlex, 0.66, 0.67).normalize();
      _lElbowPole.set(0.72, -0.64, -0.26).normalize();
      leftCurlAmount = 0.96;
    } else if (stance === 'phantom') {
      // Sasuke Uchiha single-hand sakate reverse-grip cross-chest deflection + left forearm IK brace
      gripFlipTarget = Math.PI;
      bodyYaw = 0.12 - 0.1 * impactFlex;
      spineTwist = 0.14 - 0.12 * impactFlex;
      spineLean = 0.16 - 0.14 * impactFlex;
      lungeFactor = 0.64 + 0.22 * impactFlex;
      stanceDrop = 0.092 + 0.06 * impactFlex;
      _rUpperTarget.set(-0.32, -0.18, 0.93).normalize();
      _rForearmTarget.set(0.32, 0.42, 0.85).normalize();
      _bladeTarget.set(-0.56, -0.64, 0.52).normalize();
      _lUpperTarget.set(0.40, -0.30, 0.87).normalize();
      _lForearmTarget.set(-0.46, 0.36, 0.81).normalize();
      twoHandLowerHiltBlend = 0;
      leftHandForearmBraceBlend = 0.78;
      leftCurlAmount = 0.58;
    } else if (stance === 'aegis') {
      // Boruto (Two Blue Vortex) disciplined Uchiha-ryu two-handed diagonal parry guard
      bodyYaw = -0.16 - 0.1 * impactFlex;
      spineTwist = -0.12 - 0.12 * impactFlex;
      spineLean = 0.10 - 0.14 * impactFlex;
      lungeFactor = 0.56 + 0.22 * impactFlex;
      stanceDrop = 0.055 + 0.06 * impactFlex;
      _rUpperTarget.set(-0.34, -0.24, 0.91).normalize();
      _rForearmTarget.set(0.26, 0.36, 0.90).normalize();
      _bladeTarget.set(-0.52, 0.68, 0.52).normalize();
      _lUpperTarget.set(0.38, -0.32, 0.87).normalize();
      _lForearmTarget.set(-0.44, 0.42, 0.79).normalize();
      twoHandLowerHiltBlend = 0.88;
      leftCurlAmount = 0.74;
    } else {
      // Disciplined two-handed parry guard (Valkyrie Halberd, Odachi, Kanabo, Katana)
      bodyYaw = 0.12 - 0.1 * impactFlex;
      spineTwist = 0.14 - 0.12 * impactFlex;
      spineLean = 0.11 - 0.14 * impactFlex;
      lungeFactor = (stance === 'colossus' ? 0.48 : 0.58) + 0.22 * impactFlex;
      stanceDrop = (stance === 'colossus' ? 0.095 : 0.06) + 0.06 * impactFlex;
      _rUpperTarget.set(-0.32, -0.26, 0.91).normalize();
      _rForearmTarget.set(0.28, 0.34, 0.90).normalize();
      _bladeTarget.set(-0.48, stance === 'valkyrie' ? 0.76 : 0.68, 0.52).normalize();
      _lUpperTarget.set(0.38, -0.30, 0.87).normalize();
      _lForearmTarget.set(-0.42, 0.44, 0.79).normalize();
      twoHandLowerHiltBlend = 0.94;
      twoHandMidShaftBlend = stance === 'valkyrie' ? 0.72 : 0;
      leftCurlAmount = 0.78;
    }
  } else if (input.mode === 'attack') {
    const p = Math.max(0, Math.min(1, input.attackProgress ?? 0.5));
    const style = poseStyle ?? input.attackId ?? 'combo_1';
    const archetype: StrikeBiomechArchetype =
      style === 'cg_jab' || style === 'cg_air_flurry'
        ? 'jab_cross'
        : style === 'cg_hook'
          ? 'hook_whip'
          : style === 'cg_flurry'
            ? 'flurry_barrage'
            : style === 'cg_palm_cannon' ||
                style === 'cg_counter_palm' ||
                style === 'cg_shockwave' ||
                style === 'cg_dash_through'
              ? 'palm_thrust'
              : style === 'cg_knee'
                ? 'rising_knee'
                : style === 'cg_spinkick' || style === 'cg_roundhouse' || style === 'cg_air_kick'
                  ? 'roundhouse_spin'
                  : style === 'cg_axekick'
                    ? 'axe_slam'
                    : style === 'cg_ground_slam' || style === 'helm_breaker'
                      ? 'ground_slam'
                      : 'blade_slash';

    const biomech = computeGroundUpKineticChain(
      p,
      input.activeStartFrac ?? 0.2,
      input.activeEndFrac ?? 0.58,
      archetype,
    );
    actor.poseState.lastBiomechanics = biomech;
    if (!isHandToHand) {
      const slashStep = parseComboStepFromAttackId(input.attackId, style);
      const slashDir = resolveSwordSlashDirection(input.attackId ?? style, slashStep);
      actor.poseState.lastSwordBiomechanics = computeSwordSlashBiomechanics(
        p,
        input.activeStartFrac ?? 0.16,
        input.activeEndFrac ?? 0.56,
        slashDir,
      );
    } else {
      actor.poseState.lastSwordBiomechanics = null;
    }

    const zzzWeight: ZzzAttackWeight =
      style === 'cg_sword_guard_breaker' || style === 'helm_breaker'
        ? 'heavy'
        : style === 'cg_sword_draw_cut' ||
            style === 'cg_sword_iaido_flurry' ||
            style === 'dash_strike'
          ? 'iai'
          : 'agile';

    const zzz = sampleZzzAttackKinematics(p, zzzWeight);
    const u = THREE.MathUtils.clamp((zzz.uWeapon + 0.36) / 1.44, 0, 1);
    const uTorso = THREE.MathUtils.clamp((zzz.uTorso + 0.36) / 1.44, 0, 1.06);
    const swordBio = actor.poseState.lastSwordBiomechanics;
    hipDropBias = Math.max(zzz.coilWeight * 0.048, biomech.comVerticalDropM);
    pelvisTwistLead = biomech.pelvisWhipLeadRad;
    comForwardShift = biomech.comForwardShiftM;
    comLateralShift = biomech.comLateralShiftM;
    rearHeelLift = biomech.rearHeelLiftRad;
    rearFootPivotYaw = swordBio
      ? Math.max(biomech.rearFootPivotYawRad, swordBio.pivotTorqueYawRad)
      : biomech.rearFootPivotYawRad;
    leadFootPivotYaw = biomech.leadFootPivotYawRad;

    const swordStyle = isHandToHand
      ? style
      : input.attackId === 'rising_slash' || style === 'sword_rising_uppercut'
        ? 'sword_rising_uppercut'
        : input.attackId === 'dodge_counter' || input.attackId === 'counter_1' || style === 'sword_dodge_rip'
          ? 'sword_dodge_rip'
          : input.attackId === 'helm_breaker' || input.attackId === 'air_3' || style === 'sword_helm_dive'
            ? 'sword_helm_dive'
            : input.attackId === 'counter_3' || style === 'sword_execution_sever'
              ? 'sword_execution_sever'
              : style;

    if (!isHandToHand) {
      stanceWidth = 0.11;
      kneeCoil = 0.14;
      leadTurnout = 0.08;
      rearTurnout = 0.28;
      hipsPitchBias = 0.04;
    }

    switch (swordStyle) {
      case 'cg_sword_draw_cut': {
        // Hit 1 — 2H Kesa-Giri Diagonal Cut (HIGH-RIGHT -> LOW-LEFT)
        gripFlipTarget = 0;
        hoverLift = 0;
        if (p < 0.18) {
          const w = smootherStep01(p / 0.18);
          twoHandLowerHiltBlend = 0.94;
          leftCurlAmount = 0.88;
          lungeFactor = THREE.MathUtils.lerp(0.34, 0.14, w);
          stanceDrop = THREE.MathUtils.lerp(0.058, 0.072, w);
          bodyYaw = THREE.MathUtils.lerp(-0.32, -0.44, w);
          spineTwist = THREE.MathUtils.lerp(-0.18, -0.46, w);
          spineLean = THREE.MathUtils.lerp(0.10, 0.14, w);
          spineRoll = THREE.MathUtils.lerp(0.0, 0.10, w);
          clavYaw = THREE.MathUtils.lerp(0.0, -0.22, w);
          clavLift = THREE.MathUtils.lerp(0.04, 0.18, w);
          setArcDir(_rUpperTarget, -0.42, -0.58, 0.68, -0.56, -0.06, 0.82, -0.64, 0.44, 0.62, w);
          setArcDir(_rForearmTarget, -0.08, 0.06, 0.99, -0.32, 0.34, 0.88, -0.46, 0.56, 0.69, w);
          setArcDir(_bladeTarget, -0.10, 0.44, 0.89, -0.40, 0.58, 0.71, -0.62, 0.62, 0.48, w);
          setArcDir(_lUpperTarget, 0.38, -0.56, 0.73, 0.34, -0.22, 0.91, 0.30, 0.22, 0.93, w);
          setArcDir(_lForearmTarget, -0.28, 0.12, 0.95, -0.34, 0.36, 0.87, -0.42, 0.52, 0.74, w);
        } else if (p < 0.46) {
          const raw = THREE.MathUtils.clamp((p - 0.18) / 0.28, 0, 1);
          const hipW = 1 - Math.pow(1 - Math.min(1, raw * 1.18), 3.6);
          const armW = 1 - Math.pow(1 - THREE.MathUtils.clamp((raw - 0.05) / 0.95, 0, 1), 3.8);
          twoHandLowerHiltBlend = 0.94;
          leftCurlAmount = 0.88;
          lungeFactor = THREE.MathUtils.lerp(0.14, 0.88, hipW);
          stanceDrop = THREE.MathUtils.lerp(0.072, 0.130, hipW);
          bodyYaw = THREE.MathUtils.lerp(-0.44, 0.42, hipW);
          spineTwist = THREE.MathUtils.lerp(-0.46, 0.48, hipW);
          spineLean = THREE.MathUtils.lerp(0.14, 0.24, hipW);
          spineRoll = THREE.MathUtils.lerp(0.10, -0.12, hipW);
          clavYaw = THREE.MathUtils.lerp(-0.22, 0.28, hipW);
          clavLift = THREE.MathUtils.lerp(0.18, 0.0, armW);
          setArcDir(_rUpperTarget, -0.64, 0.44, 0.62, -0.08, 0.06, 0.995, 0.48, -0.40, 0.78, armW);
          setArcDir(_rForearmTarget, -0.46, 0.56, 0.69, 0.04, 0.04, 0.998, 0.70, -0.32, 0.64, armW);
          setArcDir(_bladeTarget, -0.62, 0.62, 0.48, 0.02, 0.08, 0.996, 0.78, -0.36, 0.51, armW);
          setArcDir(_lUpperTarget, 0.30, 0.22, 0.93, 0.36, -0.24, 0.90, 0.42, -0.52, 0.74, armW);
          setArcDir(_lForearmTarget, -0.42, 0.52, 0.74, -0.18, 0.08, 0.98, 0.14, -0.20, 0.97, armW);
        } else {
          const ft = smootherStep01((p - 0.46) / 0.54);
          const ov = Math.sin(ft * Math.PI) * 0.06;
          twoHandLowerHiltBlend = THREE.MathUtils.lerp(0.94, 0.55, ft);
          leftCurlAmount = THREE.MathUtils.lerp(0.88, 0.64, ft);
          lungeFactor = 0.88 - ft * 0.10;
          stanceDrop = 0.130 - ft * 0.014;
          bodyYaw = 0.42 + ov * 0.45 - ft * 0.02;
          spineTwist = 0.48 + ov * 0.45 - ft * 0.04;
          spineLean = 0.24 - ft * 0.04;
          spineRoll = -0.12 + ft * 0.02;
          clavYaw = 0.28 - ft * 0.04;
          _rUpperTarget.set(0.48 + ov * 0.18, -0.40 - ov * 0.14, 0.78).normalize();
          _rForearmTarget.set(0.70 + ov * 0.16, -0.32 - ov * 0.14, 0.64).normalize();
          _bladeTarget.set(0.78 + ov * 0.20, -0.36 - ov * 0.20, 0.51).normalize();
          _lUpperTarget.set(0.42, -0.52, 0.74).normalize();
          _lForearmTarget.set(0.14, -0.20, 0.97).normalize();
        }
        break;
      }

      case 'cg_sword_horiz_diag': {
        // Hit 2 — 1H Gyaku-Kesa Rising Reverse Cut (LOW-LEFT -> HIGH-RIGHT)
        gripFlipTarget = 0;
        hoverLift = 0;
        if (p < 0.16) {
          const w = smootherStep01(p / 0.16);
          twoHandLowerHiltBlend = THREE.MathUtils.lerp(0.55, 0.0, w);
          leftCurlAmount = THREE.MathUtils.lerp(0.64, 0.42, w);
          lungeFactor = THREE.MathUtils.lerp(0.78, 0.64, w);
          stanceDrop = THREE.MathUtils.lerp(0.116, 0.136, w);
          bodyYaw = THREE.MathUtils.lerp(0.40, 0.48, w);
          spineTwist = THREE.MathUtils.lerp(0.44, 0.52, w);
          spineLean = THREE.MathUtils.lerp(0.20, 0.25, w);
          spineRoll = THREE.MathUtils.lerp(-0.10, -0.14, w);
          clavYaw = 0.24;
          setArcDir(_rUpperTarget, 0.48, -0.40, 0.78, 0.50, -0.44, 0.74, 0.52, -0.48, 0.70, w);
          setArcDir(_rForearmTarget, 0.70, -0.32, 0.64, 0.72, -0.36, 0.59, 0.74, -0.40, 0.54, w);
          setArcDir(_bladeTarget, 0.78, -0.36, 0.51, 0.80, -0.40, 0.44, 0.82, -0.44, 0.36, w);
          setArcDir(_lUpperTarget, 0.42, -0.52, 0.74, 0.52, -0.52, 0.68, 0.58, -0.52, 0.62, w);
          setArcDir(_lForearmTarget, 0.14, -0.20, 0.97, 0.24, -0.16, 0.96, 0.34, -0.14, 0.93, w);
        } else if (p < 0.46) {
          const raw = THREE.MathUtils.clamp((p - 0.16) / 0.30, 0, 1);
          const hipW = 1 - Math.pow(1 - Math.min(1, raw * 1.18), 3.6);
          const armW = 1 - Math.pow(1 - THREE.MathUtils.clamp((raw - 0.05) / 0.95, 0, 1), 3.8);
          twoHandLowerHiltBlend = 0;
          leftCurlAmount = 0.40;
          lungeFactor = THREE.MathUtils.lerp(0.64, 0.30, hipW);
          stanceDrop = THREE.MathUtils.lerp(0.136, 0.068, hipW);
          bodyYaw = THREE.MathUtils.lerp(0.48, -0.44, hipW);
          spineTwist = THREE.MathUtils.lerp(0.52, -0.48, hipW);
          spineLean = THREE.MathUtils.lerp(0.25, 0.06, hipW);
          spineRoll = THREE.MathUtils.lerp(-0.14, 0.12, hipW);
          clavYaw = THREE.MathUtils.lerp(0.24, -0.26, hipW);
          clavLift = THREE.MathUtils.lerp(0.0, 0.22, armW);
          setArcDir(_rUpperTarget, 0.52, -0.48, 0.70, -0.08, 0.14, 0.987, -0.66, 0.46, 0.59, armW);
          setArcDir(_rForearmTarget, 0.74, -0.40, 0.54, -0.12, 0.24, 0.963, -0.68, 0.52, 0.52, armW);
          setArcDir(_bladeTarget, 0.82, -0.44, 0.36, -0.10, 0.34, 0.935, -0.78, 0.52, 0.35, armW);
          setArcDir(_lUpperTarget, 0.58, -0.52, 0.62, 0.66, -0.46, 0.08, 0.58, -0.48, -0.66, armW);
          setArcDir(_lForearmTarget, 0.34, -0.14, 0.93, 0.52, -0.18, 0.10, 0.48, -0.22, -0.85, armW);
        } else {
          const ft = smootherStep01((p - 0.46) / 0.54);
          const ov = Math.sin(ft * Math.PI) * 0.06;
          const catchPrep = THREE.MathUtils.smoothstep(p, 0.72, 1.0);
          twoHandLowerHiltBlend = hasOffhandWeapon ? 0 : catchPrep * 0.40;
          leftCurlAmount = THREE.MathUtils.lerp(0.40, 0.72, catchPrep);
          lungeFactor = THREE.MathUtils.lerp(0.30, 0.32, ft);
          stanceDrop = THREE.MathUtils.lerp(0.068, 0.072, ft);
          bodyYaw = -0.44 - ov * 0.40 + ft * 0.02;
          spineTwist = -0.48 - ov * 0.40 + ft * 0.04;
          spineLean = THREE.MathUtils.lerp(0.06, 0.08, ft);
          spineRoll = THREE.MathUtils.lerp(0.12, 0.10, ft);
          clavYaw = THREE.MathUtils.lerp(-0.26, -0.22, ft);
          clavLift = THREE.MathUtils.lerp(0.22, 0.16, ft);
          _rUpperTarget.set(-0.66 - ov * 0.14, 0.46 + ov * 0.12, 0.59).normalize();
          _rForearmTarget.set(-0.68 - ov * 0.14, 0.52 + ov * 0.12, 0.52).normalize();
          _bladeTarget.set(-0.78 - ov * 0.16, 0.50 + ov * 0.14, 0.37).normalize();
          setArcDir(_lUpperTarget, 0.58, -0.48, -0.66, 0.62, -0.46, 0.08, 0.42, -0.46, 0.78, catchPrep);
          setArcDir(_lForearmTarget, 0.48, -0.22, -0.85, 0.34, -0.06, 0.16, -0.22, 0.18, 0.96, catchPrep);
        }
        break;
      }

      case 'cg_sword_sakate_spin': {
        // Hit 3 — Heavy 2H Horizontal Yokogiri Waist Cleave (FAR-RIGHT -> FAR-LEFT, zero spin!)
        gripFlipTarget = 0;
        hoverLift = 0;
        twoHandLowerHiltBlend = hasOffhandWeapon ? 0 : 0.94;
        leftCurlAmount = 0.88;
        if (p < 0.18) {
          const w = smootherStep01(p / 0.18);
          lungeFactor = THREE.MathUtils.lerp(0.32, 0.16, w);
          stanceDrop = THREE.MathUtils.lerp(0.072, 0.095, w);
          bodyYaw = THREE.MathUtils.lerp(-0.42, -0.48, w);
          spineTwist = THREE.MathUtils.lerp(-0.44, -0.52, w);
          spineLean = THREE.MathUtils.lerp(0.08, 0.16, w);
          spineRoll = THREE.MathUtils.lerp(0.10, 0.08, w);
          clavYaw = THREE.MathUtils.lerp(-0.22, -0.28, w);
          clavLift = THREE.MathUtils.lerp(0.16, 0.02, w);
          setArcDir(_rUpperTarget, -0.66, 0.46, 0.59, -0.70, 0.18, 0.69, -0.70, -0.06, 0.71, w);
          setArcDir(_rForearmTarget, -0.68, 0.52, 0.52, -0.70, 0.24, 0.67, -0.68, 0.04, 0.73, w);
          setArcDir(_bladeTarget, -0.78, 0.50, 0.37, -0.82, 0.26, 0.51, -0.84, 0.06, 0.54, w);
          setArcDir(_lUpperTarget, 0.42, -0.46, 0.78, 0.34, -0.32, 0.88, 0.28, -0.22, 0.93, w);
          setArcDir(_lForearmTarget, -0.22, 0.18, 0.96, -0.36, 0.14, 0.92, -0.50, 0.10, 0.86, w);
        } else if (p < 0.46) {
          const raw = THREE.MathUtils.clamp((p - 0.18) / 0.28, 0, 1);
          const hipW = 1 - Math.pow(1 - Math.min(1, raw * 1.18), 3.6);
          const armW = 1 - Math.pow(1 - THREE.MathUtils.clamp((raw - 0.05) / 0.95, 0, 1), 3.8);
          lungeFactor = THREE.MathUtils.lerp(0.16, 0.92, hipW);
          stanceDrop = THREE.MathUtils.lerp(0.095, 0.140, hipW);
          bodyYaw = THREE.MathUtils.lerp(-0.48, 0.46, hipW);
          spineTwist = THREE.MathUtils.lerp(-0.52, 0.54, hipW);
          spineLean = THREE.MathUtils.lerp(0.16, 0.25, hipW);
          spineRoll = THREE.MathUtils.lerp(0.08, -0.10, hipW);
          clavYaw = THREE.MathUtils.lerp(-0.28, 0.30, hipW);
          clavLift = 0.02;
          setArcDir(_rUpperTarget, -0.70, -0.06, 0.71, -0.08, 0.0, 0.997, 0.52, -0.08, 0.85, armW);
          setArcDir(_rForearmTarget, -0.68, 0.04, 0.73, 0.06, 0.02, 0.998, 0.76, -0.02, 0.65, armW);
          setArcDir(_bladeTarget, -0.84, 0.06, 0.54, 0.04, 0.04, 0.998, 0.86, 0.02, 0.51, armW);
          setArcDir(_lUpperTarget, 0.28, -0.22, 0.93, 0.34, -0.30, 0.89, 0.44, -0.40, 0.80, armW);
          setArcDir(_lForearmTarget, -0.50, 0.10, 0.86, -0.16, 0.04, 0.99, 0.22, -0.02, 0.97, armW);
        } else {
          const ft = smootherStep01((p - 0.46) / 0.54);
          const ov = Math.sin(ft * Math.PI) * 0.06;
          lungeFactor = 0.92 - ft * 0.10;
          stanceDrop = 0.140 - ft * 0.015;
          bodyYaw = 0.46 + ov * 0.40 - ft * 0.04;
          spineTwist = 0.54 + ov * 0.40 - ft * 0.06;
          spineLean = 0.25 - ft * 0.03;
          spineRoll = -0.10 + ft * 0.02;
          clavYaw = 0.30 - ft * 0.04;
          _rUpperTarget.set(0.52 + ov * 0.16, -0.08, 0.85).normalize();
          _rForearmTarget.set(0.76 + ov * 0.14, -0.02, 0.65).normalize();
          _bladeTarget.set(0.86 + ov * 0.16, 0.0, 0.51).normalize();
          _lUpperTarget.set(0.44, -0.40, 0.80).normalize();
          _lForearmTarget.set(0.22, -0.02, 0.97).normalize();
        }
        break;
      }

      case 'cg_sword_lunge_thrust': {
        // Hit 4 — Chambered Advancing Tsuki Piercing Thrust (Forearm-Braced)
        gripFlipTarget = 0;
        hoverLift = 0;
        if (p < 0.20) {
          const w = smootherStep01(p / 0.20);
          twoHandLowerHiltBlend = hasOffhandWeapon ? 0 : THREE.MathUtils.lerp(0.85, 0.0, w);
          leftCurlAmount = THREE.MathUtils.lerp(0.80, 0.72, w);
          lungeFactor = THREE.MathUtils.lerp(0.82, -0.36, w);
          stanceDrop = THREE.MathUtils.lerp(0.125, 0.084, w);
          bodyYaw = THREE.MathUtils.lerp(0.42, -0.44, w);
          spineTwist = THREE.MathUtils.lerp(0.48, -0.48, w);
          spineLean = THREE.MathUtils.lerp(0.22, 0.14, w);
          spineRoll = THREE.MathUtils.lerp(-0.08, 0.06, w);
          setArcDir(_rUpperTarget, 0.52, -0.08, 0.85, -0.18, -0.46, 0.87, -0.48, -0.50, -0.72, w);
          setArcDir(_rForearmTarget, 0.76, -0.02, 0.65, 0.12, -0.10, 0.99, 0.18, -0.08, 0.98, w);
          setArcDir(_bladeTarget, 0.86, 0.0, 0.51, 0.26, 0.04, 0.96, -0.06, 0.04, 0.997, w);
          setArcDir(_lUpperTarget, 0.44, -0.40, 0.80, 0.38, -0.44, 0.81, 0.32, -0.44, 0.84, w);
          setArcDir(_lForearmTarget, 0.22, -0.02, 0.97, -0.24, 0.08, 0.97, -0.60, 0.12, 0.79, w);
        } else if (p < 0.48) {
          const raw = THREE.MathUtils.clamp((p - 0.20) / 0.28, 0, 1);
          const hipW = 1 - Math.pow(1 - Math.min(1, raw * 1.18), 3.6);
          const armW = 1 - Math.pow(1 - THREE.MathUtils.clamp((raw - 0.05) / 0.95, 0, 1), 3.8);
          leftHandForearmBraceBlend = hasOffhandWeapon ? 0 : 0.92 * armW;
          leftCurlAmount = 0.72;
          lungeFactor = THREE.MathUtils.lerp(-0.36, 0.99, hipW);
          stanceDrop = THREE.MathUtils.lerp(0.084, 0.150, hipW);
          bodyYaw = THREE.MathUtils.lerp(-0.44, 0.26, hipW);
          spineTwist = THREE.MathUtils.lerp(-0.48, 0.34, hipW);
          spineLean = THREE.MathUtils.lerp(0.14, 0.30, hipW);
          spineRoll = THREE.MathUtils.lerp(0.06, -0.04, hipW);
          setArcDir(_rUpperTarget, -0.48, -0.50, -0.72, -0.20, -0.12, 0.97, -0.04, -0.02, 0.999, armW);
          setArcDir(_rForearmTarget, 0.18, -0.08, 0.98, 0.04, 0.02, 0.999, 0.0, 0.03, 0.999, armW);
          setArcDir(_bladeTarget, -0.06, 0.04, 0.997, 0.0, 0.03, 0.999, 0.0, 0.04, 0.999, armW);
          _lUpperTarget.set(0.32, -0.44, 0.84).normalize();
          _lForearmTarget.set(-0.60, 0.12, 0.79).normalize();
        } else {
          const ft = smootherStep01((p - 0.48) / 0.52);
          leftHandForearmBraceBlend = hasOffhandWeapon ? 0 : 0.92 * (1 - ft * 0.35);
          leftCurlAmount = 0.72;
          lungeFactor = 0.99 - ft * 0.10;
          stanceDrop = 0.150 - ft * 0.015;
          bodyYaw = 0.26;
          spineTwist = 0.34;
          spineLean = 0.30 - ft * 0.04;
          _rUpperTarget.set(-0.04, -0.02, 0.999).normalize();
          _rForearmTarget.set(0.0, 0.03, 0.999).normalize();
          _bladeTarget.set(0.0, 0.04, 0.999).normalize();
          _lUpperTarget.set(0.32, -0.44, 0.84).normalize();
          _lForearmTarget.set(-0.60, 0.12, 0.79).normalize();
        }
        break;
      }

      case 'cg_sword_iaido_flurry': {
        // Hit 5 — Kiri-Age Rising Diagonal Sweep (LOW-LEFT -> HIGH OVERHEAD 2H JODAN CHAMBER)
        gripFlipTarget = 0;
        hoverLift = 0;
        if (p < 0.18) {
          const w = smootherStep01(p / 0.18);
          leftCurlAmount = 0.46;
          lungeFactor = THREE.MathUtils.lerp(0.88, 0.76, w);
          stanceDrop = THREE.MathUtils.lerp(0.135, 0.148, w);
          bodyYaw = THREE.MathUtils.lerp(0.26, 0.44, w);
          spineTwist = THREE.MathUtils.lerp(0.34, 0.48, w);
          spineLean = THREE.MathUtils.lerp(0.26, 0.28, w);
          spineRoll = THREE.MathUtils.lerp(0.0, -0.10, w);
          setArcDir(_rUpperTarget, -0.04, -0.02, 0.999, 0.26, -0.34, 0.90, 0.46, -0.52, 0.72, w);
          setArcDir(_rForearmTarget, 0.0, 0.03, 0.999, 0.42, -0.24, 0.87, 0.70, -0.42, 0.58, w);
          setArcDir(_bladeTarget, 0.0, 0.04, 0.999, 0.46, -0.26, 0.85, 0.78, -0.50, 0.38, w);
          setArcDir(_lUpperTarget, 0.32, -0.44, 0.84, 0.46, -0.48, 0.75, 0.56, -0.50, 0.66, w);
          setArcDir(_lForearmTarget, -0.60, 0.12, 0.79, -0.08, -0.04, 0.99, 0.34, -0.16, 0.93, w);
        } else if (p < 0.48) {
          const raw = THREE.MathUtils.clamp((p - 0.18) / 0.30, 0, 1);
          const hipW = 1 - Math.pow(1 - Math.min(1, raw * 1.18), 3.6);
          const armW = 1 - Math.pow(1 - THREE.MathUtils.clamp((raw - 0.05) / 0.95, 0, 1), 3.8);
          const catchW = THREE.MathUtils.smoothstep(p, 0.34, 0.72);
          twoHandLowerHiltBlend = hasOffhandWeapon ? 0 : catchW * 0.95;
          leftCurlAmount = THREE.MathUtils.lerp(0.46, 0.88, catchW);
          lungeFactor = THREE.MathUtils.lerp(0.76, 0.24, hipW);
          stanceDrop = THREE.MathUtils.lerp(0.148, 0.054, hipW);
          bodyYaw = THREE.MathUtils.lerp(0.44, -0.32, hipW);
          spineTwist = THREE.MathUtils.lerp(0.48, -0.36, hipW);
          spineLean = THREE.MathUtils.lerp(0.28, -0.08, hipW);
          spineRoll = THREE.MathUtils.lerp(-0.10, 0.08, hipW);
          clavLift = THREE.MathUtils.lerp(0.0, 0.26, armW);
          setArcDir(_rUpperTarget, 0.46, -0.52, 0.72, -0.08, 0.20, 0.976, -0.32, 0.78, 0.54, armW);
          setArcDir(_rForearmTarget, 0.70, -0.42, 0.58, -0.08, 0.38, 0.922, -0.18, 0.88, 0.44, armW);
          setArcDir(_bladeTarget, 0.78, -0.50, 0.38, -0.08, 0.54, 0.838, -0.22, 0.88, 0.42, armW);
          setArcDir(_lUpperTarget, 0.56, -0.50, 0.66, 0.58, -0.22, 0.78, 0.32, 0.66, 0.68, armW);
          setArcDir(_lForearmTarget, 0.34, -0.16, 0.93, 0.12, 0.24, 0.96, -0.16, 0.82, 0.55, armW);
        } else {
          const ft = smootherStep01((p - 0.48) / 0.52);
          const catchT = THREE.MathUtils.smoothstep(p, 0.34, 0.72);
          twoHandLowerHiltBlend = hasOffhandWeapon
            ? 0
            : Math.max(catchT * 0.95, swordBio ? swordBio.twoHandedGripBlend : 0);
          leftCurlAmount = THREE.MathUtils.lerp(0.46, 0.88, catchT);
          lungeFactor = 0.24;
          stanceDrop = 0.054;
          bodyYaw = THREE.MathUtils.lerp(-0.32, -0.22, ft);
          spineTwist = THREE.MathUtils.lerp(-0.36, -0.24, ft);
          spineLean = -0.08;
          spineRoll = THREE.MathUtils.lerp(0.08, 0.02, ft);
          clavLift = THREE.MathUtils.lerp(0.26, 0.24, ft);
          setArcDir(_rUpperTarget, -0.32, 0.78, 0.54, -0.27, 0.82, 0.50, -0.22, 0.86, 0.46, ft);
          setArcDir(_rForearmTarget, -0.18, 0.88, 0.44, -0.08, 0.90, 0.42, 0.02, 0.92, 0.39, ft);
          setArcDir(_bladeTarget, -0.22, 0.88, 0.42, -0.14, 0.92, -0.08, -0.08, 0.84, -0.54, ft);
          setArcDir(_lUpperTarget, 0.32, 0.66, 0.68, 0.29, 0.74, 0.60, 0.26, 0.82, 0.51, ft);
          setArcDir(_lForearmTarget, -0.16, 0.82, 0.55, -0.15, 0.85, 0.50, -0.14, 0.88, 0.45, ft);
        }
        break;
      }

      case 'cg_sword_guard_breaker': {
        // Hit 6 — Heavy 2H Kabuto-Wari Overhead Guillotine Slam
        gripFlipTarget = 0;
        hoverLift = 0;
        twoHandLowerHiltBlend = hasOffhandWeapon ? 0 : 0.96;
        leftCurlAmount = 0.90;
        if (p < 0.26) {
          const w = smootherStep01(p / 0.26);
          lungeFactor = THREE.MathUtils.lerp(0.24, -0.34, w);
          stanceDrop = THREE.MathUtils.lerp(0.054, 0.046, w);
          bodyYaw = THREE.MathUtils.lerp(-0.22, -0.24, w);
          spineTwist = THREE.MathUtils.lerp(-0.24, -0.26, w);
          spineLean = THREE.MathUtils.lerp(-0.08, -0.18, w);
          clavLift = THREE.MathUtils.lerp(0.24, 0.30, w);
          setArcDir(_rUpperTarget, -0.22, 0.86, 0.46, -0.22, 0.86, 0.46, -0.22, 0.86, 0.46, w);
          setArcDir(_rForearmTarget, 0.02, 0.92, 0.39, 0.03, 0.92, 0.39, 0.04, 0.92, 0.39, w);
          setArcDir(_bladeTarget, -0.14, 0.84, 0.52, -0.06, 0.94, -0.06, 0.0, 0.72, -0.69, w);
          setArcDir(_lUpperTarget, 0.26, 0.82, 0.51, 0.26, 0.82, 0.51, 0.26, 0.82, 0.51, w);
          setArcDir(_lForearmTarget, -0.14, 0.88, 0.45, -0.14, 0.88, 0.45, -0.14, 0.88, 0.45, w);
        } else if (p < 0.58) {
          const raw = THREE.MathUtils.clamp((p - 0.26) / 0.32, 0, 1);
          const hipW = 1 - Math.pow(1 - Math.min(1, raw * 1.18), 3.6);
          const armW = 1 - Math.pow(1 - THREE.MathUtils.clamp((raw - 0.05) / 0.95, 0, 1), 3.6);
          lungeFactor = THREE.MathUtils.lerp(-0.34, 0.98, hipW);
          stanceDrop = THREE.MathUtils.lerp(0.046, 0.162, hipW);
          bodyYaw = THREE.MathUtils.lerp(-0.24, 0.20, hipW);
          spineTwist = THREE.MathUtils.lerp(-0.26, 0.24, hipW);
          spineLean = THREE.MathUtils.lerp(-0.18, 0.36, hipW);
          clavLift = THREE.MathUtils.lerp(0.30, -0.08, armW);
          setArcDir(_rUpperTarget, -0.22, 0.86, 0.46, -0.14, 0.20, 0.97, -0.08, -0.60, 0.79, armW);
          setArcDir(_rForearmTarget, 0.04, 0.92, 0.39, 0.04, 0.10, 0.994, 0.10, -0.68, 0.73, armW);
          setArcDir(_bladeTarget, 0.0, 0.72, -0.69, 0.02, 0.28, 0.96, 0.08, -0.62, 0.78, armW);
          setArcDir(_lUpperTarget, 0.26, 0.82, 0.51, 0.22, 0.16, 0.97, 0.26, -0.54, 0.80, armW);
          setArcDir(_lForearmTarget, -0.14, 0.88, 0.45, -0.12, 0.06, 0.99, -0.08, -0.60, 0.79, armW);
        } else {
          const recP = (p - 0.58) / 0.42;
          const recoil = swordBio ? swordBio.heavyRecoveryRecoil : Math.sin(recP * Math.PI);
          lungeFactor = THREE.MathUtils.lerp(0.98, 0.84, smootherStep01(recP));
          stanceDrop = 0.162 + recoil * 0.032;
          bodyYaw = THREE.MathUtils.lerp(0.20, 0.14, recP);
          spineTwist = THREE.MathUtils.lerp(0.24, 0.16, recP);
          spineLean = 0.36 - recoil * 0.14;
          _rUpperTarget.set(-0.08, -0.60 + recoil * 0.12, 0.79).normalize();
          _rForearmTarget.set(0.10, -0.68 + recoil * 0.14, 0.73).normalize();
          _bladeTarget.set(0.08, -0.62 + recoil * 0.16, 0.78).normalize();
          _lUpperTarget.set(0.26, -0.54 + recoil * 0.10, 0.80).normalize();
          _lForearmTarget.set(-0.08, -0.60 + recoil * 0.12, 0.79).normalize();
        }
        break;
      }

      case 'sword_rising_uppercut': {
        // Kiri-age explosive rising katana uppercut launcher (rising_slash):
        // Deep low knee-coil outside left hip -> soaring upward diagonal cleave with crisp vaulting hip extension
        gripFlipTarget = 0;
        const coil = p < 0.24 ? smootherStep01(p / 0.24) : 1;
        const rise = p < 0.24 ? 0 : 1 - Math.pow(1 - Math.min(1, (p - 0.24) / 0.42), 3.1);
        hoverLift = p < 0.22 ? 0 : Math.sin(Math.min(1, (p - 0.22) / 0.78) * Math.PI) * 0.26;
        if (p < 0.24) {
          lungeFactor = THREE.MathUtils.lerp(0.32, 0.78, coil);
          stanceDrop = THREE.MathUtils.lerp(0.06, 0.16, coil);
          bodyYaw = THREE.MathUtils.lerp(-0.18, 0.46, coil);
          spineTwist = THREE.MathUtils.lerp(-0.14, 0.50, coil);
          spineLean = THREE.MathUtils.lerp(0.10, 0.28, coil);
          spineRoll = -0.10 * coil;
          setArcDir(_rUpperTarget, -0.34, -0.68, 0.65, 0.18, -0.64, 0.74, 0.56, -0.56, 0.61, coil);
          setArcDir(_rForearmTarget, -0.12, -0.10, 0.99, 0.36, -0.22, 0.91, 0.74, -0.34, 0.58, coil);
          setArcDir(_bladeTarget, -0.28, 0.22, 0.93, 0.34, -0.26, 0.90, 0.80, -0.46, 0.38, coil);
          setArcDir(_lUpperTarget, 0.38, -0.58, 0.72, 0.46, -0.52, 0.72, 0.48, -0.48, 0.73, coil);
          setArcDir(_lForearmTarget, -0.18, 0.16, 0.97, -0.16, 0.14, 0.98, -0.14, 0.18, 0.97, coil);
          leftCurlAmount = 0.74;
        } else {
          lungeFactor = THREE.MathUtils.lerp(0.78, -0.22, rise);
          stanceDrop = hoverLift > 0.02 ? 0.02 : THREE.MathUtils.lerp(0.16, 0.04, rise);
          bodyYaw = THREE.MathUtils.lerp(0.46, -0.44, rise);
          spineTwist = THREE.MathUtils.lerp(0.50, -0.48, rise);
          spineLean = THREE.MathUtils.lerp(0.28, -0.14, rise);
          spineRoll = THREE.MathUtils.lerp(-0.10, 0.12, rise);
          clavLift = THREE.MathUtils.lerp(0.02, 0.24, rise);
          setArcDir(_rUpperTarget, 0.56, -0.56, 0.61, -0.08, 0.18, 0.98, -0.56, 0.80, 0.22, rise);
          setArcDir(_rForearmTarget, 0.74, -0.34, 0.58, -0.04, 0.24, 0.97, -0.44, 0.86, 0.24, rise);
          setArcDir(_bladeTarget, 0.80, -0.46, 0.38, -0.10, 0.38, 0.92, -0.38, 0.92, 0.10, rise);
          setArcDir(_lUpperTarget, 0.48, -0.48, 0.73, 0.58, -0.56, 0.06, 0.56, -0.58, -0.59, rise);
          setArcDir(_lForearmTarget, -0.14, 0.18, 0.97, 0.32, -0.20, 0.02, 0.48, -0.28, -0.83, rise);
          leftCurlAmount = THREE.MathUtils.lerp(0.74, 0.30, rise);
        }
        break;
      }

      case 'sword_dodge_rip': {
        // Kaeshi-waza evade-deflect riposte (dodge_counter / counter_1):
        // Crisp lateral slip + tight parrying coil -> instantaneous razor cross-cut counter!
        gripFlipTarget = 0;
        hoverLift = 0;
        const coil = p < 0.22 ? smootherStep01(p / 0.22) : 1;
        const rip = p < 0.22 ? 0 : 1 - Math.pow(1 - Math.min(1, (p - 0.22) / 0.34), 3.6);
        if (p < 0.22) {
          sideStep = -0.78 * coil;
          lungeFactor = THREE.MathUtils.lerp(0.28, -0.48, coil);
          stanceDrop = THREE.MathUtils.lerp(0.06, 0.135, coil);
          bodyYaw = THREE.MathUtils.lerp(-0.18, 0.36, coil);
          spineTwist = THREE.MathUtils.lerp(-0.14, 0.42, coil);
          spineLean = THREE.MathUtils.lerp(0.10, 0.22, coil);
          spineRoll = -0.14 * coil;
          leftHandSayaBlend = 0.86 * coil;
          sayaRecoilPitch = -0.24 * coil;
          setArcDir(_rUpperTarget, -0.44, -0.48, 0.76, -0.02, -0.46, 0.89, 0.38, -0.42, 0.82, coil);
          setArcDir(_rForearmTarget, -0.18, 0.10, 0.98, 0.28, 0.04, 0.96, 0.68, -0.08, 0.73, coil);
          setArcDir(_bladeTarget, -0.48, 0.56, 0.67, 0.12, 0.14, 0.98, 0.64, -0.18, -0.75, coil);
          setArcDir(_lUpperTarget, 0.38, -0.60, 0.70, 0.44, -0.58, 0.69, 0.46, -0.56, 0.69, coil);
          setArcDir(_lForearmTarget, -0.16, 0.08, 0.98, 0.02, -0.04, 0.99, 0.16, -0.12, 0.98, coil);
          leftCurlAmount = 0.68;
        } else {
          sideStep = THREE.MathUtils.lerp(-0.78, 0.32, rip);
          lungeFactor = THREE.MathUtils.lerp(-0.48, 0.96, rip);
          stanceDrop = THREE.MathUtils.lerp(0.135, 0.115, rip);
          bodyYaw = THREE.MathUtils.lerp(0.36, -0.48, rip);
          spineTwist = THREE.MathUtils.lerp(0.42, -0.52, rip);
          spineLean = THREE.MathUtils.lerp(0.22, 0.24, rip);
          spineRoll = THREE.MathUtils.lerp(-0.14, 0.14, rip);
          leftHandSayaBlend = 0.86 * (1 - rip);
          sayaRecoilPitch = THREE.MathUtils.lerp(-0.24, 0.28, rip);
          setArcDir(_rUpperTarget, 0.38, -0.42, 0.82, -0.18, 0.04, 0.98, -0.76, 0.06, 0.65, rip);
          setArcDir(_rForearmTarget, 0.68, -0.08, 0.73, -0.12, 0.08, 0.99, -0.84, 0.14, 0.52, rip);
          setArcDir(_bladeTarget, 0.64, -0.18, -0.75, -0.16, 0.08, 0.98, -0.92, 0.18, 0.35, rip);
          setArcDir(_lUpperTarget, 0.46, -0.56, 0.69, 0.62, -0.54, 0.04, 0.58, -0.52, -0.63, rip);
          setArcDir(_lForearmTarget, 0.16, -0.12, 0.98, 0.42, -0.22, 0.08, 0.48, -0.26, -0.84, rip);
          leftCurlAmount = THREE.MathUtils.lerp(0.68, 0.24, rip);
        }
        break;
      }

      case 'sword_helm_dive': {
        // Kabuto-wari vaulting two-handed diving guillotine (helm_breaker / air_3):
        // High tucked apex raising blade behind head -> violent plunging downward cleave -> deep shock-absorbing crouch
        gripFlipTarget = 0;
        twoHandLowerHiltBlend = 0.96;
        leftCurlAmount = 0.86;
        if (p < 0.34) {
          const apex = smootherStep01(p / 0.34);
          hoverLift = apex * 0.44;
          lungeFactor = THREE.MathUtils.lerp(0.28, -0.28, apex);
          stanceDrop = 0.04 * (1 - apex);
          bodyYaw = THREE.MathUtils.lerp(-0.18, 0.0, apex);
          spineTwist = THREE.MathUtils.lerp(-0.12, -0.08, apex);
          spineLean = THREE.MathUtils.lerp(0.08, -0.26, apex);
          clavLift = THREE.MathUtils.lerp(0.06, 0.30, apex);
          setArcDir(_rUpperTarget, -0.32, -0.34, 0.88, -0.24, 0.44, 0.87, -0.20, 0.92, 0.34, apex);
          setArcDir(_rForearmTarget, -0.12, 0.24, 0.96, -0.02, 0.72, 0.69, 0.04, 0.94, -0.34, apex);
          setArcDir(_bladeTarget, -0.16, 0.76, 0.63, -0.04, 0.90, -0.43, 0.0, 0.36, -0.93, apex);
          setArcDir(_lUpperTarget, 0.34, -0.36, 0.87, 0.28, 0.42, 0.86, 0.24, 0.88, 0.41, apex);
          setArcDir(_lForearmTarget, -0.18, 0.28, 0.94, -0.12, 0.68, 0.72, -0.10, 0.92, -0.38, apex);
        } else if (p < 0.66) {
          const drop = 1 - Math.pow(1 - Math.min(1, (p - 0.34) / 0.28), 3.4);
          hoverLift = 0.44 * (1 - drop);
          lungeFactor = THREE.MathUtils.lerp(-0.28, 0.96, drop);
          stanceDrop = drop * 0.19;
          bodyYaw = THREE.MathUtils.lerp(0.0, 0.14, drop);
          spineTwist = THREE.MathUtils.lerp(-0.08, 0.18, drop);
          spineLean = THREE.MathUtils.lerp(-0.26, 0.42, drop);
          clavLift = THREE.MathUtils.lerp(0.30, -0.10, drop);
          setArcDir(_rUpperTarget, -0.20, 0.92, 0.34, -0.16, 0.24, 0.96, -0.12, -0.68, 0.72, drop);
          setArcDir(_rForearmTarget, 0.04, 0.94, -0.34, 0.02, 0.26, 0.97, 0.06, -0.74, 0.67, drop);
          setArcDir(_bladeTarget, 0.0, 0.36, -0.93, 0.0, 0.42, 0.91, 0.0, -0.72, 0.69, drop);
          setArcDir(_lUpperTarget, 0.24, 0.88, 0.41, 0.22, 0.20, 0.96, 0.22, -0.64, 0.74, drop);
          setArcDir(_lForearmTarget, -0.10, 0.92, -0.38, -0.10, 0.22, 0.97, -0.08, -0.70, 0.71, drop);
        } else {
          const rec = smootherStep01((p - 0.66) / 0.34);
          hoverLift = 0;
          lungeFactor = THREE.MathUtils.lerp(0.96, 0.78, rec);
          stanceDrop = THREE.MathUtils.lerp(0.19, 0.145, rec);
          bodyYaw = THREE.MathUtils.lerp(0.14, 0.08, rec);
          spineTwist = THREE.MathUtils.lerp(0.18, 0.10, rec);
          spineLean = THREE.MathUtils.lerp(0.42, 0.22, rec);
          _rUpperTarget.set(-0.12, -0.64 + rec * 0.10, 0.76).normalize();
          _rForearmTarget.set(0.06, -0.68 + rec * 0.14, 0.73).normalize();
          _bladeTarget.set(0.0, -0.66 + rec * 0.22, 0.75).normalize();
          _lUpperTarget.set(0.22, -0.60 + rec * 0.10, 0.77).normalize();
          _lForearmTarget.set(-0.08, -0.64 + rec * 0.14, 0.76).normalize();
        }
        break;
      }

      case 'sword_execution_sever': {
        // Shinku wide two-handed horizontal execution sever (counter_3):
        // Deep left-side windup coil -> devastating full-reach horizontal bisect -> composed low zanshin hold
        gripFlipTarget = 0;
        hoverLift = 0;
        twoHandLowerHiltBlend = 0.95;
        leftCurlAmount = 0.86;
        if (p < 0.28) {
          const coil = smootherStep01(p / 0.28);
          lungeFactor = THREE.MathUtils.lerp(0.30, -0.44, coil);
          stanceDrop = THREE.MathUtils.lerp(0.06, 0.13, coil);
          bodyYaw = THREE.MathUtils.lerp(-0.18, 0.56, coil);
          spineTwist = THREE.MathUtils.lerp(-0.14, 0.62, coil);
          spineLean = THREE.MathUtils.lerp(0.12, 0.20, coil);
          spineRoll = -0.10 * coil;
          setArcDir(_rUpperTarget, -0.34, -0.58, 0.74, 0.16, -0.34, 0.93, 0.56, -0.08, 0.82, coil);
          setArcDir(_rForearmTarget, -0.10, 0.04, 0.99, 0.38, 0.0, 0.92, 0.82, 0.0, 0.57, coil);
          setArcDir(_bladeTarget, -0.26, 0.34, 0.90, 0.42, 0.08, 0.90, 0.94, 0.06, 0.34, coil);
          setArcDir(_lUpperTarget, 0.38, -0.54, 0.75, 0.44, -0.36, 0.82, 0.42, -0.18, 0.89, coil);
          setArcDir(_lForearmTarget, -0.20, 0.12, 0.97, 0.08, 0.04, 0.99, 0.36, 0.02, 0.93, coil);
        } else if (p < 0.64) {
          const sever = 1 - Math.pow(1 - Math.min(1, (p - 0.28) / 0.32), 3.6);
          lungeFactor = THREE.MathUtils.lerp(-0.44, 0.98, sever);
          stanceDrop = THREE.MathUtils.lerp(0.13, 0.145, sever);
          bodyYaw = THREE.MathUtils.lerp(0.56, -0.56, sever);
          spineTwist = THREE.MathUtils.lerp(0.62, -0.60, sever);
          spineLean = THREE.MathUtils.lerp(0.20, 0.26, sever);
          spineRoll = THREE.MathUtils.lerp(-0.10, 0.12, sever);
          setArcDir(_rUpperTarget, 0.56, -0.08, 0.82, -0.08, -0.04, 0.996, -0.82, -0.04, 0.57, sever);
          setArcDir(_rForearmTarget, 0.82, 0.0, 0.57, -0.04, 0.02, 0.999, -0.90, 0.04, 0.43, sever);
          setArcDir(_bladeTarget, 0.94, 0.06, 0.34, -0.06, 0.04, 0.997, -0.96, 0.10, 0.26, sever);
          setArcDir(_lUpperTarget, 0.42, -0.18, 0.89, 0.14, -0.22, 0.96, -0.34, -0.28, 0.90, sever);
          setArcDir(_lForearmTarget, 0.36, 0.02, 0.93, -0.18, 0.04, 0.98, -0.62, 0.08, 0.78, sever);
        } else {
          const zHold = smootherStep01((p - 0.64) / 0.36);
          lungeFactor = THREE.MathUtils.lerp(0.98, 0.84, zHold);
          stanceDrop = THREE.MathUtils.lerp(0.145, 0.118, zHold);
          bodyYaw = THREE.MathUtils.lerp(-0.56, -0.44, zHold);
          spineTwist = THREE.MathUtils.lerp(-0.60, -0.48, zHold);
          spineLean = THREE.MathUtils.lerp(0.26, 0.18, zHold);
          spineRoll = THREE.MathUtils.lerp(0.12, 0.08, zHold);
          _rUpperTarget.set(-0.80, -0.08, 0.59).normalize();
          _rForearmTarget.set(-0.86, 0.02, 0.51).normalize();
          _bladeTarget.set(-0.92, 0.12, 0.37).normalize();
          _lUpperTarget.set(-0.30, -0.32, 0.90).normalize();
          _lForearmTarget.set(-0.56, 0.12, 0.82).normalize();
        }
        break;
      }

      case 'orb_red':
        lungeFactor = THREE.MathUtils.lerp(0.45, 0.92, u);
        stanceDrop = THREE.MathUtils.lerp(0.07, 0.115, u);
        bodyYaw = THREE.MathUtils.lerp(-0.48, 0.48, u);
        spineTwist = THREE.MathUtils.lerp(-0.48, 0.52, u);
        spineLean = THREE.MathUtils.lerp(0.24, 0.18, u);
        spineRoll = THREE.MathUtils.lerp(0.12, -0.1, u);
        clavYaw = THREE.MathUtils.lerp(-0.22, 0.24, u);
        setArcDir(_rUpperTarget, -0.88, -0.24, -0.41, -0.16, -0.08, 0.98, 0.62, -0.1, 0.78, u);
        setArcDir(_rForearmTarget, -0.66, -0.04, 0.75, 0.15, 0.02, 0.99, 0.86, 0.08, 0.5, u);
        setArcDir(_bladeTarget, -0.86, 0.12, -0.49, -0.05, 0.08, 0.99, 0.93, 0.12, 0.35, u);
        setArcDir(_lUpperTarget, 0.3, -0.44, 0.85, 0.65, -0.54, 0.53, 0.7, -0.5, -0.51, u);
        setArcDir(_lForearmTarget, -0.25, 0.2, 0.95, 0.45, -0.25, 0.86, 0.64, -0.32, -0.7, u);
        break;

      case 'orb_blue':
        lungeFactor = THREE.MathUtils.lerp(0.74, -0.62, u);
        stanceDrop = THREE.MathUtils.lerp(0.095, 0.05, u);
        bodyYaw = THREE.MathUtils.lerp(0.4, -0.4, u);
        spineTwist = THREE.MathUtils.lerp(0.44, -0.46, u);
        spineLean = THREE.MathUtils.lerp(0.2, -0.02, u);
        spineRoll = THREE.MathUtils.lerp(-0.1, 0.12, u);
        clavLift = THREE.MathUtils.lerp(0, 0.2, u);
        setArcDir(_rUpperTarget, 0.5, -0.6, 0.62, -0.12, 0.14, 0.98, -0.66, 0.6, 0.45, u);
        setArcDir(_rForearmTarget, 0.74, -0.42, 0.52, -0.18, 0.3, 0.94, -0.74, 0.58, 0.34, u);
        setArcDir(_bladeTarget, 0.78, -0.46, 0.42, -0.22, 0.46, 0.86, -0.74, 0.62, 0.26, u);
        setArcDir(_lUpperTarget, 0.64, -0.54, -0.54, 0.55, -0.6, 0.58, 0.34, -0.46, 0.82, u);
        setArcDir(_lForearmTarget, 0.5, -0.28, -0.82, 0.24, -0.1, 0.96, -0.24, 0.26, 0.93, u);
        break;

      case 'sword_wave': {
        const flip = Math.floor(input.time * 4) % 2 === 0 ? 1 : -1;
        lungeFactor = 0.76 * flip;
        stanceDrop = 0.085;
        bodyYaw = THREE.MathUtils.lerp(-0.4 * flip, 0.44 * flip, u);
        spineTwist = THREE.MathUtils.lerp(-0.42 * flip, 0.48 * flip, u);
        spineLean = 0.16;
        spineRoll = -0.09 * flip;
        if (flip > 0) {
          setArcDir(_rUpperTarget, -0.86, -0.24, -0.45, -0.16, -0.08, 0.98, 0.6, -0.1, 0.79, u);
          setArcDir(_rForearmTarget, -0.64, -0.04, 0.77, 0.16, 0.02, 0.99, 0.86, 0.08, 0.5, u);
          setArcDir(_bladeTarget, -0.84, 0.1, -0.53, 0.0, 0.08, 0.99, 0.92, 0.12, 0.37, u);
        } else {
          setArcDir(_rUpperTarget, 0.52, -0.54, 0.66, -0.12, 0.12, 0.99, -0.66, 0.58, 0.48, u);
          setArcDir(_rForearmTarget, 0.74, -0.38, 0.55, -0.18, 0.28, 0.94, -0.74, 0.56, 0.37, u);
          setArcDir(_bladeTarget, 0.78, -0.42, 0.46, -0.22, 0.44, 0.87, -0.74, 0.6, 0.3, u);
        }
        _lUpperTarget.set(0.64, -0.52, -0.56).normalize();
        _lForearmTarget.set(0.56, -0.28, -0.78).normalize();
        break;
      }

      case 'cg_jab': {
        // Combat Gods 1-2 Snap Jab + Rear Straight Cross — rib-tight elbow drive, corkscrew shoulder turnover & rear-foot pivot
        const beat2 = THREE.MathUtils.smoothstep(p, 0.36, 0.72);
        const coil = biomech.anticipationCoil;
        const snap1 = Math.sin(Math.min(1, p / 0.48) * Math.PI);
        const snap2 = Math.sin(Math.max(0, Math.min(1, (p - 0.34) / 0.54)) * Math.PI);
        const ft = biomech.followThroughMomentum;
        lungeFactor = THREE.MathUtils.lerp(0.56 - coil * 0.18, 0.96 + ft * 0.04, beat2);
        stanceDrop = 0.082 + coil * 0.028 + snap2 * 0.038;
        bodyYaw = THREE.MathUtils.lerp(-0.48 - coil * 0.14, 0.48 + ft * 0.08, beat2);
        spineTwist = THREE.MathUtils.lerp(-0.42 - coil * 0.12, 0.54 + ft * 0.08, beat2);
        spineLean = 0.20 - coil * 0.06 + (snap1 + snap2) * 0.09 + ft * 0.05;
        spineRoll = THREE.MathUtils.lerp(0.12, -0.15, beat2);
        clavYaw = THREE.MathUtils.lerp(-0.22, 0.40, snap2);
        clavLift = snap2 * 0.12;
        lClavYaw = THREE.MathUtils.lerp(0.38, -0.22, beat2);
        // Lead left fist coils at cheek, snaps straight out (+Z) with elbow rising horizontally on snap1, then locks jaw guard on beat 2
        _lUpperTarget.set(0.20 - snap1 * 0.16, -0.24 + snap1 * 0.30, 0.84 + snap1 * 0.16 - coil * 0.12).normalize();
        _lForearmTarget.set(-0.18 + snap1 * 0.15, 0.60 - snap1 * 0.46, 0.76 + snap1 * 0.24).normalize();
        _lElbowPole.set(0.52 + snap1 * 0.32, -0.72 + snap1 * 0.68, -0.24).normalize();
        // Rear right fist chambers tightly at jaw on beat 1, explodes with rear-hip pivot & horizontal elbow turnover on beat 2
        _rUpperTarget.set(-0.28 + snap2 * 0.24, -0.36 + snap2 * 0.44, 0.74 + snap2 * 0.26 - coil * 0.14).normalize();
        _rForearmTarget.set(0.26 - snap2 * 0.22, 0.56 - snap2 * 0.44, 0.76 + snap2 * 0.24).normalize();
        _rElbowPole.set(-0.54 - snap2 * 0.34, -0.70 + snap2 * 0.68, -0.24).normalize();
        leftCurlAmount = 0.98;
        break;
      }

      case 'cg_hook': {
        // Combat Gods Tornado Liver Hook — deep rear-hip anticipation load -> ball-of-foot pivot & shoulder-plane elbow whip -> full follow-through
        const coil = biomech.anticipationCoil;
        const hipDrive = biomech.hipRotationDrive;
        const torsoDrive = biomech.torsoRotationDrive;
        const ft = biomech.followThroughMomentum;
        lungeFactor = THREE.MathUtils.lerp(0.32 - coil * 0.24, 0.98, hipDrive);
        stanceDrop = 0.082 + coil * 0.045 + torsoDrive * 0.052;
        bodyYaw = THREE.MathUtils.lerp(-0.68 - coil * 0.16, 0.72 + ft * 0.10, hipDrive);
        spineTwist = THREE.MathUtils.lerp(-0.62 - coil * 0.14, 0.70 + ft * 0.12, torsoDrive);
        spineLean = 0.22 - coil * 0.08 + torsoDrive * 0.08;
        spineRoll = THREE.MathUtils.lerp(0.20 + coil * 0.06, -0.24, torsoDrive);
        clavYaw = THREE.MathUtils.lerp(-0.30, 0.44, torsoDrive);
        leadFootPivotYaw = Math.max(leadFootPivotYaw, 0.34 * hipDrive);
        setArcDir(_rUpperTarget, -0.88, -0.20, -0.48, -0.56, 0.04, 0.82, 0.66, 0.12, 0.74, biomech.distalExtensionSnap);
        setArcDir(_rForearmTarget, -0.44, 0.06, 0.89, 0.48, 0.14, 0.87, 0.88, 0.18, 0.44, biomech.distalExtensionSnap);
        // Keep hooking elbow strictly elevated into shoulder-plane arc
        _rElbowPole.set(-0.94, 0.28, -0.22).normalize();
        // Tight left cheek shield counterbalance (chin guard)
        _lUpperTarget.set(0.32, -0.34, 0.88).normalize();
        _lForearmTarget.set(-0.38, 0.72, 0.58).normalize();
        _lElbowPole.set(0.76, -0.52, -0.38).normalize();
        leftCurlAmount = 0.98;
        break;
      }

      case 'cg_flurry':
      case 'cg_air_flurry': {
        // Combat Gods 4-Beat / 6-Beat Mach Fist Barrage & Airborne Sky Flurry — alternating hip-shift piston punches + head-slip
        const isAirFlurry = style === 'cg_air_flurry';
        const osc = Math.sin(p * Math.PI * (isAirFlurry ? 6 : 8));
        const rPunch = Math.max(0, osc);
        const lPunch = Math.max(0, -osc);
        hoverLift = isAirFlurry ? 0.24 : 0;
        lungeFactor = isAirFlurry ? 0.48 : 0.84 + osc * 0.14;
        stanceDrop = isAirFlurry ? 0.03 : 0.115 + Math.abs(osc) * 0.022;
        pelvisTwistLead = isAirFlurry ? osc * 0.14 : osc * 0.24;
        rearHeelLift = isAirFlurry ? 0 : Math.abs(osc) * 0.35;
        bodyYaw = osc * 0.42;
        spineTwist = osc * 0.50;
        spineLean = isAirFlurry ? 0.22 : 0.28;
        spineRoll = -osc * 0.18;
        comLateralShift = -osc * 0.038;
        clavYaw = rPunch * 0.42 - lPunch * 0.18;
        lClavYaw = lPunch * 0.42 - rPunch * 0.18;
        _rUpperTarget.set(-0.28 + rPunch * 0.24, -0.28 + rPunch * 0.34, 0.76 + rPunch * 0.24).normalize();
        _rForearmTarget.set(0.22 - rPunch * 0.18, 0.56 - rPunch * 0.46, 0.76 + rPunch * 0.24).normalize();
        _rElbowPole.set(-0.56 - rPunch * 0.26, -0.68 + rPunch * 0.56, -0.28).normalize();
        _lUpperTarget.set(0.28 - lPunch * 0.24, -0.28 + lPunch * 0.34, 0.76 + lPunch * 0.24).normalize();
        _lForearmTarget.set(-0.22 + lPunch * 0.18, 0.56 - lPunch * 0.46, 0.76 + lPunch * 0.24).normalize();
        _lElbowPole.set(0.56 + lPunch * 0.26, -0.68 + lPunch * 0.56, -0.28).normalize();
        leftCurlAmount = 0.98;
        break;
      }

      case 'cg_knee': {
        // Combat Gods Rising Dragon Knee — deep crouch anticipation preload -> support-foot pivot -> explosive upward hip-extension knee launcher
        const coil = biomech.anticipationCoil;
        const lift = Math.sin(Math.min(1, Math.max(0, (p - 0.08) / 0.82)) * Math.PI);
        hoverLift = 0.38 * lift;
        lungeFactor = 0;
        stanceDrop = 0.02 + coil * 0.095;
        bodyYaw = THREE.MathUtils.lerp(-0.34 - coil * 0.12, 0.28, biomech.hipRotationDrive);
        spineTwist = THREE.MathUtils.lerp(-0.30, 0.32, biomech.torsoRotationDrive);
        spineLean = THREE.MathUtils.lerp(0.28 + coil * 0.12, -0.22, lift);
        spineRoll = -0.14 * lift;
        // Clinch-pull arms chamber high on anticipation then wrench downward as the knee rockets upward
        _rUpperTarget.set(-0.34, -0.18 + coil * 0.26 - lift * 0.48, 0.88).normalize();
        _rForearmTarget.set(0.22, 0.24 * coil - 0.35 * lift, 0.91).normalize();
        _lUpperTarget.set(0.36, -0.16 + coil * 0.26 - lift * 0.46, 0.88).normalize();
        _lForearmTarget.set(-0.24, 0.24 * coil - 0.35 * lift, 0.90).normalize();
        kickPose = {
          rightHip: -1.48 * lift - 0.18 + coil * 0.25,
          rightKnee: 1.72 * lift + 0.28 + coil * 0.22,
          leftHip: 0.26 * lift - coil * 0.28,
          leftKnee: 0.24 * lift + coil * 0.48,
          hipRoll: 0.16 * lift,
          rightAnklePitch: 0.46 * lift,
          rightToePitch: 0.34 * lift,
          leftAnklePitch: -0.32 - lift * 0.14,
        };
        leftCurlAmount = 0.96;
        break;
      }

      case 'cg_spinkick':
      case 'cg_roundhouse':
      case 'cg_air_kick': {
        // Combat Gods 360° Hurricane Spin Kick / Wall-Breaker Roundhouse / Cyclone Bicycle Kick
        // Support-foot pivot -> hip abduction turnover -> chambered knee whip -> pointed instep strike!
        const isSpin = style === 'cg_spinkick' || style === 'cg_air_kick';
        const coil = biomech.anticipationCoil;
        const kickArc = Math.sin(Math.min(1, Math.max(0, (p - 0.08) / 0.72)) * Math.PI);
        const whip = biomech.distalExtensionSnap;
        hoverLift = style === 'cg_air_kick' ? 0.34 : isSpin ? 0.28 * kickArc : 0.12 * kickArc;
        lungeFactor = 0;
        stanceDrop = (isSpin ? 0.03 : 0.065) + coil * 0.055;
        bodyYaw = isSpin
          ? -0.42 - coil * 0.22 + p * Math.PI * 2.15
          : THREE.MathUtils.lerp(-0.62 - coil * 0.18, 1.48 + biomech.followThroughMomentum * 0.14, biomech.hipRotationDrive);
        spineTwist = THREE.MathUtils.lerp(-0.44 - coil * 0.12, 0.58, biomech.torsoRotationDrive);
        spineLean = 0.16 * coil - 0.26 * kickArc;
        spineRoll = 0.46 * kickArc;
        // Tight martial counterbalance arms accelerate angular momentum & protect jaw
        _rUpperTarget.set(-0.48, -0.42, 0.77).normalize();
        _rForearmTarget.set(0.38, 0.56, 0.74).normalize();
        _lUpperTarget.set(0.56, -0.36, 0.74).normalize();
        _lForearmTarget.set(-0.34, 0.52, 0.78).normalize();
        // Chamber knee tightly during anticipation/early drive, then snap shin horizontally with pointed instep!
        const chamberFlex = coil * 0.85 + Math.max(0, 1 - whip * 1.25) * 0.92;
        kickPose = {
          rightHip: -1.56 * kickArc - 0.14,
          rightKnee: Math.max(0.12, chamberFlex + 0.16 * (1 - kickArc * 0.65)),
          leftHip: 0.16 * kickArc - coil * 0.18,
          leftKnee: 0.26 * kickArc + coil * 0.32,
          hipRoll: -0.50 * kickArc,
          rightHipYaw: -0.24 * kickArc,
          rightHipRoll: -0.44 * kickArc,
          rightAnklePitch: 0.42 * kickArc,
          rightToePitch: 0.32 * kickArc,
          leftAnklePitch: -0.28 - 0.12 * kickArc,
        };
        leftCurlAmount = 0.96;
        break;
      }

      case 'cg_axekick': {
        // Combat Gods Meteor Axe Kick — sky-high chamber into heel-exposed vertical drop & grounded follow-through
        const chamber = p < 0.42 ? smootherStep01(p / 0.42) : 1;
        const slam = p >= 0.42 ? smootherStep01((p - 0.42) / 0.58) : 0;
        hoverLift = 0.24 * Math.sin(Math.min(1, p * 1.1) * Math.PI);
        lungeFactor = 0;
        stanceDrop = slam * 0.135;
        bodyYaw = THREE.MathUtils.lerp(-0.28, 0.26, slam);
        spineTwist = THREE.MathUtils.lerp(-0.26, 0.30, slam);
        spineLean = THREE.MathUtils.lerp(-0.30 * chamber, 0.38, slam);
        spineRoll = 0.15 * (1 - slam);
        _rUpperTarget.set(-0.62, -0.35, 0.70).normalize();
        _rForearmTarget.set(0.24, 0.42, 0.87).normalize();
        _lUpperTarget.set(0.62, -0.35, 0.70).normalize();
        _lForearmTarget.set(-0.24, 0.42, 0.87).normalize();
        kickPose = {
          rightHip: THREE.MathUtils.lerp(-1.95 * chamber, -0.35, slam),
          rightKnee: THREE.MathUtils.lerp(0.22, 0.30, slam),
          leftHip: 0.18,
          leftKnee: 0.28 + slam * 0.36,
          hipRoll: -0.18 * chamber,
          rightAnklePitch: -0.46 * chamber,
          rightToePitch: -0.22 * chamber,
          leftAnklePitch: -0.28 - slam * 0.16,
        };
        leftCurlAmount = 0.95;
        break;
      }

      case 'cg_ground_slam': {
        // Combat Gods Meteor Ground-Slam Finisher — high coiled aerial chamber -> vertical two-fist/knee meteor impact crouch!
        const coil = p < 0.26 ? smootherStep01(p / 0.26) : 1;
        const slam = p >= 0.26 ? smootherStep01(Math.min(1, (p - 0.26) / 0.42)) : 0;
        hoverLift = (1 - slam) * 0.36 * coil;
        lungeFactor = THREE.MathUtils.lerp(-0.24, 0.96, slam);
        stanceDrop = slam * 0.19;
        bodyYaw = THREE.MathUtils.lerp(-0.24 * coil, 0.22, slam);
        spineTwist = THREE.MathUtils.lerp(-0.22 * coil, 0.28, slam);
        spineLean = THREE.MathUtils.lerp(-0.26 * coil, 0.54, slam);
        clavLift = THREE.MathUtils.lerp(0.26 * coil, -0.08, slam);
        setArcDir(_rUpperTarget, -0.32, 0.84, 0.42, -0.18, 0.18, 0.96, -0.16, -0.68, 0.71, slam);
        setArcDir(_rForearmTarget, 0.12, 0.90, 0.42, 0.04, 0.12, 0.99, 0.08, -0.74, 0.67, slam);
        setArcDir(_lUpperTarget, 0.32, 0.84, 0.42, 0.18, 0.18, 0.96, 0.16, -0.68, 0.71, slam);
        setArcDir(_lForearmTarget, -0.12, 0.90, 0.42, -0.04, 0.12, 0.99, -0.08, -0.74, 0.67, slam);
        leftCurlAmount = 0.98;
        break;
      }

      case 'cg_shockwave': {
        // Combat Gods Special II · Titan Ki Shockwave — deep double-arm cross-chest coil -> explosive 360° radial roar expansion!
        const coil = p < 0.28 ? smootherStep01(p / 0.28) : Math.max(0, 1 - smootherStep01((p - 0.28) / 0.22));
        const blast = p >= 0.28 ? smootherStep01(Math.min(1, (p - 0.28) / 0.34)) : 0;
        lungeFactor = THREE.MathUtils.lerp(0.45 - coil * 0.25, 0.88, blast);
        stanceDrop = 0.085 + coil * 0.08 + blast * 0.05;
        bodyYaw = -0.14 * coil + 0.08 * blast;
        spineTwist = -0.16 * coil + 0.12 * blast;
        spineLean = THREE.MathUtils.lerp(0.34 * coil, -0.22, blast);
        clavLift = 0.22 * blast;
        clavYaw = THREE.MathUtils.lerp(0.32 * coil, -0.24, blast);
        lClavYaw = THREE.MathUtils.lerp(0.32 * coil, -0.24, blast);
        // Cross arms tightly in front of core during anticipation coil, then throw both arms wide outward on radial blast
        _rUpperTarget.set(
          THREE.MathUtils.lerp(0.28, -0.88, blast),
          THREE.MathUtils.lerp(-0.42, -0.14, blast),
          THREE.MathUtils.lerp(0.86, 0.44, blast),
        ).normalize();
        _rForearmTarget.set(
          THREE.MathUtils.lerp(0.62, -0.76, blast),
          THREE.MathUtils.lerp(0.46, 0.08, blast),
          THREE.MathUtils.lerp(0.63, 0.64, blast),
        ).normalize();
        _lUpperTarget.set(
          THREE.MathUtils.lerp(-0.28, 0.88, blast),
          THREE.MathUtils.lerp(-0.42, -0.14, blast),
          THREE.MathUtils.lerp(0.86, 0.44, blast),
        ).normalize();
        _lForearmTarget.set(
          THREE.MathUtils.lerp(-0.62, 0.76, blast),
          THREE.MathUtils.lerp(0.46, 0.08, blast),
          THREE.MathUtils.lerp(0.63, 0.64, blast),
        ).normalize();
        leftCurlAmount = blast > 0.2 ? 0.15 : 0.96;
        break;
      }

      case 'cg_dash_through': {
        // Combat Gods Special III · Phantom Blink Pierce — razor-low coiled sprinter launch slicing straight through opponent!
        const coil = biomech.anticipationCoil;
        const pierce = biomech.distalExtensionSnap;
        const ft = biomech.followThroughMomentum;
        lungeFactor = THREE.MathUtils.lerp(-0.36 * coil, 0.98, pierce);
        stanceDrop = 0.11 + coil * 0.045 + pierce * 0.04;
        bodyYaw = THREE.MathUtils.lerp(-0.56, 0.54 + ft * 0.12, biomech.hipRotationDrive);
        spineTwist = THREE.MathUtils.lerp(-0.52, 0.58 + ft * 0.12, biomech.torsoRotationDrive);
        spineLean = 0.36 + pierce * 0.12;
        spineRoll = -0.18 * pierce;
        clavYaw = THREE.MathUtils.lerp(-0.28, 0.44, pierce);
        // Right spear-hand / elbow blitzes forward along +Z; left arm trails aerodynamically behind
        _rUpperTarget.set(
          THREE.MathUtils.lerp(-0.52, 0.04, pierce),
          THREE.MathUtils.lerp(-0.46, 0.06, pierce),
          THREE.MathUtils.lerp(-0.68, 0.99, pierce),
        ).normalize();
        _rForearmTarget.set(
          THREE.MathUtils.lerp(-0.18, 0.08, pierce),
          THREE.MathUtils.lerp(0.24, 0.12, pierce),
          THREE.MathUtils.lerp(0.95, 0.98, pierce),
        ).normalize();
        _lUpperTarget.set(0.58, -0.44, -0.68).normalize();
        _lForearmTarget.set(0.46, -0.22, -0.86).normalize();
        leftCurlAmount = 0.88;
        break;
      }

      case 'cg_palm_cannon':
      case 'cg_counter_palm': {
        // Combat Gods One-Inch Qi Palm Cannon / Tiger Counter Palm — deep rear-foot coil -> hip whip -> explosive wall-send thrust & follow-through!
        const isCounter = style === 'cg_counter_palm';
        const coil = biomech.anticipationCoil;
        const thrust = biomech.distalExtensionSnap;
        const ft = biomech.followThroughMomentum;
        lungeFactor = THREE.MathUtils.lerp(0.36 - coil * 0.24, 1.0, biomech.hipRotationDrive);
        stanceDrop = THREE.MathUtils.lerp(0.085 + coil * 0.04, 0.165, thrust);
        bodyYaw = THREE.MathUtils.lerp(-0.58 - coil * 0.14, 0.52 + ft * 0.10, biomech.hipRotationDrive);
        spineTwist = THREE.MathUtils.lerp(-0.54 - coil * 0.12, 0.60 + ft * 0.10, biomech.torsoRotationDrive);
        spineLean = THREE.MathUtils.lerp(0.10 - coil * 0.06, 0.34 + ft * 0.05, thrust);
        spineRoll = -0.15 * thrust;
        clavYaw = THREE.MathUtils.lerp(-0.28, 0.46, thrust);
        // Right palm explodes forward with natural slight elbow bend buffer; left hand chambers hard at hip (hikite)
        _rUpperTarget.set(
          THREE.MathUtils.lerp(-0.52, 0.04, thrust),
          THREE.MathUtils.lerp(-0.44, 0.08, thrust),
          THREE.MathUtils.lerp(0.36, 0.98, thrust),
        ).normalize();
        _rForearmTarget.set(
          THREE.MathUtils.lerp(-0.16, 0.08, thrust),
          THREE.MathUtils.lerp(0.22, 0.14, thrust),
          THREE.MathUtils.lerp(0.84, 0.98, thrust),
        ).normalize();
        if (isCounter) {
          // Double-palm tiger impact burst
          _lUpperTarget.set(
            THREE.MathUtils.lerp(0.52, -0.04, thrust),
            THREE.MathUtils.lerp(-0.38, 0.08, thrust),
            THREE.MathUtils.lerp(0.42, 0.98, thrust),
          ).normalize();
          _lForearmTarget.set(
            THREE.MathUtils.lerp(0.16, -0.08, thrust),
            THREE.MathUtils.lerp(0.22, 0.14, thrust),
            THREE.MathUtils.lerp(0.84, 0.98, thrust),
          ).normalize();
        } else {
          // Classic martial hikite hip chamber counterbalance
          _lUpperTarget.set(0.56, -0.62, -0.55).normalize();
          _lForearmTarget.set(-0.20, -0.14, 0.97).normalize();
        }
        leftCurlAmount = isCounter ? 0.12 : 0.98;
        break;
      }

      case 'orb_yellow':
      case 'overdrive':
      default: {
        const oscFb = Math.sin(p * Math.PI * 2.0);
        gripFlipTarget = 0;
        lungeFactor = 0.68;
        stanceDrop = 0.095;
        bodyYaw = oscFb * 0.38;
        spineTwist = oscFb * 0.44;
        spineLean = 0.22;
        spineRoll = -oscFb * 0.10;
        _rUpperTarget.set(oscFb * 0.48, -0.10 + oscFb * 0.14, 0.86).normalize();
        _rForearmTarget.set(oscFb * 0.56, 0.06 + oscFb * 0.16, 0.82).normalize();
        _bladeTarget.set(oscFb * 0.64, 0.12 + oscFb * 0.18, 0.76).normalize();
        _lUpperTarget.set(0.56, -0.48, -0.62).normalize();
        _lForearmTarget.set(0.46, -0.24, -0.85).normalize();
        break;
      }
    }
  } else {
    actor.poseState.lastBiomechanics = null;
    actor.poseState.lastSwordBiomechanics = null;
  }

  // Geometric leg height compensation + smooth visualY, lateral dodge step & bodyYaw damping
  const absLunge = Math.min(1, Math.abs(lungeFactor));
  const geoDrop = actor.hasRestFootMin
    ? 0
    : absLunge > 0.02 || Math.abs(sideStep) > 0.02
      ? 0.072 * absLunge * absLunge + Math.abs(sideStep) * 0.045
      : 0;
  const totalDrop = hoverLift > 0.04 ? stanceDrop * 0.25 : Math.max(stanceDrop, geoDrop) + hipDropBias;
  const targetVisualY = actor.baseVisualY + hoverLift - totalDrop;

  const isSpinningNow =
    (input.mode === 'attack' &&
      (poseStyle === 'cg_spinkick' ||
        poseStyle === 'cg_roundhouse' ||
        poseStyle === 'cg_air_kick')) ||
    (input.mode === 'air' && airFlipP > 0.01 && airFlipP < 0.99);

  const currentAttackKey =
    input.mode === 'attack' ? `${input.attackId ?? ''}:${input.poseStyle ?? ''}` : '';
  const modeChanged = ps.prevMode !== input.mode;
  const attackStepChanged =
    input.mode === 'attack' && ps.prevMode === 'attack' && ps.prevAttackKey !== currentAttackKey;

  if (modeChanged) {
    ps.prevMode = input.mode;
    ps.prevAttackKey = currentAttackKey;
    ps.modeAge = 0;
    ps.transitionAge = 0;
    ps.transitionDuration =
      input.mode === 'zanshin' ||
      input.mode === 'idle' ||
      input.mode === 'guard' ||
      input.mode === 'stop' ||
      input.mode === 'land'
        ? 0.20
        : input.mode === 'run'
          ? 0.16
          : input.mode === 'parry' || input.mode === 'dash' || input.mode === 'weave'
            ? 0.085
            : 0.105;
  } else if (attackStepChanged) {
    ps.prevAttackKey = currentAttackKey;
    ps.modeAge += dt;
    ps.transitionAge = 0;
    ps.transitionDuration = 0.095;
  } else {
    ps.modeAge += dt;
    ps.transitionAge += dt;
  }

  const blendRates = computePoseBlendRates({
    mode: input.mode,
    modeAge: ps.modeAge,
    transitionAge: ps.transitionAge,
    transitionDuration: ps.transitionDuration,
    kineticPhase: ps.lastBiomechanics?.phase ?? null,
    isSpinning: isSpinningNow,
  });

  const targetComX = sideStep * 0.075 + comLateralShift;
  const targetComZ = comForwardShift;

  if (!ps.initialized) {
    ps.smoothedVisualY = targetVisualY;
    ps.visualYVel = 0;
    ps.smoothedBodyYaw = bodyYaw;
    ps.bodyYawVel = 0;
    ps.smoothedGripFlip = gripFlipTarget;
    ps.gripFlipVel = 0;
    ps.smoothedComX = targetComX;
    ps.comXVel = 0;
    ps.smoothedComZ = targetComZ;
    ps.comZVel = 0;
  } else {
    if (ps.wasSpinning && !isSpinningNow) {
      // Unwind accumulated spin cleanly to [-PI, PI] for shortest return to stance
      ps.smoothedBodyYaw = Math.atan2(Math.sin(ps.smoothedBodyYaw), Math.cos(ps.smoothedBodyYaw));
      ps.bodyYawVel *= 0.25;
    }
    const rootFreq = Math.max(1.8, Math.min(4.8, blendRates.rootRate / 4.2));
    const comFreq = Math.max(1.8, Math.min(4.4, blendRates.comRate / 4.2));
    const ySpring = stepDampedSpringScalar(ps.smoothedVisualY, ps.visualYVel, targetVisualY, rootFreq, 0.92, dt);
    ps.smoothedVisualY = ySpring.value;
    ps.visualYVel = ySpring.velocity;

    const comXSpring = stepDampedSpringScalar(ps.smoothedComX, ps.comXVel, targetComX, comFreq, 0.90, dt);
    ps.smoothedComX = comXSpring.value;
    ps.comXVel = comXSpring.velocity;

    const comZSpring = stepDampedSpringScalar(ps.smoothedComZ, ps.comZVel, targetComZ, comFreq, 0.90, dt);
    ps.smoothedComZ = comZSpring.value;
    ps.comZVel = comZSpring.velocity;

    if (isSpinningNow) {
      const rootAlpha = 1 - Math.exp(-blendRates.rootRate * dt);
      ps.smoothedBodyYaw = THREE.MathUtils.lerp(ps.smoothedBodyYaw, bodyYaw, rootAlpha);
      ps.bodyYawVel = 0;
    } else {
      const yawSpring = stepDampedSpringAngle(ps.smoothedBodyYaw, ps.bodyYawVel, bodyYaw, rootFreq, 0.94, dt);
      ps.smoothedBodyYaw = yawSpring.value;
      ps.bodyYawVel = yawSpring.velocity;
    }
    const flipSpring = stepDampedSpringScalar(ps.smoothedGripFlip, ps.gripFlipVel, gripFlipTarget, 4.2, 0.92, dt);
    ps.smoothedGripFlip = flipSpring.value;
    ps.gripFlipVel = flipSpring.velocity;
  }
  ps.wasSpinning = isSpinningNow;

  if (actor.katana) {
    actor.katana.rotation.set(ps.smoothedGripFlip, 0, 0);
  }
  if (actor.leftKatana) {
    actor.leftKatana.rotation.set(0, 0, 0);
  }
  if (actor.saya && actor.sayaBaseRot && actor.sayaBasePos) {
    actor.saya.rotation.set(
      actor.sayaBaseRot.x + sayaRecoilPitch,
      actor.sayaBaseRot.y + sayaRecoilYaw,
      actor.sayaBaseRot.z + sideStep * 0.08,
    );
    actor.saya.position.set(
      actor.sayaBasePos.x,
      actor.sayaBasePos.y - hipDropBias * 0.15,
      actor.sayaBasePos.z,
    );
  }

  // Apply smoothed physical Center-of-Mass (CoM) weight transfer shift + ragdoll knockback tilt
  visual.position.x = ps.smoothedComX;
  visual.position.y = ps.smoothedVisualY;
  visual.position.z = ps.smoothedComZ;
  visual.rotation.set(
    activeHitReaction ? activeHitReaction.knockbackTiltX : 0,
    ps.smoothedBodyYaw,
    activeHitReaction ? activeHitReaction.knockbackTiltZ : 0,
  );

  // Refresh root-space transform AFTER setting visual posture
  actor.root.updateMatrixWorld(true);
  actor.root.getWorldPosition(_rootWorldPos);
  actor.root.getWorldQuaternion(_rootWorldQuat);
  _invRootWorldQuat.copy(_rootWorldQuat).invert();

  // Compute raw elbow flexion angles & enforce natural human ROM joint constraints before rotating bones
  const rawRElbowDot = THREE.MathUtils.clamp(_rUpperTarget.dot(_rForearmTarget), -0.999, 0.999);
  const rawLElbowDot = THREE.MathUtils.clamp(_lUpperTarget.dot(_lForearmTarget), -0.999, 0.999);
  const rawRElbowFlex = Math.acos(rawRElbowDot);
  const rawLElbowFlex = Math.acos(rawLElbowDot);

  const lfClamped = THREE.MathUtils.clamp(lungeFactor, -1, 1);
  const absLungeClamped = Math.abs(lfClamped);
  const rawLeadKnee = kickPose
    ? kickPose.leftKnee
    : 0.62 * absLungeClamped + kneeCoil + Math.abs(sideStep) * 0.24 + Math.max(0, comForwardShift) * 0.85;
  const rawTrailKnee = kickPose
    ? kickPose.rightKnee
    : 0.34 * absLungeClamped + kneeCoil * 0.78 + Math.abs(sideStep) * 0.16 + Math.max(0, -comForwardShift) * 1.1;

  const headScan = input.mode === 'idle' ? Math.sin(input.time * 0.7) * 0.055 : 0;
  const chinPitchBias = stance === 'phantom' ? 0.08 : stance === 'valkyrie' ? -0.05 : 0;
  const combatChinTuck =
    input.mode === 'attack' || input.mode === 'guard' || input.mode === 'parry' || input.mode === 'weave'
      ? 0.09
      : input.mode === 'idle'
        ? 0.095
        : input.mode === 'title'
          ? 0.04
          : 0;
  const strikeReach = Math.max(0, _rUpperTarget.z);
  const autoRClavLift = THREE.MathUtils.clamp(_rUpperTarget.y * 0.24 + 0.04, -0.06, 0.22);
  const autoRClavYaw = THREE.MathUtils.clamp(_rUpperTarget.x * 0.18 + strikeReach * 0.12, -0.22, 0.28);

  const eyeLockFactor =
    input.mode === 'attack' || input.mode === 'guard' || input.mode === 'parry' || input.mode === 'weave'
      ? 0.82
      : 0.72;
  const lookAtEnabled =
    input.mode === 'idle' ||
    input.mode === 'run' ||
    input.mode === 'zanshin' ||
    input.mode === 'guard' ||
    input.mode === 'stop';
  const lookAtYaw = lookAtEnabled
    ? THREE.MathUtils.clamp(input.targetLocalYaw ?? 0, -0.92, 0.92) * (input.mode === 'run' ? 0.62 : 0.78)
    : 0;
  const lookAtPitch = lookAtEnabled
    ? THREE.MathUtils.clamp(input.targetLocalPitch ?? 0, -0.40, 0.40) * 0.72
    : 0;
  const rawNeckYaw = activeHitReaction
    ? activeHitReaction.headYaw
    : -(spineTwist * eyeLockFactor + bodyYaw * 0.22) + turnTilt * (input.mode === 'run' ? 0.46 : 0.24) + headScan + lookAtYaw;
  const rawNeckPitch = activeHitReaction
    ? activeHitReaction.headPitch
    : -spineLean * 0.78 + chinPitchBias + combatChinTuck + lookAtPitch;

  const constrained = enforceAnatomicalJointConstraints({
    rightElbowFlexionRad: rawRElbowFlex,
    leftElbowFlexionRad: rawLElbowFlex,
    rightKneeFlexionRad: kickPose ? kickPose.rightKnee : lfClamped >= 0 ? rawTrailKnee : rawLeadKnee,
    leftKneeFlexionRad: kickPose ? kickPose.leftKnee : lfClamped >= 0 ? rawLeadKnee : rawTrailKnee,
    rightAnklePitchRad: -0.25,
    leftAnklePitchRad: -0.25,
    pelvisYawRad: activeHitReaction ? activeHitReaction.pelvisYaw : spineTwist * 0.18 + pelvisTwistLead,
    thoraxTwistRad: spineTwist,
    spineForwardLeanRad: spineLean,
    spineLateralRollRad: spineRoll,
    neckYawRad: rawNeckYaw,
    neckPitchRad: rawNeckPitch,
    rightClavicleProtractionRad: clavYaw + autoRClavYaw + shoulderRollPosture,
    rightClavicleLiftRad: clavLift + autoRClavLift + shoulderHunchLift,
    leftClavicleProtractionRad: lClavYaw - shoulderRollPosture,
    leftClavicleLiftRad: Math.max(0, clavLift * 0.6) + shoulderHunchLift,
  });
  ps.lastJointConstraints = constrained;
  ps.lastHitReaction = activeHitReaction;

  // Enforce elbow hinge minimum flexion buffer (prevent robotic 0° straight-line lock or backward hyperextension)
  if (rawRElbowFlex < ANATOMICAL_ROM_LIMITS.ELBOW_MIN_FLEX_RAD) {
    _rForearmTarget.addScaledVector(_rElbowPole, -0.14).normalize();
  }
  if (rawLElbowFlex < ANATOMICAL_ROM_LIMITS.ELBOW_MIN_FLEX_RAD) {
    _lForearmTarget.addScaledVector(_lElbowPole, -0.14).normalize();
  }

  // 1. Grounded martial footwork, ball-of-foot heel pivoting, weight-transfer knee flexion & kick support-leg pivot
  if (kickPose) {
    addRootSpaceBoneDelta(bones.hips, 0.05, constrained.pelvisYawRad, kickPose.hipRoll);
    addRootSpaceBoneDelta(
      bones.rightUpLeg,
      kickPose.rightHip,
      kickPose.rightHipYaw ?? -0.18,
      kickPose.rightHipRoll ?? kickPose.hipRoll * 0.4,
    );
    addRootSpaceBoneDelta(bones.rightLeg, constrained.rightKneeFlexionRad, 0, 0);
    addRootSpaceBoneDelta(bones.rightFoot, kickPose.rightAnklePitch ?? -0.25, 0, 0);
    if (bones.rightToeBase && kickPose.rightToePitch !== undefined) {
      addRootSpaceBoneDelta(bones.rightToeBase, kickPose.rightToePitch, 0, 0);
    }
    // Standing left support leg pivots on the ball of the foot (heel lift + internal pivot yaw) to drive kick hip torque!
    const supportPivotYaw = 0.10 + rearFootPivotYaw * 0.85;
    const supportHeelLift = rearHeelLift * 0.55;
    addRootSpaceBoneDelta(bones.leftUpLeg, kickPose.leftHip, supportPivotYaw, -kickPose.hipRoll * 0.2);
    addRootSpaceBoneDelta(bones.leftLeg, constrained.leftKneeFlexionRad, 0, 0);
    const supportFootPitch = THREE.MathUtils.clamp(
      kickPose.leftAnklePitch ?? -(kickPose.leftHip + constrained.leftKneeFlexionRad) * 0.8 - supportHeelLift,
      ANATOMICAL_ROM_LIMITS.ANKLE_MIN_PITCH_RAD,
      ANATOMICAL_ROM_LIMITS.ANKLE_MAX_PITCH_RAD,
    );
    addRootSpaceBoneDelta(bones.leftFoot, supportFootPitch, supportPivotYaw * 0.45, 0);
    addRootSpaceBoneDelta(bones.leftToeBase, supportHeelLift * 0.9, 0, 0);
  } else if (absLungeClamped > 0.02 || Math.abs(sideStep) > 0.02 || stanceWidth > 0.02 || kneeCoil > 0.02) {
    addRootSpaceBoneDelta(
      bones.hips,
      0.06 * absLungeClamped + hipDropBias * 0.8 + hipsPitchBias,
      constrained.pelvisYawRad,
      sideStep * 0.08 + hipsRollBias,
    );

    const isLeftLead = lfClamped >= 0;
    const leadUp = isLeftLead ? bones.leftUpLeg : bones.rightUpLeg;
    const leadKnee = isLeftLead ? bones.leftLeg : bones.rightLeg;
    const leadFoot = isLeftLead ? bones.leftFoot : bones.rightFoot;
    const leadToe = isLeftLead ? bones.leftToeBase : bones.rightToeBase;

    const trailUp = isLeftLead ? bones.rightUpLeg : bones.leftUpLeg;
    const trailKnee = isLeftLead ? bones.rightLeg : bones.leftLeg;
    const trailFoot = isLeftLead ? bones.rightFoot : bones.leftFoot;
    const trailToe = isLeftLead ? bones.rightToeBase : bones.leftToeBase;
    const leadSign = isLeftLead ? 1 : -1;

    const leadKneeFlex = isLeftLead ? constrained.leftKneeFlexionRad : constrained.rightKneeFlexionRad;
    const trailKneeFlex = isLeftLead ? constrained.rightKneeFlexionRad : constrained.leftKneeFlexionRad;
    const hitStumbleAlt = activeHitReaction ? activeHitReaction.stumbleStridePhase * 0.28 : 0;
    const hitSkidHeelDig = activeHitReaction ? activeHitReaction.skidIntensity * 0.24 : 0;
    const koBuckle = activeHitReaction ? activeHitReaction.floorCollapseDrop * 1.35 : 0;
    const leadHipPitch = -0.44 * absLungeClamped - kneeCoil * 0.56 - Math.max(0, comForwardShift) * 0.55 + hitStumbleAlt - koBuckle * 0.55;
    const trailHipPitch = 0.30 * absLungeClamped - kneeCoil * 0.18 + Math.max(0, comForwardShift) * 0.45 - hitStumbleAlt - koBuckle * 0.35;
    const leadSpread = (0.1 * absLungeClamped + stanceWidth + hipStanceSplay) * leadSign;
    const trailSpread = -(0.1 * absLungeClamped + stanceWidth * 1.05 + hipStanceSplay) * leadSign;

    // Lead leg braces firmly into the ground and pivots open (`leadFootPivotYaw`) on hooks/roundhouses
    addRootSpaceBoneDelta(
      leadUp,
      leadHipPitch,
      (0.12 * absLungeClamped + leadTurnout + leadFootPivotYaw) * leadSign,
      leadSpread + sideStep * 0.36,
    );
    addRootSpaceBoneDelta(leadKnee, leadKneeFlex + koBuckle * 0.9 + Math.max(0, hitStumbleAlt) * 0.4, 0, 0);
    const leadAnklePitch = THREE.MathUtils.clamp(
      -(leadHipPitch + leadKneeFlex) * 0.92 + hitSkidHeelDig,
      ANATOMICAL_ROM_LIMITS.ANKLE_MIN_PITCH_RAD,
      ANATOMICAL_ROM_LIMITS.ANKLE_MAX_PITCH_RAD,
    );
    addRootSpaceBoneDelta(
      leadFoot,
      leadAnklePitch,
      leadFootPivotYaw * 0.5 * leadSign,
      -leadSpread * 0.78 - sideStep * 0.18,
    );
    addRootSpaceBoneDelta(leadToe, 0.04 * absLungeClamped + hitSkidHeelDig * 0.5, 0, 0);

    // Trailing drive leg: lifts heel onto ball of foot (`rearHeelLift`) & pivots internally (`rearFootPivotYaw`) to drive hip rotation!
    const internalRearPivot = (-0.14 * absLungeClamped - rearTurnout + rearFootPivotYaw) * leadSign;
    addRootSpaceBoneDelta(
      trailUp,
      trailHipPitch,
      internalRearPivot,
      trailSpread - sideStep * 0.22,
    );
    addRootSpaceBoneDelta(trailKnee, trailKneeFlex + koBuckle * 0.95 + Math.max(0, -hitStumbleAlt) * 0.4, 0, 0);
    const rearPlantar = THREE.MathUtils.clamp(
      -Math.min(0.45, (trailHipPitch + trailKneeFlex) * 0.56) - rearHeelLift + hitSkidHeelDig * 0.6,
      ANATOMICAL_ROM_LIMITS.ANKLE_MIN_PITCH_RAD,
      ANATOMICAL_ROM_LIMITS.ANKLE_MAX_PITCH_RAD,
    );
    addRootSpaceBoneDelta(
      trailFoot,
      rearPlantar,
      (rearFootPivotYaw * 0.55 - rearTurnout * 0.25) * leadSign,
      -trailSpread * 0.78 + sideStep * 0.12,
    );
    addRootSpaceBoneDelta(trailToe, -rearPlantar * 0.88, 0, 0);
  } else if (input.mode === 'air') {
    const vy = input.verticalVel ?? 0;
    const tuck = airFlipP > 0.01 ? 0.72 : vy > 1.0 ? 0.55 : 0.28;
    addRootSpaceBoneDelta(bones.leftUpLeg, -tuck, 0.08, 0.08);
    addRootSpaceBoneDelta(bones.leftLeg, tuck * 1.45, 0, 0);
    addRootSpaceBoneDelta(bones.leftFoot, -0.25, 0, 0);
    addRootSpaceBoneDelta(bones.rightUpLeg, -tuck * 0.55, -0.06, -0.08);
    addRootSpaceBoneDelta(bones.rightLeg, tuck * 1.15, 0, 0);
    addRootSpaceBoneDelta(bones.rightFoot, -0.22, 0, 0);
  } else if (input.mode === 'run' && actor.actions.size === 0) {
    // Procedural high-velocity Combat Gods sprint leg stride for VRM operatives (continuous phase-locked stride)
    const sb = THREE.MathUtils.smoothstep(speedRatio, 0.22, 0.82);
    const pb = THREE.MathUtils.smoothstep(speedRatio, 0.86, 1.18);
    const phase = ps.stridePhase;
    const lSin = Math.sin(phase);
    const rSin = Math.sin(phase + Math.PI);
    const hipAmp = THREE.MathUtils.lerp(0.52, 1.04, Math.min(1, sb + pb * 0.2 + burstOff * 0.18));
    const kneeBase = THREE.MathUtils.lerp(0.20, 0.38, sb);
    const kneeSwing = THREE.MathUtils.lerp(0.62, 1.18, Math.min(1, sb + pb * 0.2));

    const lHipPitch = -lSin * hipAmp - 0.14 * sb - 0.06 * burstOff;
    const lKneeFlex = kneeBase + Math.max(0, -lSin) * kneeSwing + Math.max(0, lSin) * 0.24;
    const rHipPitch = -rSin * hipAmp - 0.14 * sb - 0.06 * burstOff;
    const rKneeFlex = kneeBase + Math.max(0, -rSin) * kneeSwing + Math.max(0, rSin) * 0.24;

    addRootSpaceBoneDelta(bones.hips, 0.12 * sb + 0.08 * burstOff, lSin * 0.16 * sb, -turnTilt * 0.18);
    addRootSpaceBoneDelta(bones.leftUpLeg, lHipPitch, 0, 0.03 + hipStanceSplay * 0.35);
    addRootSpaceBoneDelta(bones.leftLeg, lKneeFlex, 0, 0);
    addRootSpaceBoneDelta(bones.leftFoot, -(lHipPitch + lKneeFlex) * 0.45 + Math.max(0, -lSin) * 0.28, 0, 0);
    addRootSpaceBoneDelta(bones.leftToeBase, Math.max(0, lSin) * 0.36, 0, 0);

    addRootSpaceBoneDelta(bones.rightUpLeg, rHipPitch, 0, -0.03 - hipStanceSplay * 0.35);
    addRootSpaceBoneDelta(bones.rightLeg, rKneeFlex, 0, 0);
    addRootSpaceBoneDelta(bones.rightFoot, -(rHipPitch + rKneeFlex) * 0.45 + Math.max(0, -rSin) * 0.28, 0, 0);
    addRootSpaceBoneDelta(bones.rightToeBase, Math.max(0, rSin) * 0.36, 0, 0);
  }

  // 2. Anatomically constrained spine chain (progressive lumbar-to-thoracic twist & lean across 3 vertebrae)
  const cLean = constrained.spineForwardLeanRad;
  const cTwist = constrained.thoraxTwistRad;
  const cRoll = constrained.spineLateralRollRad;
  addRootSpaceBoneDelta(bones.spine, cLean * 0.30, cTwist * 0.24, cRoll * 0.28);
  addRootSpaceBoneDelta(bones.spine1, cLean * 0.36, cTwist * 0.36, cRoll * 0.36);
  addRootSpaceBoneDelta(bones.spine2, cLean * 0.34, cTwist * 0.40, cRoll * 0.36);

  // 3. Anatomically constrained cervical neck + head recoil / vestibulo-ocular lock
  const headCounterYaw = constrained.neckYawRad;
  const headCounterPitch = constrained.neckPitchRad;
  const idleTiltWave =
    input.mode === 'idle' || input.mode === 'title' ? Math.sin(input.time * 0.63 + 0.7) * 0.028 : 0;
  const headCounterRoll = activeHitReaction
    ? activeHitReaction.headRoll
    : -cRoll * 0.62 + headTiltBias + idleTiltWave;
  if (bones.neck) {
    const neckPitchPart = activeHitReaction ? activeHitReaction.neckPitch * 0.65 : headCounterPitch * 0.42;
    const headPitchPart = activeHitReaction ? headCounterPitch * 0.75 : headCounterPitch * 0.58;
    addRootSpaceBoneDelta(bones.neck, neckPitchPart, headCounterYaw * 0.45, headCounterRoll * 0.42);
    addRootSpaceBoneDelta(bones.head, headPitchPart, headCounterYaw * 0.65, headCounterRoll * 0.58);
  } else {
    addRootSpaceBoneDelta(bones.head, headCounterPitch, headCounterYaw, headCounterRoll);
  }

  // Refresh spine & shoulder world transforms before aiming arms
  actor.root.updateMatrixWorld(true);

  // 4. Right arm kinetic chain: Constrained Scapulohumeral Clavicle Protraction -> Upper Arm + Elbow Hinge Pole -> Forearm -> Wrist
  addRootSpaceBoneDelta(
    bones.rightShoulder,
    0,
    constrained.rightClavicleProtractionRad,
    -constrained.rightClavicleLiftRad,
  );
  bones.rightShoulder?.updateMatrixWorld(true);

  orientSegmentOnBoneInRoot(bones.rightArm, bones.rightArm, bones.rightForeArm, _rUpperTarget, 1.0);
  alignHumeralPoleInRoot(bones.rightArm, bones.rightForeArm, bones.rightHand, _rUpperTarget, _rForearmTarget, _rElbowPole, 0.85, actor.rigKind);
  orientSegmentOnBoneInRoot(bones.rightForeArm, bones.rightForeArm, bones.rightHand, _rForearmTarget, 1.0);

  const isSakateCurl = ps.smoothedGripFlip > Math.PI * 0.5;
  const handDetail = computeMartialHandWristDetail({
    mode: input.mode,
    isHandToHand,
    poseStyle,
    attackProgress: input.attackProgress,
    activeStartFrac: input.activeStartFrac,
    activeEndFrac: input.activeEndFrac,
    isSakateGrip: isSakateCurl,
  });

  // Align forearm longitudinal roll (pronation/supination) + wrist tenouchi for weapons OR corkscrew/palm snap for hand-to-hand!
  if (!isHandToHand && actor.katanaHiltMarker && actor.katanaTipMarker && bones.rightForeArm) {
    actor.katanaHiltMarker.getWorldPosition(_segOrigin);
    actor.katanaTipMarker.getWorldPosition(_segEnd);
    _curSegDir.subVectors(_segEnd, _segOrigin).applyQuaternion(_invRootWorldQuat);
    if (_curSegDir.lengthSq() > 1e-6) {
      _curSegDir.normalize();
      _curPerp.copy(_curSegDir).addScaledVector(_rForearmTarget, -_curSegDir.dot(_rForearmTarget));
      _tgtPerp.copy(_bladeTarget).addScaledVector(_rForearmTarget, -_bladeTarget.dot(_rForearmTarget));
      if (_curPerp.lengthSq() > 1e-4 && _tgtPerp.lengthSq() > 1e-4) {
        _curPerp.normalize();
        _tgtPerp.normalize();
        const cosA = THREE.MathUtils.clamp(_curPerp.dot(_tgtPerp), -1, 1);
        const sinA = _crossTmp.crossVectors(_curPerp, _tgtPerp).dot(_rForearmTarget);
        const rollAngle = Math.atan2(sinA, cosA);
        _rollQuat.setFromAxisAngle(_rForearmTarget, rollAngle);
        addRootSpaceQuat(bones.rightForeArm, _rollQuat);
        bones.rightForeArm.updateMatrixWorld(true);
      }
    }
    if (bones.rightHand) {
      orientSegmentOnBoneInRoot(bones.rightHand, actor.katanaHiltMarker, actor.katanaTipMarker, _bladeTarget, 0.92);
      const swordBio = actor.poseState.lastSwordBiomechanics;
      if (swordBio) {
        addRootSpaceBoneDelta(
          bones.rightHand,
          swordBio.wristSnapAngleRad * 0.34,
          0,
          swordBio.forearmPronationRad * 0.24,
        );
        bones.rightHand.updateMatrixWorld(true);
      }
      // True Hasuji: gently align katana cutting edge (+Z local) toward instantaneous swing direction
      if (input.mode === 'attack' && actor.katana) {
        if (ps.hasPrevBladeTarget) {
          _swingVel.subVectors(_bladeTarget, ps.prevBladeTarget);
          _swingVel.addScaledVector(_bladeTarget, -_swingVel.dot(_bladeTarget));
          if (_swingVel.lengthSq() > 1e-5) {
            actor.katana.getWorldQuaternion(_katanaWorldQ);
            _edgeInRoot.set(0, 0, 1).applyQuaternion(_katanaWorldQ).applyQuaternion(_invRootWorldQuat);
            _edgePerp.copy(_edgeInRoot).addScaledVector(_bladeTarget, -_edgeInRoot.dot(_bladeTarget));
            if (_edgePerp.lengthSq() > 1e-4) {
              _swingVel.normalize();
              _edgePerp.normalize();
              const cosE = THREE.MathUtils.clamp(_edgePerp.dot(_swingVel), -1, 1);
              const sinE = _crossTmp.crossVectors(_edgePerp, _swingVel).dot(_bladeTarget);
              const edgeRoll = THREE.MathUtils.clamp(Math.atan2(sinE, cosE), -0.85, 0.85) * 0.55;
              _rollQuat.setFromAxisAngle(_bladeTarget, edgeRoll);
              addRootSpaceQuat(bones.rightHand, _rollQuat);
              bones.rightHand.updateMatrixWorld(true);
            }
          }
        }
        ps.prevBladeTarget.copy(_bladeTarget);
        ps.hasPrevBladeTarget = true;
      } else {
        ps.hasPrevBladeTarget = false;
      }
    } else {
      ps.hasPrevBladeTarget = false;
    }
  } else if (isHandToHand && bones.rightForeArm) {
    ps.hasPrevBladeTarget = false;
    if (Math.abs(handDetail.rightForearmPronationRad) > 0.01) {
      _rollQuat.setFromAxisAngle(_rForearmTarget, handDetail.rightForearmPronationRad);
      addRootSpaceQuat(bones.rightForeArm, _rollQuat);
      bones.rightForeArm.updateMatrixWorld(true);
    }
    if (bones.rightHand && Math.abs(handDetail.rightWristPitchRad) > 0.01) {
      addBoneLocalDelta(bones.rightHand, handDetail.rightWristPitchRad, 0, 0);
      bones.rightHand.updateMatrixWorld(true);
    }
  } else {
    ps.hasPrevBladeTarget = false;
  }

  // Expressive right-hand finger & thumb articulation (locked boxer fist vs splayed strike palm vs spear-hand vs tsuka grip)
  const rawRightCurl = isHandToHand ? handDetail.rightCurl : isSakateCurl ? 0.98 : 0.94;
  if (!ps.initialized) {
    ps.smoothedRCurl = rawRightCurl;
  } else {
    ps.smoothedRCurl = THREE.MathUtils.lerp(ps.smoothedRCurl, rawRightCurl, 1 - Math.exp(-18 * dt));
  }
  const rightCurlBase = ps.smoothedRCurl;
  const rightCurlSign = actor.rigKind === 'vrm' ? -1 : 1;
  const rightSplay = isHandToHand ? handDetail.rightFingerSplay : 0;
  const phalanxW = [0, 1.12, 1.4, 0.96];
  // True tenouchi: pinky (0) tightest fulcrum -> ring (1) -> middle (2) -> index (3) lightest guide
  const fingerW = [1.14, 1.07, 1.0, 0.9];
  const parsePhalanx = (n: string) => (n.endsWith('3') || n.endsWith('_3') ? 3 : n.endsWith('2') || n.endsWith('_2') ? 2 : 1);
  const parseFinger = (n: string) => (n.includes('Index') ? 3 : n.includes('Middle') ? 2 : n.includes('Ring') ? 1 : 0);
  for (let fi = 0; fi < bones.rightFingers.length; fi++) {
    const f = bones.rightFingers[fi];
    const fingerBucket = parseFinger(f.name);
    const pIdx = parsePhalanx(f.name);
    const splaySpread = rightSplay > 0.01 ? (fingerBucket - 1.5) * 0.14 * rightSplay : 0;
    const cVal = actor.rigKind === 'vrm' ? rightCurlBase * phalanxW[pIdx] * fingerW[fingerBucket] : rightCurlBase;
    addBoneLocalDelta(f, 0, splaySpread, cVal * rightCurlSign);
  }
  for (const t of bones.rightThumb) {
    const thumbAbduct = rightSplay > 0.05 ? 0.36 * rightSplay : 0;
    if (actor.rigKind === 'xbot') {
      addBoneLocalDelta(t, thumbAbduct, isSakateCurl ? -0.25 : -0.45 * rightCurlBase, (isSakateCurl ? 0.55 : 0.42) * rightCurlBase);
    } else if (actor.rigKind === 'vrm') {
      const pIdx = parsePhalanx(t.name);
      if (pIdx === 1) {
        addBoneLocalDelta(t, -0.78 * rightCurlBase + thumbAbduct, -0.68 * rightCurlBase, -0.18 * rightCurlBase);
      } else if (pIdx === 2) {
        addBoneLocalDelta(t, -0.46 * rightCurlBase, -0.22 * rightCurlBase, -0.24 * rightCurlBase);
      } else {
        addBoneLocalDelta(t, -0.38 * rightCurlBase, -0.10 * rightCurlBase, -0.18 * rightCurlBase);
      }
    } else {
      addBoneLocalDelta(t, thumbAbduct, isSakateCurl ? 0.16 : 0.34 * rightCurlBase, (isSakateCurl ? 0.56 : 0.42) * rightCurlBase);
    }
  }

  // 5. Left arm: Multi-Target 2-Bone IK (Lower-Tsuka / Halberd Shaft / Left-Hip Saya / Chidori Forearm Brace) OR Offhand Dagger / Sprint Pump
  if (poseLeftArm) {
    if (twoHandLowerHiltBlend > 0.05 && actor.katanaLowerGripMarker && bones.leftArm && bones.leftForeArm && bones.leftHand) {
      actor.root.updateMatrixWorld(true);
      actor.katanaLowerGripMarker.getWorldPosition(_lGripWorld);
      if (twoHandMidShaftBlend > 0.02 && actor.katanaMidGripMarker) {
        actor.katanaMidGripMarker.getWorldPosition(_segEnd);
        _lGripWorld.lerp(_segEnd, twoHandMidShaftBlend);
      }
      if (
        solveTwoBoneArmDirectionsInRoot(
          bones.leftArm,
          bones.leftForeArm,
          bones.leftHand,
          _lGripWorld,
          _lElbowPole,
          _curSegDir,
          _curForeDir,
        )
      ) {
        _lUpperTarget.lerp(_curSegDir, twoHandLowerHiltBlend).normalize();
        _lForearmTarget.lerp(_curForeDir, twoHandLowerHiltBlend).normalize();
      }
    } else if (leftHandSayaBlend > 0.05 && actor.sayaGripMarker && bones.leftArm && bones.leftForeArm && bones.leftHand) {
      actor.root.updateMatrixWorld(true);
      actor.sayaGripMarker.getWorldPosition(_lGripWorld);
      if (
        solveTwoBoneArmDirectionsInRoot(
          bones.leftArm,
          bones.leftForeArm,
          bones.leftHand,
          _lGripWorld,
          _lElbowPole,
          _curSegDir,
          _curForeDir,
        )
      ) {
        _lUpperTarget.lerp(_curSegDir, leftHandSayaBlend).normalize();
        _lForearmTarget.lerp(_curForeDir, leftHandSayaBlend).normalize();
      }
    } else if (leftHandForearmBraceBlend > 0.05 && bones.rightForeArm && bones.rightHand && bones.leftArm && bones.leftForeArm && bones.leftHand) {
      actor.root.updateMatrixWorld(true);
      bones.rightForeArm.getWorldPosition(_segOrigin);
      bones.rightHand.getWorldPosition(_segEnd);
      _lGripWorld.lerpVectors(_segOrigin, _segEnd, 0.62);
      if (
        solveTwoBoneArmDirectionsInRoot(
          bones.leftArm,
          bones.leftForeArm,
          bones.leftHand,
          _lGripWorld,
          _lElbowPole,
          _curSegDir,
          _curForeDir,
        )
      ) {
        _lUpperTarget.lerp(_curSegDir, leftHandForearmBraceBlend).normalize();
        _lForearmTarget.lerp(_curForeDir, leftHandForearmBraceBlend).normalize();
      }
    }

    const autoLClavLift = THREE.MathUtils.clamp(_lUpperTarget.y * 0.24 + 0.04, -0.06, 0.22);
    const autoLClavYaw = THREE.MathUtils.clamp(-_lUpperTarget.x * 0.16, -0.18, 0.2);
    addRootSpaceBoneDelta(bones.leftShoulder, 0, lClavYaw - autoLClavYaw - shoulderRollPosture, Math.max(0, clavLift * 0.6) + autoLClavLift + shoulderHunchLift);
    bones.leftShoulder?.updateMatrixWorld(true);

    orientSegmentOnBoneInRoot(bones.leftArm, bones.leftArm, bones.leftForeArm, _lUpperTarget, 1.0);
    alignHumeralPoleInRoot(bones.leftArm, bones.leftForeArm, bones.leftHand, _lUpperTarget, _lForearmTarget, _lElbowPole, 0.85, actor.rigKind);
    orientSegmentOnBoneInRoot(bones.leftForeArm, bones.leftForeArm, bones.leftHand, _lForearmTarget, 1.0);

    // Align left forearm roll + left wrist when operative wields an offhand blade (e.g. Shibu-X Twin Phantom Kodachi)
    if (
      actor.leftKatana &&
      actor.leftKatanaHiltMarker &&
      actor.leftKatanaTipMarker &&
      bones.leftForeArm &&
      twoHandLowerHiltBlend < 0.2
    ) {
      actor.leftKatanaHiltMarker.getWorldPosition(_segOrigin);
      actor.leftKatanaTipMarker.getWorldPosition(_segEnd);
      _curSegDir.subVectors(_segEnd, _segOrigin).applyQuaternion(_invRootWorldQuat);
      if (_curSegDir.lengthSq() > 1e-6) {
        _curSegDir.normalize();
        _curPerp.copy(_curSegDir).addScaledVector(_lForearmTarget, -_curSegDir.dot(_lForearmTarget));
        _tgtPerp.copy(_leftBladeTarget).addScaledVector(_lForearmTarget, -_leftBladeTarget.dot(_lForearmTarget));
        if (_curPerp.lengthSq() > 1e-4 && _tgtPerp.lengthSq() > 1e-4) {
          _curPerp.normalize();
          _tgtPerp.normalize();
          const cosA = THREE.MathUtils.clamp(_curPerp.dot(_tgtPerp), -1, 1);
          const sinA = _crossTmp.crossVectors(_curPerp, _tgtPerp).dot(_lForearmTarget);
          const rollAngle = Math.atan2(sinA, cosA);
          _rollQuat.setFromAxisAngle(_lForearmTarget, rollAngle);
          addRootSpaceQuat(bones.leftForeArm, _rollQuat);
          bones.leftForeArm.updateMatrixWorld(true);
        }
      }
      if (bones.leftHand) {
        orientSegmentOnBoneInRoot(bones.leftHand, actor.leftKatanaHiltMarker, actor.leftKatanaTipMarker, _leftBladeTarget, 0.92);
      }
    } else if (isHandToHand && bones.leftForeArm) {
      if (Math.abs(handDetail.leftForearmPronationRad) > 0.01) {
        _rollQuat.setFromAxisAngle(_lForearmTarget, handDetail.leftForearmPronationRad);
        addRootSpaceQuat(bones.leftForeArm, _rollQuat);
        bones.leftForeArm.updateMatrixWorld(true);
      }
      if (bones.leftHand && Math.abs(handDetail.leftWristPitchRad) > 0.01) {
        addBoneLocalDelta(bones.leftHand, handDetail.leftWristPitchRad, 0, 0);
        bones.leftHand.updateMatrixWorld(true);
      }
    }
  }

  // Left fingers & thumb anatomical grip / splayed strike palm / expressive stylized ninja-hand splay
  const rawLeftCurl = isHandToHand ? handDetail.leftCurl : leftCurlAmount;
  if (!ps.initialized) {
    ps.smoothedLCurl = rawLeftCurl;
  } else {
    ps.smoothedLCurl = THREE.MathUtils.lerp(ps.smoothedLCurl, rawLeftCurl, 1 - Math.exp(-18 * dt));
  }
  const effectiveLeftCurl = ps.smoothedLCurl;
  const leftCurlSign = actor.rigKind === 'xbot' ? -1 : 1;
  const isOpenPoise = effectiveLeftCurl < 0.35 && !hasOffhandWeapon;
  const leftSplay = isHandToHand ? handDetail.leftFingerSplay : isOpenPoise ? 0.3 : 0;
  for (let fi = 0; fi < bones.leftFingers.length; fi++) {
    const f = bones.leftFingers[fi];
    const fingerBucket = parseFinger(f.name);
    const pIdx = parsePhalanx(f.name);
    const splaySpread = leftSplay > 0.01 ? (fingerBucket - 1.5) * 0.14 * leftSplay : 0;
    const fingerVariation =
      actor.rigKind === 'vrm'
        ? effectiveLeftCurl * phalanxW[pIdx] * fingerW[fingerBucket]
        : isOpenPoise
          ? fi % 3 === 0
            ? effectiveLeftCurl * 0.5
            : fi % 3 === 1
              ? effectiveLeftCurl * 0.9
              : effectiveLeftCurl * 1.2
          : effectiveLeftCurl;
    addBoneLocalDelta(
      f,
      isOpenPoise ? (fi % 2 === 0 ? -1 : 1) * 0.03 : 0,
      splaySpread,
      fingerVariation * leftCurlSign,
    );
  }
  for (const t of bones.leftThumb) {
    const tMag = effectiveLeftCurl * 0.55;
    const thumbAbduct = leftSplay > 0.05 ? 0.34 * leftSplay : 0;
    if (actor.rigKind === 'xbot') {
      addBoneLocalDelta(t, thumbAbduct, 0.42 * effectiveLeftCurl, -tMag);
    } else if (actor.rigKind === 'vrm') {
      const pIdx = parsePhalanx(t.name);
      if (pIdx === 1) {
        addBoneLocalDelta(t, -0.78 * effectiveLeftCurl + thumbAbduct, 0.68 * effectiveLeftCurl, 0.18 * effectiveLeftCurl);
      } else if (pIdx === 2) {
        addBoneLocalDelta(t, -0.46 * effectiveLeftCurl, 0.22 * effectiveLeftCurl, 0.24 * effectiveLeftCurl);
      } else {
        addBoneLocalDelta(t, -0.38 * effectiveLeftCurl, 0.10 * effectiveLeftCurl, 0.18 * effectiveLeftCurl);
      }
    } else {
      addBoneLocalDelta(t, thumbAbduct, -0.28 * effectiveLeftCurl, tMag);
    }
  }

  // 5b. Zero-GC exponential bone quaternion slerp smoothing with distal overlapping follow-through lag
  // so every transition (slash -> zanshin -> idle, sprint -> brake -> idle, air -> land, guard <-> parry)
  // flows organically with zero 1-frame pops!
  if (!ps.initialized) {
    const addBone = (b: THREE.Object3D | null, isLeg: boolean, isDistalArm = false) => {
      if (!b) return;
      ps.boneList.push(b);
      ps.prevQuats.push(b.quaternion.clone());
      ps.isLegBone.push(isLeg);
      ps.isDistalArmBone.push(isDistalArm);
    };
    addBone(bones.hips, true, false);
    addBone(bones.leftUpLeg, true, false);
    addBone(bones.leftLeg, true, false);
    addBone(bones.leftFoot, true, false);
    addBone(bones.leftToeBase, true, false);
    addBone(bones.rightUpLeg, true, false);
    addBone(bones.rightLeg, true, false);
    addBone(bones.rightFoot, true, false);
    addBone(bones.rightToeBase, true, false);
    addBone(bones.spine, false, false);
    addBone(bones.spine1, false, false);
    addBone(bones.spine2, false, false);
    addBone(bones.neck, false, false);
    addBone(bones.head, false, false);
    addBone(bones.rightShoulder, false, false);
    addBone(bones.rightArm, false, false);
    addBone(bones.rightForeArm, false, true);
    addBone(bones.rightHand, false, true);
    addBone(bones.leftShoulder, false, false);
    addBone(bones.leftArm, false, false);
    addBone(bones.leftForeArm, false, true);
    addBone(bones.leftHand, false, true);
    for (const f of bones.rightFingers) addBone(f, false, true);
    for (const t of bones.rightThumb) addBone(t, false, true);
    for (const f of bones.leftFingers) addBone(f, false, true);
    for (const t of bones.leftThumb) addBone(t, false, true);
    ps.initialized = true;
  } else {
    const upperAlpha = 1 - Math.exp(-blendRates.upperRate * dt);
    const distalLagFactor =
      input.mode === 'zanshin' || input.mode === 'idle' || input.mode === 'stop' || input.mode === 'land'
        ? 0.82
        : input.mode === 'attack' && ps.lastBiomechanics?.phase === 'follow_through'
          ? 0.86
          : 1.0;
    const distalUpperAlpha = 1 - Math.exp(-blendRates.upperRate * distalLagFactor * dt);
    const runLegBlend =
      input.mode === 'run'
        ? THREE.MathUtils.lerp(blendRates.legRate, 32, smootherStep01(Math.min(1, ps.modeAge / 0.28)))
        : blendRates.legRate;
    const legAlpha = 1 - Math.exp(-runLegBlend * dt);

    for (let i = 0; i < ps.boneList.length; i++) {
      const b = ps.boneList[i];
      const prevQ = ps.prevQuats[i];
      const alpha = ps.isLegBone[i] ? legAlpha : ps.isDistalArmBone[i] ? distalUpperAlpha : upperAlpha;
      // Ensure shortest-arc slerp when dot < 0
      if (prevQ.dot(b.quaternion) < 0) {
        b.quaternion.set(-b.quaternion.x, -b.quaternion.y, -b.quaternion.z, -b.quaternion.w);
      }
      prevQ.slerp(b.quaternion, alpha);
      b.quaternion.copy(prevQ);
    }
  }
  actor.root.updateMatrixWorld(true);

  // 5c. Exact post-SLERP ground-contact foot planting (prevents foot sink/hover across lunges & blends)
  if (actor.hasRestFootMin && hoverLift < 0.02 && input.mode !== 'air' && !input.hitReaction?.isKo) {
    _invRootMat.copy(actor.root.matrixWorld).invert();
    let curMinY = Infinity;
    let foundFoot = false;
    const footBones = [bones.leftFoot, bones.rightFoot, bones.leftToeBase, bones.rightToeBase];
    for (let i = 0; i < footBones.length; i++) {
      const fb = footBones[i];
      if (!fb) continue;
      fb.getWorldPosition(_footTmp);
      _footTmp.applyMatrix4(_invRootMat);
      if (_footTmp.y < curMinY) {
        curMinY = _footTmp.y;
        foundFoot = true;
      }
    }
    if (foundFoot) {
      const footFix = THREE.MathUtils.clamp(actor.restFootMinY - curMinY, -0.24, 0.24);
      const fixAlpha = 1 - Math.exp(-18 * dt);
      ps.smoothedFootFix = THREE.MathUtils.lerp(ps.smoothedFootFix, footFix, fixAlpha);
    }
  } else {
    ps.smoothedFootFix = THREE.MathUtils.lerp(ps.smoothedFootFix, 0, 1 - Math.exp(-12 * dt));
  }
  if (Math.abs(ps.smoothedFootFix) > 1e-4) {
    visual.position.y = ps.smoothedVisualY + ps.smoothedFootFix;
    actor.root.updateMatrixWorld(true);
  }

  // 6. Animate 5-Star Gacha flowing scarf ribbons with continuous phase & smoothed wind momentum
  const isHighSpeed =
    input.mode === 'dash' || input.mode === 'attack' || input.mode === 'run' || input.mode === 'parry';
  const targetWindFreq = isHighSpeed ? 13.5 : 4.2;
  const vyLift = THREE.MathUtils.clamp(-(input.verticalVel ?? 0) * 0.045, -0.32, 0.45);
  const targetBaseLift =
    (input.mode === 'dash'
      ? 1.05
      : input.mode === 'attack' || input.mode === 'parry'
        ? 0.88
        : input.mode === 'run'
          ? 0.72 + 0.15 * Math.min(1, speedRatio)
          : input.mode === 'land' || input.mode === 'stop'
            ? 0.48
            : 0.28) + vyLift;
  const targetAmp = isHighSpeed ? 0.28 : 0.14;
  const scarfBlend = 1 - Math.exp(-10 * dt);
  ps.scarfFreq = THREE.MathUtils.lerp(ps.scarfFreq, targetWindFreq, scarfBlend);
  ps.scarfLift = THREE.MathUtils.lerp(ps.scarfLift, targetBaseLift, scarfBlend);
  ps.scarfAmp = THREE.MathUtils.lerp(ps.scarfAmp, targetAmp, scarfBlend);
  ps.scarfPhase += dt * ps.scarfFreq;

  for (let c = 0; c < actor.scarfChains.length; c++) {
    const chain = actor.scarfChains[c];
    const sideSign = c === 0 ? -1 : 1;
    for (let s = 0; s < chain.length; s++) {
      const seg = chain[s];
      const wave = Math.sin(ps.scarfPhase - s * 0.95 + c * 1.4);
      const sway = Math.cos(ps.scarfPhase * 0.7 - s * 0.75 + c * 1.1);
      if (s === 0) {
        seg.rotation.x = ps.scarfLift + wave * ps.scarfAmp * 0.6;
        seg.rotation.z = sideSign * (0.14 + Math.abs(wave) * 0.08) + sway * ps.scarfAmp * 0.45 - turnTilt * 0.14;
      } else {
        seg.rotation.x = ps.scarfLift * 0.22 + wave * ps.scarfAmp;
        seg.rotation.z = sway * ps.scarfAmp * 0.85 - turnTilt * 0.1;
      }
    }
  }

  if (actor.haloGroup) {
    actor.haloGroup.visible = false;
  }

  // 7. Live secondary spring hair/coat physics & natural anime facial expressions
  if (actor.vrm) {
    const expr = actor.vrm.expressionManager;
    if (expr) {
      const blinkCycle = input.time % 3.8;
      const blinkVal = blinkCycle < 0.14 ? Math.sin((blinkCycle / 0.14) * Math.PI) : 0;
      expr.setValue('blink', blinkVal);
      expr.setValue('angry', input.mode === 'attack' || input.mode === 'parry' ? 0.65 : 0);
      expr.update();
    }
    actor.vrm.springBoneManager?.update(dt);
  } else {
    // Track world linear & angular velocity for inertial hair/coat trail
    _edgeInRoot.set(0, 0, 1).applyQuaternion(_rootWorldQuat);
    const fwdX = _edgeInRoot.x;
    const fwdZ = _edgeInRoot.z;
    const curYaw = Math.atan2(fwdX, fwdZ);
    let fwdSpd = 0;
    let latSpd = 0;
    let vertSpd = input.verticalVel ?? 0;
    let yawRate = 0;
    const safeDt = Math.max(dt, 0.008);
    if (!ps.worldTrackInit) {
      ps.prevWorldPos.copy(_rootWorldPos);
      ps.prevWorldYaw = curYaw;
      ps.worldTrackInit = true;
    } else {
      const vx = (_rootWorldPos.x - ps.prevWorldPos.x) / safeDt;
      const vy = (_rootWorldPos.y - ps.prevWorldPos.y) / safeDt;
      const vz = (_rootWorldPos.z - ps.prevWorldPos.z) / safeDt;
      if (vx * vx + vy * vy + vz * vz < 1600) {
        fwdSpd = THREE.MathUtils.clamp(vx * fwdX + vz * fwdZ, -18, 18);
        latSpd = THREE.MathUtils.clamp(vx * fwdZ - vz * fwdX, -18, 18);
        vertSpd = THREE.MathUtils.clamp(vy, -18, 18);
        let dYaw = curYaw - ps.prevWorldYaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        yawRate = THREE.MathUtils.clamp(dYaw / safeDt, -12, 12);
      }
      ps.prevWorldPos.copy(_rootWorldPos);
      ps.prevWorldYaw = curYaw;
    }

    if (actor.springBones.length > 0) {
      const windWave = Math.sin(input.time * 2.4) * 0.032;
      const windCross = Math.cos(input.time * 1.9) * 0.025;
      for (let i = 0; i < actor.springBones.length; i++) {
        const sb = actor.springBones[i];
        const depthScale = 1 + Math.min(2, sb.depth) * 0.24;
        const tgtX = THREE.MathUtils.clamp(
          (sb.isHair ? 0.05 : 0.03) +
            fwdSpd * (sb.isHair ? 0.034 : 0.026) * depthScale -
            vertSpd * 0.022 * depthScale +
            windWave * depthScale,
          -0.62,
          0.72,
        );
        const tgtZ = THREE.MathUtils.clamp(
          -latSpd * (sb.isHair ? 0.030 : 0.022) * depthScale -
            yawRate * 0.036 * depthScale +
            windCross * (i % 2 === 0 ? 1 : -1) * depthScale,
          -0.55,
          0.55,
        );
        const freq = (sb.isHair ? 5.2 : 4.4) - Math.min(1.2, sb.depth * 0.25);
        const sx = stepDampedSpringScalar(sb.angleX, sb.velX, tgtX, freq, 0.68, dt);
        sb.angleX = sx.value;
        sb.velX = sx.velocity;
        const sz = stepDampedSpringScalar(sb.angleZ, sb.velZ, tgtZ, freq, 0.68, dt);
        sb.angleZ = sz.value;
        sb.velZ = sz.velocity;
        _springEuler.set(sb.angleX, 0, sb.angleZ, 'XYZ');
        _springSwingQ.setFromEuler(_springEuler);
        sb.bone.quaternion.copy(sb.restQuat).multiply(_springSwingQ);
      }
    }

    const fm = actor.faceMorphMesh;
    if (fm && fm.morphTargetInfluences) {
      const infl = fm.morphTargetInfluences;
      if (actor.faceBsBlink >= 0) {
        ps.blinkTimer -= dt;
        if (ps.blinkTimer <= 0) {
          ps.blinkPhase = 0.001;
          ps.blinkTimer = 3.4 + ((Math.sin(input.time * 13.7 + curYaw) + 1) * 0.7);
        }
        let blinkVal = 0;
        if (ps.blinkPhase > 0) {
          ps.blinkPhase += dt;
          if (ps.blinkPhase >= 0.15) {
            ps.blinkPhase = 0;
          } else {
            blinkVal = Math.sin((ps.blinkPhase / 0.15) * Math.PI);
          }
        }
        infl[actor.faceBsBlink] = blinkVal;
      }
      if (actor.faceBsAngry >= 0) {
        const tgtAngry =
          input.mode === 'attack' ||
          input.mode === 'parry' ||
          input.mode === 'guard' ||
          input.mode === 'dash'
            ? 0.85
            : 0.12;
        infl[actor.faceBsAngry] = THREE.MathUtils.lerp(infl[actor.faceBsAngry], tgtAngry, 1 - Math.exp(-12 * dt));
      }
      if (actor.faceBsShout >= 0) {
        const ap = input.attackProgress ?? 0;
        const activeStart = input.activeStartFrac ?? 0.18;
        const activeEnd = input.activeEndFrac ?? 0.58;
        const shoutOn =
          (input.mode === 'attack' && ap >= activeStart - 0.04 && ap <= activeEnd + 0.06) ||
          input.mode === 'hit' ||
          input.mode === 'guard_break';
        const tgtShout = shoutOn ? 0.65 : 0;
        infl[actor.faceBsShout] = THREE.MathUtils.lerp(infl[actor.faceBsShout], tgtShout, 1 - Math.exp(-16 * dt));
      }
    }
  }
}

export function playActorAnim(
  actor: SpawnedActorModel,
  candidates: readonly string[],
  opts?: { loop?: boolean; timeScale?: number; fade?: number },
): void {
  if (!actor.mixer || actor.actions.size === 0) return;

  let chosenKey: string | null = null;
  for (const c of candidates) {
    const low = c.toLowerCase();
    if (actor.actions.has(low)) {
      chosenKey = low;
      break;
    }
  }
  if (!chosenKey) {
    chosenKey = actor.actions.keys().next().value ?? null;
  }
  if (!chosenKey || actor.currentAction === chosenKey) {
    if (chosenKey && opts?.timeScale !== undefined) {
      const act = actor.actions.get(chosenKey);
      if (act) act.timeScale = opts.timeScale;
    }
    return;
  }

  const nextAction = actor.actions.get(chosenKey);
  if (!nextAction) return;

  const prevAction = actor.currentAction ? actor.actions.get(actor.currentAction) : null;
  const fade = opts?.fade ?? 0.14;

  nextAction.reset();
  nextAction.enabled = true;
  nextAction.setEffectiveWeight(1);
  nextAction.timeScale = opts?.timeScale ?? 1;
  if (opts?.loop === false) {
    nextAction.setLoop(THREE.LoopOnce, 1);
    nextAction.clampWhenFinished = true;
  } else {
    nextAction.setLoop(THREE.LoopRepeat, Infinity);
    nextAction.clampWhenFinished = false;
  }

  if (prevAction && prevAction !== nextAction) {
    prevAction.crossFadeTo(nextAction, fade, false);
  }
  nextAction.play();
  actor.currentAction = chosenKey;
}

/**
 * Applies localized skeletal hit-reaction anatomy (jaw snap, gut crunch, hook shoulder twist,
 * CoM stagger step shift, and ragdoll-blended knockback) additively onto any standard rigged
 * enemy model (`robot`, `soldier`, etc.) right after `mixer.update(dt)`.
 */
export function applyAdditiveEnemyHitAnatomy(
  actor: SpawnedActorModel,
  profile: HitReactionAnatomyProfile | null,
): void {
  const { bones, visual, poseState } = actor;
  poseState.lastHitReaction = profile;

  if (!profile || profile.impulseEnvelope <= 0.005) {
    visual.position.set(0, actor.baseVisualY, 0);
    visual.rotation.set(0, 0, 0);
    return;
  }

  // Center-of-Gravity shift + knee buckle drop + grounded skid/KO floor collapse
  visual.position.set(
    profile.comShiftX,
    Math.max(0.08, actor.baseVisualY - profile.stanceDrop * 0.85 - profile.floorCollapseDrop),
    profile.comShiftZ,
  );
  visual.rotation.order = 'YXZ';
  visual.rotation.set(profile.knockbackTiltX, 0, profile.knockbackTiltZ);

  actor.root.updateMatrixWorld(true);
  actor.root.getWorldQuaternion(_rootWorldQuat);
  _invRootWorldQuat.copy(_rootWorldQuat).invert();

  const env = profile.impulseEnvelope;
  const flail = profile.armFlail;
  const clutch = profile.armClutchInward;
  const strideAlt = profile.stumbleStridePhase;
  const koBuckle = profile.floorCollapseDrop * 1.45;
  const skidHeelDig = profile.skidIntensity * 0.24;

  // Pelvis & stumbling backward step absorption (or KO knee buckle onto floor)
  addRootSpaceBoneDelta(
    bones.hips,
    profile.pelvisPitch,
    profile.pelvisYaw,
    profile.spineRoll * 0.35,
  );
  if (bones.leftUpLeg) {
    const lHipPitch =
      -0.35 * profile.stanceDrop * 3.5 +
      profile.staggerStepLunge * (0.26 + 0.18 * strideAlt) -
      koBuckle * 0.55;
    addRootSpaceBoneDelta(bones.leftUpLeg, lHipPitch, profile.pelvisYaw * 0.25, 0.06 * env);
    addRootSpaceBoneDelta(
      bones.leftLeg,
      Math.max(0.12, profile.stanceDrop * 2.9 + Math.max(0, strideAlt) * 0.24 + koBuckle * 0.9),
      0,
      0,
    );
    if (bones.leftFoot) {
      addRootSpaceBoneDelta(bones.leftFoot, skidHeelDig, 0, 0);
    }
  }
  if (bones.rightUpLeg) {
    const rHipPitch =
      0.28 * profile.stanceDrop * 3.0 -
      profile.staggerStepLunge * (0.30 - 0.18 * strideAlt) -
      koBuckle * 0.45;
    addRootSpaceBoneDelta(bones.rightUpLeg, rHipPitch, -profile.pelvisYaw * 0.25, -0.06 * env);
    addRootSpaceBoneDelta(
      bones.rightLeg,
      Math.max(0.12, profile.stanceDrop * 2.6 + Math.max(0, -strideAlt) * 0.24 + koBuckle * 0.95),
      0,
      0,
    );
    if (bones.rightFoot) {
      addRootSpaceBoneDelta(bones.rightFoot, skidHeelDig * 0.75, 0, 0);
    }
  }

  // Progressive spine crunch / arch & hook shoulder twist
  if (bones.spine2 || bones.spine1) {
    addRootSpaceBoneDelta(bones.spine, profile.spineLean * 0.32, profile.spineTwist * 0.26, profile.spineRoll * 0.28);
    addRootSpaceBoneDelta(bones.spine1, profile.spineLean * 0.36, profile.spineTwist * 0.36, profile.spineRoll * 0.36);
    addRootSpaceBoneDelta(bones.spine2, profile.spineLean * 0.32, profile.spineTwist * 0.38, profile.spineRoll * 0.36);
  } else {
    addRootSpaceBoneDelta(bones.spine, profile.spineLean, profile.spineTwist, profile.spineRoll);
  }

  // Cervical neck & jaw/head whiplash
  if (bones.neck) {
    addRootSpaceBoneDelta(bones.neck, profile.neckPitch * 0.65, profile.headYaw * 0.42, profile.headRoll * 0.4);
    addRootSpaceBoneDelta(bones.head, profile.headPitch * 0.85, profile.headYaw * 0.62, profile.headRoll * 0.6);
  } else {
    addRootSpaceBoneDelta(bones.head, profile.headPitch, profile.headYaw, profile.headRoll);
  }

  // Shoulders & arms: inward gut clutch vs outward ragdoll flail / asymmetric hook recoil
  addRootSpaceBoneDelta(bones.rightShoulder, 0, profile.rightShoulderTwist, -0.18 * flail * env);
  addRootSpaceBoneDelta(bones.leftShoulder, 0, profile.leftShoulderTwist, 0.18 * flail * env);

  const armPitch = clutch * 0.42 - flail * 0.52;
  const armYaw = profile.rightShoulderTwist * 0.55;
  const armSpread = flail * 0.58 - clutch * 0.28;
  addRootSpaceBoneDelta(bones.rightArm, armPitch, armYaw, -armSpread);
  addRootSpaceBoneDelta(bones.leftArm, armPitch, profile.leftShoulderTwist * 0.55, armSpread);
  addRootSpaceBoneDelta(bones.rightForeArm, -(0.35 * clutch + 0.15 * flail), 0, 0);
  addRootSpaceBoneDelta(bones.leftForeArm, -(0.35 * clutch + 0.15 * flail), 0, 0);
}

export function setActorHitFlash(actor: SpawnedActorModel, intensity: number): void {
  const clamped = Math.max(0, Math.min(1, intensity));
  for (let i = 0; i < actor.materials.length; i++) {
    const mat = actor.materials[i];
    const baseCol = actor.baseEmissive[i];
    const baseInt = actor.baseEmissiveIntensity[i];
    if (clamped > 0.01) {
      mat.emissive.setRGB(
        THREE.MathUtils.lerp(baseCol.r, 1, clamped),
        THREE.MathUtils.lerp(baseCol.g, 1, clamped),
        THREE.MathUtils.lerp(baseCol.b, 1, clamped),
      );
      mat.emissiveIntensity = THREE.MathUtils.lerp(baseInt, 2.4, clamped);
    } else {
      mat.emissive.copy(baseCol);
      mat.emissiveIntensity = baseInt;
    }
  }
}

export const sharedModelCatalog = new ModelCatalog();
