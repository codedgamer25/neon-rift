/**
 * NEON RIFT - Operative Character Creator & Armory Expansion
 * 
 * Implements:
 * 1. NR.custom model & storage (localStorage 'neonrift.v1.custom')
 * 2. Procedural layered rendering for custom suit styles, visor styles, neon palettes, and auras
 * 3. Character Creator interactive screen (e.screens.operative) with live animated preview
 * 4. Main Menu integration (e.screens.menu) with OPERATIVE and PVP ARENA tiles
 * 5. Player stats integration (Speed +4%/pt, Melee +6%/pt & +2px reach, Shield +10/pt)
 * 6. In-game aura particle emissions and PvP call-sign badge display
 */

(function () {
  'use strict';

  // Wait for or hook into window.NR
  window.NR = window.NR || {};
  const NR = window.NR;

  // Storage key
  const STORAGE_KEY = 'neonrift.v1.custom';

  // Palette color definitions
  const NEON_COLORS = [
    { id: 'cyan', name: 'CYAN', hex: '#00f0ff' },
    { id: 'magenta', name: 'MAGENTA', hex: '#ff007f' },
    { id: 'gold', name: 'GOLD', hex: '#ffbe00' },
    { id: 'emerald', name: 'EMERALD', hex: '#00ff88' },
    { id: 'violet', name: 'VIOLET', hex: '#9d00ff' },
    { id: 'red', name: 'RED', hex: '#ff2a4b' },
    { id: 'white', name: 'WHITE', hex: '#ffffff' }
  ];

  const SUIT_STYLES = ['ninja', 'operative', 'exo', 'ronin', 'fighter', 'cyber_ronin'];
  const VISOR_STYLES = ['visor', 'oni', 'goggles', 'hood', 'cyber_eye', 'fighter'];
  const FIGHTING_STYLES = ['muay_thai', 'taekwondo', 'karate', 'wing_chun', 'capoeira', 'kenjutsu'];
  const MARTIAL_GEARS = ['wraps', 'knuckles', 'thrusters', 'sash', 'gi_vest', 'none'];
  const AURA_TYPES = ['none', 'glitch', 'sparks', 'void', 'fire'];

  // Granular Fighter Palettes (Reference: Warm Peach skin, Tousled Dark Brown hair, Green eyes, Martial Brown shorts)
  const SKIN_TONES = [
    { id: 'peach', name: 'WARM PEACH', hex: '#e4b467' },
    { id: 'fair', name: 'FAIR', hex: '#f5cb98' },
    { id: 'tan', name: 'GOLDEN TAN', hex: '#d99757' },
    { id: 'bronze', name: 'DEEP BRONZE', hex: '#9c613b' },
    { id: 'cocoa', name: 'COCOA', hex: '#5a3825' },
    { id: 'olive', name: 'CYBER OLIVE', hex: '#8c9a6b' }
  ];

  const HAIR_STYLES = ['tousled', 'spiky', 'ponytail', 'crew', 'bald'];

  const HAIR_COLORS = [
    { id: 'dark_brown', name: 'DARK BROWN', hex: '#3a312d' },
    { id: 'black', name: 'RAVEN BLACK', hex: '#181518' },
    { id: 'chestnut', name: 'CHESTNUT', hex: '#6b4226' },
    { id: 'blonde', name: 'BLONDE', hex: '#e6be58' },
    { id: 'crimson', name: 'CRIMSON', hex: '#a82424' },
    { id: 'silver', name: 'SILVER', hex: '#e0e4f0' },
    { id: 'cyan', name: 'CYAN NEON', hex: '#00f0ff' }
  ];

  const EYE_COLORS = [
    { id: 'green', name: 'EMERALD GREEN', hex: '#748603' },
    { id: 'vivid_green', name: 'VIVID GREEN', hex: '#00ff88' },
    { id: 'amber', name: 'AMBER GOLD', hex: '#ffbe00' },
    { id: 'sky_blue', name: 'SKY BLUE', hex: '#00c0ff' },
    { id: 'crimson', name: 'CRIMSON', hex: '#ff2a4b' },
    { id: 'violet', name: 'VIOLET', hex: '#b038ff' },
    { id: 'white', name: 'WHITE', hex: '#ffffff' }
  ];

  const CLOTHING_COLORS = [
    { id: 'brown', name: 'MARTIAL BROWN', hex: '#614931' },
    { id: 'black', name: 'SHADOW BLACK', hex: '#1a1a24' },
    { id: 'crimson', name: 'CRIMSON', hex: '#8a1824' },
    { id: 'navy', name: 'NAVY', hex: '#1a2640' },
    { id: 'forest', name: 'FOREST GREEN', hex: '#223820' },
    { id: 'white', name: 'WHITE', hex: '#e8e4f4' },
    { id: 'cyan', name: 'CYBER CYAN', hex: '#0088aa' }
  ];

  // Character Presets (Full Human Martial Fighter + Cyber Presets)
  const PRESETS = [
    {
      id: 'operative',
      name: 'CYBER OPERATIVE',
      shortName: 'OPERATIVE',
      suit: 'operative',
      visor: 'visor',
      skinTone: '#e4b467',
      hairStyle: 'tousled',
      hairColor: '#3a312d',
      eyeColor: '#748603',
      clothingColor: '#614931',
      fightingStyle: 'muay_thai',
      martialGear: 'wraps',
      primaryColor: '#00f0ff',
      secondaryColor: '#ff007f',
      glowColor: '#00f0ff',
      aura: 'none'
    },
    {
      id: 'fighter',
      name: 'HUMAN FIGHTER',
      shortName: 'HUMAN FIGHTER',
      suit: 'fighter',
      visor: 'fighter',
      skinTone: '#e4b467',
      hairStyle: 'tousled',
      hairColor: '#3a312d',
      eyeColor: '#748603',
      clothingColor: '#614931',
      fightingStyle: 'muay_thai',
      martialGear: 'wraps',
      primaryColor: '#ffbe00',
      secondaryColor: '#614931',
      glowColor: '#748603',
      aura: 'none'
    },
    {
      id: 'ninja',
      name: 'SHADOW NINJA',
      shortName: 'NINJA',
      suit: 'ninja',
      visor: 'hood',
      skinTone: '#e4b467',
      hairStyle: 'tousled',
      hairColor: '#3a312d',
      eyeColor: '#748603',
      clothingColor: '#614931',
      fightingStyle: 'wing_chun',
      martialGear: 'sash',
      primaryColor: '#9d00ff',
      secondaryColor: '#ff007f',
      glowColor: '#9d00ff',
      aura: 'none'
    },
    {
      id: 'exo',
      name: 'EXO TITAN',
      shortName: 'EXO',
      suit: 'exo',
      visor: 'oni',
      skinTone: '#e4b467',
      hairStyle: 'tousled',
      hairColor: '#3a312d',
      eyeColor: '#748603',
      clothingColor: '#614931',
      fightingStyle: 'karate',
      martialGear: 'knuckles',
      primaryColor: '#00ff88',
      secondaryColor: '#00f0ff',
      glowColor: '#00ff88',
      aura: 'none'
    },
    {
      id: 'ronin',
      name: 'RONIN BLADE',
      shortName: 'RONIN',
      suit: 'ronin',
      visor: 'cyber_eye',
      skinTone: '#e4b467',
      hairStyle: 'tousled',
      hairColor: '#3a312d',
      eyeColor: '#748603',
      clothingColor: '#614931',
      fightingStyle: 'kenjutsu',
      martialGear: 'none',
      primaryColor: '#ff2a4b',
      secondaryColor: '#ffbe00',
      glowColor: '#ff2a4b',
      aura: 'none'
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

  // Keyed Lookups for PRESETS
  PRESETS['CYBER OPERATIVE'] = PRESETS[0];
  PRESETS['OPERATIVE'] = PRESETS[0];
  PRESETS['HUMAN FIGHTER'] = PRESETS[1];
  PRESETS['SHADOW NINJA'] = PRESETS[2];
  PRESETS['NINJA'] = PRESETS[2];
  PRESETS['EXO TITAN'] = PRESETS[3];
  PRESETS['EXO'] = PRESETS[3];
  PRESETS['RONIN BLADE'] = PRESETS[4];
  PRESETS['RONIN'] = PRESETS[4];
  PRESETS['CYBER RONIN'] = PRESETS[5];
  PRESETS['CYBER RONIN (PLASMA BLADE)'] = PRESETS[5];

  const STYLE_NAMES = {
    muay_thai: 'MUAY THAI',
    taekwondo: 'TAEKWONDO',
    karate: 'KYOKUSHIN KARATE',
    wing_chun: 'WING CHUN',
    capoeira: 'CAPOEIRA',
    kenjutsu: 'KENJUTSU'
  };

  const GEAR_NAMES = {
    wraps: 'NEON WRAPS',
    knuckles: 'GORILLA KNUCKLES',
    thrusters: 'SHIN THRUSTERS',
    sash: 'MASTER SASH',
    gi_vest: 'KIMONO GI VEST',
    none: 'NONE (BARE)'
  };

  const STYLE_INFO = {
    muay_thai: {
      perk: 'SHIELD BREAKER (+30% SHIELD / 1.15x MELEE)',
      finisher: 'TITAN CLINCH EXECUTION [L]'
    },
    taekwondo: {
      perk: 'AERIAL MOMENTUM (+20% AIR SPD / 38px REACH)',
      finisher: 'VORTEX 720 HURRICANE [L]'
    },
    karate: {
      perk: 'SUPER-ARMOR FOCUS (UNSTOPPABLE / 1.3x MELEE)',
      finisher: 'SHIN ICHIGEKI ZERO-POINT [L]'
    },
    wing_chun: {
      perk: 'CENTERLINE AUTO-PARRY (DEFLECTS ATTACKS)',
      finisher: 'GHOST 24-HIT CHAIN OVERDRIVE [L]'
    },
    capoeira: {
      perk: 'LOW-PROFILE EVASION (EVADES PROJECTILES)',
      finisher: 'RODA DA MORTE WINDMILL [L]'
    },
    kenjutsu: {
      perk: 'MASTER OF THE EDGE (+15% CRIT / REACH)',
      finisher: 'NOVA SHOCKWAVE BURST [L]'
    }
  };

  const TITLES = [
    'CYBER SHINOBI',
    'RIFT RUNNER',
    'VOID ASSASSIN',
    'TITAN HUNTER',
    'NEON STRIKER',
    'GHOST BLADE',
    'APEX PREDATOR'
  ];

  const PRESET_CALLSIGNS = [
    'OPERATIVE-7',
    'NEXUS-9',
    'CIPHER-X',
    'VORTEX-4',
    'ZERO-ONE',
    'SHADOW-8',
    'VALKYRIE-3',
    'RONIN-7',
    'GHOST-0',
    'APEX-1',
    'TITAN-5',
    'VECTOR-6'
  ];

  // Default configuration (Sum of stats = 10: 3 + 4 + 3)
  const DEFAULT_CUSTOM = {
    suit: 'operative',
    visor: 'visor',
    fightingStyle: 'muay_thai',
    martialGear: 'wraps',
    skinTone: '#e4b467',
    hairStyle: 'tousled',
    hairColor: '#3a312d',
    eyeColor: '#748603',
    clothingColor: '#614931',
    primaryColor: '#00f0ff',
    secondaryColor: '#ff007f',
    glowColor: '#00f0ff',
    aura: 'none',
    stats: {
      speed: 3,
      blade: 4,
      shield: 3
    },
    callSign: 'OPERATIVE-7',
    title: 'CYBER SHINOBI'
  };

  // Color helper utilities
  function formatInputGlyphs(inputs) {
    if (!Array.isArray(inputs)) return String(inputs || '');
    const glyphMap = {
      'J': 'J',
      'FJ': '→J',
      'BJ': '←J',
      'DJ': '↓J',
      'UJ': '↑J',
      'AJ': 'AIR J',
      'ADJ': 'AIR ↓J',
      'SJ': 'DODGE▸J',
      'L': 'L'
    };
    return inputs.map(tok => glyphMap[tok] || tok).join('  ');
  }

  function drawGlyphs(ctx, text, x, y, opts) {
    const s = String(text).replace(/▸/g, '>');
    return NR.font.draw(ctx, s, x, y, opts);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return { r: 0, g: 240, b: 255 };
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const num = parseInt(hex, 16);
    if (isNaN(num)) return { r: 0, g: 240, b: 255 };
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => Math.min(255, Math.max(0, Math.round(x))).toString(16).padStart(2, '0')).join('');
  }

  function adjustColor(hex, factor) {
    const { r, g, b } = hexToRgb(hex);
    if (factor > 0) {
      return rgbToHex(r + (255 - r) * factor, g + (255 - g) * factor, b + (255 - b) * factor);
    } else {
      return rgbToHex(r * (1 + factor), g * (1 + factor), b * (1 + factor));
    }
  }

  function getColorTheme(primaryHex, secondaryHex, glowHex, suitStyle, custom) {
    primaryHex = primaryHex || '#00f0ff';
    secondaryHex = secondaryHex || '#ff007f';
    glowHex = glowHex || primaryHex;

    const theme = {
      pri: primaryHex,
      priL: adjustColor(primaryHex, 0.55),
      priD: adjustColor(primaryHex, -0.4),
      priX: adjustColor(primaryHex, -0.7),
      sec: secondaryHex,
      secL: adjustColor(secondaryHex, 0.55),
      secD: adjustColor(secondaryHex, -0.4),
      secX: adjustColor(secondaryHex, -0.7),
      glow: glowHex,
      glowL: adjustColor(glowHex, 0.65),
      glowD: adjustColor(glowHex, -0.45),
      ink: '#08040f',
      night: '#0d0720',
      wht: '#f7f2ff',
      metal: '#7c86a8',
      metalL: '#b9c2dd',
      metalD: '#3d4460',
      metalS: '#212438'
    };

    switch (suitStyle) {
      case 'fighter': {
        const cloth = (custom && custom.clothingColor) || (customModel.data && customModel.data.clothingColor) || '#614931';
        const skin = (custom && custom.skinTone) || (customModel.data && customModel.data.skinTone) || '#e4b467';
        theme.suit = cloth;
        theme.suitL = adjustColor(cloth, 0.25);
        theme.suitD = adjustColor(cloth, -0.3);
        theme.accent = skin;
        break;
      }
      case 'ninja':
        theme.suit = '#14121d';
        theme.suitL = '#221e33';
        theme.suitD = '#0a0910';
        theme.accent = theme.pri;
        break;
      case 'exo':
        theme.suit = '#272b38';
        theme.suitL = '#3d4358';
        theme.suitD = '#151720';
        theme.accent = theme.sec;
        break;
      case 'ronin':
        theme.suit = '#241a1a';
        theme.suitL = '#382828';
        theme.suitD = '#140c0c';
        theme.accent = theme.priL;
        break;
      case 'cyber_ronin':
        theme.suit = '#614931';
        theme.suitL = '#7c5e41';
        theme.suitD = '#3e2d1d';
        theme.accent = '#00f0ff';
        break;
      case 'operative':
      default:
        theme.suit = '#1c1730';
        theme.suitL = '#2c244b';
        theme.suitD = '#100c1e';
        theme.accent = theme.sec;
        break;
    }

    return theme;
  }

  // Aura Particle Engine - Minimal & Clean
  class AuraParticleSystem {
    constructor() {
      this.particles = [];
      this.maxParticles = 32;
    }

    clear() {
      this.particles.length = 0;
    }

    emit(x, y, type, colors, vx = 0, vy = 0, count = 1) {
      if (!type || type === 'none') return;
      count = Math.min(count, 2);
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= this.maxParticles) {
          this.particles.shift();
        }

        let p = {
          x: x + (Math.random() - 0.5) * 4,
          y: y + (Math.random() - 0.5) * 6,
          type: type,
          t: 0,
          life: 12 + Math.floor(Math.random() * 8)
        };

        if (type === 'glitch') {
          p.w = 2 + Math.floor(Math.random() * 4);
          p.h = 1;
          p.vx = (Math.random() - 0.5) * 1.2;
          p.vy = (Math.random() - 0.5) * 0.8;
          p.col = Math.random() < 0.5 ? colors.pri : colors.sec;
        } else if (type === 'sparks') {
          const angle = Math.random() * Math.PI * 2;
          const spd = 0.5 + Math.random() * 1.4;
          p.vx = Math.cos(angle) * spd + vx * 0.1;
          p.vy = Math.sin(angle) * spd + vy * 0.1;
          p.col = Math.random() < 0.6 ? colors.priL : colors.glowL;
          p.size = 1;
        } else if (type === 'void') {
          p.vx = (Math.random() - 0.5) * 0.5 - vx * 0.08;
          p.vy = -0.3 - Math.random() * 0.4;
          p.size = 1.5 + Math.random() * 1.5;
          p.col = Math.random() < 0.5 ? '#7a1260' : '#4e2699';
        } else if (type === 'fire') {
          p.vx = (Math.random() - 0.5) * 0.8 - vx * 0.05;
          p.vy = -0.8 - Math.random() * 0.8;
          p.size = 1.5 + Math.random() * 1.5;
          p.col = Math.random() < 0.4 ? '#ffffff' : Math.random() < 0.7 ? colors.pri : colors.sec;
        }

        this.particles.push(p);
      }
    }

    update() {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.t++;
        p.x += p.vx || 0;
        p.y += p.vy || 0;

        if (p.type === 'sparks') {
          p.vy += 0.08; // gravity
          p.vx *= 0.94;
        } else if (p.type === 'fire') {
          p.size = Math.max(0.5, p.size * 0.95);
        } else if (p.type === 'void') {
          p.size += 0.08;
        }

        if (p.t >= p.life) {
          this.particles.splice(i, 1);
        }
      }
    }

    draw(ctx, offsetX = 0, offsetY = 0) {
      if (this.particles.length === 0) return;
      ctx.save();

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const progress = p.t / p.life;
        const alpha = Math.max(0, 1 - progress);
        const px = Math.round(p.x - offsetX);
        const py = Math.round(p.y - offsetY);

        ctx.globalAlpha = alpha;

        if (p.type === 'glitch') {
          ctx.fillStyle = p.col;
          const shift = Math.floor(Math.sin(p.t * 1.2) * 2);
          ctx.fillRect(px + shift, py, p.w, p.h);
        } else if (p.type === 'sparks') {
          ctx.fillStyle = p.col;
          ctx.fillRect(px, py, Math.ceil(p.size), Math.ceil(p.size));
        } else if (p.type === 'void') {
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'fire') {
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  // Operative Customization Model & Management
  const customModel = {
    data: { ...DEFAULT_CUSTOM, stats: { ...DEFAULT_CUSTOM.stats } },
    colors: NEON_COLORS,
    suits: SUIT_STYLES,
    visors: VISOR_STYLES,
    styles: FIGHTING_STYLES,
    gears: MARTIAL_GEARS,
    auras: AURA_TYPES,
    titles: TITLES,
    presets: PRESETS,
    PRESETS: PRESETS,
    skinTones: SKIN_TONES,
    hairStyles: HAIR_STYLES,
    hairColors: HAIR_COLORS,
    eyeColors: EYE_COLORS,
    clothingColors: CLOTHING_COLORS,
    aurasSystem: new AuraParticleSystem(),

    applyPreset: function (preset) {
      if (!preset) return;
      const d = this.data;
      d.suit = preset.suit;
      d.visor = preset.visor;
      if (preset.skinTone) d.skinTone = preset.skinTone;
      if (preset.hairStyle) d.hairStyle = preset.hairStyle;
      if (preset.hairColor) d.hairColor = preset.hairColor;
      if (preset.eyeColor) d.eyeColor = preset.eyeColor;
      if (preset.clothingColor) d.clothingColor = preset.clothingColor;
      if (preset.primaryColor) d.primaryColor = preset.primaryColor;
      if (preset.secondaryColor) d.secondaryColor = preset.secondaryColor;
      if (preset.glowColor) d.glowColor = preset.glowColor;
      if (preset.fightingStyle) d.fightingStyle = preset.fightingStyle;
      if (preset.martialGear) d.martialGear = preset.martialGear;
      if (preset.aura) d.aura = preset.aura;
      this.save();
    },

    load: function () {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            this.data = {
              ...DEFAULT_CUSTOM,
              ...parsed,
              stats: {
                ...DEFAULT_CUSTOM.stats,
                ...(parsed.stats || {})
              }
            };
          }
        }
      } catch (err) {
        console.warn('[NR.custom] Failed to load custom profile from storage:', err);
      }
      this.validate();
      return this.data;
    },

    save: function () {
      this.validate();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (err) {
        console.warn('[NR.custom] Failed to save custom profile to storage:', err);
      }
      this.rebake();
      this.applyToPlayer();
      return this.data;
    },

    validate: function () {
      const d = this.data;
      if (!SUIT_STYLES.includes(d.suit)) d.suit = 'operative';
      if (!VISOR_STYLES.includes(d.visor)) d.visor = 'visor';
      if (!FIGHTING_STYLES.includes(d.fightingStyle)) d.fightingStyle = 'muay_thai';
      if (!MARTIAL_GEARS.includes(d.martialGear)) d.martialGear = 'wraps';
      if (!AURA_TYPES.includes(d.aura)) d.aura = 'none';
      if (!d.skinTone) d.skinTone = '#e4b467';
      if (!d.hairStyle || !HAIR_STYLES.includes(d.hairStyle)) d.hairStyle = 'tousled';
      if (!d.hairColor) d.hairColor = '#3a312d';
      if (!d.eyeColor) d.eyeColor = '#748603';
      if (!d.clothingColor) d.clothingColor = '#614931';
      if (!d.callSign || typeof d.callSign !== 'string') d.callSign = 'OPERATIVE-7';
      d.callSign = d.callSign.slice(0, 12).toUpperCase().trim() || 'OPERATIVE-7';
      if (!d.title || typeof d.title !== 'string') d.title = 'CYBER SHINOBI';

      d.stats = d.stats || {};
      d.stats.speed = Math.max(0, Math.min(5, Math.floor(d.stats.speed || 0)));
      d.stats.blade = Math.max(0, Math.min(5, Math.floor(d.stats.blade || 0)));
      d.stats.shield = Math.max(0, Math.min(5, Math.floor(d.stats.shield || 0)));

      // Enforce total 10 points
      let total = d.stats.speed + d.stats.blade + d.stats.shield;
      if (total > 10) {
        d.stats = { speed: 3, blade: 4, shield: 3 };
      }
    },

    getTotalPoints: function () {
      return (this.data.stats.speed || 0) + (this.data.stats.blade || 0) + (this.data.stats.shield || 0);
    },

    getRemainingPoints: function () {
      return 10 - this.getTotalPoints();
    },

    setStat: function (name, delta) {
      const current = this.data.stats[name] || 0;
      if (delta > 0) {
        if (current < 5 && this.getRemainingPoints() > 0) {
          this.data.stats[name] = current + 1;
          return true;
        }
      } else if (delta < 0) {
        if (current > 0) {
          this.data.stats[name] = current - 1;
          return true;
        }
      }
      return false;
    },

    applyToPlayer: function (targetPlayer) {
      const player = targetPlayer || (NR.game && NR.game.player);
      if (!player) return;

      const stats = this.data.stats;
      player.custom = this.data;
      player.callSign = this.data.callSign;
      player.title = this.data.title;
      player.fightingStyle = this.data.fightingStyle || 'muay_thai';
      player.martialGear = this.data.martialGear || 'wraps';

      if (NR.fightingStyles && NR.fightingStyles[player.fightingStyle]) {
        player.activeStyle = NR.fightingStyles[player.fightingStyle];
      }

      // Speed bonus: +4% per point
      player.stats.speedMul = 1.0 + (stats.speed || 0) * 0.04;

      // Blade mastery: +6% melee damage, +2px reach per point
      player.stats.meleeMul = 1.0 + (stats.blade || 0) * 0.06;
      player.stats.bladeReach = (stats.blade || 0) * 2;

      // Shield core: +10 max shield per point
      player.stats.maxShield = (stats.shield || 0) * 10;
      if (player.shield < player.stats.maxShield) {
        player.shield = player.stats.maxShield;
      }
    },

    rebake: function () {
      if (!NR.paint || !NR.art || !NR.art.player || !NR.art.player.pose) {
        return false;
      }

      const paint = NR.paint;
      const poses = NR.art.player.pose;
      const theme = getColorTheme(
        this.data.primaryColor,
        this.data.secondaryColor,
        this.data.glowColor,
        this.data.suit,
        this.data
      );

      const baked = {};
      const w = 40;
      const h = 34;

      for (let anim in poses) {
        const frames = poses[anim];
        const list = [];
        for (let i = 0; i < frames.length; i++) {
          const poseData = frames[i];
          const canvas = paint.bake(w, h, function (ctx) {
            renderCustomOperativePose(ctx, poseData, customModel.data, theme);
          });
          const outlined = paint.outline(canvas, theme.priD || '#20465c', 1);
          list.push(outlined);
        }
        baked[anim] = list;
      }

      baked.anchor = NR.art.player.anchor || { ox: 21, oy: 33 };
      baked.pose = poses;
      baked.render = function (ctx, pose) {
        renderCustomOperativePose(ctx, pose, customModel.data, theme);
      };

      NR.art.player = baked;
      return true;
    }
  };

  // Attach to window.NR
  NR.custom = customModel;

  // Procedural Layered Operative Drawing Routine
  function renderCustomOperativePose(ctx, pose, custom, theme) {
    const paint = NR.paint;
    const suit = custom.suit || 'operative';
    const visor = custom.visor || 'visor';
    const isKenjutsu = (custom.fightingStyle || 'muay_thai') === 'kenjutsu' ||
                       suit === 'ronin' ||
                       !!(custom.__entity && (custom.__entity.kind === 'ronin' || custom.__entity.style === 'kenjutsu'));

    const skinTone = custom.skinTone || '#e4b467';
    const skinToneL = adjustColor(skinTone, 0.22);
    const skinToneD = adjustColor(skinTone, -0.28);
    const clothingColor = custom.clothingColor || '#614931';
    const clothingColorL = adjustColor(clothingColor, 0.25);
    const clothingColorD = adjustColor(clothingColor, -0.3);

    const hipX = 20 + (pose.hx || 0);
    const hipY = 21 + (pose.hy || 0);
    const torsoAngle = pose.ta == null ? -Math.PI / 2 : pose.ta;
    const chestX = hipX + Math.cos(torsoAngle) * 8;
    const chestY = hipY + Math.sin(torsoAngle) * 8;
    const headX = chestX + Math.cos(torsoAngle + (pose.ha || 0)) * 5.5;
    const headY = chestY + Math.sin(torsoAngle + (pose.ha || 0)) * 5.5;

    // Super-armor amber outline / halo when enemy.superArmor > 0 or pose.superArmor
    const hasSuperArmor = !!((pose && pose.superArmor) ||
                             (custom && custom.superArmor) ||
                             (custom && custom.__entity && custom.__entity.superArmor > 0));
    if (hasSuperArmor) {
      paint.px(ctx, Math.round(chestX) - 5, Math.round(chestY) - 5, 10, 1, '#ffbe00');
      paint.px(ctx, Math.round(chestX) - 6, Math.round(chestY) - 4, 1, 9, '#ffbe00');
      paint.px(ctx, Math.round(chestX) + 5, Math.round(chestY) - 4, 1, 9, '#ffbe00');
      paint.px(ctx, Math.round(chestX) - 5, Math.round(chestY) + 5, 10, 1, '#ffbe00');
    }

    // 1. Draw Tail / Scarf / Cape / Thruster according to Suit Style (skipped for fighter)
    drawSuitCape(ctx, hipX, hipY, pose.tail == null ? 2.9 : pose.tail, suit, theme);

    // 2. Back Arm
    const backArmCol1 = suit === 'fighter' ? skinToneD : theme.suitD;
    const backArmCol2 = suit === 'fighter' ? skinToneD : theme.suitD;
    const backArm = drawLimb(
      ctx,
      chestX - 1,
      chestY + 1,
      pose.armB[0],
      5,
      pose.armB[1],
      5,
      3,
      2,
      backArmCol1,
      backArmCol2,
      null
    );

    // 3. Back Leg
    const backLegThighCol = suit === 'fighter' ? clothingColorD : theme.suitD;
    const backLegCalfCol = suit === 'fighter' ? skinToneD : theme.suitD;
    const backLegJointCol = suit === 'fighter' ? clothingColorD : theme.secD;
    const backLeg = drawLimb(
      ctx,
      hipX - 1,
      hipY,
      pose.legB[0],
      6,
      pose.legB[1],
      6,
      4,
      3,
      backLegThighCol,
      backLegCalfCol,
      backLegJointCol
    );

    // 4. Back Blade / Hip Scabbard
    if (pose.blade !== 0 && !pose.bladeFront) {
      drawCustomBlade(ctx, backArm.x, backArm.y, pose.bladeA, pose.bladeLen || 15, theme);
    } else if (suit === 'ronin' || isKenjutsu) {
      drawHipScabbard(ctx, hipX, hipY, torsoAngle, theme, pose.glintT);
    } else if (pose.blade === 0) {
      // For unarmed martial arts styles, scabbard rests across back
      drawSheathedBlade(ctx, chestX, chestY, torsoAngle, theme);
    }

    // 5. Torso & Chest Armor based on Suit Style
    drawSuitTorso(ctx, hipX, hipY, chestX, chestY, suit, theme, custom);

    // 6. Front Leg
    const frontLegThighCol = suit === 'fighter' ? clothingColor : theme.suitL;
    const frontLegCalfCol = suit === 'fighter' ? skinTone : theme.suit;
    const frontLegJointCol = suit === 'fighter' ? clothingColorL : theme.metalD;
    const frontLeg = drawLimb(
      ctx,
      hipX + 1,
      hipY,
      pose.legF[0],
      6,
      pose.legF[1],
      6,
      4,
      3,
      frontLegThighCol,
      frontLegCalfCol,
      frontLegJointCol
    );
    if (suit !== 'fighter') {
      // Boot accent
      paint.px(ctx, Math.round(hipX + Math.cos(pose.legF[0]) * 5 + Math.cos(pose.legF[1]) * 5) - 1,
               Math.round(hipY + Math.sin(pose.legF[0]) * 5 + Math.sin(pose.legF[1]) * 5), 3, 2, theme.priD);
    } else {
      // Martial shorts hem highlight
      const kneeX = hipX + 1 + Math.cos(pose.legF[0]) * 5;
      const kneeY = hipY + Math.sin(pose.legF[0]) * 5;
      paint.px(ctx, Math.round(kneeX) - 2, Math.round(kneeY) - 1, 4, 1, clothingColorL);
    }

    // 7. Head & Visor based on Visor Style
    drawCustomHead(ctx, headX, headY, torsoAngle, visor, theme, custom);

    // 8. Front Arm
    const frontArmCol1 = suit === 'fighter' ? skinTone : theme.suit;
    const frontArmCol2 = suit === 'fighter' ? skinTone : theme.suitL;
    const frontArmJoint = suit === 'fighter' ? skinToneD : theme.sec;
    const frontArm = drawLimb(
      ctx,
      chestX + 1,
      chestY + 1,
      pose.armF[0],
      5,
      pose.armF[1],
      5,
      3,
      2,
      frontArmCol1,
      frontArmCol2,
      frontArmJoint
    );
    if (suit === 'fighter') {
      // Bicep definition highlight
      const bicepX = chestX + 1 + Math.cos(pose.armF[0]) * 2.5;
      const bicepY = chestY + 1 + Math.sin(pose.armF[0]) * 2.5;
      paint.px(ctx, Math.round(bicepX) - 1, Math.round(bicepY), 2, 1, skinToneL);
    }

    // 9. Gun
    if (pose.gun !== 0) {
      drawCustomGun(ctx, frontArm.x, frontArm.y, pose.gunA == null ? pose.armF[1] : pose.gunA, theme, pose);
    }

    // 10. Front Blade (if bladeFront)
    if (pose.bladeFront && pose.blade !== 0) {
      drawCustomBlade(ctx, frontArm.x, frontArm.y, pose.bladeA, pose.bladeLen || 15, theme);
      if (suit === 'ronin' || isKenjutsu) {
        drawHipScabbard(ctx, hipX, hipY, torsoAngle, theme, 0);
      }
    }

    // 11. Martial Gear Overlays (Wraps, Gorilla Gauntlets, Shin Thrusters, Master Sash, Gi Vest)
    drawMartialGear(ctx, custom, theme, {
      chestX, chestY, hipX, hipY, headX, headY,
      backArm, frontArm, backLeg, frontLeg, torsoAngle
    });
  }

  // Limb drawing helper using paint.limb
  function drawLimb(ctx, x, y, a1, len1, a2, len2, w1, w2, col1, col2, jointCol) {
    const p = NR.paint.limb(ctx, x, y, a1, len1, w1, col1);
    const m = NR.paint.limb(ctx, p.x, p.y, a2, len2, w2, col2);
    if (jointCol) {
      NR.paint.px(ctx, Math.round(m.x) - 2, Math.round(m.y) - 1, 4, 2, jointCol);
    }
    return { x: m.x, y: m.y, jx: p.x, jy: p.y };
  }

  // Martial Gear Overlays Routine
  function drawMartialGear(ctx, custom, theme, points) {
    const gear = custom.martialGear || 'wraps';
    const paint = NR.paint;
    if (!paint || gear === 'none') return;

    const { chestX, chestY, hipX, hipY, headX, headY, backArm, frontArm, backLeg, frontLeg } = points;

    if (gear === 'wraps') {
      // 'wraps': Neon/white forearm hand wraps and ankle bindings
      [backArm, frontArm].forEach((arm, idx) => {
        if (!arm) return;
        const colWrap = idx === 1 ? '#ffffff' : '#d5ddf0';
        paint.line(ctx, arm.jx * 0.35 + arm.x * 0.65, arm.jy * 0.35 + arm.y * 0.65, arm.x, arm.y, colWrap, 2);
        paint.px(ctx, Math.round(arm.x) - 1, Math.round(arm.y) - 1, 3, 2, colWrap);
        paint.px(ctx, Math.round(arm.x), Math.round(arm.y), 1, 1, theme.pri);
        paint.px(ctx, Math.round(arm.x) - 1, Math.round(arm.y) + 1, 1, 2, colWrap);
      });
      [backLeg, frontLeg].forEach((leg, idx) => {
        if (!leg) return;
        const colWrap = idx === 1 ? '#ffffff' : '#d5ddf0';
        paint.px(ctx, Math.round(leg.x) - 1, Math.round(leg.y) - 2, 3, 2, colWrap);
        paint.px(ctx, Math.round(leg.x), Math.round(leg.y) - 1, 1, 1, theme.pri);
      });
    } else if (gear === 'knuckles') {
      // 'knuckles': Heavy chrome/neon glowing gorilla gauntlets on both hands
      [backArm, frontArm].forEach((arm) => {
        if (!arm) return;
        const hx = Math.round(arm.x);
        const hy = Math.round(arm.y);
        paint.px(ctx, hx - 2, hy - 2, 5, 4, theme.metalL || '#ccd5eb');
        paint.px(ctx, hx - 1, hy - 1, 3, 2, theme.metalD || '#3a3f55');
        paint.px(ctx, hx - 2, hy - 1, 1, 1, theme.glowL || '#00f0ff');
        paint.px(ctx, hx, hy - 1, 1, 1, theme.glowL || '#00f0ff');
        paint.px(ctx, hx + 2, hy - 1, 1, 1, theme.glowL || '#00f0ff');
        paint.px(ctx, hx - 1, hy, 3, 1, theme.priL || '#ffffff');
      });
    } else if (gear === 'thrusters') {
      // 'thrusters': Sleek shin greaves with glowing heel thruster vents
      [backLeg, frontLeg].forEach((leg) => {
        if (!leg) return;
        const lx = Math.round(leg.x);
        const ly = Math.round(leg.y);
        paint.line(ctx, leg.jx * 0.3 + leg.x * 0.7, leg.jy * 0.3 + leg.y * 0.7, lx, ly - 1, theme.metalL || '#bcc7e0', 2);
        paint.px(ctx, lx, ly - 3, 1, 3, theme.pri);
        const heelX = lx - 2;
        const heelY = ly;
        paint.px(ctx, heelX - 1, heelY, 2, 2, '#14141d');
        paint.px(ctx, heelX - 3, heelY, 2, 1, theme.glowL || '#00f0ff');
        paint.px(ctx, heelX - 4, heelY, 1, 1, '#ffffff');
      });
    } else if (gear === 'sash') {
      // 'sash': Flowing master black belt & waist sash + dojo headband tails
      const hx = Math.round(hipX);
      const hy = Math.round(hipY);
      paint.px(ctx, hx - 4, hy - 1, 8, 2, '#0c0818');
      paint.px(ctx, hx - 1, hy - 1, 2, 2, theme.glowL || '#ffbe00');
      for (let o = 1; o <= 8; o++) {
        const wave = Math.sin(o * 0.7 + (NR.engine ? NR.engine.frames * 0.15 : 0)) * 1.5;
        const tx = hx - o * 1.1 + wave;
        const ty = hy + o * 1.2;
        paint.px(ctx, Math.round(tx), Math.round(ty), 2, 1, '#0c0818');
        if (o === 8) paint.px(ctx, Math.round(tx), Math.round(ty), 2, 1, theme.glowL || '#ffbe00');
      }
      const fHeadX = Math.round(headX);
      const fHeadY = Math.round(headY);
      paint.px(ctx, fHeadX - 4, fHeadY - 4, 8, 1, theme.priL || '#ffffff');
      paint.px(ctx, fHeadX - 1, fHeadY - 4, 2, 1, theme.sec);
      for (let o = 1; o <= 7; o++) {
        const wave = Math.sin(o * 0.8 + (NR.engine ? NR.engine.frames * 0.18 : 0)) * 1.2;
        const tx = fHeadX - 4 - o * 1.0 + wave;
        const ty = fHeadY - 3 + o * 0.4;
        paint.px(ctx, Math.round(tx), Math.round(ty), 1, 1, o % 2 === 0 ? (theme.priL || '#ffffff') : theme.sec);
      }
    } else if (gear === 'gi_vest') {
      // 'gi_vest': Sleeveless martial arts kimono vest over cyber suit
      const cx = Math.round(chestX);
      const cy = Math.round(chestY);
      const hx = Math.round(hipX);
      const hy = Math.round(hipY);
      paint.line(ctx, cx - 3, cy - 2, hx + 1, hy, '#f2effa', 2);
      paint.line(ctx, cx + 3, cy - 2, hx - 1, hy, '#ded8f0', 2);
      paint.px(ctx, cx - 3, cy - 1, 1, 4, theme.sec);
      paint.px(ctx, cx + 3, cy - 1, 1, 4, theme.sec);
      paint.px(ctx, hx - 4, hy - 1, 8, 2, '#18122c');
      paint.px(ctx, hx, hy - 1, 2, 2, theme.priL);
    }
  }

  function drawSheathedBlade(ctx, chestX, chestY, torsoAngle, theme) {
    const paint = NR.paint;
    if (!paint) return;
    const sx = Math.round(chestX);
    const sy = Math.round(chestY);
    const scabbardAngle = torsoAngle - 0.7;
    const len = 14;
    for (let i = -4; i < len; i++) {
      const bx = sx + Math.cos(scabbardAngle) * i;
      const by = sy + Math.sin(scabbardAngle) * i;
      if (i < 0) {
        paint.px(ctx, Math.round(bx), Math.round(by), 1, 1, i === -1 ? theme.glowL : theme.metalL);
      } else {
        paint.px(ctx, Math.round(bx), Math.round(by), 1, 1, i % 3 === 0 ? theme.pri : '#110d1c');
      }
    }
  }

  function drawHipScabbard(ctx, hipX, hipY, torsoAngle, theme, glintT) {
    const paint = NR.paint;
    if (!paint) return;
    const sx = Math.round(hipX);
    const sy = Math.round(hipY);
    const scabbardAngle = torsoAngle + 1.25;
    const len = 14;
    for (let i = -2; i < len; i++) {
      const bx = sx + Math.cos(scabbardAngle) * i;
      const by = sy + Math.sin(scabbardAngle) * i;
      if (i < 0) {
        paint.px(ctx, Math.round(bx), Math.round(by), 1, 1, '#ffbe00'); // Golden Tsuba
      } else {
        paint.px(ctx, Math.round(bx), Math.round(by), 1, 1, i % 3 === 0 ? (theme.pri || '#ff2a4b') : '#150d18');
      }
    }
    // Golden Tsuba crossguard at waist level
    paint.px(ctx, sx - 1, sy - 1, 2, 3, '#ffbe00');

    // Scabbard blade glint starburst node when glintT > 0
    if (glintT) {
      paint.px(ctx, sx - 1, sy - 1, 3, 3, '#ffffff');
      paint.px(ctx, sx - 2, sy, 5, 1, theme.pri || '#ff2a4b');
      paint.px(ctx, sx, sy - 2, 1, 5, theme.pri || '#ff2a4b');
      paint.px(ctx, sx, sy, 1, 1, '#ffffff');
    }
  }

  customModel.renderPose = renderCustomOperativePose;
  customModel.drawMartialGear = drawMartialGear;
  customModel.drawHipScabbard = drawHipScabbard;
  customModel.getColorTheme = getColorTheme;

  // Smooth Procedural Limb Interpolation Helpers
  function lerpVal(a, b, t) {
    if (a == null && b == null) return 0;
    if (a == null) return b;
    if (b == null) return a;
    return a + (b - a) * t;
  }

  function lerpAngle(a, b, t) {
    if (a == null && b == null) return 0;
    if (a == null) return b;
    if (b == null) return a;
    let diff = (b - a) % (Math.PI * 2);
    if (diff < -Math.PI) diff += Math.PI * 2;
    if (diff > Math.PI) diff -= Math.PI * 2;
    return a + diff * t;
  }

  function getInterpolatedAttackPose(anim, at, dur) {
    const poses = NR.art && NR.art.player && NR.art.player.pose;
    if (!poses) return null;
    const frames = poses[anim] || poses.attack || poses.idle;
    if (!frames || !frames.length) return null;
    if (frames.length === 1) return frames[0];

    dur = Math.max(1, dur || 12);
    const progress = Math.max(0, Math.min(1, (at || 0) / dur));

    let pA, pB, weight;

    if (progress < 0.25) {
      // Windup (0.0 -> 0.25): Smooth preparation
      const localT = progress / 0.25;
      weight = localT * localT;
      pA = frames[0];
      pB = frames[1] || frames[0];
    } else if (progress < 0.6) {
      // Strike extension (0.25 -> 0.6): Snappy ease-out cubic extension
      const localT = (progress - 0.25) / 0.35;
      weight = 1 - Math.pow(1 - localT, 3);
      pA = frames[1] || frames[0];
      pB = frames[2] || frames[1] || frames[0];
    } else {
      // Follow-through & recovery (0.6 -> 1.0): Smooth follow-through easing back
      const localT = (progress - 0.6) / 0.4;
      weight = 1 - Math.pow(1 - localT, 3);
      pA = frames[2] || frames[1] || frames[0];
      pB = frames[3] || frames[0];
    }

    const interpPose = {
      hx: lerpVal(pA.hx, pB.hx, weight),
      hy: lerpVal(pA.hy, pB.hy, weight),
      ta: lerpAngle(pA.ta, pB.ta, weight),
      ha: lerpAngle(pA.ha, pB.ha, weight),
      tail: lerpVal(pA.tail, pB.tail, weight),
      armF: [
        lerpAngle(pA.armF ? pA.armF[0] : 0, pB.armF ? pB.armF[0] : 0, weight),
        lerpAngle(pA.armF ? pA.armF[1] : 0, pB.armF ? pB.armF[1] : 0, weight)
      ],
      armB: [
        lerpAngle(pA.armB ? pA.armB[0] : 0, pB.armB ? pB.armB[0] : 0, weight),
        lerpAngle(pA.armB ? pA.armB[1] : 0, pB.armB ? pB.armB[1] : 0, weight)
      ],
      legF: [
        lerpAngle(pA.legF ? pA.legF[0] : 0, pB.legF ? pB.legF[0] : 0, weight),
        lerpAngle(pA.legF ? pA.legF[1] : 0, pB.legF ? pB.legF[1] : 0, weight)
      ],
      legB: [
        lerpAngle(pA.legB ? pA.legB[0] : 0, pB.legB ? pB.legB[0] : 0, weight),
        lerpAngle(pA.legB ? pA.legB[1] : 0, pB.legB ? pB.legB[1] : 0, weight)
      ],
      bladeA: lerpAngle(pA.bladeA, pB.bladeA, weight),
      bladeLen: lerpVal(pA.bladeLen || 14, pB.bladeLen || 14, weight),
      bladeFront: weight > 0.5 ? pB.bladeFront : pA.bladeFront,
      blade: weight > 0.5 ? pB.blade : pA.blade,
      gun: 0
    };

    if (NR.anatomy && typeof NR.anatomy.calculateKineticChain === 'function') {
      return NR.anatomy.calculateKineticChain(interpPose, { at, dur, progress, anim });
    }
    return interpPose;
  }

  customModel.getInterpolatedPose = getInterpolatedAttackPose;

  // Suit Cape / Scarf / Thruster
  function drawSuitCape(ctx, rx, ry, angle, suit, theme) {
    if (suit === 'fighter') return;
    const paint = NR.paint;
    if (suit === 'ninja') {
      // Long flowing shinobi scarf trailing behind
      for (let o = 0; o < 14; o++) {
        const wave = Math.sin(o * 0.5) * 1.5;
        const sx = rx + Math.cos(angle) * o * 1.1 + wave;
        const sy = ry + Math.sin(angle) * o * 0.95;
        const w = o > 10 ? 2 : o > 6 ? 3 : 4;
        paint.px(ctx, Math.round(sx - w / 2), Math.round(sy), w, 1, o > 9 ? theme.pri : theme.priD);
      }
      paint.px(ctx, Math.round(rx + Math.cos(angle) * 13), Math.round(ry + Math.sin(angle) * 11), 2, 2, theme.priL);
    } else if (suit === 'exo') {
      // Reinforced thruster capacitor fin with exhaust vent
      for (let o = 0; o < 8; o++) {
        const sx = rx + Math.cos(angle) * o * 0.9;
        const sy = ry + Math.sin(angle) * o * 0.8;
        paint.px(ctx, Math.round(sx - 2), Math.round(sy), 4, 1, theme.metalD);
      }
      paint.px(ctx, Math.round(rx + Math.cos(angle) * 6) - 1, Math.round(ry + Math.sin(angle) * 5), 3, 2, theme.glowL);
    } else if (suit === 'ronin' || suit === 'cyber_ronin') {
      // Windswept tactical haori coat tail / cyber-trenchcoat tail
      for (let o = 0; o < 12; o++) {
        const wave = Math.sin(o * 0.45 + ((NR.engine && NR.engine.frames) ? NR.engine.frames * 0.12 : 0)) * 1.5;
        const sx = rx + Math.cos(angle) * o * 0.95 + wave;
        const sy = ry + Math.sin(angle) * o * 0.88;
        const w = o > 8 ? 3 : o > 4 ? 4 : 5;
        paint.px(ctx, Math.round(sx - w / 2), Math.round(sy), w, 1, o % 2 === 0 ? theme.suitL : theme.suitD);
        if (o === 3 || o === 7 || o === 11) {
          paint.px(ctx, Math.round(sx + w / 2 - 1), Math.round(sy), 1, 1, suit === 'cyber_ronin' ? '#00f0ff' : (theme.pri || '#ff2a4b'));
        }
      }
    } else {
      // Classic Operative trenchcoat tail
      for (let o = 0; o < 11; o++) {
        const sx = rx + Math.cos(angle) * o * 0.95;
        const sy = ry + Math.sin(angle) * o * 0.85;
        const w = o > 7 ? 2 : o > 4 ? 3 : 4;
        paint.px(ctx, Math.round(sx - w / 2), Math.round(sy), w, 1, o > 6 ? theme.suitD : theme.suit);
      }
      // Neon trim along coat tail edge
      paint.px(ctx, Math.round(rx + Math.cos(angle) * 3), Math.round(ry + Math.sin(angle) * 2.6), 1, 3, theme.secL);
      paint.px(ctx, Math.round(rx + Math.cos(angle) * 10) - 1, Math.round(ry + Math.sin(angle) * 8.5), 2, 1, theme.sec);
    }
  }

  // Suit Torso & Armor Plates
  function drawSuitTorso(ctx, rx, ry, ax, ay, suit, theme, custom) {
    const paint = NR.paint;
    const steps = 9;

    if (suit === 'fighter') {
      const skin = (custom && custom.skinTone) || '#e4b467';
      const skinL = adjustColor(skin, 0.22);
      const skinD = adjustColor(skin, -0.28);
      const skinX = adjustColor(skin, -0.45);
      const shorts = (custom && custom.clothingColor) || '#614931';
      const shortsL = adjustColor(shorts, 0.25);
      const shortsD = adjustColor(shorts, -0.3);

      // 1. Athletic bare skin torso base
      for (let c = 0; c <= steps; c++) {
        const l = c / steps;
        const ux = rx + (ax - rx) * l;
        const uy = ry + (ay - ry) * l;
        const f = 2.8 + l * 1.5;
        paint.px(ctx, Math.round(ux - f), Math.round(uy), Math.round(f * 2), 1, c > 4 ? skin : skinD);
        paint.px(ctx, Math.round(ux - f), Math.round(uy), 1, 1, skinD);
        paint.px(ctx, Math.round(ux + f - 1), Math.round(uy), 1, 1, skinL);
      }

      // 2. Athletic bare chest pectoral definition
      paint.px(ctx, Math.round(ax - 3), Math.round(ay + 1), 6, 1, skinD);
      paint.px(ctx, Math.round(ax), Math.round(ay - 1), 1, 3, skinD);
      paint.px(ctx, Math.round(ax - 2), Math.round(ay), 2, 1, skinL);
      paint.px(ctx, Math.round(ax + 1), Math.round(ay), 2, 1, skinL);

      // 3. Six-pack abdominal shading
      paint.line(ctx, ax, ay + 2, rx, ry - 1, skinD, 1);
      // Three pairs of abdominal blocks (upper, mid, lower abs)
      paint.px(ctx, Math.round(ax - 2), Math.round(ay + 3), 4, 1, skinD);
      paint.px(ctx, Math.round(ax - 2), Math.round(ay + 5), 4, 1, skinD);
      paint.px(ctx, Math.round(rx - 2), Math.round(ry - 2), 4, 1, skinD);
      // Ab muscle highlights
      paint.px(ctx, Math.round(ax + 1), Math.round(ay + 2), 1, 1, skinL);
      paint.px(ctx, Math.round(ax + 1), Math.round(ay + 4), 1, 1, skinL);
      paint.px(ctx, Math.round(rx + 1), Math.round(ry - 3), 1, 1, skinL);

      // 4. Martial shorts waistband at hips
      paint.px(ctx, Math.round(rx - 4), Math.round(ry - 1), 8, 3, shortsD);
      paint.px(ctx, Math.round(rx - 3), Math.round(ry - 1), 6, 2, shorts);
      paint.px(ctx, Math.round(rx - 3), Math.round(ry - 1), 6, 1, shortsL);
      // Drawstring knot
      paint.px(ctx, Math.round(rx), Math.round(ry), 2, 2, '#ffffff');
      paint.px(ctx, Math.round(rx + 1), Math.round(ry + 1), 1, 2, '#d0d8e8');
      return;
    }

    for (let c = 0; c <= steps; c++) {
      const l = c / steps;
      const ux = rx + (ax - rx) * l;
      const uy = ry + (ay - ry) * l;
      const f = 3 + l * 1.6;
      paint.px(ctx, Math.round(ux - f), Math.round(uy), Math.round(f * 2), 1, c > 5 ? theme.suit : theme.suitD);
    }

    if (suit === 'exo') {
      // Heavy armored cyber chassis with glowing arc reactor core
      paint.px(ctx, Math.round(ax) - 4, Math.round(ay), 8, 2, theme.metal);
      paint.line(ctx, rx + 2, ry - 1, ax + 3, ay + 1, theme.metalS, 1);
      // Center reactor
      paint.px(ctx, Math.round(ax), Math.round(ay) + 1, 2, 2, theme.glowL);
      paint.px(ctx, Math.round(ax) - 1, Math.round(ay) + 1, 4, 1, theme.glow);
      // Shoulder pauldron
      paint.px(ctx, Math.round(ax) - 5, Math.round(ay) - 2, 4, 3, theme.metalL);
      paint.px(ctx, Math.round(ax) + 2, Math.round(ay) - 2, 4, 3, theme.metalL);
      paint.px(ctx, Math.round(ax) - 4, Math.round(ay) - 1, 2, 1, theme.sec);
    } else if (suit === 'ronin') {
      // Segmented samurai chest dō with laced ribs
      paint.px(ctx, Math.round(ax) - 3, Math.round(ay), 6, 1, theme.suitL);
      paint.line(ctx, rx + 3, ry - 1, ax + 3, ay + 1, theme.priD, 1);
      paint.line(ctx, rx - 3, ry - 1, ax - 3, ay + 1, theme.pri, 1);
      // Sode shoulder armor
      paint.px(ctx, Math.round(ax) + 2, Math.round(ay) - 1, 3, 4, theme.suitL);
      paint.px(ctx, Math.round(ax) + 4, Math.round(ay) - 1, 1, 4, theme.sec);
    } else if (suit === 'ninja') {
      // Athletic stealth wrap with cross straps
      paint.px(ctx, Math.round(ax) - 3, Math.round(ay), 6, 1, theme.suitL);
      paint.line(ctx, rx + 2, ry, ax - 2, ay + 2, theme.secD, 1);
      paint.line(ctx, rx - 2, ry, ax + 2, ay + 2, theme.priD, 1);
      paint.px(ctx, Math.round(ax) + 1, Math.round(ay) + 1, 1, 2, theme.priL);
    } else {
      // Operative trenchcoat torso with dual glowing lapels
      paint.px(ctx, Math.round(ax) - 3, Math.round(ay), 6, 1, theme.suitL);
      paint.line(ctx, rx + 3, ry - 1, ax + 3, ay + 1, theme.priD, 1);
      paint.px(ctx, Math.round(ax) + 2, Math.round(ay) + 1, 1, 2, theme.pri);
      paint.line(ctx, rx - 3, ry - 1, ax - 3, ay + 1, theme.secD, 1);
      paint.px(ctx, Math.round(rx) - 4, Math.round(ry) - 1, 8, 2, theme.suitD);
    }
  }

  // Head & Visor Rendering Routine
  function drawCustomHead(ctx, rx, ry, angle, visor, theme, custom) {
    const paint = NR.paint;
    const sx = Math.round(rx);
    const sy = Math.round(ry);

    if (visor === 'fighter') {
      const skin = (custom && custom.skinTone) || '#e4b467';
      const skinL = adjustColor(skin, 0.22);
      const skinD = adjustColor(skin, -0.28);
      const skinX = adjustColor(skin, -0.45);
      const hair = (custom && custom.hairColor) || '#3a312d';
      const hairL = adjustColor(hair, 0.3);
      const hairD = adjustColor(hair, -0.35);
      const eye = (custom && custom.eyeColor) || '#748603';
      const style = (custom && custom.hairStyle) || 'tousled';

      // 1. Neck
      paint.px(ctx, sx - 2, sy + 3, 4, 3, skinD);

      // 2. Base Cranium & Face
      // Skull base
      paint.circle(ctx, sx - 1, sy - 1, 4, skinD);
      paint.circle(ctx, sx, sy - 1, 4, skin);
      // Jaw & Chin contour
      paint.px(ctx, sx - 2, sy + 2, 5, 2, skin);
      paint.px(ctx, sx - 1, sy + 3, 3, 1, skin);
      paint.px(ctx, sx - 3, sy + 2, 1, 2, skinD); // back jaw shadow
      // Ear on back side
      paint.px(ctx, sx - 4, sy - 1, 2, 3, skinD);
      paint.px(ctx, sx - 4, sy, 1, 1, skin);
      // Nose bridge & contour
      paint.px(ctx, sx + 3, sy, 1, 2, skin);
      paint.px(ctx, sx + 4, sy + 1, 1, 1, skinL);
      paint.px(ctx, sx + 3, sy + 1, 1, 1, skinD); // nostril shadow
      // Lip / mouth line
      paint.px(ctx, sx + 1, sy + 3, 2, 1, skinX);

      // 3. Expressive Martial Eyes (green iris, dark pupil, white reflection)
      // Eyebrow
      paint.px(ctx, sx, sy - 2, 4, 1, hairD);
      paint.px(ctx, sx + 2, sy - 3, 2, 1, hairD);
      // Eye socket shadow
      paint.px(ctx, sx + 1, sy - 1, 3, 2, skinD);
      // Sclera (white)
      paint.px(ctx, sx + 1, sy - 1, 3, 2, '#ffffff');
      // Iris (#748603 / eyeColor)
      paint.px(ctx, sx + 2, sy - 1, 2, 2, eye);
      // Pupil (dark)
      paint.px(ctx, sx + 2, sy - 1, 1, 2, '#151519');
      // Specular glint (white reflection)
      paint.px(ctx, sx + 3, sy - 1, 1, 1, '#ffffff');

      // 4. Hair Styles
      if (style === 'tousled') {
        // Reference martial fighter tousled / spiky hair
        paint.px(ctx, sx - 5, sy - 5, 7, 5, hairD);
        paint.px(ctx, sx - 4, sy - 6, 6, 4, hair);
        // Spikes angled up and back
        paint.px(ctx, sx - 6, sy - 4, 2, 3, hairD);
        paint.px(ctx, sx - 5, sy - 7, 3, 2, hair);
        paint.px(ctx, sx - 4, sy - 8, 2, 2, hairL);
        paint.px(ctx, sx - 2, sy - 8, 3, 3, hair);
        paint.px(ctx, sx - 1, sy - 9, 2, 2, hairL);
        paint.px(ctx, sx + 1, sy - 7, 3, 2, hair);
        paint.px(ctx, sx + 2, sy - 8, 2, 2, hairL);
        // Sideburns
        paint.px(ctx, sx - 3, sy - 2, 2, 3, hairD);
        // Forehead bangs / fringe
        paint.px(ctx, sx - 1, sy - 3, 2, 2, hair);
        paint.px(ctx, sx + 1, sy - 3, 3, 2, hair);
        paint.px(ctx, sx + 2, sy - 2, 2, 2, hairD);
        paint.px(ctx, sx + 3, sy - 1, 1, 1, hair);
      } else if (style === 'spiky') {
        // Anime martial spiky hair
        paint.px(ctx, sx - 4, sy - 5, 6, 4, hairD);
        paint.px(ctx, sx - 5, sy - 7, 2, 3, hair);
        paint.px(ctx, sx - 6, sy - 9, 2, 3, hairL);
        paint.px(ctx, sx - 3, sy - 8, 2, 4, hair);
        paint.px(ctx, sx - 2, sy - 10, 2, 3, hairL);
        paint.px(ctx, sx, sy - 8, 2, 4, hair);
        paint.px(ctx, sx + 1, sy - 10, 2, 3, hairL);
        paint.px(ctx, sx + 3, sy - 7, 2, 3, hair);
        paint.px(ctx, sx + 4, sy - 8, 2, 2, hairL);
        paint.px(ctx, sx - 1, sy - 3, 4, 1, hairD);
      } else if (style === 'ponytail') {
        // Pulled back into high ponytail
        paint.px(ctx, sx - 5, sy - 5, 8, 4, hair);
        paint.px(ctx, sx - 4, sy - 6, 6, 2, hairL);
        paint.px(ctx, sx - 6, sy - 4, 2, 2, (custom && custom.primaryColor) || '#ff007f');
        paint.px(ctx, sx - 8, sy - 5, 2, 3, hair);
        paint.px(ctx, sx - 9, sy - 3, 2, 3, hairD);
        paint.px(ctx, sx - 10, sy - 1, 2, 3, hairD);
        paint.px(ctx, sx - 8, sy - 4, 1, 2, hairL);
        paint.px(ctx, sx, sy - 3, 3, 1, hairD);
      } else if (style === 'crew') {
        // Clean buzz / crew cut
        paint.px(ctx, sx - 4, sy - 5, 7, 4, hair);
        paint.px(ctx, sx - 3, sy - 6, 5, 2, hairL);
        paint.px(ctx, sx - 5, sy - 4, 1, 3, hairD);
        paint.px(ctx, sx + 2, sy - 3, 2, 1, hairD);
      } else if (style === 'bald') {
        // Clean shaven scalp
        paint.px(ctx, sx - 2, sy - 5, 4, 1, skinL);
        paint.px(ctx, sx - 4, sy - 3, 1, 2, skinD);
      }
      return;
    }

    // Base Skull / Helm
    paint.circle(ctx, sx, sy, 5, theme.suitD);
    paint.px(ctx, sx - 5, sy - 2, 10, 6, theme.suitD);
    paint.circle(ctx, sx, sy - 1, 4, theme.suit);
    paint.px(ctx, sx - 6, sy - 3, 3, 6, theme.suitD);
    paint.px(ctx, sx - 7, sy + 1, 2, 3, theme.suitD);
    paint.px(ctx, sx + 2, sy - 4, 4, 3, theme.suitD);
    paint.px(ctx, sx, sy - 1, 5, 4, theme.ink);

    switch (visor) {
      case 'oni':
        // Menacing Cyber Demon Oni Mask
        // Armored Oni jaw guard + fangs
        paint.px(ctx, sx - 1, sy + 2, 6, 2, theme.metalD || '#3d4460');
        paint.px(ctx, sx + 1, sy + 2, 1, 2, theme.secL || '#ffffff');
        paint.px(ctx, sx + 3, sy + 2, 1, 2, theme.secL || '#ffffff');
        paint.px(ctx, sx + 2, sy + 3, 1, 1, theme.secD || '#886600');
        // Piercing crimson (#ff2a4b) or amber (#ffbe00) optic slits
        const oniOpticCol = ((custom && custom.primaryColor) === '#ffbe00' || theme.glow === '#ffbe00')
          ? '#ffbe00'
          : (theme.glow || '#ff2a4b');
        const oniOpticGlow = oniOpticCol === '#ffbe00' ? '#ffea77' : (theme.glowL || '#ff7085');
        paint.px(ctx, sx + 1, sy, 2, 1, oniOpticCol);
        paint.px(ctx, sx + 3, sy - 1, 2, 1, oniOpticCol);
        paint.px(ctx, sx + 2, sy, 1, 1, oniOpticGlow);
        paint.px(ctx, sx + 4, sy - 1, 1, 1, '#ffffff');
        // Forehead crest / cyber horns
        paint.px(ctx, sx - 1, sy - 5, 2, 2, theme.metalL || '#b9c2dd');
        paint.px(ctx, sx + 2, sy - 5, 2, 2, theme.metalL || '#b9c2dd');
        paint.px(ctx, sx - 2, sy - 6, 1, 2, theme.sec || '#ffbe00');
        paint.px(ctx, sx + 4, sy - 6, 1, 2, theme.sec || '#ffbe00');
        break;

      case 'goggles':
        // Dual Tactical Night-Vision Optic Lenses
        paint.px(ctx, sx - 1, sy - 2, 6, 4, theme.metalD);
        // Left lens ring & core
        paint.px(ctx, sx, sy - 1, 2, 2, theme.sec);
        paint.px(ctx, sx, sy - 1, 1, 1, theme.priL);
        // Right lens ring & core
        paint.px(ctx, sx + 3, sy - 1, 2, 2, theme.sec);
        paint.px(ctx, sx + 3, sy - 1, 1, 1, theme.priL);
        // Side head strap
        paint.px(ctx, sx - 5, sy - 1, 5, 1, theme.secD);
        break;

      case 'hood':
        // Deep Shadowed Assassin Cowl / Hood
        paint.px(ctx, sx - 6, sy - 5, 12, 3, theme.suitD);
        paint.px(ctx, sx - 7, sy - 3, 3, 7, theme.suitD);
        paint.px(ctx, sx + 2, sy - 4, 4, 2, theme.suitL);
        // Shadow face void
        paint.px(ctx, sx - 1, sy - 2, 6, 5, '#04020a');
        // Twin stealth pinpoint optics
        paint.px(ctx, sx + 1, sy, 1, 1, theme.glowL);
        paint.px(ctx, sx + 3, sy, 1, 1, theme.glowL);
        break;

      case 'cyber_eye':
        // Asymmetric Cyborg Ocular Camera Implant
        paint.px(ctx, sx - 2, sy - 2, 5, 4, theme.metalD);
        // Big primary cyber optic
        paint.px(ctx, sx + 1, sy - 1, 3, 3, theme.pri);
        paint.px(ctx, sx + 2, sy, 1, 1, theme.glowL);
        // Reticle target dot
        paint.px(ctx, sx + 4, sy - 1, 1, 1, theme.secL);
        // Neural wiring across temple
        paint.px(ctx, sx - 4, sy - 2, 3, 1, theme.priD);
        paint.px(ctx, sx - 5, sy - 1, 2, 1, theme.secD);
        break;

      case 'visor':
      default:
        // High-Tech Cyber Visor Slit
        paint.px(ctx, sx + 1, sy, 3, 1, theme.pri);
        paint.px(ctx, sx + 3, sy, 1, 1, theme.priL);
        paint.px(ctx, sx + 4, sy - 2, 1, 3, theme.priD);
        // Sensor dot above visor
        paint.px(ctx, sx + 2, sy - 2, 1, 1, theme.secL);
        // Ear antenna
        paint.px(ctx, sx - 4, sy - 4, 1, 3, theme.metalL);
        break;
    }

    paint.px(ctx, sx - 3, sy + 4, 7, 2, theme.suit);
    paint.px(ctx, sx - 6, sy + 5, 4, 2, theme.suitD);
  }

  // Custom Blade Rendering (15px high-frequency plasma katana)
  function drawCustomBlade(ctx, rx, ry, angle, length, theme) {
    const paint = NR.paint;
    length = length || 15;
    const endX = rx + Math.cos(angle) * length;
    const endY = ry + Math.sin(angle) * length;

    // Glowing energy trail & blade corona: white core #ffffff with crimson #ff2a4b or magenta #ff2fa9 edge
    const coronaCol = theme.pri || '#ff2a4b';
    const coronaGlow = theme.glow || '#ff007f';
    const coronaDark = theme.priD || '#770014';

    paint.line(ctx, rx, ry, endX, endY, coronaDark, 5);
    paint.line(ctx, rx, ry, endX, endY, coronaGlow, 4);
    paint.line(ctx, rx + Math.cos(angle) * 1.5, ry + Math.sin(angle) * 1.5, endX, endY, coronaCol, 3);
    paint.line(ctx, rx + Math.cos(angle) * 2.5, ry + Math.sin(angle) * 2.5, endX, endY, '#ffffff', 2);
    paint.line(ctx, rx + Math.cos(angle) * 3.5, ry + Math.sin(angle) * 3.5, endX, endY, '#ffffff', 1);

    // Blade Tsuka Hilt & Golden Tsuba Crossguard at waist/hilt level
    paint.line(ctx, rx - Math.cos(angle) * 3, ry - Math.sin(angle) * 3, rx, ry, '#1c1730', 3);
    paint.line(
      ctx,
      rx + Math.cos(angle + 1.57) * 2.5,
      ry + Math.sin(angle + 1.57) * 2.5,
      rx - Math.cos(angle + 1.57) * 2.5,
      ry - Math.sin(angle + 1.57) * 2.5,
      '#ffbe00', // Golden Tsuba
      1
    );
  }

  // Custom Gun Rendering
  function drawCustomGun(ctx, rx, ry, angle, theme, gunTypeOrPose) {
    const paint = NR.paint;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const gunType = typeof gunTypeOrPose === 'string'
      ? gunTypeOrPose
      : ((gunTypeOrPose && gunTypeOrPose.gunType) || (gunTypeOrPose && typeof gunTypeOrPose === 'object' && gunTypeOrPose.gunType) || 'pistol');

    if (gunType === 'rocket') {
      // Heavy launcher barrel/tube (12px length, 4px width)
      paint.line(ctx, rx - cos * 2, ry - sin * 2, rx + cos * 10, ry + sin * 10, theme.metalS, 4);
      paint.line(ctx, rx, ry, rx + cos * 10, ry + sin * 10, theme.metalD, 2);
      // Secondary energy exhaust / muzzle
      paint.px(ctx, Math.round(rx + cos * 10.5) - 1, Math.round(ry + sin * 10.5) - 1, 3, 3, theme.sec);
      // Heavy chassis grip / stock
      paint.line(
        ctx,
        rx - cos * 2 + sin * 1.5,
        ry - sin * 2 - cos * 1.5,
        rx - cos * 2 + sin * 4.5,
        ry - sin * 2 - cos * 4.5,
        theme.metalS,
        3
      );
    } else if (gunType === 'laser' || gunType === 'shotgun') {
      // Elongated tactical barrel (9px length)
      paint.line(ctx, rx - cos, ry - sin, rx + cos * 8, ry + sin * 8, theme.metalS, 3);
      paint.line(ctx, rx + cos, ry + sin, rx + cos * 8, ry + sin * 8, theme.metalD, 1);
      // Secondary tactical energy sight / muzzle
      paint.px(ctx, Math.round(rx + cos * 8.5) - 1, Math.round(ry + sin * 8.5) - 1, 2, 2, theme.sec);
      paint.line(
        ctx,
        rx - cos * 1.5 + sin * 1,
        ry - sin * 1.5 - cos * 1,
        rx - cos * 1.5 + sin * 3.5,
        ry - sin * 1.5 - cos * 3.5,
        theme.metalS,
        2
      );
    } else {
      // Standard compact sidearm (pistol)
      paint.line(ctx, rx - cos, ry - sin, rx + cos * 6, ry + sin * 6, theme.metalS, 3);
      paint.line(ctx, rx + cos, ry + sin, rx + cos * 6, ry + sin * 6, theme.metalD, 1);
      // Secondary energy muzzle
      paint.px(ctx, Math.round(rx + cos * 6.5) - 1, Math.round(ry + sin * 6.5) - 1, 2, 2, theme.sec);
      paint.line(
        ctx,
        rx - cos * 1.5 + sin * 1,
        ry - sin * 1.5 - cos * 1,
        rx - cos * 1.5 + sin * 3.5,
        ry - sin * 1.5 - cos * 3.5,
        theme.metalS,
        2
      );
    }
  }

  // Hook into e.Player
  function hookPlayer() {
    if (!NR.Player) return;

    const OriginalPlayer = NR.Player;

    // Wrap constructor so custom attributes apply immediately upon instantiation
    function CustomPlayer(x, y) {
      OriginalPlayer.call(this, x, y);
      customModel.applyToPlayer(this);
    }
    CustomPlayer.prototype = OriginalPlayer.prototype;
    for (let key of Object.getOwnPropertyNames(OriginalPlayer)) {
      if (key !== 'prototype' && key !== 'name' && key !== 'length') {
        CustomPlayer[key] = OriginalPlayer[key];
      }
    }
    NR.Player = CustomPlayer;

    // Enhance prototype
    const origReset = OriginalPlayer.prototype.reset;
    OriginalPlayer.prototype.reset = function (x, y) {
      origReset.call(this, x, y);
      customModel.applyToPlayer(this);
    };

    const origMelee = OriginalPlayer.prototype.melee;
    OriginalPlayer.prototype.melee = function (atk) {
      const bonusReach = (this.stats && this.stats.bladeReach) || 0;
      if (bonusReach > 0 && atk) {
        // Clone attack object with extended reach
        const modifiedAtk = Object.assign({}, atk, {
          reach: (atk.reach || 26) + bonusReach
        });
        return origMelee.call(this, modifiedAtk);
      }
      return origMelee.call(this, atk);
    };

    const origDraw = OriginalPlayer.prototype.draw;
    OriginalPlayer.prototype.draw = function (ctx, camX, camY) {
      const custom = this.custom || customModel.data;
      const colors = getColorTheme(custom.primaryColor, custom.secondaryColor, custom.glowColor, custom.suit);

      // Emit Aura particles during movement, dash, or attack
      if (custom.aura && custom.aura !== 'none') {
        const isDashing = this.dodgeT > 0;
        const isAttacking = this.state === 'attack';
        const isMoving = Math.abs(this.vx) > 0.8 || Math.abs(this.vy) > 0.8;

        if (isDashing) {
          customModel.aurasSystem.emit(this.x + this.w / 2, this.y + this.h / 2, custom.aura, colors, this.vx, this.vy, 3);
        } else if (isAttacking) {
          customModel.aurasSystem.emit(this.x + this.w / 2 + this.face * 12, this.y + this.h / 2, custom.aura, colors, this.vx, this.vy, 2);
        } else if (isMoving) {
          if (NR.engine && NR.engine.frames % 3 === 0) {
            customModel.aurasSystem.emit(this.x + this.w / 2, this.y + this.h - 4, custom.aura, colors, this.vx, this.vy, 1);
          }
        } else {
          // Subtle idle aura
          if (NR.engine && NR.engine.frames % 14 === 0) {
            customModel.aurasSystem.emit(this.x + this.w / 2, this.y + this.h / 2, custom.aura, colors, 0, -0.4, 1);
          }
        }
      }

      // Update & render aura particles behind player
      customModel.aurasSystem.update();
      customModel.aurasSystem.draw(ctx, camX, camY);

      // Render player: Smooth procedural limb interpolation during attacks, baked sprites otherwise
      let drewInterpolated = false;
      if (this.state === 'attack' && this.atk) {
        const animName = (this.atk && this.atk.anim) || this.anim || 'attack';
        const dur = (this.atk && this.atk.dur) || 12;
        const screenX = Math.round(this.x + this.w / 2 - camX);
        const screenY = Math.round(this.y + this.h - camY);

        const actMoveId = (this.atk && (this.atk.actPoseMove || this.atk.moveId)) ||
          (NR.actPoses && typeof NR.actPoses.mapAttackToMoveId === 'function' && NR.actPoses.mapAttackToMoveId(this.atk));

        if (actMoveId && NR.actPoses && NR.skeleton && typeof NR.skeleton.renderSteppedPose === 'function') {
          drewInterpolated = true;

          ctx.save();
          if (this.iframe > 0 && !this.dead && Math.floor(((NR.engine && NR.engine.frames) || 0) / 3) % 2) {
            ctx.globalAlpha = 0.42;
          }

          const skelPal = {
            coat: colors.pri || '#00f0ff',
            coatL: colors.priL || '#80f7ff',
            coatD: colors.priD || '#0088aa',
            hair: colors.sec || '#ff007f',
            hairL: colors.secL || '#ff66b2',
            hairD: colors.secD || '#aa0055',
            skin: custom.skinTone || '#ffe0bd',
            skinL: colors.skinL || '#ffffff',
            skinD: colors.skinD || '#d4a373',
            blade: colors.pri || '#00f0ff',
            bladeL: '#ffffff',
            bladeD: colors.priD || '#0088aa',
            metal: colors.metal || '#708090',
            metalL: colors.metalL || '#a0b0c0',
            metalD: colors.metalD || '#405060',
            ink: colors.ink || '#07040f',
            wht: '#ffffff'
          };

          if (this.flashT > 0) {
            for (const k in skelPal) skelPal[k] = '#ffffff';
          }

          const evaluated = NR.actPoses.evaluatePose(actMoveId, this.at || 0, dur, { holdTicks: 5 });
          this.current3DPose = evaluated;

          NR.skeleton.renderSteppedPose(ctx, () => evaluated, this.at || 0, {
            x: screenX,
            y: screenY,
            facing: this.face || 1,
            moveId: actMoveId,
            palette: skelPal,
            ox: 24,
            oy: 34
          });

          ctx.restore();
        } else if (typeof renderCustomOperativePose === 'function') {
          const interpPose = getInterpolatedAttackPose(animName, this.at || 0, dur);

          if (interpPose) {
            drewInterpolated = true;

            ctx.save();
            if (this.iframe > 0 && !this.dead && Math.floor(((NR.engine && NR.engine.frames) || 0) / 3) % 2) {
              ctx.globalAlpha = 0.42;
            }
            ctx.translate(screenX, screenY);
            if (this.face < 0) {
              ctx.scale(-1, 1);
            }
            ctx.translate(-21, -33);
            renderCustomOperativePose(ctx, interpPose, custom, colors);
            ctx.restore();
          }
        }

          // Hugo Duprez 3D Hexagonal Dome Shield overlay
          if (this.shield > 0) {
            if (NR.pixelVFX && typeof NR.pixelVFX.drawHexShield === 'function') {
              const shieldT = (NR.pixelVFX.shieldTime || ((NR.engine && NR.engine.frames) || 0) * 0.016);
              NR.pixelVFX.drawHexShield(ctx, screenX, screenY - 12, 17, shieldT, NR.pixelVFX.activeShieldHits);
            } else {
              const d = 17 + Math.sin(((NR.engine && NR.engine.frames) || 0) * 0.14) * 1.2;
              const f = 0.3 + Math.min(1, this.shield / 60) * 0.35;
              ctx.save();
              ctx.globalAlpha = f;
              ctx.strokeStyle = (NR.pal && NR.pal.cyL) || '#00f0ff';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(screenX, screenY - 12, d, 0, Math.PI * 2);
              ctx.stroke();
              ctx.globalAlpha = f * 0.3;
              ctx.fillStyle = (NR.pal && NR.pal.cyD) || '#0066aa';
              ctx.beginPath();
              ctx.arc(screenX, screenY - 12, d, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
        }

      if (!drewInterpolated && NR.art && NR.art.player && NR.art.player[this.anim]) {
        origDraw.call(this, ctx, camX, camY);
      }

      // In PvP or duel mode, draw Call-Sign & Title badge above the player
      const isPvPMode = !!(NR.game && (NR.game.pvp || NR.game.duel || NR.game.state === 'pvp' || NR.game.state === 'duel') || this.isDuel || this.isPvP);
      if (isPvPMode && !this.dead && NR.font) {
        const screenX = Math.round(this.x + this.w / 2 - camX);
        const screenY = Math.round(this.y - camY);

        ctx.save();

        // 1. Title badge pill
        const titleText = this.title || custom.title || 'OPERATIVE';
        const badgeW = Math.min(84, (titleText.length * 5) + 8);
        const badgeX = screenX - (badgeW >> 1);
        const badgeY = screenY - 36;

        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#090518';
        ctx.fillRect(badgeX, badgeY, badgeW, 9);
        ctx.strokeStyle = colors.sec;
        ctx.lineWidth = 1;
        ctx.strokeRect(badgeX, badgeY, badgeW, 9);

        NR.font.draw(ctx, titleText, screenX, badgeY + 2, {
          s: 1,
          col: colors.secL,
          align: 'center',
          shadow: '#000000'
        });

        // 2. Call-Sign Name
        const nameText = this.callSign || custom.callSign || 'OPERATIVE-7';
        NR.font.draw(ctx, nameText, screenX, screenY - 24, {
          s: 1,
          col: colors.priL,
          align: 'center',
          shadow: '#08040f',
          sox: 1,
          soy: 1
        });

        // 3. Mini Chevron pointer
        ctx.fillStyle = colors.pri;
        ctx.beginPath();
        ctx.moveTo(screenX - 3, screenY - 14);
        ctx.lineTo(screenX + 3, screenY - 14);
        ctx.lineTo(screenX, screenY - 10);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }
    };

    OriginalPlayer.prototype.respawn = function (spawnX, spawnY) {
      this.dead = false;
      this.state = 'idle';
      this.anim = 'idle';
      this.frame = 0;
      this.ft = 0;
      this.at = 0;
      this.hp = (this.stats && this.stats.maxHp) || 100;
      this.shield = (this.stats && this.stats.maxShield) || 60;
      this.energy = this.maxEnergy || 100;
      this.vx = 0;
      this.vy = 0;
      this.dieT = 0;
      this.iframe = 60;
      this.hurtT = 0;
      this.dodgeT = 0;
      this.atk = null;
      this.mbuf = 0;
      this.mcd = 0;
      this.combo = 0;
      this.comboT = 0;
      this.comboHits = 0;
      if (spawnX !== undefined) {
        this.x = spawnX;
      } else if (NR.world && NR.world.spawnX !== undefined) {
        this.x = NR.world.spawnX;
      }
      if (spawnY !== undefined) {
        this.y = spawnY;
      } else if (NR.world && NR.world.spawnY !== undefined) {
        this.y = NR.world.spawnY;
      }
      if (this.anat) {
        this.anat.koActive = false;
        this.anat.koCollapse = 0;
        this.anat.headSnap = 0;
        this.anat.bodyCrunch = 0;
        this.anat.templeWhiplash = 0;
        this.anat.slipT = 0;
        this.anat.isSlipping = false;
      }
    };
  }

  // ==========================================
  // 3. Operative Character Creator Screen
  // ==========================================
  function createOperativeScreen() {
    const W = 480;
    const H = 270;

    let selectedRow = 0;
    let animCycle = 'idle'; // 'idle', 'slash', 'dash'
    let animTimer = 0;
    let animFrame = 0;
    let previewAuraSystem = new AuraParticleSystem();
    let isEditingCallSign = false;
    let showMoveList = false;
    let moveListScroll = 0;
    let scrollOffset = 0;
    const maxVisible = 13;

    // Helper for preset name display
    function getPresetName(d) {
      if (d.suit === 'fighter') return 'HUMAN FIGHTER';
      if (d.suit === 'ninja') return 'NINJA';
      if (d.suit === 'exo') return 'EXO';
      if (d.suit === 'ronin') return 'RONIN';
      if (d.suit === 'cyber_ronin') return 'CYBER RONIN';
      if (d.suit === 'operative') return 'OPERATIVE';
      return 'CUSTOM';
    }

    // Dynamic row definitions (Fighter granular customization vs Cyber Operative suits)
    function buildCustomizerRows(d) {
      const isFighter = d.suit === 'fighter';
      const rows = [];

      // Row 0: PRESET selector
      rows.push({
        id: 'preset',
        type: 'choice',
        label: 'PRESET',
        val: getPresetName(d)
      });

      if (isFighter) {
        // Granular customization rows for HUMAN FIGHTER
        const skinItem = SKIN_TONES.find(s => s.hex.toLowerCase() === (d.skinTone || '').toLowerCase()) || SKIN_TONES[0];
        const hairColItem = HAIR_COLORS.find(h => h.hex.toLowerCase() === (d.hairColor || '').toLowerCase()) || HAIR_COLORS[0];
        const eyeColItem = EYE_COLORS.find(e => e.hex.toLowerCase() === (d.eyeColor || '').toLowerCase()) || EYE_COLORS[0];
        const shortsColItem = CLOTHING_COLORS.find(c => c.hex.toLowerCase() === (d.clothingColor || '').toLowerCase()) || CLOTHING_COLORS[0];

        rows.push({
          id: 'skinTone',
          type: 'color',
          label: 'SKIN TONE',
          val: d.skinTone || '#e4b467',
          colorName: skinItem.name
        });
        rows.push({
          id: 'hairStyle',
          type: 'choice',
          label: 'HAIR STYLE',
          val: (d.hairStyle || 'tousled').toUpperCase()
        });
        rows.push({
          id: 'hairColor',
          type: 'color',
          label: 'HAIR COLOR',
          val: d.hairColor || '#3a312d',
          colorName: hairColItem.name
        });
        rows.push({
          id: 'eyeColor',
          type: 'color',
          label: 'EYE COLOR',
          val: d.eyeColor || '#748603',
          colorName: eyeColItem.name
        });
        rows.push({
          id: 'clothingColor',
          type: 'color',
          label: 'SHORTS COLOR',
          val: d.clothingColor || '#614931',
          colorName: shortsColItem.name
        });
      } else {
        // Standard Cyber Suit rows
        rows.push({ id: 'suit', type: 'choice', label: 'SUIT STYLE', val: d.suit.toUpperCase() });
        rows.push({ id: 'visor', type: 'choice', label: 'VISOR / HEAD', val: d.visor.toUpperCase() });
        rows.push({ id: 'primaryColor', type: 'color', label: 'PRIMARY NEON', val: d.primaryColor });
        rows.push({ id: 'secondaryColor', type: 'color', label: 'SECONDARY NEON', val: d.secondaryColor });
        rows.push({ id: 'aura', type: 'choice', label: 'AURA TRAIL', val: d.aura.toUpperCase() });
      }

      // Shared martial & tactical options
      rows.push({
        id: 'fightingStyle',
        type: 'style',
        label: 'FIGHTING STYLE',
        val: STYLE_NAMES[d.fightingStyle] || d.fightingStyle.toUpperCase()
      });
      rows.push({
        id: 'movelist',
        type: 'movelist',
        label: 'MOVE LIST',
        val: '[VIEW COMBOS ▶]'
      });
      rows.push({
        id: 'martialGear',
        type: 'choice',
        label: 'MARTIAL GEAR',
        val: GEAR_NAMES[d.martialGear] || d.martialGear.toUpperCase()
      });
      if (isFighter) {
        rows.push({
          id: 'aura',
          type: 'choice',
          label: 'AURA TRAIL',
          val: d.aura.toUpperCase()
        });
      }
      rows.push({
        id: 'speed',
        type: 'stat',
        label: 'SPEED / AGILITY',
        stat: 'speed',
        val: d.stats.speed,
        desc: `+${d.stats.speed * 4}% SPEED`
      });
      rows.push({
        id: 'blade',
        type: 'stat',
        label: 'BLADE MASTERY',
        stat: 'blade',
        val: d.stats.blade,
        desc: `+${d.stats.blade * 6}% DMG / +${d.stats.blade * 2}px`
      });
      rows.push({
        id: 'shield',
        type: 'stat',
        label: 'SHIELD CORE',
        stat: 'shield',
        val: d.stats.shield,
        desc: `+${d.stats.shield * 10} SHIELD`
      });
      rows.push({
        id: 'callSign',
        type: 'text',
        label: 'CALL-SIGN',
        val: d.callSign
      });
      rows.push({
        id: 'title',
        type: 'choice',
        label: 'TITLE BADGE',
        val: d.title
      });
      rows.push({
        id: 'deploy',
        type: 'button',
        label: 'SAVE & DEPLOY',
        action: 'deploy'
      });
      rows.push({
        id: 'back',
        type: 'button',
        label: 'BACK TO MENU',
        action: 'back'
      });

      return rows;
    }

    // Handles cycling or activating row values
    function handleRowDelta(row, delta, confirmHit = false) {
      if (!row) return;
      const d = customModel.data;

      switch (row.id) {
        case 'preset': {
          const list = PRESETS.filter(p => p && p.id);
          let curIdx = list.findIndex(p => p.suit === d.suit);
          if (curIdx === -1) curIdx = 0;
          const nextIdx = (curIdx + delta + list.length) % list.length;
          customModel.applyPreset(list[nextIdx]);
          break;
        }
        case 'skinTone': {
          let cur = SKIN_TONES.findIndex(s => s.hex.toLowerCase() === (d.skinTone || '').toLowerCase());
          if (cur === -1) cur = 0;
          cur = (cur + delta + SKIN_TONES.length) % SKIN_TONES.length;
          d.skinTone = SKIN_TONES[cur].hex;
          customModel.save();
          break;
        }
        case 'hairStyle': {
          let cur = HAIR_STYLES.indexOf(d.hairStyle);
          if (cur === -1) cur = 0;
          cur = (cur + delta + HAIR_STYLES.length) % HAIR_STYLES.length;
          d.hairStyle = HAIR_STYLES[cur];
          customModel.save();
          break;
        }
        case 'hairColor': {
          let cur = HAIR_COLORS.findIndex(h => h.hex.toLowerCase() === (d.hairColor || '').toLowerCase());
          if (cur === -1) cur = 0;
          cur = (cur + delta + HAIR_COLORS.length) % HAIR_COLORS.length;
          d.hairColor = HAIR_COLORS[cur].hex;
          customModel.save();
          break;
        }
        case 'eyeColor': {
          let cur = EYE_COLORS.findIndex(e => e.hex.toLowerCase() === (d.eyeColor || '').toLowerCase());
          if (cur === -1) cur = 0;
          cur = (cur + delta + EYE_COLORS.length) % EYE_COLORS.length;
          d.eyeColor = EYE_COLORS[cur].hex;
          customModel.save();
          break;
        }
        case 'clothingColor': {
          let cur = CLOTHING_COLORS.findIndex(c => c.hex.toLowerCase() === (d.clothingColor || '').toLowerCase());
          if (cur === -1) cur = 0;
          cur = (cur + delta + CLOTHING_COLORS.length) % CLOTHING_COLORS.length;
          d.clothingColor = CLOTHING_COLORS[cur].hex;
          customModel.save();
          break;
        }
        case 'suit': {
          const idx = SUIT_STYLES.indexOf(d.suit);
          d.suit = SUIT_STYLES[(idx + delta + SUIT_STYLES.length) % SUIT_STYLES.length];
          customModel.save();
          break;
        }
        case 'visor': {
          const idx = VISOR_STYLES.indexOf(d.visor);
          d.visor = VISOR_STYLES[(idx + delta + VISOR_STYLES.length) % VISOR_STYLES.length];
          customModel.save();
          break;
        }
        case 'fightingStyle': {
          let idx = FIGHTING_STYLES.indexOf(d.fightingStyle);
          if (idx === -1) idx = 0;
          d.fightingStyle = FIGHTING_STYLES[(idx + delta + FIGHTING_STYLES.length) % FIGHTING_STYLES.length];
          customModel.save();
          break;
        }
        case 'movelist': {
          if (confirmHit) {
            showMoveList = true;
            moveListScroll = 0;
          }
          break;
        }
        case 'martialGear': {
          let idx = MARTIAL_GEARS.indexOf(d.martialGear);
          if (idx === -1) idx = 0;
          d.martialGear = MARTIAL_GEARS[(idx + delta + MARTIAL_GEARS.length) % MARTIAL_GEARS.length];
          customModel.save();
          break;
        }
        case 'primaryColor': {
          let idx = NEON_COLORS.findIndex(c => c.hex.toLowerCase() === d.primaryColor.toLowerCase());
          if (idx === -1) idx = 0;
          d.primaryColor = NEON_COLORS[(idx + delta + NEON_COLORS.length) % NEON_COLORS.length].hex;
          customModel.save();
          break;
        }
        case 'secondaryColor': {
          let idx = NEON_COLORS.findIndex(c => c.hex.toLowerCase() === d.secondaryColor.toLowerCase());
          if (idx === -1) idx = 1;
          d.secondaryColor = NEON_COLORS[(idx + delta + NEON_COLORS.length) % NEON_COLORS.length].hex;
          customModel.save();
          break;
        }
        case 'aura': {
          const idx = AURA_TYPES.indexOf(d.aura);
          d.aura = AURA_TYPES[(idx + delta + AURA_TYPES.length) % AURA_TYPES.length];
          customModel.save();
          break;
        }
        case 'speed': {
          if (confirmHit) {
            if (!customModel.setStat('speed', 1)) d.stats.speed = 0;
          } else {
            customModel.setStat('speed', delta);
          }
          customModel.save();
          break;
        }
        case 'blade': {
          if (confirmHit) {
            if (!customModel.setStat('blade', 1)) d.stats.blade = 0;
          } else {
            customModel.setStat('blade', delta);
          }
          customModel.save();
          break;
        }
        case 'shield': {
          if (confirmHit) {
            if (!customModel.setStat('shield', 1)) d.stats.shield = 0;
          } else {
            customModel.setStat('shield', delta);
          }
          customModel.save();
          break;
        }
        case 'callSign': {
          if (confirmHit) {
            if (NR.touch && NR.touch.on) {
              const val = window.prompt('Enter Call-Sign (max 12 chars):', d.callSign);
              if (val != null) {
                d.callSign = val.trim().slice(0, 12).toUpperCase() || 'OPERATIVE-7';
                customModel.save();
              }
            } else {
              isEditingCallSign = true;
            }
          } else {
            let idx = PRESET_CALLSIGNS.indexOf(d.callSign);
            idx = (idx + delta + PRESET_CALLSIGNS.length) % PRESET_CALLSIGNS.length;
            d.callSign = PRESET_CALLSIGNS[idx];
            customModel.save();
          }
          break;
        }
        case 'title': {
          let idx = TITLES.indexOf(d.title);
          if (idx === -1) idx = 0;
          idx = (idx + delta + TITLES.length) % TITLES.length;
          d.title = TITLES[idx];
          customModel.save();
          break;
        }
        case 'deploy': {
          if (confirmHit) {
            customModel.save();
            if (NR.audio) NR.audio.play('ui');
            NR.game.go('area');
          }
          break;
        }
        case 'back': {
          if (confirmHit) {
            customModel.save();
            if (NR.audio) NR.audio.play('uiBack');
            NR.game.go(NR.screens.ret || 'menu');
          }
          break;
        }
      }
    }

    // Helper for mouse hover / hit detection
    function isInside(mouse, rect) {
      return (
        rect &&
        mouse.x >= rect.x &&
        mouse.x <= rect.x + rect.w &&
        mouse.y >= rect.y &&
        mouse.y <= rect.y + rect.h
      );
    }

    const screen = {
      enter: function () {
        customModel.load();
        selectedRow = 0;
        scrollOffset = 0;
        animCycle = 'idle';
        animTimer = 0;
        animFrame = 0;
        previewAuraSystem.clear();
        isEditingCallSign = false;
        showMoveList = false;
        moveListScroll = 0;
        if (NR.audio) NR.audio.music('menu');
      },

      update: function () {
        const inp = NR.input;
        const mouse = inp.mouse;
        animTimer++;

        // Live preview animation cycle state machine
        if (animCycle === 'idle') {
          if (animTimer > 130) {
            animCycle = 'slash';
            animTimer = 0;
            animFrame = 0;
          }
        } else if (animCycle === 'slash') {
          if (animTimer > 110) {
            animCycle = 'dash';
            animTimer = 0;
            animFrame = 0;
          }
        } else if (animCycle === 'dash') {
          if (animTimer > 90) {
            animCycle = 'idle';
            animTimer = 0;
            animFrame = 0;
          }
        }

        // Handle inline Call-Sign text editing
        if (isEditingCallSign) {
          if (inp.hit('confirm') || inp.hit('cancel')) {
            isEditingCallSign = false;
            customModel.save();
            if (NR.audio) NR.audio.play('ui');
            return;
          }

          // Check alphanumeric key hits
          const validChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_ ';
          for (let i = 0; i < validChars.length; i++) {
            const char = validChars[i];
            const keyName = char === ' ' ? 'Space' : char === '-' ? 'Minus' : 'Key' + char;
            if (inp.keyHit && inp.keyHit(keyName)) {
              if (customModel.data.callSign.length < 12) {
                customModel.data.callSign += char;
                if (NR.audio) NR.audio.play('ui');
              }
            }
          }
          if (inp.keyHit && inp.keyHit('Backspace')) {
            customModel.data.callSign = customModel.data.callSign.slice(0, -1);
            if (NR.audio) NR.audio.play('ui');
          }
          return;
        }

        // When Move List overlay is visible
        if (showMoveList) {
          if ((inp.keyHit && inp.keyHit('Tab')) || inp.hit('cancel') || inp.hit('confirm')) {
            showMoveList = false;
            if (NR.audio) NR.audio.play('uiBack');
            return;
          }
          if (inp.hit('up')) {
            moveListScroll = Math.max(0, moveListScroll - 1);
            if (NR.audio) NR.audio.play('ui');
          } else if (inp.hit('down')) {
            moveListScroll++;
            if (NR.audio) NR.audio.play('ui');
          }
          if (mouse && mouse.clicked) {
            showMoveList = false;
            if (NR.audio) NR.audio.play('uiBack');
          }
          return;
        }

        // Dynamic customizer rows
        const curRows = buildCustomizerRows(customModel.data);
        const totalRows = curRows.length;
        if (selectedRow >= totalRows) selectedRow = totalRows - 1;

        if (inp.hit('up')) {
          selectedRow = (selectedRow + totalRows - 1) % totalRows;
          if (NR.audio) NR.audio.play('ui');
        } else if (inp.hit('down')) {
          selectedRow = (selectedRow + 1) % totalRows;
          if (NR.audio) NR.audio.play('ui');
        }

        // Adjust scrollOffset to keep selectedRow visible
        if (selectedRow < scrollOffset) {
          scrollOffset = selectedRow;
        } else if (selectedRow >= scrollOffset + maxVisible) {
          scrollOffset = selectedRow - maxVisible + 1;
        }
        if (scrollOffset < 0) scrollOffset = 0;
        if (scrollOffset > Math.max(0, totalRows - maxVisible)) {
          scrollOffset = Math.max(0, totalRows - maxVisible);
        }

        const leftHit = inp.hit('left');
        const rightHit = inp.hit('right');
        const confirmHit = inp.hit('confirm');

        // Adjust or action depending on selectedRow
        if (leftHit || rightHit || confirmHit) {
          const delta = leftHit ? -1 : 1;
          const targetRow = curRows[selectedRow];
          if (targetRow) {
            handleRowDelta(targetRow, delta, confirmHit);
            if (NR.audio) {
              if (targetRow.id === 'back') NR.audio.play('uiBack');
              else NR.audio.play('ui');
            }
          }
        }

        // ESC / Cancel
        if (inp.hit('cancel')) {
          customModel.save();
          if (NR.audio) NR.audio.play('uiBack');
          NR.game.go(NR.screens.ret || 'menu');
        }

        // Preview pod click or Tab toggles animation manually
        if (inp.keyHit && inp.keyHit('Tab')) {
          animCycle = animCycle === 'idle' ? 'slash' : animCycle === 'slash' ? 'dash' : 'idle';
          animTimer = 0;
        }

        // Mouse click on items
        if (mouse.clicked && screen.rects) {
          for (let i = 0; i < screen.rects.length; i++) {
            const r = screen.rects[i];
            if (isInside(mouse, r)) {
              if (r.row !== undefined) {
                selectedRow = r.row;
                if (selectedRow < scrollOffset) scrollOffset = selectedRow;
                else if (selectedRow >= scrollOffset + maxVisible) scrollOffset = selectedRow - maxVisible + 1;
              }
              if (r.action === 'scroll_up') {
                scrollOffset = Math.max(0, scrollOffset - 1);
              } else if (r.action === 'scroll_down') {
                scrollOffset = Math.min(Math.max(0, totalRows - maxVisible), scrollOffset + 1);
              } else if (r.action === 'prev') {
                screen.triggerDelta(-1);
              } else if (r.action === 'next') {
                screen.triggerDelta(1);
              } else if (r.action === 'movelist') {
                showMoveList = true;
                moveListScroll = 0;
              } else if (r.action === 'rnd') {
                customModel.data.callSign = PRESET_CALLSIGNS[Math.floor(Math.random() * PRESET_CALLSIGNS.length)];
                customModel.save();
              } else if (r.action === 'deploy') {
                customModel.save();
                if (NR.audio) NR.audio.play('ui');
                NR.game.go('area');
              } else if (r.action === 'back') {
                customModel.save();
                if (NR.audio) NR.audio.play('uiBack');
                NR.game.go(NR.screens.ret || 'menu');
              } else if (r.action === 'preview') {
                animCycle = animCycle === 'idle' ? 'slash' : animCycle === 'slash' ? 'dash' : 'idle';
                animTimer = 0;
              } else if (r.action === 'edit_name') {
                if (NR.touch && NR.touch.on) {
                  const val = window.prompt('Enter Call-Sign (max 12 chars):', customModel.data.callSign);
                  if (val != null) {
                    customModel.data.callSign = val.trim().slice(0, 12).toUpperCase() || 'OPERATIVE-7';
                    customModel.save();
                  }
                } else {
                  isEditingCallSign = true;
                }
              }
              if (NR.audio) NR.audio.play('ui');
              break;
            }
          }
        }
      },

      triggerDelta: function (delta) {
        const curRows = buildCustomizerRows(customModel.data);
        const row = curRows[selectedRow];
        if (row) {
          handleRowDelta(row, delta, false);
          if (NR.audio) {
            if (row.id === 'back') NR.audio.play('uiBack');
            else NR.audio.play('ui');
          }
        }
      },

      draw: function (ctx) {
        const pal = NR.pal || {};
        const font = NR.font;
        const ui = NR.ui;
        const custom = customModel.data;
        const colors = getColorTheme(custom.primaryColor, custom.secondaryColor, custom.glowColor, custom.suit);

        screen.rects = [];

        // 1. Full Screen Cyberpunk Scrim & Header
        ctx.fillStyle = '#070410';
        ctx.fillRect(0, 0, W, H);

        // Header Title
        font.draw(ctx, 'OPERATIVE ARMORY & CALL-SIGN', W >> 1, 6, {
          s: 2,
          col: colors.priL,
          align: 'center',
          shadow: colors.priD,
          sox: 2,
          soy: 2
        });
        font.draw(ctx, 'CUSTOMIZE COSMETICS // CONFIGURE ATTRIBUTES', W >> 1, 20, {
          s: 1,
          col: pal.gry || '#a798c9',
          align: 'center'
        });

        // 2. LEFT SIDE: Live Animated Operative Holo-Preview
        const podX = 12;
        const podY = 32;
        const podW = 166;
        const podH = 224;

        // Pod chamber background
        ui.panel(ctx, podX, podY, podW, podH, {
          col: colors.pri,
          fill: '#080516',
          alpha: 0.9,
          glow: 1
        });
        screen.rects.push({ x: podX, y: podY, w: podW, h: podH, action: 'preview', row: selectedRow });

        // Holographic perspective floor grid
        ctx.save();
        ctx.strokeStyle = colors.priD;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.35;
        const floorY = podY + 160;
        for (let rad = 10; rad <= 55; rad += 15) {
          ctx.beginPath();
          ctx.ellipse(podX + (podW >> 1), floorY, rad, rad * 0.38, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Operative Title Badge in Holo-pod
        const badgeW = Math.min(podW - 20, (custom.title.length * 5) + 12);
        const badgeX = podX + ((podW - badgeW) >> 1);
        ctx.fillStyle = '#110926';
        ctx.fillRect(badgeX, podY + 8, badgeW, 10);
        ctx.strokeStyle = colors.sec;
        ctx.lineWidth = 1;
        ctx.strokeRect(badgeX, podY + 8, badgeW, 10);
        font.draw(ctx, custom.title, podX + (podW >> 1), podY + 10, {
          s: 1,
          col: colors.secL,
          align: 'center'
        });

        // Operative Call-Sign
        font.draw(ctx, custom.callSign, podX + (podW >> 1), podY + 22, {
          s: 2,
          col: colors.priL,
          align: 'center',
          shadow: '#000000'
        });

        // Draw Live Animated Preview Operative (2.5x Scale)
        const charCenterX = podX + (podW >> 1);
        const charCenterY = floorY;

        // Select animation frame with style-tailored stance & combo preview
        let curPose;
        const poses = (NR.art && NR.art.player && NR.art.player.pose) || {};
        if (poses.idle) {
          if (animCycle === 'slash') {
            // Style-specific 4-hit combo preview sequence
            let animSeq;
            if (custom.fightingStyle === 'capoeira') {
              animSeq = animTimer < 25 ? poses.sweep : animTimer < 50 ? poses.attack2 : animTimer < 75 ? poses.sweep : poses.spin;
            } else if (custom.fightingStyle === 'karate') {
              animSeq = animTimer < 25 ? poses.attack : animTimer < 50 ? poses.attack2 : animTimer < 75 ? poses.sweep : poses.attack3;
            } else if (custom.fightingStyle === 'wing_chun') {
              animSeq = animTimer < 25 ? poses.attack : animTimer < 50 ? poses.attack2 : animTimer < 75 ? poses.attack : poses.attack3;
            } else if (custom.fightingStyle === 'taekwondo' || custom.fightingStyle === 'muay_thai') {
              animSeq = animTimer < 25 ? poses.attack : animTimer < 50 ? poses.attack2 : animTimer < 75 ? poses.attack : poses.spin;
            } else {
              animSeq = animTimer < 25 ? poses.attack : animTimer < 50 ? poses.attack2 : animTimer < 75 ? poses.spin : poses.attack3;
            }
            animSeq = animSeq || poses.attack;
            const fIndex = Math.floor(animTimer / 5) % animSeq.length;
            curPose = { ...animSeq[fIndex] };
          } else if (animCycle === 'dash') {
            const dashAnim = poses.dodge || poses.run;
            const fIndex = Math.floor(animTimer / 6) % dashAnim.length;
            curPose = { ...dashAnim[fIndex] };
          } else {
            // Distinct Idle Martial Arts Stances
            const idleAnim = poses.idle;
            const fIndex = Math.floor(animTimer / 8) % idleAnim.length;
            const basePose = idleAnim[fIndex] || {};
            curPose = { ...basePose };

            if (custom.fightingStyle === 'muay_thai') {
              // High Thai boxer guard & lead knee tap rhythm
              curPose.armF = [1.25, 0.95];
              curPose.armB = [1.35, 1.05];
              curPose.legF = [1.65 - Math.sin(animTimer * 0.12) * 0.08, 1.55];
            } else if (custom.fightingStyle === 'taekwondo') {
              // Bouncing bladed side stance with chambered lead leg
              curPose.ta = -1.5;
              curPose.armF = [1.6, 1.8];
              curPose.armB = [2.0, 2.2];
              curPose.legF = [1.45 - Math.sin(animTimer * 0.18) * 0.12, 1.35];
            } else if (custom.fightingStyle === 'karate') {
              // Deep rooted horse / fudo-dachi stance, chambered iron fist
              curPose.hy = 2;
              curPose.armB = [2.2, 2.4];
              curPose.armF = [1.55, 1.75];
              curPose.legF = [1.8, 1.4];
              curPose.legB = [1.4, 1.8];
            } else if (custom.fightingStyle === 'wing_chun') {
              // Bai Jong centerline guard (Man Sao / Wu Sao)
              curPose.ta = -Math.PI / 2;
              curPose.armF = [1.5, 1.55];
              curPose.armB = [1.85, 1.55];
            } else if (custom.fightingStyle === 'capoeira') {
              // Ginga rhythm swaying stance
              curPose.hx = Math.sin(animTimer * 0.1) * 3;
              curPose.armF = [1.15, 0.85];
              curPose.armB = [2.5, 2.1];
            } else if (custom.fightingStyle === 'kenjutsu') {
              // Low ready katana iai crouch
              curPose.hy = 1;
              curPose.ta = -1.45;
              curPose.bladeA = 2.3;
            }
          }
        }

        // Live preview aura emission
        if (custom.aura && custom.aura !== 'none') {
          if (animCycle === 'dash') {
            previewAuraSystem.emit(charCenterX, charCenterY - 20, custom.aura, colors, -2, 0, 3);
          } else if (animCycle === 'slash') {
            previewAuraSystem.emit(charCenterX + 12, charCenterY - 24, custom.aura, colors, 1, 0, 2);
          } else if (NR.engine && NR.engine.frames % 5 === 0) {
            previewAuraSystem.emit(charCenterX, charCenterY - 20, custom.aura, colors, 0, -0.4, 1);
          }
        }
        previewAuraSystem.update();
        previewAuraSystem.draw(ctx);

        // Draw Operative Character Sprite
        const crSprites = (custom.suit === 'cyber_ronin' && NR.pixelsrpg && NR.pixelsrpg.combat && NR.pixelsrpg.combat.heroSprites)
          ? NR.pixelsrpg.combat.heroSprites.cyber_ronin
          : null;
        if (crSprites && typeof ctx.drawImage === 'function') {
          const crAct = animCycle === 'slash' ? 'attack' : animCycle === 'dash' ? 'dash' : 'idle';
          const crFrames = crSprites[crAct] || crSprites.idle;
          const crIdx = crFrames && crFrames.length ? Math.floor(animTimer / 4) % crFrames.length : 0;
          const crFrame = crFrames && crFrames[crIdx];
          if (crFrame) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.translate(charCenterX, charCenterY);
            ctx.scale(2.0, 2.0);
            if (animCycle === 'dash') {
              ctx.globalAlpha = 0.35;
              ctx.drawImage(crFrame, -30, -44, 48, 48);
              ctx.globalAlpha = 1;
            }
            ctx.drawImage(crFrame, -24, -44, 48, 48);
            ctx.restore();
          }
        } else if (curPose) {
          ctx.save();
          ctx.translate(charCenterX, charCenterY);
          ctx.scale(2.4, 2.4);

          // If dash, render cyan blur echo behind
          if (animCycle === 'dash') {
            ctx.globalAlpha = 0.35;
            ctx.translate(-6, 0);
            renderCustomOperativePose(ctx, curPose, custom, colors);
            ctx.translate(6, 0);
            ctx.globalAlpha = 1;
          }

          renderCustomOperativePose(ctx, curPose, custom, colors);
          ctx.restore();
        }

        // Animation Mode Pill Indicator at bottom of pod
        const animLabel = animCycle === 'idle' ? 'ANIM: IDLE' : animCycle === 'slash' ? 'ANIM: 4-HIT COMBO' : 'ANIM: DASH';
        font.draw(ctx, `[ ${animLabel} ]`, podX + (podW >> 1), podY + 162, {
          s: 1,
          col: pal.gry2 || '#6a5a92',
          align: 'center'
        });

        // Display Style, Passive Perk, and Finisher on Pod Info Panel
        const styleInfo = STYLE_INFO[custom.fightingStyle] || STYLE_INFO.muay_thai;
        const styleName = STYLE_NAMES[custom.fightingStyle] || 'MUAY THAI';
        const gearName = GEAR_NAMES[custom.martialGear] || 'NEON WRAPS';

        font.draw(ctx, `STYLE: ${styleName}`, podX + (podW >> 1), podY + 174, {
          s: 1,
          col: colors.priL,
          align: 'center'
        });
        font.draw(ctx, `PERK: ${styleInfo.perk}`, podX + (podW >> 1), podY + 185, {
          s: 1,
          col: colors.glowL,
          align: 'center'
        });
        font.draw(ctx, `ULT: ${styleInfo.finisher}`, podX + (podW >> 1), podY + 196, {
          s: 1,
          col: colors.secL,
          align: 'center'
        });
        font.draw(ctx, `GEAR: ${gearName}`, podX + (podW >> 1), podY + 207, {
          s: 1,
          col: pal.gry || '#a798c9',
          align: 'center'
        });
        font.draw(ctx, `AGI:+${custom.stats.speed * 4}%  BLD:+${custom.stats.blade * 6}%  SHD:+${custom.stats.shield * 10}`, podX + (podW >> 1), podY + 218, {
          s: 1,
          col: colors.pri,
          align: 'center'
        });

        // 3. RIGHT SIDE: Interactive Customization Controls
        const menuX = 186;
        const menuY = 32;
        const menuW = 282;
        const menuH = 224;

        ui.panel(ctx, menuX, menuY, menuW, menuH, {
          col: '#261a48',
          fill: '#080414',
          alpha: 0.92
        });

        // Build dynamic customizer rows
        const rows = buildCustomizerRows(custom);
        let curY = menuY + 4;
        const remaining = customModel.getRemainingPoints();

        const visibleStart = scrollOffset;
        const visibleEnd = Math.min(rows.length, scrollOffset + maxVisible);

        for (let i = visibleStart; i < visibleEnd; i++) {
          const row = rows[i];
          const isSelected = selectedRow === i;
          const isButton = row.type === 'button';
          const isStyleRow = row.type === 'style';
          const rowH = isButton ? 13 : isStyleRow ? 17 : 11;

          // Highlight row background
          if (isSelected) {
            ctx.fillStyle = '#1d123e';
            ctx.fillRect(menuX + 4, curY - 1, menuW - 14, rowH);
            ctx.strokeStyle = colors.pri;
            ctx.lineWidth = 1;
            ctx.strokeRect(menuX + 4, curY - 1, menuW - 14, rowH);
          }

          // Register selection hit area
          screen.rects.push({
            x: menuX + 4,
            y: curY - 1,
            w: menuW - 14,
            h: rowH,
            row: i,
            action: row.action || 'select'
          });

          if (row.type === 'style') {
            // Line 1: FIGHTING STYLE label and switcher
            font.draw(ctx, row.label, menuX + 10, curY + 2, {
              s: 1,
              col: isSelected ? colors.priL : pal.gry || '#a798c9'
            });

            // Arrow L
            font.draw(ctx, '<', menuX + 172, curY + 2, { s: 1, col: isSelected ? colors.pri : pal.gry3 });
            screen.rects.push({ x: menuX + 168, y: curY - 1, w: 12, h: 10, row: i, action: 'prev' });

            // Value
            font.draw(ctx, row.val, menuX + 222, curY + 2, {
              s: 1,
              col: isSelected ? '#ffffff' : pal.wht || '#f7f2ff',
              align: 'center'
            });

            // Arrow R
            font.draw(ctx, '>', menuX + 268, curY + 2, { s: 1, col: isSelected ? colors.pri : pal.gry3 });
            screen.rects.push({ x: menuX + 264, y: curY - 1, w: 12, h: 10, row: i, action: 'next' });

            // Line 2: Belt/Cord Color Swatch, Rank Name, and Small XP Progress Bar
            const mProg = (NR.mastery && typeof NR.mastery.progress === 'function')
              ? NR.mastery.progress(custom.fightingStyle)
              : { rank: 1, name: 'White Prajied', color: '#ffffff', xp: 0, next: 400, pct: 0 };

            // Belt Swatch
            ctx.fillStyle = mProg.color;
            ctx.fillRect(menuX + 12, curY + 11, 10, 5);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.strokeRect(menuX + 12, curY + 11, 10, 5);

            // Rank Name
            font.draw(ctx, mProg.name.toUpperCase(), menuX + 26, curY + 11, {
              s: 1,
              col: isSelected ? colors.priL : pal.wht || '#ffffff'
            });

            // Small XP Progress Bar
            const barX = menuX + 170;
            const barW = 44;
            const barH = 5;
            ctx.fillStyle = '#100a22';
            ctx.fillRect(barX, curY + 11, barW, barH);
            ctx.fillStyle = mProg.color;
            ctx.fillRect(barX, curY + 11, Math.round(barW * (mProg.pct / 100)), barH);
            ctx.strokeStyle = '#3b3060';
            ctx.lineWidth = 1;
            ctx.strokeRect(barX, curY + 11, barW, barH);

            // Progress Text (xp / next or 'MASTER' at rank 5)
            const xpText = mProg.rank >= 5 ? 'MASTER' : `${mProg.xp}/${mProg.next}`;
            font.draw(ctx, xpText, barX + barW + 5, curY + 11, {
              s: 1,
              col: isSelected ? '#ffffff' : pal.gry || '#a798c9'
            });

          } else if (row.type === 'movelist') {
            font.draw(ctx, row.label, menuX + 10, curY + 2, {
              s: 1,
              col: isSelected ? colors.priL : pal.gry || '#a798c9'
            });

            font.draw(ctx, row.val, menuX + 222, curY + 2, {
              s: 1,
              col: isSelected ? (colors.glowL || '#ffe066') : (colors.pri || '#00f0ff'),
              align: 'center'
            });

          } else if (row.type === 'choice') {
            font.draw(ctx, row.label, menuX + 10, curY + 2, {
              s: 1,
              col: isSelected ? colors.priL : pal.gry || '#a798c9'
            });

            // Arrow L
            font.draw(ctx, '<', menuX + 172, curY + 2, { s: 1, col: isSelected ? colors.pri : pal.gry3 });
            screen.rects.push({ x: menuX + 168, y: curY - 1, w: 12, h: rowH, row: i, action: 'prev' });

            // Value
            font.draw(ctx, row.val, menuX + 222, curY + 2, {
              s: 1,
              col: isSelected ? '#ffffff' : pal.wht || '#f7f2ff',
              align: 'center'
            });

            // Arrow R
            font.draw(ctx, '>', menuX + 268, curY + 2, { s: 1, col: isSelected ? colors.pri : pal.gry3 });
            screen.rects.push({ x: menuX + 264, y: curY - 1, w: 12, h: rowH, row: i, action: 'next' });

          } else if (row.type === 'color') {
            font.draw(ctx, row.label, menuX + 10, curY + 2, {
              s: 1,
              col: isSelected ? colors.priL : pal.gry || '#a798c9'
            });

            // Swatch Box
            ctx.fillStyle = row.val;
            ctx.fillRect(menuX + 188, curY + 1, 14, 8);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.strokeRect(menuX + 188, curY + 1, 14, 8);

            // Arrow L
            font.draw(ctx, '<', menuX + 172, curY + 2, { s: 1, col: isSelected ? colors.pri : pal.gry3 });
            screen.rects.push({ x: menuX + 168, y: curY - 1, w: 12, h: rowH, row: i, action: 'prev' });

            // Color Name
            const colorItem = NEON_COLORS.find(c => c.hex.toLowerCase() === row.val.toLowerCase());
            const cName = row.colorName || (colorItem ? colorItem.name : row.val);
            font.draw(ctx, cName, menuX + 232, curY + 2, {
              s: 1,
              col: isSelected ? '#ffffff' : pal.wht,
              align: 'center'
            });

            // Arrow R
            font.draw(ctx, '>', menuX + 268, curY + 2, { s: 1, col: isSelected ? colors.pri : pal.gry3 });
            screen.rects.push({ x: menuX + 264, y: curY - 1, w: 12, h: rowH, row: i, action: 'next' });

          } else if (row.type === 'stat') {
            font.draw(ctx, row.label, menuX + 10, curY + 2, {
              s: 1,
              col: isSelected ? colors.priL : pal.gry || '#a798c9'
            });

            // [-]
            font.draw(ctx, '[-]', menuX + 154, curY + 2, { s: 1, col: row.val > 0 ? colors.pri : pal.gry3 });
            screen.rects.push({ x: menuX + 152, y: curY - 1, w: 14, h: rowH, row: i, action: 'prev' });

            // +Val
            font.draw(ctx, `+${row.val}`, menuX + 174, curY + 2, {
              s: 1,
              col: row.val > 0 ? colors.glow : pal.gry2
            });

            // [+]
            const canAdd = row.val < 5 && remaining > 0;
            font.draw(ctx, '[+]', menuX + 190, curY + 2, { s: 1, col: canAdd ? colors.pri : pal.gry3 });
            screen.rects.push({ x: menuX + 188, y: curY - 1, w: 14, h: rowH, row: i, action: 'next' });

            // Effect note
            font.draw(ctx, row.desc, menuX + 276, curY + 2, {
              s: 1,
              col: isSelected ? colors.secL : pal.gry2,
              align: 'right'
            });

          } else if (row.type === 'text') {
            font.draw(ctx, row.label, menuX + 10, curY + 2, {
              s: 1,
              col: isSelected ? colors.priL : pal.gry
            });

            // Call-sign value & cursor
            const cursor = isEditingCallSign && (Math.floor(NR.engine.frames / 15) % 2) ? '_' : '';
            font.draw(ctx, `[ ${row.val}${cursor} ]`, menuX + 192, curY + 2, {
              s: 1,
              col: isEditingCallSign ? colors.glowL : isSelected ? colors.priL : pal.wht,
              align: 'center'
            });
            screen.rects.push({ x: menuX + 140, y: curY - 1, w: 90, h: rowH, row: i, action: 'edit_name' });

            // Random button [RND]
            font.draw(ctx, '[RND]', menuX + 258, curY + 2, { s: 1, col: isSelected ? colors.sec : pal.gry2 });
            screen.rects.push({ x: menuX + 252, y: curY - 1, w: 24, h: rowH, row: i, action: 'rnd' });

          } else if (row.type === 'button') {
            const isDeploy = row.action === 'deploy';
            ui.button(
              ctx,
              row.label,
              menuX + 16,
              curY - 1,
              menuW - 36,
              rowH,
              isSelected,
              { icon: (NR.art && NR.art.icon) ? (isDeploy ? NR.art.icon.check : NR.art.icon.quit) : null }
            );
          }

          curY += rowH + 1;

          // Draw Budget tracker line right after Shield Core if visible
          if (row.id === 'shield') {
            ctx.fillStyle = '#160e30';
            ctx.fillRect(menuX + 12, curY, menuW - 24, 1);
            font.draw(ctx, `PTS BUDGET: ${10 - remaining}/10 (REMAINING: ${remaining})`, menuX + (menuW >> 1), curY + 2, {
              s: 1,
              col: remaining === 0 ? colors.glow : colors.secL,
              align: 'center'
            });
            curY += 9;
          }
        }

        // Draw scrollbar when total rows exceeds maxVisible
        if (rows.length > maxVisible) {
          const scrollbarX = menuX + menuW - 7;
          const scrollbarY = menuY + 6;
          const scrollbarH = menuH - 12;
          ctx.fillStyle = '#140c2a';
          ctx.fillRect(scrollbarX, scrollbarY, 3, scrollbarH);

          const maxScroll = rows.length - maxVisible;
          const thumbH = Math.max(16, Math.round((maxVisible / rows.length) * scrollbarH));
          const thumbY = scrollbarY + Math.round((scrollOffset / maxScroll) * (scrollbarH - thumbH));
          ctx.fillStyle = colors.pri;
          ctx.fillRect(scrollbarX, thumbY, 3, thumbH);

          // Indicator arrows and clickable scroll buttons
          if (scrollOffset > 0) {
            font.draw(ctx, '^', scrollbarX + 1, menuY + 2, { s: 1, col: colors.priL, align: 'center' });
            screen.rects.push({ x: scrollbarX - 4, y: menuY, w: 10, h: 10, action: 'scroll_up' });
          }
          if (scrollOffset < maxScroll) {
            font.draw(ctx, 'v', scrollbarX + 1, menuY + menuH - 7, { s: 1, col: colors.priL, align: 'center' });
            screen.rects.push({ x: scrollbarX - 4, y: menuY + menuH - 10, w: 10, h: 10, action: 'scroll_down' });
          }
        }

        // Footer hint
        const hint = isEditingCallSign
          ? 'TYPE LETTERS/NUMBERS - ENTER/ESC TO CONFIRM'
          : 'WASD / ARROWS: ADJUST - ENTER: DEPLOY - TAB: MOVE LIST';
        font.draw(ctx, hint, W >> 1, H - 9, {
          s: 1,
          col: pal.gry2 || '#6a5a92',
          align: 'center'
        });

        // 4. MOVE LIST OVERLAY PANEL (WHEN TOGGLED)
        if (showMoveList) {
          ctx.fillStyle = 'rgba(4, 2, 10, 0.92)';
          ctx.fillRect(0, 0, W, H);

          const ovX = 20;
          const ovY = 12;
          const ovW = W - 40; // 440px
          const ovH = H - 24; // 246px

          ui.panel(ctx, ovX, ovY, ovW, ovH, {
            col: colors.pri,
            fill: '#080414',
            alpha: 0.98
          });

          const activeStyle = custom.fightingStyle;
          const sName = STYLE_NAMES[activeStyle] || activeStyle.toUpperCase();
          const mProg = (NR.mastery && typeof NR.mastery.progress === 'function')
            ? NR.mastery.progress(activeStyle)
            : { rank: 1, name: 'White Prajied', color: '#ffffff', xp: 0, next: 400, pct: 0 };
          const styleRanks = (NR.mastery && NR.mastery.RANKS && NR.mastery.RANKS[activeStyle]) || [];
          const curRank = mProg.rank;
          const isCasual = NR.mastery && NR.mastery.getOverride() === 'casual';

          // Panel Title
          drawGlyphs(ctx, `${sName} — MOVE LIST & AUTHENTIC COMBOS`, ovX + (ovW >> 1), ovY + 8, {
            s: 1,
            col: colors.priL,
            align: 'center',
            shadow: colors.priD
          });

          // Current Rank Swatch & Badge
          ctx.fillStyle = mProg.color;
          ctx.fillRect(ovX + 16, ovY + 22, 12, 7);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.strokeRect(ovX + 16, ovY + 22, 12, 7);

          drawGlyphs(ctx, `CURRENT RANK: ${mProg.name.toUpperCase()} (RANK ${mProg.rank}/5)`, ovX + 34, ovY + 22, {
            s: 1,
            col: mProg.color
          });

          const xpLabel = curRank >= 5 ? 'MASTER (MAX XP)' : `XP: ${mProg.xp} / ${mProg.next} (${mProg.pct}%)`;
          drawGlyphs(ctx, xpLabel, ovX + ovW - 16, ovY + 22, {
            s: 1,
            col: pal.gry || '#a798c9',
            align: 'right'
          });

          // Horizontal divider
          ctx.fillStyle = '#261a48';
          ctx.fillRect(ovX + 12, ovY + 33, ovW - 24, 1);

          // Build list of combos to show
          const styleCombos = (NR.mastery && typeof NR.mastery.combos === 'function') ? NR.mastery.combos(activeStyle) : [];
          const moveEntries = [];

          for (let ci = 0; ci < styleCombos.length; ci++) {
            const c = styleCombos[ci];
            const unlocked = isCasual || (curRank >= c.unlockRank);
            const rankObj = styleRanks[c.unlockRank - 1];
            const rankTitle = rankObj ? rankObj.name : `Rank ${c.unlockRank}`;
            moveEntries.push({
              name: c.name,
              glyphs: formatInputGlyphs(c.inputs),
              unlockRank: c.unlockRank,
              rankName: rankTitle,
              unlocked: unlocked,
              isFinisher: false,
              xp: c.xp
            });
          }

          // Finisher Row ('L' – Rank 5)
          const fInfo = STYLE_INFO[activeStyle] || STYLE_INFO.muay_thai;
          const finUnlocked = isCasual || (curRank >= 5);
          const r5Obj = styleRanks[4];
          const r5Title = r5Obj ? r5Obj.name : 'Master';
          moveEntries.push({
            name: (NR.fightingStyles && NR.fightingStyles[activeStyle] && NR.fightingStyles[activeStyle].finisherName) || fInfo.finisher,
            glyphs: 'L',
            unlockRank: 5,
            rankName: r5Title,
            unlocked: finUnlocked,
            isFinisher: true,
            xp: 50
          });

          // Table scrolling
          const visibleCount = 8;
          const maxScroll = Math.max(0, moveEntries.length - visibleCount);
          if (moveListScroll > maxScroll) moveListScroll = maxScroll;
          if (moveListScroll < 0) moveListScroll = 0;

          let entryY = ovY + 38;
          const slice = moveEntries.slice(moveListScroll, moveListScroll + visibleCount);

          for (let si = 0; si < slice.length; si++) {
            const item = slice[si];
            const rowBg = si % 2 === 0 ? '#0e0822' : '#090518';
            ctx.fillStyle = rowBg;
            ctx.fillRect(ovX + 14, entryY - 1, ovW - 28, 14);

            if (item.unlocked) {
              // Unlocked: Highlighted in primary neon
              const col = item.isFinisher ? (colors.glowL || '#ffe066') : (colors.priL || '#00f0ff');
              drawGlyphs(ctx, item.glyphs, ovX + 20, entryY + 2, { s: 1, col: '#ffffff' });
              drawGlyphs(ctx, item.name, ovX + 115, entryY + 2, { s: 1, col: col });
              drawGlyphs(ctx, `R${item.unlockRank} ${item.rankName}`, ovX + 288, entryY + 2, { s: 1, col: colors.glow || '#00ff88' });
              drawGlyphs(ctx, `+${item.xp} XP`, ovX + ovW - 22, entryY + 2, { s: 1, col: colors.pri, align: 'right' });
            } else {
              // Locked: Greyed out text with lock tag
              const col = pal.gry2 || '#554a70';
              drawGlyphs(ctx, `[L] ${item.glyphs}`, ovX + 20, entryY + 2, { s: 1, col: col });
              drawGlyphs(ctx, item.name, ovX + 115, entryY + 2, { s: 1, col: col });
              drawGlyphs(ctx, `REQ: R${item.unlockRank} ${item.rankName}`, ovX + 288, entryY + 2, { s: 1, col: col });
              drawGlyphs(ctx, '[LOCKED]', ovX + ovW - 22, entryY + 2, { s: 1, col: col, align: 'right' });
            }

            entryY += 15;
          }

          // Scroll indicators
          if (moveListScroll > 0) {
            drawGlyphs(ctx, '^ UP', ovX + ovW - 20, ovY + 36, { s: 1, col: colors.pri, align: 'right' });
          }
          if (moveListScroll < maxScroll) {
            drawGlyphs(ctx, 'v DOWN', ovX + ovW - 20, entryY - 2, { s: 1, col: colors.pri, align: 'right' });
          }

          // KI BURST note for ranks 1-4
          ctx.fillStyle = '#261a48';
          ctx.fillRect(ovX + 12, ovY + ovH - 32, ovW - 24, 1);
          drawGlyphs(ctx, 'NOTE: RANKS 1-4 FIRE RADIAL KI BURST [L] // RANK 5 UNLOCKS ULTIMATE FINISHER', ovX + (ovW >> 1), ovY + ovH - 25, {
            s: 1,
            col: colors.secL || '#ffb0e9',
            align: 'center'
          });

          // Footer
          drawGlyphs(ctx, 'UP / DOWN: SCROLL  -  ENTER / TAB / ESC: CLOSE', ovX + (ovW >> 1), ovY + ovH - 11, {
            s: 1,
            col: pal.gry2 || '#6a5a92',
            align: 'center'
          });
        }
      }
    };

    return screen;
  }

  // ==========================================
  // 4. Main Menu Update & Screen Registry
  // ==========================================
  function updateMainMenu() {
    if (!NR.screens || !NR.screens.map) return;

    // Register Operative Screen
    NR.screens.map.operative = createOperativeScreen();

    // Menu options definition
    const menuOptions = [
      { label: 'STORY MODE', icon: 'play', fn: () => NR.game.go('area') },
      { label: 'OPERATIVE', icon: 'check', fn: () => { NR.screens.ret = 'menu'; NR.game.go('operative'); } },
      { label: 'DOJO', icon: 'quest', fn: () => { NR.screens.ret = 'menu'; NR.game.go('dojo'); } },
      { label: 'PVP ARENA', icon: 'trophy', fn: () => {
          NR.screens.ret = 'menu';
          if (NR.screens.has('pvp')) {
            NR.game.go('pvp');
          } else {
            NR.game.go('operative');
          }
        }
      },
      { label: 'SETTINGS', icon: 'gear', fn: () => { NR.screens.ret = 'menu'; NR.game.go('settings'); } },
      { label: 'SCORES', icon: 'star', fn: () => NR.game.go('scores') },
      { label: 'HOW TO PLAY', icon: 'quest', fn: () => { NR.screens.ret = 'menu'; NR.game.go('howto'); } },
      { label: 'QUIT', icon: 'quit', fn: () => NR.game.quit() }
    ];

    let menuIndex = 0;
    const menuRects = [];

    // Replace menu screen cleanly
    NR.screens.map.menu = {
      enter: function () {
        if (NR.audio) NR.audio.music('menu');
        menuIndex = 0;
      },

      update: function () {
        const inp = NR.input;
        const mouse = inp.mouse;

        if (inp.hit('down')) {
          menuIndex = (menuIndex + 1) % menuOptions.length;
          if (NR.audio) NR.audio.play('ui');
        } else if (inp.hit('up')) {
          menuIndex = (menuIndex + menuOptions.length - 1) % menuOptions.length;
          if (NR.audio) NR.audio.play('ui');
        }

        // Mouse hover / move
        if (mouse.moved) {
          for (let i = 0; i < menuRects.length; i++) {
            const r = menuRects[i];
            if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
              if (menuIndex !== i) {
                menuIndex = i;
                if (NR.audio) NR.audio.play('ui');
              }
              break;
            }
          }
        }

        // Confirm / Select
        if (inp.hit('confirm')) {
          if (NR.audio) NR.audio.play('ui');
          menuOptions[menuIndex].fn();
          return;
        }

        // Click
        if (mouse.clicked) {
          for (let i = 0; i < menuRects.length; i++) {
            const r = menuRects[i];
            if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
              menuIndex = i;
              if (NR.audio) NR.audio.play('ui');
              menuOptions[i].fn();
              return;
            }
          }
        }

        // Back
        if (inp.hit('cancel')) {
          if (NR.audio) NR.audio.play('ui');
          NR.game.go('title');
        }
      },

      draw: function (ctx) {
        const W = NR.cfg.W;
        const H = NR.cfg.H;
        const pal = NR.pal || {};
        const font = NR.font;
        const ui = NR.ui;

        // Logo & Title
        ui.logo(ctx, W >> 1, 26, 3);
        font.draw(ctx, 'SURVIVE // EXPLORE // ESCAPE', W >> 1, 54, {
          s: 1,
          col: pal.mgL || '#ffb0e9',
          align: 'center'
        });

        menuRects.length = 0;
        const btnW = 194;
        const btnH = 17;
        const btnX = (W - btnW) >> 1;
        const startY = 66;
        const stepY = 21;

        for (let i = 0; i < menuOptions.length; i++) {
          const opt = menuOptions[i];
          const y = startY + i * stepY;
          const isSelected = menuIndex === i;
          const icon = (NR.art && NR.art.icon && NR.art.icon[opt.icon]) || null;

          const rect = ui.button(ctx, opt.label, btnX, y, btnW, btnH, isSelected, { icon: icon });
          menuRects.push(rect);
        }

        // Footer hint
        font.draw(ctx, 'ARROWS / WASD MOVE - ENTER SELECT - ESC BACK', W >> 1, H - 12, {
          s: 1,
          col: pal.gry2 || '#6a5a92',
          align: 'center'
        });
      }
    };
  }

  // ==========================================
  // 5. PVP Arena Screen & WebSocket Integration
  // ==========================================
  function createPvPArenaScreen() {
    const W = 480;
    const H = 270;
    let selectedIdx = 0;
    let statusText = 'READY TO CONNECT';
    let socket = null;
    let roomCode = '';
    let isConnecting = false;
    let pvpMode = (typeof localStorage !== 'undefined' && localStorage.getItem('nr_pvp_mode')) || 'ranked';

    function toggleMode() {
      pvpMode = (pvpMode === 'casual') ? 'ranked' : 'casual';
      if (typeof localStorage !== 'undefined') {
        try { localStorage.setItem('nr_pvp_mode', pvpMode); } catch (e) {}
      }
    }

    const screen = {
      getMode: function () { return pvpMode; },
      setMode: function (m) {
        pvpMode = m;
        if (typeof localStorage !== 'undefined') {
          try { localStorage.setItem('nr_pvp_mode', m); } catch (e) {}
        }
      },

      enter: function () {
        customModel.load();
        selectedIdx = 0;
        statusText = 'OFFLINE // READY TO CONNECT';
        roomCode = '';
        isConnecting = false;
        pvpMode = (typeof localStorage !== 'undefined' && localStorage.getItem('nr_pvp_mode')) || 'ranked';
        if (NR.audio) NR.audio.music('menu');
      },

      getWsUrl: function () {
        const stored = (typeof localStorage !== 'undefined' && localStorage.getItem('nr_pvp_ws')) || '';
        if (stored) return stored;
        return (typeof location !== 'undefined' && location.protocol === 'https:' ? 'wss://' : 'ws://') +
               ((typeof location !== 'undefined' && location.host) || 'localhost:3000');
      },

      update: function () {
        const inp = NR.input;
        const totalOpts = 7;
        if (inp.hit('up')) {
          selectedIdx = (selectedIdx + totalOpts - 1) % totalOpts;
          if (NR.audio) NR.audio.play('ui');
        } else if (inp.hit('down')) {
          selectedIdx = (selectedIdx + 1) % totalOpts;
          if (NR.audio) NR.audio.play('ui');
        }

        if (selectedIdx === 0 && (inp.hit('left') || inp.hit('right'))) {
          if (NR.audio) NR.audio.play('ui');
          toggleMode();
        }

        if (inp.hit('confirm')) {
          if (NR.audio) NR.audio.play('ui');
          switch (selectedIdx) {
            case 0: // Toggle Mode
              toggleMode();
              break;
            case 1: // Quick Match
              this.startQuickMatch();
              break;
            case 2: // Practice Duel vs Bot
              this.startBotMatch();
              break;
            case 3: // Create Room
              this.createRoom();
              break;
            case 4: // Join Room
              const code = window.prompt ? window.prompt('Enter 4-Character Room Code:') : null;
              if (code) this.joinRoom(code.trim().toUpperCase());
              break;
            case 5: // Custom Relay Server URL
              this.setRelayUrl();
              break;
            case 6: // Back
              NR.game.go('menu');
              break;
          }
        }

        if (inp.hit('cancel')) {
          NR.game.go('menu');
        }
      },

      startBotMatch: function () {
        statusText = 'CYBER-BOT OPPONENT READY // DEPLOYING ARENA...';
        NR.game.pvp = true;
        NR.game.duel = true;
        const botPresets = [
          { callSign: 'NEXUS-X', title: 'CYBER ENFORCER', fightingStyle: 'muay_thai', martialGear: 'knuckles', suit: 'exo', visor: 'oni', primaryColor: '#ff0055', secondaryColor: '#ffe066', aura: 'fire', stats: { speed: 3, blade: 4, shield: 3 } },
          { callSign: 'GHOST-0', title: 'VOID SPECTRE', fightingStyle: 'wing_chun', martialGear: 'sash', suit: 'ninja', visor: 'hood', primaryColor: '#9d00ff', secondaryColor: '#00f0ff', aura: 'sparks', stats: { speed: 4, blade: 3, shield: 3 } },
          { callSign: 'VALKYRIE-4', title: 'NEON DUELIST', fightingStyle: 'taekwondo', martialGear: 'thrusters', suit: 'operative', visor: 'visor', primaryColor: '#00ff88', secondaryColor: '#ff007f', aura: 'glitch', stats: { speed: 3, blade: 3, shield: 4 } },
          { callSign: 'BRAZIL-9', title: 'RHYTHM STRIKER', fightingStyle: 'capoeira', martialGear: 'wraps', suit: 'ronin', visor: 'goggles', primaryColor: '#ffbe00', secondaryColor: '#00ff88', aura: 'fire', stats: { speed: 4, blade: 3, shield: 3 } },
          { callSign: 'IRON-K', title: 'IRON TITAN', fightingStyle: 'karate', martialGear: 'gi_vest', suit: 'ronin', visor: 'cyber_eye', primaryColor: '#ffffff', secondaryColor: '#ff2a4b', aura: 'void', stats: { speed: 2, blade: 5, shield: 3 } }
        ];
        const bot = botPresets[Math.floor(Math.random() * botPresets.length)];
        setTimeout(() => {
          if (NR.pvpArena) {
            NR.pvpArena.startMatch({
              socket: null,
              room: 'OFFLINE_ARENA',
              playerNum: 1,
              opponentCustom: bot,
              isBot: true,
              mode: pvpMode
            });
          } else {
            NR.game.go('area');
          }
        }, 600);
      },

      setRelayUrl: function () {
        const current = (typeof localStorage !== 'undefined' && localStorage.getItem('nr_pvp_ws')) || '';
        const input = typeof window !== 'undefined' && window.prompt ?
          window.prompt('Enter WebSocket Relay Server URL (e.g. wss://my-relay.onrender.com or ws://localhost:3000):', current) : null;
        if (input !== null) {
          const trimmed = input.trim();
          if (trimmed && typeof localStorage !== 'undefined') {
            localStorage.setItem('nr_pvp_ws', trimmed);
            statusText = `RELAY SERVER SET: ${trimmed}`;
          } else if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('nr_pvp_ws');
            statusText = 'RELAY SERVER RESET TO DEFAULT HOST';
          }
          if (socket) {
            try { socket.close(); } catch (e) {}
            socket = null;
          }
        }
      },

      startQuickMatch: function () {
        statusText = 'CONNECTING TO NET-LINK...';
        let fallbackTimer = setTimeout(() => {
          if (!socket || socket.readyState !== (window.WebSocket && window.WebSocket.OPEN)) {
            statusText = 'SERVER UNREACHABLE - STARTING BOT DUEL...';
            setTimeout(() => this.startBotMatch(), 1000);
          }
        }, 2800);

        this.connectSocket(() => {
          clearTimeout(fallbackTimer);
          statusText = 'SEARCHING FOR 1v1 OPPONENT...';
          socket.send(JSON.stringify({
            type: 'quick_match',
            mode: pvpMode,
            custom: customModel.data
          }));
        }, () => {
          clearTimeout(fallbackTimer);
          statusText = 'SERVER UNREACHABLE - STARTING BOT DUEL...';
          setTimeout(() => this.startBotMatch(), 1000);
        });
      },

      createRoom: function () {
        statusText = 'CREATING PRIVATE DUEL ROOM...';
        this.connectSocket(() => {
          socket.send(JSON.stringify({
            type: 'create_room',
            mode: pvpMode,
            custom: customModel.data
          }));
        }, () => {
          statusText = 'SERVER UNREACHABLE - USE BOT DUEL OR SET RELAY';
        });
      },

      joinRoom: function (code) {
        statusText = `JOINING ROOM ${code}...`;
        this.connectSocket(() => {
          socket.send(JSON.stringify({
            type: 'join_room',
            room: code,
            custom: customModel.data
          }));
        }, () => {
          statusText = 'SERVER UNREACHABLE - USE BOT DUEL OR SET RELAY';
        });
      },

      connectSocket: function (onOpen, onError) {
        if (socket && socket.readyState === WebSocket.OPEN) {
          onOpen();
          return;
        }

        try {
          const wsUrl = this.getWsUrl();
          socket = new WebSocket(wsUrl);

          socket.onopen = () => {
            statusText = 'CONNECTED TO NET-LINK LOBBY';
            onOpen();
          };

          socket.onmessage = (event) => {
            try {
              const msg = JSON.parse(event.data);
              if (msg.type === 'room_created') {
                roomCode = msg.room;
                statusText = `ROOM CREATED: [ ${msg.room} ] - WAITING FOR OPPONENT`;
              } else if (msg.type === 'match_found') {
                statusText = `MATCH FOUND! ROOM: ${msg.room} - DEPLOYING ARENA...`;
                NR.game.pvp = true;
                NR.game.duel = true;
                setTimeout(() => {
                  if (NR.pvpArena) {
                    NR.pvpArena.startMatch({
                      socket: socket,
                      room: msg.room,
                      playerNum: msg.playerNum,
                      opponentCustom: msg.custom || null,
                      mode: msg.mode || pvpMode
                    });
                  } else {
                    NR.game.go('area');
                  }
                }, 800);
              } else if (msg.type === 'error') {
                statusText = `NET ERROR: ${msg.message}`;
              }
            } catch (e) {}
          };

          socket.onerror = () => {
            statusText = 'SERVER UNREACHABLE - LOCAL/BOT DUEL READY';
            if (onError) onError();
          };
        } catch (e) {
          statusText = 'OFFLINE DUEL MODE READY';
          if (onError) onError();
        }
      },

      draw: function (ctx) {
        const pal = NR.pal || {};
        const font = NR.font;
        const ui = NR.ui;
        const custom = customModel.data;
        const colors = getColorTheme(custom.primaryColor, custom.secondaryColor, custom.glowColor, custom.suit);

        ctx.fillStyle = '#070410';
        ctx.fillRect(0, 0, W, H);

        font.draw(ctx, 'NET-LINK // PVP MULTIPLAYER ARENA', W >> 1, 12, {
          s: 2,
          col: colors.priL,
          align: 'center',
          shadow: colors.priD
        });

        // Operative Call-sign & Title preview
        font.draw(ctx, `DEPLOYING AS: ${custom.callSign} [${custom.title}]`, W >> 1, 34, {
          s: 1,
          col: colors.secL,
          align: 'center'
        });

        // Status Panel
        ui.panel(ctx, 30, 48, W - 60, 24, { col: colors.pri, fill: '#0a0518', alpha: 0.9 });
        font.draw(ctx, statusText, W >> 1, 56, {
          s: 1,
          col: colors.glowL,
          align: 'center'
        });

        // Menu Buttons
        const customRelay = (typeof localStorage !== 'undefined' && localStorage.getItem('nr_pvp_ws')) || '';
        const btns = [
          `MODE: ${pvpMode === 'casual' ? 'CASUAL (EQUAL)' : 'RANKED'}`,
          'QUICK MATCH (1v1 ONLINE)',
          'PRACTICE DUEL (VS CYBER-BOT)',
          roomCode ? `ROOM CODE: ${roomCode} (SHARE WITH FRIEND)` : 'CREATE PRIVATE ROOM',
          'JOIN ROOM WITH CODE',
          customRelay ? `RELAY: ${customRelay.substring(0, 24)}...` : 'SET CUSTOM RELAY URL',
          'BACK TO MAIN MENU'
        ];

        const btnW = 250;
        const btnH = 17;
        const btnX = (W - btnW) >> 1;
        const startY = 76;
        const stepY = 22;

        for (let i = 0; i < btns.length; i++) {
          let icon = null;
          if (NR.art && NR.art.icon) {
            if (i === 0) icon = NR.art.icon.gear;
            else if (i === 1 || i === 2) icon = NR.art.icon.play;
            else if (i === 6) icon = NR.art.icon.quit;
            else icon = NR.art.icon.trophy;
          }
          ui.button(ctx, btns[i], btnX, startY + i * stepY, btnW, btnH, selectedIdx === i, {
            icon: icon
          });
        }

        font.draw(ctx, 'ARROWS / WASD MOVE - ENTER SELECT - ESC BACK', W >> 1, H - 12, {
          s: 1,
          col: pal.gry2 || '#6a5a92',
          align: 'center'
        });
      }
    };

    return screen;
  }

  // ==========================================
  // Initialization & Boot Hook
  // ==========================================
  function ensureTouchPads() {
    if (NR.touch && Array.isArray(NR.touch.pads)) {
      const dPad = NR.touch.pads.find(p => p.id === 'd');
      if (dPad) dPad.gl = '→';
    }
  }

  function initOperativeModule() {
    ensureTouchPads();
    customModel.load();
    hookPlayer();

    if (NR.screens && NR.screens.map) {
      updateMainMenu();
      NR.screens.map.pvp = createPvPArenaScreen();
    }

    // Hook asset baking to regenerate custom player sprite
    if (NR.assets && typeof NR.assets.bake === 'function') {
      const origBake = NR.assets.bake;
      NR.assets.bake = function (progress, done, fail) {
        origBake.call(NR.assets, progress, function () {
          try {
            customModel.rebake();
          } catch (e) {
            console.warn('[NR.custom] Post-bake rebake warning:', e);
          }
          if (done) done();
        }, fail);
      };
    } else {
      // If assets already baked or not using asset queue
      try {
        customModel.rebake();
      } catch (e) {}
    }
  }

  // Run on DOM ready or immediate if document loaded
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initOperativeModule);
    } else {
      initOperativeModule();
    }
  } else {
    initOperativeModule();
  }

})();
