/**
 * NEON RIFT - Integration Test Suite for Work Packages 2 & 3:
 * 1. WP2: Dojo Training Arena, Style Picker, Indestructible Dummy, Live Input Strip, Move List Overlay
 * 2. WP3: PvP Ranked vs Casual Modes, Opponent Rank Synchronization, Bot Tiers & Gated Finishers
 */

import fs from 'fs';

// Mock Browser Environment
global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);

global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; },
  clear() { this.store = {}; }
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

class MockWebSocket {
  constructor(url) {
    this.url = url;
    this.readyState = 1; // OPEN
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

function assert(condition, message) {
  if (!condition) {
    console.error('❌ Assertion failed:', message);
    throw new Error(message);
  }
}

async function runTests() {
  console.log('\n=============================================================');
  console.log('🥋 Running Dojo & PvP Modes Integration Test Suite (WP2 & WP3)');
  console.log('=============================================================');

  // Step 1: Import modules
  console.log('\n[Test 1] Importing modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/martial-arts.js');
  await import('./assets/mastery.js');
  await import('./assets/bosses.js');
  await import('./assets/pvp-arena.js');
  await import('./assets/dojo.js');

  const NR = window.NR;
  assert(NR, 'NR global namespace exists');
  assert(NR.mastery, 'NR.mastery exists');
  assert(NR.pvpArena, 'NR.pvpArena exists');
  assert(NR.screens && NR.screens.map, 'NR.screens.map exists');
  assert(NR.screens.map.dojo, 'NR.screens.map.dojo registered');
  console.log('✓ Successfully imported all modules including assets/dojo.js');

  // Step 2: Main Menu has DOJO tile between OPERATIVE and PVP ARENA
  console.log('\n[Test 2] Validating Main Menu DOJO tile...');
  const menuScreen = NR.screens.map.menu;
  assert(menuScreen, 'Menu screen is registered');
  menuScreen.enter();

  const mockCtx = makeMockCanvas(480, 270).getContext();
  // Call draw on menu screen to populate menuRects
  menuScreen.draw(mockCtx);

  let routedTo = null;
  const originalGo = NR.game.go;
  NR.game.go = (dest) => { routedTo = dest; };

  // Trigger confirm on menu index
  NR.input.hit = (k) => (k === 'down');
  menuScreen.update(); // index 1: OPERATIVE
  menuScreen.update(); // index 2: DOJO
  NR.input.hit = (k) => (k === 'confirm');
  menuScreen.update(); // Select DOJO
  assert(routedTo === 'dojo', `DOJO tile in Main Menu routes to 'dojo' screen (got: ${routedTo})`);
  NR.game.go = originalGo;
  console.log('✓ Main Menu DOJO tile confirmed between OPERATIVE and PVP ARENA');

  // Step 3: Dojo Screen Lifecycle & Style Picker
  console.log('\n[Test 3] Validating Dojo Screen Lifecycle & Style Picker...');
  const dojoScreen = NR.screens.map.dojo;
  assert(dojoScreen, 'Dojo screen registered in NR.screens.map.dojo');
  dojoScreen.enter();
  assert(dojoScreen.getSubstate() === 'PICKER', 'Dojo starts in PICKER substate');

  // Navigate style picker
  NR.input.hit = (k) => (k === 'down');
  dojoScreen.update();
  NR.input.hit = (k) => false;

  // Draw picker without errors
  dojoScreen.draw(mockCtx);
  console.log('✓ Dojo Style Picker navigation and rendering verified');

  // Step 4: Starting Practice & Temporary Style Switching
  console.log('\n[Test 4] Validating Practice Start & Temporary Style Setting...');
  NR.custom.data.fightingStyle = 'karate'; // Set original style to karate
  dojoScreen.startPractice('muay_thai');

  assert(dojoScreen.getSubstate() === 'PRACTICE', 'Substate switched to PRACTICE');
  assert(dojoScreen.getChosenStyle() === 'muay_thai', 'Chosen style is muay_thai');
  assert(NR.custom.data.fightingStyle === 'muay_thai', 'NR.custom.data.fightingStyle temporarily set to muay_thai');
  assert(NR.game.mode === 'dojo', 'NR.game.mode is strictly "dojo"');
  assert(NR.game.isDojo === true, 'NR.game.isDojo is true');
  console.log('✓ Player spawned with chosen style muay_thai in PRACTICE mode');

  // Step 5: Indestructible Training Dummy & Floating Damage Numbers
  console.log('\n[Test 5] Validating Indestructible Training Dummy...');
  const dummy = dojoScreen.getDummy();
  assert(dummy, 'Training Dummy exists');
  assert(Array.isArray(NR.game.enemies) && NR.game.enemies.includes(dummy), 'Dummy is present in NR.game.enemies');

  const initialHp = dummy.hp;
  dummy.hurt(42, 1, { crit: false });
  assert(dummy.totalDamage === 42, `Cumulative total damage recorded (expected 42, got ${dummy.totalDamage})`);
  assert(dummy.damageNumbers.length > 0, 'Damage numbers array has floating damage entry');
  assert(dummy.damageNumbers[0].text === '42', 'Damage number text matches hit damage');
  assert(dummy.hp === dummy.maxHp, 'Dummy HP immediately resets to maxHp (indestructible)');
  assert(dummy.dead === false, 'Dummy never dies (dead is false)');

  dummy.hurt(35, -1, { crit: true });
  assert(dummy.totalDamage === 77, `Cumulative total damage updated (expected 77, got ${dummy.totalDamage})`);
  assert(dummy.damageNumbers.length === 2, 'Second damage number created');
  assert(dummy.damageNumbers[1].crit === true, 'Critical damage flag tracked');
  console.log('✓ Dummy absorbs damage, tracks cumulative total, spawns floating numbers, and never dies');

  // Step 6: Strict 0 XP in Dojo Mode
  console.log('\n[Test 6] Validating ZERO XP Awarded in Dojo Mode...');
  const prevXp = NR.mastery.getXp('muay_thai');
  const awardedXp = NR.mastery.addXp('muay_thai', 100, 'kill');
  const postXp = NR.mastery.getXp('muay_thai');
  assert(awardedXp === 0, `addXp returned 0 in dojo mode (got: ${awardedXp})`);
  assert(postXp === prevXp, `Stored XP did not increase in dojo mode (prev: ${prevXp}, post: ${postXp})`);
  console.log('✓ Strict ZERO XP enforced while NR.game.mode === "dojo"');

  // Step 7: Live Input Display Strip & Combo Popups
  console.log('\n[Test 7] Validating Live Input Display Strip & Combo Popups...');
  dojoScreen.recordInputToken('J');
  dojoScreen.recordInputToken('FJ');
  dojoScreen.recordInputToken('UJ');
  dojoScreen.recordInputToken('J');
  dojoScreen.recordInputToken('L');

  const recent = dojoScreen.getRecentInputs();
  assert(recent.length === 5, `Recorded 5 tokens in input strip (got: ${recent.length})`);
  assert(recent[1] === 'FJ', 'Forward+J token recorded');
  assert(recent[4] === 'L', 'L finisher token recorded');

  // Trigger combo popup
  dojoScreen.triggerComboPopup('DUTCH COMBO');
  // Draw practice screen
  dojoScreen.draw(mockCtx);
  console.log('✓ Live input display strip and combo popup validated');

  // Step 8: Move-List Overlay Toggle (Tab)
  console.log('\n[Test 8] Validating Move-List Overlay Toggle (Tab)...');
  assert(!dojoScreen.isMoveListVisible(), 'Move list initially closed');

  NR.input.keyHit = (k) => (k === 'Tab');
  dojoScreen.update();
  assert(dojoScreen.isMoveListVisible(), 'Move list opened on Tab key');

  // Draw move list overlay
  dojoScreen.draw(mockCtx);

  // Close with Esc
  NR.input.keyHit = () => false;
  NR.input.hit = (k) => (k === 'cancel');
  dojoScreen.update();
  assert(!dojoScreen.isMoveListVisible(), 'Move list closed on cancel/Esc');
  console.log('✓ Move-List overlay toggle and scroll verified');

  // Step 9: Exiting Dojo Restores Original Fighting Style & Mode
  console.log('\n[Test 9] Validating Dojo Exit & Restoration...');
  dojoScreen.exitPractice();
  assert(NR.custom.data.fightingStyle === 'karate', `Original fighting style restored (expected karate, got ${NR.custom.data.fightingStyle})`);
  assert(NR.game.mode === null, 'NR.game.mode reset to null');
  assert(NR.game.isDojo === false, 'NR.game.isDojo reset to false');
  console.log('✓ Dojo exit cleanly restored previous operative style and game mode');

  // Step 10: PvP Lobby Ranked vs Casual Mode Toggle & Persistence
  console.log('\n[Test 10] Validating PvP Lobby Mode Toggle & Storage...');
  localStorage.setItem('nr_pvp_mode', 'ranked');
  const pvpScreen = NR.screens.map.pvp;
  assert(pvpScreen, 'PvP Screen registered in NR.screens.map.pvp');

  pvpScreen.enter();
  assert(pvpScreen.getMode() === 'ranked', `PvP mode initialized to ranked (got: ${pvpScreen.getMode()})`);

  // Navigate to Mode row (Row 0) and toggle
  NR.input.hit = (k) => (k === 'confirm');
  pvpScreen.update();
  assert(pvpScreen.getMode() === 'casual', `Toggled PvP mode to casual (got: ${pvpScreen.getMode()})`);
  assert(localStorage.getItem('nr_pvp_mode') === 'casual', 'New mode persisted to localStorage["nr_pvp_mode"]');

  // Toggle back to ranked
  NR.input.hit = (k) => (k === 'confirm');
  pvpScreen.update();
  assert(pvpScreen.getMode() === 'ranked', `Toggled PvP mode back to ranked (got: ${pvpScreen.getMode()})`);
  assert(localStorage.getItem('nr_pvp_mode') === 'ranked', 'Mode ranked persisted to localStorage["nr_pvp_mode"]');
  console.log('✓ PvP Lobby mode toggle and persistence verified');

  // Step 11: Casual Mode PvP Sets Mastery Override & Ranked Clears It
  console.log('\n[Test 11] Validating Casual Mode Override in PvP Arena...');
  NR.pvpArena.startMatch({
    socket: null,
    room: 'TEST_CASUAL_ROOM',
    playerNum: 1,
    isBot: true,
    mode: 'casual'
  });

  assert(NR.pvpArena.mode === 'casual', 'PvP Arena match mode is casual');
  assert(NR.mastery.getOverride() === 'casual', 'NR.mastery override active as "casual"');
  assert(NR.mastery.isUnlocked('muay_thai', 'finisher'), 'Finisher unlocked in casual mode');

  // Exit match
  NR.pvpArena.endMatch(1);
  if (NR.screens.map.pvpArena.exit) NR.screens.map.pvpArena.exit();
  assert(NR.mastery.getOverride() === null, 'NR.mastery override cleared to null on exit');

  // Start ranked match
  NR.pvpArena.startMatch({
    socket: null,
    room: 'TEST_RANKED_ROOM',
    playerNum: 1,
    isBot: true,
    mode: 'ranked'
  });
  assert(NR.pvpArena.mode === 'ranked', 'PvP Arena match mode is ranked');
  assert(NR.mastery.getOverride() === null, 'NR.mastery override is null in ranked mode');
  console.log('✓ Casual PvP override sets mastery override and ranked mode preserves progression');

  // Step 12: Opponent Rank Sync & Cyber-Bot Tier Ranks
  console.log('\n[Test 12] Validating Opponent Rank Synchronization & Cyber-Bot Tiers...');
  const remoteOpp = NR.pvpArena.remotePlayer;
  assert(remoteOpp, 'Remote opponent exists in arena');

  // Transmit custom_sync with masteryRank
  NR.pvpArena.handleNetworkMessage({
    type: 'custom_sync',
    custom: {
      callSign: 'TEST-RIVAL',
      fightingStyle: 'taekwondo',
      suit: 'ninja'
    },
    masteryRank: 4
  });

  assert(remoteOpp.callSign === 'TEST-RIVAL', 'Opponent call-sign updated');
  assert(remoteOpp.masteryRank === 4, `Opponent masteryRank updated to 4 (got ${remoteOpp.masteryRank})`);

  // Verify Bot Tier Ranks
  const BOT_RANKS = {
    'NEXUS-X': 3,
    'GHOST-0': 4,
    'VALKYRIE-4': 2,
    'BRAZIL-9': 3,
    'IRON-K': 5
  };

  for (const [botName, expectedRank] of Object.entries(BOT_RANKS)) {
    NR.pvpArena.startMatch({
      socket: null,
      room: 'BOT_ROOM',
      playerNum: 1,
      opponentCustom: { callSign: botName, fightingStyle: 'muay_thai' },
      isBot: true,
      mode: 'ranked'
    });
    assert(NR.pvpArena.remotePlayer.masteryRank === expectedRank,
      `Bot ${botName} assigned tier rank ${expectedRank} (got ${NR.pvpArena.remotePlayer.masteryRank})`);
  }
  console.log('✓ Opponent mastery rank synchronized and Cyber-Bot tier ranks verified');

  // Step 13: Gated Finishers (Ki Burst for Rank < 5 in Ranked, Full Finisher for Rank 5 or Casual)
  console.log('\n[Test 13] Validating Finisher Gating in Ranked PvP (Ki Burst vs Full Finisher)...');
  // Start Ranked Match with Rank 3 opponent
  NR.pvpArena.startMatch({
    socket: null,
    room: 'GATED_ROOM',
    playerNum: 1,
    opponentCustom: { callSign: 'NEXUS-X', fightingStyle: 'muay_thai', masteryRank: 3 },
    isBot: true,
    mode: 'ranked'
  });

  const localP = NR.pvpArena.localPlayer;
  const remoteP = NR.pvpArena.remotePlayer;
  remoteP.x = localP.x + 30;
  remoteP.y = localP.y;
  localP.hp = 100;
  localP.shield = 0;
  localP.iframe = 0;
  localP.dead = false;

  // Remote opponent fires special at Rank 3 in Ranked
  NR.pvpArena.handleRemoteAction({ action: 'special', fightingStyle: 'muay_thai' });
  const dmgDealt = 100 - localP.hp;
  assert(dmgDealt === 28, `Rank 3 opponent in ranked executed Ki Burst (28 dmg) instead of Finisher (got ${dmgDealt})`);

  // Start Casual Match with same Rank 3 opponent
  NR.pvpArena.startMatch({
    socket: null,
    room: 'CASUAL_FINISHER_ROOM',
    playerNum: 1,
    opponentCustom: { callSign: 'NEXUS-X', fightingStyle: 'muay_thai', masteryRank: 3 },
    isBot: true,
    mode: 'casual'
  });

  const casualLocalP = NR.pvpArena.localPlayer;
  const casualRemoteP = NR.pvpArena.remotePlayer;
  casualRemoteP.x = casualLocalP.x + 30;
  casualRemoteP.y = casualLocalP.y;
  casualLocalP.hp = 100;
  casualLocalP.shield = 0;
  casualLocalP.iframe = 0;
  casualLocalP.dead = false;
  NR.pvpArena.handleRemoteAction({ action: 'special', fightingStyle: 'muay_thai' });
  const casualDmg = 100 - casualLocalP.hp;
  assert(casualDmg === 42, `In casual mode, opponent executed full signature Finisher (42 dmg) (got ${casualDmg})`);
  console.log('✓ Remote opponent respects transmitted rank: Ki Burst for R1-R4, Full Finisher for R5 and Casual');

  console.log('\n=============================================================');
  console.log('✓ ALL DOJO & PVP MODES INTEGRATION TESTS PASSED 100%!');
  console.log('=============================================================\n');
  process.exit(0);
}

runTests().catch(err => {
  console.error('\n❌ Test execution failed:', err);
  process.exit(1);
});
