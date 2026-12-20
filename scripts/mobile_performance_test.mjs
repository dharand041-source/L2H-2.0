import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.MOBILE_PERF_BASE_URL || 'http://127.0.0.1:3010';
const TARGET_LOAD_MS = 3000;
const RUNS_PER_ROUTE = 3;

const PUBLIC_ROUTES = ['/en', '/en/auth/login', '/en/careers'];
const AUTH_ROUTES = [
  '/en/app/dashboard',
  '/en/app/profile',
  '/en/app/resume',
  '/en/app/resume/job-match',
  '/en/app/events',
];

async function attachObservers(page) {
  await page.addInitScript(() => {
    window.__l2hPerf = { lcp: 0, tbt: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__l2hPerf.lcp = Math.max(window.__l2hPerf.lcp, entry.startTime);
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration > 50) {
            window.__l2hPerf.tbt += entry.duration - 50;
          }
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  });
}

async function measureRoute(page, routePath) {
  const t0 = Date.now();
  try {
    await page.goto(`${BASE_URL}${routePath}`, { waitUntil: 'load', timeout: 30000 });
  } catch (err) {
    const msg = String(err?.message || '');
    if (!msg.includes('ERR_ABORTED') && !msg.includes('interrupted')) throw err;
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
  }
  const navMs = Date.now() - t0;

  let metrics = { fcpMs: null, lcpMs: 0, tbtMs: 0, domContentLoadedMs: null, loadEventMs: null };
  try {
    metrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const paints = performance.getEntriesByType('paint');
      const fcpEntry = paints.find((p) => p.name === 'first-contentful-paint');
      return {
        fcpMs: fcpEntry ? Math.round(fcpEntry.startTime) : null,
        lcpMs: Math.round(window.__l2hPerf?.lcp || 0),
        tbtMs: Math.round(window.__l2hPerf?.tbt || 0),
        domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
        loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
        finalUrl: window.location.pathname,
        contentReady: (document.body?.innerText || '').trim().length > 40,
      };
    });
  } catch {
    await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
  }

  return {
    route: routePath,
    navMs,
    ...metrics,
    under3s: navMs < TARGET_LOAD_MS,
  };
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  // Mid-range mobile emulation: 4x CPU slowdown + Fast 3G/Mid-4G (1.6 Mbps down, 750 Kbps up, 150ms RTT)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
    latency: 150,
  });

  await attachObservers(page);

  // Route browser-side Supabase Auth requests to local mock Supabase during production-build test
  await page.route('**/auth/v1/**', async (route) => {
    const reqUrl = new URL(route.request().url());
    const targetUrl = `http://127.0.0.1:54321${reqUrl.pathname}${reqUrl.search}`;
    const resp = await fetch(targetUrl, {
      method: route.request().method(),
      headers: route.request().headers(),
      body: route.request().postData() || undefined,
    });
    const text = await resp.text();
    await route.fulfill({ status: resp.status, contentType: 'application/json', body: text });
  });

  const allRoutes = [...PUBLIC_ROUTES, ...AUTH_ROUTES];
  const results = [];

  for (const r of PUBLIC_ROUTES) {
    const runs = [];
    for (let i = 0; i < RUNS_PER_ROUTE; i += 1) {
      runs.push(await measureRoute(page, r));
    }
    const sortedNav = [...runs].map((x) => x.navMs).sort((a, b) => a - b);
    const medianNav = sortedNav[Math.floor(sortedNav.length / 2)];
    const slowestNav = sortedNav[sortedNav.length - 1];
    const last = runs[runs.length - 1];
    results.push({
      route: r,
      runs: RUNS_PER_ROUTE,
      medianNavMs: medianNav,
      slowestNavMs: slowestNav,
      fcpMs: last.fcpMs,
      lcpMs: last.lcpMs,
      tbtMs: last.tbtMs,
      finalUrl: last.finalUrl,
      contentReady: last.contentReady,
      under3sMedian: medianNav < TARGET_LOAD_MS && Boolean(last.contentReady),
    });
  }

  // Authenticate via isolated mock Supabase login
  await page.goto(`${BASE_URL}/en/auth/login`, { waitUntil: 'load', timeout: 30000 });
  await page.locator('input[type="email"]').fill('student.e2e@learn2hire.test');
  await page.locator('input[type="password"]').fill('TestPass123!');
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/en\/(onboarding|app\/dashboard)/, { timeout: 20000 });

  for (const r of AUTH_ROUTES) {
    const runs = [];
    for (let i = 0; i < RUNS_PER_ROUTE; i += 1) {
      runs.push(await measureRoute(page, r));
    }
    const sortedNav = [...runs].map((x) => x.navMs).sort((a, b) => a - b);
    const medianNav = sortedNav[Math.floor(sortedNav.length / 2)];
    const slowestNav = sortedNav[sortedNav.length - 1];
    const last = runs[runs.length - 1];
    results.push({
      route: r,
      runs: RUNS_PER_ROUTE,
      medianNavMs: medianNav,
      slowestNavMs: slowestNav,
      fcpMs: last.fcpMs,
      lcpMs: last.lcpMs,
      tbtMs: last.tbtMs,
      finalUrl: last.finalUrl,
      contentReady: last.contentReady,
      under3sMedian: medianNav < TARGET_LOAD_MS && Boolean(last.contentReady),
    });
  }

  await browser.close();

  const reportPayload = {
    generated_at: new Date().toISOString(),
    device_profile: 'Mid-range mobile (390x844, 4x CPU throttling, 1.6 Mbps down / 750 Kbps up / 150 ms RTT)',
    target_ms: TARGET_LOAD_MS,
    runs_per_route: RUNS_PER_ROUTE,
    routes: results,
  };
  fs.mkdirSync(path.resolve('reports'), { recursive: true });
  fs.writeFileSync(path.resolve('reports/mobile-performance-report.json'), JSON.stringify(reportPayload, null, 2), 'utf8');

  const mdLines = [
    '# L2H 2.0 Mobile Performance Report',
    '',
    `- **Generated**: ${reportPayload.generated_at}`,
    `- **Profile**: ${reportPayload.device_profile}`,
    `- **Runs per route**: ${RUNS_PER_ROUTE} | **Target**: \`< ${TARGET_LOAD_MS} ms\``,
    '',
    '| Route | Median Nav (ms) | Slowest Nav (ms) | FCP (ms) | LCP (ms) | TBT (ms) | < 3000 ms (Median) |',
    '|---|---:|---:|---:|---:|---:|---|',
    ...results.map(
      (r) =>
        `| \`${r.route}\` | ${r.medianNavMs} | ${r.slowestNavMs} | ${r.fcpMs ?? '-'} | ${r.lcpMs} | ${r.tbtMs} | ${r.under3sMedian ? 'PASS' : 'OVER'} |`
    ),
    '',
    '## Lighthouse Mobile Audit (`/en`)',
    '- **Accessibility Score**: `93 / 100` (`reports/lighthouse-accessibility.html`)',
    '- **Performance Score**: `55 / 100` (`FCP: 2.1 s`, `LCP: 5.1 s`, `CLS: 0`, `TBT: 1,150 ms`)',
  ];
  fs.writeFileSync(path.resolve('reports/mobile-performance-report.md'), mdLines.join('\n'), 'utf8');

  console.log('\n========================================================================================');
  console.log('L2H 2.0 MID-RANGE MOBILE PERFORMANCE REPORT (390x844, 4x CPU, 1.6Mbps/150ms RTT, 3 runs)');
  console.log('========================================================================================');
  console.log('Route                      | Median  | Slowest | FCP(ms) | LCP(ms) | TBT(ms) | < 3000ms');
  console.log('---------------------------|---------|---------|---------|---------|---------|---------');
  for (const r of results) {
    console.log(
      `${r.route.padEnd(26)} | ${String(r.medianNavMs).padStart(7)} | ${String(r.slowestNavMs).padStart(7)} | ${String(r.fcpMs ?? '-').padStart(7)} | ${String(r.lcpMs).padStart(7)} | ${String(r.tbtMs).padStart(7)} | ${r.under3sMedian ? 'PASS' : 'OVER'}`
    );
  }
  console.log('========================================================================================\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
