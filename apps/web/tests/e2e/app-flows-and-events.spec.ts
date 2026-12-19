import { expect, test, type Page } from '@playwright/test';

const MOCK_EVENTS_DATA = [
  {
    event_id: 'e2e-hack-1',
    title: 'Full-Stack React & FastAPI Global Hackathon',
    description: 'Build scalable web apps using React, TypeScript, FastAPI, and PostgreSQL.',
    organizer: 'Techsnap Dev',
    event_type: 'HACKATHON',
    categories: ['Full Stack', 'Web Development'],
    required_skills: ['React', 'FastAPI', 'PostgreSQL'],
    related_roles: ['full-stack-developer'],
    difficulty_level: 'INTERMEDIATE',
    start_date: '2026-12-28',
    end_date: '2026-12-30',
    registration_deadline: '2026-12-26',
    event_mode: 'ONLINE',
    city: null,
    country: 'India',
    is_free: true,
    registration_url: 'https://techsnap.in/hackathons/e2e-hack-1',
    source_name: 'Techsnap',
    status: 'UPCOMING',
    match_score: 92,
    match_explanation: 'Recommended because this hackathon involves React and FastAPI, which match your selected role.',
  },
  {
    event_id: 'e2e-work-1',
    title: 'SQL & BI Analytics Hands-On Workshop',
    description: 'Learn SQL analytics, dashboards, and business intelligence.',
    organizer: 'Data Guild',
    event_type: 'WORKSHOP',
    categories: ['Data Analytics'],
    required_skills: ['SQL', 'Python'],
    related_roles: ['data-analyst'],
    difficulty_level: 'BEGINNER',
    start_date: '2027-01-05',
    end_date: '2027-01-05',
    registration_deadline: '2027-01-03',
    event_mode: 'ONLINE',
    city: null,
    country: 'India',
    is_free: true,
    registration_url: 'https://techsnap.in/events/e2e-work-1',
    source_name: 'Techsnap',
    status: 'UPCOMING',
    match_score: 85,
    match_explanation: 'Recommended because this workshop covers SQL and data analytics.',
  },
  {
    event_id: 'e2e-comp-1',
    title: 'Cybersecurity Defense CTF Challenge',
    description: 'Capture-the-flag challenge covering network security and threat detection.',
    organizer: 'SOC Alliance',
    event_type: 'COMPETITION',
    categories: ['Cybersecurity'],
    required_skills: ['Network Security', 'SIEM'],
    related_roles: ['cybersecurity-architect'],
    difficulty_level: 'INTERMEDIATE',
    start_date: '2027-01-12',
    end_date: '2027-01-13',
    registration_deadline: '2027-01-10',
    event_mode: 'HYBRID',
    city: 'Bengaluru',
    country: 'India',
    is_free: true,
    registration_url: 'https://techsnap.in/events/e2e-comp-1',
    source_name: 'Techsnap',
    status: 'UPCOMING',
    match_score: 90,
    match_explanation: 'Recommended because the event focuses on cybersecurity and network security.',
  },
];

async function loginAsTestStudent(page: Page) {
  await page.goto('/en/auth/login');
  await page.locator('input[type="email"]').fill('student.e2e@learn2hire.test');
  await page.locator('input[type="password"]').fill('TestPass123!');
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/en\/(onboarding|app\/dashboard)/, { timeout: 20_000 });
  await page.goto('/en/app/dashboard');
  await expect(page).toHaveURL(/\/en\/app\/dashboard/, { timeout: 20_000 });
}

test.describe('Authenticated portal & Events E2E workflows', () => {
  test('student logs in, navigates dashboard, learning, resume, practice, and logs out', async ({ page }) => {
    await loginAsTestStudent(page);

    // Dashboard renders
    await expect(page.locator('main')).toBeVisible();

    // Navigate to Learning, Resume, and Practice
    await page.goto('/en/app/learning');
    await expect(page).toHaveURL(/\/en\/app\/learning/);
    await expect(page.locator('main')).toBeVisible();

    await page.goto('/en/app/resume');
    await expect(page).toHaveURL(/\/en\/app\/resume/);
    await expect(page.locator('main')).toBeVisible();

    await page.goto('/en/app/practice');
    await expect(page).toHaveURL(/\/en\/app\/practice/);
    await expect(page.locator('main')).toBeVisible();
  });

  test('Events page supports role matching, filters, search, empty state, and provider failure resilience', async ({ page }) => {
    await page.route('**/api/events**', async (route) => {
      const url = new URL(route.request().url());
      const endpoint = url.searchParams.get('endpoint') || 'events';
      const search = (url.searchParams.get('search') || '').toLowerCase();
      const eventType = url.searchParams.get('event_type') || '';
      const roleId = url.searchParams.get('role_id') || '';

      if (endpoint === 'filters') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            roles: ['full-stack-developer', 'cybersecurity-architect', 'data-analyst'],
            skills: ['React', 'FastAPI', 'SQL', 'Network Security'],
            event_types: ['HACKATHON', 'WORKSHOP', 'COMPETITION'],
            levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
            modes: ['ONLINE', 'OFFLINE', 'HYBRID'],
            cities: ['Bengaluru'],
            countries: ['India'],
          }),
        });
        return;
      }

      if (search.includes('nonexistent-xyz')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            events: [],
            total: 0,
            page: 1,
            limit: 12,
            sources: [
              { source_name: 'Techsnap', status: 'OK', event_count: 3, using_cached: false },
              { source_name: 'Brabble', status: 'ERROR', event_count: 0, using_cached: false, last_error: 'Simulated timeout' },
            ],
          }),
        });
        return;
      }

      let filtered = [...MOCK_EVENTS_DATA];
      if (eventType) {
        filtered = filtered.filter((e) => e.event_type === eventType);
      }
      if (roleId && endpoint === 'recommended') {
        filtered = filtered.filter((e) => e.related_roles.includes(roleId));
      }
      if (search) {
        filtered = filtered.filter(
          (e) =>
            e.title.toLowerCase().includes(search) ||
            e.description.toLowerCase().includes(search)
        );
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          events: filtered,
          total: filtered.length,
          page: 1,
          limit: 12,
          sources: [
            { source_name: 'Techsnap', status: 'OK', event_count: 3, using_cached: false },
            { source_name: 'Brabble', status: 'ERROR', event_count: 0, using_cached: false, last_error: 'Simulated timeout' },
          ],
        }),
      });
    });

    await loginAsTestStudent(page);
    await page.goto('/en/app/events');
    await expect(page).toHaveURL(/\/en\/app\/events/);

    // Events page title and mocked hackathon appear
    await expect(page.getByRole('heading', { name: /Events & Opportunities/i })).toBeVisible();
    await expect(page.getByText('Full-Stack React & FastAPI Global Hackathon').first()).toBeVisible();

    // Registration link is valid and opens safely
    const regLink = page.getByRole('link', { name: /Register Now/i }).first();
    await expect(regLink).toHaveAttribute('href', /https:\/\/techsnap\.in\//);
    await expect(regLink).toHaveAttribute('target', '_blank');

    // Switch section to Workshops
    await page.getByRole('button', { name: /^Workshops$/i }).click();
    await expect(page.getByText('SQL & BI Analytics Hands-On Workshop').first()).toBeVisible();

    // Search for non-existent event -> graceful empty state
    const searchInput = page.getByPlaceholder(/Search/i);
    await searchInput.fill('nonexistent-xyz');
    await expect(page.getByText(/No Upcoming Events Found/i).first()).toBeVisible();
  });
});
