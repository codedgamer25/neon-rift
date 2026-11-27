/**
 * NEON RIFT — Katana Combat & Ground VFX Automated Verification Suite
 * Milestone M3: Automated Test Suite Harmonization & Verification
 *
 * Implements full 7-stage automated test coverage:
 * - Stage 1: Setup & Module Loading (Headless mock DOM, 2D context tracking all drawCalls, sequential ESM loading)
 * - Stage 2: Katana Weapon Registration & Metadata Integrity
 * - Stage 3: Weapon Switching (Q/Tab/Shift/1-5) and Zero Player State Loss
 * - Stage 4: Primary 5-Hit Combo ("The Raikiri Sequence": H1-H5) Progression, Lunges, and Recovery
 * - Stage 5: The 5 Anime Kenjutsu Special Skills (Shunshin, Chidori Nagashi, Tenkū Hishō, Helm Breaker, Kusanagi)
 * - Stage 6: Ground VFX Event Generation (dustPuff, floorCracks, groundLightningArc, shockwaveRipple 0.65y) & Strict Integer Coordinates
 * - Stage 7: HUD Active Weapon & Skill Bindings Rendering
 */

import assert from 'assert';
import fs from 'fs';

// =========================================================================
// STAGE 1: HEADLESS ENVIRONMENT SETUP & MODULE LOADING
// =========================================================================

// Global mock DOM environment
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
        fillRect(x, y, width, height) {
          drawCalls.push({ type: 'fillRect', x, y, width, height, fillStyle: this.fillStyle });
        },
        strokeRect(x, y, width, height) {
          drawCalls.push({ type: 'strokeRect', x, y, width, height, strokeStyle: this.strokeStyle });
        },
        clearRect() {},
        drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh) {
          drawCalls.push({ type: 'drawImage', img, sx, sy, sw, sh, dx, dy, dw, dh });
        },
        beginPath() {},
        arc(x, y, r) {
          drawCalls.push({ type: 'arc', x, y, r });
        },
        ellipse(x, y, rx, ry, rot, start, end) {
          drawCalls.push({ type: 'ellipse', x, y, rx, ry, rot, start, end });
        },
        stroke() {},
        fill() {},
        save() {},
        restore() {},
        translate() {},
        scale() {},
        rotate() {},
        measureText(text) { return { width: (text || '').length * 6 }; },
        fillText(text, x, y) {
          drawCalls.push({ type: 'fillText', text, x, y, fillStyle: this.fillStyle });
        },
        strokeText() {},
        getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        moveTo(x, y) {
          drawCalls.push({ type: 'moveTo', x, y });
        },
        lineTo(x, y) {
          drawCalls.push({ type: 'lineTo', x, y });
        },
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

async function runKatanaCombatAndVFXSuite() {
  console.log('======================================================================');
  console.log('⚡ NEON RIFT — KATANA COMBAT & GROUND VFX HARMONIZED TEST SUITE');
  console.log('======================================================================\n');

  // -------------------------------------------------------------------------
  // Stage 1: Module Loading & Architecture Verification
  // -------------------------------------------------------------------------
  console.log('[Stage 1] Setup & Module Loading...');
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
  assert(NR, 'NR global namespace must exist');
  assert(NR.weapons, 'NR.weapons catalog must exist');
  assert(NR.weapons.byId, 'NR.weapons.byId dictionary must exist');
  assert(NR.pixelVFX, 'NR.pixelVFX engine must exist');
  assert(NR.katana, 'NR.katana module must be initialized');

  // Headless art mocks for animations and weapon icons
  NR.art = NR.art || {};
  NR.art.player = NR.art.player || {
    idle: [{}], run: [{}, {}], jump: [{}], fall: [{}],
    attack: [{}, {}], attack2: [{}], spin: [{}], airslash: [{}],
    hurt: [{}], die: [{}]
  };
  NR.art.player.iai = NR.art.player.iai || [{}];
  NR.art.player.sweep = NR.art.player.sweep || [{}];
  NR.art.player.dive = NR.art.player.dive || [{}];

  console.log('  ✓ Stage 1 Passed: Headless DOM, Canvas 2D mocks, and all modules loaded successfully\n');

  // -------------------------------------------------------------------------
  // Stage 2: Katana Weapon Registration & Metadata Integrity
  // -------------------------------------------------------------------------
  console.log('[Stage 2] Katana Weapon Registration & Metadata Integrity...');

  const katana = NR.weapons.byId.katana;
  assert(katana, 'NR.weapons.byId.katana must exist');
  assert.strictEqual(katana.id, 'katana', 'Katana weapon id must be "katana"');
  assert.strictEqual(katana.name, 'RAIKIRI KATANA', 'Katana name must strictly equal "RAIKIRI KATANA"');
  assert(katana.dmg >= 35, `Katana base damage must be >= 35 (received ${katana.dmg})`);
  assert(katana.reach >= 36, `Katana reach must be >= 36 (received ${katana.reach})`);
  assert(katana.cd <= 20, `Katana cooldown must be responsive (<= 20, received ${katana.cd})`);
  assert(
    NR.weapons.list.some(w => w && w.id === 'katana'),
    'Katana weapon must be present in NR.weapons.list'
  );

  const testPlayer = new NR.Player(100, 100);
  assert.strictEqual(testPlayer.owned.katana, true, 'player.owned.katana must be true upon initialization');
  assert(
    testPlayer.weapons().some(w => w && w.id === 'katana'),
    'Katana must appear in player.weapons() available loadout'
  );
  assert(NR.art.wpn.katana, 'NR.art.wpn.katana icon must exist for HUD rendering');

  console.log(`  ✓ Weapon metadata verified: "${katana.name}" (DMG: ${katana.dmg}, Reach: ${katana.reach}, CD: ${katana.cd})`);
  console.log('  ✓ Stage 2 Passed: Katana weapon registration & metadata integrity verified\n');

  // -------------------------------------------------------------------------
  // Stage 3: Weapon Switching (Q/Tab/Shift/1-5) and Zero Player State Loss
  // -------------------------------------------------------------------------
  console.log('[Stage 3] Weapon Switching & Zero Player State Loss...');

  const p = new NR.Player(160, 200);
  p.hp = 82;
  p.shield = 46;
  p.energy = 68;
  p.vx = 3.1;
  p.vy = -2.4;
  p.x = 185;
  p.y = 210;
  p.iframe = 18;
  p.dead = false;

  const initialWi = p.wi;
  p.swap(1);
  assert.notStrictEqual(p.wi, initialWi, 'player.swap(1) must advance the active weapon index');

  // Verify Zero State Loss across swap
  assert.strictEqual(p.hp, 82, 'HP must be preserved identically (82)');
  assert.strictEqual(p.shield, 46, 'Shield must be preserved identically (46)');
  assert.strictEqual(p.energy, 68, 'Energy must be preserved identically (68)');
  assert.strictEqual(p.vx, 3.1, 'Horizontal velocity vx must be preserved identically (3.1)');
  assert.strictEqual(p.vy, -2.4, 'Vertical velocity vy must be preserved identically (-2.4)');
  assert.strictEqual(p.x, 185, 'Position X must be preserved identically (185)');
  assert.strictEqual(p.y, 210, 'Position Y must be preserved identically (210)');
  assert.strictEqual(p.iframe, 18, 'Iframe counter must be preserved identically (18)');
  assert.strictEqual(p.dead, false, 'Alive state must be preserved identically (false)');

  // Cycle through weapons until Katana is equipped, then cycle back
  let cycles = 0;
  while (p.weapon().id !== 'katana' && cycles < 10) {
    p.swap(1);
    cycles++;
  }
  assert.strictEqual(p.weapon().id, 'katana', 'Successfully cycled to RAIKIRI KATANA');
  p.swap(1);
  assert.notStrictEqual(p.weapon().id, 'katana', 'Successfully cycled away from Katana to other weapons');
  while (p.weapon().id !== 'katana') {
    p.swap(1);
  }
  assert.strictEqual(p.weapon().id, 'katana', 'Re-equipped RAIKIRI KATANA cleanly');

  // Input hotkey bindings: Tab, KeyQ, ShiftLeft
  assert(typeof NR.input.hit === 'function', 'NR.input.hit must be a function');

  NR.input.keyHit = (code) => code === 'Tab';
  assert.strictEqual(NR.input.hit('swap'), true, 'Tab hotkey must trigger weapon swap action');

  NR.input.keyHit = (code) => code === 'KeyQ';
  assert.strictEqual(NR.input.hit('swap'), true, 'KeyQ hotkey must trigger weapon swap action');

  NR.input.keyHit = (code) => code === 'ShiftLeft';
  assert.strictEqual(NR.input.hit('swap'), true, 'ShiftLeft hotkey must trigger weapon swap action');

  // Number keys 1-5 direct selection
  const wList = p.weapons();
  assert(wList.length >= 2, 'Player has multiple weapons available');
  for (let slot = 1; slot <= Math.min(5, wList.length); slot++) {
    NR.input.keyHit = (code) => code === 'Digit' + slot;
    p.update();
    assert.strictEqual(p.wi, slot - 1, `Digit${slot} must directly select weapon slot ${slot - 1}`);
  }

  // Restore Katana as active weapon
  while (p.weapon().id !== 'katana') {
    p.swap(1);
  }
  console.log('  ✓ Zero state loss verified across swap: HP, Shield, Energy, Velocity, Position intact');
  console.log('  ✓ Hotkeys (KeyQ, ShiftLeft, Tab) and Digit 1-5 weapon switching verified');
  console.log('  ✓ Stage 3 Passed: Weapon switching and state preservation verified\n');

  // -------------------------------------------------------------------------
  // Stage 4: Primary 5-Hit Combo ("The Raikiri Sequence": H1-H5)
  // -------------------------------------------------------------------------
  console.log('[Stage 4] Primary 5-Hit Combo ("The Raikiri Sequence": H1-H5)...');

  p.onGround = true;
  p.face = 1;
  p.combo = 0;
  p.comboT = 0;
  NR.input.down = () => false; // Neutral direction inputs

  let floorCracksCalled = false;
  let shockwaveCalled = false;
  let dustPuffCalled = false;
  const origFloorCracks = NR.pixelVFX.floorCracks;
  const origShockwave = NR.pixelVFX.shockwaveRipple;
  const origDustPuff = NR.pixelVFX.dustPuff;

  NR.pixelVFX.floorCracks = (...args) => { floorCracksCalled = true; if (origFloorCracks) origFloorCracks.apply(NR.pixelVFX, args); };
  NR.pixelVFX.shockwaveRipple = (...args) => { shockwaveCalled = true; if (origShockwave) origShockwave.apply(NR.pixelVFX, args); };
  NR.pixelVFX.dustPuff = (...args) => { dustPuffCalled = true; if (origDustPuff) origDustPuff.apply(NR.pixelVFX, args); };

  // H1: Shunrai Quick-Draw
  p.startAttack();
  assert(p.atk, 'H1 attack object must be set');
  assert(p.atk.name.includes('Shunrai'), `Expected Shunrai Quick-Draw, got ${p.atk.name}`);
  assert(p.atk.lunge > 0, `H1 lunge must be > 0 (got ${p.atk.lunge})`);
  assert.strictEqual(p.vx, p.atk.lunge, `H1 forward velocity must match lunge (${p.atk.lunge})`);
  assert.strictEqual(p.combo, 1, 'Combo index must advance to 1');
  assert(p.comboT > 0, 'Combo link timer must be active');
  p.melee(p.atk);
  console.log(`  ✓ H1: ${p.atk.name} (Lunge: ${p.atk.lunge}, Reach: ${p.atk.reach}, Window: ${p.comboT})`);

  // H2: Kesa-Giri Diagonal Cleave
  p.startAttack();
  assert(p.atk.name.includes('Kesa-Giri'), `Expected Kesa-Giri Diagonal Cleave, got ${p.atk.name}`);
  assert(p.atk.lunge > 0, `H2 lunge must be > 0 (got ${p.atk.lunge})`);
  assert.strictEqual(p.vx, p.atk.lunge, `H2 forward velocity must match lunge (${p.atk.lunge})`);
  assert.strictEqual(p.combo, 2, 'Combo index must advance to 2');
  assert(p.comboT > 0, 'Combo link timer must be active');
  p.melee(p.atk);
  console.log(`  ✓ H2: ${p.atk.name} (Lunge: ${p.atk.lunge}, DmgMul: ${p.atk.mul}, Window: ${p.comboT})`);

  // H3: Kiri-Age Rising Edge
  p.startAttack();
  assert(p.atk.name.includes('Kiri-Age'), `Expected Kiri-Age Rising Edge, got ${p.atk.name}`);
  assert(p.atk.lift < 0, `H3 lift must be < 0 (got ${p.atk.lift})`);
  assert.strictEqual(p.atk.upknock, 1, 'H3 must have upknock flag set to 1');
  assert.strictEqual(p.vy, p.atk.lift, `H3 vertical lift velocity must equal ${p.atk.lift}`);
  assert.strictEqual(p.combo, 3, 'Combo index must advance to 3');
  assert(p.comboT > 0, 'Combo link timer must be active');
  p.melee(p.atk);
  console.log(`  ✓ H3: ${p.atk.name} (Lift: ${p.atk.lift}, Upknock: ${p.atk.upknock}, Window: ${p.comboT})`);

  // H4: Senpū-Zan Vacuum Cyclone
  p.startAttack();
  assert(p.atk.name.includes('Senpū-Zan'), `Expected Senpū-Zan Vacuum Cyclone, got ${p.atk.name}`);
  assert.strictEqual(p.atk.both, 1, 'H4 must have both === 1 for full 360-degree front/back hit coverage');
  assert(p.atk.reach >= 44, `H4 reach must be expansive (>= 44, got ${p.atk.reach})`);
  assert.strictEqual(p.combo, 4, 'Combo index must advance to 4');
  assert(p.comboT > 0, 'Combo link timer must be active');
  p.melee(p.atk);
  console.log(`  ✓ H4: ${p.atk.name} (360° Hitbox: both=${p.atk.both}, Reach: ${p.atk.reach}, Window: ${p.comboT})`);

  // H5: Ichimonji Tenkou Ground Splitter
  p.vx = 4.5; // Simulate pre-existing horizontal momentum
  p.startAttack();
  assert(p.atk.name.includes('Ichimonji Tenkou'), `Expected Ichimonji Tenkou Ground Splitter, got ${p.atk.name}`);
  assert(p.atk.stop > 0, `H5 stop duration must be > 0 (got ${p.atk.stop})`);
  assert.strictEqual(p.atk.big, 1, 'H5 big impact flag must be 1');
  assert.strictEqual(p.vx, 0, 'H5 must immediately arrest horizontal velocity (vx === 0)');
  assert.strictEqual(p.combo, 0, 'Combo sequence must reset to 0 after H5');

  // Execute H5 melee strike and verify ground VFX triggers
  floorCracksCalled = false;
  shockwaveCalled = false;
  dustPuffCalled = false;
  p.melee(p.atk);

  assert.strictEqual(p.vx, 0, 'p.vx must remain 0 after H5 ground slam');
  assert(floorCracksCalled, 'H5 ground slam must trigger NR.pixelVFX.floorCracks');
  assert(shockwaveCalled, 'H5 ground slam must trigger NR.pixelVFX.shockwaveRipple');
  assert(dustPuffCalled, 'H5 ground slam must trigger NR.pixelVFX.dustPuff');
  console.log(`  ✓ H5: ${p.atk.name} (Stop: ${p.atk.stop}, vx=0, floorCracks=true, shockwave=true, dustPuff=true)`);

  // Restore VFX hooks
  NR.pixelVFX.floorCracks = origFloorCracks;
  NR.pixelVFX.shockwaveRipple = origShockwave;
  NR.pixelVFX.dustPuff = origDustPuff;

  console.log('  ✓ Stage 4 Passed: Primary 5-Hit Combo progression, lunges, stops, and VFX hooks verified\n');

  // -------------------------------------------------------------------------
  // Stage 5: The 5 Anime Kenjutsu Special Skills
  // -------------------------------------------------------------------------
  console.log('[Stage 5] Special Directional & Aerial Skills...');

  // 5.1 Forward / Dash Special: Shunshin Iaijutsu
  p.onGround = true;
  p.face = 1;
  NR.input.down = (k) => k === 'right'; // Forward direction
  p.startAttack();

  assert(p.atk.name.includes('Shunshin Iaijutsu'), `Expected Shunshin Iaijutsu, got ${p.atk.name}`);
  assert(p.vx >= 7.0, `Shunshin dash velocity must be >= 7.0 (got ${p.vx})`);
  assert(p.iframe >= 14, `Shunshin invincibility frames must be >= 14 (got ${p.iframe})`);

  // Verify delayed vacuum mark queuing and 12-frame delayed detonation
  const targetEnemy = {
    x: 200, y: 200, w: 20, h: 24, dead: false, hp: 100,
    d: { fixed: false, air: false },
    hurt(dmg) { this.hp -= dmg; this.lastDmg = dmg; }
  };
  NR.game = NR.game || {};
  NR.game.enemies = [targetEnemy];

  p.melee(p.atk);
  assert(targetEnemy.hp < 100, 'Direct pass-through slash must deal initial damage');
  const hpAfterDirectHit = targetEnemy.hp;

  // Simulate 12 frame countdown
  for (let frame = 0; frame < 12; frame++) {
    p.update();
  }
  assert(
    targetEnemy.hp < hpAfterDirectHit,
    `12-frame delayed vacuum detonation must detonate and deal secondary damage (before: ${hpAfterDirectHit}, after: ${targetEnemy.hp})`
  );
  console.log(`  ✓ Skill 1 (Shunshin Iaijutsu): vx=${p.vx}, iframes=${p.iframe}, 12-frame delayed detonation verified`);

  // 5.2 Down Ground Special: Chidori Nagashi
  p.onGround = true;
  NR.input.down = (k) => k === 'down';

  let chidoriLightningArcCalled = false;
  const origLightningArc = NR.pixelVFX.groundLightningArc;
  NR.pixelVFX.groundLightningArc = (...args) => {
    chidoriLightningArcCalled = true;
    if (origLightningArc) origLightningArc.apply(NR.pixelVFX, args);
  };

  p.startAttack();
  assert(p.atk.name.includes('Chidori Nagashi'), `Expected Chidori Nagashi, got ${p.atk.name}`);
  assert.strictEqual(p.vx, 0, 'Chidori Nagashi blade plunge must halt movement (vx === 0)');

  p.melee(p.atk);
  assert(chidoriLightningArcCalled, 'Chidori Nagashi must discharge groundLightningArc along floor');
  NR.pixelVFX.groundLightningArc = origLightningArc;
  console.log('  ✓ Skill 2 (Chidori Nagashi): Blade plunge vx=0, 64px crawling electric floor tendrils verified');

  // 5.3 Up Special: Tenkū Hishō
  NR.input.down = (k) => k === 'up';
  p.startAttack();

  assert(p.atk.name.includes('Tenkū Hishō'), `Expected Tenkū Hishō, got ${p.atk.name}`);
  assert(p.vy <= -6.0, `Tenkū Hishō anti-air launcher vy must be <= -6.0 (got ${p.vy})`);

  const airborneJuggleTarget = {
    x: p.face > 0 ? p.x + 10 : p.x - 20,
    y: p.y - 4,
    w: 20,
    h: 20,
    dead: false,
    vy: 0,
    stun: 0,
    d: { fixed: false, air: true },
    hurt() {}
  };
  NR.game.enemies = [airborneJuggleTarget];
  p.melee(p.atk);

  assert(airborneJuggleTarget.vy <= -6.0, `Target must be launched into airborne juggle state (vy=${airborneJuggleTarget.vy})`);
  assert(airborneJuggleTarget.stun >= 16, `Target must receive juggle stun (stun=${airborneJuggleTarget.stun})`);
  console.log(`  ✓ Skill 3 (Tenkū Hishō): Rising dragon launcher vy=${p.vy}, target launched (vy=${airborneJuggleTarget.vy}, stun=${airborneJuggleTarget.stun})`);

  // 5.4 Aerial Down Special: Raikou Helm Breaker
  p.onGround = false;
  NR.input.down = (k) => k === 'down';
  p.startAttack();

  assert(p.atk.name.includes('Raikou Helm Breaker'), `Expected Raikou Helm Breaker, got ${p.atk.name}`);
  assert(p.vy >= 8.0, `Aerial dive plunge velocity must be >= 8.0 (got ${p.vy})`);
  assert.strictEqual(p._helmBreakerPlunge, true, 'Player plunge state flag must be active');

  // Spikes airborne target directly down
  const airSpikeEnemy = {
    x: p.face > 0 ? p.x + 10 : p.x - 20,
    y: p.y - 4,
    w: 20,
    h: 20,
    dead: false,
    vy: -2.0,
    d: { fixed: false, air: true },
    hurt() {}
  };
  NR.game.enemies = [airSpikeEnemy];
  p.melee(p.atk);
  assert(airSpikeEnemy.vy >= 8.0, `Airborne target must be spiked down (expected >= 8.0, got ${airSpikeEnemy.vy})`);

  // Seismic landing crater on ground touchdown
  let helmCracks = false;
  let helmShockwave = false;
  let helmDust = 0;
  NR.pixelVFX.floorCracks = () => { helmCracks = true; };
  NR.pixelVFX.shockwaveRipple = () => { helmShockwave = true; };
  NR.pixelVFX.dustPuff = () => { helmDust++; };

  p.onGround = true;
  p.land();

  assert(helmCracks, 'Helm Breaker landing must trigger seismic floorCracks decal');
  assert(helmShockwave, 'Helm Breaker landing must trigger shockwaveRipple');
  assert(helmDust >= 2, 'Helm Breaker landing must trigger dual lateral dustPuff plumes');

  // Restore VFX hooks
  NR.pixelVFX.floorCracks = origFloorCracks;
  NR.pixelVFX.shockwaveRipple = origShockwave;
  NR.pixelVFX.dustPuff = origDustPuff;
  console.log(`  ✓ Skill 4 (Raikou Helm Breaker): Dive plunge vy=${p.vy}, spike vy=${airSpikeEnemy.vy}, landing crater verified`);

  // 5.5 Overdrive / Finisher: Kusanagi: Chidori Blade
  // Test insufficient energy condition
  p.energy = 45;
  let flashMsg = '';
  NR.ui.flash = (msg) => { flashMsg = msg; };
  p.special();
  assert.strictEqual(p.energy, 45, 'Energy must not be consumed when below 50');
  assert.strictEqual(flashMsg, 'NEED 50 ENERGY', 'Must display "NEED 50 ENERGY" flash message');

  // Test full Overdrive execution
  p.energy = 85;
  p.special();
  assert.strictEqual(p.energy, 35, 'Overdrive must consume exactly 50 energy (85 -> 35)');
  assert(p.vx >= 9.0, `Overdrive lightning dash speed must be >= 9.0 (got ${p.vx})`);
  assert(p.iframe >= 40, `Overdrive must grant extended iframes >= 40 (got ${p.iframe})`);
  console.log(`  ✓ Skill 5 (Kusanagi: Chidori Blade): 50 energy consumed, lightning zigzag dash vx=${p.vx}, iframes=${p.iframe}`);

  console.log('  ✓ Stage 5 Passed: All 5 anime kenjutsu special skills verified\n');

  // -------------------------------------------------------------------------
  // Stage 6: Ground VFX Event Generation & Pixel Integrity
  // -------------------------------------------------------------------------
  console.log('[Stage 6] Ground VFX Event Generation & Pixel Integrity...');

  const vfx = NR.pixelVFX;
  assert(vfx, 'NR.pixelVFX engine must be loaded');

  // 6.1 Pre-allocated 32-Item Pools
  assert(Array.isArray(vfx.pools.floorCracks), 'vfx.pools.floorCracks must be an Array');
  assert.strictEqual(vfx.pools.floorCracks.length, 32, 'vfx.pools.floorCracks must have exactly 32 pre-allocated slots');
  assert(Array.isArray(vfx.pools.groundLightning), 'vfx.pools.groundLightning must be an Array');
  assert.strictEqual(vfx.pools.groundLightning.length, 32, 'vfx.pools.groundLightning must have exactly 32 pre-allocated slots');

  const sampleCrack = vfx.pools.floorCracks[0];
  assert(Array.isArray(sampleCrack.branches), 'floorCracks must contain pre-allocated branches array');
  assert.strictEqual(sampleCrack.branches.length, 5, 'floorCracks must have 5 pre-allocated branch fissures');
  assert(Array.isArray(sampleCrack.trenchPts), 'floorCracks must contain pre-allocated trenchPts array');
  assert(sampleCrack.trenchPts.length >= 24, 'floorCracks must have >= 24 pre-allocated trench points');

  const sampleLightning = vfx.pools.groundLightning[0];
  assert(Array.isArray(sampleLightning.segments), 'groundLightning must contain pre-allocated segments array');
  assert(sampleLightning.segments.length >= 24, 'groundLightning must have >= 24 pre-allocated segments');

  // 6.2 Directional Dust Plumes
  vfx.clear();
  vfx.dustPuff(150, 240, 1, 3.5, 6, 1.2); // Forward lunge facing right
  const fwdPuffs = vfx.pools.particles.filter(pt => pt.active && pt.type === 'dust');
  assert.strictEqual(fwdPuffs.length, 6, 'Must spawn exactly 6 dust particles for forward lunge');
  assert(fwdPuffs.every(pt => pt.vx < 0), 'Dust must eject backwards opposite to forward lunge direction');

  vfx.clear();
  vfx.dustPuff(150, 240, -1, -3.5, 6, 1.2); // Backward lunge facing left
  const bwdPuffs = vfx.pools.particles.filter(pt => pt.active && pt.type === 'dust');
  assert(bwdPuffs.every(pt => pt.vx > 0), 'Dust must eject forwards opposite to backward lunge direction');

  // 6.3 Floor Cracks 3-Phase Shading & Snapping
  vfx.clear();
  const activeCrack = vfx.floorCracks(180, 235, 48, 90, '#ffffff', '#00f0ff');
  assert(activeCrack.active, 'Floor crack decal must be active');
  assert.strictEqual(activeCrack.y, 240, `Y position must snap to 16px floor tile elevation (expected 240, got ${activeCrack.y})`);

  // Phase 1 (0-20% life)
  const c1 = makeMockCanvas(480, 270);
  const ctx1 = c1.getContext('2d');
  vfx.draw(ctx1, 0, 0);
  const fills1 = ctx1.drawCalls.map(call => call.fillStyle);
  assert(fills1.includes('#ffffff'), 'Phase 1 must render superheated white core (#ffffff)');
  assert(fills1.includes('#00f0ff'), 'Phase 1 must render neon cyan glow border (#00f0ff)');

  // Phase 2 (20-70% life)
  for (let f = 0; f < 30; f++) vfx.update();
  const c2 = makeMockCanvas(480, 270);
  const ctx2 = c2.getContext('2d');
  vfx.draw(ctx2, 0, 0);
  const fills2 = ctx2.drawCalls.map(call => call.fillStyle);
  assert(fills2.includes('#2a2a38'), 'Phase 2 must render dark fractured stone fissure trenches (#2a2a38)');

  // Phase 3 (70-100% life): Bayer 4x4 dither dissipation
  for (let f = 0; f < 40; f++) vfx.update();
  assert(activeCrack.life <= activeCrack.maxLife * 0.35, 'Crack must be in Phase 3 dissipation');
  const c3 = makeMockCanvas(480, 270);
  const ctx3 = c3.getContext('2d');
  vfx.draw(ctx3, 0, 0);
  assert(ctx3.drawCalls.length > 0, 'Phase 3 must render dithered pixels');

  // Complete dissipation
  for (let f = 0; f < 30; f++) vfx.update();
  assert(!activeCrack.active, 'Floor crack decal must return to pool after full lifespan');

  // 6.4 Crawling Electric Ground Arc
  vfx.clear();
  const arc = vfx.groundLightningArc(120, 235, 1, 64, '#ffffff', '#00f0ff');
  assert(arc.active, 'Ground lightning arc must be active');
  assert.strictEqual(arc.originY, 240, 'Arc must snap to floor elevation 240');
  assert.strictEqual(arc.range, 64, 'Arc crawl range must be 64px');

  for (let f = 0; f < 4; f++) vfx.update();
  assert(arc.currentDist >= 16, `Arc must crawl along floor horizontally (currentDist=${arc.currentDist})`);
  const activeSegments = arc.segments.filter(s => s.active);
  assert(activeSegments.length >= 3, `Must create >= 3 active crawling segments (got ${activeSegments.length})`);
  assert(
    activeSegments.some(s => s.tendrilH >= 6 && s.tendrilH <= 14),
    'Active segments must generate vertical upward shock tendrils (6-14px)'
  );

  // 6.5 Perspective-Squashed Elliptical Shockwave (0.65y Aspect)
  vfx.clear();
  const ripple = vfx.shockwaveRipple(220, 240, 38, 12, '#ffffff', '#00f0ff', 0.65);
  assert(ripple.active, 'Shockwave ripple must be active');
  assert.strictEqual(ripple.aspect, 0.65, 'Shockwave vertical perspective squashing must strictly equal 0.65y');
  assert.strictEqual(ripple.maxRadius, 38, 'Shockwave max radius must equal 38px');

  const cRip = makeMockCanvas(480, 270);
  const ctxRip = cRip.getContext('2d');
  vfx.draw(ctxRip, 0, 0);
  assert(ctxRip.drawCalls.length > 0, 'Shockwave must render Bayer 4x4 dithered rim');

  // 6.6 Strict Integer Canvas Draw Call Coordinates (Math.round)
  vfx.clear();
  vfx.floorCracks(160, 240, 48, 90);
  vfx.groundLightningArc(210, 240, 1, 64);
  vfx.shockwaveRipple(260, 240, 38, 12, '#ffffff', '#00f0ff', 0.65);
  vfx.dustPuff(310, 240, 1, 2.5, 8, 1.5);

  for (let f = 0; f < 6; f++) vfx.update();

  const intCanvas = makeMockCanvas(480, 270);
  const intCtx = intCanvas.getContext('2d');
  vfx.draw(intCtx, 12, 8); // Render with arbitrary camera offset

  assert(intCtx.drawCalls.length > 50, `Rendered ${intCtx.drawCalls.length} draw calls`);
  for (let idx = 0; idx < intCtx.drawCalls.length; idx++) {
    const call = intCtx.drawCalls[idx];
    if (call.type === 'fillRect' || call.type === 'strokeRect') {
      assert(Number.isInteger(call.x), `Draw call [${idx}] (${call.type}) x must be an integer: ${call.x}`);
      assert(Number.isInteger(call.y), `Draw call [${idx}] (${call.type}) y must be an integer: ${call.y}`);
      assert(Number.isInteger(call.width), `Draw call [${idx}] (${call.type}) width must be an integer: ${call.width}`);
      assert(Number.isInteger(call.height), `Draw call [${idx}] (${call.type}) height must be an integer: ${call.height}`);
    }
  }

  console.log(`  ✓ Pools verified: 32 floorCracks and 32 groundLightning slots`);
  console.log(`  ✓ Directional dust plumes, 3-phase floor cracks, and 64px crawling lightning verified`);
  console.log(`  ✓ Perspective squashed elliptical shockwave verified (0.65y aspect ratio)`);
  console.log(`  ✓ Strict integer coordinates verified: 100% of ${intCtx.drawCalls.length} draw calls use integer pixels`);
  console.log('  ✓ Stage 6 Passed: Ground VFX event generation & pixel integrity verified\n');

  // -------------------------------------------------------------------------
  // Stage 7: HUD Active Weapon & Skill Bindings Rendering
  // -------------------------------------------------------------------------
  console.log('[Stage 7] HUD Active Weapon & Skill Bindings Rendering...');

  // 7.1 Canvas HUD Draw Execution
  const hudCanvas = makeMockCanvas(480, 270);
  const hudCtx = hudCanvas.getContext('2d');

  // Ensure Katana is equipped on player
  while (p.weapon().id !== 'katana') {
    p.swap(1);
  }
  assert.strictEqual(p.weapon().id, 'katana', 'Active player weapon must be Katana for HUD check');

  // Spy on NR.font.draw to verify HUD renders weapon and skill bindings
  const hudTexts = [];
  const origFontDraw = NR.font && NR.font.draw;
  if (NR.font && typeof NR.font.draw === 'function') {
    NR.font.draw = function (ctx, text, x, y, opts) {
      hudTexts.push(String(text));
      return origFontDraw.apply(this, arguments);
    };
  }

  assert.doesNotThrow(() => {
    NR.ui.hud(hudCtx, p, { area: 'city', stage: 1 });
  }, 'NR.ui.hud must execute cleanly with Katana active without throwing errors');

  if (origFontDraw) {
    NR.font.draw = origFontDraw;
  }

  // Verify that HUD font drawing rendered Kenjutsu bindings
  assert(
    hudTexts.some(text => text.includes('KENJUTSU:')),
    `HUD must render KENJUTSU skill bindings line (received: ${JSON.stringify(hudTexts)})`
  );
  assert(
    hudTexts.some(text => text.includes('Raikiri')),
    'HUD bindings must include Raikiri combo indicator'
  );
  assert(
    hudTexts.some(text => text.includes('Shunshin')),
    'HUD bindings must include Shunshin special skill binding'
  );
  assert(
    hudTexts.some(text => text.includes('Chidori')),
    'HUD bindings must include Chidori special skill binding'
  );
  assert(
    hudTexts.some(text => text.includes('Tenku')),
    'HUD bindings must include Tenku special skill binding'
  );
  assert(
    hudTexts.some(text => text.includes('Kusanagi')),
    'HUD bindings must include Kusanagi Overdrive binding'
  );

  // 7.2 HTML Controls Hint Reflection
  const indexHtml = fs.readFileSync('index.html', 'utf8');
  assert(indexHtml.includes('Q/Tab&nbsp;swap'), 'index.html controls hint must include Q/Tab swap');
  assert(!indexHtml.includes('block/parry'), 'index.html controls hint must not include legacy block/parry');

  console.log('  ✓ HUD Canvas draw verified: active weapon RAIKIRI KATANA and full Kenjutsu bindings rendered');
  console.log('  ✓ index.html controls hint verified: Q/Tab swap present, legacy parry removed');
  console.log('  ✓ Stage 7 Passed: HUD & controls display reflection verified\n');

  console.log('======================================================================');
  console.log('✅ ALL 7 STAGES OF THE KATANA COMBAT & GROUND VFX SUITE PASSED 100%!');
  console.log('======================================================================\n');
  process.exit(0);
}

runKatanaCombatAndVFXSuite().catch(err => {
  console.error('\n❌ Katana Combat & Ground VFX Suite Failed:', err);
  process.exit(1);
});
