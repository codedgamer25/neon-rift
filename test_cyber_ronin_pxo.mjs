/**
 * NEON RIFT — Cyber-Ronin 48x48 Character & Cyan Plasma VFX Verification Suite
 * File: test_cyber_ronin_pxo.mjs
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';

// =========================================================================
// MOCK DOM & BROWSER ENVIRONMENT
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

function makeMockCanvas(w = 32, h = 32) {
  const operations = [];
  return {
    width: w,
    height: h,
    style: {},
    operations,
    addEventListener() {},
    removeEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: w, height: h }; },
    getContext(type) {
      if (type !== '2d') return null;
      return {
        canvas: { width: w, height: h },
        operations,
        globalCompositeOperation: 'source-over',
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        globalAlpha: 1.0,
        imageSmoothingEnabled: false,
        fillRect(x, y, width, height) {
          operations.push({ op: 'fillRect', x, y, width, height, fillStyle: this.fillStyle });
        },
        strokeRect(x, y, width, height) {
          operations.push({ op: 'strokeRect', x, y, width, height, strokeStyle: this.strokeStyle });
        },
        clearRect(x, y, width, height) {
          operations.push({ op: 'clearRect', x, y, width, height });
        },
        drawImage(img, ...args) {
          operations.push({ op: 'drawImage', img, args });
        },
        beginPath() { operations.push({ op: 'beginPath' }); },
        moveTo(x, y) { operations.push({ op: 'moveTo', x, y }); },
        lineTo(x, y) { operations.push({ op: 'lineTo', x, y }); },
        closePath() { operations.push({ op: 'closePath' }); },
        arc(x, y, r, sa, ea) { operations.push({ op: 'arc', x, y, r, sa, ea }); },
        ellipse(x, y, rx, ry, rot, sa, ea) { operations.push({ op: 'ellipse', x, y, rx, ry, rot, sa, ea }); },
        stroke() { operations.push({ op: 'stroke' }); },
        fill() { operations.push({ op: 'fill' }); },
        save() { operations.push({ op: 'save' }); },
        restore() { operations.push({ op: 'restore' }); },
        translate(x, y) { operations.push({ op: 'translate', x, y }); },
        scale(sx, sy) { operations.push({ op: 'scale', sx, sy }); },
        rotate(angle) { operations.push({ op: 'rotate', angle }); },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        measureText(text) { return { width: (text || '').length * 5 }; },
        fillText(text, x, y) { operations.push({ op: 'fillText', text, x, y }); }
      };
    }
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
    if (tag === 'canvas') return makeMockCanvas(32, 32);
    return { style: {} };
  }
};

global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

async function runCyberRoninTests() {
  console.log('\n======================================================================');
  console.log('⚡ NEON RIFT — CYBER-RONIN 48x48 PXO & PLASMA VFX VERIFICATION');
  console.log('======================================================================\n');

  // Stage 1: Verify exported assets in both assets/ and public/assets/
  console.log('[Stage 1] Checking exported Cyber-Ronin files in assets/ and public/assets/...');
  const expectedFiles = [
    'cyber_ronin.pxo',
    'Idle (48x48).png',
    'Run (48x48).png',
    'Jump (48x48).png',
    'Fall (48x48).png',
    'Double_Jump (48x48).png',
    'Wall_Jump (48x48).png',
    'Attack (48x48).png',
    'Dash (48x48).png',
    'Parry (48x48).png',
    'Hit (48x48).png',
    'Idle (32x32).png',
    'Run (32x32).png',
    'cyber_ronin_master_sheet.png',
    'cyber_ronin_preview.gif'
  ];

  for (const baseDir of ['assets/pixelsrpg/characters/cyber_ronin', 'public/assets/pixelsrpg/characters/cyber_ronin']) {
    for (const file of expectedFiles) {
      const fullPath = path.resolve(baseDir, file);
      assert(fs.existsSync(fullPath), `Missing file: ${fullPath}`);
      const stat = fs.statSync(fullPath);
      assert(stat.size > 0, `Empty file: ${fullPath}`);
    }
  }
  console.log(`✓ Stage 1 Passed: All ${expectedFiles.length} Cyber-Ronin assets verified non-empty in both assets/ and public/assets/\n`);

  // Load runtime modules
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixel-vfx.js');
  await import('./assets/pixelsrpg-world.js');
  await import('./assets/pixelsrpg-combat.js');

  const NR = global.NR;
  assert(NR && NR.custom && NR.pixelVFX && NR.pixelsrpg && NR.pixelsrpg.combat, 'Core NR namespaces loaded');

  // Stage 2: Verify registration & HEROES constraint
  console.log('[Stage 2] Validating NR.custom registration and HEROES constraint...');
  assert.strictEqual(NR.pixelsrpg.combat.HEROES.length, 4, 'HEROES length must remain 4');
  assert(NR.custom.suits.includes('cyber_ronin'), 'NR.custom.suits includes cyber_ronin');
  const presetInPresets = NR.custom.presets.find(p => p && p.id === 'cyber_ronin');
  const presetInKeyed = NR.custom.PRESETS['CYBER RONIN'];
  assert(presetInPresets, 'NR.custom.presets includes cyber_ronin');
  assert(presetInKeyed && presetInKeyed.suit === 'cyber_ronin', 'NR.custom.PRESETS["CYBER RONIN"] registered');
  console.log('✓ Stage 2 Passed: cyber_ronin registered cleanly while HEROES.length === 4\n');

  // Stage 3: Verify 48x48 sprite frame counts & dimensions
  console.log('[Stage 3] Validating heroSprites.cyber_ronin frame counts and 48x48 dimensions...');
  const expectedCounts = {
    idle: 11,
    run: 12,
    jump: 2,
    fall: 2,
    double_jump: 6,
    wall_jump: 5,
    attack: 12,
    dash: 4,
    parry: 4,
    hit: 7
  };
  const crSprites = NR.pixelsrpg.combat.heroSprites.cyber_ronin;
  assert(crSprites, 'heroSprites.cyber_ronin exists');
  for (const [action, count] of Object.entries(expectedCounts)) {
    assert(Array.isArray(crSprites[action]), `cyber_ronin.${action} is an array`);
    assert.strictEqual(crSprites[action].length, count, `cyber_ronin.${action} has ${count} frames`);
    assert(Array.isArray(crSprites[action + '_white']), `cyber_ronin.${action}_white is an array`);
    assert.strictEqual(crSprites[action + '_white'].length, count, `cyber_ronin.${action}_white has ${count} frames`);
    for (const frame of crSprites[action]) {
      assert.strictEqual(frame.width, 48, `${action} frame width === 48`);
      assert.strictEqual(frame.height, 48, `${action} frame height === 48`);
    }
  }
  console.log('✓ Stage 3 Passed: All 10 Cyber-Ronin actions verified with exact frame counts and 48x48 dimensions\n');

  // Stage 4: Verify Player.prototype.draw across all actions & VFX hooks
  console.log('[Stage 4] Validating Player.prototype.draw and NR.pixelVFX Cyber-Ronin methods...');
  assert.strictEqual(typeof NR.pixelVFX.cyberRoninSlash, 'function', 'cyberRoninSlash exists');
  assert.strictEqual(typeof NR.pixelVFX.cyberRoninDash, 'function', 'cyberRoninDash exists');
  assert.strictEqual(typeof NR.pixelVFX.cyberRoninAmbient, 'function', 'cyberRoninAmbient exists');

  let slashCalls = [];
  let dashCalls = [];
  let ambientCalls = [];
  const origSlash = NR.pixelVFX.cyberRoninSlash;
  const origDash = NR.pixelVFX.cyberRoninDash;
  const origAmbient = NR.pixelVFX.cyberRoninAmbient;

  NR.pixelVFX.cyberRoninSlash = function (...args) {
    slashCalls.push(args);
    return origSlash.apply(this, args);
  };
  NR.pixelVFX.cyberRoninDash = function (...args) {
    dashCalls.push(args);
    return origDash.apply(this, args);
  };
  NR.pixelVFX.cyberRoninAmbient = function (...args) {
    ambientCalls.push(args);
    return origAmbient.apply(this, args);
  };

  NR.custom.applyPreset(presetInPresets);
  const player = new NR.Player(100, 180);
  player.custom = Object.assign({}, NR.custom.data, { suit: 'cyber_ronin' });
  player.w = 14;
  player.h = 24;
  player.face = 1;

  const stateCases = [
    { name: 'idle', setup: (p) => { p.vx = 0; p.vy = 0; p.onGround = true; p.grounded = true; p.state = 'idle'; p.anim = 'idle'; p.dodgeT = 0; p.parryT = 0; p.blocking = false; p.guarding = false; p.flashT = 0; p.hurtT = 0; p.t = 6; } },
    { name: 'run', setup: (p) => { p.vx = 3; p.vy = 0; p.onGround = true; p.state = 'run'; p.anim = 'run'; p.t = 12; } },
    { name: 'attack', setup: (p) => { p.vx = 0; p.state = 'attack'; p.anim = 'attack'; p.comboStep = 1; p.t = 18; } },
    { name: 'attack2', setup: (p) => { p.state = 'attack'; p.anim = 'attack'; p.comboStep = 2; p.t = 24; } },
    { name: 'attack3', setup: (p) => { p.state = 'attack'; p.anim = 'attack'; p.comboStep = 3; p.t = 30; } },
    { name: 'dash', setup: (p) => { p.state = 'dodge'; p.anim = 'dodge'; p.dodgeT = 10; p.t = 36; } },
    { name: 'parry', setup: (p) => { p.dodgeT = 0; p.state = 'block'; p.anim = 'idle'; p.parryT = 8; p.blocking = true; p.t = 42; } },
    { name: 'jump', setup: (p) => { p.parryT = 0; p.blocking = false; p.onGround = false; p.grounded = false; p.vy = -4; p.state = 'jump'; p.anim = 'jump'; p.t = 48; } },
    { name: 'fall', setup: (p) => { p.onGround = false; p.grounded = false; p.vy = 4; p.state = 'fall'; p.anim = 'fall'; p.t = 54; } },
    { name: 'hit', setup: (p) => { p.onGround = true; p.vy = 0; p.flashT = 6; p.hurtT = 6; p.t = 60; } }
  ];

  const renderCanvas = makeMockCanvas(480, 270);
  const ctx = renderCanvas.getContext('2d');

  for (const sc of stateCases) {
    sc.setup(player);
    const opsStart = ctx.operations.length;
    player.draw(ctx, 0, 0);
    const opsSlice = ctx.operations.slice(opsStart);
    const draw48Op = opsSlice.find(o => o.op === 'drawImage' && o.args[0] === -24 && o.args[1] === -44 && o.args[2] === 48 && o.args[3] === 48);
    assert(draw48Op, `Expected 48x48 drawImage(-24, -44, 48, 48) for state '${sc.name}'`);
  }

  assert.strictEqual(slashCalls.length, 3, 'cyberRoninSlash invoked once per combo step (1, 2, 3)');
  assert.strictEqual(dashCalls.length, 1, 'cyberRoninDash invoked on dash transition');
  assert.strictEqual(ambientCalls.length, stateCases.length, 'cyberRoninAmbient invoked during draw ticks');

  // Verify Operative customizer screen renders cleanly with cyber_ronin active
  const opScreen = NR.screens.map.operative;
  assert(opScreen, 'NR.screens.map.operative exists');
  opScreen.enter();
  opScreen.draw(ctx);
  assert(opScreen.rects && opScreen.rects.length > 0, 'Operative screen renders rects cleanly for cyber_ronin');

  // Verify VFX update & draw run cleanly with zero errors
  NR.pixelVFX.update();
  NR.pixelVFX.draw(ctx, 0, 0, 480, 270);

  console.log('✓ Stage 4 Passed: 48x48 Player.prototype.draw, Operative preview, and cyan plasma VFX verified with zero errors\n');
  console.log('======================================================================');
  console.log('✅ ALL CYBER-RONIN 48x48 PXO & PLASMA VFX TESTS PASSED 100%!');
  console.log('======================================================================\n');
  process.exit(0);
}

runCyberRoninTests().catch((err) => {
  console.error('❌ Cyber-Ronin test suite failed:', err);
  process.exit(1);
});
