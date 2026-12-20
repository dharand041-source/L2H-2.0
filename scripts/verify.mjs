import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const CHECKS = [
  { id: 'DEP', label: 'Dependency & environment verification', cmd: npmCmd, args: ['run', 'setup'] },
  { id: 'TS', label: 'TypeScript compilation (all workspaces)', cmd: npmCmd, args: ['run', 'typecheck'] },
  { id: 'LINT', label: 'ESLint code quality', cmd: npmCmd, args: ['run', 'lint'] },
  { id: 'R5_I18N', label: 'R5 Translation completeness (en, te, hi)', cmd: npmCmd, args: ['run', 'validate:i18n'] },
  { id: 'DDL', label: 'Database DDL & RLS integrity (39 tables)', cmd: npmCmd, args: ['run', 'test', '--workspace=packages/database'] },
  { id: 'R2_EVAL', label: 'R2 50-pair accuracy evaluation (>= 80%)', cmd: npmCmd, args: ['run', 'evaluate'] },
  { id: 'NFR_BENCH', label: 'NFR 200-job benchmark (< 2.00s)', cmd: npmCmd, args: ['run', 'benchmark'] },
  { id: 'FE_UNIT', label: 'Frontend Vitest unit & component suite', cmd: npmCmd, args: ['run', 'test:unit'] },
  { id: 'BE_COV', label: 'Backend pytest suite + >= 60% coverage', cmd: npmCmd, args: ['run', 'test:coverage'] },
  { id: 'E2E', label: 'Playwright end-to-end user journey', cmd: npmCmd, args: ['run', 'test:e2e'] },
  { id: 'BUILD', label: 'Next.js production build', cmd: npmCmd, args: ['run', 'build'] },
];

console.log('\n==========================================');
console.log(' LEARN-2-HIRE PHASE 2 VERIFICATION');
console.log('==========================================\n');

const report = [];
let failed = false;

for (const chk of CHECKS) {
  const t0 = Date.now();
  const res = spawnSync(chk.cmd, chk.args, { stdio: 'inherit', shell: isWin, env: process.env });
  const sec = Number(((Date.now() - t0) / 1000).toFixed(2));
  const ok = (res.status ?? 1) === 0;
  report.push({ id: chk.id, label: chk.label, status: ok ? 'PASS' : 'FAIL', duration_sec: sec });
  if (!ok) {
    failed = true;
    break;
  }
}

fs.mkdirSync(path.resolve('reports'), { recursive: true });
fs.writeFileSync(
  path.resolve('reports/test-results.json'),
  JSON.stringify({ generated_at: new Date().toISOString(), passed: !failed, checks: report }, null, 2),
  'utf8'
);

console.log('\n==========================================');
console.log(' PHASE 2 VERIFICATION SUMMARY');
console.log('==========================================');
for (const r of report) {
  console.log(`[${r.status}] ${r.label} (${r.duration_sec}s)`);
}
console.log('==========================================\n');

if (failed) {
  process.exit(1);
}
