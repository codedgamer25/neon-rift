/**
 * NEON RIFT — Katana Combat & Kenjutsu Adversarial Stress Test Suite
 * Milestone M4: Empirical Challenger Verification Gate
 *
 * Implements 4 empirical adversarial stress harnesses:
 * - STRESS 1: 500+ rapid alternating weapon swaps under dynamic movement, jumping, and attacking (asserting zero state loss)
 * - STRESS 2: Combo state machine stress testing (rapid input buffer, interrupted recovery frames, combo counter bounds)
 * - STRESS 3: Multi-target collision stress (20 dummy targets in 64px radius across all skills & vacuum marks)
 * - STRESS 4: Overdrive energy threshold boundary tests (energy = 0, 1, 49, 49.99, 50, 51, 100)
 */

import assert from 'assert';

// =========================================================================
// HEADLESS ENVIRONMENT SETUP & MODULE LOADING
// =========================================================================

global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);

global.MutationObserver = class {
  observe() {}
  disconnect() {}
};

global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; },
  clear() { this.store = {}; }
};

function makeMockCanvas(w, h) {
  const drawCalls = [];
  return {
    getContext(type) {
      if (type !== '2d') return null;
      return {
        canvas: { width: w, height: h },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        fillRect(x, y, width, height) { drawCalls.push({ type: 'fillRect', x, y, width, height }); },
        strokeRect(x, y, width, height) { drawCalls.push({ type: 'strokeRect', x, y, width, height }); },
        clearRect() {},
        drawImage() {},
        beginPath() {},
        arc() {},
        ellipse() {},
        stroke() {},
        fill() {},
        save() {},
        restore() {},
        translate() {},
        scale() {},
        rotate() {},
        measureText(text) { return { width: (text || '').length * 6 }; },
        fillText(text, x, y) { drawCalls.push({ type: 'fillText', text, x, y }); },
        strokeText() {},
        getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        moveTo() {},
        lineTo() {},
        closePath() {},
        drawCalls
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

const mockHintElement = { innerHTML: '', style: {} };

global.document = {
  readyState: 'complete',
  addEventListener() {},
  removeEventListener() {},
  querySelectorAll() { return []; },
  getElementById(id) {
    if (id === 'game') return makeMockCanvas(480, 270);
    if (id === 'hint') return mockHintElement;
    return { style: {} };
  },
  querySelector() { return { style: {} }; },
  createElement(tag) {
    if (tag === 'canvas') return makeMockCanvas(40, 34);
    return { style: {}, relList: { supports: () => false } };
  }
};

global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

class MockWebSocket {
  constructor(url) { this.url = url; this.readyState = 1; }
  send() {}
  close() { this.readyState = 3; }
}
global.WebSocket = MockWebSocket;
global.WebSocket.OPEN = 1;

// Load Engine & Modules
await import('./assets/index-BoreHQCk.js');
await import('./assets/guard.js');
await import('./assets/anatomy.js');
await import('./assets/operative.js');
await import('./assets/fighters.js');
await import('./assets/martial-arts.js');
await import('./assets/mastery.js');
await import('./assets/pixel-vfx.js');
await import('./assets/katana-combat.js');

const NR = window.NR;
assert(NR && NR.Player && NR.katana, 'NR engine and Katana module must be loaded');

// Headless art mocks for animations and weapon icons
NR.art = NR.art || {};
NR.art.slash = NR.art.slash || [{}];
NR.art.shieldhit = NR.art.shieldhit || [{}];
NR.art.explosion = NR.art.explosion || [{}];
NR.art.shock = NR.art.shock || [{}];
NR.art.spawnfx = NR.art.spawnfx || [{}];
NR.art.deco = NR.art.deco || [[], [], []];
NR.art.player = NR.art.player || {
  idle: [{}], run: [{}, {}], jump: [{}], fall: [{}],
  attack: [{}, {}], attack2: [{}], spin: [{}], airslash: [{}],
  hurt: [{}], die: [{}]
};
NR.art.player.attack2 = NR.art.player.attack2 || [{}];
NR.art.player.spin = NR.art.player.spin || [{}];
NR.art.player.airslash = NR.art.player.airslash || [{}];
NR.art.player.iai = NR.art.player.iai || [{}];
NR.art.player.sweep = NR.art.player.sweep || [{}];
NR.art.player.dive = NR.art.player.dive || [{}];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runKatanaStressHarness() {
  console.log('======================================================================');
  console.log('⚔️  NEON RIFT — KATANA COMBAT ADVERSARIAL STRESS TEST HARNESS');
  console.log('======================================================================\n');

  // =========================================================================
  // STRESS TEST 1: Rapid Weapon Switching Under Dynamic States (600+ Cycles)
  // =========================================================================
  console.log('[Stress 1] Executing 600+ Rapid Alternating Weapon Swaps Across States...');

  const p1 = new NR.Player(120, 160);
  p1.hp = 77;
  p1.shield = 33;
  p1.energy = 84;
  p1.vx = 4.2;
  p1.vy = -3.5;
  p1.x = 145;
  p1.y = 190;
  p1.iframe = 24;
  p1.dead = false;

  // Verify multiple weapons exist
  const weapons = p1.weapons();
  assert(weapons.length >= 2, `Player must own >= 2 weapons for swap stress (found ${weapons.length})`);

  const dynamicStates = [
    { name: 'Active Running', vx: 3.8, vy: 0, state: 'run', onGround: true },
    { name: 'Jumping / Ascending', vx: 2.5, vy: -7.5, state: 'jump', onGround: false },
    { name: 'Falling / Aerial Plunge', vx: -1.8, vy: 8.2, state: 'fall', onGround: false },
    { name: 'Active Melee Attack', vx: 2.8, vy: 0, state: 'attack', onGround: true, combo: 2, at: 4 },
    { name: 'Dodge / Roll Phase', vx: 6.5, vy: 0, state: 'dodge', onGround: true, dodgeT: 8 },
    { name: 'Hurt Recovery Phase', vx: -2.0, vy: -1.0, state: 'hurt', onGround: true, iframe: 35 }
  ];

  let swapCount = 0;
  const targetSwaps = 600;

  for (let i = 0; i < targetSwaps; i++) {
    // Inject dynamic state every 25 swaps
    const stateConfig = dynamicStates[Math.floor(i / 25) % dynamicStates.length];
    p1.state = stateConfig.state;
    p1.onGround = stateConfig.onGround;
    p1.vx = stateConfig.vx;
    p1.vy = stateConfig.vy;
    if (stateConfig.combo !== undefined) p1.combo = stateConfig.combo;
    if (stateConfig.at !== undefined) p1.at = stateConfig.at;
    if (stateConfig.dodgeT !== undefined) p1.dodgeT = stateConfig.dodgeT;

    // Vary vital metrics deterministically within valid bounds
    p1.hp = 50 + (i % 45);
    p1.shield = 10 + (i % 30);
    p1.energy = 20 + (i % 70);
    p1.iframe = i % 20;

    // Snapshot state before swap
    const snap = {
      hp: p1.hp,
      shield: p1.shield,
      energy: p1.energy,
      vx: p1.vx,
      vy: p1.vy,
      x: p1.x,
      y: p1.y,
      iframe: p1.iframe,
      dead: p1.dead,
      prevWi: p1.wi
    };

    // Alternate swap direction: +1, -1, or random step
    const dir = (i % 3 === 0) ? 1 : ((i % 3 === 1) ? -1 : (i % 2 === 0 ? 1 : -1));
    p1.swap(dir);
    swapCount++;

    // Assert Zero State Loss Invariants
    assert.strictEqual(p1.hp, snap.hp, `[Swap ${i}] HP altered across swap: expected ${snap.hp}, got ${p1.hp}`);
    assert.strictEqual(p1.shield, snap.shield, `[Swap ${i}] Shield altered: expected ${snap.shield}, got ${p1.shield}`);
    assert.strictEqual(p1.energy, snap.energy, `[Swap ${i}] Energy altered: expected ${snap.energy}, got ${p1.energy}`);
    assert.strictEqual(p1.vx, snap.vx, `[Swap ${i}] vx altered: expected ${snap.vx}, got ${p1.vx}`);
    assert.strictEqual(p1.vy, snap.vy, `[Swap ${i}] vy altered: expected ${snap.vy}, got ${p1.vy}`);
    assert.strictEqual(p1.x, snap.x, `[Swap ${i}] Position X altered: expected ${snap.x}, got ${p1.x}`);
    assert.strictEqual(p1.y, snap.y, `[Swap ${i}] Position Y altered: expected ${snap.y}, got ${p1.y}`);
    assert.strictEqual(p1.iframe, snap.iframe, `[Swap ${i}] Iframe altered: expected ${snap.iframe}, got ${p1.iframe}`);
    assert.strictEqual(p1.dead, snap.dead, `[Swap ${i}] Dead status altered: expected ${snap.dead}, got ${p1.dead}`);

    // Assert Weapon changed cleanly
    assert.strictEqual(
      p1.wi,
      (snap.prevWi + dir + weapons.length) % weapons.length,
      `[Swap ${i}] Active weapon index did not rotate correctly`
    );

    // Assert No NaN or Undefined metrics
    assert(!isNaN(p1.hp) && !isNaN(p1.shield) && !isNaN(p1.energy), `[Swap ${i}] NaN detected in vitals`);
    assert(!isNaN(p1.vx) && !isNaN(p1.vy) && !isNaN(p1.x) && !isNaN(p1.y), `[Swap ${i}] NaN detected in physics`);
  }

  console.log(`  ✓ Successfully executed ${swapCount} rapid alternating swaps across 6 player states with ZERO state loss\n`);

  // =========================================================================
  // STRESS TEST 2: Combo State Machine Fuzzing & Recovery Interruption
  // =========================================================================
  console.log('[Stress 2] Stress-Testing Combo State Machine & Recovery Frames...');

  const p2 = new NR.Player(100, 100);
  while (p2.weapon().id !== 'katana') {
    p2.swap(1);
  }
  p2.onGround = true;
  p2.face = 1;
  NR.input.down = () => false; // Neutral inputs

  // 2.1 Sequential Progression Stress across 50 full 5-hit combo strings
  console.log('  -> Testing 50 sequential 5-hit Raikiri combos...');
  for (let c = 0; c < 50; c++) {
    for (let hit = 0; hit < 5; hit++) {
      assert.strictEqual(p2.combo, hit, `Combo step before hit ${hit + 1} must be ${hit}`);
      p2.startAttack();
      const expectedNext = (hit + 1) % 5;
      assert.strictEqual(p2.combo, expectedNext, `Combo step after hit ${hit + 1} must be ${expectedNext}`);
      assert(p2.comboT > 0, `Combo timer must be active after hit ${hit + 1}`);
      p2.melee(p2.atk);
      p2.at = p2.atk.dur; // advance to end of attack
    }
    assert.strictEqual(p2.combo, 0, 'Combo must cleanly loop back to 0 after H5');
  }
  console.log('     ✓ 50 sequential Raikiri sequences (250 hits) completed with 100% state alignment');

  // 2.2 Rapid Button Mashing (Input Buffer Spam: 100 immediate hits without waiting)
  console.log('  -> Testing rapid button mashing input buffer spam (100 immediate startAttack calls)...');
  p2.combo = 0;
  p2.comboT = 0;
  for (let mash = 0; mash < 100; mash++) {
    p2.startAttack();
    assert(
      typeof p2.combo === 'number' && p2.combo >= 0 && p2.combo <= 4 && !isNaN(p2.combo),
      `[Mash ${mash}] Combo index out of bounds: ${p2.combo}`
    );
    assert(p2.atk && p2.atk.name, `[Mash ${mash}] Attack object missing`);
    assert(p2.comboT > 0, `[Mash ${mash}] Combo timer must be positive`);
    assert.strictEqual(p2.state, 'attack', `[Mash ${mash}] State must be 'attack'`);
  }
  console.log('     ✓ Input buffer spam maintained strict combo index bounds [0..4]');

  // 2.3 Recovery Frame Interruption at Every Single Frame (at = 0..dur+5)
  console.log('  -> Testing recovery frame interruptions at every single frame...');
  for (let step = 0; step < NR.katana.combo.length; step++) {
    const move = NR.katana.combo[step];
    for (let frame = 0; frame <= move.dur + 5; frame++) {
      p2.combo = step;
      p2.comboT = 30;
      p2.startAttack();
      p2.at = frame;

      // Interrupt with dodge
      p2.state = 'dodge';
      p2.dodgeT = 6;
      p2.startAttack();
      assert(p2.combo >= 0 && p2.combo <= 4, `Combo corrupted after dodge interrupt at frame ${frame}`);

      // Interrupt with hurt
      p2.state = 'hurt';
      p2.iframe = 20;
      p2.startAttack();
      assert(p2.combo >= 0 && p2.combo <= 4, `Combo corrupted after hurt interrupt at frame ${frame}`);

      // Interrupt with jump
      p2.state = 'jump';
      p2.onGround = false;
      p2.startAttack();
      assert(p2.combo >= 0 && p2.combo <= 4, `Combo corrupted after jump interrupt at frame ${frame}`);
      p2.onGround = true;
    }
  }
  console.log('     ✓ Recovery frame interruption verified across all attack frames (zero desyncs)');

  // 2.4 Corrupted State Recovery & Timer Expiration
  console.log('  -> Testing corrupted combo counter and timer expiration recovery...');
  p2.dodgeT = 0;
  p2.iaiT = 0;
  p2.state = 'idle';
  p2.onGround = true;
  NR.input.down = () => false;

  // Expired timer
  p2.combo = 3;
  p2.comboT = 0;
  p2.startAttack();
  assert.strictEqual(p2.combo, 1, 'Expired combo timer must reset combo string back to H1');

  // Negative timer
  p2.combo = 2;
  p2.comboT = -10;
  p2.startAttack();
  assert.strictEqual(p2.combo, 1, 'Negative combo timer must reset combo string back to H1');

  // Out of bounds combo index
  p2.combo = 999;
  p2.comboT = 50;
  p2.startAttack();
  assert.strictEqual(p2.combo, 1, 'Out-of-bounds combo index must self-heal and reset to H1');

  // Negative combo index
  p2.combo = -5;
  p2.comboT = 50;
  p2.startAttack();
  assert.strictEqual(p2.combo, 1, 'Negative combo index must self-heal and reset to H1');

  // 2.5 Chaotic Fuzzing (1,500 random combat events)
  console.log('  -> Running chaotic combat fuzzing harness (1,500 iterations)...');
  const dirChoices = ['none', 'down', 'up', 'left', 'right'];
  for (let f = 0; f < 1500; f++) {
    const chosenDir = dirChoices[f % dirChoices.length];
    NR.input.down = (k) => k === chosenDir;
    p2.onGround = (f % 4 !== 0);

    const action = f % 6;
    if (action === 0) {
      p2.startAttack();
    } else if (action === 1) {
      p2.melee(p2.atk);
    } else if (action === 2) {
      p2.update();
    } else if (action === 3) {
      p2.swap(f % 2 === 0 ? 1 : -1);
    } else if (action === 4) {
      p2.special();
    } else {
      p2.hurt(5, 1);
    }

    // Invariant checks
    assert(!isNaN(p2.combo), `[Fuzz ${f}] Combo is NaN`);
    assert(p2.combo >= 0 && p2.combo <= 4, `[Fuzz ${f}] Combo out of range: ${p2.combo}`);
    assert(!isNaN(p2.x) && !isNaN(p2.y), `[Fuzz ${f}] Player position is NaN`);
    assert(!isNaN(p2.vx) && !isNaN(p2.vy), `[Fuzz ${f}] Player velocity is NaN`);
    assert(!isNaN(p2.hp) && !isNaN(p2.shield) && !isNaN(p2.energy), `[Fuzz ${f}] Player vitals are NaN`);
  }
  console.log('     ✓ 1,500 chaotic fuzz cycles executed with 100% invariant preservation\n');

  // =========================================================================
  // STRESS TEST 3: Multi-Target Collision Stress (20 Dummy Enemies in Range)
  // =========================================================================
  console.log('[Stress 3] Multi-Target Collision Stress Testing (20 Simultaneous Targets)...');

  const p3 = new NR.Player(200, 200);
  while (p3.weapon().id !== 'katana') {
    p3.swap(1);
  }
  p3.face = 1;
  p3.onGround = true;

  // Create 20 dummy enemies in forward attack range [210..235] and radius <= 35px
  const dummyEnemies = [];
  for (let e = 0; e < 20; e++) {
    const col = e % 5;
    const row = Math.floor(e / 5);
    dummyEnemies.push({
      id: `dummy_${e}`,
      x: 210 + col * 5, // 210, 215, 220, 225, 230
      y: 196 + row * 2, // 196, 198, 200, 202
      w: 16,
      h: 24,
      hp: 5000,
      maxHp: 5000,
      dead: false,
      spawning: false,
      d: { fixed: false, air: false, elite: false },
      vy: 0,
      stun: 0,
      hitsReceived: 0,
      totalDamage: 0,
      history: [],
      hurt(dmg, dir, opts = {}) {
        this.hp -= dmg;
        this.totalDamage += dmg;
        this.hitsReceived++;
        this.history.push({ dmg, dir, opts });
        if (opts.shock) this.shocked = true;
        if (opts.crit) this.critHit = true;
      }
    });
  }

  NR.game = NR.game || {};
  NR.game.enemies = dummyEnemies;

  // 3.1 Shunshin Iaijutsu with 20 Targets: Pass-through + 20 Queued Vacuum Marks
  console.log('  -> Testing Shunshin Iaijutsu against 20 clustered targets...');
  NR.input.down = (k) => k === 'right';
  p3.startAttack();
  assert(p3.atk.specialSkill === 'shunshin', 'Must select Shunshin Iaijutsu');
  p3.melee(p3.atk);

  let initialHits = 0;
  for (const en of dummyEnemies) {
    if (en.hitsReceived >= 1) initialHits++;
  }
  assert.strictEqual(initialHits, 20, `Initial pass-through slash must hit all 20 targets (hit ${initialHits})`);

  // Simulate 12 frame ticks for vacuum detonations
  for (let frame = 0; frame < 12; frame++) {
    p3.update();
  }

  let secondaryHits = 0;
  for (const en of dummyEnemies) {
    if (en.hitsReceived >= 2) secondaryHits++;
    assert(en.stun >= 16, `Dummy ${en.id} must receive vacuum detonation stun (got ${en.stun})`);
  }
  assert.strictEqual(secondaryHits, 20, `All 20 vacuum detonations must detonate on frame 12 (detonated ${secondaryHits})`);
  console.log('     ✓ Shunshin Iaijutsu hit all 20 targets and detonated 20 delayed vacuum marks cleanly');

  // 3.2 Chidori Nagashi 3 Shock Pulses on 20 Targets
  console.log('  -> Testing Chidori Nagashi 3 shock pulses on 20 targets...');
  p3.x = 200;
  p3.y = 200;
  p3.vx = 0;
  p3.vy = 0;
  p3.face = 1;
  p3.onGround = true;
  NR.input.down = (k) => k === 'down';
  p3.startAttack();
  assert(p3.atk.specialSkill === 'chidori', 'Must select Chidori Nagashi');

  const hitsBeforeChidori = dummyEnemies.map(e => e.hitsReceived);
  p3.melee(p3.atk);

  // Wait 120ms to allow all 3 setTimeout pulses (0ms, 45ms, 90ms) to resolve
  await sleep(150);

  for (let i = 0; i < dummyEnemies.length; i++) {
    const en = dummyEnemies[i];
    const newHits = en.history.slice(hitsBeforeChidori[i]);
    const shockPulses = newHits.filter(h => h.opts.shock && !h.opts.electrical);
    assert.strictEqual(shockPulses.length, 3, `Dummy ${en.id} must receive exactly 3 Chidori shock pulses (got ${shockPulses.length})`);
    assert(en.stun >= 24, `Dummy ${en.id} must receive shock stun (got ${en.stun})`);
  }
  console.log('     ✓ Chidori Nagashi delivered 3 shock pulses across all 20 targets (60 shock pulses total)');

  // 3.3 Tenkū Hishō Anti-Air Juggle Launcher on 20 Targets
  console.log('  -> Testing Tenkū Hishō anti-air launcher on 20 targets...');
  p3.x = 200;
  p3.y = 200;
  p3.vx = 0;
  p3.vy = 0;
  p3.face = 1;
  NR.input.down = (k) => k === 'up';
  p3.startAttack();
  assert(p3.atk.specialSkill === 'tenku', 'Must select Tenkū Hishō');
  p3.melee(p3.atk);

  for (const en of dummyEnemies) {
    assert.strictEqual(en.vy, -6.5, `Dummy ${en.id} must be launched upward with vy = -6.5 (got ${en.vy})`);
    assert(en.stun >= 20, `Dummy ${en.id} must receive anti-air stun (got ${en.stun})`);
  }
  console.log('     ✓ Tenkū Hishō launched all 20 targets into anti-air juggle (vy = -6.5)');

  // 3.4 Raikou Helm Breaker Dive & Landing Crater on 20 Targets
  console.log('  -> Testing Raikou Helm Breaker dive spike & landing crater on 20 targets...');
  p3.x = 200;
  p3.y = 200;
  p3.vx = 0;
  p3.vy = 0;
  p3.face = 1;
  p3.onGround = false;
  NR.input.down = (k) => k === 'down';
  p3.startAttack();
  assert(p3.atk.specialSkill === 'helmBreaker', 'Must select Raikou Helm Breaker');
  p3.melee(p3.atk);

  for (const en of dummyEnemies) {
    assert.strictEqual(en.vy, 8.5, `Dummy ${en.id} must be spiked down with vy = 8.5 (got ${en.vy})`);
  }

  // Land and trigger seismic crater
  p3.onGround = true;
  const hitsBeforeCrater = dummyEnemies.map(e => e.hitsReceived);
  p3.land();

  for (let i = 0; i < dummyEnemies.length; i++) {
    const craterHit = dummyEnemies[i].hitsReceived - hitsBeforeCrater[i];
    assert(craterHit >= 1, `Dummy ${dummyEnemies[i].id} must receive landing crater AOE damage`);
  }
  console.log('     ✓ Raikou Helm Breaker spiked and damaged all 20 targets via landing crater');

  // 3.5 Overdrive Kusanagi Chidori Blade on 20 Targets
  console.log('  -> Testing Overdrive Kusanagi Chidori Blade on 20 targets...');
  p3.x = 200;
  p3.y = 200;
  p3.vx = 0;
  p3.vy = 0;
  p3.face = 1;
  p3.energy = 100;
  const hitsBeforeOverdrive = dummyEnemies.map(e => e.hitsReceived);
  p3.special();
  assert.strictEqual(p3.energy, 50, 'Overdrive must consume 50 energy');

  // Verify initial dash hits
  for (let i = 0; i < dummyEnemies.length; i++) {
    const dashHit = dummyEnemies[i].hitsReceived - hitsBeforeOverdrive[i];
    assert(dashHit >= 1, `Dummy ${dummyEnemies[i].id} must be struck by Overdrive zigzag dash`);
  }

  // Wait 150ms for radial shockwave
  await sleep(150);

  for (let i = 0; i < dummyEnemies.length; i++) {
    const totalOverdriveHits = dummyEnemies[i].hitsReceived - hitsBeforeOverdrive[i];
    assert(totalOverdriveHits >= 2, `Dummy ${dummyEnemies[i].id} must receive radial shockwave damage (got ${totalOverdriveHits})`);
  }
  console.log('     ✓ Overdrive Kusanagi Chidori Blade executed multi-dash and radial blast across 20 targets cleanly\n');

  // =========================================================================
  // STRESS TEST 4: Overdrive Energy Threshold Boundary Tests
  // =========================================================================
  console.log('[Stress 4] Overdrive Energy Threshold Boundary Tests (0, 1, 49, 49.99, 50, 51, 100)...');

  const p4 = new NR.Player(150, 150);
  while (p4.weapon().id !== 'katana') {
    p4.swap(1);
  }
  p4.face = 1;

  let lastFlash = '';
  NR.ui = NR.ui || {};
  NR.ui.flash = (msg) => { lastFlash = msg; };

  // Sub-threshold test cases: must be rejected with zero energy loss, zero iframes, and zero dash
  const subThresholds = [0, 1, 49, 49.99, -10];
  for (const energyVal of subThresholds) {
    p4.energy = energyVal;
    p4.iframe = 0;
    p4.vx = 0;
    lastFlash = '';

    p4.special();

    assert.strictEqual(
      p4.energy,
      energyVal,
      `[Energy ${energyVal}] Sub-threshold energy was improperly deducted (became ${p4.energy})`
    );
    assert.strictEqual(p4.iframe, 0, `[Energy ${energyVal}] Iframes granted on failed overdrive`);
    assert.strictEqual(p4.vx, 0, `[Energy ${energyVal}] Dash velocity assigned on failed overdrive`);
    assert.strictEqual(lastFlash, 'NEED 50 ENERGY', `[Energy ${energyVal}] Flash rejection message missing`);
  }
  console.log('  ✓ Strict rejection verified for sub-threshold energy values: 0, 1, 49, 49.99, -10');

  // Exact threshold & above-threshold test cases: must consume exactly 50 energy and grant overdrive
  const validThresholds = [
    { start: 50, expectedRemain: 0 },
    { start: 51, expectedRemain: 1 },
    { start: 99, expectedRemain: 49 },
    { start: 100, expectedRemain: 50 }
  ];

  for (const { start, expectedRemain } of validThresholds) {
    p4.energy = start;
    p4.iframe = 0;
    p4.vx = 0;
    lastFlash = '';

    p4.special();

    assert.strictEqual(
      p4.energy,
      expectedRemain,
      `[Energy ${start}] Expected remaining energy ${expectedRemain}, got ${p4.energy}`
    );
    assert(p4.iframe >= 48, `[Energy ${start}] Expected iframes >= 48, got ${p4.iframe}`);
    assert(p4.vx >= 9.0, `[Energy ${start}] Expected dash velocity >= 9.0, got ${p4.vx}`);
  }
  console.log('  ✓ Strict acceptance & exact 50-energy deduction verified for: 50, 51, 99, 100');

  // Wait for pending timeouts to settle cleanly
  await sleep(150);

  console.log('\n======================================================================');
  console.log('✅ ALL 4 EMPIRICAL ADVERSARIAL STRESS HARNESSES PASSED 100%!');
  console.log('======================================================================\n');
  process.exit(0);
}

runKatanaStressHarness().catch((err) => {
  console.error('\n❌ STRESS TEST FAILURE:', err);
  process.exit(1);
});
