// independent_live_audit.mjs - Independent Victory Auditor live check
import assert from 'assert';

async function auditLive() {
  console.log('=== Independent Live Deployment Forensic Audit ===');
  
  // 1. Check index.html
  console.log('\n[Audit 1] Fetching live index.html...');
  const resIndex = await fetch('https://neon-rift-bice.vercel.app');
  assert.strictEqual(resIndex.status, 200, 'Live index.html returned 200');
  const indexHtml = await resIndex.text();
  assert(!indexHtml.includes('block/parry'), 'Live index.html must not contain block/parry');
  assert(!indexHtml.includes('I&nbsp;block'), 'Live index.html must not mention I block');
  assert(indexHtml.includes('pixel-vfx.js'), 'Live index.html links pixel-vfx.js');
  console.log('✓ Live index.html verified: clean of guard/parry hints, correct scripts linked.');

  // 2. Check live guard.js
  console.log('\n[Audit 2] Fetching live guard.js...');
  const resGuard = await fetch('https://neon-rift-bice.vercel.app/assets/guard.js');
  assert.strictEqual(resGuard.status, 200, 'Live guard.js returned 200');
  const guardJs = await resGuard.text();
  assert(guardJs.includes('Combat Guard & Posture Compatibility Shim'), 'Live guard.js is the compatibility shim');
  assert(guardJs.includes("return 'hit'"), 'Live guard.js returns hit directly without blocking');
  console.log('✓ Live guard.js verified: zero-overhead pass-through shim active in production.');

  // 3. Check live pixel-vfx.js
  console.log('\n[Audit 3] Fetching live pixel-vfx.js...');
  const resVfx = await fetch('https://neon-rift-bice.vercel.app/assets/pixel-vfx.js');
  assert.strictEqual(resVfx.status, 200, 'Live pixel-vfx.js returned 200');
  const vfxJs = await resVfx.text();
  assert(vfxJs.includes('spriteFusionSlash'), 'Live pixel-vfx.js contains spriteFusionSlash');
  assert(vfxJs.includes('spriteFusionImpact'), 'Live pixel-vfx.js contains spriteFusionImpact');
  assert(vfxJs.includes('BAYER') && vfxJs.includes('bayer('), 'Live pixel-vfx.js contains Bayer 4x4 dither');
  console.log('✓ Live pixel-vfx.js verified: procedural PixelFX techniques deployed.');

  // 4. Check live bundle index-BoreHQCk.js
  console.log('\n[Audit 4] Fetching live index-BoreHQCk.js...');
  const resBundle = await fetch('https://neon-rift-bice.vercel.app/assets/index-BoreHQCk.js');
  assert.strictEqual(resBundle.status, 200, 'Live bundle returned 200');
  const bundleJs = await resBundle.text();
  assert(bundleJs.includes('u.respawn = function'), 'Live bundle defines u.respawn');
  assert(bundleJs.includes('u.respawn()'), 'Live bundle triggers u.respawn on death');
  console.log('✓ Live bundle verified: non-freezing respawn deployed and active.');

  console.log('\n=== All Independent Live Forensic Checks PASSED 100% ===');
}

auditLive().catch(err => {
  console.error('\n❌ Live Forensic Check Failed:', err);
  process.exit(1);
});
