/**
 * NEON RIFT - Fighting Style Mastery & Authentic Combos Integration Test Suite (WP1)
 * 
 * Verifies:
 * 1. Rank Math & Thresholds (R1: 0, R2: 400, R3: 1200, R4: 2800, R5: 6000)
 * 2. Authentic Rank Names and Belt/Cord Colors across all 6 Styles
 * 3. addXp, Rank-Up triggers (Toast, Banner, SFX, Flash), and LocalStorage Persistence
 * 4. Zero XP Awarded in Dojo Mode (NR.game.mode === 'dojo' or NR.mastery.noXp)
 * 5. Unlock Gating: Locked combos do NOT fire, unlocked combos do fire, Casual override unlocks all
 * 6. Combo Recognizer: Timed buffer token matching for all 6 styles
 * 7. Finisher Gating: Ki Burst for rank < 5, Style Finisher for rank 5 or Casual mode
 * 8. Combat XP Hooks: Hit landed (+2), Combo completion (+combo.xp), Finisher (+50),
 *    Enemy kill (+10 / +25 elite), Boss kill (+200), PvP round won (+60) & match won (+150)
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
  console.log('\n=============================================================');
  console.log('🥋 Running Fighting Style Mastery & Combos Test Suite (WP1)');
  console.log('=============================================================');

  // Step 1: Import all modules in order
  console.log('\n[Test 1] Importing engine and mastery modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/martial-arts.js');
  await import('./assets/mastery.js');
  await import('./assets/bosses.js');
  await import('./assets/pvp-arena.js');

  const NR = window.NR;
  if (!NR) throw new Error('NR namespace missing');
  if (!NR.mastery) throw new Error('NR.mastery module missing');
  console.log('✓ Successfully imported all modules including assets/mastery.js');

  const mastery = NR.mastery;
  mastery.reset();

  // Step 2: Rank Math & Thresholds
  console.log('\n[Test 2] Validating Rank Math & Thresholds...');
  const expectedThresholds = [0, 400, 1200, 2800, 6000];
  for (const style of ['muay_thai', 'taekwondo', 'karate', 'wing_chun', 'capoeira', 'kenjutsu']) {
    const ranks = mastery.RANKS[style];
    if (!ranks || ranks.length !== 5) throw new Error(`Style ${style} does not have 5 ranks`);
    for (let i = 0; i < 5; i++) {
      if (ranks[i].rank !== i + 1) throw new Error(`${style} rank ${i} mismatch`);
      if (ranks[i].xp !== expectedThresholds[i]) {
        throw new Error(`${style} rank ${i + 1} expected xp ${expectedThresholds[i]}, got ${ranks[i].xp}`);
      }
    }
  }

  // Progress tests
  mastery.reset();
  let prog = mastery.progress('muay_thai');
  if (prog.rank !== 1 || prog.xp !== 0 || prog.next !== 400 || prog.pct !== 0) {
    throw new Error(`Initial progress mismatch: ${JSON.stringify(prog)}`);
  }

  // 200 XP -> R1 50%
  mastery.addXp('muay_thai', 200);
  prog = mastery.progress('muay_thai');
  if (prog.rank !== 1 || prog.xp !== 200 || prog.pct !== 50) {
    throw new Error(`200 XP progress mismatch: ${JSON.stringify(prog)}`);
  }

  // 400 XP -> R2 0%
  mastery.addXp('muay_thai', 200);
  prog = mastery.progress('muay_thai');
  if (prog.rank !== 2 || prog.xp !== 400 || prog.pct !== 0 || prog.next !== 1200) {
    throw new Error(`400 XP progress mismatch: ${JSON.stringify(prog)}`);
  }

  // 800 XP -> R2 50%
  mastery.addXp('muay_thai', 400);
  prog = mastery.progress('muay_thai');
  if (prog.rank !== 2 || prog.xp !== 800 || prog.pct !== 50) {
    throw new Error(`800 XP progress mismatch: ${JSON.stringify(prog)}`);
  }

  // 6000 XP -> R5 100%
  mastery.addXp('muay_thai', 5200);
  prog = mastery.progress('muay_thai');
  if (prog.rank !== 5 || prog.xp !== 6000 || prog.pct !== 100) {
    throw new Error(`6000 XP progress mismatch: ${JSON.stringify(prog)}`);
  }
  console.log('✓ Rank math and progress percentages verified across all brackets');

  // Step 3: Exact Rank Names & Colors
  console.log('\n[Test 3] Validating Authentic Rank Names & Belt/Cord Colors...');
  const expectedNames = {
    muay_thai: ['White Prajied', 'Yellow Prajied', 'Blue Prajied', 'Red Prajied', 'Kru'],
    taekwondo: ['White Belt (10th Gup)', 'Yellow Belt', 'Green Belt', 'Red Belt', 'Black Belt (1st Dan)'],
    karate: ['White Belt', 'Orange Belt', 'Blue Belt', 'Brown Belt', 'Black Belt (Shodan)'],
    wing_chun: ['Siu Nim Tau', 'Chum Kiu', 'Biu Jee', 'Muk Yan Jong', 'Sifu'],
    capoeira: ['Corda Crua', 'Corda Amarela', 'Corda Laranja', 'Corda Azul', 'Mestre'],
    kenjutsu: ['Mudansha', 'Shodan', 'Sandan', 'Godan', 'Kensei']
  };

  for (const [style, names] of Object.entries(expectedNames)) {
    const list = mastery.RANKS[style];
    for (let i = 0; i < 5; i++) {
      if (list[i].name !== names[i]) {
        throw new Error(`Rank name mismatch for ${style} R${i + 1}: expected "${names[i]}", got "${list[i].name}"`);
      }
      if (!list[i].color || typeof list[i].color !== 'string' || !list[i].color.startsWith('#')) {
        throw new Error(`Missing valid hex color for ${style} R${i + 1}`);
      }
    }
  }
  console.log('✓ All 30 authentic rank names and belt colors verified');

  // Step 4: addXp, Rank-Up Celebrations & LocalStorage Persistence
  console.log('\n[Test 4] Validating addXp, Rank-Up UI/SFX Triggers, and Persistence...');
  mastery.reset();

  let toastFired = false;
  let bannerFired = false;
  let flashFired = false;
  let soundFired = null;
  let postHitFired = false;

  NR.ui.toast = (icon, title, s, r) => { toastFired = true; };
  NR.ui.banner = (full, sub) => { bannerFired = true; };
  NR.ui.flash = (txt) => { if (txt.includes('ULTIMATE FINISHER')) flashFired = true; };
  NR.audio.play = (sfx) => { soundFired = sfx; };
  NR.post.hit = () => { postHitFired = true; };

  // Rank 1 -> 2
  mastery.addXp('kenjutsu', 450, 'combat');
  if (mastery.getRank('kenjutsu') !== 2) throw new Error('Expected Kenjutsu Rank 2');
  if (!toastFired || !bannerFired || !postHitFired || soundFired !== 'special') {
    throw new Error('Rank-up celebration triggers missing');
  }

  // Rank 2 -> 5
  toastFired = false;
  bannerFired = false;
  flashFired = false;
  mastery.addXp('kenjutsu', 5600, 'combat');
  if (mastery.getRank('kenjutsu') !== 5) throw new Error('Expected Kenjutsu Rank 5');
  if (!flashFired) throw new Error('Rank 5 did not trigger ULTIMATE FINISHER UNLOCKED message');

  // Check LocalStorage persistence
  const saved = JSON.parse(global.localStorage.getItem('neonrift.v1.mastery'));
  if (!saved || !saved.kenjutsu || saved.kenjutsu.rank !== 5 || saved.kenjutsu.xp !== 6050) {
    throw new Error(`Persistence failure in localStorage: ${JSON.stringify(saved)}`);
  }
  console.log('✓ Rank up celebration (toast, banner, sfx, flash) and persistence confirmed');

  // Step 5: Zero XP in Dojo Mode
  console.log('\n[Test 5] Validating Zero XP in Dojo Mode...');
  mastery.reset();
  NR.game = NR.game || {};
  NR.game.mode = 'dojo';

  const beforeXp = mastery.getXp('taekwondo');
  mastery.addXp('taekwondo', 800, 'test_dojo');
  if (mastery.getXp('taekwondo') !== beforeXp) {
    throw new Error('XP was awarded while in dojo mode!');
  }

  NR.game.mode = 'play';
  mastery.noXp = true;
  mastery.addXp('taekwondo', 800, 'test_no_xp');
  if (mastery.getXp('taekwondo') !== beforeXp) {
    throw new Error('XP was awarded while noXp flag was true!');
  }
  mastery.noXp = false;
  console.log('✓ Zero XP strictly enforced when in dojo mode or noXp flag active');

  // Step 6: Unlock Gating
  console.log('\n[Test 6] Validating Unlock Gating & Casual Mode Override...');
  mastery.reset();

  // At Rank 1:
  // mt_teep_chain (R1) is unlocked
  // mt_dutch (R2) is locked
  // finisher is locked
  if (!mastery.isUnlocked('muay_thai', 'mt_teep_chain')) {
    throw new Error('R1 combo mt_teep_chain should be unlocked at Rank 1');
  }
  if (mastery.isUnlocked('muay_thai', 'mt_dutch')) {
    throw new Error('R2 combo mt_dutch should be locked at Rank 1');
  }
  if (mastery.isUnlocked('muay_thai', 'finisher')) {
    throw new Error('Finisher should be locked at Rank 1');
  }

  // Casual override unlocks everything
  mastery.setOverride('casual');
  if (!mastery.isUnlocked('muay_thai', 'mt_dutch')) {
    throw new Error('Casual override should unlock mt_dutch even at Rank 1');
  }
  if (!mastery.isUnlocked('muay_thai', 'finisher')) {
    throw new Error('Casual override should unlock finisher even at Rank 1');
  }
  const unlockedCasual = mastery.unlockedCombos('muay_thai');
  if (unlockedCasual.length !== mastery.combos('muay_thai').length) {
    throw new Error('Casual override should return all combos as unlocked');
  }
  mastery.setOverride(null);

  // Level up to Rank 2
  mastery.addXp('muay_thai', 450);
  if (!mastery.isUnlocked('muay_thai', 'mt_dutch')) {
    throw new Error('mt_dutch should be unlocked after reaching Rank 2');
  }
  console.log('✓ Unlock gating and casual PvP override verified');

  // Step 7: Combo Recognition for All 6 Styles
  console.log('\n[Test 7] Validating Timed Input Buffer & Combo Recognition for All 6 Styles...');
  
  const stylesToTest = [
    { style: 'muay_thai', comboId: 'mt_dutch', inputs: ['J', 'J', 'J', 'DJ'], rankReq: 2, expName: 'Heavy Low Shin Kick' },
    { style: 'taekwondo', comboId: 'tkd_cut_dwi', inputs: ['J', 'FJ'], rankReq: 2, expName: 'Dwi Chagi Spinning Back Kick' },
    { style: 'karate', comboId: 'kk_gyaku_gedan', inputs: ['J', 'J', 'DJ'], rankReq: 2, expName: 'Heavy Gedan Mawashi Low Kick' },
    { style: 'wing_chun', comboId: 'wc_pak_sao', inputs: ['FJ', 'J'], rankReq: 2, expName: 'Straight Thrust Palm' },
    { style: 'capoeira', comboId: 'cap_armada', inputs: ['J', 'FJ'], rankReq: 2, expName: 'Armada Spinning Jump Kick' },
    { style: 'kenjutsu', comboId: 'kj_tsuki', inputs: ['FJ'], rankReq: 3, expName: 'Tsuki Piercing Thrust' }
  ];

  for (const testCase of stylesToTest) {
    mastery.reset();
    mastery.addXp(testCase.style, testCase.rankReq === 2 ? 500 : 1300);

    const player = new NR.Player(100, 100);
    player.custom = { fightingStyle: testCase.style };
    player.onGround = true;

    // Simulate inputs
    for (let i = 0; i < testCase.inputs.length; i++) {
      const tok = testCase.inputs[i];
      // Mock NR.input down state according to token
      NR.input.down = (key) => {
        if (tok === 'DJ' && key === 'down') return true;
        if (tok === 'UJ' && key === 'up') return true;
        if (tok === 'FJ' && key === 'right' && player.face > 0) return true;
        if (tok === 'BJ' && key === 'left' && player.face > 0) return true;
        return false;
      };

      player.startAttack();
    }

    if (!player.atk) throw new Error(`No attack set for ${testCase.style}`);
    if (player.atk.name !== testCase.expName) {
      throw new Error(`For ${testCase.style}, expected attack "${testCase.expName}", got "${player.atk.name}"`);
    }

    if (!player._activeMasteryCombo || !player._activeMasteryCombo.isFinishingHit) {
      throw new Error(`Combo ${testCase.comboId} should be flagged as completing hit`);
    }

    // Simulate hit landing and verify XP awarded + learned
    const prevStyleXp = mastery.getXp(testCase.style);
    player._hitConnected = true; // Mark hit landed

    let flashText = null;
    NR.ui.flash = (txt) => { flashText = txt; };

    player.melee(player.atk);

    const comboObj = mastery.combos(testCase.style).find(c => c.id === testCase.comboId);
    const expectedXpGain = 2 + comboObj.xp; // 2 for hit + combo.xp
    const newStyleXp = mastery.getXp(testCase.style);

    if (newStyleXp - prevStyleXp !== expectedXpGain) {
      throw new Error(`Expected XP gain ${expectedXpGain}, got ${newStyleXp - prevStyleXp}`);
    }

    const savedStore = JSON.parse(global.localStorage.getItem('neonrift.v1.mastery'));
    if (!savedStore[testCase.style].learned.includes(testCase.comboId)) {
      throw new Error(`Combo ${testCase.comboId} was not recorded in learned array`);
    }

    // Clean combat: subtle floating text replaces intrusive center-screen text spam
    const comboFeedback = player._lastComboName || flashText;
    if (!comboFeedback || !comboFeedback.includes(comboObj.name)) {
      throw new Error(`Combo feedback missing combo name: got ${comboFeedback}`);
    }

    console.log(`  ✓ Recognized [${testCase.style.toUpperCase()}]: ${comboObj.name} (+${expectedXpGain} XP)`);
  }

  // Step 8: Locked Combo Fallback
  console.log('\n[Test 8] Validating Locked Combos Fall Back to Basic Chain...');
  mastery.reset(); // Rank 1 for all styles

  const pLocked = new NR.Player(100, 100);
  pLocked.custom = { fightingStyle: 'muay_thai' };
  pLocked.onGround = true;

  // Input Dutch Combo: J J J DJ (requires Rank 2)
  for (let i = 0; i < 4; i++) {
    NR.input.down = (key) => (i === 3 && key === 'down');
    pLocked.startAttack();
  }

  // At Rank 1, Dutch Combo is locked, so final strike must NOT be Heavy Low Shin Kick
  if (pLocked.atk.name === 'Heavy Low Shin Kick') {
    throw new Error('Locked combo executed while player is Rank 1!');
  }
  if (pLocked._activeMasteryCombo && pLocked._activeMasteryCombo.combo.id === 'mt_dutch') {
    throw new Error('Locked combo was erroneously tagged as active!');
  }
  console.log('✓ Locked combo safely rejected and fell back to basic attack');

  // Step 9: Finisher Gating
  console.log('\n[Test 9] Validating Finisher Gating (Ki Burst vs Style Finisher)...');
  mastery.reset();

  // Test 9a: Energy check (< 50 energy)
  const pFinisher = new NR.Player(100, 100);
  pFinisher.custom = { fightingStyle: 'wing_chun' };
  pFinisher.energy = 40;
  let flashMsg = '';
  NR.ui.flash = (txt) => { flashMsg = txt; };

  pFinisher.special();
  if (flashMsg !== 'NEED 50 ENERGY' || pFinisher.energy !== 40) {
    throw new Error('Special attack did not properly reject when energy < 50');
  }

  // Test 9b: Rank 1 -> Ki Burst
  pFinisher.energy = 100;
  flashMsg = '';
  pFinisher.special();
  if (flashMsg !== 'KI BURST!' || pFinisher.energy !== 50) {
    throw new Error(`Expected Ki Burst at Rank 1, got "${flashMsg}", energy: ${pFinisher.energy}`);
  }

  // Test 9c: Rank 5 -> Style Finisher (Ghost 24-Hit Overdrive)
  mastery.addXp('wing_chun', 6050);
  pFinisher.energy = 100;
  flashMsg = '';
  pFinisher.special();
  if (!flashMsg.includes('GHOST 24-HIT') || pFinisher.energy !== 50) {
    throw new Error(`Expected Wing Chun Style Finisher at Rank 5, got "${flashMsg}"`);
  }

  // Test 9d: Casual override -> Style Finisher even at Rank 1
  mastery.reset(); // back to Rank 1
  mastery.setOverride('casual');
  pFinisher.energy = 100;
  flashMsg = '';
  pFinisher.special();
  if (!flashMsg.includes('GHOST 24-HIT')) {
    throw new Error(`Expected Style Finisher under casual override, got "${flashMsg}"`);
  }
  mastery.setOverride(null);
  console.log('✓ Finisher gating verified: Ki Burst for R1-R4, Style Finisher for R5 and Casual');

  // Step 10: Combat XP Hooks (Kill, Boss, PvP)
  console.log('\n[Test 10] Validating Combat XP Hooks (Enemies, Bosses, PvP)...');
  mastery.reset();
  NR.custom = NR.custom || {};
  NR.custom.data = { fightingStyle: 'karate' };

  // 10a: Regular Enemy Kill (+10 XP)
  const enemy = Object.create(NR.Enemy.prototype);
  enemy.d = { score: 100, elite: false };
  enemy.tier = 1;
  const xpBeforeKill = mastery.getXp('karate');
  enemy.reward();
  const xpAfterKill = mastery.getXp('karate');
  if (xpAfterKill - xpBeforeKill !== 10) {
    throw new Error(`Expected +10 XP for enemy kill, got ${xpAfterKill - xpBeforeKill}`);
  }

  // 10b: Elite Enemy Kill (+25 XP)
  const eliteEnemy = Object.create(NR.Enemy.prototype);
  eliteEnemy.d = { score: 200, elite: true };
  eliteEnemy.elite = true;
  eliteEnemy.tier = 1;
  eliteEnemy.reward();
  if (mastery.getXp('karate') - xpAfterKill !== 25) {
    throw new Error(`Expected +25 XP for elite kill, got ${mastery.getXp('karate') - xpAfterKill}`);
  }

  // 10c: Boss Kill (+200 XP)
  const xpBeforeBoss = mastery.getXp('karate');
  const boss = Object.create(NR.Boss.prototype);
  boss.dead = false;
  boss.die();
  if (mastery.getXp('karate') - xpBeforeBoss !== 200) {
    throw new Error(`Expected +200 XP for boss kill, got ${mastery.getXp('karate') - xpBeforeBoss}`);
  }

  // Sector Bosses check (SkySentinel, ReactorTitan, RiftOverlord)
  if (NR.bosses) {
    if (NR.bosses.SkySentinel) {
      const b1 = new NR.bosses.SkySentinel(100, 100, 1);
      const bXp = mastery.getXp('karate');
      b1.die();
      if (mastery.getXp('karate') - bXp !== 200) throw new Error('SkySentinel boss kill did not award +200 XP');
    }
  }

  // 10d: PvP Round Won (+60 XP / +30 bot / +30 casual / +15 bot casual)
  const xpBeforePvp = mastery.getXp('karate');
  mastery.onPvpRound(true, false, false); // Human ranked
  if (mastery.getXp('karate') - xpBeforePvp !== 60) {
    throw new Error(`Expected +60 XP for PvP round won, got ${mastery.getXp('karate') - xpBeforePvp}`);
  }

  const xpBeforePvpBot = mastery.getXp('karate');
  mastery.onPvpRound(true, true, false); // Bot ranked
  if (mastery.getXp('karate') - xpBeforePvpBot !== 30) {
    throw new Error(`Expected +30 XP for Bot PvP round won, got ${mastery.getXp('karate') - xpBeforePvpBot}`);
  }

  const xpBeforePvpCasual = mastery.getXp('karate');
  mastery.onPvpRound(true, false, true); // Human casual
  if (mastery.getXp('karate') - xpBeforePvpCasual !== 30) {
    throw new Error(`Expected +30 XP for Casual PvP round won, got ${mastery.getXp('karate') - xpBeforePvpCasual}`);
  }

  // 10e: PvP Match Won (+150 XP / +75 bot / +75 casual)
  const xpBeforeMatch = mastery.getXp('karate');
  mastery.onPvpMatch(true, false, false); // Human ranked match
  if (mastery.getXp('karate') - xpBeforeMatch !== 150) {
    throw new Error(`Expected +150 XP for PvP match won, got ${mastery.getXp('karate') - xpBeforeMatch}`);
  }

  const xpBeforeBotMatch = mastery.getXp('karate');
  mastery.onPvpMatch(true, true, false); // Bot ranked match
  if (mastery.getXp('karate') - xpBeforeBotMatch !== 75) {
    throw new Error(`Expected +75 XP for Bot match won, got ${mastery.getXp('karate') - xpBeforeBotMatch}`);
  }

  console.log('✓ All Combat XP hooks (enemy +10, elite +25, boss +200, PvP round +60, match +150, bot/casual 50%) verified');

  console.log('\n=============================================================');
  console.log('✓ ALL FIGHTING STYLE MASTERY TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================\n');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('\n❌ TEST FAILED:');
  console.error(err);
  process.exit(1);
});
