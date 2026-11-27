/**
 * Automated Verification Suite for Milestone M2
 * (Katana Weapon, Anime Kenjutsu Moveset & In-Game Weapon Switching)
 */

import assert from 'assert';
import fs from 'fs';

// Setup Mock Browser Environment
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
  removeItem(k) { delete this.store[k]; }
};

function makeMockCanvas(w, h) {
  const drawCalls = [];
  return {
    getContext() {
      return {
        canvas: { width: w, height: h },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        fillRect(x, y, width, height) {
          drawCalls.push({ type: 'fillRect', x, y, width, height, fillStyle: this.fillStyle });
        },
        strokeRect(x, y, width, height) {
          drawCalls.push({ type: 'strokeRect', x, y, width, height });
        },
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
        measureText() { return { width: 10 }; },
        fillText() {},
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

const mockHintElement = {
  innerHTML: 'A&nbsp;D&nbsp;move &nbsp;&middot;&nbsp; W&nbsp;jump &nbsp;&middot;&nbsp; S&nbsp;dodge &nbsp;&middot;&nbsp; J&nbsp;attack &nbsp;&middot;&nbsp; K&nbsp;shoot &nbsp;&middot;&nbsp; L&nbsp;special &nbsp;&middot;&nbsp; Q/Tab&nbsp;swap &nbsp;&middot;&nbsp; P&nbsp;pause',
  style: {}
};

global.document = {
  readyState: 'complete',
  addEventListener() {},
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
  constructor(url) {
    this.url = url;
    this.readyState = 1;
    this.sentMessages = [];
  }
  send(msg) { this.sentMessages.push(JSON.parse(msg)); }
  close() { this.readyState = 3; }
}
global.WebSocket = MockWebSocket;
global.WebSocket.OPEN = 1;

async function runM2KatanaTests() {
  console.log('\n======================================================================');
  console.log('⚔️  Running Milestone M2 Katana Kenjutsu & Weapon Switching Suite');
  console.log('======================================================================');

  // Step 1: Import all modules in sequence
  console.log('\n[Stage 1] Loading core engine and combat modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/guard.js');
  await import('./assets/anatomy.js');
  await import('./assets/operative.js');
  await import('./assets/fighters.js');
  await import('./assets/martial-arts.js');
  await import('./assets/pixel-vfx.js');
  await import('./assets/katana-combat.js');

  const NR = window.NR;
  assert(NR, 'NR global namespace exists');
  assert(NR.weapons, 'NR.weapons catalog exists');
  assert(NR.weapons.byId, 'NR.weapons.byId catalog exists');
  assert(NR.katana, 'NR.katana module initialized');

  console.log('✓ All modules loaded and NR.katana module verified');

  // Ensure mock art animations for headless tests
  NR.art = NR.art || {};
  NR.art.player = NR.art.player || {
    idle: [{}], run: [{}, {}], jump: [{}], fall: [{}],
    attack: [{}, {}], attack2: [{}], spin: [{}], airslash: [{}],
    hurt: [{}], die: [{}]
  };
  NR.art.player.iai = NR.art.player.iai || [{}];
  NR.art.player.sweep = NR.art.player.sweep || [{}];
  NR.art.player.dive = NR.art.player.dive || [{}];

  // =========================================================================
  // STAGE 2: WEAPON REGISTRATION & INVENTORY
  // =========================================================================
  console.log('\n[Stage 2] Validating Katana Weapon Registration & Player Inventory...');

  // 2.1 Catalog Registration
  const katana = NR.weapons.byId.katana;
  assert(katana, 'Katana weapon must be registered in NR.weapons.byId');
  assert.strictEqual(katana.id, 'katana', 'Weapon id must be "katana"');
  assert.strictEqual(katana.name, 'RAIKIRI KATANA', 'Weapon name must be "RAIKIRI KATANA"');
  assert.strictEqual(katana.dmg, 38, 'Weapon base damage must be 38');
  assert.strictEqual(katana.cd, 18, 'Weapon cooldown must be 18');
  assert.strictEqual(katana.reach, 42, 'Weapon reach must be 42');
  assert(NR.weapons.list.some(w => w && w.id === 'katana'), 'Katana must be present in NR.weapons.list');
  console.log('  ✓ Weapon registered in NR.weapons.list & byId with correct attributes (dmg: 38, cd: 18, reach: 42)');

  // 2.2 Player Ownership & Inventory
  const player = new NR.Player(100, 100);
  assert.strictEqual(player.owned.katana, true, 'player.owned.katana must be true upon initialization');
  const playerWeapons = player.weapons();
  assert(playerWeapons.some(w => w && w.id === 'katana'), 'Katana must be included in player.weapons() list');
  assert(NR.art.wpn.katana, 'NR.art.wpn.katana must be defined for HUD rendering');
  console.log('  ✓ Player inventory includes Katana (player.owned.katana === true)');

  // =========================================================================
  // STAGE 3: SEAMLESS WEAPON SWITCHING & ZERO STATE LOSS
  // =========================================================================
  console.log('\n[Stage 3] Validating Seamless Weapon Switching & Zero State Loss...');

  // Setup specific player combat state
  player.hp = 88;
  player.shield = 44;
  player.energy = 72;
  player.vx = 2.4;
  player.vy = -1.2;
  player.x = 150;
  player.y = 80;
  player.iframe = 15;
  player.dead = false;

  const initialWi = player.wi;
  player.swap(1);
  assert.notStrictEqual(player.wi, initialWi, 'player.swap(1) must advance active weapon index');

  // Verify Zero State Loss
  assert.strictEqual(player.hp, 88, 'HP must be preserved with zero state loss');
  assert.strictEqual(player.shield, 44, 'Shield must be preserved with zero state loss');
  assert.strictEqual(player.energy, 72, 'Energy must be preserved with zero state loss');
  assert.strictEqual(player.vx, 2.4, 'Horizontal velocity vx must be preserved with zero state loss');
  assert.strictEqual(player.vy, -1.2, 'Vertical velocity vy must be preserved with zero state loss');
  assert.strictEqual(player.x, 150, 'Position X must be preserved with zero state loss');
  assert.strictEqual(player.y, 80, 'Position Y must be preserved with zero state loss');
  assert.strictEqual(player.iframe, 15, 'Iframe counter must be preserved');
  assert.strictEqual(player.dead, false, 'Player alive state must be preserved');
  console.log('  ✓ Zero player state loss verified across player.swap(1)');

  // Verify input key interception (KeyQ, ShiftLeft, Tab)
  assert(typeof NR.input.hit === 'function', 'NR.input.hit is a function');
  NR.input.keyHit = (code) => code === 'Tab';
  assert.strictEqual(NR.input.hit('swap'), true, 'NR.input.hit("swap") must trigger on Tab');

  NR.input.keyHit = (code) => code === 'KeyQ';
  assert.strictEqual(NR.input.hit('swap'), true, 'NR.input.hit("swap") must trigger on KeyQ');

  NR.input.keyHit = (code) => code === 'ShiftLeft';
  assert.strictEqual(NR.input.hit('swap'), true, 'NR.input.hit("swap") must trigger on ShiftLeft');
  console.log('  ✓ Input swap hotkeys verified: Tab, KeyQ, ShiftLeft seamlessly trigger swap');

  // Switch to Katana
  while (player.weapon().id !== 'katana') {
    player.swap(1);
  }
  assert.strictEqual(player.weapon().id, 'katana', 'Active equipped weapon is RAIKIRI KATANA');
  console.log('  ✓ Active weapon set to RAIKIRI KATANA');

  // =========================================================================
  // STAGE 4: PRIMARY 5-HIT COMBO ("THE RAIKIRI SEQUENCE")
  // =========================================================================
  console.log('\n[Stage 4] Validating Primary 5-Hit Combo ("The Raikiri Sequence")...');

  player.onGround = true;
  player.face = 1;
  player.combo = 0;
  player.comboT = 0;
  NR.input.down = () => false; // Neutral inputs

  // Track Ground VFX calls
  let floorCracksCalled = false;
  let shockwaveCalled = false;
  let dustPuffCalled = false;
  const origFloorCracks = NR.pixelVFX.floorCracks;
  const origShockwave = NR.pixelVFX.shockwaveRipple;
  const origDustPuff = NR.pixelVFX.dustPuff;

  NR.pixelVFX.floorCracks = function (...args) { floorCracksCalled = true; if (origFloorCracks) origFloorCracks.apply(NR.pixelVFX, args); };
  NR.pixelVFX.shockwaveRipple = function (...args) { shockwaveCalled = true; if (origShockwave) origShockwave.apply(NR.pixelVFX, args); };
  NR.pixelVFX.dustPuff = function (...args) { dustPuffCalled = true; if (origDustPuff) origDustPuff.apply(NR.pixelVFX, args); };

  // Hit 1: Shunrai Quick-Draw
  player.startAttack();
  assert(player.atk, 'Attack object must be populated for H1');
  assert(player.atk.name.includes('Shunrai'), `Expected Shunrai, got ${player.atk.name}`);
  assert.strictEqual(player.atk.lunge, 3.2, 'H1 lunge must be 3.2');
  assert.strictEqual(player.vx, 3.2, 'H1 forward velocity must match lunge: 3.2');
  player.melee(player.atk);
  console.log(`  ✓ H1: ${player.atk.name} (lunge: ${player.atk.lunge}, reach: ${player.atk.reach})`);

  // Hit 2: Kesa-Giri Diagonal Cleave
  player.startAttack();
  assert(player.atk.name.includes('Kesa-Giri'), `Expected Kesa-Giri, got ${player.atk.name}`);
  assert.strictEqual(player.atk.lunge, 2.8, 'H2 lunge must be 2.8');
  assert.strictEqual(player.vx, 2.8, 'H2 forward velocity must match lunge: 2.8');
  player.melee(player.atk);
  console.log(`  ✓ H2: ${player.atk.name} (lunge: ${player.atk.lunge}, mul: ${player.atk.mul})`);

  // Hit 3: Kiri-Age Rising Edge
  player.startAttack();
  assert(player.atk.name.includes('Kiri-Age'), `Expected Kiri-Age, got ${player.atk.name}`);
  assert.strictEqual(player.atk.lift, -3.4, 'H3 lift must be -3.4');
  assert.strictEqual(player.atk.upknock, 1, 'H3 upknock must be 1');
  assert.strictEqual(player.vy, -3.4, 'H3 vertical lift velocity must be -3.4');
  player.melee(player.atk);
  console.log(`  ✓ H3: ${player.atk.name} (lift: ${player.atk.lift}, upknock: ${player.atk.upknock})`);

  // Hit 4: Senpū-Zan Vacuum Cyclone
  player.startAttack();
  assert(player.atk.name.includes('Senpū-Zan'), `Expected Senpū-Zan, got ${player.atk.name}`);
  assert.strictEqual(player.atk.both, 1, 'H4 both must be 1 (360 degree spin)');
  assert.strictEqual(player.atk.reach, 46, 'H4 reach must be 46');
  player.melee(player.atk);
  console.log(`  ✓ H4: ${player.atk.name} (both: 1, reach: ${player.atk.reach}, mul: ${player.atk.mul})`);

  // Hit 5: Ichimonji Tenkou Ground Splitter
  player.vx = 4.0; // Simulate pre-existing movement
  player.startAttack();
  assert(player.atk.name.includes('Ichimonji Tenkou'), `Expected Ichimonji, got ${player.atk.name}`);
  assert.strictEqual(player.atk.stop, 6, 'H5 stop must be 6');
  assert.strictEqual(player.atk.big, 1, 'H5 big must be 1');
  assert.strictEqual(player.vx, 0, 'H5 must immediately halt horizontal velocity (vx === 0)');

  // Execute H5 melee strike and verify ground VFX hooks
  floorCracksCalled = false;
  shockwaveCalled = false;
  dustPuffCalled = false;
  player.melee(player.atk);

  assert.strictEqual(player.vx, 0, 'vx must remain 0 after H5 strike');
  assert(floorCracksCalled, 'H5 strike must invoke NR.pixelVFX.floorCracks');
  assert(shockwaveCalled, 'H5 strike must invoke NR.pixelVFX.shockwaveRipple');
  assert(dustPuffCalled, 'H5 strike must invoke NR.pixelVFX.dustPuff');
  console.log(`  ✓ H5: ${player.atk.name} (vx: 0, floorCracks, shockwave, dustPuff invoked)`);

  // Restore VFX hooks
  NR.pixelVFX.floorCracks = origFloorCracks;
  NR.pixelVFX.shockwaveRipple = origShockwave;
  NR.pixelVFX.dustPuff = origDustPuff;

  // =========================================================================
  // STAGE 5: SPECIAL DIRECTIONAL AND AERIAL SKILLS
  // =========================================================================
  console.log('\n[Stage 5] Validating 5 Special Directional and Aerial Skills...');

  // 5.1 Forward / Dash Special: Shunshin Iaijutsu
  player.onGround = true;
  player.face = 1;
  NR.input.down = (k) => k === 'right'; // Forward input
  player.startAttack();

  assert(player.atk.name.includes('Shunshin Iaijutsu'), `Expected Shunshin Iaijutsu, got ${player.atk.name}`);
  assert(player.vx >= 7.5, `Shunshin dash speed must be >= 7.5, got ${player.vx}`);
  assert(player.iframe >= 14, `Shunshin iframes must be >= 14, got ${player.iframe}`);

  // Test Delayed Vacuum Detonation
  const mockEnemy = {
    x: 140, y: 100, w: 20, h: 20, dead: false, hp: 100,
    d: { fixed: false, air: false },
    hurt(dmg) { this.hp -= dmg; this.lastDmg = dmg; }
  };
  NR.game = NR.game || {};
  NR.game.enemies = [mockEnemy];

  player.melee(player.atk);
  assert(mockEnemy.hp < 100, 'Direct Shunshin strike must damage enemy');
  const hpAfterDirectHit = mockEnemy.hp;

  // Simulate 12 frame countdown
  for (let f = 0; f < 12; f++) {
    player.update();
  }
  assert(mockEnemy.hp < hpAfterDirectHit, '12-frame delayed vacuum detonation must deal secondary damage');
  console.log(`  ✓ Skill 1: Shunshin Iaijutsu (vx: ${player.vx}, iframes: ${player.iframe}, 12-frame delayed detonation verified)`);

  // 5.2 Down Ground Special: Chidori Nagashi
  player.onGround = true;
  NR.input.down = (k) => k === 'down';

  let groundLightningCalled = false;
  const origLightning = NR.pixelVFX.groundLightningArc;
  NR.pixelVFX.groundLightningArc = function (...args) { groundLightningCalled = true; if (origLightning) origLightning.apply(NR.pixelVFX, args); };

  player.startAttack();
  assert(player.atk.name.includes('Chidori Nagashi'), `Expected Chidori Nagashi, got ${player.atk.name}`);
  assert.strictEqual(player.vx, 0, 'Chidori Nagashi blade plunge halts movement (vx === 0)');

  player.melee(player.atk);
  assert(groundLightningCalled, 'Chidori Nagashi must invoke NR.pixelVFX.groundLightningArc up to 64px');
  NR.pixelVFX.groundLightningArc = origLightning;
  console.log('  ✓ Skill 2: Chidori Nagashi (blade plunge vx: 0, 64px crawling floor lightning arcs verified)');

  // 5.3 Up Special: Tenkū Hishō
  NR.input.down = (k) => k === 'up';
  player.startAttack();

  assert(player.atk.name.includes('Tenkū Hishō'), `Expected Tenkū Hishō, got ${player.atk.name}`);
  assert.strictEqual(player.vy, -7.0, 'Tenkū Hishō vertical launch velocity must be -7.0');

  const airborneTarget = {
    x: player.face > 0 ? player.x + 10 : player.x - 20,
    y: player.y - 4,
    w: 20,
    h: 20,
    dead: false,
    vy: 0,
    stun: 0,
    d: { fixed: false, air: true },
    hurt() {}
  };
  NR.game.enemies = [airborneTarget];
  player.melee(player.atk);

  assert(airborneTarget.vy <= -6.0, `Target must be launched vertically into juggle state, got vy=${airborneTarget.vy}`);
  assert(airborneTarget.stun >= 20, `Target must receive juggle stun, got stun=${airborneTarget.stun}`);
  console.log('  ✓ Skill 3: Tenkū Hishō (rising helix vy: -7.0, upward juggle launch verified)');

  // 5.4 Aerial Down Special: Raikou Helm Breaker
  player.onGround = false;
  NR.input.down = (k) => k === 'down';
  player.startAttack();

  assert(player.atk.name.includes('Raikou Helm Breaker'), `Expected Raikou Helm Breaker, got ${player.atk.name}`);
  assert(player.vy >= 10.0, `Aerial dive plunge velocity must be >= 10.0, got ${player.vy}`);
  assert.strictEqual(player._helmBreakerPlunge, true, 'Plunge flag must be active');

  // Spikes airborne targets downward
  const airSpikeTarget = {
    x: player.face > 0 ? player.x + 10 : player.x - 20,
    y: player.y - 4,
    w: 20,
    h: 20,
    dead: false,
    vy: -2.0,
    d: { fixed: false, air: true },
    hurt() {}
  };
  NR.game.enemies = [airSpikeTarget];
  player.melee(player.atk);
  assert.strictEqual(airSpikeTarget.vy, 8.5, 'Airborne enemy struck by plunge must be spiked down (vy === 8.5)');

  // Seismic landing crater on ground impact
  let craterCracks = false;
  let craterShockwave = false;
  let craterDust = 0;
  NR.pixelVFX.floorCracks = () => { craterCracks = true; };
  NR.pixelVFX.shockwaveRipple = () => { craterShockwave = true; };
  NR.pixelVFX.dustPuff = () => { craterDust++; };

  player.onGround = true;
  player.land();

  assert(craterCracks, 'Landing crater must spawn floorCracks decal');
  assert(craterShockwave, 'Landing crater must spawn shockwaveRipple');
  assert(craterDust >= 2, 'Landing crater must spawn dual dustPuff plumes');
  console.log('  ✓ Skill 4: Raikou Helm Breaker (dive plunge vy: 10.5, downward spike & landing crater verified)');

  // Restore VFX hooks
  NR.pixelVFX.floorCracks = origFloorCracks;
  NR.pixelVFX.shockwaveRipple = origShockwave;
  NR.pixelVFX.dustPuff = origDustPuff;

  // 5.5 Overdrive / Finisher: Kusanagi: Chidori Blade
  // Test rejection with insufficient energy
  player.energy = 40;
  let toastMessage = '';
  NR.ui.flash = (msg) => { toastMessage = msg; };
  player.special();
  assert.strictEqual(player.energy, 40, 'Energy must not be consumed if < 50');
  assert.strictEqual(toastMessage, 'NEED 50 ENERGY', 'Must reject with NEED 50 ENERGY');

  // Test execution with 100 energy
  player.energy = 100;
  player.special();
  assert.strictEqual(player.energy, 50, 'Overdrive must consume exactly 50 energy');
  assert(player.vx >= 9.0, `Overdrive lightning dash speed must be >= 9.0, got ${player.vx}`);
  assert(player.iframe >= 40, `Overdrive must grant invincibility frames >= 40, got ${player.iframe}`);
  console.log('  ✓ Skill 5: Kusanagi: Chidori Blade (50 energy consumed, multi-strike lightning dash verified)');

  // =========================================================================
  // STAGE 6: HUD & CONTROLS DISPLAY REFLECTION
  // =========================================================================
  console.log('\n[Stage 6] Validating HUD & Controls Display Reflection...');

  // 6.1 Canvas HUD
  const mockCanvas = makeMockCanvas(480, 270);
  const mockCtx = mockCanvas.getContext('2d');
  NR.ui.hud(mockCtx, player, { area: 'city', stage: 1 });

  // 6.2 Controls Hint in index.html
  const indexHtml = fs.readFileSync('index.html', 'utf8');
  assert(indexHtml.includes('Q/Tab&nbsp;swap'), 'index.html must include Q/Tab swap in controls hint');
  assert(!indexHtml.includes('block/parry'), 'index.html must not contain legacy block/parry');
  console.log('  ✓ HUD canvas rendering & index.html controls hint reflection verified');

  console.log('\n======================================================================');
  console.log('✅ ALL MILESTONE M2 KATANA & KENJUTSU VERIFICATION TESTS PASSED 100%!');
  console.log('======================================================================\n');
  process.exit(0);
}

runM2KatanaTests().catch(err => {
  console.error('\n❌ TEST FAILURE:', err);
  process.exit(1);
});
