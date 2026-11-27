// test_live_deployment.mjs - Production live endpoint and asset verification for Neon-Rift

const TARGET_HOST = process.argv[2] || process.env.TARGET_HOST || 'https://neon-rift-bice.vercel.app';

const endpoints = [
  { url: `${TARGET_HOST}`, name: 'Root Landing Page' },
  {
    url: `${TARGET_HOST}/index.html`,
    name: 'Main HTML Document',
    requiredSnippets: [
      'assets/katana-combat.js',
      'assets/pixel-vfx.js',
      'assets/skeleton.js',
      'assets/act-poses.js',
      'Q/Tab'
    ]
  },
  {
    url: `${TARGET_HOST}/assets/skeleton.js`,
    name: '3D Skeleton Anatomy & 2D Pixel Projection Engine',
    requiredSnippets: [
      'BONE_DEFINITIONS',
      'solveFK',
      'rasterizePose',
      'getSteppedTick'
    ]
  },
  {
    url: `${TARGET_HOST}/assets/act-poses.js`,
    name: 'Declarative Act Pose Lists & Sword Movements',
    requiredSnippets: [
      'dashStrike',
      'swordCombo',
      'groundPound',
      'spin360',
      'evaluatePose'
    ]
  },
  {
    url: `${TARGET_HOST}/assets/pixel-vfx.js`,
    name: 'Pixel VFX Engine',
    requiredSnippets: [
      'floorCracks',
      'dustPuff',
      'groundLightningArc',
      'shockwaveRipple'
    ]
  },
  {
    url: `${TARGET_HOST}/assets/katana-combat.js`,
    name: 'Katana Combat System',
    requiredSnippets: [
      'katana',
      'RAIKIRI',
      'Chidori',
      'Shunshin',
      'Helm Breaker'
    ]
  },
  {
    url: `${TARGET_HOST}/assets/martial-arts.js`,
    name: 'Martial Arts Moveset',
    requiredSnippets: ['katana']
  },
  { url: `${TARGET_HOST}/assets/guard.js`, name: 'Guard System' },
  { url: `${TARGET_HOST}/assets/anatomy.js`, name: 'Anatomy System' },
  { url: `${TARGET_HOST}/assets/operative.js`, name: 'Operative System' },
  { url: `${TARGET_HOST}/assets/fighters.js`, name: 'Fighter Presets' }
];

async function verifyDeployment() {
  console.log('===========================================================');
  console.log(`Verifying Neon-Rift Live Production Deployment: ${TARGET_HOST}`);
  console.log('===========================================================\n');

  let failures = 0;
  let passed = 0;

  for (const ep of endpoints) {
    try {
      const res = await fetch(ep.url, {
        headers: { 'Cache-Control': 'no-cache' }
      });
      const text = await res.text();
      const statusOk = res.status === 200;
      const lengthOk = text.length > 50;

      if (!statusOk) {
        console.error(`✗ [${res.status} ${res.statusText}] ${ep.name}: ${ep.url}`);
        failures++;
        continue;
      }

      if (!lengthOk) {
        console.error(`✗ [BODY TOO SHORT: ${text.length} bytes] ${ep.name}: ${ep.url}`);
        failures++;
        continue;
      }

      // Check required snippets if any
      let missingSnippets = [];
      if (ep.requiredSnippets) {
        for (const snippet of ep.requiredSnippets) {
          if (!text.includes(snippet)) {
            missingSnippets.push(snippet);
          }
        }
      }

      if (missingSnippets.length > 0) {
        console.error(`✗ [MISSING REQUIRED CONTENT] ${ep.name}: ${ep.url}`);
        console.error(`   Missing snippets: ${missingSnippets.join(', ')}`);
        failures++;
        continue;
      }

      console.log(`✓ [200 OK] ${ep.name} (${text.length} bytes, content-type: ${res.headers.get('content-type')})`);
      if (ep.requiredSnippets) {
        console.log(`   Verified snippets: ${ep.requiredSnippets.join(', ')}`);
      }
      passed++;
    } catch (err) {
      console.error(`✗ [NETWORK ERROR] ${ep.name} (${ep.url}):`, err.message);
      failures++;
    }
  }

  console.log('\n-----------------------------------------------------------');
  console.log(`Results: ${passed} passed, ${failures} failed.`);
  console.log('-----------------------------------------------------------');

  if (failures > 0) {
    console.error(`\n[FATAL] Verification failed with ${failures} error(s).`);
    process.exit(1);
  }

  console.log('\n=== All live endpoints verified successfully (100% HTTP 200 OK with content validation) ===');
}

verifyDeployment();
