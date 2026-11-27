/**
 * Operative Character Creator & Armory Integration Test Suite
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

async function runTests() {
  console.log('\n===============================================');
  console.log('⚡ Running Operative Character Creator Tests');
  console.log('===============================================');

  // Step 1: Import modules
  console.log('[Test 1] Importing modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  console.log('✓ Successfully imported bundle and operative module');

  // Step 2: Validate NR.custom model and storage
  console.log('\n[Test 2] Validating NR.custom model & storage...');
  const custom = window.NR.custom;
  if (!custom) throw new Error('NR.custom is not defined on window.NR');
  if (typeof custom.load !== 'function' || typeof custom.save !== 'function') {
    throw new Error('NR.custom missing load/save methods');
  }

  const data = custom.load();
  console.log('Loaded Operative Profile:', {
    suit: data.suit,
    visor: data.visor,
    primaryColor: data.primaryColor,
    secondaryColor: data.secondaryColor,
    aura: data.aura,
    stats: data.stats,
    callSign: data.callSign,
    title: data.title
  });

  const totalPoints = custom.getTotalPoints();
  console.log(`Total allocated stat points: ${totalPoints} / 10`);
  if (totalPoints > 10) throw new Error('Allocated points exceed maximum of 10');
  console.log('✓ Custom model and constraints verified');

  // Step 3: Test stat point allocations and bounds
  console.log('\n[Test 3] Testing stat point allocations (0..5, max 10 total)...');
  custom.data.stats = { speed: 3, blade: 4, shield: 3 };
  custom.save();

  // Try to increase when remaining is 0 (should fail)
  const canOverAdd = custom.setStat('speed', 1);
  if (canOverAdd) throw new Error('Over-allocation allowed beyond 10 points');

  // Decrease speed by 1 (leaves 1 point free)
  custom.setStat('speed', -1);
  if (custom.data.stats.speed !== 2 || custom.getRemainingPoints() !== 1) {
    throw new Error('Stat decrease failed');
  }

  // Allocate free point to blade
  custom.setStat('blade', 1);
  if (custom.data.stats.blade !== 5 || custom.getRemainingPoints() !== 0) {
    throw new Error('Stat increase to 5 failed');
  }

  // Try to exceed 5 on blade
  const canExceedMax = custom.setStat('blade', 1);
  if (canExceedMax) throw new Error('Stat allowed to exceed max of 5');
  console.log('✓ Stat constraints and allocation logic verified');

  // Step 4: Validate Screen Registry & Main Menu
  console.log('\n[Test 4] Validating Screen Registry & Main Menu integration...');
  if (!window.NR.screens.has('operative')) {
    throw new Error('Screen "operative" is missing from NR.screens');
  }
  if (!window.NR.screens.has('pvp')) {
    throw new Error('Screen "pvp" is missing from NR.screens');
  }

  // Lifecycle check for operative screen
  window.NR.screens.enter('operative');
  window.NR.screens.map.operative.update();
  const testCanvas = makeMockCanvas(480, 270);
  window.NR.screens.map.operative.draw(testCanvas.getContext());
  console.log('✓ Operative Screen lifecycle (enter, update, draw) verified');

  // Lifecycle check for main menu
  window.NR.screens.enter('menu');
  window.NR.screens.map.menu.update();
  window.NR.screens.map.menu.draw(testCanvas.getContext());
  console.log('✓ Main Menu lifecycle (enter, update, draw) verified');

  // Step 5: Validate Player Stats Integration
  console.log('\n[Test 5] Validating Player stats integration...');
  custom.data.stats = { speed: 3, blade: 4, shield: 3 };
  custom.save();

  const player = new window.NR.Player(50, 50);
  console.log('Player Created Attributes:', {
    speedMul: player.stats.speedMul,
    meleeMul: player.stats.meleeMul,
    bladeReach: player.stats.bladeReach,
    maxShield: player.stats.maxShield,
    shield: player.shield,
    callSign: player.callSign,
    title: player.title
  });

  // Expected:
  // Speed 3: 1 + 3 * 0.04 = 1.12
  // Blade 4: 1 + 4 * 0.06 = 1.24, reach: 4 * 2 = 8px
  // Shield 3: 3 * 10 = 30 maxShield and shield
  if (Math.abs(player.stats.speedMul - 1.12) > 0.001) {
    throw new Error(`Expected speedMul 1.12, got ${player.stats.speedMul}`);
  }
  if (Math.abs(player.stats.meleeMul - 1.24) > 0.001) {
    throw new Error(`Expected meleeMul 1.24, got ${player.stats.meleeMul}`);
  }
  if (player.stats.bladeReach !== 8) {
    throw new Error(`Expected bladeReach 8, got ${player.stats.bladeReach}`);
  }
  if (player.stats.maxShield !== 30 || player.shield !== 30) {
    throw new Error(`Expected maxShield & shield 30, got maxShield=${player.stats.maxShield}, shield=${player.shield}`);
  }
  console.log('✓ Player stat bonuses accurately applied');

  // Step 6: Validate Procedural Rebake
  console.log('\n[Test 6] Validating procedural sprite rebake...');
  const rebakeSuccess = custom.rebake();
  console.log('Rebake result:', rebakeSuccess);
  console.log('✓ Procedural rebake executed');

  console.log('\n===============================================');
  console.log('✓ ALL OPERATIVE INTEGRATION TESTS PASSED!');
  console.log('===============================================\n');
  process.exit(0);
}

runTests().catch(err => {
  console.error('\n❌ Test failure:', err);
  process.exit(1);
});
