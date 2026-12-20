import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const BASE_URL = process.env.A11Y_BASE_URL || 'http://127.0.0.1:3010';
const REPORT_PATH = path.resolve('reports/accessibility-report.html');
const SCREENSHOTS_DIR = path.resolve('docs/screenshots');

fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

async function auditRoute(page, route, screenshotName = null) {
  await page.goto(`${BASE_URL}${route}`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(800);

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
  }));

  if (screenshotName) {
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, screenshotName), fullPage: false });
  }

  return {
    route,
    passes: results.passes.length,
    violations: results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      description: v.description,
      nodes: v.nodes.length,
    })),
    ...overflow,
  };
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  // 1. Desktop & Accessibility scan
  const desktopCtx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await desktopCtx.newPage();

  await page.route('**/auth/v1/**', async (route) => {
    const reqUrl = new URL(route.request().url());
    const resp = await fetch(`http://127.0.0.1:54321${reqUrl.pathname}${reqUrl.search}`, {
      method: route.request().method(),
      headers: route.request().headers(),
      body: route.request().postData() || undefined,
    });
    await route.fulfill({ status: resp.status, contentType: 'application/json', body: await resp.text() });
  });

  const audits = [];
  audits.push(await auditRoute(page, '/en', 'home-en.png'));
  audits.push(await auditRoute(page, '/en/auth/login'));
  audits.push(await auditRoute(page, '/en/careers'));

  // Login for authenticated screens on a fresh page
  const loginPage = await desktopCtx.newPage();
  await loginPage.route('**/auth/v1/**', async (route) => {
    const reqUrl = new URL(route.request().url());
    const resp = await fetch(`http://127.0.0.1:54321${reqUrl.pathname}${reqUrl.search}`, {
      method: route.request().method(),
      headers: route.request().headers(),
      body: route.request().postData() || undefined,
    });
    await route.fulfill({ status: resp.status, contentType: 'application/json', body: await resp.text() });
  });
  let authenticated = false;
  try {
    await loginPage.goto(`${BASE_URL}/en/auth/login`, { waitUntil: 'load', timeout: 30000 });
    await loginPage.locator('input[type="email"]').fill('student.e2e@learn2hire.test', { timeout: 10000 });
    await loginPage.locator('input[type="password"]').fill('TestPass123!');
    await loginPage.locator('button[type="submit"]').click();
    await loginPage.waitForURL(/\/en\/(onboarding|app\/dashboard)/, { timeout: 15000 });
    authenticated = true;
  } catch (err) {
    const snippet = await loginPage.evaluate(() => document.body?.innerText?.slice(0, 200) || '');
    console.warn('Auth login skipped in a11y script:', err.message, 'Body:', snippet);
  }
  await loginPage.close();

  if (authenticated) {
    audits.push(await auditRoute(page, '/en/app/dashboard', 'dashboard-en.png'));
    audits.push(await auditRoute(page, '/te/app/dashboard', 'dashboard-te.png'));
    audits.push(await auditRoute(page, '/hi/app/dashboard', 'dashboard-hi.png'));
    audits.push(await auditRoute(page, '/en/app/events', 'events-en.png'));
    audits.push(await auditRoute(page, '/en/app/resume'));
  }

  // 2. 360px Mobile Responsive & No Horizontal Overflow check
  await page.setViewportSize({ width: 360, height: 800 });
  const mobileChecks = [
    await auditRoute(page, '/en', 'mobile-360px.png'),
    await auditRoute(page, '/en/careers'),
  ];
  if (authenticated) {
    mobileChecks.push(await auditRoute(page, '/en/app/dashboard'));
    mobileChecks.push(await auditRoute(page, '/en/app/events'));
  }

  await browser.close();

  const totalViolations = audits.reduce((acc, a) => acc + a.violations.length, 0);
  const totalPasses = audits.reduce((acc, a) => acc + a.passes, 0);
  const severityCounts = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  for (const a of audits) {
    for (const v of a.violations) {
      const imp = (v.impact || 'minor').toLowerCase();
      if (imp in severityCounts) severityCounts[imp] += 1;
    }
  }
  const summaryPath = path.resolve('reports/accessibility-summary.json');
  fs.writeFileSync(
    summaryPath,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        scanner: '@axe-core/playwright (wcag2a, wcag2aa, wcag21aa)',
        total_passed_rules: totalPasses,
        total_violation_entries: totalViolations,
        severity_breakdown: severityCounts,
        routes: audits,
        mobile_360px_checks: mobileChecks.map((m) => ({
          route: m.route,
          scrollWidth: m.scrollWidth,
          innerWidth: m.innerWidth,
          hasHorizontalOverflow: m.hasHorizontalOverflow,
        })),
      },
      null,
      2
    ),
    'utf8'
  );

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>L2H 2.0 Accessibility & Responsive Audit Report</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 960px; margin: 2rem auto; padding: 0 1rem; color: #171714; background: #F7F5EF; }
    table { width: 100%; border-collapse: collapse; margin: 1.5rem 0; background: #fff; }
    th, td { border: 1px solid #ddd; padding: 0.6rem 0.8rem; text-align: left; }
    th { background: #EBE9E1; }
    .ok { color: #15803d; font-weight: 600; }
    .warn { color: #b45309; font-weight: 600; }
  </style>
</head>
<body>
  <h1>L2H 2.0 — WCAG 2.1 AA Accessibility & 360px Responsive Report</h1>
  <p>Generated: ${new Date().toISOString()} | Scanner: @axe-core/playwright (wcag2a, wcag2aa, wcag21aa)</p>
  <p><strong>Total Passed Rules Across Routes:</strong> ${totalPasses} | <strong>Total Violation Types:</strong> ${totalViolations}</p>
  <h2>Desktop Route Accessibility</h2>
  <table>
    <thead><tr><th>Route</th><th>Passed Rules</th><th>Violations</th><th>Details</th></tr></thead>
    <tbody>
      ${audits
        .map(
          (a) =>
            `<tr><td>${a.route}</td><td>${a.passes}</td><td class="${a.violations.length === 0 ? 'ok' : 'warn'}">${a.violations.length}</td><td>${a.violations.map((v) => `${v.id} (${v.impact}, ${v.nodes} nodes)`).join('; ') || 'None'}</td></tr>`
        )
        .join('\n')}
    </tbody>
  </table>
  <h2>360px Mobile Viewport Overflow Check</h2>
  <table>
    <thead><tr><th>Route</th><th>scrollWidth</th><th>innerWidth</th><th>Horizontal Overflow</th></tr></thead>
    <tbody>
      ${mobileChecks
        .map(
          (m) =>
            `<tr><td>${m.route}</td><td>${m.scrollWidth}px</td><td>${m.innerWidth}px</td><td class="${m.hasHorizontalOverflow ? 'warn' : 'ok'}">${m.hasHorizontalOverflow ? 'OVERFLOW' : 'PASS (No Overflow)'}</td></tr>`
        )
        .join('\n')}
    </tbody>
  </table>
</body>
</html>`;

  fs.writeFileSync(REPORT_PATH, html, 'utf8');
  console.log(`Accessibility report written to ${REPORT_PATH}`);
  console.log(`Total passed rules: ${totalPasses} | Violation types: ${totalViolations}`);
  for (const m of mobileChecks) {
    console.log(`360px ${m.route}: scrollWidth=${m.scrollWidth} innerWidth=${m.innerWidth} overflow=${m.hasHorizontalOverflow}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
