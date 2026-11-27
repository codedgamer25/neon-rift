/**
 * NEON RIFT — Pixel-Perfect Combat & Entities System (Milestone 3)
 * File: assets/pixelsrpg-combat.js
 *
 * Implements:
 * 1. Hero Operative Presets in NR.custom & NR.Player:
 *    - Registers 'ninja_frog', 'mask_dude', 'pink_man', 'virtual_guy' in NR.custom.suits & NR.custom.presets.
 *    - Hooks Player.prototype.draw to map locomotion & combat actions to authentic 32x32 animation states
 *      (Idle, Run, Jump, Fall, Double Jump, Wall Jump, Hit) with dual-mode procedural canvas fallback + progressive browser image loader.
 * 2. Fantasy Monster Archetypes in NR.enemies.DEF:
 *    - Registers 'bat', 'ghost', 'slime' (with 'slime_small' on death), 'plant', and 'skeleton' with distinct AI state machines,
 *      attack patterns, hit/death frames, and adds them to Area 4's dungeon spawn pool.
 * 3. Weapons & Skill Icons:
 *    - Maps NR.art.wpn and registers 'katana', 'warhammer', 'staff', 'bow' in NR.weapons.byId and NR.weapons.list.
 *    - Exposes skill icons in NR.pixelsrpg.combat.skills for all fighting styles.
 * 4. Combat VFX & Animation:
 *    - Hit flashes, white silhouette hurt frames, Appearing/Desappearing VFX, integer pixel coordinate snapping.
 */

(function () {
  'use strict';

  const root = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this);
  root.NR = root.NR || {};
  const NR = root.NR;
  NR.pixelsrpg = NR.pixelsrpg || {};

  // =========================================================================
  // 1. DUAL-MODE CANVAS UTILITIES (Headless + Browser Compatible)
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
        if (type !== '2d') return null;
        return {
          canvas: { width: w, height: h },
          operations: ops,
          globalCompositeOperation: 'source-over',
          fillStyle: '#000000',
          strokeStyle: '#000000',
          lineWidth: 1,
          globalAlpha: 1.0,
          fillRect(x, y, width, height) { ops.push({ op: 'fillRect', x, y, width, height, fillStyle: this.fillStyle }); },
          strokeRect(x, y, width, height) { ops.push({ op: 'strokeRect', x, y, width, height, strokeStyle: this.strokeStyle }); },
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
          rotate(angle) { ops.push({ op: 'rotate', angle }); },
          imageSmoothingEnabled: false,
          createLinearGradient() { return { addColorStop() {} }; },
          createRadialGradient() { return { addColorStop() {} }; },
          measureText(text) { return { width: (text || '').length * 5 }; },
          fillText(text, x, y) { ops.push({ op: 'fillText', text, x, y }); }
        };
      }
    };
  }

  function bakeCanvas(w, h, drawFn) {
    const c = createCanvas(w, h);
    const ctx = c.getContext('2d');
    if (ctx && typeof drawFn === 'function') {
      try {
        ctx.imageSmoothingEnabled = false;
        drawFn(ctx);
      } catch (err) {
        // Protect headless runners
      }
    }
    return c;
  }

  function sliceSheet(sourceImg, frameCount, frameW, frameH, destW = frameW, destH = frameH) {
    const frames = [];
    for (let i = 0; i < frameCount; i++) {
      const fc = bakeCanvas(destW, destH, (ctx) => {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sourceImg, i * frameW, 0, frameW, frameH, 0, 0, destW, destH);
      });
      frames.push(fc);
    }
    return frames;
  }

  function createWhiteSilhouette(frameCanvas) {
    const w = (frameCanvas && frameCanvas.width) || 32;
    const h = (frameCanvas && frameCanvas.height) || 32;
    return bakeCanvas(w, h, (ctx) => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frameCanvas, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    });
  }

  function makeWhiteFrames(frames) {
    return (frames || []).map(f => createWhiteSilhouette(f));
  }

  function makeWhiteArtArray(frames, width) {
    const arr = makeWhiteFrames(frames);
    Object.defineProperty(arr, 'valueOf', { value: () => width, configurable: true });
    return arr;
  }

  function scaleToIcon(sourceImg, w = 32, h = 32) {
    return bakeCanvas(w, h, (ctx) => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sourceImg, 0, 0, w, h);
    });
  }

  // =========================================================================
  // 2. HERO OPERATIVE PRESETS & REGISTRATION IN NR.custom
  // =========================================================================

  const HERO_IDS = ['ninja_frog', 'mask_dude', 'pink_man', 'virtual_guy'];
  const ALL_PIXEL_HERO_IDS = [...HERO_IDS, 'cyber_ronin'];

  const HERO_PRESETS = [
    {
      id: 'ninja_frog',
      name: 'RIFT SHINOBI (NINJA FROG)',
      shortName: 'NINJA FROG',
      suit: 'ninja_frog',
      visor: 'hood',
      skinTone: '#10b981',
      hairStyle: 'tousled',
      hairColor: '#047857',
      eyeColor: '#748603',
      clothingColor: '#fde047',
      fightingStyle: 'wing_chun',
      martialGear: 'wraps',
      primaryColor: '#10b981',
      secondaryColor: '#fde047',
      glowColor: '#34d399',
      aura: 'none',
      callSign: 'FROG-01',
      title: 'RIFT SHINOBI',
      stats: { speed: 4, blade: 3, shield: 3 }
    },
    {
      id: 'mask_dude',
      name: 'VOID ASSASSIN (MASK DUDE)',
      shortName: 'MASK DUDE',
      suit: 'mask_dude',
      visor: 'oni',
      skinTone: '#f9fafb',
      hairStyle: 'tousled',
      hairColor: '#111827',
      eyeColor: '#ff007f',
      clothingColor: '#1f2937',
      fightingStyle: 'kenjutsu',
      martialGear: 'sash',
      primaryColor: '#ffffff',
      secondaryColor: '#1f2937',
      glowColor: '#ff007f',
      aura: 'none',
      callSign: 'MASK-07',
      title: 'VOID ASSASSIN',
      stats: { speed: 3, blade: 5, shield: 2 }
    },
    {
      id: 'pink_man',
      name: 'NEON STRIKER (PINK MAN)',
      shortName: 'PINK MAN',
      suit: 'pink_man',
      visor: 'goggles',
      skinTone: '#ec4899',
      hairStyle: 'tousled',
      hairColor: '#be185d',
      eyeColor: '#f472b6',
      clothingColor: '#831843',
      fightingStyle: 'taekwondo',
      martialGear: 'thrusters',
      primaryColor: '#ec4899',
      secondaryColor: '#be185d',
      glowColor: '#f472b6',
      aura: 'none',
      callSign: 'PINK-44',
      title: 'NEON STRIKER',
      stats: { speed: 5, blade: 2, shield: 3 }
    },
    {
      id: 'virtual_guy',
      name: 'CYBER OPERATIVE (VIRTUAL GUY)',
      shortName: 'VIRTUAL GUY',
      suit: 'virtual_guy',
      visor: 'visor',
      skinTone: '#e4b467',
      hairStyle: 'tousled',
      hairColor: '#1e3a8a',
      eyeColor: '#00f0ff',
      clothingColor: '#3b82f6',
      fightingStyle: 'karate',
      martialGear: 'knuckles',
      primaryColor: '#00f0ff',
      secondaryColor: '#3b82f6',
      glowColor: '#fbbf24',
      aura: 'none',
      callSign: 'VR-99',
      title: 'CYBER OPERATIVE',
      stats: { speed: 3, blade: 3, shield: 4 }
    },
    {
      id: 'cyber_ronin',
      name: 'CYBER RONIN (PLASMA BLADE)',
      shortName: 'CYBER RONIN',
      suit: 'cyber_ronin',
      visor: 'visor',
      skinTone: '#d99757',
      hairStyle: 'tousled',
      hairColor: '#181518',
      eyeColor: '#00f0ff',
      clothingColor: '#614931',
      fightingStyle: 'kenjutsu',
      martialGear: 'sash',
      primaryColor: '#00f0ff',
      secondaryColor: '#80f7ff',
      glowColor: '#00f0ff',
      aura: 'sparks',
      callSign: 'RONIN-01',
      title: 'CYBER SHINOBI',
      stats: { speed: 4, blade: 4, shield: 2 }
    }
  ];

  function registerHeroPresets() {
    if (!NR.custom) return;

    // 1. Extend suits array so validate() doesn't reset custom hero suits
    if (Array.isArray(NR.custom.suits)) {
      ALL_PIXEL_HERO_IDS.forEach(id => {
        if (!NR.custom.suits.includes(id)) {
          NR.custom.suits.push(id);
        }
      });
    }

    // 2. Extend presets array
    if (Array.isArray(NR.custom.presets)) {
      HERO_PRESETS.forEach(p => {
        const idx = NR.custom.presets.findIndex(x => x && x.id === p.id);
        if (idx >= 0) {
          NR.custom.presets[idx] = p;
        } else {
          NR.custom.presets.push(p);
        }
      });
    }

    if (Array.isArray(NR.custom.PRESETS)) {
      HERO_PRESETS.forEach(p => {
        const idx = NR.custom.PRESETS.findIndex(x => x && x.id === p.id);
        if (idx >= 0) {
          NR.custom.PRESETS[idx] = p;
        } else {
          NR.custom.PRESETS.push(p);
        }
      });
    }
  }

  // =========================================================================
  // 3. PROCEDURAL HERO SPRITE BAKING (Dual-Mode Headless Fallback)
  // =========================================================================

  const HERO_PALETTES = {
    ninja_frog: {
      outline: '#07040f',
      bodyLight: '#6ee7b7', body: '#10b981', bodyDark: '#047857', bodyDeep: '#022c22',
      headLight: '#6ee7b7', head: '#10b981', headDark: '#059669',
      eye: '#fde047', eyeDark: '#ca8a04', eyeIris: '#111827',
      shorts: '#fde047', shortsDark: '#ca8a04',
      belt: '#047857', buckle: '#fef08a', buckleDark: '#a16207',
      scarfLight: '#fef08a', scarf: '#fde047', scarfDark: '#ca8a04',
      gauntletLight: '#94a3b8', gauntlet: '#475569', gauntletDark: '#1e293b'
    },
    mask_dude: {
      outline: '#07040f',
      bodyLight: '#4b5563', body: '#1f2937', bodyDark: '#111827', bodyDeep: '#030712',
      headLight: '#ffffff', head: '#f3f4f6', headDark: '#cbd5e1',
      eye: '#ff007f', eyeDark: '#be185d', eyeIris: '#07040f',
      shorts: '#374151', shortsDark: '#111827',
      belt: '#ff007f', buckle: '#f8fafc', buckleDark: '#9d174d',
      scarfLight: '#ff4da6', scarf: '#ff007f', scarfDark: '#9d174d',
      gauntletLight: '#94a3b8', gauntlet: '#334155', gauntletDark: '#0f172a'
    },
    pink_man: {
      outline: '#07040f',
      bodyLight: '#f9a8d4', body: '#ec4899', bodyDark: '#be185d', bodyDeep: '#500724',
      headLight: '#fbcfe8', head: '#ec4899', headDark: '#be185d',
      eye: '#38bdf8', eyeDark: '#0284c7', eyeIris: '#082f49',
      shorts: '#831843', shortsDark: '#500724',
      belt: '#f472b6', buckle: '#e0f2fe', buckleDark: '#0284c7',
      scarfLight: '#fbcfe8', scarf: '#f472b6', scarfDark: '#9d174d',
      gauntletLight: '#e2e8f0', gauntlet: '#9d174d', gauntletDark: '#500724'
    },
    virtual_guy: {
      outline: '#07040f',
      bodyLight: '#60a5fa', body: '#3b82f6', bodyDark: '#1e3a8a', bodyDeep: '#0f172a',
      headLight: '#fde68a', head: '#e4b467', headDark: '#b45309',
      eye: '#00f0ff', eyeDark: '#0891b2', eyeIris: '#07040f',
      shorts: '#1e3a8a', shortsDark: '#172554',
      belt: '#fbbf24', buckle: '#00f0ff', buckleDark: '#0e7490',
      scarfLight: '#67e8f9', scarf: '#00f0ff', scarfDark: '#0e7490',
      gauntletLight: '#cbd5e1', gauntlet: '#334155', gauntletDark: '#0f172a'
    }
  };

  const heroSprites = {};

  function bakeHeroFrame(heroId, action, frameIdx, totalFrames, isWhiteFlash = false) {
    const W = 32;
    const H = 32;
    const pal = HERO_PALETTES[heroId] || HERO_PALETTES.ninja_frog;
    const tRatio = totalFrames > 1 ? frameIdx / totalFrames : 0;

    return bakeCanvas(W, H, (ctx) => {
      ctx.imageSmoothingEnabled = false;

      let bob = 0;
      let leanX = 0;
      let legOffsetL = 0;
      let legOffsetR = 0;
      let armAngle = 0;
      let scarfLift = 0;

      if (action === 'idle') {
        bob = Math.round(Math.sin(tRatio * Math.PI * 2) * 1);
      } else if (action === 'run') {
        bob = Math.round(Math.abs(Math.sin(tRatio * Math.PI * 2)) * 2);
        leanX = 1;
        legOffsetL = Math.round(Math.sin(tRatio * Math.PI * 2) * 3);
        legOffsetR = -legOffsetL;
        armAngle = Math.sin(tRatio * Math.PI * 2);
        scarfLift = -1;
      } else if (action === 'jump') {
        bob = -2;
        legOffsetL = -1;
        legOffsetR = -2;
        scarfLift = 1;
      } else if (action === 'fall') {
        bob = 1;
        legOffsetL = 1;
        legOffsetR = 2;
        scarfLift = -2;
      } else if (action === 'double_jump') {
        const rot = tRatio * Math.PI * 2;
        ctx.save();
        ctx.translate(16, 16);
        ctx.rotate(rot);
        if (isWhiteFlash) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-7, -7, 14, 14);
          ctx.fillRect(-9, -2, 3, 5);
          ctx.restore();
          return;
        }
        // Dark outline shell
        ctx.fillStyle = pal.outline;
        ctx.fillRect(-7, -7, 14, 14);
        // 4-tone tucked roll
        ctx.fillStyle = pal.body;
        ctx.fillRect(-6, -6, 12, 12);
        ctx.fillStyle = pal.bodyLight;
        ctx.fillRect(-5, -6, 10, 2);
        ctx.fillStyle = pal.bodyDark;
        ctx.fillRect(-6, 2, 12, 4);
        ctx.fillStyle = pal.shorts;
        ctx.fillRect(-5, 0, 10, 5);
        // Visor + 1px glint
        ctx.fillStyle = pal.eye;
        ctx.fillRect(1, -4, 4, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(4, -4, 1, 1);
        // Trailing scarf tuft
        ctx.fillStyle = pal.scarf;
        ctx.fillRect(-9, -2, 3, 3);
        ctx.fillStyle = pal.scarfLight;
        ctx.fillRect(-9, -2, 2, 1);
        ctx.restore();
        return;
      } else if (action === 'wall_jump') {
        bob = 0;
        leanX = -1;
        legOffsetL = 2;
        legOffsetR = -1;
        scarfLift = -1;
      } else if (action === 'hit') {
        bob = Math.round(Math.sin(tRatio * Math.PI) * 2);
        leanX = -1;
        legOffsetL = -1;
        legOffsetR = 1;
        scarfLift = -2;
      }

      const ox = leanX;
      const scarfWaveA = Math.round(Math.sin(tRatio * Math.PI * 2) * 1.3) + scarfLift;
      const scarfWaveB = Math.round(Math.cos(tRatio * Math.PI * 2 + 0.9) * 1.4) + scarfLift;

      if (isWhiteFlash) {
        ctx.fillStyle = '#ffffff';
        // Scarf silhouette
        ctx.fillRect(4 + ox, 12 + bob + scarfWaveA, 6, 3);
        ctx.fillRect(2 + ox, 13 + bob + scarfWaveB, 3, 2);
        // Head silhouette
        ctx.fillRect(9 + ox, 5 + bob, 14, 11);
        // Torso & arms silhouette
        ctx.fillRect(7 + ox, 15 + bob, 18, 10);
        // Legs silhouette
        ctx.fillRect(10 + ox, 24 + bob + Math.min(0, legOffsetL), 5, 7);
        ctx.fillRect(17 + ox, 24 + bob + Math.min(0, legOffsetR), 5, 7);
        return;
      }

      // 1. Animated trailing ninja scarf / headband behind head (1px outline + 3-tone tail)
      ctx.fillStyle = pal.outline;
      ctx.fillRect(3 + ox, 11 + bob + scarfWaveA, 7, 4);
      ctx.fillRect(1 + ox, 12 + bob + scarfWaveB, 4, 3);
      ctx.fillStyle = pal.scarfDark;
      ctx.fillRect(4 + ox, 13 + bob + scarfWaveA, 5, 1);
      ctx.fillRect(2 + ox, 13 + bob + scarfWaveB, 2, 1);
      ctx.fillStyle = pal.scarf;
      ctx.fillRect(4 + ox, 12 + bob + scarfWaveA, 6, 2);
      ctx.fillRect(2 + ox, 12 + bob + scarfWaveB, 3, 1);
      ctx.fillStyle = pal.scarfLight;
      ctx.fillRect(5 + ox, 12 + bob + scarfWaveA, 4, 1);

      // 2. Back Arm & Shaded Gauntlet
      const armLY = 16 + bob + Math.round(armAngle * 2);
      const armRY = 16 + bob - Math.round(armAngle * 2);
      ctx.fillStyle = pal.outline;
      ctx.fillRect(6 + ox, armLY - 1, 5, 8);
      ctx.fillStyle = pal.bodyDark;
      ctx.fillRect(7 + ox, armLY, 3, 4);
      ctx.fillStyle = pal.gauntletDark;
      ctx.fillRect(7 + ox, armLY + 3, 3, 3);
      ctx.fillStyle = pal.gauntletLight;
      ctx.fillRect(7 + ox, armLY + 3, 2, 1);

      // 3. Legs & Shaded Shin Guards / Boots (with 1px #07040f outline)
      const legLY = Math.min(25, 24 + bob + Math.max(-2, Math.min(2, legOffsetL)));
      const legRY = Math.min(25, 24 + bob + Math.max(-2, Math.min(2, legOffsetR)));

      // Left leg
      ctx.fillStyle = pal.outline;
      ctx.fillRect(10 + ox, legLY - 1, 5, 8);
      ctx.fillStyle = pal.bodyDark;
      ctx.fillRect(11 + ox, legLY, 3, 3);
      ctx.fillStyle = pal.gauntlet;
      ctx.fillRect(11 + ox, legLY + 2, 3, 3);
      ctx.fillStyle = pal.gauntletLight;
      ctx.fillRect(12 + ox, legLY + 2, 1, 2);
      ctx.fillStyle = pal.shortsDark;
      ctx.fillRect(11 + ox, legLY + 5, 4, 1);

      // Right leg
      ctx.fillStyle = pal.outline;
      ctx.fillRect(17 + ox, legRY - 1, 5, 8);
      ctx.fillStyle = pal.body;
      ctx.fillRect(18 + ox, legRY, 3, 3);
      ctx.fillStyle = pal.gauntlet;
      ctx.fillRect(18 + ox, legRY + 2, 3, 3);
      ctx.fillStyle = pal.gauntletLight;
      ctx.fillRect(19 + ox, legRY + 2, 1, 2);
      ctx.fillStyle = pal.shorts;
      ctx.fillRect(18 + ox, legRY + 5, 4, 1);

      // 4. Torso with 1px dark selective outline & 4-tone shading
      ctx.fillStyle = pal.outline;
      ctx.fillRect(10 + ox, 14 + bob, 12, 11);
      ctx.fillStyle = pal.body;
      ctx.fillRect(11 + ox, 15 + bob, 10, 7);
      ctx.fillStyle = pal.bodyLight;
      ctx.fillRect(12 + ox, 15 + bob, 7, 2); // Chest top highlight
      ctx.fillStyle = pal.bodyDark;
      ctx.fillRect(11 + ox, 16 + bob, 2, 5); // Left shadow edge
      ctx.fillStyle = pal.bodyDeep;
      ctx.fillRect(11 + ox, 20 + bob, 10, 1); // Lower torso crease

      // 5. Belt, Buckle Detail & Shorts
      ctx.fillStyle = pal.belt;
      ctx.fillRect(11 + ox, 21 + bob, 10, 2);
      ctx.fillStyle = pal.shortsDark;
      ctx.fillRect(11 + ox, 23 + bob, 10, 2);
      ctx.fillStyle = pal.shorts;
      ctx.fillRect(13 + ox, 23 + bob, 6, 1);
      // Buckle with 1px specular highlight
      ctx.fillStyle = pal.buckleDark;
      ctx.fillRect(15 + ox, 21 + bob, 4, 2);
      ctx.fillStyle = pal.buckle;
      ctx.fillRect(16 + ox, 21 + bob, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(16 + ox, 21 + bob, 1, 1);

      // 6. Head / Hood / Mask with 1px outline & 4-tone shading
      ctx.fillStyle = pal.outline;
      ctx.fillRect(9 + ox, 5 + bob, 14, 11);
      ctx.fillStyle = pal.head;
      ctx.fillRect(10 + ox, 6 + bob, 12, 9);
      ctx.fillStyle = pal.headLight;
      ctx.fillRect(11 + ox, 6 + bob, 9, 2); // Crown highlight
      ctx.fillStyle = pal.headDark;
      ctx.fillRect(10 + ox, 7 + bob, 2, 7); // Back head shadow
      ctx.fillRect(10 + ox, 13 + bob, 12, 2); // Chin shadow

      // Hero-specific brow/mask contour
      if (heroId === 'ninja_frog') {
        ctx.fillStyle = pal.headLight;
        ctx.fillRect(13 + ox, 5 + bob, 3, 2);
        ctx.fillRect(18 + ox, 5 + bob, 3, 2);
      } else if (heroId === 'mask_dude') {
        ctx.fillStyle = pal.outline;
        ctx.fillRect(14 + ox, 8 + bob, 1, 6);
        ctx.fillStyle = pal.headDark;
        ctx.fillRect(11 + ox, 12 + bob, 10, 2);
      }

      // Headband / Collar Scarf Wrap
      ctx.fillStyle = pal.scarfDark;
      ctx.fillRect(10 + ox, 14 + bob, 12, 2);
      ctx.fillStyle = pal.scarf;
      ctx.fillRect(11 + ox, 14 + bob, 10, 1);

      // 7. Detailed Visor / Eyes with 1px Specular Glint
      if (action === 'hit') {
        // Recoil squint
        ctx.fillStyle = pal.outline;
        ctx.fillRect(15 + ox, 8 + bob, 7, 4);
        ctx.fillStyle = pal.eye;
        ctx.fillRect(16 + ox, 9 + bob, 5, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(17 + ox, 9 + bob, 1, 1);
      } else {
        ctx.fillStyle = pal.outline;
        ctx.fillRect(15 + ox, 8 + bob, 7, 5);
        ctx.fillStyle = pal.eyeDark;
        ctx.fillRect(16 + ox, 9 + bob, 5, 3);
        ctx.fillStyle = pal.eye;
        ctx.fillRect(16 + ox, 9 + bob, 5, 2);
        ctx.fillStyle = pal.eyeIris;
        ctx.fillRect(19 + ox, 10 + bob, 2, 2);
        // 1px specular glint
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(17 + ox, 9 + bob, 1, 1);
      }

      // 8. Front Arm & Shaded Gauntlet
      ctx.fillStyle = pal.outline;
      ctx.fillRect(21 + ox, armRY - 1, 5, 8);
      ctx.fillStyle = pal.body;
      ctx.fillRect(22 + ox, armRY, 3, 3);
      ctx.fillStyle = pal.bodyLight;
      ctx.fillRect(23 + ox, armRY, 2, 1);
      ctx.fillStyle = pal.gauntlet;
      ctx.fillRect(22 + ox, armRY + 3, 3, 3);
      ctx.fillStyle = pal.gauntletLight;
      ctx.fillRect(22 + ox, armRY + 3, 2, 1);
    });
  }

  function bakeCyberRoninFrame(action, frameIdx, totalFrames, isWhiteFlash = false) {
    const W = 48;
    const H = 48;
    const tRatio = totalFrames > 1 ? frameIdx / totalFrames : 0;

    return bakeCanvas(W, H, (ctx) => {
      ctx.imageSmoothingEnabled = false;

      let bob = 0;
      let leanX = 0;
      let legL = 0;
      let legR = 0;
      let coatFlare = 0;
      let katanaLift = 0;

      if (action === 'idle') {
        bob = Math.round(Math.sin(tRatio * Math.PI * 2));
        coatFlare = Math.round(Math.sin(tRatio * Math.PI * 2));
      } else if (action === 'run') {
        bob = Math.round(Math.abs(Math.sin(tRatio * Math.PI * 2)) * 2);
        leanX = 2;
        legL = Math.round(Math.sin(tRatio * Math.PI * 2) * 4);
        legR = -legL;
        coatFlare = -3;
      } else if (action === 'jump') {
        bob = -3;
        legL = -2;
        legR = -1;
        coatFlare = -2;
      } else if (action === 'fall') {
        bob = 2;
        legL = 2;
        legR = 1;
        coatFlare = 2;
      } else if (action === 'double_jump') {
        const rot = tRatio * Math.PI * 2;
        ctx.save();
        ctx.translate(24, 24);
        ctx.rotate(rot);
        if (isWhiteFlash) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-10, -10, 20, 20);
          ctx.restore();
          return;
        }
        ctx.fillStyle = '#07040f';
        ctx.fillRect(-10, -10, 20, 20);
        ctx.fillStyle = '#614931';
        ctx.fillRect(-8, -8, 16, 16);
        ctx.fillStyle = '#3e2d1d';
        ctx.fillRect(-8, 2, 16, 6);
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(2, -5, 6, 3);
        ctx.fillStyle = '#80f7ff';
        ctx.fillRect(-12, -2, 6, 3);
        ctx.restore();
        return;
      } else if (action === 'wall_jump') {
        leanX = -2;
        coatFlare = 2;
      } else if (action === 'attack') {
        leanX = 3;
        coatFlare = -4;
        katanaLift = Math.round(Math.sin(tRatio * Math.PI) * 8);
      } else if (action === 'dash') {
        leanX = 5;
        bob = 2;
        coatFlare = -6;
      } else if (action === 'parry') {
        leanX = -1;
        katanaLift = -4;
      } else if (action === 'hit') {
        leanX = -3;
        bob = -1;
      }

      const ox = 16 + leanX;
      const oy = 10 + bob;

      if (isWhiteFlash) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + 2, oy + 2, 12, 11);
        ctx.fillRect(ox - 1 + coatFlare, oy + 13, 18, 17);
        ctx.fillRect(ox + 2, oy + 30 + Math.min(0, legL), 5, 8);
        ctx.fillRect(ox + 9, oy + 30 + Math.min(0, legR), 5, 8);
        return;
      }

      // 1. Flowing Cyber-Trenchcoat Tail
      ctx.fillStyle = '#07040f';
      ctx.fillRect(ox - 4 + coatFlare, oy + 14, 10, 17);
      ctx.fillStyle = '#3e2d1d';
      ctx.fillRect(ox - 3 + coatFlare, oy + 15, 8, 14);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(ox - 3 + coatFlare, oy + 28, 6, 1);

      // 2. Boots & Legs
      ctx.fillStyle = '#07040f';
      ctx.fillRect(ox + 2, oy + 29 + legL, 5, 9);
      ctx.fillRect(ox + 9, oy + 29 + legR, 5, 9);
      ctx.fillStyle = '#181518';
      ctx.fillRect(ox + 3, oy + 30 + legL, 3, 7);
      ctx.fillRect(ox + 10, oy + 30 + legR, 3, 7);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(ox + 3, oy + 35 + legL, 3, 1);
      ctx.fillRect(ox + 10, oy + 35 + legR, 3, 1);

      // 3. Brown Cyber-Trenchcoat Torso & Collar
      ctx.fillStyle = '#07040f';
      ctx.fillRect(ox, oy + 12, 16, 18);
      ctx.fillStyle = '#614931';
      ctx.fillRect(ox + 1, oy + 13, 14, 16);
      ctx.fillStyle = '#7c5e41';
      ctx.fillRect(ox + 2, oy + 13, 12, 4);
      ctx.fillStyle = '#3e2d1d';
      ctx.fillRect(ox + 1, oy + 23, 14, 6);
      // Neon belt & cyan chest trim
      ctx.fillStyle = '#181518';
      ctx.fillRect(ox + 1, oy + 21, 14, 2);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(ox + 6, oy + 21, 4, 2);

      // 4. Head, Tousled Hair, Dark Respirator Mask & Glowing Cyan Visor
      ctx.fillStyle = '#07040f';
      ctx.fillRect(ox + 1, oy, 14, 13);
      ctx.fillStyle = '#181518';
      ctx.fillRect(ox + 2, oy + 1, 12, 4);
      ctx.fillStyle = '#d99757';
      ctx.fillRect(ox + 3, oy + 5, 10, 4);
      // Respirator mask
      ctx.fillStyle = '#2b2730';
      ctx.fillRect(ox + 3, oy + 8, 11, 4);
      ctx.fillStyle = '#475569';
      ctx.fillRect(ox + 10, oy + 9, 3, 2);
      // Glowing cyan visor
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(ox + 7, oy + 5, 7, 3);
      ctx.fillStyle = '#80f7ff';
      ctx.fillRect(ox + 8, oy + 5, 5, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 11, oy + 5, 2, 1);

      // 5. Diagonal Cyan Plasma Katana & Action VFX
      ctx.save();
      if (action === 'parry') {
        // Vertical defensive plasma blade + cyan guard spark
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(ox + 16, oy + 4, 3, 20);
        ctx.fillStyle = '#80f7ff';
        ctx.fillRect(ox + 17, oy + 5, 2, 18);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + 17, oy + 7, 1, 14);
        ctx.fillRect(ox + 15, oy + 12, 6, 2);
      } else if (action === 'attack') {
        // Extended plasma katana slash + cyan crescent arc
        const slashY = oy + 15 - katanaLift;
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(ox + 14, slashY, 16, 3);
        ctx.fillStyle = '#80f7ff';
        ctx.fillRect(ox + 15, slashY + 1, 14, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + 16, slashY + 1, 12, 1);
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(ox + 22, slashY - 5, 6, 2);
        ctx.fillRect(ox + 24, slashY + 5, 5, 2);
      } else {
        // Diagonal plasma katana held across back/hip
        for (let k = 0; k < 14; k++) {
          const bx = ox + 12 + k;
          const by = oy + 20 - Math.round(k * 0.85) - (action === 'dash' ? 2 : 0);
          ctx.fillStyle = '#00f0ff';
          ctx.fillRect(bx, by, 2, 2);
          ctx.fillStyle = k > 8 ? '#ffffff' : '#80f7ff';
          ctx.fillRect(bx, by, 1, 1);
        }
        if (action === 'dash') {
          ctx.fillStyle = '#80f7ff';
          ctx.fillRect(ox - 10, oy + 12, 8, 2);
          ctx.fillRect(ox - 13, oy + 18, 10, 2);
        }
      }
      ctx.restore();
    });
  }

  function bakeAllHeroSprites() {
    const actionSpecs = {
      idle: 11,
      run: 12,
      jump: 1,
      fall: 1,
      double_jump: 6,
      wall_jump: 5,
      hit: 7
    };

    HERO_IDS.forEach(heroId => {
      heroSprites[heroId] = { white: {} };
      Object.entries(actionSpecs).forEach(([action, count]) => {
        const frames = [];
        const whiteFrames = [];
        for (let i = 0; i < count; i++) {
          frames.push(bakeHeroFrame(heroId, action, i, count, false));
          whiteFrames.push(bakeHeroFrame(heroId, action, i, count, true));
        }
        heroSprites[heroId][action] = frames;
        heroSprites[heroId][action + '_white'] = whiteFrames;
        heroSprites[heroId].white[action] = whiteFrames;
      });
    });

    const cyberRoninSpecs = {
      idle: 11,
      run: 12,
      jump: 2,
      fall: 2,
      double_jump: 6,
      wall_jump: 5,
      attack: 12,
      dash: 4,
      parry: 4,
      hit: 7
    };
    heroSprites.cyber_ronin = { white: {} };
    Object.entries(cyberRoninSpecs).forEach(([action, count]) => {
      const frames = [];
      const whiteFrames = [];
      for (let i = 0; i < count; i++) {
        frames.push(bakeCyberRoninFrame(action, i, count, false));
        whiteFrames.push(bakeCyberRoninFrame(action, i, count, true));
      }
      heroSprites.cyber_ronin[action] = frames;
      heroSprites.cyber_ronin[action + '_white'] = whiteFrames;
      heroSprites.cyber_ronin.white[action] = whiteFrames;
    });
  }

  bakeAllHeroSprites();

  // =========================================================================
  // 4. PLAYER PROTOTYPE DRAW & LOCOMOTION HOOK
  // =========================================================================

  function resolvePlayerAction(player, suitId) {
    if (player.dead) return 'hit';
    if (player.flashT > 0 || player.hurtT > 0) return 'hit';
    if (suitId === 'cyber_ronin') {
      if (player.dodgeT > 0 || player.state === 'dodge' || player.anim === 'dodge') return 'dash';
      if (player.parryT > 0 || player.blocking || player.guarding) return 'parry';
      if (player.state === 'attack' || player.anim === 'attack') return 'attack';
    }
    if (player.wallSlide || player.wallJumping || player.wallHold || player.anim === 'wall') return 'wall_jump';
    if (player.dj || player.doubleJumping || (player.jumps && player.jumps > 1) || player.anim === 'double_jump') return 'double_jump';
    if (!player.onGround && !player.grounded && Math.abs(player.vy || 0) > 0.4) {
      if ((player.vy || 0) < 0) return 'jump';
      return 'fall';
    }
    if (player.state === 'attack' || player.anim === 'attack') return 'run';
    if (Math.abs(player.vx || 0) > 0.4 || player.anim === 'run') return 'run';
    return 'idle';
  }

  function drawPixelHero(player, ctx, camX, camY, custom) {
    const suitId = custom.suit || 'ninja_frog';
    const action = resolvePlayerAction(player, suitId);
    const sprites = heroSprites[suitId] || heroSprites.ninja_frog;
    const isFlash = (player.flashT > 0) && (Math.floor((player.flashT || 0) / 2) % 2 === 0);
    const whiteList = (sprites.white && sprites.white[action]) || sprites[action + '_white'];
    const frameList = (isFlash && whiteList) ? whiteList : (sprites[action] || sprites.idle);

    // Frame timing ticker
    const tick = player.t || ((NR.engine && NR.engine.frames) || 0);
    let fIdx = 0;
    if (frameList.length > 1) {
      const speed = action === 'run' || action === 'attack' ? 3 : action === 'hit' || action === 'dash' ? 2 : 4;
      fIdx = Math.floor(tick / speed) % frameList.length;
    }
    const frameCanvas = frameList[fIdx] || frameList[0];

    // Integer pixel coordinates to prevent sub-pixel blur
    const screenX = Math.round(player.x + (player.w || 14) / 2 - camX);
    const screenY = Math.round(player.y + (player.h || 24) - camY);

    // Trigger Cyber-Ronin cyan plasma VFX cleanly on state transitions / throttled ambient
    if (suitId === 'cyber_ronin' && NR.pixelVFX) {
      const wx = Math.round(player.x + (player.w || 14) / 2);
      const wy = Math.round(player.y + (player.h || 24));
      const face = player.face || 1;
      const comboStep = player.comboStep || player.combo || player.atkStep || (action === 'attack' ? 1 : 0);

      if (typeof NR.pixelVFX.cyberRoninAmbient === 'function') {
        NR.pixelVFX.cyberRoninAmbient(wx, wy, face, tick);
      }
      if (action === 'attack' && (player.__crLastAction !== 'attack' || player.__crLastAtk !== comboStep)) {
        if (typeof NR.pixelVFX.cyberRoninSlash === 'function') {
          NR.pixelVFX.cyberRoninSlash(wx, wy, comboStep || 1, face);
        }
      }
      if (action === 'dash' && player.__crLastAction !== 'dash') {
        if (typeof NR.pixelVFX.cyberRoninDash === 'function') {
          NR.pixelVFX.cyberRoninDash(wx, wy, face);
        }
      }
      player.__crLastAction = action;
      player.__crLastAtk = action === 'attack' ? comboStep : 0;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Invulnerability iframe flicker
    if (player.iframe > 0 && !player.dead && Math.floor(tick / 3) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.translate(screenX, screenY);
    if ((player.face || 1) < 0) {
      ctx.scale(-1, 1);
    }

    // 48x48 Cyber-Ronin sprite vs 32x32 standard pixel hero sprite
    if (frameCanvas) {
      ctx.imageSmoothingEnabled = false;
      if (suitId === 'cyber_ronin' || frameCanvas.width === 48) {
        ctx.drawImage(frameCanvas, -24, -44, 48, 48);
      } else {
        ctx.drawImage(frameCanvas, -16, -30, 32, 32);
      }
    }

    // Draw active weapon / slash arc if attacking (for 32x32 pixel heroes)
    if (player.state === 'attack' && suitId !== 'cyber_ronin') {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, -18, 12, 2);
      ctx.fillStyle = custom.primaryColor || '#00f0ff';
      ctx.fillRect(6, -20, 16, 2);
      ctx.restore();
    }

    ctx.restore();

    // Hexagonal dome shield overlay
    if (player.shield > 0) {
      if (NR.pixelVFX && typeof NR.pixelVFX.drawHexShield === 'function') {
        const shieldT = (NR.pixelVFX.shieldTime || tick * 0.016);
        NR.pixelVFX.drawHexShield(ctx, screenX, screenY - 12, 17, shieldT, NR.pixelVFX.activeShieldHits);
      } else {
        ctx.save();
        ctx.strokeStyle = (NR.pal && NR.pal.cyL) || '#00f0ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(screenX, screenY - 12, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    return true;
  }

  function hookPlayerPrototype() {
    if (!NR.Player || NR.Player.prototype.draw.__isPixelSRPGWrapper) return;
    NR.Player.__pixelsrpgCombatHooked = true;

    const proto = NR.Player.prototype;
    const prevDraw = proto.draw;

    const wrappedDraw = function (ctx, camX, camY) {
      if (Array.isArray(this.owned)) {
        ['katana', 'warhammer', 'staff', 'bow'].forEach(w => {
          if (!this.owned.includes(w)) this.owned.push(w);
        });
      }
      const suit = (this.custom && this.custom.suit) ||
                   (NR.custom && NR.custom.data && NR.custom.data.suit) ||
                   (NR.custom && NR.custom.activeSuit) ||
                   'ninja_frog';
      if (ALL_PIXEL_HERO_IDS.includes(suit)) {
        const customObj = Object.assign({}, (NR.custom && NR.custom.data) || {}, this.custom || {}, { suit });
        const handled = drawPixelHero(this, ctx, camX, camY, customObj);
        if (handled) return;
      }
      if (prevDraw) {
        prevDraw.call(this, ctx, camX, camY);
      }
    };
    wrappedDraw.__isPixelSRPGWrapper = true;
    proto.draw = wrappedDraw;

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && !NR.Player.__pixelsrpgDomHookAdded) {
      NR.Player.__pixelsrpgDomHookAdded = true;
      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => hookPlayerPrototype(), 60);
      });
    }
  }

  // =========================================================================
  // 5. MONSTER ARCHETYPES IN NR.enemies.DEF & MOCK ART
  // =========================================================================

  const MONSTER_DEFS = {
    bat: {
      hp: 26,
      dmg: 12,
      xp: 12,
      coin: 2,
      score: 90,
      spd: 2.2,
      air: 1,
      hw: 16,
      hh: 12,
      isMonster: true,
      desc: 'CAVE BAT · SWOOP PREDATOR'
    },
    ghost: {
      hp: 34,
      dmg: 16,
      xp: 18,
      coin: 2,
      score: 120,
      spd: 1.2,
      air: 1,
      hw: 16,
      hh: 18,
      isMonster: true,
      desc: 'SPECTER · VOID WARPER'
    },
    slime: {
      hp: 38,
      dmg: 14,
      xp: 14,
      coin: 2,
      score: 85,
      spd: 1.8,
      air: 0,
      hw: 16,
      hh: 14,
      isMonster: true,
      desc: 'OOZE SLIME · BOUNCING SPLITTER'
    },
    slime_small: {
      hp: 14,
      dmg: 7,
      xp: 6,
      coin: 1,
      score: 40,
      spd: 2.2,
      air: 0,
      hw: 10,
      hh: 8,
      isMonster: true,
      isMini: true,
      desc: 'MINI SLIME · FAST SCAMP'
    },
    plant: {
      hp: 45,
      dmg: 15,
      xp: 15,
      coin: 2,
      score: 95,
      spd: 0,
      air: 0,
      fixed: 1,
      hw: 18,
      hh: 24,
      isMonster: true,
      desc: 'CARNIVOROUS PLANT · SEED TURRET'
    },
    skeleton: {
      hp: 65,
      dmg: 18,
      xp: 25,
      coin: 3,
      score: 160,
      spd: 1.5,
      air: 0,
      hw: 16,
      hh: 22,
      isMonster: true,
      isSkeleton: true,
      desc: 'ANCIENT SKELETON · SHIELD KNIGHT'
    }
  };

  function createMonsterMockCanvas(kind, w, h, drawFn) {
    return bakeCanvas(w, h, drawFn);
  }

  function bakeAllMonsterArt() {
    NR.art = NR.art || {};
    NR.art.enemy = NR.art.enemy || {};

    const OUT = '#07040f';

    // 1. Bat (46x30) — 4-frame wing-flap sequence + white flash silhouettes
    if (!NR.art.enemy.bat || !Array.isArray(NR.art.enemy.bat.f) || NR.art.enemy.bat.f.length < 4) {
      const batPoses = [
        { by: 10, wy: 5, wh: 9, tipY: 4 },
        { by: 11, wy: 9, wh: 8, tipY: 8 },
        { by: 13, wy: 14, wh: 9, tipY: 18 },
        { by: 11, wy: 11, wh: 8, tipY: 11 }
      ];
      const batFrames = batPoses.map((p, idx) => createMonsterMockCanvas('bat', 46, 30, (ctx) => {
        // Wing outlines & membranes
        ctx.fillStyle = OUT;
        ctx.fillRect(5, p.wy - 1, 13, p.wh + 2);
        ctx.fillRect(28, p.wy - 1, 13, p.wh + 2);
        ctx.fillRect(3, p.tipY, 3, 5);
        ctx.fillRect(40, p.tipY, 3, 5);
        // Wing dark membrane
        ctx.fillStyle = '#1f162b';
        ctx.fillRect(6, p.wy, 12, p.wh);
        ctx.fillRect(28, p.wy, 12, p.wh);
        ctx.fillRect(4, p.tipY + 1, 2, 3);
        ctx.fillRect(40, p.tipY + 1, 2, 3);
        // Wing mid & bone highlight
        ctx.fillStyle = '#3b2b4d';
        ctx.fillRect(8, p.wy + 1, 9, p.wh - 3);
        ctx.fillRect(29, p.wy + 1, 9, p.wh - 3);
        ctx.fillStyle = '#6d5585';
        ctx.fillRect(7, p.wy + 1, 10, 2);
        ctx.fillRect(29, p.wy + 1, 10, 2);
        // Ears & fuzzy body outline
        ctx.fillStyle = OUT;
        ctx.fillRect(17, p.by - 4, 4, 5);
        ctx.fillRect(25, p.by - 4, 4, 5);
        ctx.fillRect(17, p.by - 1, 12, 12);
        // 4-tone body shading
        ctx.fillStyle = '#352842';
        ctx.fillRect(18, p.by, 10, 10);
        ctx.fillStyle = '#4a3b52';
        ctx.fillRect(19, p.by, 8, 8);
        ctx.fillStyle = '#6d597a';
        ctx.fillRect(20, p.by + 1, 6, 3);
        // Inner pink ears
        ctx.fillStyle = '#be185d';
        ctx.fillRect(18, p.by - 3, 2, 3);
        ctx.fillRect(26, p.by - 3, 2, 3);
        // Glowing crimson eyes + 1px glint
        ctx.fillStyle = '#ff2a4b';
        ctx.fillRect(19, p.by + 3, 3, 2);
        ctx.fillRect(24, p.by + 3, 3, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(20, p.by + 3, 1, 1);
        ctx.fillRect(25, p.by + 3, 1, 1);
        // Fangs
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(20, p.by + 7, 1, 2);
        ctx.fillRect(25, p.by + 7, 1, 2);
        if (idx % 2 === 1) {
          ctx.fillStyle = '#9f1239';
          ctx.fillRect(22, p.by + 7, 2, 1);
        }
      }));
      const wArr = makeWhiteArtArray(batFrames, 46);
      NR.art.enemy.bat = { f: batFrames, w: wArr, white: wArr, ox: 23, oy: 20, h: 30, width: 46, height: 30 };
    }

    // 2. Ghost (44x30) — 4-frame eerie float & tail-wisp cycle + white silhouettes
    if (!NR.art.enemy.ghost || !Array.isArray(NR.art.enemy.ghost.f) || NR.art.enemy.ghost.f.length < 4) {
      const ghostPoses = [
        { dy: 0, wispA: 0, wispB: 1, armY: 13 },
        { dy: -1, wispA: 1, wispB: 0, armY: 12 },
        { dy: -2, wispA: 0, wispB: -1, armY: 11 },
        { dy: -1, wispA: -1, wispB: 1, armY: 12 }
      ];
      const ghostFrames = ghostPoses.map((p) => createMonsterMockCanvas('ghost', 44, 30, (ctx) => {
        // Dark spectral rim outline
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(13, 5 + p.dy, 18, 18);
        ctx.fillRect(11, 9 + p.dy, 22, 11);
        // 4-tone ectoplasm body
        ctx.fillStyle = '#bfdbfe';
        ctx.fillRect(14, 6 + p.dy, 16, 16);
        ctx.fillRect(12, 10 + p.dy, 20, 10);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(15, 6 + p.dy, 13, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(16, 7 + p.dy, 9, 3); // Crown sheen
        ctx.fillStyle = '#60a5fa';
        ctx.fillRect(13, 17 + p.dy, 18, 4); // Lower gradient
        // Wispy floating arms
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(9, p.armY + p.dy, 3, 4);
        ctx.fillRect(32, p.armY + p.dy, 3, 4);
        // Hollow dark eyes with spectral cyan pupils
        ctx.fillStyle = OUT;
        ctx.fillRect(16, 10 + p.dy, 4, 5);
        ctx.fillRect(24, 10 + p.dy, 4, 5);
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(17, 12 + p.dy, 2, 2);
        ctx.fillRect(25, 12 + p.dy, 2, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(17, 12 + p.dy, 1, 1);
        ctx.fillRect(25, 12 + p.dy, 1, 1);
        // Animated ectoplasmic wisp tails
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(13, 21 + p.dy + p.wispA, 4, 4);
        ctx.fillRect(20, 22 + p.dy + p.wispB, 4, 5);
        ctx.fillRect(27, 21 + p.dy - p.wispA, 4, 4);
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(14, 24 + p.dy + p.wispA, 2, 2);
        ctx.fillRect(21, 25 + p.dy + p.wispB, 2, 2);
        ctx.fillRect(28, 24 + p.dy - p.wispA, 2, 2);
      }));
      const wArr = makeWhiteArtArray(ghostFrames, 44);
      NR.art.enemy.ghost = { f: ghostFrames, w: wArr, white: wArr, ox: 22, oy: 22, h: 30, width: 44, height: 30 };
    }

    // 3. Slime (44x30) — 4-frame gelatinous wobble cycle + white silhouettes
    if (!NR.art.enemy.slime || !Array.isArray(NR.art.enemy.slime.f) || NR.art.enemy.slime.f.length < 4) {
      const slimePoses = [
        { x: 11, y: 11, w: 22, h: 15, blink: false },
        { x: 9, y: 13, w: 26, h: 13, blink: false },
        { x: 12, y: 9, w: 20, h: 17, blink: true },
        { x: 10, y: 12, w: 24, h: 14, blink: false }
      ];
      const slimeFrames = slimePoses.map((p) => createMonsterMockCanvas('slime', 44, 30, (ctx) => {
        ctx.fillStyle = OUT;
        ctx.fillRect(p.x - 1, p.y - 1, p.w + 2, p.h + 2);
        ctx.fillRect(p.x + 2, p.y - 3, p.w - 4, 3);
        // Deep shadow base
        ctx.fillStyle = '#047857';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        // Mid emerald jelly
        ctx.fillStyle = '#10b981';
        ctx.fillRect(p.x + 1, p.y - 1, p.w - 2, p.h - 2);
        // Upper dome highlight
        ctx.fillStyle = '#34d399';
        ctx.fillRect(p.x + 3, p.y - 2, p.w - 6, 5);
        // Specular gel shine
        ctx.fillStyle = '#a7f3d0';
        ctx.fillRect(p.x + 5, p.y - 1, 5, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x + 6, p.y - 1, 2, 1);
        // Inner dark core bubble
        ctx.fillStyle = '#065f46';
        ctx.fillRect(p.x + 6, p.y + p.h - 5, 3, 2);
        ctx.fillRect(p.x + p.w - 9, p.y + p.h - 6, 2, 2);
        // Expressive eyes
        const eyeY = p.y + 4;
        if (p.blink) {
          ctx.fillStyle = OUT;
          ctx.fillRect(p.x + 5, eyeY + 1, 4, 1);
          ctx.fillRect(p.x + p.w - 9, eyeY + 1, 4, 1);
        } else {
          ctx.fillStyle = OUT;
          ctx.fillRect(p.x + 4, eyeY - 1, 5, 5);
          ctx.fillRect(p.x + p.w - 9, eyeY - 1, 5, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(p.x + 5, eyeY, 3, 3);
          ctx.fillRect(p.x + p.w - 8, eyeY, 3, 3);
          ctx.fillStyle = '#047857';
          ctx.fillRect(p.x + 6, eyeY + 1, 2, 2);
          ctx.fillRect(p.x + p.w - 7, eyeY + 1, 2, 2);
        }
      }));
      const wArr = makeWhiteArtArray(slimeFrames, 44);
      NR.art.enemy.slime = { f: slimeFrames, w: wArr, white: wArr, ox: 22, oy: 26, h: 30, width: 44, height: 30 };
    }

    // 3b. Slime Small (32x20) — 4-frame scamp wobble cycle + white silhouettes
    if (!NR.art.enemy.slime_small || !Array.isArray(NR.art.enemy.slime_small.f) || NR.art.enemy.slime_small.f.length < 4) {
      const miniPoses = [
        { x: 8, y: 7, w: 16, h: 11 },
        { x: 6, y: 9, w: 20, h: 9 },
        { x: 9, y: 5, w: 14, h: 13 },
        { x: 7, y: 8, w: 18, h: 10 }
      ];
      const miniFrames = miniPoses.map((p) => createMonsterMockCanvas('slime_small', 32, 20, (ctx) => {
        ctx.fillStyle = OUT;
        ctx.fillRect(p.x - 1, p.y - 1, p.w + 2, p.h + 2);
        ctx.fillStyle = '#047857';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(p.x + 1, p.y, p.w - 2, p.h - 2);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(p.x + 2, p.y - 1, p.w - 4, 3);
        ctx.fillStyle = '#a7f3d0';
        ctx.fillRect(p.x + 3, p.y, 4, 1);
        ctx.fillStyle = OUT;
        ctx.fillRect(p.x + 3, p.y + 2, 3, 3);
        ctx.fillRect(p.x + p.w - 6, p.y + 2, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x + 4, p.y + 3, 2, 2);
        ctx.fillRect(p.x + p.w - 5, p.y + 3, 2, 2);
      }));
      const wArr = makeWhiteArtArray(miniFrames, 32);
      NR.art.enemy.slime_small = { f: miniFrames, w: wArr, white: wArr, ox: 16, oy: 18, h: 20, width: 32, height: 20 };
    }

    // 4. Plant (44x42) — 4-frame sway & jaw chomp sequence + white silhouettes
    if (!NR.art.enemy.plant || !Array.isArray(NR.art.enemy.plant.f) || NR.art.enemy.plant.f.length < 4) {
      const plantPoses = [
        { hx: 14, hy: 10, jawGap: 2, stemX: 18 },
        { hx: 15, hy: 11, jawGap: 4, stemX: 19 },
        { hx: 16, hy: 10, jawGap: 6, stemX: 19 },
        { hx: 13, hy: 11, jawGap: 3, stemX: 18 }
      ];
      const plantFrames = plantPoses.map((p) => createMonsterMockCanvas('plant', 44, 42, (ctx) => {
        // Stem & serrated base leaves with dark outline
        ctx.fillStyle = OUT;
        ctx.fillRect(p.stemX - 1, 25, 10, 16);
        ctx.fillRect(8, 31, 10, 6);
        ctx.fillRect(26, 31, 10, 6);
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(p.stemX, 26, 8, 14);
        ctx.fillStyle = '#047857';
        ctx.fillRect(p.stemX + 2, 26, 5, 14);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(p.stemX + 3, 27, 2, 12);
        // Leaves
        ctx.fillStyle = '#047857';
        ctx.fillRect(9, 32, 8, 4);
        ctx.fillRect(27, 32, 8, 4);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(10, 32, 6, 2);
        ctx.fillRect(28, 32, 6, 2);

        // Carnivore pod head with 4-tone crimson shading & jaw gap
        const upperH = 8;
        const lowerY = p.hy + upperH + p.jawGap;
        ctx.fillStyle = OUT;
        ctx.fillRect(p.hx - 1, p.hy - 1, 18, upperH + p.jawGap + 9);
        // Dark gullet
        ctx.fillStyle = '#1f0710';
        ctx.fillRect(p.hx + 1, p.hy + upperH - 1, 14, p.jawGap + 3);
        // Upper pod
        ctx.fillStyle = '#9f1239';
        ctx.fillRect(p.hx, p.hy, 16, upperH);
        ctx.fillStyle = '#ff4b3e';
        ctx.fillRect(p.hx + 1, p.hy + 1, 14, upperH - 2);
        ctx.fillStyle = '#fda4af';
        ctx.fillRect(p.hx + 3, p.hy + 1, 8, 2);
        // Lower jaw
        ctx.fillStyle = '#881337';
        ctx.fillRect(p.hx + 1, lowerY, 14, 7);
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(p.hx + 2, lowerY, 12, 4);
        // Jagged fangs
        ctx.fillStyle = '#f8fafc';
        for (let tx = 0; tx < 4; tx++) {
          ctx.fillRect(p.hx + 2 + tx * 4, p.hy + upperH - 1, 2, 2);
          ctx.fillRect(p.hx + 4 + tx * 3, lowerY - 1, 2, 2);
        }
        // Angry yellow eyes
        ctx.fillStyle = OUT;
        ctx.fillRect(p.hx + 3, p.hy + 3, 4, 3);
        ctx.fillRect(p.hx + 10, p.hy + 3, 4, 3);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(p.hx + 4, p.hy + 4, 2, 2);
        ctx.fillRect(p.hx + 11, p.hy + 4, 2, 2);
      }));
      const wArr = makeWhiteArtArray(plantFrames, 44);
      NR.art.enemy.plant = { f: plantFrames, w: wArr, white: wArr, ox: 22, oy: 40, h: 42, width: 44, height: 42 };
    }

    // 5. Skeleton (52x54) — 4-frame armored march & sword-bob sequence + white silhouettes
    if (!NR.art.enemy.skeleton || !Array.isArray(NR.art.enemy.skeleton.f) || NR.art.enemy.skeleton.f.length < 4) {
      const skelPoses = [
        { bob: 0, legL: 0, legR: 2, swordY: 18, shieldY: 20 },
        { bob: -1, legL: 1, legR: 1, swordY: 17, shieldY: 19 },
        { bob: 0, legL: 2, legR: 0, swordY: 18, shieldY: 20 },
        { bob: 1, legL: 1, legR: -1, swordY: 19, shieldY: 21 }
      ];
      const skelFrames = skelPoses.map((p) => createMonsterMockCanvas('skeleton', 52, 54, (ctx) => {
        const b = p.bob;
        // Legs with #07040f outline & knee joints
        ctx.fillStyle = OUT;
        ctx.fillRect(19, 35 + b + p.legL, 6, 15);
        ctx.fillRect(27, 35 + b + p.legR, 6, 15);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(20, 36 + b + p.legL, 4, 13);
        ctx.fillRect(28, 36 + b + p.legR, 4, 13);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(21, 37 + b + p.legL, 2, 10);
        ctx.fillRect(29, 37 + b + p.legR, 2, 10);
        // Iron boots
        ctx.fillStyle = '#334155';
        ctx.fillRect(20, 46 + b + p.legL, 5, 3);
        ctx.fillRect(28, 46 + b + p.legR, 5, 3);

        // Ribcage & spine
        ctx.fillStyle = OUT;
        ctx.fillRect(20, 21 + b, 12, 16);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(21, 22 + b, 10, 14);
        ctx.fillStyle = '#cbd5e1';
        for (let ry = 0; ry < 3; ry++) {
          ctx.fillRect(22, 23 + b + ry * 4, 8, 2);
        }
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(25, 22 + b, 2, 13); // Spine highlight

        // Skull with brow ridge & glowing sockets
        ctx.fillStyle = OUT;
        ctx.fillRect(18, 8 + b, 16, 15);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(19, 9 + b, 14, 13);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(20, 9 + b, 12, 11);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(22, 10 + b, 8, 3); // Cranium shine
        // Eye sockets + glowing ember dots
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(21, 13 + b, 4, 4);
        ctx.fillRect(27, 13 + b, 4, 4);
        ctx.fillStyle = '#ff2a4b';
        ctx.fillRect(22, 14 + b, 2, 2);
        ctx.fillRect(28, 14 + b, 2, 2);
        // Jaw teeth
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(22, 19 + b, 8, 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(23, 19 + b, 1, 2);
        ctx.fillRect(25, 19 + b, 1, 2);
        ctx.fillRect(27, 19 + b, 1, 2);

        // Riveted Iron Kite Shield
        ctx.fillStyle = OUT;
        ctx.fillRect(12, p.shieldY - 1, 9, 18);
        ctx.fillStyle = '#334155';
        ctx.fillRect(13, p.shieldY, 7, 16);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(14, p.shieldY + 1, 5, 14);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(13, p.shieldY, 7, 2); // Shield top bevel
        ctx.fillStyle = '#fde047';
        ctx.fillRect(16, p.shieldY + 7, 2, 2); // Center boss rivet

        // Steel Broadsword with edge highlight
        ctx.fillStyle = OUT;
        ctx.fillRect(32, p.swordY - 1, 15, 5);
        ctx.fillStyle = '#475569';
        ctx.fillRect(32, p.swordY, 3, 4); // Crossguard
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(35, p.swordY + 1, 11, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(35, p.swordY, 10, 1); // Edge glint
      }));
      const wArr = makeWhiteArtArray(skelFrames, 52);
      NR.art.enemy.skeleton = { f: skelFrames, w: wArr, white: wArr, ox: 26, oy: 50, h: 54, width: 52, height: 54 };
    }

    if (!Array.isArray(NR.art.explosion) || NR.art.explosion.length < 4) {
      NR.art.explosion = [0, 1, 2, 3].map((step) => bakeCanvas(32, 32, (ctx) => {
        const r = 6 + step * 3;
        ctx.fillStyle = '#07040f';
        ctx.fillRect(16 - r - 1, 16 - r - 1, r * 2 + 2, r * 2 + 2);
        ctx.fillStyle = step % 2 === 0 ? '#ff4b3e' : '#ff8800';
        ctx.fillRect(16 - r, 16 - r, r * 2, r * 2);
        ctx.fillStyle = '#ffbe00';
        ctx.fillRect(16 - Math.floor(r * 0.6), 16 - Math.floor(r * 0.6), Math.max(4, Math.floor(r * 1.2)), Math.max(4, Math.floor(r * 1.2)));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(14, 14, 4, 4);
      }));
    }
  }

  function registerMonsterDefinitions() {
    NR.enemies = NR.enemies || {};
    NR.enemies.DEF = NR.enemies.DEF || {};

    Object.assign(NR.enemies.DEF, MONSTER_DEFS);
    NR.enemies.kinds = Object.keys(NR.enemies.DEF);

    bakeAllMonsterArt();
  }

  // =========================================================================
  // 6. MONSTER AI STATE MACHINES & HOOKS
  // =========================================================================

  function updateMonsterAI(enemy, player) {
    if (!enemy || enemy.dead || enemy.asleep || enemy.spawning > 0) return;
    const kind = enemy.kind;
    const t = enemy.t || 0;

    // Default target: player or center
    const targetX = player ? player.x : enemy.x;
    const targetY = player ? player.y : enemy.y;
    const dx = targetX - enemy.x;
    const dy = targetY - enemy.y;
    const dist = Math.hypot(dx, dy);

    // -----------------------------------------------------------------------
    // BAT AI: Perch / Hover -> Dive-bomb Swoop -> Climb Recovery Arc
    // -----------------------------------------------------------------------
    if (kind === 'bat') {
      enemy.batState = enemy.batState || 'hover';
      enemy.startY = enemy.startY !== undefined ? enemy.startY : enemy.y;
      enemy.diveCd = enemy.diveCd || 0;

      if (enemy.diveCd > 0) enemy.diveCd--;

      if (enemy.batState === 'hover') {
        enemy.face = dx >= 0 ? 1 : -1;
        enemy.vy = Math.sin(t * 0.12) * 0.6;
        if (player && !player.dead && Math.abs(dx) > 18 && dist < 320) {
          enemy.vx = enemy.face * 1.65;
        } else {
          enemy.vx *= 0.85;
        }

        if (dist < 220 && enemy.diveCd <= 0 && player && !player.dead) {
          enemy.batState = 'dive_windup';
          enemy.diveTimer = 16;
        }
      } else if (enemy.batState === 'dive_windup') {
        enemy.diveTimer--;
        enemy.vx = (Math.random() - 0.5) * 1.5;
        if (enemy.diveTimer <= 0) {
          enemy.batState = 'dive';
          enemy.face = dx >= 0 ? 1 : -1;
          enemy.vx = enemy.face * 3.8;
          enemy.vy = 4.2;
        }
      } else if (enemy.batState === 'dive') {
        if (dist < 24 && player && !player.dead && !player.iframe && typeof player.hurt === 'function') {
          player.hurt(enemy.dmg, enemy.face);
        }
        if (enemy.y >= targetY - 4 || enemy.y >= enemy.startY + 90) {
          enemy.batState = 'climb';
          enemy.vy = -3.6;
          enemy.vx *= 0.7;
        }
      } else if (enemy.batState === 'climb') {
        if (enemy.y <= enemy.startY || enemy.vy >= 0) {
          enemy.batState = 'hover';
          enemy.diveCd = 60 + Math.floor(Math.random() * 30);
          enemy.y = enemy.startY;
        }
      }
      return;
    }

    // -----------------------------------------------------------------------
    // GHOST AI: Sinusoidal Hover -> Fade-out -> Teleport -> Fade-in -> Void Orb
    // -----------------------------------------------------------------------
    if (kind === 'ghost') {
      enemy.ghostState = enemy.ghostState || 'float';
      enemy.alpha = enemy.alpha !== undefined ? enemy.alpha : 1.0;
      enemy.ghostTimer = (enemy.ghostTimer || 0) + 1;

      if (enemy.ghostState === 'float') {
        enemy.face = dx >= 0 ? 1 : -1;
        enemy.vy = Math.sin(t * 0.08) * 0.8 + (player && !player.dead ? Math.sign(dy) * 0.35 : 0);
        enemy.vx = Math.sign(dx) * 1.15;

        if (enemy.ghostTimer > 100 && dist < 260 && player && !player.dead) {
          enemy.ghostState = 'fade_out';
          enemy.intangible = true;
        }
      } else if (enemy.ghostState === 'fade_out') {
        enemy.alpha = Math.max(0, enemy.alpha - 0.08);
        enemy.intangible = true;
        if (enemy.alpha <= 0) {
          // Teleport behind player
          if (player) {
            enemy.x = player.x + (player.face < 0 ? 55 : -55);
            enemy.y = player.y - 18;
          }
          enemy.face = player ? Math.sign(player.x - enemy.x) : 1;
          enemy.ghostState = 'fade_in';
        }
      } else if (enemy.ghostState === 'fade_in') {
        enemy.alpha = Math.min(1.0, enemy.alpha + 0.08);
        if (enemy.alpha >= 1.0) {
          enemy.intangible = false;
          // Cast Void Orb
          enemy.castTimer = 15;
          enemy.ghostState = 'cast';
        }
      } else if (enemy.ghostState === 'cast') {
        enemy.castTimer--;
        if (enemy.castTimer <= 0) {
          if (NR.weapons && typeof NR.weapons.spawn === 'function') {
            const aimY = player && typeof player.y === 'number' ? (player.y + (player.h || 24) * 0.4) : enemy.y;
            const ang = Math.atan2(aimY - enemy.y, (targetX - enemy.x) || enemy.face);
            NR.weapons.spawn({
              id: 'void_orb',
              own: 'e',
              kind: 'elaser',
              life: 110,
              grav: 0,
              x: enemy.x + (enemy.face > 0 ? 16 : -16),
              y: enemy.y + 10,
              vx: enemy.face * 2.8,
              vy: Math.sin(ang) * 1.2,
              dmg: enemy.dmg || 16,
              enemy: true
            });
          }
          enemy.ghostState = 'float';
          enemy.ghostTimer = 0;
        }
      }
      return;
    }

    // -----------------------------------------------------------------------
    // SLIME AI: Squash Windup -> Parabolic Jump -> Impact Landing Shockwave
    // -----------------------------------------------------------------------
    if (kind === 'slime' || kind === 'slime_small') {
      enemy.slimeState = enemy.slimeState || 'idle';
      enemy.jumpCd = enemy.jumpCd !== undefined ? enemy.jumpCd : 40;
      enemy.squash = enemy.squash || 1.0;

      if (enemy.slimeState === 'idle') {
        enemy.jumpCd--;
        enemy.face = dx >= 0 ? 1 : -1;
        if (player && !player.dead && dist < 280 && enemy.jumpCd > 12) {
          enemy.vx = enemy.face * (kind === 'slime_small' ? 1.15 : 0.85);
        } else {
          enemy.vx *= 0.8;
        }

        if (enemy.jumpCd <= 12) {
          enemy.squash = 0.6; // Squashing windup
        }

        if (enemy.jumpCd <= 0 && dist < 240 && player && !player.dead) {
          enemy.slimeState = 'jump';
          enemy.vy = kind === 'slime_small' ? -4.2 : -4.8;
          enemy.vx = enemy.face * (kind === 'slime_small' ? 2.8 : 2.4);
          enemy.onGround = false;
          enemy.squash = 1.35; // Stretch in flight
        }
      } else if (enemy.slimeState === 'jump') {
        // Ground landing check
        const world = (NR.world) || (NR.game && NR.game.world) || null;
        const isLanded = enemy.onGround || (enemy.vy >= 0 && ((enemy.floorY && enemy.y >= enemy.floorY) || (world && typeof world.solidAt === 'function' && world.solidAt(enemy.x + enemy.w / 2, enemy.y + enemy.h + 2))));

        if (isLanded) {
          enemy.slimeState = 'idle';
          enemy.jumpCd = 45 + Math.floor(Math.random() * 25);
          enemy.squash = 0.7; // Squash upon impact
          enemy.vx = 0;
          if (dist < 28 && player && typeof player.hurt === 'function') {
            player.hurt(enemy.dmg, enemy.face);
          }
        }
      }
      return;
    }

    // -----------------------------------------------------------------------
    // PLANT AI: Rooted Sentry -> Jaw Unhinge Tell -> 3-Seed Parabolic Spit
    // -----------------------------------------------------------------------
    if (kind === 'plant') {
      enemy.vx = 0;
      enemy.plantState = enemy.plantState || 'idle';
      enemy.spitCd = enemy.spitCd !== undefined ? enemy.spitCd : 80;
      enemy.spitBurst = enemy.spitBurst || 0;
      enemy.jawOpen = enemy.jawOpen || false;

      if (dist < 230 && player && !player.dead) {
        enemy.face = dx >= 0 ? 1 : -1;
        enemy.spitCd--;

        if (enemy.spitCd <= 24) {
          enemy.jawOpen = true; // Tell
        }

        if (enemy.spitCd <= 0) {
          enemy.spitBurst = 3;
          enemy.burstTimer = 0;
          enemy.spitCd = 110 + Math.floor(Math.random() * 30);
          enemy.jawOpen = false;
        }

        if (enemy.spitBurst > 0) {
          enemy.burstTimer = (enemy.burstTimer || 0) + 1;
          if (enemy.burstTimer % 8 === 0) {
            enemy.spitBurst--;
            if (NR.weapons && typeof NR.weapons.spawn === 'function') {
              NR.weapons.spawn({
                id: 'acid_seed',
                own: 'e',
                kind: 'ebullet',
                life: 115,
                grav: 0.12,
                x: enemy.x + (enemy.face > 0 ? 14 : -14),
                y: enemy.y - 10,
                vx: enemy.face * (3.0 + Math.random() * 0.6),
                vy: -3.2,
                dmg: enemy.dmg || 15,
                enemy: true
              });
            }
          }
        }
      } else {
        enemy.jawOpen = false;
      }
      return;
    }

    // -----------------------------------------------------------------------
    // SKELETON AI: Patrol March -> Shield Guard (75% mit) -> Counter-Slash
    // -----------------------------------------------------------------------
    if (kind === 'skeleton') {
      enemy.skelState = enemy.skelState || 'patrol';
      enemy.guardT = enemy.guardT || 0;
      enemy.slashCd = enemy.slashCd || 0;
      enemy.slashing = enemy.slashing || 0;

      if (enemy.slashCd > 0) enemy.slashCd--;

      // React to player attacking in front
      const hDist = Math.abs(dx);
      if (player && (player.state === 'attack' || player.anim === 'attack') && hDist < 55 && Math.abs(dy) < 45 && Math.sign(dx) === enemy.face) {
        enemy.guarding = true;
        enemy.guardT = 28;
      }

      if (enemy.guardT > 0) {
        enemy.guardT--;
        enemy.guarding = true;
        enemy.vx = 0;
      } else {
        enemy.guarding = false;
      }

      if (enemy.slashing > 0) {
        enemy.slashing--;
        if (enemy.slashing === 8 && (dist < 42 || (hDist < 42 && Math.abs(dy) < 36)) && player && typeof player.hurt === 'function') {
          player.hurt(enemy.dmg, enemy.face);
        }
      } else if (!enemy.guarding) {
        enemy.face = dx >= 0 ? 1 : -1;
        enemy.vx = enemy.face * 1.55;
        if (enemy.onGround && typeof enemy.edge === 'function' && enemy.edge()) {
          enemy.vy = -5.6;
        }

        if ((dist < 38 || (hDist < 38 && Math.abs(dy) < 34)) && enemy.slashCd <= 0 && player && !player.dead) {
          enemy.slashing = 16;
          enemy.slashCd = 50;
          enemy.vx = enemy.face * 3.4;
        }
      }
      return;
    }
  }

  function hookEnemyPrototype(EnemyClass) {
    if (!EnemyClass || EnemyClass.__pixelsrpgCombatHooked) return;
    EnemyClass.__pixelsrpgCombatHooked = true;

    const origUpdate = EnemyClass.prototype.update;
    const origHurt = EnemyClass.prototype.hurt;
    const origDraw = EnemyClass.prototype.draw;

    EnemyClass.prototype.update = function () {
      if (!this.art || !Array.isArray(this.art.f) || this.art.f.length === 0) {
        if (!NR.art || !NR.art.enemy || !NR.art.enemy[this.kind]) {
          bakeAllMonsterArt();
        }
        this.art = (NR.art && NR.art.enemy && NR.art.enemy[this.kind]) || {
          f: [bakeCanvas(16, 16, () => {})],
          w: 16,
          h: 16,
          ox: 8,
          oy: 16,
          sets: null
        };
      } else if (NR.art && NR.art.enemy && NR.art.enemy[this.kind] && this.art !== NR.art.enemy[this.kind]) {
        this.art = NR.art.enemy[this.kind];
      }

      this.t = (this.t || 0) + 1;
      if (this.flashT > 0) this.flashT--;
      if (this.stun > 0) this.stun--;

      if (MONSTER_DEFS[this.kind]) {
        const player = (NR.game && NR.game.player) || null;
        updateMonsterAI(this, player);
      }

      if (origUpdate) {
        origUpdate.apply(this, arguments);
      }
    };

    EnemyClass.prototype.hurt = function (dmg, dir, opts) {
      opts = opts || {};
      opts.dir = dir;
      this.flashT = 8;

      // 1. Ghost Intangibility Evade
      if (this.kind === 'ghost' && this.intangible) {
        return false;
      }

      // 2. Skeleton Shield Guarding Frontal Mitigation (75% reduction)
      if (this.kind === 'skeleton' && this.guarding) {
        let isFrontal = true;
        if (opts.flank || opts.behind) {
          isFrontal = false;
        } else if (opts.attacker) {
          isFrontal = (Math.sign(opts.attacker.x - this.x) === this.face);
        } else if (dir !== undefined) {
          isFrontal = (dir !== this.face);
        }
        if (isFrontal) {
          dmg = Math.max(1, Math.round(dmg * 0.25));
          opts.noKnock = true;
          // Trigger clink spark VFX
          if (NR.pixelVFX && typeof NR.pixelVFX.pixelSpark === 'function') {
            NR.pixelVFX.pixelSpark(this.x + this.w / 2, this.y + this.h / 2, '#ffffff', '#ffbe00', 4);
          }
          // Immediate Counter-Slash Lunge
          this.guardT = 0;
          this.guarding = false;
          this.slashing = 16;
          this.vx = this.face * 3.6;
        }
      }

      // 3. Slime Death Split into 2 Mini Slimes
      if (this.kind === 'slime' && !this.isMini && (this.hp - dmg <= 0) && !this._splitTriggered) {
        this._splitTriggered = true;
        if (NR.game && Array.isArray(NR.game.enemies)) {
          const SClass = EnemyClass || this.constructor;
          try {
            const m1 = new SClass('slime_small', this.x - 8, this.y, this.tier || 1);
            m1.vx = -1.8;
            m1.vy = -3.4;
            m1.isMini = true;
            const m2 = new SClass('slime_small', this.x + 8, this.y, this.tier || 1);
            m2.vx = 1.8;
            m2.vy = -3.4;
            m2.isMini = true;
            NR.game.enemies.push(m1, m2);
          } catch (e) {
            // Safe fallback
          }
        }
      }

      if (origHurt) {
        try {
          return origHurt.call(this, dmg, dir, opts);
        } catch (e) {
          this.hp -= dmg;
          if (this.hp <= 0) this.dead = true;
          return true;
        }
      }
      this.hp -= dmg;
      if (this.hp <= 0) this.dead = true;
      return true;
    };

    EnemyClass.prototype.draw = function (ctx, camX, camY) {
      if (MONSTER_DEFS[this.kind] && !this.dead && !this.asleep) {
        if (!NR.art || !NR.art.enemy || !NR.art.enemy[this.kind]) {
          bakeAllMonsterArt();
        }
        const art = NR.art && NR.art.enemy && NR.art.enemy[this.kind];
        if (art && Array.isArray(art.f) && art.f.length > 0) {
          const screenX = Math.round(this.x + (this.w || 16) / 2 - camX);
          const screenY = Math.round(this.y + (this.h || 20) - camY);

          ctx.save();
          ctx.imageSmoothingEnabled = false;

          // Ghost opacity
          if (this.kind === 'ghost' && this.alpha !== undefined) {
            ctx.globalAlpha = Math.max(0, Math.min(1, this.alpha));
          }

          ctx.translate(screenX, screenY);
          if ((this.face || 1) < 0) {
            ctx.scale(-1, 1);
          }

          // Slime Squash & Stretch
          if (this.squash) {
            ctx.scale(1 / this.squash, this.squash);
          }

          const frameIdx = Math.floor((this.t || 0) / 6);
          const isHurtState = (typeof this.hurt === 'number' && this.hurt > 0) || (this.hurtT > 0) || (this.flashT > 0);
          const isAttackState = Boolean(
            this.attacking ||
            this.state === 'attack' ||
            this.batState === 'dive' ||
            this.ghostState === 'cast' ||
            this.jawOpen ||
            this.spitBurst > 0 ||
            this.slashing > 0
          );

          let activeSeq = art.f;
          if (isHurtState && Array.isArray(this.hitFrames) && this.hitFrames.length > 0) {
            activeSeq = this.hitFrames;
          } else if (isAttackState && Array.isArray(this.attackFrames) && this.attackFrames.length > 0) {
            activeSeq = this.attackFrames;
          } else if (isHurtState && Array.isArray(art.hit) && art.hit.length > 0) {
            activeSeq = art.hit;
          } else if (isAttackState && Array.isArray(art.attack) && art.attack.length > 0) {
            activeSeq = art.attack;
          }

          const fIdx = frameIdx % activeSeq.length;
          let frame = activeSeq[fIdx] || art.f[frameIdx % art.f.length] || art.f[0];

          // White Silhouette Hurt Flash
          if (this.flashT > 0 && Math.floor(this.flashT / 2) % 2 === 0) {
            if (activeSeq === art.f && Array.isArray(art.w) && art.w.length > 0) {
              frame = art.w[fIdx % art.w.length];
            } else if (frame) {
              if (!frame._whiteCache) {
                frame._whiteCache = createWhiteSilhouette(frame);
              }
              frame = frame._whiteCache;
            }
          }

          const ox = art.ox || (frame && frame.width ? Math.round(frame.width / 2) : 16);
          const oy = art.oy || (frame && frame.height ? frame.height - 2 : 20);

          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(frame, -ox, -oy);

          // Skeleton Shield Guard Indicator
          if (this.kind === 'skeleton' && this.guarding) {
            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 2;
            ctx.strokeRect(Math.round(-ox + 10), Math.round(-oy + 14), 9, 20);
          }

          ctx.restore();
          return;
        }
      }

      if (origDraw) {
        origDraw.apply(this, arguments);
      }
    };
  }

  // =========================================================================
  // 7. AREA 4 CRYPT SPAWN POOL INTEGRATION
  // =========================================================================

  function addMonstersToAreaPools() {
    if (!NR.levels || !Array.isArray(NR.levels.AREAS)) return;
    const areas = NR.levels.AREAS;

    // Add fantasy monsters to Areas 0, 1, 2, and 3 (keep Area 4 / index 4 Town Hub peaceful)
    [0, 1, 2, 3].forEach(idx => {
      const area = areas[idx];
      if (area && Array.isArray(area.pool) && area.theme !== 4) {
        ['bat', 'ghost', 'slime', 'plant', 'skeleton'].forEach(k => {
          if (!area.pool.includes(k)) {
            area.pool.push(k);
          }
        });
      }
    });
  }

  function hookLevelsPopulate() {
    if (!NR.levels || typeof NR.levels.populate !== 'function' || NR.levels.populate.__pixelsrpgHooked) return;
    const origPopulate = NR.levels.populate;
    const wrappedPopulate = function (world, enemies, items) {
      const res = origPopulate.apply(this, arguments);
      if (Array.isArray(enemies) && NR.Enemy) {
        for (let i = 0; i < enemies.length; i++) {
          if (enemies[i]) enemies[i].asleep = false;
        }
        const earlyKinds = ['skeleton', 'slime', 'bat', 'ghost', 'plant'];
        const sx = 220;
        const sy = 160;
        const k1 = earlyKinds[(world && world.stage ? world.stage : 1) % earlyKinds.length];
        const k2 = earlyKinds[((world && world.stage ? world.stage : 1) + 2) % earlyKinds.length];
        const e1 = new NR.Enemy(k1, sx, k1 === 'bat' || k1 === 'ghost' ? sy - 48 : sy, (world && world.tier) || 1);
        e1.asleep = false;
        e1.spawning = 8;
        const e2 = new NR.Enemy(k2, sx + 75, k2 === 'bat' || k2 === 'ghost' ? sy - 48 : sy, (world && world.tier) || 1);
        e2.asleep = false;
        e2.spawning = 12;
        enemies.unshift(e1, e2);
      }
      return res;
    };
    wrappedPopulate.__pixelsrpgHooked = true;
    NR.levels.populate = wrappedPopulate;
  }

  // =========================================================================
  // 8. WEAPONS CATALOG EXTENSION & NR.art.wpn MAPPINGS
  // =========================================================================

  const FANTASY_WEAPONS = [
    {
      id: 'katana',
      name: 'RAIKIRI KATANA',
      dmg: 38,
      cd: 18,
      reach: 42,
      type: 'melee',
      desc: 'ANIME KENJUTSU · THE RAIKIRI SEQUENCE',
      iconId: '001',
      iconPath: '/assets/pixelsrpg/weapons/001.png'
    },
    {
      id: 'warhammer',
      name: 'TITAN MAUL',
      dmg: 55,
      cd: 35,
      reach: 38,
      type: 'melee',
      desc: 'CRUSHING IMPACT · SHOCKWAVE SLAM',
      iconId: '065',
      iconPath: '/assets/pixelsrpg/weapons/065.png'
    },
    {
      id: 'staff',
      name: 'AETHER STAFF',
      dmg: 32,
      cd: 22,
      reach: 50,
      type: 'magic',
      desc: 'RUNIC FOCUS · ARCANE RADIANCE',
      iconId: '069',
      iconPath: '/assets/pixelsrpg/weapons/069.png'
    },
    {
      id: 'bow',
      name: 'VOID RECURVE',
      dmg: 30,
      cd: 20,
      reach: 180,
      type: 'ranged',
      desc: 'PIERCING SHADOWS · RAPID FLIGHT',
      iconId: '078',
      iconPath: '/assets/pixelsrpg/weapons/078.png'
    }
  ];

  function bakeWeaponIcons() {
    NR.art = NR.art || {};
    NR.art.wpn = NR.art.wpn || {};

    const OUT = '#07040f';

    // Helper: draw stepped diagonal pixel line
    function diagStep(ctx, x0, y0, len, dx, dy, w, h, color) {
      ctx.fillStyle = color;
      for (let i = 0; i < len; i++) {
        ctx.fillRect(x0 + i * dx, y0 + i * dy, w, h);
      }
    }

    // 1. Katana (32x32) — diagonal pixel blade, metallic bevels, glowing cyan edge runes, gold tsuba
    if (!NR.art.wpn.katana) {
      NR.art.wpn.katana = bakeCanvas(32, 32, (ctx) => {
        // Dark 1px outline along diagonal blade & hilt
        diagStep(ctx, 11, 19, 15, 1, -1, 4, 4, OUT);
        ctx.fillStyle = OUT;
        ctx.fillRect(4, 22, 7, 7);
        ctx.fillRect(9, 18, 5, 6);
        // Tsuka wrapped hilt + pommel cap
        ctx.fillStyle = '#1e293b';
        diagStep(ctx, 5, 24, 4, 1, -1, 3, 3, '#1e293b');
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(6, 25, 1, 1);
        ctx.fillRect(8, 23, 1, 1);
        // Gold Tsuba guard
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(9, 19, 4, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(10, 19, 2, 3);
        // Steel blade spine & gleaming metallic edge + cyan rune glow
        diagStep(ctx, 12, 19, 14, 1, -1, 2, 2, '#94a3b8');
        diagStep(ctx, 13, 19, 13, 1, -1, 1, 1, '#ffffff');
        diagStep(ctx, 12, 21, 12, 1, -1, 1, 1, '#00f0ff');
        // Glowing Raikiri rune flecks
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(25, 6, 2, 2);
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(18, 12, 1, 1);
        ctx.fillRect(22, 8, 1, 1);
      });
    }

    // 2. Warhammer (32x32) — diagonal oak/iron haft, 4-tone anvil head, glowing ember runes
    if (!NR.art.wpn.warhammer) {
      NR.art.wpn.warhammer = bakeCanvas(32, 32, (ctx) => {
        // Haft outline & shaded wood
        diagStep(ctx, 5, 24, 14, 1, -1, 4, 4, OUT);
        diagStep(ctx, 6, 24, 13, 1, -1, 2, 2, '#6b4f31');
        diagStep(ctx, 6, 24, 13, 1, -1, 1, 1, '#a17a4d');
        // Pommel cap
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(5, 25, 3, 3);
        // Heavy iron hammer head at upper-right
        ctx.fillStyle = OUT;
        ctx.fillRect(13, 4, 15, 13);
        ctx.fillRect(15, 2, 11, 17);
        ctx.fillStyle = '#475569';
        ctx.fillRect(14, 5, 13, 11);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(15, 4, 11, 10);
        // Metallic beveled edges
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(15, 4, 11, 3);
        ctx.fillRect(14, 5, 2, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(16, 4, 8, 1);
        // Glowing impact runes on anvil face
        ctx.fillStyle = '#ff8800';
        ctx.fillRect(18, 8, 5, 5);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(20, 7, 1, 7);
        ctx.fillRect(17, 10, 7, 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(20, 10, 1, 1);
      });
    }

    // 3. Staff (32x32) — diagonal arcane rod, gold prongs, glowing violet-cyan crystal & runes
    if (!NR.art.wpn.staff) {
      NR.art.wpn.staff = bakeCanvas(32, 32, (ctx) => {
        // Diagonal staff shaft
        diagStep(ctx, 5, 24, 15, 1, -1, 4, 4, OUT);
        diagStep(ctx, 6, 24, 14, 1, -1, 2, 2, '#5c4028');
        diagStep(ctx, 6, 24, 14, 1, -1, 1, 1, '#a17a4d');
        // Gold collar & prongs
        ctx.fillStyle = OUT;
        ctx.fillRect(18, 4, 10, 10);
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(18, 10, 4, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(19, 10, 2, 2);
        // Glowing arcane crystal core
        ctx.fillStyle = '#7e22ce';
        ctx.fillRect(19, 5, 8, 8);
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(20, 6, 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(21, 6, 3, 3);
        // Floating orbiting runes
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(15, 5, 2, 2);
        ctx.fillRect(26, 14, 2, 2);
        ctx.fillRect(12, 16, 1, 2);
      });
    }

    // 4. Bow (32x32) — recurve void limbs, metallic tips, glowing cyan bowstring & arrow
    if (!NR.art.wpn.bow) {
      NR.art.wpn.bow = bakeCanvas(32, 32, (ctx) => {
        // Bow stave dark outline
        ctx.fillStyle = OUT;
        ctx.fillRect(8, 3, 8, 4);
        ctx.fillRect(6, 6, 5, 20);
        ctx.fillRect(8, 25, 8, 4);
        // Shaded void-wood limbs
        ctx.fillStyle = '#6b21a8';
        ctx.fillRect(7, 7, 3, 18);
        ctx.fillRect(9, 4, 6, 3);
        ctx.fillRect(9, 25, 6, 3);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(8, 8, 2, 16);
        ctx.fillRect(10, 5, 4, 2);
        ctx.fillRect(10, 25, 4, 2);
        // Metallic limb tips & grip wrap
        ctx.fillStyle = '#e9d5ff';
        ctx.fillRect(13, 5, 2, 2);
        ctx.fillRect(13, 25, 2, 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(7, 14, 3, 4);
        // Glowing energy bowstring
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(15, 6, 1, 20);
        // Knocked diagonal/horizontal rune arrow
        ctx.fillStyle = OUT;
        ctx.fillRect(14, 14, 13, 4);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(14, 15, 11, 2);
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(23, 14, 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(26, 15, 2, 2);
      });
    }

    // Base weapons with 1px dark outlines & metallic highlights
    const baseWpns = ['blade', 'pistol', 'laser', 'shotgun', 'rocket'];
    baseWpns.forEach(b => {
      if (!NR.art.wpn[b]) {
        NR.art.wpn[b] = bakeCanvas(32, 32, (ctx) => {
          ctx.fillStyle = OUT;
          ctx.fillRect(5, 13, 22, 8);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(6, 14, 20, 6);
          ctx.fillStyle = '#00f0ff';
          ctx.fillRect(8, 15, 16, 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(10, 15, 12, 1);
        });
      }
    });
  }

  function registerWeapons() {
    NR.weapons = NR.weapons || { list: [], byId: {} };
    NR.weapons.byId = NR.weapons.byId || {};
    NR.weapons.list = Array.isArray(NR.weapons.list) ? NR.weapons.list : [];

    FANTASY_WEAPONS.forEach(w => {
      NR.weapons.byId[w.id] = w;
      const idx = NR.weapons.list.findIndex(x => x && x.id === w.id);
      if (idx >= 0) {
        NR.weapons.list[idx] = w;
      } else {
        NR.weapons.list.push(w);
      }
    });

    bakeWeaponIcons();
  }

  // =========================================================================
  // 9. SKILL ICON CATALOG & MAPPINGS
  // =========================================================================

  const SKILL_CATALOG = {
    muay_thai: { id: 'muay_thai', name: 'Cyclone Kick', iconId: '0001', iconPath: '/assets/pixelsrpg/skills/0001.png' },
    taekwondo: { id: 'taekwondo', name: 'Gale Flurry', iconId: '0010', iconPath: '/assets/pixelsrpg/skills/0010.png' },
    karate: { id: 'karate', name: 'Iron Palm', iconId: '0020', iconPath: '/assets/pixelsrpg/skills/0020.png' },
    wing_chun: { id: 'wing_chun', name: 'Chain Punch', iconId: '0030', iconPath: '/assets/pixelsrpg/skills/0030.png' },
    capoeira: { id: 'capoeira', name: 'Meia Lua', iconId: '0040', iconPath: '/assets/pixelsrpg/skills/0040.png' },
    kenjutsu: { id: 'kenjutsu', name: 'Shunrai Cut', iconId: '0050', iconPath: '/assets/pixelsrpg/skills/0050.png' }
  };

  const skillIcons = {};

  function bakeSkillIcons() {
    const OUT = '#07040f';
    const ACCENTS = {
      muay_thai: '#ff2a4b',
      taekwondo: '#ec4899',
      karate: '#fbbf24',
      wing_chun: '#10b981',
      capoeira: '#c084fc',
      kenjutsu: '#00f0ff'
    };

    Object.entries(SKILL_CATALOG).forEach(([styleId]) => {
      const accent = ACCENTS[styleId] || '#38bdf8';
      skillIcons[styleId] = bakeCanvas(32, 32, (ctx) => {
        // Ornate 1px dark outer rim, dark slate background, inner bevel & corner rivets
        ctx.fillStyle = OUT;
        ctx.fillRect(0, 0, 32, 32);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(1, 1, 30, 30);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(2, 2, 28, 28);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(3, 3, 26, 26);
        // Glowing inner rim
        ctx.strokeStyle = accent;
        ctx.strokeRect(2, 2, 28, 28);
        // 4 corner rivets
        ctx.fillStyle = '#fde047';
        ctx.fillRect(2, 2, 2, 2);
        ctx.fillRect(28, 2, 2, 2);
        ctx.fillRect(2, 28, 2, 2);
        ctx.fillRect(28, 28, 2, 2);

        if (styleId === 'kenjutsu') {
          // Diagonal lightning blade slash + cyan runes
          for (let i = 0; i < 16; i++) {
            ctx.fillStyle = OUT;
            ctx.fillRect(6 + i, 22 - i, 4, 4);
            ctx.fillStyle = '#00f0ff';
            ctx.fillRect(7 + i, 22 - i, 2, 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(8 + i, 22 - i, 1, 1);
          }
          ctx.fillStyle = '#fde047';
          ctx.fillRect(8, 21, 3, 3);
          ctx.fillStyle = '#00f0ff';
          ctx.fillRect(7, 8, 2, 2);
          ctx.fillRect(22, 21, 2, 2);
        } else if (styleId === 'muay_thai') {
          // Blazing crimson/gold cyclone kick arc + metallic heel glint
          ctx.fillStyle = OUT;
          ctx.fillRect(7, 7, 18, 18);
          ctx.fillStyle = '#9f1239';
          ctx.fillRect(8, 8, 16, 16);
          ctx.fillStyle = '#ff2a4b';
          ctx.fillRect(9, 9, 14, 12);
          ctx.fillStyle = '#ffbe00';
          ctx.fillRect(11, 11, 10, 7);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(14, 12, 4, 3);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(6, 15, 3, 2);
          ctx.fillRect(23, 15, 3, 2);
        } else if (styleId === 'taekwondo') {
          // Twin diagonal magenta crescent kicks
          for (let i = 0; i < 12; i++) {
            ctx.fillStyle = OUT;
            ctx.fillRect(7 + i, 20 - i, 5, 4);
            ctx.fillStyle = '#be185d';
            ctx.fillRect(8 + i, 21 - i, 4, 2);
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(8 + i, 20 - i, 3, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(9 + i, 20 - i, 1, 1);
          }
          ctx.fillStyle = '#ec4899';
          ctx.fillRect(18, 7, 6, 4);
        } else if (styleId === 'karate') {
          // Iron Palm armored strike + glowing chi rune
          ctx.fillStyle = OUT;
          ctx.fillRect(9, 7, 14, 17);
          ctx.fillStyle = '#475569';
          ctx.fillRect(10, 8, 12, 15);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(11, 9, 10, 10);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(12, 9, 8, 2);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(13, 14, 6, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(15, 16, 2, 2);
        } else if (styleId === 'wing_chun') {
          // Triple emerald chain-punch bolts
          [0, 1, 2].forEach((b) => {
            const bx = 7 + b * 4;
            const by = 18 - b * 4;
            ctx.fillStyle = OUT;
            ctx.fillRect(bx, by, 10, 7);
            ctx.fillStyle = '#047857';
            ctx.fillRect(bx + 1, by + 1, 8, 5);
            ctx.fillStyle = '#10b981';
            ctx.fillRect(bx + 2, by + 1, 6, 4);
            ctx.fillStyle = '#6ee7b7';
            ctx.fillRect(bx + 4, by + 2, 3, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(bx + 6, by + 2, 1, 1);
          });
        } else {
          // Capoeira Meia Lua — golden-violet sweeping crescent
          ctx.fillStyle = OUT;
          ctx.fillRect(7, 7, 18, 18);
          ctx.fillStyle = '#7e22ce';
          ctx.fillRect(8, 8, 16, 14);
          ctx.fillStyle = '#c084fc';
          ctx.fillRect(10, 9, 12, 10);
          ctx.fillStyle = '#090d16';
          ctx.fillRect(12, 12, 10, 10);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(9, 10, 4, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(10, 11, 2, 2);
        }
      });
    });
  }

  bakeSkillIcons();

  // =========================================================================
  // 10. COMBAT VFX SYSTEM
  // =========================================================================

  const vfxFrames = {
    appearing: [],
    desappearing: []
  };

  function bakeVfxFrames() {
    vfxFrames.appearing.length = 0;
    vfxFrames.desappearing.length = 0;
    for (let i = 0; i < 7; i++) {
      const r = 6 + i * 5;
      const d = Math.max(4, 36 - i * 5);
      vfxFrames.appearing.push(bakeCanvas(96, 96, (ctx) => {
        ctx.fillStyle = '#07040f';
        ctx.fillRect(48 - r - 1, 48 - r - 1, r * 2 + 2, r * 2 + 2);
        ctx.fillStyle = '#0891b2';
        ctx.fillRect(48 - r, 48 - r, r * 2, r * 2);
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(48 - r + 2, 48 - r + 2, Math.max(2, r * 2 - 4), Math.max(2, r * 2 - 4));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(45, 45, 6, 6);
        // Cross starburst spikes
        ctx.fillRect(47, 48 - r - 4, 2, 4);
        ctx.fillRect(47, 48 + r, 2, 4);
        ctx.fillRect(48 - r - 4, 47, 4, 2);
        ctx.fillRect(48 + r, 47, 4, 2);
      }));

      vfxFrames.desappearing.push(bakeCanvas(96, 96, (ctx) => {
        ctx.fillStyle = '#07040f';
        ctx.fillRect(48 - d - 1, 48 - d - 1, d * 2 + 2, d * 2 + 2);
        ctx.fillStyle = '#6b21a8';
        ctx.fillRect(48 - d, 48 - d, d * 2, d * 2);
        ctx.fillStyle = '#9d00ff';
        ctx.fillRect(48 - Math.floor(d * 0.7), 48 - Math.floor(d * 0.7), Math.max(2, Math.floor(d * 1.4)), Math.max(2, Math.floor(d * 1.4)));
        ctx.fillStyle = '#ff007f';
        ctx.fillRect(46, 46, 4, 4);
      }));
    }
  }

  bakeVfxFrames();

  // =========================================================================
  // 11. BROWSER PROGRESSIVE ASSET LOADER
  // =========================================================================

  function loadCombatAssets(basePath) {
    if (typeof Image === 'undefined') {
      return Promise.resolve({ loaded: false, reason: 'headless' });
    }

    const rawPrefix = basePath || '';
    const prefix = rawPrefix && !rawPrefix.endsWith('/') ? rawPrefix + '/' : rawPrefix;
    const loadImg = (path) => new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = prefix + path;
    });

    const HERO_SHEETS = [
      { action: 'idle', file: 'Idle (32x32).png', count: 11 },
      { action: 'run', file: 'Run (32x32).png', count: 12 },
      { action: 'jump', file: 'Jump (32x32).png', count: 1 },
      { action: 'fall', file: 'Fall (32x32).png', count: 1 },
      { action: 'double_jump', file: 'Double Jump (32x32).png', count: 6 },
      { action: 'wall_jump', file: 'Wall Jump (32x32).png', count: 5 },
      { action: 'hit', file: 'Hit (32x32).png', count: 7 }
    ];

    const CYBER_RONIN_SHEETS = [
      { action: 'idle', file: 'Idle (48x48).png', count: 11 },
      { action: 'run', file: 'Run (48x48).png', count: 12 },
      { action: 'jump', file: 'Jump (48x48).png', count: 2 },
      { action: 'fall', file: 'Fall (48x48).png', count: 2 },
      { action: 'double_jump', file: 'Double_Jump (48x48).png', count: 6 },
      { action: 'wall_jump', file: 'Wall_Jump (48x48).png', count: 5 },
      { action: 'attack', file: 'Attack (48x48).png', count: 12 },
      { action: 'dash', file: 'Dash (48x48).png', count: 4 },
      { action: 'parry', file: 'Parry (48x48).png', count: 4 },
      { action: 'hit', file: 'Hit (48x48).png', count: 7 }
    ];

    const heroPromises = HERO_IDS.map(heroId => {
      heroSprites[heroId] = heroSprites[heroId] || { white: {} };
      heroSprites[heroId].white = heroSprites[heroId].white || {};
      return Promise.all(HERO_SHEETS.map(spec =>
        loadImg(`assets/pixelsrpg/characters/${heroId}/${spec.file}`).catch(() => null).then(img => {
          if (img) {
            const frames = sliceSheet(img, spec.count, 32, 32);
            const whiteFrames = makeWhiteFrames(frames);
            heroSprites[heroId][spec.action] = frames;
            heroSprites[heroId][spec.action + '_white'] = whiteFrames;
            heroSprites[heroId].white[spec.action] = whiteFrames;
          }
        })
      ));
    });

    heroSprites.cyber_ronin = heroSprites.cyber_ronin || { white: {} };
    heroSprites.cyber_ronin.white = heroSprites.cyber_ronin.white || {};
    heroPromises.push(Promise.all(CYBER_RONIN_SHEETS.map(spec =>
      loadImg(`assets/pixelsrpg/characters/cyber_ronin/${spec.file}`).catch(() => null).then(img => {
        if (img) {
          const frames = sliceSheet(img, spec.count, 48, 48);
          const whiteFrames = makeWhiteFrames(frames);
          heroSprites.cyber_ronin[spec.action] = frames;
          heroSprites.cyber_ronin[spec.action + '_white'] = whiteFrames;
          heroSprites.cyber_ronin.white[spec.action] = whiteFrames;
        }
      })
    )));

    const calcCount = (img, fw, fallbackCount) => (img && img.width >= fw) ? Math.max(1, Math.floor(img.width / fw)) : fallbackCount;

    const monsterPromises = [
      // Bat
      Promise.all([
        loadImg('assets/pixelsrpg/monsters/bat/Flying (46x30).png').catch(() => null),
        loadImg('assets/pixelsrpg/monsters/bat/Hit (46x30).png').catch(() => null)
      ]).then(([flyImg, hitImg]) => {
        NR.art = NR.art || {};
        NR.art.enemy = NR.art.enemy || {};
        const entry = NR.art.enemy.bat || { ox: 23, oy: 20, h: 30, width: 46, height: 30 };
        if (flyImg) {
          const frames = sliceSheet(flyImg, calcCount(flyImg, 46, 7), 46, 30);
          const wArr = makeWhiteArtArray(frames, 46);
          entry.f = frames;
          entry.w = wArr;
          entry.white = wArr;
        }
        if (hitImg) {
          entry.hit = sliceSheet(hitImg, calcCount(hitImg, 46, 5), 46, 30);
        }
        NR.art.enemy.bat = entry;
      }),

      // Ghost
      Promise.all([
        loadImg('assets/pixelsrpg/monsters/ghost/Idle (44x30).png').catch(() => null),
        loadImg('assets/pixelsrpg/monsters/ghost/Hit (44x30).png').catch(() => null)
      ]).then(([idleImg, hitImg]) => {
        NR.art = NR.art || {};
        NR.art.enemy = NR.art.enemy || {};
        const entry = NR.art.enemy.ghost || { ox: 22, oy: 22, h: 30, width: 44, height: 30 };
        if (idleImg) {
          const frames = sliceSheet(idleImg, calcCount(idleImg, 44, 10), 44, 30);
          const wArr = makeWhiteArtArray(frames, 44);
          entry.f = frames;
          entry.w = wArr;
          entry.white = wArr;
        }
        if (hitImg) {
          entry.hit = sliceSheet(hitImg, calcCount(hitImg, 44, 5), 44, 30);
        }
        NR.art.enemy.ghost = entry;
      }),

      // Slime + scaled 32x20 Slime Small
      Promise.all([
        loadImg('assets/pixelsrpg/monsters/slime/Idle-Run (44x30).png').catch(() => null),
        loadImg('assets/pixelsrpg/monsters/slime/Hit (44x30).png').catch(() => null)
      ]).then(([idleImg, hitImg]) => {
        NR.art = NR.art || {};
        NR.art.enemy = NR.art.enemy || {};
        const entry = NR.art.enemy.slime || { ox: 22, oy: 26, h: 30, width: 44, height: 30 };
        const miniEntry = NR.art.enemy.slime_small || { ox: 16, oy: 18, h: 20, width: 32, height: 20 };
        if (idleImg) {
          const n = calcCount(idleImg, 44, 10);
          const frames = sliceSheet(idleImg, n, 44, 30);
          const wArr = makeWhiteArtArray(frames, 44);
          entry.f = frames;
          entry.w = wArr;
          entry.white = wArr;

          const miniFrames = sliceSheet(idleImg, n, 44, 30, 32, 20);
          const miniW = makeWhiteArtArray(miniFrames, 32);
          miniEntry.f = miniFrames;
          miniEntry.w = miniW;
          miniEntry.white = miniW;
        }
        if (hitImg) {
          const hn = calcCount(hitImg, 44, 5);
          entry.hit = sliceSheet(hitImg, hn, 44, 30);
          miniEntry.hit = sliceSheet(hitImg, hn, 44, 30, 32, 20);
        }
        NR.art.enemy.slime = entry;
        NR.art.enemy.slime_small = miniEntry;
      }),

      // Plant
      Promise.all([
        loadImg('assets/pixelsrpg/monsters/plant/Idle (44x42).png').catch(() => null),
        loadImg('assets/pixelsrpg/monsters/plant/Attack (44x42).png').catch(() => null),
        loadImg('assets/pixelsrpg/monsters/plant/Hit (44x42).png').catch(() => null)
      ]).then(([idleImg, atkImg, hitImg]) => {
        NR.art = NR.art || {};
        NR.art.enemy = NR.art.enemy || {};
        const entry = NR.art.enemy.plant || { ox: 22, oy: 40, h: 42, width: 44, height: 42 };
        if (idleImg) {
          const frames = sliceSheet(idleImg, calcCount(idleImg, 44, 11), 44, 42);
          const wArr = makeWhiteArtArray(frames, 44);
          entry.f = frames;
          entry.w = wArr;
          entry.white = wArr;
        }
        if (atkImg) {
          entry.attack = sliceSheet(atkImg, calcCount(atkImg, 44, 8), 44, 42);
        }
        if (hitImg) {
          entry.hit = sliceSheet(hitImg, calcCount(hitImg, 44, 5), 44, 42);
        }
        NR.art.enemy.plant = entry;
      }),

      // Skeleton (skull/Idle 1, Idle 2, Hit)
      Promise.all([
        loadImg('assets/pixelsrpg/monsters/skull/Idle 1 (52x54).png').catch(() => null),
        loadImg('assets/pixelsrpg/monsters/skull/Idle 2 (52x54).png').catch(() => null),
        loadImg('assets/pixelsrpg/monsters/skull/Hit (52x54).png').catch(() => null)
      ]).then(([idle1Img, idle2Img, hitImg]) => {
        NR.art = NR.art || {};
        NR.art.enemy = NR.art.enemy || {};
        const entry = NR.art.enemy.skeleton || { ox: 26, oy: 50, h: 54, width: 52, height: 54 };
        const idle1 = idle1Img ? sliceSheet(idle1Img, calcCount(idle1Img, 52, 8), 52, 54) : [];
        const idle2 = idle2Img ? sliceSheet(idle2Img, calcCount(idle2Img, 52, 8), 52, 54) : [];
        const combined = idle1.concat(idle2);
        if (combined.length > 0) {
          const wArr = makeWhiteArtArray(combined, 52);
          entry.f = combined;
          entry.w = wArr;
          entry.white = wArr;
        }
        if (idle2.length > 0) {
          entry.attack = idle2;
        }
        if (hitImg) {
          entry.hit = sliceSheet(hitImg, calcCount(hitImg, 52, 5), 52, 54);
        }
        NR.art.enemy.skeleton = entry;
      })
    ];

    const vfxPromises = [
      loadImg('assets/pixelsrpg/characters/vfx/Appearing (96x96).png').catch(() => null).then(img => {
        if (img) {
          vfxFrames.appearing = sliceSheet(img, calcCount(img, 96, 7), 96, 96);
        }
      }),
      loadImg('assets/pixelsrpg/characters/vfx/Desappearing (96x96).png').catch(() => null).then(img => {
        if (img) {
          vfxFrames.desappearing = sliceSheet(img, calcCount(img, 96, 7), 96, 96);
        }
      })
    ];

    const weaponSpecs = [
      { id: 'katana', path: 'assets/pixelsrpg/weapons/001.png' },
      { id: 'warhammer', path: 'assets/pixelsrpg/weapons/012.png' },
      { id: 'staff', path: 'assets/pixelsrpg/weapons/045.png' },
      { id: 'bow', path: 'assets/pixelsrpg/weapons/078.png' }
    ];
    const weaponPromises = weaponSpecs.map(w =>
      loadImg(w.path).catch(() => null).then(img => {
        if (img) {
          NR.art = NR.art || {};
          NR.art.wpn = NR.art.wpn || {};
          NR.art.wpn[w.id] = scaleToIcon(img, 32, 32);
        }
      })
    );

    const skillPromises = Object.entries(SKILL_CATALOG).map(([styleId, def]) =>
      loadImg(`assets/pixelsrpg/skills/${def.iconId}.png`).catch(() => null).then(img => {
        if (img) {
          skillIcons[styleId] = scaleToIcon(img, 32, 32);
        }
      })
    );

    return Promise.all([...heroPromises, ...monsterPromises, ...vfxPromises, ...weaponPromises, ...skillPromises]).then(() => {
      NR.pixelsrpg.combat.assetsLoaded = true;
      return { loaded: true };
    }).catch(() => {
      return { loaded: false };
    });
  }

  function hookAssetBakers() {
    if (NR.bakeEnemies && !NR._pixelsrpgOrigBakeEnemies) {
      NR._pixelsrpgOrigBakeEnemies = NR.bakeEnemies;
      NR.bakeEnemies = function () {
        const customKeys = ['bat', 'ghost', 'slime', 'slime_small', 'plant', 'skeleton', 'brawler', 'striker', 'duelist', 'ronin'];
        const saved = {};
        if (NR.art && NR.art.enemy) {
          customKeys.forEach(k => {
            if (NR.art.enemy[k]) saved[k] = NR.art.enemy[k];
          });
        }
        NR._pixelsrpgOrigBakeEnemies.call(this);
        bakeAllMonsterArt();
        if (NR.art && NR.art.enemy) {
          Object.assign(NR.art.enemy, saved);
        }
      };
    }

    if (NR.bakeItems && !NR._pixelsrpgOrigBakeItems) {
      NR._pixelsrpgOrigBakeItems = NR.bakeItems;
      NR.bakeItems = function () {
        const saved = {};
        if (NR.art && NR.art.wpn) {
          Object.assign(saved, NR.art.wpn);
        }
        NR._pixelsrpgOrigBakeItems.call(this);
        if (NR.art) {
          NR.art.wpn = NR.art.wpn || {};
          Object.assign(NR.art.wpn, saved);
        }
        bakeWeaponIcons();
      };
    }
  }

  // =========================================================================
  // 12. INITIALIZATION
  // =========================================================================

  function init() {
    registerHeroPresets();
    bakeAllHeroSprites();
    hookPlayerPrototype();
    registerMonsterDefinitions();
    if (NR.Enemy) {
      hookEnemyPrototype(NR.Enemy);
    }
    addMonstersToAreaPools();
    hookLevelsPopulate();
    registerWeapons();
    hookAssetBakers();

    if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
      loadCombatAssets().catch(() => {});
    }

    NR.pixelsrpg.combat.initialized = true;
    return true;
  }

  // Expose namespace
  NR.pixelsrpg.combat = {
    init: init,
    HEROES: HERO_IDS,
    HERO_PRESETS: HERO_PRESETS,
    MONSTERS: MONSTER_DEFS,
    WEAPONS: FANTASY_WEAPONS,
    skills: {
      catalog: SKILL_CATALOG,
      icons: skillIcons,
      getSkillIcon: function (styleId) {
        return skillIcons[styleId] || skillIcons.muay_thai;
      }
    },
    heroSprites: heroSprites,
    vfx: vfxFrames,
    loadCombatAssets: loadCombatAssets,
    drawPixelHero: drawPixelHero,
    assetsLoaded: false,
    initialized: false
  };

  // Run initialization if core engine or customizer is already loaded
  if (NR.custom || NR.enemies || NR.levels) {
    init();
  }
})();
