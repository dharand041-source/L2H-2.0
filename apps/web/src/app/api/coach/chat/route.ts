/**
 * Next.js Route Handler for `/api/coach/chat`.
 *
 * - `GET` reports whether a server AI provider key is configured (`configured`, `activeProvider`).
 * - `POST` validates the chat message, history, locale, and optional career context with Zod,
 *   calls `generateAICoachReply()`, and returns localized follow-up prompts and disclaimer.
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateAICoachReply, getAIProviderStatus } from '@/lib/ai/provider';
import { resolveServerLearner } from '@/lib/auth/server-user';
import { normalizeLocale } from '@/i18n/locale-utils';
import type { AppLocale } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

const CoachRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(2000),
  locale: z.string().max(16).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional()
    .default([]),
  context: z
    .object({
      targetRoleTitle: z.string().max(120).optional(),
      readinessScore: z.number().min(0).max(100).optional(),
      stage: z.string().max(80).optional(),
      weakSkills: z.array(z.string().max(80)).max(12).optional(),
      strongSkills: z.array(z.string().max(80)).max(12).optional(),
      locale: z.string().max(16).optional(),
    })
    .optional(),
});

function getLocalizedCoachExtras(locale: AppLocale, roleTitle: string, weakFocus: string) {
  if (locale === 'te') {
    return {
      suggestedPrompts: [
        `రాబోయే 2 వారాలలో ${weakFocus} నైపుణ్య అంతరాన్ని ఎలా తగ్గించుకోవాలి?`,
        `${roleTitle} కోసం సంసిద్ధతను నిరూపించే ఉత్తమ పోర్ట్‌ఫోలియో ప్రాజెక్ట్ ఏది?`,
        `${roleTitle} టెక్నికల్ మరియు బిహేవియరల్ ఇంటర్వ్యూలకు ఎలా సిద్ధం కావాలి?`,
      ],
      disclaimer:
        'AI కెరీర్ కోచ్ మీ రికార్డ్ చేసిన పురోగతి ఆధారంగా విద్యా మార్గదర్శకత్వం అందిస్తుంది మరియు ఉద్యోగ హామీ ఇవ్వదు.',
    };
  }
  if (locale === 'hi') {
    return {
      suggestedPrompts: [
        `अगले 2 सप्ताह में मुझे ${weakFocus} में अपना कौशल अंतर कैसे दूर करना चाहिए?`,
        `${roleTitle} की तैयारी साबित करने के लिए सबसे अच्छा पोर्टफ़ोलियो प्रोजेक्ट कौन-सा होगा?`,
        `मैं ${roleTitle} के तकनीकी और व्यावहारिक इंटरव्यू की तैयारी कैसे करूँ?`,
      ],
      disclaimer:
        'AI करियर कोच आपकी दर्ज प्रगति के आधार पर शैक्षिक मार्गदर्शन प्रदान करता है और रोजगार की गारंटी नहीं देता।',
    };
  }
  return {
    suggestedPrompts: [
      `How should I close my gap in ${weakFocus} over the next 2 weeks?`,
      `What portfolio project best proves readiness for ${roleTitle}?`,
      `How can I prepare for ${roleTitle} technical and behavioral interviews?`,
    ],
    disclaimer:
      'AI Career Coach provides educational guidance grounded in your recorded progress and does not guarantee employment outcomes.',
  };
}

export async function GET() {
  const status = getAIProviderStatus();
  return NextResponse.json({
    configured: status.configured,
    activeProvider: status.activeProvider,
    availableProviders: status.availableProviders,
  });
}

export async function POST(request: NextRequest) {
  try {
    const resolved = await resolveServerLearner(request);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }

    const raw = await request.json();
    const parsed = CoachRequestSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid coach request payload.' },
        { status: 400 }
      );
    }

    const { message, history, context, locale: bodyLocale } = parsed.data;
    const activeLocale = normalizeLocale(
      bodyLocale ||
        context?.locale ||
        request.headers.get('x-l2h-locale') ||
        request.headers.get('accept-language')
    );

    const result = await generateAICoachReply(message, history, {
      ...context,
      locale: activeLocale,
    });

    const roleTitle = context?.targetRoleTitle || 'my target career';
    const weakFocus = context?.weakSkills?.[0] || 'my priority skill gaps';
    const localized = getLocalizedCoachExtras(activeLocale, roleTitle, weakFocus);

    return NextResponse.json({
      ...result,
      locale: activeLocale,
      ...localized,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        ok: false,
        configured: getAIProviderStatus().configured,
        aiPowered: false,
        provider: 'ERROR',
        error: err instanceof Error ? err.message : 'Unexpected coach API error.',
      },
      { status: 500 }
    );
  }
}
