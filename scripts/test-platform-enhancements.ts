import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROUTES } from '../apps/web/src/lib/routes';
import { executeSqlQuery } from '../apps/web/src/lib/execution/sql-evaluator';
import { executeCodeSafely, inspectCodeSafety } from '../apps/web/src/lib/execution/sandbox-service';
import {
  applyTargetRoleSelection,
  buildSkillsForRole,
  isValidCareerSlug,
  sanitizeState,
} from '../apps/web/src/lib/data/state-store';
import { COLOR_TOKENS } from '../packages/design-system/src/tokens';

const APP_DIR = path.resolve(process.cwd(), 'apps/web/src/app');
const LOCALE_APP_DIR = path.join(APP_DIR, '[locale]');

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

function routeExistsInDir(baseDir: string, routePath: string): boolean {
  const clean = routePath.replace(/^\/+/, '');
  if (!clean) {
    return fs.existsSync(path.join(baseDir, 'page.tsx'));
  }

  const exactPage = path.join(baseDir, clean, 'page.tsx');
  if (fs.existsSync(exactPage)) return true;

  // Check single dynamic segment at leaf (e.g. /app/analytics/skills -> app/analytics/[section]/page.tsx)
  const segments = clean.split('/');
  for (let i = segments.length - 1; i >= 0; i--) {
    const parent = path.join(baseDir, ...segments.slice(0, i));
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

function routeExistsInAppDir(routePath: string): boolean {
  return routeExistsInDir(LOCALE_APP_DIR, routePath) || routeExistsInDir(APP_DIR, routePath);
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
    const exists =
      fs.existsSync(path.join(LOCALE_APP_DIR, rel)) ||
      fs.existsSync(path.join(APP_DIR, rel));
    assert.equal(exists, true, `Missing dedicated page for ${rel}`);
  }
  // Validate English, Telugu, and Hindi locale message bundles exist
  for (const locale of ['en', 'te', 'hi']) {
    const msgPath = path.resolve(process.cwd(), 'apps/web/messages', `${locale}.json`);
    assert.equal(fs.existsSync(msgPath), true, `Missing locale messages for ${locale}`);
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

  // 5. Regression Test: Selected Career Role Consistency, History & Reset
  const initialRoleState = sanitizeState({
    isLoggedIn: true,
    user: { name: 'Test User', email: 'test@example.com', headline: 'Candidate' },
    stage: 'SKILL_ANALYZED',
    targetCareerSlug: 'full-stack-developer',
    readinessScore: 72,
    assessmentScore: 75,
    skills: buildSkillsForRole('full-stack-developer').map((s) => ({
      ...s,
      currentLevel: 'L2',
      gap: 1,
      confidence: 0.75,
      evidenceCount: 1,
    })),
    seenQuestionIds: [],
    activeProject: { title: 'Interactive Design System & UI', milestoneTotal: 4, milestoneCurrent: 0, isCompleted: false },
    resume: { title: 'Full-Stack Developer Resume', status: 'NOT_READY', compatibilityScore: 0, matchedKeywords: [], missingKeywords: [] },
    applications: [],
  });

  // Switch from Role A (full-stack-developer) -> Role B (data-scientist)
  const switchedToB = sanitizeState(applyTargetRoleSelection(initialRoleState, 'data-scientist'));
  assert.equal(switchedToB.targetCareerSlug, 'data-scientist');
  assert.equal(switchedToB.skills.some((s) => s.name === 'Python & R'), true, 'Role B skills must replace Role A skills');
  assert.equal(switchedToB.skills.some((s) => s.name === 'React'), false, 'Stale Role A skills must not leak into Role B');
  assert.equal(switchedToB.assessmentScore, undefined, 'Stale Role A assessment score must not carry over to unassessed Role B');
  assert.equal(switchedToB.resume.title, 'Data Scientist Resume');
  assert.equal(switchedToB.activeProject.title, 'Data Scientist Portfolio Project');
  assert.equal(switchedToB.careerHistory?.['full-stack-developer']?.assessmentScore, 75, 'Role A history preserved cleanly');

  // Switch back to Role A restores saved progress instead of showing Role B
  const backToA = sanitizeState(applyTargetRoleSelection(switchedToB, 'full-stack-developer'));
  assert.equal(backToA.targetCareerSlug, 'full-stack-developer');
  assert.equal(backToA.assessmentScore, 75);
  assert.equal(backToA.skills.some((s) => s.name === 'JavaScript'), true);

  // Guard against mismatched default skills clinging to an explicitly persisted Role B
  const corruptedSyncedState = sanitizeState({
    ...initialRoleState,
    targetCareerSlug: 'cybersecurity-architect',
    skills: buildSkillsForRole('full-stack-developer'),
  });
  assert.equal(corruptedSyncedState.targetCareerSlug, 'cybersecurity-architect');
  assert.equal(
    corruptedSyncedState.skills.some((s) => s.name === 'Threat Modeling & Risk Assessment' || s.name.includes('Zero Trust')),
    true,
    'sanitizeState must replace mismatched Role A skills with active target role skills'
  );

  // Invalid slug safety check
  assert.equal(isValidCareerSlug('non-existent-role'), false);
  const afterInvalid = applyTargetRoleSelection(switchedToB, 'non-existent-role');
  assert.equal(afterInvalid.targetCareerSlug, 'data-scientist', 'Invalid slug must be ignored safely');
  console.log('✓ Selected-role regression checks passed (Role A -> Role B -> history, mismatched sync guard, invalid slug)');

  console.log('ALL PLATFORM ENHANCEMENT TESTS PASSED!');
}

run().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
