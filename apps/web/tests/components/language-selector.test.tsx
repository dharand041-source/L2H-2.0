import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '../../messages/en.json';
import teMessages from '../../messages/te.json';
import hiMessages from '../../messages/hi.json';

const mockReplace = vi.fn();
let mockPathname = '/app/opportunities';
let mockSearchParams = new URLSearchParams('role=full-stack-developer&tab=jobs');

vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => mockPathname,
}));

import { LanguageSelector } from '@/components/layout/language-selector';

function renderSelector(locale: 'en' | 'te' | 'hi') {
  const messages = locale === 'te' ? teMessages : locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <LanguageSelector />
    </NextIntlClientProvider>
  );
}

describe('LanguageSelector', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockPathname = '/app/opportunities';
    mockSearchParams = new URLSearchParams('role=full-stack-developer&tab=jobs');
    window.localStorage.clear();
  });

  it('displays the currently active language label and renders all three options when opened', () => {
    renderSelector('en');

    const trigger = screen.getByTestId('language-selector-trigger');
    expect(trigger).toHaveTextContent('English');

    fireEvent.click(trigger);
    const menu = screen.getByTestId('language-selector-menu');
    expect(menu).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /English/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: /తెలుగు/ })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('option', { name: /हिन्दी/ })).toHaveAttribute('aria-selected', 'false');
  });

  it('switches to Telugu while preserving the current pathname, query parameters, and persisted preference', () => {
    renderSelector('en');

    fireEvent.click(screen.getByTestId('language-selector-trigger'));
    fireEvent.click(screen.getByTestId('language-option-te'));

    expect(mockReplace).toHaveBeenCalledWith(
      {
        pathname: '/app/opportunities',
        query: { role: 'full-stack-developer', tab: 'jobs' },
      },
      { locale: 'te' }
    );
    expect(window.localStorage.getItem('l2h_locale')).toBe('te');
    expect(document.cookie).toContain('NEXT_LOCALE=te');
  });

  it('displays Telugu or Hindi label when rendered under te or hi locale and navigates to Hindi cleanly', () => {
    mockSearchParams = new URLSearchParams();
    renderSelector('te');

    const trigger = screen.getByTestId('language-selector-trigger');
    expect(trigger).toHaveTextContent('తెలుగు');

    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId('language-option-hi'));

    expect(mockReplace).toHaveBeenCalledWith('/app/opportunities', { locale: 'hi' });
    expect(window.localStorage.getItem('l2h_locale')).toBe('hi');
  });
});
