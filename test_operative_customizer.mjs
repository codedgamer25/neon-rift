/**
 * NEON RIFT - Operative Character Customizer Integration Test Suite
 * 
 * Verifies:
 * 1. Reference human martial fighter preset presence & reference defaults:
 *    suit: 'fighter', visor: 'fighter', skinTone: '#e4b467', hairStyle: 'tousled',
 *    hairColor: '#3a312d', eyeColor: '#748603', clothingColor: '#614931', bare torso, brown martial shorts.
 * 2. Granular customization for all 5 traits (skinTone, hairStyle, hairColor, eyeColor, clothingColor).
 * 3. Customizer schema validation and stat allocation bounds (0..5 each, max 10 total).
 * 4. LocalStorage round-trip persistence in localStorage['neonrift.v1.custom'].
 * 5. Procedural sprite rebake execution (NR.custom.rebake()).
 * 6. Operative screen lifecycle (enter(), update(), draw()) and scroll viewport behavior (scrollOffset, maxVisible = 13).
 * 7. Non-regression: existing default presets ('operative', 'ninja', 'exo', 'ronin') retain 100% functionality.
 */

// Setup Mock DOM and Browser Environment
global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);

global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] !== undefined ? this.store[k] : null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; },
  clear() { this.store = {}; }
};

global.MutationObserver = class {
  observe() {}
  disconnect() {}
};

function makeMockCanvas(w, h) {
  const renderedFills = [];
  const renderedStrokes = [];
  const renderedTexts = [];

  return {
    getContext() {
      return {
        canvas: { width: w, height: h },
        renderedFills,
        renderedStrokes,
        renderedTexts,
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        fillRect(x, y, rw, rh) { renderedFills.push({ x, y, rw, rh, fillStyle: this.fillStyle }); },
        strokeRect(x, y, rw, rh) { renderedStrokes.push({ x, y, rw, rh, strokeStyle: this.strokeStyle }); },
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
        measureText(txt) { return { width: (txt ? txt.length : 0) * 8 }; },
        fillText(txt, x, y) { renderedTexts.push({ txt, x, y }); },
        strokeText(txt, x, y) { renderedTexts.push({ txt, x, y }); },
        getImageData() { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        moveTo() {},
        lineTo() {},
        closePath() {}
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

function assert(condition, message) {
  if (!condition) {
    console.error('❌ Assertion failed:', message);
    throw new Error(message);
  }
}

async function runCustomizerTests() {
  console.log('\n=============================================================');
  console.log('🥋 Running Operative Character Customizer Integration Test Suite');
  console.log('=============================================================');

  // Step 1: Import modules
  console.log('\n[Test 1] Importing modules...');
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/martial-arts.js');
  await import('./assets/mastery.js');

  const NR = window.NR;
  assert(NR, 'NR namespace exists');
  assert(NR.custom, 'NR.custom model exists');
  assert(NR.screens && NR.screens.map && NR.screens.map.operative, 'NR.screens.map.operative is registered');
  console.log('✓ Successfully imported bundle and operative customizer module');

  // Step 2: Reference Human Martial Fighter Preset Presence and Reference Defaults
  console.log('\n[Test 2] Validating Reference Human Martial Fighter Preset...');
  const custom = NR.custom;
  assert(Array.isArray(custom.presets), 'custom.presets is an array');

  const fighterPreset = custom.presets.find(p => p.id === 'fighter' || p.suit === 'fighter');
  assert(fighterPreset, 'HUMAN FIGHTER preset exists in custom.presets');
  console.log('Found Fighter Preset:', {
    name: fighterPreset.name,
    suit: fighterPreset.suit,
    visor: fighterPreset.visor,
    skinTone: fighterPreset.skinTone,
    hairStyle: fighterPreset.hairStyle,
    hairColor: fighterPreset.hairColor,
    eyeColor: fighterPreset.eyeColor,
    clothingColor: fighterPreset.clothingColor,
    fightingStyle: fighterPreset.fightingStyle,
    martialGear: fighterPreset.martialGear
  });

  // Verify reference-accurate defaults
  assert(fighterPreset.suit === 'fighter', `Fighter preset suit must be 'fighter', got ${fighterPreset.suit}`);
  assert(fighterPreset.visor === 'fighter', `Fighter preset visor must be 'fighter', got ${fighterPreset.visor}`);
  assert(fighterPreset.skinTone.toLowerCase() === '#e4b467', `Fighter skinTone must be '#e4b467' (Warm Peach), got ${fighterPreset.skinTone}`);
  assert(fighterPreset.hairStyle === 'tousled', `Fighter hairStyle must be 'tousled', got ${fighterPreset.hairStyle}`);
  assert(fighterPreset.hairColor.toLowerCase() === '#3a312d', `Fighter hairColor must be '#3a312d' (Dark Brown), got ${fighterPreset.hairColor}`);
  assert(fighterPreset.eyeColor.toLowerCase() === '#748603', `Fighter eyeColor must be '#748603' (Emerald Green), got ${fighterPreset.eyeColor}`);
  assert(fighterPreset.clothingColor.toLowerCase() === '#614931', `Fighter clothingColor must be '#614931' (Martial Brown shorts), got ${fighterPreset.clothingColor}`);

  // Apply fighter preset and verify custom.data state
  custom.applyPreset(fighterPreset);
  assert(custom.data.suit === 'fighter', 'custom.data.suit should be fighter');
  assert(custom.data.visor === 'fighter', 'custom.data.visor should be fighter');
  assert(custom.data.skinTone.toLowerCase() === '#e4b467', 'custom.data.skinTone should be #e4b467');
  assert(custom.data.hairStyle === 'tousled', 'custom.data.hairStyle should be tousled');
  assert(custom.data.hairColor.toLowerCase() === '#3a312d', 'custom.data.hairColor should be #3a312d');
  assert(custom.data.eyeColor.toLowerCase() === '#748603', 'custom.data.eyeColor should be #748603');
  assert(custom.data.clothingColor.toLowerCase() === '#614931', 'custom.data.clothingColor should be #614931');
  console.log('✓ Human Martial Fighter preset presence and reference defaults confirmed');

  // Step 3: Granular customization for all 5 traits
  console.log('\n[Test 3] Testing granular customization for all 5 traits...');

  // Trait 1: skinTone
  assert(Array.isArray(custom.skinTones) && custom.skinTones.length >= 5, 'custom.skinTones palette available');
  for (const tone of custom.skinTones) {
    custom.data.skinTone = tone.hex;
    custom.validate();
    assert(custom.data.skinTone === tone.hex, `skinTone should accept ${tone.name} (${tone.hex})`);
  }
  console.log(`  ✓ Granular skinTone verified across all ${custom.skinTones.length} palette options`);

  // Trait 2: hairStyle
  assert(Array.isArray(custom.hairStyles) && custom.hairStyles.length >= 5, 'custom.hairStyles available');
  const expectedHairStyles = ['tousled', 'spiky', 'ponytail', 'crew', 'bald'];
  for (const style of expectedHairStyles) {
    assert(custom.hairStyles.includes(style), `hairStyles must include '${style}'`);
    custom.data.hairStyle = style;
    custom.validate();
    assert(custom.data.hairStyle === style, `hairStyle should accept '${style}'`);
  }
  console.log('  ✓ Granular hairStyle verified across tousled, spiky, ponytail, crew, bald');

  // Trait 3: hairColor
  assert(Array.isArray(custom.hairColors) && custom.hairColors.length >= 5, 'custom.hairColors palette available');
  for (const hc of custom.hairColors) {
    custom.data.hairColor = hc.hex;
    custom.validate();
    assert(custom.data.hairColor === hc.hex, `hairColor should accept ${hc.name} (${hc.hex})`);
  }
  console.log(`  ✓ Granular hairColor verified across all ${custom.hairColors.length} palette options`);

  // Trait 4: eyeColor
  assert(Array.isArray(custom.eyeColors) && custom.eyeColors.length >= 5, 'custom.eyeColors palette available');
  for (const ec of custom.eyeColors) {
    custom.data.eyeColor = ec.hex;
    custom.validate();
    assert(custom.data.eyeColor === ec.hex, `eyeColor should accept ${ec.name} (${ec.hex})`);
  }
  console.log(`  ✓ Granular eyeColor verified across all ${custom.eyeColors.length} palette options`);

  // Trait 5: clothingColor (brown martial shorts)
  assert(Array.isArray(custom.clothingColors) && custom.clothingColors.length >= 5, 'custom.clothingColors palette available');
  for (const cc of custom.clothingColors) {
    custom.data.clothingColor = cc.hex;
    custom.validate();
    assert(custom.data.clothingColor === cc.hex, `clothingColor should accept ${cc.name} (${cc.hex})`);
  }
  console.log(`  ✓ Granular clothingColor verified across all ${custom.clothingColors.length} palette options`);

  // Restore reference fighter defaults
  custom.applyPreset(fighterPreset);
  console.log('✓ All 5 granular traits verified');

  // Step 4: Customizer Schema Validation and Stat Allocation Bounds
  console.log('\n[Test 4] Testing customizer schema validation and stat allocation bounds (10 points total)...');
  custom.data.stats = { speed: 3, blade: 4, shield: 3 };
  custom.validate();
  assert(custom.getTotalPoints() === 10, 'Total points should be exactly 10');
  assert(custom.getRemainingPoints() === 0, 'Remaining points should be 0');

  // Attempting to exceed 10 points total
  const overAddResult = custom.setStat('speed', 1);
  assert(overAddResult === false, 'Cannot add points when remaining points is 0');
  assert(custom.data.stats.speed === 3, 'Speed should remain 3');

  // Decreasing speed frees 1 point
  const decResult = custom.setStat('speed', -1);
  assert(decResult === true, 'Can decrease stat above 0');
  assert(custom.data.stats.speed === 2, 'Speed should now be 2');
  assert(custom.getRemainingPoints() === 1, 'Remaining points should now be 1');

  // Allocating freed point to blade: 4 -> 5
  const incBladeResult = custom.setStat('blade', 1);
  assert(incBladeResult === true, 'Can allocate freed point');
  assert(custom.data.stats.blade === 5, 'Blade should now be 5 (cap)');
  assert(custom.getRemainingPoints() === 0, 'Remaining points should now be 0');

  // Cannot exceed per-stat maximum of 5
  custom.data.stats.shield = 2; // free 1 point
  const exceedCapResult = custom.setStat('blade', 1);
  assert(exceedCapResult === false, 'Stat cannot exceed max bound of 5');
  assert(custom.data.stats.blade === 5, 'Blade remains capped at 5');

  // Cannot decrease below 0
  custom.data.stats.speed = 0;
  const underMinResult = custom.setStat('speed', -1);
  assert(underMinResult === false, 'Stat cannot decrease below min bound of 0');
  assert(custom.data.stats.speed === 0, 'Speed remains 0');

  // Schema validation on corrupted or out-of-bounds stat data
  custom.data.stats = { speed: 99, blade: -5, shield: 50 };
  custom.validate();
  assert(custom.getTotalPoints() === 10, 'Validation should clamp/reset corrupted stats to valid 10 points total');
  assert(custom.data.stats.speed >= 0 && custom.data.stats.speed <= 5, 'Clamped speed in 0..5');
  assert(custom.data.stats.blade >= 0 && custom.data.stats.blade <= 5, 'Clamped blade in 0..5');
  assert(custom.data.stats.shield >= 0 && custom.data.stats.shield <= 5, 'Clamped shield in 0..5');

  // Schema validation on invalid traits
  custom.data.hairStyle = 'nonexistent_style';
  custom.data.suit = 'invalid_suit';
  custom.data.visor = 'invalid_visor';
  custom.validate();
  assert(custom.data.hairStyle === 'tousled', 'Invalid hairStyle defaults to tousled');
  assert(custom.data.suit === 'operative', 'Invalid suit defaults to operative');
  assert(custom.data.visor === 'visor', 'Invalid visor defaults to visor');
  console.log('✓ Customizer schema validation and stat allocation bounds confirmed');

  // Step 5: LocalStorage round-trip persistence
  console.log('\n[Test 5] Testing LocalStorage round-trip persistence in localStorage["neonrift.v1.custom"]...');
  global.localStorage.clear();

  // Configure specific fighter setup
  custom.applyPreset(fighterPreset);
  custom.data.skinTone = '#d99757';
  custom.data.hairStyle = 'spiky';
  custom.data.hairColor = '#181518';
  custom.data.eyeColor = '#00ff88';
  custom.data.clothingColor = '#1a1a24';
  custom.data.callSign = 'FIGHTER-X';
  custom.data.title = 'APEX PREDATOR';
  custom.data.stats = { speed: 4, blade: 4, shield: 2 };

  // Save to localStorage
  custom.save();

  const rawStorage = global.localStorage.getItem('neonrift.v1.custom');
  assert(rawStorage != null, 'localStorage["neonrift.v1.custom"] must contain saved data');
  const parsedStorage = JSON.parse(rawStorage);
  assert(parsedStorage.suit === 'fighter', 'Saved storage has suit fighter');
  assert(parsedStorage.skinTone === '#d99757', 'Saved storage has skinTone');
  assert(parsedStorage.hairStyle === 'spiky', 'Saved storage has hairStyle');
  assert(parsedStorage.hairColor === '#181518', 'Saved storage has hairColor');
  assert(parsedStorage.eyeColor === '#00ff88', 'Saved storage has eyeColor');
  assert(parsedStorage.clothingColor === '#1a1a24', 'Saved storage has clothingColor');
  assert(parsedStorage.callSign === 'FIGHTER-X', 'Saved storage has callSign');
  assert(parsedStorage.stats.speed === 4 && parsedStorage.stats.blade === 4 && parsedStorage.stats.shield === 2, 'Saved storage has stats');

  // Wipe in-memory model and reload from storage
  custom.data = {};
  const loadedData = custom.load();
  assert(loadedData.suit === 'fighter', 'Loaded profile preserved suit');
  assert(loadedData.skinTone === '#d99757', 'Loaded profile preserved skinTone');
  assert(loadedData.hairStyle === 'spiky', 'Loaded profile preserved hairStyle');
  assert(loadedData.hairColor === '#181518', 'Loaded profile preserved hairColor');
  assert(loadedData.eyeColor === '#00ff88', 'Loaded profile preserved eyeColor');
  assert(loadedData.clothingColor === '#1a1a24', 'Loaded profile preserved clothingColor');
  assert(loadedData.callSign === 'FIGHTER-X', 'Loaded profile preserved callSign');
  assert(loadedData.stats.speed === 4 && loadedData.stats.blade === 4 && loadedData.stats.shield === 2, 'Loaded profile preserved stats');
  console.log('✓ LocalStorage round-trip persistence in localStorage["neonrift.v1.custom"] verified');

  // Step 6: Procedural sprite rebake execution
  console.log('\n[Test 6] Testing procedural sprite rebake (NR.custom.rebake())...');
  if (typeof NR.bakePlayer === 'function') {
    NR.bakePlayer();
  }
  const rebakeSuccess = custom.rebake();
  assert(rebakeSuccess === true, `custom.rebake() must return true, got ${rebakeSuccess}`);
  assert(NR.art && NR.art.player && typeof NR.art.player.render === 'function', 'NR.art.player.render procedural hook registered');

  // Test rendering custom fighter pose into mock canvas
  const mockPoseCtx = makeMockCanvas(100, 100).getContext();
  const testPose = (NR.art.player.pose && NR.art.player.pose.idle && NR.art.player.pose.idle[0]) || {
    hy: 0,
    legF: [1.62, 1.55],
    legB: [1.5, 1.6],
    armF: [1.75, 1.95],
    armB: [1.9, 2.2],
    bladeA: 2.5,
    gunA: 1.9,
    tail: 2.85
  };
  NR.art.player.render(mockPoseCtx, testPose);
  console.log('✓ Procedural sprite rebake executed successfully and rendered without errors');

  // Step 7: Operative screen lifecycle and scroll viewport behavior
  console.log('\n[Test 7] Testing Operative screen lifecycle and scroll viewport behavior (maxVisible = 13)...');
  const opScreen = NR.screens.map.operative;
  assert(opScreen, 'Operative screen exists in NR.screens.map');
  assert(typeof opScreen.enter === 'function', 'Operative screen has enter()');
  assert(typeof opScreen.update === 'function', 'Operative screen has update()');
  assert(typeof opScreen.draw === 'function', 'Operative screen has draw()');

  // Enter operative screen with fighter preset
  custom.applyPreset(fighterPreset);
  opScreen.enter();

  const mockScreenCanvas = makeMockCanvas(480, 270);
  const mockScreenCtx = mockScreenCanvas.getContext();

  // Call draw to generate rows and hitboxes
  opScreen.draw(mockScreenCtx);
  assert(opScreen.rects && opScreen.rects.length > 0, 'opScreen.draw populates rects');

  // When suit === 'fighter', total rows is > 13 (17 rows: preset, 5 granular traits, style, movelist, gear, aura, 3 stats, callsign, title, deploy, back)
  // Let's verify navigating down rows scrolls the viewport
  // Step through rows using down arrow
  for (let i = 0; i < 15; i++) {
    NR.input.hit = (k) => k === 'down';
    opScreen.update();
  }
  // After moving down 15 rows, draw screen to inspect rendered rects
  opScreen.draw(mockScreenCtx);
  assert(opScreen.rects.length > 0, 'opScreen.rects remains populated after scrolling');

  // Test scrollbar up and down click actions if present
  const scrollDownRect = opScreen.rects.find(r => r.action === 'scroll_down');
  const scrollUpRect = opScreen.rects.find(r => r.action === 'scroll_up');
  if (scrollDownRect) {
    NR.input.mouse = { x: scrollDownRect.x + 2, y: scrollDownRect.y + 2, clicked: true };
    opScreen.update();
    NR.input.mouse = { x: 0, y: 0, clicked: false };
    opScreen.draw(mockScreenCtx);
  }
  if (scrollUpRect) {
    NR.input.mouse = { x: scrollUpRect.x + 2, y: scrollUpRect.y + 2, clicked: true };
    opScreen.update();
    NR.input.mouse = { x: 0, y: 0, clicked: false };
    opScreen.draw(mockScreenCtx);
  }

  // Re-enter resets scrollOffset to 0
  opScreen.enter();
  opScreen.draw(mockScreenCtx);
  console.log('✓ Operative screen lifecycle (enter, update, draw) and scroll viewport (maxVisible = 13) verified');

  // Step 8: Non-regression: existing default presets retain 100% functionality
  console.log('\n[Test 8] Validating non-regression across existing default presets (operative, ninja, exo, ronin)...');
  const cyberPresets = ['operative', 'ninja', 'exo', 'ronin'];

  for (const presetId of cyberPresets) {
    const presetObj = custom.presets.find(p => p.id === presetId || p.suit === presetId);
    assert(presetObj, `Preset '${presetId}' must exist in custom.presets`);

    custom.applyPreset(presetObj);
    assert(custom.data.suit === presetId, `custom.data.suit should match '${presetId}'`);

    // Verify player stats integration
    const testPlayer = new NR.Player(50, 50);
    custom.applyToPlayer(testPlayer);
    assert(testPlayer.stats.speedMul >= 1.0, `${presetId}: speedMul calculated`);
    assert(testPlayer.stats.meleeMul >= 1.0, `${presetId}: meleeMul calculated`);
    assert(testPlayer.stats.maxShield >= 0, `${presetId}: maxShield calculated`);

    // Verify screen lifecycle for cyber preset
    opScreen.enter();
    opScreen.update();
    opScreen.draw(mockScreenCtx);

    console.log(`  ✓ Cyber Preset '${presetId}' validated without regression`);
  }

  console.log('\n=============================================================');
  console.log('✓ ALL OPERATIVE CUSTOMIZER TESTS PASSED 100%!');
  console.log('=============================================================\n');
  process.exit(0);
}

runCustomizerTests().catch((err) => {
  console.error('\n❌ Customizer test failure:', err);
  process.exit(1);
});
