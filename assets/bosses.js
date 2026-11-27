/**
 * NEON RIFT - Unique Sector Bosses System
 * 
 * Sector 1 (Neon City, Stage 3): Sky Sentinel
 * - Polished aerial flight path (dual sinusoidal hover, banking tilt, thruster exhaust)
 * - Dive sweep attacks (high-speed parabolic dive with afterimages & floor laser sweep)
 * - Multi-angle missile volleys (spread salvos with smoke trails & homing thrusters)
 * 
 * Sector 2 (Underground Reactor, Stage 3): Reactor Titan
 * - Heavy grounded cyber-behemoth with massive mechanical chassis & shoulder steam stacks
 * - Attack 1: 'Seismic Stomp' - High booster jump & ground slam creating traveling shockwaves
 * - Attack 2: 'Coolant Vent Spray' - High-pressure toxic coolant/plasma venting along the floor
 * - Attack 3: 'Molten Core Beam' - 1.2s chest charge then massive horizontal molten beam across screen
 * - 3 Phase enrage behavior with progressive steam release, faster cadence, and ceiling slag drops
 * 
 * Sector 3 (Sky Tower, Stage 3): Rift Overlord
 * - Ethereal rift deity floating in the apex breach with orbiting crystalline crown & spectral wings
 * - Attack 1: 'Dimensional Blink' - Vanishes into spatial singularity, teleports behind/above player with cross-cleave
 * - Attack 2: 'Void Rifts' - Tears open 2-3 persistent gravitational anomalies that pull the player & emit dark bolts
 * - Attack 3: 'Spiral Bullet Hell' - Rotates and fires 2 to 4 arm geometric spiral patterns of plasma orbs
 * - 3 Phase enrage behavior where background flickers with cosmic rift distortions & glitch tears
 * 
 * Spawner & Level Integration:
 * - Hooks e.levels.build and e.boss.spawn to instantiate the correct boss per sector
 * - Custom introductory titles, subtitle banners, and styled HUD health bars
 */

(function () {
  'use strict';

  window.NR = window.NR || {};
  const NR = window.NR;

  NR.bosses = NR.bosses || {};

  // Utility helpers
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  const angTo = (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1);

  // =========================================================================
  // 1. SECTOR 1 BOSS: SKY SENTINEL (POLISHED)
  // =========================================================================
  class SkySentinelBoss {
    constructor(x, y, tier = 1) {
      this.kind = 'boss';
      this.name = 'SKY SENTINEL';
      this.subtitle = 'AERIAL SECTOR GUARDIAN';
      this.sector = 0;
      this.tier = tier;
      this.w = 72;
      this.h = 80;
      this.x = x - this.w / 2;
      this.y = y - this.h;
      this.baseY = this.y;
      this.homeX = x;
      this.floorY = y + 84;
      this.vx = 0;
      this.vy = 0;
      this.face = -1;
      this.tilt = 0;

      this.maxHp = Math.round(1500 * (1 + 0.16 * (tier - 1)));
      this.hp = this.maxHp;
      this.dmg = 17 * (1 + 0.12 * (tier - 1));
      this.phase = 1;
      this.dead = false;
      this.dieT = 0;
      this.remove = false;
      this.t = 0;
      this.cd = 70;
      this.act = null;
      this.at = 0;
      this.step = 0;
      this.flashT = 0;
      this.stagger = 0;
      this.iframe = 0;
      this.tcd = 0;
      this.frame = 0;
      this.ft = 0;
      this.intro = 170;
      this.afterimages = [];
      this.spin = 0;
      this.charge = 0;
      this.plan = 0;

      this.plans = {
        1: ['dive', 'volley', 'volley', 'dive'],
        2: ['dive', 'volley', 'summon', 'dive', 'spiral'],
        3: ['spiral', 'dive', 'volley', 'dive', 'summon', 'spiral']
      };
    }

    blocks() { return false; }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }

    update() {
      const e = NR;
      const player = e.game && e.game.player;
      const world = e.world;
      if (this.remove) return;

      this.t++;
      if (++this.ft >= 6) {
        this.ft = 0;
        this.frame = (this.frame + 1) % 4;
      }
      if (this.flashT > 0) this.flashT--;
      if (this.iframe > 0) this.iframe--;
      if (this.tcd > 0) this.tcd--;

      // Update afterimages
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].alpha *= 0.82;
        if (this.afterimages[i].alpha < 0.05) {
          this.afterimages.splice(i, 1);
        }
      }

      if (this.dead) {
        this.dying();
        return;
      }

      if (this.intro > 0) {
        this.intro--;
        this.y = this.baseY + Math.sin(this.t * 0.05) * 6;
        if (this.intro === 150 && e.audio) e.audio.play('bossroar');
        if (this.intro % 24 === 0 && e.fx) {
          e.fx.spark(this.cx(), this.cy(), 8, e.pal.cy, 2, 20);
        }
        return;
      }

      if (this.stagger > 0) {
        this.stagger--;
        this.y = this.baseY + Math.sin(this.t * 0.3) * 4;
        this.x += (this.homeX - this.w / 2 - this.x) * 0.03;
        if (this.stagger % 6 === 0 && e.fx) {
          e.fx.spark(this.cx() + (Math.random() - 0.5) * 50, this.cy() + (Math.random() - 0.5) * 40, 4, e.pal.or, 2.5, 18);
        }
        return;
      }

      if (player) {
        this.face = (player.x + player.w / 2 < this.cx()) ? -1 : 1;
        if (this.act) {
          this.run(player);
          this.touch(player);
          return;
        }

        this.hover(player, world);
        this.touch(player);

        if (--this.cd <= 0) {
          this.pick();
        }
      }
    }

    hover(player, world) {
      const e = NR;
      const n = e.pal;
      const targetDist = 110 + this.phase * 15;
      const targetX = player.x + player.w / 2 - this.w / 2 + this.face * -targetDist;
      const minX = 24;
      const maxX = (world ? world.pw : 960) - this.w - 24;
      const clampedTargetX = clamp(targetX, minX, maxX);

      const targetVx = clamp((clampedTargetX - this.x) * 0.04, -2.4 - this.phase * 0.4, 2.4 + this.phase * 0.4);
      this.vx = lerp(this.vx, targetVx, 0.08);
      this.x = clamp(this.x + this.vx, minX, maxX);

      // Dual sinusoidal aerial float
      const targetY = this.baseY + Math.sin(this.t * 0.045) * 12 + Math.cos(this.t * 0.09) * 5;
      this.y = lerp(this.y, targetY, 0.12);

      // Dynamic banking tilt
      this.tilt = lerp(this.tilt, this.vx * 0.08, 0.1);

      // Jet thrusters particle exhaust
      if (this.t % 4 === 0 && e.fx) {
        e.fx.dir(this.cx() - 18, this.y + this.h - 4, Math.PI / 2 + this.tilt, 1.2, 1, n.cyL, 1.5, 12);
        e.fx.dir(this.cx() + 18, this.y + this.h - 4, Math.PI / 2 + this.tilt, 1.2, 1, n.cyL, 1.5, 12);
      }
    }

    pick() {
      const plan = this.plans[this.phase] || this.plans[1];
      this.act = plan[this.plan++ % plan.length];
      this.at = 0;
      this.step = 0;
      this.charge = 0;

      if (this.act === 'summon' && NR.enemies && NR.enemies.alive() > 6) {
        this.act = 'volley';
      }
    }

    done(cooldown = 60) {
      this.act = null;
      this.at = 0;
      this.cd = Math.max(22, cooldown - this.phase * 10);
    }

    run(player) {
      const e = NR;
      const n = e.pal;
      const px = player.x + player.w / 2;
      const py = player.y + player.h / 2;
      this.at++;

      switch (this.act) {
        // Attack 1: Polished Dive Sweep Attack
        case 'dive': {
          if (this.at === 1) {
            if (e.audio) e.audio.play('warn');
            this.diveStartY = this.y;
            this.diveStartX = this.x;
            this.diveTgtX = px;
            this.diveTgtY = Math.min(this.floorY - 24, py + 10);
          }

          // Windup: rise slightly and lock coordinates
          if (this.at < 28) {
            this.y = lerp(this.y, this.diveStartY - 24, 0.1);
            this.tilt = lerp(this.tilt, this.face * -0.2, 0.1);
            if (this.at % 5 === 0 && e.fx) {
              e.fx.spark(this.cx(), this.cy(), 3, n.cyL, 2, 12);
            }
            if (this.at === 27) {
              this.diveTgtX = px;
              if (e.audio) e.audio.play('rocket');
            }
            break;
          }

          // Parabolic dive sweep down and across floor
          if (this.at >= 28 && this.at < 68) {
            const progress = (this.at - 28) / 40;
            const swoopX = lerp(this.diveStartX, this.diveTgtX + this.face * 180, progress);
            const swoopY = this.diveStartY + Math.sin(progress * Math.PI) * (this.diveTgtY - this.diveStartY + 30);
            
            this.x = swoopX;
            this.y = swoopY;
            this.tilt = lerp(this.tilt, this.face * 0.45, 0.2);

            // Spawn afterimages
            if (this.at % 2 === 0) {
              this.afterimages.push({
                x: this.x,
                y: this.y,
                face: this.face,
                frame: this.frame,
                alpha: 0.75
              });
            }

            // Rapid laser sweep pulses while near the ground
            if (this.at % 5 === 0 && swoopY > this.floorY - 45 && e.weapons) {
              e.weapons.spawn({
                x: this.cx() + this.face * 20,
                y: this.y + this.h - 10,
                vx: this.face * 6.5,
                vy: 1.2,
                dmg: Math.round(this.dmg * 0.7),
                own: 'e',
                kind: 'elaser',
                life: 90
              });
              if (e.audio) e.audio.play('laser');
            }
            break;
          }

          // Loop back up smoothly to altitude
          if (this.at >= 68 && this.at < 96) {
            this.y = lerp(this.y, this.baseY, 0.1);
            this.tilt = lerp(this.tilt, 0, 0.1);
            break;
          }

          if (this.at >= 96) {
            this.done(50);
          }
          break;
        }

        // Attack 2: Polished Multi-Angle Missile Volley
        case 'volley': {
          if (this.at === 1) {
            if (e.audio) e.audio.play('warn');
            this.charge = 1;
          }

          // Salvo of 5 staggered multi-angle missiles
          if (this.at > 14 && this.at % 8 === 0 && this.step < (this.phase >= 2 ? 5 : 4)) {
            const angles = [-0.55, -0.26, 0, 0.26, 0.55];
            const ang = angles[this.step % angles.length];
            const podX = this.cx() + (this.step % 2 === 0 ? -28 : 28);
            const podY = this.y + 16;
            this.step++;

            if (e.weapons) {
              e.weapons.spawn({
                x: podX,
                y: podY,
                vx: Math.sin(ang) * 3.4 + this.face * 0.8,
                vy: -Math.cos(ang) * 3.8,
                dmg: Math.round(this.dmg * 0.85),
                own: 'e',
                kind: 'missile',
                life: 200,
                grav: 0.04,
                homing: 0.032 + this.phase * 0.008,
                boom: { r: 34, dmg: Math.round(this.dmg * 0.75) }
              });
            }
            if (e.audio) e.audio.play('rocket');
            if (e.fx) e.fx.smoke(podX, podY, 4);
          }

          if (this.at > 68) {
            this.charge = 0;
            this.done(55);
          }
          break;
        }

        // Attack 3: Spiral Bullet Barrage
        case 'spiral': {
          if (this.at === 1) {
            if (e.audio) e.audio.play('special');
            this.spin = 0;
            if (e.post) e.post.hit(0.2, n.mgL);
          }

          if (this.at % 4 === 0 && this.at < 90 && e.weapons) {
            for (let s = 0; s < 2; s++) {
              const ang = this.spin + s * Math.PI;
              e.weapons.spawn({
                x: this.cx(),
                y: this.cy(),
                vx: Math.cos(ang) * 3.4,
                vy: Math.sin(ang) * 3.4,
                dmg: Math.round(this.dmg * 0.55),
                own: 'e',
                kind: 'bossorb',
                life: 160
              });
            }
            this.spin += 0.42;
          }

          if (this.at > 100) {
            this.done(60);
          }
          break;
        }

        // Reinforcement Summons
        case 'summon': {
          if (this.at === 1) {
            if (e.audio) e.audio.play('rift');
            if (e.post) e.post.hit(0.2, n.cyL);
          }

          if (this.at % 22 === 0 && this.step < (this.phase >= 3 ? 3 : 2)) {
            this.step++;
            const sx = clamp(this.cx() + (this.step === 2 ? -70 : 70), 30, (e.world ? e.world.pw : 900) - 30);
            const sy = this.y + 30;
            if (e.enemies) {
              e.enemies.spawn(this.phase >= 3 && this.step === 3 ? 'bomber' : 'drone', sx, sy, this.tier + 1);
            }
          }

          if (this.at > 70) {
            this.done(50);
          }
          break;
        }
      }
    }

    touch(player) {
      if (this.dead || this.intro > 0 || player.dead || this.tcd > 0 || player.iframe > 0) return;
      const overlap = NR.util.rectsOverlap(
        this.x + 8, this.y + 8, this.w - 16, this.h - 16,
        player.x, player.y, player.w, player.h
      );
      if (overlap) {
        this.tcd = 40;
        player.hurt(this.dmg * 0.75, player.x + player.w / 2 < this.cx() ? -1 : 1);
      }
    }

    hurt(dmg, dir, flags) {
      if (this.dead || this.intro > 0 || this.iframe > 0) return false;
      const e = NR;
      const n = e.pal;
      dmg = Math.max(1, Math.round(dmg));
      this.hp -= dmg;
      this.flashT = 4;

      if (e.fx) {
        e.fx.num(
          this.cx() + (Math.random() - 0.5) * 40,
          this.y + 20 + Math.random() * 25,
          dmg,
          flags && flags.crit ? n.ylL : n.wht,
          !!(flags && flags.crit)
        );
      }
      if (e.audio) e.audio.play('hit');

      if (this.hp <= 0) {
        this.die();
        return true;
      }

      const ratio = this.hp / this.maxHp;
      const newPhase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
      if (newPhase > this.phase) {
        this.phase = newPhase;
        this.stagger = 80;
        this.iframe = 80;
        this.act = null;
        this.cd = 24;
        if (e.audio) e.audio.play('bossroar');
        if (e.cam) e.cam.kick(10);
        if (e.post) e.post.hit(0.4, this.phase === 3 ? n.rdL : n.ylL);
        if (e.fx) {
          e.fx.spark(this.cx(), this.cy(), 40, n.or, 4, 30);
          e.fx.smoke(this.cx(), this.cy(), 12);
        }
        if (e.ui && e.ui.flash) {
          e.ui.flash(`PHASE ${this.phase} // SENTINEL OVERDRIVE`);
        }
      }
      return true;
    }

    die() {
      if (this.dead) return;
      this.dead = true;
      this.hp = 0;
      this.dieT = 0;
      this.act = null;
      if (NR.audio) NR.audio.play('bossroar');
      if (NR.cam) NR.cam.kick(12);
      if (NR.game) {
        NR.game.score += 5000 * this.tier;
        NR.game.kills++;
        if (NR.game.player) NR.game.player.kills++;
      }
    }

    dying() {
      const e = NR;
      const n = e.pal;
      this.dieT++;
      this.y += 0.12;

      if (this.dieT % 6 === 0 && e.fx) {
        const rx = this.x + Math.random() * this.w;
        const ry = this.y + Math.random() * this.h;
        if (e.art && e.art.explosion && e.art.explosion.length) {
          e.fx.anim(rx, ry, e.art.explosion, 3, 1.4, true);
        }
        e.fx.spark(rx, ry, 10, n.or, 3, 20);
        if (e.audio) e.audio.play('boom');
        if (e.cam) e.cam.kick(3);
      }

      if (this.dieT === 118) {
        if (e.fx) {
          if (e.art && e.art.explosion && e.art.explosion.length) {
            e.fx.anim(this.cx(), this.cy(), e.art.explosion, 4, 5, true);
          }
          e.fx.spark(this.cx(), this.cy(), 60, n.ylL, 5, 40);
        }
        if (e.post) e.post.hit(0.9, n.wht);
        if (e.cam) e.cam.kick(14);
        if (e.audio) e.audio.play('boom');
        if (e.world && e.world.openExit) e.world.openExit();
      }

      if (this.dieT === 150 && e.game && e.game.onBossDead) {
        e.game.onBossDead();
      }
    }

    draw(ctx, camX, camY) {
      const e = NR;
      const n = e.pal;
      const art = e.art && e.art.boss;
      const cx = Math.round(this.cx() - camX);
      const cy = Math.round(this.y + this.h - camY);

      if (this.dead && this.dieT > 130) return;

      // Draw afterimages
      for (let i = 0; i < this.afterimages.length; i++) {
        const img = this.afterimages[i];
        ctx.save();
        ctx.globalAlpha = img.alpha * 0.6;
        ctx.translate(Math.round(img.x + this.w / 2 - camX), Math.round(img.y + this.h - camY));
        if (img.face < 0) ctx.scale(-1, 1);
        if (art && art.f) {
          ctx.drawImage(art.f[img.frame % art.f.length], -art.ox, -art.oy);
        }
        ctx.restore();
      }

      // Draw main sprite
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.tilt);
      if (this.face < 0) ctx.scale(-1, 1);

      if (this.flashT > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.8;
      }

      if (art && art.f) {
        const f = art.f[this.frame % art.f.length];
        const visor = art.visor ? art.visor[Math.min(2, this.phase - 1)] : null;
        ctx.drawImage(f, -art.ox, -art.oy);
        if (visor) {
          ctx.drawImage(visor, art.visorAt.x, art.visorAt.y);
        }
      } else {
        // Fallback procedural chassis
        ctx.fillStyle = n.gry2 || '#3a3454';
        ctx.fillRect(-28, -68, 56, 68);
        ctx.fillStyle = this.phase === 3 ? (n.rdL || '#ff2a4b') : (n.cyL || '#00f0ff');
        ctx.fillRect(-14, -58, 28, 8);
      }

      ctx.restore();

      // Intro title banner
      if (this.intro > 0 && this.intro % 24 < 14 && e.font) {
        e.font.draw(ctx, this.name, cx, Math.round(this.y - camY) - 18, {
          s: 1,
          col: n.rdL,
          align: 'center',
          shadow: n.ink
        });
        e.font.draw(ctx, this.subtitle, cx, Math.round(this.y - camY) - 9, {
          s: 1,
          col: n.cyL,
          align: 'center',
          shadow: n.ink
        });
      }
    }
  }


  // =========================================================================
  // 2. SECTOR 2 BOSS: REACTOR TITAN
  // =========================================================================
  class ReactorTitanBoss {
    constructor(x, y, tier = 2) {
      this.kind = 'boss';
      this.name = 'REACTOR TITAN';
      this.subtitle = 'GEOTHERMAL BEHEMOTH';
      this.sector = 1;
      this.tier = tier;
      this.w = 84;
      this.h = 92;
      this.x = x - this.w / 2;
      this.floorY = y;
      this.y = this.floorY - this.h;
      this.homeX = x;
      this.vx = 0;
      this.vy = 0;
      this.face = -1;
      this.onGround = true;

      this.maxHp = Math.round(2200 * (1 + 0.18 * (tier - 1)));
      this.hp = this.maxHp;
      this.dmg = 24 * (1 + 0.14 * (tier - 1));
      this.phase = 1;
      this.dead = false;
      this.dieT = 0;
      this.remove = false;
      this.t = 0;
      this.cd = 65;
      this.act = null;
      this.at = 0;
      this.step = 0;
      this.flashT = 0;
      this.stagger = 0;
      this.iframe = 0;
      this.tcd = 0;
      this.frame = 0;
      this.ft = 0;
      this.intro = 170;
      this.plan = 0;
      this.coreHeat = 0; // 0..1 core charge
      this.beamActive = false;

      // Active hazard zones and shockwaves
      this.shockwaves = [];
      this.ventZones = [];

      this.plans = {
        1: ['stomp', 'vent', 'stomp', 'beam'],
        2: ['beam', 'stomp', 'vent', 'stomp', 'beam'],
        3: ['stomp', 'beam', 'vent', 'stomp', 'beam', 'vent']
      };
    }

    blocks() { return false; }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }

    update() {
      const e = NR;
      const player = e.game && e.game.player;
      const world = e.world;
      if (this.remove) return;

      this.t++;
      if (++this.ft >= 7) {
        this.ft = 0;
        this.frame = (this.frame + 1) % 4;
      }
      if (this.flashT > 0) this.flashT--;
      if (this.iframe > 0) this.iframe--;
      if (this.tcd > 0) this.tcd--;

      // Update traveling ground shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.x += sw.vx;
        sw.life--;

        // Shockwave dust particles
        if (this.t % 3 === 0 && e.fx) {
          e.fx.spark(sw.x, sw.y + sw.h / 2, 2, e.pal.or, 2, 10);
        }

        // Damage player if jumping over shockwave fails
        if (player && !player.dead && player.iframe <= 0) {
          if (NR.util.rectsOverlap(sw.x, sw.y, sw.w, sw.h, player.x, player.y, player.w, player.h)) {
            player.hurt(sw.dmg, sw.vx > 0 ? 1 : -1);
          }
        }

        if (sw.life <= 0 || (world && (sw.x < 16 || sw.x > world.pw - 16))) {
          this.shockwaves.splice(i, 1);
        }
      }

      // Update toxic coolant vent clouds
      for (let i = this.ventZones.length - 1; i >= 0; i--) {
        const vz = this.ventZones[i];
        vz.life--;
        if (this.t % 4 === 0 && e.fx) {
          e.fx.smoke(vz.x + Math.random() * vz.w, vz.y, 2);
        }
        if (player && !player.dead && player.iframe <= 0 && this.t % 10 === 0) {
          if (NR.util.rectsOverlap(vz.x, vz.y, vz.w, vz.h, player.x, player.y, player.w, player.h)) {
            player.hurt(vz.dmg, 0);
          }
        }
        if (vz.life <= 0) {
          this.ventZones.splice(i, 1);
        }
      }

      // Constant steam venting from shoulder pipes
      if (this.t % (this.phase === 3 ? 3 : 6) === 0 && e.fx) {
        e.fx.dir(this.x + 14, this.y + 6, -Math.PI / 2, 1.4, 1, e.pal.gry2, 2, 16);
        e.fx.dir(this.x + this.w - 14, this.y + 6, -Math.PI / 2, 1.4, 1, e.pal.gry2, 2, 16);
      }

      if (this.dead) {
        this.dying();
        return;
      }

      if (this.intro > 0) {
        this.intro--;
        if (this.intro === 140 && e.audio) e.audio.play('bossroar');
        if (this.intro % 20 === 0 && e.fx) {
          e.fx.spark(this.cx(), this.y + this.h, 6, e.pal.or, 2.5, 16);
        }
        return;
      }

      if (this.stagger > 0) {
        this.stagger--;
        this.x += (this.homeX - this.w / 2 - this.x) * 0.02;
        if (this.stagger % 6 === 0 && e.fx) {
          e.fx.spark(this.cx() + (Math.random() - 0.5) * 60, this.cy() + (Math.random() - 0.5) * 60, 4, e.pal.or, 3, 20);
        }
        return;
      }

      if (player) {
        if (!this.act || this.act === 'vent') {
          this.face = (player.x + player.w / 2 < this.cx()) ? -1 : 1;
        }

        if (this.act) {
          this.run(player);
          this.touch(player);
          return;
        }

        this.groundMove(player, world);
        this.touch(player);

        if (--this.cd <= 0) {
          this.pick();
        }
      }
    }

    groundMove(player, world) {
      const e = NR;
      const targetDist = 90;
      const targetX = player.x + player.w / 2 - this.w / 2 + this.face * -targetDist;
      const minX = 20;
      const maxX = (world ? world.pw : 960) - this.w - 20;
      const clampedTargetX = clamp(targetX, minX, maxX);

      const spd = 0.9 + this.phase * 0.25;
      if (Math.abs(clampedTargetX - this.x) > 8) {
        this.vx = (clampedTargetX > this.x ? 1 : -1) * spd;
      } else {
        this.vx = 0;
      }
      this.x = clamp(this.x + this.vx, minX, maxX);
      this.y = this.floorY - this.h;

      // Heavy footstep thuds
      if (Math.abs(this.vx) > 0.1 && this.t % 22 === 0) {
        if (e.cam) e.cam.kick(1.5);
        if (e.fx) e.fx.smoke(this.cx() + this.face * 20, this.floorY - 4, 3);
      }
    }

    pick() {
      const plan = this.plans[this.phase] || this.plans[1];
      this.act = plan[this.plan++ % plan.length];
      this.at = 0;
      this.step = 0;
      this.coreHeat = 0;
      this.beamActive = false;
    }

    done(cooldown = 70) {
      this.act = null;
      this.at = 0;
      this.coreHeat = 0;
      this.beamActive = false;
      this.cd = Math.max(24, cooldown - this.phase * 12);
    }

    run(player) {
      const e = NR;
      const n = e.pal;
      const px = player.x + player.w / 2;
      this.at++;

      switch (this.act) {
        // Attack 1: Seismic Stomp (High leap & ground slam)
        case 'stomp': {
          if (this.at === 1) {
            if (e.audio) e.audio.play('warn');
            if (e.fx) e.fx.smoke(this.cx(), this.floorY - 4, 10);
          }

          // Crouch and charge boosters
          if (this.at < 26) {
            this.y = this.floorY - this.h + 6;
            if (this.at % 5 === 0 && e.fx) {
              e.fx.spark(this.cx() - 24, this.floorY - 2, 4, n.or, 2, 10);
              e.fx.spark(this.cx() + 24, this.floorY - 2, 4, n.or, 2, 10);
            }
            break;
          }

          // Booster ignition and upward leap
          if (this.at >= 26 && this.at < 48) {
            this.vy = -7.5;
            this.y += this.vy;
            this.x += clamp((px - this.cx()) * 0.05, -2.5, 2.5);
            if (e.fx && this.at % 3 === 0) {
              e.fx.dir(this.cx(), this.y + this.h, Math.PI / 2, 2.5, 3, n.ylL, 2, 12);
            }
            break;
          }

          // Hang briefly in air
          if (this.at >= 48 && this.at < 58) {
            this.vy = 0;
            break;
          }

          // Downward crushing slam
          if (this.at >= 58) {
            this.vy = Math.min(18, (this.vy || 0) + 2.2);
            this.y += this.vy;

            if (this.y + this.h >= this.floorY) {
              this.y = this.floorY - this.h;
              this.vy = 0;

              // Seismic Stomp Impact!
              if (e.cam) e.cam.kick(18);
              if (e.post) e.post.hit(0.45, n.or);
              if (e.audio) e.audio.play('boom');
              if (e.fx) {
                if (e.art && e.art.shock && e.art.shock.length) {
                  e.fx.anim(this.cx(), this.floorY - 10, e.art.shock, 3, 3.5, true);
                }
                e.fx.spark(this.cx(), this.floorY - 6, 30, n.ylL, 4.5, 24);
                e.fx.smoke(this.cx(), this.floorY - 4, 16);
              }

              // Spawn traveling ground shockwaves (left and right)
              const spd = 4.6 + this.phase * 0.6;
              this.shockwaves.push({
                x: this.cx() - 36,
                y: this.floorY - 22,
                vx: -spd,
                w: 22,
                h: 22,
                life: 90,
                dmg: Math.round(this.dmg * 0.9)
              });
              this.shockwaves.push({
                x: this.cx() + 14,
                y: this.floorY - 22,
                vx: spd,
                w: 22,
                h: 22,
                life: 90,
                dmg: Math.round(this.dmg * 0.9)
              });

              // Phase 3: Secondary delayed shockwave or falling ceiling slag
              if (this.phase >= 3 && e.weapons) {
                for (let k = -1; k <= 1; k++) {
                  e.weapons.spawn({
                    x: this.cx() + k * 80 + (Math.random() - 0.5) * 40,
                    y: 20,
                    vx: 0,
                    vy: 4.8,
                    dmg: Math.round(this.dmg * 0.7),
                    own: 'e',
                    kind: 'plasmaball',
                    life: 140
                  });
                }
              }

              this.done(72);
            }
          }
          break;
        }

        // Attack 2: Coolant Vent Spray (High pressure toxic plasma cloud)
        case 'vent': {
          if (this.at === 1) {
            if (e.audio) e.audio.play('rift');
            if (e.post) e.post.hit(0.2, n.cyL);
          }

          // Venting duration: spews toxic clouds along floor
          if (this.at > 12 && this.at < 60) {
            const spread = (this.at - 12) * 3.4;
            if (this.at % 5 === 0) {
              this.ventZones.push({
                x: this.cx() - spread,
                y: this.floorY - 24,
                w: spread * 2,
                h: 24,
                life: 30,
                dmg: Math.round(this.dmg * 0.3)
              });
              if (e.fx) {
                e.fx.dir(this.cx() - 28, this.y + 40, Math.PI, 3, 2, n.cyL, 2, 14);
                e.fx.dir(this.cx() + 28, this.y + 40, 0, 3, 2, n.cyL, 2, 14);
              }
            }
          }

          if (this.at >= 72) {
            this.done(55);
          }
          break;
        }

        // Attack 3: Molten Core Beam (1.2s chest charge then horizontal screen beam)
        case 'beam': {
          const CHARGE_TIME = 72; // ~1.2s at 60fps

          // Charging phase: core heats up, audio warning, particle streaks
          if (this.at <= CHARGE_TIME) {
            this.coreHeat = this.at / CHARGE_TIME;
            if (this.at === 1 && e.audio) e.audio.play('warn');
            if (this.at % 16 === 0 && e.audio) e.audio.play('warn');

            if (this.at % 4 === 0 && e.fx) {
              const coreX = this.cx() + this.face * 16;
              const coreY = this.y + 44;
              e.fx.spark(coreX, coreY, 3, n.ylL, 2.5, 12);
            }
            break;
          }

          // Firing phase: thick molten laser beam fires across the screen
          if (this.at > CHARGE_TIME && this.at <= CHARGE_TIME + 38) {
            this.beamActive = true;
            if (this.at === CHARGE_TIME + 1) {
              if (e.audio) e.audio.play('laser');
              if (e.post) e.post.hit(0.35, n.or);
            }

            if (e.cam) e.cam.kick(2);

            // Beam collision box across entire screen in front of Titan
            const beamX = this.face > 0 ? this.cx() + 16 : 0;
            const beamW = this.face > 0 ? ((e.world ? e.world.pw : 960) - beamX) : (this.cx() - 16);
            const beamY = this.y + 36;
            const beamH = 18;

            if (this.at % 6 === 0 && player && !player.dead && player.iframe <= 0) {
              if (NR.util.rectsOverlap(beamX, beamY, beamW, beamH, player.x, player.y, player.w, player.h)) {
                player.hurt(Math.round(this.dmg * 0.8), this.face);
              }
            }

            if (this.at % 3 === 0 && e.fx) {
              e.fx.spark(beamX + Math.random() * beamW, beamY + Math.random() * beamH, 2, n.ylL, 2, 8);
            }
            break;
          }

          if (this.at > CHARGE_TIME + 38) {
            this.beamActive = false;
            this.done(76);
          }
          break;
        }
      }
    }

    touch(player) {
      if (this.dead || this.intro > 0 || player.dead || this.tcd > 0 || player.iframe > 0) return;
      const overlap = NR.util.rectsOverlap(
        this.x + 8, this.y + 8, this.w - 16, this.h - 16,
        player.x, player.y, player.w, player.h
      );
      if (overlap) {
        this.tcd = 40;
        player.hurt(this.dmg * 0.8, player.x + player.w / 2 < this.cx() ? -1 : 1);
      }
    }

    hurt(dmg, dir, flags) {
      if (this.dead || this.intro > 0 || this.iframe > 0) return false;
      const e = NR;
      const n = e.pal;
      dmg = Math.max(1, Math.round(dmg));
      this.hp -= dmg;
      this.flashT = 4;

      if (e.fx) {
        e.fx.num(
          this.cx() + (Math.random() - 0.5) * 44,
          this.y + 24 + Math.random() * 30,
          dmg,
          flags && flags.crit ? n.ylL : n.wht,
          !!(flags && flags.crit)
        );
      }
      if (e.audio) e.audio.play('hit');

      if (this.hp <= 0) {
        this.die();
        return true;
      }

      const ratio = this.hp / this.maxHp;
      const newPhase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
      if (newPhase > this.phase) {
        this.phase = newPhase;
        this.stagger = 80;
        this.iframe = 80;
        this.act = null;
        this.cd = 24;
        if (e.audio) e.audio.play('bossroar');
        if (e.cam) e.cam.kick(12);
        if (e.post) e.post.hit(0.45, this.phase === 3 ? n.rdL : n.ylL);
        if (e.fx) {
          e.fx.spark(this.cx(), this.cy(), 44, n.or, 4.5, 32);
          e.fx.smoke(this.cx(), this.cy(), 16);
        }
        if (e.ui && e.ui.flash) {
          e.ui.flash(`PHASE ${this.phase} // REACTOR CRITICAL`);
        }
      }
      return true;
    }

    die() {
      if (this.dead) return;
      this.dead = true;
      this.hp = 0;
      this.dieT = 0;
      this.act = null;
      if (NR.audio) NR.audio.play('bossroar');
      if (NR.cam) NR.cam.kick(14);
      if (NR.game) {
        NR.game.score += 6000 * this.tier;
        NR.game.kills++;
        if (NR.game.player) NR.game.player.kills++;
      }
    }

    dying() {
      const e = NR;
      const n = e.pal;
      this.dieT++;

      if (this.dieT % 5 === 0 && e.fx) {
        const rx = this.x + Math.random() * this.w;
        const ry = this.y + Math.random() * this.h;
        if (e.art && e.art.explosion && e.art.explosion.length) {
          e.fx.anim(rx, ry, e.art.explosion, 3, 1.6, true);
        }
        e.fx.spark(rx, ry, 12, n.or, 3.5, 24);
        if (e.audio) e.audio.play('boom');
        if (e.cam) e.cam.kick(4);
      }

      if (this.dieT === 120) {
        if (e.fx) {
          if (e.art && e.art.explosion && e.art.explosion.length) {
            e.fx.anim(this.cx(), this.cy(), e.art.explosion, 5, 5.5, true);
          }
          e.fx.spark(this.cx(), this.cy(), 70, n.ylL, 6, 45);
        }
        if (e.post) e.post.hit(0.9, n.wht);
        if (e.cam) e.cam.kick(16);
        if (e.audio) e.audio.play('boom');
        if (e.world && e.world.openExit) e.world.openExit();
      }

      if (this.dieT === 152 && e.game && e.game.onBossDead) {
        e.game.onBossDead();
      }
    }

    draw(ctx, camX, camY) {
      const e = NR;
      const n = e.pal;
      const cx = Math.round(this.cx() - camX);
      const cy = Math.round(this.y + this.h - camY);

      if (this.dead && this.dieT > 130) return;

      // Draw active traveling ground shockwaves
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        const sx = Math.round(sw.x - camX);
        const sy = Math.round(sw.y - camY);
        ctx.save();
        ctx.fillStyle = n.ylL || '#ffe680';
        ctx.fillRect(sx, sy + 4, sw.w, sw.h - 4);
        ctx.fillStyle = n.or || '#ff6a00';
        ctx.fillRect(sx + 2, sy, sw.w - 4, sw.h);
        ctx.restore();
      }

      // Draw active coolant vent zones
      for (let i = 0; i < this.ventZones.length; i++) {
        const vz = this.ventZones[i];
        const vx = Math.round(vz.x - camX);
        const vy = Math.round(vz.y - camY);
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = n.cyL || '#00f0ff';
        ctx.fillRect(vx, vy, vz.w, vz.h);
        ctx.restore();
      }

      // Draw Molten Core Beam
      if (this.beamActive) {
        const beamX = this.face > 0 ? (this.cx() + 16 - camX) : 0;
        const beamW = this.face > 0 ? ((e.world ? e.world.pw : 960) - this.cx() - 16) : (this.cx() - 16 - camX);
        const beamY = Math.round(this.y + 36 - camY);
        const beamH = 18;

        ctx.save();
        // Outer glow
        ctx.fillStyle = n.or || '#ff6a00';
        ctx.fillRect(beamX, beamY - 4, beamW, beamH + 8);
        // Bright core
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(beamX, beamY + 3, beamW, beamH - 6);
        ctx.restore();
      }

      // Draw Chassis
      ctx.save();
      ctx.translate(cx, cy);
      if (this.face < 0) ctx.scale(-1, 1);

      if (this.flashT > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.8;
      }

      // Main heavy armored body
      const chassisCol = '#1c1b26';
      const armorCol = '#2d3345';
      const edgeCol = '#47536d';
      const coreCol = this.phase === 3 ? '#ff2a4b' : (this.phase === 2 ? '#ffbe00' : '#ff7b00');

      // Heavy Legs & Cleats
      ctx.fillStyle = chassisCol;
      ctx.fillRect(-34, -28, 22, 28);
      ctx.fillRect(12, -28, 22, 28);
      ctx.fillStyle = armorCol;
      ctx.fillRect(-36, -14, 26, 14);
      ctx.fillRect(10, -14, 26, 14);

      // Torso & Reactor Chamber
      ctx.fillStyle = chassisCol;
      ctx.fillRect(-38, -78, 76, 52);
      ctx.fillStyle = armorCol;
      ctx.fillRect(-34, -74, 68, 44);
      ctx.strokeStyle = edgeCol;
      ctx.lineWidth = 2;
      ctx.strokeRect(-34, -74, 68, 44);

      // Shoulder Exhaust Chimneys
      ctx.fillStyle = '#14141e';
      ctx.fillRect(-36, -90, 14, 18);
      ctx.fillRect(22, -90, 14, 18);

      // Pulsing Glowing Molten Core
      const coreGlow = 0.6 + Math.sin(this.t * 0.15) * 0.4 + this.coreHeat * 0.5;
      ctx.save();
      ctx.globalAlpha = Math.min(1, coreGlow);
      ctx.fillStyle = coreCol;
      ctx.beginPath();
      ctx.arc(8, -50, 14 + this.coreHeat * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8, -50, 6 + this.coreHeat * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Heavy Armored Head & Horizontal Scanner Eye
      ctx.fillStyle = chassisCol;
      ctx.fillRect(-18, -88, 36, 16);
      ctx.fillStyle = this.phase === 3 ? '#ff2a4b' : '#ff9d00';
      ctx.fillRect(0, -84, 16, 4);

      ctx.restore();

      // Intro title banner
      if (this.intro > 0 && this.intro % 24 < 14 && e.font) {
        e.font.draw(ctx, this.name, cx, Math.round(this.y - camY) - 18, {
          s: 1,
          col: n.or,
          align: 'center',
          shadow: n.ink
        });
        e.font.draw(ctx, this.subtitle, cx, Math.round(this.y - camY) - 9, {
          s: 1,
          col: n.ylL,
          align: 'center',
          shadow: n.ink
        });
      }
    }
  }


  // =========================================================================
  // 3. SECTOR 3 BOSS: RIFT OVERLORD
  // =========================================================================
  class RiftOverlordBoss {
    constructor(x, y, tier = 3) {
      this.kind = 'boss';
      this.name = 'RIFT OVERLORD';
      this.subtitle = 'BREACH ARCHITECT';
      this.sector = 2;
      this.tier = tier;
      this.w = 76;
      this.h = 86;
      this.x = x - this.w / 2;
      this.floorY = y;
      this.baseY = y - 110;
      this.y = this.baseY;
      this.homeX = x;
      this.vx = 0;
      this.vy = 0;
      this.face = -1;

      this.maxHp = Math.round(2900 * (1 + 0.2 * (tier - 1)));
      this.hp = this.maxHp;
      this.dmg = 28 * (1 + 0.15 * (tier - 1));
      this.phase = 1;
      this.dead = false;
      this.dieT = 0;
      this.remove = false;
      this.t = 0;
      this.cd = 60;
      this.act = null;
      this.at = 0;
      this.step = 0;
      this.flashT = 0;
      this.stagger = 0;
      this.iframe = 0;
      this.tcd = 0;
      this.frame = 0;
      this.ft = 0;
      this.intro = 170;
      this.plan = 0;
      this.spin = 0;
      this.alpha = 1;

      // Active Persistent Void Anomalies
      this.voidAnomalies = [];

      this.plans = {
        1: ['void_rifts', 'blink', 'spiral_hell', 'blink'],
        2: ['blink', 'void_rifts', 'spiral_hell', 'blink', 'spiral_hell'],
        3: ['void_rifts', 'spiral_hell', 'blink', 'void_rifts', 'spiral_hell']
      };
    }

    blocks() { return false; }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }

    update() {
      const e = NR;
      const player = e.game && e.game.player;
      const world = e.world;
      if (this.remove) return;

      this.t++;
      if (++this.ft >= 6) {
        this.ft = 0;
        this.frame = (this.frame + 1) % 4;
      }
      if (this.flashT > 0) this.flashT--;
      if (this.iframe > 0) this.iframe--;
      if (this.tcd > 0) this.tcd--;

      // Update persistent void anomalies (gravitational pull & dark energy discharges)
      for (let i = this.voidAnomalies.length - 1; i >= 0; i--) {
        const va = this.voidAnomalies[i];
        va.life--;
        va.rot += 0.08;

        if (this.t % 3 === 0 && e.fx) {
          e.fx.spark(va.x, va.y, 2, e.pal.mgL, 1.8, 12);
        }

        // Active gravitational pull on player
        if (player && !player.dead) {
          const d = dist(player.x + player.w / 2, player.y + player.h / 2, va.x, va.y);
          if (d < 220 && d > 8) {
            const pullForce = clamp((220 - d) / 120, 0.4, 1.8) * (this.phase >= 3 ? 1.4 : 1.0);
            const ang = angTo(player.x + player.w / 2, player.y + player.h / 2, va.x, va.y);
            player.x += Math.cos(ang) * pullForce;
            player.y += Math.sin(ang) * pullForce * 0.7;
          }

          // Damage if inside core vortex
          if (d < 24 && this.t % 12 === 0 && player.iframe <= 0) {
            player.hurt(va.dmg, 0);
          }
        }

        // Periodically emit dark energy rift bolts
        if (va.life % 48 === 0 && e.weapons && player && !player.dead) {
          const bAng = angTo(va.x, va.y, player.x + player.w / 2, player.y + player.h / 2);
          e.weapons.spawn({
            x: va.x,
            y: va.y,
            vx: Math.cos(bAng) * 3.8,
            vy: Math.sin(bAng) * 3.8,
            dmg: Math.round(this.dmg * 0.65),
            own: 'e',
            kind: 'bossorb',
            life: 140
          });
        }

        if (va.life <= 0) {
          if (e.fx) e.fx.spark(va.x, va.y, 14, e.pal.viL, 3, 20);
          this.voidAnomalies.splice(i, 1);
        }
      }

      // Cosmic background flicker distortion in Phase 3
      if (this.phase === 3 && this.t % 36 === 0 && e.post) {
        e.post.hit(0.18, e.pal.viL);
      }

      if (this.dead) {
        this.dying();
        return;
      }

      if (this.intro > 0) {
        this.intro--;
        this.y = this.baseY + Math.sin(this.t * 0.04) * 8;
        if (this.intro === 140 && e.audio) e.audio.play('bossroar');
        if (this.intro % 22 === 0 && e.fx) {
          e.fx.spark(this.cx(), this.cy(), 10, e.pal.viL, 2.5, 20);
        }
        return;
      }

      if (this.stagger > 0) {
        this.stagger--;
        this.y = this.baseY + Math.sin(this.t * 0.25) * 4;
        if (this.stagger % 6 === 0 && e.fx) {
          e.fx.spark(this.cx() + (Math.random() - 0.5) * 50, this.cy() + (Math.random() - 0.5) * 50, 4, e.pal.mgL, 3, 20);
        }
        return;
      }

      if (player) {
        this.face = (player.x + player.w / 2 < this.cx()) ? -1 : 1;

        if (this.act) {
          this.run(player);
          this.touch(player);
          return;
        }

        this.floatMove(player, world);
        this.touch(player);

        if (--this.cd <= 0) {
          this.pick();
        }
      }
    }

    floatMove(player, world) {
      const targetDist = 120;
      const targetX = player.x + player.w / 2 - this.w / 2 + this.face * -targetDist;
      const minX = 28;
      const maxX = (world ? world.pw : 960) - this.w - 28;
      const clampedTargetX = clamp(targetX, minX, maxX);

      this.vx = lerp(this.vx, clamp((clampedTargetX - this.x) * 0.04, -2.5, 2.5), 0.08);
      this.x = clamp(this.x + this.vx, minX, maxX);
      this.y = lerp(this.y, this.baseY + Math.sin(this.t * 0.04) * 12 + Math.cos(this.t * 0.08) * 6, 0.1);
    }

    pick() {
      const plan = this.plans[this.phase] || this.plans[1];
      this.act = plan[this.plan++ % plan.length];
      this.at = 0;
      this.step = 0;
      this.spin = 0;
    }

    done(cooldown = 60) {
      this.act = null;
      this.at = 0;
      this.alpha = 1;
      this.cd = Math.max(20, cooldown - this.phase * 12);
    }

    run(player) {
      const e = NR;
      const n = e.pal;
      const px = player.x + player.w / 2;
      const py = player.y + player.h / 2;
      this.at++;

      switch (this.act) {
        // Attack 1: Dimensional Blink (Spatial singularity teleport behind/above player)
        case 'blink': {
          // Collapse into singularity and vanish
          if (this.at < 20) {
            this.alpha = clamp(1 - this.at / 20, 0, 1);
            if (this.at === 1) {
              if (e.audio) e.audio.play('rift');
              if (e.post) e.post.hit(0.2, n.viL);
            }
            if (e.fx && this.at % 4 === 0) {
              e.fx.spark(this.cx(), this.cy(), 6, n.viL, 3, 16);
            }
            break;
          }

          // Disappeared / invulnerable in rift
          if (this.at >= 20 && this.at < 36) {
            this.alpha = 0;
            this.iframe = 2;
            break;
          }

          // Emergence behind or above player
          if (this.at === 36) {
            const behindX = px + (player.face > 0 ? -70 : 70);
            this.x = clamp(behindX - this.w / 2, 30, (e.world ? e.world.pw : 960) - this.w - 30);
            this.y = clamp(py - 50, 40, this.floorY - this.h - 10);
            this.alpha = 1;

            if (e.audio) e.audio.play('special');
            if (e.post) e.post.hit(0.3, n.mgL);
            if (e.fx) {
              e.fx.spark(this.cx(), this.cy(), 25, n.mgL, 4, 22);
            }

            // Radial energy blast on arrival
            if (e.weapons) {
              for (let k = 0; k < 6; k++) {
                const bAng = (k / 6) * Math.PI * 2;
                e.weapons.spawn({
                  x: this.cx(),
                  y: this.cy(),
                  vx: Math.cos(bAng) * 4.2,
                  vy: Math.sin(bAng) * 4.2,
                  dmg: Math.round(this.dmg * 0.75),
                  own: 'e',
                  kind: 'bossorb',
                  life: 120
                });
              }
            }
            break;
          }

          if (this.at > 64) {
            this.done(50);
          }
          break;
        }

        // Attack 2: Void Rifts (2-3 persistent gravitational anomalies)
        case 'void_rifts': {
          if (this.at === 1) {
            if (e.audio) e.audio.play('rift');
            if (e.post) e.post.hit(0.25, n.mgL);
          }

          // Spawns persistent void anomalies across arena
          if (this.at === 20) {
            const count = this.phase >= 3 ? 3 : 2;
            const wWidth = e.world ? e.world.pw : 960;
            for (let i = 0; i < count; i++) {
              const ax = (wWidth / (count + 1)) * (i + 1) + (Math.random() - 0.5) * 50;
              const ay = this.floorY - 90 + (i % 2 === 0 ? -30 : 20);
              this.voidAnomalies.push({
                x: ax,
                y: ay,
                rot: 0,
                life: 280,
                dmg: Math.round(this.dmg * 0.45)
              });
              if (e.fx) {
                e.fx.spark(ax, ay, 16, n.viL, 3, 20);
              }
            }
          }

          if (this.at > 50) {
            this.done(65);
          }
          break;
        }

        // Attack 3: Spiral Bullet Hell (Multi-arm rotating plasma spirals)
        case 'spiral_hell': {
          if (this.at === 1) {
            if (e.audio) e.audio.play('special');
            this.spin = 0;
            if (e.post) e.post.hit(0.25, n.mgL);
          }

          // Floats to center of breach
          const midX = (e.world ? e.world.pw : 960) / 2 - this.w / 2;
          this.x = lerp(this.x, midX, 0.08);
          this.y = lerp(this.y, this.baseY - 20, 0.08);

          // Fire multi-arm rotating spiral
          const arms = this.phase >= 3 ? 4 : (this.phase >= 2 ? 3 : 2);
          if (this.at > 16 && this.at < 96 && this.at % 3 === 0 && e.weapons) {
            for (let s = 0; s < arms; s++) {
              const ang = this.spin + (s * (Math.PI * 2 / arms));
              e.weapons.spawn({
                x: this.cx(),
                y: this.cy(),
                vx: Math.cos(ang) * (3.6 + this.phase * 0.4),
                vy: Math.sin(ang) * (3.6 + this.phase * 0.4),
                dmg: Math.round(this.dmg * 0.55),
                own: 'e',
                kind: 'bossorb',
                life: 150
              });
            }
            this.spin += 0.36;
          }

          if (this.at > 108) {
            this.done(60);
          }
          break;
        }
      }
    }

    touch(player) {
      if (this.dead || this.intro > 0 || player.dead || this.tcd > 0 || player.iframe > 0 || this.alpha < 0.3) return;
      const overlap = NR.util.rectsOverlap(
        this.x + 8, this.y + 8, this.w - 16, this.h - 16,
        player.x, player.y, player.w, player.h
      );
      if (overlap) {
        this.tcd = 40;
        player.hurt(this.dmg * 0.8, player.x + player.w / 2 < this.cx() ? -1 : 1);
      }
    }

    hurt(dmg, dir, flags) {
      if (this.dead || this.intro > 0 || this.iframe > 0 || this.alpha < 0.3) return false;
      const e = NR;
      const n = e.pal;
      dmg = Math.max(1, Math.round(dmg));
      this.hp -= dmg;
      this.flashT = 4;

      if (e.fx) {
        e.fx.num(
          this.cx() + (Math.random() - 0.5) * 44,
          this.y + 24 + Math.random() * 30,
          dmg,
          flags && flags.crit ? n.ylL : n.wht,
          !!(flags && flags.crit)
        );
      }
      if (e.audio) e.audio.play('hit');

      if (this.hp <= 0) {
        this.die();
        return true;
      }

      const ratio = this.hp / this.maxHp;
      const newPhase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
      if (newPhase > this.phase) {
        this.phase = newPhase;
        this.stagger = 80;
        this.iframe = 80;
        this.act = null;
        this.cd = 20;
        if (e.audio) e.audio.play('bossroar');
        if (e.cam) e.cam.kick(12);
        if (e.post) e.post.hit(0.5, n.mgL);
        if (e.fx) {
          e.fx.spark(this.cx(), this.cy(), 48, n.viL, 4.5, 34);
          e.fx.smoke(this.cx(), this.cy(), 14);
        }
        if (e.ui && e.ui.flash) {
          e.ui.flash(`PHASE ${this.phase} // BREACH CATASTROPHE`);
        }
      }
      return true;
    }

    die() {
      if (this.dead) return;
      this.dead = true;
      this.hp = 0;
      this.dieT = 0;
      this.act = null;
      if (NR.audio) NR.audio.play('bossroar');
      if (NR.cam) NR.cam.kick(14);
      if (NR.game) {
        NR.game.score += 7500 * this.tier;
        NR.game.kills++;
        if (NR.game.player) NR.game.player.kills++;
      }
    }

    dying() {
      const e = NR;
      const n = e.pal;
      this.dieT++;

      if (this.dieT % 5 === 0 && e.fx) {
        const rx = this.x + Math.random() * this.w;
        const ry = this.y + Math.random() * this.h;
        if (e.art && e.art.explosion && e.art.explosion.length) {
          e.fx.anim(rx, ry, e.art.explosion, 3, 1.6, true);
        }
        e.fx.spark(rx, ry, 12, n.viL, 3.5, 24);
        if (e.audio) e.audio.play('boom');
        if (e.cam) e.cam.kick(4);
      }

      if (this.dieT === 120) {
        if (e.fx) {
          if (e.art && e.art.explosion && e.art.explosion.length) {
            e.fx.anim(this.cx(), this.cy(), e.art.explosion, 5, 5.5, true);
          }
          e.fx.spark(this.cx(), this.cy(), 70, n.mgL, 6, 45);
        }
        if (e.post) e.post.hit(0.9, n.wht);
        if (e.cam) e.cam.kick(16);
        if (e.audio) e.audio.play('boom');
        if (e.world && e.world.openExit) e.world.openExit();
      }

      if (this.dieT === 152 && e.game && e.game.onBossDead) {
        e.game.onBossDead();
      }
    }

    draw(ctx, camX, camY) {
      const e = NR;
      const n = e.pal;
      const cx = Math.round(this.cx() - camX);
      const cy = Math.round(this.y + this.h - camY);

      if (this.dead && this.dieT > 130) return;

      // Draw active persistent void anomalies
      for (let i = 0; i < this.voidAnomalies.length; i++) {
        const va = this.voidAnomalies[i];
        const vx = Math.round(va.x - camX);
        const vy = Math.round(va.y - camY);
        ctx.save();
        ctx.translate(vx, vy);
        ctx.rotate(va.rot);
        ctx.strokeStyle = n.mgL || '#ff007f';
        ctx.lineWidth = 2;
        ctx.strokeRect(-16, -16, 32, 32);
        ctx.strokeStyle = n.viL || '#9d00ff';
        ctx.strokeRect(-10, -10, 20, 20);
        ctx.fillStyle = '#080210';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Ethereal Deity
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.translate(cx, cy);
      if (this.face < 0) ctx.scale(-1, 1);

      if (this.flashT > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.85;
      }

      // Cosmic Mantle & Wings
      const mantleCol = '#0d071a';
      const wingCol = this.phase === 3 ? '#ff007f' : '#9d00ff';
      const coreCol = this.phase === 3 ? '#ff2a4b' : '#00f0ff';

      // 4 Floating Ethereal Blades/Wings
      ctx.fillStyle = wingCol;
      ctx.globalAlpha = 0.75 * this.alpha;
      const wingWiggle = Math.sin(this.t * 0.1) * 6;
      ctx.fillRect(-38, -78 + wingWiggle, 8, 48);
      ctx.fillRect(-48, -62 - wingWiggle, 6, 36);
      ctx.fillRect(30, -78 - wingWiggle, 8, 48);
      ctx.fillRect(42, -62 + wingWiggle, 6, 36);

      // Celestial Deity Robe / Silhouette
      ctx.globalAlpha = this.alpha;
      ctx.fillStyle = mantleCol;
      ctx.beginPath();
      ctx.moveTo(0, -84);
      ctx.lineTo(26, -50);
      ctx.lineTo(18, 0);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-26, -50);
      ctx.closePath();
      ctx.fill();

      // Swirling Void Singularity in Chest
      ctx.fillStyle = coreCol;
      ctx.beginPath();
      ctx.arc(0, -46, 10 + Math.sin(this.t * 0.18) * 3, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting Geometric Crystalline Crown
      ctx.strokeStyle = n.cyL || '#00f0ff';
      ctx.lineWidth = 1.5;
      const crownRot = this.t * 0.06;
      for (let c = 0; c < 4; c++) {
        const cAng = crownRot + (c * Math.PI / 2);
        const cpx = Math.cos(cAng) * 22;
        const cpy = -82 + Math.sin(cAng) * 6;
        ctx.strokeRect(cpx - 2, cpy - 2, 4, 4);
      }

      ctx.restore();

      // Intro title banner
      if (this.intro > 0 && this.intro % 24 < 14 && e.font) {
        e.font.draw(ctx, this.name, cx, Math.round(this.y - camY) - 18, {
          s: 1,
          col: n.viL,
          align: 'center',
          shadow: n.ink
        });
        e.font.draw(ctx, this.subtitle, cx, Math.round(this.y - camY) - 9, {
          s: 1,
          col: n.mgL,
          align: 'center',
          shadow: n.ink
        });
      }
    }
  }

  // Register in NR.bosses
  NR.bosses.SkySentinel = SkySentinelBoss;
  NR.bosses.ReactorTitan = ReactorTitanBoss;
  NR.bosses.RiftOverlord = RiftOverlordBoss;


  // =========================================================================
  // 4. LEVEL BUILDER & SPAWNER INTEGRATION
  // =========================================================================
  function initBossIntegration() {
    // 1. Hook e.boss.spawn
    NR.boss = NR.boss || {};
    NR.boss.spawn = function (x, y, tier = 1, floorY, area = null) {
      if (area === null || area === undefined) {
        area = (NR.game && NR.game.area !== undefined) ? NR.game.area : 0;
      }

      let boss;
      if (area === 1) {
        boss = new ReactorTitanBoss(x, floorY || y, tier);
      } else if (area === 2) {
        boss = new RiftOverlordBoss(x, floorY || y, tier);
      } else {
        boss = new SkySentinelBoss(x, y, tier);
      }

      if (floorY != null) {
        boss.floorY = floorY;
      }

      if (NR.game) {
        NR.game.boss = boss;
      }

      // Display custom intro banner
      if (NR.ui && NR.ui.banner) {
        NR.ui.banner(boss.name, boss.subtitle, 210);
      }
      if (NR.audio && NR.audio.music) {
        NR.audio.music('boss');
      }

      return boss;
    };

    // 2. Hook e.levels.build to set area metadata on boss stage
    if (NR.levels && typeof NR.levels.build === 'function') {
      const origBuild = NR.levels.build;
      NR.levels.build = function (area, stage, seed) {
        const world = origBuild.call(NR.levels, area, stage, seed);
        if (world && world.bossAt) {
          world.bossAt.area = area;
          world.area = area;
        }
        return world;
      };
    }

    // 3. Hook e.ui.hud to display unique boss title and custom health bar colors
    if (NR.ui && typeof NR.ui.hud === 'function') {
      const origHud = NR.ui.hud;
      NR.ui.hud = function (ctx, player, game) {
        if (!game || !game.boss || game.boss.dead || (game.boss.intro && game.boss.intro > 0)) {
          return origHud.call(NR.ui, ctx, player, game);
        }

        // Temporarily intercept or supplement boss health bar rendering
        const b = game.boss;
        const font = NR.font;
        const pal = NR.pal || {};
        const W = NR.cfg ? NR.cfg.W : 480;
        const H = NR.cfg ? NR.cfg.H : 270;

        // Call original HUD first
        origHud.call(NR.ui, ctx, player, game);

        // Draw custom boss title overlay above health bar
        if (font) {
          const barW = 264;
          const barY = H - 24;
          const nameColor = b.sector === 1 ? (pal.or || '#ff6a00') : (b.sector === 2 ? (pal.viL || '#9d00ff') : (pal.rdL || '#ff2a4b'));
          
          // Clear and redraw correct boss title
          ctx.save();
          ctx.fillStyle = '#07030f';
          ctx.fillRect((W - barW) >> 1, barY - 14, barW, 11);
          font.draw(ctx, b.name, W >> 1, barY - 12, {
            s: 1,
            col: nameColor,
            align: 'center',
            shadow: pal.ink || '#000000'
          });
          ctx.restore();
        }
      };
    }
  }

  // Initialize immediately or on load
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBossIntegration);
    } else {
      initBossIntegration();
    }
  } else {
    initBossIntegration();
  }

})();
