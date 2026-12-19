/**
 * LEARN-2-HIRE 2.0 — Stage 1 R2 Onboarding & Workflow State Helpers
 *
 * Strictly stores ONLY non-sensitive workflow stage, target role slug,
 * canonical skill review entries, and manual learning step completion IDs.
 * Never persists raw uploaded resume text, phone numbers, or sensitive PII
 * into browser `localStorage`.
 */

import { R2ExtractedSkill, R2ResumeParseMeta } from './r2-engine';

export type R2OnboardingStage = 'account' | 'resume' | 'skills' | 'career' | 'learning' | 'completed';

export interface R2WorkflowProgress {
  currentStage: R2OnboardingStage;
  completedStages: R2OnboardingStage[];
  targetRoleSlug: string;
  resumeUploaded: boolean;
  resumeFileName?: string;
  resumeFileType?: string;
  resumeStatus?: string;
  extractedCount?: number;
  confirmedSkillCount?: number;
  updatedAt: string;
}

const STAGE_STORAGE_KEY = 'l2h_r2_onboarding_progress_v1';
const SKILLS_STORAGE_KEY = 'l2h_r2_learner_skills_v1';
const LEARNING_STEPS_KEY = 'l2h_r2_learning_steps_v1';
const PARSE_META_SESSION_KEY = 'l2h_r2_session_parse_summary_v1';

const DEFAULT_PROGRESS: R2WorkflowProgress = {
  currentStage: 'account',
  completedStages: [],
  targetRoleSlug: '',
  resumeUploaded: false,
  updatedAt: new Date().toISOString(),
};

export function readR2WorkflowProgress(): R2WorkflowProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = localStorage.getItem(STAGE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedStages: Array.isArray(parsed.completedStages) ? parsed.completedStages : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveR2WorkflowProgress(patch: Partial<R2WorkflowProgress>): R2WorkflowProgress {
  const prev = readR2WorkflowProgress();
  const nextCompleted = Array.from(
    new Set([...(prev.completedStages || []), ...(patch.completedStages || [])])
  );
  const next: R2WorkflowProgress = {
    ...prev,
    ...patch,
    completedStages: nextCompleted,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STAGE_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function readR2ConfirmedSkills(): R2ExtractedSkill[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SKILLS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveR2ConfirmedSkills(skills: R2ExtractedSkill[]): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitized = skills.map((s) => ({
      ...s,
      supporting_text: '',
    }));
    localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(sanitized));
    const confirmedCount = sanitized.filter((s) => s.is_confirmed).length;
    saveR2WorkflowProgress({ confirmedSkillCount: confirmedCount });
  } catch {}
}

/**
 * Keeps structured section extraction (education/experience/projects/certifications)
 * strictly in ephemeral `sessionStorage` so sensitive resume details are never
 * written persistently to `localStorage`.
 */
export function readSessionResumeSummary(): R2ResumeParseMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PARSE_META_SESSION_KEY);
    return raw ? (JSON.parse(raw) as R2ResumeParseMeta) : null;
  } catch {
    return null;
  }
}

export function saveSessionResumeSummary(meta: R2ResumeParseMeta | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!meta) {
      sessionStorage.removeItem(PARSE_META_SESSION_KEY);
    } else {
      sessionStorage.setItem(PARSE_META_SESSION_KEY, JSON.stringify(meta));
    }
  } catch {}
}

export function readR2CompletedLearningIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LEARNING_STEPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item: any) => item && (item.completed === true || typeof item === 'string'))
      .map((item: any) => (typeof item === 'string' ? item : String(item.step_id || '')));
  } catch {
    return [];
  }
}
