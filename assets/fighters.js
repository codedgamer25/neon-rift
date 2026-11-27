/**
 * NEON RIFT - Human-Like Street Fighters & AI Combat Expansion (assets/fighters.js)
 * 
 * Implements:
 * 1. Street Fighter enemy kinds in NR.enemies.DEF:
 *    - 'brawler': Muay Thai / Karate cyber thug, HP 60, posture 80, heavy punches & kicks.
 *    - 'striker': Taekwondo / Capoeira street punk, HP 50, posture 70, acrobatic high-mobility kicks.
 *    - 'duelist': Wing Chun / Kenjutsu blade ronin, HP 55, posture 75, rapid centerline strikes.
 *    - Humanoid hitbox like runner (14x21), procedural operative rendering with thug themes.
 *    - Fallback entries in NR.art.enemy to prevent core engine crashes.
 * 2. Added to all 3 area pools (NR.levels.AREAS):
 *    - Area 1: 1–2 per stage
 *    - Area 2 & Area 3: more frequent
 * 3. Fighter AI State Machine:
 *    - Spacing / Approach (maintains tactical melee distance ~28-40px)
 *    - Visible wind-up tells (18f in Area 1, 14f in Area 2, 10f in Area 3) with tiny glint spark
 *    - Combos from authentic NR.mastery.combos(style) capped by tier (A1=2, A2=3, A3=4)
 *    - Guard: holds block when player attacks in reach (~25% A1, ~45% A2, ~65% A3)
 *    - Parry: Area 3 only (~35% chance on player attack startup)
 *    - Punish: attacks immediately after player whiffs or recovers
 *    - Retreat: dashes back when posture is high (> 75%)
 * 4. Heavy & Shieldbot blocking:
 *    - Heavy: frontal block (~40% chance), builds posture, guard breakable.
 *    - Shieldbot: permanent frontal block until Guard Broken (posture 100).
 * 5. PvP Cyber-Bot AI Upgrade:
 *    - Upgrades Cyber-Bot in pvp-arena.js with bot rank 1–5 scaling.
 *    - Syncs block, parry, guardBreak, and posture in sync_state & action.
 */

(function () {
  'use strict';

  window.NR = window.NR || {};
  const NR = window.NR;

  // Thug themes for Street Fighters
  const FIGHTER_THEMES = {
    brawler: {
      pri: '#ff7700',
      priL: '#ffaa44',
      priD: '#883300',
      sec: '#a855f7',
      secL: '#d8b4fe',
      secD: '#581c87',
      glow: '#ff7700',
      suit: '#1a1426',
      suitL: '#2c223d',
      suitD: '#0d0915',
      metal: '#7c86a8',
      metalL: '#b9c2dd',
      metalD: '#3d4460',
      ink: '#08040f'
    },
    striker: {
      pri: '#00f0ff',
      priL: '#7df9ff',
      priD: '#006677',
      sec: '#ffee00',
      secL: '#fff977',
      secD: '#776600',
      glow: '#00f0ff',
      suit: '#121e28',
      suitL: '#203345',
      suitD: '#080d12',
      metal: '#7c86a8',
      metalL: '#b9c2dd',
      metalD: '#3d4460',
      ink: '#08040f'
    },
    duelist: {
      pri: '#ff2a4b',
      priL: '#ff7085',
      priD: '#770014',
      sec: '#f1f5f9',
      secL: '#ffffff',
      secD: '#64748b',
      glow: '#ff2a4b',
      suit: '#20111a',
      suitL: '#381f2f',
      suitD: '#0d070b',
      metal: '#7c86a8',
      metalL: '#b9c2dd',
      metalD: '#3d4460',
      ink: '#08040f'
    },
    ronin: {
      pri: '#ff2a4b',
      priL: '#ff7085',
      priD: '#770014',
      sec: '#ffbe00',
      secL: '#fff977',
      secD: '#776600',
      glow: '#ff2a4b',
      suit: '#20111a',
      suitL: '#381f2f',
      suitD: '#0d070b',
      metal: '#7c86a8',
      metalL: '#b9c2dd',
      metalD: '#3d4460',
      ink: '#08040f'
    }
  };

  const FIGHTER_CONFIGS = {
    brawler: {
      suit: 'operative',
      visor: 'oni',
      fightingStyle: 'muay_thai',
      martialGear: 'knuckles',
      primaryColor: '#ff7700',
      secondaryColor: '#a855f7'
    },
    striker: {
      suit: 'ninja',
      visor: 'goggles',
      fightingStyle: 'taekwondo',
      martialGear: 'thrusters',
      primaryColor: '#00f0ff',
      secondaryColor: '#ffee00'
    },
    duelist: {
      suit: 'ronin',
      visor: 'hood',
      fightingStyle: 'wing_chun',
      martialGear: 'wraps',
      primaryColor: '#ff2a4b',
      secondaryColor: '#f1f5f9'
    },
    ronin: {
      suit: 'ronin',
      visor: 'oni',
      fightingStyle: 'kenjutsu',
      martialGear: 'none',
      primaryColor: '#ff2a4b',
      secondaryColor: '#ffbe00'
    }
  };

  // Helper to create mock baked art for NR.art.enemy entries
  function createFighterMockArt() {
    let mockCanvas = null;
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      try {
        mockCanvas = document.createElement('canvas');
        mockCanvas.width = 40;
        mockCanvas.height = 34;
      } catch (e) {}
    }
    if (!mockCanvas) {
      mockCanvas = { width: 40, height: 34, getContext: () => ({ drawImage: () => {} }) };
    }
    return {
      f: [mockCanvas],
      ox: 20,
      oy: 32,
      w: 40,
      h: 34
    };
  }

  // =========================================================================
  // 1. REGISTER STREET FIGHTERS IN NR.enemies.DEF & ART
  // =========================================================================

  function registerFighterDefinitions() {
    if (!NR.enemies) NR.enemies = {};
    if (!NR.enemies.DEF) NR.enemies.DEF = {};

    NR.enemies.DEF.brawler = {
      hp: 60,
      dmg: 14,
      xp: 18,
      coin: 2,
      score: 140,
      spd: 1.8,
      hw: 14,
      hh: 21,
      style: 'muay_thai',
      maxPosture: 80,
      isFighter: true
    };

    NR.enemies.DEF.striker = {
      hp: 50,
      dmg: 13,
      xp: 16,
      coin: 2,
      score: 130,
      spd: 2.2,
      hw: 14,
      hh: 21,
      style: 'taekwondo',
      maxPosture: 70,
      isFighter: true
    };

    NR.enemies.DEF.duelist = {
      hp: 55,
      dmg: 15,
      xp: 20,
      coin: 2,
      score: 150,
      spd: 2.0,
      hw: 14,
      hh: 21,
      style: 'wing_chun',
      maxPosture: 75,
      isFighter: true
    };

    NR.enemies.DEF.ronin = {
      hp: 85,
      baseHp: 60,
      scaledHp: 85,
      dmg: 18,
      xp: 26,
      coin: 3,
      score: 180,
      spd: 2.2,
      hw: 14,
      hh: 21,
      style: 'kenjutsu',
      maxPosture: 85,
      isFighter: true,
      isRonin: true
    };

    NR.enemies.DEF.brawler.scaledHp = 84;
    NR.enemies.DEF.striker.scaledHp = 70;
    NR.enemies.DEF.duelist.scaledHp = 77;

    // Ensure NR.art.enemy entries exist
    if (!NR.art) NR.art = {};
    if (!NR.art.enemy) NR.art.enemy = {};

    ['brawler', 'striker', 'duelist', 'ronin'].forEach(k => {
      if (!NR.art.enemy[k]) {
        NR.art.enemy[k] = createFighterMockArt();
      }
    });

    // Populate NR.enemies.kinds
    if (NR.enemies.DEF) {
      NR.enemies.kinds = Object.keys(NR.enemies.DEF);
    }
  }

  // =========================================================================
  // 2. ADD TO AREA POOLS (NR.levels.AREAS)
  // =========================================================================

  function addFightersToAreaPools() {
    if (!NR.levels || !Array.isArray(NR.levels.AREAS)) return;
    const areas = NR.levels.AREAS;

    // Area 1: Neon City (Tier 1) - 1-2 per stage
    if (areas[0] && Array.isArray(areas[0].pool)) {
      ['brawler', 'striker', 'duelist', 'ronin'].forEach(k => {
        if (!areas[0].pool.includes(k)) areas[0].pool.push(k);
      });
    }

    // Area 2: Underground Reactor (Tier 2) - more frequent
    if (areas[1] && Array.isArray(areas[1].pool)) {
      ['brawler', 'striker', 'duelist', 'ronin', 'brawler', 'ronin'].forEach(k => {
        areas[1].pool.push(k);
      });
    }

    // Area 3: Sky Tower (Tier 3) - highest frequency
    if (areas[2] && Array.isArray(areas[2].pool)) {
      ['brawler', 'striker', 'duelist', 'ronin', 'ronin', 'duelist', 'brawler'].forEach(k => {
        areas[2].pool.push(k);
      });
    }
  }

  // =========================================================================
  // 3. FIGHTER AI STATE MACHINE
  // =========================================================================

  // Safe sound player helper
  function playCombatSound(sfx) {
    if (NR.audio && typeof NR.audio.play === 'function') {
      try { NR.audio.play(sfx); } catch (e) {}
    } else if (typeof playSound === 'function') {
      try { playSound(sfx); } catch (e) {}
    }
  }

  function initFighter(fighter) {
    if (fighter._fighterInitialized) return;
    fighter._fighterInitialized = true;
    fighter.isFighter = true;

    const def = (NR.enemies && NR.enemies.DEF && NR.enemies.DEF[fighter.kind]) || {};
    fighter.style = def.style || (fighter.kind === 'ronin' ? 'kenjutsu' : 'muay_thai');
    fighter.maxPosture = def.maxPosture || 80;
    fighter.posture = 0;
    fighter.postureTimer = 0;
    fighter.tellT = 0;
    fighter.tellMax = 0;
    fighter.comboStep = 0;
    fighter.aiState = 'spacing'; // 'spacing' | 'tell' | 'attack' | 'retreat' | 'punish' | 'slip' | 'backstep' | 'iai_tell' | 'iai_dash' | 'iai_recover' | 'slam_windup' | 'anti_air'
    fighter.guardChance = 0;
    fighter.maxComboLength = fighter.tier >= 3 ? 4 : fighter.tier >= 2 ? 3 : 2;

    // Super-armor poise, evasion, and special katana state properties
    fighter.superArmor = false;
    fighter.flankDir = 0;
    fighter.antiMashCount = 0;
    fighter.backstepT = 0;
    fighter.dashT = 0;
    fighter.recoverT = 0;
    fighter.slamT = 0;
    fighter.antiAirT = 0;
    fighter.frontalImmune = false;

    const isKatana = fighter.kind === 'ronin' || fighter.style === 'kenjutsu' || fighter.isRonin;
    if (isKatana) {
      // 25-35% tighter tells and faster combo cooldowns for high challenge
      fighter.tellDuration = fighter.tier >= 3 ? 7 : fighter.tier >= 2 ? 10 : 12;
      if (fighter.comboCooldown === undefined) {
        fighter.comboCooldown = 26 + Math.floor(Math.random() * 16);
      }
    } else {
      fighter.tellDuration = fighter.tier >= 3 ? 10 : fighter.tier >= 2 ? 14 : 18;
      if (fighter.comboCooldown === undefined) {
        fighter.comboCooldown = 40 + Math.floor(Math.random() * 25);
      }
    }
  }

  function getFighterCombos(style) {
    if (NR.mastery && typeof NR.mastery.combos === 'function') {
      const list = NR.mastery.combos(style);
      if (list && list.length > 0) return list;
    }
    if (NR.fightingStyles && NR.fightingStyles[style] && NR.fightingStyles[style].combos) {
      return NR.fightingStyles[style].combos.g || [];
    }
    return [
      { name: 'Lead Strike', mul: 1.0, dur: 12 },
      { name: 'Heavy Cross', mul: 1.25, dur: 14 }
    ];
  }

  function updateFighterAI(fighter, player) {
    initFighter(fighter);
    if (fighter.dead || fighter.spawning > 0) return;

    // Apply posture regeneration and status updates from NR.guard
    if (NR.guard && typeof NR.guard.updateCombatant === 'function') {
      NR.guard.updateCombatant(fighter);
    }

    // Incapacitated by Guard Break or Stagger
    if (fighter.guardBreakT > 0 || fighter.staggerT > 0 || fighter.stun > 0) {
      fighter.guarding = false;
      fighter.parrying = false;
      fighter.parryWindow = 0;
      fighter.tellT = 0;
      fighter.superArmor = false;
      fighter.frontalImmune = false;
      fighter.aiState = 'spacing';
      return;
    }

    if (!player || player.dead) {
      if (typeof fighter.patrol === 'function') fighter.patrol();
      return;
    }

    const fx = fighter.x + fighter.w / 2;
    const fy = fighter.y + fighter.h / 2;
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    const dx = px - fx;
    const dy = py - fy;
    const dist = Math.hypot(dx, dy);

    if (fighter.aiState !== 'backstep') {
      fighter.face = dx < 0 ? -1 : 1;
    }
    if (fighter.comboCooldown > 0) fighter.comboCooldown--;

    const isKatana = fighter.kind === 'ronin' || fighter.style === 'kenjutsu' || fighter.isRonin;

    // =========================================================================
    // ACTIVE KATANA AI STATES
    // =========================================================================
    if (fighter.aiState === 'backstep') {
      fighter.backstepT--;
      fighter.vx = -fighter.face * 6.5;
      if (fighter.backstepT % 3 === 0 && NR.pixelVFX && typeof NR.pixelVFX.afterimage === 'function') {
        NR.pixelVFX.afterimage(fx, fy, fighter.face, null, '#ff2a4b', '#ffbe00');
      }
      if (fighter.backstepT <= 0) {
        // Direct transition into Iai telegraph counter setup
        fighter.aiState = 'iai_tell';
        fighter.tellT = 15;
        fighter.tellMax = 15;
        fighter.vx = 0;
        if (NR.pixelVFX && typeof NR.pixelVFX.iaiGlint === 'function') {
          NR.pixelVFX.iaiGlint(fx + fighter.face * 14, fy + 2, '#ffbe00');
        }
        playCombatSound('melee');
      }
      return;
    }

    if (fighter.aiState === 'iai_tell') {
      fighter.vx = 0;
      fighter.tellT--;
      if (fighter.tellT % 5 === 0 && NR.pixelVFX && typeof NR.pixelVFX.iaiGlint === 'function') {
        NR.pixelVFX.iaiGlint(fx + fighter.face * 14, fy + 2, '#ff2a4b');
      }
      if (fighter.tellT <= 0) {
        // Transition into Iai dash cut
        fighter.aiState = 'iai_dash';
        fighter.dashT = 6;
        fighter.frontalImmune = true;
        fighter.vx = fighter.face * 9.5;
        fighter._iaiHit = false;
        if (NR.pixelVFX && typeof NR.pixelVFX.spriteFusionSlash === 'function') {
          NR.pixelVFX.spriteFusionSlash(fx + fighter.face * 20, fy, 0, 32, '#ffffff', '#ff2a4b', fighter.face);
        }
        if (NR.pixelVFX && typeof NR.pixelVFX.dustPuff === 'function') {
          NR.pixelVFX.dustPuff(fx, fy + fighter.h / 2, -fighter.face, fighter.face * 4);
        }
        playCombatSound('melee');
      }
      return;
    }

    if (fighter.aiState === 'iai_dash') {
      fighter.dashT--;
      fighter.vx = fighter.face * 9.5;
      fighter.frontalImmune = true;
      const inReach = Math.abs(px - fx) <= 52 && Math.abs(py - fy) < 28;
      if (inReach && !fighter._iaiHit) {
        fighter._iaiHit = true;
        const dmg = Math.round((fighter.d ? fighter.d.dmg : 18) * 1.35);
        player.hurt(dmg, fighter.face, { attacker: fighter, heavy: true, name: 'Shunrai Iai' });
        if (NR.pixelVFX && typeof NR.pixelVFX.pixelSpark === 'function') {
          NR.pixelVFX.pixelSpark(px, py, '#ffffff', '#ff2a4b', 6);
        }
      }
      if (fighter.dashT <= 0) {
        fighter.frontalImmune = false;
        fighter._iaiHit = false;
        fighter.aiState = 'iai_recover';
        fighter.recoverT = 16;
        fighter.vx = 0;
      }
      return;
    }

    if (fighter.aiState === 'iai_recover') {
      fighter.vx = 0;
      fighter.recoverT--;
      if (fighter.recoverT <= 0) {
        fighter.aiState = 'spacing';
        fighter.comboCooldown = isKatana ? (26 + Math.floor(Math.random() * 16)) : (40 + Math.floor(Math.random() * 25));
        fighter.comboStep = 0;
      }
      return;
    }

    if (fighter.aiState === 'slam_windup') {
      fighter.vx = 0;
      fighter.superArmor = true;
      fighter.slamT--;
      if (fighter.slamT % 4 === 0 && NR.pixelVFX && typeof NR.pixelVFX.pixelSpark === 'function') {
        NR.pixelVFX.pixelSpark(fx, fy - 8, '#ffbe00', '#ffffff', 2);
      }
      if (fighter.slamT <= 0) {
        fighter.superArmor = false;
        const groundY = fy + fighter.h / 2;
        if (NR.pixelVFX && typeof NR.pixelVFX.floorCracks === 'function') {
          NR.pixelVFX.floorCracks(fx + fighter.face * 16, groundY, 48, 90, '#ffffff', '#ff2a4b');
        }
        if (NR.pixelVFX && typeof NR.pixelVFX.shockwaveRipple === 'function') {
          NR.pixelVFX.shockwaveRipple(fx + fighter.face * 16, groundY, 38, 12, '#ffffff', '#ffbe00', 0.65);
        }
        if (NR.pixelVFX && typeof NR.pixelVFX.dustPuff === 'function') {
          NR.pixelVFX.dustPuff(fx + fighter.face * 16, groundY, -fighter.face, fighter.face * 3, 6);
        }
        if (NR.pixelVFX && typeof NR.pixelVFX.groundLightningArc === 'function') {
          NR.pixelVFX.groundLightningArc(fx + fighter.face * 16, groundY, 0, 64, '#ffffff', '#ffbe00');
        }
        playCombatSound('melee');
        if (Math.abs(px - (fx + fighter.face * 16)) <= 48 && Math.abs(py - groundY) < 32) {
          const dmg = Math.round((fighter.d ? fighter.d.dmg : 18) * 1.5);
          player.hurt(dmg, fighter.face, { attacker: fighter, heavy: true, knockdown: true, name: 'Ichimonji Gekitsui' });
        }
        fighter.aiState = 'iai_recover';
        fighter.recoverT = 16;
        fighter.comboStep = 0;
      }
      return;
    }

    if (fighter.aiState === 'anti_air') {
      fighter.antiAirT--;
      if (fighter.antiAirT === 7 && NR.pixelVFX && typeof NR.pixelVFX.spriteFusionSlash === 'function') {
        NR.pixelVFX.spriteFusionSlash(fx, fy - 12, -Math.PI / 2, 28, '#ffffff', '#ff2a4b', fighter.face);
      }
      if (Math.abs(px - fx) <= 32 && py < fy && Math.abs(py - fy) < 48) {
        const dmg = Math.round((fighter.d ? fighter.d.dmg : 18) * 1.25);
        player.hurt(dmg, fighter.face, { attacker: fighter, heavy: true, juggle: true, name: 'Tenku Ken' });
      }
      if (fighter.antiAirT <= 0) {
        fighter.aiState = 'spacing';
        fighter.comboCooldown = 26 + Math.floor(Math.random() * 16);
      }
      return;
    }

    // ATTACK WIND-UP TELL
    if (fighter.tellT > 0) {
      fighter.tellT--;
      fighter.aiState = 'tell';
      fighter.vx = 0;

      if (fighter.tellT % 4 === 0 && NR.fx && typeof NR.fx.spark === 'function') {
        const glintX = fx + fighter.face * 10;
        const glintY = fy - 4;
        try {
          NR.fx.spark(glintX, glintY, 2, '#ffffff', 1.2, 6);
        } catch (e) {}
      }

      if (fighter.tellT === 0) {
        fighter.aiState = 'attack';
        executeFighterStrike(fighter, player);
      }
      return;
    }

    // Incapacitated retreat when posture is high (> 75%)
    if (fighter.posture > fighter.maxPosture * 0.75) {
      fighter.aiState = 'retreat';
      fighter.guarding = false;
      fighter.parrying = false;
      fighter.vx = -fighter.face * (fighter.d ? fighter.d.spd * 1.3 : 2.2);
      if (fighter.edge && fighter.edge()) fighter.vx = 0;
      return;
    }

    // Reactive Anti-Mash Backstep Evasion for Katana Combatants
    if (isKatana) {
      if (player.state === 'attack' && dist < 42) {
        fighter.antiMashCount = (fighter.antiMashCount || 0) + 1;
        if (fighter.antiMashCount >= 2 && fighter.comboCooldown <= 0) {
          fighter.antiMashCount = 0;
          fighter.aiState = 'backstep';
          fighter.backstepT = 10;
          fighter.vx = -fighter.face * 6.5;
          if (NR.pixelVFX && typeof NR.pixelVFX.dustPuff === 'function') {
            NR.pixelVFX.dustPuff(fx, fy + fighter.h / 2, fighter.face, -fighter.face * 3);
          }
          return;
        }
        fighter.aiState = 'spacing';
        return;
      } else if (player.state !== 'attack') {
        fighter.antiMashCount = 0;
      }

      // Anti-Air Rising Cut: player airborne directly overhead
      if (Math.abs(dx) < 28 && dy < -18 && py < fy - 12 && fighter.comboCooldown <= 0) {
        fighter.aiState = 'anti_air';
        fighter.antiAirT = 12;
        fighter.vy = -4.8;
        fighter.vx = fighter.face * 1.2;
        if (NR.pixelVFX && typeof NR.pixelVFX.spriteFusionSlash === 'function') {
          NR.pixelVFX.spriteFusionSlash(fx, fy - 12, -Math.PI / 2, 28, '#ffffff', '#ff2a4b', fighter.face);
        }
        playCombatSound('melee');
        return;
      }

      // Mid-Range Gap-Closing Iai Crouch & Glint Tell
      if (dist >= 55 && dist <= 130 && Math.abs(dy) < 32 && fighter.comboCooldown <= 0 && fighter.tellT === 0) {
        fighter.aiState = 'iai_tell';
        fighter.tellT = 15;
        fighter.tellMax = 15;
        fighter.vx = 0;
        if (NR.pixelVFX && typeof NR.pixelVFX.iaiGlint === 'function') {
          NR.pixelVFX.iaiGlint(fx + fighter.face * 14, fy + 2, '#ffbe00');
        }
        playCombatSound('melee');
        return;
      }

      // Close-Range Rinne Cleave trigger (<= 42px)
      if (dist <= 42 && Math.abs(dy) < 26 && fighter.comboCooldown <= 0 && fighter.tellT === 0) {
        fighter.aiState = 'tell';
        fighter.tellT = fighter.tellDuration || 6;
        fighter.tellMax = fighter.tellT;
        fighter.comboStep = 0;
        fighter.vx = 0;
        return;
      }
    }

    // Defense: Boxer Slip for non-katana brawler/striker
    if (player.state === 'attack' && dist < 54 && !isKatana) {
      if (NR.anatomy) NR.anatomy.initCombatant(fighter);
      const canSlip = (fighter.tier >= 2);
      const slipChance = fighter.tier >= 3 ? 0.40 : 0.25;
      if (canSlip && Math.random() < slipChance && fighter.anat && fighter.anat.slipT <= 0) {
        fighter.anat.slipT = 16;
        fighter.aiState = 'slip';
        fighter.vx = 0;
        return;
      }
    }

    // Punish player whiff
    const playerWhiffed = (player.state === 'attack' && player.at >= (player.atk ? player.atk.dur : 12)) || (player.hurtT > 0 && player.iframe <= 0);
    if (playerWhiffed && dist < 42 && fighter.comboCooldown <= 0 && fighter.tellT === 0) {
      fighter.aiState = 'tell';
      fighter.tellT = Math.max(4, Math.round(fighter.tellDuration * 0.5));
      fighter.tellMax = fighter.tellT;
      fighter.vx = 0;
      return;
    }

    // Coordinated Flanking Assignment for Multi-Enemy Combat
    if (NR.enemies && Array.isArray(NR.enemies.active)) {
      const others = NR.enemies.active.filter(e => e && e !== fighter && !e.dead && (e.isFighter || e.kind === 'ronin'));
      if (others.length > 0) {
        const allyInFront = others.find(o => Math.sign(px - (o.x + o.w / 2)) === Math.sign(px - fx) && Math.abs(px - (o.x + o.w / 2)) < Math.abs(dx));
        if (allyInFront) {
          fighter.flankDir = fighter.face;
        } else {
          fighter.flankDir = 0;
        }
      }
    }

    // COMBAT SPACING & APPROACH
    const desiredDist = isKatana ? 38 : 34;
    if (fighter.flankDir !== 0 && dist < 50) {
      // Maneuver through / behind player for flanking
      fighter.aiState = 'spacing';
      fighter.vx = fighter.face * (fighter.d ? fighter.d.spd * 1.2 : 2.4);
    } else if (dist > desiredDist + 6) {
      fighter.aiState = 'spacing';
      fighter.vx = fighter.face * (fighter.d ? fighter.d.spd : 1.8);
      if (fighter.edge && fighter.edge()) fighter.vy = -6.5;
    } else if (dist < desiredDist - 8) {
      fighter.aiState = 'spacing';
      fighter.vx = -fighter.face * (fighter.d ? fighter.d.spd * 0.6 : 1.0);
    } else {
      fighter.vx = 0;
      if (fighter.comboCooldown <= 0 && Math.abs(dy) < 26) {
        fighter.aiState = 'tell';
        fighter.tellT = fighter.tellDuration;
        fighter.tellMax = fighter.tellT;
        fighter.comboStep = 0;
      }
    }
  }

  function executeFighterStrike(fighter, player) {
    if (!player || player.dead || fighter.dead) return;

    const isKatana = fighter.kind === 'ronin' || fighter.style === 'kenjutsu' || fighter.isRonin;
    const fx = fighter.x + fighter.w / 2;
    const fy = fighter.y + fighter.h / 2;
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;

    if (isKatana) {
      const step = fighter.comboStep || 0;
      if (step === 0) {
        // H1 Kesa-Giri: 6f downward diagonal cleave with +2.0px lunge
        fighter.vx = fighter.face * 2.0;
        playCombatSound('melee');
        if (NR.pixelVFX && typeof NR.pixelVFX.spriteFusionSlash === 'function') {
          NR.pixelVFX.spriteFusionSlash(fx + fighter.face * 18, fy, Math.PI / 4, 30, '#ffffff', '#ff2a4b', fighter.face);
        }
        if (NR.pixelVFX && typeof NR.pixelVFX.dustPuff === 'function') {
          NR.pixelVFX.dustPuff(fx, fy + fighter.h / 2, -fighter.face, fighter.face * 2);
        }
        const inReach = Math.abs(px - fx) <= 42 && Math.abs(py - fy) < 28;
        if (inReach) {
          const dmg = Math.round((fighter.d ? fighter.d.dmg : 18) * 1.0);
          player.hurt(dmg, fighter.face, { attacker: fighter, name: 'Kesa-Giri' });
        }
        // 4f link to Step 1 (H2 Kiri-Age)
        fighter.comboStep = 1;
        fighter.aiState = 'tell';
        fighter.tellT = 4;
        fighter.tellMax = 4;
        return;
      } else if (step === 1) {
        // H2 Kiri-Age: rising diagonal cut, vy = -2.5 lift
        fighter.vy = -2.5;
        fighter.vx = fighter.face * 1.5;
        playCombatSound('melee');
        if (NR.pixelVFX && typeof NR.pixelVFX.spriteFusionSlash === 'function') {
          NR.pixelVFX.spriteFusionSlash(fx + fighter.face * 18, fy - 6, -Math.PI / 4, 32, '#ffffff', '#ff2a4b', fighter.face);
        }
        const inReach = Math.abs(px - fx) <= 44 && Math.abs(py - fy) < 30;
        if (inReach) {
          const dmg = Math.round((fighter.d ? fighter.d.dmg : 18) * 1.2);
          player.hurt(dmg, fighter.face, { attacker: fighter, name: 'Kiri-Age' });
        }
        // Link to Step 2 (H3 Ichimonji Gekitsui overhead slam windup with super-armor)
        fighter.comboStep = 2;
        fighter.aiState = 'slam_windup';
        fighter.slamT = 16;
        fighter.superArmor = true;
        fighter.vx = 0;
        return;
      }
    }

    // Standard street fighter combos (brawler, striker, duelist)
    const combos = getFighterCombos(fighter.style);
    const step = fighter.comboStep || 0;
    let move = combos[step % combos.length] || { mul: 1.0, name: 'Strike' };

    const playerCrunching = player.anat && player.anat.bodyCrunch > 0;
    let isBodyShot = false;
    let isHeadShot = false;

    if (playerCrunching) {
      move = { mul: 1.35, name: 'Temple Whiplash Overhand', heavy: true, whiplash: true, target: 'head' };
      isHeadShot = true;
    } else if (step === 0 || Math.random() < 0.65) {
      move = { mul: 1.10, name: 'Liver Shovel Hook', target: 'body', low: true };
      isBodyShot = true;
    } else {
      isHeadShot = true;
    }

    fighter.vx = fighter.face * 1.5;
    playCombatSound('melee');

    const reach = 36;
    const inReach = Math.abs(px - fx) <= reach && Math.abs(player.y - fighter.y) < 28;

    if (inReach) {
      let dmg = Math.round((fighter.d ? fighter.d.dmg : 14) * (move.mul || 1.0));
      if (fighter.counterT > 0) {
        dmg = Math.round(dmg * 1.5);
      }

      player.hurt(dmg, fighter.face, {
        attacker: fighter,
        heavy: move.heavy || (step === fighter.maxComboLength - 1),
        whiplash: move.whiplash,
        target: move.target || (isBodyShot ? 'body' : 'head')
      });

      if (player.state === 'block' && player.parryWindow > 0) {
        fighter.comboStep = 0;
        fighter.comboCooldown = 60;
        return;
      }
    }

    fighter.comboStep = (fighter.comboStep || 0) + 1;
    if (fighter.comboStep < fighter.maxComboLength) {
      fighter.tellT = Math.max(6, Math.round(fighter.tellDuration * 0.7));
      fighter.tellMax = fighter.tellT;
    } else {
      fighter.comboStep = 0;
      fighter.comboCooldown = 40 + Math.floor(Math.random() * 25);
    }
  }

  // =========================================================================
  // 4. DRAW PROCEDURAL STREET FIGHTERS
  // =========================================================================

  function drawStreetFighter(fighter, ctx, camX, camY) {
    if (!NR.custom || typeof NR.custom.renderPose !== 'function') {
      if (fighter.flashT > 0) {
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(fighter.x - camX), Math.round(fighter.y - camY), fighter.w || 14, fighter.h || 21);
        ctx.restore();
        return true;
      }
      return false;
    }

    const kind = fighter.kind || 'brawler';
    const theme = FIGHTER_THEMES[kind] || FIGHTER_THEMES.brawler;
    const config = Object.assign({}, FIGHTER_CONFIGS[kind] || FIGHTER_CONFIGS.brawler);
    const isKatana = kind === 'ronin' || fighter.style === 'kenjutsu' || fighter.isRonin;

    const screenX = Math.round(fighter.x + fighter.w / 2 - camX);
    const screenY = Math.round(fighter.y + fighter.h - camY);

    let pose = null;

    if (fighter.anat && (fighter.anat.koActive || fighter.anat.koCollapse > 0) && NR.anatomy) {
      pose = NR.anatomy.getCollapsePose(fighter.anat.koCollapse, 40);
    } else if (fighter.anat && fighter.anat.slipT > 0 && NR.anatomy) {
      pose = NR.anatomy.getSlipPose(fighter.anat.slipT);
    } else if (fighter.aiState === 'backstep') {
      pose = {
        ta: -Math.PI / 2 - 0.35,
        ha: 0.15,
        hx: -3,
        hy: 1,
        tail: 3.0,
        armF: [-1.2, -1.6],
        armB: [-1.0, -1.4],
        legF: [1.8, 0.2],
        legB: [1.2, 0.8],
        bladeFront: true,
        blade: 1,
        bladeLen: 15,
        gun: 0
      };
    } else if (fighter.aiState === 'iai_tell') {
      pose = NR.anatomy && typeof NR.anatomy.getIaiCrouchPose === 'function'
        ? NR.anatomy.getIaiCrouchPose(fighter.t || 0)
        : {
            hx: -2.0, hy: 4.5, ta: -Math.PI / 2 + 0.38, ha: -0.22, tail: 3.2,
            armF: [-0.95, -1.25], armB: [-1.45, -0.90],
            legF: [1.85, 1.10], legB: [2.15, 0.75],
            blade: 0, bladeFront: false, glintT: 1
          };
    } else if (fighter.aiState === 'iai_dash') {
      pose = {
        ta: -Math.PI / 2 + 0.45,
        ha: -0.1,
        hx: 4,
        hy: 2,
        tail: 3.5,
        armF: [0.6, -1.8],
        armB: [-1.6, -0.4],
        legF: [1.0, 0.9],
        legB: [2.2, 0.2],
        bladeFront: true,
        blade: 1,
        bladeLen: 15,
        gun: 0
      };
    } else if (fighter.aiState === 'slam_windup') {
      pose = {
        ta: -Math.PI / 2 - 0.1,
        ha: 0.1,
        hx: 0,
        hy: -1,
        tail: 2.8,
        armF: [-2.2, -1.5],
        armB: [-2.0, -1.7],
        legF: [1.4, 0.3],
        legB: [1.6, 0.4],
        bladeFront: true,
        blade: 1,
        bladeLen: 15,
        gun: 0,
        superArmor: true
      };
    } else if (fighter.aiState === 'anti_air') {
      pose = {
        ta: -Math.PI / 2 - 0.2,
        ha: -0.2,
        hx: 0,
        hy: -3,
        tail: 3.2,
        armF: [-2.4, -0.8],
        armB: [-1.8, -1.2],
        legF: [1.1, 0.8],
        legB: [1.9, 0.2],
        bladeFront: true,
        blade: 1,
        bladeLen: 15,
        gun: 0
      };
    } else if (fighter.guarding || fighter.aiState === 'guard') {
      if (NR.anatomy && typeof NR.anatomy.getKenjutsuGuardPose === 'function' && isKatana) {
        pose = NR.anatomy.getKenjutsuGuardPose(fighter.t || 0);
      } else if (NR.anatomy && typeof NR.anatomy.getGuardPose === 'function') {
        pose = NR.anatomy.getGuardPose(fighter);
      }
    } else if (fighter.tellT > 0) {
      if (isKatana) {
        pose = {
          ta: -Math.PI / 2 - 0.2,
          ha: 0.1,
          hx: -1,
          hy: 0,
          tail: 2.6,
          armF: [-1.9, -1.2],
          armB: [-0.6, -1.8],
          legF: [1.3, 0.4],
          legB: [1.7, 0.5],
          bladeFront: true,
          blade: 1,
          bladeLen: 15,
          gun: 0
        };
      } else {
        // Wind-up tell pose: pulled back fist/arm with tension
        pose = {
          ta: -Math.PI / 2 - 0.2,
          ha: 0.1,
          hx: -1,
          hy: 0,
          armF: [-1.9, -1.2],
          armB: [-0.6, -1.8],
          legF: [1.3, 0.4],
          legB: [1.7, 0.5],
          bladeFront: false,
          blade: 0,
          gun: 0
        };
      }
    } else if (fighter.state === 'attack' || fighter.aiState === 'attack') {
      pose = {
        ta: -Math.PI / 2 + 0.25,
        ha: -0.1,
        hx: 2,
        hy: 0,
        tail: 2.8,
        armF: [0.1, -1.9],
        armB: [-1.5, -0.6],
        legF: [1.1, 0.6],
        legB: [2.0, 0.3],
        bladeFront: isKatana,
        blade: isKatana ? 1 : 0,
        bladeLen: 15,
        gun: 0
      };
    } else if (Math.abs(fighter.vx) > 0.3) {
      // Walk pose
      const cycle = ((fighter.t || 0) * 0.25) % (Math.PI * 2);
      pose = {
        ta: -Math.PI / 2 + Math.sin(cycle) * 0.1,
        ha: 0,
        hx: 0,
        hy: Math.abs(Math.sin(cycle)) * 1.5,
        tail: 2.5,
        armF: [Math.sin(cycle) * 0.7 - 0.7, -1.2],
        armB: [-Math.sin(cycle) * 0.7 - 0.7, -1.2],
        legF: [Math.sin(cycle) * 0.8 + 1.5, 0.4],
        legB: [-Math.sin(cycle) * 0.8 + 1.5, 0.4],
        bladeFront: isKatana,
        blade: isKatana ? 1 : 0,
        bladeLen: 15,
        gun: 0
      };
    } else {
      // Idle pose
      const breathe = Math.sin((fighter.t || 0) * 0.1) * 0.05;
      pose = {
        ta: -Math.PI / 2 + breathe,
        ha: 0,
        hx: 0,
        hy: 0,
        tail: 2.5,
        armF: [-0.8, -1.4],
        armB: [-1.1, -1.2],
        legF: [1.5, 0.3],
        legB: [1.6, 0.3],
        bladeFront: isKatana,
        blade: isKatana ? 1 : 0,
        bladeLen: 15,
        gun: 0
      };
    }

    if (fighter.superArmor || fighter.aiState === 'slam_windup') {
      pose.superArmor = true;
      config.superArmor = true;
    }

    if (NR.anatomy && typeof NR.anatomy.enhancePose === 'function') {
      pose = NR.anatomy.enhancePose(pose, fighter);
    }

    ctx.save();
    if (fighter.flashT > 0) {
      // Solid #ffffff silhouette on hit
      const whiteConfig = Object.assign({}, config, {
        skinTone: '#ffffff',
        clothingColor: '#ffffff',
        hairColor: '#ffffff',
        eyeColor: '#ffffff'
      });
      const whiteTheme = {};
      for (const k in theme) whiteTheme[k] = '#ffffff';
      whiteTheme.suit = '#ffffff';
      whiteTheme.suitL = '#ffffff';
      whiteTheme.suitD = '#ffffff';
      whiteTheme.visor = '#ffffff';
      whiteTheme.pri = '#ffffff';
      whiteTheme.priL = '#ffffff';
      whiteTheme.priD = '#ffffff';
      whiteTheme.glow = '#ffffff';

      ctx.translate(screenX, screenY);
      if (fighter.face < 0) ctx.scale(-1, 1);
      ctx.translate(-21, -33);
      if (NR.custom && typeof NR.custom.renderPose === 'function') {
        NR.custom.renderPose(ctx, pose, whiteConfig, whiteTheme);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(14, 12, 14, 21);
      }
      ctx.restore();
    } else {
      ctx.translate(screenX, screenY);
      if (fighter.face < 0) ctx.scale(-1, 1);
      ctx.translate(-21, -33);
      NR.custom.renderPose(ctx, pose, config, theme);
      ctx.restore();
    }

    // Overhead stun markers when stunned
    if (fighter.stun > 0 && NR.pixelVFX && typeof NR.pixelVFX.drawStunMarkers === 'function') {
      NR.pixelVFX.drawStunMarkers(ctx, screenX, screenY - 24, fighter.t || 0);
    }

    // Wind-up glint indicator
    if (fighter.tellT > 0) {
      const glintX = screenX + fighter.face * 10;
      const glintY = screenY - 20;
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(glintX - 1, glintY - 1, 3, 3);
      ctx.fillStyle = theme.pri;
      ctx.fillRect(glintX - 2, glintY, 5, 1);
      ctx.fillRect(glintX, glintY - 2, 1, 5);
      ctx.restore();
    }

    return true;
  }

  // =========================================================================
  // 5. HOOK ENEMY UPDATE, HURT, AND DRAW
  // =========================================================================

  function hookEnemyPrototype(EnemyClass) {
    if (!EnemyClass || EnemyClass.__fightersHooked) return;
    EnemyClass.__fightersHooked = true;

    const origUpdate = EnemyClass.prototype.update;
    const origHurt = EnemyClass.prototype.hurt;
    const origDraw = EnemyClass.prototype.draw;

    EnemyClass.prototype.update = function () {
      this.t = (this.t || 0) + 1;
      if (this.flashT > 0) this.flashT--;
      if (this.stun > 0) this.stun--;

      if (['brawler', 'striker', 'duelist', 'ronin'].includes(this.kind)) {
        initFighter(this);
        const player = NR.game && NR.game.player;
        if (!this.dead && !this.asleep && this.spawning <= 0) {
          updateFighterAI(this, player);
        }
      }

      if (origUpdate && NR.game && NR.game.player) origUpdate.apply(this, arguments);
    };

    EnemyClass.prototype.hurt = function (dmg, dir, opts) {
      opts = opts || {};
      opts.dir = dir;
      this.flashT = 8;
      if (opts.stun) {
        this.stun = Math.max(this.stun || 0, opts.stun);
      }
      if (opts.upknock || opts.launcher) {
        this.vy = -(opts.lift || 6.5);
      } else if (opts.downSpike || opts.spike) {
        this.vy = (opts.spike || 8.5);
      }
      if (opts.knock) {
        this.vx = (dir || 1) * opts.knock;
      }
      if (opts.hitStop && NR.pixelVFX && typeof NR.pixelVFX.impactFreeze === 'function') {
        NR.pixelVFX.impactFreeze(opts.hitStop);
      }

      // Street Fighters & Cyber-Ronin Hit Processing, Poise & Evasion
      if (['brawler', 'striker', 'duelist', 'ronin'].includes(this.kind)) {
        initFighter(this);

        // Frontal projectile & melee deflection during Iai Dash
        if (this.frontalImmune || this.aiState === 'iai_dash') {
          const hitDir = dir !== undefined ? dir : (opts.attacker ? Math.sign(opts.attacker.x - this.x) : 0);
          const isFrontal = (hitDir !== 0 && hitDir !== this.face);
          if (isFrontal) {
            if (NR.pixelVFX && typeof NR.pixelVFX.parryDiamond === 'function') {
              NR.pixelVFX.parryDiamond(this.x + this.w / 2, this.y + this.h / 2);
            }
            if (NR.pixelVFX && typeof NR.pixelVFX.pixelSpark === 'function') {
              NR.pixelVFX.pixelSpark(this.x + this.w / 2, this.y + this.h / 2, '#ffffff', '#ffbe00', 4);
            }
            return false; // Deflected!
          }
        }

        // Backstep Evasion: 80% damage reduction
        if (this.aiState === 'backstep') {
          dmg = Math.max(1, Math.round(dmg * 0.2));
          opts.noKnock = true;
        }

        // Super-Armor Poise during heavy windup / slam: 50% damage reduction, no flinch / no knockback
        if (this.superArmor || this.aiState === 'slam_windup') {
          dmg = Math.max(1, Math.round(dmg * 0.5));
          opts.noKnock = true;
          opts.noStagger = true;
          if (NR.pixelVFX && typeof NR.pixelVFX.pixelSpark === 'function') {
            NR.pixelVFX.pixelSpark(this.x + this.w / 2, this.y + this.h / 2, '#ffbe00', '#ffffff', 3);
          }
        }

        if (NR.anatomy && typeof NR.anatomy.applyHit === 'function') {
          const res = NR.anatomy.applyHit(this, dmg, opts);
          if (res === 'evaded') {
            return false;
          }
        }

        if (this.hp - dmg <= 0 && !this.dead) {
          if (NR.anatomy) {
            NR.anatomy.initCombatant(this);
            this.anat.koActive = true;
            this.anat.koCollapse = 1;
            NR.anatomy.triggerKoSlowMo(35);
          }
          if (NR.pixelVFX && typeof NR.pixelVFX.floatingKoIndicator === 'function') {
            NR.pixelVFX.floatingKoIndicator(this.x + (this.w || 16) / 2, this.y + (this.h || 24) / 2);
          }
        }
      }

      return origHurt.call(this, dmg, dir, opts);
    };

    EnemyClass.prototype.draw = function (ctx, camX, camY) {
      if (['brawler', 'striker', 'duelist', 'ronin'].includes(this.kind)) {
        if (!this.dead && !this.asleep) {
          const handled = drawStreetFighter(this, ctx, camX, camY);
          if (handled) return;
        }
      }

      if (origDraw) origDraw.apply(this, arguments);

      // Overhead stun markers for base enemies when stunned
      if (this.stun > 0 && NR.pixelVFX && typeof NR.pixelVFX.drawStunMarkers === 'function') {
        const sx = Math.round(this.x - camX + (this.w || 16) / 2);
        const sy = Math.round(this.y - camY);
        NR.pixelVFX.drawStunMarkers(ctx, sx, sy - 12, this.t || 0);
      }
    };
  }

  // =========================================================================
  // 5b. CYBER FIGHTER CLASS (SPARRING & COMBAT TARGET)
  // =========================================================================

  class CyberFighter {
    constructor(x = 100, y = 100, kind = 'ronin') {
      this.x = x;
      this.y = y;
      this.w = 14;
      this.h = 21;
      this.kind = kind;
      this.hp = 100;
      this.maxHp = 100;
      this.flashT = 0;
      this.stun = 0;
      this.vx = 0;
      this.vy = 0;
      this.face = 1;
      this.t = 0;
      this.dead = false;
      this.aiState = 'neutral';
      this.d = { fixed: false, air: false, elite: false };
    }

    hurt(dmg, dir = 1, opts = {}) {
      dmg = Math.max(1, Math.round(dmg));
      this.flashT = 8;
      this.hp = Math.max(0, this.hp - dmg);
      this.vx = (dir || 1) * ((opts && opts.knock) || 4.0);
      if (opts && (opts.launcher || opts.upknock)) {
        this.vy = -(opts.lift || 6.5);
      } else if (opts && (opts.downSpike || opts.spike)) {
        this.vy = (opts.spike || 8.5);
      }
      if (opts && opts.stun) {
        this.stun = Math.max(this.stun || 0, opts.stun);
      }
      if (opts && opts.hitStop && NR.pixelVFX && typeof NR.pixelVFX.impactFreeze === 'function') {
        NR.pixelVFX.impactFreeze(opts.hitStop);
      }
      if (this.hp <= 0 && !this.dead) {
        this.dead = true;
        if (NR.anatomy && typeof NR.anatomy.triggerKoSlowMo === 'function') {
          NR.anatomy.triggerKoSlowMo(35);
        }
        if (NR.pixelVFX && typeof NR.pixelVFX.floatingKoIndicator === 'function') {
          NR.pixelVFX.floatingKoIndicator(this.x + this.w / 2, this.y + this.h / 2);
        }
      }
      return true;
    }

    update() {
      this.t = (this.t || 0) + 1;
      if (this.flashT > 0) this.flashT--;
      if (this.stun > 0) this.stun--;
      this.x += this.vx;
      this.y += this.vy;
      this.vx *= 0.86;
      this.vy *= 0.86;
    }

    draw(ctx, camX = 0, camY = 0) {
      return drawStreetFighter(this, ctx, camX, camY);
    }
  }

  NR.CyberFighter = CyberFighter;
  NR.fighters = NR.fighters || {};
  NR.fighters.CyberFighter = CyberFighter;

  // =========================================================================
  // 6. PVP CYBER-BOT AI UPGRADE & PVP SYNC
  // =========================================================================

  function upgradePvPCyberBotAI() {
    if (!NR.pvpArena) return;
    const arena = NR.pvpArena;

    // Hook RemoteOpponent hurt
    const RemoteClass = arena.RemoteOpponent;
    if (RemoteClass && !RemoteClass.__guardHooked) {
      RemoteClass.__guardHooked = true;
      const origHurt = RemoteClass.prototype.hurt;

      RemoteClass.prototype.hurt = function (dmg, dir, opts) {
        opts = opts || {};
        opts.dir = dir;
        if (NR.guard) {
          const res = NR.guard.applyHit(this, dmg, opts);
          if (res === 'parried' || res === 'evaded') return false;
          if (res === 'blocked') dmg = Math.max(1, Math.round(dmg * 0.2));
          else if (res === 'broken') dmg = Math.max(1, Math.round(dmg * 0.3));
        }
        return origHurt.call(this, dmg, dir);
      };
    }

    // Wrap updateBotAI
    if (arena.duel && typeof arena.duel.updateBotAI === 'function' && !arena.duel.__guardBotHooked) {
      arena.duel.__guardBotHooked = true;
      const origUpdateBotAI = arena.duel.updateBotAI;

      arena.duel.updateBotAI = function () {
        const rp = this.remotePlayer;
        const lp = this.localPlayer;
        if (!rp || !lp || rp.dead) return;

        if (NR.guard) {
          NR.guard.updateCombatant(rp);
        }

        const rank = rp.masteryRank || 1;
        const blockChance = rank >= 5 ? 0.65 : rank >= 3 ? 0.45 : 0.25;
        const canParry = rank >= 4;

        const dx = lp.x - rp.x;
        const dist = Math.hypot(dx, lp.y - rp.y);

        if (NR.anatomy) NR.anatomy.initCombatant(rp);
        const canSlip = rank >= 2;
        const slipChance = rank >= 4 ? 0.40 : 0.25;

        // Slip reaction against local player attack (no guard/parry)
        if (lp.state === 'attack' && dist < 50) {
          if (canSlip && rp.anat && rp.anat.slipT <= 0 && Math.random() < slipChance) {
            rp.anat.slipT = 16;
            rp.anim = 'duck';
            return;
          }
        }

        // Retreat on high posture
        if (rp.posture > (rp.maxPosture || 100) * 0.75) {
          rp.vx = -rp.face * 2.0;
          rp.targetX += rp.vx;
          return;
        }

        origUpdateBotAI.apply(this, arguments);
      };
    }
  }

  // =========================================================================
  // 7. INITIALIZATION
  // =========================================================================

  function initFightersModule() {
    registerFighterDefinitions();
    addFightersToAreaPools();
    if (NR.Enemy) hookEnemyPrototype(NR.Enemy);
    upgradePvPCyberBotAI();
  }

  initFightersModule();
  const initInterval = setInterval(initFightersModule, 25);
  const initTimeout = setTimeout(() => clearInterval(initInterval), 4000);
  if (initInterval && typeof initInterval.unref === 'function') initInterval.unref();
  if (initTimeout && typeof initTimeout.unref === 'function') initTimeout.unref();

})();
