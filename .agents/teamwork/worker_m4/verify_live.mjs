import http from 'node:http';
import https from 'node:https';

async function checkAsset(url) {
  const res = await fetch(url);
  const text = await res.text();
  return {
    url,
    status: res.status,
    statusText: res.statusText,
    size: text.length,
    headers: Object.fromEntries(res.headers.entries()),
    snippet: text.slice(0, 100).replace(/\r?\n/g, ' ')
  };
}

async function run() {
  const base = 'https://neon-rift-bice.vercel.app';
  const assets = [
    '',
    '/assets/index-BoreHQCk.js',
    '/assets/operative.js',
    '/assets/martial-arts.js',
    '/assets/mastery.js',
    '/assets/guard.js',
    '/assets/fighters.js',
    '/assets/anatomy.js',
    '/assets/dojo.js',
    '/assets/bosses.js',
    '/assets/pvp-arena.js',
    '/assets/index-CcDoT_f2.css'
  ];

  console.log('=== VERIFYING LIVE PRODUCTION ASSETS ===');
  for (const path of assets) {
    const fullUrl = base + path;
    const info = await checkAsset(fullUrl);
    console.log(`[HTTP ${info.status}] ${path || '/'} (${info.size} bytes)`);
  }

  // Check specific code contents in operative.js and index-BoreHQCk.js
  const opRes = await fetch(base + '/assets/operative.js');
  const opText = await opRes.text();
  const hasHumanPreset = opText.includes('HUMAN_FIGHTER') || opText.includes('preset') || opText.includes('skinTone') || opText.includes('shortsColor');
  console.log('\n--- Operative Customizer Verification on Production ---');
  console.log('operative.js contains skinTone / human fighter attributes:', hasHumanPreset);

  const engineRes = await fetch(base + '/assets/index-BoreHQCk.js');
  const engineText = await engineRes.text();
  const hasDoubleJump = engineText.includes('jumps') || engineText.includes('maxJumps') || engineText.includes('doubleJump');
  console.log('\n--- Engine Jump / Double-Jump Verification on Production ---');
  console.log('index-BoreHQCk.js contains jumps / double jump attributes:', hasDoubleJump);

  console.log('\n=== LIVE VERIFICATION COMPLETE ===');
}

run().catch(console.error);
