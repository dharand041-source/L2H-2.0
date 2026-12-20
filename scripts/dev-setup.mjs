import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const checkOnly = process.argv.includes('--check');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

console.log('============================================================');
console.log('LEARN-2-HIRE 2.0 — DEVELOPMENT ENVIRONMENT CHECK & STARTUP');
console.log('============================================================');

// 1. Node.js version check (>= 20)
const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor < 20) {
  console.error(`✖ Node.js >= 20 is required (found v${process.versions.node}).`);
  process.exit(1);
}
console.log(`✔ Node.js v${process.versions.node}`);

// 2. Python check
const pyRes = spawnSync('python', ['--version'], { encoding: 'utf8', shell: isWin });
if (pyRes.status !== 0) {
  console.error('✖ Python 3.10+ was not found on PATH.');
  process.exit(1);
}
console.log(`✔ ${(pyRes.stdout || pyRes.stderr).trim()}`);

// 3. Dependencies check
const nodeModulesDir = path.resolve(process.cwd(), 'node_modules');
if (!fs.existsSync(nodeModulesDir)) {
  console.error('✖ node_modules is missing. Run: npm install');
  process.exit(1);
}
console.log('✔ node_modules present');

// 4. Environment files (never overwrite existing files)
const webEnvLocal = path.resolve(process.cwd(), 'apps/web/.env.local');
const rootEnvExample = path.resolve(process.cwd(), '.env.example');
if (!fs.existsSync(webEnvLocal)) {
  console.warn(
    `! apps/web/.env.local not found. Copy keys from ${path.basename(rootEnvExample)} and add NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY before signing in.`
  );
} else {
  console.log('✔ apps/web/.env.local detected');
}

if (checkOnly) {
  console.log('✔ Setup check passed. Start dev servers with: npm run dev:all (or npm run start:dev)');
  process.exit(0);
}

console.log('\nStarting Next.js frontend + FastAPI backend (npm run dev:all)...');
console.log('  Frontend: http://localhost:3000/en');
console.log('  Backend:  http://127.0.0.1:8000/health\n');
const devRes = spawnSync(npmCmd, ['run', 'dev:all'], {
  stdio: 'inherit',
  shell: isWin,
  env: process.env,
});
process.exit(devRes.status ?? 0);
