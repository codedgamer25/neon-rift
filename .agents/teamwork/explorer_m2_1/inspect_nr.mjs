import assert from 'assert';

global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.MutationObserver = class { observe() {} disconnect() {} };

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
  getElementById(id) { return makeMockCanvas(480, 270); },
  querySelector() { return { style: {} }; },
  createElement(tag) { return makeMockCanvas(40, 34); }
};
global.fetch = () => Promise.resolve({ ok: true, json: () => ({}) });

await import('../../../assets/index-BoreHQCk.js');

console.log('=== NR.cfg ===');
console.log(JSON.stringify(global.NR.cfg, null, 2));

console.log('=== NR.levels keys ===');
console.log(Object.keys(global.NR.levels));

console.log('=== NR.levels.AREAS ===');
console.log(JSON.stringify(global.NR.levels.AREAS, null, 2));

console.log('=== World prototype methods & properties ===');
console.log(Object.getOwnPropertyNames(global.NR.levels.World.prototype));

// Check how generate / build / init works for World
console.log('NR.levels.T:', global.NR.levels.T);
console.log('NR.levels.count:', global.NR.levels.count);

console.log('\n=== World constructor & draw source snippets ===');
console.log('World toString:', global.NR.levels.World.toString().slice(0, 500));
console.log('World.prototype.draw toString:', global.NR.levels.World.prototype.draw.toString());
console.log('World.prototype.drawBg toString:', global.NR.levels.World.prototype.drawBg.toString());
console.log('World.prototype.drawDeco toString:', global.NR.levels.World.prototype.drawDeco.toString());

console.log('Testing custom Area 4 and Area 5 addition to NR.levels.AREAS:');

global.NR.levels.AREAS.push({
  name: "ANCIENT CRYPT",
  short: "CRYPT",
  full: "AREA 4: ANCIENT CRYPT & SANDSTONE DUNGEONS",
  theme: 3,
  music: "crypt",
  tier: 4,
  stages: 3,
  sub: "SARCOPHAGI, DUNGEON SPIKES, AND ANCIENT GUARDIANS",
  pool: ["skeleton", "crawler", "heavy", "drone"]
});

global.NR.levels.AREAS.push({
  name: "CLEANCITY OUTPOST",
  short: "OUTPOST",
  full: "HUB: CLEANCITY OUTPOST",
  theme: 4,
  music: "city",
  tier: 1,
  stages: 1,
  sub: "SAFE HAVEN, MARKET OUTPOST, AND ANCIENT TECH BAZAAR",
  pool: []
});

global.NR.levels.count = global.NR.levels.AREAS.length;

console.log('New AREAS count:', global.NR.levels.count);
const cryptWorld = new global.NR.levels.World(120, 22, 3, 1);
console.log('cryptWorld created successfully:', {
  cols: cryptWorld.cols,
  rows: cryptWorld.rows,
  area: cryptWorld.area,
  theme: cryptWorld.theme,
  pw: cryptWorld.pw,
  ph: cryptWorld.ph
});

// Set some tiles
cryptWorld.set(10, 15, 2); // top
cryptWorld.set(10, 16, 1); // mid
cryptWorld.set(12, 12, 3); // plat
cryptWorld.set(15, 15, 4); // spike
cryptWorld.set(16, 16, 5); // liquid

console.log('solid at (10, 15):', cryptWorld.solid(10, 15)); // true
console.log('solid at (10, 16):', cryptWorld.solid(10, 16)); // true
console.log('platAt at (12*16, 12*16):', cryptWorld.platAt(12*16, 12*16)); // true
console.log('hazard at (15*16, 15*16, 16, 16):', cryptWorld.hazard(15*16, 15*16, 16, 16)); // 4 (spike)
console.log('hazard at (16*16, 16*16, 16, 16):', cryptWorld.hazard(16*16, 16*16, 16, 16)); // 5 (liquid)

process.exit(0);



