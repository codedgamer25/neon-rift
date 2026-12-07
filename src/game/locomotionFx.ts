import * as THREE from 'three';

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
  rotY: number;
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
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
}

interface ImpactCrossFlash {
  group: THREE.Group;
  matCore: THREE.MeshBasicMaterial;
  matFlare: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  baseScale: number;
  roll: number;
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
  mat: THREE.MeshBasicMaterial;
  mesh: THREE.Mesh;
  color: THREE.Color;
  sampleTimer: number;
}

export type CombatImpactTier = 'flurry' | 'light' | 'heavy' | 'finisher' | 'parry' | 'guard_break';

const MAX_DUST_PUFFS = 128;
const MAX_IMPACT_SPARKS = 144;
const MAX_SHOCK_RINGS = 24;
const MAX_IMPACT_FLASHES = 20;
const TRAIL_RIBBON_COUNT = 3;
const TRAIL_SAMPLES = 14;
const BLADE_TRAIL_SAMPLES = 14;

/**
 * Clean, lightweight, zero-GC Combat Gods kinetic locomotion & crisp impact VFX layer:
 * 1. Grounded matte dust puffs (burst-off launches, peak-speed footfalls, corner carves, skid-stops, wall-bounces)
 * 2. Subtle aerodynamic wind motion trails at peak sprint speed & air-dashes
 * 3. High-velocity metallic spark needles for light/heavy strikes, parries, blade clashes, guard-breaks & wall-bounces
 * 4. Crisp 3D oriented kinetic shock-rings & 4-point impact cross-flashes right at exact 3D bone/blade contact points
 * 5. Live 3D bone-swept directional katana slash ribbon trails (player & rival) active strictly during sword strike frames
 */
export class LocomotionFx {
  readonly group = new THREE.Group();

  private readonly puffs: DustPuff[] = [];
  private puffCursor = 0;
  private readonly puffGeo: THREE.IcosahedronGeometry;
  private readonly puffMat: THREE.MeshBasicMaterial;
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
  private readonly sparkGeo: THREE.BoxGeometry;
  private readonly sparkMat: THREE.MeshBasicMaterial;
  private readonly sparkMesh: THREE.InstancedMesh;

  private readonly shockRings: KineticShockRing[] = [];
  private ringCursor = 0;
  private readonly ringGeo: THREE.RingGeometry;

  private readonly impactFlashes: ImpactCrossFlash[] = [];
  private flashCursor = 0;
  private readonly flashBladeGeo: THREE.PlaneGeometry;

  private readonly bladeChannels: Record<'player' | 'rival', BladeRibbonChannel>;

  private readonly dummy = new THREE.Object3D();
  private readonly scratchColor = new THREE.Color();
  private readonly scratchDir = new THREE.Vector3();
  private readonly scratchQuat = new THREE.Quaternion();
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
    // 1. Matte grounded dust puffs (single draw call InstancedMesh)
    this.puffGeo = new THREE.IcosahedronGeometry(0.14, 1);
    this.puffMat = new THREE.MeshBasicMaterial({
      color: 0xd8e0ec,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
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
        rotY: 0,
        rotZ: 0,
        spin: 0,
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.puffMesh.setMatrixAt(i, this.dummy.matrix);
      this.scratchColor.setHex(0xd4dce8);
      this.puffMesh.setColorAt(i, this.scratchColor);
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

    // 3. Sharp metallic parry & guard-break impact spark needles (single InstancedMesh, zero ZZZ neon bloat)
    this.sparkGeo = new THREE.BoxGeometry(0.015, 0.015, 0.28);
    this.sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.NormalBlending,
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
    }
    this.group.add(this.sparkMesh);

    // 4. Pooled Crisp 3D Kinetic Shock-Rings (razor-thin Combat Gods impact rim, zero chunky donut)
    this.ringGeo = new THREE.RingGeometry(0.92, 1.0, 36);
    for (let i = 0; i < MAX_SHOCK_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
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

    // 5. Pooled Razor 4-Point Kinetic Impact Cross-Flashes (clean Combat Gods strike pop, zero comic bloat)
    this.flashBladeGeo = new THREE.PlaneGeometry(1.0, 0.11);
    for (let i = 0; i < MAX_IMPACT_FLASHES; i++) {
      const group = new THREE.Group();
      const matCore = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const matFlare = new THREE.MeshBasicMaterial({
        color: 0xffe8a3,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });

      const hBar = new THREE.Mesh(this.flashBladeGeo, matCore);
      hBar.scale.set(1.25, 0.85, 1);
      const vBar = new THREE.Mesh(this.flashBladeGeo, matCore);
      vBar.rotation.z = Math.PI * 0.5;
      vBar.scale.set(0.95, 0.8, 1);
      const diagA = new THREE.Mesh(this.flashBladeGeo, matFlare);
      diagA.rotation.z = Math.PI * 0.25;
      diagA.scale.set(0.72, 0.58, 1);
      const diagB = new THREE.Mesh(this.flashBladeGeo, matFlare);
      diagB.rotation.z = -Math.PI * 0.25;
      diagB.scale.set(0.72, 0.58, 1);

      group.add(hBar, vBar, diagA, diagB);
      group.visible = false;
      group.frustumCulled = false;
      this.group.add(group);
      this.impactFlashes.push({
        group,
        matCore,
        matFlare,
        active: false,
        age: 0,
        life: 0.12,
        baseScale: 0.75,
        roll: 0,
      });
    }

    // 6. Dual Live 3D Bone-Swept Katana Slash Ribbon Trails (Player + 1v1 Rival)
    const createBladeChannel = (hex: number): BladeRibbonChannel => {
      const quads = BLADE_TRAIL_SAMPLES - 1;
      const verts = quads * 6;
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(new Float32Array(verts * 3), 3);
      const colAttr = new THREE.BufferAttribute(new Float32Array(verts * 3), 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      colAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('color', colAttr);
      const mat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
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
      p.y = Math.max(0.05, y + 0.06 + Math.random() * 0.08);
      p.z = z + Math.sin(ang) * spread * 0.65;
      p.vx = dirX * speed * spdMul + (-dirZ) * lateral * 3.2;
      p.vy = lift * (0.55 + Math.random() * 0.75);
      p.vz = dirZ * speed * spdMul + dirX * lateral * 3.2;
      p.age = 0;
      p.life = life * (0.75 + Math.random() * 0.5);
      p.baseScale = scale * (0.68 + Math.random() * 0.62);
      p.rotY = Math.random() * Math.PI * 2;
      p.rotZ = Math.random() * Math.PI * 2;
      p.spin = (Math.random() - 0.5) * 3.4;

      // Subtle warm-stone / cool-slate variation so dust puffs read naturally on dark slate floors
      const shade = 0.78 + Math.random() * 0.18;
      this.scratchColor.setRGB(shade * 0.92, shade * 0.95, shade);
      this.puffMesh.setColorAt(idx, this.scratchColor);
      this.totalDustSpawned += 1;
    }

    if (this.puffMesh.instanceColor) {
      this.puffMesh.instanceColor.needsUpdate = true;
    }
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

      // Tight radial fan biased perpendicular to clash normal with snappy vertical spray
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
          ? 0.82 + Math.random() * 1.05
          : mode === 'guard_break'
            ? 0.75 + Math.random() * 0.95
            : 0.5 + Math.random() * 0.52;
      s.thickness = mode === 'parry' ? 0.92 : mode === 'guard_break' ? 1.05 : 0.72;

      if (mode === 'parry') {
        // Razor white-hot core to crisp metallic gold sparks
        const hot = Math.random();
        if (hot > 0.52) {
          this.scratchColor.setRGB(1.0, 0.98, 0.86);
        } else {
          this.scratchColor.setRGB(1.0, 0.76, 0.22);
        }
      } else if (mode === 'guard_break') {
        // Fractured amber-white / crisp ember sparks on shattered guard
        const hot = Math.random();
        if (hot > 0.52) {
          this.scratchColor.setRGB(1.0, 0.84, 0.58);
        } else {
          this.scratchColor.setRGB(0.98, 0.38, 0.16);
        }
      } else {
        // Subtle steel-white graze sparks on standard block
        this.scratchColor.setRGB(0.84, 0.92, 1.0);
      }
      this.sparkMesh.setColorAt(idx, this.scratchColor);
      this.totalSparksSpawned += 1;
    }

    if (this.sparkMesh.instanceColor) {
      this.sparkMesh.instanceColor.needsUpdate = true;
    }
  }

  /**
   * Emits a 360° physical ground-slam crater burst or radial ki shockwave blast using grounded
   * dust rings and sharp metallic impact sparks (zero ZZZ neon shader bloat).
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
    // Radial crown of sharp metallic impact spark needles + crisp expanding ground shock-ring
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
   * Spawns a crisp 3D oriented kinetic shock-ring aligned perpendicular to `(nx, ny, nz)`.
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
    life = 0.16,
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
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = opacity;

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
   * Spawns a razor 4-point kinetic cross-flash right at the exact 3D strike contact point.
   */
  spawnImpactCrossFlash(
    x: number,
    y: number,
    z: number,
    scale: number,
    flareColorHex: number,
    life = 0.11,
  ): void {
    const slot = this.impactFlashes[this.flashCursor];
    this.flashCursor = (this.flashCursor + 1) % MAX_IMPACT_FLASHES;

    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.baseScale = scale;
    slot.roll = Math.random() * Math.PI;
    slot.matCore.opacity = 0.96;
    slot.matFlare.color.setHex(flareColorHex);
    slot.matFlare.opacity = 0.85;
    slot.group.position.set(x, y, z);
    slot.group.scale.setScalar(scale * 0.55);
    slot.group.visible = true;
    this.totalImpactFlashesSpawned += 1;
  }

  /**
   * Crisp Combat Gods Contact Impact Choreography:
   * Fires right at the bone-attached fist/foot/blade contact point with weight-scaled
   * shock-ring, razor cross-flash, and velocity-aligned metallic spark needles.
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
      isMajor ? 0.18 : isHeavy ? 0.14 : 0.11,
      isMajor ? 0.78 : isHeavy ? 0.72 : 0.58,
    );

    if (isMajor) {
      // Secondary tighter inner razor ring on heavy finishers / parries / clashes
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
        0.12,
        0.84,
      );
    }

    this.spawnImpactCrossFlash(
      x,
      y,
      z,
      isMajor ? 1.25 : isHeavy ? 0.95 : tier === 'flurry' ? 0.52 : 0.66,
      ringColor,
      isMajor ? 0.13 : isHeavy ? 0.1 : 0.08,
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
   * razor cross-flash, flying sparks, and billowing concrete impact dust.
   */
  emitWallBounceBurst(x: number, y: number, z: number, normalX: number, normalZ: number): void {
    this.totalWallBounceBursts += 1;
    this.spawnShockRing(x + normalX * 0.08, y, z + normalZ * 0.08, normalX, 0, normalZ, 0.3, 2.15, 0xffd266, 0.22, 0.84);
    this.spawnShockRing(x + normalX * 0.12, y, z + normalZ * 0.12, normalX, 0, normalZ, 0.18, 1.25, 0xffffff, 0.15, 0.88);
    this.spawnImpactCrossFlash(x + normalX * 0.1, y, z + normalZ * 0.1, 1.55, 0xffa64d, 0.15);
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
    this.spawnShockRing(x, y, z, fx, 0, fz, 0.28, 1.55, 0x93e6ff, 0.17, 0.82);
    this.emitDustPuffs(x, Math.max(0.05, y - 0.85), z, -fx, -fz, 8, {
      spread: 0.32,
      speed: 4.8,
      lift: 1.4,
      scale: 1.02,
      life: 0.3,
    });
  }

  /**
   * Emits a crisp, unmistakable Zenless Zone Zero–inspired Combat Gods attack telegraph glint
   * directly at the enemy's strike origin:
   * - `parry_gold`: razor gold specular cross-star + tight radial telegraph ring (parryable strike)
   * - `evade_red`: sharp crimson specular cross-star + tight radial telegraph ring (evade-only strike)
   * Uses the zero-GC pooled cross-flash & shock-ring meshes with zero comic/halftone shader bloat.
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
    const ringHex = isGold ? 0xffd23f : 0xff3b6b;
    const glintScale = opts?.glintScale ?? (isGold ? 1.38 : 1.18);
    const ringRadius = opts?.ringRadius ?? (isGold ? 1.18 : 1.02);
    const life = opts?.life ?? (isGold ? 0.34 : 0.30);

    // Primary razor 4-point specular glint right at the attacker's chest/weapon lead
    this.spawnImpactCrossFlash(x, y, z, glintScale * 0.85, flareHex, life);
    // Wuthering Waves converging twin halo: inner steady lock ring + outer converging ring shrinking onto target
    this.spawnShockRing(x, y, z, 0, 1, 0, ringRadius * 0.56, ringRadius * 0.52, ringHex, life * 0.96, 0.88);
    this.spawnShockRing(x, y, z, 0, 1, 0, ringRadius * 1.48, ringRadius * 0.52, flareHex, life, 0.92);
    this.spawnShockRing(x, y, z, 0, 0, 1, ringRadius * 1.15, ringRadius * 0.44, 0xffffff, life * 0.88, 0.76);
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

    // Advance ages & prune expired segments
    const maxLife = 0.135;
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
        ch.sampleTimer = 0;
        // Start ribbon slightly up the blade from the tsuba guard for razor steel arc silhouette
        const hx = hilt.x + (tip.x - hilt.x) * 0.2;
        const hy = hilt.y + (tip.y - hilt.y) * 0.2;
        const hz = hilt.z + (tip.z - hilt.z) * 0.2;
        ch.samples.unshift({ hx, hy, hz, tx: tip.x, ty: tip.y, tz: tip.z, age: 0 });
        if (ch.samples.length > BLADE_TRAIL_SAMPLES) {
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
    const colArr = ch.colAttr.array as Float32Array;
    const count = ch.samples.length;
    let vIdx = 0;

    const rTint = ch.color.r;
    const gTint = ch.color.g;
    const bTint = ch.color.b;

    const writeVert = (vx: number, vy: number, vz: number, r: number, g: number, b: number) => {
      const p3 = vIdx * 3;
      posArr[p3] = vx;
      posArr[p3 + 1] = vy;
      posArr[p3 + 2] = vz;
      colArr[p3] = r;
      colArr[p3 + 1] = g;
      colArr[p3 + 2] = b;
      vIdx += 1;
    };

    for (let i = 0; i < count - 1; i++) {
      const a = ch.samples[i];
      const b = ch.samples[i + 1];
      const fA = Math.max(0, 1 - a.age / maxLife);
      const fB = Math.max(0, 1 - b.age / maxLife);
      const wA = fA * fA;
      const wB = fB * fB;

      // Blinding steel-white along the razor cutting tip, tinted steel-cyan/crimson along inner edge
      const tipRA = wA * (0.65 + rTint * 0.35);
      const tipGA = wA * (0.65 + gTint * 0.35);
      const tipBA = wA * (0.65 + bTint * 0.35);
      const tipRB = wB * (0.65 + rTint * 0.35);
      const tipGB = wB * (0.65 + gTint * 0.35);
      const tipBB = wB * (0.65 + bTint * 0.35);

      const hiltMul = 0.22;
      writeVert(a.hx, a.hy, a.hz, rTint * wA * hiltMul, gTint * wA * hiltMul, bTint * wA * hiltMul);
      writeVert(a.tx, a.ty, a.tz, tipRA, tipGA, tipBA);
      writeVert(b.tx, b.ty, b.tz, tipRB, tipGB, tipBB);

      writeVert(a.hx, a.hy, a.hz, rTint * wA * hiltMul, gTint * wA * hiltMul, bTint * wA * hiltMul);
      writeVert(b.tx, b.ty, b.tz, tipRB, tipGB, tipBB);
      writeVert(b.hx, b.hy, b.hz, rTint * wB * hiltMul, gTint * wB * hiltMul, bTint * wB * hiltMul);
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

    ch.posAttr.needsUpdate = true;
    ch.colAttr.needsUpdate = true;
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
      // Gracefully decay existing ribbons out when decelerating below peak speed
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

    // Three subtle aerodynamic anchor offsets: left shoulder, right shoulder, low waist/back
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

        // Vertical aerodynamic wind ribbon blade (clean visibility from high 3rd-person camera)
        const ax0 = a.x;
        const ay0 = a.y - wA;
        const az0 = a.z;
        const ax1 = a.x;
        const ay1 = a.y + wA;
        const az1 = a.z;

        const bx0 = b.x;
        const by0 = b.y - wB;
        const bz0 = b.z;
        const bx1 = b.x;
        const by1 = b.y + wB;
        const bz1 = b.z;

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

        // Triangle 1
        writeVert(ax0, ay0, az0, cA);
        writeVert(ax1, ay1, az1, cA);
        writeVert(bx1, by1, bz1, cB);
        // Triangle 2
        writeVert(ax0, ay0, az0, cA);
        writeVert(bx1, by1, bz1, cB);
        writeVert(bx0, by0, bz0, cB);
      }
    }

    // Zero out unused trailing vertices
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
    let anyActive = false;
    const drag = Math.exp(-5.5 * dt);

    for (let i = 0; i < MAX_DUST_PUFFS; i++) {
      const p = this.puffs[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.0001);
        this.dummy.updateMatrix();
        this.puffMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      anyActive = true;
      p.vx *= drag;
      p.vz *= drag;
      p.vy *= Math.exp(-3.2 * dt);
      p.x += p.vx * dt;
      p.y = Math.max(0.04, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.rotY += p.spin * dt;
      p.rotZ += p.spin * 0.7 * dt;

      const u = p.age / p.life;
      // Fast punchy bloom on spawn, then smooth shrink dissipation
      const envelope = u < 0.22 ? 0.45 + (u / 0.22) * 0.85 : Math.max(0.001, (1 - (u - 0.22) / 0.78) * 1.3);
      const sx = p.baseScale * envelope * (1 + u * 0.45);
      const sy = p.baseScale * envelope * (0.72 + u * 0.25);

      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(0, p.rotY, p.rotZ);
      this.dummy.scale.set(sx, sy, sx);
      this.dummy.updateMatrix();
      this.puffMesh.setMatrixAt(i, this.dummy.matrix);
    }

    if (anyActive) {
      this.puffMesh.instanceMatrix.needsUpdate = true;
    } else {
      this.puffMesh.instanceMatrix.needsUpdate = true;
    }

    // Update metallic parry & impact sparks (velocity-aligned needles)
    const sparkDrag = Math.exp(-6.2 * dt);
    for (let i = 0; i < MAX_IMPACT_SPARKS; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.0001);
        this.dummy.updateMatrix();
        this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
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

      const u = s.age / s.life;
      const taper = Math.max(0.01, 1 - u * u);
      const speed = Math.hypot(s.vx, s.vy, s.vz);
      if (speed > 0.01) {
        this.scratchDir.set(s.vx / speed, s.vy / speed, s.vz / speed);
        this.scratchQuat.setFromUnitVectors(this.zAxis, this.scratchDir);
        this.dummy.quaternion.copy(this.scratchQuat);
      }

      const stretchZ = s.length * (0.45 + Math.min(1.6, speed * 0.11)) * taper;
      const thin = s.thickness * (0.35 + 0.65 * taper);
      this.dummy.position.set(s.x, s.y, s.z);
      this.dummy.scale.set(thin, thin, Math.max(0.05, stretchZ));
      this.dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;

    // Update 3D kinetic shock-rings
    for (let i = 0; i < MAX_SHOCK_RINGS; i++) {
      const r = this.shockRings[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const u = r.age / r.life;
      const easeOut = 1 - Math.pow(1 - u, 2.4);
      const scale = r.startScale + (r.endScale - r.startScale) * easeOut;
      r.mesh.scale.setScalar(scale);
      r.mat.opacity = r.baseOpacity * (1 - u * u);
    }

    // Update camera-facing 4-point impact cross-flashes
    for (let i = 0; i < MAX_IMPACT_FLASHES; i++) {
      const f = this.impactFlashes[i];
      if (!f.active) continue;
      f.age += dt;
      if (f.age >= f.life) {
        f.active = false;
        f.group.visible = false;
        continue;
      }
      const u = f.age / f.life;
      const pop = u < 0.25 ? 0.55 + (u / 0.25) * 0.65 : 1.2 - ((u - 0.25) / 0.75) * 0.55;
      const fade = Math.max(0, 1 - u * u);
      f.group.scale.setScalar(f.baseScale * pop);
      if (camera) {
        f.group.quaternion.copy(camera.quaternion);
        f.group.rotateZ(f.roll + u * 0.28);
      }
      f.matCore.opacity = 0.96 * fade;
      f.matFlare.opacity = 0.82 * fade;
    }
  }

  clear(): void {
    for (let i = 0; i < MAX_DUST_PUFFS; i++) {
      this.puffs[i].active = false;
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.puffMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.puffMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MAX_IMPACT_SPARKS; i++) {
      this.sparks[i].active = false;
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MAX_SHOCK_RINGS; i++) {
      this.shockRings[i].active = false;
      this.shockRings[i].mesh.visible = false;
    }
    for (let i = 0; i < MAX_IMPACT_FLASHES; i++) {
      this.impactFlashes[i].active = false;
      this.impactFlashes[i].group.visible = false;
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
    this.flashBladeGeo.dispose();
    for (const f of this.impactFlashes) {
      f.matCore.dispose();
      f.matFlare.dispose();
    }
    this.bladeChannels.player.geo.dispose();
    this.bladeChannels.player.mat.dispose();
    this.bladeChannels.rival.geo.dispose();
    this.bladeChannels.rival.mat.dispose();
  }
}
