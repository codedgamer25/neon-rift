import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ModelCatalog } from './modelCatalog';
import type { SectorConfig } from './types';

export interface ArenaBarrel {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  alive: boolean;
  respawnTimer: number;
}

export interface BuiltArena {
  group: THREE.Group;
  barrels: ArenaBarrel[];
  animatedProps: Array<{
    obj: THREE.Object3D;
    baseY: number;
    speed: number;
    phase: number;
    rotSpeed: number;
  }>;
  disposables: Array<{ dispose: () => void }>;
}

const ENV_ASSET_BASE = '/assets/models/environment/';
const envCache = new Map<string, Promise<THREE.Object3D | null>>();
const sharedEnvLoader = new GLTFLoader();

function loadEnvironmentGlb(filename: string): Promise<THREE.Object3D | null> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return Promise.resolve(null);
  }
  const existing = envCache.get(filename);
  if (existing) return existing;

  const p = new Promise<THREE.Object3D | null>((resolve) => {
    sharedEnvLoader.load(
      `${ENV_ASSET_BASE}${filename}`,
      (gltf) => {
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.receiveShadow = true;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if (m instanceof THREE.MeshStandardMaterial) {
                const nm = (m.name || '').toLowerCase();
                if (nm.includes('lantern')) {
                  m.emissiveIntensity = 1.6;
                } else if (nm.includes('vermilion')) {
                  m.color.setHex(0x8f1c14);
                  m.roughness = 0.78;
                } else if (nm.includes('blossom')) {
                  m.roughness = 0.94;
                  m.roughnessMap = null;
                  m.emissiveIntensity = 0.16;
                } else if (nm.includes('pine') || nm.includes('fern')) {
                  m.roughness = 0.96;
                  m.roughnessMap = null;
                } else if (nm.includes('bark') || nm.includes('stone')) {
                  m.roughness = 0.92;
                  m.roughnessMap = null;
                  if (nm.includes('stone')) m.emissiveIntensity = 0.2;
                }
              }
            });
          }
        });
        resolve(gltf.scene);
      },
      undefined,
      () => resolve(null),
    );
  });
  envCache.set(filename, p);
  return p;
}

function wrapAngle(a: number): number {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

function terrainHeight(x: number, z: number, radius: number): number {
  const r = Math.hypot(x, z);
  const edge = radius + 0.45;
  if (r <= edge) return 0;
  const t = Math.min(1, Math.max(0, (r - edge) / (125 - edge)));
  let baseRise = Math.pow(t, 1.24) * 14.0;
  const ang = Math.atan2(x, -z);
  const vistaGap = Math.exp(-Math.pow(ang / 0.36, 2));
  baseRise *= 1 - 0.55 * vistaGap;
  const s = Math.max(0, Math.min(1, (t - 0.03) / 0.35));
  const sm = s * s * (3 - 2 * s);
  const undul = (Math.sin(x * 0.092 + z * 0.068) * 1.15 + Math.cos(x * 0.052 - z * 0.105) * 0.9) * sm;
  return Math.max(-0.02, baseRise + undul);
}

interface ForestMood {
  grassInner: number;
  grassOuter: number;
  foothillColor: number;
  mountainColor: number;
  beamColor: number;
  beamOpacity: number;
  fireflyColor: number;
  petalColor: number;
  lanternColor: number;
  stoneBase: string;
  stoneAlt: string;
  mossColor: string;
  seamColor: string;
  curbColor: number;
}

function getForestMood(sectorId: SectorConfig['id']): ForestMood {
  switch (sectorId) {
    case 'neon_city':
      return {
        grassInner: 0x0e2414,
        grassOuter: 0x091810,
        foothillColor: 0x132826,
        mountainColor: 0x1c363b,
        beamColor: 0xadefd9,
        beamOpacity: 0.10,
        fireflyColor: 0x8effd6,
        petalColor: 0x94ebba,
        lanternColor: 0xffc770,
        stoneBase: '#3a403d',
        stoneAlt: '#323836',
        mossColor: '#1b3822',
        seamColor: '#101d14',
        curbColor: 0x2f3833,
      };
    case 'reactor':
      return {
        grassInner: 0x26260e,
        grassOuter: 0x1d170b,
        foothillColor: 0x2f1f1c,
        mountainColor: 0x402c33,
        beamColor: 0xffb866,
        beamOpacity: 0.13,
        fireflyColor: 0xffcc5c,
        petalColor: 0xfa6b2e,
        lanternColor: 0xffad57,
        stoneBase: '#453b33',
        stoneAlt: '#3c342e',
        mossColor: '#363616',
        seamColor: '#19140e',
        curbColor: 0x3d3329,
      };
    case 'sky_tower':
      return {
        grassInner: 0x0c1c19,
        grassOuter: 0x081219,
        foothillColor: 0x151a30,
        mountainColor: 0x212647,
        beamColor: 0xb3c7ff,
        beamOpacity: 0.10,
        fireflyColor: 0xcce0ff,
        petalColor: 0xdcbdff,
        lanternColor: 0xffc77a,
        stoneBase: '#353842',
        stoneAlt: '#2e313b',
        mossColor: '#172b28',
        seamColor: '#12151c',
        curbColor: 0x2e313d,
      };
    default:
      return {
        grassInner: 0x10260d,
        grassOuter: 0x0a190b,
        foothillColor: 0x1c2e24,
        mountainColor: 0x2e4257,
        beamColor: 0xffdb8f,
        beamOpacity: 0.11,
        fireflyColor: 0xffe075,
        petalColor: 0xffb3c7,
        lanternColor: 0xffb85c,
        stoneBase: '#47433c',
        stoneAlt: '#3d3a33',
        mossColor: '#203b17',
        seamColor: '#131d10',
        curbColor: 0x383b30,
      };
  }
}

function createFloorTextures(
  mood: ForestMood,
  maxAnisotropy: number,
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  ctx.fillStyle = mood.stoneBase;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#c4c4c4';
  rctx.fillRect(0, 0, size, size);

  // Staggered weathered ashlar courtyard flagstones
  const rows = 4;
  const cols = 4;
  const tileH = size / rows;
  const tileW = size / cols;
  for (let r = 0; r < rows; r++) {
    const offX = (r % 2) * (tileW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const tx = c * tileW + offX;
      const ty = r * tileH;
      const pick = ((r * 7 + c * 13 + 30) % 3);
      ctx.fillStyle = pick === 0 ? mood.stoneBase : pick === 1 ? mood.stoneAlt : '#4d4c45';
      ctx.fillRect(tx + 4, ty + 4, tileW - 8, tileH - 8);

      // Subtle warm sunlight / weathering tint variation
      ctx.fillStyle = pick === 2 ? 'rgba(255,244,218,0.06)' : 'rgba(18,26,14,0.07)';
      ctx.fillRect(tx + 4, ty + 4, tileW - 8, tileH - 8);

      bctx.fillStyle = pick === 0 ? '#969696' : '#858585';
      bctx.fillRect(tx + 4, ty + 4, tileW - 8, tileH - 8);
    }
  }

  // Mossy stone seams
  ctx.strokeStyle = mood.seamColor;
  ctx.lineWidth = 7;
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 8;
  rctx.strokeStyle = '#e0e0e0';
  rctx.lineWidth = 8;
  for (let r = 0; r <= rows; r++) {
    const py = r * tileH;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(size, py);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, py);
    bctx.lineTo(size, py);
    bctx.stroke();
    rctx.beginPath();
    rctx.moveTo(0, py);
    rctx.lineTo(size, py);
    rctx.stroke();
  }
  for (let r = 0; r < rows; r++) {
    const offX = (r % 2) * (tileW * 0.5);
    const py = r * tileH;
    for (let c = 0; c <= cols; c++) {
      const px = (c * tileW + offX) % size;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py + tileH);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(px, py);
      bctx.lineTo(px, py + tileH);
      bctx.stroke();
      rctx.beginPath();
      rctx.moveTo(px, py);
      rctx.lineTo(px, py + tileH);
      rctx.stroke();
    }
  }

  // Velvet moss tufts creeping into seams and corners
  ctx.fillStyle = mood.mossColor;
  for (let m = 0; m < 44; m++) {
    const row = m % rows;
    const mx = ((m * 113 + 29) % size);
    const my = row * tileH + ((m % 2 === 0 ? 1 : -1) * ((m * 7) % 10));
    const mr = 7 + (m % 4) * 5;
    ctx.globalAlpha = 0.35 + (m % 3) * 0.14;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    rctx.globalAlpha = 0.5;
    rctx.fillStyle = '#ececec';
    rctx.beginPath();
    rctx.arc(mx, my, mr, 0, Math.PI * 2);
    rctx.fill();
  }
  ctx.globalAlpha = 1;
  rctx.globalAlpha = 1;

  // Fine mineral grain
  for (let i = 0; i < 1600; i++) {
    const x = (i * 97) % size;
    const y = (i * 193) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,230,0.03)' : 'rgba(10,16,10,0.05)';
    ctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#707070';
    bctx.fillRect(x, y, 2, 2);
  }

  // Gentle damp specular patches
  for (let p = 0; p < 8; p++) {
    const px = ((p * 157 + 53) % (size - 90)) + 45;
    const py = ((p * 233 + 61) % (size - 90)) + 45;
    const pr = 26 + (p % 3) * 18;
    const grad = rctx.createRadialGradient(px, py, pr * 0.15, px, py, pr);
    grad.addColorStop(0, '#4d4d4d');
    grad.addColorStop(1, 'rgba(196,196,196,0)');
    rctx.fillStyle = grad;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 6);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 6);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function buildSkyDome(skyTopHex: number, skyHorizonHex: number, groundHex: number): {
  mesh: THREE.Mesh;
  disposables: Array<{ dispose: () => void }>;
} {
  const geo = new THREE.SphereGeometry(180, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(skyTopHex) },
      uHorizon: { value: new THREE.Color(skyHorizonHex) },
      uGround: { value: new THREE.Color(groundHex) },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      varying vec3 vWorldDir;
      void main() {
        float h = vWorldDir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizon, uGround, pow(clamp(-h, 0.0, 1.0), 0.45));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return { mesh, disposables: [geo, mat] };
}

function buildHillsideSkirt(radius: number, innerHex: number, outerHex: number): {
  mesh: THREE.Mesh;
  disposables: Array<{ dispose: () => void }>;
} {
  const rings = 22;
  const segs = 72;
  const rStart = radius + 0.45;
  const rEnd = 125;

  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cInner = new THREE.Color(innerHex);
  const cOuter = new THREE.Color(outerHex);
  const tmp = new THREE.Color();

  for (let ri = 0; ri <= rings; ri++) {
    const rt = ri / rings;
    const r = rStart + (rEnd - rStart) * Math.pow(rt, 1.35);
    tmp.copy(cInner).lerp(cOuter, rt);
    for (let si = 0; si <= segs; si++) {
      const ang = (si / segs) * Math.PI * 2;
      const x = Math.sin(ang) * r;
      const z = Math.cos(ang) * r;
      const y = terrainHeight(x, z, radius) - (ri === 0 ? 0.025 : 0);
      positions.push(x, y, z);

      const shade = 1 - 0.1 * (0.5 + 0.5 * Math.sin(x * 0.14) * Math.cos(z * 0.14));
      colors.push(tmp.r * shade, tmp.g * shade, tmp.b * shade);
    }
  }

  const stride = segs + 1;
  for (let ri = 0; ri < rings; ri++) {
    for (let si = 0; si < segs; si++) {
      const a = ri * stride + si;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1.0,
    metalness: 0,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, disposables: [geo, mat] };
}

function buildMountainRidge(
  rBase: number,
  yBase: number,
  minH: number,
  ampH: number,
  phase: number,
  baseHex: number,
  hazeHex: number,
  hazeMix: number,
): {
  mesh: THREE.Mesh;
  disposables: Array<{ dispose: () => void }>;
} {
  const segs = 96;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const cBot = new THREE.Color(baseHex).lerp(new THREE.Color(hazeHex), hazeMix * 0.55);
  const cTop = new THREE.Color(baseHex).lerp(new THREE.Color(hazeHex), hazeMix);

  for (let i = 0; i <= segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const rWave = rBase + 5 * Math.sin(ang * 4 + phase) + 3 * Math.cos(ang * 9 - phase);
    let h =
      minH +
      ampH *
        (0.48 * (0.5 + 0.5 * Math.sin(ang * 3 + phase)) +
          0.3 * (0.5 + 0.5 * Math.sin(ang * 7 + phase * 1.7)) +
          0.22 * (0.5 + 0.5 * Math.cos(ang * 12 - phase * 0.8)));
    const angBack = Math.abs(wrapAngle(ang - Math.PI));
    if (angBack < 0.5) {
      const s = angBack / 0.5;
      const sm = s * s * (3 - 2 * s);
      h *= 0.58 + 0.42 * sm;
    }

    positions.push(
      Math.sin(ang) * (rWave - 3), yBase, Math.cos(ang) * (rWave - 3),
      Math.sin(ang) * rWave, yBase + h, Math.cos(ang) * rWave,
    );
    colors.push(
      cBot.r, cBot.g, cBot.b,
      cTop.r, cTop.g, cTop.b,
    );
  }

  for (let i = 0; i < segs; i++) {
    const b0 = i * 2;
    const t0 = b0 + 1;
    const b1 = b0 + 2;
    const t1 = b0 + 3;
    indices.push(b0, b1, t1, b0, t1, t0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1.0,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  return { mesh: new THREE.Mesh(geo, mat), disposables: [geo, mat] };
}

function buildSunbeams(radius: number, colorHex: number, opacity: number): {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        float vFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
        float hEdge = smoothstep(0.0, 0.34, vUv.x) * (1.0 - smoothstep(0.66, 1.0, vUv.x));
        float fres = pow(abs(vNormalView.z), 1.25);
        float a = vFade * hEdge * fres * uOpacity;
        if (a < 0.005) discard;
        gl_FragColor = vec4(uColor * (0.9 + 0.25 * vUv.y), clamp(a, 0.0, 0.30));
      }
    `,
  });

  const disposables: Array<{ dispose: () => void }> = [mat];
  const specs: Array<{ pos: [number, number, number]; rot: [number, number, number]; size: [number, number] }> = [
    { pos: [-5.5, 9.5, -radius * 0.72], rot: [-0.21, 0.38, -0.42], size: [6.5, 22] },
    { pos: [1.2, 10.2, -radius * 0.85], rot: [-0.18, -0.24, -0.42], size: [8.0, 24] },
    { pos: [7.4, 9.2, -radius * 0.42], rot: [-0.24, 0.58, -0.42], size: [5.8, 21] },
    { pos: [-8.2, 8.8, 1.5], rot: [-0.14, 0.20, -0.42], size: [5.4, 20] },
    { pos: [4.5, 9.6, 3.8], rot: [-0.20, -0.45, -0.42], size: [6.2, 21] },
  ];

  specs.forEach((sp) => {
    const geo = new THREE.PlaneGeometry(sp.size[0], sp.size[1]);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
    mesh.rotation.set(sp.rot[0], sp.rot[1], sp.rot[2]);
    group.add(mesh);
  });

  return { group, disposables };
}

function buildAmbientParticles(
  radius: number,
  fireflyHex: number,
  petalHex: number,
): {
  fireflies: THREE.Points;
  petals: THREE.Points;
  disposables: Array<{ dispose: () => void }>;
} {
  const mkCloud = (count: number, minY: number, maxY: number, size: number, colorHex: number, seed: number) => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (((i * 73 + seed * 19) % 360) / 360) * Math.PI * 2;
      const r = (((i * 41 + seed * 7) % 100) / 100) * radius * 1.15;
      pos[i * 3] = Math.sin(a) * r;
      pos[i * 3 + 1] = minY + (((i * 29 + seed * 13) % 100) / 100) * (maxY - minY);
      pos[i * 3 + 2] = Math.cos(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      size,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { points: new THREE.Points(geo, mat), geo, mat };
  };

  const ff = mkCloud(56, 0.7, 5.2, 0.16, fireflyHex, 3);
  const pt = mkCloud(48, 1.4, 8.8, 0.22, petalHex, 11);
  pt.mat.blending = THREE.NormalBlending;
  pt.mat.opacity = 0.72;

  return {
    fireflies: ff.points,
    petals: pt.points,
    disposables: [ff.geo, ff.mat, pt.geo, pt.mat],
  };
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function populateForestPropsAsync(
  targetGroup: THREE.Group,
  radius: number,
  mood: ForestMood,
  isSoftwareGl: boolean,
  isCancelled: () => boolean,
): void {
  Promise.all([
    loadEnvironmentGlb('forest_shrine_arch.glb'),
    loadEnvironmentGlb('forest_blossom_tree.glb'),
    loadEnvironmentGlb('forest_stone_lantern.glb'),
    loadEnvironmentGlb('forest_ruin_pillar.glb'),
    loadEnvironmentGlb('forest_cedar_tree.glb'),
    loadEnvironmentGlb('forest_moss_boulder.glb'),
    loadEnvironmentGlb('forest_fern_cluster.glb'),
  ]).then(([shrine, blossom, lantern, pillar, cedar, boulder, fern]) => {
    if (isCancelled()) return;

    const place = (
      proto: THREE.Object3D | null,
      x: number,
      y: number,
      z: number,
      rotY: number,
      sx: number,
      sy = sx,
      sz = sx,
      rotZ = 0,
    ) => {
      if (!proto) return;
      const clone = proto.clone(true);
      clone.position.set(x, y, z);
      clone.rotation.set(0, rotY, rotZ);
      clone.scale.set(sx, sy, sz);
      targetGroup.add(clone);
    };

    // Hero torii shrine arch straight ahead (-Z) facing the player spawn
    place(shrine, 0, -0.05, -(radius + 0.9), 0, 1.24);

    // 4 flanking blossom trees framing the clearing
    const blossoms: Array<[number, number, number, number]> = [
      [-radius - 3.0, -radius * 0.56, 0.45, 1.15],
      [radius + 3.0, -radius * 0.56, -0.62, 1.1],
      [-radius - 4.4, radius * 0.34, 1.25, 1.0],
      [radius + 4.4, radius * 0.34, -1.35, 1.06],
    ];
    for (const [bx, bz, rot, sc] of blossoms) {
      place(blossom, bx, terrainHeight(bx, bz, radius) - 0.16, bz, rot, sc);
    }

    // 6 stone lanterns with warm lantern light pools
    const lanternAngles = [-32, 32, -92, 92, -148, 148];
    const lanternR = radius + 0.35;
    lanternAngles.forEach((deg, idx) => {
      const ang = (deg * Math.PI) / 180;
      const lx = Math.sin(ang) * lanternR;
      const lz = -Math.cos(ang) * lanternR;
      const ly = terrainHeight(lx, lz, radius) - 0.04;
      place(lantern, lx, ly, lz, -ang, 1.08);
      if (!isSoftwareGl && idx % 2 === 0) {
        const pt = new THREE.PointLight(mood.lanternColor, 2.2, 10, 1.5);
        pt.position.set(lx, ly + 1.85, lz);
        targetGroup.add(pt);
      }
    });

    // 6 weathered broken ruin pillars
    const pillarAngles = [-56, 56, -118, 118, -168, 168];
    pillarAngles.forEach((deg, i) => {
      const ang = (deg * Math.PI) / 180;
      const pr = radius + 2.8 + (i % 2) * 1.1;
      const px = Math.sin(ang) * pr;
      const pz = -Math.cos(ang) * pr;
      const py = terrainHeight(px, pz, radius) - 0.14;
      place(pillar, px, py, pz, i * 1.15, 0.95 + (i % 3) * 0.16, undefined, undefined, i % 2 === 0 ? 0.04 : -0.03);
    });

    const rng = seededRand(20261220);

    // 32 cedar trees in 3 rings (open vista gap directly behind -Z shrine arch)
    const cedarRings = [
      { count: 12, rMin: radius + 4.8, rMax: radius + 10.5, sMin: 0.92, sMax: 1.24, gap: 0.32 },
      { count: 11, rMin: radius + 12.0, rMax: radius + 22.0, sMin: 1.15, sMax: 1.55, gap: 0.28 },
      { count: 9, rMin: radius + 24.0, rMax: radius + 36.0, sMin: 1.35, sMax: 1.85, gap: 0 },
    ];
    for (const rd of cedarRings) {
      for (let i = 0; i < rd.count; i++) {
        const ang = (i / rd.count) * Math.PI * 2 + (rng() - 0.5) * 0.28;
        if (rd.gap > 0 && Math.abs(wrapAngle(ang)) < rd.gap) continue;
        const dist = rd.rMin + rng() * (rd.rMax - rd.rMin);
        const tx = Math.sin(ang) * dist;
        const tz = -Math.cos(ang) * dist;
        const ty = terrainHeight(tx, tz, radius) - 0.35;
        const sc = rd.sMin + rng() * (rd.sMax - rd.sMin);
        place(cedar, tx, ty, tz, rng() * Math.PI * 2, sc);
      }
    }

    // 18 moss boulders framing the clearing edge
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + (rng() - 0.5) * 0.32;
      if (Math.abs(wrapAngle(ang)) < 0.24) continue;
      const dist = radius + 1.1 + rng() * 16.5;
      const bx = Math.sin(ang) * dist;
      const bz = -Math.cos(ang) * dist;
      const by = terrainHeight(bx, bz, radius) - 0.18;
      const sc = 0.72 + rng() * 0.72;
      place(boulder, bx, by, bz, rng() * Math.PI * 2, sc * (0.9 + rng() * 0.3), sc * (0.8 + rng() * 0.3), sc);
    }

    // 32 fern clusters carpeting the stone rim and hillside edge
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2 + (rng() - 0.5) * 0.24;
      if (Math.abs(wrapAngle(ang)) < 0.16) continue;
      const dist = radius + 0.55 + rng() * 13.5;
      const fx = Math.sin(ang) * dist;
      const fz = -Math.cos(ang) * dist;
      const fy = terrainHeight(fx, fz, radius) - 0.06;
      const sc = 0.85 + rng() * 0.8;
      place(fern, fx, fy, fz, rng() * Math.PI * 2, sc);
    }
  });
}

export function buildSectorArena(
  sector: SectorConfig,
  catalog: ModelCatalog,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BuiltArena {
  const group = new THREE.Group();
  const barrels: ArenaBarrel[] = [];
  const animatedProps: BuiltArena['animatedProps'] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  let cancelled = false;
  disposables.push({
    dispose: () => {
      cancelled = true;
    },
  });

  const R = sector.arenaRadius;
  const mood = getForestMood(sector.id);
  const accentColor = new THREE.Color(sector.accentHex);

  // 1. Atmospheric Sky Gradient Dome
  const sky = buildSkyDome(sector.skyHex, sector.fogHex, mood.grassOuter);
  disposables.push(...sky.disposables);
  group.add(sky.mesh);

  // 2. Mossy Ashlar Stone Courtyard Deck (sits at y = 0)
  const { map, bumpMap, roughnessMap } = createFloorTextures(mood, maxAnisotropy);
  disposables.push(map, bumpMap, roughnessMap);

  const deckGeo = new THREE.CylinderGeometry(R + 0.85, R + 1.8, 2.2, 48);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map,
    bumpMap,
    bumpScale: 0.08,
    roughnessMap,
    roughness: 0.86,
    metalness: 0.06,
  });
  disposables.push(deckGeo, deckMat);

  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.y = -1.1;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // Subtle carved bronze sparring circle & perimeter boundary inlay
  const rimGeo = new THREE.RingGeometry(R - 1.04, R - 0.78, 64);
  const rimMat = new THREE.MeshBasicMaterial({
    color: accentColor.clone().lerp(new THREE.Color(0x5c8f4c), 0.58),
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
  });
  disposables.push(rimGeo, rimMat);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = -Math.PI * 0.5;
  rim.position.y = 0.022;
  group.add(rim);

  const innerRingGeo = new THREE.RingGeometry(4.65, 4.82, 64);
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0xd6b36b,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });
  disposables.push(innerRingGeo, innerRingMat);
  const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
  innerRing.rotation.x = -Math.PI * 0.5;
  innerRing.position.y = 0.02;
  group.add(innerRing);

  // Mossy carved stone perimeter curb marking the wall-bounce radius
  const curbGeo = new THREE.TorusGeometry(R - 0.85, 0.16, 10, 64);
  const curbMat = new THREE.MeshStandardMaterial({
    color: mood.curbColor,
    roughness: 0.88,
    metalness: 0.06,
  });
  disposables.push(curbGeo, curbMat);
  const curbMesh = new THREE.Mesh(curbGeo, curbMat);
  curbMesh.rotation.x = Math.PI * 0.5;
  curbMesh.position.y = 0.09;
  group.add(curbMesh);

  // 3. Seamless Rolling Hillside Skirt & Distant Mountain Ridge Ring
  const hillside = buildHillsideSkirt(R, mood.grassInner, mood.grassOuter);
  disposables.push(...hillside.disposables);
  group.add(hillside.mesh);

  const foothills = buildMountainRidge(68, 2, 12, 14, 1.3, mood.foothillColor, sector.fogHex, 0.14);
  disposables.push(...foothills.disposables);
  group.add(foothills.mesh);

  const mountains = buildMountainRidge(108, 3, 24, 21, 2.9, mood.mountainColor, sector.fogHex, 0.34);
  disposables.push(...mountains.disposables);
  group.add(mountains.mesh);

  // 4. Slanted Golden God-Ray Shafts Filtering Through the Canopy
  const beams = buildSunbeams(R, mood.beamColor, mood.beamOpacity);
  disposables.push(...beams.disposables);
  group.add(beams.group);

  // 5. Drifting Fireflies & Blossom/Autumn/Spirit Petals
  const particles = buildAmbientParticles(R, mood.fireflyColor, mood.petalColor);
  disposables.push(...particles.disposables);
  group.add(particles.fireflies, particles.petals);
  animatedProps.push(
    { obj: particles.fireflies, baseY: 0, speed: 0.45, phase: 0.2, rotSpeed: 0.045 },
    { obj: particles.petals, baseY: 0, speed: 0.32, phase: 1.9, rotSpeed: -0.065 },
  );

  // 6. Blender-authored Ancient Forest Clearing GLBs (cached, guarded for headless tests)
  const propsGroup = new THREE.Group();
  group.add(propsGroup);
  populateForestPropsAsync(propsGroup, R, mood, isSoftwareGl, () => cancelled);

  // 7. Dojo Tactical Target Beacons (target.glb) — Training Dojo only
  if (sector.isPractice) {
    const beaconAngles = [0, Math.PI * 0.25, -Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75];
    beaconAngles.forEach((ang, idx) => {
      const dist = R - 1.35;
      const targetProp = catalog.spawnProp('target', 1.55, !isSoftwareGl);
      targetProp.position.set(Math.sin(ang) * dist, 0.02, Math.cos(ang) * dist);
      targetProp.lookAt(0, 0.8, 0);
      group.add(targetProp);

      animatedProps.push({
        obj: targetProp,
        baseY: 0.02,
        speed: 1.4,
        phase: idx * 0.8,
        rotSpeed: 0,
      });
    });
  }

  // 8. Interactive Exploding Barrels (ExplodingBarrel.glb) in Campaign Arenas
  if (!sector.isPractice && !sector.isDuel) {
    const barrelCoords: Array<[number, number]> = [
      [-6.8, -4.6],
      [6.8, -4.6],
      [-7.4, 5.2],
      [7.4, 5.2],
      [0, -9.2],
    ];
    barrelCoords.forEach(([bx, bz], idx) => {
      const barrelMesh = catalog.spawnProp('barrel', 1.45, !isSoftwareGl);
      barrelMesh.position.set(bx, 0, bz);
      group.add(barrelMesh);
      barrels.push({
        id: `barrel_${idx}`,
        mesh: barrelMesh,
        x: bx,
        z: bz,
        alive: true,
        respawnTimer: 0,
      });
    });
  }

  return { group, barrels, animatedProps, disposables };
}
