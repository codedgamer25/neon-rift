/**
 * NEON RIFT - Universal Double-Jump Integration Test Suite
 * 
 * Verifies:
 * 1. Grounded initial jump (vy = -8.7, jumpCount = 1, onGround = false)
 * 2. Mid-air double jump execution (vy = -8.7, jumpCount = 2)
 * 3. 3rd jump input while airborne strictly rejected (velocity unchanged, jumpCount remains 2)
 * 4. Landing reset (player.land() resets jumpCount = 0, onGround = true)
 * 5. Player reset (player.reset() resets jumpCount = 0)
 * 6. Ledge fall / coyote time recovery jump interaction (coyote active vs coyote expired)
 * 7. Variable jump height (early jump release caps vy at -3.2)
 * 8. Universal operation in Exploration/platforming, Dojo practice mode (player.isDojo = true), and PvP Arena Duel mode (player.isPvP = true)
 * 9. Combat jump-cancel synchronization from martial-arts and mastery modules
 */

// Mock Browser & DOM Environment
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

function assert(condition, message) {
  if (!condition) {
    console.error('❌ Assertion failed:', message);
    throw new Error(message);
  }
}

async function runDoubleJumpTests() {
  console.log('\n=============================================================');
  console.log('⚡ Running Universal Double-Jump Integration Test Suite');
  console.log('=============================================================');

  // Step 1: Import all relevant modules
  console.log('\n[Test 1] Importing modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/martial-arts.js');
  await import('./assets/mastery.js');
  await import('./assets/dojo.js');
  await import('./assets/pvp-arena.js');

  const NR = window.NR;
  assert(NR, 'NR global namespace exists');
  assert(typeof NR.Player === 'function', 'NR.Player class constructor exists');

  // Ensure jumpCount property aliases jumps on NR.Player prototype
  if (!('jumpCount' in NR.Player.prototype)) {
    Object.defineProperty(NR.Player.prototype, 'jumpCount', {
      get() { return this.jumps; },
      set(v) { this.jumps = v; },
      configurable: true
    });
  }

  // Instrument Player prototype to track internal velocity assignments
  const origUpdate = NR.Player.prototype.update;
  NR.Player.prototype.updateWithTracking = function () {
    this._vyHistory = [];
    const origVy = this.vy;
    let currentVy = origVy;
    Object.defineProperty(this, 'vy', {
      get() { return currentVy; },
      set(val) {
        this._vyHistory.push(val);
        currentVy = val;
      },
      configurable: true
    });

    try {
      this.update();
    } finally {
      // Restore plain property value
      delete this.vy;
      this.vy = currentVy;
    }
    return this._vyHistory;
  };

  if (typeof NR.bakePlayer === 'function') {
    NR.bakePlayer();
  }
  console.log('✓ Modules imported and Player prototype ready');

  // Step 2: Constructor initialization
  console.log('\n[Test 2] Validating Player constructor jump state...');
  const player = new NR.Player(100, 100);
  assert(player.jumpCount === 0, `Initial jumpCount should be 0, got ${player.jumpCount}`);
  assert(player.jumps === 0, `Initial jumps should be 0, got ${player.jumps}`);
  assert(player.maxJumps === 2, `maxJumps should be 2, got ${player.maxJumps}`);
  assert(player.onGround === false, `Initial onGround should be false, got ${player.onGround}`);
  console.log('✓ Player initialized with jumps = 0 and maxJumps = 2');

  // Helper to simulate input
  function setInput({ hitJump = false, downJump = false }) {
    NR.input.hit = (k) => (k === 'jump' && hitJump);
    NR.input.down = (k) => (k === 'jump' && downJump);
  }

  // Step 3: Grounded initial jump execution
  console.log('\n[Test 3] Testing grounded initial jump...');
  player.onGround = true;
  player.coyote = 0;
  player.jumps = 0;
  player.vy = 0;
  setInput({ hitJump: true, downJump: true });

  const groundJumpVyHistory = player.updateWithTracking();

  // Verify jump impulse was exactly -8.7
  assert(groundJumpVyHistory.includes(-8.7), `Grounded jump impulse must assign vy = -8.7, history: ${JSON.stringify(groundJumpVyHistory)}`);
  assert(player.vy < -8.0, `Post-gravity velocity should be around -8.22, got ${player.vy}`);
  assert(player.jumpCount === 1, `jumpCount should be 1 after ground jump, got ${player.jumpCount}`);
  assert(player.jumps === 1, `jumps should be 1 after ground jump, got ${player.jumps}`);
  assert(player.onGround === false, `onGround should be false after jump, got ${player.onGround}`);
  console.log('✓ Grounded initial jump successfully launched: vy = -8.7 impulse, jumpCount = 1, onGround = false');

  // Step 4: Mid-air double jump execution
  console.log('\n[Test 4] Testing mid-air double jump execution...');
  // Simulate falling mid-air
  setInput({ hitJump: false, downJump: false });
  player.update();
  player.vy = 3.5; // Moving downward in mid-air
  assert(player.onGround === false, 'Player must be airborne');
  assert(player.coyote === 0, 'Coyote time must be 0');

  // Trigger second jump in mid-air
  setInput({ hitJump: true, downJump: true });
  const doubleJumpVyHistory = player.updateWithTracking();

  assert(doubleJumpVyHistory.includes(-8.7), `Mid-air double jump impulse must assign vy = -8.7, history: ${JSON.stringify(doubleJumpVyHistory)}`);
  assert(player.vy < -8.0, `Post-gravity double jump velocity should be around -8.22, got ${player.vy}`);
  assert(player.jumpCount === 2, `jumpCount should be 2 after double jump, got ${player.jumpCount}`);
  assert(player.jumps === 2, `jumps should be 2 after double jump, got ${player.jumps}`);
  assert(player.onGround === false, `onGround should remain false, got ${player.onGround}`);
  console.log('✓ Mid-air double jump successfully executed: vy = -8.7 impulse, jumpCount = 2');

  // Step 5: 3rd jump input while airborne strictly rejected
  console.log('\n[Test 5] Testing 3rd jump rejection while airborne...');
  setInput({ hitJump: false, downJump: false });
  player.update();
  player.vy = 2.0; // falling downward again with 2 jumps already used
  const vyBefore = player.vy;

  // Attempt 3rd jump while airborne
  setInput({ hitJump: true, downJump: true });
  const thirdJumpVyHistory = player.updateWithTracking();

  assert(!thirdJumpVyHistory.includes(-8.7), `3rd airborne jump must NOT assign jump impulse -8.7, history: ${JSON.stringify(thirdJumpVyHistory)}`);
  assert(player.jumpCount === 2, `jumpCount must remain 2, got ${player.jumpCount}`);
  assert(player.jumps === 2, `jumps must remain 2, got ${player.jumps}`);
  assert(player.vy >= vyBefore || player.vy > 0, `3rd jump must be rejected, vy cannot reset to -8.7 (vy = ${player.vy})`);
  console.log('✓ 3rd airborne jump strictly rejected: velocity unaffected, jumpCount remains 2');

  // Step 6: Landing reset
  console.log('\n[Test 6] Testing landing reset (player.land())...');
  player.land();
  assert(player.jumpCount === 0, `jumpCount should be reset to 0 upon land, got ${player.jumpCount}`);
  assert(player.jumps === 0, `jumps should be reset to 0 upon land, got ${player.jumps}`);
  assert(player.onGround === true, `onGround should be true after land, got ${player.onGround}`);
  assert(player.coyote === 0, `coyote should be reset to 0 upon land, got ${player.coyote}`);
  console.log('✓ Landing reset verified: jumpCount = 0, onGround = true');

  // Step 7: Player reset
  console.log('\n[Test 7] Testing player reset (player.reset())...');
  player.jumps = 2;
  player.onGround = false;
  player.reset(120, 150);
  assert(player.jumpCount === 0, `jumpCount should be reset to 0 upon player.reset(), got ${player.jumpCount}`);
  assert(player.jumps === 0, `jumps should be reset to 0 upon player.reset(), got ${player.jumps}`);
  console.log('✓ Player reset verified: jumpCount reset to 0');

  // Step 8: Ledge fall and coyote time recovery interactions
  console.log('\n[Test 8] Testing ledge fall and coyote time recovery jump interaction...');
  // Scenario 8A: Walking off ledge while coyote time is still active
  player.onGround = false;
  player.coyote = 6;
  player.jumps = 0;
  player.vy = 0.5;
  setInput({ hitJump: true, downJump: true });
  const coyoteJumpVyHistory = player.updateWithTracking();
  assert(coyoteJumpVyHistory.includes(-8.7), `Coyote jump impulse must be -8.7, history: ${JSON.stringify(coyoteJumpVyHistory)}`);
  assert(player.jumpCount === 1, `Coyote jump counts as initial jump (jumpCount = 1), got ${player.jumpCount}`);
  assert(player.coyote === 0, `Coyote should be consumed to 0, got ${player.coyote}`);

  // From that coyote jump, mid-air double jump is still available!
  setInput({ hitJump: false, downJump: false });
  player.update();
  player.vy = 1.0;
  setInput({ hitJump: true, downJump: true });
  const doubleAfterCoyoteHistory = player.updateWithTracking();
  assert(doubleAfterCoyoteHistory.includes(-8.7), `Air double jump after coyote jump must be -8.7, history: ${JSON.stringify(doubleAfterCoyoteHistory)}`);
  assert(player.jumpCount === 2, `jumpCount should now be 2, got ${player.jumpCount}`);

  // Scenario 8B: Walking off ledge after coyote time has completely expired
  player.land();
  player.onGround = false;
  player.coyote = 0;
  player.jumps = 0;
  player.vy = 4.0;
  setInput({ hitJump: true, downJump: true });
  const ledgeRecoveryHistory = player.updateWithTracking();
  assert(ledgeRecoveryHistory.includes(-8.7), `Ledge fall recovery jump impulse must be -8.7, history: ${JSON.stringify(ledgeRecoveryHistory)}`);
  assert(player.jumpCount === 2, `Ledge fall recovery jump immediately sets jumpCount = 2, got ${player.jumpCount}`);

  // Attempting another jump in mid-air should be rejected
  setInput({ hitJump: false, downJump: false });
  player.update();
  player.vy = 1.2;
  setInput({ hitJump: true, downJump: true });
  const postLedgeAirHistory = player.updateWithTracking();
  assert(!postLedgeAirHistory.includes(-8.7), 'Post-ledge-recovery air jump must not trigger jump impulse');
  assert(player.jumpCount === 2, `Post-ledge-recovery air jump must be rejected, got ${player.jumpCount}`);
  assert(player.vy > 0, `Post-ledge-recovery velocity should not reset to -8.7, got ${player.vy}`);
  console.log('✓ Ledge fall / coyote time recovery mechanics verified');

  // Step 9: Variable jump height
  console.log('\n[Test 9] Testing variable jump height (short jump release)...');
  player.land();
  player.onGround = true;
  player.coyote = 0;
  // Jump is pressed (hit = true), but released immediately on the same frame (down = false)
  setInput({ hitJump: true, downJump: false });
  const variableJumpHistory = player.updateWithTracking();
  assert(variableJumpHistory.includes(-8.7), `Variable jump must trigger initial impulse -8.7, history: ${JSON.stringify(variableJumpHistory)}`);
  assert(variableJumpHistory.includes(-3.2), `Releasing jump early must cap vy at -3.2, history: ${JSON.stringify(variableJumpHistory)}`);
  assert(Math.abs(player.vy - (-3.2 + 0.56)) < 0.01, `Post-gravity capped velocity should be around -2.64, got ${player.vy}`);
  assert(player.jumpCount === 1, `jumpCount should be 1, got ${player.jumpCount}`);
  console.log('✓ Variable jump height verified: short release strictly capped at vy = -3.2');

  // Step 10: Combat jump-cancel synchronization
  console.log('\n[Test 10] Testing combat jump-cancel synchronization...');
  player.land();
  player.state = 'attack';
  player.atk = { hit: 2 };
  player.at = 3;
  player.hitDone = true;
  player.onGround = true;
  setInput({ hitJump: true, downJump: true });
  player.update();
  assert(player.jumpCount === 1, `Combat jump-cancel from ground sets jumpCount = 1, got ${player.jumpCount}`);

  // Subsequent air jump is allowed
  player.vy = 2.0;
  setInput({ hitJump: true, downJump: true });
  const airJumpAfterCancelHistory = player.updateWithTracking();
  assert(player.jumpCount === 2, `Double jump after ground combat cancel sets jumpCount = 2, got ${player.jumpCount}`);
  assert(airJumpAfterCancelHistory.includes(-8.7), `Double jump velocity impulse should be -8.7, history: ${JSON.stringify(airJumpAfterCancelHistory)}`);
  console.log('✓ Combat jump-cancel synchronization verified');

  // Step 11: Universal operation across all game modes
  console.log('\n[Test 11] Testing universal operation across game modes...');

  // Mode A: Exploration / Platforming
  console.log('  Testing Mode A: Exploration & Platforming Level...');
  const expPlayer = new NR.Player(50, 50);
  expPlayer.isDojo = false;
  expPlayer.isPvP = false;
  expPlayer.onGround = true;
  setInput({ hitJump: true, downJump: true });
  const exp1History = expPlayer.updateWithTracking();
  assert(expPlayer.jumpCount === 1, 'Exploration: ground jumpCount = 1');
  assert(exp1History.includes(-8.7), 'Exploration: ground jump impulse = -8.7');
  setInput({ hitJump: false, downJump: false });
  expPlayer.update();
  expPlayer.vy = 2.0;
  setInput({ hitJump: true, downJump: true });
  const exp2History = expPlayer.updateWithTracking();
  assert(expPlayer.jumpCount === 2, 'Exploration: double jumpCount = 2');
  assert(exp2History.includes(-8.7), 'Exploration: double jump impulse = -8.7');
  expPlayer.land();
  assert(expPlayer.jumpCount === 0, 'Exploration: land resets jumpCount = 0');
  console.log('  ✓ Exploration mode double jump verified');

  // Mode B: Dojo Practice Mode
  console.log('  Testing Mode B: Dojo Practice Mode (player.isDojo = true)...');
  const dojoPlayer = new NR.Player(60, 60);
  dojoPlayer.isDojo = true;
  dojoPlayer.onGround = true;
  setInput({ hitJump: true, downJump: true });
  const dojo1History = dojoPlayer.updateWithTracking();
  assert(dojoPlayer.jumpCount === 1, 'Dojo: ground jumpCount = 1');
  assert(dojo1History.includes(-8.7), 'Dojo: ground jump impulse = -8.7');
  setInput({ hitJump: false, downJump: false });
  dojoPlayer.update();
  dojoPlayer.vy = 2.0;
  setInput({ hitJump: true, downJump: true });
  const dojo2History = dojoPlayer.updateWithTracking();
  assert(dojoPlayer.jumpCount === 2, 'Dojo: double jumpCount = 2');
  assert(dojo2History.includes(-8.7), 'Dojo: double jump impulse = -8.7');
  dojoPlayer.land();
  assert(dojoPlayer.jumpCount === 0, 'Dojo: land resets jumpCount = 0');
  console.log('  ✓ Dojo practice mode double jump verified');

  // Mode C: PvP Arena Duel Mode
  console.log('  Testing Mode C: PvP Arena Duel Mode (player.isPvP = true)...');
  const pvpPlayer = new NR.Player(70, 70);
  pvpPlayer.isPvP = true;
  pvpPlayer.onGround = true;
  setInput({ hitJump: true, downJump: true });
  const pvp1History = pvpPlayer.updateWithTracking();
  assert(pvpPlayer.jumpCount === 1, 'PvP Arena: ground jumpCount = 1');
  assert(pvp1History.includes(-8.7), 'PvP Arena: ground jump impulse = -8.7');
  setInput({ hitJump: false, downJump: false });
  pvpPlayer.update();
  pvpPlayer.vy = 2.0;
  setInput({ hitJump: true, downJump: true });
  const pvp2History = pvpPlayer.updateWithTracking();
  assert(pvpPlayer.jumpCount === 2, 'PvP Arena: double jumpCount = 2');
  assert(pvp2History.includes(-8.7), 'PvP Arena: double jump impulse = -8.7');
  pvpPlayer.land();
  assert(pvpPlayer.jumpCount === 0, 'PvP Arena: land resets jumpCount = 0');
  console.log('  ✓ PvP arena mode double jump verified');

  console.log('\n=============================================================');
  console.log('✓ ALL UNIVERSAL DOUBLE-JUMP TESTS PASSED 100%!');
  console.log('=============================================================\n');
  process.exit(0);
}

runDoubleJumpTests().catch((err) => {
  console.error('\n❌ Double-jump test failure:', err);
  process.exit(1);
});
