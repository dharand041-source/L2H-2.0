import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApi } from '@/lib/r2/api-proxy';
import { R2_LEARNING_RESOURCES, normalizeSkillTokenTS } from '@/lib/r2/r2-engine';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const apiRes = await forwardToFastApi('/learning-path/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (apiRes && apiRes.ok) {
      return NextResponse.json(await apiRes.json());
    }

    const reqMissing: string[] = body.missing_required_skills || [];
    const prefMissing: string[] = body.missing_preferred_skills || [];
    const existingSet = new Set<string>(body.existing_step_ids || []);
    const seen = new Set<string>();
    const steps: any[] = [];

    const addSkill = (raw: string, priority: 'CRITICAL' | 'RECOMMENDED') => {
      const spec = normalizeSkillTokenTS(raw);
      const sid = spec ? spec.skill_id : raw.toLowerCase().replace(/\s+/g, '-');
      const stepId = `r2-step-${sid}`;
      if (!sid || seen.has(sid) || existingSet.has(stepId)) return;
      seen.add(sid);
      const res = R2_LEARNING_RESOURCES[sid];
      const name = spec ? spec.canonical_name : raw;
      steps.push({
        step_number: steps.length + 1,
        step_id: stepId,
        skill_id: sid,
        skill_name: name,
        priority,
        title: res ? `Learn ${name}: ${res.title}` : `Learn ${name} Fundamentals`,
        action: res ? res.step_action : `Study core concepts and complete a hands-on exercise for ${name}.`,
        resource_title: res?.title || null,
        resource_provider: res?.provider || null,
        resource_url: res?.url || null,
        resource_status: res ? 'AVAILABLE' : 'RESOURCE_NEEDED',
        estimated_hours: res?.estimated_hours || null,
      });
    };

    reqMissing.forEach((s) => addSkill(s, 'CRITICAL'));
    prefMissing.forEach((s) => addSkill(s, 'RECOMMENDED'));

    return NextResponse.json({
      steps,
      total_new_steps: steps.length,
      total_estimated_hours: steps.reduce((acc, s) => acc + (s.estimated_hours || 0), 0),
      source: 'nextjs-fallback',
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Learning path update failed.' },
      { status: 400 }
    );
  }
}
