import { spawnSync } from 'node:child_process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

const STAGES = [
  { name: '1. TypeScript Type Checking', cmd: npmCmd, args: ['run', 'typecheck'] },
  { name: '2. ESLint Code Quality', cmd: npmCmd, args: ['run', 'lint'] },
  { name: '3. Translation Completeness Validation', cmd: npmCmd, args: ['run', 'validate:i18n'] },
  { name: '4. Database DDL & Workspace Tests', cmd: npmCmd, args: ['run', 'test', '--workspace=packages/database'] },
  { name: '5a. Custom Script: Phase 0 Gate', cmd: npmCmd, args: ['run', 'test:phase0'] },
  { name: '5b. Custom Script: Universal Question Engine', cmd: npmCmd, args: ['run', 'test:universal'] },
  { name: '5c. Custom Script: Role Practice Arena', cmd: npmCmd, args: ['run', 'test:practice'] },
  { name: '5d. Custom Script: Roadmap Engine', cmd: npmCmd, args: ['run', 'test:roadmap'] },
  { name: '5e. Custom Script: Master L2H Engine', cmd: npmCmd, args: ['run', 'test:master'] },
  { name: '5f. Custom Script: Platform Enhancements', cmd: npxCmd, args: ['tsx', 'scripts/test-platform-enhancements.ts'] },
  { name: '6. Frontend Unit & Component Tests (Vitest)', cmd: npmCmd, args: ['run', 'test:unit'] },
  { name: '7. FastAPI Backend Tests (pytest)', cmd: npmCmd, args: ['run', 'test:api'] },
  { name: '8. Playwright End-to-End Tests', cmd: npmCmd, args: ['run', 'test:e2e'] },
  { name: '9. Next.js Production Build', cmd: npmCmd, args: ['run', 'build'] },
];

const results = [];
let overallFailed = false;

console.log('\n============================================================');
console.log('LEARN-2-HIRE 2.0 — FULL AUTOMATED TEST PIPELINE (test:all)');
console.log('============================================================\n');

for (const stage of STAGES) {
  const startedAt = Date.now();
  console.log(`\n>>> [STAGE] ${stage.name}`);
  console.log(`    Command: ${stage.cmd} ${stage.args.join(' ')}`);

  const res = spawnSync(stage.cmd, stage.args, {
    stdio: 'inherit',
    shell: isWin,
    env: process.env,
  });

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
  const exitCode = res.status ?? 1;

  if (exitCode !== 0) {
    results.push({ name: stage.name, status: 'FAILED', elapsedSec, exitCode });
    overallFailed = true;
    console.error(`\n✖ [FAILED] ${stage.name} (exit code ${exitCode}, ${elapsedSec}s)`);
    break;
  }

  results.push({ name: stage.name, status: 'PASSED', elapsedSec, exitCode: 0 });
  console.log(`✔ [PASSED] ${stage.name} (${elapsedSec}s)`);
}

console.log('\n============================================================');
console.log('TEST PIPELINE SUMMARY');
console.log('============================================================');
for (const r of results) {
  console.log(`  ${r.status.padEnd(6)} | ${r.elapsedSec.padStart(6)}s | ${r.name}`);
}
console.log('============================================================\n');

if (overallFailed) {
  process.exit(1);
}
