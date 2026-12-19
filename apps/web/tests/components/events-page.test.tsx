import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '../../messages/en.json';
import teMessages from '../../messages/te.json';
import hiMessages from '../../messages/hi.json';

let mockTargetRole = 'full-stack-developer';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/lib/data/state-store', () => ({
  useCandidateState: () => ({
    state: {
      targetCareerSlug: mockTargetRole,
      skills: [],
      applications: [],
      user: { name: 'Test Learner', email: 'learner@example.com' },
      resume: { status: 'READY', compatibilityScore: 80, matchedKeywords: [] },
      readinessScore: 70,
    },
  }),
}));

import EventsPage from '@/app/[locale]/app/events/page';

const SAMPLE_EVENTS = [
  {
    event_id: 'evt-1',
    title: 'React & FastAPI National Hackathon',
    description: 'Build full-stack web applications with React, JavaScript, and Python.',
    organizer: 'GDG India',
    event_type: 'HACKATHON',
    categories: ['web', 'full-stack'],
    required_skills: ['React', 'JavaScript', 'Python'],
    related_roles: ['full-stack-developer', 'frontend-developer'],
    difficulty_level: 'INTERMEDIATE',
    start_date: '2026-12-28',
    end_date: '2026-12-30',
    registration_deadline: '2026-12-26',
    event_mode: 'ONLINE',
    city: null,
    country: 'India',
    is_free: true,
    registration_url: 'https://example.org/register/evt-1',
    source_name: 'Techsnap',
    status: 'UPCOMING',
    match_score: 85,
    match_confidence: 'DIRECT',
    matched_skills: ['React', 'JavaScript', 'Python'],
    match_explanation: 'Recommended because this event involves React, JavaScript, Python, which match your Full-Stack Web Developer role.',
  },
];

describe('Events Page & Role-Based Recommendations', () => {
  beforeEach(() => {
    mockTargetRole = 'full-stack-developer';
    vi.restoreAllMocks();
  });

  it('loads recommended events for the selected career role and renders registration link & source warning safely', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('endpoint=filters')) {
        return new Response(
          JSON.stringify({ cities: ['Bengaluru', 'Hyderabad'], countries: ['India'] }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          total: 1,
          page: 1,
          total_pages: 1,
          events: SAMPLE_EVENTS,
          sources: [
            { source_name: 'Techsnap', status: 'OK', valid_count: 1 },
            { source_name: 'Brabble', status: 'UNCONFIGURED', valid_count: 0 },
          ],
        }),
        { status: 200 }
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <EventsPage />
      </NextIntlClientProvider>
    );

    expect(screen.getByText(enMessages.Events.loadingEvents)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('React & FastAPI National Hackathon')).toBeInTheDocument();
    });

    expect(screen.getByText(/GDG India/)).toBeInTheDocument();
    expect(screen.getByText(/Techsnap/)).toBeInTheDocument();
    expect(screen.getByText(enMessages.Events.sourceWarningTitle)).toBeInTheDocument();

    const regLink = screen.getByRole('link', { name: /Register Now/i });
    expect(regLink).toHaveAttribute('href', 'https://example.org/register/evt-1');
    expect(regLink).toHaveAttribute('target', '_blank');

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('role_id=full-stack-developer'),
      expect.any(Object)
    );
  });

  it('re-fetches when user switches role filter, enters search query, or clicks another section tab', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('endpoint=filters')) {
        return new Response(JSON.stringify({ cities: [], countries: [] }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ total: 0, page: 1, total_pages: 1, events: [], sources: [] }),
        { status: 200 }
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <EventsPage />
      </NextIntlClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(enMessages.Events.emptyTitle)).toBeInTheDocument();
    });

    // Switch role filter to Cybersecurity
    fireEvent.change(screen.getByLabelText(enMessages.Events.filterRole), {
      target: { value: 'cybersecurity-architect' },
    });

    // Search query
    fireEvent.change(screen.getByPlaceholderText(enMessages.Events.searchPlaceholder), {
      target: { value: 'CTF' },
    });

    // Switch tab to Workshops
    fireEvent.click(screen.getByRole('button', { name: enMessages.Events.sectionWorkshops }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/endpoint=workshops.*role_id=cybersecurity-architect.*search=CTF/),
        expect.any(Object)
      );
    });
  });

  it.each([
    ['te', teMessages],
    ['hi', hiMessages],
  ] as const)('renders Events page headings and controls cleanly in %s', async (locale, messages) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ total: 0, page: 1, total_pages: 1, events: [], sources: [] }), {
          status: 200,
        })
      )
    );

    render(
      <NextIntlClientProvider locale={locale} messages={messages}>
        <EventsPage />
      </NextIntlClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(messages.Events.pageTitle);
    });
    expect(screen.getByText(messages.Events.emptyTitle)).toBeInTheDocument();
  });
});
