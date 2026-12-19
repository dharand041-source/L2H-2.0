import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }

  const userId = resolved.learnerKey;
  const apiRes = await forwardToFastApiV1(
    `/profile/unified?user_id=${encodeURIComponent(userId)}`,
    {
      headers: buildFastApiAuthHeaders(resolved),
    }
  );
  if (apiRes && apiRes.ok) {
    return NextResponse.json(await apiRes.json());
  }
  return NextResponse.json({
    user_id: userId,
    profile: {
      user_id: userId,
      full_name: '',
      headline: '',
      bio: '',
      phone: '',
      location: '',
      avatar_url: '',
      portfolio_url: '',
      github_url: '',
      linkedin_url: '',
      career_interests: [],
      education: [],
    },
    profile_completion_pct: 0,
    preferences: {
      target_role_slug: '',
      preferred_locations: [],
      preferred_work_modes: ['Remote', 'Hybrid'],
      experience_level: 'Entry-Level',
      employment_preference: 'ALL',
      profile_visibility: 'PRIVATE',
    },
    r2: { resume_status: 'NOT_UPLOADED', latest_resume: null, resume_extracted_skills: [], learner_confirmed_skills: [] },
    r1: { verified_skills: [], badges: [], role_progress: {}, total_completed_challenges: 0, recent_attempts_count: 0 },
    learning_hub: { topics: [], in_progress_skills: [], completed_count: 0, opened_count: 0 },
    interview_simulator: { sessions: [], total_sessions: 0, latest_score: null },
    applications: { items: [], total: 0, saved_count: 0, applied_count: 0, upcoming_interviews: [] },
    next_action: { stage: 'R2_RESUME_ANALYSIS', title: 'Start With Resume & Skill Extraction', cta: 'Upload Resume', href: '/app/resume' },
    source: 'nextjs-fallback',
  });
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }

    const section = body?.section === 'details' ? 'details' : 'preferences';
    const endpoint = section === 'details' ? '/profile/details' : '/profile/preferences';
    const payload = { ...body, user_id: resolved.learnerKey };
    delete payload.section;

    const apiRes = await forwardToFastApiV1(endpoint, {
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
    return NextResponse.json({ ok: true, [section]: payload, source: 'nextjs-fallback' });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update profile.' },
      { status: 400 }
    );
  }
}
