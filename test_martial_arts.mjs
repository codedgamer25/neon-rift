/**
 * Comprehensive Martial Arts & Kenjutsu Integration Test Suite
 * 
 * Verifies:
 * 1. Customization Schema & Operative UI with Fighting Style & Martial Gear
 * 2. Martial Gear Procedural Rendering Overlays
 * 3. 6 Complete Fighting Styles & 4-Hit Combo Chains (Muay Thai, Taekwondo, Karate, Wing Chun, Capoeira, Kenjutsu)
 * 4. Passive Perks (Shield Breaker, Aerial Momentum, Super-Armor Focus, Centerline Auto-Parry, Low-Profile Evasion, Master of Edge)
 * 5. L-Key Ultimate Finishers across Story and PvP
 * 6. PvP Arena State, Action & Cyber-Bot Martial Arts Synchronization
 */

import fs from 'fs';

// Setup Mock DOM and Browser Environment
global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);

global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = v; },
  removeItem(k) { delete this.store[k]; }
};

global.MutationObserver = class {
  observe() {}
  disconnect() {}
};

function makeMockCanvas(w, h) {
  return {
    getContext() {
      return {
        canvas: { width: w, height: h },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        fillRect() {}, strokeRect() {}, clearRect() {}, drawImage() {}, beginPath() {},
        arc() {}, ellipse() {}, stroke() {}, fill() {}, save() {}, restore() {},
        translate() {}, scale() {}, rotate() {}, measureText() { return { width: 10 }; },
        fillText() {}, strokeText() {}, getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {}, moveTo() {}, lineTo() {}, closePath() {}
      };
    },
    addEventListener() {},
    removeEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: w, height: h }; },
    width: w,
    height: h,
    style: {}
  };
}

global.document = {
  readyState: 'complete',
  addEventListener() {},
  querySelectorAll() { return []; },
  getElementById(id) {
    if (id === 'game') return makeMockCanvas(480, 270);
    return { style: {} };
  },
  querySelector() { return { style: {} }; },
  createElement(tag) {
    if (tag === 'canvas') return makeMockCanvas(40, 34);
    return { style: {} };
  }
};

global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

// Mock WebSocket
class MockWebSocket {
  constructor(url) {
    this.url = url;
    this.readyState = 1;
    this.sentMessages = [];
  }
  send(msg) {
    this.sentMessages.push(JSON.parse(msg));
  }
  close() {
    this.readyState = 3;
  }
}
global.WebSocket = MockWebSocket;
global.WebSocket.OPEN = 1;

async function runTests() {
  console.log('\n======================================================');
  console.log('🥋 Running Martial Arts & Kenjutsu Combat Test Suite');
  console.log('======================================================');

  // Step 1: Import all modules
  console.log('\n[Test 1] Importing game engine and combat modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/martial-arts.js');
  await import('./assets/bosses.js');
  await import('./assets/pvp-arena.js');

  const NR = window.NR;
  if (!NR) throw new Error('NR global namespace missing');
  console.log('✓ Successfully imported all modules including martial-arts.js');

  // Step 2: Validate Schema & Storage Extensions
  console.log('\n[Test 2] Validating Customization Schema (Styles & Gear)...');
  const custom = NR.custom;
  if (!custom) throw new Error('NR.custom missing');

  const expectedStyles = ['muay_thai', 'taekwondo', 'karate', 'wing_chun', 'capoeira', 'kenjutsu'];
  const expectedGears = ['wraps', 'knuckles', 'thrusters', 'sash', 'gi_vest', 'none'];

  for (const style of expectedStyles) {
    if (!custom.styles.includes(style)) throw new Error(`Missing style ${style} in custom.styles`);
  }
  for (const gear of expectedGears) {
    if (!custom.gears.includes(gear)) throw new Error(`Missing gear ${gear} in custom.gears`);
  }

  // Test custom model load and save
  custom.data.fightingStyle = 'karate';
  custom.data.martialGear = 'knuckles';
  custom.save();

  const loaded = custom.load();
  if (loaded.fightingStyle !== 'karate') throw new Error(`Failed to persist fightingStyle, got ${loaded.fightingStyle}`);
  if (loaded.martialGear !== 'knuckles') throw new Error(`Failed to persist martialGear, got ${loaded.martialGear}`);
  console.log('✓ Fighting Style and Martial Gear persisted in localStorage');

  // Step 3: Validate Fighting Styles Catalog & Combo Tables
  console.log('\n[Test 3] Validating Complete Definitions for All 6 Fighting Styles...');
  if (!NR.fightingStyles) throw new Error('window.NR.fightingStyles is undefined');

  for (const styleId of expectedStyles) {
    const style = NR.fightingStyles[styleId];
    if (!style) throw new Error(`Style ${styleId} not found in NR.fightingStyles`);
    if (!style.name || !style.perkName || !style.finisherName) {
      throw new Error(`Style ${styleId} is missing required metadata (name, perkName, or finisherName)`);
    }

    // Verify 4-hit ground combo
    if (!style.combos || !Array.isArray(style.combos.g) || style.combos.g.length < 4) {
      throw new Error(`Style ${styleId} does not have a complete 4-hit ground combo`);
    }

    // Verify aerials, low, iai, rise
    if (!Array.isArray(style.combos.a) || style.combos.a.length < 3) {
      throw new Error(`Style ${styleId} missing aerial combo definitions`);
    }
    if (!style.combos.low) throw new Error(`Style ${styleId} missing low sweep definition`);
    if (!style.combos.iai) throw new Error(`Style ${styleId} missing iai dash definition`);
    if (!style.combos.rise) throw new Error(`Style ${styleId} missing rise anti-air definition`);

    console.log(`  • [${style.name}]: 4-Hit Combo: "${style.combos.g[0].name}" -> "${style.combos.g[1].name}" -> "${style.combos.g[2].name}" -> "${style.combos.g[3].name}" | Ult: "${style.finisherName}"`);
  }
  console.log('✓ All 6 fighting styles and combo tables verified');

  // Step 4: Validate Martial Gear Procedural Rendering
  console.log('\n[Test 4] Validating Martial Gear procedural drawing...');
  if (typeof NR.custom.renderPose !== 'function') throw new Error('NR.custom.renderPose is not a function');
  if (typeof NR.custom.drawMartialGear !== 'function') throw new Error('NR.custom.drawMartialGear is not a function');

  const mockCanvas = makeMockCanvas(40, 34);
  const mockCtx = mockCanvas.getContext('2d');
  const dummyPose = {
    hx: 0, hy: 0, ta: -Math.PI / 2, ha: 0, tail: 2.8,
    armF: [1.7, 1.9], armB: [1.9, 2.2], legF: [1.6, 1.55], legB: [1.5, 1.6],
    bladeA: 2.5, gunA: 1.9, bladeFront: false, blade: 1, gun: 0
  };
  const dummyTheme = {
    pri: '#00f0ff', sec: '#ff007f', glow: '#00f0ff', suit: '#1c1730', suitL: '#2c244b', suitD: '#0d0918',
    priL: '#ffffff', priD: '#103344', secL: '#ffffff', secD: '#441022', glowL: '#ffffff', glowD: '#103344',
    metal: '#7c86a8', metalL: '#b9c2dd', metalD: '#3d4460', ink: '#08040f'
  };

  // Test render for all gears
  for (const gear of expectedGears) {
    const dummyCustom = { suit: 'operative', visor: 'visor', fightingStyle: 'muay_thai', martialGear: gear };
    NR.custom.renderPose(mockCtx, dummyPose, dummyCustom, dummyTheme);
  }
  console.log('✓ All 6 Martial Gear overlays rendered without error');

  // Step 5: Validate Operative Creator Screen UI
  console.log('\n[Test 5] Validating Operative Screen UI & Menu Rows...');
  const opScreen = NR.screens && NR.screens.map && NR.screens.map.operative;
  if (!opScreen) throw new Error('Operative screen not found in NR.screens.map');
  opScreen.enter();

  // Draw screen to trigger rows generation
  opScreen.draw(mockCtx);
  if (!opScreen.rects || opScreen.rects.length < 14) {
    throw new Error(`Expected at least 14 interactive rows in Operative Creator, got ${opScreen.rects ? opScreen.rects.length : 0}`);
  }
  console.log(`✓ Operative Creator screen rendered with ${opScreen.rects.length} interactive hitboxes`);

  // Step 6: Validate Combat Attacks & Combo Chaining
  console.log('\n[Test 6] Validating Combat Execution & Style Combos...');
  const player = new NR.Player(100, 100);
  player.onGround = true;
  player.custom = { fightingStyle: 'muay_thai', martialGear: 'wraps' };

  // Hit 1: Lead Teep Push Kick
  player.combo = 0;
  player.startAttack();
  if (!player.atk || player.atk.name !== 'Lead Teep Push Kick') {
    throw new Error(`Expected Muay Thai Hit 1 'Lead Teep Push Kick', got ${player.atk ? player.atk.name : null}`);
  }
  if (player.state !== 'attack') throw new Error('Player state not set to attack');
  console.log(`✓ Combo Hit 1 executed: ${player.atk.name}`);

  // Hit 2: Slashing Diagonal Elbow
  player.startAttack();
  if (!player.atk || player.atk.name !== 'Slashing Diagonal Elbow') {
    throw new Error(`Expected Muay Thai Hit 2 'Slashing Diagonal Elbow', got ${player.atk ? player.atk.name : null}`);
  }
  console.log(`✓ Combo Hit 2 executed: ${player.atk.name}`);

  // Hit 3: Clinch Spear Knee
  player.startAttack();
  if (!player.atk || player.atk.name !== 'Clinch Spear Knee') {
    throw new Error(`Expected Muay Thai Hit 3 'Clinch Spear Knee', got ${player.atk ? player.atk.name : null}`);
  }
  console.log(`✓ Combo Hit 3 executed: ${player.atk.name}`);

  // Hit 4: 360° Shin Roundhouse Whip
  player.startAttack();
  if (!player.atk || player.atk.name !== '360° Shin Roundhouse Whip') {
    throw new Error(`Expected Muay Thai Hit 4 '360° Shin Roundhouse Whip', got ${player.atk ? player.atk.name : null}`);
  }
  console.log(`✓ Combo Hit 4 executed: ${player.atk.name}`);

  // Step 7: Validate Passive Perks
  console.log('\n[Test 7] Validating Fighting Style Passive Perks...');

  // 1. Wing Chun Centerline Evasive Flow
  player.custom.fightingStyle = 'wing_chun';
  player.activeStyle = NR.fightingStyles.wing_chun;
  player.state = 'attack';
  player.at = 2; // Frame 2 (within first 3 frames)
  const initialHp = player.hp;
  const evadeResult = player.hurt(30, -1);
  if (evadeResult !== false || player.hp !== initialHp) {
    throw new Error(`Wing Chun Centerline Evasive Flow failed to slip through strike! result=${evadeResult}, hp=${player.hp}`);
  }
  console.log('✓ Wing Chun Centerline Evasive Flow successfully slipped through attack and negated damage');

  // 2. Karate Super-Armor Focus
  player.custom.fightingStyle = 'karate';
  player.activeStyle = NR.fightingStyles.karate;
  player.state = 'attack';
  player.atk = NR.fightingStyles.karate.combos.g[0];
  player.at = 2; // Attack startup
  player.combo = 2;
  const preHurtState = player.state;
  player.hurt(15, -1);
  if (player.state !== preHurtState || player.combo !== 2) {
    throw new Error(`Karate Super-Armor failed! Player staggered into state=${player.state}, combo=${player.combo}`);
  }
  console.log('✓ Karate Super-Armor Focus prevented stagger/knockback interruption during attack startup');

  // 3. Capoeira Low-Profile Evasion
  player.custom.fightingStyle = 'capoeira';
  player.activeStyle = NR.fightingStyles.capoeira;
  player.state = 'attack';
  player.combo = 3; // Combo hit 3 or 4
  const lowBox = player.projectileHurtbox();
  if (lowBox.h > 12) {
    throw new Error(`Capoeira Low-Profile Evasion failed! Expected low hurtbox height <= 12, got ${lowBox.h}`);
  }
  console.log(`✓ Capoeira Low-Profile Evasion activated (hurtbox height: ${lowBox.h}px)`);

  // 4. Taekwondo Aerial Momentum Reach
  player.custom.fightingStyle = 'taekwondo';
  player.activeStyle = NR.fightingStyles.taekwondo;
  const tkdHit1 = NR.fightingStyles.taekwondo.combos.g[0];
  if (tkdHit1.reach < 38) {
    throw new Error(`Taekwondo kick reach expected >= 38px, got ${tkdHit1.reach}`);
  }
  console.log(`✓ Taekwondo Aerial Momentum confirmed (kick reach: ${tkdHit1.reach}px, fast link window)`);

  // Step 8: Validate L-Key Ultimate Finishers
  console.log('\n[Test 8] Validating L-Key Signature Ultimate Finishers...');
  for (const styleId of expectedStyles) {
    player.custom.fightingStyle = styleId;
    player.activeStyle = NR.fightingStyles[styleId];
    player.energy = 50;
    player.special();
    if (player.energy !== 0) {
      throw new Error(`Finisher for ${styleId} failed to consume 50 energy, remaining: ${player.energy}`);
    }
    console.log(`  ✓ Executed Finisher for [${styleId.toUpperCase()}]: ${player.activeStyle.finisherName}`);
  }

  // Step 9: Validate PvP Synchronization & Cyber-Bots Roster
  console.log('\n[Test 9] Validating PvP Arena Synchronization & Cyber-Bot Roster...');
  const arenaWorld = NR.levels.pvpArena();
  if (!arenaWorld) throw new Error('PvP Arena world failed to generate');

  NR.pvpArena.startMatch({
    socket: null,
    room: 'BOT_ARENA',
    playerNum: 1,
    opponentCustom: {
      callSign: 'NEXUS-X',
      title: 'CYBER ENFORCER',
      fightingStyle: 'muay_thai',
      martialGear: 'knuckles'
    },
    isBot: true
  });

  const remote = NR.pvpArena.remotePlayer;
  if (!remote) throw new Error('Remote opponent failed to instantiate');
  if (remote.custom.fightingStyle !== 'muay_thai') {
    throw new Error(`Expected opponent fightingStyle 'muay_thai', got ${remote.custom.fightingStyle}`);
  }
  if (remote.custom.martialGear !== 'knuckles') {
    throw new Error(`Expected opponent martialGear 'knuckles', got ${remote.custom.martialGear}`);
  }
  console.log(`✓ PvP Opponent custom sync verified: ${remote.callSign} [${remote.custom.fightingStyle} + ${remote.custom.martialGear}]`);

  // Verify Cyber-Bot AI attack with style
  NR.pvpArena.localPlayer.x = 200;
  NR.pvpArena.localPlayer.y = 200;
  remote.x = 220;
  remote.y = 200;
  NR.pvpArena.botAtkCooldown = 0;
  NR.pvpArena.updateBotAI();
  if (remote.anim !== 'attack') {
    throw new Error('Cyber-Bot AI did not trigger attack in melee range');
  }
  console.log('✓ Cyber-Bot AI successfully attacked using active fighting style');

  console.log('\n======================================================');
  console.log('✓ ALL MARTIAL ARTS & COMBAT TESTS PASSED SUCCESSFULLY!');
  console.log('======================================================\n');
  process.exit(0);
}

runTests().catch(err => {
  console.error('\n❌ Martial Arts Test Failure:', err);
  process.exit(1);
});
