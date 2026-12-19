import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '../../messages/en.json';
import { EventCard, type EventItem } from '@/components/events/event-card';

function renderCard(event: EventItem) {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <EventCard event={event} />
    </NextIntlClientProvider>
  );
}

describe('EventCard component', () => {
  it('renders verified event metadata, skills, match explanation, and external registration link', () => {
    renderCard({
      event_id: 'ev-1',
      title: 'Full-Stack React & FastAPI Sprint',
      description: 'Build production APIs and modern UIs over 48 hours.',
      organizer: 'Techsnap Community',
      event_type: 'HACKATHON',
      categories: ['Full Stack', 'Web Development'],
      required_skills: ['React', 'FastAPI', 'PostgreSQL'],
      related_roles: ['full-stack-developer'],
      difficulty_level: 'INTERMEDIATE',
      start_date: '2026-12-28',
      end_date: '2026-12-30',
      registration_deadline: '2026-12-25',
      event_mode: 'ONLINE',
      city: null,
      country: 'India',
      is_free: true,
      registration_url: 'https://techsnap.in/hackathons/fullstack-sprint',
      source_name: 'Techsnap',
      status: 'UPCOMING',
      match_score: 88,
      match_explanation: 'Recommended because this hackathon involves React and FastAPI, which match your selected role.',
    });

    expect(screen.getByText('Full-Stack React & FastAPI Sprint')).toBeInTheDocument();
    expect(screen.getByText(/Techsnap Community/)).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('FastAPI')).toBeInTheDocument();
    expect(screen.getByText(/Recommended because this hackathon involves React/)).toBeInTheDocument();

    const registerLink = screen.getByRole('link', { name: /Register Now/i });
    expect(registerLink).toHaveAttribute('href', 'https://techsnap.in/hackathons/fullstack-sprint');
    expect(registerLink).toHaveAttribute('target', '_blank');
    expect(registerLink).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('handles null optional fields and registration-closed state gracefully without crashing', () => {
    renderCard({
      event_id: 'ev-2',
      title: 'Closed Security Workshop',
      description: null,
      organizer: null,
      event_type: 'WORKSHOP',
      categories: [],
      required_skills: [],
      related_roles: [],
      difficulty_level: null,
      start_date: null,
      end_date: null,
      registration_deadline: '2026-01-01',
      event_mode: 'OFFLINE',
      city: 'Chennai',
      country: 'India',
      is_free: false,
      registration_url: 'https://example.org/workshop',
      source_name: 'Brabble',
      status: 'REGISTRATION_CLOSED',
    });

    expect(screen.getByText('Closed Security Workshop')).toBeInTheDocument();
    expect(screen.getByText(/Chennai/)).toBeInTheDocument();
  });
});
