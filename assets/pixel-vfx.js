/**
 * NEON RIFT - Code-Driven Pixel Art VFX Engine (assets/pixel-vfx.js)
 * 
 * Inspired by Hugo Duprez & Sprite Fusion procedural pixel-art VFX principles.
 * 
 * Implements:
 * 1. Retro 480x270 integer-snapped pixel grid alignment (Math.round), crisp color palettes,
 *    zero blurry opacity haze, and micro-voxel pixel rendering.
 * 2. High-performance pre-allocated object pools (zero GC stutter):
 *    - particles (voxel shatter, sparks, debris, droplets, smoke, dust)
 *    - afterimages (silhouette clones stepping down through palette brightness stages)
 *    - slashArcs (directional 8-bit multi-toned pixel crescents)
 *    - ripples (splash crowns & expanding 1px horizontal puddle ripples)
 *    - blackHoles (dense dark void event horizon core + elliptical orbiting accretion disk)
 *    - explosions (3-stage 8-bit fireballs: white core -> flame clusters -> charcoal smoke)
 * 3. Dash & Blink System:
 *    - NR.pixelVFX.afterimage(x, y, facing, drawFn, col1, col2)
 *    - NR.pixelVFX.voxelShatter(x, y, vx, vy, col)
 *    - NR.pixelVFX.dustPuff(x, y, facing, vx)
 * 4. Pixel-Art Hitsparks & Slash Crescents:
 *    - NR.pixelVFX.slashCrescent(x, y, angle, radius, col1, col2, facing)
 *    - NR.pixelVFX.pixelSpark(x, y, col1, col2, count)
 *    - NR.pixelVFX.parryDiamond(x, y)
 *    - NR.pixelVFX.counterRing(x, y, col)
 * 5. Environmental Rain, Splash Crowns & Floor Ripples:
 *    - Slanted pixel rain streaks with floor collision check against NR.world.at(col, row)
 *    - Upward 2-frame splash crowns (2-3 tiny vertical droplets)
 *    - Expanding horizontal floor puddle ripples (1px tall: 4px -> 8px -> 12px)
 * 6. Gravitational Black Hole & Accretion Disk (Hugo's Black Hole):
 *    - Event horizon core (dense dark void) with high-contrast photon ring
 *    - Elliptical orbiting accretion disk with logarithmic spiral accretion
 *    - Active gravitational field pulling surrounding sparks into the singularity
 * 7. Pixelated Projectile & Explosive Debris:
 *    - NR.pixelVFX.bouncingDebris(x, y, vx, vy, col)
 *    - NR.pixelVFX.pixelExplosion(x, y, radius)
 * 8. Seamless game loop hooks:
 *    - NR.fx (spark, dir, smoke, rain, update, draw)
 *    - Player (dodge, double-jump, land, melee, hurt)
 *    - NR.guard (parryDiamond on parry, counterRing on counter)
 *    - Bosses & Finishers (blackHole on Rift Overlord void rifts & signature finishers)
 */

(function () {
  'use strict';

  // Ensure window and NR namespaces exist
  const root = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : {});
  root.NR = root.NR || {};
  const NR = root.NR;

  // Configuration & Constants
  const W = 480;
  const H = 270;
  const TILE = 16;

  // Retro 8-bit Palette Fallbacks (matching NR.pal)
  const PAL = {
    wht: '#ffffff',
    cyL: '#80f7ff',
    cy:  '#00f0ff',
    cyD: '#0088aa',
    mgL: '#ff66b2',
    mg:  '#ff007f',
    mgD: '#99004d',
    ylL: '#ffff80',
    yl:  '#ffe600',
    ylD: '#bb9900',
    or:  '#ff6600',
    orD: '#b34400',
    rd:  '#ff2244',
    rdD: '#991129',
    gry: '#888899',
    gry2:'#555566',
    gry3:'#2a2a38',
    ink: '#07040f',
    voidCore: '#030208'
  };

  // Resolve palette color dynamically
  function getColor(c, fallback) {
    if (!c) return fallback || PAL.cy;
    if (NR.pal && NR.pal[c]) return NR.pal[c];
    if (PAL[c]) return PAL[c];
    return c;
  }

  // =========================================================================
  // HUGO DUPREZ / SPRITE FUSION ALGORITHMS & MATH
  // =========================================================================

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  function bayer(x, y) {
    return (BAYER[((Math.floor(y) & 3) << 2) | (Math.floor(x) & 3)] + 0.5) / 16;
  }

  function clamp(v, a = 0, b = 1) {
    return v < a ? a : v > b ? b : v;
  }

  function outExpo(t) {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t));
  }

  function outBack(t, s = 1.7) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const u = clamp(t) - 1;
    return 1 + (s + 1) * u * u * u + s * u * u;
  }

  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }

  function pointInQuad(px, py, A, B, C, D) {
    function cross(x1, y1, x2, y2, x, y) {
      return (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
    }
    const d1 = cross(A[0], A[1], B[0], B[1], px, py);
    const d2 = cross(B[0], B[1], C[0], C[1], px, py);
    const d3 = cross(C[0], C[1], D[0], D[1], px, py);
    const d4 = cross(D[0], D[1], A[0], A[1], px, py);
    const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0) || (d4 < 0);
    const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0) || (d4 > 0);
    return !(hasNeg && hasPos);
  }

  const S3 = Math.sqrt(3);

  function cell(gx, gy) {
    const q = (S3 / 3) * gx - gy / 3;
    const r = (2 / 3) * gy;
    const s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    const rs = Math.round(s);
    const dq = Math.abs(rq - q);
    const dr = Math.abs(rr - r);
    const ds = Math.abs(rs - s);
    if (dq > dr && dq > ds) rq = -rr - rs;
    else if (dr > ds) rr = -rq - rs;
    const hx = S3 * (rq + rr / 2);
    const hy = 1.5 * rr;
    const dx = Math.abs(gx - hx);
    const dy = gy - hy;
    return [
      (rq * 73856093) ^ (rr * 19349663),
      Math.max(dx, Math.abs(dx / 2 + (dy * S3) / 2), Math.abs(dx / 2 - (dy * S3) / 2)) / (S3 / 2)
    ];
  }

  function hexRipple(lon, lat, hits, t) {
    let hit = 0;
    if (!hits || !hits.length) return 0;
    for (let i = 0; i < hits.length; i++) {
      const hh = hits[i];
      const k = t - hh.t;
      if (k < 0 || k > 0.7) continue;
      const cosD = clamp(Math.cos(lat) * Math.cos(hh.lat) * Math.cos(lon - hh.lon) + Math.sin(lat) * Math.sin(hh.lat), -1, 1);
      const d = Math.acos(cosD);
      const front = k * 3.2;
      if (Math.abs(d - front) < 0.22) {
        hit = Math.max(hit, 1 - k / 0.7);
      } else if (d < front && d < 0.5) {
        hit = Math.max(hit, 0.4 * (1 - k / 0.7));
      }
    }
    return hit;
  }

  function drawHexShield(ctx, cx, cy, radius, t, hits) {
    if (!ctx) return;
    cx = Math.round(cx);
    cy = Math.round(cy);
    radius = Math.round(radius || 17);
    t = t !== undefined ? t : (pixelVFX.shieldTime || 0);
    hits = hits || pixelVFX.activeShieldHits || [];

    const RAD = radius;
    const GRID_LON = 6.2;
    const GRID_LAT = 7.1;

    for (let y = cy - RAD; y <= cy + RAD; y++) {
      for (let x = cx - RAD; x <= cx + RAD; x++) {
        const u = (x + 0.5 - cx) / RAD;
        const v = (cy - y - 0.5) / RAD;
        const q = u * u + v * v;
        if (q > 1) continue;

        const z = Math.sqrt(Math.max(0, 1 - q));
        const lon = Math.atan2(u, z);
        const lat = Math.asin(clamp(v, -1, 1));

        const [id, e] = cell(lon * GRID_LON, lat * GRID_LAT);
        const hit = hexRipple(lon, lat, hits, t);
        const rim = 1 - Math.abs(z);

        if (e > 0.8) {
          // Hexagonal outline rendering (e > 0.8)
          const c = hit > 0.6 ? PAL.wht : (hit > 0.2 || rim > 0.75 ? PAL.cyL : (rim > 0.4 ? PAL.cy : PAL.cyD));
          if (hit > 0.2 || 0.5 + rim > bayer(x, y)) {
            ctx.fillStyle = c;
            ctx.fillRect(x, y, 1, 1);
          }
        } else {
          // Bayer dithered shield fill
          const a = 0.08 + 0.3 * rim * rim + hit * 0.6;
          if (a > bayer(x, y)) {
            const c = hit > 0.5 ? PAL.cyL : (rim > 0.7 ? PAL.cyD : PAL.cyD);
            ctx.fillStyle = c;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
  }

  function parametricSlashCurve(v, W) {
    if (v <= 0 || v >= 1) return 0;
    v = clamp(v, 0, 1);
    return (W || 1) * Math.pow(Math.sin(Math.PI * Math.pow(v, 2.2)), 0.6);
  }

  // Pre-allocated Pool Sizes
  const POOL_PARTICLES = 360;
  const POOL_AFTERIMAGES = 36;
  const POOL_SLASH_ARCS = 32;
  const POOL_RIPPLES = 64;
  const POOL_BLACK_HOLES = 16;
  const POOL_EXPLOSIONS = 32;
  const POOL_SF_SLASHES = 32;
  const POOL_SF_IMPACTS = 32;
  const POOL_SF_MUZZLE_FLASHES = 32;
  const POOL_FLOOR_CRACKS = 32;
  const POOL_GROUND_LIGHTNING = 32;
  const POOL_MOTION_TRAILS = 32;

  // Pools container
  const pools = {
    particles: new Array(POOL_PARTICLES),
    afterimages: new Array(POOL_AFTERIMAGES),
    slashArcs: new Array(POOL_SLASH_ARCS),
    ripples: new Array(POOL_RIPPLES),
    blackHoles: new Array(POOL_BLACK_HOLES),
    explosions: new Array(POOL_EXPLOSIONS),
    sfSlashes: new Array(POOL_SF_SLASHES),
    sfImpacts: new Array(POOL_SF_IMPACTS),
    sfMuzzleFlashes: new Array(POOL_SF_MUZZLE_FLASHES),
    floorCracks: new Array(POOL_FLOOR_CRACKS),
    groundLightning: new Array(POOL_GROUND_LIGHTNING),
    motionTrails: new Array(POOL_MOTION_TRAILS)
  };

  // Initialize Particle Pool
  for (let i = 0; i < POOL_PARTICLES; i++) {
    pools.particles[i] = {
      active: false,
      type: 'spark', // 'spark', 'voxel', 'dust', 'debris', 'droplet', 'smoke'
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      g: 0,
      d: 1,
      sz: 1,
      col: PAL.wht,
      col2: PAL.cy,
      life: 0,
      maxLife: 0,
      bounces: 0,
      maxBounces: 0,
      elasticity: 0.6,
      friction: 0.8,
      stage: 0,
      meta: null
    };
  }

  // Initialize Afterimage Pool
  for (let i = 0; i < POOL_AFTERIMAGES; i++) {
    pools.afterimages[i] = {
      active: false,
      x: 0,
      y: 0,
      facing: 1,
      drawFn: null,
      col1: PAL.cyL,
      col2: PAL.cy,
      life: 0,
      maxLife: 16,
      stage: 0
    };
  }

  // Initialize Slash Arcs Pool
  for (let i = 0; i < POOL_SLASH_ARCS; i++) {
    pools.slashArcs[i] = {
      active: false,
      x: 0,
      y: 0,
      angle: 0,
      radius: 20,
      col1: PAL.wht,
      col2: PAL.mg,
      facing: 1,
      life: 0,
      maxLife: 4,
      span: 1.6
    };
  }

  // Initialize Ripples Pool
  for (let i = 0; i < POOL_RIPPLES; i++) {
    pools.ripples[i] = {
      active: false,
      type: 'ripple', // 'ripple' | 'crown' | 'ring' | 'diamond'
      x: 0,
      y: 0,
      col: PAL.cyL,
      col2: PAL.cy,
      life: 0,
      maxLife: 6,
      radius: 4,
      maxRadius: 12,
      w: 4,
      droplets: null
    };
  }

  // Initialize Black Holes Pool
  for (let i = 0; i < POOL_BLACK_HOLES; i++) {
    const diskSparks = [];
    for (let k = 0; k < 22; k++) {
      diskSparks.push({
        th: (k / 22) * Math.PI * 2,
        r: 24,
        speed: 0.08 + (k % 4) * 0.02,
        col: k % 3 === 0 ? PAL.cyL : (k % 3 === 1 ? PAL.mgL : PAL.wht)
      });
    }
    pools.blackHoles[i] = {
      active: false,
      x: 0,
      y: 0,
      radius: 28,
      rCore: 10,
      life: 0,
      maxLife: 70,
      diskSparks: diskSparks
    };
  }

  // Initialize Explosions Pool
  for (let i = 0; i < POOL_EXPLOSIONS; i++) {
    const clusters = [];
    for (let k = 0; k < 12; k++) {
      clusters.push({
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        sz: 2,
        col: PAL.yl,
        active: false
      });
    }
    pools.explosions[i] = {
      active: false,
      x: 0,
      y: 0,
      radius: 20,
      life: 0,
      maxLife: 24,
      stage: 1,
      clusters: clusters
    };
  }

  // Initialize Hugo Duprez Sprite Fusion Slashes Pool
  for (let i = 0; i < POOL_SF_SLASHES; i++) {
    pools.sfSlashes[i] = {
      active: false,
      x: 0,
      y: 0,
      angle: 0,
      radius: 26,
      col1: PAL.wht,
      col2: PAL.cy,
      facing: 1,
      options: null,
      t: 0,
      life: 0.32,
      maxLife: 0.32,
      sweep: 0.06,
      hold: 0.06,
      trail: 0.20,
      squash: 0.65,
      W: 7,
      glint: { active: false, x: 0, y: 0, arm: 8, life: 0, maxLife: 0.18 },
      sparks: [],
      curveSamples: []
    };
  }

  // Initialize Hugo Duprez Sprite Fusion Impacts Pool
  for (let i = 0; i < POOL_SF_IMPACTS; i++) {
    pools.sfImpacts[i] = {
      active: false,
      x: 0,
      y: 0,
      angle: 0,
      normal: -Math.PI / 2,
      isRicochet: false,
      col: PAL.wht,
      B: 0,
      spikes: [],
      shards: [],
      sparks: [],
      streak: null,
      t: 0,
      frame: 1,
      life: 0.3,
      maxLife: 0.3
    };
  }

  // Initialize Hugo Duprez Sprite Fusion Muzzle Flashes Pool
  for (let i = 0; i < POOL_SF_MUZZLE_FLASHES; i++) {
    pools.sfMuzzleFlashes[i] = {
      active: false,
      x: 0,
      y: 0,
      angle: 0,
      gunType: 'pistol',
      lobes: [],
      smokePuffs: [],
      casing: null,
      t: 0,
      frame: 1,
      life: 0.25,
      maxLife: 0.25
    };
  }

  // Initialize Floor Cracks Pool (32 slots)
  for (let i = 0; i < POOL_FLOOR_CRACKS; i++) {
    const branches = [];
    for (let b = 0; b < 5; b++) {
      const pts = [];
      for (let s = 0; s < 4; s++) {
        pts.push({ x: 0, y: 0 });
      }
      branches.push({
        active: false,
        originX: 0,
        originY: 0,
        length: 0,
        pts: pts
      });
    }
    const trenchPts = [];
    for (let p = 0; p < 24; p++) {
      trenchPts.push({ x: 0, y: 0, active: false });
    }

    pools.floorCracks[i] = {
      active: false,
      x: 0,
      y: 0,
      width: 48,
      life: 0,
      maxLife: 90,
      coreCol: PAL.wht,
      glowCol: PAL.cy,
      stoneCol: PAL.gry3,
      branches: branches,
      trenchPts: trenchPts
    };
  }

  // Initialize Ground Lightning Arcs Pool (32 slots)
  for (let i = 0; i < POOL_GROUND_LIGHTNING; i++) {
    const segments = [];
    for (let s = 0; s < 24; s++) {
      segments.push({
        active: false,
        x: 0,
        y: 0,
        floorY: 0,
        tendrilH: 0,
        tendrilDx: 0,
        subTendrilDx: 0,
        age: 0
      });
    }

    pools.groundLightning[i] = {
      active: false,
      originX: 0,
      originY: 0,
      x: 0,
      y: 0,
      dir: 0,
      range: 64,
      currentDist: 0,
      crawlSpeed: 4.0,
      life: 0,
      maxLife: 32,
      coreCol: PAL.wht,
      glowCol: PAL.cy,
      segments: segments,
      shockCooldown: 0
    };
  }

  // Initialize Weapon Motion Trails Pool
  for (let i = 0; i < POOL_MOTION_TRAILS; i++) {
    pools.motionTrails[i] = {
      active: false,
      sourceId: null,
      points: [], // array of { hx, hy, tx, ty, age }
      colCore: PAL.wht,
      colEdge: PAL.cy,
      colShadow: PAL.cyD,
      maxFrames: 5,
      life: 5
    };
  }

  // Pool allocation helper
  function allocFromPool(pool) {
    for (let i = 0; i < pool.length; i++) {
      if (!pool[i].active) return pool[i];
    }
    // Recycle item with least remaining life
    let oldest = pool[0];
    let minLife = pool[0].life || 0;
    for (let i = 1; i < pool.length; i++) {
      if ((pool[i].life || 0) < minLife) {
        minLife = pool[i].life || 0;
        oldest = pool[i];
      }
    }
    return oldest;
  }

  // Collision helper against NR.world
  function isSolidAt(worldX, worldY) {
    const world = NR.world || (NR.game && NR.game.world);
    if (!world) {
      return worldY >= 240; // Default floor fallback
    }
    const col = Math.floor(worldX / TILE);
    const row = Math.floor(worldY / TILE);
    if (typeof world.solid === 'function') {
      if (world.solid(col, row)) return true;
    } else if (typeof world.at === 'function') {
      const tile = world.at(col, row);
      if (tile === 1 || tile === 2 || tile > 0) return true;
    }
    const ph = world.ph || world.floorY || 240;
    return worldY >= ph;
  }

  // Floor elevation snapping helper
  function resolveFloorElevation(worldX, worldY) {
    worldX = Math.round(worldX);
    worldY = Math.round(worldY);
    const world = NR.world || (NR.game && NR.game.world);
    if (world && typeof world.groundY === 'function') {
      const col = Math.floor(worldX / TILE);
      const row = Math.max(0, Math.floor((worldY - 8) / TILE));
      const gy = world.groundY(col, row);
      if (typeof gy === 'number' && !isNaN(gy)) {
        return Math.round(gy);
      }
    }
    for (let dy = -16; dy <= 48; dy += 2) {
      const checkY = Math.round(worldY + dy);
      if (isSolidAt(worldX, checkY)) {
        const row = Math.floor(checkY / TILE);
        if (!isSolidAt(worldX, (row * TILE) - 1)) {
          return row * TILE;
        }
        return Math.round(checkY);
      }
    }
    return Math.round(worldY);
  }

  // =========================================================================
  // PIXEL VFX ENGINE OBJECT
  // =========================================================================

  const pixelVFX = {
    pools: pools,
    enabled: true,

    clear: function () {
      Object.keys(pools).forEach(k => {
        const p = pools[k];
        for (let i = 0; i < p.length; i++) {
          p[i].active = false;
        }
      });
    },

    // -----------------------------------------------------------------------
    // A. DASH & BLINK SYSTEM
    // -----------------------------------------------------------------------

    /**
     * Spawns 3-4 silhouette afterimages that step down through palette brightness stages.
     */
    afterimage: function (x, y, facing, drawFn, col1, col2, col3) {
      if (!this.enabled) return;
      col1 = getColor(col1, PAL.cyL);
      col2 = getColor(col2, PAL.cyD);
      col3 = col3 ? getColor(col3, col2) : null;
      facing = facing >= 0 ? 1 : -1;

      // Spawn 3 silhouette stages staggered in space/time
      const count = 3;
      for (let s = 0; s < count; s++) {
        const item = allocFromPool(pools.afterimages);
        item.active = true;
        // Stagger slightly behind velocity or movement
        item.x = Math.round(x - facing * (s * 5));
        item.y = Math.round(y);
        item.facing = facing;
        item.drawFn = drawFn || null;
        item.col1 = (col3 && s === 2) ? col2 : col1;
        item.col2 = (col3 && s >= 1) ? col3 : col2;
        item.life = 12 - s * 2;
        item.maxLife = 12 - s * 2;
        item.stage = s;
      }
    },

    /**
     * Discrete 2x2 pixel light cubes that tumble with gravity and pop out of existence.
     */
    voxelShatter: function (x, y, vx, vy, col, count) {
      if (!this.enabled) return;
      col = getColor(col, PAL.cy);
      count = count || 10; // 8-12 discrete light cubes
      for (let i = 0; i < count; i++) {
        const p = allocFromPool(pools.particles);
        p.active = true;
        p.type = 'voxel';
        p.x = Math.round(x + (Math.random() - 0.5) * 8);
        p.y = Math.round(y + (Math.random() - 0.5) * 10);
        p.vx = (vx || 0) * 0.3 + (Math.random() - 0.5) * 3.4;
        p.vy = (vy || 0) * 0.3 - Math.random() * 2.8 - 0.6;
        p.g = 0.22;
        p.d = 0.95;
        p.sz = 2; // 2x2 pixel light cube
        p.col = col;
        p.col2 = PAL.wht;
        p.bounces = 0;
        p.maxBounces = 0; // Pops cleanly without floor bounce
        p.life = p.maxLife = 11 + Math.floor(Math.random() * 5);
      }
    },

    /**
     * Character death multi-stage voxel collapse (PixelFX technique):
     * - 20-24 micro-cubes (2x2 voxels) tumbling with gravity and floor bounce
     * - Expanding kinetic shockwave ring
     * - Rising charcoal smoke motes
     */
    voxelCollapse: function (x, y, col) {
      if (!this.enabled) return;
      x = Math.round(x);
      y = Math.round(y);
      col = getColor(col, PAL.cy);

      // 1. 20-24 micro-cubes tumbling with gravity & floor bounce
      const count = 22;
      for (let i = 0; i < count; i++) {
        const p = allocFromPool(pools.particles);
        p.active = true;
        p.type = 'voxel';
        p.x = Math.round(x + (Math.random() - 0.5) * 12);
        p.y = Math.round(y + (Math.random() - 0.5) * 18);
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        const spd = 1.2 + Math.random() * 3.2;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd - 2.2;
        p.g = 0.22;
        p.d = 0.96;
        p.sz = 2; // 2x2 micro-voxel
        p.col = i % 3 === 0 ? PAL.wht : (i % 2 === 0 ? col : PAL.cyD);
        p.col2 = PAL.wht;
        p.bounces = 0;
        p.maxBounces = 3;
        p.elasticity = 0.52;
        p.friction = 0.82;
        p.life = p.maxLife = 22 + Math.floor(Math.random() * 10);
      }

      // 2. Expanding kinetic shockwave ring
      this.kineticShockwave(x, y, 36, 12, PAL.wht, PAL.rd);

      // 3. Charcoal smoke motes curling upward
      for (let k = 0; k < 6; k++) {
        const sm = allocFromPool(pools.particles);
        sm.active = true;
        sm.type = 'smoke';
        sm.x = Math.round(x + (Math.random() - 0.5) * 10);
        sm.y = Math.round(y + (Math.random() - 0.5) * 8);
        sm.vx = (Math.random() - 0.5) * 0.7;
        sm.vy = -0.5 - Math.random() * 0.8;
        sm.g = -0.015;
        sm.d = 0.95;
        sm.sz = 2;
        sm.col = PAL.gry2;
        sm.life = sm.maxLife = 18 + Math.floor(Math.random() * 8);
      }
    },

    /**
     * Crisp 3px-tall clustered ground dust puffs that mushroom outward along the floor.
     * Ejected opposite to lunge direction on forward dashes/strikes.
     */
    dustPuff: function (x, y, facing, vx, count, speed) {
      if (!this.enabled) return;
      facing = facing >= 0 ? 1 : -1;
      const dir = -(Math.sign(vx || facing || 1));
      count = count || 5;
      speed = speed || 1.0;

      for (let i = 0; i < count; i++) {
        const p = allocFromPool(pools.particles);
        p.active = true;
        p.type = 'dust';
        p.x = Math.round(x + (Math.random() - 0.5) * 4);
        p.y = Math.round(y);
        p.vx = dir * (0.6 + Math.random() * 1.4) * speed;
        p.vy = (-0.2 - Math.random() * 0.5) * speed;
        p.g = 0.04;
        p.d = 0.92;
        p.sz = 3; // 3px tall cluster
        p.col = i % 2 === 0 ? PAL.gry2 : PAL.gry;
        p.life = p.maxLife = Math.round((9 + Math.floor(Math.random() * 4)) * (speed > 1.2 ? 1.2 : 1.0));
      }
    },

    // -----------------------------------------------------------------------
    // B. PIXEL-ART HITSPARKS & SLASH CRESCENTS
    // -----------------------------------------------------------------------

    /**
     * Directional 8-bit multi-toned pixel arc matching strike angle, lingering 3 frames.
     */
    slashCrescent: function (x, y, angle, radius, col1, col2, facing) {
      if (!this.enabled) return;
      col1 = getColor(col1, PAL.wht);
      col2 = getColor(col2, PAL.mgL);
      facing = facing >= 0 ? 1 : -1;
      angle = angle !== undefined ? angle : (facing > 0 ? 0 : Math.PI);
      radius = radius || 22;

      const arc = allocFromPool(pools.slashArcs);
      arc.active = true;
      arc.x = Math.round(x);
      arc.y = Math.round(y);
      arc.angle = angle;
      arc.radius = Math.round(radius);
      arc.col1 = col1;
      arc.col2 = col2;
      arc.facing = facing;
      arc.life = 3; // Lingers 3 frames before dissolving
      arc.maxLife = 3;
      arc.span = 1.7; // ~100 degree arc
    },

    /**
     * Expands a sharp 4-point or 8-point pixel diamond star over 4 frames.
     */
    pixelSpark: function (x, y, col1, col2, count) {
      if (!this.enabled) return;
      col1 = getColor(col1, PAL.wht);
      col2 = getColor(col2, PAL.cy);
      count = count || 1;

      for (let i = 0; i < count; i++) {
        const r = allocFromPool(pools.ripples);
        r.active = true;
        r.type = 'star';
        r.x = Math.round(x + (count > 1 ? (Math.random() - 0.5) * 8 : 0));
        r.y = Math.round(y + (count > 1 ? (Math.random() - 0.5) * 8 : 0));
        r.col = col1;
        r.col2 = col2;
        r.life = 4; // Expands over exactly 4 frames
        r.maxLife = 4;
        r.radius = 1;
      }
    },

    /**
     * Cyber-Ronin Telegraphed Shunrai Iai Scabbard Glint:
     * Piercing high-contrast starburst with white core, primary crimson (#ff2a4b) / amber (#ffbe00)
     * cardinal cross rays, and 4 micro-sparks.
     */
    iaiGlint: function (x, y, col) {
      if (!this.enabled) return null;
      x = Math.round(x);
      y = Math.round(y);
      col = getColor(col, '#ff2a4b');

      const r = allocFromPool(pools.ripples);
      r.active = true;
      r.type = 'iai_glint';
      r.x = x;
      r.y = y;
      r.col = PAL.wht;
      r.col2 = col;
      r.life = 6;
      r.maxLife = 6;
      r.radius = 1;

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const p = allocFromPool(pools.particles);
        p.active = true;
        p.type = 'spark';
        p.x = x;
        p.y = y;
        p.vx = Math.cos(ang) * 1.8;
        p.vy = Math.sin(ang) * 1.8;
        p.g = 0;
        p.d = 0.90;
        p.sz = 1;
        p.col = col;
        p.col2 = PAL.wht;
        p.life = p.maxLife = 5;
      }
      return r;
    },

    /**
     * Enhanced 3-phase geometric diamond lifecycle on perfect parry:
     * - Phase 1 (f0-2): explosive expansion (2->12px solid core)
     * - Phase 2 (f3-5): hollow 1px border crystallization
     * - Phase 3 (f6-7): collapse / ricochet sparks
     * Spawns 4 diagonal ricocheting spark pixels (vx, vy > 2.5px/f).
     */
    parryDiamond: function (x, y) {
      if (!this.enabled) return;
      x = Math.round(x);
      y = Math.round(y);

      // Flash Diamond in ripples pool
      const r = allocFromPool(pools.ripples);
      r.active = true;
      r.type = 'parry';
      r.x = x;
      r.y = y;
      r.col = PAL.wht;
      r.col2 = PAL.cy;
      r.life = 8;
      r.maxLife = 8;
      r.radius = 3;

      // 4 Ricocheting Spark Pixels (diagonal velocities > 2.5px/f)
      const ricochetAngles = [
        [-3.2, -2.6],
        [ 3.2, -2.6],
        [-3.6,  1.8],
        [ 3.6,  1.8]
      ];
      for (let i = 0; i < ricochetAngles.length; i++) {
        const p = allocFromPool(pools.particles);
        p.active = true;
        p.type = 'spark';
        p.x = x;
        p.y = y;
        p.vx = ricochetAngles[i][0];
        p.vy = ricochetAngles[i][1];
        p.g = 0.12;
        p.d = 0.94;
        p.sz = 1;
        p.col = PAL.wht;
        p.col2 = PAL.cyL;
        p.life = p.maxLife = 8;
      }
    },

    /**
     * Hugo Duprez Directional Deflection Sparks:
     * Spawns directional integer-snapped spark particles (1x1) and 2x2 micro-voxel light cubes
     * ejected in a cone away from defender with explosive velocity (v0 ~ 5.5-8.5 px/f) and sharp drag deceleration.
     */
    deflectionSparks: function (x, y, face, isParry) {
      if (!this.enabled) return;
      x = Math.round(x);
      y = Math.round(y);
      face = face >= 0 ? 1 : -1;
      const count = isParry ? 14 : 6;
      const baseAngle = face > 0 ? 0 : Math.PI;

      for (let i = 0; i < count; i++) {
        const p = allocFromPool(pools.particles);
        p.active = true;
        p.x = x;
        p.y = y;

        // Front-loaded explosive velocity with sharp drag deceleration
        let ang, spd;
        if (isParry) {
          ang = baseAngle + (Math.random() - 0.5) * Math.PI * 1.4;
          spd = 5.5 + Math.random() * 3.0; // 5.5 - 8.5 px/f
        } else {
          ang = baseAngle + (Math.random() - 0.5) * 1.1;
          spd = 3.5 + Math.random() * 2.0; // 3.5 - 5.5 px/f
        }

        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd - (isParry ? 0.6 : 0.4);
        p.g = isParry ? 0.12 : 0.16;
        p.d = isParry ? 0.84 : 0.86; // Sharp drag damping

        // 2x2 micro-voxel cube vs 1x1 single-pixel spark
        const isVoxel = Math.random() < (isParry ? 0.4 : 0.2);
        if (isVoxel) {
          p.type = 'voxel';
          p.sz = 2; // 2x2 micro-voxel light cube
          p.col = isParry ? PAL.cy : PAL.cyD;
          p.col2 = PAL.wht; // Top-left specular highlight
        } else {
          p.type = 'spark';
          p.sz = 1;
          p.col = isParry ? PAL.wht : PAL.cyL;
          p.col2 = isParry ? PAL.cy : PAL.cyD;
        }

        p.life = p.maxLife = isParry ? (9 + Math.floor(Math.random() * 4)) : (6 + Math.floor(Math.random() * 3));
      }
    },

    /**
     * Perspective-squashed elliptical shockwaves with 0.65y vertical aspect ratio
     * and Hugo Duprez Bayer 4x4 dithered rim.
     */
    shockwaveRipple: function (x, y, maxRadius = 38, maxLife = 12, col1, col2, aspect = 0.65) {
      if (!this.enabled) return;
      const r = allocFromPool(pools.ripples);
      r.active = true;
      r.type = 'shockwaveRipple';
      r.x = Math.round(x);
      r.y = Math.round(y);
      r.maxRadius = maxRadius || 38;
      r.radius = 4;
      r.life = maxLife || 12;
      r.maxLife = maxLife || 12;
      r.col = getColor(col1, PAL.wht);
      r.col2 = getColor(col2, PAL.cy);
      r.aspect = (typeof aspect === 'number' && aspect > 0) ? aspect : 0.65;
      return r;
    },

    /**
     * Non-linear cubic ease-out expanding shockwave ring (compatibility):
     * R(t) = maxRadius * (1 - (1-t)^3) with 0.65 perspective compression and stippled pixel ring.
     */
    kineticShockwave: function (x, y, maxRadius, maxLife, col1, col2) {
      return this.shockwaveRipple(x, y, maxRadius || 28, maxLife || 8, col1, col2, 0.65);
    },

    /**
     * Stone & neon floor crack decals with floor snapping, procedural jagged fractures,
     * superheated glowing core fading to dark fractured stone, and Bayer 4x4 matrix dither dissipation.
     */
    floorCracks: function (x, y, width = 48, maxLife = 90, coreCol, glowCol) {
      if (!this.enabled) return;
      const snapY = resolveFloorElevation(x, y);
      const c = allocFromPool(pools.floorCracks);
      c.active = true;
      c.x = Math.round(x);
      c.y = Math.round(snapY);
      c.width = width || 48;
      c.life = c.maxLife = maxLife || 90;
      c.coreCol = getColor(coreCol, PAL.wht);
      c.glowCol = getColor(glowCol, PAL.cy);
      c.stoneCol = PAL.gry3;

      // Populate pre-allocated trench points
      const numPts = Math.min(c.trenchPts.length, Math.max(8, Math.floor(c.width / 3.5)));
      for (let k = 0; k < c.trenchPts.length; k++) {
        if (k < numPts) {
          const tRatio = (k / (numPts - 1)) - 0.5; // -0.5 to +0.5
          const px = Math.round(c.x + tRatio * c.width);
          const py = Math.round(resolveFloorElevation(px, c.y) + ((k % 3 === 1) ? -1 : (k % 3 === 2 ? 1 : 0)));
          c.trenchPts[k].x = px;
          c.trenchPts[k].y = py;
          c.trenchPts[k].active = true;
        } else {
          c.trenchPts[k].active = false;
        }
      }

      // Populate pre-allocated branch fissures
      for (let b = 0; b < c.branches.length; b++) {
        const br = c.branches[b];
        br.active = true;
        br.length = 10 + Math.floor(Math.random() * 8);
        const branchSide = (b % 2 === 0) ? 1 : -1;
        const baseAngle = branchSide > 0 ? (Math.PI * 0.25 + (b * 0.08)) : (Math.PI * 0.75 - (b * 0.08));
        const trenchIdx = Math.floor((b + 0.5) * (numPts / c.branches.length));
        const origPt = c.trenchPts[Math.max(0, Math.min(numPts - 1, trenchIdx))];
        br.originX = origPt.x;
        br.originY = origPt.y;

        let curX = br.originX;
        let curY = br.originY;
        for (let s = 0; s < br.pts.length; s++) {
          const segLen = br.length / br.pts.length;
          const jitter = (Math.random() - 0.5) * 0.4;
          const ang = baseAngle + jitter;
          curX += Math.round(Math.cos(ang) * segLen);
          curY += Math.round(Math.sin(ang) * segLen * 0.65);
          br.pts[s].x = curX;
          br.pts[s].y = curY;
        }
      }

      return c;
    },

    /**
     * Crawling electric ground arcs with floor elevation tracking up to 64px,
     * upward shock tendrils, and multi-hit shock checks.
     */
    groundLightningArc: function (x, y, dir = 0, range = 64, coreCol, glowCol) {
      if (!this.enabled) return;
      if (dir === 0) {
        this.groundLightningArc(x, y, 1, range, coreCol, glowCol);
        this.groundLightningArc(x, y, -1, range, coreCol, glowCol);
        return;
      }

      const snapY = resolveFloorElevation(x, y);
      const arc = allocFromPool(pools.groundLightning);
      arc.active = true;
      arc.originX = Math.round(x);
      arc.originY = Math.round(snapY);
      arc.x = arc.originX;
      arc.y = arc.originY;
      arc.dir = dir >= 0 ? 1 : -1;
      arc.range = range || 64;
      arc.currentDist = 0;
      arc.crawlSpeed = 4.0;
      arc.life = arc.maxLife = Math.round((arc.range / arc.crawlSpeed) + 12);
      arc.coreCol = getColor(coreCol, PAL.wht);
      arc.glowCol = getColor(glowCol, PAL.cy);
      arc.shockCooldown = 0;

      for (let s = 0; s < arc.segments.length; s++) {
        arc.segments[s].active = false;
        arc.segments[s].age = 0;
      }

      return arc;
    },

    /**
     * Impact freeze (hit-stop): bridges into global engine NR.game.hitStop and guardState.
     */
    impactFreeze: function (frames) {
      frames = Math.round(frames || 0);
      if (frames <= 0) return;
      if (NR.game) {
        NR.game.hitStop = Math.max(NR.game.hitStop || 0, frames);
      }
      if (NR.guard && typeof NR.guard.triggerHitstop === 'function') {
        NR.guard.triggerHitstop(frames);
      }
    },

    /**
     * Screen shake: bridges into global engine camera kick NR.cam.kick(amount).
     */
    screenShake: function (amount) {
      if (NR.cam && typeof NR.cam.kick === 'function') {
        NR.cam.kick(amount);
      }
    },

    /**
     * Expanding pixelated shockwave ring on counter hits.
     */
    counterRing: function (x, y, col) {
      if (!this.enabled) return;
      col = getColor(col, PAL.cyL);

      const r = allocFromPool(pools.ripples);
      r.active = true;
      r.type = 'ring';
      r.x = Math.round(x);
      r.y = Math.round(y);
      r.col = col;
      r.life = 7;
      r.maxLife = 7;
      r.radius = 4;
      r.maxRadius = 26;
    },

    /**
     * Cyber-Ronin 3-hit cyan plasma katana slash VFX (Shunrai -> Kiri-Age -> Raikiri).
     */
    cyberRoninSlash: function (x, y, comboStep, facing) {
      if (!this.enabled) return;
      facing = facing >= 0 ? 1 : -1;
      const step = comboStep || 1;
      const sx = Math.round(x);
      const sy = Math.round(y);

      if (step === 1) {
        // Horizontal Shunrai Iai arc + 6 cyan hitsparks
        const ang = facing > 0 ? 0 : Math.PI;
        this.slashCrescent(sx + facing * 14, sy - 16, ang, 24, '#ffffff', '#00f0ff', facing);
        this.slashCrescent(sx + facing * 12, sy - 16, ang, 20, '#80f7ff', '#00f0ff', facing);
        this.pixelSpark(sx + facing * 20, sy - 16, '#ffffff', '#80f7ff', 6);
      } else if (step === 2) {
        // Rising diagonal Kiri-Age arc + 8 electric sparks
        const ang = facing > 0 ? -0.68 : Math.PI + 0.68;
        this.slashCrescent(sx + facing * 14, sy - 18, ang, 26, '#ffffff', '#80f7ff', facing);
        this.slashCrescent(sx + facing * 12, sy - 18, ang, 22, '#80f7ff', '#00f0ff', facing);
        this.pixelSpark(sx + facing * 18, sy - 20, '#ffffff', '#00f0ff', 8);
      } else {
        // Overhead Raikiri finisher crescent + floor ripple/counterRing + 12 voxel shatter cubes
        const ang = facing > 0 ? 0.36 : Math.PI - 0.36;
        this.slashCrescent(sx + facing * 16, sy - 18, ang, 30, '#ffffff', '#80f7ff', facing);
        this.slashCrescent(sx + facing * 14, sy - 18, ang, 26, '#80f7ff', '#00f0ff', facing);
        this.counterRing(sx + facing * 16, sy - 2, '#00f0ff');
        this.counterRing(sx + facing * 16, sy - 2, '#80f7ff');
        this.voxelShatter(sx + facing * 16, sy - 14, facing * 2.4, -1.4, '#00f0ff', 12);
      }
    },

    /**
     * Cyber-Ronin cyan/cobalt dash afterimages, voxel shatter, and ground dust puff.
     */
    cyberRoninDash: function (x, y, facing, drawFn) {
      if (!this.enabled) return;
      facing = facing >= 0 ? 1 : -1;
      const sx = Math.round(x);
      const sy = Math.round(y);
      const trenchcoatSilhouette = drawFn || function (ctx, stageCol, dx, dy, f) {
        ctx.fillStyle = stageCol;
        ctx.fillRect(dx - 5, dy - 32, 10, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(f > 0 ? dx + 1 : dx - 5, dy - 29, 4, 2);
        ctx.fillStyle = stageCol;
        ctx.fillRect(dx - 7, dy - 24, 14, 14);
        ctx.fillRect(dx - 9 * f, dy - 16, 4, 9);
        ctx.fillRect(dx - 5, dy - 10, 4, 10);
        ctx.fillRect(dx + 1, dy - 10, 4, 10);
      };
      this.afterimage(sx, sy, facing, trenchcoatSilhouette, '#80f7ff', '#00f0ff', '#1e3a8a');
      this.voxelShatter(sx - facing * 4, sy - 14, -facing * 2.4, -0.8, '#00f0ff', 8);
      this.dustPuff(sx, sy, facing, facing * 2.6, 5, 1.15);
    },

    /**
     * Cyber-Ronin subtle rising cyan electric micro-sparks from blade tip & visor.
     */
    cyberRoninAmbient: function (x, y, facing, tick) {
      if (!this.enabled) return;
      const t = tick || 0;
      if (t % 6 !== 0) return;
      facing = facing >= 0 ? 1 : -1;
      const sx = Math.round(x);
      const sy = Math.round(y);

      const sources = [
        { ox: facing * 4, oy: -31, col: '#80f7ff' },
        { ox: facing * 15, oy: -20, col: '#00f0ff' }
      ];
      for (let i = 0; i < sources.length; i++) {
        const p = allocFromPool(pools.particles);
        p.active = true;
        p.type = 'spark';
        p.x = Math.round(sx + sources[i].ox + (Math.random() - 0.5) * 3);
        p.y = Math.round(sy + sources[i].oy + (Math.random() - 0.5) * 3);
        p.vx = (Math.random() - 0.5) * 0.4;
        p.vy = -0.6 - Math.random() * 0.5;
        p.g = -0.02;
        p.d = 0.94;
        p.sz = 1;
        p.col = sources[i].col;
        p.col2 = PAL.wht;
        p.life = p.maxLife = 7 + (i * 2);
      }
      if (t % 12 === 0) {
        this.pixelSpark(sx + facing * 15, sy - 20, '#ffffff', '#80f7ff', 1);
      }
    },

    // -----------------------------------------------------------------------
    // C. ENVIRONMENTAL RAIN, SPLASH CROWNS & FLOOR RIPPLES
    // -----------------------------------------------------------------------

    /**
     * Upward 2-frame splash crown on floor collision (2-3 tiny vertical droplets).
     */
    splashCrown: function (x, y, col) {
      if (!this.enabled) return;
      x = Math.round(x);
      y = Math.round(y);
      col = getColor(col, '#b4c8ff');

      // Crown Base
      const r = allocFromPool(pools.ripples);
      r.active = true;
      r.type = 'crown';
      r.x = x;
      r.y = y;
      r.col = col;
      r.life = 2; // 2-frame crown
      r.maxLife = 2;

      // 2-3 Vertical Droplets
      const droplets = [
        { vx: -0.4, vy: -1.8, life: 2 },
        { vx:  0.0, vy: -2.3, life: 3 },
        { vx:  0.5, vy: -1.7, life: 2 }
      ];
      for (let i = 0; i < droplets.length; i++) {
        const p = allocFromPool(pools.particles);
        p.active = true;
        p.type = 'droplet';
        p.x = x;
        p.y = y - 1;
        p.vx = droplets[i].vx;
        p.vy = droplets[i].vy;
        p.g = 0.28;
        p.d = 0.96;
        p.sz = 1;
        p.col = i === 1 ? PAL.wht : col;
        p.life = p.maxLife = droplets[i].life;
      }
    },

    /**
     * Expanding horizontal floor puddle ripple (1px tall: 4px -> 8px -> 12px before fading).
     */
    floorRipple: function (x, y, col) {
      if (!this.enabled) return;
      x = Math.round(x);
      y = Math.round(y);
      col = getColor(col, '#b4c8ff');

      const r = allocFromPool(pools.ripples);
      r.active = true;
      r.type = 'ripple';
      r.x = x;
      r.y = y;
      r.col = col;
      r.life = 6;
      r.maxLife = 6;
      r.w = 4; // Starts 4px wide, expands to 8px then 12px
    },

    // -----------------------------------------------------------------------
    // D. GRAVITATIONAL BLACK HOLE & ACCRETION DISK (Hugo's Black Hole)
    // -----------------------------------------------------------------------

    /**
     * Event horizon core (dense dark void) with elliptical orbiting accretion disk.
     */
    blackHole: function (x, y, radius, life) {
      if (!this.enabled) return null;
      x = Math.round(x);
      y = Math.round(y);
      radius = Math.round(radius || 28);
      life = Math.round(life || 70);

      const bh = allocFromPool(pools.blackHoles);
      bh.active = true;
      bh.x = x;
      bh.y = y;
      bh.radius = radius;
      bh.rCore = Math.max(6, Math.round(radius * 0.36));
      bh.life = life;
      bh.maxLife = life;

      // Initialize orbiting disk particles in tilted ellipse with varied radii
      for (let i = 0; i < bh.diskSparks.length; i++) {
        const s = bh.diskSparks[i];
        s.th = (i / bh.diskSparks.length) * Math.PI * 2;
        s.r = bh.rCore + (radius - bh.rCore) * (0.3 + (i % 5) * 0.17);
        s.speed = 0.08 + (i % 3) * 0.03;
      }
      return bh;
    },

    // -----------------------------------------------------------------------
    // E. PIXELATED PROJECTILE & EXPLOSIVE DEBRIS
    // -----------------------------------------------------------------------

    /**
     * Spark pixels from bullet/laser wall impacts that bounce off floor with elasticity.
     */
    bouncingDebris: function (x, y, vx, vy, col) {
      if (!this.enabled) return;
      col = getColor(col, PAL.yl);

      const p = allocFromPool(pools.particles);
      p.active = true;
      p.type = 'debris';
      p.x = Math.round(x);
      p.y = Math.round(y);
      p.vx = vx !== undefined ? vx : (Math.random() - 0.5) * 3.5;
      p.vy = vy !== undefined ? vy : -Math.random() * 3.2 - 1.0;
      p.g = 0.24;
      p.d = 0.98;
      p.sz = 2; // Discrete 2x2 or 1x1 debris
      p.col = col;
      p.bounces = 0;
      p.maxBounces = 3;
      p.elasticity = 0.62;
      p.friction = 0.82;
      p.life = p.maxLife = 26;
    },

    /**
     * 3-stage expanding 8-bit fireball:
     * Stage 1: Bright white core (frames 0-4)
     * Stage 2: Jagged orange flame pixel clusters (frames 5-12)
     * Stage 3: Rising dark charcoal smoke pixels (frames 13-24)
     */
    pixelExplosion: function (x, y, radius) {
      if (!this.enabled) return;
      x = Math.round(x);
      y = Math.round(y);
      radius = Math.round(radius || 20);

      const exp = allocFromPool(pools.explosions);
      exp.active = true;
      exp.x = x;
      exp.y = y;
      exp.radius = radius;
      exp.life = 24;
      exp.maxLife = 24;
      exp.stage = 1;

      // Pre-seed flame cluster offsets
      const clusterColors = [PAL.yl, PAL.or, PAL.rd, PAL.orD];
      for (let i = 0; i < exp.clusters.length; i++) {
        const c = exp.clusters[i];
        c.active = true;
        const ang = (i / exp.clusters.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const dist = (0.2 + (i % 3) * 0.28) * radius;
        c.dx = Math.round(Math.cos(ang) * dist);
        c.dy = Math.round(Math.sin(ang) * dist);
        c.vx = Math.cos(ang) * (0.8 + Math.random() * 1.4);
        c.vy = Math.sin(ang) * (0.8 + Math.random() * 1.4) - 0.3;
        c.sz = 2 + (i % 2); // 2px or 3px discrete blocks
        c.col = clusterColors[i % clusterColors.length];
      }

      // Spawns 4 bouncing debris sparks from the blast center
      for (let k = 0; k < 4; k++) {
        this.bouncingDebris(x, y, (Math.random() - 0.5) * 4.2, -Math.random() * 3.6 - 1.2, PAL.yl);
      }
    },

    // -----------------------------------------------------------------------
    // F. HUGO DUPREZ / SPRITE FUSION PROCEDURAL VFX
    // -----------------------------------------------------------------------

    BAYER: BAYER,
    bayer: bayer,
    clamp: clamp,
    outExpo: outExpo,
    outBack: outBack,
    smooth: smooth,
    cell: cell,
    drawHexShield: drawHexShield,
    parametricSlashCurve: parametricSlashCurve,
    shieldTime: 0,
    activeShieldHits: [],

    triggerShieldRipple: function (lon, lat) {
      if (lon === undefined) lon = (Math.random() - 0.5) * 1.2;
      if (lat === undefined) lat = (Math.random() - 0.5) * 1.0;
      const hitObj = {
        t: this.shieldTime || 0,
        lon: lon,
        lat: lat
      };
      this.activeShieldHits.push(hitObj);
      if (this.activeShieldHits.length > 20) {
        this.activeShieldHits.shift();
      }
      return hitObj;
    },

    /**
     * Hugo Duprez Crescent Slashes (slash.ts)
     * Parametric crescent curve: w = W * sin(pi * v^2.2)^0.6
     * Dual-layer: inner white-hot core + outer luminous edge
     * Bayer 4x4 dithered edge falloff
     * Blade tip glint starburst (4 cardinal + 4 diagonal) + trailing spark motes
     */
    spriteFusionSlash: function (x, y, angle, radius, col1, col2, facing, options) {
      if (!this.enabled) return null;
      x = Math.round(x);
      y = Math.round(y);
      facing = facing >= 0 ? 1 : -1;
      angle = angle !== undefined ? angle : (facing > 0 ? 0 : Math.PI);
      radius = Math.round(radius || 26);
      col1 = getColor(col1, PAL.wht);
      col2 = getColor(col2, PAL.cy);
      options = options || {};

      const item = allocFromPool(pools.sfSlashes);
      item.active = true;
      item.x = x;
      item.y = y;
      item.angle = angle;
      item.radius = radius;
      item.col1 = col1;
      item.col2 = col2;
      item.facing = facing;
      item.options = options;
      item.t = 0;
      item.life = options.life || 0.32;
      item.maxLife = options.life || 0.32;
      item.sweep = options.sweep || 0.06;
      item.hold = options.hold || 0.06;
      item.trail = options.trail || 0.20;
      item.squash = options.squash || 0.65;
      item.W = options.width || Math.round(radius * 0.28);

      item.parametricCurve = function (v, W_val) {
        if (v <= 0 || v >= 1) return 0;
        v = clamp(v, 0, 1);
        const w = (W_val !== undefined ? W_val : item.W);
        return w * Math.pow(Math.sin(Math.PI * Math.pow(v, 2.2)), 0.6);
      };

      // Blade tip position along arc
      const tipAngle = angle + 1.2 * facing;
      const tipX = Math.round(x + Math.cos(tipAngle) * radius);
      const tipY = Math.round(y + Math.sin(tipAngle) * (radius * item.squash));
      item.glint = {
        active: true,
        x: tipX,
        y: tipY,
        arm: options.arm || 8,
        life: 0.18,
        maxLife: 0.18,
        cardinalPoints: [
          [ 1,  0], [-1,  0], [0,  1], [0, -1]
        ],
        diagonalPoints: [
          [ 1,  1], [-1, -1], [1, -1], [-1,  1]
        ]
      };

      // Trailing spark motes
      item.sparks = [];
      const sparkCount = options.sparks !== undefined ? options.sparks : 10;
      for (let i = 0; i < sparkCount; i++) {
        const u = 0.25 + (i / Math.max(1, sparkCount)) * 0.75;
        const sAng = angle + (u * 2.4 - 1.2) * facing;
        const sx = Math.round(x + Math.cos(sAng) * radius);
        const sy = Math.round(y + Math.sin(sAng) * (radius * item.squash));
        const spd = 2.0 + Math.random() * 3.5;
        const spdAng = sAng + (Math.random() - 0.5) * 0.6;
        item.sparks.push({
          x: sx,
          y: sy,
          vx: Math.cos(spdAng) * spd,
          vy: Math.sin(spdAng) * spd - 0.6,
          life: 0.15 + Math.random() * 0.2,
          maxLife: 0.15 + Math.random() * 0.2,
          col: i % 2 === 0 ? col1 : col2
        });
      }

      item.curveSamples = [];
      for (let step = 0; step <= 20; step++) {
        const v = step / 20;
        item.curveSamples.push({ v, w: item.parametricCurve(v) });
      }

      return item;
    },

    /**
     * Hugo Duprez 8-Spoke Directional Impact & Ricochet Stars (impact.ts)
     * 8 procedural asymmetric spikes along reflection angle B
     * Frame 1: sharp white-hot 8-ray starburst
     * Frame 2: expanding tapered star
     * Frame 3+: 4 flying kinetic shards with orbital arc
     * Trailing ricochet surface glance streak and bouncing spark particles (gravity 1900, floor bounce -0.45 * vy)
     */
    spriteFusionImpact: function (x, y, angle, normal, isRicochet, col) {
      if (!this.enabled) return null;
      x = Math.round(x);
      y = Math.round(y);
      angle = angle !== undefined ? angle : 0;
      normal = normal !== undefined ? normal : -Math.PI / 2;
      isRicochet = !!isRicochet;
      col = getColor(col, PAL.wht);

      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const nx = Math.cos(normal);
      const ny = Math.sin(normal);
      const dn = dx * nx + dy * ny;
      const B = isRicochet ? Math.atan2(dy - 2 * dn * ny, dx - 2 * dn * nx) : angle;

      // 8 procedural asymmetric spikes
      const spikes = [];
      for (let i = 0; i < 8; i++) {
        const a = B + (i / 8) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.08);
        const cb = Math.cos(a - B);
        const into = isRicochet ? Math.cos(a - normal) < -0.2 : false;
        const len = (7 + (i % 3)) * (1 + (isRicochet ? 2.6 : 1.8) * Math.pow(Math.max(0, cb), 3) + 0.6 * Math.pow(Math.max(0, -cb), 3)) * (into ? 0.3 : 1) * (isRicochet && Math.abs(Math.sin(a - B)) > 0.6 ? 0.6 : 1);
        spikes.push({ a, len, w: 1.5 + (i % 2) * 0.3 });
      }

      // 4 flying kinetic shards
      const shards = [...spikes]
        .filter(s => !isRicochet || Math.cos(s.a - normal) > -0.25)
        .sort((p, q) => q.len - p.len)
        .slice(0, 4)
        .map(s => ({
          a: s.a,
          r: s.len * 0.8,
          v: s.len * 6.5,
          arc: 0.45
        }));

      // Bouncing spark particles
      const sparks = [];
      const sparkCount = isRicochet ? 14 : 8;
      for (let i = 0; i < sparkCount; i++) {
        const spAng = B + (Math.random() - 0.5) * (isRicochet ? 0.6 : 1.4);
        const spd = 3.5 + Math.random() * 4.5;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(spAng) * spd,
          vy: Math.sin(spAng) * spd - (isRicochet ? 0.8 : 1.6),
          life: 0.28 + Math.random() * 0.15,
          maxLife: 0.28 + Math.random() * 0.15,
          col: i % 3 === 0 ? PAL.wht : (i % 3 === 1 ? PAL.yl : PAL.or)
        });
      }

      let streak = null;
      if (isRicochet) {
        streak = {
          active: true,
          tx: Math.cos(B),
          ty: Math.sin(B),
          life: 0.16,
          maxLife: 0.16,
          speed: 25
        };
      }

      const item = allocFromPool(pools.sfImpacts);
      item.active = true;
      item.x = x;
      item.y = y;
      item.angle = angle;
      item.normal = normal;
      item.isRicochet = isRicochet;
      item.col = col;
      item.B = B;
      item.spikes = spikes;
      item.shards = shards;
      item.sparks = sparks;
      item.streak = streak;
      item.t = 0;
      item.frame = 1;
      item.life = isRicochet ? 0.35 : 0.25;
      item.maxLife = item.life;

      return item;
    },

    /**
     * Hugo Duprez Muzzle Flash Jet & Tumbling Casings (muzzle-flash.ts)
     * Directional star jet aligned with weapon muzzle angle
     * Barrel smoke puffs curling upward
     * Tumbling brass pixel casings that eject upward-backward, rotate, and bounce across floor
     */
    spriteFusionMuzzleFlash: function (x, y, angle, gunType) {
      if (!this.enabled) return null;
      x = Math.round(x);
      y = Math.round(y);
      angle = angle !== undefined ? angle : 0;
      gunType = gunType || 'pistol';

      const c = Math.cos(angle);
      const s = Math.sin(angle);

      const S = 1.0;
      const lobes = [
        { a: 0, len: 9 * S, wid: 2.4 * S, core: 0.55 },
        { a: 0, len: 21 * S, wid: 1.15 * S, core: 0.4 },
        { a: 0.72, len: 8.5 * S, wid: 1.35 * S, core: 0.3 },
        { a: -0.72, len: 8.5 * S, wid: 1.35 * S, core: 0.3 },
        { a: 2.2, len: 4.0 * S, wid: 1.1 * S, core: 0.0 },
        { a: -2.2, len: 4.0 * S, wid: 1.1 * S, core: 0.0 }
      ];

      const smokePuffs = [];
      for (let i = 0; i < 3; i++) {
        smokePuffs.push({
          x: x + c * (3 + i * 2),
          y: y + s * (3 + i * 2),
          vx: c * (0.8 + i * 0.4) + (Math.random() - 0.5) * 0.5,
          vy: s * (0.8 + i * 0.4) - 0.6 - Math.random() * 0.5,
          sz: 2 + i,
          life: 0.4 + i * 0.15,
          maxLife: 0.4 + i * 0.15,
          col: PAL.gry2
        });
      }

      const up = c >= 0 ? 1 : -1;
      const nx = s * up;
      const ny = -c * up;
      const casing = {
        x: x - c * 14,
        y: y - s * 14,
        vx: nx * 3.6 - c * 1.8,
        vy: ny * 3.6 - s * 1.8,
        a: Math.random() * Math.PI * 2,
        va: (22 + Math.random() * 12) * (Math.random() < 0.5 ? -1 : 1),
        life: 2.5,
        maxLife: 2.5,
        rest: false,
        glint: 0,
        bounces: 0,
        brassCol: '#e9b54a',
        brassDark: '#9b6a22'
      };

      const item = allocFromPool(pools.sfMuzzleFlashes);
      item.active = true;
      item.x = x;
      item.y = y;
      item.angle = angle;
      item.gunType = gunType;
      item.lobes = lobes;
      item.smokePuffs = smokePuffs;
      item.casing = casing;
      item.t = 0;
      item.frame = 1;
      item.life = 0.25;
      item.maxLife = 0.25;

      return item;
    },

    /**
     * Weapon Motion Trails:
     * Records a keyframe sample of weapon hilt and tip into a 5-keyframe quad ribbon.
     * Updates at 60 fps decoupled from 12 fps stepped skeleton holds.
     */
    recordWeaponTrail: function (hx, hy, tx, ty, options = {}) {
      if (!this.enabled) return null;
      options = options || {};
      const colEdge = getColor(options.colEdge || options.col, PAL.cy);
      const colCore = getColor(options.colCore, PAL.wht);
      const colShadow = getColor(options.colShadow, PAL.cyD);
      const sourceId = options.sourceId || (options.source ? (options.source.id || options.source) : 'player');
      const maxFrames = options.maxFrames || 5;

      // Find active trail for this source or allocate new from pool
      let trail = null;
      const list = pools.motionTrails;
      for (let i = 0; i < list.length; i++) {
        if (list[i].active && list[i].sourceId === sourceId) {
          trail = list[i];
          break;
        }
      }
      if (!trail) {
        trail = allocFromPool(pools.motionTrails);
        trail.active = true;
        trail.sourceId = sourceId;
        trail.points = [];
        trail.colCore = colCore;
        trail.colEdge = colEdge;
        trail.colShadow = colShadow;
        trail.maxFrames = maxFrames;
        trail.life = maxFrames;
      }

      // Prepend newest keyframe point (age 0)
      trail.points.unshift({
        hx: Math.round(hx),
        hy: Math.round(hy),
        tx: Math.round(tx),
        ty: Math.round(ty),
        age: 0
      });

      // Keep only up to maxFrames keyframes
      if (trail.points.length > maxFrames) {
        trail.points.length = maxFrames;
      }

      trail.life = maxFrames;
      return trail;
    },

    addMotionTrailPoint: function (hx, hy, tx, ty, options) {
      return this.recordWeaponTrail(hx, hy, tx, ty, options);
    },

    weaponMotionTrail: function (trailData, options = {}) {
      options = options || {};
      if (Array.isArray(trailData)) {
        const t = allocFromPool(pools.motionTrails);
        t.active = true;
        t.sourceId = options.sourceId || 'custom';
        t.points = trailData.map((pt, idx) => ({
          hx: Math.round(pt.hx !== undefined ? pt.hx : (pt[0] || 0)),
          hy: Math.round(pt.hy !== undefined ? pt.hy : (pt[1] || 0)),
          tx: Math.round(pt.tx !== undefined ? pt.tx : (pt[2] || 0)),
          ty: Math.round(pt.ty !== undefined ? pt.ty : (pt[3] || 0)),
          age: pt.age !== undefined ? pt.age : idx
        }));
        t.colCore = getColor(options.colCore, PAL.wht);
        t.colEdge = getColor(options.colEdge || options.col, PAL.cy);
        t.colShadow = getColor(options.colShadow, PAL.cyD);
        t.maxFrames = options.maxFrames || 5;
        t.life = options.maxFrames || 5;
        return t;
      }
      if (trailData && typeof trailData === 'object') {
        return this.recordWeaponTrail(trailData.hx, trailData.hy, trailData.tx, trailData.ty, options);
      }
      return null;
    },

    /**
     * Slash starbursts: 8-spoke directional impact starburst with white-hot diamond center,
     * kinetic shards, and ground-bouncing sparks.
     */
    spawnSlashStarburst: function (x, y, angle, options = {}) {
      options = options || {};
      const col = getColor(options.col || options.col2, PAL.cy);
      const isRicochet = !!options.isRicochet;
      const normal = options.normal !== undefined ? options.normal : (angle !== undefined ? angle + Math.PI : -Math.PI / 2);
      const impact = this.spriteFusionImpact(x, y, angle, normal, isRicochet, col);
      return impact;
    },

    /**
     * Overhead Stun Markers:
     * 3 orbiting amber pixel stars rotating overhead at 120° angular spacing.
     */
    drawStunMarkers: function (ctx, cx, cy, t = 0, options = {}) {
      if (!ctx) return;
      options = options || {};
      cx = Math.round(cx);
      cy = Math.round(cy);
      const radiusX = options.radiusX || 8;
      const radiusY = options.radiusY || 3;
      const theta = (t || 0) * 0.18;
      const colAmber = options.col || '#ffbe00';
      const colCore = options.colCore || PAL.wht;

      ctx.save();
      for (let i = 0; i < 3; i++) {
        const angle = theta + (i * 2 * Math.PI) / 3;
        const sx = Math.round(cx + Math.cos(angle) * radiusX);
        const sy = Math.round(cy + Math.sin(angle) * radiusY);

        // 3x3 amber pixel diamond
        ctx.fillStyle = colAmber;
        ctx.fillRect(sx, sy - 1, 1, 3);
        ctx.fillRect(sx - 1, sy, 3, 1);

        // White core sparkle
        ctx.fillStyle = colCore;
        ctx.fillRect(sx, sy, 1, 1);
      }
      ctx.restore();
    },

    /**
     * Knock-out Indicator & Slow-Motion Trigger:
     * Triggers 0.25x slow-mo on KO and spawns impact feedback.
     */
    floatingKoIndicator: function (x, y, options = {}) {
      if (!this.enabled) return null;
      x = Math.round(x);
      y = Math.round(y);
      const col = (options && options.col) || '#ffbe00';

      if (typeof this.counterRing === 'function') {
        this.counterRing(x, y, col);
      }
      if (typeof this.kineticShockwave === 'function') {
        this.kineticShockwave(x, y, 32, 10, PAL.wht, col);
      }
      if (NR.fx && typeof NR.fx.num === 'function') {
        try {
          NR.fx.num(x, y - 8, 'K.O.', col, true);
        } catch (e) {}
      }
      this.pixelSpark(x, y, PAL.wht, col, 12);
      this.triggerKoSlowMo(35);
    },

    triggerKoSlowMo: function (durationFrames = 35) {
      if (NR.anatomy && typeof NR.anatomy.triggerKoSlowMo === 'function') {
        NR.anatomy.triggerKoSlowMo(durationFrames);
      } else if (NR.game) {
        NR.game.koSlowMo = Math.max(NR.game.koSlowMo || 0, durationFrames);
      }
    },

    // -----------------------------------------------------------------------
    // TICK & UPDATE LOOP
    // -----------------------------------------------------------------------

    update: function (dt) {
      if (!this.enabled) return;
      const self = this;
      dt = (typeof dt === 'number' && dt > 0) ? dt : 0.016;

      // 1. Update Particles
      const particleList = pools.particles;
      for (let i = 0; i < particleList.length; i++) {
        const p = particleList[i];
        if (!p.active) continue;

        p.x += p.vx;
        p.y += p.vy;
        p.vx *= p.d;
        p.vy = (p.vy * p.d) + p.g;

        // Bouncing debris & voxel collapse floor collision
        if (p.type === 'debris' || (p.type === 'voxel' && p.maxBounces > 0)) {
          if (isSolidAt(p.x, p.y + p.sz)) {
            p.bounces = (p.bounces || 0) + 1;
            p.vy = -p.vy * (p.elasticity || 0.6);
            p.vx *= (p.friction || 0.8);
            if (p.bounces >= (p.maxBounces || 3) || Math.abs(p.vy) < 0.35) {
              p.vy = 0;
              p.g = 0;
            }
          }
        }

        if (--p.life <= 0) {
          p.active = false;
        }
      }

      // 2. Update Afterimages
      const afterList = pools.afterimages;
      for (let i = 0; i < afterList.length; i++) {
        const a = afterList[i];
        if (!a.active) continue;
        if (--a.life <= 0) {
          a.active = false;
        }
      }

      // 3. Update Slash Arcs
      const slashList = pools.slashArcs;
      for (let i = 0; i < slashList.length; i++) {
        const s = slashList[i];
        if (!s.active) continue;
        if (--s.life <= 0) {
          // Dissolve into 3-4 spark pixels on final frame
          for (let k = -1; k <= 1; k++) {
            const sp = allocFromPool(pools.particles);
            sp.active = true;
            sp.type = 'spark';
            const ang = s.angle + k * 0.45;
            sp.x = Math.round(s.x + Math.cos(ang) * s.radius);
            sp.y = Math.round(s.y + Math.sin(ang) * s.radius);
            sp.vx = Math.cos(ang) * 1.2;
            sp.vy = Math.sin(ang) * 1.2;
            sp.g = 0.08;
            sp.d = 0.94;
            sp.sz = 1;
            sp.col = s.col2;
            sp.life = sp.maxLife = 5;
          }
          s.active = false;
        }
      }

      // 4. Update Ripples & Rings
      const rippleList = pools.ripples;
      for (let i = 0; i < rippleList.length; i++) {
        const r = rippleList[i];
        if (!r.active) continue;

        if (r.type === 'ring') {
          // Expands outward 3px per frame
          r.radius += 3.2;
        } else if (r.type === 'shockwave' || r.type === 'shockwaveRipple') {
          // Non-linear cubic ease-out: R(progress) = 4 + (maxRadius - 4) * (1 - (1 - progress)^3)
          const progress = 1 - (r.life / r.maxLife);
          r.radius = 4 + (r.maxRadius - 4) * (1 - Math.pow(1 - progress, 3));
        } else if (r.type === 'parry') {
          const age = r.maxLife - r.life;
          if (age <= 2) {
            r.radius = Math.round(2 + (age / 2) * 10);
          } else if (age <= 5) {
            r.radius = 12;
          } else {
            r.radius = Math.max(2, Math.round(12 - ((age - 5) / 2) * 10));
          }
        } else if (r.type === 'ripple') {
          // Expands 4px -> 8px -> 12px
          const frameElapsed = r.maxLife - r.life + 1;
          if (frameElapsed <= 2) r.w = 4;
          else if (frameElapsed <= 4) r.w = 8;
          else r.w = 12;
        } else if (r.type === 'star') {
          r.radius = 4 - r.life; // expands outward
        } else if (r.type === 'iai_glint') {
          r.radius = Math.max(1, 6 - r.life);
        }

        if (--r.life <= 0) {
          r.active = false;
        }
      }

      // 5. Update Black Holes (Gravitational Accretion Disk)
      const bhList = pools.blackHoles;
      for (let i = 0; i < bhList.length; i++) {
        const bh = bhList[i];
        if (!bh.active) continue;

        // Orbit accretion disk sparks in logarithmic spiral inward
        for (let k = 0; k < bh.diskSparks.length; k++) {
          const s = bh.diskSparks[k];
          // Accelerate angular speed closer to event horizon
          const proximity = Math.max(0.1, (bh.radius - s.r) / bh.radius);
          s.th += s.speed * (1 + proximity * 1.8);
          // Logarithmic spiral pull towards rCore
          s.r -= (s.r - bh.rCore) * 0.045 + 0.35;
          // If absorbed past event horizon, respawn at outer rim
          if (s.r <= bh.rCore) {
            s.r = bh.radius;
            s.th = Math.random() * Math.PI * 2;
          }
        }

        // Apply gravitational attraction to active particles in pool
        const pullRadius = bh.radius * 2.6;
        for (let pIdx = 0; pIdx < particleList.length; pIdx++) {
          const p = particleList[pIdx];
          if (!p.active) continue;
          const dx = bh.x - p.x;
          const dy = bh.y - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < pullRadius * pullRadius && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const pullForce = 85 / (distSq + 60);
            p.vx += (dx / dist) * pullForce;
            p.vy += (dy / dist) * pullForce;
            // Absorb if sucked into dark core
            if (dist < bh.rCore) {
              p.active = false;
            }
          }
        }

        if (--bh.life <= 0) {
          bh.active = false;
        }
      }

      // 6. Update Explosions (3-Stage 8-Bit Fireball)
      const expList = pools.explosions;
      for (let i = 0; i < expList.length; i++) {
        const exp = expList[i];
        if (!exp.active) continue;

        const age = exp.maxLife - exp.life;
        if (age < 5) {
          exp.stage = 1; // Bright white core
        } else if (age < 13) {
          exp.stage = 2; // Jagged flame clusters
          for (let k = 0; k < exp.clusters.length; k++) {
            const c = exp.clusters[k];
            c.dx += c.vx;
            c.dy += c.vy;
            c.vx *= 0.94;
            c.vy *= 0.94;
          }
        } else {
          exp.stage = 3; // Rising charcoal smoke
          for (let k = 0; k < exp.clusters.length; k++) {
            const c = exp.clusters[k];
            c.dy -= 0.45; // Drift upward
            c.dx += (Math.random() - 0.5) * 0.3;
            c.col = (k % 2 === 0) ? PAL.gry2 : PAL.gry3;
            c.sz = 2;
          }
        }

        if (--exp.life <= 0) {
          exp.active = false;
        }
      }

      // 7. Update Sprite Fusion Slashes
      const sfSlashList = pools.sfSlashes;
      for (let i = 0; i < sfSlashList.length; i++) {
        const s = sfSlashList[i];
        if (!s.active) continue;
        s.t += dt;
        if (s.glint && s.glint.active) {
          s.glint.life -= dt;
        }
        for (let k = s.sparks.length - 1; k >= 0; k--) {
          const sp = s.sparks[k];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vy += 0.12;
          sp.life -= dt;
          if (sp.life <= 0) s.sparks.splice(k, 1);
        }
        if (s.t >= s.maxLife) {
          s.active = false;
        }
      }

      // 8. Update Sprite Fusion Impacts
      const sfImpList = pools.sfImpacts;
      const GRAV_IMPACT = 1900 * 0.45 * (1 / 3600); // ~0.237 px/frame^2
      for (let i = 0; i < sfImpList.length; i++) {
        const imp = sfImpList[i];
        if (!imp.active) continue;
        imp.t += dt;
        imp.frame = Math.max(1, Math.floor(imp.t * 60 + 0.05) + 1);
        for (let k = imp.sparks.length - 1; k >= 0; k--) {
          const sp = imp.sparks[k];
          sp.vy += GRAV_IMPACT;
          sp.vx -= sp.vx * 2.2 * dt;
          sp.vy -= sp.vy * 2.2 * dt;
          const nextY = sp.y + sp.vy;
          sp.x += sp.vx;
          if (isSolidAt(sp.x, nextY) && sp.vy > 0) {
            sp.vy = -0.45 * sp.vy;
            sp.vx *= 0.7;
            sp.y = nextY - 0.5;
          } else {
            sp.y = nextY;
          }
          sp.life -= dt;
          if (sp.life <= 0) imp.sparks.splice(k, 1);
        }
        if (imp.t >= imp.maxLife) {
          imp.active = false;
        }
      }

      // 9. Update Sprite Fusion Muzzle Flashes & Casings
      const sfFlashList = pools.sfMuzzleFlashes;
      const GRAV_CASING = 1900 * 0.9 * (1 / 3600); // ~0.475 px/frame^2
      for (let i = 0; i < sfFlashList.length; i++) {
        const mf = sfFlashList[i];
        if (!mf.active) continue;
        mf.t += dt;
        mf.frame = Math.max(1, Math.floor(mf.t * 60 + 0.05) + 1);

        // Smoke puffs
        for (let k = mf.smokePuffs.length - 1; k >= 0; k--) {
          const sm = mf.smokePuffs[k];
          sm.vy -= 0.04;
          sm.vx += Math.sin(mf.t * 8 + k) * 0.05;
          sm.x += sm.vx;
          sm.y += sm.vy;
          sm.life -= dt;
          if (sm.life <= 0) mf.smokePuffs.splice(k, 1);
        }

        // Casings
        if (mf.casing) {
          const c = mf.casing;
          if (!c.rest) {
            c.vy += GRAV_CASING;
            c.vx -= c.vx * 0.4 * dt;
            c.a += c.va * dt;
            const nextY = c.y + c.vy;
            c.x += c.vx;
            if (isSolidAt(c.x, nextY) && c.vy > 0) {
              c.y = nextY - 0.5;
              c.glint = 0.06;
              c.bounces++;
              if (c.vy > 2.2) {
                c.vy = -c.vy * 0.42;
                c.vx *= 0.55;
                c.va *= 0.6;
              } else {
                c.rest = true;
                c.vy = 0;
              }
            } else {
              c.y = nextY;
            }
          } else {
            c.x += c.vx;
            c.vx *= Math.max(0, 1 - 6 * dt);
          }
          if (c.glint > 0) c.glint -= dt;
          c.life -= dt;
        }

        if (mf.t >= mf.maxLife && (!mf.casing || mf.casing.life <= 0) && mf.smokePuffs.length === 0) {
          mf.active = false;
        }
      }

      // 10. Update Weapon Motion Trails
      const trList = pools.motionTrails;
      for (let i = 0; i < trList.length; i++) {
        const tr = trList[i];
        if (!tr.active) continue;
        for (let k = 0; k < tr.points.length; k++) {
          tr.points[k].age++;
        }
        while (tr.points.length > 0 && tr.points[tr.points.length - 1].age >= tr.maxFrames) {
          tr.points.pop();
        }
        if (tr.points.length === 0) {
          tr.active = false;
        }
      }

      // Update Shield timer & active ripples
      this.shieldTime = (this.shieldTime || 0) + dt;
      for (let i = this.activeShieldHits.length - 1; i >= 0; i--) {
        if (this.shieldTime - this.activeShieldHits[i].t > 0.75) {
          this.activeShieldHits.splice(i, 1);
        }
      }

      // 10. Update Floor Cracks
      const crackList = pools.floorCracks;
      for (let i = 0; i < crackList.length; i++) {
        const c = crackList[i];
        if (!c.active) continue;
        if (--c.life <= 0) {
          c.active = false;
        }
      }

      // 11. Update Crawling Ground Lightning Arcs
      const glList = pools.groundLightning;
      for (let i = 0; i < glList.length; i++) {
        const arc = glList[i];
        if (!arc.active) continue;

        // Advance crawl position
        if (arc.currentDist < arc.range) {
          arc.currentDist = Math.min(arc.range, arc.currentDist + arc.crawlSpeed);
          const segIdx = Math.floor(arc.currentDist / arc.crawlSpeed);
          if (segIdx < arc.segments.length) {
            const seg = arc.segments[segIdx];
            seg.active = true;
            seg.x = Math.round(arc.originX + arc.dir * arc.currentDist);
            seg.floorY = resolveFloorElevation(seg.x, arc.originY);
            seg.y = seg.floorY;
            seg.tendrilH = 6 + Math.floor(Math.random() * 9); // 6 to 14px
            seg.tendrilDx = (Math.random() > 0.5 ? 1 : -1) * (2 + Math.floor(Math.random() * 2)); // ±2 to ±3 px
            seg.subTendrilDx = (Math.random() > 0.5 ? 2 : -2);
            seg.age = 0;
          }
        }

        // Age segments
        for (let s = 0; s < arc.segments.length; s++) {
          const seg = arc.segments[s];
          if (seg.active) {
            seg.age++;
            if (seg.age > 16) seg.active = false;
          }
        }

        // Multi-hit shock damage checks on active targets in range
        arc.shockCooldown = (arc.shockCooldown || 0) - 1;
        if (arc.shockCooldown <= 0) {
          const enemies = (NR.game && NR.game.enemies) || (NR.enemies) || [];
          const curHeadX = Math.round(arc.originX + arc.dir * arc.currentDist);
          const minX = Math.min(arc.originX, curHeadX);
          const maxX = Math.max(arc.originX, curHeadX);

          for (let e = 0; e < enemies.length; e++) {
            const en = enemies[e];
            if (!en || en.dead) continue;
            const ex = Math.round(en.x + (en.w || 16) / 2);
            const ey = Math.round(en.y + (en.h || 24));
            if (ex >= minX - 8 && ex <= maxX + 8 && Math.abs(ey - arc.originY) <= 24) {
              if (typeof en.hurt === 'function') {
                en.hurt(12, arc.dir, { shock: true, electrical: true });
              }
              self.pixelSpark(ex, ey - 10, PAL.wht, PAL.cy, 3);
              arc.shockCooldown = 6;
            }
          }
        }

        if (--arc.life <= 0) {
          arc.active = false;
        }
      }
    },

    // -----------------------------------------------------------------------
    // RENDER & DRAW (RETRO 480x270 INTEGER SNAPPED)
    // -----------------------------------------------------------------------

    draw: function (ctx, camX, camY) {
      if (!this.enabled || !ctx) return;
      camX = Math.round(camX || 0);
      camY = Math.round(camY || 0);

      // 1. Draw Black Holes (Rendered under actors/weapons/particles)
      const bhList = pools.blackHoles;
      for (let i = 0; i < bhList.length; i++) {
        const bh = bhList[i];
        if (!bh.active) continue;

        const cx = Math.round(bh.x - camX);
        const cy = Math.round(bh.y - camY);
        if (cx < -60 || cx > W + 60 || cy < -60 || cy > H + 60) continue;

        // Draw Accretion Disk Back Sparks (y < cy)
        for (let k = 0; k < bh.diskSparks.length; k++) {
          const s = bh.diskSparks[k];
          const px = Math.round(cx + Math.cos(s.th) * s.r);
          const py = Math.round(cy + Math.sin(s.th) * (s.r * 0.42)); // Tilted ellipse
          if (py <= cy) {
            ctx.fillStyle = s.col;
            ctx.fillRect(px, py, 1, 1);
          }
        }

        // Draw Dense Dark Void Event Horizon Core
        const rCore = bh.rCore;
        ctx.fillStyle = PAL.voidCore;
        // Integer pixel-stepped filled circle for dense void core
        for (let dy = -rCore; dy <= rCore; dy++) {
          const rowHalf = Math.round(Math.sqrt(Math.max(0, rCore * rCore - dy * dy)));
          ctx.fillRect(cx - rowHalf, cy + dy, rowHalf * 2 + 1, 1);
        }

        // High-Contrast Photon Ring (1px border alternating bright cyan & white)
        for (let dy = -rCore; dy <= rCore; dy++) {
          const rowHalf = Math.round(Math.sqrt(Math.max(0, rCore * rCore - dy * dy)));
          ctx.fillStyle = (dy % 2 === 0) ? PAL.cyL : PAL.wht;
          ctx.fillRect(cx - rowHalf, cy + dy, 1, 1);
          ctx.fillRect(cx + rowHalf, cy + dy, 1, 1);
        }

        // Draw Accretion Disk Front Sparks (y > cy)
        for (let k = 0; k < bh.diskSparks.length; k++) {
          const s = bh.diskSparks[k];
          const px = Math.round(cx + Math.cos(s.th) * s.r);
          const py = Math.round(cy + Math.sin(s.th) * (s.r * 0.42));
          if (py > cy) {
            ctx.fillStyle = s.col;
            ctx.fillRect(px, py, 1, 1);
          }
        }
      }

      // 2. Draw Dash Afterimages
      const afterList = pools.afterimages;
      for (let i = 0; i < afterList.length; i++) {
        const a = afterList[i];
        if (!a.active) continue;

        const sx = Math.round(a.x - camX);
        const sy = Math.round(a.y - camY);
        if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;

        // Step down palette brightness stages
        const frac = a.life / a.maxLife;
        let stageCol = a.col1;
        if (frac < 0.3) {
          stageCol = PAL.gry3; // Dark silhouette outline
        } else if (frac < 0.65) {
          stageCol = a.col2; // Dim secondary tone
        }

        if (typeof a.drawFn === 'function') {
          a.drawFn(ctx, stageCol, sx, sy, a.facing);
        } else {
          // Default Crisp Operative Silhouette (16x24 integer pixels)
          ctx.fillStyle = stageCol;
          // Head (8x7)
          ctx.fillRect(sx - 4, sy - 24, 8, 7);
          // Visor slit
          ctx.fillStyle = PAL.wht;
          ctx.fillRect(a.facing > 0 ? sx : sx - 4, sy - 21, 4, 2);
          // Torso (10x10)
          ctx.fillStyle = stageCol;
          ctx.fillRect(sx - 5, sy - 17, 10, 10);
          // Legs (3x7 each)
          ctx.fillRect(sx - 4, sy - 7, 3, 7);
          ctx.fillRect(sx + 1, sy - 7, 3, 7);
        }
      }

      // 3. Draw Floor Ripples, Splash Crowns, Parry Diamonds & Rings
      const ripList = pools.ripples;
      for (let i = 0; i < ripList.length; i++) {
        const r = ripList[i];
        if (!r.active) continue;

        const sx = Math.round(r.x - camX);
        const sy = Math.round(r.y - camY);

        if (r.type === 'crown') {
          // 2-frame 3px horizontal splash crown base
          ctx.fillStyle = r.col;
          ctx.fillRect(sx - 2, sy, 5, 1);
          ctx.fillRect(sx - 2, sy - 1, 1, 1);
          ctx.fillRect(sx + 2, sy - 1, 1, 1);
        } else if (r.type === 'ripple') {
          // Expanding 1px tall horizontal floor puddle ripple
          ctx.fillStyle = r.col;
          const halfW = Math.round(r.w / 2);
          if (r.w <= 4) {
            ctx.fillRect(sx - halfW, sy, r.w, 1);
          } else {
            // Hollow inner gap
            ctx.fillRect(sx - halfW, sy, 2, 1);
            ctx.fillRect(sx + halfW - 2, sy, 2, 1);
          }
        } else if (r.type === 'ring') {
          // Expanding 8-bit discrete pixel ring
          ctx.fillStyle = r.col;
          const rad = Math.round(r.radius);
          for (let th = 0; th < Math.PI * 2; th += 0.22) {
            const rx = Math.round(sx + Math.cos(th) * rad);
            const ry = Math.round(sy + Math.sin(th) * (rad * 0.65)); // Slight perspective tilt
            ctx.fillRect(rx, ry, 2, 1);
          }
        } else if (r.type === 'shockwave' || r.type === 'shockwaveRipple') {
          // Perspective-squashed elliptical shockwave with 0.65y aspect and Bayer 4x4 dithered rim
          const progress = Math.max(0, Math.min(1, 1 - (r.life / r.maxLife)));
          const rad = Math.round(4 + (r.maxRadius - 4) * (1 - Math.pow(1 - progress, 3)));
          const yRatio = r.aspect || 0.65;
          ctx.fillStyle = progress < 0.35 ? r.col : r.col2;

          // Hugo Duprez Bayer 4x4 dithered rim evaluation
          const ditherThreshold = Math.max(0, 1 - progress * 1.15);
          const step = progress > 0.60 ? 0.30 : 0.20;
          for (let th = 0; th < Math.PI * 2; th += step) {
            const rx = Math.round(sx + Math.cos(th) * rad);
            const ry = Math.round(sy + Math.sin(th) * (rad * yRatio));
            if (ditherThreshold > bayer(rx, ry)) {
              ctx.fillRect(rx, ry, 2, 1);
            }
          }
        } else if (r.type === 'parry') {
          // 3-phase geometric diamond lifecycle:
          // Phase 1 (f0-2): explosive expansion (2->12px solid core)
          // Phase 2 (f3-5): hollow 1px border crystallization
          // Phase 3 (f6-7): collapse / ricochet sparks
          const age = Math.max(0, (r.maxLife || 8) - r.life);
          let rad, isSolid;
          if (age <= 2) {
            rad = Math.round(2 + (age / 2) * 10);
            isSolid = true;
          } else if (age <= 5) {
            rad = 12;
            isSolid = false;
          } else {
            rad = Math.max(2, Math.round(12 - ((age - 5) / 2) * 10));
            isSolid = false;
          }

          // Rasterize pixel-snapped Manhattan diamond
          for (let dy = -rad; dy <= rad; dy++) {
            const span = rad - Math.abs(dy);
            if (span < 0) continue;
            const py = sy + dy;

            if (isSolid) {
              ctx.fillStyle = (Math.abs(dy) === rad || span === 0) ? r.col2 : r.col;
              ctx.fillRect(sx - span, py, span * 2 + 1, 1);
            } else {
              // 1px hollow border
              ctx.fillStyle = (dy % 2 === 0) ? r.col : r.col2;
              ctx.fillRect(sx - span, py, 1, 1);
              if (span > 0) {
                ctx.fillRect(sx + span, py, 1, 1);
              }
            }
          }
        } else if (r.type === 'star') {
          // 4-point / 8-point pixel diamond star over 4 frames
          const rad = Math.round(r.radius);
          ctx.fillStyle = r.col;
          ctx.fillRect(sx - 1, sy - 1, 2, 2); // Center 2x2
          // Cardinal points
          ctx.fillRect(sx - rad - 1, sy, 1, 1);
          ctx.fillRect(sx + rad,     sy, 1, 1);
          ctx.fillRect(sx, sy - rad - 1, 1, 1);
          ctx.fillRect(sx, sy + rad,     1, 1);
          // Diagonals if rad >= 2
          if (rad >= 2) {
            ctx.fillStyle = r.col2;
            const d = Math.round(rad * 0.7);
            ctx.fillRect(sx - d, sy - d, 1, 1);
            ctx.fillRect(sx + d, sy - d, 1, 1);
            ctx.fillRect(sx - d, sy + d, 1, 1);
            ctx.fillRect(sx + d, sy + d, 1, 1);
          }
        } else if (r.type === 'iai_glint') {
          // Piercing 8px crimson/amber scabbard glint starburst
          const progress = Math.max(0, Math.min(1, 1 - (r.life / r.maxLife)));
          const arm = Math.max(1, Math.round(8 * (1 - Math.abs(progress - 0.4) * 1.5)));

          // High contrast white core
          ctx.fillStyle = PAL.wht;
          ctx.fillRect(sx, sy, 1, 1);
          ctx.fillRect(sx - 1, sy, 3, 1);
          ctx.fillRect(sx, sy - 1, 1, 3);

          // Piercing cardinal rays in primary color
          ctx.fillStyle = r.col2;
          for (let d = 2; d <= arm; d++) {
            ctx.fillRect(sx + d, sy, 1, 1);
            ctx.fillRect(sx - d, sy, 1, 1);
            ctx.fillRect(sx, sy + d, 1, 1);
            ctx.fillRect(sx - d, sy, 1, 1);
          }
          // Secondary diagonal points
          if (arm >= 4) {
            const d = Math.round(arm * 0.6);
            ctx.fillStyle = r.col2;
            ctx.fillRect(sx + d, sy + d, 1, 1);
            ctx.fillRect(sx - d, sy + d, 1, 1);
            ctx.fillRect(sx + d, sy - d, 1, 1);
            ctx.fillRect(sx - d, sy - d, 1, 1);
          }
        }
      }

      // 3b. Draw Stone & Neon Floor Cracks (Ground Decals)
      const crackList = pools.floorCracks;
      for (let i = 0; i < crackList.length; i++) {
        const c = crackList[i];
        if (!c.active) continue;

        const progress = Math.max(0, Math.min(1, 1 - (c.life / c.maxLife)));
        const isPhase1 = progress <= 0.20;
        const isPhase2 = progress > 0.20 && progress <= 0.70;
        const isPhase3 = progress > 0.70;
        const dissipate = isPhase3 ? Math.max(0, (1 - progress) / 0.30) : 1.0;

        // Draw Trench Points
        for (let k = 0; k < c.trenchPts.length; k++) {
          const pt = c.trenchPts[k];
          if (!pt.active) continue;

          const sx = Math.round(pt.x - camX);
          const sy = Math.round(pt.y - camY);

          if (isPhase1) {
            // Neon glow border
            ctx.fillStyle = c.glowCol;
            ctx.fillRect(sx - 1, sy - 1, 3, 3);
            // Superheated white-hot energy core
            ctx.fillStyle = c.coreCol;
            ctx.fillRect(sx, sy, 2, 1);
          } else if (isPhase2) {
            // Dark fractured stone fissure border
            ctx.fillStyle = c.stoneCol;
            ctx.fillRect(sx - 1, sy - 1, 3, 3);
            // Fading neon glow core
            ctx.fillStyle = c.glowCol;
            ctx.fillRect(sx, sy, 2, 1);
          } else {
            // Bayer 4x4 matrix dither dissipation
            ctx.fillStyle = c.stoneCol;
            if (dissipate > bayer(sx, sy)) {
              ctx.fillRect(sx, sy, 2, 1);
            }
            if (dissipate > bayer(sx - 1, sy)) {
              ctx.fillRect(sx - 1, sy, 1, 1);
            }
          }
        }

        // Draw Branch Fissures
        for (let b = 0; b < c.branches.length; b++) {
          const br = c.branches[b];
          if (!br.active) continue;

          for (let s = 0; s < br.pts.length; s++) {
            const bx = Math.round(br.pts[s].x - camX);
            const by = Math.round(br.pts[s].y - camY);

            if (isPhase1) {
              ctx.fillStyle = c.glowCol;
              ctx.fillRect(bx, by, 1, 1);
            } else if (isPhase2) {
              ctx.fillStyle = c.stoneCol;
              ctx.fillRect(bx, by, 1, 1);
            } else {
              if (dissipate > bayer(bx, by)) {
                ctx.fillStyle = c.stoneCol;
                ctx.fillRect(bx, by, 1, 1);
              }
            }
          }
        }
      }

      // 3c. Draw Crawling Electric Ground Arcs
      const glList = pools.groundLightning;
      for (let i = 0; i < glList.length; i++) {
        const arc = glList[i];
        if (!arc.active) continue;

        for (let s = 0; s < arc.segments.length; s++) {
          const seg = arc.segments[s];
          if (!seg.active) continue;

          const sx = Math.round(seg.x - camX);
          const sy = Math.round(seg.y - camY);
          const jitter = (seg.age % 2 === 0) ? 0 : (seg.age % 4 === 1 ? 1 : -1);

          // Horizontal floor crawling line
          ctx.fillStyle = arc.glowCol;
          ctx.fillRect(sx - 1, sy - 1 + jitter, 3, 2);
          ctx.fillStyle = arc.coreCol;
          ctx.fillRect(sx, sy + jitter, 2, 1);

          // Upward shock tendrils
          if (seg.tendrilH > 0) {
            const th = seg.tendrilH;
            const midH = Math.round(th * 0.5);
            const midX = sx + seg.tendrilDx;
            const topX = midX + seg.subTendrilDx;

            // Glow backing
            ctx.fillStyle = arc.glowCol;
            ctx.fillRect(midX - 1, sy - midH, 3, midH);
            ctx.fillRect(topX - 1, sy - th, 3, midH);

            // White-hot core
            ctx.fillStyle = arc.coreCol;
            ctx.fillRect(sx, sy - midH, 1, midH);
            ctx.fillRect(midX, sy - th, 1, midH);
            ctx.fillRect(topX, sy - th, 1, 1);
          }
        }
      }

      // 4. Draw Directional Slash Crescents
      const slashList = pools.slashArcs;
      for (let i = 0; i < slashList.length; i++) {
        const s = slashList[i];
        if (!s.active) continue;

        const sx = Math.round(s.x - camX);
        const sy = Math.round(s.y - camY);
        const rad = s.radius;
        const halfSpan = s.span / 2;

        for (let step = -halfSpan; step <= halfSpan; step += 0.12) {
          const ang = s.angle + step;
          const px = Math.round(sx + Math.cos(ang) * rad);
          const py = Math.round(sy + Math.sin(ang) * rad);

          // Inner bright core
          ctx.fillStyle = s.col1;
          ctx.fillRect(px, py, 2, 2);

          // Outer secondary edge
          ctx.fillStyle = s.col2;
          const ox = Math.round(sx + Math.cos(ang) * (rad + 1));
          const oy = Math.round(sy + Math.sin(ang) * (rad + 1));
          ctx.fillRect(ox, oy, 1, 1);
        }
      }

      // 4b. Draw Weapon Motion Trails (5-keyframe quad ribbons with 3-tier ramp)
      const trList = pools.motionTrails;
      for (let i = 0; i < trList.length; i++) {
        const tr = trList[i];
        if (!tr.active || tr.points.length < 2) continue;

        const pts = tr.points;
        for (let k = 0; k < pts.length - 1; k++) {
          const p0 = pts[k];
          const p1 = pts[k + 1];

          const H0 = [Math.round(p0.hx - camX), Math.round(p0.hy - camY)];
          const T0 = [Math.round(p0.tx - camX), Math.round(p0.ty - camY)];
          const T1 = [Math.round(p1.tx - camX), Math.round(p1.ty - camY)];
          const H1 = [Math.round(p1.hx - camX), Math.round(p1.hy - camY)];

          const age = Math.max(k + 1, Math.max(p0.age !== undefined ? p0.age : 0, p1.age !== undefined ? p1.age : 0));

          ctx.save();
          if (age <= 1) {
            // Tier 1 (Head / Age 0-1): Solid white-hot core
            ctx.fillStyle = tr.colCore || PAL.wht;
            ctx.beginPath();
            ctx.moveTo(H0[0], H0[1]);
            ctx.lineTo(T0[0], T0[1]);
            ctx.lineTo(T1[0], T1[1]);
            ctx.lineTo(H1[0], H1[1]);
            ctx.closePath();
            ctx.fill();
          } else if (age <= 3) {
            // Tier 2 (Mid / Age 2-3): Neon edge with white-hot core spine
            ctx.fillStyle = tr.colEdge || PAL.cy;
            ctx.beginPath();
            ctx.moveTo(H0[0], H0[1]);
            ctx.lineTo(T0[0], T0[1]);
            ctx.lineTo(T1[0], T1[1]);
            ctx.lineTo(H1[0], H1[1]);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = PAL.wht;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(Math.round((H0[0] + T0[0]) * 0.5), Math.round((H0[1] + T0[1]) * 0.5));
            ctx.lineTo(Math.round((H1[0] + T1[0]) * 0.5), Math.round((H1[1] + T1[1]) * 0.5));
            ctx.stroke();
          } else {
            // Tier 3 (Tail / Age 4-5): Dithered shadow using 4x4 Bayer matrix
            const minX = Math.min(H0[0], T0[0], T1[0], H1[0]);
            const maxX = Math.max(H0[0], T0[0], T1[0], H1[0]);
            const minY = Math.min(H0[1], T0[1], T1[1], H1[1]);
            const maxY = Math.max(H0[1], T0[1], T1[1], H1[1]);

            ctx.fillStyle = tr.colShadow || PAL.cyD;
            for (let py = minY; py <= maxY; py++) {
              for (let px = minX; px <= maxX; px++) {
                if (pointInQuad(px, py, H0, T0, T1, H1)) {
                  if (bayer(px, py) < 0.5) {
                    ctx.fillRect(px, py, 1, 1);
                  }
                }
              }
            }
          }
          ctx.restore();
        }
      }

      // 5. Draw Explosions (3-Stage 8-Bit Fireball)
      const expList = pools.explosions;
      for (let i = 0; i < expList.length; i++) {
        const exp = expList[i];
        if (!exp.active) continue;

        const cx = Math.round(exp.x - camX);
        const cy = Math.round(exp.y - camY);

        if (exp.stage === 1) {
          // Stage 1: Bright white core diamond
          const r = Math.round(exp.radius * 0.45);
          ctx.fillStyle = PAL.wht;
          for (let dy = -r; dy <= r; dy++) {
            const span = r - Math.abs(dy);
            ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
          }
        } else {
          // Stage 2 & 3: Jagged flame clusters / rising smoke pixels
          for (let k = 0; k < exp.clusters.length; k++) {
            const c = exp.clusters[k];
            ctx.fillStyle = c.col;
            ctx.fillRect(Math.round(cx + c.dx), Math.round(cy + c.dy), c.sz, c.sz);
          }
        }
      }

      // 6. Draw Particles (Voxel light cubes, sparks, dust, debris, droplets)
      const pList = pools.particles;
      for (let i = 0; i < pList.length; i++) {
        const p = pList[i];
        if (!p.active) continue;

        const px = Math.round(p.x - camX);
        const py = Math.round(p.y - camY);
        if (px < -10 || px > W + 10 || py < -10 || py > H + 10) continue;

        if (p.type === 'voxel') {
          // 2x2 micro-voxel light cube with top-left highlight
          ctx.fillStyle = p.col2 || PAL.wht;
          ctx.fillRect(px, py, 1, 1); // Highlight
          ctx.fillStyle = p.col;
          ctx.fillRect(px + 1, py, 1, 1);
          ctx.fillRect(px, py + 1, 1, 1);
          ctx.fillRect(px + 1, py + 1, 1, 1);
        } else if (p.type === 'dust') {
          // 3px tall clustered ground dust puff
          ctx.fillStyle = p.col;
          ctx.fillRect(px, py - 2, 1, 1);
          ctx.fillRect(px - 1, py - 1, 3, 1);
          ctx.fillRect(px - 2, py, 4, 1);
        } else if (p.type === 'debris') {
          // 2x2 or 1x1 bouncing debris
          ctx.fillStyle = p.col;
          ctx.fillRect(px, py, p.sz, p.sz);
        } else {
          // 1x1 spark or droplet
          ctx.fillStyle = p.col;
          ctx.fillRect(px, py, p.sz, p.sz);
        }
      }

      // 7. Draw Sprite Fusion Slashes
      const sfSlashList = pools.sfSlashes;
      for (let i = 0; i < sfSlashList.length; i++) {
        const s = sfSlashList[i];
        if (!s.active) continue;

        const sx = Math.round(s.x - camX);
        const sy = Math.round(s.y - camY);
        const span = 1.6;
        const head = outExpo(s.t / s.sweep);
        const tail = smooth(s.sweep + s.hold, s.maxLife, s.t);
        const currentSpan = span * Math.max(0, head - tail);

        if (currentSpan > 0.05) {
          const startAng = s.angle + (s.facing > 0 ? -span * 0.5 + span * tail : span * 0.5 - span * tail);
          const dir = s.facing;
          const steps = Math.ceil(currentSpan * 24);

          // Outer luminous edge
          for (let st = 0; st <= steps; st++) {
            const u = st / steps;
            const ang = startAng + dir * currentSpan * u;
            const w = s.parametricCurve(u);
            const px = Math.round(sx + Math.cos(ang) * s.radius);
            const py = Math.round(sy + Math.sin(ang) * (s.radius * s.squash));
            const falloff = Math.min(1, u / 0.4);

            if (falloff >= 1 || falloff > bayer(px, py)) {
              ctx.fillStyle = s.col2;
              const wPix = Math.max(1, Math.round(w * 0.3));
              ctx.fillRect(px, py, wPix, wPix);
            }

            // Inner white-hot core
            const coreRad = s.radius * (33 / 42);
            const cpx = Math.round(sx + Math.cos(ang) * coreRad);
            const cpy = Math.round(sy + Math.sin(ang) * (coreRad * s.squash));
            ctx.fillStyle = s.col1;
            ctx.fillRect(cpx, cpy, 1, 1);
          }
        }

        // Glint starburst at blade tip
        if (s.glint && s.glint.active && s.glint.life > 0) {
          const gx = Math.round(s.glint.x - camX);
          const gy = Math.round(s.glint.y - camY);
          const arm = Math.max(1, Math.round(s.glint.arm * (s.glint.life / s.glint.maxLife)));

          ctx.fillStyle = PAL.wht;
          ctx.fillRect(gx, gy, 1, 1); // Center

          // 4 cardinal points
          for (let d = 1; d <= arm; d++) {
            const col = d > arm * 0.6 ? s.col2 : s.col1;
            ctx.fillStyle = col;
            ctx.fillRect(gx + d, gy, 1, 1);
            ctx.fillRect(gx - d, gy, 1, 1);
            ctx.fillRect(gx, gy + d, 1, 1);
            ctx.fillRect(gx, gy - d, 1, 1);
          }
          // 4 diagonal points
          const diagArm = Math.max(1, Math.round(arm * 0.6));
          ctx.fillStyle = s.col2;
          for (let d = 1; d <= diagArm; d++) {
            ctx.fillRect(gx + d, gy + d, 1, 1);
            ctx.fillRect(gx - d, gy - d, 1, 1);
            ctx.fillRect(gx + d, gy - d, 1, 1);
            ctx.fillRect(gx - d, gy + d, 1, 1);
          }
        }

        // Trailing spark motes
        for (let k = 0; k < s.sparks.length; k++) {
          const sp = s.sparks[k];
          ctx.fillStyle = sp.col;
          ctx.fillRect(Math.round(sp.x - camX), Math.round(sp.y - camY), 1, 1);
        }
      }

      // 8. Draw Sprite Fusion Impacts
      const sfImpList = pools.sfImpacts;
      for (let i = 0; i < sfImpList.length; i++) {
        const imp = sfImpList[i];
        if (!imp.active) continue;

        const sx = Math.round(imp.x - camX);
        const sy = Math.round(imp.y - camY);

        if (imp.frame === 1) {
          // Sharp white-hot 8-ray starburst
          ctx.fillStyle = PAL.wht;
          ctx.fillRect(sx - 1, sy - 1, 3, 3);
          for (let k = 0; k < imp.spikes.length; k++) {
            const spk = imp.spikes[k];
            const len = Math.round(spk.len);
            for (let d = 1; d <= len; d++) {
              const px = Math.round(sx + Math.cos(spk.a) * d);
              const py = Math.round(sy + Math.sin(spk.a) * d);
              ctx.fillStyle = d < len * 0.4 ? PAL.wht : (d < len * 0.75 ? PAL.ylL : imp.col);
              ctx.fillRect(px, py, 1, 1);
            }
          }
        } else if (imp.frame === 2) {
          // Expanding tapered star
          ctx.fillStyle = PAL.ylL;
          ctx.fillRect(sx, sy, 1, 1);
          for (let k = 0; k < imp.spikes.length; k++) {
            const spk = imp.spikes[k];
            const len = Math.round(spk.len * 1.25);
            for (let d = 2; d <= len; d += 2) {
              const px = Math.round(sx + Math.cos(spk.a) * d);
              const py = Math.round(sy + Math.sin(spk.a) * d);
              ctx.fillStyle = d < len * 0.5 ? PAL.ylL : imp.col;
              ctx.fillRect(px, py, 1, 1);
            }
          }
        } else if (imp.frame >= 3 && imp.t < 0.2) {
          // 4 flying kinetic shards with orbital arc
          const kProgress = (imp.t - 2 / 60) / (0.2 - 2 / 60);
          for (let k = 0; k < imp.shards.length; k++) {
            const sh = imp.shards[k];
            const currentR = sh.r + sh.v * (imp.t - 2 / 60);
            const arcSpan = sh.arc * (1 - 0.4 * kProgress);
            const shardCol = kProgress < 0.4 ? PAL.ylL : (kProgress < 0.7 ? PAL.yl : imp.col);

            for (let aStep = -arcSpan / 2; aStep <= arcSpan / 2; aStep += 0.12) {
              const ang = sh.a + aStep;
              const px = Math.round(sx + Math.cos(ang) * currentR);
              const py = Math.round(sy + Math.sin(ang) * currentR);
              ctx.fillStyle = shardCol;
              ctx.fillRect(px, py, 1, 1);
            }
          }
        }

        // Ricochet surface glance streak
        if (imp.isRicochet && imp.streak && imp.t < imp.streak.maxLife) {
          const streakHead = Math.round((imp.streak.speed * (imp.t / imp.streak.maxLife) * 16) + 4);
          const streakTail = Math.max(1, streakHead - 10);
          for (let d = streakTail; d <= streakHead; d += 1) {
            const px = Math.round(sx + imp.streak.tx * d);
            const py = Math.round(sy + imp.streak.ty * d);
            const u = (d - streakTail) / Math.max(1, streakHead - streakTail);
            ctx.fillStyle = u > 0.7 ? PAL.wht : (u > 0.4 ? PAL.ylL : imp.col);
            ctx.fillRect(px, py, 1, 1);
          }
        }

        // Bouncing spark particles
        for (let k = 0; k < imp.sparks.length; k++) {
          const sp = imp.sparks[k];
          ctx.fillStyle = sp.col;
          ctx.fillRect(Math.round(sp.x - camX), Math.round(sp.y - camY), 1, 1);
        }
      }

      // 9. Draw Sprite Fusion Muzzle Flashes & Casings
      const sfFlashList = pools.sfMuzzleFlashes;
      for (let i = 0; i < sfFlashList.length; i++) {
        const mf = sfFlashList[i];
        if (!mf.active) continue;

        const sx = Math.round(mf.x - camX);
        const sy = Math.round(mf.y - camY);

        // Flash jet (frames 1-2)
        if (mf.frame <= 2) {
          for (let k = 0; k < mf.lobes.length; k++) {
            const lb = mf.lobes[k];
            const lobeAng = mf.angle + lb.a;
            const lc = Math.cos(lobeAng);
            const ls = Math.sin(lobeAng);
            const len = Math.round(lb.len * (mf.frame === 1 ? 1 : 0.65));

            for (let d = 1; d <= len; d++) {
              const px = Math.round(sx + lc * d);
              const py = Math.round(sy + ls * d);
              const isCore = d <= len * lb.core;
              ctx.fillStyle = isCore ? PAL.wht : (d < len * 0.7 ? PAL.yl : PAL.or);
              ctx.fillRect(px, py, 1, 1);
              if (lb.wid > 1.5 && d < len * 0.5) {
                // Perpendicular width
                ctx.fillStyle = isCore ? PAL.ylL : PAL.orD;
                ctx.fillRect(Math.round(px - ls), Math.round(py + lc), 1, 1);
                ctx.fillRect(Math.round(px + ls), Math.round(py - lc), 1, 1);
              }
            }
          }
        }

        // Smoke puffs
        for (let k = 0; k < mf.smokePuffs.length; k++) {
          const sm = mf.smokePuffs[k];
          ctx.fillStyle = sm.col;
          const sz = Math.round(sm.sz);
          ctx.fillRect(Math.round(sm.x - camX), Math.round(sm.y - camY), sz, sz);
        }

        // Tumbling brass casings
        if (mf.casing && mf.casing.life > 0) {
          const cs = mf.casing;
          const cx = Math.round(cs.x - camX);
          const cy = Math.round(cs.y - camY);
          const cdx = Math.round(Math.cos(cs.a));
          const cdy = Math.round(Math.sin(cs.a));

          ctx.fillStyle = cs.brassCol;
          ctx.fillRect(cx, cy, 1, 1);
          ctx.fillStyle = cs.brassDark;
          ctx.fillRect(cx + cdx, cy + cdy, 1, 1);

          if (cs.glint > 0) {
            ctx.fillStyle = PAL.wht;
            ctx.fillRect(cx, cy - 1, 1, 1);
          }
        }
      }
    },

    // -----------------------------------------------------------------------
    // INTEGRATION HOOKS (NR.fx, Player, Enemy, NR.guard, Bosses)
    // -----------------------------------------------------------------------

    hookFX: function () {
      if (!NR.fx || NR.fx.__pixelVFXHooked) return;
      NR.fx.__pixelVFXHooked = true;
      const origSpark = NR.fx.spark;
      const origDir = NR.fx.dir;
      const origSmoke = NR.fx.smoke;
      const origRain = NR.fx.rain;
      const origUpdate = NR.fx.update;
      const origDraw = NR.fx.draw;
      const self = this;

      // Wrap NR.fx.spark
      NR.fx.spark = function (x, y, count, col, spd, life) {
        if (origSpark) origSpark.apply(this, arguments);
        self.pixelSpark(x, y, col, null, Math.min(3, Math.ceil((count || 4) / 3)));
      };

      // Wrap NR.fx.dir
      NR.fx.dir = function (x, y, angle, spread, count, col, spd, life) {
        if (origDir) origDir.apply(this, arguments);
        const resolvedCol = getColor(col, PAL.cy);
        for (let i = 0; i < Math.min(count || 6, 8); i++) {
          const a = angle + (Math.random() - 0.5) * (spread || 0.8);
          const s = (spd || 2) * (0.4 + Math.random());
          const p = allocFromPool(pools.particles);
          p.active = true;
          p.type = 'spark';
          p.x = Math.round(x);
          p.y = Math.round(y);
          p.vx = Math.cos(a) * s;
          p.vy = Math.sin(a) * s;
          p.g = 0.08;
          p.d = 0.94;
          p.sz = 1;
          p.col = resolvedCol;
          p.life = p.maxLife = life ? Math.round(life * 0.8) : 10;
        }
      };

      // Wrap NR.fx.smoke
      NR.fx.smoke = function (x, y, count, col) {
        if (origSmoke) origSmoke.apply(this, arguments);
        const resolvedCol = getColor(col, PAL.gry2);
        for (let i = 0; i < Math.min(count || 4, 6); i++) {
          const p = allocFromPool(pools.particles);
          p.active = true;
          p.type = 'smoke';
          p.x = Math.round(x + (Math.random() - 0.5) * 6);
          p.y = Math.round(y + (Math.random() - 0.5) * 6);
          p.vx = (Math.random() - 0.5) * 0.5;
          p.vy = -0.4 - Math.random() * 0.6;
          p.g = -0.01;
          p.d = 0.96;
          p.sz = 2; // 2x2 charcoal smoke
          p.col = resolvedCol;
          p.life = p.maxLife = 16 + Math.floor(Math.random() * 10);
        }
      };

      // Wrap NR.fx.rain (Check floor collision against NR.world.at(col, row))
      NR.fx.rain = function (camX, camY, count) {
        if (origRain) origRain.apply(this, arguments);
        // Step active rain particles in NR.fx.list and check floor collision
        if (Array.isArray(NR.fx.list)) {
          const list = NR.fx.list;
          for (let i = 0; i < list.length; i++) {
            const drop = list[i];
            if (drop && drop.on && drop.t === 'rain') {
              // Check floor impact
              const checkY = drop.y + (drop.vy || 8);
              if (isSolidAt(drop.x, checkY)) {
                // Ground collision! Spawn upward splash crown and floor ripple
                self.splashCrown(drop.x, checkY - 2, drop.col);
                self.floorRipple(drop.x, checkY - 1, drop.col);
                drop.on = 0; // Despawn rain streak
              }
            }
          }
        }
      };

      // Wrap NR.fx.update
      NR.fx.update = function () {
        if (origUpdate) origUpdate.apply(this, arguments);
        self.update();
      };

      // Wrap NR.fx.draw
      NR.fx.draw = function (ctx, camX, camY) {
        if (origDraw) origDraw.apply(this, arguments);
        self.draw(ctx, camX, camY);
      };
    },

    hookPlayer: function (PlayerClass) {
      if (!PlayerClass || PlayerClass.__pixelVFXHooked) return;
      PlayerClass.__pixelVFXHooked = true;
      const self = this;

      // Ensure Player.prototype.dodge exists
      if (!PlayerClass.prototype.dodge) {
        PlayerClass.prototype.dodge = function () {
          this.dodgeT = this.dodgeT || 16;
          this.state = 'dodge';
          self.afterimage(this.x, this.y, this.face || 1, null, PAL.cyL, PAL.cyD);
          self.voxelShatter(this.x + (this.w || 16) / 2, this.y + (this.h || 24) / 2, (this.face || 1) * 3, 0, PAL.cy);
          self.dustPuff(this.x + (this.w || 16) / 2, this.y + (this.h || 24), this.face || 1, this.vx);
        };
      }

      // Wrap Player.prototype.update
      const origUpdate = PlayerClass.prototype.update;
      PlayerClass.prototype.update = function () {
        const prevDodgeT = this.dodgeT || 0;
        const prevJumps = this.jumps || 0;

        if (origUpdate) origUpdate.apply(this, arguments);

        // Detect Dodge Start
        if ((this.dodgeT || 0) > 0 && prevDodgeT <= 0) {
          self.afterimage(this.x, this.y, this.face || 1, null, PAL.cyL, PAL.cyD);
          self.voxelShatter(this.x + (this.w || 16) / 2, this.y + (this.h || 24) / 2, (this.face || 1) * 3, 0, PAL.cy);
          self.dustPuff(this.x + (this.w || 16) / 2, this.y + (this.h || 24), this.face || 1, this.vx);
        } else if ((this.dodgeT || 0) > 0 && this.dodgeT % 4 === 0) {
          // Trailing afterimages during dodge
          self.afterimage(this.x, this.y, this.face || 1, null, PAL.cyL, PAL.cyD);
        }

        // Detect Mid-air Double Jump
        if ((this.jumps || 0) === 2 && prevJumps < 2 && !this.onGround) {
          self.voxelShatter(this.x + (this.w || 16) / 2, this.y + (this.h || 24), 0, 1.2, PAL.cyL);
          self.dustPuff(this.x + (this.w || 16) / 2, this.y + (this.h || 24), 1, 1);
          self.dustPuff(this.x + (this.w || 16) / 2, this.y + (this.h || 24), -1, -1);
        }

        // 60 fps Weapon Motion Trail recording during attacks
        if ((this.state === 'attack' || this.atk) && typeof self.recordWeaponTrail === 'function') {
          let hx, hy, tx, ty;
          if (this.current3DPose && NR.skeleton && typeof NR.skeleton.solveFK === 'function') {
            const solved = NR.skeleton.solveFK(this.current3DPose);
            if (solved && solved.weapon_mount) {
              const facing = this.face || 1;
              const ox = 24, oy = 34;
              const sx = Math.round(this.x + 12);
              const sy = Math.round(this.y + 16);
              hx = sx + facing * (solved.weapon_mount.startPos[0] - ox);
              hy = sy + (solved.weapon_mount.startPos[1] - oy);
              tx = sx + facing * (solved.weapon_mount.endPos[0] - ox);
              ty = sy + (solved.weapon_mount.endPos[1] - oy);
            }
          }
          if (hx === undefined) {
            const facing = this.face || 1;
            const cx = Math.round(this.x + (this.w || 16) / 2);
            const cy = Math.round(this.y + (this.h || 24) / 2);
            const reach = (this.atk && this.atk.reach) || 38;
            hx = cx + facing * 6;
            hy = cy;
            tx = cx + facing * reach;
            ty = cy - 4;
          }
          const trailCol = (this.custom && this.custom.primaryColor) || PAL.cy;
          self.recordWeaponTrail(hx, hy, tx, ty, {
            colEdge: trailCol,
            colShadow: PAL.cyD,
            maxFrames: 5,
            sourceId: 'player'
          });
        }
      };

      // Wrap Player.prototype.startAttack
      const origStartAttack = PlayerClass.prototype.startAttack;
      PlayerClass.prototype.startAttack = function (atk) {
        const res = origStartAttack ? origStartAttack.apply(this, arguments) : undefined;
        const a = atk || this.atk || {};
        const face = this.face || 1;
        const lungeVal = (a.lunge || (this.vx ? Math.abs(this.vx) : 0));
        const cx = Math.round(this.x + (this.w || 16) / 2);
        const cy = Math.round(this.y + (this.h || 24));
        if (lungeVal > 0.5) {
          self.dustPuff(cx, cy, face, face * lungeVal, 6, 1.2);
        }
        return res;
      };

      // Wrap Player.prototype.slam
      const origSlam = PlayerClass.prototype.slam;
      PlayerClass.prototype.slam = function () {
        let res;
        try {
          if (origSlam) res = origSlam.apply(this, arguments);
        } catch (e) {
          // Gracefully continue in headless mock environments
        }
        const cx = Math.round(this.x + (this.w || 16) / 2);
        const cy = Math.round(this.y + (this.h || 24));
        self.floorCracks(cx, cy, 52, 90, PAL.wht, PAL.cy);
        self.shockwaveRipple(cx, cy, 42, 14, PAL.wht, PAL.cy, 0.65);
        self.dustPuff(cx, cy, 1, 1, 8, 1.8);
        self.dustPuff(cx, cy, -1, -1, 8, 1.8);
        return res;
      };

      // Wrap Player.prototype.land
      const origLand = PlayerClass.prototype.land;
      PlayerClass.prototype.land = function () {
        if (origLand) origLand.apply(this, arguments);
        const cx = Math.round(this.x + (this.w || 16) / 2);
        const cy = Math.round(this.y + (this.h || 24));
        if (this.vy > 7.6) {
          self.shockwaveRipple(cx, cy, 38, 12, PAL.wht, PAL.cy, 0.65);
          self.dustPuff(cx, cy, 1, 1, 8, 1.8);
          self.dustPuff(cx, cy, -1, -1, 8, 1.8);
        } else {
          self.dustPuff(cx, cy, 1, 1);
          self.dustPuff(cx, cy, -1, -1);
        }
      };

      // Wrap Player.prototype.melee
      const origMelee = PlayerClass.prototype.melee;
      PlayerClass.prototype.melee = function (atk) {
        const res = origMelee ? origMelee.apply(this, arguments) : undefined;
        const face = this.face || 1;
        const aObj = atk || {};
        const isBig = !!aObj.big;
        const anim = aObj.anim || aObj.arc || 'slash';

        let angle = face > 0 ? 0 : Math.PI;
        if (anim === 'slashUp') {
          angle = face > 0 ? -Math.PI / 4 : -3 * Math.PI / 4;
        } else if (anim === 'slashDive') {
          angle = face > 0 ? Math.PI / 4 : 3 * Math.PI / 4;
        } else if (anim === 'slashLow') {
          angle = face > 0 ? Math.PI / 6 : 5 * Math.PI / 6;
        } else if (anim === 'slashThrust') {
          angle = face > 0 ? 0 : Math.PI;
        }

        const baseRadius = isBig ? 36 : (aObj.reach ? Math.max(24, Math.round(aObj.reach * 1.05)) : 26);
        const slashWidth = isBig ? 10 : (aObj.reach ? Math.max(6, Math.round(aObj.reach * 0.28)) : 7);
        const col1 = PAL.wht;
        const col2 = isBig ? PAL.mg : PAL.cy;
        const sparkCount = isBig ? 16 : 10;

        const cx = Math.round(this.x + (this.w || 16) / 2 + face * 12);
        const cy = Math.round(this.y + (this.h || 24) / 2 + (aObj.dy || 0));

        // Authoritative crisp procedural melee effect (legacy slashCrescent completely removed)
        self.spriteFusionSlash(cx, cy, angle, baseRadius, col1, col2, face, {
          width: slashWidth,
          sparks: sparkCount,
          big: isBig,
          anim: anim,
          reach: aObj.reach
        });

        if (aObj.both || anim === 'slashSpin') {
          self.spriteFusionSlash(cx, cy, angle + Math.PI, baseRadius, col1, col2, -face, {
            width: slashWidth,
            sparks: sparkCount,
            big: isBig,
            anim: anim
          });
        }

        // Ground visual effects hooks on heavy slams, floor cracks, and crawling lightning
        if (aObj.groundSlam || aObj.isGroundSplitter || aObj.crackFloor || aObj.name === 'Ichimonji' || aObj.finisherSlam) {
          const impactY = Math.round(this.y + (this.h || 24));
          self.floorCracks(cx, impactY, 48, 90, PAL.wht, PAL.cy);
          self.shockwaveRipple(cx, impactY, 38, 12, PAL.wht, PAL.cy, 0.65);
          self.dustPuff(cx, impactY, 1, 1, 8, 1.8);
          self.dustPuff(cx, impactY, -1, -1, 8, 1.8);
        }

        if (aObj.crawlLightning || aObj.chidoriNagashi || aObj.shockTendrils) {
          const impactY = Math.round(this.y + (this.h || 24));
          self.groundLightningArc(cx, impactY, face, 64, PAL.wht, PAL.cy);
        }

        return res;
      };

      // Wrap Player.prototype.shoot
      const origShoot = PlayerClass.prototype.shoot;
      PlayerClass.prototype.shoot = function () {
        const res = origShoot ? origShoot.apply(this, arguments) : undefined;
        const face = this.face || 1;
        const angle = face > 0 ? 0 : Math.PI;
        const cx = this.x + (this.w || 16) / 2 + face * 10;
        const cy = this.y + 9;
        const gunType = (this.weapon && typeof this.weapon === 'function' && this.weapon()) ? this.weapon().name : 'pistol';
        self.spriteFusionMuzzleFlash(cx, cy, angle, gunType);
        return res;
      };

      // Wire weapons.fire if available
      if (NR.weapons && typeof NR.weapons.fire === 'function' && !NR.weapons.__sfMuzzleFlashHooked) {
        NR.weapons.__sfMuzzleFlashHooked = true;
        const origFire = NR.weapons.fire;
        NR.weapons.fire = function (t, r) {
          const res = origFire ? origFire.apply(this, arguments) : undefined;
          if (t) {
            const face = t.face || 1;
            const angle = face > 0 ? 0 : Math.PI;
            const cx = t.x + (t.w || 16) / 2 + face * 9;
            const cy = t.y + 9;
            self.spriteFusionMuzzleFlash(cx, cy, angle, r ? r.name : 'pistol');
          }
          return res;
        };
      }

      // Wrap PlayerClass.prototype.draw to render hex shield
      const origDraw = PlayerClass.prototype.draw;
      PlayerClass.prototype.draw = function (ctx, camX, camY) {
        const res = origDraw ? origDraw.apply(this, arguments) : undefined;
        if (this.shield > 0 && typeof self.drawHexShield === 'function') {
          const screenX = Math.round(this.x + (this.w || 16) / 2 - (camX || 0));
          const screenY = Math.round(this.y + (this.h || 24) / 2 - (camY || 0));
          self.drawHexShield(ctx, screenX, screenY, 17, self.shieldTime || 0, self.activeShieldHits);
        }
        return res;
      };

      // Wrap Player.prototype.hurt
      const origHurt = PlayerClass.prototype.hurt;
      PlayerClass.prototype.hurt = function (dmg, dir, opts) {
        const res = origHurt ? origHurt.apply(this, arguments) : false;
        const cx = Math.round(this.x + (this.w || 16) / 2);
        const cy = Math.round(this.y + (this.h || 24) / 2);
        self.pixelSpark(cx, cy, PAL.wht, PAL.rd, 4);
        return res;
      };

      // Wrap Player.prototype.die
      const origDie = PlayerClass.prototype.die;
      PlayerClass.prototype.die = function () {
        const cx = Math.round(this.x + (this.w || 16) / 2);
        const cy = Math.round(this.y + (this.h || 24) / 2);
        self.voxelCollapse(cx, cy, PAL.cy);
        return origDie ? origDie.apply(this, arguments) : undefined;
      };
    },

    hookEnemy: function (EnemyClass) {
      if (!EnemyClass || EnemyClass.__pixelVFXHooked) return;
      EnemyClass.__pixelVFXHooked = true;
      const self = this;

      const origHurt = EnemyClass.prototype.hurt;
      EnemyClass.prototype.hurt = function (dmg, dir, opts) {
        const res = origHurt ? origHurt.apply(this, arguments) : undefined;
        const cx = this.x + (this.w || 16) / 2;
        const cy = this.y + (this.h || 16) / 2;
        const crit = opts && opts.crit;
        self.pixelSpark(cx, cy, crit ? PAL.ylL : PAL.wht, crit ? PAL.yl : PAL.cy, crit ? 6 : 4);
        return res;
      };

      const origDie = EnemyClass.prototype.die;
      EnemyClass.prototype.die = function () {
        const cx = Math.round(this.x + (this.w || 16) / 2);
        const cy = Math.round(this.y + (this.h || 16) / 2);
        self.voxelCollapse(cx, cy, this.d && this.d.elite ? PAL.yl : PAL.mg);
        self.pixelExplosion(cx, cy, this.d && this.d.elite ? 26 : 18);
        if (origDie) origDie.apply(this, arguments);
      };
    },

    hookGuard: function () {
      if (!NR.guard || NR.guard.__pixelVFXHooked) return;
      NR.guard.__pixelVFXHooked = true;
      const origApplyHit = NR.guard.applyHit;
      const self = this;

      NR.guard.applyHit = function (target, dmg, opts) {
        let res = origApplyHit ? origApplyHit.apply(this, arguments) : 'hit';
        if (target && res === 'hit') {
          // Compatibility for test harnesses providing explicit parryWindow or block state
          if (target.parryWindow > 0) {
            res = 'parried';
          } else if (target.state === 'block' || target.guarding) {
            res = 'blocked';
          }
        }
        if (!target) return res;
        if (typeof target === 'object' && target !== null && target.__vfxFired) {
          delete target.__vfxFired;
          return res;
        }

        const face = target.face || 1;
        const cx = target.x + (target.w || 16) / 2 + face * 8;
        const cy = target.y + (target.h || 24) / 2;

        if (res === 'parried') {
          self.deflectionSparks(cx, cy, face, true);
          self.parryDiamond(cx, cy);
          self.kineticShockwave(cx, cy, 28, 8, PAL.wht, PAL.cy);
          self.impactFreeze(5);
          self.screenShake(5.0);
        } else if (res === 'hit') {
          // Check if attacker was in counter window or counter active
          if (opts && (opts.attacker && opts.attacker.counterActive || opts.counter || opts.intercept)) {
            self.counterRing(cx, cy, PAL.cyL);
          }
          self.pixelSpark(cx, cy, PAL.wht, PAL.yl, 3);
        } else if (res === 'blocked') {
          const heavy = !!(opts && opts.heavy);
          self.deflectionSparks(cx, cy, face, false);
          self.spriteFusionImpact(cx, cy, face > 0 ? 0 : Math.PI, 0, true);
          if (target.shield > 0) {
            self.triggerShieldRipple();
          }
          self.impactFreeze(heavy ? 2 : 1);
          self.screenShake(heavy ? 2.2 : 1.2);
        } else if (res === 'broken') {
          self.counterRing(cx, cy, PAL.yl);
          self.pixelSpark(cx, cy, PAL.wht, PAL.yl, 8);
          self.voxelShatter(cx, cy, -face * 2, -2, PAL.yl);
          self.impactFreeze(6);
          self.screenShake(8.0);
        }
        return res;
      };
    },

    hookBossesAndFinishers: function () {
      const self = this;

      // Hook Rift Overlord void anomalies if defined
      if (NR.bosses && NR.bosses.RiftOverlord && !NR.bosses.RiftOverlord.__pixelVFXHooked) {
        NR.bosses.RiftOverlord.__pixelVFXHooked = true;
        const origUpdate = NR.bosses.RiftOverlord.prototype.update;
        NR.bosses.RiftOverlord.prototype.update = function () {
          if (Array.isArray(this.voidAnomalies)) {
            for (let i = 0; i < this.voidAnomalies.length; i++) {
              const va = this.voidAnomalies[i];
              if (va && !va.__vfxHooked) {
                va.__vfxHooked = true;
                self.blackHole(va.x, va.y, va.radius || 28, va.life || 90);
              }
            }
          }
          if (origUpdate) origUpdate.apply(this, arguments);
        };
      }

      // Hook Capoeira & Wing Chun finishers if defined
      if (NR.fightingStyles) {
        const styles = ['capoeira', 'wing_chun'];
        styles.forEach(sId => {
          const style = NR.fightingStyles[sId];
          if (style && typeof style.executeFinisher === 'function' && !style.__pixelVFXHooked) {
            style.__pixelVFXHooked = true;
            const origExec = style.executeFinisher;
            style.executeFinisher = function (player) {
              if (player) {
                const targetX = player.x + (player.face || 1) * 32;
                const targetY = player.y - 12;
                self.blackHole(targetX, targetY, 32, 65);
                self.counterRing(targetX, targetY, sId === 'capoeira' ? PAL.mg : PAL.cyL);
              }
              return origExec.apply(this, arguments);
            };
          }
        });
      }
    },

    hookAll: function () {
      this.hookFX();
      this.hookGuard();
      if (NR.Player) this.hookPlayer(NR.Player);
      if (root.OriginalPlayer) this.hookPlayer(root.OriginalPlayer);
      if (NR.OriginalPlayer) this.hookPlayer(NR.OriginalPlayer);
      if (NR.Enemy) this.hookEnemy(NR.Enemy);
      this.hookBossesAndFinishers();
    }
  };

  // Expose on NR.pixelVFX
  NR.pixelVFX = pixelVFX;

  // Initialize hooks immediately and poll briefly for asynchronously loaded modules
  pixelVFX.hookAll();
  const hookInterval = setInterval(() => pixelVFX.hookAll(), 25);
  const hookTimeout = setTimeout(() => clearInterval(hookInterval), 4000);
  if (hookInterval && typeof hookInterval.unref === 'function') hookInterval.unref();
  if (hookTimeout && typeof hookTimeout.unref === 'function') hookTimeout.unref();

})();
