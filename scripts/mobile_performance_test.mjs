import { chromium } from '@playwright/test';

const BASE_URL = process.env.MOBILE_PERF_BASE_URL || 'http://127.0.0.1:3010';
const TARGET_LOAD_MS = 3000;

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
  await page.goto(`${BASE_URL}${routePath}`, { waitUntil: 'load', timeout: 30000 });
  const navMs = Date.now() - t0;

  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const paints = performance.getEntriesByType('paint');
    const fcpEntry = paints.find((p) => p.name === 'first-contentful-paint');
    return {
      fcpMs: fcpEntry ? Math.round(fcpEntry.startTime) : null,
      lcpMs: Math.round(window.__l2hPerf?.lcp || 0),
      tbtMs: Math.round(window.__l2hPerf?.tbt || 0),
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
    };
  });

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

  const results = [];
  for (const r of PUBLIC_ROUTES) {
    results.push(await measureRoute(page, r));
  }

  // Authenticate via isolated mock Supabase login
  await page.goto(`${BASE_URL}/en/auth/login`, { waitUntil: 'load', timeout: 30000 });
  await page.locator('input[type="email"]').fill('student.e2e@learn2hire.test');
  await page.locator('input[type="password"]').fill('TestPass123!');
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/en\/(onboarding|app\/dashboard)/, { timeout: 20000 });

  for (const r of AUTH_ROUTES) {
    results.push(await measureRoute(page, r));
  }

  await browser.close();

  console.log('\n========================================================================================');
  console.log('L2H 2.0 MID-RANGE MOBILE PERFORMANCE REPORT (390x844, 4x CPU, 1.6Mbps/150ms RTT)');
  console.log('========================================================================================');
  console.log('Route                      | Nav(ms) | Load(ms) | FCP(ms) | LCP(ms) | TBT(ms) | < 3000ms');
  console.log('---------------------------|---------|----------|---------|---------|---------|---------');
  for (const r of results) {
    console.log(
      `${r.route.padEnd(26)} | ${String(r.navMs).padStart(7)} | ${String(r.loadEventMs ?? '-').padStart(8)} | ${String(r.fcpMs ?? '-').padStart(7)} | ${String(r.lcpMs).padStart(7)} | ${String(r.tbtMs).padStart(7)} | ${r.under3s ? 'PASS' : 'OVER'}`
    );
  }
  console.log('========================================================================================\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
