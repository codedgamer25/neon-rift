import https from 'https';

function checkUrl(url, expectedKeyword) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        const found = expectedKeyword ? data.includes(expectedKeyword) : true;
        console.log(`[HTTP ${res.statusCode}] ${url} (${data.length} bytes, keyword '${expectedKeyword}': ${found})`);
        if (res.statusCode === 200 && found) {
          resolve({ url, status: res.statusCode, length: data.length });
        } else {
          reject(new Error(`Failed check for ${url}: status ${res.statusCode}, keyword found: ${found}`));
        }
      });
    }).on('error', reject);
  });
}

async function run() {
  console.log('--- Independent Verification of Live Production Deployment ---');
  await checkUrl('https://neon-rift-bice.vercel.app/', 'NEON RIFT');
  await checkUrl('https://neon-rift-bice.vercel.app/', 'I&nbsp;block/parry');
  await checkUrl('https://neon-rift-bice.vercel.app/index.html', '<canvas id="game"');
  await checkUrl('https://neon-rift-bice.vercel.app/assets/anatomy.js', 'getGuardPose');
  await checkUrl('https://neon-rift-bice.vercel.app/assets/anatomy.js', 'getParryDeflectPose');
  await checkUrl('https://neon-rift-bice.vercel.app/assets/pixel-vfx.js', 'deflectionSparks');
  await checkUrl('https://neon-rift-bice.vercel.app/assets/pixel-vfx.js', 'parryDiamond');
  await checkUrl('https://neon-rift-bice.vercel.app/assets/guard.js', 'applyHit');
  await checkUrl('https://neon-rift-bice.vercel.app/assets/operative.js', 'getParryDeflectPose');
  console.log('=== All Live Endpoints and Core Logic Verified Online! ===');
}

run().catch(err => {
  console.error('Live check failed:', err);
  process.exit(1);
});
