/**
 * NEON RIFT - Martial Arts Combat Engine & Kenjutsu Blade Expansion
 * 
 * Fluid, Responsive Combat Overhaul:
 * 1. window.NR.fightingStyles catalog for 6 styles:
 *    - Muay Thai: Shield Breaker (+30% shield dmg, 1.15x melee, heavy stagger) + Titan Clinch Execution Blitz
 *    - Taekwondo: Aerial Momentum (+20% air/dash spd, 38px reach, fast combo link) + Vortex 720 Hurricane Blitz
 *    - Kyokushin Karate: Super-Armor Focus (unstoppable startup, 1.30x melee, 8.5 knockback) + Shin Ichigeki Physical Punch Blitz
 *    - Wing Chun: Centerline Evasive Flow (first 3 frames slip incoming strikes) + Ghost 24-Hit Chain Overdrive Blitz
 *    - Capoeira: Low-Profile Evasion (hits 3 & 4 crouch/evade projectiles) + Roda da Morte Flare Whirlwind Blitz
 *    - Kenjutsu: Master of the Edge (+15% crit, long reach) + Nova Shockwave Dash Slash Blitz
 * 2. Snappy 4-Hit combo tables (dur: 10-15, link: hit + 1, cd: 1-3)
 * 3. Stripped noisy VFX, screen flashes (NR.post.hit), chromatic aberration (NR.post.aberr), and camera shake (NR.cam.kick)
 * 4. Momentum preservation & directional micro-drift during attacks
 * 5. Instant Dodge-Cancel & Jump-Cancel on recovery frames
 * 6. Smooth procedural limb interpolation integration
 */

(function () {
  'use strict';

  window.NR = window.NR || {};
  const NR = window.NR;

  // Audio helper
  function playSound(sfx) {
    if (NR.audio && typeof NR.audio.play === 'function') {
      try { NR.audio.play(sfx); } catch (e) {}
    }
  }

  // Camera kick helper - heavy camera shakes stripped for clean, readable combat
  function kickCam(amount) {
    // Stripped
  }

  // Flash UI helper
  function flashUi(msg) {
    if (NR.ui && typeof NR.ui.flash === 'function') {
      try { NR.ui.flash(msg); } catch (e) {}
    }
  }

  // =========================================================================
  // 1. COMBAT STYLES CATALOG & COMBO TABLES
  // =========================================================================

  const fightingStyles = {
    // -----------------------------------------------------------------------
    // 1. MUAY THAI: Art of Eight Limbs
    // -----------------------------------------------------------------------
    muay_thai: {
      id: 'muay_thai',
      name: 'MUAY THAI',
      subtitle: 'Art of Eight Limbs // Crushing Clinch & Stagger',
      perkName: 'Shield Breaker',
      perkDesc: '+30% bonus damage to shields // 1.15x base melee dmg // Heavy stagger',
      finisherName: 'Titan Clinch Execution',
      finisherDesc: 'Rapid triple flying knees + seismic 12-to-6 downward elbow slam',
      baseMeleeMul: 1.15,
      shieldBreakMul: 1.30,
      staggerBonus: 16,

      combos: {
        g: [
          // Hit 1: Lead Teep Push Kick
          {
            name: 'Lead Teep Push Kick',
            anim: 'attack',
            arc: 'kickTeep',
            dur: 12,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.15,
            reach: 34,
            bh: 24,
            knock: 4.0,
            push: 2.2,
            lunge: 2.2,
            sfx: 'sweep',
            kick: 0,
            ab: 0,
            w: [4, 1, 8, 5]
          },
          // Hit 2: Slashing Diagonal Elbow
          {
            name: 'Slashing Diagonal Elbow',
            anim: 'attack2',
            arc: 'elbowSlash',
            dur: 12,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.25,
            reach: 28,
            bh: 26,
            knock: 3.8,
            push: 1.4,
            lunge: 2.4,
            sfx: 'melee',
            kick: 0,
            ab: 0,
            w: [3, 1, 7, 6]
          },
          // Hit 3: Clinch Spear Knee
          {
            name: 'Clinch Spear Knee',
            anim: 'attack',
            arc: 'spearKnee',
            dur: 13,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.45,
            reach: 32,
            bh: 28,
            knock: 5.0,
            lunge: 2.8,
            sfx: 'melee2',
            kick: 0,
            ab: 0,
            w: [4, 2, 7, 6]
          },
          // Hit 4: 360° Shin Roundhouse Whip
          {
            name: '360° Shin Roundhouse Whip',
            anim: 'spin',
            arc: 'shinRoundhouse',
            dur: 16,
            hit: 4,
            link: 5,
            cd: 3,
            mul: 2.15,
            reach: 42,
            bh: 32,
            knock: 7.8,
            lunge: 3.6,
            stop: 3,
            both: 1,
            sfx: 'melee3',
            kick: 0,
            ab: 0,
            w: [5, 4, 9, 6, 4]
          }
        ],
        a: [
          {
            name: 'Flying Knee',
            anim: 'airslash',
            arc: 'spearKnee',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.15,
            reach: 34,
            bh: 26,
            knock: 3.8,
            air: 1,
            sfx: 'melee2',
            kick: 0,
            ab: 0
          },
          {
            name: 'Mid-Air Diagonal Elbow',
            anim: 'airslash',
            arc: 'elbowSlash',
            dur: 12,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.30,
            reach: 36,
            bh: 28,
            knock: 4.2,
            air: 1,
            sfx: 'melee2',
            kick: 0,
            ab: 0
          },
          {
            name: 'Aerial Shin Roundhouse',
            anim: 'airslash',
            arc: 'shinRoundhouse',
            dur: 13,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.55,
            reach: 40,
            bh: 30,
            knock: 5.5,
            air: 1,
            sfx: 'melee3',
            kick: 0,
            ab: 0
          },
          {
            name: '12-to-6 Elbow Dive',
            anim: 'dive',
            arc: 'slashDive',
            dur: 140,
            hit: 3,
            link: 4,
            cd: 3,
            mul: 1.50,
            reach: 26,
            bh: 38,
            knock: 5.2,
            dive: 1,
            sfx: 'dive',
            kick: 0,
            ab: 0
          }
        ],
        low: {
          name: 'Low Shin Sweep',
          anim: 'sweep',
          arc: 'slashLow',
          dur: 12,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.10,
          reach: 36,
          bh: 18,
          dy: 7,
          knock: 4.2,
          trip: 1,
          sfx: 'sweep',
          kick: 0,
          ab: 0
        },
        iai: {
          name: 'Flying Clinch Knee Rush',
          anim: 'iai',
          arc: 'spearKnee',
          dur: 13,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.50,
          reach: 46,
          bh: 22,
          knock: 5.5,
          lunge: 5.0,
          stop: 2,
          sfx: 'melee2',
          kick: 0,
          ab: 0
        },
        rise: {
          name: 'Rising Clinch Knee',
          anim: 'attack2',
          arc: 'slashUp',
          dur: 12,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.20,
          reach: 32,
          bh: 34,
          lift: -5.6,
          upknock: 1,
          air: 1,
          sfx: 'melee2',
          kick: 0,
          ab: 0
        }
      },

      executeFinisher: function (player) {
        playSound('special');
        const face = player.face;
        const px = player.x + player.w / 2;
        const py = player.y + player.h / 2;
        const baseDmg = 125 * ((player.stats && player.stats.dmgMul) || 1) * ((player.stats && player.stats.meleeMul) || 1);

        // Fluid Multi-Strike Physical Blitz: Triple Flying Knee rush into 12-6 elbow slam
        player.vx = face * 6.0;
        player.vy = -1.6;

        damageTargetsInBox(player, {
          x: face > 0 ? player.x : player.x - 70,
          y: player.y - 10,
          w: 80,
          h: player.h + 20
        }, baseDmg * 0.40, { knock: 4.5, stun: 15, aoe: true });

        setTimeout(() => {
          if (!player) return;
          player.vx = face * 4.5;
          playSound('melee2');
          damageTargetsInBox(player, {
            x: face > 0 ? player.x : player.x - 70,
            y: player.y - 10,
            w: 80,
            h: player.h + 20
          }, baseDmg * 0.30, { knock: 5.0, aoe: true });
        }, 55);

        setTimeout(() => {
          if (!player) return;
          player.vy = 4.2;
          playSound('slam');
          const groundX = player.x + player.w / 2;
          const groundY = player.y + player.h;
          damageTargetsInRadius(player, groundX, groundY, 95, baseDmg * 0.50, { knock: 7.5, upknock: true, aoe: true });
        }, 120);
      }
    },

    // -----------------------------------------------------------------------
    // 2. TAEKWONDO: The Way of the Fist and Foot
    // -----------------------------------------------------------------------
    taekwondo: {
      id: 'taekwondo',
      name: 'TAEKWONDO',
      subtitle: 'The Way of Kicking // Maximum Reach & Velocity',
      perkName: 'Aerial Momentum',
      perkDesc: '+20% air/dash speed // 38px long kick reach // Ultra-fast combo link',
      finisherName: 'Vortex 720 Hurricane',
      finisherDesc: 'Quadruple-revolution mid-air kick cyclone creating dual energy tornadoes',
      speedBonus: 1.20,
      reachBonus: 8,

      combos: {
        g: [
          // Hit 1: Snapping Front Kick
          {
            name: 'Snapping Front Kick',
            anim: 'attack',
            arc: 'kickSnap',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 1,
            mul: 1.05,
            reach: 38,
            bh: 24,
            knock: 3.4,
            push: 1.6,
            lunge: 2.4,
            sfx: 'sweep',
            kick: 0,
            ab: 0,
            w: [3, 1, 7, 4]
          },
          // Hit 2: In-to-Out Crescent Kick
          {
            name: 'In-to-Out Crescent Kick',
            anim: 'attack2',
            arc: 'kickCrescent',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 1,
            mul: 1.20,
            reach: 40,
            bh: 28,
            knock: 4.0,
            push: 1.4,
            lunge: 2.6,
            sfx: 'melee2',
            kick: 0,
            ab: 0,
            w: [3, 1, 7, 5]
          },
          // Hit 3: Dwi Chagi Spinning Back Kick
          {
            name: 'Dwi Chagi Spinning Back Kick',
            anim: 'attack',
            arc: 'kickBack',
            dur: 13,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.50,
            reach: 42,
            bh: 26,
            knock: 5.6,
            lunge: 3.2,
            sfx: 'melee',
            kick: 0,
            ab: 0,
            w: [4, 1, 8, 5]
          },
          // Hit 4: Flying 540° Tornado Hook
          {
            name: 'Flying 540° Tornado Hook',
            anim: 'spin',
            arc: 'kickTornado',
            dur: 15,
            hit: 4,
            link: 5,
            cd: 2,
            mul: 2.10,
            reach: 46,
            bh: 34,
            knock: 7.2,
            lunge: 4.0,
            both: 1,
            air: 1,
            sfx: 'melee4',
            kick: 0,
            ab: 0,
            w: [4, 4, 8, 6, 4]
          }
        ],
        a: [
          {
            name: 'Aerial Snapping Front Kick',
            anim: 'airslash',
            arc: 'kickSnap',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 1,
            mul: 1.10,
            reach: 40,
            bh: 28,
            knock: 3.6,
            air: 1,
            sfx: 'melee2',
            kick: 0,
            ab: 0
          },
          {
            name: 'Flying 360 Spin Hook',
            anim: 'airslash',
            arc: 'kickTornado',
            dur: 12,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.35,
            reach: 42,
            bh: 30,
            knock: 4.5,
            air: 1,
            sfx: 'melee3',
            kick: 0,
            ab: 0
          },
          {
            name: 'Axe Kick Descent',
            anim: 'airslash',
            arc: 'kickAxe',
            dur: 13,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.65,
            reach: 44,
            bh: 32,
            knock: 6.2,
            downknock: 1,
            air: 1,
            sfx: 'melee4',
            kick: 0,
            ab: 0
          },
          {
            name: 'Falcon Dive Kick',
            anim: 'dive',
            arc: 'slashDive',
            dur: 140,
            hit: 3,
            link: 4,
            cd: 3,
            mul: 1.45,
            reach: 28,
            bh: 40,
            knock: 5.0,
            dive: 1,
            sfx: 'dive',
            kick: 0,
            ab: 0
          }
        ],
        low: {
          name: 'Sweep Roundhouse',
          anim: 'sweep',
          arc: 'slashLow',
          dur: 11,
          hit: 3,
          link: 4,
          cd: 1,
          mul: 1.10,
          reach: 40,
          bh: 18,
          dy: 7,
          knock: 4.0,
          trip: 1,
          sfx: 'sweep',
          kick: 0,
          ab: 0
        },
        iai: {
          name: 'Flying Side Kick Blitz',
          anim: 'iai',
          arc: 'kickSnap',
          dur: 13,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.55,
          reach: 50,
          bh: 24,
          knock: 5.8,
          lunge: 5.5,
          stop: 2,
          sfx: 'sweep',
          kick: 0,
          ab: 0
        },
        rise: {
          name: 'Rising Flash Kick',
          anim: 'attack2',
          arc: 'slashUp',
          dur: 12,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.25,
          reach: 38,
          bh: 36,
          lift: -6.0,
          upknock: 1,
          air: 1,
          sfx: 'melee2',
          kick: 0,
          ab: 0
        }
      },

      executeFinisher: function (player) {
        playSound('special');
        player.vy = -6.0;
        player.vx = player.face * 3.5;
        const baseDmg = 115 * ((player.stats && player.stats.dmgMul) || 1) * ((player.stats && player.stats.meleeMul) || 1);

        // Fluid 4-revolution aerial cyclone blitz
        for (let rev = 0; rev < 4; rev++) {
          setTimeout(() => {
            if (!player) return;
            playSound('melee2');
            const curX = player.x + player.w / 2;
            const curY = player.y + player.h / 2;
            damageTargetsInRadius(player, curX, curY, 85, baseDmg * 0.28, {
              knock: 4.2,
              upknock: true,
              aoe: true
            });
          }, rev * 50);
        }
      }
    },

    // -----------------------------------------------------------------------
    // 3. KYOKUSHIN KARATE: Ultimate Truth Hard Style
    // -----------------------------------------------------------------------
    karate: {
      id: 'karate',
      name: 'KYOKUSHIN KARATE',
      subtitle: 'Ultimate Truth // Super-Armor Focus & Bone Breaker',
      perkName: 'Super-Armor Focus',
      perkDesc: 'Unstoppable attack startup (cannot be staggered) // 1.30x base melee // 8.5 knockback',
      finisherName: 'Shin Ichigeki Zero-Point Blast',
      finisherDesc: 'Detonates massive concentrated physical sun-dome power thrust',
      baseMeleeMul: 1.30,
      knockbackBonus: 2.0,

      combos: {
        g: [
          // Hit 1: Seiken Oi-Zuki Lunge Punch
          {
            name: 'Seiken Oi-Zuki Lunge Punch',
            anim: 'attack',
            arc: 'karateOiZuki',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.25,
            reach: 30,
            bh: 24,
            knock: 4.0,
            lunge: 2.4,
            sfx: 'melee',
            kick: 0,
            ab: 0,
            w: [4, 1, 8, 5]
          },
          // Hit 2: Gyaku-Zuki Reverse Punch
          {
            name: 'Gyaku-Zuki Reverse Punch',
            anim: 'attack2',
            arc: 'karateGyakuZuki',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.35,
            reach: 32,
            bh: 26,
            knock: 4.4,
            lunge: 2.6,
            sfx: 'melee',
            kick: 0,
            ab: 0,
            w: [3, 1, 7, 6]
          },
          // Hit 3: Hiji-Ate Driving Elbow
          {
            name: 'Hiji-Ate Driving Elbow',
            anim: 'attack',
            arc: 'karateHijiAte',
            dur: 12,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.50,
            reach: 30,
            bh: 28,
            knock: 5.5,
            lunge: 2.8,
            sfx: 'melee2',
            kick: 0,
            ab: 0,
            w: [4, 2, 8, 6]
          },
          // Hit 4: Jodan Mawashi High Whip Kick
          {
            name: 'Jodan Mawashi High Whip Kick',
            anim: 'spin',
            arc: 'karateMawashi',
            dur: 15,
            hit: 4,
            link: 5,
            cd: 3,
            mul: 2.25,
            reach: 40,
            bh: 32,
            knock: 8.5,
            lunge: 3.5,
            big: 1,
            both: 1,
            sfx: 'sweep',
            kick: 0,
            ab: 0,
            w: [5, 4, 9, 7, 5]
          }
        ],
        a: [
          {
            name: 'Flying Seiken Punch',
            anim: 'airslash',
            arc: 'karateOiZuki',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.20,
            reach: 32,
            bh: 26,
            knock: 4.2,
            air: 1,
            sfx: 'melee',
            kick: 0,
            ab: 0
          },
          {
            name: 'Mid-Air Hiji Elbow',
            anim: 'airslash',
            arc: 'karateHijiAte',
            dur: 12,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.40,
            reach: 32,
            bh: 28,
            knock: 4.8,
            air: 1,
            sfx: 'melee2',
            kick: 0,
            ab: 0
          },
          {
            name: 'Aerial Kakato Otoshi Axe',
            anim: 'airslash',
            arc: 'karateMawashi',
            dur: 13,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.65,
            reach: 38,
            bh: 32,
            knock: 6.5,
            downknock: 1,
            air: 1,
            sfx: 'melee3',
            kick: 0,
            ab: 0
          },
          {
            name: 'Iron Mountain Dive',
            anim: 'dive',
            arc: 'slashDive',
            dur: 140,
            hit: 3,
            link: 4,
            cd: 3,
            mul: 1.60,
            reach: 28,
            bh: 40,
            knock: 6.0,
            dive: 1,
            sfx: 'dive',
            kick: 0,
            ab: 0
          }
        ],
        low: {
          name: 'Gedan Barai Low Sweep',
          anim: 'sweep',
          arc: 'slashLow',
          dur: 12,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.15,
          reach: 36,
          bh: 20,
          dy: 7,
          knock: 4.5,
          trip: 1,
          sfx: 'sweep',
          kick: 0,
          ab: 0
        },
        iai: {
          name: 'Forward Oi-Zuki Blitz',
          anim: 'iai',
          arc: 'karateOiZuki',
          dur: 13,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.60,
          reach: 48,
          bh: 24,
          knock: 6.5,
          lunge: 5.5,
          stop: 2,
          sfx: 'melee2',
          kick: 0,
          ab: 0
        },
        rise: {
          name: 'Rising Shoryu Uppercut',
          anim: 'attack2',
          arc: 'slashUp',
          dur: 12,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.30,
          reach: 32,
          bh: 36,
          lift: -5.8,
          upknock: 1,
          air: 1,
          sfx: 'melee2',
          kick: 0,
          ab: 0
        }
      },

      executeFinisher: function (player) {
        playSound('special');
        const face = player.face;
        player.vx = face * 6.5;
        player.vy = 0;
        const totalDmg = 140 * ((player.stats && player.stats.dmgMul) || 1) * ((player.stats && player.stats.meleeMul) || 1);

        damageTargetsInBox(player, {
          x: face > 0 ? player.x : player.x - 90,
          y: player.y - 14,
          w: 100,
          h: player.h + 16
        }, totalDmg, { knock: 8.5, aoe: true });
      }
    },

    // -----------------------------------------------------------------------
    // 4. WING CHUN: Southern Kung Fu
    // -----------------------------------------------------------------------
    wing_chun: {
      id: 'wing_chun',
      name: 'WING CHUN',
      subtitle: 'Southern Fist // Centerline Evasive Flow & Chain Strikes',
      perkName: 'Centerline Evasive Flow',
      perkDesc: 'First 3 frames of every attack slip through incoming strikes // High hit-frequency',
      finisherName: 'Ghost 24-Hit Chain Overdrive',
      finisherDesc: 'Blinding rapid-fire straight chain punches ending in double-palm sonic concussion',
      baseMeleeMul: 1.05,

      combos: {
        g: [
          // Hit 1: Pak Sao Straight Lead Punch
          {
            name: 'Pak Sao Straight Lead Punch',
            anim: 'attack',
            arc: 'wingChunPakSao',
            dur: 10,
            hit: 2,
            link: 3,
            cd: 1,
            mul: 1.00,
            reach: 28,
            bh: 22,
            knock: 2.5,
            lunge: 2.0,
            evasion: 1,
            sfx: 'melee',
            kick: 0,
            ab: 0,
            w: [3, 1, 6, 4]
          },
          // Hit 2: Tan Sao Chain Punch
          {
            name: 'Tan Sao Chain Punch',
            anim: 'attack2',
            arc: 'wingChunTanSao',
            dur: 10,
            hit: 2,
            link: 3,
            cd: 1,
            mul: 1.10,
            reach: 28,
            bh: 22,
            knock: 2.8,
            lunge: 2.2,
            evasion: 1,
            sfx: 'melee',
            kick: 0,
            ab: 0,
            w: [3, 1, 6, 4]
          },
          // Hit 3: Biu Jee Piercing Palm
          {
            name: 'Biu Jee Piercing Palm',
            anim: 'attack',
            arc: 'wingChunBiuJee',
            dur: 11,
            hit: 2,
            link: 3,
            cd: 1,
            mul: 1.25,
            reach: 30,
            bh: 24,
            knock: 3.2,
            lunge: 2.4,
            evasion: 1,
            sfx: 'melee2',
            kick: 0,
            ab: 0,
            w: [4, 1, 7, 5]
          },
          // Hit 4: Double Palm Concussion Strike
          {
            name: 'Double Palm Concussion Strike',
            anim: 'spin',
            arc: 'wingChunDoublePalm',
            dur: 14,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.85,
            reach: 34,
            bh: 26,
            knock: 6.8,
            lunge: 3.0,
            evasion: 1,
            sfx: 'melee2',
            kick: 0,
            ab: 0,
            w: [4, 3, 8, 5, 4]
          }
        ],
        a: [
          {
            name: 'Aerial Straight Lead',
            anim: 'airslash',
            arc: 'wingChunPakSao',
            dur: 10,
            hit: 2,
            link: 3,
            cd: 1,
            mul: 1.05,
            reach: 28,
            bh: 24,
            knock: 2.6,
            air: 1,
            sfx: 'melee',
            kick: 0,
            ab: 0
          },
          {
            name: 'Aerial Biu Jee Palm',
            anim: 'airslash',
            arc: 'wingChunBiuJee',
            dur: 10,
            hit: 2,
            link: 3,
            cd: 1,
            mul: 1.20,
            reach: 30,
            bh: 26,
            knock: 3.2,
            air: 1,
            sfx: 'melee',
            kick: 0,
            ab: 0
          },
          {
            name: 'Aerial Palm Shock',
            anim: 'airslash',
            arc: 'wingChunDoublePalm',
            dur: 12,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.45,
            reach: 34,
            bh: 28,
            knock: 5.0,
            air: 1,
            sfx: 'melee2',
            kick: 0,
            ab: 0
          },
          {
            name: 'Centerline Dive Palm',
            anim: 'dive',
            arc: 'slashDive',
            dur: 140,
            hit: 3,
            link: 4,
            cd: 3,
            mul: 1.40,
            reach: 26,
            bh: 36,
            knock: 4.8,
            dive: 1,
            sfx: 'dive',
            kick: 0,
            ab: 0
          }
        ],
        low: {
          name: 'Bong Gerk Low Deflection',
          anim: 'sweep',
          arc: 'slashLow',
          dur: 11,
          hit: 2,
          link: 3,
          cd: 1,
          mul: 1.05,
          reach: 32,
          bh: 18,
          dy: 7,
          knock: 3.5,
          trip: 1,
          sfx: 'sweep',
          kick: 0,
          ab: 0
        },
        iai: {
          name: 'Pak Sao Dash Palm',
          anim: 'iai',
          arc: 'wingChunPakSao',
          dur: 12,
          hit: 2,
          link: 3,
          cd: 1,
          mul: 1.45,
          reach: 44,
          bh: 22,
          knock: 4.8,
          lunge: 5.0,
          stop: 1,
          sfx: 'melee',
          kick: 0,
          ab: 0
        },
        rise: {
          name: 'Rising Palm Deflection',
          anim: 'attack2',
          arc: 'slashUp',
          dur: 11,
          hit: 2,
          link: 3,
          cd: 1,
          mul: 1.15,
          reach: 30,
          bh: 32,
          lift: -5.4,
          upknock: 1,
          air: 1,
          sfx: 'melee2',
          kick: 0,
          ab: 0
        }
      },

      executeFinisher: function (player) {
        flashUi('GHOST 24-HIT CHAIN OVERDRIVE!');
        playSound('special');
        const face = player.face;
        player.vx = face * 3.8;
        const baseDmg = 125 * ((player.stats && player.stats.dmgMul) || 1) * ((player.stats && player.stats.meleeMul) || 1);
        const maxHits = 12;
        let hitCount = 0;

        const hitInterval = setInterval(() => {
          hitCount++;
          if (!player || hitCount > maxHits) {
            clearInterval(hitInterval);
            return;
          }
          playSound('melee');
          damageTargetsInBox(player, {
            x: face > 0 ? player.x : player.x - 55,
            y: player.y - 10,
            w: 65,
            h: player.h + 20
          }, baseDmg / maxHits, { knock: hitCount === maxHits ? 6.5 : 1.2, aoe: true });
          if (hitCount === maxHits) {
            playSound('melee2');
          }
        }, 16);
      }
    },

    // -----------------------------------------------------------------------
    // 5. CAPOEIRA: Afro-Brazilian Martial Art
    // -----------------------------------------------------------------------
    capoeira: {
      id: 'capoeira',
      name: 'CAPOEIRA',
      subtitle: 'Dance of War // Low-Profile Evasion & Acrobatic Momentum',
      perkName: 'Low-Profile Evasion',
      perkDesc: 'Combo hits 3 & 4 and low sweep shrink hurtbox to 8px, evading all high/mid projectiles',
      finisherName: 'Roda da Morte (Windmill Vortex)',
      finisherDesc: 'Centrifugal handstand flare spins that sweep through enemies then launch them skyward',
      baseMeleeMul: 1.10,
      evasionProfileH: 8,

      combos: {
        g: [
          // Hit 1: Martelo Lateral Snap Kick
          {
            name: 'Martelo Lateral Snap Kick',
            anim: 'attack',
            arc: 'capoeiraMartelo',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 1,
            mul: 1.10,
            reach: 34,
            bh: 24,
            knock: 3.2,
            lunge: 2.2,
            sfx: 'sweep',
            kick: 0,
            ab: 0,
            w: [3, 1, 7, 5]
          },
          // Hit 2: Queixada Outside Crescent
          {
            name: 'Queixada Outside Crescent',
            anim: 'attack2',
            arc: 'capoeiraQueixada',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 1,
            mul: 1.20,
            reach: 36,
            bh: 26,
            knock: 3.6,
            lunge: 2.4,
            sfx: 'sweep',
            kick: 0,
            ab: 0,
            w: [3, 1, 7, 5]
          },
          // Hit 3: Meia Lua de Compasso Low Hook
          {
            name: 'Meia Lua de Compasso Low Hook',
            anim: 'attack',
            arc: 'capoeiraMeiaLua',
            dur: 13,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.45,
            reach: 38,
            bh: 22,
            knock: 4.8,
            lunge: 2.8,
            lowProfile: 1,
            sfx: 'sweep',
            kick: 0,
            ab: 0,
            w: [4, 1, 8, 6]
          },
          // Hit 4: Armada Spinning Jump Kick
          {
            name: 'Armada Spinning Jump Kick',
            anim: 'spin',
            arc: 'capoeiraArmada',
            dur: 15,
            hit: 4,
            link: 5,
            cd: 2,
            mul: 2.10,
            reach: 40,
            bh: 28,
            knock: 7.2,
            lunge: 3.4,
            both: 1,
            lowProfile: 1,
            sfx: 'melee4',
            kick: 0,
            ab: 0,
            w: [4, 4, 8, 6, 4]
          }
        ],
        a: [
          {
            name: 'Aerial Martelo Snap',
            anim: 'airslash',
            arc: 'capoeiraMartelo',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 1,
            mul: 1.15,
            reach: 36,
            bh: 26,
            knock: 3.4,
            air: 1,
            sfx: 'sweep',
            kick: 0,
            ab: 0
          },
          {
            name: 'Aerial Queixada Crescent',
            anim: 'airslash',
            arc: 'capoeiraQueixada',
            dur: 12,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.30,
            reach: 38,
            bh: 28,
            knock: 4.0,
            air: 1,
            sfx: 'sweep',
            kick: 0,
            ab: 0
          },
          {
            name: 'Aerial Armada 360',
            anim: 'airslash',
            arc: 'capoeiraArmada',
            dur: 13,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.55,
            reach: 40,
            bh: 30,
            knock: 5.6,
            air: 1,
            sfx: 'melee3',
            kick: 0,
            ab: 0
          },
          {
            name: 'Macaco Inverted Dive',
            anim: 'dive',
            arc: 'slashDive',
            dur: 140,
            hit: 3,
            link: 4,
            cd: 3,
            mul: 1.45,
            reach: 26,
            bh: 38,
            knock: 5.0,
            dive: 1,
            sfx: 'dive',
            kick: 0,
            ab: 0
          }
        ],
        low: {
          name: 'Rasteira Floor Sweep',
          anim: 'sweep',
          arc: 'slashLow',
          dur: 11,
          hit: 3,
          link: 4,
          cd: 1,
          mul: 1.10,
          reach: 38,
          bh: 16,
          dy: 7,
          knock: 4.2,
          trip: 1,
          lowProfile: 1,
          sfx: 'sweep',
          kick: 0,
          ab: 0
        },
        iai: {
          name: 'Ponteira Dash Kick',
          anim: 'iai',
          arc: 'capoeiraMartelo',
          dur: 13,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.50,
          reach: 46,
          bh: 22,
          knock: 5.2,
          lunge: 5.2,
          stop: 2,
          sfx: 'sweep',
          kick: 0,
          ab: 0
        },
        rise: {
          name: 'Au Batido Rising Kick',
          anim: 'attack2',
          arc: 'slashUp',
          dur: 12,
          hit: 3,
          link: 4,
          cd: 2,
          mul: 1.25,
          reach: 34,
          bh: 34,
          lift: -5.6,
          upknock: 1,
          air: 1,
          sfx: 'melee2',
          kick: 0,
          ab: 0
        }
      },

      executeFinisher: function (player) {
        playSound('special');
        const face = player.face;
        player.vx = face * 4.2;
        player.vy = -2.2;
        const baseDmg = 120 * ((player.stats && player.stats.dmgMul) || 1) * ((player.stats && player.stats.meleeMul) || 1);

        for (let spin = 0; spin < 4; spin++) {
          setTimeout(() => {
            if (!player) return;
            playSound('melee2');
            const px = player.x + player.w / 2;
            const py = player.y + player.h / 2;
            damageTargetsInRadius(player, px, py, 85, baseDmg * 0.25, {
              knock: spin === 3 ? 7.5 : 3.5,
              upknock: spin === 3,
              aoe: true
            });
          }, spin * 55);
        }
      }
    },

    // -----------------------------------------------------------------------
    // 6. KENJUTSU: Japanese Way of the Sword
    // -----------------------------------------------------------------------
    kenjutsu: {
      id: 'kenjutsu',
      name: 'KENJUTSU',
      subtitle: 'Way of the Edge // Extended Reach & Critical Mastery',
      perkName: 'Master of the Edge',
      perkDesc: '+15% critical hit strike chance // Extended blade reach // Razor lethality',
      finisherName: 'Kusanagi: Chidori Blade',
      finisherDesc: 'Multi-strike lightning zigzag dash blitz cleanly cutting through targets',
      critBonus: 0.15,
      reachBonus: 6,

      combos: {
        g: [
          // Hit 1: Shunrai Quick-Draw
          {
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
            sfx: 'melee',
            kick: 0,
            ab: 0,
            w: [4, 1, 8, 5]
          },
          // Hit 2: Kesa-Giri Diagonal Cleave
          {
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
            sfx: 'melee',
            kick: 0,
            ab: 0,
            w: [3, 1, 7, 5]
          },
          // Hit 3: Kiri-Age Rising Edge
          {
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
            sfx: 'melee2',
            kick: 0,
            ab: 0,
            w: [4, 2, 8, 6]
          },
          // Hit 4: Senpū-Zan Vacuum Cyclone
          {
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
            sfx: 'melee4',
            kick: 0,
            ab: 0,
            w: [5, 4, 9, 7, 5]
          },
          // Hit 5: Ichimonji Tenkou Ground Splitter
          {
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
            sfx: 'slam',
            kick: 0,
            ab: 0,
            w: [6, 5, 10, 8, 6]
          }
        ],
        a: [
          {
            name: 'Mid-Air Kesa-Giri',
            anim: 'airslash',
            arc: 'slashDown',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 1,
            mul: 1.20,
            reach: 36,
            bh: 28,
            knock: 3.8,
            air: 1,
            sfx: 'melee',
            kick: 0,
            ab: 0
          },
          {
            name: 'Mid-Air Kiri-Age',
            anim: 'airslash',
            arc: 'slashUp',
            dur: 11,
            hit: 3,
            link: 4,
            cd: 1,
            mul: 1.35,
            reach: 38,
            bh: 30,
            knock: 4.4,
            air: 1,
            sfx: 'melee',
            kick: 0,
            ab: 0
          },
          {
            name: 'Airborne Senpū-Zan',
            anim: 'airslash',
            arc: 'slashSpin',
            dur: 13,
            hit: 3,
            link: 4,
            cd: 2,
            mul: 1.60,
            reach: 42,
            bh: 32,
            knock: 6.0,
            air: 1,
            sfx: 'melee3',
            kick: 0,
            ab: 0
          },
          {
            name: 'Raikou Helm Breaker Blade Dive',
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
            sfx: 'dive',
            kick: 0,
            ab: 0
          }
        ],
        low: {
          name: 'Chidori Nagashi Ground Plunge',
          anim: 'sweep',
          arc: 'slashLow',
          dur: 20,
          hit: 4,
          link: 10,
          cd: 2,
          mul: 1.25,
          reach: 52,
          bh: 18,
          dy: 7,
          knock: 4.2,
          trip: 1,
          sfx: 'laser',
          kick: 0,
          ab: 0
        },
        iai: {
          name: 'Shunshin Iaijutsu Flash-Step',
          anim: 'iai',
          arc: 'slashDown',
          dur: 16,
          hit: 2,
          link: 8,
          cd: 2,
          mul: 1.50,
          reach: 56,
          bh: 24,
          knock: 5.5,
          lunge: 6.5,
          stop: 2,
          sfx: 'melee2',
          kick: 0,
          ab: 0
        },
        rise: {
          name: 'Tenkū Hishō Rising Dragon Helix',
          anim: 'attack2',
          arc: 'slashUp',
          dur: 14,
          hit: 3,
          link: 5,
          cd: 2,
          mul: 1.45,
          reach: 36,
          bh: 34,
          lift: -6.5,
          upknock: 1,
          air: 1,
          sfx: 'melee2',
          kick: 0,
          ab: 0
        }
      },

      executeFinisher: function (player) {
        if (NR.katana && typeof NR.katana.executeKusanagiBlade === 'function') {
          NR.katana.executeKusanagiBlade(player);
          return;
        }
        playSound('special');
        const face = player.face;
        player.vx = face * 9.5;
        const px = player.x + player.w / 2;
        const py = player.y + player.h / 2;
        const baseDmg = 160 * ((player.stats && player.stats.dmgMul) || 1) * ((player.stats && player.stats.meleeMul) || 1);

        playSound('sweep');
        damageTargetsInBox(player, {
          x: face > 0 ? player.x : player.x - 120,
          y: player.y - 16,
          w: 130,
          h: player.h + 24
        }, baseDmg, { knock: 8.5, aoe: true });
      }
    }
  };

  // Expose fighting styles globally
  NR.fightingStyles = fightingStyles;

  // =========================================================================
  // 2. COMBAT TARGETING & HIT RESOLUTION HELPERS
  // =========================================================================

  function damageTargetsInBox(player, box, damage, opts = {}) {
    // 1. Story Mode Enemies
    if (NR.game && Array.isArray(NR.game.enemies)) {
      for (let i = 0; i < NR.game.enemies.length; i++) {
        const en = NR.game.enemies[i];
        if (en && !en.dead && !en.spawning) {
          if (NR.util && typeof NR.util.rectsOverlap === 'function' &&
              NR.util.rectsOverlap(box.x, box.y, box.w, box.h, en.x, en.y, en.w, en.h)) {
            let finalDmg = damage;
            if (player.activeStyle && player.activeStyle.id === 'muay_thai' && en.shield > 0) {
              finalDmg *= 1.30;
            }
            en.hurt(finalDmg, player.face, opts);
            if (opts.stun && en.stun !== undefined) {
              en.stun = Math.max(en.stun || 0, opts.stun);
            }
          }
        }
      }
    }

    // 2. Story Mode Boss
    if (NR.game && NR.game.boss && !NR.game.boss.dead) {
      const boss = NR.game.boss;
      if (NR.util && typeof NR.util.rectsOverlap === 'function' &&
          NR.util.rectsOverlap(box.x, box.y, box.w, box.h, boss.x, boss.y, boss.w, boss.h)) {
        let finalDmg = damage * 0.85;
        if (player.activeStyle && player.activeStyle.id === 'muay_thai' && boss.shield > 0) {
          finalDmg *= 1.30;
        }
        boss.hurt(finalDmg, player.face, opts);
      }
    }

    // 3. PvP Opponent
    if (NR.pvpArena && NR.pvpArena.remotePlayer && !NR.pvpArena.remotePlayer.dead) {
      const rp = NR.pvpArena.remotePlayer;
      if (NR.util && typeof NR.util.rectsOverlap === 'function' &&
          NR.util.rectsOverlap(box.x, box.y, box.w, box.h, rp.x, rp.y, rp.w, rp.h)) {
        let finalDmg = damage;
        if (player.activeStyle && player.activeStyle.id === 'muay_thai' && rp.shield > 0) {
          finalDmg *= 1.30;
        }
        rp.hurt(finalDmg, player.face);
        if (typeof NR.pvpArena.sendNetworkMessage === 'function') {
          NR.pvpArena.sendNetworkMessage({
            type: 'action',
            action: 'hit',
            dmg: Math.round(finalDmg),
            dir: player.face
          });
        }
      }
    }
  }

  function damageTargetsInRadius(player, cx, cy, radius, damage, opts = {}) {
    // 1. Story Enemies
    if (NR.game && Array.isArray(NR.game.enemies)) {
      for (let i = 0; i < NR.game.enemies.length; i++) {
        const en = NR.game.enemies[i];
        if (en && !en.dead && !en.spawning) {
          const ex = en.x + en.w / 2;
          const ey = en.y + en.h / 2;
          const dist = Math.hypot(cx - ex, cy - ey);
          if (dist <= radius) {
            let finalDmg = damage * (1 - (dist / radius) * 0.35);
            if (player.activeStyle && player.activeStyle.id === 'muay_thai' && en.shield > 0) {
              finalDmg *= 1.30;
            }
            en.hurt(finalDmg, ex < cx ? -1 : 1, opts);
            if (opts.upknock && en.vy !== undefined) {
              en.vy = -6.0;
            }
          }
        }
      }
    }

    // 2. Story Boss
    if (NR.game && NR.game.boss && !NR.game.boss.dead) {
      const boss = NR.game.boss;
      const bx = boss.x + boss.w / 2;
      const by = boss.y + boss.h / 2;
      const dist = Math.hypot(cx - bx, cy - by);
      if (dist <= radius + 30) {
        let finalDmg = damage * 0.75;
        if (player.activeStyle && player.activeStyle.id === 'muay_thai' && boss.shield > 0) {
          finalDmg *= 1.30;
        }
        boss.hurt(finalDmg, bx < cx ? -1 : 1, opts);
      }
    }

    // 3. PvP Opponent
    if (NR.pvpArena && NR.pvpArena.remotePlayer && !NR.pvpArena.remotePlayer.dead) {
      const rp = NR.pvpArena.remotePlayer;
      const rx = rp.x + rp.w / 2;
      const ry = rp.y + rp.h / 2;
      const dist = Math.hypot(cx - rx, cy - ry);
      if (dist <= radius) {
        let finalDmg = damage * (1 - (dist / radius) * 0.3);
        if (player.activeStyle && player.activeStyle.id === 'muay_thai' && rp.shield > 0) {
          finalDmg *= 1.30;
        }
        rp.hurt(finalDmg, rx < cx ? -1 : 1);
        if (opts.upknock && rp.vy !== undefined) {
          rp.vy = -5.5;
        }
        if (typeof NR.pvpArena.sendNetworkMessage === 'function') {
          NR.pvpArena.sendNetworkMessage({
            type: 'action',
            action: 'hit',
            dmg: Math.round(finalDmg),
            dir: rx < cx ? -1 : 1
          });
        }
      }
    }
  }

  function pullAndDamageTargets(player, cx, cy, radius, damage, pullStrength) {
    // 1. Story Enemies
    if (NR.game && Array.isArray(NR.game.enemies)) {
      for (let i = 0; i < NR.game.enemies.length; i++) {
        const en = NR.game.enemies[i];
        if (en && !en.dead && !en.spawning) {
          const ex = en.x + en.w / 2;
          const ey = en.y + en.h / 2;
          const dist = Math.hypot(cx - ex, cy - ey);
          if (dist <= radius) {
            const angle = Math.atan2(cy - ey, cx - ex);
            en.x += Math.cos(angle) * pullStrength;
            en.y += Math.sin(angle) * (pullStrength * 0.5);
            en.hurt(damage, ex < cx ? -1 : 1, { knock: 1.5, aoe: true });
          }
        }
      }
    }

    // 2. PvP Opponent
    if (NR.pvpArena && NR.pvpArena.remotePlayer && !NR.pvpArena.remotePlayer.dead) {
      const rp = NR.pvpArena.remotePlayer;
      const rx = rp.x + rp.w / 2;
      const ry = rp.y + rp.h / 2;
      const dist = Math.hypot(cx - rx, cy - ry);
      if (dist <= radius) {
        const angle = Math.atan2(cy - ry, cx - rx);
        rp.targetX = (rp.targetX || rp.x) + Math.cos(angle) * pullStrength;
        rp.targetY = (rp.targetY || rp.y) + Math.sin(angle) * (pullStrength * 0.5);
        rp.hurt(damage, rx < cx ? -1 : 1);
      }
    }
  }

  // =========================================================================
  // 3. HOOK PLAYER COMBAT METHODS
  // =========================================================================

  function hookPlayerCombat(PlayerClass) {
    if (!PlayerClass || PlayerClass.__martialArtsHooked) return;
    PlayerClass.__martialArtsHooked = true;

    const origStartAttack = PlayerClass.prototype.startAttack;
    const origMelee = PlayerClass.prototype.melee;
    const origSpecial = PlayerClass.prototype.special;
    const origHurt = PlayerClass.prototype.hurt;
    const origProjectileHurtbox = PlayerClass.prototype.projectileHurtbox;
    const origUpdate = PlayerClass.prototype.update;

    // 1. Update: Instant Dodge-Cancel & Jump-Cancel + Micro-Movement + Input Buffer
    PlayerClass.prototype.update = function () {
      // Maintain input buffer tolerance (mbuf = 14 frames)
      if (NR.input && typeof NR.input.hit === 'function' && NR.input.hit('melee')) {
        this.mbuf = 14;
      }

      // Combat cancel windows & micro-movement during attacks
      if (this.state === 'attack' && this.atk) {
        const inp = NR.input;
        const hitThreshold = this.atk.hit || 2;
        const canCancel = (this.hitDone || this.at >= hitThreshold);

        // Instant Dodge-Cancel (S / down key) right after hit frame
        if (canCancel && inp && typeof inp.hit === 'function' && (inp.hit('down') || inp.hit('dodge'))) {
          this.state = 'dodge';
          this.dodgeT = 16;
          this.dodgeCd = 10;
          this.iframe = Math.max(this.iframe || 0, 18);
          this.vy = Math.min(this.vy, -1.4);
          this.vx = this.face * 4.2;
          this.at = 0;
          this.atk = null;
          this.hitDone = false;
          this._framesSinceDodge = 0;
          this._lastDodgeTime = Date.now();
          playSound('dodge');
        }
        // Instant Jump-Cancel (W / jump key) right after hit frame
        else if (canCancel && inp && typeof inp.hit === 'function' && (inp.hit('jump') || inp.hit('up'))) {
          this.state = 'jump';
          this.vy = -5.4;
          this.jumps = this.onGround ? 1 : 2;
          this.onGround = false;
          this.coyote = 0;
          this.buf = 0;
          this._jumpCanceled = true;
          this.at = 0;
          this.atk = null;
          this.hitDone = false;
          playSound('jump');
        }
        // Directional drift & micro-movement: do not lock horizontal movement
        else if (inp && typeof inp.axis === 'function') {
          const axis = inp.axis();
          if (axis) {
            this.vx += axis * (this.onGround ? 0.22 : 0.28);
            const maxSpd = 3.2 * ((this.stats && this.stats.speedMul) || 1.0);
            this.vx = Math.max(-maxSpd, Math.min(maxSpd, this.vx));
          }
        }
      }

      if (origUpdate) return origUpdate.apply(this, arguments);
    };

    // 2. Start Attack: Dispatches combo step according to active fighting style
    PlayerClass.prototype.startAttack = function () {
      const customData = this.custom || (NR.custom && NR.custom.data) || {};
      const styleId = customData.fightingStyle || 'muay_thai';
      const style = fightingStyles[styleId] || fightingStyles.muay_thai;
      this.activeStyle = style;

      const isAir = !this.onGround;
      const table = isAir ? style.combos.a : style.combos.g;
      let i = this.combo || 0;
      let atk = null;

      if (i >= table.length) i = 0;

      const isDownPressed = (NR.input && typeof NR.input.down === 'function' && NR.input.down('down')) || false;

      if (this.iaiT > 0 && (this.gRoll || !isDownPressed)) {
        atk = style.combos.iai;
      } else if (isAir && isDownPressed) {
        i = table.length - 1; // dive attack
      } else if (isDownPressed) {
        atk = style.combos.low;
      } else if (isAir && i === 0 && this.vy < -1.2) {
        atk = style.combos.rise;
      }

      atk = atk || table[i];
      this.iaiT = 0;
      this.atk = atk;
      this.combo = atk.next != null ? atk.next : (i + 1) % table.length;
      this.comboT = atk.dur + 40;
      this.state = 'attack';
      this.at = 0;
      this.hitDone = false;
      this.mbuf = 0;
      this.mcd = atk.cd || 2;

      // Handle style specific links (Taekwondo fast link)
      if (style.id === 'taekwondo' && atk.link > 4) {
        atk.link = Math.max(3, atk.link - 1);
      }

      // Preserve Momentum & Forward Lunging: Blend velocity rather than zeroing out
      const forwardPush = this.face * (atk.lunge || 2.2);
      if (Math.sign(this.vx) === Math.sign(this.face)) {
        this.vx = this.face * Math.max(Math.abs(this.vx) * 0.88, Math.abs(forwardPush));
      } else {
        this.vx = this.vx * 0.35 + forwardPush * 0.65;
      }

      if (atk.lift) this.vy = atk.lift;
      if (atk.dive) {
        this.vx = this.face * Math.max(Math.abs(this.vx) * 0.6, 2.0);
        this.vy = -1.6;
      }

      // Broadcast melee action in PvP
      if (NR.pvpArena && typeof NR.pvpArena.sendNetworkMessage === 'function') {
        NR.pvpArena.sendNetworkMessage({
          type: 'action',
          action: 'melee',
          fightingStyle: style.id,
          comboStep: i,
          atkName: atk.name
        });
      }
    };

    // 3. Melee Hit: Applies damage, reach, perks, and PvP opponent collisions without noisy screen flashes/shakes
    PlayerClass.prototype.melee = function (atk) {
      const style = this.activeStyle || fightingStyles.muay_thai;
      atk = atk || (style.combos && style.combos.g && style.combos.g[0]) || {};

      // Style Passive Perks calculations
      let reach = atk.reach || 28;
      if (style.id === 'taekwondo') {
        reach = Math.max(reach, 38);
      }
      reach += ((this.stats && this.stats.bladeReach) || 0);

      // Play designated style sound
      playSound(atk.sfx || 'melee');

      // Suppress screen flashes (NR.post.hit), chromatic aberration (NR.post.aberr), and camera shake (NR.cam.kick) during melee
      const origPostHit = NR.post && NR.post.hit;
      const origCamKick = NR.cam && NR.cam.kick;
      if (NR.post) {
        NR.post.hit = () => {};
        NR.post.aberr = 0;
        NR.post.flash = 0;
      }
      if (NR.cam) NR.cam.kick = () => {};

      try {
        origMelee.call(this, atk);
      } finally {
        if (NR.post) {
          NR.post.hit = origPostHit;
          NR.post.aberr = 0;
          NR.post.flash = 0;
        }
        if (NR.cam) NR.cam.kick = origCamKick;
      }

      // PvP Arena direct collision resolution
      if (NR.pvpArena && NR.pvpArena.remotePlayer && !NR.pvpArena.remotePlayer.dead) {
        const rp = NR.pvpArena.remotePlayer;
        if (rp.iframe <= 0) {
          const attackBox = {
            x: this.face > 0 ? this.x : this.x - reach,
            y: this.y - 4,
            w: reach + this.w,
            h: this.h + 8
          };

          if (NR.util && typeof NR.util.rectsOverlap === 'function' &&
              NR.util.rectsOverlap(attackBox.x, attackBox.y, attackBox.w, attackBox.h, rp.x, rp.y, rp.w, rp.h)) {
            let dmg = Math.round((28 * (atk.mul || 1)) * ((this.stats && this.stats.meleeMul) || 1));

            // Muay Thai Shield Breaker passive
            if (style.id === 'muay_thai') {
              dmg = Math.round(dmg * 1.15);
              if (rp.shield > 0) {
                dmg = Math.round(dmg * 1.30);
              }
            } else if (style.id === 'karate') {
              dmg = Math.round(dmg * 1.30);
            }

            const knock = (style.id === 'karate' && atk.big) ? 8.5 : (atk.knock || 4.0);
            rp.hurt(dmg, this.face);

            if (NR.pvpArena && typeof NR.pvpArena.sendNetworkMessage === 'function') {
              NR.pvpArena.sendNetworkMessage({
                type: 'action',
                action: 'hit',
                dmg: dmg,
                dir: this.face
              });
            }
          }
        }
      }
    };

    // 4. Hurt: Centerline Evasive Flow (Wing Chun) and Super-Armor (Karate)
    PlayerClass.prototype.hurt = function (dmg, dir, opts) {
      const style = this.activeStyle || (this.custom && fightingStyles[this.custom.fightingStyle]);

      // Wing Chun Perk: Centerline Evasive Flow (First 3 frames of attack slip through strikes)
      if (style && style.id === 'wing_chun' && this.state === 'attack' && this.at <= 3) {
        playSound('whoosh');
        if (NR.fx && typeof NR.fx.num === 'function') {
          try { NR.fx.num(this.x + this.w / 2, this.y - 8, 'EVADE', '#00f0ff', false); } catch (e) {}
        }
        return false; // Evasive slip through damage!
      }

      // Karate Perk: Super-Armor Focus (Cannot be staggered/interrupted during attack startup)
      if (style && style.id === 'karate' && this.state === 'attack' && this.at < (this.atk ? this.atk.hit : 5)) {
        dmg = Math.max(1, Math.round(dmg));
        if (this.shield > 0) {
          const absorb = Math.min(this.shield, dmg);
          this.shield -= absorb;
          dmg -= absorb;
          playSound('block');
        }
        if (dmg > 0) {
          this.hp -= dmg;
          if (NR.fx && typeof NR.fx.num === 'function' && NR.pal) {
            NR.fx.num(this.x + this.w / 2, this.y - 2, dmg, NR.pal.ylL || '#ffcc00', true);
          }
          if (this.hp <= 0) this.die();
        }
        this.iframe = Math.max(this.iframe || 0, 25);
        return true;
      }

      return origHurt.call(this, dmg, dir, opts);
    };

    // 5. Projectile Hurtbox: Capoeira Low-Profile Evasion
    PlayerClass.prototype.projectileHurtbox = function () {
      const style = this.activeStyle || (this.custom && fightingStyles[this.custom.fightingStyle]);

      // Capoeira Perk: Low-Profile Evasion on combo hits 3 & 4 or low sweep
      if (style && style.id === 'capoeira' && this.state === 'attack') {
        if (this.combo >= 2 || (this.atk && this.atk.lowProfile) || this.atk === style.combos.low) {
          return { x: this.x, y: this.y + this.h - 8, w: this.w, h: 8 };
        }
      }

      return origProjectileHurtbox.call(this);
    };

    // 6. Special: Executes Signature L-Key Ultimate Finisher
    PlayerClass.prototype.special = function () {
      if (this.energy < 50) {
        playSound('locked');
        flashUi('NEED 50 ENERGY');
        return;
      }

      this.energy -= 50;

      const customData = this.custom || (NR.custom && NR.custom.data) || {};
      const styleId = customData.fightingStyle || 'muay_thai';
      const style = fightingStyles[styleId] || fightingStyles.muay_thai;
      this.activeStyle = style;

      // Execute signature finisher
      if (typeof style.executeFinisher === 'function') {
        style.executeFinisher(this);
      } else {
        origSpecial.call(this);
      }

      // Broadcast Special Action in PvP
      if (NR.pvpArena && typeof NR.pvpArena.sendNetworkMessage === 'function') {
        NR.pvpArena.sendNetworkMessage({
          type: 'action',
          action: 'special',
          fightingStyle: style.id,
          finisherName: style.finisherName
        });
      }
    };
  }

  // Hook Player when ready
  if (NR.Player) {
    hookPlayerCombat(NR.Player);
  }

  // Poll hook in case NR.Player is assigned subsequently
  const interval = setInterval(() => {
    if (NR.Player) {
      hookPlayerCombat(NR.Player);
      clearInterval(interval);
    }
  }, 20);

})();
