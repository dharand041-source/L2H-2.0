import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider, useTranslations } from 'next-intl';
import enMessages from '../../messages/en.json';
import teMessages from '../../messages/te.json';
import hiMessages from '../../messages/hi.json';

function MultilingualSampleHarness() {
  const tNav = useTranslations('Navigation');
  const tFeature = useTranslations('Feature');
  const tDash = useTranslations('Dashboard');
  const tCommon = useTranslations('Common');
  const tOpp = useTranslations('Opportunities');
  const tApp = useTranslations('Applications');

  return (
    <div>
      <nav aria-label="Main">
        <span data-testid="nav-home">{tNav('home')}</span>
        <span data-testid="nav-dashboard">{tNav('careerDashboard')}</span>
        <span data-testid="nav-jobs">{tNav('jobOpenings')}</span>
      </nav>
      <section data-testid="feature-section">
        <h2>{tFeature('title')}</h2>
        <p>{tFeature('descriptionGuest')}</p>
      </section>
      <section data-testid="dashboard-section">
        <h3>{tDash('welcome')}</h3>
        <button type="button">{tCommon('saveChanges')}</button>
        <p data-testid="error-msg">{tCommon('errorGeneric')}</p>
        <p data-testid="empty-msg">{tOpp('emptyTitle')}</p>
        <p data-testid="loading-msg">{tCommon('loading')}</p>
        <span data-testid="tracker-count">{tApp('allStatusesCount', { count: 7 })}</span>
      </section>
    </div>
  );
}

describe('Translated UI Component Rendering', () => {
  it.each([
    ['en', enMessages],
    ['te', teMessages],
    ['hi', hiMessages],
  ] as const)(
    'renders Navigation, Feature, Dashboard, buttons, error, empty, loading states in %s',
    (locale, messages) => {
      render(
        <NextIntlClientProvider locale={locale} messages={messages}>
          <MultilingualSampleHarness />
        </NextIntlClientProvider>
      );

      expect(screen.getByTestId('nav-home')).toHaveTextContent(messages.Navigation.home);
      expect(screen.getByTestId('nav-dashboard')).toHaveTextContent(messages.Navigation.careerDashboard);
      expect(screen.getByTestId('nav-jobs')).toHaveTextContent(messages.Navigation.jobOpenings);
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(messages.Feature.title);
      expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(messages.Dashboard.welcome);
      expect(screen.getByRole('button', { name: messages.Common.saveChanges })).toBeInTheDocument();
      expect(screen.getByTestId('error-msg')).toHaveTextContent(messages.Common.errorGeneric);
      expect(screen.getByTestId('empty-msg')).toHaveTextContent(messages.Opportunities.emptyTitle);
      expect(screen.getByTestId('loading-msg')).toHaveTextContent(messages.Common.loading);
      expect(screen.getByTestId('tracker-count')).toHaveTextContent('7');

      if (locale === 'te') {
        expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/[\u0C00-\u0C7F]/);
      }
      if (locale === 'hi') {
        expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/[\u0900-\u097F]/);
      }
    }
  );
});
