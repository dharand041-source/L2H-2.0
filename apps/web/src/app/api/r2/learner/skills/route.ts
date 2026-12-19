import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApi } from '@/lib/r2/api-proxy';
import { normalizeSkillTokenTS } from '@/lib/r2/r2-engine';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }
  const userId = resolved.learnerKey;
  const apiRes = await forwardToFastApi(`/learner/skills?user_id=${encodeURIComponent(userId)}`, {
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (apiRes && apiRes.ok) {
    return NextResponse.json(await apiRes.json());
  }
  return NextResponse.json({ user_id: userId, count: 0, skills: [], source: 'client-cache' });
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }
    const payload = { ...body, user_id: resolved.learnerKey };
    const apiRes = await forwardToFastApi('/learner/skills', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...buildFastApiAuthHeaders(resolved),
      },
      body: JSON.stringify(payload),
    });
    if (apiRes && apiRes.ok) {
      return NextResponse.json(await apiRes.json());
    }

    const normalized = (body.skills || []).map((item: any) => {
      const raw = String(item.original_text || item.canonical_name || item.skill_id || '').trim();
      const spec = normalizeSkillTokenTS(String(item.skill_id || raw));
      return {
        skill_id: spec ? spec.skill_id : raw.toLowerCase().replace(/\s+/g, '-'),
        canonical_name: spec ? spec.canonical_name : item.canonical_name || raw,
        original_text: raw,
        category: spec ? spec.category : item.category || 'technical',
        source_type: item.source_type || 'MANUAL',
        extraction_method: item.extraction_method || 'USER_CONFIRMED',
        confidence: item.confidence ?? 1.0,
        supporting_text: item.supporting_text || null,
        evidence_location: item.evidence_location || null,
        is_confirmed: item.is_confirmed ?? true,
        updated_at: new Date().toISOString(),
      };
    });

    return NextResponse.json({
      user_id: resolved.learnerKey,
      count: normalized.length,
      skills: normalized,
      source: 'nextjs-fallback',
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update learner skills.' },
      { status: 400 }
    );
  }
}
