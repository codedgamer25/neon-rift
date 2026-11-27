/**
 * NEON RIFT - PvP Arena In-Game Duel Gameplay Loop
 * 
 * Implements:
 * 1. Dedicated PvP Arena Level Builder (e.levels.pvpArena):
 *    - Symmetric cyber arena with floating platforms, lower hazard zone/pit,
 *      central weapon/power-up drop spawn, and Player 1 / Player 2 spawn platforms.
 * 2. Opponent Character Configuration Synchronization:
 *    - Transmits local player's NR.custom model (suit, visor, colors, aura, callSign, title).
 *    - Renders opponent's exact custom suit, visor, neon colors, aura particle emissions,
 *      and call-sign & title badge above their head.
 * 3. Best of 3 / 5 Rounds System:
 *    - Round announcement banners ('ROUND 1', 'ROUND 2', 'FINAL ROUND', 'FIGHT!').
 *    - Health & shield depletion tracking with defeat spark explosions.
 *    - Center top scoreboard showing wins: [ OPERATIVE-1 ● ○ ] VS [ ○ ○ ENEMY-2 ].
 *    - Match completion ceremony: 'VICTORY' / 'DEFEAT' with rematch and menu return buttons.
 * 4. Full 60Hz Input/State Synchronization:
 *    - Syncs position, velocity, facing, animation, frame, weapon, attack swings,
 *      bullet spawns, dodges, damage events, and health.
 *    - Smooth 60Hz interpolation with dead-reckoning for opponent movement.
 *    - Supports live WebSocket relay (server.js) as well as local simulation mode.
 */

(function () {
  'use strict';

  window.NR = window.NR || {};
  const NR = window.NR;

  // Utility helpers
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // =========================================================================
  // 1. DEDICATED PVP ARENA LEVEL BUILDER: e.levels.pvpArena
  // =========================================================================
  function buildPvPArenaWorld() {
    const r = (NR.cfg && NR.cfg.TILE) || 16;
    const cols = 52; // 832px
    const rows = 20; // 320px
    const WorldClass = NR.levels && NR.levels.World;

    if (!WorldClass) {
      console.warn('[PvPArena] NR.levels.World not found');
      return null;
    }

    // Theme 0: Cyber Neon City / Arena
    const world = new WorldClass(cols, rows, 0, 1);
    world.isPvPArena = true;
    world.pw = cols * r;
    world.ph = rows * r;

    // Clear grid
    for (let i = 0; i < cols * rows; i++) {
      world.g[i] = 0;
    }

    // 1. Perimeter Walls & Ceiling
    for (let c = 0; c < cols; c++) {
      world.set(c, 0, 1); // Ceiling
    }
    for (let y = 0; y < rows; y++) {
      world.set(0, y, 1);  // Left outer wall
      world.set(1, y, 1);
      world.set(cols - 2, y, 1); // Right outer wall
      world.set(cols - 1, y, 1);
    }

    // 2. Symmetric Base Platforms (Player 1 & Player 2 spawn bases)
    // Left base platform: cols 2 to 16, row 15
    for (let c = 2; c <= 16; c++) {
      world.set(c, 15, 1);
      world.set(c, 16, 1);
      world.set(c, 17, 1);
      world.set(c, 18, 1);
      world.set(c, 19, 1);
    }

    // Right base platform: cols 35 to 49, row 15
    for (let c = 35; c <= 49; c++) {
      world.set(c, 15, 1);
      world.set(c, 16, 1);
      world.set(c, 17, 1);
      world.set(c, 18, 1);
      world.set(c, 19, 1);
    }

    // 3. Lower Hazard Zone / Neon Void Pit (Cols 17 to 34, row 18-19)
    for (let c = 17; c <= 34; c++) {
      world.set(c, 18, 4); // Hazard spike/void tile
      world.set(c, 19, 4);
    }

    // 4. Symmetric Floating Platforms (Tile = 3: one-way jump-through)
    // Left mid platform: cols 9 to 15, row 11
    for (let c = 9; c <= 15; c++) {
      world.set(c, 11, 3);
    }

    // Right mid platform: cols 36 to 42, row 11
    for (let c = 36; c <= 42; c++) {
      world.set(c, 11, 3);
    }

    // Upper left perch: cols 15 to 19, row 7
    for (let c = 15; c <= 19; c++) {
      world.set(c, 7, 3);
    }

    // Upper right perch: cols 32 to 36, row 7
    for (let c = 32; c <= 36; c++) {
      world.set(c, 7, 3);
    }

    // 5. Central Platform: cols 22 to 29, row 12 (Central Weapon & Power-Up Drop)
    for (let c = 22; c <= 29; c++) {
      world.set(c, 12, 3);
    }

    // Spawn Coordinates
    world.p1Spawn = { x: 7 * r, y: 15 * r - 32 };
    world.p2Spawn = { x: 44 * r, y: 15 * r - 32 };
    world.centerDrop = { x: 26 * r, y: 12 * r - 14 };

    // Initial drops
    world.addItem('health', world.centerDrop.x - 20, world.centerDrop.y);
    world.addItem('energy', world.centerDrop.x + 20, world.centerDrop.y);

    return world;
  }

  // Hook into NR.levels
  NR.levels = NR.levels || {};
  NR.levels.pvpArena = buildPvPArenaWorld;


  // =========================================================================
  // 2. REMOTE OPPONENT ENTITY
  // =========================================================================
  class RemoteOpponent {
    constructor(x, y, customConfig = null) {
      this.isOpponent = true;
      this.isPvP = true;
      this.x = x;
      this.y = y;
      this.targetX = x;
      this.targetY = y;
      this.vx = 0;
      this.vy = 0;
      this.w = 16;
      this.h = 24;
      this.face = -1;
      this.anim = 'idle';
      this.frame = 0;
      this.state = 'idle';
      this.dead = false;
      this.dieT = 0;
      this.dodgeT = 0;
      this.iframe = 0;
      this.flashT = 0;

      // Custom Appearance & Profile
      this.custom = customConfig || {
        suit: 'operative',
        visor: 'visor',
        fightingStyle: 'muay_thai',
        martialGear: 'wraps',
        primaryColor: '#ff007f',
        secondaryColor: '#00f0ff',
        glowColor: '#ff007f',
        aura: 'sparks',
        callSign: 'OPPONENT',
        title: 'RIVAL OPERATIVE'
      };
      this.callSign = this.custom.callSign || 'OPPONENT';
      this.title = this.custom.title || 'RIVAL OPERATIVE';
      this.fightingStyle = this.custom.fightingStyle || 'muay_thai';
      this.martialGear = this.custom.martialGear || 'wraps';
      this.masteryRank = (customConfig && (customConfig.masteryRank || customConfig.rank)) || 1;

      this.maxHp = 100;
      this.hp = 100;
      this.maxShield = 30;
      this.shield = 30;
      this.energy = 50;

      // Posture & Guard System
      this.maxPosture = 100;
      this.posture = 0;
      this.postureTimer = 0;
      this.guardBreakT = 0;
      this.staggerT = 0;
      this.counterT = 0;
      this.parryWindow = 0;
      this.guarding = false;
      this.parrying = false;

      // Aura particles
      this.auraParticles = [];
    }

    setCustom(config) {
      if (!config) return;
      this.custom = Object.assign({}, this.custom, config);
      this.callSign = this.custom.callSign || this.callSign;
      this.title = this.custom.title || this.title;
      this.fightingStyle = this.custom.fightingStyle || 'muay_thai';
      this.martialGear = this.custom.martialGear || 'wraps';
      if (config.masteryRank !== undefined) this.masteryRank = config.masteryRank;
      else if (config.rank !== undefined) this.masteryRank = config.rank;
      if (this.custom.stats) {
        this.maxShield = (this.custom.stats.shield || 3) * 10;
        this.shield = this.maxShield;
      }
    }

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.targetX = x;
      this.targetY = y;
      this.vx = 0;
      this.vy = 0;
      this.hp = this.maxHp;
      this.shield = this.maxShield;
      this.dead = false;
      this.dieT = 0;
      this.iframe = 40;
      this.dodgeT = 0;
      this.state = 'idle';
      this.anim = 'idle';
      this.frame = 0;
    }

    updateInterpolation() {
      if (this.dead) {
        this.dieT++;
        return;
      }

      if (this.iframe > 0) this.iframe--;
      if (this.flashT > 0) this.flashT--;

      // Smooth 60Hz exponential lerp towards networked coordinates
      this.x += (this.targetX - this.x) * 0.42 + this.vx * 0.2;
      this.y += (this.targetY - this.y) * 0.42 + this.vy * 0.2;

      // Opponent Aura particle emissions
      if (this.custom.aura && this.custom.aura !== 'none' && NR.engine && NR.engine.frames % 3 === 0) {
        if (this.auraParticles.length < 50) {
          this.auraParticles.push({
            x: this.x + this.w / 2 + (Math.random() - 0.5) * 8,
            y: this.y + this.h / 2 + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 1.5,
            vy: -0.5 - Math.random() * 1.5,
            col: this.custom.primaryColor || '#ff007f',
            life: 18,
            t: 0
          });
        }
      }

      // Update local aura particles
      for (let i = this.auraParticles.length - 1; i >= 0; i--) {
        const p = this.auraParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.t++;
        if (p.t >= p.life) {
          this.auraParticles.splice(i, 1);
        }
      }
    }

    hurt(dmg, dir) {
      if (this.dead || this.iframe > 0) return false;
      dmg = Math.max(1, Math.round(dmg));

      // Shield absorption
      if (this.shield > 0) {
        if (this.shield >= dmg) {
          this.shield -= dmg;
          dmg = 0;
        } else {
          dmg -= this.shield;
          this.shield = 0;
        }
      }

      this.hp = Math.max(0, this.hp - dmg);
      this.flashT = 4;
      this.iframe = 12;

      if (NR.fx) {
        NR.fx.num(this.x + this.w / 2, this.y - 6, dmg, NR.pal.rdL || '#ff2a4b', false);
        NR.fx.spark(this.x + this.w / 2, this.y + this.h / 2, 8, NR.pal.rd || '#ff007f', 3, 14);
      }
      if (NR.audio) NR.audio.play('hit');

      if (this.hp <= 0) {
        if (NR.anatomy) {
          NR.anatomy.initCombatant(this);
          this.anat.koActive = true;
          this.anat.koCollapse = 1;
          NR.anatomy.triggerKoSlowMo(35);
        }
        this.die();
        return true;
      }
      return false;
    }

    die() {
      if (this.dead) return;
      this.dead = true;
      this.hp = 0;
      this.dieT = 0;

      if (NR.audio) NR.audio.play('boom');
      if (NR.cam) NR.cam.kick(10);
      if (NR.fx) {
        NR.fx.spark(this.x + this.w / 2, this.y + this.h / 2, 35, this.custom.primaryColor || '#ff007f', 4, 25);
        if (NR.art && NR.art.explosion && NR.art.explosion.length) {
          NR.fx.anim(this.x + this.w / 2, this.y + this.h / 2, NR.art.explosion, 3, 1.8, true);
        }
      }
    }

    draw(ctx, camX, camY) {
      if (this.dead && this.dieT > 100) return;

      const screenX = Math.round(this.x + this.w / 2 - camX);
      const screenY = Math.round(this.y + this.h - camY);

      ctx.save();

      // 1. Draw aura particles behind opponent
      for (let i = 0; i < this.auraParticles.length; i++) {
        const p = this.auraParticles[i];
        ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
        ctx.fillStyle = p.col;
        ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), 2, 2);
      }

      // 2. Opponent Sprite Rendering
      ctx.globalAlpha = this.iframe > 0 && this.iframe % 4 < 2 ? 0.4 : 1;
      if (this.flashT > 0) {
        ctx.globalCompositeOperation = 'lighter';
      }

      ctx.translate(screenX, screenY);
      if (this.face < 0) ctx.scale(-1, 1);

      // Render player sprite frame if baked art available
      if (NR.custom && typeof NR.custom.renderPose === 'function' && NR.art && NR.art.player && NR.art.player.pose) {
        const poses = NR.art.player.pose;
        const poseList = poses[this.anim] || poses.idle;
        if (poseList) {
          let pose;
          if (this.anat && (this.anat.koActive || this.anat.koCollapse > 0) && NR.anatomy) {
            pose = NR.anatomy.getCollapsePose(this.anat.koCollapse, 40);
          } else if (this.anat && this.anat.slipT > 0 && NR.anatomy) {
            pose = NR.anatomy.getSlipPose(this.anat.slipT);
          } else if (this.state === 'guardBroken' && NR.guard && NR.guard.poses) {
            pose = NR.guard.poses.guardBroken;
          } else if ((this.state === 'block' || this.guarding) && NR.guard && NR.guard.poses) {
            pose = this.parrying ? NR.guard.poses.parry : NR.guard.poses.block;
          } else if (this.anim === 'attack' && typeof NR.custom.getInterpolatedPose === 'function') {
            pose = NR.custom.getInterpolatedPose(this.anim, (this.frame || 0) * 3, 12) || poseList[this.frame % poseList.length];
          } else {
            pose = poseList[this.frame % poseList.length];
          }

          if (NR.anatomy && typeof NR.anatomy.enhancePose === 'function') {
            pose = NR.anatomy.enhancePose(pose, this);
          }
          const oppTheme = {
            pri: this.custom.primaryColor || '#ff007f',
            sec: this.custom.secondaryColor || '#00f0ff',
            glow: this.custom.glowColor || this.custom.primaryColor || '#ff007f',
            suit: this.custom.suit === 'exo' ? '#272b38' : this.custom.suit === 'ninja' ? '#14121d' : '#1c1730',
            suitL: '#2c244b', suitD: '#0d0918',
            priL: '#ffffff', priD: '#551133', secL: '#ffffff', secD: '#004455',
            glowL: '#ffffff', glowD: '#551133', metal: '#7c86a8', metalL: '#b9c2dd', metalD: '#3d4460', ink: '#08040f'
          };
          ctx.translate(-20, -32);
          NR.custom.renderPose(ctx, pose, this.custom, oppTheme);
          ctx.translate(20, 32);
        }
      } else if (NR.art && NR.art.player && NR.art.player[this.anim]) {
        const frames = NR.art.player[this.anim];
        const fr = frames[this.frame % frames.length];
        if (fr) ctx.drawImage(fr, -12, -28);
      } else {
        // Fallback procedural opponent chassis
        ctx.fillStyle = this.custom.suit === 'exo' ? '#272b38' : '#14121d';
        ctx.fillRect(-6, -24, 12, 24);
        ctx.fillStyle = this.custom.primaryColor || '#ff007f';
        ctx.fillRect(-2, -22, 6, 4);
      }

      // Shield bubble
      if (this.shield > 0) {
        ctx.strokeStyle = this.custom.primaryColor || '#00f0ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, -12, 16, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();

      // 3. Call-Sign Tag & Title Badge Above Opponent
      if (!this.dead && NR.font) {
        ctx.save();
        const badgeY = Math.round(this.y - camY) - 34;

        // Title badge
        const titleText = this.title || 'RIVAL OPERATIVE';
        const badgeW = Math.min(84, (titleText.length * 5) + 8);
        const badgeX = screenX - (badgeW >> 1);

        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#090518';
        ctx.fillRect(badgeX, badgeY, badgeW, 9);
        ctx.strokeStyle = this.custom.secondaryColor || '#00f0ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(badgeX, badgeY, badgeW, 9);

        NR.font.draw(ctx, titleText, screenX, badgeY + 2, {
          s: 1,
          col: this.custom.secondaryColor || '#00f0ff',
          align: 'center',
          shadow: '#000000'
        });

        // Call-Sign Name & Mastery Rank Badge
        const nameText = this.callSign || 'OPPONENT';
        const oppRank = this.masteryRank || 1;
        let rankColor = '#00f0ff';
        let rankLabel = `[R${oppRank}]`;
        if (NR.mastery && typeof NR.mastery.getBeltColor === 'function') {
          rankColor = NR.mastery.getBeltColor(this.fightingStyle, oppRank) || '#00f0ff';
        }
        if (NR.mastery && typeof NR.mastery.getRankName === 'function') {
          const rName = NR.mastery.getRankName(this.fightingStyle, oppRank);
          if (rName) rankLabel = `[R${oppRank} ${rName}]`;
        }

        const fullLabel = `${nameText}  ${rankLabel}`;
        const totalW = fullLabel.length * 5;
        const startX = screenX - (totalW >> 1);

        // Small belt swatch box
        ctx.fillStyle = rankColor;
        ctx.fillRect(startX - 7, badgeY + 13, 5, 5);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        ctx.strokeRect(startX - 7, badgeY + 13, 5, 5);

        NR.font.draw(ctx, fullLabel, screenX, badgeY + 12, {
          s: 1,
          col: this.custom.primaryColor || '#ff007f',
          align: 'center',
          shadow: '#08040f'
        });

        ctx.restore();
      }
    }
  }


  // =========================================================================
  // 3. PVP ARENA DUEL ENGINE & GAMEPLAY LOOP
  // =========================================================================
  class PvPArenaDuel {
    constructor() {
      this.world = null;
      this.localPlayer = null;
      this.remotePlayer = null;
      this.socket = null;
      this.room = '';
      this.playerNum = 1; // 1 or 2
      this.opponentNum = 2;

      // Best of 3 system (first to 2 wins)
      this.maxWins = 2;
      this.p1Wins = 0;
      this.p2Wins = 0;
      this.currentRound = 1;

      // Round State Machine: 'INTRO' -> 'FIGHTING' -> 'ROUND_OVER' -> 'MATCH_OVER'
      this.roundState = 'INTRO';
      this.roundTimer = 0;
      this.announcementText = 'ROUND 1';
      this.announcementSub = 'PREPARE FOR BATTLE';
      this.announcementColor = '#00f0ff';
      this.matchWinner = 0;

      // UI Rematch controls
      this.localRematchReady = false;
      this.remoteRematchReady = false;
      this.selectedMenuIdx = 0;

      // Power-up respawn timer
      this.dropTimer = 0;
    }

    startMatch({ socket = null, room = 'LOCAL_ARENA', playerNum = 1, opponentCustom = null, isBot = false, mode = 'ranked' }) {
      this.socket = socket;
      this.room = room;
      this.mode = mode || 'ranked';
      if (NR.mastery && typeof NR.mastery.setOverride === 'function') {
        NR.mastery.setOverride(this.mode === 'casual' ? 'casual' : null);
      }
      this.playerNum = playerNum || 1;
      this.opponentNum = this.playerNum === 1 ? 2 : 1;
      this.isBot = isBot || !socket || (typeof WebSocket !== 'undefined' && socket.readyState !== WebSocket.OPEN);
      this.botAiTimer = 0;
      this.botAtkCooldown = 25;
      this.botShootCooldown = 55;
      this.botJumpCooldown = 35;

      this.p1Wins = 0;
      this.p2Wins = 0;
      this.currentRound = 1;
      this.matchWinner = 0;
      this.localRematchReady = false;
      this.remoteRematchReady = false;

      // Build Arena
      this.world = buildPvPArenaWorld();
      NR.world = this.world;
      if (NR.game) {
        NR.game.world = this.world;
        NR.game.pvp = true;
        NR.game.duel = true;
      }

      // Initialize Local and Remote Players
      const p1Spawn = this.world.p1Spawn;
      const p2Spawn = this.world.p2Spawn;
      const localSpawn = this.playerNum === 1 ? p1Spawn : p2Spawn;
      const remoteSpawn = this.playerNum === 1 ? p2Spawn : p1Spawn;

      this.localPlayer = new NR.Player(localSpawn.x, localSpawn.y);
      this.localPlayer.isPvP = true;
      this.localPlayer.isDuel = true;
      this.localPlayer.face = this.playerNum === 1 ? 1 : -1;
      if (NR.game) NR.game.player = this.localPlayer;

      this.remotePlayer = new RemoteOpponent(remoteSpawn.x, remoteSpawn.y, opponentCustom);
      this.remotePlayer.face = this.playerNum === 1 ? -1 : 1;

      // Assign authentic bot mastery ranks based on cyber-bot tier
      const BOT_RANKS = {
        'NEXUS-X': 3,
        'GHOST-0': 4,
        'VALKYRIE-4': 2,
        'BRAZIL-9': 3,
        'IRON-K': 5
      };
      if (this.isBot && this.remotePlayer) {
        const botName = this.remotePlayer.callSign || '';
        this.remotePlayer.masteryRank = BOT_RANKS[botName] || 3;
      }

      // Setup Camera
      if (NR.cam) {
        NR.cam.reset(0, 0, this.world.pw, this.world.ph);
        NR.cam.focus(localSpawn.x, localSpawn.y);
      }

      // Hook WebSocket listeners if connected
      this.setupNetwork();

      // Send local custom appearance and mastery rank to opponent
      const localStyle = (NR.custom && NR.custom.data && NR.custom.data.fightingStyle) || 'muay_thai';
      const localRank = (NR.mastery && typeof NR.mastery.getRank === 'function')
        ? NR.mastery.getRank(localStyle)
        : 1;

      this.sendNetworkMessage({
        type: 'custom_sync',
        custom: NR.custom ? NR.custom.data : null,
        playerNum: this.playerNum,
        masteryRank: localRank
      });

      // Start Round 1
      this.startRound(1);

      // Switch screen
      if (NR.game && typeof NR.game.go === 'function') {
        NR.game.go('pvpArena');
      }
    }

    setupNetwork() {
      if (!this.socket) return;

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleNetworkMessage(data);
        } catch (e) {}
      };
    }

    sendNetworkMessage(data) {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        data.room = this.room;
        if (data.playerNum === undefined) data.playerNum = this.playerNum;
        this.socket.send(JSON.stringify(data));
      }
    }

    handleNetworkMessage(data) {
      if (!data) return;

      switch (data.type) {
        // Opponent character appearance sync
        case 'custom_sync':
          if (this.remotePlayer) {
            if (data.custom) this.remotePlayer.setCustom(data.custom);
            if (data.masteryRank !== undefined) {
              this.remotePlayer.masteryRank = data.masteryRank;
            } else if (data.custom && data.custom.masteryRank !== undefined) {
              this.remotePlayer.masteryRank = data.custom.masteryRank;
            }
          }
          break;

        // 60Hz State Synchronization
        case 'sync_state':
          if (this.remotePlayer) {
            this.remotePlayer.targetX = data.x;
            this.remotePlayer.targetY = data.y;
            this.remotePlayer.vx = data.vx || 0;
            this.remotePlayer.vy = data.vy || 0;
            this.remotePlayer.face = data.face || -1;
            this.remotePlayer.hp = data.hp !== undefined ? data.hp : this.remotePlayer.hp;
            this.remotePlayer.shield = data.shield !== undefined ? data.shield : this.remotePlayer.shield;
            this.remotePlayer.anim = data.anim || this.remotePlayer.anim;
            this.remotePlayer.frame = data.frame || 0;
            this.remotePlayer.dodgeT = data.dodgeT || 0;
            if (data.block !== undefined) {
              this.remotePlayer.guarding = !!data.block;
              if (data.block) this.remotePlayer.state = 'block';
              else if (this.remotePlayer.state === 'block') this.remotePlayer.state = 'idle';
            }
            if (data.parry !== undefined) {
              this.remotePlayer.parrying = !!data.parry;
              if (data.parry) this.remotePlayer.parryWindow = 6;
            }
            if (data.guardBroken !== undefined) {
              if (data.guardBroken) {
                this.remotePlayer.state = 'guardBroken';
                this.remotePlayer.guardBreakT = 50;
              }
            }
            if (data.posture !== undefined) this.remotePlayer.posture = data.posture;
            if (data.fightingStyle) this.remotePlayer.custom.fightingStyle = data.fightingStyle;
            if (data.martialGear) this.remotePlayer.custom.martialGear = data.martialGear;
          }
          break;

        // Action events
        case 'action':
          this.handleRemoteAction(data);
          break;

        // Round completion / score sync
        case 'round_end':
          if (this.roundState === 'FIGHTING') {
            this.endRound(data.winner);
          }
          break;

        // Rematch request
        case 'rematch':
          this.remoteRematchReady = true;
          if (this.localRematchReady) {
            this.startMatch({
              socket: this.socket,
              room: this.room,
              playerNum: this.playerNum,
              opponentCustom: this.remotePlayer ? this.remotePlayer.custom : null,
              isBot: this.isBot,
              mode: this.mode
            });
          }
          break;

        case 'opponent_left':
          if (NR.ui && NR.ui.banner) {
            NR.ui.banner('OPPONENT DISCONNECTED', 'MATCH TERMINATED', 180);
          }
          this.announcementText = 'OPPONENT LEFT';
          this.announcementSub = 'VICTORY BY FORFEIT';
          break;
      }
    }

    handleRemoteAction(data) {
      if (!this.remotePlayer) return;

      if (data.action === 'melee') {
        // Replicate opponent attack swing with style VFX & audio
        const styleId = data.fightingStyle || this.remotePlayer.custom.fightingStyle || 'muay_thai';
        const style = NR.fightingStyles && NR.fightingStyles[styleId];
        const sfx = (style && style.combos && style.combos.g && style.combos.g[0] && style.combos.g[0].sfx) || 'melee';
        if (NR.audio) NR.audio.play(sfx);
        if (NR.fx) {
          const col = this.remotePlayer.custom.primaryColor || (NR.pal && NR.pal.cyL) || '#00f0ff';
          NR.fx.dir(this.remotePlayer.x + this.remotePlayer.w / 2, this.remotePlayer.y + this.remotePlayer.h / 2,
            this.remotePlayer.face > 0 ? 0 : Math.PI, 2.8, 6, col, 2.5, 12);
        }
      } else if (data.action === 'special') {
        const oppRank = (this.remotePlayer && this.remotePlayer.masteryRank) || 1;
        const isKiBurst = (data.isKiBurst !== undefined)
          ? data.isKiBurst
          : (oppRank < 5 && this.mode !== 'casual');

        if (isKiBurst) {
          // Opponent executes Ki Burst (Rank 1-4 in ranked)
          if (NR.audio) NR.audio.play('special');
          if (this.localPlayer && !this.localPlayer.dead) {
            const d = Math.hypot((this.remotePlayer.x - this.localPlayer.x), (this.remotePlayer.y - this.localPlayer.y));
            if (d < 95) {
              this.localPlayer.hurt(data.dmg || 28, this.remotePlayer.face);
              if (this.localPlayer.hp <= 0) {
                this.endRound(this.opponentNum);
              }
            }
          }
        } else {
          // Opponent executes Full Finisher (Rank 5 or Casual Mode)
          const styleId = data.fightingStyle || this.remotePlayer.custom.fightingStyle || 'muay_thai';
          if (NR.audio) NR.audio.play('special');
          if (this.localPlayer && !this.localPlayer.dead) {
            const d = Math.hypot((this.remotePlayer.x - this.localPlayer.x), (this.remotePlayer.y - this.localPlayer.y));
            if (d < 110) {
              this.localPlayer.hurt(data.dmg || 42, this.remotePlayer.face);
              if (this.localPlayer.hp <= 0) {
                this.endRound(this.opponentNum);
              }
            }
          }
        }
      } else if (data.action === 'shoot') {
        // Spawn replicated projectile
        if (NR.weapons && NR.weapons.spawn) {
          NR.weapons.spawn({
            x: data.x,
            y: data.y,
            vx: data.vx,
            vy: data.vy,
            dmg: data.dmg || 15,
            own: 'opponent',
            kind: data.kind || 'ebullet',
            life: 80
          });
        }
        if (NR.audio) NR.audio.play('laser');
      } else if (data.action === 'hit') {
        // Local player was damaged by opponent
        if (this.localPlayer && !this.localPlayer.dead) {
          this.localPlayer.hurt(data.dmg || 18, data.dir || 1);
        }
      } else if (data.action === 'block') {
        this.remotePlayer.state = 'block';
        this.remotePlayer.guarding = true;
      } else if (data.action === 'unblock') {
        if (this.remotePlayer.state === 'block') this.remotePlayer.state = 'idle';
        this.remotePlayer.guarding = false;
      } else if (data.action === 'parry') {
        this.remotePlayer.parrying = true;
        this.remotePlayer.parryWindow = 6;
        if (NR.fx && typeof NR.fx.spark === 'function') {
          NR.fx.spark(this.remotePlayer.x + this.remotePlayer.w / 2, this.remotePlayer.y + this.remotePlayer.h / 2, 8, '#ffffff', 2.0, 10);
        }
        if (NR.audio) NR.audio.play('ui');
      } else if (data.action === 'guardBreak') {
        this.remotePlayer.state = 'guardBroken';
        this.remotePlayer.guardBreakT = 50;
        if (NR.fx && typeof NR.fx.num === 'function') {
          NR.fx.num(this.remotePlayer.x + this.remotePlayer.w / 2, this.remotePlayer.y - 10, 'GUARD BREAK', '#ffbe00', true);
        }
      }
    }

    updateBotAI() {
      const lp = this.localPlayer;
      const rp = this.remotePlayer;
      if (!lp || !rp || rp.dead) return;

      this.botAiTimer = (this.botAiTimer || 0) + 1;
      const dx = lp.x - rp.x;
      const dy = lp.y - rp.y;
      const dist = Math.hypot(dx, dy);

      if (Math.abs(dx) > 10) {
        rp.face = dx > 0 ? 1 : -1;
      }

      this.botAtkCooldown = Math.max(0, (this.botAtkCooldown || 0) - 1);
      this.botShootCooldown = Math.max(0, (this.botShootCooldown || 0) - 1);
      this.botJumpCooldown = Math.max(0, (this.botJumpCooldown || 0) - 1);

      // 1. Melee attack or L-Key Finisher
      if (dist < 36 && this.botAtkCooldown === 0) {
        this.botAtkCooldown = 45 + Math.floor(Math.random() * 20);
        rp.anim = 'attack';
        rp.frame = 0;

        // Occasional L-Key Finisher / Ki Burst when Bot has energy
        if (rp.energy >= 50 && Math.random() < 0.35) {
          rp.energy -= 50;
          const botRank = rp.masteryRank || 1;
          const isKiBurst = (botRank < 5 && this.mode !== 'casual');
          this.handleRemoteAction({
            action: 'special',
            fightingStyle: rp.custom.fightingStyle,
            martialGear: rp.custom.martialGear,
            dmg: isKiBurst ? 28 : 42,
            isKiBurst: isKiBurst
          });
        } else {
          this.handleRemoteAction({
            action: 'melee',
            fightingStyle: rp.custom.fightingStyle,
            martialGear: rp.custom.martialGear
          });
          if (!lp.dead && lp.iframe <= 0) {
            let dmg = 18;
            if (rp.custom.fightingStyle === 'karate') dmg = 24;
            else if (rp.custom.fightingStyle === 'muay_thai') {
              dmg = 21;
              if (lp.shield > 0) dmg = Math.round(dmg * 1.30);
            }
            lp.hurt(dmg, rp.face);
            if (lp.hp <= 0) {
              this.endRound(this.opponentNum);
              return;
            }
          }
        }
      } else if (dist > 75 && dist < 320 && Math.abs(dy) < 32 && this.botShootCooldown === 0) {
        // 2. Ranged shoot
        this.botShootCooldown = 80 + Math.floor(Math.random() * 30);
        this.handleRemoteAction({
          action: 'shoot',
          x: rp.x + (rp.face > 0 ? 16 : -6),
          y: rp.y + 8,
          vx: rp.face * 4.2,
          vy: 0,
          dmg: 12
        });
      }

      // 3. Dodge reaction
      if (lp.state === 'attack' && dist < 45 && Math.random() < 0.15 && rp.dodgeT <= 0) {
        rp.dodgeT = 16;
        rp.anim = 'dodge';
      }

      // 4. Movement
      if (dist > 36) {
        rp.vx = rp.face * 1.6;
        if (rp.anim !== 'attack' && rp.anim !== 'dodge') rp.anim = 'run';
      } else {
        rp.vx = 0;
        if (rp.anim !== 'attack' && rp.anim !== 'dodge') rp.anim = 'idle';
      }

      // 5. Jump over hazards or to platforms
      const nearHazard = rp.targetX > 250 && rp.targetX < 560;
      if ((nearHazard || (dy < -20 && dist < 120)) && this.botJumpCooldown === 0) {
        rp.vy = -6.5;
        this.botJumpCooldown = 50;
        rp.anim = 'jump';
      }

      rp.vy = Math.min(8, (rp.vy || 0) + 0.35);
      rp.targetX += rp.vx;
      rp.targetY += rp.vy;

      // Platform clamping
      const groundY = 208;
      if (rp.targetY >= groundY) {
        if (rp.targetX > 270 && rp.targetX < 550) {
          if (rp.targetY > 260) {
            rp.hurt(25, -rp.face);
            rp.vy = -7.5;
            rp.targetY = 240;
            if (rp.hp <= 0) {
              this.endRound(this.playerNum);
              return;
            }
          }
        } else {
          rp.targetY = groundY;
          rp.vy = 0;
        }
      }

      if (this.world && this.world.pw) {
        rp.targetX = clamp(rp.targetX, 32, this.world.pw - 48);
      }
    }

    startRound(roundNumber) {
      this.currentRound = roundNumber;
      this.roundState = 'INTRO';
      this.roundTimer = 0;

      const isFinal = this.p1Wins === this.maxWins - 1 && this.p2Wins === this.maxWins - 1;
      this.announcementText = isFinal ? 'FINAL ROUND' : `ROUND ${this.currentRound}`;
      this.announcementSub = 'READY...';
      this.announcementColor = isFinal ? '#ff007f' : '#00f0ff';

      if (NR.audio && NR.audio.play) NR.audio.play('warn');

      // Reset positions and attributes
      const p1Spawn = this.world.p1Spawn;
      const p2Spawn = this.world.p2Spawn;
      const localSpawn = this.playerNum === 1 ? p1Spawn : p2Spawn;
      const remoteSpawn = this.playerNum === 1 ? p2Spawn : p1Spawn;

      if (this.localPlayer) {
        this.localPlayer.reset(localSpawn.x, localSpawn.y);
        this.localPlayer.face = this.playerNum === 1 ? 1 : -1;
      }
      if (this.remotePlayer) {
        this.remotePlayer.reset(remoteSpawn.x, remoteSpawn.y);
        this.remotePlayer.face = this.playerNum === 1 ? -1 : 1;
      }

      if (NR.weapons && NR.weapons.clear) NR.weapons.clear();
      if (NR.fx && NR.fx.clear) NR.fx.clear();
    }

    endRound(winnerNum) {
      this.roundState = 'ROUND_OVER';
      this.roundTimer = 0;

      if (winnerNum === 1) this.p1Wins++;
      else if (winnerNum === 2) this.p2Wins++;

      const winnerName = winnerNum === this.playerNum
        ? (this.localPlayer.callSign || 'OPERATIVE')
        : (this.remotePlayer.callSign || 'OPPONENT');

      this.announcementText = `${winnerName} WINS ROUND!`;
      this.announcementSub = `SCORE: [ ${this.p1Wins} - ${this.p2Wins} ]`;
      this.announcementColor = winnerNum === this.playerNum ? '#00ff88' : '#ff007f';

      if (NR.audio) NR.audio.play('levelup');

      if (NR.mastery && typeof NR.mastery.onPvpRound === 'function') {
        const won = (winnerNum === this.playerNum);
        const isCasual = (this.mode === 'casual');
        NR.mastery.onPvpRound(won, !!this.isBot, isCasual);
      }

      // Check if match won
      if (this.p1Wins >= this.maxWins || this.p2Wins >= this.maxWins) {
        setTimeout(() => {
          this.endMatch(this.p1Wins >= this.maxWins ? 1 : 2);
        }, 1600);
      } else {
        // Next round after brief celebration
        setTimeout(() => {
          this.startRound(this.currentRound + 1);
        }, 2200);
      }
    }

    endMatch(winnerNum) {
      this.matchWinner = winnerNum;
      this.roundState = 'MATCH_OVER';
      this.roundTimer = 0;
      this.selectedMenuIdx = 0;

      const won = winnerNum === this.playerNum;
      this.announcementText = won ? 'VICTORY' : 'DEFEAT';
      this.announcementSub = won ? 'SECTOR CHAMPION // ARENA CONQUERED' : 'OPERATIVE ELIMINATED';
      this.announcementColor = won ? '#ffbe00' : '#ff2a4b';

      if (NR.audio) {
        NR.audio.play(won ? 'special' : 'boom');
      }

      if (NR.mastery && typeof NR.mastery.onPvpMatch === 'function') {
        const isCasual = (this.mode === 'casual');
        NR.mastery.onPvpMatch(won, !!this.isBot, isCasual);
      }
    }

    update() {
      const e = NR;
      const inp = e.input;
      this.roundTimer++;
      this.dropTimer++;

      // Periodic powerup respawns on central platform
      if (this.dropTimer >= 1200 && this.world) {
        this.dropTimer = 0;
        this.world.addItem(Math.random() < 0.5 ? 'health' : 'energy', this.world.centerDrop.x, this.world.centerDrop.y);
      }

      switch (this.roundState) {
        // State 1: Round Countdown & Fight Banner
        case 'INTRO': {
          if (this.roundTimer === 42) {
            this.announcementText = 'FIGHT!';
            this.announcementSub = '';
            this.announcementColor = '#ffe066';
            if (e.audio) e.audio.play('special');
          } else if (this.roundTimer > 68) {
            this.roundState = 'FIGHTING';
          }
          break;
        }

        // State 2: Active Combat
        case 'FIGHTING': {
          const lp = this.localPlayer;
          const rp = this.remotePlayer;

          if (lp) {
            lp.update();

            // Lower hazard zone / void pit check
            if (this.world && this.world.hazard) {
              const haz = this.world.hazard(lp.x, lp.y, lp.w, lp.h);
              if (haz) {
                lp.hurt(25, 0);
                lp.vy = -7.5; // Bounce up out of hazard
              }
            }

            // Check if local player killed
            if (lp.hp <= 0 && !lp.dead) {
              lp.dead = true;
              this.sendNetworkMessage({ type: 'round_end', winner: this.opponentNum });
              this.endRound(this.opponentNum);
              break;
            }

            // Melee hit detection against opponent
            if (lp.state === 'attack' && lp.atk && !rp.dead && rp.iframe <= 0) {
              const reach = (lp.atk.reach || 26) + ((lp.stats && lp.stats.bladeReach) || 0);
              const attackBox = {
                x: lp.face > 0 ? lp.x : lp.x - reach,
                y: lp.y - 4,
                w: reach + lp.w,
                h: lp.h + 8
              };

              if (NR.util.rectsOverlap(attackBox.x, attackBox.y, attackBox.w, attackBox.h, rp.x, rp.y, rp.w, rp.h)) {
                const dmg = Math.round((lp.atk.dmg || 28) * ((lp.stats && lp.stats.meleeMul) || 1));
                rp.hurt(dmg, lp.face);
                this.sendNetworkMessage({ type: 'action', action: 'hit', dmg: dmg, dir: lp.face });

                if (rp.hp <= 0) {
                  this.sendNetworkMessage({ type: 'round_end', winner: this.playerNum });
                  this.endRound(this.playerNum);
                  break;
                }
              }
            }
          }

          // If in Bot mode, run simulated AI
          if (this.isBot && rp && !rp.dead && lp && !lp.dead) {
            this.updateBotAI();
          }

          // Update opponent movement interpolation
          if (rp) {
            rp.updateInterpolation();
          }

          // Broadcast 60Hz local state to network
          if (lp && this.roundTimer % 2 === 0) {
            this.sendNetworkMessage({
              type: 'sync_state',
              x: Math.round(lp.x),
              y: Math.round(lp.y),
              vx: Number(lp.vx.toFixed(2)),
              vy: Number(lp.vy.toFixed(2)),
              face: lp.face,
              hp: lp.hp,
              shield: lp.shield,
              energy: lp.energy,
              state: lp.state,
              anim: lp.anim,
              frame: lp.frame,
              dodgeT: lp.dodgeT,
              block: !!(lp.state === 'block' || (lp.isBlocking && lp.isBlocking())),
              parry: !!(lp.parryWindow > 0),
              guardBroken: !!(lp.guardBreakT > 0 || lp.state === 'guardBroken'),
              posture: Math.round(lp.posture || 0),
              fightingStyle: (lp.custom && lp.custom.fightingStyle) || 'muay_thai',
              martialGear: (lp.custom && lp.custom.martialGear) || 'wraps',
              playerNum: this.playerNum
            });
          }

          // Camera tracking midpoint between both fighters
          if (e.cam && lp && rp) {
            const midX = (lp.x + rp.x) / 2;
            const midY = (lp.y + rp.y) / 2;
            e.cam.follow(midX, midY, 1, 0);
            e.cam.update();
          }

          if (e.weapons) e.weapons.update();
          if (e.fx) e.fx.update();
          break;
        }

        // State 3: Round Over Banner Pause
        case 'ROUND_OVER': {
          if (this.remotePlayer) this.remotePlayer.updateInterpolation();
          if (e.fx) e.fx.update();
          if (e.cam) e.cam.update();
          break;
        }

        // State 4: Match Ceremony & Interactive Menu
        case 'MATCH_OVER': {
          if (inp.hit('up')) {
            this.selectedMenuIdx = (this.selectedMenuIdx + 1) % 2;
            if (e.audio) e.audio.play('ui');
          } else if (inp.hit('down')) {
            this.selectedMenuIdx = (this.selectedMenuIdx + 1) % 2;
            if (e.audio) e.audio.play('ui');
          }

          if (inp.hit('confirm')) {
            if (this.selectedMenuIdx === 0) {
              // Rematch
              this.localRematchReady = true;
              this.sendNetworkMessage({ type: 'rematch', ready: true });
              if (this.remoteRematchReady || this.isBot || !this.socket) {
                this.startMatch({
                  socket: this.socket,
                  room: this.room,
                  playerNum: this.playerNum,
                  opponentCustom: this.remotePlayer ? this.remotePlayer.custom : null,
                  isBot: this.isBot,
                  mode: this.mode
                });
              }
            } else {
              // Return to Main Menu
              if (NR.mastery && typeof NR.mastery.setOverride === 'function') {
                NR.mastery.setOverride(null);
              }
              NR.game.go('menu');
            }
          }
          break;
        }
      }
    }

    draw(ctx) {
      const e = NR;
      const W = (e.cfg && e.cfg.W) || 480;
      const H = (e.cfg && e.cfg.H) || 270;
      const font = e.font;
      const pal = e.pal || {};
      const camX = e.cam ? e.cam.ox() : 0;
      const camY = e.cam ? e.cam.oy() : 0;

      // 1. Draw World / Arena Layers
      if (this.world) {
        if (e.art && e.art.bg && e.art.bg[this.world.theme] && typeof this.world.drawBg === 'function') {
          this.world.drawBg(ctx, camX, camY);
        } else {
          ctx.fillStyle = '#070312';
          ctx.fillRect(0, 0, W, H);
        }
        if (e.art && e.art.deco && typeof this.world.drawDeco === 'function') {
          this.world.drawDeco(ctx, camX, camY);
        }
        if (typeof this.world.draw === 'function') {
          this.world.draw(ctx, camX, camY);
        }
        if (e.art && e.art.item && typeof this.world.drawItems === 'function') {
          this.world.drawItems(ctx, camX, camY);
        }
      }

      // 2. Draw Opponent & Local Player
      if (this.remotePlayer) {
        this.remotePlayer.draw(ctx, camX, camY);
      }
      if (this.localPlayer) {
        this.localPlayer.draw(ctx, camX, camY);
      }

      // 3. Draw Weapons & FX
      if (e.weapons) e.weapons.draw(ctx, camX, camY);
      if (e.fx) e.fx.draw(ctx, camX, camY);

      // 4. Center Top Scoreboard: [ OPERATIVE-1 ● ○ ]  VS  [ ○ ○ ENEMY-2 ]
      this.drawScoreboard(ctx, W, pal, font);

      // 5. Round Announcement Banners
      if (this.roundState === 'INTRO' || this.roundState === 'ROUND_OVER') {
        this.drawBanner(ctx, W, H, font);
      } else if (this.roundState === 'MATCH_OVER') {
        this.drawMatchCeremony(ctx, W, H, pal, font);
      }
    }

    drawScoreboard(ctx, W, pal, font) {
      if (!font) return;

      const p1 = this.playerNum === 1 ? this.localPlayer : this.remotePlayer;
      const p2 = this.playerNum === 1 ? this.remotePlayer : this.localPlayer;
      if (!p1 || !p2) return;

      const name1 = (p1.callSign || 'OPERATIVE-1').toUpperCase();
      const name2 = (p2.callSign || 'ENEMY-2').toUpperCase();

      // Win pips
      let pips1 = '';
      for (let i = 0; i < this.maxWins; i++) {
        pips1 += (i < this.p1Wins ? ' ●' : ' ○');
      }
      let pips2 = '';
      for (let i = 0; i < this.maxWins; i++) {
        pips2 += (i < this.p2Wins ? '● ' : '○ ');
      }

      const boardY = 12;

      // Top background panel
      ctx.save();
      ctx.fillStyle = '#07030f';
      ctx.globalAlpha = 0.88;
      ctx.fillRect(40, boardY - 6, W - 80, 26);
      ctx.strokeStyle = '#272044';
      ctx.lineWidth = 1;
      ctx.strokeRect(40, boardY - 6, W - 80, 26);
      ctx.restore();

      // Left Player (P1)
      font.draw(ctx, `[ ${name1}${pips1} ]`, W / 2 - 30, boardY, {
        s: 1,
        col: this.playerNum === 1 ? '#00f0ff' : '#ff007f',
        align: 'right',
        shadow: '#000000'
      });

      // VS Badge in Center
      font.draw(ctx, 'VS', W / 2, boardY, {
        s: 1,
        col: '#ffe680',
        align: 'center',
        shadow: '#000000'
      });

      // Right Player (P2)
      font.draw(ctx, `[ ${pips2}${name2} ]`, W / 2 + 30, boardY, {
        s: 1,
        col: this.playerNum === 2 ? '#00f0ff' : '#ff007f',
        align: 'left',
        shadow: '#000000'
      });

      // Mini Health Bars Under Names
      const barW = 80;
      const barH = 4;
      const hpRatio1 = clamp((p1.hp || 0) / (p1.maxHp || 100), 0, 1);
      const hpRatio2 = clamp((p2.hp || 0) / (p2.maxHp || 100), 0, 1);

      // P1 bar
      ctx.fillStyle = '#1c0a16';
      ctx.fillRect(W / 2 - 30 - barW, boardY + 10, barW, barH);
      ctx.fillStyle = this.playerNum === 1 ? '#00f0ff' : '#ff007f';
      ctx.fillRect(W / 2 - 30 - Math.round(barW * hpRatio1), boardY + 10, Math.round(barW * hpRatio1), barH);

      // P2 bar
      ctx.fillStyle = '#1c0a16';
      ctx.fillRect(W / 2 + 30, boardY + 10, barW, barH);
      ctx.fillStyle = this.playerNum === 2 ? '#00f0ff' : '#ff007f';
      ctx.fillRect(W / 2 + 30, boardY + 10, Math.round(barW * hpRatio2), barH);
    }

    drawBanner(ctx, W, H, font) {
      if (!font) return;
      const cy = H / 2 - 16;

      ctx.save();
      ctx.fillStyle = '#070312';
      ctx.globalAlpha = 0.85;
      ctx.fillRect(0, cy - 14, W, 42);
      ctx.globalAlpha = 1;

      font.draw(ctx, this.announcementText, W / 2, cy - 6, {
        s: 2,
        col: this.announcementColor,
        align: 'center',
        shadow: '#000000'
      });

      if (this.announcementSub) {
        font.draw(ctx, this.announcementSub, W / 2, cy + 14, {
          s: 1,
          col: '#ffffff',
          align: 'center',
          shadow: '#000000'
        });
      }
      ctx.restore();
    }

    drawMatchCeremony(ctx, W, H, pal, font) {
      if (!font) return;
      const won = this.matchWinner === this.playerNum;

      ctx.save();
      // Scrim
      ctx.fillStyle = '#070310';
      ctx.globalAlpha = 0.92;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;

      // Title
      font.draw(ctx, this.announcementText, W / 2, 40, {
        s: 3,
        col: this.announcementColor,
        align: 'center',
        shadow: won ? '#00f0ff' : '#ff007f'
      });

      font.draw(ctx, this.announcementSub, W / 2, 72, {
        s: 1,
        col: '#ffffff',
        align: 'center'
      });

      // Scoreboard Summary
      font.draw(ctx, `FINAL DUEL SCORE: ${this.p1Wins} - ${this.p2Wins}`, W / 2, 96, {
        s: 1,
        col: pal.ylL || '#ffe680',
        align: 'center'
      });

      // Rematch & Menu Buttons
      const btns = [
        this.localRematchReady ? 'WAITING FOR OPPONENT...' : 'REQUEST REMATCH',
        'RETURN TO MAIN MENU'
      ];

      const btnW = 220;
      const btnH = 20;
      const btnX = (W - btnW) >> 1;
      const startY = 136;

      for (let i = 0; i < btns.length; i++) {
        if (NR.ui && NR.ui.button) {
          NR.ui.button(ctx, btns[i], btnX, startY + i * 28, btnW, btnH, this.selectedMenuIdx === i);
        }
      }

      font.draw(ctx, 'ARROWS / WASD MOVE - ENTER SELECT', W / 2, H - 20, {
        s: 1,
        col: pal.gry2 || '#6a5a92',
        align: 'center'
      });

      ctx.restore();
    }
  }

  // Register in NR
  NR.pvpArena = new PvPArenaDuel();
  NR.pvpArena.RemoteOpponent = RemoteOpponent;
  NR.pvpArena.duel = NR.pvpArena;

  // Screen map registration
  NR.screens = NR.screens || {};
  NR.screens.map = NR.screens.map || {};
  NR.screens.map.pvpArena = {
    enter: function () {
      if (NR.audio) NR.audio.music('reactor');
    },
    exit: function () {
      if (NR.mastery && typeof NR.mastery.setOverride === 'function') {
        NR.mastery.setOverride(null);
      }
    },
    update: function () {
      NR.pvpArena.update();
    },
    draw: function (ctx) {
      NR.pvpArena.draw(ctx);
    }
  };

  // Integration hook for lobby screen
  function hookPvPLobbyScreen() {
    if (NR.screens && NR.screens.map && NR.screens.map.pvp) {
      const pvpLobby = NR.screens.map.pvp;
      const origConnect = pvpLobby.connectSocket;

      pvpLobby.connectSocket = function (onOpen) {
        origConnect.call(pvpLobby, onOpen);
      };
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', hookPvPLobbyScreen);
    } else {
      hookPvPLobbyScreen();
    }
  } else {
    hookPvPLobbyScreen();
  }

})();
