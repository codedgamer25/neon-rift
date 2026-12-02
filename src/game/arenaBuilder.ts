import * as THREE from 'three';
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
  animatedProps: Array<{ obj: THREE.Object3D; baseY: number; speed: number; phase: number; rotSpeed: number }>;
  disposables: Array<{ dispose: () => void }>;
}

function createFloorTextures(
  sector: SectorConfig,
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

  // Base dark matte asphalt/stone martial arena deck tone
  const baseFill =
    sector.id === 'reactor'
      ? '#171414'
      : sector.id === 'sky_tower'
        ? '#13141c'
        : sector.id === 'dojo'
          ? '#141920'
          : '#13161f';
  ctx.fillStyle = baseFill;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#a8a8a8';
  rctx.fillRect(0, 0, size, size);

  // Rain-slick cyber specular puddles (low roughness dark patches)
  for (let p = 0; p < 14; p++) {
    const px = ((p * 137 + 41) % (size - 80)) + 40;
    const py = ((p * 251 + 73) % (size - 80)) + 40;
    const pr = 28 + (p % 4) * 18;
    const grad = rctx.createRadialGradient(px, py, pr * 0.15, px, py, pr);
    grad.addColorStop(0, '#202020');
    grad.addColorStop(0.65, '#464646');
    grad.addColorStop(1, 'rgba(168,168,168,0)');
    rctx.fillStyle = grad;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  // Subtle matte stone micro-grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 97) % size;
    const y = (i * 193) % size;
    const v = (i % 6) * 3;
    ctx.fillStyle = `rgba(255,255,255,${0.014 + (v / 255) * 0.03})`;
    ctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = i % 2 === 0 ? '#909090' : '#727272';
    bctx.fillRect(x, y, 2, 2);
  }

  // Clean architectural slate tile seams (4x4 deck plates)
  const step = size / 4;
  ctx.strokeStyle = '#0a0c12';
  ctx.lineWidth = 4;
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 4;
  rctx.strokeStyle = '#d8d8d8';
  rctx.lineWidth = 4;

  for (let i = 0; i <= 4; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(p, 0);
    bctx.lineTo(p, size);
    bctx.moveTo(0, p);
    bctx.lineTo(size, p);
    bctx.stroke();

    rctx.beginPath();
    rctx.moveTo(p, 0);
    rctx.lineTo(p, size);
    rctx.moveTo(0, p);
    rctx.lineTo(size, p);
    rctx.stroke();
  }

  // Subtle geometric hairline guides
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.09)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(6, 6, size - 12, size - 12);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 8);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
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

  const R = sector.arenaRadius;
  const accentColor = new THREE.Color(sector.accentHex);
  const secondaryColor = new THREE.Color(sector.secondaryHex);

  // 1. Primary octagonal elevated combat deck (sits at y = 0)
  const { map, bumpMap, roughnessMap } = createFloorTextures(sector, maxAnisotropy);
  disposables.push(map, bumpMap, roughnessMap);

  const deckGeo = new THREE.CylinderGeometry(R + 1.4, R + 2.6, 2.2, 16);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map,
    bumpMap,
    bumpScale: 0.06,
    roughnessMap,
    roughness: 0.78,
    metalness: 0.42,
  });
  disposables.push(deckGeo, deckMat);

  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.y = -1.1;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // Crisp sector-tinted perimeter ring marking the arena wall-bounce boundary
  const rimGeo = new THREE.RingGeometry(R - 1.02, R - 0.72, 64);
  const rimMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
  });
  disposables.push(rimGeo, rimMat);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = -Math.PI * 0.5;
  rim.position.y = 0.022;
  group.add(rim);

  // Subtle center sparring circle line (matte neutral slate, zero VFX glow)
  const innerRingGeo = new THREE.RingGeometry(4.65, 4.82, 64);
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
  });
  disposables.push(innerRingGeo, innerRingMat);
  const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
  innerRing.rotation.x = -Math.PI * 0.5;
  innerRing.position.y = 0.02;
  group.add(innerRing);

  // Solid low architectural steel curb wall around the wall-bounce perimeter (no glowing VFX forcefield)
  const barrierRadius = R - 0.85;
  const curbGeo = new THREE.TorusGeometry(barrierRadius, 0.16, 10, 64);
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x2a3142,
    roughness: 0.55,
    metalness: 0.72,
  });
  disposables.push(curbGeo, curbMat);
  const curbMesh = new THREE.Mesh(curbGeo, curbMat);
  curbMesh.rotation.x = Math.PI * 0.5;
  curbMesh.position.y = 0.14;
  group.add(curbMesh);

  // 2. Real GLB HexTile cyber-platforms (sized cleanly by horizontal width & dark-cyber tinted)
  const cornerDist = Math.max(7.2, R * 0.58);
  const hexPositions: Array<{ x: number; y: number; z: number; diameter: number; float: boolean }> = [
    { x: 0, y: 0.01, z: 0, diameter: 4.4, float: false },
    { x: -cornerDist, y: 0.01, z: -cornerDist * 0.82, diameter: 2.8, float: false },
    { x: cornerDist, y: 0.01, z: -cornerDist * 0.82, diameter: 2.8, float: false },
    { x: -cornerDist, y: 0.01, z: cornerDist * 0.82, diameter: 2.8, float: false },
    { x: cornerDist, y: 0.01, z: cornerDist * 0.82, diameter: 2.8, float: false },
    // Distant horizon floating hex-islands flanking the spire vista (far outside camera frustum)
    { x: -R - 12, y: 1.8, z: -18, diameter: 5.5, float: true },
    { x: R + 12, y: 2.6, z: -16, diameter: 5.5, float: true },
    { x: 0, y: 3.6, z: -R - 14, diameter: 6.4, float: true },
  ];

  hexPositions.forEach((hp, idx) => {
    const tile = catalog.spawnProp(
      'hextile',
      hp.diameter,
      !isSoftwareGl && !hp.float,
      sector.accentHex,
    );
    tile.position.set(hp.x, hp.y, hp.z);
    if (hp.float) {
      animatedProps.push({
        obj: tile,
        baseY: hp.y,
        speed: 0.85 + idx * 0.14,
        phase: idx * 1.4,
        rotSpeed: 0.15,
      });
    }
    group.add(tile);
  });

  // 3. Real GLB Tactical Target Beacons (target.glb) — Training Dojo only (clean uncluttered 1v1 & Campaign arenas)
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

  // 4. Real GLB Interactive Exploding Barrels (ExplodingBarrel.glb) inside enclosed combat zone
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

  // 5. Natural skyline / chasm architectural landmarks surrounding the deck (no indoor box!)
  const pillarMat = new THREE.MeshStandardMaterial({
    color: sector.id === 'reactor' ? 0x261715 : 0x151828,
    roughness: 0.55,
    metalness: 0.65,
  });
  const stripMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });
  const stripMat2 = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    emissive: secondaryColor,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });
  disposables.push(pillarMat, stripMat, stripMat2);

  // 8 perimeter neon pylons framing the combat zone
  const pylonGeo = new THREE.BoxGeometry(1.1, 6.2, 1.1);
  const pylonStripGeo = new THREE.BoxGeometry(0.18, 5.4, 1.18);
  disposables.push(pylonGeo, pylonStripGeo);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.sin(a) * (R + 0.9);
    const pz = Math.cos(a) * (R + 0.9);

    const pylonGroup = new THREE.Group();
    pylonGroup.position.set(px, 0, pz);
    pylonGroup.lookAt(0, 0, 0);

    const body = new THREE.Mesh(pylonGeo, pillarMat);
    body.position.y = 3.1;
    body.castShadow = !isSoftwareGl;
    pylonGroup.add(body);

    const strip = new THREE.Mesh(pylonStripGeo, i % 2 === 0 ? stripMat : stripMat2);
    strip.position.y = 3.1;
    pylonGroup.add(strip);

    group.add(pylonGroup);
  }

  // Distant skyscraper / monolith / reactor tower ring framing the horizon vista
  const towerCount = 28;
  const towerGeo = new THREE.BoxGeometry(1, 1, 1);
  const towerMat = new THREE.MeshStandardMaterial({
    color: sector.id === 'reactor' ? 0x1e100d : 0x101324,
    roughness: 0.72,
    metalness: 0.45,
  });
  const towerInst = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);
  const neonBandGeo = new THREE.BoxGeometry(1.04, 0.08, 1.04);
  const neonBandInst = new THREE.InstancedMesh(neonBandGeo, stripMat, towerCount);
  disposables.push(towerGeo, towerMat, neonBandGeo);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < towerCount; i++) {
    const ang = (i / towerCount) * Math.PI * 2;
    const dist = R + 18 + (i % 4) * 9;
    const w = 4.5 + (i % 5) * 1.8;
    const h = 18 + ((i * 13) % 36);
    const tx = Math.sin(ang) * dist;
    const tz = Math.cos(ang) * dist;

    dummy.position.set(tx, h * 0.5 - 16, tz);
    dummy.scale.set(w, h, w);
    dummy.rotation.set(0, ang, 0);
    dummy.updateMatrix();
    towerInst.setMatrixAt(i, dummy.matrix);

    col.setHex(sector.id === 'reactor' ? 0x2a1410 : 0x14182f).offsetHSL(0, 0, ((i % 3) - 1) * 0.03);
    towerInst.setColorAt(i, col);

    dummy.position.set(tx, h - 18.5, tz);
    dummy.scale.set(w, 1.2, w);
    dummy.updateMatrix();
    neonBandInst.setMatrixAt(i, dummy.matrix);
  }
  towerInst.instanceMatrix.needsUpdate = true;
  if (towerInst.instanceColor) towerInst.instanceColor.needsUpdate = true;
  towerInst.computeBoundingSphere();
  neonBandInst.instanceMatrix.needsUpdate = true;
  neonBandInst.computeBoundingSphere();
  group.add(towerInst, neonBandInst);

  // Distant architectural monolith straight ahead (-Z) in the vista (clean geometry, no glowing VFX rings)
  const spireGroup = new THREE.Group();
  spireGroup.position.set(0, 0, -R - 22);

  const spireGeo = new THREE.CylinderGeometry(1.8, 4.6, 52, 6);
  const spireMesh = new THREE.Mesh(spireGeo, pillarMat);
  spireMesh.position.y = 14;
  spireGroup.add(spireMesh);

  disposables.push(spireGeo);
  group.add(spireGroup);

  // Below-deck abyss atmospheric glow plane so chasm has depth
  const abyssGeo = new THREE.CircleGeometry(120, 32);
  const abyssMat = new THREE.MeshBasicMaterial({
    color: sector.id === 'reactor' ? 0x3b1206 : 0x090717,
  });
  disposables.push(abyssGeo, abyssMat);
  const abyss = new THREE.Mesh(abyssGeo, abyssMat);
  abyss.rotation.x = -Math.PI * 0.5;
  abyss.position.y = -15;
  group.add(abyss);

  return { group, barrels, animatedProps, disposables };
}
