import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROUTES } from '../apps/web/src/lib/routes';
import { executeSqlQuery } from '../apps/web/src/lib/execution/sql-evaluator';
import { executeCodeSafely, inspectCodeSafety } from '../apps/web/src/lib/execution/sandbox-service';
import { COLOR_TOKENS } from '../packages/design-system/src/tokens';

const APP_DIR = path.resolve(process.cwd(), 'apps/web/src/app');

function collectRouteStrings(obj: unknown): string[] {
  const results: string[] = [];
  if (typeof obj === 'string') {
    results.push(obj);
  } else if (typeof obj === 'function') {
    results.push(obj('sample-id'));
  } else if (obj && typeof obj === 'object') {
    for (const val of Object.values(obj)) {
      results.push(...collectRouteStrings(val));
    }
  }
  return results;
}

function routeExistsInAppDir(routePath: string): boolean {
  const clean = routePath.replace(/^\/+/, '');
  if (!clean) {
    return fs.existsSync(path.join(APP_DIR, 'page.tsx'));
  }

  const exactPage = path.join(APP_DIR, clean, 'page.tsx');
  if (fs.existsSync(exactPage)) return true;

  // Check single dynamic segment at leaf (e.g. /app/analytics/skills -> app/analytics/[section]/page.tsx)
  const segments = clean.split('/');
  for (let i = segments.length - 1; i >= 0; i--) {
    const parent = path.join(APP_DIR, ...segments.slice(0, i));
    if (!fs.existsSync(parent)) continue;
    const entries = fs.readdirSync(parent, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory() && entry.name.startsWith('[') && entry.name.endsWith(']')) {
        const rest = segments.slice(i + 1);
        const candidate = path.join(parent, entry.name, ...rest, 'page.tsx');
        if (fs.existsSync(candidate)) return true;
      }
    }
  }
  return false;
}

async function run() {
  console.log('=== LEARN-2-HIRE 2.0 ENHANCEMENT VERIFICATION ===');

  // 1. Design Palette Lock Check
  assert.equal(COLOR_TOKENS.orange, '#E43D12');
  assert.equal(COLOR_TOKENS.rose, '#D6536D');
  assert.equal(COLOR_TOKENS.pink, '#FFA2B6');
  assert.equal(COLOR_TOKENS.yellow, '#EFB11D');
  assert.equal(COLOR_TOKENS.cream, '#EBE9E1');
  assert.equal(COLOR_TOKENS.ink, '#171714');
  assert.equal(COLOR_TOKENS.paper, '#F7F5EF');
  console.log('✓ Mandatory 5+2 Swiss Editorial color tokens intact');

  // 2. Zero 404 Route Registry Coverage
  const allRoutes = collectRouteStrings(ROUTES);
  for (const r of allRoutes) {
    assert.equal(routeExistsInAppDir(r), true, `Missing Next.js page.tsx for ROUTES entry: ${r}`);
  }
  // Ensure dedicated static pages exist for former dynamic catch-all collisions
  const formerCollisions = [
    'app/career/atlas/page.tsx',
    'app/career/recommended/page.tsx',
    'app/career/saved/page.tsx',
    'app/career/compare/page.tsx',
    'app/assessments/technical/page.tsx',
    'app/assessments/aptitude/page.tsx',
    'app/assessments/logical/page.tsx',
    'app/assessments/role/page.tsx',
    'app/assessments/advanced/page.tsx',
    'app/assessments/company/page.tsx',
    'app/assessments/history/page.tsx',
  ];
  for (const rel of formerCollisions) {
    assert.equal(fs.existsSync(path.join(APP_DIR, rel)), true, `Missing dedicated page for ${rel}`);
  }
  console.log(`✓ All ${allRoutes.length} ROUTES entries resolve without 404s or catch-all collisions`);

  // 3. SQL Evaluator Real Query Tests
  const joinRes = executeSqlQuery(
    'SELECT c.full_name, a.company, a.match_score FROM candidates c JOIN applications a ON c.id = a.candidate_id WHERE c.readiness_score >= 85 ORDER BY a.match_score DESC LIMIT 2;'
  );
  assert.equal(joinRes.ok, true);
  assert.equal(joinRes.rowCount, 2);
  assert.equal(joinRes.rows[0].company, 'TCS Digital');

  const blockedSql = executeSqlQuery('DROP TABLE candidates;');
  assert.equal(blockedSql.ok, false);
  console.log('✓ In-memory SQL evaluator executes JOIN/WHERE/ORDER BY/LIMIT and blocks DDL');

  // 4. Server Code Execution Safety Boundary
  const badSafety = inspectCodeSafety("const fs = require('fs');");
  assert.equal(badSafety.isSafe, false);
  const vmRes = await executeCodeSafely({ code: 'const x = 1 + 1;', language: 'javascript' });
  assert.equal(vmRes.status, 'CLIENT_SANDBOX_REQUIRED');
  console.log('✓ Server code sandbox blocks dangerous imports and never runs Node vm on server');

  console.log('ALL PLATFORM ENHANCEMENT TESTS PASSED!');
}

run().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
