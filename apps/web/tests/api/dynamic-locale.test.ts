// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { getLocaleHeaders } from '@/i18n/locale-utils';

const mockGenerateAICoachReply = vi.fn();

vi.mock('@/lib/ai/provider', () => ({
  getAIProviderStatus: () => ({
    configured: true,
    activeProvider: 'MOCK_GEMINI',
    availableProviders: ['GEMINI'],
  }),
  generateAICoachReply: (...args: unknown[]) => mockGenerateAICoachReply(...args),
}));

vi.mock('@/lib/auth/server-user', () => ({
  resolveServerLearner: vi.fn(async () => ({
    authenticated: true,
    learnerKey: 'test-learner-1',
    userId: 'user-1',
    role: 'learner',
  })),
}));

import { POST as coachPost } from '@/app/api/coach/chat/route';

describe('Dynamic API Locale Propagation & Schema Preservation', () => {
  beforeEach(() => {
    mockGenerateAICoachReply.mockReset();
  });

  it('generates consistent X-L2H-Locale and Accept-Language headers with safe fallback', () => {
    expect(getLocaleHeaders('en')).toEqual({ 'X-L2H-Locale': 'en', 'Accept-Language': 'en' });
    expect(getLocaleHeaders('te')).toEqual({ 'X-L2H-Locale': 'te', 'Accept-Language': 'te' });
    expect(getLocaleHeaders('hi')).toEqual({ 'X-L2H-Locale': 'hi', 'Accept-Language': 'hi' });
    expect(getLocaleHeaders('es')).toEqual({ 'X-L2H-Locale': 'en', 'Accept-Language': 'en' });
  });

  it.each(['en', 'te', 'hi'] as const)(
    'forwards locale "%s" to AI coach service and returns localized extras keeping schema intact',
    async (locale) => {
      mockGenerateAICoachReply.mockResolvedValue({
        configured: true,
        aiPowered: true,
        provider: 'GEMINI',
        reply: `Mocked reply in ${locale}`,
        recommendedLinks: [],
      });

      const req = new NextRequest('http://localhost:3000/api/coach/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-L2H-Locale': locale,
        },
        body: JSON.stringify({
          message: 'How should I prepare next?',
          history: [],
          context: { targetRoleTitle: 'Backend Developer', weakSkills: ['SQL'] },
          locale,
        }),
      });

      const res = await coachPost(req);
      expect(res.status).toBe(200);
      const data = await res.json();

      expect(data.locale).toBe(locale);
      expect(data.reply).toBe(`Mocked reply in ${locale}`);
      expect(Array.isArray(data.suggestedPrompts)).toBe(true);
      expect(data.suggestedPrompts.length).toBe(3);
      expect(typeof data.disclaimer).toBe('string');
      expect(mockGenerateAICoachReply).toHaveBeenCalledWith(
        'How should I prepare next?',
        [],
        expect.objectContaining({ locale })
      );

      if (locale === 'te') {
        expect(data.suggestedPrompts[0]).toMatch(/[\u0C00-\u0C7F]/);
      }
      if (locale === 'hi') {
        expect(data.suggestedPrompts[0]).toMatch(/[\u0900-\u097F]/);
      }
    }
  );

  it('normalizes invalid locale requests safely back to English without throwing', async () => {
    mockGenerateAICoachReply.mockResolvedValue({
      configured: true,
      aiPowered: true,
      provider: 'GEMINI',
      reply: 'English fallback response',
    });

    const req = new NextRequest('http://localhost:3000/api/coach/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-L2H-Locale': 'fr-FR',
      },
      body: JSON.stringify({
        message: 'Help',
        history: [],
        locale: 'fr-FR',
      }),
    });

    const res = await coachPost(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.locale).toBe('en');
  });

  it('returns structured 500 JSON if the underlying AI adapter throws unexpectedly', async () => {
    mockGenerateAICoachReply.mockRejectedValue(new Error('Upstream timeout'));

    const req = new NextRequest('http://localhost:3000/api/coach/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-L2H-Locale': 'te' },
      body: JSON.stringify({ message: 'Help', history: [], locale: 'te' }),
    });

    const res = await coachPost(req);
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.ok).toBe(false);
    expect(data.error).toBe('Upstream timeout');
  });
});
