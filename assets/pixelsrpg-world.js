/**
 * NEON RIFT — Pixel Art World Expansion (Milestone 2)
 * File: assets/pixelsrpg-world.js
 *
 * Implements:
 * 1. Area Registration into NR.levels.AREAS:
 *    - Area 4: "ANCIENT CRYPT & SANDSTONE DUNGEONS" (Theme 3, Tier 4, 3 stages, music: "crypt")
 *    - Area 5: "CLEANCITY OUTPOST" (Theme 4, Tier 1, 1 stage, music: "city", peaceful hub)
 * 2. Dual-Mode Tileset Rendering:
 *    - Immediate procedural canvas tiles for headless tests & instant startup (Themes 3 & 4).
 *    - Progressive browser asset loader slicing authentic 16x16 tiles from Dungeon_Tileset.png,
 *      Tilemap.png, and sandstone props.
 * 3. Parallax Background Layers:
 *    - NR.art.bg[3]: Deep crypt vault, distant obsidian arches, amber light haze.
 *    - NR.art.bg[4]: CleanCity twilight skyline, modular skyscrapers, lit window grids.
 * 4. Custom Stage Generation:
 *    - Intercepts NR.levels.build(n, r, a) for Theme 3 (Crypt) and Theme 4 (CleanCity).
 *    - Area 4: Procedural crypt chambers, stone platforms, spike traps, toxic pools, torches, sarcophagi, boss arena.
 *    - Area 5: CleanCity town hub, sidewalks, plaza fountain, streetlamps, training dummy, shopfronts, 0 enemies.
 * 5. World.prototype.draw Hook:
 *    - Renders custom pixel art tiles, ambient atmospheric overlays, animated fountain water & torches,
 *      and training dummy updates.
 */

(function () {
  'use strict';

  const root = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this);
  root.NR = root.NR || {};
  const NR = root.NR;
  NR.pixelsrpg = NR.pixelsrpg || {};

  // =========================================================================
  // 1. AREA CONFIGURATIONS
  // =========================================================================

  const cryptArea = {
    name: "ANCIENT CRYPT",
    short: "CRYPT",
    full: "AREA 4: ANCIENT CRYPT & SANDSTONE DUNGEONS",
    theme: 3,
    music: "crypt",
    tier: 4,
    stages: 3,
    sub: "SARCOPHAGI, DUNGEON SPIKES, AND ANCIENT GUARDIANS",
    pool: ["crawler", "heavy", "drone", "turret"]
  };

  const outpostArea = {
    name: "CLEANCITY OUTPOST",
    short: "OUTPOST",
    full: "HUB: CLEANCITY OUTPOST",
    theme: 4,
    music: "city",
    tier: 1,
    stages: 1,
    sub: "SAFE HAVEN, MARKET OUTPOST, AND ANCIENT TECH BAZAAR",
    pool: [] // Peaceful town hub
  };

  // Palette definitions
  const cryptColors = {
    base: '#241d24',
    hi: '#e5b76b',
    dk: '#110c14',
    trim: '#ff4b3e',
    glow: '#ffaa33',
    det: '#8a6840',
    wet: '#2f2038'
  };

  const cleancityColors = {
    base: '#2d3748',
    hi: '#e2e8f0',
    dk: '#1a202c',
    trim: '#00f0ff',
    glow: '#38bdf8',
    det: '#94a3b8',
    wet: '#334155'
  };

  // =========================================================================
  // 2. CANVAS BAKING HELPERS (Headless + Browser Compatible)
  // =========================================================================

  function createCanvas(w, h) {
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      try {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
      } catch (e) {
        // Fallback to mock
      }
    }
    // Headless mock canvas
    const ops = [];
    return {
      width: w,
      height: h,
      style: {},
      operations: ops,
      addEventListener() {},
      removeEventListener() {},
      getBoundingClientRect() { return { left: 0, top: 0, width: w, height: h }; },
      getContext(type) {
        return {
          canvas: { width: w, height: h },
          operations: ops,
          globalCompositeOperation: 'source-over',
          fillStyle: '#000000',
          strokeStyle: '#000000',
          lineWidth: 1,
          globalAlpha: 1.0,
          fillRect(x, y, width, height) { ops.push({ op: 'fillRect', x, y, width, height, fillStyle: this.fillStyle }); },
          strokeRect(x, y, width, height) { ops.push({ op: 'strokeRect', x, y, width, height }); },
          clearRect(x, y, width, height) { ops.push({ op: 'clearRect', x, y, width, height }); },
          drawImage(img, ...args) { ops.push({ op: 'drawImage', img, args }); },
          beginPath() { ops.push({ op: 'beginPath' }); },
          moveTo(x, y) { ops.push({ op: 'moveTo', x, y }); },
          lineTo(x, y) { ops.push({ op: 'lineTo', x, y }); },
          closePath() { ops.push({ op: 'closePath' }); },
          arc(x, y, r, sa, ea) { ops.push({ op: 'arc', x, y, r, sa, ea }); },
          stroke() { ops.push({ op: 'stroke' }); },
          fill() { ops.push({ op: 'fill' }); },
          save() { ops.push({ op: 'save' }); },
          restore() { ops.push({ op: 'restore' }); },
          translate(x, y) { ops.push({ op: 'translate', x, y }); },
          scale(sx, sy) { ops.push({ op: 'scale', sx, sy }); },
          createLinearGradient() { return { addColorStop() {} }; },
          createRadialGradient() { return { addColorStop() {} }; },
          measureText(text) { return { width: (text || '').length * 5 }; },
          fillText(text, x, y) { ops.push({ op: 'fillText', text, x, y }); }
        };
      }
    };
  }

  function bakeCanvas(w, h, drawFn) {
    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext('2d');
    if (ctx && typeof drawFn === 'function') {
      try {
        drawFn(ctx);
      } catch (err) {
        // Continue safely in tests
      }
    }
    return canvas;
  }

  // =========================================================================
  // 3. PROCEDURAL TILE BAKING (Dual-Mode Instant Fallback)
  // =========================================================================

  function bakeCryptTiles() {
    const T = (NR.cfg && NR.cfg.TILE) || 16;
    const pal = cryptColors;

    // Mid solid brick variations with 1px mortar shadows, top-left bevels, cracks & moss/runes
    const mid0 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      // 1px dark mortar courses (staggered masonry)
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 0, T, 1);
      ctx.fillRect(0, 7, T, 1);
      ctx.fillRect(0, 15, T, 1);
      ctx.fillRect(7, 1, 1, 6);
      ctx.fillRect(3, 8, 1, 7);
      ctx.fillRect(12, 8, 1, 7);
      // Top-left specular brick bevels
      ctx.fillStyle = '#3b2e3d';
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(8, 1, 7, 1);
      ctx.fillRect(4, 8, 8, 1);
      ctx.fillRect(1, 2, 1, 4);
      ctx.fillRect(8, 2, 1, 4);
      ctx.fillRect(4, 9, 1, 5);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(1, 1, 2, 1);
      ctx.fillRect(8, 1, 2, 1);
      ctx.fillRect(4, 8, 2, 1);
      // Sandstone grit & pixel crack
      ctx.fillStyle = pal.det;
      ctx.fillRect(3, 4, 2, 1);
      ctx.fillRect(10, 11, 2, 1);
      ctx.fillStyle = pal.dk;
      ctx.fillRect(11, 3, 1, 2);
      ctx.fillRect(12, 5, 1, 1);
      // Moss cluster
      ctx.fillStyle = '#3b6e4c';
      ctx.fillRect(1, 13, 2, 2);
      ctx.fillStyle = '#558b5c';
      ctx.fillRect(1, 13, 1, 1);
    });

    const mid1 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      // Recessed carved stone border & bevel
      ctx.fillStyle = pal.dk;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#3b2e3d';
      ctx.fillRect(2, 2, 12, 1);
      ctx.fillRect(2, 2, 1, 11);
      // Corner masonry rivets
      ctx.fillStyle = pal.hi;
      ctx.fillRect(2, 2, 1, 1);
      ctx.fillRect(13, 2, 1, 1);
      ctx.fillStyle = pal.det;
      ctx.fillRect(2, 13, 1, 1);
      ctx.fillRect(13, 13, 1, 1);
      // Runic inscription cluster
      ctx.fillStyle = pal.glow;
      ctx.fillRect(7, 4, 2, 8);
      ctx.fillRect(4, 7, 8, 2);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(7, 7, 2, 2);
      // Moss pixel accents
      ctx.fillStyle = '#3b6e4c';
      ctx.fillRect(3, 12, 2, 1);
      ctx.fillRect(11, 3, 2, 1);
    });

    const mid2 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      // Mortar & stone block bevels
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 0, T, 1);
      ctx.fillRect(0, T - 1, T, 1);
      ctx.fillRect(9, 1, 1, 6);
      ctx.fillRect(0, 7, T, 1);
      ctx.fillStyle = '#3b2e3d';
      ctx.fillRect(1, 1, 8, 1);
      ctx.fillRect(10, 1, 5, 1);
      ctx.fillRect(1, 8, 13, 1);
      // Weathered diagonal crack fissure with specular edge
      ctx.fillStyle = pal.dk;
      ctx.fillRect(2, 3, 3, 1);
      ctx.fillRect(5, 4, 3, 1);
      ctx.fillRect(8, 5, 3, 1);
      ctx.fillRect(10, 6, 2, 2);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(2, 2, 2, 1);
      ctx.fillRect(5, 3, 2, 1);
      // Moss & weathered sandstone patch
      ctx.fillStyle = '#3b6e4c';
      ctx.fillRect(12, 9, 3, 2);
      ctx.fillStyle = '#558b5c';
      ctx.fillRect(12, 9, 1, 1);
      ctx.fillStyle = pal.det;
      ctx.fillRect(5, 10, 4, 2);
      ctx.fillRect(2, 12, 2, 1);
    });

    // Top surface flagstones
    const top0 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      // Bright amber sandstone bevel cap
      ctx.fillStyle = '#ffd28a';
      ctx.fillRect(0, 0, T, 1);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(0, 1, T, 2);
      ctx.fillStyle = pal.det;
      ctx.fillRect(0, 3, T, 2);
      // Carved slab joints & mortar shadow
      ctx.fillStyle = pal.dk;
      ctx.fillRect(7, 0, 1, 5);
      ctx.fillRect(15, 0, 1, 5);
      ctx.fillRect(0, 5, T, 1);
      ctx.fillRect(4, 6, 1, 9);
      ctx.fillRect(0, 15, T, 1);
      // Top-left bevel highlights on sub-stones
      ctx.fillStyle = '#3b2e3d';
      ctx.fillRect(5, 6, 10, 1);
      ctx.fillRect(0, 6, 4, 1);
      // Moss & shadow cluster
      ctx.fillStyle = '#3b6e4c';
      ctx.fillRect(6, 4, 3, 1);
      ctx.fillStyle = '#558b5c';
      ctx.fillRect(7, 3, 1, 1);
      ctx.fillStyle = pal.wet;
      ctx.fillRect(8, 8, 4, 3);
    });

    const top1 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      ctx.fillStyle = '#ffd28a';
      ctx.fillRect(0, 0, T, 1);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(0, 1, T, 2);
      // Crimson & amber rune studs
      ctx.fillStyle = pal.trim;
      ctx.fillRect(2, 0, 2, 2);
      ctx.fillRect(12, 0, 2, 2);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(7, 1, 2, 1);
      ctx.fillStyle = pal.det;
      ctx.fillRect(0, 3, T, 2);
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 5, T, 1);
      ctx.fillRect(8, 6, 1, 9);
      ctx.fillStyle = '#3b2e3d';
      ctx.fillRect(1, 6, 7, 1);
      ctx.fillRect(9, 6, 6, 1);
      ctx.fillStyle = '#3b6e4c';
      ctx.fillRect(10, 11, 3, 2);
    });

    // One-way jump-through platform (16x7)
    const plat = bakeCanvas(T, 7, (ctx) => {
      ctx.fillStyle = pal.det;
      ctx.fillRect(0, 0, T, 5);
      // Top specular sandstone rim
      ctx.fillStyle = '#ffd28a';
      ctx.fillRect(0, 0, T, 1);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(1, 1, T - 2, 1);
      // Iron corner brackets & rivets
      ctx.fillStyle = '#6b5c6b';
      ctx.fillRect(0, 1, 2, 4);
      ctx.fillRect(14, 1, 2, 4);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(3, 2, 2, 2);
      ctx.fillRect(11, 2, 2, 2);
      // Mortar & drop shadow
      ctx.fillStyle = pal.dk;
      ctx.fillRect(7, 1, 1, 4);
      ctx.fillRect(0, 5, T, 2);
    });

    // Metallic blood-tipped iron spikes with base rivets (16x16)
    const spike = bakeCanvas(T, T, (ctx) => {
      // Base iron bar + rivets
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 13, T, 3);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 13, T, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(1, 14, 1, 1);
      ctx.fillRect(5, 14, 1, 1);
      ctx.fillRect(9, 14, 1, 1);
      ctx.fillRect(13, 14, 1, 1);
      // 4 beveled metallic iron spikes
      for (let s = 0; s < 4; s++) {
        const sx = s * 4;
        ctx.fillStyle = pal.dk;
        ctx.fillRect(sx, 5, 4, 8);
        ctx.fillStyle = '#6b5c6b';
        ctx.fillRect(sx + 1, 4, 2, 9);
        ctx.fillStyle = '#cbd5e1'; // Left metallic bevel
        ctx.fillRect(sx + 1, 3, 1, 9);
        ctx.fillStyle = '#3b303f'; // Right shadow
        ctx.fillRect(sx + 2, 5, 1, 8);
        // Blood-tipped crimson edge
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(sx + 1, 2, 2, 2);
        ctx.fillStyle = pal.trim;
        ctx.fillRect(sx + 1, 1, 1, 2);
      }
    });

    // Liquid toxic/lava pool frames with 2-frame bubbling highlights (16x16)
    const liquid0 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.wet;
      ctx.fillRect(0, 4, T, 12);
      ctx.fillStyle = '#4a1d3d';
      ctx.fillRect(0, 6, T, 4);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, 4, T, 2);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(2, 3, 3, 2);
      ctx.fillRect(10, 4, 4, 1);
      // Bubbling surface highlights
      ctx.fillStyle = '#fde047';
      ctx.fillRect(3, 3, 1, 1);
      ctx.fillRect(11, 2, 2, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(12, 2, 1, 1);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(5, 9, 2, 2);
      ctx.fillRect(13, 12, 2, 1);
    });

    const liquid1 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.wet;
      ctx.fillRect(0, 4, T, 12);
      ctx.fillStyle = '#4a1d3d';
      ctx.fillRect(0, 6, T, 4);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, 5, T, 2);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(4, 4, 4, 1);
      ctx.fillRect(12, 3, 3, 2);
      // Shifted bubble bursts
      ctx.fillStyle = '#fde047';
      ctx.fillRect(5, 2, 2, 1);
      ctx.fillRect(13, 3, 1, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 2, 1, 1);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(2, 11, 2, 1);
      ctx.fillRect(9, 8, 2, 2);
    });

    // Edge bevels (2x16) with notched masonry seams
    const edgeL = bakeCanvas(2, T, (ctx) => {
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 0, 1, T);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(1, 0, 1, T);
      ctx.fillStyle = pal.dk;
      ctx.fillRect(1, 7, 1, 1);
      ctx.fillRect(1, 15, 1, 1);
    });

    const edgeR = bakeCanvas(2, T, (ctx) => {
      ctx.fillStyle = pal.dk;
      ctx.fillRect(1, 0, 1, T);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(0, 0, 1, T);
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 7, 1, 1);
      ctx.fillRect(0, 15, 1, 1);
    });

    return {
      mid: [mid0, mid1, mid2],
      top: [top0, top1],
      plat: plat,
      spike: spike,
      liquid: [liquid0, liquid1],
      edgeL: edgeL,
      edgeR: edgeR,
      theme: pal
    };
  }

  function bakeCleanCityTiles() {
    const T = (NR.cfg && NR.cfg.TILE) || 16;
    const pal = cleancityColors;

    // Mid hexagonal plaza pavers & foundation blocks
    const mid0 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      // Hexagonal / interlocking paver grid
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 0, T, 1);
      ctx.fillRect(0, 8, T, 1);
      ctx.fillRect(0, T - 1, T, 1);
      ctx.fillRect(7, 1, 1, 7);
      ctx.fillRect(3, 9, 1, 6);
      ctx.fillRect(12, 9, 1, 6);
      // Top-left bevel highlights on pavers
      ctx.fillStyle = '#475569';
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(8, 1, 7, 1);
      ctx.fillRect(4, 9, 8, 1);
      ctx.fillStyle = pal.wet;
      ctx.fillRect(2, 4, 3, 2);
      ctx.fillRect(10, 5, 3, 2);
      ctx.fillRect(6, 11, 3, 2);
    });

    const mid1 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      // Recessed neon cyan LED channel in concrete/steel wall
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 6, T, 4);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(0, 7, T, 2);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(1, 7, T - 2, 1);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(4, 7, 3, 1);
      ctx.fillRect(11, 7, 2, 1);
      // Structural bevels & corner rivets
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, T, 1);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(2, 2, 1, 1);
      ctx.fillRect(13, 2, 1, 1);
      ctx.fillRect(2, 13, 1, 1);
      ctx.fillRect(13, 13, 1, 1);
    });

    const mid2 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      ctx.fillStyle = pal.dk;
      ctx.strokeRect(0, 0, T, T);
      // Top-left panel bevel
      ctx.fillStyle = '#475569';
      ctx.fillRect(1, 1, 14, 1);
      ctx.fillRect(1, 1, 1, 14);
      // Recessed utility hatch & rivets
      ctx.fillStyle = pal.det;
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = pal.wet;
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(5, 5, 5, 1);
      ctx.fillRect(2, 2, 1, 1);
      ctx.fillRect(13, 2, 1, 1);
      ctx.fillRect(2, 13, 1, 1);
      ctx.fillRect(13, 13, 1, 1);
      // Status LED pip
      ctx.fillStyle = pal.trim;
      ctx.fillRect(7, 7, 2, 2);
    });

    // Top hexagonal plaza curb with recessed neon cyan LED channel
    const top0 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      // Crisp curb top & specular bevel
      ctx.fillStyle = pal.hi;
      ctx.fillRect(0, 0, T, 4);
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 1, T, 2);
      ctx.fillStyle = pal.trim; // Recessed neon cyan LED channel
      ctx.fillRect(0, 1, T, 1);
      ctx.fillStyle = '#a5f3fc';
      ctx.fillRect(3, 1, 3, 1);
      ctx.fillRect(11, 1, 2, 1);
      // Hexagonal paver joints
      ctx.fillStyle = pal.det;
      ctx.fillRect(0, 4, T, 1);
      ctx.fillStyle = pal.dk;
      ctx.fillRect(7, 0, 1, 4);
      ctx.fillRect(0, 5, T, 1);
      ctx.fillRect(4, 6, 1, 9);
      ctx.fillRect(12, 6, 1, 9);
      ctx.fillStyle = '#475569';
      ctx.fillRect(5, 6, 7, 1);
    });

    const top1 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, T, T);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(0, 0, T, 4);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(0, 0, T, 1);
      // Tactile paving studs with specular pixel
      ctx.fillStyle = pal.det;
      for (let px = 2; px < T; px += 4) {
        ctx.fillRect(px, 2, 2, 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, 2, 1, 1);
        ctx.fillStyle = pal.det;
      }
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 4, T, 1);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(2, 6, 4, 1);
      ctx.fillRect(10, 6, 4, 1);
    });

    // Steel catwalk grating platform (16x7)
    const plat = bakeCanvas(T, 7, (ctx) => {
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 0, T, 7);
      // Top bevel guardrail
      ctx.fillStyle = pal.hi;
      ctx.fillRect(0, 0, T, 1);
      // Steel grating mesh
      ctx.fillStyle = pal.det;
      ctx.fillRect(1, 1, T - 2, 3);
      ctx.fillStyle = '#0f172a';
      for (let gx = 2; gx < 14; gx += 2) {
        ctx.fillRect(gx, 1, 1, 2);
        ctx.fillRect(gx + 1, 2, 1, 1);
      }
      // Recessed cyan under-rail LED strip
      ctx.fillStyle = pal.trim;
      ctx.fillRect(2, 4, T - 4, 1);
      // End brackets & steel rivets
      ctx.fillStyle = pal.hi;
      ctx.fillRect(0, 0, 2, 5);
      ctx.fillRect(14, 0, 2, 5);
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 2, 1, 1);
      ctx.fillRect(15, 2, 1, 1);
      ctx.fillRect(0, 5, T, 2);
    });

    // Hazard pylon spikes (16x16)
    const spike = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 13, T, 3);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 13, T, 2);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(1, 14, 1, 1);
      ctx.fillRect(7, 14, 2, 1);
      ctx.fillRect(14, 14, 1, 1);
      // Orange hazard bollards with beveled tips & chevron stripes
      ctx.fillStyle = '#ff8800';
      ctx.fillRect(3, 3, 4, 10);
      ctx.fillRect(9, 3, 4, 10);
      ctx.fillStyle = '#111111';
      ctx.fillRect(3, 5, 4, 2);
      ctx.fillRect(9, 5, 4, 2);
      ctx.fillRect(3, 9, 4, 2);
      ctx.fillRect(9, 9, 4, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(3, 3, 1, 10);
      ctx.fillRect(9, 3, 1, 10);
      ctx.fillStyle = '#ff4b3e';
      ctx.fillRect(4, 1, 2, 2);
      ctx.fillRect(10, 1, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 1, 1, 1);
      ctx.fillRect(10, 1, 1, 1);
    });

    // 2-frame shimmering fountain water liquid (16x16)
    const liquid0 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.wet;
      ctx.fillRect(0, 4, T, 12);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 5, T, 5);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(0, 4, T, 3);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, 4, T, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 3, 3, 1);
      ctx.fillRect(10, 4, 4, 1);
      ctx.fillStyle = '#a5f3fc';
      ctx.fillRect(4, 9, 3, 1);
      ctx.fillRect(11, 12, 2, 1);
    });

    const liquid1 = bakeCanvas(T, T, (ctx) => {
      ctx.fillStyle = pal.wet;
      ctx.fillRect(0, 4, T, 12);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 5, T, 5);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(0, 4, T, 3);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, 4, T, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 3, 4, 1);
      ctx.fillRect(13, 4, 2, 1);
      ctx.fillStyle = '#a5f3fc';
      ctx.fillRect(1, 10, 3, 1);
      ctx.fillRect(8, 8, 3, 1);
    });

    // Edge bevels with curb LED tick
    const edgeL = bakeCanvas(2, T, (ctx) => {
      ctx.fillStyle = pal.dk;
      ctx.fillRect(0, 0, 1, T);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(1, 0, 1, T);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(1, 1, 1, 2);
    });

    const edgeR = bakeCanvas(2, T, (ctx) => {
      ctx.fillStyle = pal.dk;
      ctx.fillRect(1, 0, 1, T);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(0, 0, 1, T);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, 1, 1, 2);
    });

    return {
      mid: [mid0, mid1, mid2],
      top: [top0, top1],
      plat: plat,
      spike: spike,
      liquid: [liquid0, liquid1],
      edgeL: edgeL,
      edgeR: edgeR,
      theme: pal
    };
  }

  function enhanceBaseTiles() {
    if (!NR.art || !Array.isArray(NR.art.tiles)) return;
    for (let ti = 0; ti <= 2; ti++) {
      const tileSet = NR.art.tiles[ti];
      if (!tileSet) continue;
      const pal = tileSet.theme || {};
      const hi = pal.hi || '#94a3b8';
      const dk = pal.dk || '#0f172a';
      const trim = pal.trim || '#00f0ff';

      if (Array.isArray(tileSet.mid)) {
        for (let k = 0; k < tileSet.mid.length; k++) {
          const c = tileSet.mid[k];
          if (!c || c._nrEnhanced || typeof c.getContext !== 'function') continue;
          const ctx = c.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = hi;
          ctx.fillRect(1, 1, 1, 1);
          ctx.fillRect(14, 1, 1, 1);
          ctx.fillStyle = dk;
          ctx.fillRect(1, 14, 1, 1);
          ctx.fillRect(14, 14, 1, 1);
          if (k === 1) {
            ctx.fillStyle = trim;
            ctx.fillRect(7, 7, 2, 1);
          }
          c._nrEnhanced = true;
        }
      }

      if (Array.isArray(tileSet.top)) {
        for (let k = 0; k < tileSet.top.length; k++) {
          const c = tileSet.top[k];
          if (!c || c._nrEnhanced || typeof c.getContext !== 'function') continue;
          const ctx = c.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(2, 0, 2, 1);
          ctx.fillRect(10, 0, 2, 1);
          ctx.fillStyle = trim;
          ctx.fillRect(6, 1, 1, 1);
          ctx.fillRect(14, 1, 1, 1);
          c._nrEnhanced = true;
        }
      }
    }
  }

  // =========================================================================
  // 4. PARALLAX BACKGROUND LAYERS
  // =========================================================================

  function bakeBackgrounds() {
    const W = (NR.cfg && NR.cfg.W) || 480;
    const H = (NR.cfg && NR.cfg.H) || 270;

    // Crypt background (Theme 3): dithered vault ceiling bands, Gothic pointed arches,
    // hanging iron chains, flickering wall sconces with amber halos, column flutes/capitals
    const cryptBg0 = bakeCanvas(W, H, (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#09050e');
      grad.addColorStop(0.55, '#1d121d');
      grad.addColorStop(1, '#2b1622');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Dithered vault ceiling bands
      ctx.fillStyle = '#130b17';
      for (let y = 0; y < 44; y += 2) {
        const step = y < 18 ? 2 : (y < 32 ? 4 : 6);
        for (let x = (y % 4 === 0 ? 0 : 1); x < W; x += step) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = '#07030b';
      ctx.fillRect(0, 0, W, 12);

      // Distant fluted obsidian columns with stepped capitals & plinths
      for (let x = 30; x < W; x += 90) {
        ctx.fillStyle = '#140d1a';
        ctx.fillRect(x, 38, 24, H - 38);
        // Column flutes
        ctx.fillStyle = '#0c0711';
        ctx.fillRect(x + 4, 46, 2, H - 54);
        ctx.fillRect(x + 11, 46, 2, H - 54);
        ctx.fillRect(x + 18, 46, 2, H - 54);
        // Left rim highlight
        ctx.fillStyle = '#24182c';
        ctx.fillRect(x, 42, 2, H - 46);
        // Stepped capital & base
        ctx.fillStyle = '#1a1122';
        ctx.fillRect(x - 6, 34, 36, 6);
        ctx.fillRect(x - 3, 40, 30, 4);
        ctx.fillRect(x - 5, H - 14, 34, 14);
      }

      // Distant pointed Gothic arch silhouettes spanning columns
      ctx.fillStyle = '#100a15';
      for (let x = 54; x < W - 30; x += 90) {
        const span = 66;
        for (let row = 0; row < 22; row++) {
          const inset = Math.floor(row * 1.3);
          ctx.fillRect(x, 12 + row, Math.max(2, (span >> 1) - inset), 1);
          ctx.fillRect(x + (span >> 1) + inset, 12 + row, Math.max(2, (span >> 1) - inset), 1);
        }
      }
    });

    const cryptBg1 = bakeCanvas(W, H, (ctx) => {
      ctx.clearRect(0, 0, W, H);
      // Midground fluted stone piers, Gothic pointed arches, hanging chains & amber sconces
      for (let x = 10; x < W; x += 110) {
        // Pier body + flutes
        ctx.fillStyle = '#26162a';
        ctx.fillRect(x, 66, 32, H - 66);
        ctx.fillStyle = '#1a0e1e';
        ctx.fillRect(x + 6, 74, 3, H - 86);
        ctx.fillRect(x + 15, 74, 3, H - 86);
        ctx.fillRect(x + 24, 74, 3, H - 86);
        // Stepped capital & rim bevel
        ctx.fillStyle = '#36213b';
        ctx.fillRect(x - 8, 60, 48, 8);
        ctx.fillStyle = '#4a3047';
        ctx.fillRect(x - 8, 60, 48, 2);
        ctx.fillRect(x, 68, 2, H - 68);

        // Gothic pointed arch spanning between piers
        ctx.fillStyle = '#1e1022';
        for (let r = 0; r < 18; r++) {
          const w = Math.max(2, 38 - r * 2);
          ctx.fillRect(x + 32, 42 + r, w, 1);
          ctx.fillRect(x + 110 - w, 42 + r, w, 1);
        }
        // Keystone & arch rib highlight
        ctx.fillStyle = '#3b2440';
        ctx.fillRect(x + 69, 40, 4, 8);

        // Hanging iron chains inside arch span
        const chainX = x + 56;
        const chainLen = 28 + ((x * 7) % 16);
        for (let cy = 54; cy < 54 + chainLen; cy += 4) {
          ctx.fillStyle = '#0f0812';
          ctx.fillRect(chainX, cy, 2, 3);
          ctx.fillStyle = '#6b5c6b';
          ctx.fillRect(chainX, cy, 1, 2);
        }
        ctx.fillStyle = '#475569';
        ctx.fillRect(chainX - 1, 54 + chainLen, 4, 4);

        // Flickering wall sconce with amber halo
        const sx = x + 16;
        const sy = 96;
        ctx.fillStyle = 'rgba(255, 170, 51, 0.12)';
        ctx.beginPath();
        ctx.arc(sx, sy, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 170, 51, 0.24)';
        ctx.beginPath();
        ctx.arc(sx, sy, 13, 0, Math.PI * 2);
        ctx.fill();
        // Sconce bracket & flame pixels
        ctx.fillStyle = '#110c14';
        ctx.fillRect(sx - 2, sy + 2, 4, 7);
        ctx.fillStyle = '#ff4b3e';
        ctx.fillRect(sx - 2, sy - 4, 4, 5);
        ctx.fillStyle = '#ffaa33';
        ctx.fillRect(sx - 1, sy - 6, 2, 5);
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(sx - 1, sy - 4, 1, 2);
      }
    });

    // CleanCity background (Theme 4): twilight pixel starfield & dithered horizon,
    // multi-stepped towers, rooftop spires/dishes, neon pixel signs, monorail/skyway truss bridges
    const cityBg0 = bakeCanvas(W, H, (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#060a16');
      grad.addColorStop(0.55, '#0b1c2e');
      grad.addColorStop(1, '#17364e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Twilight pixel starfield
      for (let i = 0; i < 42; i++) {
        const sx = (i * 53 + 17) % W;
        const sy = (i * 29 + 7) % 105;
        ctx.fillStyle = (i % 5 === 0) ? '#e0f2fe' : (i % 3 === 0 ? '#7dd3fc' : '#475569');
        ctx.fillRect(sx, sy, 1, 1);
      }

      // Dithered twilight horizon band
      ctx.fillStyle = '#1b3b54';
      for (let y = 138; y < 170; y += 2) {
        const step = y < 152 ? 4 : 2;
        for (let x = (y % 4 === 0 ? 0 : 1); x < W; x += step) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // Distant multi-stepped tower silhouettes with rooftop spires & dishes
      for (let x = 18; x < W; x += 68) {
        const h1 = 88 + ((x * 13) % 80);
        ctx.fillStyle = '#0e2133';
        ctx.fillRect(x, H - h1, 46, h1);
        // Stepped upper crown
        ctx.fillRect(x + 8, H - h1 - 14, 30, 14);
        // Rooftop spire + blinking beacon
        ctx.fillStyle = '#1e3a52';
        ctx.fillRect(x + 22, H - h1 - 30, 2, 16);
        ctx.fillStyle = '#ff45c8';
        ctx.fillRect(x + 22, H - h1 - 32, 2, 2);
        // Rooftop dish silhouette
        ctx.fillStyle = '#162f46';
        ctx.fillRect(x + 10, H - h1 - 20, 6, 4);
        ctx.fillRect(x + 12, H - h1 - 16, 2, 2);
      }
    });

    const cityBg1 = bakeCanvas(W, H, (ctx) => {
      ctx.clearRect(0, 0, W, H);
      // Midground multi-stepped arcology towers, rooftop dishes, neon signs & lit window grids
      for (let x = 5; x < W; x += 95) {
        const height = 122 + ((x * 17) % 68);
        const topY = H - height;
        ctx.fillStyle = '#16293b';
        ctx.fillRect(x, topY, 56, height);
        // Stepped penthouse tier
        ctx.fillStyle = '#1e3449';
        ctx.fillRect(x + 8, topY - 16, 40, 16);
        // Left edge rim light
        ctx.fillStyle = '#294863';
        ctx.fillRect(x, topY, 2, height);
        // Rooftop spire & comms dish
        ctx.fillStyle = '#334155';
        ctx.fillRect(x + 27, topY - 34, 2, 18);
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(x + 27, topY - 36, 2, 2);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x + 12, topY - 22, 7, 3);
        ctx.fillRect(x + 14, topY - 19, 2, 3);

        // Lit multi-tone window grids
        for (let wy = topY + 10; wy < H - 24; wy += 12) {
          ctx.fillStyle = (wy % 24 === 0) ? '#38bdf8' : '#00f0ff';
          ctx.fillRect(x + 8, wy, 4, 3);
          ctx.fillRect(x + 24, wy, 4, 3);
          ctx.fillStyle = (wy % 36 === 0) ? '#fde047' : '#0ea5e9';
          ctx.fillRect(x + 40, wy, 4, 3);
        }

        // Neon pixel signs mounted on tower facade
        ctx.fillStyle = '#090d16';
        ctx.fillRect(x + 42, topY + 22, 12, 26);
        ctx.fillStyle = (x % 190 < 95) ? '#00f0ff' : '#ff45c8';
        ctx.fillRect(x + 43, topY + 23, 10, 24);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(x + 45, topY + 26, 6, 3);
        ctx.fillRect(x + 45, topY + 32, 6, 3);
        ctx.fillRect(x + 45, topY + 38, 6, 4);
      }

      // Monorail / skyway truss bridge with diagonal lattice bracing & glowing rail
      const bridgeY = H - 82;
      ctx.fillStyle = '#0f1b28';
      ctx.fillRect(0, bridgeY, W, 10);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(0, bridgeY + 1, W, 1);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, bridgeY + 8, W, 2);
      // Truss cross-bracing & support pylons
      for (let bx = 0; bx < W; bx += 12) {
        ctx.fillStyle = '#1e3246';
        ctx.fillRect(bx, bridgeY + 2, 2, 6);
        ctx.fillRect(bx + 4, bridgeY + 3, 2, 2);
        ctx.fillRect(bx + 8, bridgeY + 5, 2, 2);
        if (bx % 96 === 0) {
          ctx.fillStyle = '#101c29';
          ctx.fillRect(bx + 2, bridgeY + 10, 8, H - bridgeY - 10);
        }
      }
    });

    return {
      crypt: [
        { c: cryptBg0, sx: 0.12, sy: 0.05 },
        { c: cryptBg1, sx: 0.35, sy: 0.15 }
      ],
      cleancity: [
        { c: cityBg0, sx: 0.08, sy: 0.04 },
        { c: cityBg1, sx: 0.28, sy: 0.12 }
      ]
    };
  }

  // =========================================================================
  // 5. DECOR PROPS
  // =========================================================================

  function bakeDecoProps() {
    // Crypt props with rich shading & 1px dark outlines
    const torch = bakeCanvas(16, 24, (ctx) => {
      // Iron wall sconce & stem outline
      ctx.fillStyle = '#110c14';
      ctx.fillRect(6, 9, 4, 15);
      ctx.fillRect(4, 6, 8, 5);
      ctx.fillStyle = '#475569';
      ctx.fillRect(7, 10, 2, 13);
      ctx.fillStyle = '#8a6840';
      ctx.fillRect(5, 7, 6, 3);
      ctx.fillStyle = '#e5b76b';
      ctx.fillRect(5, 7, 2, 1);
      // Multi-tone flame + ember tip
      ctx.fillStyle = '#ff4b3e';
      ctx.fillRect(5, 3, 6, 4);
      ctx.fillRect(6, 1, 4, 2);
      ctx.fillStyle = '#ffaa33';
      ctx.fillRect(6, 2, 4, 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(7, 3, 2, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(7, 4, 2, 1);
      ctx.fillStyle = '#ffaa33';
      ctx.fillRect(8, 0, 1, 1);
    });

    const sarcophagus = bakeCanvas(24, 36, (ctx) => {
      // Dark outline & stepped stone plinth
      ctx.fillStyle = '#110c14';
      ctx.fillRect(0, 0, 24, 36);
      ctx.fillStyle = '#4a3728';
      ctx.fillRect(1, 1, 22, 34);
      // Carved sandstone lid with top-left highlight
      ctx.fillStyle = '#8a6840';
      ctx.fillRect(2, 2, 19, 31);
      ctx.fillStyle = '#ffd28a';
      ctx.fillRect(2, 2, 18, 1);
      ctx.fillRect(2, 2, 1, 30);
      // Gold relief & carved guardian collar
      ctx.fillStyle = '#e5b76b';
      ctx.fillRect(5, 5, 14, 11);
      ctx.fillRect(7, 18, 10, 13);
      ctx.fillStyle = '#4a3728';
      ctx.fillRect(6, 6, 12, 1);
      ctx.fillRect(8, 19, 8, 1);
      // Glowing ruby gem inlay & specular pixel
      ctx.fillStyle = '#ff4b3e';
      ctx.fillRect(10, 8, 4, 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(11, 9, 1, 1);
      // Etched runes
      ctx.fillStyle = '#ffaa33';
      ctx.fillRect(11, 22, 2, 6);
      ctx.fillRect(9, 24, 6, 2);
    });

    const urn = bakeCanvas(14, 18, (ctx) => {
      // Dark outline silhouette
      ctx.fillStyle = '#110c14';
      ctx.fillRect(3, 0, 8, 4);
      ctx.fillRect(1, 4, 12, 12);
      ctx.fillRect(3, 16, 8, 2);
      // Bronze/clay body + shaded right side
      ctx.fillStyle = '#8a6840';
      ctx.fillRect(4, 1, 6, 3);
      ctx.fillRect(2, 5, 10, 10);
      ctx.fillStyle = '#4a3728';
      ctx.fillRect(9, 5, 3, 10);
      ctx.fillStyle = '#e5b76b';
      ctx.fillRect(3, 5, 2, 6);
      ctx.fillRect(3, 1, 8, 1);
      // Decorative rune band
      ctx.fillStyle = '#ff4b3e';
      ctx.fillRect(2, 8, 10, 2);
      ctx.fillStyle = '#e5b76b';
      ctx.fillRect(4, 8, 2, 2);
      ctx.fillRect(8, 8, 2, 2);
    });

    const cryptBanner = bakeCanvas(16, 32, (ctx) => {
      // Iron crossbar & finial caps
      ctx.fillStyle = '#110c14';
      ctx.fillRect(0, 0, 16, 4);
      ctx.fillRect(1, 4, 14, 26);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 1, 2, 2);
      ctx.fillRect(14, 1, 2, 2);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(2, 1, 12, 2);
      // Shaded crimson tapestry with swallowtail cut
      ctx.fillStyle = '#ff4b3e';
      ctx.fillRect(2, 4, 12, 22);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(11, 4, 3, 22);
      ctx.fillRect(2, 24, 5, 4);
      ctx.fillRect(9, 24, 5, 4);
      // Clear notch at bottom center
      ctx.fillStyle = '#110c14';
      ctx.fillRect(7, 25, 2, 5);
      // Golden emblem & specular border
      ctx.fillStyle = '#e5b76b';
      ctx.fillRect(5, 8, 6, 8);
      ctx.fillRect(7, 6, 2, 12);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(7, 10, 2, 4);
    });

    const barrel = bakeCanvas(12, 16, (ctx) => {
      ctx.fillStyle = '#110c14';
      ctx.fillRect(0, 0, 12, 16);
      ctx.fillStyle = '#6b4d32';
      ctx.fillRect(1, 1, 10, 14);
      // Stave highlight & shadow
      ctx.fillStyle = '#9c734c';
      ctx.fillRect(2, 1, 3, 14);
      ctx.fillStyle = '#4a3322';
      ctx.fillRect(8, 1, 3, 14);
      // Iron hoops & rivets
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 4, 12, 2);
      ctx.fillRect(0, 10, 12, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(2, 4, 2, 1);
      ctx.fillRect(8, 4, 1, 1);
      ctx.fillRect(2, 10, 2, 1);
      ctx.fillRect(8, 10, 1, 1);
    });

    // CleanCity props: 3-tier stone plaza fountain + cascades, lamp, bench, sign
    const fountain = bakeCanvas(32, 32, (ctx) => {
      // Dark outline silhouette for 3-tier fountain
      ctx.fillStyle = '#1a202c';
      ctx.fillRect(1, 20, 30, 12);
      ctx.fillRect(7, 12, 18, 9);
      ctx.fillRect(12, 5, 8, 8);

      // Tier 1: Wide carved stone plaza basin & plinth
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(2, 21, 28, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 21, 28, 1);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(2, 28, 28, 3);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(4, 22, 24, 4);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(5, 22, 22, 2);

      // Tier 2: Middle pedestal & stone bowl + side cascades
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(13, 17, 6, 5);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(8, 13, 16, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, 13, 16, 1);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(10, 13, 12, 2);
      // Falling water cascades from tier 2 into lower basin
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(9, 15, 2, 8);
      ctx.fillRect(21, 15, 2, 8);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(9, 17, 1, 5);
      ctx.fillRect(21, 17, 1, 5);

      // Tier 3: Top spire bowl & vertical water plume
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(13, 6, 6, 7);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(14, 1, 4, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(15, 0, 2, 5);
      ctx.fillRect(13, 2, 1, 2);
      ctx.fillRect(18, 2, 1, 2);
    });

    const lamp = bakeCanvas(12, 32, (ctx) => {
      // Outlined pole & bolted flange
      ctx.fillStyle = '#1a202c';
      ctx.fillRect(4, 5, 4, 27);
      ctx.fillRect(2, 29, 8, 3);
      ctx.fillRect(0, 1, 12, 6);
      // Steel post + specular strip
      ctx.fillStyle = '#334155';
      ctx.fillRect(5, 6, 2, 25);
      ctx.fillRect(3, 30, 6, 1);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(5, 6, 1, 24);
      // Head hood & cyan LED bar
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(1, 2, 10, 3);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(2, 5, 8, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 5, 4, 1);
    });

    const bench = bakeCanvas(20, 14, (ctx) => {
      // Dark outline & cast-iron frame
      ctx.fillStyle = '#1a202c';
      ctx.fillRect(1, 2, 18, 12);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(2, 3, 2, 11);
      ctx.fillRect(16, 3, 2, 11);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(2, 3, 1, 10);
      ctx.fillRect(16, 3, 1, 10);
      // Shaded hardwood/composite slats
      ctx.fillStyle = '#8a6840';
      ctx.fillRect(3, 3, 14, 3);
      ctx.fillRect(3, 7, 14, 3);
      ctx.fillStyle = '#e5b76b';
      ctx.fillRect(3, 3, 14, 1);
      ctx.fillRect(3, 7, 14, 1);
      ctx.fillStyle = '#4a3728';
      ctx.fillRect(3, 5, 14, 1);
      ctx.fillRect(3, 9, 14, 1);
    });

    const sign = bakeCanvas(24, 16, (ctx) => {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, 24, 16);
      ctx.fillStyle = '#00f0ff';
      ctx.strokeRect(1, 1, 22, 14);
      // Corner rivets
      ctx.fillStyle = '#fde047';
      ctx.fillRect(1, 1, 1, 1);
      ctx.fillRect(22, 1, 1, 1);
      ctx.fillRect(1, 14, 1, 1);
      ctx.fillRect(22, 14, 1, 1);
      // Hologram glyph & text scanlines
      ctx.fillStyle = '#ff45c8';
      ctx.fillRect(3, 4, 4, 7);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(9, 4, 11, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(9, 8, 9, 2);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(9, 11, 6, 1);
    });

    return {
      crypt: {
        torch: torch,
        sarcophagus: sarcophagus,
        urn: urn,
        banner: cryptBanner,
        barrel: barrel
      },
      cleancity: {
        fountain: fountain,
        lamp: lamp,
        bench: bench,
        sign: sign,
        barrel: barrel
      }
    };
  }

  // =========================================================================
  // 6. BROWSER PROGRESSIVE ASSET LOADER (Authentic 16x16 Tile Slicing)
  // =========================================================================

  const assetPaths = {
    dungeon: 'assets/pixelsrpg/tilesets/dungeon/Dungeon_Tileset.png',
    cleancity: 'assets/pixelsrpg/tilesets/cleancity/Tilemap.png',
    sandstone: 'assets/pixelsrpg/tilesets/sandstone/Tiles-Props-pack.png'
  };

  function sliceTile(sourceImg, sx, sy, sw = 16, sh = 16, dw = 16, dh = 16) {
    return bakeCanvas(dw, dh, (ctx) => {
      ctx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, dw, dh);
    });
  }

  function loadTilesetImages(basePath) {
    if (typeof Image === 'undefined') {
      return Promise.resolve({ loaded: false, reason: 'headless' });
    }

    const prefix = basePath || '';
    const loadImg = (path) => new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = prefix + path;
    });

    const promises = [
      loadImg(assetPaths.dungeon).catch(err => {
        return null;
      }),
      loadImg(assetPaths.cleancity).catch(err => {
        return null;
      }),
      loadImg(assetPaths.sandstone).catch(err => {
        return null;
      })
    ];

    return Promise.all(promises).then(([dungeonImg, cleancityImg, sandstoneImg]) => {
      if (dungeonImg && NR.art && NR.art.tiles && NR.art.tiles[3]) {
        // Authentic 16x16 Dungeon Tile Extraction (10x10 tiles = 160x160)
        NR.art.tiles[3].mid = [
          sliceTile(dungeonImg, 16, 16),
          sliceTile(dungeonImg, 32, 16),
          sliceTile(dungeonImg, 48, 16)
        ];
        NR.art.tiles[3].top = [
          sliceTile(dungeonImg, 16, 64),
          sliceTile(dungeonImg, 32, 64)
        ];
        NR.art.tiles[3].plat = sliceTile(dungeonImg, 96, 64, 16, 7, 16, 7);
        NR.art.tiles[3].spike = sliceTile(dungeonImg, 16, 112);
        NR.art.tiles[3].liquid = [
          sliceTile(dungeonImg, 112, 96),
          sliceTile(dungeonImg, 128, 96)
        ];
      }

      if (cleancityImg && NR.art && NR.art.tiles && NR.art.tiles[4]) {
        // Authentic 16x16 CleanCity Tile Extraction
        NR.art.tiles[4].mid = [
          sliceTile(cleancityImg, 64, 128),
          sliceTile(cleancityImg, 80, 128),
          sliceTile(cleancityImg, 96, 128)
        ];
        NR.art.tiles[4].top = [
          sliceTile(cleancityImg, 64, 96),
          sliceTile(cleancityImg, 80, 96)
        ];
        NR.art.tiles[4].plat = sliceTile(cleancityImg, 128, 192, 16, 7, 16, 7);
        NR.art.tiles[4].spike = sliceTile(cleancityImg, 16, 160);
        NR.art.tiles[4].liquid = [
          sliceTile(cleancityImg, 144, 96),
          sliceTile(cleancityImg, 160, 96)
        ];
      }

      if (sandstoneImg && NR.art && NR.art.deco && NR.art.deco[3]) {
        NR.art.deco[3].sarcophagus = sliceTile(sandstoneImg, 0, 0, 24, 36, 24, 36);
        NR.art.deco[3].urn = sliceTile(sandstoneImg, 48, 0, 14, 18, 14, 18);
      }

      NR.pixelsrpg.world.assetsLoaded = true;
      return { loaded: true };
    });
  }

  // =========================================================================
  // 7. CUSTOM STAGE GENERATION
  // =========================================================================

  function buildDungeonStage(areaIdx, stageIdx, seed) {
    const r = (NR.cfg && NR.cfg.TILE) || 16;
    const cols = 110 + stageIdx * 15;
    const rows = 22;
    const world = new NR.levels.World(cols, rows, areaIdx, stageIdx);
    const floorY = 17;
    const rng = (NR.makeRng && typeof NR.makeRng === 'function')
      ? NR.makeRng(seed || 9999)
      : {
          f: () => Math.random(),
          i: (min, max) => Math.floor(min + Math.random() * (max - min + 1)),
          chance: (p) => Math.random() < p,
          pick: (arr) => arr[Math.floor(Math.random() * arr.length)]
        };

    // 1. Build Base Floor & Foundations
    for (let c = 0; c < cols; c++) {
      world.set(c, floorY, 2); // Surface flagstones
      for (let y = floorY + 1; y < rows; y++) {
        world.set(c, y, 1); // Mid brick fill
      }
    }

    // 2. Ceiling / Vault Arches at intervals
    for (let c = 0; c < cols; c++) {
      world.set(c, 0, 1);
      if (c % 18 < 6) {
        world.set(c, 1, 1);
      }
    }

    // 3. Multi-Tier Platforms & Crevices
    const isBoss = (stageIdx >= 3);
    if (!isBoss) {
      // Standard dungeon corridor platforming
      for (let c = 12; c < cols - 16; c += 18) {
        const platLen = 4 + (c % 3);
        const platY = floorY - 4 - ((c % 2) * 3);
        for (let p = 0; p < platLen; p++) {
          if (c + p < cols - 14) {
            world.set(c + p, platY, 3);
          }
        }

        // Spike pit trap crevice
        if (c > 20 && c < cols - 24 && (c % 36 === 0)) {
          world.set(c, floorY, 4);
          world.set(c + 1, floorY, 4);
        }

        // Toxic liquid hazard pool in select depressions
        if (c > 30 && c < cols - 30 && (c % 54 === 0)) {
          world.set(c + 3, floorY, 5);
          world.set(c + 4, floorY, 5);
        }

        // Items on platforms
        if (c % 36 === 18 && world.addItem) {
          world.addItem(rng.chance(0.5) ? 'health' : 'energy', (c + 2) * r, platY * r - 14);
        } else if (world.addItem) {
          world.addItem('coin', (c + 1) * r + 8, platY * r - 10);
        }
      }

      // Spawns
      const areaDef = (NR.levels && NR.levels.AREAS && NR.levels.AREAS[areaIdx]) || cryptArea;
      const pool = (areaDef.pool && areaDef.pool.length)
        ? areaDef.pool
        : ['crawler', 'heavy', 'drone', 'turret'];

      world.spawns = [];
      const tier = (NR.levels && NR.levels.tier && typeof NR.levels.tier === 'function')
        ? NR.levels.tier(areaIdx, stageIdx)
        : 4;

      for (let c = 20; c < cols - 16; c += 16) {
        const enemyKind = rng.pick(pool);
        const spawnX = c * r;
        const isAir = (NR.enemies && NR.enemies.DEF && NR.enemies.DEF[enemyKind] && NR.enemies.DEF[enemyKind].air);
        const spawnY = isAir ? (floorY * r - 60) : (floorY * r);
        world.spawns.push({
          kind: enemyKind,
          x: spawnX,
          y: spawnY,
          tier: tier
        });
      }
    } else {
      // Stage 3: BOSS ARENA
      world.bossStage = true;
      world.bossAt = {
        x: (cols >> 1) * r,
        y: floorY * r - 96,
        tier: 4,
        floorY: floorY * r
      };

      // Flanking elevated battle ledges (left & right)
      for (let p = 10; p <= 16; p++) world.set(p, floorY - 5, 3);
      for (let p = cols - 17; p <= cols - 11; p++) world.set(p, floorY - 5, 3);
      for (let p = (cols >> 1) - 4; p <= (cols >> 1) + 4; p++) world.set(p, floorY - 8, 3);

      // Arena items (health & energy caches)
      if (world.addItem) {
        world.addItem('health', 13 * r, (floorY - 5) * r - 14);
        world.addItem('energy', (cols - 14) * r, (floorY - 5) * r - 14);
        world.addItem('pow', (cols >> 1) * r, (floorY - 8) * r - 14);
      }
    }

    // 4. Torch and Prop Decor
    world.deco = [];
    const decoDef = (NR.art && NR.art.deco && NR.art.deco[3]) || {};
    const torchImg = decoDef.torch || bakeCanvas(16, 24, (ctx) => {
      ctx.fillStyle = '#ffaa33';
      ctx.fillRect(4, 4, 8, 8);
    });

    for (let c = 10; c < cols - 8; c += 14) {
      world.deco.push({
        im: torchImg,
        x: c * r,
        y: floorY * r - 26,
        glow: true
      });
    }

    if (decoDef.sarcophagus) {
      world.deco.push({
        im: decoDef.sarcophagus,
        x: 48 * r,
        y: floorY * r - (decoDef.sarcophagus.height || 36),
        glow: false
      });
    }

    // 5. Spawn & Exit Configuration
    world.spawnX = 34;
    world.spawnY = floorY * r - 26;
    world.floorY = floorY * r;
    world.exit = { x: (cols - 4) * r, y: floorY * r };
    world.exitOpen = !isBoss; // Boss arena exit opens upon victory

    NR.world = world;
    return world;
  }

  function buildTownStage(areaIdx, stageIdx, seed) {
    const r = (NR.cfg && NR.cfg.TILE) || 16;
    const cols = 80;
    const rows = 20;
    const world = new NR.levels.World(cols, rows, areaIdx, stageIdx);
    const floorY = 15;

    // 1. Sidewalk & CleanCity Pavement
    for (let c = 0; c < cols; c++) {
      world.set(c, floorY, 2); // Clean concrete sidewalk curb
      for (let y = floorY + 1; y < rows; y++) {
        world.set(c, y, 1); // Asphalt foundation
      }
    }

    // 2. Elevated Pedestrian Catwalks & Shop Balconies
    for (let p = 12; p <= 20; p++) world.set(p, floorY - 4, 3);
    for (let p = cols - 24; p <= cols - 16; p++) world.set(p, floorY - 4, 3);

    // 3. Strict Peaceful Outpost Rules: 0 hostile spawns
    world.spawns = [];
    world.bossStage = false;

    // 4. Player Spawn & Departure Exit Portal
    world.spawnX = 34;
    world.spawnY = floorY * r - 26;
    world.floorY = floorY * r;
    world.exit = { x: (cols - 4) * r, y: floorY * r };
    world.exitOpen = true; // Always open in town hub

    // 5. Central Plaza Fountain & Street Decor
    world.deco = [];
    const decoDef = (NR.art && NR.art.deco && NR.art.deco[4]) || {};

    // Center fountain
    const fountainImg = decoDef.fountain || bakeCanvas(32, 32, (ctx) => {
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(4, 4, 24, 24);
    });
    const fountainX = (cols >> 1) * r - 16;
    world.deco.push({
      im: fountainImg,
      x: fountainX,
      y: floorY * r - (fountainImg.height || 32),
      glow: false,
      isFountain: true
    });

    // Streetlamps with luminous glow along sidewalk
    const lampImg = decoDef.lamp || bakeCanvas(12, 32, (ctx) => {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4, 2, 4, 28);
    });
    for (let c = 8; c < cols - 8; c += 16) {
      world.deco.push({
        im: lampImg,
        x: c * r,
        y: floorY * r - (lampImg.height || 32),
        glow: true
      });
    }

    // Shop signs and banners
    if (decoDef.sign) {
      world.deco.push({
        im: decoDef.sign,
        x: 16 * r,
        y: (floorY - 5) * r - (decoDef.sign.height || 16),
        glow: true
      });
    }

    // 6. Indestructible Combat Training Dummy Integration
    if (NR.TrainingDummy && typeof NR.TrainingDummy === 'function') {
      try {
        world.trainingDummy = new NR.TrainingDummy(280, floorY * r - 26);
        world.dummies = [world.trainingDummy];
      } catch (e) {
        // Safe fallback
      }
    }

    NR.world = world;
    return world;
  }

  // =========================================================================
  // 8. WORLD DRAW & UPDATE OVERLAYS
  // =========================================================================

  function drawWorldOverlay(world, ctx, camX, camY) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const W = (NR.cfg && NR.cfg.W) || 480;
    const H = (NR.cfg && NR.cfg.H) || 270;
    const t = world.t || 0;

    // CleanCity Outpost (Theme 4)
    if (world.theme === 4) {
      // 1. Draw Training Dummy if present
      if (world.trainingDummy && typeof world.trainingDummy.draw === 'function') {
        try {
          world.trainingDummy.draw(ctx, camX, camY);
        } catch (e) {}
      }

      // 2. Multi-droplet animated water arcs + basin ripples on the 3-tier CleanCity fountain
      const fountainX = ((world.cols >> 1) * 16 - 16) - (camX || 0);
      const fountainY = (world.floorY || 240) - (camY || 0) - 32;
      if (fountainX > -48 && fountainX < W + 48) {
        ctx.save();
        // Top jet sparkle
        const jetBob = Math.round(Math.sin(t * 0.25) * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(fountainX + 15), Math.round(fountainY - 2 + jetBob), 2, 3);
        // 6 parabolic multi-droplet spray arcs (left & right)
        for (let i = 0; i < 6; i++) {
          const phase = ((t * 0.06 + i * 0.17) % 1);
          const dir = (i % 2 === 0) ? -1 : 1;
          const dx = Math.round(fountainX + 15 + dir * (2 + phase * 10));
          const dy = Math.round(fountainY + 2 - Math.sin(phase * Math.PI) * 7 + phase * 18);
          ctx.fillStyle = (i % 3 === 0) ? '#ffffff' : '#00f0ff';
          ctx.fillRect(dx, dy, 1, 2);
        }
        // Basin surface ripples
        const rip = Math.round((t * 0.25) % 8);
        ctx.fillStyle = '#a5f3fc';
        ctx.fillRect(Math.round(fountainX + 5 + rip), Math.round(fountainY + 22), 3, 1);
        ctx.fillRect(Math.round(fountainX + 24 - rip), Math.round(fountainY + 23), 3, 1);
        ctx.restore();
      }
    }

    // Crypt Stage (Theme 3)
    if (world.theme === 3) {
      // Integer-snapped rising pixel ember sparks above Crypt torches
      if (Array.isArray(world.deco)) {
        ctx.save();
        for (let i = 0; i < world.deco.length; i++) {
          const d = world.deco[i];
          if (!d || !d.glow) continue;
          const sx = d.x - (camX || 0);
          const sy = d.y - (camY || 0);
          if (sx < -24 || sx > W + 24) continue;
          for (let e = 0; e < 3; e++) {
            const p = ((t * 0.045 + i * 0.27 + e * 0.33) % 1);
            const ex = Math.round(sx + 7 + Math.sin(t * 0.12 + e * 2.1 + i) * 2);
            const ey = Math.round(sy + 2 - p * 14);
            ctx.fillStyle = p < 0.35 ? '#fde047' : (p < 0.7 ? '#ffaa33' : '#ff4b3e');
            ctx.fillRect(ex, ey, 1, 1);
          }
        }
        ctx.restore();
      }

      // Ambient atmospheric torch flicker glow
      if (t % 60 < 30) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255, 170, 51, 0.03)';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // 9. ENGINE HOOKS & REGISTRATION
  // =========================================================================

  function registerAreas() {
    if (!NR.levels || !Array.isArray(NR.levels.AREAS)) return;
    const areas = NR.levels.AREAS;

    if (!areas.some(a => a.theme === 3 || a.name === "ANCIENT CRYPT")) {
      areas.push(cryptArea);
    }
    if (!areas.some(a => a.theme === 4 || a.name === "CLEANCITY OUTPOST")) {
      areas.push(outpostArea);
    }
    NR.levels.count = areas.length;
  }

  function bakeAllTiles() {
    NR.art = NR.art || {};
    NR.art.tiles = NR.art.tiles || [];
    NR.art.rift = NR.art.rift || [
      bakeCanvas(32, 48, (ctx) => {
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(8, 4, 16, 40);
      })
    ];
    NR.art.coin = NR.art.coin || [bakeCanvas(12, 12, () => {})];
    NR.art.health = NR.art.health || bakeCanvas(12, 12, () => {});
    NR.art.energy = NR.art.energy || bakeCanvas(12, 12, () => {});
    NR.art.pow = NR.art.pow || [bakeCanvas(12, 12, () => {})];
    NR.art.crate = NR.art.crate || bakeCanvas(12, 12, () => {});

    NR.art.tiles[3] = bakeCryptTiles();
    NR.art.tiles[4] = bakeCleanCityTiles();
    enhanceBaseTiles();
  }

  function bakeAllBackgrounds() {
    NR.art = NR.art || {};
    NR.art.bg = NR.art.bg || [];

    const bgs = bakeBackgrounds();
    NR.art.bg[3] = bgs.crypt;
    NR.art.bg[4] = bgs.cleancity;
  }

  function bakeAllDeco() {
    NR.art = NR.art || {};
    NR.art.deco = NR.art.deco || [];

    const props = bakeDecoProps();
    NR.art.deco[3] = props.crypt;
    NR.art.deco[4] = props.cleancity;
  }

  function hookLevelsEngine() {
    if (!NR.levels) return;

    // 1. Hook NR.levels.build
    if (!NR.levels._pixelsrpgOrigBuild) {
      NR.levels._pixelsrpgOrigBuild = NR.levels.build;
      NR.levels.build = function (n, r, a) {
        if (n === 3) return buildDungeonStage(n, r, a);
        if (n === 4) return buildTownStage(n, r, a);
        return NR.levels._pixelsrpgOrigBuild.call(this, n, r, a);
      };
    }

    // 2. Hook NR.levels.isBoss
    if (!NR.levels._pixelsrpgOrigIsBoss) {
      NR.levels._pixelsrpgOrigIsBoss = NR.levels.isBoss;
      NR.levels.isBoss = function (e, n) {
        if (e === 4) return false; // CleanCity Outpost is a peaceful town hub, never boss
        if (e >= 3 && NR.levels.AREAS && NR.levels.AREAS[e]) {
          return n >= NR.levels.AREAS[e].stages;
        }
        return NR.levels._pixelsrpgOrigIsBoss.call(this, e, n);
      };
    }

    // 3. Hook World.prototype.draw
    if (NR.levels.World && NR.levels.World.prototype) {
      const proto = NR.levels.World.prototype;
      if (!proto._pixelsrpgOrigDraw) {
        proto._pixelsrpgOrigDraw = proto.draw;
        proto.draw = function (ctx, camX, camY) {
          proto._pixelsrpgOrigDraw.call(this, ctx, camX, camY);
          if (this.theme === 3 || this.theme === 4) {
            drawWorldOverlay(this, ctx, camX, camY);
          }
        };
      }

      // Hook World.prototype.update for training dummy in town
      if (!proto._pixelsrpgOrigUpdate) {
        proto._pixelsrpgOrigUpdate = proto.update;
        proto.update = function (player) {
          proto._pixelsrpgOrigUpdate.call(this, player);
          if (this.theme === 4 && this.trainingDummy && player) {
            try {
              this.trainingDummy.update(player);
            } catch (e) {}
          }
        };
      }
    }

    // 4. Hook NR.bakeTiles to preserve custom themes on re-bakes
    if (NR.bakeTiles && !NR._pixelsrpgOrigBakeTiles) {
      NR._pixelsrpgOrigBakeTiles = NR.bakeTiles;
      NR.bakeTiles = function () {
        NR._pixelsrpgOrigBakeTiles.call(this);
        bakeAllTiles();
      };
    }

    if (NR.bakeDeco && !NR._pixelsrpgOrigBakeDeco) {
      NR._pixelsrpgOrigBakeDeco = NR.bakeDeco;
      NR.bakeDeco = function () {
        NR._pixelsrpgOrigBakeDeco.call(this);
        bakeAllDeco();
      };
    }

    if (NR.bakeBackgrounds && !NR._pixelsrpgOrigBakeBackgrounds) {
      NR._pixelsrpgOrigBakeBackgrounds = NR.bakeBackgrounds;
      NR.bakeBackgrounds = function () {
        NR._pixelsrpgOrigBakeBackgrounds.call(this);
        bakeAllBackgrounds();
      };
    }
  }

  function init() {
    if (!NR.levels) return false;

    registerAreas();
    bakeAllTiles();
    bakeAllBackgrounds();
    bakeAllDeco();
    hookLevelsEngine();

    if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
      loadTilesetImages().catch(() => {});
    }

    NR.pixelsrpg.world.initialized = true;
    return true;
  }

  // Expose methods on namespace
  NR.pixelsrpg.world = {
    init: init,
    buildDungeonStage: buildDungeonStage,
    buildTownStage: buildTownStage,
    drawWorldOverlay: drawWorldOverlay,
    loadTilesetImages: loadTilesetImages,
    cryptArea: cryptArea,
    outpostArea: outpostArea,
    cryptColors: cryptColors,
    cleancityColors: cleancityColors,
    assetsLoaded: false,
    initialized: false
  };

  // Run initialization if core engine is already loaded
  if (NR.levels) {
    init();
  }
})();
