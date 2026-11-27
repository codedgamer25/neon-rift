# Task Assignment: worker_deploy_m5

## Working Directory
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_deploy_m5\

## Identity
teamwork_worker

## Authoritative Request
c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md

## Scope & Write Ownership
Exclusively owned files:
- `test_live_deployment.mjs`
- `public/` directory synchronization and build output

## Instructions
Execute Milestone M5: Production Vercel Build, Deployment & Live Verification:
1. Ensure `public/` directory contains all latest assets and `public/index.html`.
2. Update `test_live_deployment.mjs` to add endpoint checks for `assets/skeleton.js` and `assets/act-poses.js` (alongside existing endpoints).
3. Execute production deployment to Vercel:
   Run `npx vercel --prod --yes` (or `vercel --prod`).
4. Execute `node test_live_deployment.mjs` validating live endpoints on `https://neon-rift-bice.vercel.app` (and any generated production deployment alias). Confirm 100% HTTP 200 OK.
5. Re-run master test suite `npm test` to ensure 100% passing tests (16 suites).
6. Document live URLs, deployment IDs, and verification results in `c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_deploy_m5\handoff.md`. Send completion message when done.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## 2026-10-31T16:47:22Z
You are worker_deploy_m5 (teamwork_worker).
Your working directory is: c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_deploy_m5\
Read your task dispatch at c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_deploy_m5\DISPATCH.md, the master specification at c:\Users\HP\Downloads\neon-rift\.agents\teamwork\orchestrator\PROJECT.md, and the authoritative user request at c:\Users\HP\Downloads\neon-rift\.agents\teamwork\ORIGINAL_REQUEST.md.

Scope & Write Ownership:
- test_live_deployment.mjs
- public/ assets build verification and Vercel production deployment

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Key Deliverables:
1. Verify public/ directory contains latest public/index.html and public/assets/ (including skeleton.js and act-poses.js).
2. Update test_live_deployment.mjs to add endpoints for assets/skeleton.js and assets/act-poses.js.
3. Deploy cleanly to Vercel production (e.g. npx vercel --prod --yes).
4. Run node test_live_deployment.mjs to verify live deployment https://neon-rift-bice.vercel.app passes 100% (HTTP 200 OK on all endpoints).
5. Run npm test to verify all 16 test suites pass cleanly.
6. Write completion report to c:\Users\HP\Downloads\neon-rift\.agents\teamwork\worker_deploy_m5\handoff.md. Send a completion message when done.
