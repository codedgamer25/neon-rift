# Test Infrastructure, Double-Jump & Customizer Verification, and Vercel Deployment Strategy

## 1. Observation

### 1.1 `package.json` Scripts & Execution Model
- **File path**: `c:\Users\HP\Downloads\neon-rift\package.json`
- Lines 6–17:
```json
  "scripts": {
    "start": "node server.js",
    "test": "node test_server.js && node test_operative.mjs && node test_bosses_and_pvp.mjs && node test_martial_arts.mjs && node test_mastery.mjs && node test_dojo_pvp_modes.mjs && node test_guard_fighters.mjs && node test_anatomy.mjs",
    "test:server": "node test_server.js",
    "test:operative": "node test_operative.mjs",
    "test:bosses": "node test_bosses_and_pvp.mjs",
    "test:martial": "node test_martial_arts.mjs",
    "test:mastery": "node test_mastery.mjs",
    "test:dojo": "node test_dojo_pvp_modes.mjs",
    "test:guard": "node test_guard_fighters.mjs",
    "test:anatomy": "node test_anatomy.mjs"
  }
```
- **Direct observation**: There is no external test runner framework (e.g., Jest, Mocha, Vitest). All tests are pure Node.js CommonJS/ES Module scripts executed sequentially via `&&`. If any script exits with non-zero code, execution halts immediately with failure.
- Command run: `npm test`
- Result: Ran all 8 test files in ~14 seconds, exiting cleanly with exit code `0`.

### 1.2 Inspection of Existing Test Suites & Mocking Architecture
Inspection of the 8 current test files revealed a unified in-memory browser simulation pattern:
1. **`test_server.js`** (CommonJS, Node `http` & `ws`):
   - Starts local server on `process.env.PORT = '3001'`.
   - Tests `GET /health`, Quick Match matchmaking, state sync & action relays, disconnection, custom room create/join, and mode queues (ranked vs casual).
2. **Browser/DOM/Canvas Mock Pattern** (used across all 7 `.mjs` test files: `test_operative.mjs`, `test_bosses_and_pvp.mjs`, `test_martial_arts.mjs`, `test_mastery.mjs`, `test_dojo_pvp_modes.mjs`, `test_guard_fighters.mjs`, `test_anatomy.mjs`):
   - **Global window setup**:
     ```javascript
     global.window = global;
     global.window.addEventListener = () => {};
     global.window.removeEventListener = () => {};
     global.window.matchMedia = () => ({ matches: false, addEventListener() {} });
     global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
     global.cancelAnimationFrame = (id) => clearTimeout(id);
     ```
   - **LocalStorage mock**:
     ```javascript
     global.localStorage = {
       store: {},
       getItem(k) { return this.store[k] || null; },
       setItem(k, v) { this.store[k] = String(v); },
       removeItem(k) { delete this.store[k]; },
       clear() { this.store = {}; }
     };
     ```
   - **Canvas 2D Context Mock**:
     ```javascript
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
         addEventListener() {}, removeEventListener() {},
         getBoundingClientRect() { return { left: 0, top: 0, width: w, height: h }; },
         width: w, height: h, style: {}
       };
     }
     ```
   - **Document Mock**:
     ```javascript
     global.document = {
       readyState: 'complete',
       addEventListener() {}, querySelectorAll() { return []; },
       getElementById(id) { if (id === 'game') return makeMockCanvas(480, 270); return { style: {} }; },
       querySelector() { return { style: {} }; },
       createElement(tag) { if (tag === 'canvas') return makeMockCanvas(40, 34); return { style: {} }; }
     };
     ```
   - **WebSocket Mock**:
     ```javascript
     class MockWebSocket {
       constructor(url) { this.url = url; this.readyState = 1; this.sentMessages = []; }
       send(msg) { this.sentMessages.push(JSON.parse(msg)); }
       close() { this.readyState = 3; }
     }
     global.WebSocket = MockWebSocket;
     global.WebSocket.OPEN = 1;
     ```
   - **Module Dynamic Imports**:
     Imported in strict dependency sequence via `await import('./assets/...')`:
     1. `./assets/index-BoreHQCk.js` (Engine, sets `window.NR`)
     2. `./assets/operative.js` (`NR.custom`, `NR.Player` wrapper)
     3. `./assets/martial-arts.js` (Fighting styles, combos)
     4. `./assets/mastery.js` (Mastery ranks, input buffer)
     5. `./assets/guard.js` (Guard, parry, posture)
     6. `./assets/fighters.js` (AI enemy fighters)
     7. `./assets/anatomy.js` (Biomechanical reactions)
     8. `./assets/dojo.js` (Training dojo arena)
     9. `./assets/bosses.js` (Bosses)
     10. `./assets/pvp-arena.js` (PvP arena duel loop)

### 1.3 Player Jump Physics & Mechanics in Codebase
- **File**: `assets/index-BoreHQCk.js`
- Lines 5707–5709:
  ```javascript
  r = 0.56,  // gravity
  i = -8.7,  // jump vertical impulse (vy)
  ```
- Lines 6086–6106 (Jump input processing in `m.prototype.update`):
  ```javascript
  e.input.hit(`jump`) && (this.buf = 8),
  this.buf > 0 && this.buf--,
  this.coyote > 0 && this.coyote--,
  this.buf > 0 &&
    (this.onGround || this.coyote > 0) &&
    this.dodgeT <= 0 &&
    ((this.vy = i),
    (this.buf = 0),
    (this.coyote = 0),
    (this.onGround = !1),
    e.audio.play(`jump`),
    e.fx.dir(this.x + this.w / 2, this.y + this.h, Math.PI / 2, 1.3, 6, n.cyD, 1.6, 12)),
  !e.input.down(`jump`) && this.vy < -3.2 && (this.vy = -3.2),
  ```
- Lines 6308–6310 (Landing):
  ```javascript
  m.prototype.land = function (t) {
    ((this.onGround = !0), (this.coyote = 0), ...
  ```
- Observations on jump behavior:
  - When `this.onGround` is `false` and `this.coyote <= 0`, any jump input (`buf > 0`) is currently completely ignored.
  - Double jump is not yet implemented in `Player.prototype.update` or in `hookPlayer()`.
  - Jump state does not yet track `jumpCount` / `canDoubleJump` / `airJumps`.

### 1.4 Operative Customizer & Reference Character
- **Reference Image**: `C:/Users/HP/.gemini/antigravity/brain/9a719cdd-56ff-434c-ae74-8975ced8cd1f/.user_uploaded/media_1793343407038_93b8521a.png`
  - Dimensions: 384x384 RGBA PNG.
  - Dominant colors: `#e4b467` / `#e6b568` (warm peach skin), `#b37b52` / `#7a4b2a` (brown martial shorts & dark hair), green eye accent.
- **File**: `assets/operative.js`
  - Lines 34–35:
    ```javascript
    const SUIT_STYLES = ['ninja', 'operative', 'exo', 'ronin'];
    const VISOR_STYLES = ['visor', 'oni', 'goggles', 'hood', 'cyber_eye'];
    ```
  - Lines 346–413: `customModel` schema, validation, `save()`, `load()`, stat distribution (sum = 10).
  - Lines 468–508: `rebake()` renders all animation poses using `paint.bake(40, 34, ...)` into `NR.art.player`.
  - Lines 515–530: `renderCustomOperativePose(ctx, pose, custom, theme)`.
  - Lines 1872–1888: Operative menu rows configuration.

### 1.5 Vercel Deployment Configuration
- **File**: `vercel.json`
  ```json
  {
    "headers": [
      {
        "source": "/assets/(.*)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      }
    ]
  }
  ```
- **File**: `.vercel/project.json`
  ```json
  {
    "projectId": "prj_73LgqNcK1ku9EQwWivaBvVamoyqz",
    "orgId": "team_KKZAInXnBdWV5lKp3Al46PKn",
    "projectName": "neon-rift",
    "settings": {
      "framework": null,
      "devCommand": null,
      "installCommand": null,
      "buildCommand": null,
      "outputDirectory": null,
      "rootDirectory": null,
      "directoryListing": false,
      "nodeVersion": "24.x"
    }
  }
  ```
- Vercel CLI Authentication check:
  - Command: `npx vercel whoami`
  - Output: `Vercel CLI 65.8.0 (Node.js 24.22.1)`, `oshevirerukevwe7-7530` (authenticated).
- Production URL:
  - `https://neon-rift-bice.vercel.app` was fetched via `read_url_content` and verified to serve `index.html` referencing scripts in `./assets/`.
  - Running `npx vercel --prod --yes` is non-interactive and directly updates the production deployment.

---

## 2. Logic Chain

1. **Test Infrastructure Alignment**:
   - Because `package.json` uses `node <file> && node <file>` for `npm test`, adding new tests requires either extending existing test files or creating new standalone test files and registering them in `package.json`.
   - Creating two modular test files (`test_double_jump.mjs` and `test_operative_customizer.mjs`) keeps test boundaries clean, matches the established architecture of `test_martial_arts.mjs` and `test_dojo_pvp_modes.mjs`, and prevents bloated monolithic test scripts.

2. **Double-Jump State Machine Verification**:
   - To satisfy Requirement R2 and R3, the player jump state machine requires:
     - State 0: Grounded (`onGround === true`). Jumps remaining = 2 (or `jumpCount = 0`).
     - State 1: Primary Jump (`onGround === false`, `vy = -8.7`). Jumps remaining = 1 (`jumpCount = 1`).
     - State 2: Double Jump (`onGround === false`, mid-air input triggers second upward impulse `vy = -8.7`). Jumps remaining = 0 (`jumpCount = 2`).
     - State 3: Exhausted (`onGround === false`, `jumpCount >= 2`). Subsequent jump inputs are ignored; gravity accelerates player downward.
     - State 0 Reset: Landing on solid ground or platform resets `onGround = true` and `jumpCount = 0`.
   - The test must verify this exact sequence deterministically across frames, testing that:
     1. Grounded jump sets `vy = -8.7`, `jumpCount = 1`.
     2. Mid-air jump sets `vy = -8.7`, `jumpCount = 2`.
     3. 3rd jump input while airborne fails to alter trajectory.
     4. `player.land()` resets the state.
     5. Subsequent jumps repeat the cycle cleanly.
     6. Double jump operates identically when `player.isPvP = true` (PvP mode) and `player.isDojo = true` (Dojo mode).

3. **Operative Customizer Human Fighter Verification**:
   - To satisfy Requirement R1 and R3, the operative customizer must support:
     - Preset matching reference: bare torso, brown martial shorts, tousled/spiky dark-brown hair, green eyes, warm peach skin (`#e4b467`).
     - Granular customization fields: `skinTone`, `hairStyle`, `hairColor`, `eyeColor`, `shortsColor`.
     - Live preview: `custom.rebake()` and operative screen `draw()` must execute without errors.
     - Storage persistence: `custom.save()` writes to `localStorage['neonrift.v1.custom']`, `custom.load()` reads and validates back without data corruption.
     - Existing presets/suits (`ninja`, `operative`, `exo`, `ronin`) must remain valid with 0 regressions.
   - The test suite must assert all 6 aspects explicitly.

4. **Vercel Deployment Verification**:
   - Deployment configuration is static root hosting (`framework: null`, `outputDirectory: null`).
   - Project is already linked (`projectId: prj_73LgqNcK1ku9EQwWivaBvVamoyqz`), CLI is authenticated (`oshevirerukevwe7-7530`).
   - `npx vercel --prod --yes` will build and publish all root files (`index.html`, `assets/*`) without prompts.
   - Verification involves running `npm test` prior to deployment, deploying via `npx vercel --prod --yes`, and asserting HTTP 200 on `https://neon-rift-bice.vercel.app`.

---

## 3. Caveats

1. **No External Test Runner**: Do not attempt to use `jest`, `mocha`, or `vitest` CLI commands. They are not installed in `node_modules`. Node's native runner (`node test_file.mjs`) is the project's standard.
2. **Audio/FX in Headless Tests**: In Node.js, `NR.audio` and `NR.fx` are mocked or stubbed. Test assertions should focus on state variables (`vy`, `jumpCount`, `onGround`, `custom.data`, `localStorage`) and mock execution of `draw()` without throwing.
3. **CRLF vs LF Search**: Ripgrep can occasionally skip files with CRLF on Windows if regex boundaries mismatch. Use direct Node.js inspection or line-slice view when inspecting bundled scripts.
4. **WebSocket in Vercel Production**: Vercel hosts static frontend assets; WebSocket multiplayer matchmaking runs via a dedicated Node server. The static deployment on Vercel contains full single-player, Dojo practice, and Cyber-Bot PvP arena offline modes.

---

## 4. Conclusion & Recommended Implementation Strategy

### Recommended Test Architecture
1. **Create `test_double_jump.mjs`**:
   - Implements Mock DOM/Canvas/Storage environment.
   - Imports `./assets/index-BoreHQCk.js`, `./assets/operative.js`, `./assets/martial-arts.js`, `./assets/dojo.js`, `./assets/pvp-arena.js`.
   - Tests:
     - Grounded initial jump (`vy = -8.7`, `jumpCount = 1`, `onGround = false`).
     - Mid-air double jump execution (`vy = -8.7`, `jumpCount = 2`).
     - Exhausted air jump rejection (3rd jump press does not change velocity).
     - Landing reset (`player.land()` resets `jumpCount = 0`, `onGround = true`).
     - Ledge drop / coyote time interaction.
     - Variable jump height (releasing jump early caps `vy` at -3.2).
     - Verification in PvP Arena context (`isPvP = true`).
     - Verification in Dojo Practice context (`isDojo = true`).
2. **Create `test_operative_customizer.mjs`**:
   - Tests:
     - Human martial fighter preset presence and reference defaults.
     - Granular customization mutation for all 5 traits:
       - `skinTone` (peach `#e4b467`, tan `#c68b59`, dark `#6e4428`, fair `#fcd8b8`)
       - `hairStyle` (`spiky`, `tousled`, `buzz`, `topknot`)
       - `hairColor` (dark brown `#3a2010`, black `#101010`, blonde `#d4a34b`, cyan `#00f0ff`)
       - `eyeColor` (green `#00ff88`, cyan `#00f0ff`, amber `#ffbe00`, red `#ff2a4b`)
       - `shortsColor` (brown `#7a4b2a`, black `#181820`, crimson `#8b1e2b`, white `#e0e0e0`)
     - Validation: bounds enforcement, point pool (10 total), fallback to safe defaults.
     - Persistence: `save()` to `localStorage` and `load()` round-trip data fidelity.
     - Procedural sprite rebake and operative screen preview rendering.
     - Non-regression: existing default presets (`ninja`, `operative`, `exo`, `ronin`) retain functionality.
3. **Update `package.json`**:
   - Add `"test:double_jump": "node test_double_jump.mjs"`
   - Add `"test:customizer": "node test_operative_customizer.mjs"`
   - Update `"test"` script:
     ```json
     "test": "node test_server.js && node test_operative.mjs && node test_double_jump.mjs && node test_operative_customizer.mjs && node test_bosses_and_pvp.mjs && node test_martial_arts.mjs && node test_mastery.mjs && node test_dojo_pvp_modes.mjs && node test_guard_fighters.mjs && node test_anatomy.mjs"
     ```
4. **Vercel Production Deployment**:
   - Command: `npx vercel --prod --yes`
   - Verified ready, pre-authenticated, and linked to `https://neon-rift-bice.vercel.app`.

---

## 5. Verification Method

To independently verify the test and deployment findings:

1. **Verify Existing Suites**:
   ```powershell
   npm test
   ```
   *Expected outcome*: Exits code 0 with all test suites passing.

2. **Verify Vercel CLI Authentication & Linking**:
   ```powershell
   npx vercel whoami
   ```
   *Expected output*: `oshevirerukevwe7-7530`.

3. **Verify Project Settings**:
   ```powershell
   cat .vercel/project.json
   ```
   *Expected output*: Contains `projectId: "prj_73LgqNcK1ku9EQwWivaBvVamoyqz"`.

4. **Verify Live Production Deployment**:
   ```powershell
   curl -I https://neon-rift-bice.vercel.app
   ```
   *Expected output*: HTTP 200 OK.
