import * as THREE from 'three';
import { getSharedVfxTextures } from './vfxTextures';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
  gravity: number;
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

interface ShockwaveSlot {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
}

interface HitImpactSlot {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  life: number;
  baseScale: number;
  rollAngle: number;
}

interface TelegraphGlintSlot {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  life: number;
  baseScale: number;
}

interface LightningSlot {
  mesh: THREE.Mesh;
  geo: THREE.BufferGeometry;
  posAttr: THREE.BufferAttribute;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  jitterTimer: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  width: number;
  jaggedness: number;
}

interface TrailSample {
  hilt: THREE.Vector3;
  tip: THREE.Vector3;
  age: number;
  life: number;
}

interface AfterimageSlot {
  group: THREE.Group;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  life: number;
}

interface CutLineSlot {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  life: number;
  baseLength: number;
  baseWidth: number;
}

interface ZzzShardSlot {
  active: boolean;
  shapeKind: number; // 0 = Hollow Poly-Shard diamond, 1 = Ink Fleck, 2 = 4-Point Cross-Tick
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  swayPhase: number;
  age: number;
  life: number;
  scale: number;
  gravity: number;
}

const MAX_PARTICLES = 360;
const MAX_SLASHES = 18;
const MAX_RINGS = 16;
const MAX_IMPACTS = 18;
const MAX_TELEGRAPH_GLINTS = 8;
const MAX_LIGHTNING = 10;
const LIGHTNING_SEGMENTS = 10;
const MAX_TRAIL_SAMPLES = 18;
const MAX_AFTERIMAGES = 14;
const MAX_CUTLINES = 20;
const MAX_SHARDS = 120;

// =========================================================================
// ZENLESS ZONE ZERO (ZZZ) GRAPHIC INK-AND-CHROMATIC GLSL SHADERS
// Hard-edged cel color bands, bold #060913 comic ink outlines, halftone
// & angular streak dissolve, 4-point cross-stars, and RGB edge splits.
// =========================================================================

const ZZZ_SLASH_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ZZZ_SLASH_FRAG = /* glsl */ `
  varying vec2 vUv;

  uniform sampler2D uFlipbook;
  uniform float uTime;
  uniform float uProgress;
  uniform float uDissolve;
  uniform float uReverse;
  uniform float uFrame;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;
  uniform vec3 uColorAura;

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

const ZZZ_TRAIL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ZZZ_TRAIL_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uStreak;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;

  void main() {
    // vUv.x = 0 oldest frayed tail -> 1 live weapon edge; vUv.y = 0 hilt -> 1 blade tip
    vec2 st = clamp(vec2(vUv.x, 1.0 - vUv.y), vec2(0.003), vec2(0.997));
    vec4 m = texture2D(uStreak, st);
    float alpha = m.a * clamp(m.r + m.g * 0.9 + m.b * 0.5, 0.0, 1.0) * uOpacity;
    if (alpha < 0.015) discard;
    vec3 col = m.r * uColorCore * 1.38 + m.g * uColorEdge * 1.1 + m.b * uColorEdge * 0.55;
    gl_FragColor = vec4(col, clamp(alpha * 0.86, 0.0, 0.86));
  }
`;

const ZZZ_IMPACT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ZZZ_IMPACT_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uFlipbook;
  uniform float uProgress;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;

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

const ZZZ_TELEGRAPH_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Hand-authored converging counter-parry halo + 4-point telegraph glint flipbook
const ZZZ_TELEGRAPH_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uFlipbook;
  uniform float uProgress;
  uniform vec3 uColorEdge;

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

const ZZZ_RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Hand-authored broken brush shockwave ring flipbook
const ZZZ_RING_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uFlipbook;
  uniform float uTime;
  uniform float uProgress;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;

  const vec2 GRID = vec2(4.0, 2.0);
  const float FRAMES = 8.0;

  void main() {
    float f = clamp(floor(clamp(uProgress, 0.0, 0.9999) * FRAMES), 0.0, FRAMES - 1.0);
    vec2 cell = vec2(mod(f, GRID.x), floor(f / GRID.x));
    vec2 local = clamp(vec2(vUv.x, 1.0 - vUv.y), vec2(0.003), vec2(0.997));
    vec4 m = texture2D(uFlipbook, (cell + local) / GRID);

    float alpha = m.a * clamp(m.r + m.g * 0.85 + m.b * 0.45, 0.0, 1.0) * 0.82;
    if (alpha < 0.015) discard;
    vec3 col = m.r * uColorCore * 1.3 + m.g * uColorEdge * 1.1 + m.b * uColorEdge * 0.55;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
  }
`;

/**
 * Generates a razor-tapered crescent ribbon in the XZ plane facing forward (+Z).
 */
function createCrescentSlashGeometry(
  innerRadius = 0.92,
  outerRadius = 2.74,
  arcSpan = Math.PI * 1.32,
  segments = 48,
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
    const rIn = Math.max(0.5, rOut - (outerRadius - innerRadius) * (0.06 + 0.94 * taper));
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

const ZZZ_GHOST_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// ZZZ Vital View Chromatic Speed-Chevron Wake
const ZZZ_GHOST_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uOpacity;

  void main() {
    float chevronCoord = vUv.x + abs(vUv.y - 0.5) * 0.55;
    float headMask = step(0.18, chevronCoord) * (1.0 - step(0.96, chevronCoord));
    float stripes = step(0.45, fract(chevronCoord * 6.5));
    float edgeMask = 1.0 - step(0.46, abs(vUv.y - 0.5));

    float mask = headMask * stripes * edgeMask;
    if (mask < 0.5) discard;

    // Chromatic RGB split between front & trailing edge of each chevron
    vec3 chroma = mix(vec3(0.05, 0.92, 1.0), vec3(1.0, 0.16, 0.55), step(0.65, fract(chevronCoord * 6.5)));
    vec3 col = mix(uColor * 1.25, chroma * 1.35, 0.42);
    float alpha = clamp(vUv.x * 0.72 * uOpacity, 0.0, 0.65);
    if (alpha < 0.03) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const ZZZ_CUTLINE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// ZZZ Space-Cut Tear (Dark Comic Ink Core + Blinding White Split + RGB Chromatic Fringe)
const ZZZ_CUTLINE_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uProgress;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;

  void main() {
    float lenTaper = pow(max(sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265), 0.0), 0.42);

    float pinch = uProgress < 0.18
      ? smoothstep(0.0, 0.18, uProgress)
      : 1.0 - pow((uProgress - 0.18) / 0.82, 1.4);

    float distY = abs(vUv.y - 0.5) * 2.0;
    float halfH = max(0.04, 0.78 * lenTaper * pinch);
    if (distY > halfH) discard;

    float normY = distY / halfH;
    // Calligraphic pitch-ink heart framed by white split & neon RGB chromatic edges
    float darkHeart = step(normY, 0.28);
    float whiteSplit = step(0.28, normY) * step(normY, 0.58);
    float chromaSplit = step(0.76, normY);
    vec3 chromaCol = vUv.y > 0.5 ? vec3(0.08, 0.96, 1.0) : vec3(1.0, 0.16, 0.56);

    vec3 col = uColorEdge * 1.32;
    col = mix(col, uColorCore * 1.6, whiteSplit);
    col = mix(col, vec3(0.02, 0.03, 0.07), darkHeart);
    col = mix(col, chromaCol * 1.3, chromaSplit * 0.78);

    // Center diamond cross-glint
    vec2 sp = vec2((vUv.x - 0.5) * 8.0, (vUv.y - 0.5) * 2.8);
    float centerStar = 1.0 - step(0.55 * pinch, pow(abs(sp.x), 0.52) + pow(abs(sp.y), 0.52));
    col = mix(col, vec3(1.75), centerStar * 0.85);

    float alpha = clamp(pinch * 1.25, 0.0, 0.96);
    if (alpha < 0.04) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const ZZZ_SHARD_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aShape;
  attribute float aAlpha;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vShape;
  varying float vAlpha;
  void main() {
    vUv = uv;
    vColor = aColor;
    vShape = aShape;
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// Single-Draw-Call ZZZ Hollow Poly-Shards, Comic Ink Flecks & 4-Point Cross-Ticks
const ZZZ_SHARD_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vShape;
  varying float vAlpha;

  void main() {
    if (vAlpha < 0.02) discard;
    vec2 p = vUv * 2.0 - 1.0;
    vec3 inkCol = vec3(0.025, 0.035, 0.075);

    if (vShape > 1.5) {
      // 4-Point ZZZ Cross-Tick Glint with ink outline
      float d = pow(abs(p.x), 0.52) + pow(abs(p.y), 0.52);
      if (d > 0.92) discard;
      float fillMask = 1.0 - step(0.74, d);
      float coreMask = 1.0 - step(0.46, d);
      vec3 col = mix(inkCol, vColor * 1.48, fillMask);
      col = mix(col, vec3(1.85), coreMask);
      gl_FragColor = vec4(col, vAlpha);
    } else if (vShape > 0.5) {
      // Comic Ink Fleck (sharp asymmetric splinter polygon)
      float d = abs(p.x * 1.35 + p.y * 0.35) + abs(p.y * 0.65 - p.x * 0.25);
      if (d > 0.85) discard;
      float innerEdge = 1.0 - step(0.55, d);
      vec3 col = mix(inkCol, vColor * 1.15, innerEdge * step(0.1, p.y));
      gl_FragColor = vec4(col, vAlpha * 0.92);
    } else {
      // ZZZ Hollow Ether Poly-Shard (faceted angular diamond with dark ink frame)
      float d = abs(p.x) * 1.15 + abs(p.y) * 0.78;
      if (d > 0.92) discard;
      float fillMask = 1.0 - step(0.74, d);
      float facet = step(0.0, p.x * 0.7 + p.y * 0.3);
      vec3 shardCol = mix(vColor * 0.95, mix(vColor, vec3(1.0), 0.55) * 1.38, facet);
      vec3 col = mix(inkCol, shardCol, fillMask);
      gl_FragColor = vec4(col, vAlpha);
    }
  }
`;

/**
 * Builds a sleek ZZZ Vital-View velocity chevron wake phantom.
 */
function buildAfterimageSilhouette(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();

  const addStreak = (
    x: number,
    y: number,
    z: number,
    len: number,
    height: number,
    rotZ: number,
  ) => {
    const geo = new THREE.PlaneGeometry(len, height);
    geo.rotateY(-Math.PI * 0.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.z = rotZ;
    g.add(mesh);
  };

  addStreak(0, 1.44, -0.35, 1.65, 0.14, 0);
  addStreak(0, 1.44, -0.35, 1.65, 0.14, Math.PI * 0.5);

  addStreak(-0.28, 1.12, -0.45, 1.85, 0.22, 0.28);
  addStreak(0.26, 1.08, -0.42, 1.75, 0.2, -0.28);
  addStreak(0, 0.88, -0.5, 2.0, 0.3, Math.PI * 0.5);

  addStreak(-0.22, 0.32, -0.55, 2.1, 0.18, 0.12);
  addStreak(0.22, 0.32, -0.55, 2.1, 0.18, -0.12);

  return g;
}

export class VfxPool {
  readonly group = new THREE.Group();

  private readonly particles: ParticleSlot[] = [];
  private readonly particleMesh: THREE.InstancedMesh;
  private particleCursor = 0;

  private readonly slashes: SlashArcSlot[] = [];
  private slashCursor = 0;

  private readonly rings: ShockwaveSlot[] = [];
  private ringCursor = 0;

  private readonly impacts: HitImpactSlot[] = [];
  private impactCursor = 0;

  private readonly telegraphGlints: TelegraphGlintSlot[] = [];
  private telegraphGlintCursor = 0;

  private readonly lightningBolts: LightningSlot[] = [];
  private lightningCursor = 0;

  // Dynamic real-time katana blade ribbon trail
  private readonly trailSamples: TrailSample[] = [];
  private readonly trailGeo: THREE.BufferGeometry;
  private readonly trailPosAttr: THREE.BufferAttribute;
  private readonly trailUvAttr: THREE.BufferAttribute;
  private readonly trailMat: THREE.ShaderMaterial;
  private readonly trailMesh: THREE.Mesh;

  // Pooled 3D ZZZ Vital-View speed chevron wakes & Space-Cut Tears
  private readonly afterimages: AfterimageSlot[] = [];
  private afterimageCursor = 0;

  private readonly cutLines: CutLineSlot[] = [];
  private cutLineCursor = 0;

  // Pooled ZZZ Hollow Poly-Shards, Comic Ink Flecks & Cross-Ticks (1 draw call)
  private readonly shards: ZzzShardSlot[] = [];
  private readonly shardMesh: THREE.InstancedMesh;
  private readonly shardColorAttr: THREE.InstancedBufferAttribute;
  private readonly shardShapeAttr: THREE.InstancedBufferAttribute;
  private readonly shardAlphaAttr: THREE.InstancedBufferAttribute;
  private shardCursor = 0;

  private enabled = false;
  private elapsedTime = 0;

  // Pre-allocated scratch helpers for zero-GC updates
  private readonly dummy = new THREE.Object3D();
  private readonly scratchColor = new THREE.Color();
  private readonly scratchVecA = new THREE.Vector3();
  private readonly scratchVecB = new THREE.Vector3();
  private readonly scratchDir = new THREE.Vector3();
  private readonly scratchSide = new THREE.Vector3();
  private readonly scratchUp = new THREE.Vector3(0, 1, 0);

  constructor() {
    this.group.visible = false;
    const tex = getSharedVfxTextures();
    // 1. Pooled velocity-aligned angular 4-sided splinter sparks (ZZZ sharp metallic shards)
    const pGeo = new THREE.ConeGeometry(0.052, 0.36, 4);
    pGeo.rotateX(Math.PI * 0.5);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.3,
        scale: 0,
        gravity: 14,
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
      this.particleMesh.setColorAt(i, this.scratchColor.setHex(0x22e5ff));
    }
    this.group.add(this.particleMesh);

    // 2. Pooled hand-authored Blender flipbook crescent slashes
    const slashGeo = createCrescentSlashGeometry(0.92, 2.74, Math.PI * 1.32, 48);
    for (let i = 0; i < MAX_SLASHES; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: ZZZ_SLASH_VERT,
        fragmentShader: ZZZ_SLASH_FRAG,
        uniforms: {
          uFlipbook: { value: tex.slash },
          uTime: { value: 0 },
          uProgress: { value: 0 },
          uDissolve: { value: 0 },
          uReverse: { value: 0 },
          uFrame: { value: 0 },
          uColorCore: { value: new THREE.Color(0xffffff) },
          uColorEdge: { value: new THREE.Color(0x22e5ff) },
          uColorAura: { value: new THREE.Color(0x1638b8) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(slashGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.slashes.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.24,
        baseScale: 1,
        spinSpeed: 5,
        reverse: false,
      });
    }

    // 3. Pooled hand-authored broken brush shockwave ring flipbooks
    const ringGeo = new THREE.PlaneGeometry(1.72, 1.72);
    ringGeo.rotateX(-Math.PI * 0.5);
    for (let i = 0; i < MAX_RINGS; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: ZZZ_RING_VERT,
        fragmentShader: ZZZ_RING_FRAG,
        uniforms: {
          uFlipbook: { value: tex.ring },
          uTime: { value: 0 },
          uProgress: { value: 0 },
          uColorCore: { value: new THREE.Color(0xffffff) },
          uColorEdge: { value: new THREE.Color(0x22e5ff) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.rings.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.34,
        startScale: 0.5,
        endScale: 5,
      });
    }

    // 4. Pooled camera-facing hand-authored 4-point impact star flipbooks
    const impactGeo = new THREE.PlaneGeometry(1.95, 1.95);
    for (let i = 0; i < MAX_IMPACTS; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: ZZZ_IMPACT_VERT,
        fragmentShader: ZZZ_IMPACT_FRAG,
        uniforms: {
          uFlipbook: { value: tex.impact },
          uProgress: { value: 0 },
          uColorCore: { value: new THREE.Color(0xffffff) },
          uColorEdge: { value: new THREE.Color(0xffe838) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(impactGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.impacts.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.16,
        baseScale: 1,
        rollAngle: 0,
      });
    }

    // 4b. Pooled hand-authored converging counter-parry halo flipbooks
    const glintGeo = new THREE.PlaneGeometry(2.0, 2.0);
    for (let i = 0; i < MAX_TELEGRAPH_GLINTS; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: ZZZ_TELEGRAPH_VERT,
        fragmentShader: ZZZ_TELEGRAPH_FRAG,
        uniforms: {
          uFlipbook: { value: tex.halo },
          uProgress: { value: 0 },
          uColorEdge: { value: new THREE.Color(0xffe838) },
        },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(glintGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 15;
      this.group.add(mesh);
      this.telegraphGlints.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.38,
        baseScale: 1.0,
      });
    }

    // 5. Pooled 3D Jagged Electric Lightning Arc Ribbons
    for (let i = 0; i < MAX_LIGHTNING; i++) {
      const vertCount = (LIGHTNING_SEGMENTS + 1) * 2;
      const positions = new Float32Array(vertCount * 3);
      const indices: number[] = [];
      for (let s = 0; s < LIGHTNING_SEGMENTS; s++) {
        const a = s * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(positions, 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setIndex(indices);

      const mat = new THREE.MeshBasicMaterial({
        color: 0x8af4ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);

      this.lightningBolts.push({
        mesh,
        geo,
        posAttr,
        mat,
        active: false,
        age: 0,
        life: 0.18,
        jitterTimer: 0,
        start: new THREE.Vector3(),
        end: new THREE.Vector3(),
        width: 0.08,
        jaggedness: 0.35,
      });
    }

    // 6. Dynamic Real-Time 3D Hand-Painted Blade Ribbon Trail
    const trailVerts = MAX_TRAIL_SAMPLES * 2;
    const trailPos = new Float32Array(trailVerts * 3);
    const trailUvs = new Float32Array(trailVerts * 2);
    const trailIndices: number[] = [];
    for (let i = 0; i < MAX_TRAIL_SAMPLES - 1; i++) {
      const a = i * 2;
      trailIndices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    this.trailGeo = new THREE.BufferGeometry();
    this.trailPosAttr = new THREE.BufferAttribute(trailPos, 3);
    this.trailPosAttr.setUsage(THREE.DynamicDrawUsage);
    this.trailUvAttr = new THREE.BufferAttribute(trailUvs, 2);
    this.trailUvAttr.setUsage(THREE.DynamicDrawUsage);
    this.trailGeo.setAttribute('position', this.trailPosAttr);
    this.trailGeo.setAttribute('uv', this.trailUvAttr);
    this.trailGeo.setIndex(trailIndices);

    this.trailMat = new THREE.ShaderMaterial({
      vertexShader: ZZZ_TRAIL_VERT,
      fragmentShader: ZZZ_TRAIL_FRAG,
      uniforms: {
        uStreak: { value: tex.trail },
        uTime: { value: 0 },
        uOpacity: { value: 0.96 },
        uColorCore: { value: new THREE.Color(0xffffff) },
        uColorEdge: { value: new THREE.Color(0x22e5ff) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.trailMesh = new THREE.Mesh(this.trailGeo, this.trailMat);
    this.trailMesh.visible = false;
    this.trailMesh.frustumCulled = false;
    this.group.add(this.trailMesh);

    // 7. Pooled 3D ZZZ Vital-View Chromatic Velocity Chevrons
    for (let i = 0; i < MAX_AFTERIMAGES; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: ZZZ_GHOST_VERT,
        fragmentShader: ZZZ_GHOST_FRAG,
        uniforms: {
          uColor: { value: new THREE.Color(0x22e5ff) },
          uOpacity: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
      });
      const group = buildAfterimageSilhouette(mat);
      group.visible = false;
      this.group.add(group);
      this.afterimages.push({
        group,
        mat,
        active: false,
        age: 0,
        life: 0.28,
      });
    }

    // 8. Pooled ZZZ Ink-Core Space-Cut Tears (RGB Split)
    const cutGeo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < MAX_CUTLINES; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: ZZZ_CUTLINE_VERT,
        fragmentShader: ZZZ_CUTLINE_FRAG,
        uniforms: {
          uProgress: { value: 0 },
          uColorCore: { value: new THREE.Color(0xffffff) },
          uColorEdge: { value: new THREE.Color(0x22e5ff) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(cutGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.cutLines.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.24,
        baseLength: 5.5,
        baseWidth: 0.36,
      });
    }

    // 9. Pooled Single-Draw-Call ZZZ Hollow Poly-Shards, Ink Flecks & Cross-Ticks
    const shardGeo = new THREE.PlaneGeometry(0.24, 0.24);
    const shardColors = new Float32Array(MAX_SHARDS * 3);
    const shardShapes = new Float32Array(MAX_SHARDS);
    const shardAlphas = new Float32Array(MAX_SHARDS);
    this.shardColorAttr = new THREE.InstancedBufferAttribute(shardColors, 3);
    this.shardShapeAttr = new THREE.InstancedBufferAttribute(shardShapes, 1);
    this.shardAlphaAttr = new THREE.InstancedBufferAttribute(shardAlphas, 1);
    this.shardColorAttr.setUsage(THREE.DynamicDrawUsage);
    this.shardShapeAttr.setUsage(THREE.DynamicDrawUsage);
    this.shardAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    shardGeo.setAttribute('aColor', this.shardColorAttr);
    shardGeo.setAttribute('aShape', this.shardShapeAttr);
    shardGeo.setAttribute('aAlpha', this.shardAlphaAttr);

    const shardMat = new THREE.ShaderMaterial({
      vertexShader: ZZZ_SHARD_VERT,
      fragmentShader: ZZZ_SHARD_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    });
    this.shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS);
    this.shardMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shardMesh.frustumCulled = false;

    for (let i = 0; i < MAX_SHARDS; i++) {
      this.shards.push({
        active: false,
        shapeKind: 0,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        swayPhase: Math.random() * Math.PI * 2,
        age: 0,
        life: 0.8,
        scale: 0,
        gravity: 2.0,
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.shardMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.group.add(this.shardMesh);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.group.visible = enabled;
    if (!enabled) {
      this.clear();
    }
  }

  emitBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    opts?: { speed?: number; spreadY?: number; scale?: number; life?: number; gravity?: number },
  ): void {
    if (!this.enabled) return;
    const speed = opts?.speed ?? 10.5;
    const spreadY = opts?.spreadY ?? 6;
    const scale = opts?.scale ?? 1;
    const life = opts?.life ?? 0.32;
    const gravity = opts?.gravity ?? 16;

    for (let i = 0; i < count; i++) {
      const idx = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const p = this.particles[idx];
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.85);
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.22;
      p.y = y + (Math.random() - 0.5) * 0.22;
      p.z = z + (Math.random() - 0.5) * 0.22;
      p.vx = Math.cos(ang) * spd;
      p.vy = (Math.random() * 0.85 + 0.15) * spreadY;
      p.vz = Math.sin(ang) * spd;
      p.age = 0;
      p.life = life * (0.65 + Math.random() * 0.6);
      p.scale = scale * (0.65 + Math.random() * 0.65);
      p.gravity = gravity;

      // High-contrast ZZZ spark mix: 35% blinding white, 15% dark ink fleck, 50% neon attribute
      if (i % 5 === 0) {
        this.scratchColor.setHex(0x0b0f1c);
      } else if (i % 3 === 0) {
        this.scratchColor.setHex(0xffffff);
      } else {
        this.scratchColor.setHex(colorHex);
      }
      this.particleMesh.setColorAt(idx, this.scratchColor);
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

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
      dualLayer?: boolean;
      auraHex?: number;
    },
  ): void {
    if (!this.enabled) return;
    const spawnOne = (
      scaleMul: number,
      extraTiltZ: number,
      extraTiltX: number,
      lifeMul: number,
      auraOverride?: number,
    ) => {
      const slot = this.slashes[this.slashCursor];
      this.slashCursor = (this.slashCursor + 1) % MAX_SLASHES;

      slot.active = true;
      slot.age = 0;
      slot.life = (opts?.life ?? 0.22) * lifeMul;
      slot.baseScale = (opts?.scale ?? 1.25) * scaleMul;
      slot.spinSpeed = (opts?.spinSpeed ?? 6.2) * (opts?.reverse ? -1 : 1);
      slot.reverse = Boolean(opts?.reverse);

      slot.mat.uniforms.uProgress.value = 0.16;
      slot.mat.uniforms.uDissolve.value = -0.18;
      slot.mat.uniforms.uReverse.value = slot.reverse ? 1.0 : 0.0;
      slot.mat.uniforms.uFrame.value = 0;
      slot.mat.uniforms.uColorCore.value.setHex(0xffffff);
      slot.mat.uniforms.uColorEdge.value.setHex(colorHex);
      slot.mat.uniforms.uColorAura.value.setHex(auraOverride ?? opts?.auraHex ?? 0x1638b8);

      slot.mesh.visible = true;
      slot.mesh.position.set(x, y, z);
      slot.mesh.rotation.order = 'YXZ';
      slot.mesh.rotation.set(
        (opts?.tiltX ?? 0) + extraTiltX,
        yaw + (slot.reverse ? 0.35 : -0.35),
        (opts?.tiltZ ?? 0) + extraTiltZ,
      );
      slot.mesh.scale.setScalar(slot.baseScale);
    };

    spawnOne(1.0, 0, 0, 1.0);
    if (opts?.dualLayer) {
      spawnOne(0.9, 0.14, 0.07, 0.9, 0x0e1c4a);
    }
  }

  spawnHitImpact(x: number, y: number, z: number, colorHex: number, scale = 1.15): void {
    if (!this.enabled) return;
    const slot = this.impacts[this.impactCursor];
    this.impactCursor = (this.impactCursor + 1) % MAX_IMPACTS;

    slot.active = true;
    slot.age = 0;
    slot.life = 0.16;
    slot.baseScale = scale;
    slot.rollAngle = Math.random() * Math.PI;
    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uColorCore.value.setHex(0xffffff);
    slot.mat.uniforms.uColorEdge.value.setHex(colorHex);
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(scale * 0.8);
  }

  spawnTelegraphGlint(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    scale = 1.15,
    life = 0.36,
  ): void {
    if (!this.enabled) return;
    const slot = this.telegraphGlints[this.telegraphGlintCursor];
    this.telegraphGlintCursor = (this.telegraphGlintCursor + 1) % MAX_TELEGRAPH_GLINTS;

    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.baseScale = scale;
    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uColorEdge.value.setHex(colorHex);
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(scale);
  }

  spawnLightningArc(
    start: THREE.Vector3,
    end: THREE.Vector3,
    colorHex: number,
    opts?: { life?: number; width?: number; jaggedness?: number },
  ): void {
    if (!this.enabled) return;
    const slot = this.lightningBolts[this.lightningCursor];
    this.lightningCursor = (this.lightningCursor + 1) % MAX_LIGHTNING;

    slot.active = true;
    slot.age = 0;
    slot.life = opts?.life ?? 0.18;
    slot.jitterTimer = 0;
    slot.start.copy(start);
    slot.end.copy(end);
    slot.width = opts?.width ?? 0.08;
    slot.jaggedness = opts?.jaggedness ?? 0.36;
    slot.mat.color.setHex(colorHex).lerp(new THREE.Color(0xffffff), 0.4);
    slot.mat.opacity = 0.96;
    slot.mesh.visible = true;

    this.rebuildLightningGeometry(slot);
  }

  private rebuildLightningGeometry(slot: LightningSlot): void {
    this.scratchDir.subVectors(slot.end, slot.start);
    const len = Math.max(0.05, this.scratchDir.length());
    this.scratchDir.divideScalar(len);

    if (Math.abs(this.scratchDir.y) > 0.92) {
      this.scratchSide.set(1, 0, 0);
    } else {
      this.scratchSide.crossVectors(this.scratchDir, this.scratchUp).normalize();
    }
    const orthoB = this.scratchVecB.crossVectors(this.scratchDir, this.scratchSide).normalize();

    const arr = slot.posAttr.array as Float32Array;
    for (let i = 0; i <= LIGHTNING_SEGMENTS; i++) {
      const t = i / LIGHTNING_SEGMENTS;
      const env = Math.sin(t * Math.PI);
      const jA = (Math.random() - 0.5) * 2 * slot.jaggedness * env;
      const jB = (Math.random() - 0.5) * 2 * slot.jaggedness * env;
      const halfW = slot.width * (0.45 + 0.55 * env);

      this.scratchVecA
        .lerpVectors(slot.start, slot.end, t)
        .addScaledVector(this.scratchSide, jA)
        .addScaledVector(orthoB, jB);

      const idx = i * 6;
      arr[idx] = this.scratchVecA.x - this.scratchSide.x * halfW;
      arr[idx + 1] = this.scratchVecA.y - this.scratchSide.y * halfW;
      arr[idx + 2] = this.scratchVecA.z - this.scratchSide.z * halfW;
      arr[idx + 3] = this.scratchVecA.x + this.scratchSide.x * halfW;
      arr[idx + 4] = this.scratchVecA.y + this.scratchSide.y * halfW;
      arr[idx + 5] = this.scratchVecA.z + this.scratchSide.z * halfW;
    }
    slot.posAttr.needsUpdate = true;
  }

  pushBladeTrail(hiltWorld: THREE.Vector3, tipWorld: THREE.Vector3, colorHex: number): void {
    if (!this.enabled) return;
    this.trailMat.uniforms.uColorEdge.value.setHex(colorHex);
    this.trailSamples.push({
      hilt: hiltWorld.clone(),
      tip: tipWorld.clone(),
      age: 0,
      life: 0.16,
    });
    if (this.trailSamples.length > MAX_TRAIL_SAMPLES) {
      this.trailSamples.shift();
    }
  }

  clearBladeTrail(): void {
    this.trailSamples.length = 0;
    this.trailMesh.visible = false;
  }

  spawnShockwave(
    x: number,
    y: number,
    z: number,
    startScale: number,
    endScale: number,
    colorHex: number,
    life = 0.34,
  ): void {
    if (!this.enabled) return;
    const slot = this.rings[this.ringCursor];
    this.ringCursor = (this.ringCursor + 1) % MAX_RINGS;

    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uColorCore.value.setHex(0xffffff);
    slot.mat.uniforms.uColorEdge.value.setHex(colorHex);
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    slot.mesh.quaternion.identity();
    slot.mesh.scale.setScalar(startScale);
  }

  /**
   * Spawns a vertical wall-aligned shockwave crater + inward concrete/ether spark spray
   * for Combat Gods high-velocity wall-bounce impacts.
   */
  spawnWallShockwave(
    x: number,
    y: number,
    z: number,
    normalX: number,
    normalZ: number,
    colorHex: number,
    scale = 2.4,
  ): void {
    if (!this.enabled) return;
    this.scratchDir.set(normalX, 0.04, normalZ);
    if (this.scratchDir.lengthSq() < 1e-5) {
      this.scratchDir.set(0, 0, 1);
    } else {
      this.scratchDir.normalize();
    }

    // Dual concentric wall shockwaves (fast hot inner ring + wide crater outer ring)
    for (let k = 0; k < 2; k++) {
      const slot = this.rings[this.ringCursor];
      this.ringCursor = (this.ringCursor + 1) % MAX_RINGS;

      slot.active = true;
      slot.age = 0;
      slot.life = k === 0 ? 0.22 : 0.36;
      slot.startScale = (k === 0 ? 0.24 : 0.44) * scale;
      slot.endScale = (k === 0 ? 1.15 : 1.85) * scale;
      slot.mat.uniforms.uProgress.value = 0;
      slot.mat.uniforms.uColorCore.value.setHex(0xffffff);
      slot.mat.uniforms.uColorEdge.value.setHex(k === 0 ? 0xffe838 : colorHex);
      slot.mesh.visible = true;
      slot.mesh.position.set(
        x + this.scratchDir.x * (0.12 + k * 0.14),
        y,
        z + this.scratchDir.z * (0.12 + k * 0.14),
      );
      slot.mesh.quaternion.setFromUnitVectors(this.scratchUp, this.scratchDir);
      slot.mesh.scale.setScalar(slot.startScale);
    }

    // High-velocity debris & sparks blasting inward off the arena wall
    for (let i = 0; i < 24; i++) {
      const idx = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const p = this.particles[idx];
      const spread = (Math.random() - 0.5) * 1.45;
      const cosS = Math.cos(spread);
      const sinS = Math.sin(spread);
      const dirX = this.scratchDir.x * cosS - this.scratchDir.z * sinS;
      const dirZ = this.scratchDir.x * sinS + this.scratchDir.z * cosS;
      const spd = 9 + Math.random() * 14;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.45;
      p.y = y + (Math.random() - 0.5) * 0.65;
      p.z = z + (Math.random() - 0.5) * 0.45;
      p.vx = dirX * spd;
      p.vy = 2.0 + Math.random() * 7.5;
      p.vz = dirZ * spd;
      p.age = 0;
      p.life = 0.26 + Math.random() * 0.26;
      p.scale = 0.9 + Math.random() * 0.8;
      p.gravity = 19;
      this.scratchColor.setHex(i % 4 === 0 ? 0xffffff : i % 3 === 0 ? 0xffe838 : colorHex);
      this.particleMesh.setColorAt(idx, this.scratchColor);
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  /**
   * Spawns a crisp directional sonic air-pressure ring perpendicular to a martial punch/kick
   * or dash-cancel snap vector (signature Combat Gods visual punctuation).
   */
  spawnKineticPunchRing(
    x: number,
    y: number,
    z: number,
    yaw: number,
    colorHex: number,
    scale = 1.0,
    life = 0.14,
  ): void {
    if (!this.enabled) return;
    const slot = this.rings[this.ringCursor];
    this.ringCursor = (this.ringCursor + 1) % MAX_RINGS;

    this.scratchDir.set(Math.sin(yaw), 0.08, Math.cos(yaw)).normalize();
    slot.active = true;
    slot.age = 0;
    slot.life = Math.min(life, 0.16);
    slot.startScale = 0.16 * scale;
    slot.endScale = 0.84 * scale;
    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uColorCore.value.setHex(0xffffff);
    slot.mat.uniforms.uColorEdge.value.setHex(colorHex);
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    slot.mesh.quaternion.setFromUnitVectors(this.scratchUp, this.scratchDir);
    slot.mesh.scale.setScalar(slot.startScale);
  }

  update(dt: number, cameraQuaternion?: THREE.Quaternion): void {
    if (!this.enabled) return;
    this.elapsedTime += dt;

    // 1. Velocity-aligned angular splinter sparks
    let anyParticleDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticleDirty = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.0001);
        this.dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.05) {
        p.y = 0.05;
        p.vy *= -0.45;
        p.vx *= 0.72;
        p.vz *= 0.72;
      }

      const t = 1 - p.age / p.life;
      const spd = Math.hypot(p.vx, p.vy, p.vz);
      this.dummy.position.set(p.x, p.y, p.z);
      if (spd > 0.2) {
        this.dummy.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
      }
      const stretch = Math.min(2.6, 0.8 + spd * 0.16);
      const s = Math.max(0.001, p.scale * t);
      this.dummy.scale.set(s, s, s * stretch);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (anyParticleDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. ZZZ Graphic Inked Crescent Slashes
    for (let i = 0; i < MAX_SLASHES; i++) {
      const s = this.slashes[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const p = s.age / s.life;
      const sweepEase = 1 - Math.pow(1 - Math.min(1, p * 1.65), 3);
      s.mat.uniforms.uTime.value = this.elapsedTime;
      s.mat.uniforms.uProgress.value = THREE.MathUtils.lerp(0.14, 1.34, sweepEase);
      s.mat.uniforms.uDissolve.value = THREE.MathUtils.lerp(-0.22, 1.06, Math.pow(p, 1.1));
      s.mat.uniforms.uFrame.value = Math.floor(Math.min(0.9999, Math.max(0, p)) * 8);
      s.mesh.rotation.y += s.spinSpeed * 0.35 * dt;
      s.mesh.scale.setScalar(s.baseScale * (0.88 + sweepEase * 0.28));
    }

    // 3. ZZZ Stencil-Segmented Graphic Shockwaves
    for (let i = 0; i < MAX_RINGS; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const p = r.age / r.life;
      const eased = 1 - Math.pow(1 - p, 2.4);
      const scale = THREE.MathUtils.lerp(r.startScale, r.endScale, eased);
      r.mesh.scale.setScalar(scale);
      r.mat.uniforms.uTime.value = this.elapsedTime;
      r.mat.uniforms.uProgress.value = p;
    }

    // 4. Camera-facing ZZZ Asymmetric 4-Point Cross-Star Impacts
    for (let i = 0; i < MAX_IMPACTS; i++) {
      const imp = this.impacts[i];
      if (!imp.active) continue;
      imp.age += dt;
      if (imp.age >= imp.life) {
        imp.active = false;
        imp.mesh.visible = false;
        continue;
      }
      const p = imp.age / imp.life;
      imp.mat.uniforms.uProgress.value = p;
      const pop = p < 0.2 ? 0.8 + (p / 0.2) * 0.65 : 1.45 - (p - 0.2) * 0.45;
      imp.mesh.scale.setScalar(imp.baseScale * pop);
      if (cameraQuaternion) {
        imp.mesh.quaternion.copy(cameraQuaternion);
        imp.mesh.rotateZ(imp.rollAngle);
      }
    }

    // 4b. ZZZ Enemy Telegraph Crosshair Glints
    for (let i = 0; i < MAX_TELEGRAPH_GLINTS; i++) {
      const gl = this.telegraphGlints[i];
      if (!gl.active) continue;
      gl.age += dt;
      if (gl.age >= gl.life) {
        gl.active = false;
        gl.mesh.visible = false;
        continue;
      }
      const p = gl.age / gl.life;
      gl.mat.uniforms.uProgress.value = p;
      gl.mesh.scale.setScalar(gl.baseScale * (p < 0.25 ? 0.75 + p * 1.6 : 1.15 - (p - 0.25) * 0.2));
      if (cameraQuaternion) {
        gl.mesh.quaternion.copy(cameraQuaternion);
      }
    }

    // 5. Jagged electric lightning arcs
    for (let i = 0; i < MAX_LIGHTNING; i++) {
      const bolt = this.lightningBolts[i];
      if (!bolt.active) continue;
      bolt.age += dt;
      if (bolt.age >= bolt.life) {
        bolt.active = false;
        bolt.mesh.visible = false;
        continue;
      }
      bolt.jitterTimer += dt;
      if (bolt.jitterTimer >= 0.042) {
        bolt.jitterTimer = 0;
        this.rebuildLightningGeometry(bolt);
      }
      const p = bolt.age / bolt.life;
      bolt.mat.opacity = (1 - p) * 0.95;
    }

    // 6. Dynamic ZZZ ink-bordered katana blade ribbon trail
    this.trailMat.uniforms.uTime.value = this.elapsedTime;
    for (let i = this.trailSamples.length - 1; i >= 0; i--) {
      this.trailSamples[i].age += dt;
      if (this.trailSamples[i].age >= this.trailSamples[i].life) {
        this.trailSamples.splice(i, 1);
      }
    }

    const n = this.trailSamples.length;
    if (n >= 2) {
      this.trailMesh.visible = true;
      const posArr = this.trailPosAttr.array as Float32Array;
      const uvArr = this.trailUvAttr.array as Float32Array;
      for (let i = 0; i < MAX_TRAIL_SAMPLES; i++) {
        const sample = this.trailSamples[Math.min(i, n - 1)];
        const u = n > 1 ? Math.min(i, n - 1) / (n - 1) : 1;
        const pIdx = i * 6;
        posArr[pIdx] = sample.hilt.x;
        posArr[pIdx + 1] = sample.hilt.y;
        posArr[pIdx + 2] = sample.hilt.z;
        posArr[pIdx + 3] = sample.tip.x;
        posArr[pIdx + 4] = sample.tip.y;
        posArr[pIdx + 5] = sample.tip.z;

        const uIdx = i * 4;
        uvArr[uIdx] = u;
        uvArr[uIdx + 1] = 0;
        uvArr[uIdx + 2] = u;
        uvArr[uIdx + 3] = 1;
      }
      this.trailPosAttr.needsUpdate = true;
      this.trailUvAttr.needsUpdate = true;
      this.trailGeo.setDrawRange(0, (n - 1) * 6);
    } else {
      this.trailMesh.visible = false;
    }

    // 7. ZZZ Vital-View Speed Chevron Wakes
    for (let i = 0; i < MAX_AFTERIMAGES; i++) {
      const a = this.afterimages[i];
      if (!a.active) continue;
      a.age += dt;
      if (a.age >= a.life) {
        a.active = false;
        a.group.visible = false;
        continue;
      }
      const p = a.age / a.life;
      a.mat.uniforms.uOpacity.value = Math.pow(1 - p, 1.35) * 0.85;
    }

    // 8. ZZZ Ink-Core Space-Cut Tears
    for (let i = 0; i < MAX_CUTLINES; i++) {
      const c = this.cutLines[i];
      if (!c.active) continue;
      c.age += dt;
      if (c.age >= c.life) {
        c.active = false;
        c.mesh.visible = false;
        continue;
      }
      const p = c.age / c.life;
      c.mat.uniforms.uProgress.value = p;
      const expand = Math.min(1, p * 5.0);
      const lenScale = c.baseLength * (0.45 + 0.68 * expand);
      const widthScale = c.baseWidth * (1.25 - p * 0.6);
      c.mesh.scale.set(lenScale, widthScale, 1);
    }

    // 9. ZZZ Hollow Poly-Shards, Comic Ink Flecks & Cross-Ticks
    let anyShardDirty = false;
    const alphaArr = this.shardAlphaAttr.array as Float32Array;
    for (let i = 0; i < MAX_SHARDS; i++) {
      const sh = this.shards[i];
      if (!sh.active) continue;
      anyShardDirty = true;
      sh.age += dt;
      if (sh.age >= sh.life) {
        sh.active = false;
        alphaArr[i] = 0;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.0001);
        this.dummy.updateMatrix();
        this.shardMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      const p = sh.age / sh.life;
      sh.vy -= sh.gravity * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.z += sh.vz * dt;
      sh.vx *= Math.exp(-3.4 * dt);
      sh.vz *= Math.exp(-3.4 * dt);

      if (sh.y < 0.08) {
        sh.y = 0.08;
        sh.vy = Math.abs(sh.vy) * 0.3;
      }

      this.dummy.position.set(sh.x, sh.y, sh.z);
      if (sh.shapeKind === 2 && cameraQuaternion) {
        this.dummy.quaternion.copy(cameraQuaternion);
        this.dummy.rotateZ(sh.rz);
      } else {
        sh.rx += sh.vrx * dt;
        sh.ry += sh.vry * dt;
        sh.rz += sh.vrz * dt;
        this.dummy.rotation.set(sh.rx, sh.ry, sh.rz);
      }

      const popIn = Math.min(1, p * 7.0);
      const fadeOut = 1 - Math.pow(p, 1.8);
      const s = Math.max(0.001, sh.scale * popIn * (0.4 + 0.6 * fadeOut));
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      this.shardMesh.setMatrixAt(i, this.dummy.matrix);
      alphaArr[i] = Math.min(1, popIn * fadeOut * 1.15);
    }
    if (anyShardDirty) {
      this.shardMesh.instanceMatrix.needsUpdate = true;
      this.shardAlphaAttr.needsUpdate = true;
    }
  }

  /**
   * Emits ZZZ Hollow Poly-Shards, Comic Ink Flecks, and Cross-Ticks.
   * Replaces old sakura/gacha petals cleanly.
   */
  spawnZzzShards(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    opts?: {
      speed?: number;
      spreadY?: number;
      radius?: number;
      scale?: number;
      life?: number;
      tickRatio?: number;
      inkRatio?: number;
      floatUp?: boolean;
    },
  ): void {
    if (!this.enabled) return;
    const speed = opts?.speed ?? 6.8;
    const spreadY = opts?.spreadY ?? 3.2;
    const radius = opts?.radius ?? 0.55;
    const scale = opts?.scale ?? 0.95;
    const life = opts?.life ?? 0.55;
    const tickRatio = opts?.tickRatio ?? 0.28;
    const inkRatio = opts?.inkRatio ?? 0.32;
    const floatUp = Boolean(opts?.floatUp);

    const colorArr = this.shardColorAttr.array as Float32Array;
    const shapeArr = this.shardShapeAttr.array as Float32Array;
    const alphaArr = this.shardAlphaAttr.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const idx = this.shardCursor;
      this.shardCursor = (this.shardCursor + 1) % MAX_SHARDS;
      const sh = this.shards[idx];

      const ang = Math.random() * Math.PI * 2;
      const rOff = Math.random() * radius;
      const roll = Math.random();
      const shapeKind = roll < tickRatio ? 2 : roll < tickRatio + inkRatio ? 1 : 0;

      sh.active = true;
      sh.shapeKind = shapeKind;
      sh.x = x + Math.cos(ang) * rOff;
      sh.y = y + (Math.random() - 0.35) * 0.65;
      sh.z = z + Math.sin(ang) * rOff;

      const spd = speed * (0.45 + Math.random() * 0.85);
      sh.vx = Math.cos(ang) * spd;
      sh.vy = floatUp
        ? 0.55 + Math.random() * 0.75
        : (Math.random() * 0.8 + 0.15) * spreadY;
      sh.vz = Math.sin(ang) * spd;

      sh.rx = Math.random() * Math.PI * 2;
      sh.ry = Math.random() * Math.PI * 2;
      sh.rz = Math.random() * Math.PI * 2;
      sh.vrx = (Math.random() - 0.5) * 11.0;
      sh.vry = (Math.random() - 0.5) * 11.0;
      sh.vrz = (Math.random() - 0.5) * 9.0;
      sh.swayPhase = Math.random() * Math.PI * 2;
      sh.age = 0;
      sh.life = life * (0.7 + Math.random() * 0.55);
      sh.scale = scale * (shapeKind === 2 ? 0.9 + Math.random() * 0.5 : 0.7 + Math.random() * 0.55);
      sh.gravity = floatUp ? -0.25 : 4.5;

      // High-contrast ZZZ palette: attribute neon + blinding cyan/gold accent + comic ink fleck
      if (shapeKind === 1) {
        this.scratchColor.setHex(0x13192e).lerp(new THREE.Color(colorHex), 0.35);
      } else if (shapeKind === 2 && i % 2 === 0) {
        this.scratchColor.setHex(0xffe838);
      } else {
        this.scratchColor.setHex(colorHex);
      }
      colorArr[idx * 3] = this.scratchColor.r;
      colorArr[idx * 3 + 1] = this.scratchColor.g;
      colorArr[idx * 3 + 2] = this.scratchColor.b;
      shapeArr[idx] = shapeKind;
      alphaArr[idx] = 1.0;
    }

    this.shardColorAttr.needsUpdate = true;
    this.shardShapeAttr.needsUpdate = true;
    this.shardAlphaAttr.needsUpdate = true;
  }

  spawnAfterimage(
    x: number,
    y: number,
    z: number,
    yaw: number,
    colorHex: number,
    life = 0.24,
  ): void {
    if (!this.enabled) return;
    const slot = this.afterimages[this.afterimageCursor];
    this.afterimageCursor = (this.afterimageCursor + 1) % MAX_AFTERIMAGES;

    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.mat.uniforms.uColor.value.setHex(colorHex);
    slot.mat.uniforms.uOpacity.value = 0.85;
    slot.group.visible = true;
    slot.group.position.set(x, y, z);
    slot.group.rotation.set(0, yaw, 0);
  }

  spawnCutLine(
    x: number,
    y: number,
    z: number,
    yaw: number,
    tiltZ: number,
    colorHex: number,
    opts?: { length?: number; width?: number; life?: number; pitchX?: number },
  ): void {
    if (!this.enabled) return;
    const slot = this.cutLines[this.cutLineCursor];
    this.cutLineCursor = (this.cutLineCursor + 1) % MAX_CUTLINES;

    slot.active = true;
    slot.age = 0;
    slot.life = opts?.life ?? 0.24;
    slot.baseLength = opts?.length ?? 5.6;
    slot.baseWidth = opts?.width ?? 0.34;
    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uColorCore.value.setHex(0xffffff);
    slot.mat.uniforms.uColorEdge.value.setHex(colorHex);

    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    slot.mesh.rotation.order = 'YXZ';
    slot.mesh.rotation.set(opts?.pitchX ?? -0.25, yaw, tiltZ);
    slot.mesh.scale.set(slot.baseLength * 0.45, slot.baseWidth, 1);
  }

  clear(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles[i].active = false;
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;

    for (const s of this.slashes) {
      s.active = false;
      s.mesh.visible = false;
    }
    for (const r of this.rings) {
      r.active = false;
      r.mesh.visible = false;
    }
    for (const imp of this.impacts) {
      imp.active = false;
      imp.mesh.visible = false;
    }
    for (const gl of this.telegraphGlints) {
      gl.active = false;
      gl.mesh.visible = false;
    }
    for (const bolt of this.lightningBolts) {
      bolt.active = false;
      bolt.mesh.visible = false;
    }
    for (const a of this.afterimages) {
      a.active = false;
      a.group.visible = false;
    }
    for (const c of this.cutLines) {
      c.active = false;
      c.mesh.visible = false;
    }
    const alphaArr = this.shardAlphaAttr.array as Float32Array;
    for (let i = 0; i < MAX_SHARDS; i++) {
      this.shards[i].active = false;
      alphaArr[i] = 0;
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.shardMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.shardMesh.instanceMatrix.needsUpdate = true;
    this.shardAlphaAttr.needsUpdate = true;
    this.clearBladeTrail();
  }

  dispose(): void {
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.shardMesh.geometry.dispose();
    (this.shardMesh.material as THREE.Material).dispose();
    if (this.slashes[0]) this.slashes[0].mesh.geometry.dispose();
    for (const s of this.slashes) s.mat.dispose();
    if (this.rings[0]) this.rings[0].mesh.geometry.dispose();
    for (const r of this.rings) r.mat.dispose();
    if (this.impacts[0]) this.impacts[0].mesh.geometry.dispose();
    for (const imp of this.impacts) imp.mat.dispose();
    if (this.telegraphGlints[0]) this.telegraphGlints[0].mesh.geometry.dispose();
    for (const gl of this.telegraphGlints) gl.mat.dispose();
    for (const bolt of this.lightningBolts) {
      bolt.geo.dispose();
      bolt.mat.dispose();
    }
    for (const a of this.afterimages) {
      a.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
      });
      a.mat.dispose();
    }
    if (this.cutLines[0]) this.cutLines[0].mesh.geometry.dispose();
    for (const c of this.cutLines) c.mat.dispose();
    this.trailGeo.dispose();
    this.trailMat.dispose();
  }
}
