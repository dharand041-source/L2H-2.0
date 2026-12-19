import { describe, expect, it } from 'vitest';
import { CAREER_ROLES_CATALOG, getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';

describe('Careers catalog and routing integrity', () => {
  it('contains all 20 canonical career roles with valid slugs and required fields', () => {
    expect(CAREER_ROLES_CATALOG.length).toBe(20);
    const slugs = new Set(CAREER_ROLES_CATALOG.map((r) => r.slug));
    expect(slugs.size).toBe(20);

    for (const role of CAREER_ROLES_CATALOG) {
      expect(role.title.trim().length).toBeGreaterThan(0);
      expect(role.category.trim().length).toBeGreaterThan(0);
      expect(getCareerBySlug(role.slug)?.slug).toBe(role.slug);
    }
  });

  it('resolves legacy role aliases and preserves app route definitions including events', () => {
    expect(getCareerBySlug('full-stack-developer')).toBeDefined();
    expect(getCareerBySlug('cybersecurity-architect')).toBeDefined();
    expect(getCareerBySlug('python-developer')?.slug).toBe('python-developer');
    expect(ROUTES.app.events).toBe('/app/events');
    expect(ROUTES.app.dashboard).toBe('/app/dashboard');
    expect(ROUTES.app.learning.home).toBe('/app/learning');
    expect(ROUTES.app.resume.home).toBe('/app/resume');
    expect(ROUTES.app.opportunities.jobs).toBe('/app/opportunities/jobs');
  });
});
