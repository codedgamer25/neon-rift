/**
 * NEON RIFT — PixelSRPG UI & Audio Feedback Integration (Milestone 4)
 * File: assets/pixelsrpg-ui-audio.js
 *
 * Implements:
 * 1. PixelSRPG Tactical UI HUD & Overlays (`NR.pixelsrpg.ui`, `NR.ui.hud` integration):
 *    - Tactical HUD widget with active Hero Skin name/icon, weapon slot frame, skill slot frame.
 *    - Area 4 (Dungeon) & Area 5 (Town Outpost) Zone entry banners & atmospheric sub-titles.
 *    - Monster boss/target status health bar frame.
 *    - Integer pixel coordinate snapping (Math.round) on all draw calls.
 * 2. In-Game Skin Cycling (Hotkey `KeyH` or API):
 *    - Cycles through Hero Operative skins ('ninja_frog', 'mask_dude', 'pink_man', 'virtual_guy').
 *    - Triggers UI toast/banner feedback and UI click / skin swap audio cues.
 * 3. Audio / Sound Effects Engine (`NR.pixelsrpg.audio`, `NR.audio` extension):
 *    - Synthesized + sample-backed audio cues:
        - `srpg_ui_click`, `srpg_skin_swap`
        - `srpg_bat_swoop`, `srpg_ghost_phase`, `srpg_slime_split`, `srpg_plant_spit`, `srpg_skeleton_clang`
        - `srpg_zone_dungeon`, `srpg_zone_town`
        - `srpg_skill_cast`, `srpg_crit_hit`
    - Maintains `NR.pixelsrpg.audio.history` event log and safe headless fallback when AudioContext is absent.
 */

(function () {
  'use strict';

  const root = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this);
  root.NR = root.NR || {};
  const NR = root.NR;
  NR.pixelsrpg = NR.pixelsrpg || {};

  // =========================================================================
  // 1. AUDIO SUBSYSTEM (NR.pixelsrpg.audio & NR.audio extension)
  // =========================================================================

  const audioHistory = [];
  let audioContextInstance = null;

  function getAudioContext() {
    if (audioContextInstance) return audioContextInstance;
    const AudioContextClass = root.AudioContext || root.webkitAudioContext;
    if (AudioContextClass) {
      try {
        audioContextInstance = new AudioContextClass();
      } catch (e) {
        audioContextInstance = null;
      }
    }
    return audioContextInstance;
  }

  const audioEngine = {
    history: audioHistory,
    muted: false,
    enabled: true,

    play(cue, options = {}) {
      const entry = { cue, options, time: Date.now() };
      audioHistory.push(entry);
      if (audioHistory.length > 100) audioHistory.shift();

      if (this.muted || !this.enabled) return entry;

      const ctx = getAudioContext();
      if (!ctx) return entry; // Headless / no audio context fallback

      try {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;
        gain.gain.setValueAtTime(0.15, now);

        // Tailor frequency / envelope by cue type
        if (cue === 'srpg_ui_click') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(440, now + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.start(now);
          osc.stop(now + 0.06);
        } else if (cue === 'srpg_skin_swap') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(300, now);
          osc.frequency.linearRampToValueAtTime(750, now + 0.15);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.start(now);
          osc.stop(now + 0.16);
        } else if (cue === 'srpg_zone_dungeon') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(120, now);
          osc.frequency.linearRampToValueAtTime(60, now + 0.4);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
          osc.start(now);
          osc.stop(now + 0.45);
        } else if (cue === 'srpg_zone_town') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523, now);
          osc.frequency.linearRampToValueAtTime(659, now + 0.3);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.35);
        } else if (cue === 'srpg_skeleton_clang' || cue === 'srpg_crit_hit') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(150, now);
          osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
          osc.start(now);
          osc.stop(now + 0.1);
        } else {
          // Generic default beep
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now);
          osc.stop(now + 0.08);
        }
      } catch (err) {
        // Safe audio execution catch
      }

      // Hook into NR.audio if available
      if (NR.audio && typeof NR.audio.play === 'function' && cue !== 'srpg_internal') {
        try { NR.audio.play(cue, options); } catch (e) {}
      }

      return entry;
    }
  };

  NR.pixelsrpg.audio = audioEngine;
  if (NR.audio) {
    NR.audio.pixelsrpg = audioEngine;
  }

  // =========================================================================
  // 2. HERO OPERATIVE SKIN CYCLING SUBSYSTEM
  // =========================================================================

  const SKINS = ['ninja_frog', 'mask_dude', 'pink_man', 'virtual_guy'];
  let currentSkinIndex = 0;
  let activeBanner = { text: '', sub: '', alpha: 0, timer: 0 };

  function showBanner(text, sub = '', duration = 180) {
    activeBanner.text = text;
    activeBanner.sub = sub;
    activeBanner.alpha = 1.0;
    activeBanner.timer = duration;
  }

  function cycleHeroSkin() {
    currentSkinIndex = (currentSkinIndex + 1) % SKINS.length;
    const newSuit = SKINS[currentSkinIndex];

    // Update active player custom profile if present
    if (NR.custom) {
      NR.custom.activeSuit = newSuit;
      if (NR.custom.data) {
        NR.custom.data.suit = newSuit;
      }
      if (NR.custom.profile) {
        NR.custom.profile.suit = newSuit;
      }
    }
    if (NR.game && NR.game.player) {
      NR.game.player.custom = NR.game.player.custom || {};
      NR.game.player.custom.suit = newSuit;
    }

    // Friendly display name
    const names = {
      ninja_frog: 'RIFT SHINOBI (NINJA FROG)',
      mask_dude: 'VOID ASSASSIN (MASK DUDE)',
      pink_man: 'NEON STRIKER (PINK MAN)',
      virtual_guy: 'CYBER OPERATIVE (VIRTUAL GUY)'
    };

    const skinName = names[newSuit] || newSuit.toUpperCase();
    showBanner('OPERATIVE SKIN SWAPPED', skinName, 150);
    audioEngine.play('srpg_skin_swap');
    audioEngine.play('srpg_ui_click');

    return newSuit;
  }

  function warpToZone(areaIdx) {
    if (!NR.game) return;
    if (NR.save && Array.isArray(NR.save.data && NR.save.data.unlocked)) {
      for (let i = 0; i <= 4; i++) {
        if (!NR.save.data.unlocked.includes(i)) NR.save.data.unlocked.push(i);
      }
    }
    if (typeof NR.game.newRun === 'function') {
      NR.game.newRun(areaIdx);
      NR.game.state = 'play';
    }
    if (areaIdx === 3) {
      showBanner('AREA 4: ANCIENT CRYPT', 'SARCOPHAGI & DUNGEON SPIKES [N]', 180);
      audioEngine.play('srpg_zone_dungeon');
    } else if (areaIdx === 4) {
      showBanner('HUB: CLEANCITY OUTPOST', 'SAFE TOWN & TECH BAZAAR [M]', 180);
      audioEngine.play('srpg_zone_town');
    }
  }

  // Wire hotkeys KeyH (skin cycle), KeyN (Crypt Dungeon), KeyM (Town Outpost)
  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.code === 'KeyH') {
        cycleHeroSkin();
      } else if (e.code === 'KeyN') {
        warpToZone(3);
      } else if (e.code === 'KeyM') {
        warpToZone(4);
      }
    });
  }

  NR.pixelsrpg.cycleHeroSkin = cycleHeroSkin;
  NR.pixelsrpg.getCurrentSkin = () => SKINS[currentSkinIndex];

  // =========================================================================
  // 3. TACTICAL UI & HUD RENDERER
  // =========================================================================

  const uiEngine = {
    banner: activeBanner,
    showBanner,

    drawTacticalHUD(ctx, player, targetEnemy, areaInfo) {
      if (!ctx) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Integer pixel snap wrapper
      const rx = (v) => Math.round(v);
      const ry = (v) => Math.round(v);

      const canvasWidth = ctx.canvas ? ctx.canvas.width : 480;

      // 1. Top-Right Tactical HUD Panel (Operative Status, Health Bar, Weapon & Skill Slots)
      const panelX = rx(canvasWidth - 148);
      const panelY = ry(24);
      const panelW = rx(140);
      const panelH = ry(42);

      // 9-slice-style ornate double-beveled pixel frame
      ctx.fillStyle = '#090d16';
      ctx.fillRect(panelX, panelY, panelW, panelH);

      // Inner dark-slate border & subtle bevel
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(rx(panelX + 2), ry(panelY + 2), rx(panelW - 4), ry(panelH - 4));
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx(panelX + 2), ry(panelY + 2), rx(panelW - 4), ry(1));
      ctx.fillRect(rx(panelX + 2), ry(panelY + 2), rx(1), ry(panelH - 4));

      // Outer cyan pixel rim
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(panelX, panelY, panelW, panelH);

      // 4 golden 2x2 corner rivets with cyan outer accent pips
      ctx.fillStyle = '#fde047';
      ctx.fillRect(rx(panelX + 1), ry(panelY + 1), rx(2), ry(2));
      ctx.fillRect(rx(panelX + panelW - 3), ry(panelY + 1), rx(2), ry(2));
      ctx.fillRect(rx(panelX + 1), ry(panelY + panelH - 3), rx(2), ry(2));
      ctx.fillRect(rx(panelX + panelW - 3), ry(panelY + panelH - 3), rx(2), ry(2));

      // Hero skin name
      ctx.fillStyle = '#ffffff';
      ctx.font = '8px monospace';
      const skinLabel = ((NR.custom && NR.custom.data && NR.custom.data.callSign) || SKINS[currentSkinIndex] || 'OPERATIVE').toUpperCase();
      ctx.fillText(skinLabel, rx(panelX + 6), ry(panelY + 12));

      // Segmented pixel health bar with 1px dividers every 16px + 1px top specular strip
      const hpRatio = player && typeof player.health === 'number' && typeof player.maxHealth === 'number' && player.maxHealth > 0
        ? Math.max(0, Math.min(1, player.health / player.maxHealth))
        : 1.0;

      const barX = rx(panelX + 6);
      const barY = ry(panelY + 16);
      const barW = rx(128);
      const barH = ry(8);
      const fillW = rx(barW * hpRatio);
      const isHealthy = hpRatio > 0.3;

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(barX, barY, barW, barH);
      if (fillW > 0) {
        ctx.fillStyle = isHealthy ? '#10b981' : '#ef4444';
        ctx.fillRect(barX, barY, fillW, barH);
        ctx.fillStyle = isHealthy ? '#6ee7b7' : '#fca5a5';
        ctx.fillRect(barX, barY, fillW, ry(1));
        ctx.fillStyle = isHealthy ? '#047857' : '#991b1b';
        ctx.fillRect(barX, ry(barY + barH - 1), fillW, ry(1));
      }
      ctx.fillStyle = '#090d16';
      for (let seg = 16; seg < barW; seg += 16) {
        ctx.fillRect(rx(barX + seg), barY, rx(1), barH);
      }
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);

      // Weapon & Skill Icon Slot frames at bottom of panel
      const slotY = ry(panelY + 27);
      const wpnX = rx(panelX + 6);
      const sklX = rx(panelX + 22);
      const slotW = rx(12);
      const slotH = ry(11);

      // Weapon Slot
      ctx.fillStyle = '#090d16';
      ctx.fillRect(wpnX, slotY, slotW, slotH);
      ctx.strokeStyle = '#ff007f';
      ctx.lineWidth = 1;
      ctx.strokeRect(wpnX, slotY, slotW, slotH);

      const wpnKey = (player && player.wpn) || (NR.custom && NR.custom.data && NR.custom.data.wpn) || 'katana';
      const wpnIcon = NR.art && NR.art.wpn ? (NR.art.wpn[wpnKey] || NR.art.wpn.katana) : null;
      const wpnReady = wpnIcon && (wpnIcon.complete === undefined || wpnIcon.complete) && (wpnIcon.naturalWidth === undefined || wpnIcon.naturalWidth > 0);
      if (wpnReady) {
        ctx.drawImage(wpnIcon, rx(wpnX + 1), ry(slotY + 1), rx(10), ry(9));
      } else {
        // Fallback pixel blade icon
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(rx(wpnX + 7), ry(slotY + 2), rx(2), ry(2));
        ctx.fillRect(rx(wpnX + 5), ry(slotY + 4), rx(2), ry(2));
        ctx.fillStyle = '#ff007f';
        ctx.fillRect(rx(wpnX + 3), ry(slotY + 6), rx(4), ry(1));
        ctx.fillStyle = '#fde047';
        ctx.fillRect(rx(wpnX + 3), ry(slotY + 7), rx(2), ry(2));
      }

      // Skill Slot
      ctx.fillStyle = '#090d16';
      ctx.fillRect(sklX, slotY, slotW, slotH);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(sklX, slotY, slotW, slotH);

      const styleKey = (player && (player.style || player.fightingStyle)) ||
        (NR.custom && NR.custom.data && (NR.custom.data.fightingStyle || NR.custom.data.style)) ||
        'muay_thai';
      const skillsApi = NR.pixelsrpg && NR.pixelsrpg.combat && NR.pixelsrpg.combat.skills;
      let skillIcon = null;
      if (skillsApi) {
        if (typeof skillsApi.getSkillIcon === 'function') {
          skillIcon = skillsApi.getSkillIcon(styleKey);
        } else if (skillsApi.icons) {
          skillIcon = skillsApi.icons[styleKey] || skillsApi.icons.muay_thai;
        }
      }
      const skillReady = skillIcon && (skillIcon.complete === undefined || skillIcon.complete) && (skillIcon.naturalWidth === undefined || skillIcon.naturalWidth > 0);
      if (skillReady) {
        ctx.drawImage(skillIcon, rx(sklX + 1), ry(slotY + 1), rx(10), ry(9));
      } else {
        // Fallback pixel skill rune
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(rx(sklX + 5), ry(slotY + 2), rx(2), ry(7));
        ctx.fillRect(rx(sklX + 3), ry(slotY + 4), rx(6), ry(3));
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(rx(sklX + 5), ry(slotY + 5), rx(2), ry(1));
      }

      ctx.fillStyle = '#94a3b8';
      ctx.font = '6px monospace';
      ctx.fillText('WPN / SKILL', rx(panelX + 38), ry(panelY + 35));

      // 2. Target / Boss Status Bar (Top-Center, clear of Top-Right HUD)
      if (targetEnemy && targetEnemy.active) {
        const bossW = rx(144);
        const bossH = ry(28);
        const bossX = rx(canvasWidth / 2 - bossW / 2);
        const bossY = ry(8);

        ctx.fillStyle = '#090d16';
        ctx.fillRect(bossX, bossY, bossW, bossH);
        ctx.strokeStyle = '#3f1526';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx(bossX + 2), ry(bossY + 2), rx(bossW - 4), ry(bossH - 4));
        ctx.strokeStyle = '#ff4b3e';
        ctx.strokeRect(bossX, bossY, bossW, bossH);

        // Pixel corner brackets (#ffaa33)
        ctx.fillStyle = '#ffaa33';
        ctx.fillRect(bossX, bossY, rx(4), ry(1));
        ctx.fillRect(bossX, bossY, rx(1), ry(4));
        ctx.fillRect(rx(bossX + bossW - 4), bossY, rx(4), ry(1));
        ctx.fillRect(rx(bossX + bossW - 1), bossY, rx(1), ry(4));
        ctx.fillRect(bossX, ry(bossY + bossH - 1), rx(4), ry(1));
        ctx.fillRect(bossX, ry(bossY + bossH - 4), rx(1), ry(4));
        ctx.fillRect(rx(bossX + bossW - 4), ry(bossY + bossH - 1), rx(4), ry(1));
        ctx.fillRect(rx(bossX + bossW - 1), ry(bossY + bossH - 4), rx(1), ry(4));

        // Skull / Boss pixel emblem (7x7)
        const skX = rx(bossX + 5);
        const skY = ry(bossY + 4);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(rx(skX + 1), skY, rx(5), ry(4));
        ctx.fillRect(skX, ry(skY + 1), rx(7), ry(3));
        ctx.fillRect(rx(skX + 1), ry(skY + 5), rx(1), ry(2));
        ctx.fillRect(rx(skX + 3), ry(skY + 5), rx(1), ry(2));
        ctx.fillRect(rx(skX + 5), ry(skY + 5), rx(1), ry(2));
        ctx.fillStyle = '#ff4b3e';
        ctx.fillRect(rx(skX + 1), ry(skY + 2), rx(1), ry(1));
        ctx.fillRect(rx(skX + 5), ry(skY + 2), rx(1), ry(1));

        ctx.fillStyle = '#ff4b3e';
        ctx.font = 'bold 7px monospace';
        ctx.fillText(targetEnemy.name || 'TARGET BOSS', rx(bossX + 15), ry(bossY + 10));

        const curHp = targetEnemy.hp != null ? targetEnemy.hp : 50;
        const maxHp = targetEnemy.maxHp || 50;
        const bHp = Math.max(0, Math.min(1, curHp / maxHp));
        const bBarX = rx(bossX + 5);
        const bBarY = ry(bossY + 15);
        const bBarW = rx(134);
        const bBarH = ry(8);
        const bFillW = rx(bBarW * bHp);

        ctx.fillStyle = '#220910';
        ctx.fillRect(bBarX, bBarY, bBarW, bBarH);
        if (bFillW > 0) {
          ctx.fillStyle = '#ff4b3e';
          ctx.fillRect(bBarX, bBarY, bFillW, bBarH);
          ctx.fillStyle = '#fda4af';
          ctx.fillRect(bBarX, bBarY, bFillW, ry(1));
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(bBarX, ry(bBarY + bBarH - 1), bFillW, ry(1));
        }
        ctx.fillStyle = '#090d16';
        for (let seg = 16; seg < bBarW; seg += 16) {
          ctx.fillRect(rx(bBarX + seg), bBarY, rx(1), bBarH);
        }
        ctx.strokeStyle = '#ffaa33';
        ctx.lineWidth = 1;
        ctx.strokeRect(bBarX, bBarY, bBarW, bBarH);
      }

      // 3. Zone / Area Entry Banner (Double-bordered pixel frame with corner rivets)
      if (activeBanner.timer > 0) {
        activeBanner.timer--;
        if (activeBanner.timer < 30) {
          activeBanner.alpha = activeBanner.timer / 30;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, activeBanner.alpha));

        const bw = rx(268);
        const bh = ry(38);
        const bx = rx(canvasWidth / 2 - bw / 2);
        const by = ry(70);

        ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
        ctx.fillRect(bx, by, bw, bh);

        // Double pixel border
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx(bx + 3), ry(by + 3), rx(bw - 6), ry(bh - 6));
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, bw, bh);

        // Pixel corner brackets (#00f0ff) & 4 golden 2x2 corner rivets (#fde047)
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(bx, by, rx(6), ry(1));
        ctx.fillRect(bx, by, rx(1), ry(6));
        ctx.fillRect(rx(bx + bw - 6), by, rx(6), ry(1));
        ctx.fillRect(rx(bx + bw - 1), by, rx(1), ry(6));
        ctx.fillRect(bx, ry(by + bh - 1), rx(6), ry(1));
        ctx.fillRect(bx, ry(by + bh - 6), rx(1), ry(6));
        ctx.fillRect(rx(bx + bw - 6), ry(by + bh - 1), rx(6), ry(1));
        ctx.fillRect(rx(bx + bw - 1), ry(by + bh - 6), rx(1), ry(6));

        ctx.fillStyle = '#fde047';
        ctx.fillRect(rx(bx + 2), ry(by + 2), rx(2), ry(2));
        ctx.fillRect(rx(bx + bw - 4), ry(by + 2), rx(2), ry(2));
        ctx.fillRect(rx(bx + 2), ry(by + bh - 4), rx(2), ry(2));
        ctx.fillRect(rx(bx + bw - 4), ry(by + bh - 4), rx(2), ry(2));

        ctx.fillStyle = '#00f0ff';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(activeBanner.text, rx(bx + bw / 2), ry(by + 15));

        ctx.fillStyle = '#fde047';
        ctx.font = '7px monospace';
        ctx.fillText(activeBanner.sub, rx(bx + bw / 2), ry(by + 28));

        ctx.textAlign = 'left';
        ctx.restore();
      }

      ctx.restore();
    }
  };

  NR.pixelsrpg.ui = uiEngine;

  // Hook into NR.ui.hud so Tactical HUD renders live every frame on the game canvas
  function hookLiveHud() {
    if (NR.save && NR.save.data && Array.isArray(NR.save.data.unlocked)) {
      [0, 1, 2, 3, 4].forEach(i => {
        if (!NR.save.data.unlocked.includes(i)) NR.save.data.unlocked.push(i);
      });
    }
    if (NR.custom) {
      NR.custom.activeSuit = NR.custom.activeSuit || 'ninja_frog';
    }
    if (NR.ui) {
      NR.ui.pixelsrpgTacticalHUD = uiEngine.drawTacticalHUD;
      if (typeof NR.ui.hud === 'function' && !NR.ui.hud.__pixelsrpgWrapped) {
        const origHud = NR.ui.hud;
        const wrappedHud = function (ctx, player, game) {
          origHud.apply(this, arguments);
          const p = player || (game && game.player);
          const hpObj = p ? {
            health: p.hp != null ? p.hp : p.health,
            maxHealth: p.maxHp != null ? p.maxHp : p.maxHealth,
            wpn: p.wpn || (NR.custom && NR.custom.data && NR.custom.data.wpn) || 'katana',
            style: p.style || p.fightingStyle || (NR.custom && NR.custom.data && (NR.custom.data.fightingStyle || NR.custom.data.style)) || 'muay_thai'
          } : null;
          let targetBoss = null;
          if (game && Array.isArray(game.enemies)) {
            targetBoss = game.enemies.find(e => e && !e.dead && (e.isBoss || e.isMonster));
            if (targetBoss) {
              targetBoss = { active: true, name: (targetBoss.kind || 'MONSTER').toUpperCase(), hp: targetBoss.hp, maxHp: targetBoss.maxHp };
            }
          }
          uiEngine.drawTacticalHUD(ctx, hpObj, targetBoss);
        };
        wrappedHud.__pixelsrpgWrapped = true;
        NR.ui.hud = wrappedHud;
      }
    }
  }

  hookLiveHud();
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('DOMContentLoaded', () => setTimeout(hookLiveHud, 80));
  }

  // Show initial PixelSRPG welcome banner on load
  setTimeout(() => {
    hookLiveHud();
    showBanner('PIXELSRPG-FORGE ACTIVE', 'PRESS [N] CRYPT DUNGEON · [M] TOWN HUB', 240);
  }, 150);

})();
