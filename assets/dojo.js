/**
 * NEON RIFT - Fighting Style Mastery: Training Dojo
 * 
 * Features:
 * 1. Style Picker Screen:
 *    - 6 authentic martial arts styles with rank badges, belt swatches, XP progress, perks, and finishers.
 * 2. Practice Arena:
 *    - Flat, indestructible training floor (NR.levels.World).
 *    - Spawns player with chosen fighting style (temporarily sets NR.custom.data.fightingStyle, restored on exit).
 *    - Indestructible training DUMMY that records floating damage numbers, resets HP, and never dies.
 *    - Live input display strip at bottom showing last ~8 tokens as glyphs (→J, ←J, ↓J, ↑J, AIR J, AIR ↓J, DODGE▸J, L).
 *    - Move-list overlay toggle via Tab key with authentic combo list, unlock ranks, and finisher details.
 *    - Combo-name popups when combos are recognized.
 *    - 'PRACTICE — NO XP' neon banner in HUD.
 *    - Strict 0 XP in Dojo mode (NR.game.mode = 'dojo', NR.game.isDojo = true).
 *    - ESC / Pause cleanly returns to Menu and restores operative configuration.
 */

(function () {
  'use strict';

  window.NR = window.NR || {};
  const NR = window.NR;

  // Glyph token map
  const GLYPH_MAP = {
    'FJ': '→J',
    'BJ': '←J',
    'DJ': '↓J',
    'UJ': '↑J',
    'AJ': 'AIR J',
    'ADJ': 'AIR ↓J',
    'SJ': 'DODGE▸J',
    'L': 'L',
    'J': 'J'
  };

  const STYLE_ORDER = [
    'muay_thai',
    'taekwondo',
    'karate',
    'wing_chun',
    'capoeira',
    'kenjutsu'
  ];

  const STYLE_INFO = {
    muay_thai: {
      name: 'MUAY THAI',
      perk: 'SHIELD SHATTER (+30% Melee Dmg vs Shields)',
      finisher: 'Titan Clinch Execution (5-Hit Barrage)',
      color: '#ff0055'
    },
    taekwondo: {
      name: 'TAEKWONDO',
      perk: 'AERIAL MOMENTUM (Extended Reach & Fast Link)',
      finisher: 'Vortex 720 Hurricane (Flying Spin Whirlwind)',
      color: '#00f0ff'
    },
    karate: {
      name: 'KYOKUSHIN KARATE',
      perk: 'SUPER-ARMOR FOCUS (Ignore Attack Interrupts)',
      finisher: 'Shin Ichigeki (Zero-Point Shockwave Punch)',
      color: '#ffffff'
    },
    wing_chun: {
      name: 'WING CHUN',
      perk: 'CENTERLINE AUTO-PARRY (Deflects Frontal Attacks)',
      finisher: 'Ghost 24-Hit Chain Overdrive (Kinetic Pulse)',
      color: '#ffe066'
    },
    capoeira: {
      name: 'CAPOEIRA',
      perk: 'LOW-PROFILE EVASION (Crouch Hurtbox: 8px)',
      finisher: 'Roda da Morte (Windmill Acrobatic Sweep)',
      color: '#00ff88'
    },
    kenjutsu: {
      name: 'KENJUTSU',
      perk: 'IAI QUICK-DRAW (Dodge Dash Melee Burst)',
      finisher: 'Nova Shockwave (Full-Screen Cleave)',
      color: '#ff007f'
    }
  };

  function drawGlyphs(ctx, text, x, y, opts) {
    if (!NR.font || typeof NR.font.draw !== 'function') return;
    const safeText = String(text).replace(/▸/g, '>');
    NR.font.draw(ctx, safeText, x, y, opts);
  }

  function formatInputTokens(inputs) {
    if (!Array.isArray(inputs)) return '';
    return inputs.map(tok => GLYPH_MAP[tok] || tok).join('  ');
  }

  const DUMMY_MODES = ['NONE', 'BLOCK', 'PARRY', 'FIGHT BACK'];

  // =========================================================================
  // 1. INDESTRUCTIBLE TRAINING DUMMY ENTITY
  // =========================================================================
  class TrainingDummy {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.w = 20;
      this.h = 32;
      this.baseX = x;
      this.baseY = y;
      this.vx = 0;
      this.vy = 0;
      this.dead = false;
      this.spawning = false;
      this.isDummy = true;
      this.maxHp = 1000;
      this.hp = 1000;
      this.shield = 0;
      this.flashT = 0;
      this.wobble = 0;
      this.damageNumbers = [];
      this.totalDamage = 0;
      this.lastHitTime = 0;
      this.stun = 0;
      this.t = 0;

      // Dummy Combat Mode ('NONE' -> 'BLOCK' -> 'PARRY' -> 'FIGHT BACK')
      this.dummyMode = 'NONE';
      this.maxPosture = 100;
      this.posture = 0;
      this.postureTimer = 0;
      this.guardBreakT = 0;
      this.staggerT = 0;
      this.attackTellT = 0;
      this.attackCooldown = 80;
      this.face = -1;
      this.guarding = false;
      this.parrying = false;
    }

    cycleMode() {
      const idx = DUMMY_MODES.indexOf(this.dummyMode);
      this.dummyMode = DUMMY_MODES[(idx + 1) % DUMMY_MODES.length];
      this.posture = 0;
      this.guardBreakT = 0;
      this.staggerT = 0;
      this.attackTellT = 0;
      this.guarding = (this.dummyMode === 'BLOCK' || this.dummyMode === 'FIGHT BACK');
      this.parrying = (this.dummyMode === 'PARRY');
      return this.dummyMode;
    }

    hurt(dmg, dir = 1, opts = {}) {
      dmg = Math.max(1, Math.round(dmg));

      // Guard / Parry handling
      if (this.dummyMode !== 'NONE' && NR.guard) {
        this.guarding = (this.dummyMode === 'BLOCK' || this.dummyMode === 'FIGHT BACK');
        this.parrying = (this.dummyMode === 'PARRY');
        const outcome = NR.guard.applyHit(this, dmg, Object.assign({}, opts, { dir }));
        if (outcome === 'parried') {
          return false;
        }
        if (outcome === 'blocked') {
          dmg = Math.max(1, Math.round(dmg * 0.2));
        } else if (outcome === 'broken') {
          dmg = Math.max(1, Math.round(dmg * 0.3));
        }
      }

      this.flashT = 8;
      this.wobble = (dir || 1) * 6;
      if (opts && opts.stun) {
        this.stun = Math.max(this.stun || 0, opts.stun);
      } else if (opts && (opts.heavy || opts.stagger || opts.break)) {
        this.stun = Math.max(this.stun || 0, 24);
      }
      if (opts && opts.hitStop && NR.pixelVFX && typeof NR.pixelVFX.impactFreeze === 'function') {
        NR.pixelVFX.impactFreeze(opts.hitStop);
      }
      this.hp = this.maxHp;
      this.dead = false;
      this.totalDamage += dmg;
      this.lastHitTime = Date.now();

      const isCrit = !!(opts && opts.crit);
      const numCol = isCrit ? '#ffe066' : '#00f0ff';

      this.damageNumbers.push({
        num: dmg,
        text: String(dmg),
        x: this.x + (this.w >> 1) + (Math.random() - 0.5) * 14,
        y: this.y - 6,
        vy: -1.3,
        alpha: 1.0,
        life: 50,
        t: 0,
        crit: isCrit,
        col: numCol
      });

      if (NR.fx && typeof NR.fx.num === 'function') {
        try {
          NR.fx.num(this.x + (this.w >> 1), this.y - 8, dmg, numCol, isCrit);
        } catch (e) {}
      }
      if (NR.fx && typeof NR.fx.spark === 'function') {
        try {
          NR.fx.spark(this.x + (this.w >> 1), this.y + (this.h >> 1), 2, numCol, 1.2, 8);
        } catch (e) {}
      }
      if (NR.audio && typeof NR.audio.play === 'function') {
        try { NR.audio.play('hit'); } catch (e) {}
      }

      return false; // Dummy never dies
    }

    update() {
      this.hp = this.maxHp;
      this.dead = false;
      this.t = (this.t || 0) + 1;
      if (this.flashT > 0) this.flashT--;
      if (this.stun > 0) this.stun--;
      this.wobble *= 0.82;
      if (Math.abs(this.wobble) < 0.1) this.wobble = 0;

      if (NR.guard && typeof NR.guard.updateCombatant === 'function') {
        NR.guard.updateCombatant(this);
      }

      // FIGHT BACK mode: Light attacks with visible wind-up tells
      if (this.dummyMode === 'FIGHT BACK' && this.guardBreakT <= 0 && this.staggerT <= 0) {
        const p = NR.game && NR.game.player;
        if (p && !p.dead) {
          this.face = p.x < this.x ? -1 : 1;
          const dist = Math.abs(p.x - this.x);

          if (this.attackTellT > 0) {
            this.attackTellT--;
            if (this.attackTellT % 4 === 0 && NR.fx && typeof NR.fx.spark === 'function') {
              NR.fx.spark(this.x + (this.w >> 1) + this.face * 8, this.y + 10, 2, '#ffffff', 1.0, 6);
            }
            if (this.attackTellT === 0) {
              if (dist < 44 && Math.abs(p.y - this.y) < 28) {
                p.hurt(12, this.face, { attacker: this });
              }
              this.attackCooldown = 85;
            }
          } else {
            this.attackCooldown = (this.attackCooldown || 80) - 1;
            if (this.attackCooldown <= 0 && dist < 48) {
              this.attackTellT = 18; // 18 frames tell
            }
          }
        }
      }

      for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
        const d = this.damageNumbers[i];
        d.y += d.vy;
        d.t++;
        d.alpha = Math.max(0, 1 - (d.t / d.life));
        if (d.t >= d.life) {
          this.damageNumbers.splice(i, 1);
        }
      }
    }

    draw(ctx, camX = 0, camY = 0) {
      const sx = Math.round(this.x - camX + this.wobble);
      const sy = Math.round(this.y - camY);
      const cx = sx + (this.w >> 1);

      ctx.save();
      if (this.flashT > 0) {
        // Pure solid #ffffff silhouette on hit
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 3, sy + 6, 6, this.h - 6);
        ctx.fillRect(cx - 10, sy + 11, 20, 4);
        ctx.fillRect(cx - 7, sy, 14, 11);
        ctx.fillRect(cx - 9, sy + this.h - 3, 18, 4);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 7, sy, 14, 11);

        // Overhead stun markers when stunned
        if (this.stun > 0 && NR.pixelVFX && typeof NR.pixelVFX.drawStunMarkers === 'function') {
          NR.pixelVFX.drawStunMarkers(ctx, cx, sy - 8, this.t || 0);
        }
        ctx.restore();
      } else {
        // Wooden/Metal Sparring Post
        ctx.fillStyle = '#1c152e';
        ctx.fillRect(cx - 3, sy + 6, 6, this.h - 6);

        // Target Cross Arms
        ctx.fillStyle = this.dummyMode === 'PARRY' ? '#ffffff' : this.dummyMode === 'BLOCK' ? '#00f0ff' : '#ff007f';
        ctx.fillRect(cx - 10, sy + 11, 20, 4);

        // Target Torso / Core
        ctx.fillStyle = this.dummyMode === 'FIGHT BACK' ? '#ff7700' : '#00f0ff';
        ctx.fillRect(cx - 7, sy, 14, 11);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 7, sy, 14, 11);

        // Guard visual aura when guarding/parrying
        if (this.dummyMode === 'BLOCK' || this.dummyMode === 'FIGHT BACK') {
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - 11, sy - 1, 22, this.h - 1);
        } else if (this.dummyMode === 'PARRY') {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - 11, sy - 1, 22, this.h - 1);
        }

        // Stand Base
        ctx.fillStyle = '#2c244b';
        ctx.fillRect(cx - 9, sy + this.h - 3, 18, 4);

        // Overhead stun markers when stunned
        if (this.stun > 0 && NR.pixelVFX && typeof NR.pixelVFX.drawStunMarkers === 'function') {
          NR.pixelVFX.drawStunMarkers(ctx, cx, sy - 8, this.t || 0);
        }

        ctx.restore();
      }

      // Floating Damage Numbers
      for (let i = 0; i < this.damageNumbers.length; i++) {
        const d = this.damageNumbers[i];
        if (NR.font && typeof NR.font.draw === 'function') {
          ctx.save();
          ctx.globalAlpha = d.alpha;
          NR.font.draw(ctx, d.text, Math.round(d.x - camX), Math.round(d.y - camY), {
            s: d.crit ? 2 : 1,
            col: d.col,
            align: 'center',
            shadow: '#000000'
          });
          ctx.restore();
        }
      }

      // Floating Name, Mode & Cumulative Damage
      if (NR.font && typeof NR.font.draw === 'function') {
        const modeCol = this.dummyMode === 'PARRY' ? '#ffffff' : this.dummyMode === 'BLOCK' ? '#00f0ff' : this.dummyMode === 'FIGHT BACK' ? '#ffaa00' : '#8888aa';
        NR.font.draw(ctx, `[B] MODE: ${this.dummyMode}`, cx, sy - 28, {
          s: 1,
          col: modeCol,
          align: 'center',
          shadow: '#000000'
        });
        NR.font.draw(ctx, 'TRAINING DUMMY', cx, sy - 18, {
          s: 1,
          col: '#ffb0e9',
          align: 'center',
          shadow: '#000000'
        });
        if (this.totalDamage > 0) {
          NR.font.draw(ctx, `DMG: ${this.totalDamage}`, cx, sy - 9, {
            s: 1,
            col: '#00ff88',
            align: 'center',
            shadow: '#000000'
          });
        }
      }
    }
  }

  // =========================================================================
  // 2. FLAT PRACTICE ARENA WORLD BUILDER
  // =========================================================================
  function buildDojoWorld() {
    const r = (NR.cfg && NR.cfg.TILE) || 16;
    const cols = 40; // 640px
    const rows = 18; // 288px
    const WorldClass = (NR.levels && NR.levels.World) || function (c, rw) {
      this.w = c; this.h = rw; this.g = new Uint8Array(c * rw);
      this.set = (x, y, v) => { if (x >= 0 && x < c && y >= 0 && y < rw) this.g[y * c + x] = v; };
      this.get = (x, y) => (x >= 0 && x < c && y >= 0 && y < rw) ? this.g[y * c + x] : 1;
    };

    const world = new WorldClass(cols, rows, 0, 1);
    world.isDojo = true;
    world.pw = cols * r;
    world.ph = rows * r;

    // Clear grid
    for (let i = 0; i < cols * rows; i++) {
      world.g[i] = 0;
    }

    // Solid floor at rows 14-17
    for (let c = 0; c < cols; c++) {
      world.set(c, 0, 1); // Ceiling
      for (let y = 14; y < rows; y++) {
        world.set(c, y, 1);
      }
    }

    // Side walls
    for (let y = 0; y < rows; y++) {
      world.set(0, y, 1);
      world.set(1, y, 1);
      world.set(cols - 2, y, 1);
      world.set(cols - 1, y, 1);
    }

    world.theme = 0;
    return world;
  }

  // =========================================================================
  // 3. DOJO SCREEN (PICKER & PRACTICE LOOP)
  // =========================================================================
  function createDojoScreen() {
    const W = 480;
    const H = 270;

    let substate = 'PICKER'; // 'PICKER' or 'PRACTICE'
    let selectedStyleIdx = 0;
    let originalStyle = 'muay_thai';
    let chosenStyle = 'muay_thai';

    let world = null;
    let player = null;
    let dummy = null;

    let showMoveList = false;
    let moveListScroll = 0;
    let recentInputs = [];
    let comboPopup = null;
    let lastInputBufLen = 0;

    const screen = {
      getSubstate: () => substate,
      getChosenStyle: () => chosenStyle,
      getDummy: () => dummy,
      getPlayer: () => player,
      getRecentInputs: () => recentInputs,
      isMoveListVisible: () => showMoveList,

      enter: function () {
        substate = 'PICKER';
        selectedStyleIdx = 0;
        showMoveList = false;
        moveListScroll = 0;
        comboPopup = null;
        recentInputs = [];
        lastInputBufLen = 0;
        if (NR.audio) NR.audio.music('menu');
      },

      exit: function () {
        this.exitPractice();
      },

      startPractice: function (styleId) {
        substate = 'PRACTICE';
        chosenStyle = styleId || 'muay_thai';
        originalStyle = (NR.custom && NR.custom.data && NR.custom.data.fightingStyle) || 'muay_thai';

        // Temporarily switch active style in custom model
        if (NR.custom && NR.custom.data) {
          NR.custom.data.fightingStyle = chosenStyle;
        }
        if (NR.custom && typeof NR.custom.rebake === 'function') {
          try { NR.custom.rebake(); } catch (e) {}
        }

        // Strictly enforce Dojo Practice mode (ZERO XP)
        if (NR.game) {
          NR.game.mode = 'dojo';
          NR.game.isDojo = true;
          NR.game.pvp = false;
          NR.game.duel = false;
        }

        // Build flat training arena
        world = buildDojoWorld();
        NR.world = world;
        if (NR.game) NR.game.world = world;

        // Spawn player on dojo floor
        const playerX = 140;
        const playerY = 192;
        if (NR.Player) {
          player = new NR.Player(playerX, playerY);
          player.face = 1;
          player.isDojo = true;
          if (NR.game) NR.game.player = player;
        }
        this.player = player;

        // Spawn indestructible dummy
        const dummyX = 320;
        const dummyY = 192;
        dummy = new TrainingDummy(dummyX, dummyY);
        this.dummy = dummy;
        if (NR.game) {
          NR.game.enemies = [dummy];
        }

        // Setup camera
        if (NR.cam) {
          NR.cam.reset(0, 0, world.pw, world.ph);
          NR.cam.focus(240, 192);
        }

        if (NR.weapons && NR.weapons.clear) NR.weapons.clear();
        if (NR.fx && NR.fx.clear) NR.fx.clear();
        if (NR.audio) NR.audio.music('reactor');

        showMoveList = false;
        moveListScroll = 0;
        recentInputs = [];
        lastInputBufLen = 0;
        comboPopup = null;
      },

      exitPractice: function () {
        // Restore operative's saved fighting style
        if (NR.custom && NR.custom.data && originalStyle) {
          NR.custom.data.fightingStyle = originalStyle;
        }
        if (NR.custom && typeof NR.custom.rebake === 'function') {
          try { NR.custom.rebake(); } catch (e) {}
        }

        // Clear dojo flags
        if (NR.game) {
          NR.game.mode = null;
          NR.game.isDojo = false;
          NR.game.enemies = [];
        }

        substate = 'PICKER';
        showMoveList = false;
        if (NR.audio) NR.audio.music('menu');
      },

      recordInputToken: function (token) {
        if (!token) return;
        recentInputs.push(token);
        if (recentInputs.length > 8) {
          recentInputs.shift();
        }
      },

      triggerComboPopup: function (name) {
        if (!name) return;
        comboPopup = { name: name, t: 0, life: 75 };
        if (NR.audio && typeof NR.audio.play === 'function') {
          try { NR.audio.play('special'); } catch (e) {}
        }
      },

      update: function () {
        if (substate === 'PICKER') {
          this.updatePicker();
        } else {
          this.updatePractice();
        }
      },

      updatePicker: function () {
        const inp = NR.input;
        const total = STYLE_ORDER.length;

        if (inp.hit('up')) {
          selectedStyleIdx = (selectedStyleIdx + total - 1) % total;
          if (NR.audio) NR.audio.play('ui');
        } else if (inp.hit('down')) {
          selectedStyleIdx = (selectedStyleIdx + 1) % total;
          if (NR.audio) NR.audio.play('ui');
        }

        if (inp.hit('confirm')) {
          if (NR.audio) NR.audio.play('ui');
          this.startPractice(STYLE_ORDER[selectedStyleIdx]);
          return;
        }

        if (inp.hit('cancel')) {
          if (NR.audio) NR.audio.play('ui');
          NR.game.go('menu');
          return;
        }

        // Mouse selection
        if (inp.mouse && inp.mouse.clicked) {
          const mx = inp.mouse.x;
          const my = inp.mouse.y;
          const startY = 48;
          const rowH = 26;
          for (let i = 0; i < total; i++) {
            const ry = startY + i * (rowH + 4);
            if (mx >= 30 && mx <= 270 && my >= ry && my <= ry + rowH) {
              selectedStyleIdx = i;
              if (NR.audio) NR.audio.play('ui');
              this.startPractice(STYLE_ORDER[i]);
              return;
            }
          }
        }
      },

      updatePractice: function () {
        const inp = NR.input;
        const p = this.player || (NR.game && NR.game.player);
        const d = this.dummy;

        // Move List overlay toggle (Tab or Esc/Enter when open)
        const tabHit = (inp.keyHit && inp.keyHit('Tab')) || (inp.keys && inp.keys[9]);
        if (showMoveList) {
          if (tabHit || inp.hit('cancel') || inp.hit('confirm')) {
            showMoveList = false;
            if (NR.audio) NR.audio.play('ui');
            return;
          }
          if (inp.hit('up')) {
            moveListScroll = Math.max(0, moveListScroll - 1);
            if (NR.audio) NR.audio.play('ui');
          } else if (inp.hit('down')) {
            moveListScroll++;
            if (NR.audio) NR.audio.play('ui');
          }
          return;
        } else if (tabHit) {
          showMoveList = true;
          moveListScroll = 0;
          if (NR.audio) NR.audio.play('ui');
          return;
        }

        // ESC / cancel returns to style picker / menu
        if (inp.hit('cancel')) {
          if (NR.audio) NR.audio.play('ui');
          this.exitPractice();
          NR.game.go('menu');
          return;
        }

        // Update player
        if (p) {
          p.update();

          // Monitor input buffer for new attack tokens
          if (p._inputBuffer && Array.isArray(p._inputBuffer)) {
            if (p._inputBuffer.length > lastInputBufLen) {
              const newTok = p._inputBuffer[p._inputBuffer.length - 1];
              this.recordInputToken(newTok);
            }
            lastInputBufLen = p._inputBuffer.length;
          }

          // Monitor Finisher key (L)
          if (inp.hit('special')) {
            this.recordInputToken('L');
          }

          // Check if active combo hit just finished and recognized
          if (p._activeMasteryCombo && p._activeMasteryCombo.isFinishingHit) {
            const cName = p._activeMasteryCombo.combo.name;
            if (!comboPopup || comboPopup.name !== cName) {
              this.triggerComboPopup(cName);
            }
          }
        }

        // 'B' key toggles TrainingDummy mode (NONE -> BLOCK -> PARRY -> FIGHT BACK)
        const bHit = (inp.keyHit && inp.keyHit('KeyB')) || (inp.hit && (inp.hit('KeyB') || inp.hit('b')));
        if (bHit && d && typeof d.cycleMode === 'function') {
          d.cycleMode();
          if (NR.audio) NR.audio.play('ui');
          if (NR.ui && typeof NR.ui.flash === 'function') {
            NR.ui.flash(`DUMMY: ${d.dummyMode}`);
          }
        }

        // Update Dummy
        if (d) {
          d.update();

          // Melee hit check against dummy
          if (p && p.state === 'attack' && p.atk && !d.dead) {
            const reach = (p.atk.reach || 26) + ((p.stats && p.stats.bladeReach) || 0);
            const box = {
              x: p.face > 0 ? p.x : p.x - reach,
              y: p.y - 4,
              w: reach + p.w,
              h: p.h + 8
            };
            if (NR.util && typeof NR.util.rectsOverlap === 'function' &&
                NR.util.rectsOverlap(box.x, box.y, box.w, box.h, d.x, d.y, d.w, d.h)) {
              if (p._hitConnected === false || p._hitConnected === undefined) {
                p._hitConnected = true;
                let finalDmg = p.atk.mul ? Math.round(18 * p.atk.mul) : 18;
                d.hurt(finalDmg, p.face, { crit: (p.comboHits && p.comboHits >= 3) });
              }
            }
          }
        }

        // Update Combo Popup Timer
        if (comboPopup) {
          comboPopup.t++;
          if (comboPopup.t >= comboPopup.life) {
            comboPopup = null;
          }
        }

        // Update Engine Components
        if (NR.weapons && NR.weapons.update) NR.weapons.update();
        if (NR.fx && NR.fx.update) NR.fx.update();
        if (NR.cam) {
          if (p) NR.cam.follow(p.x + (d ? (d.x - p.x) * 0.35 : 0), p.y - 10, 1, 0);
          NR.cam.update();
        }
      },

      draw: function (ctx) {
        if (substate === 'PICKER') {
          this.drawPicker(ctx);
        } else {
          this.drawPractice(ctx);
        }
      },

      // ==========================================
      // Substate 1: Style Picker Rendering
      // ==========================================
      drawPicker: function (ctx) {
        const pal = NR.pal || {};
        const font = NR.font;
        const ui = NR.ui;

        ctx.fillStyle = '#06030e';
        ctx.fillRect(0, 0, W, H);

        // Header Title
        font.draw(ctx, 'DOJO // FIGHTING STYLE MASTERY', W >> 1, 10, {
          s: 2,
          col: '#00f0ff',
          align: 'center',
          shadow: '#081c3b'
        });

        font.draw(ctx, 'SELECT A STYLE TO ENTER TRAINING & AUTHENTIC COMBOS', W >> 1, 28, {
          s: 1,
          col: '#a798c9',
          align: 'center'
        });

        // 6 Fighting Style Rows (Left Column)
        const startY = 44;
        const rowW = 240;
        const rowH = 26;
        const rowX = 24;

        for (let i = 0; i < STYLE_ORDER.length; i++) {
          const styleId = STYLE_ORDER[i];
          const info = STYLE_INFO[styleId];
          const isSelected = (selectedStyleIdx === i);
          const y = startY + i * (rowH + 4);

          const mProg = (NR.mastery && typeof NR.mastery.progress === 'function')
            ? NR.mastery.progress(styleId)
            : { rank: 1, name: 'Rank 1', color: '#ffffff', xp: 0, next: 400, pct: 0 };

          // Card Background
          ctx.fillStyle = isSelected ? '#150d2e' : '#0a0518';
          ctx.fillRect(rowX, y, rowW, rowH);
          ctx.strokeStyle = isSelected ? info.color : '#261a48';
          ctx.lineWidth = isSelected ? 2 : 1;
          ctx.strokeRect(rowX, y, rowW, rowH);

          // Belt Swatch Box
          ctx.fillStyle = mProg.color;
          ctx.fillRect(rowX + 6, y + 6, 12, rowH - 12);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.strokeRect(rowX + 6, y + 6, 12, rowH - 12);

          // Style Name
          font.draw(ctx, info.name, rowX + 24, y + 5, {
            s: 1,
            col: isSelected ? '#ffffff' : '#d2c8ea'
          });

          // Rank Badge text
          const rankLabel = `[R${mProg.rank} ${mProg.name.toUpperCase()}]`;
          font.draw(ctx, rankLabel, rowX + 24, y + 15, {
            s: 1,
            col: mProg.color
          });

          // XP summary or MASTER
          const xpStr = mProg.rank >= 5 ? 'MASTER' : `${mProg.xp}/${mProg.next}`;
          font.draw(ctx, xpStr, rowX + rowW - 8, y + 10, {
            s: 1,
            col: isSelected ? info.color : '#7c6d9c',
            align: 'right'
          });
        }

        // Right Column: Active Style Overview Panel
        const previewStyleId = STYLE_ORDER[selectedStyleIdx];
        const prevInfo = STYLE_INFO[previewStyleId];
        const panelX = 280;
        const panelY = 44;
        const panelW = 176;
        const panelH = 176;

        ui.panel(ctx, panelX, panelY, panelW, panelH, {
          col: prevInfo.color,
          fill: '#080414',
          alpha: 0.95
        });

        font.draw(ctx, prevInfo.name, panelX + (panelW >> 1), panelY + 10, {
          s: 1,
          col: '#ffffff',
          align: 'center',
          shadow: '#000000'
        });

        // Style Passive Perk
        font.draw(ctx, 'PASSIVE PERK:', panelX + 8, panelY + 30, { s: 1, col: prevInfo.color });
        drawGlyphs(ctx, prevInfo.perk, panelX + 8, panelY + 42, { s: 1, col: '#d2c8ea' });

        // Signature Finisher
        font.draw(ctx, 'L-KEY FINISHER (R5):', panelX + 8, panelY + 70, { s: 1, col: '#ffbe00' });
        drawGlyphs(ctx, prevInfo.finisher, panelX + 8, panelY + 82, { s: 1, col: '#ffffff' });

        // Practice Prompt
        font.draw(ctx, 'ENTER PRACTICE TO TEST', panelX + (panelW >> 1), panelY + 120, {
          s: 1,
          col: '#00ff88',
          align: 'center'
        });
        font.draw(ctx, 'TIMED INPUT COMBOS', panelX + (panelW >> 1), panelY + 132, {
          s: 1,
          col: '#a798c9',
          align: 'center'
        });
        font.draw(ctx, 'PRESS ENTER', panelX + (panelW >> 1), panelY + 152, {
          s: 1,
          col: '#ffe066',
          align: 'center'
        });

        // Footer Hint
        font.draw(ctx, 'UP / DOWN: SELECT STYLE  -  ENTER: ENTER DOJO  -  ESC: BACK TO MENU', W >> 1, H - 10, {
          s: 1,
          col: '#6a5a92',
          align: 'center'
        });
      },

      // ==========================================
      // Substate 2: Practice Arena Rendering
      // ==========================================
      drawPractice: function (ctx) {
        const pal = NR.pal || {};
        const font = NR.font;
        const camX = NR.cam ? NR.cam.ox() : 0;
        const camY = NR.cam ? NR.cam.oy() : 0;

        // 1. Draw World Backdrop & Flat Floor
        if (world) {
          if (NR.art && NR.art.bg && typeof world.drawBg === 'function') {
            world.drawBg(ctx, camX, camY);
          } else {
            ctx.fillStyle = '#080413';
            ctx.fillRect(0, 0, W, H);
          }

          // Flat floor line & neon grid
          ctx.fillStyle = '#140c26';
          ctx.fillRect(0, 224 - camY, W, H);
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, 224 - camY);
          ctx.lineTo(W, 224 - camY);
          ctx.stroke();

          if (typeof world.draw === 'function') {
            world.draw(ctx, camX, camY);
          }
        }

        // 2. Draw Dummy
        if (this.dummy) {
          this.dummy.draw(ctx, camX, camY);
        }

        // 3. Draw Player
        if (this.player && typeof this.player.draw === 'function') {
          this.player.draw(ctx, camX, camY);
        }

        // 4. Weapons & FX
        if (NR.weapons && typeof NR.weapons.draw === 'function') NR.weapons.draw(ctx, camX, camY);
        if (NR.fx && typeof NR.fx.draw === 'function') NR.fx.draw(ctx, camX, camY);

        // ========================================
        // 5. DOJO HUD ELEMENTS
        // ========================================

        // A. 'PRACTICE — NO XP' Top Banner
        NR.ui.panel(ctx, (W >> 1) - 72, 6, 144, 16, {
          col: '#ffbe00',
          fill: '#080414',
          alpha: 0.92
        });
        font.draw(ctx, 'PRACTICE — NO XP', W >> 1, 10, {
          s: 1,
          col: '#ffe066',
          align: 'center',
          shadow: '#000000'
        });

        // B. Active Fighting Style & Rank Badge (Top Left)
        const activeInfo = STYLE_INFO[chosenStyle] || STYLE_INFO.muay_thai;
        const mProg = (NR.mastery && typeof NR.mastery.progress === 'function')
          ? NR.mastery.progress(chosenStyle)
          : { rank: 1, name: 'Rank 1', color: '#ffffff' };

        // Swatch
        ctx.fillStyle = mProg.color;
        ctx.fillRect(16, 10, 10, 10);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(16, 10, 10, 10);

        font.draw(ctx, `${activeInfo.name} [R${mProg.rank} ${mProg.name.toUpperCase()}]`, 32, 11, {
          s: 1,
          col: '#ffffff',
          shadow: '#000000'
        });

        // Dummy Mode Indicator
        const d = this.dummy;
        if (d) {
          const modeCol = d.dummyMode === 'PARRY' ? '#ffffff' : d.dummyMode === 'BLOCK' ? '#00f0ff' : d.dummyMode === 'FIGHT BACK' ? '#ffaa00' : '#8888aa';
          NR.ui.panel(ctx, 16, 26, 114, 14, {
            col: modeCol,
            fill: '#080414',
            alpha: 0.88
          });
          font.draw(ctx, `[B] DUMMY: ${d.dummyMode}`, 73, 29, {
            s: 1,
            col: modeCol,
            align: 'center',
            shadow: '#000000'
          });
        }

        // C. Move-List Hint (Top Right)
        NR.ui.panel(ctx, W - 110, 6, 96, 16, {
          col: '#00f0ff',
          fill: '#080414',
          alpha: 0.90
        });
        font.draw(ctx, '[TAB] MOVE LIST', W - 62, 10, {
          s: 1,
          col: '#00f0ff',
          align: 'center',
          shadow: '#000000'
        });

        // D. Combo Popup Banner (Center-Top Animated)
        if (comboPopup) {
          const bannerW = 220;
          const bannerH = 22;
          const bannerX = (W - bannerW) >> 1;
          const bannerY = 32;

          ctx.save();
          NR.ui.panel(ctx, bannerX, bannerY, bannerW, bannerH, {
            col: '#00f0ff',
            fill: '#0d0722',
            alpha: 0.96
          });
          drawGlyphs(ctx, `COMBO EXECUTED: [ ${comboPopup.name.toUpperCase()} ]`, W >> 1, bannerY + 6, {
            s: 1,
            col: '#ffe066',
            align: 'center',
            shadow: '#000000'
          });
          ctx.restore();
        }

        // E. Live Input Display Strip (Bottom)
        const stripX = 16;
        const stripY = H - 28;
        const stripW = W - 32;
        const stripH = 20;

        NR.ui.panel(ctx, stripX, stripY, stripW, stripH, {
          col: '#261a48',
          fill: '#070312',
          alpha: 0.94
        });

        font.draw(ctx, 'INPUTS:', stripX + 8, stripY + 6, {
          s: 1,
          col: '#a798c9'
        });

        let pillX = stripX + 54;
        for (let i = 0; i < recentInputs.length; i++) {
          const tok = recentInputs[i];
          const glyph = GLYPH_MAP[tok] || tok;
          const pillW = Math.max(22, (glyph.length * 6) + 8);

          ctx.fillStyle = '#150d2e';
          ctx.fillRect(pillX, stripY + 3, pillW, 14);
          ctx.strokeStyle = tok === 'L' ? '#ffe066' : '#00f0ff';
          ctx.lineWidth = 1;
          ctx.strokeRect(pillX, stripY + 3, pillW, 14);

          drawGlyphs(ctx, glyph, pillX + (pillW >> 1), stripY + 5, {
            s: 1,
            col: tok === 'L' ? '#ffe066' : '#ffffff',
            align: 'center'
          });

          pillX += pillW + 4;
        }

        if (recentInputs.length === 0) {
          drawGlyphs(ctx, 'PRESS ARROWS + J / L TO EXECUTE COMBOS', stripX + 60, stripY + 6, {
            s: 1,
            col: '#6a5a92'
          });
        }

        // ========================================
        // 6. MOVE LIST OVERLAY PANEL (IF TOGGLED)
        // ========================================
        if (showMoveList) {
          this.drawMoveList(ctx);
        }
      },

      drawMoveList: function (ctx) {
        const pal = NR.pal || {};
        const font = NR.font;
        const ui = NR.ui;

        ctx.fillStyle = 'rgba(4, 2, 10, 0.92)';
        ctx.fillRect(0, 0, W, H);

        const ovX = 20;
        const ovY = 12;
        const ovW = W - 40;
        const ovH = H - 24;

        const info = STYLE_INFO[chosenStyle] || STYLE_INFO.muay_thai;
        ui.panel(ctx, ovX, ovY, ovW, ovH, {
          col: info.color,
          fill: '#080414',
          alpha: 0.98
        });

        const mProg = (NR.mastery && typeof NR.mastery.progress === 'function')
          ? NR.mastery.progress(chosenStyle)
          : { rank: 1, name: 'Rank 1', color: '#ffffff', xp: 0, next: 400, pct: 0 };
        const curRank = mProg.rank;
        const isCasual = NR.mastery && NR.mastery.getOverride() === 'casual';

        // Title
        drawGlyphs(ctx, `${info.name} — MOVE LIST & AUTHENTIC COMBOS`, ovX + (ovW >> 1), ovY + 8, {
          s: 1,
          col: '#ffffff',
          align: 'center',
          shadow: '#000000'
        });

        // Current Rank Badge
        ctx.fillStyle = mProg.color;
        ctx.fillRect(ovX + 16, ovY + 22, 12, 7);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(ovX + 16, ovY + 22, 12, 7);

        drawGlyphs(ctx, `CURRENT RANK: ${mProg.name.toUpperCase()} (RANK ${curRank}/5)`, ovX + 34, ovY + 22, {
          s: 1,
          col: mProg.color
        });

        // Divider
        ctx.fillStyle = '#261a48';
        ctx.fillRect(ovX + 12, ovY + 33, ovW - 24, 1);

        // Combos List
        const styleCombos = (NR.mastery && typeof NR.mastery.combos === 'function')
          ? NR.mastery.combos(chosenStyle)
          : [];

        const moveEntries = [];
        for (let i = 0; i < styleCombos.length; i++) {
          const c = styleCombos[i];
          const unlocked = isCasual || (curRank >= c.unlockRank);
          const rankName = (NR.mastery && typeof NR.mastery.getRankName === 'function')
            ? NR.mastery.getRankName(chosenStyle, c.unlockRank)
            : `Rank ${c.unlockRank}`;

          moveEntries.push({
            name: c.name,
            inputs: formatInputTokens(c.inputs),
            req: `Rank ${c.unlockRank} [${rankName}]`,
            unlocked: unlocked,
            xp: `+${c.xp} XP`
          });
        }

        // Finisher row
        const finisherUnlocked = isCasual || (curRank >= 5);
        const r5Name = (NR.mastery && typeof NR.mastery.getRankName === 'function')
          ? NR.mastery.getRankName(chosenStyle, 5)
          : 'Master';

        moveEntries.push({
          name: info.finisher,
          inputs: 'L',
          req: `Rank 5 [${r5Name}]`,
          unlocked: finisherUnlocked,
          xp: '42 DMG (50 EN)'
        });

        const startY = ovY + 40;
        const rowH = 17;
        const visibleRows = 9;
        const maxScroll = Math.max(0, moveEntries.length - visibleRows);
        moveListScroll = Math.min(moveListScroll, maxScroll);

        for (let i = 0; i < visibleRows; i++) {
          const idx = i + moveListScroll;
          if (idx >= moveEntries.length) break;
          const m = moveEntries[idx];
          const ry = startY + i * rowH;

          const textColor = m.unlocked ? '#00f0ff' : '#55496e';
          const glyphColor = m.unlocked ? '#ffe066' : '#443b59';

          // Lock badge or check
          const statusIcon = m.unlocked ? '[UNLOCKED]' : '[LOCKED]';
          drawGlyphs(ctx, statusIcon, ovX + 16, ry, {
            s: 1,
            col: m.unlocked ? '#00ff88' : '#6a5a92'
          });

          // Move Name
          drawGlyphs(ctx, m.name, ovX + 80, ry, {
            s: 1,
            col: textColor
          });

          // Input Glyph Sequence
          drawGlyphs(ctx, m.inputs, ovX + 225, ry, {
            s: 1,
            col: glyphColor
          });

          // Rank Required
          drawGlyphs(ctx, m.req, ovX + 320, ry, {
            s: 1,
            col: m.unlocked ? '#d2c8ea' : '#55496e'
          });

          // XP / Damage
          drawGlyphs(ctx, m.xp, ovX + ovW - 16, ry, {
            s: 1,
            col: m.unlocked ? '#ffe066' : '#55496e',
            align: 'right'
          });
        }

        // Ki Burst Note for Ranks 1-4
        ctx.fillStyle = '#261a48';
        ctx.fillRect(ovX + 12, ovY + ovH - 26, ovW - 24, 1);

        drawGlyphs(ctx, 'NOTE: RANKS 1-4 CHANNEL [KI BURST] (28 DMG) ON L-KEY UNTIL STYLE FINISHER UNLOCK AT RANK 5', ovX + (ovW >> 1), ovY + ovH - 21, {
          s: 1,
          col: '#a798c9',
          align: 'center'
        });

        // Footer
        drawGlyphs(ctx, 'UP / DOWN: SCROLL  -  TAB / ESC / ENTER: CLOSE MOVE LIST', ovX + (ovW >> 1), ovY + ovH - 10, {
          s: 1,
          col: '#6a5a92',
          align: 'center'
        });
      }
    };

    return screen;
  }

  // Register in NR.screens
  NR.screens = NR.screens || {};
  NR.screens.map = NR.screens.map || {};
  NR.screens.map.dojo = createDojoScreen();
  NR.dojo = NR.screens.map.dojo;
  NR.TrainingDummy = TrainingDummy;

})();
