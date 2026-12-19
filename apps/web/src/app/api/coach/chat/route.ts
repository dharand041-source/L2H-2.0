/**
 * Next.js Route Handler for `/api/coach/chat`.
 *
 * - `GET` reports whether a server AI provider key is configured (`configured`, `activeProvider`).
 * - `POST` validates the chat message, history, and optional career context with Zod, calls
 *   `generateAICoachReply()`, and returns the reply, follow-up prompt ideas, and a clear
 *   educational disclaimer.
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateAICoachReply, getAIProviderStatus } from '@/lib/ai/provider';
import { resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

const CoachRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(2000),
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
    })
    .optional(),
});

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

    const { message, history, context } = parsed.data;
    const result = await generateAICoachReply(message, history, context);

    const roleTitle = context?.targetRoleTitle || 'my target career';
    const weakFocus = context?.weakSkills?.[0] || 'my priority skill gaps';

    return NextResponse.json({
      ...result,
      suggestedPrompts: [
        `How should I close my gap in ${weakFocus} over the next 2 weeks?`,
        `What portfolio project best proves readiness for ${roleTitle}?`,
        `How can I prepare for ${roleTitle} technical and behavioral interviews?`,
      ],
      disclaimer:
        'AI Career Coach provides educational guidance grounded in your recorded progress and does not guarantee employment outcomes.',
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
