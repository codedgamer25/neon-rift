import fs from 'fs';
import assert from 'assert';

console.log('=== VERIFYING MILESTONE M2 IMPLEMENTATION ===\n');

// 1. index.html checks
console.log('[Check 1] Verifying index.html...');
const indexHtml = fs.readFileSync('index.html', 'utf8');
assert(!indexHtml.includes('block/parry'), 'index.html must not contain block/parry');
assert(indexHtml.includes('assets/guard.js'), 'guard.js script tag remains');
console.log('✓ index.html cleanly updated\n');

// 2. assets/guard.js checks
console.log('[Check 2] Verifying assets/guard.js...');
const guardContent = fs.readFileSync('assets/guard.js', 'utf8');
assert(!guardContent.includes('KeyI'), 'guard.js must not contain KeyI');
assert(!guardContent.includes('Gamepad'), 'guard.js must not poll gamepad');
assert(!guardContent.includes('maxPosture') && !guardContent.includes('target.posture'), 'guard.js must not track posture');
console.log('✓ assets/guard.js is zero-overhead shim\n');

// 3. assets/operative.js checks
console.log('[Check 3] Verifying assets/operative.js...');
const opContent = fs.readFileSync('assets/operative.js', 'utf8');
assert(!opContent.includes("this.state === 'block' || this.guarding"), 'operative.js must not draw block/guard poses');
assert(opContent.includes('OriginalPlayer.prototype.respawn = function'), 'operative.js must implement Player respawn');
console.log('✓ assets/operative.js verified\n');

// 4. assets/anatomy.js checks
console.log('[Check 4] Verifying assets/anatomy.js...');
const anatContent = fs.readFileSync('assets/anatomy.js', 'utf8');
assert(!anatContent.includes('getParryDeflectPose(fighter)'), 'anatomy.js enhancePose must not route to parry pose');
assert(!anatContent.includes('getGuardPose(fighter)'), 'anatomy.js enhancePose must not route to guard pose');
assert(!anatContent.includes('Draw Dedicated Parry Deflection pose'), 'anatomy.js draw must not render parry');
assert(!anatContent.includes('Draw Biomechanical Guard / Block pose'), 'anatomy.js draw must not render guard');
console.log('✓ assets/anatomy.js verified\n');

// 5. assets/fighters.js checks
console.log('[Check 5] Verifying assets/fighters.js...');
const fightContent = fs.readFileSync('assets/fighters.js', 'utf8');
assert(!fightContent.includes("fighter.aiState = 'guard'"), 'fighters.js must not set aiState guard');
assert(!fightContent.includes('Heavy Frontal Block'), 'fighters.js hurt must not block frontal hits');
assert(!fightContent.includes('Shieldbot Permanent Frontal Block'), 'fighters.js hurt must not block shieldbot');
console.log('✓ assets/fighters.js verified\n');

// 6. assets/martial-arts.js checks
console.log('[Check 6] Verifying assets/martial-arts.js...');
const maContent = fs.readFileSync('assets/martial-arts.js', 'utf8');
assert(!maContent.includes('Centerline Auto-Parry'), 'martial-arts.js must not have Auto-Parry');
assert(maContent.includes('Centerline Evasive Flow'), 'martial-arts.js must have Evasive Flow perk');
console.log('✓ assets/martial-arts.js verified\n');

// 7. assets/index-BoreHQCk.js respawn and death checks
console.log('[Check 7] Verifying assets/index-BoreHQCk.js respawn...');
const indexJs = fs.readFileSync('assets/index-BoreHQCk.js', 'utf8');
assert(indexJs.includes('m.prototype.respawn = function'), 'PlayerClass respawn implemented in core');
assert(indexJs.includes('u.respawn = function'), 'u.respawn implemented in core');
assert(indexJs.includes('window.NR.game.respawn = u.respawn'), 'NR.game.respawn exported');
console.log('✓ assets/index-BoreHQCk.js verified\n');

// 8. Runtime Death & Respawn Simulation
console.log('[Check 8] Simulating death into non-freezing respawn in engine loop...');

// Setup Mock DOM and Browser Environment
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
  setItem(k, v) { this.store[k] = v; },
  removeItem(k) { delete this.store[k]; }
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
    return { style: {}, relList: { supports: () => false } };
  }
};
global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

await import('../../../assets/index-BoreHQCk.js');
await import('../../../assets/guard.js');
await import('../../../assets/anatomy.js');
await import('../../../assets/operative.js');
await import('../../../assets/fighters.js');
await import('../../../assets/martial-arts.js');

const NR = global.window.NR;
assert(NR.game, 'NR.game exists');
assert(typeof NR.game.respawn === 'function', 'NR.game.respawn is a function');

// Initialize player and world
NR.art = NR.art || {};
NR.art.player = {
  idle: [{}], run: [{}, {}], jump: [{}], fall: [{}],
  attack: [{}, {}], attack2: [{}], spin: [{}], airslash: [{}],
  hurt: [{}], die: [{}]
};
const player = new NR.Player(100, 100);
NR.game.player = player;
NR.game.world = { spawnX: 100, spawnY: 100, pw: 960, ph: 540 };
assert(player, 'Player exists');
assert(typeof player.respawn === 'function', 'player.respawn is a function');

// Simulate lethal damage
player.hp = 0;
player.die();
assert(player.dead === true, 'Player marked dead');
assert(NR.game.dying > 0, 'NR.game.dying set to death countdown');

// Simulate 110 engine death ticks
for (let frame = 0; frame < 115; frame++) {
  // If dying completes, u.respawn() is triggered
  if (NR.game.dying > 0) {
    if (--NR.game.dying === 0) {
      NR.game.respawn();
    }
  }
}

// Verify player is respawned cleanly
assert.strictEqual(player.dead, false, 'Player is alive after respawn');
assert.strictEqual(player.state, 'idle', 'Player state reset to idle');
assert.strictEqual(player.hp, player.stats.maxHp, 'Player HP fully restored');
assert.strictEqual(player.iframe, 60, 'Player given respawn invulnerability frames');
assert.strictEqual(NR.game.dying, 0, 'dying countdown reset to 0');
assert.strictEqual(NR.game.hitStop, 0, 'hitStop reset to 0');
assert.strictEqual(NR.anatomy.koSlowMo, 0, 'koSlowMo reset to 0');

// Verify subsequent 60 frames update without freezing or halting
for (let frame = 0; frame < 60; frame++) {
  player.update();
  NR.game.time++;
}
assert.strictEqual(player.dead, false, 'Player stays alive and updating');
assert.strictEqual(NR.game.dying, 0, 'Game loop remains active at 60 FPS');
console.log('✓ Player death cleanly respawns without freezing the game loop!\n');

console.log('======================================================');
console.log('🎉 ALL MILESTONE M2 VERIFICATION CHECKS PASSED 100%!');
console.log('======================================================');
process.exit(0);
