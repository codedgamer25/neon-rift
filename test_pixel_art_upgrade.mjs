/**
 * NEON RIFT — Pixel Art Overhaul Verification Suite
 * File: test_pixel_art_upgrade.mjs
 *
 * Comprehensive verification across all upgraded visual subsystems:
 * 1. Hero Operatives (ninja_frog, mask_dude, pink_man, virtual_guy):
 *    - 7 actions (idle, run, jump, fall, double_jump, wall_jump, hit) with expected frame counts
 *    - Procedural multi-tone pixel art & outline detail + white flash frames (white.<action> & <action>_white)
 * 2. Monster Archetypes (bat, ghost, slime, slime_small, plant, skeleton):
 *    - Multi-frame procedural animations (f.length >= 4), white flash frames (w.length >= 4, numeric valueOf)
 *    - Enemy prototype draw hook (imageSmoothingEnabled=false, attackFrames/hitFrames/fallback)
 *    - loadCombatAssets() wiring with authentic sheet slicing, white source-atop silhouettes,
 *      scaled 32x20 slime_small, VFX sheets, weapon icons, and skill icons
 * 3. World Tilesets, Parallax Backgrounds, and Decor Props:
 *    - NR.art.tiles[3] (Crypt) & NR.art.tiles[4] (CleanCity) rich multi-op 16x16 tiles + enhanced tiles[0..2]
 *    - NR.art.bg[3] & NR.art.bg[4] multi-layer parallax backdrops with rich draw operations
 *    - NR.art.deco[3] & NR.art.deco[4] detailed props + integer-snapped World overlay FX
 * 4. Tactical HUD & Crisp Pixel CSS:
 *    - NR.pixelsrpg.ui.drawTacticalHUD: top-right panel, 9-slice frame, #fde047 rivets,
 *      segmented HP bars, weapon/skill slots (drawImage & fallback), Boss bar, Zone banner,
 *      imageSmoothingEnabled=false, and 100% integer pixel coordinates (0 non-integer args)
 *    - assets/index-CcDoT_f2.css crisp pixelated scaling rules on #game, canvas
 */

import assert from 'assert';
import fs from 'fs';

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
  let ctxInstance = null;
  const canvasObj = {
    width: w,
    height: h,
    style: {},
    operations,
    complete: true,
    naturalWidth: w,
    addEventListener() {},
    removeEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: w, height: h }; },
    getContext(type) {
      if (type !== '2d') return null;
      if (ctxInstance) return ctxInstance;
      ctxInstance = {
        canvas: canvasObj,
        operations,
        imageSmoothingEnabled: true,
        globalCompositeOperation: 'source-over',
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        globalAlpha: 1.0,
        font: '10px monospace',
        fillRect(x, y, width, height) {
          operations.push({
            op: 'fillRect',
            x, y, width, height,
            fillStyle: this.fillStyle,
            globalCompositeOperation: this.globalCompositeOperation,
            imageSmoothingEnabled: this.imageSmoothingEnabled
          });
        },
        strokeRect(x, y, width, height) {
          operations.push({
            op: 'strokeRect',
            x, y, width, height,
            strokeStyle: this.strokeStyle,
            imageSmoothingEnabled: this.imageSmoothingEnabled
          });
        },
        clearRect(x, y, width, height) {
          operations.push({ op: 'clearRect', x, y, width, height });
        },
        drawImage(img, ...args) {
          operations.push({
            op: 'drawImage',
            img,
            args,
            globalCompositeOperation: this.globalCompositeOperation,
            imageSmoothingEnabled: this.imageSmoothingEnabled
          });
        },
        beginPath() { operations.push({ op: 'beginPath' }); },
        moveTo(x, y) { operations.push({ op: 'moveTo', x, y }); },
        lineTo(x, y) { operations.push({ op: 'lineTo', x, y }); },
        closePath() { operations.push({ op: 'closePath' }); },
        arc(x, y, r, sa, ea) { operations.push({ op: 'arc', x, y, r, sa, ea }); },
        stroke() { operations.push({ op: 'stroke', strokeStyle: this.strokeStyle }); },
        fill() { operations.push({ op: 'fill', fillStyle: this.fillStyle }); },
        save() { operations.push({ op: 'save' }); },
        restore() { operations.push({ op: 'restore' }); },
        translate(x, y) { operations.push({ op: 'translate', x, y }); },
        scale(sx, sy) { operations.push({ op: 'scale', sx, sy }); },
        rotate(angle) { operations.push({ op: 'rotate', angle }); },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; },
        measureText(text) { return { width: (text || '').length * 5 }; },
        fillText(text, x, y) {
          operations.push({
            op: 'fillText',
            text, x, y,
            fillStyle: this.fillStyle,
            imageSmoothingEnabled: this.imageSmoothingEnabled
          });
        }
      };
      return ctxInstance;
    }
  };
  return canvasObj;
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

function countDrawOps(canvas) {
  if (!canvas || !Array.isArray(canvas.operations)) return 0;
  return canvas.operations.filter(o =>
    o.op === 'fillRect' || o.op === 'strokeRect' || o.op === 'drawImage' || o.op === 'fill' || o.op === 'stroke' || o.op === 'fillText'
  ).length;
}

// =========================================================================
// RUN VERIFICATION SUITE
// =========================================================================

async function runTests() {
  console.log('\n======================================================================');
  console.log('⚡ NEON RIFT — PIXEL ART OVERHAUL VERIFICATION SUITE');
  console.log('======================================================================\n');

  // Load modules without global.Image first so procedural baked sprites are tested cleanly
  await import('./assets/index-BoreHQCk.js');
  await import('./assets/operative.js');
  await import('./assets/pixelsrpg-world.js');
  await import('./assets/pixelsrpg-combat.js');
  await import('./assets/fighters.js');
  await import('./assets/pixelsrpg-ui-audio.js');

  const NR = window.NR;
  assert(NR, 'NR global namespace must exist');
  assert(NR.art, 'NR.art namespace must exist');
  assert(NR.pixelsrpg && NR.pixelsrpg.combat && NR.pixelsrpg.world && NR.pixelsrpg.ui, 'All pixelsrpg modules loaded');

  // -----------------------------------------------------------------------
  // STAGE 1: Hero Operatives (4 heroes x 7 actions + white flash frames)
  // -----------------------------------------------------------------------
  console.log('[Stage 1] Checking all 4 Hero Operatives across 7 actions + white flash frames...');

  const HERO_IDS = ['ninja_frog', 'mask_dude', 'pink_man', 'virtual_guy'];
  const ACTION_COUNTS = {
    idle: 11,
    run: 12,
    jump: 1,
    fall: 1,
    double_jump: 6,
    wall_jump: 5,
    hit: 7
  };

  const heroSprites = NR.pixelsrpg.combat.heroSprites;
  assert(heroSprites, 'NR.pixelsrpg.combat.heroSprites must exist');

  for (const heroId of HERO_IDS) {
    const h = heroSprites[heroId];
    assert(h, `heroSprites.${heroId} must exist`);
    assert(h.white, `heroSprites.${heroId}.white map must exist`);

    for (const [action, expectedCount] of Object.entries(ACTION_COUNTS)) {
      const seq = h[action];
      const wSeq = h.white[action];
      const wSeqLegacy = h[`${action}_white`];

      assert(Array.isArray(seq) && seq.length === expectedCount,
        `${heroId}.${action} expected ${expectedCount} frames, got ${seq && seq.length}`);
      assert(Array.isArray(wSeq) && wSeq.length === expectedCount,
        `${heroId}.white.${action} expected ${expectedCount} white frames, got ${wSeq && wSeq.length}`);
      assert(Array.isArray(wSeqLegacy) && wSeqLegacy.length === expectedCount,
        `${heroId}.${action}_white expected ${expectedCount} white frames`);

      for (let i = 0; i < seq.length; i++) {
        const opsCount = countDrawOps(seq[i]);
        const minOps = action === 'double_jump' ? 8 : 20;
        assert(opsCount >= minOps, `${heroId}.${action}[${i}] should have rich pixel ops (>=${minOps}), got ${opsCount}`);
        const hasOutline = seq[i].operations.some(o =>
          o.op === 'fillRect' && (o.fillStyle === '#07040f' || o.fillStyle === '#09050e' || o.fillStyle === '#06030c')
        );
        assert(hasOutline, `${heroId}.${action}[${i}] should include dark pixel outline`);
        const hasGlint = seq[i].operations.some(o => o.op === 'fillRect' && o.fillStyle === '#ffffff');
        assert(hasGlint, `${heroId}.${action}[${i}] should include 1px white specular glint`);

        const wOps = wSeq[i].operations || [];
        const hasWhiteFill = wOps.some(o => o.op === 'fillRect' && o.fillStyle === '#ffffff');
        assert(hasWhiteFill, `${heroId}.white.${action}[${i}] must render white flash fill`);
      }
    }
  }
  console.log('  ✓ All 4 heroes x 7 actions (43 frames each + 43 white flash frames) verified.');

  // -----------------------------------------------------------------------
  // STAGE 2: Monster Archetypes (Procedural + Enemy Draw Hook + loadCombatAssets)
  // -----------------------------------------------------------------------
  console.log('[Stage 2] Checking all 5 Monsters + slime_small procedural frames, flash & loader...');

  const MONSTERS = ['bat', 'ghost', 'slime', 'slime_small', 'plant', 'skeleton'];
  for (const kind of MONSTERS) {
    const entry = NR.art.enemy && NR.art.enemy[kind];
    assert(entry, `NR.art.enemy.${kind} must exist`);
    assert(Array.isArray(entry.f) && entry.f.length >= 4,
      `${kind}.f must have >= 4 frames, got ${entry.f && entry.f.length}`);
    assert(Array.isArray(entry.w) && entry.w.length === entry.f.length,
      `${kind}.w white flash array length must match f (${entry.f.length})`);
    assert(typeof entry.w.valueOf() === 'number' && entry.w.valueOf() > 0,
      `${kind}.w.valueOf() must return numeric sprite width for legacy compatibility`);

    for (let i = 0; i < entry.f.length; i++) {
      const fOps = countDrawOps(entry.f[i]);
      const minMonsterOps = kind === 'slime_small' ? 8 : 10;
      assert(fOps >= minMonsterOps, `${kind}.f[${i}] should have rich procedural pixel ops (>=${minMonsterOps}), got ${fOps}`);
      const wHasSourceAtop = entry.w[i].operations.some(
        o => o.op === 'fillRect' && o.fillStyle === '#ffffff' && o.globalCompositeOperation === 'source-atop'
      );
      assert(wHasSourceAtop, `${kind}.w[${i}] must bake source-atop #ffffff silhouette`);
    }
  }

  // Test hookEnemyPrototype draw behavior (imageSmoothingEnabled=false, attackFrames, hitFrames, fallback)
  assert(NR.Enemy, 'NR.Enemy constructor must exist');
  const enemyDrawCanvas = makeMockCanvas(480, 270);
  const enemyCtx = enemyDrawCanvas.getContext('2d');
  const customAttackFrame = makeMockCanvas(44, 42);
  const customHitFrame = makeMockCanvas(44, 42);

  const testPlant = new NR.Enemy('plant', 100, 120, 1);
  testPlant.asleep = false;
  testPlant.spawning = 0;
  testPlant.attackFrames = [customAttackFrame];
  testPlant.hitFrames = [customHitFrame];

  // Fallback idle draw
  enemyCtx.imageSmoothingEnabled = true;
  testPlant.attacking = false;
  testPlant.hurt = 0;
  testPlant.draw(enemyCtx, 0, 0);
  let drawImgs = enemyDrawCanvas.operations.filter(o => o.op === 'drawImage');
  assert(drawImgs.length >= 1, 'Enemy draw emits drawImage');
  assert.strictEqual(drawImgs[drawImgs.length - 1].imageSmoothingEnabled, false, 'Enemy draw sets imageSmoothingEnabled=false');
  assert(NR.art.enemy.plant.f.includes(drawImgs[drawImgs.length - 1].img), 'Idle draw falls back to art.f');

  // Attack state draw uses attackFrames
  testPlant.attacking = true;
  testPlant.draw(enemyCtx, 0, 0);
  drawImgs = enemyDrawCanvas.operations.filter(o => o.op === 'drawImage');
  assert.strictEqual(drawImgs[drawImgs.length - 1].img, customAttackFrame, 'Attack state uses enemy.attackFrames');

  // Hurt state draw uses hitFrames
  testPlant.hurt = 5;
  testPlant.draw(enemyCtx, 0, 0);
  drawImgs = enemyDrawCanvas.operations.filter(o => o.op === 'drawImage');
  assert.strictEqual(drawImgs[drawImgs.length - 1].img, customHitFrame, 'Hurt state uses enemy.hitFrames');

  // Test loadCombatAssets wiring with MockImage
  const loadedSrcs = [];
  global.Image = class MockImage {
    constructor() {
      this._src = '';
      this.crossOrigin = '';
      this.complete = false;
      this.naturalWidth = 0;
      this.width = 0;
      this.height = 0;
    }
    set src(val) {
      this._src = val;
      loadedSrcs.push(val);
      // Parse dimensions from sheet names like "(32x32)" or "(46x30)"
      let w = 32, h = 32, frames = 1;
      if (val.includes('Idle (32x32)')) { w = 32 * 11; h = 32; frames = 11; }
      else if (val.includes('Run (32x32)')) { w = 32 * 12; h = 32; frames = 12; }
      else if (val.includes('Jump (32x32)') || val.includes('Fall (32x32)')) { w = 32; h = 32; frames = 1; }
      else if (val.includes('Double Jump (32x32)')) { w = 32 * 6; h = 32; frames = 6; }
      else if (val.includes('Wall Jump (32x32)')) { w = 32 * 5; h = 32; frames = 5; }
      else if (val.includes('Hit (32x32)')) { w = 32 * 7; h = 32; frames = 7; }
      else if (val.includes('bat/Flying (46x30)')) { w = 46 * 7; h = 30; }
      else if (val.includes('bat/Hit (46x30)')) { w = 46 * 5; h = 30; }
      else if (val.includes('ghost/Idle (44x30)')) { w = 44 * 10; h = 30; }
      else if (val.includes('ghost/Hit (44x30)')) { w = 44 * 5; h = 30; }
      else if (val.includes('slime/Idle-Run (44x30)')) { w = 44 * 10; h = 30; }
      else if (val.includes('slime/Hit (44x30)')) { w = 44 * 5; h = 30; }
      else if (val.includes('plant/Idle (44x42)')) { w = 44 * 11; h = 42; }
      else if (val.includes('plant/Attack (44x42)')) { w = 44 * 8; h = 42; }
      else if (val.includes('plant/Hit (44x42)')) { w = 44 * 5; h = 42; }
      else if (val.includes('skull/Idle 1 (52x54)') || val.includes('skull/Idle 2 (52x54)')) { w = 52 * 8; h = 54; }
      else if (val.includes('skull/Hit (52x54)')) { w = 52 * 5; h = 54; }
      else if (val.includes('Appearing (96x96)') || val.includes('Desappearing (96x96)')) { w = 96 * 7; h = 96; }

      this.width = w;
      this.height = h;
      this.naturalWidth = w;
      this.complete = true;
      queueMicrotask(() => {
        if (typeof this.onload === 'function') this.onload();
      });
    }
    get src() { return this._src; }
  };

  const loadRes = await NR.pixelsrpg.combat.loadCombatAssets();
  assert(loadRes && loadRes.loaded === true, 'loadCombatAssets() should resolve with { loaded: true }');
  assert(NR.pixelsrpg.combat.assetsLoaded === true, 'NR.pixelsrpg.combat.assetsLoaded set to true');

  // Verify asset paths requested match all expected sheets
  for (const heroId of HERO_IDS) {
    assert(loadedSrcs.includes(`assets/pixelsrpg/characters/${heroId}/Idle (32x32).png`), `Requested ${heroId} Idle sheet`);
    assert(loadedSrcs.includes(`assets/pixelsrpg/characters/${heroId}/Double Jump (32x32).png`), `Requested ${heroId} Double Jump sheet`);
    assert(loadedSrcs.includes(`assets/pixelsrpg/characters/${heroId}/Wall Jump (32x32).png`), `Requested ${heroId} Wall Jump sheet`);
    assert(loadedSrcs.includes(`assets/pixelsrpg/characters/${heroId}/Hit (32x32).png`), `Requested ${heroId} Hit sheet`);
    // Verify sliced white frames use source-atop
    for (const action of Object.keys(ACTION_COUNTS)) {
      const wf = heroSprites[heroId].white[action][0];
      assert(wf.operations.some(o => o.globalCompositeOperation === 'source-atop' && o.fillStyle === '#ffffff'),
        `Loaded ${heroId}.white.${action}[0] uses source-atop`);
    }
  }

  // Verify monster sliced sheets & slime_small 32x20 scaling
  assert.strictEqual(NR.art.enemy.bat.f.length, 7, 'Bat Flying sheet sliced to 7 frames');
  assert.strictEqual(NR.art.enemy.bat.hit.length, 5, 'Bat Hit sheet sliced to 5 frames');
  assert.strictEqual(NR.art.enemy.ghost.f.length, 10, 'Ghost Idle sheet sliced to 10 frames');
  assert.strictEqual(NR.art.enemy.slime.f.length, 10, 'Slime Idle-Run sheet sliced to 10 frames');
  assert.strictEqual(NR.art.enemy.slime_small.f.length, 10, 'Slime Small scaled sheet has 10 frames');
  assert.strictEqual(NR.art.enemy.slime_small.f[0].width, 32, 'Slime Small frame width scaled to 32');
  assert.strictEqual(NR.art.enemy.slime_small.f[0].height, 20, 'Slime Small frame height scaled to 20');
  assert.strictEqual(NR.art.enemy.plant.attack.length, 8, 'Plant Attack sheet sliced to 8 frames');
  assert.strictEqual(NR.art.enemy.skeleton.f.length, 16, 'Skeleton Idle 1 + Idle 2 combined to 16 frames');
  assert.strictEqual(NR.art.enemy.skeleton.hit.length, 5, 'Skeleton Hit sheet sliced to 5 frames');

  // Verify VFX, weapons, and skills loaded
  assert.strictEqual(NR.pixelsrpg.combat.vfx.appearing.length, 7, 'Appearing VFX sliced to 7 frames');
  assert.strictEqual(NR.pixelsrpg.combat.vfx.desappearing.length, 7, 'Desappearing VFX sliced to 7 frames');
  for (const wpnId of ['katana', 'warhammer', 'staff', 'bow']) {
    assert(NR.art.wpn && NR.art.wpn[wpnId], `NR.art.wpn.${wpnId} loaded`);
    assert(NR.art.wpn[wpnId].operations.some(o => o.op === 'drawImage' && o.imageSmoothingEnabled === false),
      `NR.art.wpn.${wpnId} scaled with imageSmoothingEnabled=false`);
  }
  for (const styleId of ['muay_thai', 'boxing', 'taekwondo', 'karate', 'wing_chun', 'kenjutsu']) {
    const icon = NR.pixelsrpg.combat.skills.getSkillIcon(styleId);
    assert(icon, `Skill icon loaded for ${styleId}`);
    assert(icon.operations.some(o => o.op === 'drawImage' && o.imageSmoothingEnabled === false),
      `Skill icon ${styleId} scaled with imageSmoothingEnabled=false`);
  }
  console.log('  ✓ All 5 monsters + slime_small, enemy draw hooks, and loadCombatAssets wiring verified.');

  // -----------------------------------------------------------------------
  // STAGE 3: World Tilesets, Parallax Backgrounds, and Decor Props
  // -----------------------------------------------------------------------
  console.log('[Stage 3] Checking Tilesets [3,4], Parallax BGs [3,4], Decor [3,4], and World Overlay...');

  for (const themeIdx of [3, 4]) {
    const tiles = NR.art.tiles[themeIdx];
    assert(tiles, `NR.art.tiles[${themeIdx}] must exist`);
    assert(Array.isArray(tiles.mid) && tiles.mid.length === 3, `tiles[${themeIdx}].mid must have 3 variants`);
    assert(Array.isArray(tiles.top) && tiles.top.length === 2, `tiles[${themeIdx}].top must have 2 variants`);
    assert(Array.isArray(tiles.liquid) && tiles.liquid.length === 2, `tiles[${themeIdx}].liquid must have 2 frames`);
    assert(tiles.plat && tiles.spike && tiles.edgeL && tiles.edgeR, `tiles[${themeIdx}] plat/spike/edges must exist`);

    tiles.mid.forEach((t, i) => assert(countDrawOps(t) >= 8, `tiles[${themeIdx}].mid[${i}] must bake rich pixel ops`));
    tiles.top.forEach((t, i) => assert(countDrawOps(t) >= 8, `tiles[${themeIdx}].top[${i}] must bake rich pixel ops`));
    assert(countDrawOps(tiles.plat) >= 6, `tiles[${themeIdx}].plat must bake rich pixel ops`);
    assert(countDrawOps(tiles.spike) >= 6, `tiles[${themeIdx}].spike must bake rich pixel ops`);
    tiles.liquid.forEach((t, i) => assert(countDrawOps(t) >= 6, `tiles[${themeIdx}].liquid[${i}] must bake rich pixel ops`));

    const bg = NR.art.bg[themeIdx];
    assert(Array.isArray(bg) && bg.length === 2, `NR.art.bg[${themeIdx}] must have 2 parallax layers`);
    bg.forEach((layer, i) => {
      assert(layer && layer.c && typeof layer.sx === 'number' && typeof layer.sy === 'number',
        `bg[${themeIdx}][${i}] must have canvas c and parallax factors sx/sy`);
      assert(countDrawOps(layer.c) >= 40,
        `bg[${themeIdx}][${i}].c must bake rich multi-op pixel art (>=40 ops), got ${countDrawOps(layer.c)}`);
    });

    const deco = NR.art.deco[themeIdx];
    assert(deco && typeof deco === 'object', `NR.art.deco[${themeIdx}] must exist`);
    const propEntries = Object.entries(deco);
    assert(propEntries.length >= 4, `deco[${themeIdx}] must have >= 4 prop types`);
    for (const [propName, propCanvas] of propEntries) {
      assert(countDrawOps(propCanvas) >= 8,
        `deco[${themeIdx}].${propName} must bake rich pixel art (>=8 ops), got ${countDrawOps(propCanvas)}`);
    }
  }

  // Verify base tiles [0..2] still exist and received enhanceBaseTiles() highlights
  for (const baseIdx of [0, 1, 2]) {
    if (NR.art.tiles[baseIdx] && Array.isArray(NR.art.tiles[baseIdx].mid) && NR.art.tiles[baseIdx].mid[0]) {
      assert(countDrawOps(NR.art.tiles[baseIdx].mid[0]) >= 2, `tiles[${baseIdx}].mid[0] enhanced`);
    }
  }

  // Verify drawWorldOverlay sets imageSmoothingEnabled=false and integer coordinates on Theme 3 & 4
  for (const themeIdx of [3, 4]) {
    const world = NR.levels.build(themeIdx, 1, 1);
    world.t = 17;
    const camX = themeIdx === 4 ? 400 : 0;
    const overlayCanvas = makeMockCanvas(480, 270);
    const octx = overlayCanvas.getContext('2d');
    octx.imageSmoothingEnabled = true;
    world.draw(octx, camX, 0);
    assert.strictEqual(octx.imageSmoothingEnabled, false, `Theme ${themeIdx} world draw/overlay disables smoothing`);
    const rectOps = overlayCanvas.operations.filter(o => o.op === 'fillRect');
    assert(rectOps.length > 0, `Theme ${themeIdx} world draw emits fillRect ops`);
    for (const r of rectOps) {
      assert(Number.isInteger(r.x) && Number.isInteger(r.y) && Number.isInteger(r.width) && Number.isInteger(r.height),
        `Theme ${themeIdx} overlay fillRect must use integer coords, got (${r.x}, ${r.y}, ${r.width}, ${r.height})`);
    }
  }
  console.log('  ✓ Tilesets [3,4], Parallax BGs [3,4], Decor [3,4], and integer-snapped World overlays verified.');

  // -----------------------------------------------------------------------
  // STAGE 4: Tactical HUD & Crisp Pixel CSS
  // -----------------------------------------------------------------------
  console.log('[Stage 4] Checking drawTacticalHUD ornate frame, rivets, slots, and 100% integer coords...');

  // Verify CSS crisp pixelated scaling rules
  const cssText = fs.readFileSync('./assets/index-CcDoT_f2.css', 'utf8');
  assert(/image-rendering:\s*-moz-crisp-edges/i.test(cssText), 'CSS must enforce -moz-crisp-edges');
  assert(/image-rendering:\s*crisp-edges/i.test(cssText), 'CSS must enforce crisp-edges');
  assert(/image-rendering:\s*pixelated/i.test(cssText), 'CSS must enforce pixelated');

  // Render Tactical HUD with active boss, zone banner, healthy HP, and loaded icons
  const hudCanvas = makeMockCanvas(480, 270);
  const hctx = hudCanvas.getContext('2d');
  hctx.imageSmoothingEnabled = true;

  NR.pixelsrpg.ui.showBanner('ANCIENT CRYPT', 'STAGE 3-1');
  NR.pixelsrpg.ui.drawTacticalHUD(
    hctx,
    { health: 90, maxHealth: 100, wpn: 'katana', style: 'kenjutsu' },
    { active: true, name: 'SKELETON OVERLORD', hp: 120, maxHp: 200 },
    { name: 'ANCIENT CRYPT' }
  );

  // Check imageSmoothingEnabled=false during HUD draw
  const hudDrawOps = hudCanvas.operations.filter(o =>
    o.op === 'fillRect' || o.op === 'strokeRect' || o.op === 'fillText' || o.op === 'drawImage'
  );
  assert(hudDrawOps.length >= 40, `drawTacticalHUD expected rich draw calls (>=40), got ${hudDrawOps.length}`);
  assert(hudDrawOps.every(o => o.imageSmoothingEnabled === false), 'Every draw call in drawTacticalHUD uses imageSmoothingEnabled=false');

  // Check 100% integer pixel coordinates
  let nonIntegerCount = 0;
  for (const op of hudDrawOps) {
    if (op.op === 'fillRect' || op.op === 'strokeRect') {
      if (!Number.isInteger(op.x) || !Number.isInteger(op.y) || !Number.isInteger(op.width) || !Number.isInteger(op.height)) {
        nonIntegerCount++;
      }
    } else if (op.op === 'fillText') {
      if (!Number.isInteger(op.x) || !Number.isInteger(op.y)) {
        nonIntegerCount++;
      }
    } else if (op.op === 'drawImage') {
      for (const arg of op.args) {
        if (typeof arg === 'number' && !Number.isInteger(arg)) {
          nonIntegerCount++;
        }
      }
    }
  }
  assert.strictEqual(nonIntegerCount, 0, `drawTacticalHUD must have 0 non-integer coords, found ${nonIntegerCount}`);

  // Check top-right placement (panelX = 480 - 148 = 332, panelY = 24)
  const panelFill = hudCanvas.operations.find(o => o.op === 'fillRect' && o.fillStyle === '#090d16' && o.width === 140 && o.height === 42);
  assert(panelFill && panelFill.x === 332 && panelFill.y === 24,
    `Top-right Tactical HUD panel must be at (332, 24), got (${panelFill && panelFill.x}, ${panelFill && panelFill.y})`);

  // Check ornate corner rivets (#fde047, 2x2)
  const rivets = hudCanvas.operations.filter(o => o.op === 'fillRect' && o.fillStyle === '#fde047' && o.width === 2 && o.height === 2);
  assert(rivets.length >= 8, `Expected >= 8 golden 2x2 corner rivets (HUD + Zone Banner), got ${rivets.length}`);

  // Check segmented bar dividers (#090d16 1x8) and healthy specular highlight (#6ee7b7)
  const dividers = hudCanvas.operations.filter(o => o.op === 'fillRect' && o.fillStyle === '#090d16' && o.width === 1 && o.height === 8);
  assert(dividers.length >= 10, `Expected segmented HP dividers (HUD + Boss bar), got ${dividers.length}`);
  const healthySpec = hudCanvas.operations.some(o => o.op === 'fillRect' && o.fillStyle === '#6ee7b7' && o.height === 1);
  assert(healthySpec, 'Healthy HP bar must render #6ee7b7 top specular strip');

  // Check weapon & skill drawImage slots (10x9)
  const slotDrawImgs = hudCanvas.operations.filter(o => o.op === 'drawImage' && o.args[2] === 10 && o.args[3] === 9);
  assert.strictEqual(slotDrawImgs.length, 2, `Expected 2 icon drawImage calls (weapon + skill, 10x9), got ${slotDrawImgs.length}`);

  // Check low-HP specular highlight (#fca5a5) & fallback slots when icons absent
  const lowHpCanvas = makeMockCanvas(480, 270);
  const lctx = lowHpCanvas.getContext('2d');
  const savedWpn = NR.art.wpn;
  const savedSkills = NR.pixelsrpg.combat.skills;
  NR.art.wpn = {};
  NR.pixelsrpg.combat.skills = null;
  NR.pixelsrpg.ui.drawTacticalHUD(lctx, { health: 15, maxHealth: 100 }, null, null);
  NR.art.wpn = savedWpn;
  NR.pixelsrpg.combat.skills = savedSkills;

  const lowSpec = lowHpCanvas.operations.some(o => o.op === 'fillRect' && o.fillStyle === '#fca5a5' && o.height === 1);
  assert(lowSpec, 'Low HP bar must render #fca5a5 top specular strip');
  const fallbackSword = lowHpCanvas.operations.some(o => o.op === 'fillRect' && o.fillStyle === '#e2e8f0');
  const fallbackRune = lowHpCanvas.operations.some(o => o.op === 'fillRect' && o.fillStyle === '#00f0ff');
  assert(fallbackSword && fallbackRune, 'Fallback pixel weapon & skill icons render when live icons absent');

  console.log('  ✓ Tactical HUD ornate frame, rivets, segmented bars, slots, CSS, and 0 non-integer coords verified.');

  console.log('\n======================================================================');
  console.log('✅ ALL PIXEL ART OVERHAUL VERIFICATION CHECKS PASSED!');
  console.log('======================================================================\n');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('\n❌ VERIFICATION FAILED:', err);
  process.exit(1);
});
