import fs from 'fs';

console.log('Now (seconds):', Math.floor(Date.now() / 1000));

function checkToken(filePath) {
  if (!fs.existsSync(filePath)) {
    console.log(filePath, 'does not exist');
    return;
  }
  const content = fs.readFileSync(filePath, 'utf8');
  const m = content.match(/VERCEL_OIDC_TOKEN="([^"]+)"/);
  if (!m) {
    console.log(filePath, 'no VERCEL_OIDC_TOKEN found');
    return;
  }
  try {
    const parts = m[1].split('.');
    const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
    const now = Math.floor(Date.now() / 1000);
    console.log(filePath, 'exp:', payload.exp, 'iat:', payload.iat, 'Valid:', payload.exp > now, 'Remaining seconds:', payload.exp - now);
    console.log(filePath, 'payload:', { sub: payload.sub, project: payload.project, plan: payload.plan });
  } catch (err) {
    console.error(filePath, 'Error parsing token:', err.message);
  }
}

checkToken('.env.local');
checkToken('.vercel/.env.production.local');
