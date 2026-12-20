import * as THREE from 'three';
import { getSharedVfxTextures } from './vfxTextures';

interface DustPuff {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  baseScale: number;
  rotZ: number;
  spin: number;
}

interface TrailNode {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  intensity: number;
}

interface ImpactSpark {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  length: number;
  thickness: number;
}

interface KineticShockRing {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
}

interface ImpactCrossFlash {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  life: number;
  baseScale: number;
  roll: number;
}

interface TelegraphHaloSlot {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  life: number;
  baseScale: number;
}

interface SlashArcSlot {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  life: number;
  baseScale: number;
  spinSpeed: number;
  reverse: boolean;
}

interface BladeRibbonSample {
  hx: number;
  hy: number;
  hz: number;
  tx: number;
  ty: number;
  tz: number;
  age: number;
}

interface BladeRibbonChannel {
  samples: BladeRibbonSample[];
  geo: THREE.BufferGeometry;
  posAttr: THREE.BufferAttribute;
  colAttr: THREE.BufferAttribute;
  uvAttr: THREE.BufferAttribute;
  mat: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
  color: THREE.Color;
  sampleTimer: number;
}

export type CombatImpactTier = 'flurry' | 'light' | 'heavy' | 'finisher' | 'parry' | 'guard_break';

const MAX_DUST_PUFFS = 128;
const MAX_IMPACT_SPARKS = 144;
const MAX_SHOCK_RINGS = 24;
const MAX_IMPACT_FLASHES = 20;
const MAX_TELEGRAPH_HALOS = 8;
const MAX_SLASHES = 10;
const TRAIL_RIBBON_COUNT = 3;
const TRAIL_SAMPLES = 14;
const BLADE_TRAIL_SAMPLES = 36;

const DUST_VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aRoll;
  varying vec2 vUv;
  varying float vPhase;
  varying vec3 vTint;

  void main() {
    vUv = uv;
    vPhase = aPhase;
    #ifdef USE_INSTANCING_COLOR
      vTint = instanceColor;
    #else
      vTint = vec3(1.0);
    #endif
    vec3 origin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float sx = length((modelMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
    float sy = length((modelMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    float c = cos(aRoll);
    float s = sin(aRoll);
    vec2 p = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
    vec3 worldPos = origin + camRight * (p.x * sx) + camUp * (p.y * sy);
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

const DUST_FRAG = /* glsl */ `
  uniform sampler2D uFlipbook;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vPhase;
  varying vec3 vTint;

  const vec2 GRID = vec2(4.0, 2.0);
  const float FRAMES = 8.0;

  void main() {
    float f = clamp(floor(clamp(vPhase, 0.0, 0.9999) * FRAMES), 0.0, FRAMES - 1.0);
    vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
    vec2 local = clamp(vec2(vUv.x, 1.0 - vUv.y), vec2(0.003), vec2(0.997));
    vec4 m = texture2D(uFlipbook, (cell + local) / GRID);
    if (m.a < 0.02) discard;
    vec3 celCol = m.r * vec3(0.70, 0.71, 0.76) + m.g * vec3(0.93, 0.92, 0.88) + m.b * vec3(0.40, 0.41, 0.50);
    vec3 col = celCol * mix(vec3(1.0), vTint, 0.45);
    gl_FragColor = vec4(col, m.a * uOpacity);
  }
`;

const SPARK_VERT = /* glsl */ `
  attribute float aPhase;
  varying vec2 vUv;
  varying float vPhase;
  varying vec3 vColor;

  void main() {
    vUv = uv;
    vPhase = aPhase;
    #ifdef USE_INSTANCING_COLOR
      vColor = instanceColor;
    #else
      vColor = vec3(1.0, 0.92, 0.65);
    #endif
    vec3 origin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vec3 axisYRaw = (modelMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    float lenX = length((modelMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
    float lenY = max(length(axisYRaw), 1e-5);
    vec3 axisY = axisYRaw / lenY;
    vec3 toCam = normalize(cameraPosition - origin);
    vec3 axisX = cross(axisY, toCam);
    float lx = length(axisX);
    axisX = lx > 1e-4 ? axisX / lx : vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 worldPos = origin + axisX * (position.x * lenX) + axisY * (position.y * lenY);
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

const SPARK_FRAG = /* glsl */ `
  uniform sampler2D uStreak;
  varying vec2 vUv;
  varying float vPhase;
  varying vec3 vColor;

  void main() {
    vec2 st = clamp(vec2(vUv.x, 1.0 - vUv.y), vec2(0.003), vec2(0.997));
    vec4 m = texture2D(uStreak, st);
    float fade = 1.0 - vPhase * vPhase;
    float alpha = m.a * clamp(m.r + m.g * 0.95 + m.b * 0.5, 0.0, 1.0) * fade;
    if (alpha < 0.02) discard;
    vec3 tint = min(vColor, vec3(1.6));
    vec3 col = m.r * vec3(1.45) + m.g * tint * 1.15 + m.b * tint * 0.55;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
  }
`;

const FLIPBOOK_QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHOCK_RING_FRAG = /* glsl */ `
  uniform sampler2D uFlipbook;
  uniform float uProgress;
  uniform float uOpacity;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;
  varying vec2 vUv;

  const vec2 GRID = vec2(4.0, 2.0);
  const float FRAMES = 8.0;

  void main() {
    float f = clamp(floor(clamp(uProgress, 0.0, 0.9999) * FRAMES), 0.0, FRAMES - 1.0);
    vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
    vec2 local = clamp(vec2(vUv.x, 1.0 - vUv.y), vec2(0.003), vec2(0.997));
    vec4 m = texture2D(uFlipbook, (cell + local) / GRID);
    float alpha = m.a * clamp(m.r + m.g * 0.85 + m.b * 0.45, 0.0, 1.0) * uOpacity;
    if (alpha < 0.015) discard;
    vec3 col = m.r * uColorCore * 1.3 + m.g * uColorEdge * 1.1 + m.b * uColorEdge * 0.55;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
  }
`;

const IMPACT_STAR_FRAG = /* glsl */ `
  uniform sampler2D uFlipbook;
  uniform float uProgress;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;
  varying vec2 vUv;

  const vec2 GRID = vec2(4.0, 2.0);
  const float FRAMES = 8.0;

  void main() {
    float f = clamp(floor(clamp(uProgress, 0.0, 0.9999) * FRAMES), 0.0, FRAMES - 1.0);
    vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
    vec2 local = clamp(vec2(vUv.x, 1.0 - vUv.y), vec2(0.003), vec2(0.997));
    vec4 m = texture2D(uFlipbook, (cell + local) / GRID);
    float alpha = m.a * clamp(m.r + m.g * 0.95 + m.b * 0.55, 0.0, 1.0);
    if (alpha < 0.015) discard;
    vec3 col = m.r * uColorCore * 1.45 + m.g * uColorEdge * 1.15 + m.b * uColorEdge * 0.6;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

const HALO_GLINT_FRAG = /* glsl */ `
  uniform sampler2D uFlipbook;
  uniform float uProgress;
  uniform vec3 uColorEdge;
  varying vec2 vUv;

  const vec2 GRID = vec2(4.0, 2.0);
  const float FRAMES = 8.0;

  void main() {
    float f = clamp(floor(clamp(uProgress, 0.0, 0.9999) * FRAMES), 0.0, FRAMES - 1.0);
    vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
    vec2 local = clamp(vec2(vUv.x, 1.0 - vUv.y), vec2(0.003), vec2(0.997));
    vec4 m = texture2D(uFlipbook, (cell + local) / GRID);
    float alpha = m.a * clamp(m.r + m.g * 0.95 + m.b * 0.5, 0.0, 1.0);
    if (alpha < 0.02) discard;
    vec3 col = m.r * vec3(1.42, 1.44, 1.48) + m.g * uColorEdge * 1.18 + m.b * uColorEdge * 0.6;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
  }
`;

const BLADE_TRAIL_VERT = /* glsl */ `
  attribute float aAlpha;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    vUv = uv;
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BLADE_TRAIL_FRAG = /* glsl */ `
  uniform sampler2D uStreak;
  uniform vec3 uColorEdge;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    vec2 st = clamp(vec2(vUv.x, 1.0 - vUv.y), vec2(0.003), vec2(0.997));
    vec4 m = texture2D(uStreak, st);
    float alpha = m.a * clamp(m.r + m.g * 0.9 + m.b * 0.5, 0.0, 1.0) * vAlpha * uOpacity;
    if (alpha < 0.015) discard;
    vec3 col = m.r * vec3(1.38, 1.42, 1.50) + m.g * uColorEdge * 1.1 + m.b * uColorEdge * 0.55;
    gl_FragColor = vec4(col, clamp(alpha * 0.86, 0.0, 0.86));
  }
`;

const SLASH_SWOOSH_FRAG = /* glsl */ `
  uniform sampler2D uFlipbook;
  uniform float uFrame;
  uniform float uReverse;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;
  uniform vec3 uColorAura;
  varying vec2 vUv;

  const vec2 GRID = vec2(2.0, 4.0);
  const float FRAMES = 8.0;

  void main() {
    float u = mix(vUv.x, 1.0 - vUv.x, uReverse);
    vec2 local = clamp(vec2(u, 1.0 - vUv.y), vec2(0.003), vec2(0.997));
    float f = clamp(floor(uFrame), 0.0, FRAMES - 1.0);
    vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
    vec4 m = texture2D(uFlipbook, (cell + local) / GRID);
    float alpha = m.a * clamp(m.r + m.g * 0.92 + m.b * 0.55, 0.0, 1.0);
    if (alpha < 0.012) discard;
    vec3 col = m.r * uColorCore * 1.35 + m.g * uColorEdge * 1.12 + m.b * uColorAura * 0.95;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
  }
`;

function createCrescentSlashGeometry(
  innerRadius = 0.92,
  outerRadius = 2.74,
  arcSpan = Math.PI * 1.32,
  segments = 36,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const startAngle = -arcSpan * 0.5;
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const angle = startAngle + u * arcSpan;
    const taper = Math.pow(Math.sin(u * Math.PI), 0.55);
    const rOut = innerRadius + (outerRadius - innerRadius) * (0.26 + 0.74 * taper);
    const rIn = Math.max(0.45, rOut - (outerRadius - innerRadius) * (0.06 + 0.94 * taper));
    const yLift = Math.sin(u * Math.PI) * 0.22 - Math.sin(u * Math.PI * 2.0) * 0.06;

    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);

    positions.push(sinA * rIn, -yLift * 0.25, cosA * rIn);
    uvs.push(u, 0);

    positions.push(sinA * rOut, yLift, cosA * rOut);
    uvs.push(u, 1);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clean, lightweight, zero-GC hand-authored Blender flipbook VFX layer:
 * 1. Cel-painted smoke/dust puff flipbooks (burst-off launches, footfalls, corner carves, wall-bounces)
 * 2. Subtle aerodynamic wind motion trails at peak sprint speed & air-dashes
 * 3. Velocity-aligned hand-painted spark streak quads for strikes, parries, clashes & guard-breaks
 * 4. Hand-drawn broken brush shock rings, asymmetric 4-point impact stars & converging parry halos
 * 5. Live 3D bone-swept katana slash ribbon trails + stepped smear slash arc flipbooks
 */
export class LocomotionFx {
  readonly group = new THREE.Group();

  private readonly puffs: DustPuff[] = [];
  private puffCursor = 0;
  private readonly puffGeo: THREE.PlaneGeometry;
  private readonly puffMat: THREE.ShaderMaterial;
  private readonly puffPhaseAttr: THREE.InstancedBufferAttribute;
  private readonly puffRollAttr: THREE.InstancedBufferAttribute;
  private readonly puffMesh: THREE.InstancedMesh;

  private readonly ribbonHistories: TrailNode[][] = [];
  private readonly trailGeo: THREE.BufferGeometry;
  private readonly trailPosAttr: THREE.BufferAttribute;
  private readonly trailColorAttr: THREE.BufferAttribute;
  private readonly trailMat: THREE.MeshBasicMaterial;
  private readonly trailMesh: THREE.Mesh;
  private trailSampleTimer = 0;

  private readonly sparks: ImpactSpark[] = [];
  private sparkCursor = 0;
  private readonly sparkGeo: THREE.PlaneGeometry;
  private readonly sparkMat: THREE.ShaderMaterial;
  private readonly sparkPhaseAttr: THREE.InstancedBufferAttribute;
  private readonly sparkMesh: THREE.InstancedMesh;

  private readonly shockRings: KineticShockRing[] = [];
  private ringCursor = 0;
  private readonly ringGeo: THREE.PlaneGeometry;

  private readonly impactFlashes: ImpactCrossFlash[] = [];
  private flashCursor = 0;
  private readonly impactGeo: THREE.PlaneGeometry;

  private readonly telegraphHalos: TelegraphHaloSlot[] = [];
  private haloCursor = 0;
  private readonly haloGeo: THREE.PlaneGeometry;

  private readonly slashes: SlashArcSlot[] = [];
  private slashCursor = 0;
  private readonly slashGeo: THREE.BufferGeometry;

  private readonly bladeChannels: Record<'player' | 'rival', BladeRibbonChannel>;

  private readonly dummy = new THREE.Object3D();
  private readonly scratchColor = new THREE.Color();
  private readonly scratchDir = new THREE.Vector3();
  private readonly scratchQuat = new THREE.Quaternion();
  private readonly yAxis = new THREE.Vector3(0, 1, 0);
  private readonly zAxis = new THREE.Vector3(0, 0, 1);

  totalDustSpawned = 0;
  totalSparksSpawned = 0;
  totalShockwavesSpawned = 0;
  totalImpactRingsSpawned = 0;
  totalImpactFlashesSpawned = 0;
  totalBladeTrailsSampled = 0;
  totalWallBounceBursts = 0;
  totalTelegraphsEmitted = 0;

  constructor() {
    const tex = getSharedVfxTextures();

    // 1. Cel-painted ground dust puffs (Blender dust_puff.png flipbook, single draw call InstancedMesh)
    this.puffGeo = new THREE.PlaneGeometry(0.68, 0.68);
    this.puffPhaseAttr = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DUST_PUFFS), 1);
    this.puffRollAttr = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DUST_PUFFS), 1);
    this.puffPhaseAttr.setUsage(THREE.DynamicDrawUsage);
    this.puffRollAttr.setUsage(THREE.DynamicDrawUsage);
    this.puffGeo.setAttribute('aPhase', this.puffPhaseAttr);
    this.puffGeo.setAttribute('aRoll', this.puffRollAttr);

    this.puffMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: {
        uFlipbook: { value: tex.dust },
        uOpacity: { value: 0.82 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
    });
    this.puffMesh = new THREE.InstancedMesh(this.puffGeo, this.puffMat, MAX_DUST_PUFFS);
    this.puffMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.puffMesh.frustumCulled = false;

    for (let i = 0; i < MAX_DUST_PUFFS; i++) {
      this.puffs.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.35,
        baseScale: 0.5,
        rotZ: 0,
        spin: 0,
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.puffMesh.setMatrixAt(i, this.dummy.matrix);
      this.scratchColor.setHex(0xffffff);
      this.puffMesh.setColorAt(i, this.scratchColor);
      this.puffPhaseAttr.setX(i, 0);
      this.puffRollAttr.setX(i, 0);
    }
    this.group.add(this.puffMesh);

    // 2. Subtle peak-speed aerodynamic wind ribbons (3 slim tapered strands, 1 draw call)
    const quadsPerRibbon = TRAIL_SAMPLES - 1;
    const totalVerts = TRAIL_RIBBON_COUNT * quadsPerRibbon * 6;
    const posArr = new Float32Array(totalVerts * 3);
    const colArr = new Float32Array(totalVerts * 3);
    this.trailGeo = new THREE.BufferGeometry();
    this.trailPosAttr = new THREE.BufferAttribute(posArr, 3);
    this.trailColorAttr = new THREE.BufferAttribute(colArr, 3);
    this.trailPosAttr.setUsage(THREE.DynamicDrawUsage);
    this.trailColorAttr.setUsage(THREE.DynamicDrawUsage);
    this.trailGeo.setAttribute('position', this.trailPosAttr);
    this.trailGeo.setAttribute('color', this.trailColorAttr);

    this.trailMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.trailMesh = new THREE.Mesh(this.trailGeo, this.trailMat);
    this.trailMesh.frustumCulled = false;
    this.trailMesh.visible = false;
    this.group.add(this.trailMesh);

    for (let r = 0; r < TRAIL_RIBBON_COUNT; r++) {
      this.ribbonHistories.push([]);
    }

    // 3. Hand-painted spark streak quads (Blender spark_streak.png, single InstancedMesh)
    this.sparkGeo = new THREE.PlaneGeometry(0.085, 0.36);
    this.sparkPhaseAttr = new THREE.InstancedBufferAttribute(new Float32Array(MAX_IMPACT_SPARKS), 1);
    this.sparkPhaseAttr.setUsage(THREE.DynamicDrawUsage);
    this.sparkGeo.setAttribute('aPhase', this.sparkPhaseAttr);

    this.sparkMat = new THREE.ShaderMaterial({
      vertexShader: SPARK_VERT,
      fragmentShader: SPARK_FRAG,
      uniforms: {
        uStreak: { value: tex.spark },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.sparkMesh = new THREE.InstancedMesh(this.sparkGeo, this.sparkMat, MAX_IMPACT_SPARKS);
    this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkMesh.frustumCulled = false;

    for (let i = 0; i < MAX_IMPACT_SPARKS; i++) {
      this.sparks.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.22,
        length: 1.0,
        thickness: 1.0,
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
      this.scratchColor.setHex(0xfff4c2);
      this.sparkMesh.setColorAt(i, this.scratchColor);
      this.sparkPhaseAttr.setX(i, 0);
    }
    this.group.add(this.sparkMesh);

    // 4. Pooled Hand-Drawn Broken Brush Shock-Rings (Blender shock_ring.png flipbook)
    this.ringGeo = new THREE.PlaneGeometry(2.0, 2.0);
    for (let i = 0; i < MAX_SHOCK_RINGS; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLIPBOOK_QUAD_VERT,
        fragmentShader: SHOCK_RING_FRAG,
        uniforms: {
          uFlipbook: { value: tex.ring },
          uProgress: { value: 0 },
          uOpacity: { value: 0.85 },
          uColorCore: { value: new THREE.Color(0xffffff) },
          uColorEdge: { value: new THREE.Color(0x7dd3fc) },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.shockRings.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.16,
        startScale: 0.25,
        endScale: 1.4,
        baseOpacity: 0.85,
      });
    }

    // 5. Pooled Hand-Drawn Asymmetric 4-Point Impact Stars (Blender impact_star.png flipbook)
    this.impactGeo = new THREE.PlaneGeometry(2.0, 2.0);
    for (let i = 0; i < MAX_IMPACT_FLASHES; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLIPBOOK_QUAD_VERT,
        fragmentShader: IMPACT_STAR_FRAG,
        uniforms: {
          uFlipbook: { value: tex.impact },
          uProgress: { value: 0 },
          uColorCore: { value: new THREE.Color(0xffffff) },
          uColorEdge: { value: new THREE.Color(0xffe8a3) },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.impactGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.impactFlashes.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.14,
        baseScale: 0.75,
        roll: 0,
      });
    }

    // 5b. Pooled Converging Counter-Parry Halos (Blender halo_glint.png flipbook)
    this.haloGeo = new THREE.PlaneGeometry(2.2, 2.2);
    for (let i = 0; i < MAX_TELEGRAPH_HALOS; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLIPBOOK_QUAD_VERT,
        fragmentShader: HALO_GLINT_FRAG,
        uniforms: {
          uFlipbook: { value: tex.halo },
          uProgress: { value: 0 },
          uColorEdge: { value: new THREE.Color(0xffe44d) },
        },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.haloGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 15;
      this.group.add(mesh);
      this.telegraphHalos.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.34,
        baseScale: 1.0,
      });
    }

    // 5c. Pooled Hand-Drawn 3D Sword Slash Smears (Blender slash_swoosh.png flipbook)
    this.slashGeo = createCrescentSlashGeometry(0.92, 2.74, Math.PI * 1.32, 36);
    for (let i = 0; i < MAX_SLASHES; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLIPBOOK_QUAD_VERT,
        fragmentShader: SLASH_SWOOSH_FRAG,
        uniforms: {
          uFlipbook: { value: tex.slash },
          uFrame: { value: 0 },
          uReverse: { value: 0 },
          uColorCore: { value: new THREE.Color(0xffffff) },
          uColorEdge: { value: new THREE.Color(0x38e8ff) },
          uColorAura: { value: new THREE.Color(0x1638b8) },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.slashGeo, mat);
      mesh.rotation.order = 'YXZ';
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.slashes.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.2,
        baseScale: 1.0,
        spinSpeed: 5.5,
        reverse: false,
      });
    }

    // 6. Dual Live 3D Bone-Swept Katana Slash Ribbon Trails (Blender trail_streak.png)
    const createBladeChannel = (hex: number): BladeRibbonChannel => {
      const quads = BLADE_TRAIL_SAMPLES - 1;
      const verts = quads * 6;
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(new Float32Array(verts * 3), 3);
      const colAttr = new THREE.BufferAttribute(new Float32Array(verts), 1);
      const uvAttr = new THREE.BufferAttribute(new Float32Array(verts * 2), 2);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      colAttr.setUsage(THREE.DynamicDrawUsage);
      uvAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('aAlpha', colAttr);
      geo.setAttribute('uv', uvAttr);
      const mat = new THREE.ShaderMaterial({
        vertexShader: BLADE_TRAIL_VERT,
        fragmentShader: BLADE_TRAIL_FRAG,
        uniforms: {
          uStreak: { value: tex.trail },
          uColorEdge: { value: new THREE.Color(hex) },
          uOpacity: { value: 0.92 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return {
        samples: [],
        geo,
        posAttr,
        colAttr,
        uvAttr,
        mat,
        mesh,
        color: new THREE.Color(hex),
        sampleTimer: 0,
      };
    };

    this.bladeChannels = {
      player: createBladeChannel(0xdcf6ff),
      rival: createBladeChannel(0xff6b8b),
    };
  }

  emitDustPuffs(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number,
    count: number,
    opts?: { spread?: number; speed?: number; lift?: number; scale?: number; life?: number },
  ): void {
    const spread = opts?.spread ?? 0.26;
    const speed = opts?.speed ?? 2.8;
    const lift = opts?.lift ?? 1.25;
    const scale = opts?.scale ?? 1.0;
    const life = opts?.life ?? 0.34;

    for (let i = 0; i < count; i++) {
      const idx = this.puffCursor;
      this.puffCursor = (this.puffCursor + 1) % MAX_DUST_PUFFS;
      const p = this.puffs[idx];

      const ang = Math.random() * Math.PI * 2;
      const lateral = (Math.random() - 0.5) * spread * 2;
      const spdMul = 0.55 + Math.random() * 0.8;

      p.active = true;
      p.x = x + Math.cos(ang) * spread * 0.65;
      p.y = Math.max(0.08, y + 0.1 + Math.random() * 0.1);
      p.z = z + Math.sin(ang) * spread * 0.65;
      p.vx = dirX * speed * spdMul + (-dirZ) * lateral * 3.2;
      p.vy = lift * (0.55 + Math.random() * 0.75);
      p.vz = dirZ * speed * spdMul + dirX * lateral * 3.2;
      p.age = 0;
      p.life = life * (0.75 + Math.random() * 0.5);
      p.baseScale = scale * (0.68 + Math.random() * 0.62);
      p.rotZ = Math.random() * Math.PI * 2;
      p.spin = (Math.random() - 0.5) * 2.2;

      const shade = 0.86 + Math.random() * 0.14;
      this.scratchColor.setRGB(shade * 0.96, shade * 0.97, shade);
      this.puffMesh.setColorAt(idx, this.scratchColor);
      this.puffPhaseAttr.setX(idx, 0);
      this.puffRollAttr.setX(idx, p.rotZ);
      this.totalDustSpawned += 1;
    }

    if (this.puffMesh.instanceColor) {
      this.puffMesh.instanceColor.needsUpdate = true;
    }
    this.puffPhaseAttr.needsUpdate = true;
    this.puffRollAttr.needsUpdate = true;
  }

  /**
   * Emits sharp, high-velocity metallic impact sparks right at the physical parry / clash / guard-break contact point.
   */
  emitParrySparks(
    x: number,
    y: number,
    z: number,
    normalX: number,
    normalZ: number,
    count = 24,
    mode: 'parry' | 'block' | 'guard_break' = 'parry',
  ): void {
    const nLen = Math.hypot(normalX, normalZ);
    const nx = nLen > 0.001 ? normalX / nLen : 0;
    const nz = nLen > 0.001 ? normalZ / nLen : 1;
    const tx = -nz;
    const tz = nx;

    for (let i = 0; i < count; i++) {
      const idx = this.sparkCursor;
      this.sparkCursor = (this.sparkCursor + 1) % MAX_IMPACT_SPARKS;
      const s = this.sparks[idx];

      const fanAng = (Math.random() - 0.5) * Math.PI * 1.45;
      const elev = (Math.random() - 0.32) * 1.25;
      const cosF = Math.cos(fanAng);
      const sinF = Math.sin(fanAng);
      const dirX = nx * cosF * 0.65 + tx * sinF;
      const dirZ = nz * cosF * 0.65 + tz * sinF;
      const dLen = Math.max(0.001, Math.hypot(dirX, elev, dirZ));

      const baseSpd =
        mode === 'parry'
          ? 9.5 + Math.random() * 9.5
          : mode === 'guard_break'
            ? 8.0 + Math.random() * 8.5
            : 5.5 + Math.random() * 5.0;

      s.active = true;
      s.x = x + (Math.random() - 0.5) * 0.06;
      s.y = Math.max(0.15, y + (Math.random() - 0.5) * 0.06);
      s.z = z + (Math.random() - 0.5) * 0.06;
      s.vx = (dirX / dLen) * baseSpd;
      s.vy = (elev / dLen) * baseSpd + (mode === 'parry' ? 2.2 : 1.4);
      s.vz = (dirZ / dLen) * baseSpd;
      s.age = 0;
      s.life =
        mode === 'parry'
          ? 0.16 + Math.random() * 0.14
          : mode === 'guard_break'
            ? 0.22 + Math.random() * 0.16
            : 0.12 + Math.random() * 0.09;
      s.length =
        mode === 'parry'
          ? 0.85 + Math.random() * 1.05
          : mode === 'guard_break'
            ? 0.78 + Math.random() * 0.95
            : 0.55 + Math.random() * 0.5;
      s.thickness = mode === 'parry' ? 0.95 : mode === 'guard_break' ? 1.05 : 0.78;

      if (mode === 'parry') {
        const hot = Math.random();
        if (hot > 0.52) {
          this.scratchColor.setRGB(1.0, 0.98, 0.86);
        } else {
          this.scratchColor.setRGB(1.0, 0.76, 0.22);
        }
      } else if (mode === 'guard_break') {
        const hot = Math.random();
        if (hot > 0.52) {
          this.scratchColor.setRGB(1.0, 0.84, 0.58);
        } else {
          this.scratchColor.setRGB(0.98, 0.38, 0.16);
        }
      } else {
        this.scratchColor.setRGB(0.84, 0.92, 1.0);
      }
      this.sparkMesh.setColorAt(idx, this.scratchColor);
      this.sparkPhaseAttr.setX(idx, 0);
      this.totalSparksSpawned += 1;
    }

    if (this.sparkMesh.instanceColor) {
      this.sparkMesh.instanceColor.needsUpdate = true;
    }
    this.sparkPhaseAttr.needsUpdate = true;
  }

  /**
   * Emits a 360° physical ground-slam crater burst or radial ki shockwave blast using
   * cel-painted dust puffs, broken brush shock ring, and sharp painted spark needles.
   */
  emitShockwaveBlast(
    x: number,
    y: number,
    z: number,
    radius = 3.2,
    mode: 'ground_slam' | 'ki_shockwave' = 'ground_slam',
  ): void {
    this.totalShockwavesSpawned += 1;
    const spokes = mode === 'ground_slam' ? 12 : 14;
    const speed = mode === 'ground_slam' ? 6.4 : 7.8;
    for (let i = 0; i < spokes; i++) {
      const ang = (i / spokes) * Math.PI * 2;
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);
      this.emitDustPuffs(x + dx * 0.28, Math.max(0, y), z + dz * 0.28, dx, dz, 2, {
        spread: 0.22,
        speed: speed * (0.8 + (radius / 3.4) * 0.35),
        lift: mode === 'ground_slam' ? 1.85 : 1.35,
        scale: mode === 'ground_slam' ? 1.32 : 1.15,
        life: 0.38,
      });
    }
    this.spawnShockRing(
      x,
      Math.max(0.08, y + 0.08),
      z,
      0,
      1,
      0,
      mode === 'ground_slam' ? 0.55 : 0.45,
      Math.max(2.6, radius * 1.05),
      mode === 'ground_slam' ? 0xffd27a : 0x7dd3fc,
      0.24,
      0.88,
    );
    this.emitParrySparks(
      x,
      Math.max(0.22, y + 0.35),
      z,
      1,
      0,
      mode === 'ground_slam' ? 22 : 26,
      mode === 'ground_slam' ? 'guard_break' : 'parry',
    );
  }

  /**
   * Spawns a hand-drawn broken brush shock ring aligned perpendicular to `(nx, ny, nz)`.
   */
  spawnShockRing(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    startScale: number,
    endScale: number,
    colorHex: number,
    life = 0.18,
    opacity = 0.84,
  ): void {
    const slot = this.shockRings[this.ringCursor];
    this.ringCursor = (this.ringCursor + 1) % MAX_SHOCK_RINGS;

    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.baseOpacity = opacity;
    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uOpacity.value = opacity;
    slot.mat.uniforms.uColorCore.value.setHex(0xffffff);
    slot.mat.uniforms.uColorEdge.value.setHex(colorHex);

    slot.mesh.position.set(x, y, z);
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen > 0.001) {
      this.scratchDir.set(nx / nLen, ny / nLen, nz / nLen);
      this.scratchQuat.setFromUnitVectors(this.zAxis, this.scratchDir);
      slot.mesh.quaternion.copy(this.scratchQuat);
    } else {
      slot.mesh.quaternion.identity();
    }
    slot.mesh.scale.setScalar(startScale);
    slot.mesh.visible = true;
    this.totalImpactRingsSpawned += 1;
  }

  /**
   * Spawns a hand-drawn 4-point impact star flipbook right at the exact 3D strike contact point.
   */
  spawnImpactCrossFlash(
    x: number,
    y: number,
    z: number,
    scale: number,
    flareColorHex: number,
    life = 0.14,
  ): void {
    const slot = this.impactFlashes[this.flashCursor];
    this.flashCursor = (this.flashCursor + 1) % MAX_IMPACT_FLASHES;

    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.baseScale = scale;
    slot.roll = Math.random() * Math.PI;
    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uColorCore.value.setHex(0xffffff);
    slot.mat.uniforms.uColorEdge.value.setHex(flareColorHex);
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(scale * 0.72);
    slot.mesh.visible = true;
    this.totalImpactFlashesSpawned += 1;
  }

  /**
   * Spawns a single clean hand-drawn 3D sword slash smear flipbook along the swing plane.
   */
  spawnSlashArc(
    x: number,
    y: number,
    z: number,
    yaw: number,
    colorHex: number,
    opts?: {
      scale?: number;
      tiltZ?: number;
      tiltX?: number;
      spinSpeed?: number;
      life?: number;
      reverse?: boolean;
      auraHex?: number;
    },
  ): void {
    const slot = this.slashes[this.slashCursor];
    this.slashCursor = (this.slashCursor + 1) % MAX_SLASHES;

    slot.active = true;
    slot.age = 0;
    slot.life = opts?.life ?? 0.2;
    slot.baseScale = opts?.scale ?? 0.96;
    slot.spinSpeed = (opts?.spinSpeed ?? 5.6) * (opts?.reverse ? -1 : 1);
    slot.reverse = Boolean(opts?.reverse);

    slot.mat.uniforms.uFrame.value = 0;
    slot.mat.uniforms.uReverse.value = slot.reverse ? 1.0 : 0.0;
    slot.mat.uniforms.uColorCore.value.setHex(0xffffff);
    slot.mat.uniforms.uColorEdge.value.setHex(colorHex);
    if (opts?.auraHex !== undefined) {
      slot.mat.uniforms.uColorAura.value.setHex(opts.auraHex);
    } else {
      slot.mat.uniforms.uColorAura.value.setHex(colorHex).multiplyScalar(0.42);
    }

    slot.mesh.position.set(x, y, z);
    slot.mesh.rotation.set(
      opts?.tiltX ?? 0,
      yaw + (slot.reverse ? 0.35 : -0.35),
      opts?.tiltZ ?? 0,
    );
    slot.mesh.scale.setScalar(slot.baseScale * 0.9);
    slot.mesh.visible = true;
  }

  /**
   * Crisp Combat Gods Contact Impact Choreography:
   * Fires right at the bone-attached fist/foot/blade contact point with weight-scaled
   * hand-drawn shock-ring, impact star flipbook, and velocity-aligned spark streaks.
   */
  emitCombatImpact(
    x: number,
    y: number,
    z: number,
    normalX: number,
    normalZ: number,
    tier: CombatImpactTier,
    accentHex = 0xffe69c,
  ): void {
    const isMajor = tier === 'finisher' || tier === 'parry' || tier === 'guard_break';
    const isHeavy = isMajor || tier === 'heavy';
    const ringColor =
      tier === 'parry'
        ? 0xfff3b0
        : tier === 'guard_break'
          ? 0xff7b47
          : tier === 'finisher'
            ? 0xffe484
            : tier === 'heavy'
              ? accentHex
              : 0xe6f4ff;

    this.spawnShockRing(
      x,
      y,
      z,
      normalX,
      0.12,
      normalZ,
      isMajor ? 0.22 : isHeavy ? 0.16 : 0.12,
      isMajor ? 1.38 : isHeavy ? 1.02 : 0.62,
      ringColor,
      isMajor ? 0.2 : isHeavy ? 0.16 : 0.13,
      isMajor ? 0.85 : isHeavy ? 0.76 : 0.62,
    );

    if (isMajor) {
      this.spawnShockRing(
        x,
        y,
        z,
        normalX,
        0.12,
        normalZ,
        0.12,
        0.82,
        0xffffff,
        0.14,
        0.88,
      );
    }

    this.spawnImpactCrossFlash(
      x,
      y,
      z,
      isMajor ? 1.25 : isHeavy ? 0.95 : tier === 'flurry' ? 0.54 : 0.68,
      ringColor,
      isMajor ? 0.16 : isHeavy ? 0.13 : 0.1,
    );

    const sparkCount =
      tier === 'parry' || tier === 'guard_break'
        ? 22
        : tier === 'finisher'
          ? 20
          : tier === 'heavy'
            ? 14
            : tier === 'flurry'
              ? 5
              : 8;
    const sparkMode: 'parry' | 'block' | 'guard_break' =
      tier === 'guard_break' ? 'guard_break' : isHeavy ? 'parry' : 'block';
    this.emitParrySparks(x, y, z, normalX, normalZ, sparkCount, sparkMode);
  }

  /**
   * High-impact Arena Wall-Bounce burst: concentric wall-normal crater shock-rings,
   * impact star, flying sparks, and cel-painted concrete dust.
   */
  emitWallBounceBurst(x: number, y: number, z: number, normalX: number, normalZ: number): void {
    this.totalWallBounceBursts += 1;
    this.spawnShockRing(x + normalX * 0.08, y, z + normalZ * 0.08, normalX, 0, normalZ, 0.3, 2.15, 0xffd266, 0.24, 0.88);
    this.spawnShockRing(x + normalX * 0.12, y, z + normalZ * 0.12, normalX, 0, normalZ, 0.18, 1.25, 0xffffff, 0.16, 0.9);
    this.spawnImpactCrossFlash(x + normalX * 0.1, y, z + normalZ * 0.1, 1.55, 0xffa64d, 0.17);
    this.emitParrySparks(x + normalX * 0.1, y, z + normalZ * 0.1, normalX, normalZ, 26, 'guard_break');
    this.emitDustPuffs(x + normalX * 0.15, Math.max(0.15, y - 0.55), z + normalZ * 0.15, normalX, normalZ, 12, {
      spread: 0.55,
      speed: 5.4,
      lift: 2.2,
      scale: 1.38,
      life: 0.44,
    });
  }

  /**
   * Snappy Dash-Cancel ("Step Vanish") directional air-break ring & ground launch dust.
   */
  emitDashCancelBurst(x: number, y: number, z: number, yaw: number): void {
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    this.spawnShockRing(x, y, z, fx, 0, fz, 0.28, 1.55, 0x93e6ff, 0.19, 0.85);
    this.emitDustPuffs(x, Math.max(0.05, y - 0.85), z, -fx, -fz, 8, {
      spread: 0.32,
      speed: 4.8,
      lift: 1.4,
      scale: 1.02,
      life: 0.3,
    });
  }

  /**
   * Emits a hand-drawn Wuthering Waves converging counter-parry halo flipbook
   * directly at the enemy's strike origin:
   * - `parry_gold`: golden converging timing halo (parryable strike)
   * - `evade_red`: crimson converging timing halo (evade-only strike)
   */
  emitTelegraphCue(
    x: number,
    y: number,
    z: number,
    kind: 'parry_gold' | 'evade_red',
    opts?: { glintScale?: number; ringRadius?: number; life?: number },
  ): void {
    const isGold = kind === 'parry_gold';
    const flareHex = isGold ? 0xffe44d : 0xff2b5e;
    const glintScale = opts?.glintScale ?? (isGold ? 1.38 : 1.18);
    const ringRadius = opts?.ringRadius ?? (isGold ? 1.18 : 1.02);
    const life = opts?.life ?? (isGold ? 0.34 : 0.3);

    const slot = this.telegraphHalos[this.haloCursor];
    this.haloCursor = (this.haloCursor + 1) % MAX_TELEGRAPH_HALOS;

    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.baseScale = Math.max(0.68, Math.min(1.5, Math.max(glintScale * 0.72, ringRadius * 0.82)));
    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uColorEdge.value.setHex(flareHex);
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(slot.baseScale * 0.88);
    slot.mesh.visible = true;
    this.totalTelegraphsEmitted += 1;
  }

  /**
   * Samples a live 3D bone-swept katana slash ribbon strictly during active sword strike frames.
   * Automatically tapers and fades to zero when `active` is false.
   */
  sampleBladeTrail(
    actorKey: 'player' | 'rival',
    hilt: THREE.Vector3,
    tip: THREE.Vector3,
    active: boolean,
    colorHex: number,
    dt: number,
  ): void {
    const ch = this.bladeChannels[actorKey];
    ch.color.setHex(colorHex);
    ch.mat.uniforms.uColorEdge.value.copy(ch.color);

    const maxLife = 0.175;
    for (let i = ch.samples.length - 1; i >= 0; i--) {
      ch.samples[i].age += dt;
      if (ch.samples[i].age >= maxLife) {
        ch.samples.splice(i, 1);
      }
    }

    if (active) {
      ch.sampleTimer += dt;
      const shouldPush = ch.samples.length === 0 || ch.sampleTimer >= 0.008;
      if (shouldPush) {
        const effDt = ch.sampleTimer;
        ch.sampleTimer = 0;
        const hx = hilt.x + (tip.x - hilt.x) * 0.18;
        const hy = hilt.y + (tip.y - hilt.y) * 0.18;
        const hz = hilt.z + (tip.z - hilt.z) * 0.18;
        if (ch.samples.length > 0) {
          const prev = ch.samples[0];
          const tipDist = Math.hypot(tip.x - prev.tx, tip.y - prev.ty, tip.z - prev.tz);
          if (tipDist > 0.14) {
            const subSteps = Math.min(4, Math.ceil(tipDist / 0.14));
            const pbx = prev.tx - prev.hx;
            const pby = prev.ty - prev.hy;
            const pbz = prev.tz - prev.hz;
            const pLen = Math.max(1e-4, Math.hypot(pbx, pby, pbz));
            const nbx = tip.x - hx;
            const nby = tip.y - hy;
            const nbz = tip.z - hz;
            const nLen = Math.max(1e-4, Math.hypot(nbx, nby, nbz));
            const ux0 = pbx / pLen;
            const uy0 = pby / pLen;
            const uz0 = pbz / pLen;
            const ux1 = nbx / nLen;
            const uy1 = nby / nLen;
            const uz1 = nbz / nLen;
            const dot = THREE.MathUtils.clamp(ux0 * ux1 + uy0 * uy1 + uz0 * uz1, -1, 1);
            const omega = Math.acos(dot);
            const sinO = Math.sin(omega);
            for (let k = 1; k < subSteps; k++) {
              const frac = k / subSteps;
              const ihx = THREE.MathUtils.lerp(prev.hx, hx, frac);
              const ihy = THREE.MathUtils.lerp(prev.hy, hy, frac);
              const ihz = THREE.MathUtils.lerp(prev.hz, hz, frac);
              const iLen = THREE.MathUtils.lerp(pLen, nLen, frac);
              let dx: number;
              let dy: number;
              let dz: number;
              if (sinO > 1e-4) {
                const w0 = Math.sin((1 - frac) * omega) / sinO;
                const w1 = Math.sin(frac * omega) / sinO;
                dx = ux0 * w0 + ux1 * w1;
                dy = uy0 * w0 + uy1 * w1;
                dz = uz0 * w0 + uz1 * w1;
              } else {
                dx = THREE.MathUtils.lerp(ux0, ux1, frac);
                dy = THREE.MathUtils.lerp(uy0, uy1, frac);
                dz = THREE.MathUtils.lerp(uz0, uz1, frac);
                const dl = Math.max(1e-4, Math.hypot(dx, dy, dz));
                dx /= dl;
                dy /= dl;
                dz /= dl;
              }
              ch.samples.unshift({
                hx: ihx,
                hy: ihy,
                hz: ihz,
                tx: ihx + dx * iLen,
                ty: ihy + dy * iLen,
                tz: ihz + dz * iLen,
                age: effDt * (1 - frac),
              });
              if (ch.samples.length > BLADE_TRAIL_SAMPLES) {
                ch.samples.pop();
              }
            }
          }
        }
        ch.samples.unshift({ hx, hy, hz, tx: tip.x, ty: tip.y, tz: tip.z, age: 0 });
        while (ch.samples.length > BLADE_TRAIL_SAMPLES) {
          ch.samples.pop();
        }
        this.totalBladeTrailsSampled += 1;
      }
    } else {
      ch.sampleTimer = 0;
    }

    if (ch.samples.length < 2) {
      ch.mesh.visible = false;
      return;
    }

    const posArr = ch.posAttr.array as Float32Array;
    const alphaArr = ch.colAttr.array as Float32Array;
    const uvArr = ch.uvAttr.array as Float32Array;
    const count = ch.samples.length;
    const denom = Math.max(1, count - 1);
    let vIdx = 0;

    const writeVert = (vx: number, vy: number, vz: number, u: number, v: number, a: number) => {
      const p3 = vIdx * 3;
      const u2 = vIdx * 2;
      posArr[p3] = vx;
      posArr[p3 + 1] = vy;
      posArr[p3 + 2] = vz;
      alphaArr[vIdx] = a;
      uvArr[u2] = u;
      uvArr[u2 + 1] = v;
      vIdx += 1;
    };

    for (let i = 0; i < count - 1; i++) {
      const a = ch.samples[i];
      const b = ch.samples[i + 1];
      // i = 0 is the live blade edge (u = 1.0); i = count - 1 is the frayed old tail (u = 0.0)
      const uA = 1.0 - i / denom;
      const uB = 1.0 - (i + 1) / denom;
      const fA = Math.max(0, 1 - a.age / maxLife);
      const fB = Math.max(0, 1 - b.age / maxLife);

      writeVert(a.hx, a.hy, a.hz, uA, 0.0, fA);
      writeVert(a.tx, a.ty, a.tz, uA, 1.0, fA);
      writeVert(b.tx, b.ty, b.tz, uB, 1.0, fB);

      writeVert(a.hx, a.hy, a.hz, uA, 0.0, fA);
      writeVert(b.tx, b.ty, b.tz, uB, 1.0, fB);
      writeVert(b.hx, b.hy, b.hz, uB, 0.0, fB);
    }

    const maxVerts = posArr.length / 3;
    while (vIdx < maxVerts) {
      const p3 = vIdx * 3;
      const u2 = vIdx * 2;
      posArr[p3] = 0;
      posArr[p3 + 1] = -999;
      posArr[p3 + 2] = 0;
      alphaArr[vIdx] = 0;
      uvArr[u2] = 0;
      uvArr[u2 + 1] = 0;
      vIdx += 1;
    }

    ch.posAttr.needsUpdate = true;
    ch.colAttr.needsUpdate = true;
    ch.uvAttr.needsUpdate = true;
    ch.mesh.visible = true;
  }

  sampleSpeedTrails(
    x: number,
    y: number,
    z: number,
    yaw: number,
    intensity: number,
    dt: number,
  ): void {
    if (intensity <= 0.04) {
      let anyLeft = false;
      for (let r = 0; r < TRAIL_RIBBON_COUNT; r++) {
        const hist = this.ribbonHistories[r];
        if (hist.length > 0) {
          hist.pop();
          if (hist.length > 1) anyLeft = true;
        }
      }
      if (!anyLeft) {
        this.trailMesh.visible = false;
        return;
      }
      this.rebuildTrailGeometry();
      return;
    }

    this.trailSampleTimer += dt;
    if (this.trailSampleTimer < 0.014) {
      this.rebuildTrailGeometry();
      return;
    }
    this.trailSampleTimer = 0;

    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);

    const anchors: ReadonlyArray<[number, number, number]> = [
      [-0.36, 1.24, -0.18],
      [0.36, 1.24, -0.18],
      [0.0, 0.74, -0.22],
    ];

    for (let r = 0; r < TRAIL_RIBBON_COUNT; r++) {
      const [side, height, back] = anchors[r];
      const hist = this.ribbonHistories[r];
      hist.unshift({
        x: x + rx * side + fx * back,
        y: y + height,
        z: z + rz * side + fz * back,
        nx: 0,
        ny: 1,
        nz: 0,
        intensity,
      });
      if (hist.length > TRAIL_SAMPLES) {
        hist.pop();
      }
    }

    this.rebuildTrailGeometry();
  }

  private rebuildTrailGeometry(): void {
    const posArr = this.trailPosAttr.array as Float32Array;
    const colArr = this.trailColorAttr.array as Float32Array;
    let vIdx = 0;
    let hasVisibleQuad = false;

    for (let r = 0; r < TRAIL_RIBBON_COUNT; r++) {
      const hist = this.ribbonHistories[r];
      const count = hist.length;
      if (count < 2) continue;

      const baseHalfWidth = r === 2 ? 0.055 : 0.042;
      for (let i = 0; i < count - 1; i++) {
        const a = hist[i];
        const b = hist[i + 1];
        const tA = 1 - i / (TRAIL_SAMPLES - 1);
        const tB = 1 - (i + 1) / (TRAIL_SAMPLES - 1);
        const wA = baseHalfWidth * tA * a.intensity;
        const wB = baseHalfWidth * tB * b.intensity;
        const cA = tA * tA * a.intensity;
        const cB = tB * tB * b.intensity;

        if (cA > 0.02) hasVisibleQuad = true;

        const writeVert = (vx: number, vy: number, vz: number, bright: number) => {
          const p3 = vIdx * 3;
          posArr[p3] = vx;
          posArr[p3 + 1] = vy;
          posArr[p3 + 2] = vz;
          colArr[p3] = bright * 0.82;
          colArr[p3 + 1] = bright * 0.92;
          colArr[p3 + 2] = bright;
          vIdx += 1;
        };

        writeVert(a.x, a.y - wA, a.z, cA);
        writeVert(a.x, a.y + wA, a.z, cA);
        writeVert(b.x, b.y + wB, b.z, cB);
        writeVert(a.x, a.y - wA, a.z, cA);
        writeVert(b.x, b.y + wB, b.z, cB);
        writeVert(b.x, b.y - wB, b.z, cB);
      }
    }

    const maxVerts = posArr.length / 3;
    while (vIdx < maxVerts) {
      const p3 = vIdx * 3;
      posArr[p3] = 0;
      posArr[p3 + 1] = -999;
      posArr[p3 + 2] = 0;
      colArr[p3] = 0;
      colArr[p3 + 1] = 0;
      colArr[p3 + 2] = 0;
      vIdx += 1;
    }

    this.trailPosAttr.needsUpdate = true;
    this.trailColorAttr.needsUpdate = true;
    this.trailMesh.visible = hasVisibleQuad;
  }

  update(dt: number, camera?: THREE.Camera): void {
    const drag = Math.exp(-5.5 * dt);

    // 1. Cel-painted dust puff flipbooks
    let dustDirty = false;
    for (let i = 0; i < MAX_DUST_PUFFS; i++) {
      const p = this.puffs[i];
      if (!p.active) continue;
      dustDirty = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.0001);
        this.dummy.updateMatrix();
        this.puffMesh.setMatrixAt(i, this.dummy.matrix);
        this.puffPhaseAttr.setX(i, 1);
        continue;
      }

      p.vx *= drag;
      p.vz *= drag;
      p.vy *= Math.exp(-3.2 * dt);
      p.x += p.vx * dt;
      p.y = Math.max(0.08, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.rotZ += p.spin * dt;

      const u = Math.min(1, p.age / p.life);
      const s = p.baseScale * (0.78 + u * 0.52);

      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(s, s, 1);
      this.dummy.updateMatrix();
      this.puffMesh.setMatrixAt(i, this.dummy.matrix);
      this.puffPhaseAttr.setX(i, u);
      this.puffRollAttr.setX(i, p.rotZ);
    }

    if (dustDirty) {
      this.puffMesh.instanceMatrix.needsUpdate = true;
      this.puffPhaseAttr.needsUpdate = true;
      this.puffRollAttr.needsUpdate = true;
    }

    // 2. Hand-painted velocity-aligned spark streak quads
    const sparkDrag = Math.exp(-6.2 * dt);
    let sparkDirty = false;
    for (let i = 0; i < MAX_IMPACT_SPARKS; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      sparkDirty = true;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.0001);
        this.dummy.updateMatrix();
        this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
        this.sparkPhaseAttr.setX(i, 1);
        continue;
      }

      s.vx *= sparkDrag;
      s.vz *= sparkDrag;
      s.vy = s.vy * sparkDrag - 16.5 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.y < 0.04) {
        s.y = 0.04;
        s.vy = Math.abs(s.vy) * 0.35;
      }

      const u = Math.min(1, s.age / s.life);
      const taper = Math.max(0.05, 1 - u * u);
      const speed = Math.hypot(s.vx, s.vy, s.vz);
      if (speed > 0.01) {
        this.scratchDir.set(s.vx / speed, s.vy / speed, s.vz / speed);
        this.scratchQuat.setFromUnitVectors(this.yAxis, this.scratchDir);
        this.dummy.quaternion.copy(this.scratchQuat);
      }

      const stretchY = s.length * (0.55 + Math.min(1.8, speed * 0.12)) * taper;
      const thin = s.thickness * (0.55 + 0.45 * taper);
      this.dummy.position.set(s.x, s.y, s.z);
      this.dummy.scale.set(thin, Math.max(0.08, stretchY), 1);
      this.dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
      this.sparkPhaseAttr.setX(i, u);
    }
    if (sparkDirty) {
      this.sparkMesh.instanceMatrix.needsUpdate = true;
      this.sparkPhaseAttr.needsUpdate = true;
    }

    // 3. Hand-drawn broken brush shock rings
    for (let i = 0; i < MAX_SHOCK_RINGS; i++) {
      const r = this.shockRings[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const u = Math.min(1, r.age / r.life);
      const easeOut = 1 - Math.pow(1 - u, 2.4);
      const scale = r.startScale + (r.endScale - r.startScale) * easeOut;
      r.mesh.scale.setScalar(scale);
      r.mat.uniforms.uProgress.value = u;
      r.mat.uniforms.uOpacity.value = r.baseOpacity;
    }

    // 4. Camera-facing hand-drawn impact star flipbooks
    for (let i = 0; i < MAX_IMPACT_FLASHES; i++) {
      const f = this.impactFlashes[i];
      if (!f.active) continue;
      f.age += dt;
      if (f.age >= f.life) {
        f.active = false;
        f.mesh.visible = false;
        continue;
      }
      const u = Math.min(1, f.age / f.life);
      const pop = u < 0.2 ? 0.8 + (u / 0.2) * 0.46 : 1.26 - (u - 0.2) * 0.36;
      f.mesh.scale.setScalar(f.baseScale * pop);
      if (camera) {
        f.mesh.quaternion.copy(camera.quaternion);
        f.mesh.rotateZ(f.roll);
      }
      f.mat.uniforms.uProgress.value = u;
    }

    // 5. Converging counter-parry halo flipbooks
    for (let i = 0; i < MAX_TELEGRAPH_HALOS; i++) {
      const h = this.telegraphHalos[i];
      if (!h.active) continue;
      h.age += dt;
      if (h.age >= h.life) {
        h.active = false;
        h.mesh.visible = false;
        continue;
      }
      const u = Math.min(1, h.age / h.life);
      const scMul = u < 0.25 ? 0.78 + u * 1.28 : 1.1 - (u - 0.25) * 0.18;
      h.mesh.scale.setScalar(h.baseScale * scMul);
      if (camera) {
        h.mesh.quaternion.copy(camera.quaternion);
      }
      h.mat.uniforms.uProgress.value = u;
    }

    // 6. Hand-drawn 3D sword slash smear flipbooks
    for (let i = 0; i < MAX_SLASHES; i++) {
      const s = this.slashes[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const p = Math.min(1, Math.max(0, s.age / s.life));
      const sweepEase = 1 - Math.pow(1 - Math.min(1, p * 1.65), 3);
      s.mat.uniforms.uFrame.value = Math.floor(Math.min(0.9999, Math.max(0, p)) * 8);
      s.mesh.rotation.y += s.spinSpeed * 0.35 * dt;
      s.mesh.scale.setScalar(s.baseScale * (0.9 + sweepEase * 0.26));
    }
  }

  clear(): void {
    for (let i = 0; i < MAX_DUST_PUFFS; i++) {
      this.puffs[i].active = false;
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.puffMesh.setMatrixAt(i, this.dummy.matrix);
      this.puffPhaseAttr.setX(i, 0);
    }
    this.puffMesh.instanceMatrix.needsUpdate = true;
    this.puffPhaseAttr.needsUpdate = true;
    for (let i = 0; i < MAX_IMPACT_SPARKS; i++) {
      this.sparks[i].active = false;
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
      this.sparkPhaseAttr.setX(i, 0);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    this.sparkPhaseAttr.needsUpdate = true;
    for (let i = 0; i < MAX_SHOCK_RINGS; i++) {
      this.shockRings[i].active = false;
      this.shockRings[i].mesh.visible = false;
    }
    for (let i = 0; i < MAX_IMPACT_FLASHES; i++) {
      this.impactFlashes[i].active = false;
      this.impactFlashes[i].mesh.visible = false;
    }
    for (let i = 0; i < MAX_TELEGRAPH_HALOS; i++) {
      this.telegraphHalos[i].active = false;
      this.telegraphHalos[i].mesh.visible = false;
    }
    for (let i = 0; i < MAX_SLASHES; i++) {
      this.slashes[i].active = false;
      this.slashes[i].mesh.visible = false;
    }
    for (let r = 0; r < TRAIL_RIBBON_COUNT; r++) {
      this.ribbonHistories[r].length = 0;
    }
    this.trailMesh.visible = false;
    this.bladeChannels.player.samples.length = 0;
    this.bladeChannels.player.mesh.visible = false;
    this.bladeChannels.rival.samples.length = 0;
    this.bladeChannels.rival.mesh.visible = false;
  }

  dispose(): void {
    // Note: shared VfxTextureSet is module-cached and intentionally NOT disposed here.
    this.puffGeo.dispose();
    this.puffMat.dispose();
    this.trailGeo.dispose();
    this.trailMat.dispose();
    this.sparkGeo.dispose();
    this.sparkMat.dispose();
    this.ringGeo.dispose();
    for (const r of this.shockRings) {
      r.mat.dispose();
    }
    this.impactGeo.dispose();
    for (const f of this.impactFlashes) {
      f.mat.dispose();
    }
    this.haloGeo.dispose();
    for (const h of this.telegraphHalos) {
      h.mat.dispose();
    }
    this.slashGeo.dispose();
    for (const s of this.slashes) {
      s.mat.dispose();
    }
    this.bladeChannels.player.geo.dispose();
    this.bladeChannels.player.mat.dispose();
    this.bladeChannels.rival.geo.dispose();
    this.bladeChannels.rival.mat.dispose();
  }
}
