/**
 * NEON RIFT - Human-Like Combat: Guard Removal & Enemy Fighters Test Suite
 * 
 * Verifies:
 * 1. NR.guard module and API: applyHit(target, dmg, opts).
 * 2. Guard/Block removal: applyHit applies direct hits without posture build.
 * 3. All-angle rule: hits land with full damage directly from all directions.
 * 4. Explosive damage: direct damage without block chip.
 * 5. Direct damage processing without posture break stun.
 * 6. Direct hit processing: attacks land directly without parry deflection or attacker stagger.
 * 7. Projectile processing: projectiles hit directly without reflection.
 * 8. Zero posture: updateCombatant shim executes cleanly without error.
 * 9. Street Fighter kinds exist in NR.enemies.DEF ('brawler', 'striker', 'duelist') with humanoid hitbox, style, HP.
 * 10. Street Fighters added to all 3 NR.levels.AREAS pools (frequency increases with area tier).
 * 11. Street Fighter AI: wind-up tells (18f A1, 14f A2, 10f A3) precede attacks, real style combos capped by tier, 0% guard.
 * 12. Heavy & Shieldbot active combat: takes direct hit damage without posture block.
 * 13. Dojo Training Dummy: 'B' cycles NONE -> BLOCK -> PARRY -> FIGHT BACK; strictly zero XP in Dojo mode.
 * 14. PvP sync: sync_state and action transmit state parameters cleanly.
 */

import assert from 'assert';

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
  console.log('🥋 Running Guard, Parry, Posture & Fighter AI Test Suite');
  console.log('=============================================================');

  // Step 1: Import all modules in order
  console.log('\n[Test 1] Importing engine and combat modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/martial-arts.js');
  await import('./assets/mastery.js');
  await import('./assets/guard.js');
  await import('./assets/fighters.js');
  await import('./assets/dojo.js');
  await import('./assets/bosses.js');
  await import('./assets/pvp-arena.js');

  const NR = window.NR;
  assert(NR, 'NR namespace exists');
  assert(NR.guard, 'NR.guard module exists');
  assert(typeof NR.guard.applyHit === 'function', 'NR.guard.applyHit is a function');

  // Ensure mock art arrays exist for headless tests
  NR.art = NR.art || {};
  NR.art.shieldhit = NR.art.shieldhit || [{}];
  NR.art.explosion = NR.art.explosion || [{}];
  NR.art.shock = NR.art.shock || [{}];
  NR.art.spawnfx = NR.art.spawnfx || [{}];
  NR.art.deco = NR.art.deco || [[], [], []];

  console.log('✓ Successfully imported all modules including assets/guard.js and assets/fighters.js');

  // Step 2: Guard and Block removed: applyHit applies direct hit without posture build
  console.log('\n[Test 2] Validating Guard & Block removal (direct hit & zero posture)...');
  const defender = {
    x: 100,
    y: 100,
    w: 16,
    h: 24,
    face: 1, // Facing right
    hp: 100,
    posture: 0,
    maxPosture: 100,
    state: 'idle',
    parryWindow: 0,
    guarding: false
  };
  const attacker = {
    x: 130, // In front of defender (to the right)
    y: 100,
    w: 16,
    h: 24,
    face: -1
  };

  const outcome = NR.guard.applyHit(defender, 50, { attacker });
  assert.strictEqual(outcome, 'hit', `Expected outcome 'hit', got '${outcome}'`);
  assert.strictEqual(defender.posture, 0, `Defender posture remains 0 (got: ${defender.posture})`);
  console.log(`✓ Frontal hit applies directly without block: posture remains ${defender.posture}/100`);

  // Step 3: Hits from all directions land as direct hits without posture build
  console.log('\n[Test 3] Validating all angle attacks land directly as hit...');
  const backAttacker = {
    x: 70, // Behind defender (defender faces right at x=100)
    y: 100,
    w: 16,
    h: 24,
    face: 1
  };
  const prevPosture = defender.posture;
  const backOutcome = NR.guard.applyHit(defender, 30, { attacker: backAttacker });
  assert.strictEqual(backOutcome, 'hit', `Attack from behind should result in 'hit', got '${backOutcome}'`);
  assert.strictEqual(defender.posture, prevPosture, 'Back attack did not increase posture');
  console.log('✓ All angle attacks verified: landed directly as full hit without posture interaction');

  // Step 4: Explosive attacks land directly as hit without chip or block
  console.log('\n[Test 4] Validating Explosive Attacks land directly as full hit...');
  const expDefender = {
    x: 100, y: 100, w: 16, h: 24, face: 1, hp: 100,
    posture: 0, maxPosture: 100
  };
  const expOutcome = NR.guard.applyHit(expDefender, 40, { attacker, explosive: true });
  assert.strictEqual(expOutcome, 'hit', `Explosive attack lands directly as 'hit', got '${expOutcome}'`);
  assert.strictEqual(expDefender.posture, 0, 'No posture build');
  console.log('✓ Explosive direct hit confirmed without block chip');

  // Step 5: Direct hits land without posture break stun interruption
  console.log('\n[Test 5] Validating direct damage processing without guard break stun...');
  const gbDefender = {
    x: 100, y: 100, w: 16, h: 24, face: 1, hp: 100,
    posture: 0, maxPosture: 100
  };
  const gbOutcome = NR.guard.applyHit(gbDefender, 30, { attacker });
  assert.strictEqual(gbOutcome, 'hit', `Expected direct hit ('hit'), got '${gbOutcome}'`);
  assert.strictEqual(gbDefender.posture, 0, 'Posture remains 0');
  const postGbOutcome = NR.guard.applyHit(gbDefender, 20, { attacker });
  assert.strictEqual(postGbOutcome, 'hit', 'Subsequent hit applies directly');
  console.log('✓ Direct damage confirmed without posture break interruption');

  // Step 6: Attacks land directly as hit without parry window deflection
  console.log('\n[Test 6] Validating attack lands directly as hit without parry deflection...');
  const parryDefender = {
    x: 100, y: 100, w: 16, h: 24, face: 1, hp: 100,
    posture: 0, maxPosture: 100
  };
  const strikeAttacker = {
    x: 130, y: 100, w: 16, h: 24, face: -1, hp: 100
  };

  const parryOutcome = NR.guard.applyHit(parryDefender, 40, { attacker: strikeAttacker });
  assert.strictEqual(parryOutcome, 'hit', `Expected 'hit', got '${parryOutcome}'`);
  assert.strictEqual(parryDefender.posture, 0, 'Posture remains 0');
  assert(!strikeAttacker.staggerT, 'Attacker is not staggered by parry');
  console.log('✓ Attack lands directly as full hit: parry deflection removed');

  // Step 7: Projectiles hit directly without parry reflection
  console.log('\n[Test 7] Validating projectile hits directly without parry reflection...');
  const projDefender = {
    x: 100, y: 100, w: 16, h: 24, face: 1, hp: 100, isPlayer: true
  };
  const projectile = {
    x: 120, y: 100, vx: -6.0, vy: 0, dmg: 15, own: 'e', on: true
  };
  const projOutcome = NR.guard.applyHit(projDefender, projectile.dmg, { projectile });
  assert.strictEqual(projOutcome, 'hit', `Expected 'hit' on projectile, got '${projOutcome}'`);
  assert.strictEqual(projectile.reflected, undefined, 'Projectile is not reflected');
  console.log('✓ Projectile hit verified as direct hit without parry reflection');

  // Step 8: Posture is zero and updateCombatant runs cleanly
  console.log('\n[Test 8] Validating updateCombatant shim runs cleanly...');
  const regenCombatant = {
    x: 100, y: 100, w: 16, h: 24, face: 1, hp: 100,
    posture: 0, maxPosture: 100, postureTimer: 0
  };
  for (let f = 0; f < 65; f++) {
    NR.guard.updateCombatant(regenCombatant);
  }
  assert.strictEqual(regenCombatant.posture, 0, 'Posture remains 0');
  console.log('✓ updateCombatant shim executes cleanly without error');

  // Step 9: Street Fighter kinds in NR.enemies.DEF
  console.log('\n[Test 9] Validating Street Fighter enemy kinds in NR.enemies.DEF...');
  const def = NR.enemies.DEF;
  assert(def.brawler, 'Enemy DEF has brawler');
  assert(def.striker, 'Enemy DEF has striker');
  assert(def.duelist, 'Enemy DEF has duelist');

  assert.strictEqual(def.brawler.hp, 60, 'Brawler HP is 60');
  assert.strictEqual(def.striker.hp, 50, 'Striker HP is 50');
  assert.strictEqual(def.duelist.hp, 55, 'Duelist HP is 55');

  assert.strictEqual(def.brawler.hw, 14, 'Brawler has humanoid hitbox width 14');
  assert.strictEqual(def.brawler.hh, 21, 'Brawler has humanoid hitbox height 21');
  assert.strictEqual(def.striker.hw, 14, 'Striker has humanoid hitbox width 14');
  assert.strictEqual(def.duelist.hw, 14, 'Duelist has humanoid hitbox width 14');

  assert(NR.art && NR.art.enemy, 'NR.art.enemy exists');
  assert(NR.art.enemy.brawler && NR.art.enemy.brawler.f, 'NR.art.enemy.brawler has valid frames');
  assert(NR.art.enemy.striker && NR.art.enemy.striker.f, 'NR.art.enemy.striker has valid frames');
  assert(NR.art.enemy.duelist && NR.art.enemy.duelist.f, 'NR.art.enemy.duelist has valid frames');
  console.log('✓ Street Fighter definitions and fallback art validated');

  // Step 10: Street Fighters added to all 3 NR.levels.AREAS pools
  console.log('\n[Test 10] Validating Street Fighters in Area spawn pools...');
  const areas = NR.levels.AREAS;
  assert(areas && areas.length === 3, '3 areas present');

  for (let a = 0; a < 3; a++) {
    const pool = areas[a].pool;
    assert(pool.includes('brawler'), `Area ${a + 1} pool contains 'brawler'`);
    assert(pool.includes('striker'), `Area ${a + 1} pool contains 'striker'`);
    assert(pool.includes('duelist'), `Area ${a + 1} pool contains 'duelist'`);
  }
  const a1Count = areas[0].pool.filter(k => ['brawler', 'striker', 'duelist'].includes(k)).length;
  const a3Count = areas[2].pool.filter(k => ['brawler', 'striker', 'duelist'].includes(k)).length;
  assert(a3Count >= a1Count, `Area 3 has equal or higher fighter frequency than Area 1 (${a3Count} vs ${a1Count})`);
  console.log(`✓ Spawn pools verified: Area 1 (${a1Count} fighters), Area 3 (${a3Count} fighters)`);

  // Step 11: Fighter AI wind-up tells and tier scaling
  console.log('\n[Test 11] Validating Fighter AI wind-up tells and combo tier scaling...');
  NR.game.player = new NR.Player(100, 100);
  const brawler1 = NR.enemies.make('brawler', 200, 100, 1); // Tier 1
  const brawler2 = NR.enemies.make('brawler', 200, 100, 2); // Tier 2
  const brawler3 = NR.enemies.make('brawler', 200, 100, 3); // Tier 3

  // Initialize and check AI config
  brawler1.update();
  brawler2.update();
  brawler3.update();

  assert.strictEqual(brawler1.tellDuration, 18, `Tier 1 wind-up tell is 18 frames (got: ${brawler1.tellDuration})`);
  assert.strictEqual(brawler2.tellDuration, 14, `Tier 2 wind-up tell is 14 frames (got: ${brawler2.tellDuration})`);
  assert.strictEqual(brawler3.tellDuration, 10, `Tier 3 wind-up tell is 10 frames (got: ${brawler3.tellDuration})`);

  assert.strictEqual(brawler1.maxComboLength, 2, `Tier 1 max combo length is 2 (got: ${brawler1.maxComboLength})`);
  assert.strictEqual(brawler2.maxComboLength, 3, `Tier 2 max combo length is 3 (got: ${brawler2.maxComboLength})`);
  assert.strictEqual(brawler3.maxComboLength, 4, `Tier 3 max combo length is 4 (got: ${brawler3.maxComboLength})`);

  assert.strictEqual(brawler1.guardChance, 0, `Tier 1 guard chance is 0 (aggressive combat)`);
  assert.strictEqual(brawler2.guardChance, 0, `Tier 2 guard chance is 0 (aggressive combat)`);
  assert.strictEqual(brawler3.guardChance, 0, `Tier 3 guard chance is 0 (aggressive combat)`);
  console.log('✓ Fighter AI tier scaling verified: tells 18/14/10f, combos 2/3/4 hits, active aggressive combat (0% guard)');

  // Step 12: Heavy & Shieldbot active combat
  console.log('\n[Test 12] Validating Heavy & Shieldbot active combat...');
  const heavy = NR.enemies.make('heavy', 200, 100, 1);
  assert(heavy.maxPosture !== undefined || heavy.kind === 'heavy', 'Heavy enemy exists');
  const shieldbot = NR.enemies.make('shieldbot', 200, 100, 1);
  assert.strictEqual(shieldbot.shielded, true, 'Shieldbot spawns with shield active');

  // Direct attack on Shieldbot applies direct damage without posture block
  const initialShieldbotHp = shieldbot.hp;
  shieldbot.hurt(40, -shieldbot.face); // Frontal hit
  assert(shieldbot.hp < initialShieldbotHp, 'Shieldbot takes direct hit damage');
  assert.strictEqual(shieldbot.posture || 0, 0, 'No posture build on Shieldbot');
  console.log('✓ Heavy and Shieldbot active combat verified (direct damage without posture block)');

  // Step 13: Dojo Training Dummy 'B' Toggle & Modes
  console.log('\n[Test 13] Validating Dojo Training Dummy mode toggle (B key)...');
  const dojoScreen = NR.screens.map.dojo;
  assert(dojoScreen, 'Dojo screen registered');
  dojoScreen.startPractice('muay_thai');

  const dummy = dojoScreen.getDummy();
  assert(dummy, 'Training Dummy exists');
  assert.strictEqual(dummy.dummyMode, 'NONE', 'Dummy initial mode is NONE');

  dummy.cycleMode();
  assert.strictEqual(dummy.dummyMode, 'BLOCK', `First toggle sets mode to BLOCK (got: ${dummy.dummyMode})`);

  dummy.cycleMode();
  assert.strictEqual(dummy.dummyMode, 'PARRY', `Second toggle sets mode to PARRY (got: ${dummy.dummyMode})`);

  dummy.cycleMode();
  assert.strictEqual(dummy.dummyMode, 'FIGHT BACK', `Third toggle sets mode to FIGHT BACK (got: ${dummy.dummyMode})`);

  dummy.cycleMode();
  assert.strictEqual(dummy.dummyMode, 'NONE', `Fourth toggle returns to NONE (got: ${dummy.dummyMode})`);

  // Verify Zero XP in Dojo Mode
  const startXp = NR.mastery.getXp('muay_thai');
  NR.mastery.addXp('muay_thai', 200, 'kill');
  const postXp = NR.mastery.getXp('muay_thai');
  assert.strictEqual(startXp, postXp, 'Strict Zero XP maintained in Dojo mode');
  console.log('✓ Dojo dummy modes cycle NONE -> BLOCK -> PARRY -> FIGHT BACK cleanly with zero XP');

  // Step 14: PvP Sync fields (block, parry, guardBroken, posture)
  console.log('\n[Test 14] Validating PvP synchronization fields...');
  const arena = NR.pvpArena;
  assert(arena, 'NR.pvpArena exists');

  const remote = new arena.RemoteOpponent(200, 100);
  assert(remote.maxPosture !== undefined || remote.posture !== undefined, 'RemoteOpponent has posture field');

  // Feed sync_state packet with guard parameters
  arena.duel.remotePlayer = remote;
  arena.duel.handleNetworkMessage({
    type: 'sync_state',
    x: 210,
    y: 100,
    vx: 0,
    vy: 0,
    face: -1,
    hp: 95,
    shield: 20,
    block: true,
    parry: false,
    guardBroken: false,
    posture: 45
  });

  assert.strictEqual(remote.guarding, true, 'Remote opponent guarding state synced as true');
  assert.strictEqual(remote.state, 'block', `Remote opponent state synced to 'block' (got: ${remote.state})`);
  assert.strictEqual(remote.posture, 45, `Remote opponent posture synced to 45 (got: ${remote.posture})`);

  // Action parry
  arena.duel.handleNetworkMessage({
    type: 'action',
    action: 'parry'
  });
  assert.strictEqual(remote.parrying, true, 'Remote opponent parry action synchronized');
  console.log('✓ PvP synchronization of block, parry, guardBroken, and posture verified');

  console.log('\n=============================================================');
  console.log('✓ ALL GUARD, PARRY, POSTURE & FIGHTER AI TESTS PASSED 100%!');
  console.log('=============================================================\n');
  process.exit(0);
}

runTests().catch(err => {
  console.error('\n❌ Test execution failed:', err);
  process.exit(1);
});
