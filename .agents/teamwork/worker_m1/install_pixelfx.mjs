import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const URL = 'https://raw.githubusercontent.com/patch-gg/pixelfx/main/skills/pixelfx/SKILL.md';
const DEST1 = 'C:\\Users\\HP\\.gemini\\config\\skills\\pixelfx\\SKILL.md';
const DEST2 = 'c:\\Users\\HP\\Downloads\\neon-rift\\.agents\\skills\\pixelfx\\SKILL.md';

async function main() {
  console.log(`Fetching ${URL}...`);
  const res = await fetch(URL);
  if (!res.ok) {
    throw new Error(`Fetch failed: ${res.status} ${res.statusText}`);
  }
  const content = await res.text();
  console.log(`Fetched ${content.length} characters.`);

  // Verify frontmatter
  const hasValidFrontmatter = content.startsWith('---\nname: pixelfx\ndescription: Make pixel art effects') ||
                              content.startsWith('---\r\nname: pixelfx\r\ndescription: Make pixel art effects');
  if (!hasValidFrontmatter) {
    throw new Error(`Unexpected start of file: ${JSON.stringify(content.slice(0, 100))}`);
  }
  console.log('Frontmatter verification: PASSED');

  // Ensure directories exist
  fs.mkdirSync(path.dirname(DEST1), { recursive: true });
  fs.mkdirSync(path.dirname(DEST2), { recursive: true });

  // Write content
  fs.writeFileSync(DEST1, content, 'utf8');
  fs.writeFileSync(DEST2, content, 'utf8');
  console.log(`Wrote ${DEST1}`);
  console.log(`Wrote ${DEST2}`);

  // Verify both
  const c1 = fs.readFileSync(DEST1, 'utf8');
  const c2 = fs.readFileSync(DEST2, 'utf8');

  const h1 = crypto.createHash('sha256').update(c1).digest('hex');
  const h2 = crypto.createHash('sha256').update(c2).digest('hex');
  const hSrc = crypto.createHash('sha256').update(content).digest('hex');

  console.log(`Source SHA256: ${hSrc}`);
  console.log(`Dest1  SHA256: ${h1} (bytes: ${Buffer.byteLength(c1)})`);
  console.log(`Dest2  SHA256: ${h2} (bytes: ${Buffer.byteLength(c2)})`);

  if (h1 !== hSrc || h2 !== hSrc) {
    throw new Error('Hash mismatch after writing!');
  }
  console.log('Verification SUCCESS: Both files exist and match source perfectly.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
