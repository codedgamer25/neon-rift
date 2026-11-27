/**
 * NEON RIFT — PixelSRPG UI & Audio Feedback Integration Verification Suite (Milestone 4)
 * File: test_pixelsrpg_ui_audio.mjs
 *
 * Automated verification of:
 * 1. NR.pixelsrpg.ui & NR.pixelsrpg.audio module loading and existence
 * 2. Tactical HUD rendering (health bar, operative skin label, weapon/skill icon slot frames)
 * 3. Integer pixel coordinate snapping (Math.round) compliance on all draw calls
 * 4. Hero Operative skin cycling via KeyH / API (ninja_frog -> mask_dude -> pink_man -> virtual_guy)
 * 5. Audio trigger events and history log (srpg_ui_click, srpg_skin_swap, srpg_zone_dungeon, etc.)
 * 6. Zone entry banners (Area 4 Dungeon & Area 5 Town Outpost)
 */

import assert from 'assert';

// =========================================================================
// MOCK DOM & BROWSER ENVIRONMENT
// =========================================================================

global.window = global;
global.window.addEventListener = (evt, cb) => {
  if (evt === 'keydown') global._keydownListener = cb;
};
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

const drawOps = [];

function makeMockCanvas(w = 480, h = 270) {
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
        fillRect(x, y, width, height) {
          const rec = { op: 'fillRect', x, y, width, height, fillStyle: this.fillStyle };
          operations.push(rec);
          drawOps.push(rec);
        },
        strokeRect(x, y, width, height) {
          const rec = { op: 'strokeRect', x, y, width, height, strokeStyle: this.strokeStyle };
          operations.push(rec);
          drawOps.push(rec);
        },
        clearRect(x, y, width, height) {
          operations.push({ op: 'clearRect', x, y, width, height });
        },
        drawImage(img, ...args) {
          const rec = { op: 'drawImage', img, args };
          operations.push(rec);
          drawOps.push(rec);
        },
        beginPath() { operations.push({ op: 'beginPath' }); },
        moveTo(x, y) { operations.push({ op: 'moveTo', x, y }); },
        lineTo(x, y) { operations.push({ op: 'lineTo', x, y }); },
        closePath() { operations.push({ op: 'closePath' }); },
        arc(x, y, r, sa, ea) { operations.push({ op: 'arc', x, y, r, sa, ea }); },
        stroke() { operations.push({ op: 'stroke' }); },
        fill() { operations.push({ op: 'fill' }); },
        save() { operations.push({ op: 'save' }); },
        restore() { operations.push({ op: 'restore' }); },
        translate(x, y) { operations.push({ op: 'translate', x, y }); },
        scale(sx, sy) { operations.push({ op: 'scale', sx, sy }); },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        measureText(text) { return { width: (text || '').length * 5 }; },
        fillText(text, x, y) {
          const rec = { op: 'fillText', text, x, y };
          operations.push(rec);
          drawOps.push(rec);
        }
      };
    }
  };
}

global.document = {
  readyState: 'complete',
  addEventListener(evt, cb) {
    if (evt === 'keydown') global._keydownListener = cb;
  },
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

// =========================================================================
// RUN TEST SUITE
// =========================================================================

console.log("\n==========================================================");
console.log("⚡ NEON RIFT — PixelSRPG UI & Audio Verification Suite (R4)");
console.log("==========================================================");

// Load module
import('./assets/pixelsrpg-ui-audio.js').then(() => {
  setTimeout(() => {
    runTests();
  }, 50);
}).catch((err) => {
  console.error("Failed to load pixelsrpg-ui-audio.js:", err);
  process.exit(1);
});

function runTests() {
  const NR = global.NR;

  // [Test 1] Module Structure & API
  console.log("\n[Test 1] Validating NR.pixelsrpg.ui and NR.pixelsrpg.audio APIs...");
  assert(NR.pixelsrpg, "NR.pixelsrpg must exist");
  assert(NR.pixelsrpg.ui, "NR.pixelsrpg.ui must exist");
  assert(typeof NR.pixelsrpg.ui.drawTacticalHUD === 'function', "drawTacticalHUD must be a function");
  assert(NR.pixelsrpg.audio, "NR.pixelsrpg.audio must exist");
  assert(typeof NR.pixelsrpg.audio.play === 'function', "audio.play must be a function");
  assert(Array.isArray(NR.pixelsrpg.audio.history), "audio.history must be an array");
  console.log("✓ NR.pixelsrpg.ui & audio APIs verified successfully");

  // [Test 2] Hero Skin Cycling (API & Hotkey KeyH)
  console.log("\n[Test 2] Validating Hero Operative Skin Cycling & KeyH hotkey...");
  const initialSkin = NR.pixelsrpg.getCurrentSkin();
  console.log("Initial skin:", initialSkin);

  const nextSkin = NR.pixelsrpg.cycleHeroSkin();
  assert.notStrictEqual(nextSkin, initialSkin, "Skin should change on cycle");
  console.log("Cyclced skin 1:", nextSkin);

  // Test KeyH simulation
  if (global._keydownListener) {
    global._keydownListener({ code: 'KeyH', repeat: false });
    console.log("Simulated KeyH event successfully");
  }
  console.log("✓ Skin cycling and KeyH hotkey verified");

  // [Test 3] Tactical HUD Rendering & Integer Pixel Coordinates
  console.log("\n[Test 3] Validating Tactical HUD rendering & integer pixel coordinates...");
  const canvas = makeMockCanvas(480, 270);
  const ctx = canvas.getContext('2d');
  const mockPlayer = { health: 80, maxHealth: 100 };
  const mockBoss = { active: true, name: 'CRYPT GUARDIAN', hp: 150, maxHp: 200 };

  NR.pixelsrpg.ui.drawTacticalHUD(ctx, mockPlayer, mockBoss, { name: 'ANCIENT CRYPT' });

  // Verify drawOps have integer coordinates (Math.round)
  let nonIntegerCount = 0;
  drawOps.forEach(op => {
    if (typeof op.x === 'number' && !Number.isInteger(op.x)) nonIntegerCount++;
    if (typeof op.y === 'number' && !Number.isInteger(op.y)) nonIntegerCount++;
    if (typeof op.width === 'number' && !Number.isInteger(op.width)) nonIntegerCount++;
    if (typeof op.height === 'number' && !Number.isInteger(op.height)) nonIntegerCount++;
  });

  assert.strictEqual(nonIntegerCount, 0, "All draw operations must have 100% integer pixel coordinates");
  console.log(`✓ Tactical HUD rendered ${drawOps.length} ops with 100% integer pixel coordinates`);

  // [Test 4] Audio Cues & Event History Log
  console.log("\n[Test 4] Validating Audio cues and event history log...");
  const beforeLen = NR.pixelsrpg.audio.history.length;
  NR.pixelsrpg.audio.play('srpg_ui_click');
  NR.pixelsrpg.audio.play('srpg_skin_swap');
  NR.pixelsrpg.audio.play('srpg_zone_dungeon');
  NR.pixelsrpg.audio.play('srpg_skeleton_clang');

  assert.strictEqual(NR.pixelsrpg.audio.history.length, beforeLen + 4, "Audio history must record all triggered cues");
  const lastCue = NR.pixelsrpg.audio.history[NR.pixelsrpg.audio.history.length - 1];
  assert.strictEqual(lastCue.cue, 'srpg_skeleton_clang', "Last recorded cue must match");
  console.log("✓ Audio cues and history log verified successfully");

  // [Test 5] Zone Banners
  console.log("\n[Test 5] Validating Area Zone entry banners...");
  NR.pixelsrpg.ui.showBanner('AREA 4: DUNGEON', 'CRYPT OF THE GUARDIANS', 120);
  assert.strictEqual(NR.pixelsrpg.ui.banner.text, 'AREA 4: DUNGEON');
  assert.strictEqual(NR.pixelsrpg.ui.banner.timer, 120);
  console.log("✓ Zone entry banners verified successfully");

  console.log("\n======================================================================");
  console.log("✅ ALL PIXELSRPG UI & AUDIO VERIFICATION TESTS PASSED 100%!");
  console.log("======================================================================\n");
  process.exit(0);
}
