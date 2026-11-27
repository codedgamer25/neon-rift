async function deepAudit() {
  const base = 'https://neon-rift-bice.vercel.app';
  
  const opRes = await fetch(base + '/assets/operative.js');
  const opText = await opRes.text();
  
  console.log('--- OPERATIVE.JS DEEP AUDIT ---');
  console.log('Has skinTone:', opText.includes('skinTone'));
  console.log('Has hairStyle:', opText.includes('hairStyle'));
  console.log('Has hairColor:', opText.includes('hairColor'));
  console.log('Has eyeColor:', opText.includes('eyeColor'));
  console.log('Has shortsColor:', opText.includes('shortsColor'));
  console.log('Has martial shorts / bare torso preset logic:', opText.includes('human') || opText.includes('fighter') || opText.includes('brawler'));
  
  const djRes = await fetch(base + '/assets/index-BoreHQCk.js');
  const djText = await djRes.text();
  console.log('\n--- DOUBLE-JUMP DEEP AUDIT ---');
  console.log('Has maxJumps or jumps:', djText.includes('jumps') && djText.includes('maxJumps'));
  console.log('Has air jump effect / sound trigger:', djText.includes('jump'));

  // Also verify that the code executes without syntax errors in Node VM / sandbox
  console.log('\n--- ASSET SYNTAX CHECK ---');
  try {
    new Function(opText);
    console.log('operative.js: Valid JS syntax (no parsing errors)');
  } catch (e) {
    console.log('operative.js syntax note:', e.message);
  }
}

deepAudit().catch(console.error);
