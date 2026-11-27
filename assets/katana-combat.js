/**
 * NEON RIFT — Katana Combat & Anime Kenjutsu Engine (Milestone M2)
 *
 * Implements:
 * 1. Weapon Registration & Inventory (RAIKIRI KATANA)
 * 2. Seamless In-Game Weapon Switching (player.swap, KeyQ, ShiftLeft, Tab, 1-5 keys) with Zero State Loss
 * 3. Primary 5-Hit Combo ("The Raikiri Sequence": H1 Shunrai, H2 Kesa-Giri, H3 Kiri-Age, H4 Senpū-Zan, H5 Ichimonji Tenkou Ground Splitter)
 * 4. 5 Special Directional and Aerial Skills:
 *    - Forward/Dash Special: Shunshin Iaijutsu (pass-through dash + 12-frame delayed vacuum detonation)
 *    - Down Ground Special: Chidori Nagashi (blade plunge + 64px crawling electric tendrils along floor tiles)
 *    - Up Special: Tenkū Hishō (rising dragon helix upward anti-air launcher)
 *    - Aerial Down Special: Raikou Helm Breaker (downward aerial dive plunge + seismic landing crater shockwave)
 *    - Overdrive: Kusanagi: Chidori Blade (50-energy multi-strike lightning zigzag dash + radial shockwave)
 * 5. HUD & Controls Display reflection
 */

(function () {
  'use strict';

  // Ensure Global Namespace
  window.NR = window.NR || {};
  const NR = window.NR;

  // =========================================================================
  // 1. WEAPON DEFINITION & CATALOG REGISTRATION
  // =========================================================================

  const KATANA_WEAPON = {
    id: 'katana',
    name: 'RAIKIRI KATANA',
    dmg: 38,
    cd: 18,
    reach: 42,
    desc: 'ANIME KENJUTSU · THE RAIKIRI SEQUENCE'
  };

  // Register into weapons system
  NR.weapons = NR.weapons || { list: [], byId: {} };
  NR.weapons.byId = NR.weapons.byId || {};
  NR.weapons.byId.katana = KATANA_WEAPON;

  if (Array.isArray(NR.weapons.list)) {
    const existingIdx = NR.weapons.list.findIndex(w => w && w.id === 'katana');
    if (existingIdx >= 0) {
      NR.weapons.list[existingIdx] = KATANA_WEAPON;
    } else {
      NR.weapons.list.push(KATANA_WEAPON);
    }
  }

  // Weapon Art Icon for Canvas Toast & HUD
  NR.art = NR.art || {};
  NR.art.wpn = NR.art.wpn || {};
  if (!NR.art.wpn.katana) {
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      try {
        const iconCanvas = document.createElement('canvas');
        iconCanvas.width = 20;
        iconCanvas.height = 10;
        const ictx = iconCanvas.getContext('2d');
        if (ictx) {
          // Razor edge blade with cyan-white energy
          ictx.fillStyle = '#ffffff';
          ictx.fillRect(2, 4, 11, 2);
          ictx.fillStyle = '#00f0ff';
          ictx.fillRect(3, 3, 10, 1);
          // Golden Tsuba (crossguard)
          ictx.fillStyle = '#ffbe00';
          ictx.fillRect(13, 2, 2, 6);
          // Shadow wrapped Tsuka (hilt)
          ictx.fillStyle = '#1c1730';
          ictx.fillRect(15, 4, 4, 2);
          ictx.fillStyle = '#ff007f';
          ictx.fillRect(16, 4, 1, 2);
          ictx.fillRect(18, 4, 1, 2);
        }
        NR.art.wpn.katana = iconCanvas;
      } catch (e) {
        NR.art.wpn.katana = { width: 20, height: 10 };
      }
    } else {
      NR.art.wpn.katana = { width: 20, height: 10 };
    }
  }

  // Ensure animation frame arrays exist in NR.art.player
  if (NR.art && NR.art.player) {
    const p = NR.art.player;
    p.iai = p.iai || p.attack || [{}];
    p.sweep = p.sweep || p.attack || [{}];
    p.dive = p.dive || p.jump || [{}];
  }

  // =========================================================================
  // 2. MOVESET & COMBO DEFINITIONS
  // =========================================================================

  // Primary 5-Hit Combo ("The Raikiri Sequence")
  const RAIKIRI_COMBO = [
    // H1: Shunrai Quick-Draw
    {
      id: 'h1_shunrai',
      name: 'Shunrai Quick-Draw',
      anim: 'attack',
      arc: 'slashDown',
      dur: 11,
      hit: 3,
      link: 4,
      cd: 1,
      mul: 1.15,
      reach: 38,
      bh: 26,
      knock: 3.6,
      lunge: 3.2,
      actPoseMove: 'dashStrike',
      sfx: 'melee',
      step: 0,
      next: 1,
      w: [4, 1, 8, 5]
    },
    // H2: Kesa-Giri Diagonal Cleave
    {
      id: 'h2_kesagiri',
      name: 'Kesa-Giri Diagonal Cleave',
      anim: 'attack2',
      arc: 'slashDown',
      dur: 11,
      hit: 3,
      link: 4,
      cd: 1,
      mul: 1.30,
      reach: 40,
      bh: 28,
      knock: 4.2,
      lunge: 2.8,
      actPoseMove: 'swordComboHit1',
      sfx: 'melee',
      step: 1,
      next: 2,
      w: [3, 1, 7, 5]
    },
    // H3: Kiri-Age Rising Edge
    {
      id: 'h3_kiriage',
      name: 'Kiri-Age Rising Edge',
      anim: 'attack2',
      arc: 'slashUp',
      dur: 11,
      hit: 3,
      link: 4,
      cd: 1,
      mul: 1.45,
      reach: 40,
      bh: 32,
      knock: 5.0,
      lift: -3.4,
      upknock: 1,
      actPoseMove: 'swordComboHit2',
      sfx: 'melee2',
      step: 2,
      next: 3,
      w: [4, 2, 8, 6]
    },
    // H4: Senpū-Zan Vacuum Cyclone
    {
      id: 'h4_senpuzan',
      name: 'Senpū-Zan Vacuum Cyclone',
      anim: 'spin',
      arc: 'slashSpin',
      dur: 14,
      hit: 4,
      link: 5,
      cd: 2,
      mul: 1.80,
      reach: 46,
      bh: 32,
      knock: 6.5,
      lunge: 2.2,
      both: 1,
      actPoseMove: 'spin360',
      sfx: 'melee4',
      step: 3,
      next: 4,
      w: [5, 4, 9, 7, 5]
    },
    // H5: Ichimonji Tenkou Ground Splitter
    {
      id: 'h5_ichimonji',
      name: 'Ichimonji Tenkou Ground Splitter',
      anim: 'attack',
      arc: 'slashBig',
      dur: 22,
      hit: 6,
      link: 22,
      cd: 3,
      mul: 2.50,
      reach: 52,
      bh: 36,
      knock: 9.0,
      lunge: 0,
      stop: 6,
      big: 1,
      actPoseMove: 'groundPound',
      sfx: 'slam',
      step: 4,
      next: 0,
      w: [6, 5, 10, 8, 6]
    }
  ];

  // 5 Special Directional and Aerial Skills
  const KATANA_SKILLS = {
    // 1. Forward / Dash Special: Shunshin Iaijutsu
    shunshin: {
      id: 'shunshin_iaijutsu',
      name: 'Shunshin Iaijutsu',
      anim: 'iai',
      arc: 'slashDown',
      dur: 16,
      hit: 2,
      link: 8,
      cd: 3,
      mul: 1.40,
      reach: 56,
      bh: 24,
      knock: 4.5,
      lunge: 7.5,
      actPoseMove: 'dashStrike',
      sfx: 'melee2',
      specialSkill: 'shunshin'
    },
    // 2. Down Ground Special: Chidori Nagashi
    chidori: {
      id: 'chidori_nagashi',
      name: 'Chidori Nagashi',
      anim: 'sweep',
      arc: 'slashLow',
      dur: 22,
      hit: 4,
      link: 12,
      cd: 3,
      mul: 0.55,
      reach: 64,
      bh: 18,
      dy: 7,
      knock: 2.0,
      sfx: 'laser',
      specialSkill: 'chidori'
    },
    // 3. Up Special: Tenkū Hishō
    tenku: {
      id: 'tenku_hisho',
      name: 'Tenkū Hishō',
      anim: 'attack2',
      arc: 'slashUp',
      dur: 16,
      hit: 3,
      link: 6,
      cd: 2,
      mul: 1.65,
      reach: 38,
      bh: 34,
      lift: -7.0,
      upknock: 1,
      air: 1,
      actPoseMove: 'swordComboHit2',
      sfx: 'melee2',
      specialSkill: 'tenku'
    },
    // 4. Aerial Down Special: Raikou Helm Breaker
    helmBreaker: {
      id: 'raikou_helm_breaker',
      name: 'Raikou Helm Breaker',
      anim: 'dive',
      arc: 'slashDive',
      dur: 140,
      hit: 3,
      link: 4,
      cd: 3,
      mul: 1.60,
      reach: 36,
      bh: 42,
      knock: 5.5,
      dive: 1,
      downknock: 1,
      actPoseMove: 'groundPound',
      sfx: 'dive',
      specialSkill: 'helmBreaker'
    },
    // 5 Core Acted 3D Movements
    dashStrike: {
      id: 'dashStrike',
      name: 'Dash Strike (Iaijutsu Lunge)',
      anim: 'iai',
      arc: 'slashDown',
      dur: 24,
      hit: 7,
      link: 8,
      cd: 2,
      mul: 1.40,
      reach: 56,
      bh: 24,
      knock: 6.5,
      lunge: 9.5,
      actPoseMove: 'dashStrike',
      sfx: 'melee2'
    },
    swordCombo: {
      id: 'swordCombo',
      name: '2-Hit Sword Combo',
      anim: 'attack',
      arc: 'slashDown',
      dur: 38,
      hit: 5,
      link: 6,
      cd: 2,
      mul: 1.55,
      reach: 44,
      bh: 36,
      knock: 5.0,
      lift: -4.5,
      actPoseMove: 'swordCombo',
      sfx: 'melee'
    },
    groundPound: {
      id: 'groundPound',
      name: 'Ground Pound / Overhead Slam',
      anim: 'dive',
      arc: 'slashDive',
      dur: 40,
      hit: 20,
      link: 8,
      cd: 3,
      mul: 2.20,
      reach: 64,
      bh: 42,
      knock: 8.5,
      dive: 1,
      downknock: 1,
      actPoseMove: 'groundPound',
      sfx: 'slam'
    },
    spin360: {
      id: 'spin360',
      name: '360° Spin (Senpū-Zan)',
      anim: 'spin',
      arc: 'slashSpin',
      dur: 26,
      hit: 7,
      link: 6,
      cd: 2,
      mul: 1.80,
      reach: 50,
      bh: 32,
      knock: 7.0,
      both: 1,
      actPoseMove: 'spin360',
      sfx: 'melee4'
    }
  };

  // =========================================================================
  // 3. COMBAT DAMAGE & TARGETING HELPERS
  // =========================================================================

  function playCombatSound(sfx) {
    if (NR.audio && typeof NR.audio.play === 'function') {
      try { NR.audio.play(sfx); } catch (e) {}
    }
  }

  function getTargetsInBox(box) {
    const list = [];
    if (NR.game && Array.isArray(NR.game.enemies)) {
      for (let i = 0; i < NR.game.enemies.length; i++) {
        const en = NR.game.enemies[i];
        if (en && !en.dead && !en.spawning) {
          if (NR.util && typeof NR.util.rectsOverlap === 'function' &&
              NR.util.rectsOverlap(box.x, box.y, box.w, box.h, en.x, en.y, en.w, en.h)) {
            list.push(en);
          }
        }
      }
    }
    if (NR.game && NR.game.boss && !NR.game.boss.dead) {
      const boss = NR.game.boss;
      if (NR.util && typeof NR.util.rectsOverlap === 'function' &&
          NR.util.rectsOverlap(box.x, box.y, box.w, box.h, boss.x, boss.y, boss.w, boss.h)) {
        list.push(boss);
      }
    }
    if (NR.pvpArena && NR.pvpArena.remotePlayer && !NR.pvpArena.remotePlayer.dead) {
      const rp = NR.pvpArena.remotePlayer;
      if (NR.util && typeof NR.util.rectsOverlap === 'function' &&
          NR.util.rectsOverlap(box.x, box.y, box.w, box.h, rp.x, rp.y, rp.w, rp.h)) {
        list.push(rp);
      }
    }
    return list;
  }

  function getTargetsInRadius(cx, cy, radius) {
    const list = [];
    if (NR.game && Array.isArray(NR.game.enemies)) {
      for (let i = 0; i < NR.game.enemies.length; i++) {
        const en = NR.game.enemies[i];
        if (en && !en.dead && !en.spawning) {
          const dist = Math.hypot(cx - (en.x + en.w / 2), cy - (en.y + en.h / 2));
          if (dist <= radius) list.push({ target: en, dist });
        }
      }
    }
    if (NR.game && NR.game.boss && !NR.game.boss.dead) {
      const boss = NR.game.boss;
      const dist = Math.hypot(cx - (boss.x + boss.w / 2), cy - (boss.y + boss.h / 2));
      if (dist <= radius + 25) list.push({ target: boss, dist });
    }
    if (NR.pvpArena && NR.pvpArena.remotePlayer && !NR.pvpArena.remotePlayer.dead) {
      const rp = NR.pvpArena.remotePlayer;
      const dist = Math.hypot(cx - (rp.x + rp.w / 2), cy - (rp.y + rp.h / 2));
      if (dist <= radius) list.push({ target: rp, dist });
    }
    return list;
  }

  // Delayed Vacuum Marks Collection
  const activeVacuumMarks = [];

  function queueVacuumDetonation(target, delayFrames, dmg, x, y, face) {
    activeVacuumMarks.push({
      target,
      timer: delayFrames,
      dmg,
      x,
      y,
      face
    });
  }

  function processVacuumMarks() {
    for (let i = activeVacuumMarks.length - 1; i >= 0; i--) {
      const mark = activeVacuumMarks[i];
      mark.timer--;
      if (mark.timer <= 0) {
        activeVacuumMarks.splice(i, 1);
        const t = mark.target;
        if (t && !t.dead) {
          if (typeof t.hurt === 'function') {
            t.hurt(mark.dmg, mark.face, { aoe: true, crit: true });
          }
          if (t.stun !== undefined) {
            t.stun = Math.max(t.stun || 0, 16);
          }
        }
        playCombatSound('melee2');
        if (NR.fx && typeof NR.fx.spark === 'function') {
          NR.fx.spark(mark.x, mark.y, 14, '#00f0ff', 3.2, 18);
        }
        if (NR.pixelVFX && typeof NR.pixelVFX.pixelSparks === 'function') {
          NR.pixelVFX.pixelSparks(mark.x, mark.y, 10, '#00f0ff', '#ffffff');
        }
      }
    }
  }

  // =========================================================================
  // 4. OVERDRIVE FINISHER: KUSANAGI: CHIDORI BLADE
  // =========================================================================

  function executeKusanagiBlade(player) {
    playCombatSound('special');
    player.iframe = Math.max(player.iframe || 0, 48);

    const dmgMul = ((player.stats && player.stats.dmgMul) || 1) * ((player.stats && player.stats.meleeMul) || 1);
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;

    // Multi-strike lightning zigzag dash across screen
    player.vx = player.face * 9.5;
    if (NR.pixelVFX && typeof NR.pixelVFX.dashAfterimage === 'function') {
      NR.pixelVFX.dashAfterimage(player, '#00f0ff');
    }
    if (NR.fx && typeof NR.fx.spark === 'function') {
      NR.fx.spark(px, py, 16, '#00f0ff', 4.0, 22);
    }

    // Zigzag slices across enemies in path
    const targets = getTargetsInBox({
      x: player.face > 0 ? player.x : player.x - 140,
      y: player.y - 20,
      w: 160,
      h: player.h + 40
    });

    for (let i = 0; i < targets.length; i++) {
      const en = targets[i];
      if (typeof en.hurt === 'function') {
        en.hurt(Math.round(45 * dmgMul), player.face, { aoe: true, crit: true });
        if (en.stun !== undefined) en.stun = Math.max(en.stun || 0, 30);
      }
    }

    // Concluding radial shockwave and floor crater
    const radialTimer = setTimeout(() => {
      playCombatSound('slam');
      const groundY = player.y + player.h;
      if (NR.pixelVFX) {
        if (typeof NR.pixelVFX.shockwaveRipple === 'function') {
          NR.pixelVFX.shockwaveRipple(px, groundY, 48, 14, '#ffffff', '#00f0ff', 0.65);
        }
        if (typeof NR.pixelVFX.floorCracks === 'function') {
          NR.pixelVFX.floorCracks(px, groundY, 56, 90);
        }
        if (typeof NR.pixelVFX.dustPuff === 'function') {
          NR.pixelVFX.dustPuff(px - 14, groundY, -1, -2.5, 5, 1.2);
          NR.pixelVFX.dustPuff(px + 14, groundY, 1, 2.5, 5, 1.2);
        }
      }

      // Radial shockwave damage (radius 120px, 160 * dmgMul)
      const burstTargets = getTargetsInRadius(px, py, 120);
      const baseDmg = Math.round(160 * dmgMul);
      for (let i = 0; i < burstTargets.length; i++) {
        const item = burstTargets[i];
        const en = item.target;
        const falloff = 1 - (item.dist / 120) * 0.35;
        if (typeof en.hurt === 'function') {
          en.hurt(Math.round(baseDmg * falloff), en.x > px ? 1 : -1, { knock: 10.0, aoe: true });
        }
      }

      if (NR.ui && typeof NR.ui.toast === 'function') {
        NR.ui.toast(NR.art.wpn.katana, 'OVERDRIVE', 'KUSANAGI: CHIDORI BLADE', 'RADIAL LIGHTNING SHOCKWAVE');
      }
    }, 120);
    if (typeof radialTimer.unref === 'function') radialTimer.unref();
  }

  // =========================================================================
  // 5. PLAYER HOOKS & WEAPON STATE INTEGRATION
  // =========================================================================

  function ensureKatanaOwnership(player) {
    if (!player) return;
    player.owned = player.owned || {};
    player.owned.katana = true;
  }

  function updateControlsDisplay(player) {
    if (typeof document === 'undefined') return;
    const hintEl = document.getElementById('hint');
    if (!hintEl) return;
    const isKatana = player && typeof player.weapon === 'function' && player.weapon().id === 'katana';
    if (isKatana) {
      hintEl.innerHTML = 'A&nbsp;D&nbsp;move &nbsp;&middot;&nbsp; W&nbsp;jump &nbsp;&middot;&nbsp; J&nbsp;Raikiri(x5) &nbsp;&middot;&nbsp; &rarr;+J&nbsp;Shunshin &nbsp;&middot;&nbsp; &darr;+J&nbsp;Chidori &nbsp;&middot;&nbsp; &uarr;+J&nbsp;Tenk&umacr; &nbsp;&middot;&nbsp; Air&nbsp;&darr;+J&nbsp;HelmBreaker &nbsp;&middot;&nbsp; L&nbsp;Kusanagi &nbsp;&middot;&nbsp; Q/Tab&nbsp;swap';
    } else {
      hintEl.innerHTML = 'A&nbsp;D&nbsp;move &nbsp;&middot;&nbsp; W&nbsp;jump &nbsp;&middot;&nbsp; S&nbsp;dodge &nbsp;&middot;&nbsp; J&nbsp;attack &nbsp;&middot;&nbsp; K&nbsp;shoot &nbsp;&middot;&nbsp; L&nbsp;special &nbsp;&middot;&nbsp; Q/Tab&nbsp;swap &nbsp;&middot;&nbsp; P&nbsp;pause';
    }
  }

  function hookPlayerCombat(PlayerClass) {
    if (!PlayerClass || PlayerClass._m2KatanaHooked) return;
    PlayerClass._m2KatanaHooked = true;

    // Wrap Constructor to guarantee katana is owned
    const OrigPlayer = PlayerClass;
    function KatanaCombatPlayer(x, y) {
      OrigPlayer.call(this, x, y);
      ensureKatanaOwnership(this);
    }
    KatanaCombatPlayer.prototype = OrigPlayer.prototype;
    for (let key of Object.getOwnPropertyNames(OrigPlayer)) {
      if (key !== 'prototype' && key !== 'name' && key !== 'length') {
        KatanaCombatPlayer[key] = OrigPlayer[key];
      }
    }
    KatanaCombatPlayer._m2KatanaHooked = true;
    NR.Player = KatanaCombatPlayer;

    const proto = OrigPlayer.prototype;

    // 1. Prototype weapons() Hook
    const origWeapons = proto.weapons;
    proto.weapons = function () {
      ensureKatanaOwnership(this);
      if (typeof origWeapons === 'function') {
        return origWeapons.apply(this, arguments);
      }
      const t = this.owned;
      return NR.weapons.list.filter(w => t[w.id]);
    };

    // 2. Prototype reset Hook
    const origReset = proto.reset;
    if (typeof origReset === 'function') {
      proto.reset = function (x, y) {
        origReset.apply(this, arguments);
        ensureKatanaOwnership(this);
      };
    }

    // 3. Prototype swap Hook with Zero State Loss
    const origSwap = proto.swap;
    proto.swap = function (t) {
      ensureKatanaOwnership(this);
      const wList = this.weapons();
      if (wList.length < 2) return;

      // Preserve full player state across weapon swap
      const prevHp = this.hp;
      const prevShield = this.shield;
      const prevEnergy = this.energy;
      const prevVx = this.vx;
      const prevVy = this.vy;
      const prevX = this.x;
      const prevY = this.y;
      const prevIframe = this.iframe;
      const prevDead = this.dead;

      if (typeof origSwap === 'function') {
        origSwap.call(this, t);
      } else {
        this.wi = (this.wi + t + wList.length) % wList.length;
        playCombatSound('ui');
        if (NR.ui && typeof NR.ui.toast === 'function') {
          const w = this.weapon();
          NR.ui.toast(NR.art.wpn[w.id] || NR.art.wpn.katana, 'WEAPON READY', w.name, w.desc);
        }
      }

      // Re-apply preserved state to prevent any loss
      this.hp = prevHp;
      this.shield = prevShield;
      this.energy = prevEnergy;
      this.vx = prevVx;
      this.vy = prevVy;
      this.x = prevX;
      this.y = prevY;
      this.iframe = prevIframe;
      this.dead = prevDead;

      updateControlsDisplay(this);
    };

    // 4. Prototype startAttack Hook: The Raikiri Sequence & 5 Special Skills
    const origStartAttack = proto.startAttack;
    proto.startAttack = function () {
      ensureKatanaOwnership(this);

      const isKatanaEquipped = (typeof this.weapon === 'function' && this.weapon().id === 'katana');
      const isKenjutsuStyle = (this.custom && this.custom.fightingStyle === 'kenjutsu');

      // If Katana is not active and not Kenjutsu, defer to standard attack
      if (!isKatanaEquipped && !isKenjutsuStyle) {
        if (origStartAttack) return origStartAttack.apply(this, arguments);
        return;
      }

      const inp = NR.input;
      const isDown = !!(inp && typeof inp.down === 'function' && inp.down('down'));
      const isUp = !!(inp && typeof inp.down === 'function' && inp.down('up'));
      const isLeft = !!(inp && typeof inp.down === 'function' && inp.down('left'));
      const isRight = !!(inp && typeof inp.down === 'function' && inp.down('right'));
      const face = this.face || 1;
      const isForward = (face > 0 && isRight) || (face < 0 && isLeft);
      const isAir = !this.onGround;
      const isDodgeCancel = (
        this.state === 'dodge' ||
        (this.dodgeT && this.dodgeT > 0) ||
        (this.iaiT && this.iaiT > 0)
      );

      let chosenAtk = null;
      let nextComboIndex = 0;

      // Directional & Aerial Skill Triggers:
      if (isAir && isDown) {
        // Aerial Down Special: Raikou Helm Breaker
        chosenAtk = KATANA_SKILLS.helmBreaker;
        this.vy = 10.5;
        this.vx *= 0.3;
        this._helmBreakerPlunge = true;
      } else if (!isAir && isDown) {
        // Down Ground Special: Chidori Nagashi
        chosenAtk = KATANA_SKILLS.chidori;
        this.vx = 0;
      } else if (isUp) {
        // Up Special: Tenkū Hishō
        chosenAtk = KATANA_SKILLS.tenku;
        this.vy = -7.0;
        this.vx = this.face * 1.5;
      } else if (!isAir && (isForward || isDodgeCancel)) {
        // Forward/Dash Special: Shunshin Iaijutsu
        chosenAtk = KATANA_SKILLS.shunshin;
        this.vx = this.face * 7.5;
        this.iframe = Math.max(this.iframe || 0, 14);
        this._shunshinActive = true;
        const px = this.x + this.w / 2;
        const py = this.y + this.h;
        if (NR.pixelVFX && typeof NR.pixelVFX.dustPuff === 'function') {
          NR.pixelVFX.dustPuff(px, py, this.face, this.vx, 6, 1.4);
        }
      } else {
        // Primary 5-Hit Combo ("The Raikiri Sequence")
        let step = 0;
        if (this.comboT > 0 && typeof this.combo === 'number' && this.combo >= 0 && this.combo < RAIKIRI_COMBO.length) {
          step = this.combo;
        }
        chosenAtk = RAIKIRI_COMBO[step];
        nextComboIndex = (step + 1) % RAIKIRI_COMBO.length;

        // Apply hit velocities
        if (chosenAtk.lunge) {
          this.vx = this.face * chosenAtk.lunge;
        }
        if (chosenAtk.lift) {
          this.vy = chosenAtk.lift;
        }
        // H5 Ichimonji Tenkou Ground Splitter halts horizontal movement
        if (step === 4) {
          this.vx = 0;
        }
      }

      this.atk = chosenAtk;
      this.combo = nextComboIndex;
      this.comboT = chosenAtk.dur + 32;
      this.state = 'attack';
      this.at = 0;
      this.hitDone = false;
      this.mbuf = 0;
      this.mcd = chosenAtk.cd || 2;
      this.iaiT = 0;
    };

    // 5. Prototype melee Hook: Hit Resolution & VFX Hooks
    const origMelee = proto.melee;
    proto.melee = function (atk) {
      atk = atk || this.atk;
      const isKatanaEquipped = (typeof this.weapon === 'function' && this.weapon().id === 'katana');
      const isKatanaAtk = atk && (RAIKIRI_COMBO.includes(atk) || Object.values(KATANA_SKILLS).includes(atk));

      if (!isKatanaEquipped && !isKatanaAtk) {
        if (origMelee) return origMelee.apply(this, arguments);
        return;
      }

      playCombatSound((atk && atk.sfx) || 'melee');

      const reach = (atk && atk.reach) || 42;
      const px = this.x + this.w / 2;
      const py = this.y + this.h;
      const dmgMul = ((this.stats && this.stats.dmgMul) || 1) * ((this.stats && this.stats.meleeMul) || 1);
      const baseDmg = Math.round(28 * ((atk && atk.mul) || 1.2) * dmgMul);

      // Target box
      const attackBox = {
        x: this.face > 0 ? this.x : this.x - reach,
        y: this.y - 6,
        w: reach + this.w,
        h: this.h + 12
      };

      // 1. H5 Ichimonji Tenkou Ground Splitter Hooks
      if (atk && (atk.id === 'h5_ichimonji' || atk.step === 4)) {
        this.vx = 0;
        if (NR.pixelVFX) {
          if (typeof NR.pixelVFX.floorCracks === 'function') {
            NR.pixelVFX.floorCracks(px + this.face * 16, py, 48, 90);
          }
          if (typeof NR.pixelVFX.shockwaveRipple === 'function') {
            NR.pixelVFX.shockwaveRipple(px + this.face * 16, py, 38, 12, '#ffffff', '#00f0ff', 0.65);
          }
          if (typeof NR.pixelVFX.dustPuff === 'function') {
            NR.pixelVFX.dustPuff(px, py, this.face, 0, 5, 1.0);
          }
        }
      }

      // 2. Chidori Nagashi Floor Tendrils & Multi-Hit Shock
      if (atk && (atk.id === 'chidori_nagashi' || atk.specialSkill === 'chidori')) {
        this.vx = 0;
        if (NR.pixelVFX && typeof NR.pixelVFX.groundLightningArc === 'function') {
          NR.pixelVFX.groundLightningArc(px, py, this.face, 64);
          NR.pixelVFX.groundLightningArc(px, py, -this.face, 64);
        }

        // Apply 3 rapid shock pulses with stun to targets within 64px horizontally
        const targets = getTargetsInBox({
          x: px - 64,
          y: this.y - 4,
          w: 128,
          h: this.h + 10
        });

        for (let pulse = 0; pulse < 3; pulse++) {
          const pTimer = setTimeout(() => {
            for (let i = 0; i < targets.length; i++) {
              const en = targets[i];
              if (typeof en.hurt === 'function') {
                en.hurt(Math.round(baseDmg * 0.55), this.face, { shock: true });
                if (en.stun !== undefined) {
                  en.stun = Math.max(en.stun || 0, 24);
                }
              }
            }
          }, pulse * 45);
          if (typeof pTimer.unref === 'function') pTimer.unref();
        }
      }

      // 3. Shunshin Iaijutsu 12-Frame Delayed Vacuum Detonation
      if (atk && (atk.id === 'shunshin_iaijutsu' || atk.specialSkill === 'shunshin')) {
        const targets = getTargetsInBox(attackBox);
        for (let i = 0; i < targets.length; i++) {
          const en = targets[i];
          if (typeof en.hurt === 'function') {
            en.hurt(baseDmg, this.face);
          }
          // Queue 12-frame delayed detonation on target
          queueVacuumDetonation(
            en,
            12,
            Math.round(28 * 1.50 * dmgMul),
            en.x + (en.w || 16) / 2,
            en.y + (en.h || 24) / 2,
            this.face
          );
        }
      }

      // 4. Tenkū Hishō Upward Anti-Air Juggle Launcher
      if (atk && (atk.id === 'tenku_hisho' || atk.specialSkill === 'tenku')) {
        const targets = getTargetsInBox(attackBox);
        for (let i = 0; i < targets.length; i++) {
          const en = targets[i];
          if (typeof en.hurt === 'function') {
            en.hurt(baseDmg, this.face, { upknock: true });
            en.vy = -6.5;
            if (en.stun !== undefined) en.stun = Math.max(en.stun || 0, 20);
          }
        }
      }

      // 5. Raikou Helm Breaker Downward Spike Knockback
      if (atk && (atk.id === 'raikou_helm_breaker' || atk.specialSkill === 'helmBreaker')) {
        const targets = getTargetsInBox(attackBox);
        for (let i = 0; i < targets.length; i++) {
          const en = targets[i];
          if (typeof en.hurt === 'function') {
            en.hurt(baseDmg, this.face);
            en.vy = 8.5; // Spike airborne targets directly down
          }
        }
      }

      // Combat Impact Feedback: Hit-Stop Freeze Frames, Starbursts, Flash & Knockback
      const hitStopFrames = (atk && atk.hitStop) || (atk && atk.stop) || (atk && atk.big ? 8 : (atk && (atk.step === 0 || atk.id === 'h1_shunrai') ? 4 : (atk && (atk.step === 1 || atk.id === 'h2_kesagiri') ? 5 : 6)));
      const knockVal = (atk && atk.knock) || 4.0;

      const hitTargets = getTargetsInBox(attackBox);
      if (NR.game && NR.game.trainingDummy) {
        const td = NR.game.trainingDummy;
        if (td.x < attackBox.x + attackBox.w && td.x + td.w > attackBox.x &&
            td.y < attackBox.y + attackBox.h && td.y + td.h > attackBox.y) {
          if (!hitTargets.includes(td)) hitTargets.push(td);
        }
      }

      if (hitTargets.length > 0) {
        if (NR.pixelVFX && typeof NR.pixelVFX.impactFreeze === 'function') {
          NR.pixelVFX.impactFreeze(hitStopFrames);
        }
        for (let i = 0; i < hitTargets.length; i++) {
          const en = hitTargets[i];
          const contactX = Math.round(en.x + (en.w || 16) / 2);
          const contactY = Math.round(en.y + (en.h || 24) / 2);

          // Spawn 8-spoke directional slash starburst
          if (NR.pixelVFX && typeof NR.pixelVFX.spawnSlashStarburst === 'function') {
            NR.pixelVFX.spawnSlashStarburst(contactX, contactY, this.face > 0 ? 0 : Math.PI, { col: '#00f0ff' });
          }

          // Target white silhouette flash
          en.flashT = 8;

          // Directional knockback impulse
          en.vx = this.face * knockVal;
          if (atk && (atk.upknock || atk.launcher)) {
            en.vy = -6.5;
            if (en.stun !== undefined) en.stun = Math.max(en.stun || 0, 24);
          } else if (atk && atk.downSpike) {
            en.vy = 8.5;
          }

          if (atk && atk.stun && en.stun !== undefined) {
            en.stun = Math.max(en.stun || 0, atk.stun);
          }

          if (typeof en.hurt === 'function') {
            en.hurt(baseDmg, this.face, {
              knock: knockVal,
              upknock: atk && (atk.upknock || atk.launcher),
              downSpike: atk && (atk.downSpike || atk.spike),
              stun: atk && atk.stun,
              hitStop: hitStopFrames
            });
          }
        }
      }

      // Standard Target Collisions (fallback for non-katana weapons)
      if (origMelee && !isKatanaEquipped && !isKatanaAtk) {
        origMelee.call(this, atk);
      }
    };

    // 6. Prototype land Hook: Raikou Helm Breaker Seismic Landing Crater
    const origLand = proto.land;
    proto.land = function () {
      if (this._helmBreakerPlunge) {
        this._helmBreakerPlunge = false;
        const px = this.x + this.w / 2;
        const py = this.y + this.h;
        playCombatSound('slam');

        if (NR.pixelVFX) {
          if (typeof NR.pixelVFX.floorCracks === 'function') {
            NR.pixelVFX.floorCracks(px, py, 48, 90);
          }
          if (typeof NR.pixelVFX.shockwaveRipple === 'function') {
            NR.pixelVFX.shockwaveRipple(px, py, 42, 14, '#ffffff', '#00f0ff', 0.65);
          }
          if (typeof NR.pixelVFX.dustPuff === 'function') {
            NR.pixelVFX.dustPuff(px - 10, py, -1, -2, 4, 1.2);
            NR.pixelVFX.dustPuff(px + 10, py, 1, 2, 4, 1.2);
          }
        }

        // Landing Crater AOE Damage
        const dmgMul = ((this.stats && this.stats.dmgMul) || 1) * ((this.stats && this.stats.meleeMul) || 1);
        const slamTargets = getTargetsInRadius(px, py, 64);
        for (let i = 0; i < slamTargets.length; i++) {
          const en = slamTargets[i].target;
          if (typeof en.hurt === 'function') {
            en.hurt(Math.round(28 * 2.20 * dmgMul), en.x > px ? 1 : -1, { aoe: true, knock: 8.0 });
          }
        }
      }

      if (origLand) return origLand.apply(this, arguments);
    };

    // 7. Prototype special Hook: Overdrive Kusanagi Chidori Blade
    const origSpecial = proto.special;
    proto.special = function () {
      const isKatanaEquipped = (typeof this.weapon === 'function' && this.weapon().id === 'katana');
      const isKenjutsuStyle = (this.custom && this.custom.fightingStyle === 'kenjutsu');

      if (isKatanaEquipped || isKenjutsuStyle) {
        if (this.energy < 50) {
          playCombatSound('locked');
          if (NR.ui && typeof NR.ui.flash === 'function') {
            NR.ui.flash('NEED 50 ENERGY');
          }
          return;
        }
        this.energy -= 50;
        executeKusanagiBlade(this);
        return;
      }

      if (origSpecial) return origSpecial.apply(this, arguments);
    };

    // Act Pose Movement Methods
    proto.executeActPose = function (moveId) {
      ensureKatanaOwnership(this);
      const act = NR.actPoses || (typeof window !== 'undefined' ? window.NR && window.NR.actPoses : null);
      const move = act && act.MOVES && (act.MOVES[moveId] || act.MOVES[moveId.toLowerCase()]);
      if (!move) return false;

      const atk = {
        id: move.id,
        name: move.name,
        anim: move.id === 'spin360' ? 'spin' : (move.id === 'groundPound' ? 'dive' : 'attack'),
        dur: move.dur,
        actPoseMove: move.id,
        moveId: move.id,
        reach: move.id === 'dashStrike' ? 56 : (move.id === 'spin360' ? 50 : (move.id === 'groundPound' ? 64 : 44)),
        mul: move.id === 'groundPound' ? 2.2 : (move.id === 'spin360' ? 1.8 : (move.id === 'dashStrike' ? 1.4 : 1.55)),
        hit: move.id === 'dashStrike' ? 7 : (move.id === 'groundPound' ? 20 : 4),
        sfx: move.id === 'groundPound' ? 'slam' : 'melee2',
        both: move.id === 'spin360' ? 1 : 0
      };

      this.atk = atk;
      this.state = 'attack';
      this.at = 0;
      this.hitDone = false;
      this.mbuf = 0;
      this.mcd = 2;

      if (move.id === 'dashStrike') {
        this.vx = (this.face || 1) * 9.5;
      } else if (move.id === 'groundPound') {
        this.vy = 12.0;
        this._helmBreakerPlunge = true;
      } else if (move.id === 'swordComboHit2') {
        this.vy = -4.5;
      }
      return true;
    };

    proto.dashStrike = function () { return this.executeActPose('dashStrike'); };
    proto.swordCombo = function () { return this.executeActPose('swordCombo'); };
    proto.groundPound = function () { return this.executeActPose('groundPound'); };
    proto.spin360 = function () { return this.executeActPose('spin360'); };

    // 8. Prototype update Hook: Direct 1-5 keys, Tab swap & Vacuum Marks processing
    const origUpdate = proto.update;
    proto.update = function () {
      const inp = NR.input;
      if (inp) {
        // Direct number keys 1-5 weapon selection
        for (let k = 1; k <= 5; k++) {
          if (typeof inp.keyHit === 'function' && (inp.keyHit('Digit' + k) || inp.keyHit('Numpad' + k))) {
            const list = this.weapons();
            if (k <= list.length) {
              this.wi = k - 1;
              playCombatSound('ui');
              updateControlsDisplay(this);
            }
          }
        }
      }

      // Check landing during dive
      if (this._helmBreakerPlunge && this.onGround) {
        this.land();
      }

      // Process Vacuum Detonations
      processVacuumMarks();

      // 60 fps Weapon Motion Trail recording during sword attacks
      if ((this.state === 'attack' || this.atk) && NR.pixelVFX && typeof NR.pixelVFX.recordWeaponTrail === 'function') {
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
          const reach = (this.atk && this.atk.reach) || 42;
          hx = cx + facing * 6;
          hy = cy;
          tx = cx + facing * reach;
          ty = cy - 4;
        }
        const trailCol = (this.custom && this.custom.primaryColor) || '#00f0ff';
        NR.pixelVFX.recordWeaponTrail(hx, hy, tx, ty, {
          colEdge: trailCol,
          colShadow: '#0088aa',
          maxFrames: 5,
          sourceId: 'player'
        });
      }

      if (origUpdate) return origUpdate.apply(this, arguments);
    };
  }

  // =========================================================================
  // 6. INPUT SYSTEM INTERCEPTION (KeyQ, ShiftLeft, Tab)
  // =========================================================================

  if (NR.input && typeof NR.input.hit === 'function') {
    const origInputHit = NR.input.hit;
    NR.input.hit = function (action) {
      if (action === 'swap') {
        const directSwap = origInputHit.call(this, 'swap');
        const tabHit = typeof this.keyHit === 'function' && this.keyHit('Tab');
        const qHit = typeof this.keyHit === 'function' && this.keyHit('KeyQ');
        const shiftHit = typeof this.keyHit === 'function' && this.keyHit('ShiftLeft');
        return directSwap || tabHit || qHit || shiftHit;
      }
      return origInputHit.apply(this, arguments);
    };
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('keydown', function (e) {
      if (e.code === 'Tab') {
        e.preventDefault();
        if (NR.input && typeof NR.input.set === 'function') {
          NR.input.set('Tab', true);
        }
      }
    });
  }

  // =========================================================================
  // 7. HUD HOOK & SKILL BINDINGS DISPLAY
  // =========================================================================

  if (NR.ui && typeof NR.ui.hud === 'function') {
    const origHud = NR.ui.hud;
    NR.ui.hud = function (ctx, player, state) {
      if (typeof origHud === 'function') {
        try { origHud.apply(this, arguments); } catch (e) {}
      }
      if (!player || typeof player.weapon !== 'function') return;
      const w = player.weapon();
      if (w && w.id === 'katana' && NR.font && typeof NR.font.draw === 'function') {
        const pal = NR.pal || {};
        const isTouch = !!(NR.touch && NR.touch.on);
        const yPos = isTouch ? 64 : 242;
        NR.font.draw(
          ctx,
          'KENJUTSU: Jx5 Raikiri | ->+J Shunshin | v+J Chidori | ^+J Tenku | Air v+J Dive | L Kusanagi',
          132,
          yPos,
          {
            s: 1,
            col: pal.cyL || '#00f0ff',
            shadow: pal.ink || '#08040f'
          }
        );
      }
    };
  }

  // =========================================================================
  // 8. INITIALIZE ON READY
  // =========================================================================

  if (NR.Player) {
    hookPlayerCombat(NR.Player);
  } else {
    const pollInterval = setInterval(() => {
      if (NR.Player) {
        hookPlayerCombat(NR.Player);
        clearInterval(pollInterval);
      }
    }, 25);
    if (typeof pollInterval.unref === 'function') pollInterval.unref();
  }

  // Expose API globally
  NR.katana = {
    weapon: KATANA_WEAPON,
    combo: RAIKIRI_COMBO,
    skills: KATANA_SKILLS,
    executeKusanagiBlade,
    ensureKatanaOwnership,
    MOVES_3D: NR.actPoses ? NR.actPoses.MOVES : null
  };
  NR.katanaCombat = NR.katana;

})();
