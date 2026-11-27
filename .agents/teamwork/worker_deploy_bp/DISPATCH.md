# Deployment Worker Dispatch: Production Release

## Working Directory
`c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_deploy_bp\`

## Tasks
1. Pre-flight Verification:
   - Run `npm test` and verify that all 12 test suites pass with exit code 0.
2. Production Deployment:
   - Run `npx vercel --prod --yes` to deploy the latest build containing the procedural block & parry animations and combat pixel VFX.
   - Capture the deployment URL and deployment ID from the Vercel CLI output.
3. Live Verification:
   - Perform an automated HTTP GET check against the production deployment URL (e.g. `https://neon-rift-bice.vercel.app`).
   - Verify HTTP status 200 OK.
   - Verify that the served HTML and referenced asset scripts (like `assets/pixel-vfx.js`, `assets/guard.js`, `assets/anatomy.js`, `assets/operative.js`) are accessible.
4. Report:
   - Write `handoff.md` in your working directory.
   - Send completion message to orchestrator via `send_message`.

## 2026-10-30T12:51:51Z
You are the Deployment Worker for Milestone M4 (Production Vercel Deployment) in Neon-Rift.
Your working directory is: `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_deploy_bp\`
You MUST read:
1. `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md`
2. `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_deploy_bp\DISPATCH.md`

### Your Tasks:
1. Run pre-flight `npm test` verifying 100% exit code 0 across all 12 test suites.
2. Execute production deployment: `npx vercel --prod --yes`
   Capture the exact deployment URL, deployment ID, and output logs.
3. Live Verification:
   Write a small verification script (or use `fetch`/`curl`) to verify that the live production URL (e.g. `https://neon-rift-bice.vercel.app`) responds with HTTP 200 OK and serves index.html and assets properly (`assets/pixel-vfx.js`, `assets/guard.js`, `assets/anatomy.js`, `assets/operative.js`).
4. Write your full handoff report to:
   `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_deploy_bp\handoff.md`
   and notify the orchestrator via `send_message`.
